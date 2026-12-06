import React, { useEffect, useImperativeHandle, useRef } from 'react';
import {
  CameraMode,
  CameraState,
  computeCameraTarget,
  screenPointToWorld,
  stepCamera,
} from '../game/camera';
import {
  CHIMNEY_SPEC,
  FLOORS,
  FloorNumber,
  HouseInteractiveState,
  INTERACTABLES,
  InteractableItem,
  ROOMS,
  RoomId,
  RoomSpec,
  TWIN_CHIMNEY_SPEC,
  TWIN_HOUSE_OFFSET_X,
  VASE_SPOTS,
} from '../game/houseLayout';
import {
  CharacterPose,
  CharacterState,
  MoveInput,
  clampXForFloor,
  computePathToTarget,
  createInitialCharacter,
  findNearestInteractable,
  getBuildingAtX,
  getRoomAtPosition,
  resolveHouseClickTarget,
  stepCharacterMovement,
} from '../game/navigation';
import {
  NeighborId,
  NeighborInteractOutcome,
  NeighborState,
  createInitialNeighbors,
  interactWithNeighbor,
  isNearNeighbor,
  stepNeighborNpc,
} from '../game/neighbor';
import { ParticleSystem, renderHouseScene } from '../game/renderer';
import { soundEngine } from '../game/sound';

export interface HudSnapshot {
  floor: FloorNumber;
  room: RoomSpec;
  pose: CharacterPose;
  activeItemId: string | null;
  nearestInteractable: InteractableItem | null;
  followingNeighbors: string[];
}

export interface HouseCanvasHandle {
  goToPark: () => void;
  goToTent: () => void;
  goToYard: () => void;
  goToNeighbor: (id: NeighborId) => void;
  goToFloor: (floor: FloorNumber) => void;
  goToRoom: (roomId: RoomId) => void;
  interactCurrent: () => void;
  resetCharacter: () => void;
  sparkleAt: (x: number, y: number, color?: string) => void;
  heartsAt: (x: number, y: number) => void;
  setVirtualKey: (dir: keyof MoveInput, pressed: boolean) => void;
}

interface HouseCanvasProps {
  gameState: 'title' | 'playing' | 'paused';
  cameraMode: CameraMode;
  houseState: HouseInteractiveState;
  showVaseHighlights: boolean;
  onHudChange: (snapshot: HudSnapshot) => void;
  onInteractItem: (item: InteractableItem, char: CharacterState) => void;
  onInteractNeighbor: (outcome: NeighborInteractOutcome) => void;
  onVaseSpotClick: (spotIndex: number) => void;
  canvasHandleRef: React.RefObject<HouseCanvasHandle | null>;
}

export const HouseCanvas: React.FC<HouseCanvasProps> = ({
  gameState,
  cameraMode,
  houseState,
  showVaseHighlights,
  onHudChange,
  onInteractItem,
  onInteractNeighbor,
  onVaseSpotClick,
  canvasHandleRef,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Live mutable refs so the render loop never restarts when React HUD updates
  const gameStateRef = useRef(gameState);
  const cameraModeRef = useRef<CameraMode>(cameraMode);
  const houseStateRef = useRef(houseState);
  const showVaseHighlightsRef = useRef(showVaseHighlights);
  const onHudChangeRef = useRef(onHudChange);
  const onInteractItemRef = useRef(onInteractItem);
  const onInteractNeighborRef = useRef(onInteractNeighbor);
  const onVaseSpotClickRef = useRef(onVaseSpotClick);

  useEffect(() => {
    gameStateRef.current = gameState;
    if (gameState !== 'playing') {
      keysRef.current.clear();
      virtualInputRef.current = { left: false, right: false, up: false, down: false };
    }
  }, [gameState]);

  useEffect(() => {
    cameraModeRef.current = cameraMode;
  }, [cameraMode]);

  useEffect(() => {
    houseStateRef.current = houseState;
  }, [houseState]);

  useEffect(() => {
    showVaseHighlightsRef.current = showVaseHighlights;
  }, [showVaseHighlights]);

  useEffect(() => {
    onHudChangeRef.current = onHudChange;
    onInteractItemRef.current = onInteractItem;
    onInteractNeighborRef.current = onInteractNeighbor;
    onVaseSpotClickRef.current = onVaseSpotClick;
  }, [onHudChange, onInteractItem, onInteractNeighbor, onVaseSpotClick]);

  const charRef = useRef<CharacterState>(createInitialCharacter());
  const neighborsRef = useRef<NeighborState[]>(createInitialNeighbors());
  const cameraRef = useRef<CameraState>({
    x: charRef.current.x,
    y: charRef.current.y - 82,
    zoom: 1,
    mode: cameraMode,
  });
  const particlesRef = useRef<ParticleSystem>(new ParticleSystem());
  const keysRef = useRef<Set<string>>(new Set());
  const virtualInputRef = useRef<MoveInput>({
    left: false,
    right: false,
    up: false,
    down: false,
  });
  const viewportSizeRef = useRef<{ w: number; h: number }>({ w: 1280, h: 760 });
  const hoveredWorldRef = useRef<{ x: number; y: number } | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startClientX: number;
    startClientY: number;
    draggingChar: boolean;
    dragWorld: { x: number; y: number } | null;
  }>({
    active: false,
    pointerId: null,
    startClientX: 0,
    startClientY: 0,
    draggingChar: false,
    dragWorld: null,
  });

  const lastHudKeyRef = useRef<string>('');

  const getNearestIncludingNeighbor = (
    char: CharacterState,
    neighbors: NeighborState[]
  ): InteractableItem | null => {
    const staticItem = findNearestInteractable(char.floor, char.x);
    let closestNeighbor: NeighborState | null = null;
    let closestDist = Infinity;
    for (const n of neighbors) {
      if (isNearNeighbor(char.floor, char.x, n)) {
        const d = Math.abs(char.x - n.x);
        if (d < closestDist) {
          closestDist = d;
          closestNeighbor = n;
        }
      }
    }
    if (closestNeighbor) {
      const distStatic = staticItem ? Math.abs(char.x - staticItem.x) : Infinity;
      // Prioritize nearby neighbor when closer or player is carrying food to share
      if (houseStateRef.current.carryingFood || closestDist <= distStatic + 16) {
        const pronoun = closestNeighbor.id === 'xiaoyu' ? '他' : '她';
        return {
          id: `neighbor_${closestNeighbor.id}`,
          roomId: getRoomAtPosition(1, closestNeighbor.x).id,
          floor: 1,
          kind: 'neighbor_npc',
          name: `邻居${closestNeighbor.name}`,
          x: closestNeighbor.x,
          y: closestNeighbor.y,
          width: 44,
          height: 66,
          interactRadius: 72,
          actionLabelOn: `和${closestNeighbor.name}聊天 / 送${pronoun}回家`,
          actionLabelOff: `和邻居${closestNeighbor.name}打招呼（邀${pronoun}一起逛）`,
        };
      }
    }
    return staticItem;
  };

  const emitHudIfChanged = () => {
    const char = charRef.current;
    const neighbors = neighborsRef.current;
    const room = getRoomAtPosition(char.floor, char.x);
    const nearest = getNearestIncludingNeighbor(char, neighbors);
    const followingNames = neighbors.filter((n) => n.followingPlayer).map((n) => n.name);
    const key = `${char.floor}|${room.id}|${char.pose}|${char.activeItemId ?? ''}|${nearest?.id ?? ''}|${followingNames.join(',')}`;
    if (key !== lastHudKeyRef.current) {
      lastHudKeyRef.current = key;
      onHudChangeRef.current({
        floor: char.floor,
        room,
        pose: char.pose,
        activeItemId: char.activeItemId,
        nearestInteractable: nearest,
        followingNeighbors: followingNames,
      });
    }
  };

  const spawnSparkles = (x: number, y: number, color = '#F6C96E') => {
    const ps = particlesRef.current;
    for (let i = 0; i < 8; i++) {
      const ang = (Math.PI * 2 * i) / 8 + Math.random() * 0.4;
      const spd = 22 + Math.random() * 34;
      ps.spawn(
        'sparkle',
        x,
        y,
        Math.cos(ang) * spd,
        Math.sin(ang) * spd - 12,
        0.55 + Math.random() * 0.25,
        4 + Math.random() * 2.5,
        color
      );
    }
  };

  const spawnHearts = (x: number, y: number) => {
    const ps = particlesRef.current;
    for (let i = 0; i < 5; i++) {
      ps.spawn(
        'heart',
        x + (Math.random() - 0.5) * 26,
        y - Math.random() * 10,
        (Math.random() - 0.5) * 18,
        -26 - Math.random() * 14,
        1.15 + Math.random() * 0.35,
        9 + Math.random() * 3,
        i % 2 === 0 ? '#E86A7A' : '#F497A6'
      );
    }
  };

  const triggerPoseInteraction = (item: InteractableItem, char: CharacterState) => {
    if (
      item.characterPose === 'sit' ||
      item.characterPose === 'sleep' ||
      item.characterPose === 'swing' ||
      item.characterPose === 'bounce' ||
      item.characterPose === 'eat' ||
      item.characterPose === 'brush_wash'
    ) {
      char.path = [];
      char.x = item.poseX ?? item.x;
      char.y = item.poseY ?? FLOORS[char.floor].floorY;
      char.pose = item.characterPose;
      if (item.characterPose === 'eat') {
        char.facing = 1;
      }
      char.activeItemId = item.id;
      char.squashX = 1.16;
      char.squashY = 0.84;
      if (item.kind === 'dining_table' || item.kind === 'neighbor_tea') {
        onInteractItemRef.current(item, char);
        spawnSparkles(item.x, item.y - 36, '#F4D58D');
        emitHudIfChanged();
        return true;
      }
      const sitText =
        item.kind === 'park_bench'
          ? '在草坪吹吹风好惬意～'
          : item.id === 'neighbor_sofa'
          ? '邻居家窗边的沙发好舒服呀～'
          : '沙发真软呀～';
      const sleepText = item.id === 'tent_cot' ? '钻进帐篷睡袋好暖和…' : '眯一小会儿…';
      const emoteByPose: Record<'sit' | 'sleep' | 'swing' | 'bounce' | 'eat' | 'brush_wash', string> = {
        sit: sitText,
        sleep: sleepText,
        swing: '秋千荡得好高呀！',
        bounce: '蹦蹦跳跳真好玩！',
        eat: '厨房的饭真香呀！',
        brush_wash: '刷牙洗脸真清爽，咕噜咕噜！',
      };
      char.emoteText = emoteByPose[item.characterPose];
      char.emoteTimer = 2.6;
      soundEngine.playChime();
      spawnSparkles(char.x, char.y - 34, item.characterPose === 'brush_wash' ? '#9EE0F0' : '#F4D58D');
      emitHudIfChanged();
      return true;
    }
    return false;
  };

  const triggerNeighborChat = (char: CharacterState, neighbor: NeighborState) => {
    const outcome = interactWithNeighbor(neighbor, char.x, houseStateRef.current.carryingFood);
    char.facing = neighbor.x >= char.x ? 1 : -1;
    char.emoteText = outcome.playerEmote;
    char.emoteTimer = 2.6;
    char.squashX = 1.12;
    char.squashY = 0.9;
    soundEngine.playChime();
    spawnHearts((char.x + neighbor.x) / 2, neighbor.y - 54);
    onInteractNeighborRef.current(outcome);
    emitHudIfChanged();
  };

  const triggerInteraction = () => {
    const char = charRef.current;
    if (
      char.pose === 'sit' ||
      char.pose === 'sleep' ||
      char.pose === 'swing' ||
      char.pose === 'bounce' ||
      char.pose === 'eat' ||
      char.pose === 'brush_wash'
    ) {
      const wasEating = char.pose === 'eat';
      const wasBrushing = char.pose === 'brush_wash';
      char.pose = 'idle';
      char.y = FLOORS[char.floor].floorY;
      char.activeItemId = null;
      char.squashX = 0.88;
      char.squashY = 1.14;
      char.emoteText = wasBrushing
        ? '刷完牙洗完脸，干干净净真精神！'
        : wasEating
        ? '吃得饱饱的，继续逛逛！'
        : '下来继续玩！';
      char.emoteTimer = 2.0;
      soundEngine.playClick(480);
      emitHudIfChanged();
      return;
    }

    const nearest = getNearestIncludingNeighbor(char, neighborsRef.current);
    if (!nearest) return;

    if (nearest.kind === 'neighbor_npc') {
      const targetId = nearest.id.replace('neighbor_', '') as NeighborId;
      const targetNeighbor = neighborsRef.current.find((n) => n.id === targetId);
      if (targetNeighbor) {
        triggerNeighborChat(char, targetNeighbor);
      }
      return;
    }

    if (triggerPoseInteraction(nearest, char)) return;

    char.squashX = 1.12;
    char.squashY = 0.9;
    spawnSparkles(nearest.x, nearest.y - nearest.height * 0.65);
    onInteractItemRef.current(nearest, char);
    emitHudIfChanged();
  };

  useImperativeHandle(canvasHandleRef, () => ({
    goToPark: () => {
      const char = charRef.current;
      char.path = computePathToTarget(char.floor, char.x, 1, 188);
      char.emoteText = '去池塘边看小鸭子啦！';
      char.emoteTimer = 2.2;
      soundEngine.playChime();
    },
    goToTent: () => {
      const char = charRef.current;
      char.path = computePathToTarget(char.floor, char.x, 1, 456);
      char.emoteText = '走进大帐篷里刷牙洗脸、上卫生间！';
      char.emoteTimer = 2.4;
      soundEngine.playChime();
    },
    goToYard: () => {
      const char = charRef.current;
      char.path = computePathToTarget(char.floor, char.x, 1, 786);
      char.emoteText = '出门去游乐场玩啦！';
      char.emoteTimer = 2.0;
      soundEngine.playChime();
    },
    goToNeighbor: (id: NeighborId) => {
      const char = charRef.current;
      const neighbor = neighborsRef.current.find((n) => n.id === id) ?? neighborsRef.current[0];
      // Neighbor pauses and waves eagerly when you head over to visit!
      neighbor.targetX = neighbor.x;
      neighbor.waitTimer = Math.max(neighbor.waitTimer, 9);
      neighbor.waveTimer = Math.max(neighbor.waveTimer, 4);
      neighbor.facing = char.x >= neighbor.x ? 1 : -1;
      const targetX = clampXForFloor(1, neighbor.x > char.x ? neighbor.x - 30 : neighbor.x + 30);
      char.path = computePathToTarget(char.floor, char.x, 1, targetX);
      char.emoteText =
        id === 'xiaoyu'
          ? '去找邻居小宇参观同款三层小屋啦！'
          : '去找隔壁好邻居小晴串门啦！';
      char.emoteTimer = 2.4;
      soundEngine.playChime();
    },
    goToFloor: (floor: FloorNumber) => {
      const char = charRef.current;
      const building = getBuildingAtX(char.x);
      const offset = building === 'twin' ? TWIN_HOUSE_OFFSET_X : 0;
      const defaultXByFloor: Record<FloorNumber, number> = {
        1: 1310 + offset,
        2: 1588 + offset,
        3: 1744 + offset,
        4: CHIMNEY_SPEC.centerX + offset,
      };
      char.path = computePathToTarget(char.floor, char.x, floor, defaultXByFloor[floor]);
      if (floor === 4) {
        char.emoteText =
          building === 'twin'
            ? '顺着爬梯爬进小宇家同款烟囱里啦！'
            : '顺着烟囱爬梯爬进烟囱里啦！';
        char.emoteTimer = 2.4;
      }
      soundEngine.playClick(460 + floor * 70);
    },
    goToRoom: (roomId: RoomId) => {
      const room = ROOMS.find((r) => r.id === roomId);
      if (!room) return;
      const char = charRef.current;
      const midX = (room.minX + room.maxX) / 2;
      const centerX = clampXForFloor(room.floor, midX, midX);
      char.path = computePathToTarget(char.floor, char.x, room.floor, centerX);
      char.emoteText =
        room.id === 'park_pond'
          ? '去大草坪池塘逛逛！'
          : room.id === 'camping_tent'
          ? '走进露营大帐篷里洗漱休息！'
          : room.id === 'chimney_4f'
          ? '顺着楼梯爬进大烟囱里！'
          : room.id === 'twin_chimney_4f'
          ? '顺着楼梯爬进小宇家同款大烟囱里！'
          : room.id === 'dining'
          ? '去一楼餐厅准备吃饭啦！'
          : room.id === 'neighbor_yard'
          ? '去邻里小院看信箱和橘猫！'
          : room.id === 'neighbor_house'
          ? '去邻居小晴家茶室做客啦！'
          : room.isOutdoor
          ? '出门去院子玩啦！'
          : `去${room.shortName}看看！`;
      char.emoteTimer = 2.0;
      soundEngine.playClick(540);
    },
    interactCurrent: () => {
      triggerInteraction();
    },
    resetCharacter: () => {
      charRef.current = createInitialCharacter();
      neighborsRef.current = createInitialNeighbors();
      soundEngine.playChime();
      spawnSparkles(charRef.current.x, charRef.current.y - 30);
      emitHudIfChanged();
    },
    sparkleAt: (x: number, y: number, color?: string) => {
      spawnSparkles(x, y, color);
    },
    heartsAt: (x: number, y: number) => {
      spawnHearts(x, y);
    },
    setVirtualKey: (dir: keyof MoveInput, pressed: boolean) => {
      virtualInputRef.current[dir] = pressed;
    },
  }));

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let viewW = container.clientWidth || 1280;
    let viewH = container.clientHeight || 760;

    const snapCameraToCurrent = () => {
      const char = charRef.current;
      const effMode: CameraMode =
        gameStateRef.current === 'title' ? 'overview' : cameraModeRef.current;
      const target = computeCameraTarget(effMode, char.x, char.y, char.facing, viewW, viewH);
      cameraRef.current.mode = effMode;
      stepCamera(cameraRef.current, target, 1, true);
    };

    const resizeCanvas = () => {
      viewW = Math.max(320, container.clientWidth);
      viewH = Math.max(320, container.clientHeight);
      viewportSizeRef.current = { w: viewW, h: viewH };
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(viewW * dpr);
      canvas.height = Math.round(viewH * dpr);
      canvas.style.width = `${viewW}px`;
      canvas.style.height = `${viewH}px`;
    };

    resizeCanvas();
    snapCameraToCurrent();
    const ro = new ResizeObserver(resizeCanvas);
    ro.observe(container);

    const screenToWorld = (clientX: number, clientY: number): { x: number; y: number } => {
      const rect = canvas.getBoundingClientRect();
      const sx = clientX - rect.left;
      const sy = clientY - rect.top;
      const { w, h } = viewportSizeRef.current;
      return screenPointToWorld(sx, sy, w, h, cameraRef.current);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (gameStateRef.current !== 'playing') return;
      const code = e.code;
      if (
        code === 'ArrowLeft' ||
        code === 'ArrowRight' ||
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'KeyA' ||
        code === 'KeyD' ||
        code === 'KeyW' ||
        code === 'KeyS'
      ) {
        e.preventDefault();
        keysRef.current.add(code);
      } else if ((code === 'KeyE' || code === 'Space') && !e.repeat) {
        e.preventDefault();
        triggerInteraction();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };

    const clearHeldKeys = () => {
      keysRef.current.clear();
      virtualInputRef.current = { left: false, right: false, up: false, down: false };
    };

    const handleVisibility = () => {
      if (document.hidden) clearHeldKeys();
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (gameStateRef.current !== 'playing') return;
      const world = screenToWorld(e.clientX, e.clientY);
      const char = charRef.current;

      // Check if clicking directly on the character to start dragging
      const nearChar =
        Math.abs(world.x - char.x) <= 28 &&
        world.y >= char.y - 68 &&
        world.y <= char.y + 10;

      dragStateRef.current = {
        active: true,
        pointerId: e.pointerId,
        startClientX: e.clientX,
        startClientY: e.clientY,
        draggingChar: nearChar,
        dragWorld: nearChar ? world : null,
      };
      if (nearChar) {
        canvas.setPointerCapture(e.pointerId);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      const world = screenToWorld(e.clientX, e.clientY);
      hoveredWorldRef.current = world;
      const ds = dragStateRef.current;
      if (ds.active && ds.draggingChar) {
        ds.dragWorld = world;
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (gameStateRef.current !== 'playing') return;
      const ds = dragStateRef.current;
      if (!ds.active || (ds.pointerId !== null && e.pointerId !== ds.pointerId)) {
        return;
      }
      const world = screenToWorld(e.clientX, e.clientY);

      if (ds.active && ds.draggingChar) {
        const movedDist = Math.hypot(
          e.clientX - ds.startClientX,
          e.clientY - ds.startClientY
        );
        if (movedDist > 12) {
          // Drop character onto target room or outdoor spot
          const target = resolveHouseClickTarget(world.x, world.y);
          if (target) {
            const char = charRef.current;
            char.floor = target.floor;
            char.x = target.x;
            char.y = FLOORS[target.floor].floorY;
            char.path = [];
            char.pose = 'idle';
            char.activeItemId = null;
            char.squashX = 1.2;
            char.squashY = 0.82;
            const rm = getRoomAtPosition(char.floor, char.x);
            char.emoteText = `来到${rm.shortName}啦！`;
            char.emoteTimer = 1.8;
            soundEngine.playChime();
            spawnSparkles(char.x, char.y - 24);
            emitHudIfChanged();
          }
        }
        if (ds.pointerId !== null && canvas.hasPointerCapture(ds.pointerId)) {
          canvas.releasePointerCapture(ds.pointerId);
        }
        dragStateRef.current = {
          active: false,
          pointerId: null,
          startClientX: 0,
          startClientY: 0,
          draggingChar: false,
          dragWorld: null,
        };
        return;
      }

      dragStateRef.current.active = false;
      dragStateRef.current.draggingChar = false;
      dragStateRef.current.dragWorld = null;

      // 1. Check if clicking a front doorway vase pedestal directly
      for (let i = 0; i < VASE_SPOTS.length; i++) {
        const spot = VASE_SPOTS[i];
        if (
          Math.abs(world.x - spot.x) <= 22 &&
          world.y >= spot.y - spot.pedestalHeight - 54 &&
          world.y <= spot.y + 8
        ) {
          onVaseSpotClickRef.current(i);
          spawnSparkles(spot.x, spot.y - spot.pedestalHeight - 24, '#E892A2');
          return;
        }
      }

      // 1b. Check if clicking directly on Neighbor Xiaoqing or Neighbor Xiaoyu!
      const char = charRef.current;
      for (const neighbor of neighborsRef.current) {
        if (
          Math.abs(world.x - neighbor.x) <= 28 &&
          world.y >= neighbor.y - 68 &&
          world.y <= neighbor.y + 20
        ) {
          if (isNearNeighbor(char.floor, char.x, neighbor)) {
            triggerNeighborChat(char, neighbor);
            return;
          }
          neighbor.targetX = neighbor.x;
          neighbor.waitTimer = Math.max(neighbor.waitTimer, 8);
          const targetX = clampXForFloor(1, neighbor.x > char.x ? neighbor.x - 30 : neighbor.x + 30);
          char.path = computePathToTarget(char.floor, char.x, 1, targetX);
          char.emoteText = `去找邻居${neighbor.name}聊天！`;
          char.emoteTimer = 2.0;
          soundEngine.playClick(560);
          return;
        }
      }

      // 2. Check if clicking directly on an interactive piece of furniture or outdoor toy
      for (const item of INTERACTABLES) {
        if (
          Math.abs(world.x - item.x) <= item.width / 2 + 12 &&
          world.y >= item.y - item.height - 10 &&
          world.y <= item.y + 18
        ) {
          if (char.floor === item.floor && Math.abs(char.x - item.x) <= item.interactRadius + 24) {
            if (triggerPoseInteraction(item, char)) return;
            onInteractItemRef.current(item, char);
            spawnSparkles(item.x, item.y - item.height * 0.65);
            emitHudIfChanged();
            return;
          }
          // Otherwise walk straight to that item!
          char.path = computePathToTarget(char.floor, char.x, item.floor, item.x);
          soundEngine.playClick(520);
          return;
        }
      }

      // 3. Otherwise walk/climb to the clicked spot anywhere in the spacious world!
      const target = resolveHouseClickTarget(world.x, world.y);
      if (target) {
        char.path = computePathToTarget(char.floor, char.x, target.floor, target.x);
        soundEngine.playClick(460);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', clearHeldKeys);
    document.addEventListener('visibilitychange', handleVisibility);
    canvas.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);

    let rafId = 0;
    let paceTimerId: number | null = null;
    let disposed = false;
    let lastTs = performance.now();
    let elapsed = 0;
    let ambientTimer = 0;
    let zzzTimer = 0;

    // Emit initial HUD snapshot once
    emitHudIfChanged();

    const scheduleNextFrame = (drawMs: number, rawDt: number) => {
      if (disposed) return;
      if (drawMs > 5 || rawDt > 0.032) {
        const yieldMs = Math.min(180, Math.max(58, Math.round(Math.max(drawMs, rawDt * 1000) * 2.1)));
        paceTimerId = window.setTimeout(() => {
          paceTimerId = null;
          if (!disposed) rafId = requestAnimationFrame(loop);
        }, yieldMs);
      } else {
        rafId = requestAnimationFrame(loop);
      }
    };

    const loop = (now: number) => {
      if (disposed) return;
      const frameStart = performance.now();
      const rawDt = (now - lastTs) / 1000;
      lastTs = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.08);

      const stateMode = gameStateRef.current;
      const house = houseStateRef.current;
      const char = charRef.current;
      const particles = particlesRef.current;

      if (stateMode !== 'paused') {
        elapsed += dt;
        ambientTimer += dt;

        // Ambient chimney smoke, simmering stove steam, dining/carried food steam, bath bubbles, bubble machine & pond!
        if (ambientTimer >= 0.38) {
          ambientTimer = 0;
          // Chimney smoke puff above climbable cutaway rooftop chimney
          particles.spawn(
            'smoke',
            CHIMNEY_SPEC.centerX,
            CHIMNEY_SPEC.topY - 4,
            8 + Math.random() * 6,
            -22 - Math.random() * 8,
            2.4,
            house.chimneyRingTimer > 0 ? 10 : 7,
            house.isNight ? '#CBD5E1' : '#FFFFFF'
          );
          // Cozy gentle smoke curl from Neighbor Xiaoqing's cottage mini chimney!
          particles.spawn(
            'smoke',
            2852,
            378,
            6 + Math.random() * 4,
            -18 - Math.random() * 6,
            2.1,
            5.5,
            house.isNight ? '#CBD5E1' : '#FFFFFF'
          );
          // Chimney smoke puff above Neighbor Xiaoyu's identical rooftop chimney!
          particles.spawn(
            'smoke',
            TWIN_CHIMNEY_SPEC.centerX,
            TWIN_CHIMNEY_SPEC.topY - 4,
            8 + Math.random() * 6,
            -22 - Math.random() * 8,
            2.4,
            house.chimneyRingTimer > 0 ? 10 : 7,
            house.isNight ? '#CBD5E1' : '#FFFFFF'
          );
          if (house.stoveLit['stove_1f']) {
            particles.spawn('steam', 1684, FLOORS[1].floorY - 66, 2, -20, 1.3, 4.5, '#FFFFFF');
          }
          if (house.stoveLit['stove_2f']) {
            particles.spawn('steam', 1854, FLOORS[2].floorY - 66, 2, -20, 1.3, 4.5, '#FFFFFF');
          }
          if (house.diningDishes.length > 0) {
            particles.spawn('steam', 1546 + (Math.random() - 0.5) * 24, FLOORS[1].floorY - 48, 1.5, -16, 1.1, 3.6, '#FFFFFF');
          }
          if (house.carryingFood) {
            particles.spawn(
              'steam',
              char.x + char.facing * 15,
              char.y - 34,
              1.5,
              -16,
              0.9,
              3.2,
              '#FFFFFF'
            );
          }
          if (house.bathBubbles) {
            particles.spawn(
              'bubble',
              1136 + Math.random() * 72,
              FLOORS[2].floorY - 40,
              0,
              -16 - Math.random() * 8,
              1.6,
              3 + Math.random() * 2.5,
              '#FFFFFF'
            );
          }
          if (house.bubbleMachineOn) {
            const palette = ['#8ED4F0', '#F6B6C9', '#F9DE86', '#9EE2B4', '#D2B8F4'];
            const col = palette[Math.floor(Math.random() * palette.length)];
            particles.spawn(
              'bubble',
              876,
              FLOORS[1].floorY - 42,
              -18 - Math.random() * 24,
              -24 - Math.random() * 18,
              2.6 + Math.random() * 0.9,
              4.2 + Math.random() * 3.8,
              col
            );
          }
          if (house.duckFeedTimer > 0) {
            particles.spawn(
              'sparkle',
              128 + Math.random() * 44,
              FLOORS[1].floorY + 2,
              (Math.random() - 0.5) * 20,
              -24 - Math.random() * 14,
              0.7,
              4.2,
              '#B3E7F5'
            );
          }
          if (char.pose === 'brush_wash') {
            // Minty fresh bubbles & water sparkles while brushing teeth and washing face!
            particles.spawn(
              'bubble',
              char.x + (Math.random() - 0.5) * 16,
              char.y - 44,
              (Math.random() - 0.5) * 16,
              -22 - Math.random() * 10,
              1.1,
              3.2 + Math.random() * 2,
              '#9EE4F5'
            );
            particles.spawn(
              'sparkle',
              char.x + (Math.random() - 0.5) * 18,
              char.y - 40,
              (Math.random() - 0.5) * 14,
              -16,
              0.6,
              3.6,
              '#FFFFFF'
            );
          }
        }

        if (stateMode === 'playing' && !dragStateRef.current.draggingChar) {
          const keys = keysRef.current;
          const virt = virtualInputRef.current;
          const moveInput: MoveInput = {
            left: keys.has('ArrowLeft') || keys.has('KeyA') || virt.left,
            right: keys.has('ArrowRight') || keys.has('KeyD') || virt.right,
            up: keys.has('ArrowUp') || keys.has('KeyW') || virt.up,
            down: keys.has('ArrowDown') || keys.has('KeyS') || virt.down,
          };

          const stepRes = stepCharacterMovement(char, moveInput, dt);
          if (stepRes.steppedFoot) {
            soundEngine.playFootstep(char.pose === 'climb');
            if (char.pose === 'walk') {
              particles.spawn(
                'dust',
                char.x - char.facing * 5,
                char.y - 2,
                -char.facing * 12,
                -8,
                0.35,
                3,
                '#E5D5BE'
              );
            }
          }
          if (stepRes.changedFloor) {
            soundEngine.playClick(580);
          }

          if (char.pose === 'sleep') {
            zzzTimer += dt;
            if (zzzTimer >= 1.15) {
              zzzTimer = 0;
              particles.spawn(
                'zzz',
                char.x - 8,
                char.y - 26,
                8,
                -22,
                1.6,
                13,
                house.isNight ? '#F8DE9B' : '#6A4E38'
              );
            }
          } else {
            zzzTimer = 0;
          }
        }

        // Step all living Neighbor NPCs (邻居小晴 & 邻居小宇)!
        const playerRoom = getRoomAtPosition(char.floor, char.x);
        let followSlot = 0;
        for (const neighbor of neighborsRef.current) {
          stepNeighborNpc(
            neighbor,
            char.floor,
            char.x,
            playerRoom.id,
            dt,
            neighbor.followingPlayer ? followSlot++ : 0
          );
        }

        if (stateMode === 'playing') {
          emitHudIfChanged();
        }

        particles.update(dt);
      }

      // Update smooth mobile-game-style Follow Camera (tracks character seamlessly everywhere!)
      const effectiveMode: CameraMode =
        stateMode === 'title' ? 'overview' : cameraModeRef.current;
      const focusX =
        dragStateRef.current.draggingChar && dragStateRef.current.dragWorld
          ? dragStateRef.current.dragWorld.x
          : char.x;
      const focusY =
        dragStateRef.current.draggingChar && dragStateRef.current.dragWorld
          ? dragStateRef.current.dragWorld.y
          : char.y;
      const camTarget = computeCameraTarget(
        effectiveMode,
        focusX,
        focusY,
        char.facing,
        viewW,
        viewH
      );
      cameraRef.current.mode = effectiveMode;
      stepCamera(cameraRef.current, camTarget, Math.max(dt, 0.016), false);

      // Render high-DPI frame with dynamic camera transform
      const cam = cameraRef.current;
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = house.isNight ? '#1A2538' : '#DAE8E7';
      ctx.fillRect(0, 0, viewW, viewH);

      ctx.translate(viewW / 2, viewH / 2);
      ctx.scale(cam.zoom, cam.zoom);
      ctx.translate(-cam.x, -cam.y);

      const nearest =
        stateMode === 'playing' ? getNearestIncludingNeighbor(char, neighborsRef.current) : null;

      const halfWorldW = viewW / (2 * cam.zoom) + 32;
      const halfWorldH = viewH / (2 * cam.zoom) + 32;

      renderHouseScene(ctx, {
        time: elapsed,
        character: char,
        neighbors: neighborsRef.current,
        house,
        nearestInteractable: nearest,
        hoveredWorld: hoveredWorldRef.current,
        isDraggingChar: dragStateRef.current.draggingChar,
        dragWorld: dragStateRef.current.dragWorld,
        showVaseHighlights: showVaseHighlightsRef.current,
        hideEmote: stateMode === 'title',
        particles,
        visibleWorldRect: {
          left: cam.x - halfWorldW,
          right: cam.x + halfWorldW,
          top: cam.y - halfWorldH,
          bottom: cam.y + halfWorldH,
        },
      });

      ctx.restore();

      const drawMs = performance.now() - frameStart;
      scheduleNextFrame(drawMs, rawDt);
    };

    rafId = requestAnimationFrame(loop);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      if (paceTimerId !== null) window.clearTimeout(paceTimerId);
      ro.disconnect();
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', clearHeldKeys);
      document.removeEventListener('visibilitychange', handleVisibility);
      canvas.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, []);

  return (
    <div ref={containerRef} className="fixed inset-0 h-full w-full overflow-hidden">
      <canvas
        ref={canvasRef}
        data-testid="house-canvas"
        aria-label="宽阔室外草坪与三层方屋三角顶互动场景，镜头自动跟随小人移动"
        className="block h-full w-full cursor-pointer touch-none"
      />
    </div>
  );
};
