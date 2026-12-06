import {
  BuildingId,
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
  TWIN_BUILDING_BOUNDARY_X,
  TWIN_CHIMNEY_SPEC,
  TWIN_HOUSE_BODY,
  TWIN_HOUSE_OFFSET_X,
  TWIN_ROOF_TRIANGLE,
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
    emoteText: '隔壁有小晴家和小宇的同款三层小屋，快去串门逛逛吧！',
    emoteTimer: 3.8,
    squashX: 1,
    squashY: 1,
  };
}

export function getBuildingAtX(x: number): BuildingId {
  return x >= TWIN_BUILDING_BOUNDARY_X ? 'twin' : 'main';
}

/**
 * Clamps an x coordinate within the legal walkable horizontal bounds of a floor.
 * On Floors 2–4, keeps the character inside their current building ('main' or 'twin')
 * so they never walk through mid-air between houses.
 */
export function clampXForFloor(
  floor: FloorNumber,
  x: number,
  referenceX?: number
): number {
  const spec = FLOORS[floor];
  if (floor === 1) {
    return Math.max(spec.walkMinX, Math.min(spec.walkMaxX, x));
  }
  const building = getBuildingAtX(referenceX ?? x);
  const offset = building === 'twin' ? TWIN_HOUSE_OFFSET_X : 0;
  return Math.max(spec.walkMinX + offset, Math.min(spec.walkMaxX + offset, x));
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

  // 1b. Neighbor 1 (Xiaoqing)'s Garden Lane & Cozy Cutaway Cottage (right of our house)
  if (worldX >= HOUSE_BODY.rightX - 10 && worldX <= TWIN_HOUSE_BODY.leftX + 12) {
    if (worldY >= NEIGHBOR_HOUSE.roofApexY && worldY <= FLOORS[1].floorY + 42) {
      return { floor: 1, x: clampXForFloor(1, worldX) };
    }
  }

  // 2. Rectangular 1F & 2F Main House Body
  if (
    worldX >= HOUSE_BODY.leftX - 8 &&
    worldX <= HOUSE_BODY.rightX + 8 &&
    worldY >= HOUSE_BODY.topY &&
    worldY <= HOUSE_BODY.baseY + 26
  ) {
    const targetFloor: FloorNumber = worldY <= FLOORS[2].floorY + 8 ? 2 : 1;
    return {
      floor: targetFloor,
      x: clampXForFloor(targetFloor, worldX, worldX),
    };
  }

  // 2b. Neighbor 2 (Xiaoyu)'s Identical Rectangular 1F & 2F Twin House Body
  if (
    worldX >= TWIN_HOUSE_BODY.leftX - 8 &&
    worldX <= TWIN_HOUSE_BODY.rightX + 8 &&
    worldY >= TWIN_HOUSE_BODY.topY &&
    worldY <= TWIN_HOUSE_BODY.baseY + 26
  ) {
    const targetFloor: FloorNumber = worldY <= FLOORS[2].floorY + 8 ? 2 : 1;
    return {
      floor: targetFloor,
      x: clampXForFloor(targetFloor, worldX, worldX),
    };
  }

  // 3. Rooftop Climbable Chimney (Main House Floor 4)
  if (
    worldX >= CHIMNEY_SPEC.outerLeftX - 10 &&
    worldX <= CHIMNEY_SPEC.outerRightX + 10 &&
    worldY >= CHIMNEY_SPEC.topY - 36 &&
    worldY <= 205
  ) {
    return {
      floor: 4,
      x: clampXForFloor(4, worldX, CHIMNEY_SPEC.centerX),
    };
  }

  // 3b. Rooftop Climbable Chimney (Neighbor Xiaoyu's Identical Twin House Floor 4)
  if (
    worldX >= TWIN_CHIMNEY_SPEC.outerLeftX - 10 &&
    worldX <= TWIN_CHIMNEY_SPEC.outerRightX + 10 &&
    worldY >= TWIN_CHIMNEY_SPEC.topY - 36 &&
    worldY <= 205
  ) {
    return {
      floor: 4,
      x: clampXForFloor(4, worldX, TWIN_CHIMNEY_SPEC.centerX),
    };
  }

  // 4. Triangular Roof 3F Attic (Main House)
  if (worldY >= ROOF_TRIANGLE.apexY + 12 && worldY < HOUSE_BODY.topY + 8) {
    const bounds = getRoofInteriorBoundsAtY(worldY, -20);
    if (worldX >= bounds.left && worldX <= bounds.right) {
      return {
        floor: 3,
        x: clampXForFloor(3, worldX, worldX),
      };
    }
    // 4b. Triangular Roof 3F Attic (Neighbor Xiaoyu's Identical Twin House)
    if (
      worldX >= bounds.left + TWIN_HOUSE_OFFSET_X &&
      worldX <= bounds.right + TWIN_HOUSE_OFFSET_X
    ) {
      return {
        floor: 3,
        x: clampXForFloor(3, worldX, TWIN_ROOF_TRIANGLE.apexX),
      };
    }
  }

  return null;
}

export function findStairBetween(
  a: FloorNumber,
  b: FloorNumber,
  building: BuildingId = 'main'
): StairConnector | null {
  for (const stair of STAIRS) {
    if (stair.building !== building) continue;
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
 * floor/position to any target floor and x-coordinate across both 3-story houses & outdoor zones!
 */
export function computePathToTarget(
  currentFloor: FloorNumber,
  currentX: number,
  targetFloor: FloorNumber,
  rawTargetX: number
): Waypoint[] {
  const targetX = clampXForFloor(targetFloor, rawTargetX, rawTargetX);
  const srcBuilding = getBuildingAtX(currentX);
  const dstBuilding = getBuildingAtX(targetX);
  const waypoints: Waypoint[] = [];

  const appendVerticalLegs = (
    fromFloor: FloorNumber,
    fromX: number,
    toFloor: FloorNumber,
    building: BuildingId
  ): { floor: FloorNumber; x: number } => {
    let floorCursor: FloorNumber = fromFloor;
    let xCursor = fromX;
    if (fromFloor === toFloor) return { floor: floorCursor, x: xCursor };
    const stepDir: 1 | -1 = toFloor > fromFloor ? 1 : -1;
    while (floorCursor !== toFloor) {
      const nextFloor = (floorCursor + stepDir) as FloorNumber;
      const connector = findStairBetween(floorCursor, nextFloor, building);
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
    return { floor: floorCursor, x: xCursor };
  };

  // Same floor & same building (or Floor 1 continuous ground!)
  if (currentFloor === targetFloor && (currentFloor === 1 || srcBuilding === dstBuilding)) {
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

  // Moving between buildings while above Floor 1: descend to 1F -> walk across -> climb up!
  let cursorFloor: FloorNumber = currentFloor;
  let cursorX = currentX;
  if (srcBuilding !== dstBuilding && cursorFloor > 1) {
    const landed = appendVerticalLegs(cursorFloor, cursorX, 1, srcBuilding);
    cursorFloor = landed.floor;
    cursorX = landed.x;
  }

  const climbed = appendVerticalLegs(cursorFloor, cursorX, targetFloor, dstBuilding);
  cursorFloor = climbed.floor;
  cursorX = climbed.x;

  if (Math.abs(targetX - cursorX) > 3) {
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

  // Handle Up / Down floor climbing via keyboard (in whichever 3-story house you're standing in!)
  if (hasVerticalKey && char.path.length === 0) {
    const desiredFloor = (char.floor + (input.up ? 1 : -1)) as FloorNumber;
    if (desiredFloor >= 1 && desiredFloor <= 4) {
      const building = getBuildingAtX(char.x);
      const stair = findStairBetween(char.floor, desiredFloor, building);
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
    const nextX = clampXForFloor(char.floor, char.x + dir * WALK_SPEED * dt, char.x);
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
