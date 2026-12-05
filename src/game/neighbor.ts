import {
  FLOORS,
  FOOD_DISHES,
  FoodDishId,
  NEIGHBOR_HOUSE,
  RoomId,
} from './houseLayout';

export type NeighborPose = 'idle' | 'walk' | 'wave' | 'happy';

export interface NeighborState {
  name: string;
  x: number;
  y: number;
  facing: 1 | -1;
  pose: NeighborPose;
  walkCycle: number;
  targetX: number;
  waitTimer: number;
  waveTimer: number;
  happyTimer: number;
  greetCooldown: number;
  emoteText: string | null;
  emoteTimer: number;
  followingPlayer: boolean;
  friendship: number;
  chatIndex: number;
  lastReactedRoom: RoomId | null;
}

export const NEIGHBOR_WALK_SPEED = 118; // cozy leisurely stroll speed
export const NEIGHBOR_FOLLOW_SPEED = 196; // keeps up happily when hanging out together
export const NEIGHBOR_INTERACT_RADIUS = 72;

const PATROL_SPOTS = [
  { x: 2268, label: '花园侧门旁', line: '花坛里的绣球花开得真好看呀～' },
  { x: 2362, label: '信箱与橘宝旁', line: '橘宝，今天也要乖乖晒太阳哦！' },
  { x: 2518, label: '邻居家门廊', line: '随时欢迎隔壁好邻居来串门呀！' },
  { x: 2616, label: '邻居家茶桌', line: '刚泡好一壶花果茶，香气扑鼻～' },
  { x: 2764, label: '唱片机书架旁', line: '放一张轻音乐唱片，好舒服呀！' },
] as const;

const GREETING_LINES = [
  '邻居你好呀！快进我家喝杯热茶、吃块草莓蛋糕吧～',
  '好开心见到你！要不要我跟你一起去逛逛你家院子？',
  '你门口摆的花瓶真漂亮，我天天路过都在夸呢！',
  '我家小猫橘宝可喜欢你了，记得摸摸它哦！',
];

const FOLLOW_START_LINES = [
  '好呀！我跟你一起去串门逛逛～',
  '太棒啦！你在前面带路，我紧跟着你！',
  '出发咯！好想去看看你家院子和客厅呀！',
];

const FOLLOW_END_LINES = [
  '今天跟你玩得真开心！我先回邻居家泡茶啦，随时来找我～',
  '逛得好满足呀！我回隔壁屋里烤点新饼干，一会儿再来玩！',
];

const ROOM_FOLLOW_REACTIONS: Partial<Record<RoomId, string>> = {
  yard: '哇！你家院子的秋千和彩色泡泡机太好玩啦！',
  camping_tent: '这个大帐篷好厉害，里面还能刷牙洗脸呢！',
  park_pond: '池塘里的小鸭子圆滚滚的，好可爱呀！',
  entrance: '你家大门口的花瓶摆得真有品位！',
  living: '你家客厅真温馨，沙发看着软乎乎的！',
  dining: '哇，一楼餐厅闻起来好香呀！',
  kitchen_1f: '你家一楼厨房真整齐，锅里的汤好香～',
  neighbor_yard: '回到咱们两家中间的小花园啦！',
  neighbor_house: '欢迎来我家做客，茶桌上还有草莓蛋糕哦！',
};

export function createInitialNeighbor(): NeighborState {
  return {
    name: '小晴',
    x: 2338,
    y: FLOORS[1].floorY,
    facing: -1,
    pose: 'wave',
    walkCycle: 0,
    targetX: 2338,
    waitTimer: 3.2,
    waveTimer: 2.8,
    happyTimer: 0,
    greetCooldown: 0,
    emoteText: '邻居你好呀！我搬来隔壁住啦，随时来串门～',
    emoteTimer: 4.5,
    followingPlayer: false,
    friendship: 1,
    chatIndex: 0,
    lastReactedRoom: 'neighbor_yard',
  };
}

export function isNearNeighbor(
  playerFloor: number,
  playerX: number,
  neighbor: NeighborState
): boolean {
  return playerFloor === 1 && Math.abs(playerX - neighbor.x) <= NEIGHBOR_INTERACT_RADIUS;
}

export interface NeighborInteractOutcome {
  fedDish: FoodDishId | null;
  toggledFollow: boolean;
  followingNow: boolean;
  playerEmote: string;
  neighborEmote: string;
  friendship: number;
}

/**
 * Handles player interacting (E or clicking) with Neighbor Xiaoqing.
 * If player is carrying hot kitchen food, gifts it to her for a warm reaction & fresh tea-table cake!
 * Otherwise chats warmly and toggles hanging out together on Floor 1.
 */
export function interactWithNeighbor(
  neighbor: NeighborState,
  playerX: number,
  carryingFood: FoodDishId | null
): NeighborInteractOutcome {
  neighbor.facing = playerX >= neighbor.x ? 1 : -1;
  neighbor.happyTimer = 2.6;
  neighbor.waveTimer = 2.0;
  neighbor.friendship += 1;

  if (carryingFood) {
    const dish = FOOD_DISHES.find((d) => d.id === carryingFood) ?? FOOD_DISHES[0];
    const neighborEmote = `哇！谢谢你送来的${dish.name}，太香啦！我也切了草莓蛋糕放在茶桌上！`;
    neighbor.emoteText = neighborEmote;
    neighbor.emoteTimer = 3.8;
    neighbor.pose = 'happy';
    return {
      fedDish: carryingFood,
      toggledFollow: false,
      followingNow: neighbor.followingPlayer,
      playerEmote: `请邻居小晴尝尝热腾腾的${dish.name}！`,
      neighborEmote,
      friendship: neighbor.friendship,
    };
  }

  const nextFollowing = !neighbor.followingPlayer;
  neighbor.followingPlayer = nextFollowing;
  neighbor.pose = 'wave';
  neighbor.waitTimer = 1.6;

  if (nextFollowing) {
    const line = FOLLOW_START_LINES[neighbor.chatIndex % FOLLOW_START_LINES.length];
    neighbor.chatIndex += 1;
    neighbor.emoteText = line;
    neighbor.emoteTimer = 3.2;
    return {
      fedDish: null,
      toggledFollow: true,
      followingNow: true,
      playerEmote: '小晴，跟我一起去逛逛吧！',
      neighborEmote: line,
      friendship: neighbor.friendship,
    };
  }

  const line = FOLLOW_END_LINES[neighbor.chatIndex % FOLLOW_END_LINES.length];
  neighbor.chatIndex += 1;
  neighbor.emoteText = line;
  neighbor.emoteTimer = 3.2;
  // Guide her smoothly back toward her cottage tea room
  neighbor.targetX = 2616;
  return {
    fedDish: null,
    toggledFollow: true,
    followingNow: false,
    playerEmote: '谢谢你陪我玩，一会儿再去你家喝茶！',
    neighborEmote: line,
    friendship: neighbor.friendship,
  };
}

/**
 * Steps Neighbor Xiaoqing's autonomous daily routine, proximity greeting, or hang-out following.
 */
export function stepNeighborNpc(
  neighbor: NeighborState,
  playerFloor: number,
  playerX: number,
  playerRoomId: RoomId,
  dt: number
): void {
  neighbor.y = FLOORS[1].floorY;

  if (neighbor.emoteTimer > 0) {
    neighbor.emoteTimer = Math.max(0, neighbor.emoteTimer - dt);
    if (neighbor.emoteTimer === 0) {
      neighbor.emoteText = null;
    }
  }
  if (neighbor.waveTimer > 0) {
    neighbor.waveTimer = Math.max(0, neighbor.waveTimer - dt);
  }
  if (neighbor.happyTimer > 0) {
    neighbor.happyTimer = Math.max(0, neighbor.happyTimer - dt);
  }
  if (neighbor.greetCooldown > 0) {
    neighbor.greetCooldown = Math.max(0, neighbor.greetCooldown - dt);
  }

  // Mode 1: Following the player around Floor 1!
  if (neighbor.followingPlayer) {
    if (playerFloor === 1) {
      // React happily when visiting a new room together
      if (playerRoomId !== neighbor.lastReactedRoom && neighbor.emoteTimer <= 0.2) {
        neighbor.lastReactedRoom = playerRoomId;
        const reaction = ROOM_FOLLOW_REACTIONS[playerRoomId];
        if (reaction) {
          neighbor.emoteText = reaction;
          neighbor.emoteTimer = 3.0;
        }
      }

      const desiredOffset = playerX >= neighbor.x ? -52 : 52;
      const goalX = Math.max(
        FLOORS[1].walkMinX + 20,
        Math.min(FLOORS[1].walkMaxX - 20, playerX + desiredOffset)
      );
      const dx = goalX - neighbor.x;
      const dist = Math.abs(dx);
      if (dist > 14) {
        const dir: 1 | -1 = dx > 0 ? 1 : -1;
        neighbor.facing = dir;
        const step = Math.min(dist, NEIGHBOR_FOLLOW_SPEED * dt);
        neighbor.x += dir * step;
        neighbor.walkCycle += step * 0.14;
        neighbor.pose = 'walk';
      } else {
        neighbor.facing = playerX >= neighbor.x ? 1 : -1;
        neighbor.pose = neighbor.happyTimer > 0 ? 'happy' : neighbor.waveTimer > 0 ? 'wave' : 'idle';
      }
      return;
    } else {
      // Player climbed upstairs; wait patiently downstairs & wave!
      neighbor.pose = 'wave';
      if (neighbor.emoteTimer <= 0 && neighbor.greetCooldown <= 0) {
        neighbor.emoteText = '我在一楼等你下来一起玩哦～';
        neighbor.emoteTimer = 2.8;
        neighbor.greetCooldown = 8;
      }
      return;
    }
  }

  // Mode 2: Autonomous cozy neighborhood life (patrolling between neighbor_yard & neighbor_house)
  const distToPlayer = playerFloor === 1 ? Math.abs(playerX - neighbor.x) : Infinity;

  // Pause and warmly wave whenever the player walks close!
  if (distToPlayer <= 110) {
    neighbor.facing = playerX >= neighbor.x ? 1 : -1;
    neighbor.pose = neighbor.happyTimer > 0 ? 'happy' : 'wave';
    if (neighbor.greetCooldown <= 0 && neighbor.emoteTimer <= 0) {
      const line = GREETING_LINES[neighbor.chatIndex % GREETING_LINES.length];
      neighbor.chatIndex += 1;
      neighbor.emoteText = line;
      neighbor.emoteTimer = 3.4;
      neighbor.waveTimer = 2.4;
      neighbor.greetCooldown = 10;
    }
    return;
  }

  // Otherwise stroll between patrol spots
  const dx = neighbor.targetX - neighbor.x;
  const dist = Math.abs(dx);
  if (dist > 4) {
    const dir: 1 | -1 = dx > 0 ? 1 : -1;
    neighbor.facing = dir;
    const step = Math.min(dist, NEIGHBOR_WALK_SPEED * dt);
    neighbor.x = Math.max(
      2210,
      Math.min(NEIGHBOR_HOUSE.rightX - 42, neighbor.x + dir * step)
    );
    neighbor.walkCycle += step * 0.14;
    neighbor.pose = 'walk';
    return;
  }

  // Reached patrol spot: pause, wave or chill, then pick next cozy spot
  neighbor.pose = neighbor.happyTimer > 0 ? 'happy' : neighbor.waveTimer > 0 ? 'wave' : 'idle';
  neighbor.waitTimer -= dt;
  if (neighbor.waitTimer <= 0) {
    // Pick next patrol spot deterministically cycling across yard & tea room
    const currentIdx = PATROL_SPOTS.findIndex((s) => Math.abs(s.x - neighbor.targetX) < 16);
    const nextIdx = (currentIdx + 1) % PATROL_SPOTS.length;
    const nextSpot = PATROL_SPOTS[nextIdx];
    neighbor.targetX = nextSpot.x;
    neighbor.waitTimer = 3.6 + (nextIdx % 3) * 1.1;
    if (neighbor.emoteTimer <= 0 && nextIdx % 2 === 0) {
      neighbor.emoteText = nextSpot.line;
      neighbor.emoteTimer = 2.6;
    }
  }
}
