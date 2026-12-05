import {
  CHIMNEY_SPEC,
  FLOORS,
  FloorNumber,
  HOUSE_BODY,
  INTERACTABLES,
  InteractableItem,
  NEIGHBOR_HOUSE,
  ROOF_TRIANGLE,
  ROOMS,
  RoomSpec,
  STAIRS,
  StairConnector,
  getRoofInteriorBoundsAtY,
} from './houseLayout';

export type CharacterPose =
  | 'idle'
  | 'walk'
  | 'climb'
  | 'sit'
  | 'sleep'
  | 'swing'
  | 'bounce'
  | 'eat'
  | 'brush_wash';

export interface Waypoint {
  x: number;
  y: number;
  floor: FloorNumber;
  kind: 'walk' | 'climb';
}

export interface CharacterState {
  x: number;
  y: number;
  floor: FloorNumber;
  facing: 1 | -1;
  pose: CharacterPose;
  walkCycle: number;
  activeItemId: string | null;
  path: Waypoint[];
  emoteText: string | null;
  emoteTimer: number;
  squashX: number;
  squashY: number;
}

export interface MoveInput {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
}

export const WALK_SPEED = 230; // world px / sec
export const CLIMB_SPEED = 175; // world px / sec

export function createInitialCharacter(): CharacterState {
  return {
    x: 1112,
    y: FLOORS[1].floorY,
    floor: 1,
    facing: -1,
    pose: 'idle',
    walkCycle: 0,
    activeItemId: null,
    path: [],
    emoteText: '隔壁搬来了热心邻居小晴，向右走或点「邻居」去串门吧！',
    emoteTimer: 3.8,
    squashX: 1,
    squashY: 1,
  };
}

/**
 * Clamps an x coordinate within the legal walkable horizontal bounds of a floor.
 */
export function clampXForFloor(floor: FloorNumber, x: number): number {
  const spec = FLOORS[floor];
  return Math.max(spec.walkMinX, Math.min(spec.walkMaxX, x));
}

/**
 * Returns the room (or outdoor yard) containing the given floor and x position.
 */
export function getRoomAtPosition(floor: FloorNumber, x: number): RoomSpec {
  const candidates = ROOMS.filter((r) => r.floor === floor);
  for (const room of candidates) {
    if (x >= room.minX && x <= room.maxX) {
      return room;
    }
  }
  let closest = candidates[0];
  let bestDist = Infinity;
  for (const room of candidates) {
    const center = (room.minX + room.maxX) / 2;
    const dist = Math.abs(x - center);
    if (dist < bestDist) {
      bestDist = dist;
      closest = room;
    }
  }
  return closest;
}

/**
 * Maps a clicked world (x, y) point inside the rectangular house, triangular attic, or outdoor yard
 * to a target floor & clamped x. Returns null if the click is in empty sky.
 */
export function resolveHouseClickTarget(
  worldX: number,
  worldY: number
): { floor: FloorNumber; x: number } | null {
  // 1. Outdoor Front Yard ground & playground area (left of the house)
  if (worldX >= 16 && worldX <= HOUSE_BODY.leftX + 16) {
    if (worldY >= FLOORS[1].ceilingY - 36 && worldY <= FLOORS[1].floorY + 42) {
      return { floor: 1, x: clampXForFloor(1, worldX) };
    }
  }

  // 1b. Neighbor's Garden Lane & Neighbor's Cozy Cutaway Cottage (right of the house)
  if (worldX >= HOUSE_BODY.rightX - 10 && worldX <= NEIGHBOR_HOUSE.rightX + 32) {
    if (worldY >= NEIGHBOR_HOUSE.roofApexY && worldY <= FLOORS[1].floorY + 42) {
      return { floor: 1, x: clampXForFloor(1, worldX) };
    }
  }

  // 2. Rectangular 1F & 2F House Body
  if (
    worldX >= HOUSE_BODY.leftX - 8 &&
    worldX <= HOUSE_BODY.rightX + 8 &&
    worldY >= HOUSE_BODY.topY &&
    worldY <= HOUSE_BODY.baseY + 26
  ) {
    const targetFloor: FloorNumber = worldY <= FLOORS[2].floorY + 8 ? 2 : 1;
    return {
      floor: targetFloor,
      x: clampXForFloor(targetFloor, worldX),
    };
  }

  // 3. Rooftop Climbable Chimney (Floor 4)
  if (
    worldX >= CHIMNEY_SPEC.outerLeftX - 10 &&
    worldX <= CHIMNEY_SPEC.outerRightX + 10 &&
    worldY >= CHIMNEY_SPEC.topY - 36 &&
    worldY <= 205
  ) {
    return {
      floor: 4,
      x: clampXForFloor(4, worldX),
    };
  }

  // 4. Triangular Roof 3F Attic
  if (worldY >= ROOF_TRIANGLE.apexY + 12 && worldY < HOUSE_BODY.topY + 8) {
    const bounds = getRoofInteriorBoundsAtY(worldY, -20);
    if (worldX >= bounds.left && worldX <= bounds.right) {
      return {
        floor: 3,
        x: clampXForFloor(3, worldX),
      };
    }
  }

  return null;
}

export function findStairBetween(a: FloorNumber, b: FloorNumber): StairConnector | null {
  for (const stair of STAIRS) {
    if (
      (stair.fromFloor === a && stair.toFloor === b) ||
      (stair.fromFloor === b && stair.toFloor === a)
    ) {
      return stair;
    }
  }
  return null;
}

/**
 * Computes a clean sequence of walk/climb waypoints from the character's current
 * floor/position to any target floor and x-coordinate (including walking out to the yard!).
 */
export function computePathToTarget(
  currentFloor: FloorNumber,
  currentX: number,
  targetFloor: FloorNumber,
  rawTargetX: number
): Waypoint[] {
  const targetX = clampXForFloor(targetFloor, rawTargetX);
  const waypoints: Waypoint[] = [];

  if (currentFloor === targetFloor) {
    if (Math.abs(targetX - currentX) > 3) {
      waypoints.push({
        x: targetX,
        y: FLOORS[targetFloor].floorY,
        floor: targetFloor,
        kind: 'walk',
      });
    }
    return waypoints;
  }

  const stepDir: 1 | -1 = targetFloor > currentFloor ? 1 : -1;
  let floorCursor: FloorNumber = currentFloor;
  let xCursor = currentX;

  while (floorCursor !== targetFloor) {
    const nextFloor = (floorCursor + stepDir) as FloorNumber;
    const connector = findStairBetween(floorCursor, nextFloor);
    if (!connector) break;

    if (Math.abs(connector.x - xCursor) > 2) {
      waypoints.push({
        x: connector.x,
        y: FLOORS[floorCursor].floorY,
        floor: floorCursor,
        kind: 'walk',
      });
    }

    waypoints.push({
      x: connector.x,
      y: FLOORS[nextFloor].floorY,
      floor: nextFloor,
      kind: 'climb',
    });

    floorCursor = nextFloor;
    xCursor = connector.x;
  }

  if (Math.abs(targetX - xCursor) > 3) {
    waypoints.push({
      x: targetX,
      y: FLOORS[targetFloor].floorY,
      floor: targetFloor,
      kind: 'walk',
    });
  }

  return waypoints;
}

/**
 * Finds the nearest interactive furniture or outdoor yard toy on the character's current floor.
 */
export function findNearestInteractable(
  floor: FloorNumber,
  x: number
): InteractableItem | null {
  let nearest: InteractableItem | null = null;
  let bestDist = Infinity;

  for (const item of INTERACTABLES) {
    if (item.floor !== floor) continue;
    const dist = Math.abs(item.x - x);
    if (dist <= item.interactRadius && dist < bestDist) {
      bestDist = dist;
      nearest = item;
    }
  }
  return nearest;
}

export interface StepResult {
  moved: boolean;
  steppedFoot: boolean;
  changedFloor: boolean;
  arrived: boolean;
}

function isStationaryPose(pose: CharacterPose): boolean {
  return (
    pose === 'sit' ||
    pose === 'sleep' ||
    pose === 'swing' ||
    pose === 'bounce' ||
    pose === 'eat' ||
    pose === 'brush_wash'
  );
}

export function stepCharacterMovement(
  char: CharacterState,
  input: MoveInput,
  dt: number
): StepResult {
  const result: StepResult = {
    moved: false,
    steppedFoot: false,
    changedFloor: false,
    arrived: false,
  };

  const damp = 1 - Math.exp(-12 * dt);
  char.squashX += (1 - char.squashX) * damp;
  char.squashY += (1 - char.squashY) * damp;

  if (char.emoteTimer > 0) {
    char.emoteTimer = Math.max(0, char.emoteTimer - dt);
    if (char.emoteTimer === 0) {
      char.emoteText = null;
    }
  }

  const hasHorizontalKey = input.left !== input.right;
  const hasVerticalKey = input.up !== input.down;

  // Manual keyboard input cancels sitting/sleeping/swinging/bouncing and overrides click path
  if (hasHorizontalKey || hasVerticalKey) {
    if (isStationaryPose(char.pose)) {
      char.y = FLOORS[char.floor].floorY;
      char.pose = 'idle';
      char.activeItemId = null;
      char.squashX = 0.88;
      char.squashY = 1.14;
    }
    if (hasHorizontalKey) {
      char.path = [];
    }
  }

  // Handle Up / Down floor climbing via keyboard (including 3F <-> 4F chimney ladder!)
  if (hasVerticalKey && char.path.length === 0) {
    const desiredFloor = (char.floor + (input.up ? 1 : -1)) as FloorNumber;
    if (desiredFloor >= 1 && desiredFloor <= 4) {
      const stair = findStairBetween(char.floor, desiredFloor);
      if (stair) {
        char.path = computePathToTarget(char.floor, char.x, desiredFloor, stair.x);
      }
    }
  }

  // Direct horizontal keyboard movement
  if (hasHorizontalKey && char.pose !== 'climb') {
    const dir: 1 | -1 = input.right ? 1 : -1;
    char.facing = dir;
    const prevX = char.x;
    const nextX = clampXForFloor(char.floor, char.x + dir * WALK_SPEED * dt);
    const delta = Math.abs(nextX - prevX);
    char.x = nextX;
    char.y = FLOORS[char.floor].floorY;

    if (delta > 0.01) {
      const prevCycle = Math.floor(char.walkCycle / Math.PI);
      char.walkCycle += delta * 0.14;
      if (Math.floor(char.walkCycle / Math.PI) !== prevCycle) {
        result.steppedFoot = true;
      }
      char.pose = 'walk';
      result.moved = true;
    } else {
      char.pose = 'idle';
    }
    return result;
  }

  // Follow active waypoint path
  if (char.path.length > 0) {
    if (isStationaryPose(char.pose)) {
      char.y = FLOORS[char.floor].floorY;
      char.activeItemId = null;
    }

    const wp = char.path[0];
    if (wp.kind === 'walk') {
      const dx = wp.x - char.x;
      const dist = Math.abs(dx);
      const step = WALK_SPEED * dt;
      if (dist <= step) {
        char.x = wp.x;
        char.y = wp.y;
        char.path.shift();
        if (char.path.length === 0) {
          char.pose = 'idle';
          result.arrived = true;
        }
      } else {
        const dir: 1 | -1 = dx > 0 ? 1 : -1;
        char.facing = dir;
        char.x += dir * step;
        char.y = FLOORS[char.floor].floorY;
        const prevCycle = Math.floor(char.walkCycle / Math.PI);
        char.walkCycle += step * 0.14;
        if (Math.floor(char.walkCycle / Math.PI) !== prevCycle) {
          result.steppedFoot = true;
        }
        char.pose = 'walk';
        result.moved = true;
      }
    } else {
      const dy = wp.y - char.y;
      const dist = Math.abs(dy);
      const step = CLIMB_SPEED * dt;
      char.x = wp.x;
      if (dist <= step) {
        char.y = wp.y;
        if (char.floor !== wp.floor) {
          char.floor = wp.floor;
          result.changedFloor = true;
        }
        char.squashX = 1.16;
        char.squashY = 0.86;
        char.path.shift();
        if (char.path.length === 0) {
          char.pose = 'idle';
          result.arrived = true;
        }
      } else {
        const dirY = dy > 0 ? 1 : -1;
        char.y += dirY * step;
        const prevCycle = Math.floor(char.walkCycle / Math.PI);
        char.walkCycle += step * 0.16;
        if (Math.floor(char.walkCycle / Math.PI) !== prevCycle) {
          result.steppedFoot = true;
        }
        char.pose = 'climb';
        result.moved = true;
      }
    }
    return result;
  }

  if (char.pose === 'walk' || char.pose === 'climb') {
    char.pose = 'idle';
  }
  return result;
}
