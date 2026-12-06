import {
  FLOORS,
  FOOD_DISHES,
  FoodDishId,
  NEIGHBOR_HOUSE,
  RoomId,
  TWIN_HOUSE_BODY,
} from './houseLayout';

export type NeighborId = 'xiaoqing' | 'xiaoyu';

export type NeighborPose = 'idle' | 'walk' | 'wave' | 'happy';

export interface NeighborState {
  id: NeighborId;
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

interface PatrolSpot {
  x: number;
  label: string;
  line: string;
}

const XIAOQING_PATROL_SPOTS: readonly PatrolSpot[] = [
  { x: 2268, label: '花园侧门旁', line: '花坛里的绣球花开得真好看呀～' },
  { x: 2362, label: '信箱与橘宝旁', line: '橘宝，今天也要乖乖晒太阳哦！' },
  { x: 2518, label: '邻居家门廊', line: '随时欢迎隔壁好邻居来串门呀！' },
  { x: 2616, label: '邻居家茶桌', line: '刚泡好一壶花果茶，香气扑鼻～' },
  { x: 2764, label: '唱片机书架旁', line: '放一张轻音乐唱片，好舒服呀！' },
];

const XIAOYU_PATROL_SPOTS: readonly PatrolSpot[] = [
  { x: 3154, label: '小宇家门口', line: '我盖了一栋跟你一模一样的三层小屋，快进来参观呀！' },
  { x: 3334, label: '小宇家客厅', line: '哈哈，我家沙发、电视和楼梯都跟你家一模一样！' },
  { x: 3586, label: '小宇家餐厅', line: '一楼餐厅摆好热饭啦，随时来我家一起吃呀！' },
  { x: 3764, label: '小宇家厨房', line: '楼上还有同款二楼三楼和可爬大烟囱，随便逛！' },
];

const XIAOQING_GREETING_LINES = [
  '邻居你好呀！快进我家喝杯热茶、吃块草莓蛋糕吧～',
  '好开心见到你！要不要我跟你一起去逛逛你家院子？',
  '你门口摆的花瓶真漂亮，我天天路过都在夸呢！',
  '我家小猫橘宝可喜欢你了，记得摸摸它哦！',
];

const XIAOYU_GREETING_LINES = [
  '邻居你好！我照着你家盖了一模一样的同款三层小屋，快进来看看！',
  '我家一楼、二楼、三楼阁楼仓库和大烟囱都跟你家一样哦！',
  '要不要一起逛逛？你也可以直接上我家二楼、三楼和烟囱里玩！',
  '咱们两家的三角顶小屋一模一样，当邻居太有缘啦！',
];

const FOLLOW_START_LINES: Record<NeighborId, string[]> = {
  xiaoqing: [
    '好呀！我跟你一起去串门逛逛～',
    '太棒啦！你在前面带路，我紧跟着你！',
    '出发咯！好想去看看你家院子和客厅呀！',
  ],
  xiaoyu: [
    '太好啦！我跟你一起去参观两栋同款小屋～',
    '出发！你在前面带路，咱们一起去逛院子和池塘！',
    '走起！顺便看看小晴家的下午茶和橘猫！',
  ],
};

const FOLLOW_END_LINES: Record<NeighborId, string[]> = {
  xiaoqing: [
    '今天跟你玩得真开心！我先回邻居家泡茶啦，随时来找我～',
    '逛得好满足呀！我回隔壁屋里烤点新饼干，一会儿再来玩！',
  ],
  xiaoyu: [
    '逛得好开心！我先回同款三层小屋歇会儿，你随时进来上楼玩！',
    '下次再一起玩呀！我回家整理一下三楼阁楼仓库～',
  ],
};

const ROOM_FOLLOW_REACTIONS: Partial<Record<RoomId, string>> = {
  yard: '哇！院子的秋千和彩色泡泡机太好玩啦！',
  camping_tent: '这个大帐篷好厉害，里面还能刷牙洗脸呢！',
  park_pond: '池塘里的小鸭子圆滚滚的，好可爱呀！',
  entrance: '大门口的花瓶摆得真有品位！',
  living: '客厅真温馨，沙发看着软乎乎的！',
  dining: '哇，一楼餐厅闻起来好香呀！',
  kitchen_1f: '一楼厨房真整齐，锅里的汤好香～',
  neighbor_yard: '回到咱们中间的邻里小院啦！',
  neighbor_house: '小晴家的茶室好香，茶桌上还有草莓蛋糕呢！',
  twin_entrance: '哇，小宇家这栋同款三层小屋的大门口真气派！',
  twin_living: '哈哈，小宇家客厅真的和你家一模一样耶！',
  twin_dining: '同款一楼餐厅也太温馨啦！',
  twin_kitchen_1f: '小宇家的一楼厨房也在飘着汤香呢～',
};

export function createInitialNeighbor(): NeighborState {
  return {
    id: 'xiaoqing',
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

export function createInitialTwinNeighbor(): NeighborState {
  return {
    id: 'xiaoyu',
    name: '小宇',
    x: 3154,
    y: FLOORS[1].floorY,
    facing: -1,
    pose: 'wave',
    walkCycle: 0,
    targetX: 3154,
    waitTimer: 4.0,
    waveTimer: 3.0,
    happyTimer: 0,
    greetCooldown: 0,
    emoteText: '邻居你好！我也盖了一栋和你一模一样的三层小屋，快进来玩！',
    emoteTimer: 4.8,
    followingPlayer: false,
    friendship: 1,
    chatIndex: 0,
    lastReactedRoom: 'twin_entrance',
  };
}

export function createInitialNeighbors(): NeighborState[] {
  return [createInitialNeighbor(), createInitialTwinNeighbor()];
}

export function isNearNeighbor(
  playerFloor: number,
  playerX: number,
  neighbor: NeighborState
): boolean {
  return playerFloor === 1 && Math.abs(playerX - neighbor.x) <= NEIGHBOR_INTERACT_RADIUS;
}

export interface NeighborInteractOutcome {
  neighborId: NeighborId;
  neighborName: string;
  fedDish: FoodDishId | null;
  toggledFollow: boolean;
  followingNow: boolean;
  playerEmote: string;
  neighborEmote: string;
  friendship: number;
}

/**
 * Handles player interacting (E or clicking) with any Neighbor NPC (小晴 or 小宇).
 * If player is carrying hot kitchen food, gifts it to them for a warm reaction!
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
    const neighborEmote =
      neighbor.id === 'xiaoyu'
        ? `哇！谢谢你送来的${dish.name}，太香啦！快进我同款小屋上楼参观吧！`
        : `哇！谢谢你送来的${dish.name}，太香啦！我也切了草莓蛋糕放在茶桌上！`;
    neighbor.emoteText = neighborEmote;
    neighbor.emoteTimer = 3.8;
    neighbor.pose = 'happy';
    return {
      neighborId: neighbor.id,
      neighborName: neighbor.name,
      fedDish: carryingFood,
      toggledFollow: false,
      followingNow: neighbor.followingPlayer,
      playerEmote: `请邻居${neighbor.name}尝尝热腾腾的${dish.name}！`,
      neighborEmote,
      friendship: neighbor.friendship,
    };
  }

  const nextFollowing = !neighbor.followingPlayer;
  neighbor.followingPlayer = nextFollowing;
  neighbor.pose = 'wave';
  neighbor.waitTimer = 1.6;

  if (nextFollowing) {
    const pool = FOLLOW_START_LINES[neighbor.id];
    const line = pool[neighbor.chatIndex % pool.length];
    neighbor.chatIndex += 1;
    neighbor.emoteText = line;
    neighbor.emoteTimer = 3.2;
    return {
      neighborId: neighbor.id,
      neighborName: neighbor.name,
      fedDish: null,
      toggledFollow: true,
      followingNow: true,
      playerEmote: `${neighbor.name}，跟我一起去逛逛吧！`,
      neighborEmote: line,
      friendship: neighbor.friendship,
    };
  }

  const pool = FOLLOW_END_LINES[neighbor.id];
  const line = pool[neighbor.chatIndex % pool.length];
  neighbor.chatIndex += 1;
  neighbor.emoteText = line;
  neighbor.emoteTimer = 3.2;
  // Guide them smoothly back toward their own home
  neighbor.targetX = neighbor.id === 'xiaoyu' ? 3334 : 2616;
  return {
    neighborId: neighbor.id,
    neighborName: neighbor.name,
    fedDish: null,
    toggledFollow: true,
    followingNow: false,
    playerEmote:
      neighbor.id === 'xiaoyu'
        ? '谢谢你陪我玩，一会儿再去你同款三层小屋串门！'
        : '谢谢你陪我玩，一会儿再去你家喝茶！',
    neighborEmote: line,
    friendship: neighbor.friendship,
  };
}

/**
 * Steps a Neighbor NPC's autonomous daily routine, proximity greeting, or hang-out following.
 */
export function stepNeighborNpc(
  neighbor: NeighborState,
  playerFloor: number,
  playerX: number,
  playerRoomId: RoomId,
  dt: number,
  followSlotIndex = 0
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
      if (playerRoomId !== neighbor.lastReactedRoom && neighbor.emoteTimer <= 0.2) {
        neighbor.lastReactedRoom = playerRoomId;
        const reaction = ROOM_FOLLOW_REACTIONS[playerRoomId];
        if (reaction) {
          neighbor.emoteText = reaction;
          neighbor.emoteTimer = 3.0;
        }
      }

      const spacing = 52 + followSlotIndex * 46;
      const desiredOffset = playerX >= neighbor.x ? -spacing : spacing;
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

  // Mode 2: Autonomous cozy neighborhood life inside their home area
  const distToPlayer = playerFloor === 1 ? Math.abs(playerX - neighbor.x) : Infinity;
  const patrolSpots = neighbor.id === 'xiaoyu' ? XIAOYU_PATROL_SPOTS : XIAOQING_PATROL_SPOTS;
  const greetingLines = neighbor.id === 'xiaoyu' ? XIAOYU_GREETING_LINES : XIAOQING_GREETING_LINES;
  const patrolMinX = neighbor.id === 'xiaoyu' ? 3020 : 2210;
  const patrolMaxX =
    neighbor.id === 'xiaoyu' ? TWIN_HOUSE_BODY.rightX - 56 : NEIGHBOR_HOUSE.rightX - 42;

  // Pause and warmly wave whenever the player walks close!
  if (distToPlayer <= 110) {
    neighbor.facing = playerX >= neighbor.x ? 1 : -1;
    neighbor.pose = neighbor.happyTimer > 0 ? 'happy' : 'wave';
    if (neighbor.greetCooldown <= 0 && neighbor.emoteTimer <= 0) {
      const line = greetingLines[neighbor.chatIndex % greetingLines.length];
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
    neighbor.x = Math.max(patrolMinX, Math.min(patrolMaxX, neighbor.x + dir * step));
    neighbor.walkCycle += step * 0.14;
    neighbor.pose = 'walk';
    return;
  }

  // Reached patrol spot: pause, wave or chill, then pick next cozy spot
  neighbor.pose = neighbor.happyTimer > 0 ? 'happy' : neighbor.waveTimer > 0 ? 'wave' : 'idle';
  neighbor.waitTimer -= dt;
  if (neighbor.waitTimer <= 0) {
    const currentIdx = patrolSpots.findIndex((s) => Math.abs(s.x - neighbor.targetX) < 16);
    const nextIdx = (currentIdx + 1) % patrolSpots.length;
    const nextSpot = patrolSpots[nextIdx];
    neighbor.targetX = nextSpot.x;
    neighbor.waitTimer = 3.6 + (nextIdx % 3) * 1.1;
    if (neighbor.emoteTimer <= 0 && nextIdx % 2 === 0) {
      neighbor.emoteText = nextSpot.line;
      neighbor.emoteTimer = 2.6;
    }
  }
}
