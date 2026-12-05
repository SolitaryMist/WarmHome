import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeCameraTarget,
  screenPointToWorld,
  stepCamera,
} from './camera.ts';
import {
  CHIMNEY_SPEC,
  FLOORS,
  HOUSE_BODY,
  INTERACTABLES,
  NEIGHBOR_HOUSE,
  ROOMS,
  ROOF_TRIANGLE,
  WORLD_WIDTH,
} from './houseLayout.ts';
import {
  computePathToTarget,
  createInitialCharacter,
  getRoomAtPosition,
  resolveHouseClickTarget,
  stepCharacterMovement,
} from './navigation.ts';
import {
  createInitialNeighbor,
  interactWithNeighbor,
  isNearNeighbor,
  stepNeighborNpc,
} from './neighbor.ts';

test('expanded world has spacious outdoor park, dining room, chimney, and neighbor cottage', () => {
  assert.ok(WORLD_WIDTH >= 3000, 'World should comfortably fit park + main house + neighbor house');
  assert.ok(HOUSE_BODY.leftX >= 1000, 'Left outdoor park+yard should be >1000px wide');
  assert.ok(HOUSE_BODY.rightX - HOUSE_BODY.leftX >= 1050, 'House should comfortably fit dining room + all rooms');
  assert.ok(NEIGHBOR_HOUSE.leftX > HOUSE_BODY.rightX + 200, 'Neighbor cottage sits across the shared garden lane');
  assert.equal(ROOF_TRIANGLE.baseY, HOUSE_BODY.topY, 'Triangular roof sits flush on rectangular body');
  assert.equal(FLOORS[4].floorY, CHIMNEY_SPEC.platformY, 'Floor 4 stands inside the rooftop chimney');
});

test('all 17 outdoor, tent, indoor, dining, chimney, and neighbor rooms exist and resolve cleanly', () => {
  assert.equal(ROOMS.length, 17);
  assert.equal(getRoomAtPosition(1, 148).id, 'park_pond');
  assert.equal(getRoomAtPosition(1, 456).id, 'camping_tent');
  assert.equal(getRoomAtPosition(1, 786).id, 'yard');
  assert.equal(getRoomAtPosition(1, 1546).id, 'dining');
  assert.equal(getRoomAtPosition(1, 1730).id, 'kitchen_1f');
  assert.equal(getRoomAtPosition(2, 1968).id, 'kitchen_2f');
  assert.equal(getRoomAtPosition(3, 1450).id, 'warehouse_3f');
  assert.equal(getRoomAtPosition(4, CHIMNEY_SPEC.centerX).id, 'chimney_4f');
  assert.equal(getRoomAtPosition(1, 2320).id, 'neighbor_yard');
  assert.equal(getRoomAtPosition(1, 2636).id, 'neighbor_house');

  assert.ok(INTERACTABLES.some((i) => i.id === 'tent_cot' && i.roomId === 'camping_tent'));
  assert.ok(
    INTERACTABLES.some(
      (i) => i.id === 'tent_washbasin' && i.roomId === 'camping_tent' && i.kind === 'wash_brush'
    )
  );
  assert.ok(
    INTERACTABLES.some(
      (i) => i.id === 'tent_toilet' && i.roomId === 'camping_tent' && i.kind === 'toilet'
    )
  );
  assert.ok(INTERACTABLES.some((i) => i.id === 'dining_table_1f' && i.kind === 'dining_table'));
  assert.ok(INTERACTABLES.some((i) => i.id === 'kitchen_food_1f' && i.kind === 'food_tray'));
  assert.ok(INTERACTABLES.some((i) => i.id === 'kitchen_food_2f' && i.kind === 'food_tray'));
  assert.ok(INTERACTABLES.some((i) => i.id === 'chimney_top' && i.floor === 4));
  assert.ok(INTERACTABLES.some((i) => i.id === 'neighbor_mailbox' && i.roomId === 'neighbor_yard'));
  assert.ok(INTERACTABLES.some((i) => i.id === 'neighbor_cat' && i.roomId === 'neighbor_yard'));
  assert.ok(INTERACTABLES.some((i) => i.id === 'neighbor_tea_table' && i.roomId === 'neighbor_house'));
  assert.ok(INTERACTABLES.some((i) => i.id === 'neighbor_gramophone' && i.roomId === 'neighbor_house'));

  // Verify clicking inside the walk-in tent and neighbor cottage both resolve to Floor 1
  const tentClick = resolveHouseClickTarget(456, 650);
  assert.ok(tentClick);
  assert.equal(tentClick.floor, 1);
  assert.equal(getRoomAtPosition(tentClick.floor, tentClick.x).id, 'camping_tent');

  const neighborClick = resolveHouseClickTarget(2636, 640);
  assert.ok(neighborClick);
  assert.equal(neighborClick.floor, 1);
  assert.equal(getRoomAtPosition(neighborClick.floor, neighborClick.x).id, 'neighbor_house');
});

test('character can walk from 1F kitchen to dining room, visit neighbor house, and climb chimney (4F)', () => {
  const char = createInitialCharacter();
  // Walk right through 1F out the garden side door into Neighbor's Cottage!
  char.path = computePathToTarget(char.floor, char.x, 1, 2636);
  for (let i = 0; i < 400; i++) {
    stepCharacterMovement(char, { left: false, right: false, up: false, down: false }, 0.03);
    if (char.path.length === 0) break;
  }
  assert.equal(char.floor, 1);
  assert.equal(getRoomAtPosition(char.floor, char.x).id, 'neighbor_house');

  // Now walk back and climb all the way from 1F -> 2F -> 3F -> 4F chimney!
  char.path = computePathToTarget(char.floor, char.x, 4, CHIMNEY_SPEC.centerX);
  assert.ok(
    char.path.filter((w) => w.kind === 'climb').length === 3,
    'Path from 1F to 4F chimney should include 3 climb segments (1->2, 2->3, 3->4)'
  );
  for (let i = 0; i < 1200; i++) {
    stepCharacterMovement(char, { left: false, right: false, up: false, down: false }, 0.03);
    if (char.path.length === 0) break;
  }
  assert.equal(char.floor, 4);
  assert.equal(getRoomAtPosition(char.floor, char.x).id, 'chimney_4f');
});

test('neighbor NPC greets when nearby, accepts kitchen food, and follows player when invited', () => {
  const neighbor = createInitialNeighbor();
  assert.equal(getRoomAtPosition(1, neighbor.x).id, 'neighbor_yard');

  // When player approaches Neighbor Xiaoqing, she turns and waves
  assert.equal(isNearNeighbor(1, neighbor.x - 45, neighbor), true);
  stepNeighborNpc(neighbor, 1, neighbor.x - 45, 'neighbor_yard', 0.05);
  assert.equal(neighbor.facing, -1);
  assert.equal(neighbor.pose, 'wave');

  // Gifting kitchen food raises friendship and produces warm gratitude without toggling follow
  const foodOutcome = interactWithNeighbor(neighbor, neighbor.x - 40, 'soup_rice');
  assert.equal(foodOutcome.fedDish, 'soup_rice');
  assert.equal(neighbor.friendship, 2);
  assert.equal(neighbor.followingPlayer, false);

  // Chatting without food invites Neighbor Xiaoqing to follow along!
  const followOutcome = interactWithNeighbor(neighbor, neighbor.x - 40, null);
  assert.equal(followOutcome.followingNow, true);
  assert.equal(neighbor.followingPlayer, true);

  // Step her following the player into the main house living room!
  for (let i = 0; i < 240; i++) {
    stepNeighborNpc(neighbor, 1, 1320, 'living', 0.05);
  }
  assert.ok(Math.abs(neighbor.x - 1320) < 90, 'Neighbor should walk over to follow player into living room');
});

test('clicking the chimney resolves to Floor 4 and follow camera tracks character up to chimney', () => {
  const chimneyTarget = resolveHouseClickTarget(CHIMNEY_SPEC.centerX, 130);
  assert.ok(chimneyTarget);
  assert.equal(chimneyTarget.floor, 4);

  const diningTarget = resolveHouseClickTarget(1546, 650);
  assert.ok(diningTarget);
  assert.equal(diningTarget.floor, 1);
  assert.equal(getRoomAtPosition(diningTarget.floor, diningTarget.x).id, 'dining');

  const cam = { x: 1112, y: 634, zoom: 1.2, mode: 'follow' as const };
  const target = computeCameraTarget('follow', CHIMNEY_SPEC.centerX, CHIMNEY_SPEC.platformY, 1, 1280, 800);
  for (let i = 0; i < 120; i++) {
    stepCamera(cam, target, 0.016);
  }
  assert.ok(Math.abs(cam.x - target.x) < 2);
  assert.ok(Math.abs(cam.y - target.y) < 2);

  const roundTrip = screenPointToWorld(640, 400, 1280, 800, cam);
  assert.ok(Math.abs(roundTrip.x - cam.x) < 0.01);
});
