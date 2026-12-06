import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { HouseCanvas, HouseCanvasHandle, HudSnapshot } from './components/HouseCanvas';
import { PauseModal } from './components/PauseModal';
import { TitleOverlay } from './components/TitleOverlay';
import { CameraMode } from './game/camera';
import {
  CHIMNEY_SPEC,
  FOOD_DISHES,
  FloorNumber,
  HouseInteractiveState,
  InteractableItem,
  ROOMS,
  RoomId,
  VASE_SPOTS,
  VASE_STYLES,
  VaseStyleId,
  createInitialInteractiveState,
} from './game/houseLayout';
import { CharacterState, MoveInput } from './game/navigation';
import { NeighborId, NeighborInteractOutcome } from './game/neighbor';
import { soundEngine } from './game/sound';

type GameState = 'title' | 'playing' | 'paused';

function hasAutostartFlag(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('autostart') === '1';
}

export default function App() {
  const [gameState, setGameState] = useState<GameState>(() =>
    hasAutostartFlag() ? 'playing' : 'title'
  );
  const [cameraMode, setCameraMode] = useState<CameraMode>('follow');
  const [houseState, setHouseState] = useState<HouseInteractiveState>(() =>
    createInitialInteractiveState()
  );
  const [hud, setHud] = useState<HudSnapshot>({
    floor: 1,
    room: ROOMS.find((r) => r.id === 'entrance') ?? ROOMS[2],
    pose: 'idle',
    activeItemId: null,
    nearestInteractable: null,
    followingNeighbors: [],
  });
  const [exploredRooms, setExploredRooms] = useState<Set<RoomId>>(() => new Set(['entrance']));
  const [muted, setMuted] = useState(false);
  const [vaseTrayOpen, setVaseTrayOpen] = useState(false);
  const [selectedVaseSpot, setSelectedVaseSpot] = useState(2);

  const canvasHandleRef = useRef<HouseCanvasHandle | null>(null);

  // Mirror state machine cleanly to document.body.dataset.state
  useEffect(() => {
    document.body.dataset.state = gameState;
  }, [gameState]);

  const handleStart = useCallback(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    soundEngine.playChime();
    setGameState('playing');
  }, []);

  // Global keyboard shortcuts: Enter/Space on title -> start; Escape/P -> toggle pause
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (gameState === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        handleStart();
        return;
      }
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (gameState === 'playing') {
          e.preventDefault();
          setGameState('paused');
        } else if (gameState === 'paused') {
          e.preventDefault();
          setGameState('playing');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gameState, handleStart]);

  const handleHudChange = useCallback((snapshot: HudSnapshot) => {
    setHud(snapshot);
    setExploredRooms((prev) => {
      if (prev.has(snapshot.room.id)) return prev;
      const next = new Set(prev);
      next.add(snapshot.room.id);
      return next;
    });
  }, []);

  const handleInteractItem = useCallback((item: InteractableItem, char: CharacterState) => {
    if (item.kind === 'vase_porch') {
      setVaseTrayOpen(true);
      char.emoteText = '挑一个花瓶摆在门口吧！';
      char.emoteTimer = 2.0;
      soundEngine.playVaseClink();
      return;
    }

    if (item.kind === 'duck_pond') {
      char.emoteText = '小鸭子快来吃点心啦，嘎嘎！';
      char.emoteTimer = 2.4;
      soundEngine.playChime();
      canvasHandleRef.current?.sparkleAt(148, 704, '#8ED4F0');
      setHouseState((prev) => ({ ...prev, duckFeedTimer: 3.4 }));
      window.setTimeout(() => {
        setHouseState((prev) => ({ ...prev, duckFeedTimer: 0 }));
      }, 3400);
      return;
    }

    if (item.kind === 'puppy') {
      char.emoteText = '豆豆好乖呀，汪汪！';
      char.emoteTimer = 2.2;
      soundEngine.playChime();
      canvasHandleRef.current?.heartsAt(958, 678);
      setHouseState((prev) => ({ ...prev, puppyHappyTimer: 3.2 }));
      window.setTimeout(() => {
        setHouseState((prev) => ({ ...prev, puppyHappyTimer: 0 }));
      }, 3200);
      return;
    }

    if (item.kind === 'chimney_peek') {
      char.emoteText = '在烟囱里吹出一个大烟圈！呼——';
      char.emoteTimer = 2.6;
      soundEngine.playChime();
      canvasHandleRef.current?.sparkleAt(item.x, CHIMNEY_SPEC.topY - 8, '#FFFFFF');
      setHouseState((prev) => ({ ...prev, chimneyRingTimer: 2.8 }));
      window.setTimeout(() => {
        setHouseState((prev) => ({ ...prev, chimneyRingTimer: 0 }));
      }, 2800);
      return;
    }

    if (item.kind === 'cat') {
      char.emoteText = '橘宝呼噜呼噜的，毛茸茸好可爱！';
      char.emoteTimer = 2.4;
      soundEngine.playChime();
      canvasHandleRef.current?.heartsAt(2384, 686);
      setHouseState((prev) => ({ ...prev, catHappyTimer: 3.2 }));
      window.setTimeout(() => {
        setHouseState((prev) => ({ ...prev, catHappyTimer: 0 }));
      }, 3200);
      return;
    }

    setHouseState((prev) => {
      if (item.kind === 'mailbox') {
        const postcards = [
          '小晴的明信片：「隔壁好邻居，我烤了草莓蛋糕，快来我家喝茶！」',
          '小晴的便签：「你门口摆的花瓶超好看，路过心情都变好啦！」',
          '小晴的纸条：「橘宝在信箱旁晒太阳，可以来摸摸它哦～」',
        ];
        const nextIdx = prev.mailboxOpen ? (prev.mailboxLetterIdx + 1) % postcards.length : 0;
        char.emoteText = postcards[nextIdx];
        char.emoteTimer = 3.4;
        soundEngine.playChime();
        return { ...prev, mailboxOpen: true, mailboxLetterIdx: nextIdx };
      }

      if (item.kind === 'neighbor_tea') {
        char.emoteText = '邻居小晴的草莓蛋糕和花果茶太美味啦！';
        char.emoteTimer = 2.6;
        soundEngine.playChime();
        canvasHandleRef.current?.heartsAt(2636, 668);
        return {
          ...prev,
          neighborCakeCount: Math.max(1, prev.neighborCakeCount),
          mealsEaten: prev.mealsEaten + 1,
        };
      }

      if (item.kind === 'gramophone') {
        const nextOn = !prev.gramophoneOn;
        char.emoteText = nextOn ? '邻居家黑胶唱片机响起轻快旋律～' : '暂停唱片机歇一会儿';
        char.emoteTimer = 2.2;
        soundEngine.playClick(nextOn ? 660 : 410);
        return { ...prev, gramophoneOn: nextOn };
      }
      if (item.kind === 'food_tray') {
        const currentIdx = prev.carryingFood
          ? FOOD_DISHES.findIndex((d) => d.id === prev.carryingFood)
          : item.id === 'kitchen_food_2f' || item.id === 'twin_kitchen_food_2f'
          ? 0
          : -1;
        const nextDish = FOOD_DISHES[(currentIdx + 1) % FOOD_DISHES.length];
        char.emoteText = `端起热腾腾的${nextDish.name}，去餐厅吃或请邻居吃吧！`;
        char.emoteTimer = 2.6;
        soundEngine.playChime();
        return { ...prev, carryingFood: nextDish.id };
      }

      if (item.kind === 'dining_table') {
        if (prev.carryingFood) {
          const served = FOOD_DISHES.find((d) => d.id === prev.carryingFood) ?? FOOD_DISHES[0];
          const nextDishes = [...prev.diningDishes, served.id].slice(-3);
          char.emoteText = `把${served.name}端上饭桌开吃啦，真香！`;
          char.emoteTimer = 2.6;
          soundEngine.playChime();
          canvasHandleRef.current?.heartsAt(item.x, 668);
          return {
            ...prev,
            carryingFood: null,
            diningDishes: nextDishes,
            mealsEaten: prev.mealsEaten + 1,
          };
        }
        if (prev.diningDishes.length > 0) {
          char.emoteText = '啊呜啊呜，厨房做的热饭真好吃！';
          char.emoteTimer = 2.4;
          soundEngine.playChime();
          canvasHandleRef.current?.heartsAt(item.x, 668);
          return { ...prev, mealsEaten: prev.mealsEaten + 1 };
        }
        char.emoteText = '先去厨房端一碗热饭来餐厅吃吧！';
        char.emoteTimer = 2.4;
        soundEngine.playClick(520);
        return prev;
      }

      if (item.kind === 'picnic_tent') {
        const nextLamp = !prev.tentLampOn;
        char.emoteText = nextLamp ? '露营帐篷的暖灯亮啦！' : '关掉帐篷暖灯省电～';
        char.emoteTimer = 2.0;
        soundEngine.playClick(nextLamp ? 640 : 420);
        return { ...prev, tentLampOn: nextLamp };
      }

      if (item.kind === 'bubble_machine') {
        const nextOn = !prev.bubbleMachineOn;
        char.emoteText = nextOn ? '哇，好多彩色大泡泡！' : '泡泡机休息一下～';
        char.emoteTimer = 2.0;
        soundEngine.playClick(nextOn ? 680 : 420);
        return { ...prev, bubbleMachineOn: nextOn };
      }

      if (item.kind === 'tv') {
        if (!prev.tvOn) {
          char.emoteText = '打开电视机！';
          char.emoteTimer = 1.8;
          soundEngine.playClick(640);
          return { ...prev, tvOn: true };
        }
        const nextChannel = prev.tvChannel + 1;
        if (nextChannel % 4 === 3) {
          char.emoteText = '关上电视机省点电～';
          char.emoteTimer = 1.8;
          soundEngine.playClick(380);
          return { ...prev, tvOn: false, tvChannel: 0 };
        }
        const chNames = ['风景频道', '壁炉频道', '水族频道'];
        char.emoteText = `换台：${chNames[nextChannel % 3]}`;
        char.emoteTimer = 1.8;
        soundEngine.playClick(680);
        return { ...prev, tvChannel: nextChannel };
      }

      if (item.kind === 'cabinet') {
        const nextOpen = !prev.openCabinets[item.id];
        char.emoteText = nextOpen ? `打开了${item.name}！` : `关好了${item.name}`;
        char.emoteTimer = 1.8;
        soundEngine.playClick(nextOpen ? 560 : 420);
        return {
          ...prev,
          openCabinets: { ...prev.openCabinets, [item.id]: nextOpen },
        };
      }

      if (item.kind === 'stove') {
        const nextLit = !prev.stoveLit[item.id];
        char.emoteText = nextLit ? '炖一锅暖呼呼的热汤！' : '关火啦，好香～';
        char.emoteTimer = 2.0;
        soundEngine.playClick(nextLit ? 600 : 400);
        return {
          ...prev,
          stoveLit: { ...prev.stoveLit, [item.id]: nextLit },
        };
      }

      if (item.kind === 'bathtub') {
        const nextBubbles = !prev.bathBubbles;
        char.emoteText = nextBubbles ? '放满温热泡泡水！' : '泡泡放完啦';
        char.emoteTimer = 2.0;
        soundEngine.playChime();
        return { ...prev, bathBubbles: nextBubbles };
      }

      if (item.kind === 'toilet') {
        char.emoteText =
          item.id === 'tent_toilet'
            ? '帐篷里的卫生间真方便，冲得干干净净！'
            : '哗啦啦冲干净啦～';
        char.emoteTimer = 2.0;
        soundEngine.playClick(500);
        return {
          ...prev,
          toiletFlushTick: {
            ...prev.toiletFlushTick,
            [item.id]: (prev.toiletFlushTick[item.id] ?? 0) + 1,
          },
        };
      }

      if (item.kind === 'crate') {
        const nextLamp = !prev.warehouseLampOn;
        char.emoteText = nextLamp ? '仓库暖灯亮起来啦！' : '关掉仓库吊灯';
        char.emoteTimer = 1.8;
        soundEngine.playClick(nextLamp ? 620 : 410);
        return { ...prev, warehouseLampOn: nextLamp };
      }

      if (item.kind === 'front_door') {
        const nextDoor = !prev.frontDoorOpen;
        char.emoteText = nextDoor ? '敞开大门迎清风！' : '轻轻关上大门';
        char.emoteTimer = 1.8;
        soundEngine.playClick(nextDoor ? 500 : 380);
        return { ...prev, frontDoorOpen: nextDoor };
      }

      return prev;
    });
  }, []);

  const handleInteractNeighbor = useCallback((outcome: NeighborInteractOutcome) => {
    setHouseState((prev) => ({
      ...prev,
      carryingFood: outcome.fedDish ? null : prev.carryingFood,
      neighborCakeCount:
        outcome.fedDish && outcome.neighborId === 'xiaoqing'
          ? Math.min(3, prev.neighborCakeCount + 1)
          : prev.neighborCakeCount,
      neighborFriendship: outcome.friendship,
    }));
  }, []);

  const handlePlaceVase = useCallback((spotIdx: number, styleId: VaseStyleId | null) => {
    setHouseState((prev) => {
      const nextVases = [...prev.vases];
      nextVases[spotIdx] = styleId;
      return { ...prev, vases: nextVases };
    });
    const spot = VASE_SPOTS[spotIdx];
    if (spot) {
      canvasHandleRef.current?.sparkleAt(spot.x, spot.y - spot.pedestalHeight - 24, '#F4C96B');
    }
    soundEngine.playVaseClink();
  }, []);

  const handleVaseSpotClick = useCallback((spotIdx: number) => {
    setSelectedVaseSpot(spotIdx);
    setVaseTrayOpen(true);
    setHouseState((prev) => {
      const current = prev.vases[spotIdx];
      const currentIdx = current ? VASE_STYLES.findIndex((s) => s.id === current) : -1;
      const nextStyle =
        currentIdx === VASE_STYLES.length - 1 ? null : VASE_STYLES[currentIdx + 1].id;
      const nextVases = [...prev.vases];
      nextVases[spotIdx] = nextStyle;
      return { ...prev, vases: nextVases };
    });
    soundEngine.playVaseClink();
  }, []);

  const handleToggleCameraMode = useCallback(() => {
    setCameraMode((prev) => (prev === 'follow' ? 'overview' : 'follow'));
    soundEngine.playClick(560);
  }, []);

  const handleToggleNight = useCallback(() => {
    setHouseState((prev) => ({ ...prev, isNight: !prev.isNight }));
    soundEngine.playClick(540);
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.muted = next;
      return next;
    });
  }, []);

  const handleResetAll = useCallback(() => {
    setHouseState(createInitialInteractiveState());
    setExploredRooms(new Set(['entrance']));
    setVaseTrayOpen(false);
    setCameraMode('follow');
    canvasHandleRef.current?.resetCharacter();
    setGameState('playing');
  }, []);

  const handleGoPark = useCallback(() => {
    canvasHandleRef.current?.goToPark();
  }, []);

  const handleGoTent = useCallback(() => {
    canvasHandleRef.current?.goToTent();
  }, []);

  const handleGoYard = useCallback(() => {
    canvasHandleRef.current?.goToYard();
  }, []);

  const handleGoNeighbor = useCallback((id: NeighborId) => {
    canvasHandleRef.current?.goToNeighbor(id);
  }, []);

  const handleSelectFloor = useCallback((floor: FloorNumber) => {
    canvasHandleRef.current?.goToFloor(floor);
  }, []);

  const handleSelectRoom = useCallback((roomId: RoomId) => {
    canvasHandleRef.current?.goToRoom(roomId);
  }, []);

  const handleVirtualKey = useCallback((dir: keyof MoveInput, pressed: boolean) => {
    canvasHandleRef.current?.setVirtualKey(dir, pressed);
  }, []);

  return (
    <main className="relative h-full w-full overflow-hidden">
      <HouseCanvas
        gameState={gameState}
        cameraMode={cameraMode}
        houseState={houseState}
        showVaseHighlights={vaseTrayOpen}
        onHudChange={handleHudChange}
        onInteractItem={handleInteractItem}
        onInteractNeighbor={handleInteractNeighbor}
        onVaseSpotClick={handleVaseSpotClick}
        canvasHandleRef={canvasHandleRef}
      />

      {gameState === 'title' && <TitleOverlay onStart={handleStart} />}

      {gameState === 'playing' && (
        <GameHud
          hud={hud}
          houseState={houseState}
          cameraMode={cameraMode}
          exploredCount={exploredRooms.size}
          muted={muted}
          vaseTrayOpen={vaseTrayOpen}
          selectedVaseSpot={selectedVaseSpot}
          onGoPark={handleGoPark}
          onGoTent={handleGoTent}
          onGoYard={handleGoYard}
          onGoNeighbor={handleGoNeighbor}
          onSelectFloor={handleSelectFloor}
          onSelectRoom={handleSelectRoom}
          onToggleCameraMode={handleToggleCameraMode}
          onInteract={() => canvasHandleRef.current?.interactCurrent()}
          onToggleNight={handleToggleNight}
          onToggleMute={handleToggleMute}
          onToggleVaseTray={() => setVaseTrayOpen((v) => !v)}
          onSelectVaseSpot={setSelectedVaseSpot}
          onPlaceVase={handlePlaceVase}
          onResetCharacter={() => canvasHandleRef.current?.resetCharacter()}
          onPause={() => setGameState('paused')}
          onVirtualKey={handleVirtualKey}
        />
      )}

      {gameState === 'paused' && (
        <PauseModal
          exploredCount={exploredRooms.size}
          placedVaseCount={houseState.vases.filter(Boolean).length}
          onResume={() => setGameState('playing')}
          onReset={handleResetAll}
          onReturnTitle={() => {
            setVaseTrayOpen(false);
            setGameState('title');
          }}
        />
      )}
    </main>
  );
}
