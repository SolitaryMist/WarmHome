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
  TWIN_CHIMNEY_SPEC,
  TWIN_HOUSE_BODY,
  TWIN_HOUSE_OFFSET_X,
  TWIN_ROOF_TRIANGLE,
  WORLD_WIDTH,
} from './houseLayout.ts';
import {
  clampXForFloor,
  computePathToTarget,
  createInitialCharacter,
  getRoomAtPosition,
  resolveHouseClickTarget,
  stepCharacterMovement,
} from './navigation.ts';
import {
  createInitialNeighbors,
  interactWithNeighbor,
  isNearNeighbor,
  stepNeighborNpc,
} from './neighbor.ts';

test('expanded world has park, main 3-story house, Xiaoqing cottage, and Xiaoyu identical twin 3-story house', () => {
  assert.ok(WORLD_WIDTH >= 4300, 'World should comfortably fit park + main house + Xiaoqing + Xiaoyu twin house');
  assert.ok(HOUSE_BODY.leftX >= 1000, 'Left outdoor park+yard should be >1000px wide');
  assert.equal(
    TWIN_HOUSE_BODY.rightX - TWIN_HOUSE_BODY.leftX,
    HOUSE_BODY.rightX - HOUSE_BODY.leftX,
    'Twin neighbor house should have identical width to main house'
  );
  assert.equal(
    TWIN_ROOF_TRIANGLE.apexY,
    ROOF_TRIANGLE.apexY,
    'Twin neighbor house should have identical triangular roof peak'
  );
  assert.equal(
    TWIN_CHIMNEY_SPEC.centerX - CHIMNEY_SPEC.centerX,
    TWIN_HOUSE_OFFSET_X,
    'Twin chimney sits at the exact offset matching main house chimney'
  );
  assert.ok(NEIGHBOR_HOUSE.leftX > HOUSE_BODY.rightX + 200, 'Xiaoqing cottage sits across shared garden lane');
  assert.ok(TWIN_HOUSE_BODY.leftX > NEIGHBOR_HOUSE.rightX + 100, 'Xiaoyu twin house sits right of Xiaoqing cottage');
  assert.equal(FLOORS[4].floorY, CHIMNEY_SPEC.platformY, 'Floor 4 stands inside the rooftop chimney');
});

test('all 29 rooms (including all 12 twin house rooms) and interactables exist and resolve cleanly', () => {
  assert.equal(ROOMS.length, 29);
  assert.equal(getRoomAtPosition(1, 148).id, 'park_pond');
  assert.equal(getRoomAtPosition(1, 456).id, 'camping_tent');
  assert.equal(getRoomAtPosition(1, 786).id, 'yard');
  assert.equal(getRoomAtPosition(1, 1546).id, 'dining');
  assert.equal(getRoomAtPosition(2, 1968).id, 'kitchen_2f');
  assert.equal(getRoomAtPosition(3, 1450).id, 'warehouse_3f');
  assert.equal(getRoomAtPosition(4, CHIMNEY_SPEC.centerX).id, 'chimney_4f');
  assert.equal(getRoomAtPosition(1, 2320).id, 'neighbor_yard');
  assert.equal(getRoomAtPosition(1, 2636).id, 'neighbor_house');

  // Verify identical twin house rooms across all 4 floors
  assert.equal(getRoomAtPosition(1, 3154).id, 'twin_entrance');
  assert.equal(getRoomAtPosition(1, 1546 + TWIN_HOUSE_OFFSET_X).id, 'twin_dining');
  assert.equal(getRoomAtPosition(2, 1968 + TWIN_HOUSE_OFFSET_X).id, 'twin_kitchen_2f');
  assert.equal(getRoomAtPosition(3, 1450 + TWIN_HOUSE_OFFSET_X).id, 'twin_warehouse_3f');
  assert.equal(getRoomAtPosition(4, TWIN_CHIMNEY_SPEC.centerX).id, 'twin_chimney_4f');

  // Verify cloned twin interactables exist
  assert.ok(INTERACTABLES.some((i) => i.id === 'twin_sofa_1f' && i.roomId === 'twin_living'));
  assert.ok(INTERACTABLES.some((i) => i.id === 'twin_dining_table_1f' && i.kind === 'dining_table'));
  assert.ok(INTERACTABLES.some((i) => i.id === 'twin_chimney_top' && i.floor === 4));

  // Verify clicking inside twin house 2F, 3F attic, and 4F chimney resolves cleanly
  const twin2fClick = resolveHouseClickTarget(1588 + TWIN_HOUSE_OFFSET_X, 460);
  assert.ok(twin2fClick);
  assert.equal(twin2fClick.floor, 2);
  assert.equal(getRoomAtPosition(twin2fClick.floor, twin2fClick.x).id, 'twin_bedroom_2f');

  const twin3fClick = resolveHouseClickTarget(1480 + TWIN_HOUSE_OFFSET_X, 290);
  assert.ok(twin3fClick);
  assert.equal(twin3fClick.floor, 3);
  assert.equal(getRoomAtPosition(twin3fClick.floor, twin3fClick.x).id, 'twin_warehouse_3f');

  const twinChimneyClick = resolveHouseClickTarget(TWIN_CHIMNEY_SPEC.centerX, 130);
  assert.ok(twinChimneyClick);
  assert.equal(twinChimneyClick.floor, 4);
  assert.equal(getRoomAtPosition(twinChimneyClick.floor, twinChimneyClick.x).id, 'twin_chimney_4f');
});

test('multi-building navigation prevents mid-air walking and routes 3F main house -> 4F twin chimney via 1F', () => {
  // Floor 2 clamping stays strictly inside whichever building the character is standing in
  assert.ok(clampXForFloor(2, 2600, 1600) <= HOUSE_BODY.rightX);
  assert.ok(clampXForFloor(2, 2600, 3500) >= TWIN_HOUSE_BODY.leftX);

  const char = createInitialCharacter();
  // Start inside main house 3F warehouse
  char.floor = 3;
  char.x = 1480;
  char.y = FLOORS[3].floorY;

  // Route all the way to Neighbor Xiaoyu's identical 4F rooftop chimney!
  char.path = computePathToTarget(char.floor, char.x, 4, TWIN_CHIMNEY_SPEC.centerX);
  const climbs = char.path.filter((w) => w.kind === 'climb');
  assert.equal(
    climbs.length,
    5,
    'Cross-building 3F -> 4F path should descend 3->2->1 in main house and climb 1->2->3->4 in twin house'
  );

  for (let i = 0; i < 2000; i++) {
    stepCharacterMovement(char, { left: false, right: false, up: false, down: false }, 0.03);
    if (char.path.length === 0) break;
  }
  assert.equal(char.floor, 4);
  assert.equal(getRoomAtPosition(char.floor, char.x).id, 'twin_chimney_4f');
});

test('both Neighbor Xiaoqing and Neighbor Xiaoyu greet, accept food, and follow with clean spacing', () => {
  const neighbors = createInitialNeighbors();
  assert.equal(neighbors.length, 2);
  const [xiaoqing, xiaoyu] = neighbors;
  assert.equal(xiaoqing.id, 'xiaoqing');
  assert.equal(xiaoyu.id, 'xiaoyu');
  assert.equal(getRoomAtPosition(1, xiaoqing.x).id, 'neighbor_yard');
  assert.equal(getRoomAtPosition(1, xiaoyu.x).id, 'twin_entrance');

  // Approaching Xiaoyu makes him face player and wave
  assert.equal(isNearNeighbor(1, xiaoyu.x - 40, xiaoyu), true);
  stepNeighborNpc(xiaoyu, 1, xiaoyu.x - 40, 'twin_entrance', 0.05);
  assert.equal(xiaoyu.facing, -1);
  assert.equal(xiaoyu.pose, 'wave');

  // Gifting food raises Xiaoyu's friendship
  const foodOutcome = interactWithNeighbor(xiaoyu, xiaoyu.x - 36, 'noodles');
  assert.equal(foodOutcome.neighborId, 'xiaoyu');
  assert.equal(foodOutcome.fedDish, 'noodles');
  assert.equal(xiaoyu.friendship, 2);

  // Invite both Xiaoqing and Xiaoyu to follow together
  interactWithNeighbor(xiaoqing, xiaoqing.x - 30, null);
  interactWithNeighbor(xiaoyu, xiaoyu.x - 30, null);
  assert.equal(xiaoqing.followingPlayer, true);
  assert.equal(xiaoyu.followingPlayer, true);

  for (let i = 0; i < 360; i++) {
    stepNeighborNpc(xiaoqing, 1, 1320, 'living', 0.05, 0);
    stepNeighborNpc(xiaoyu, 1, 1320, 'living', 0.05, 1);
  }
  assert.ok(Math.abs(xiaoqing.x - 1320) < 90, 'Xiaoqing follows into living room');
  assert.ok(Math.abs(xiaoyu.x - 1320) < 140, 'Xiaoyu follows into living room');
  assert.ok(Math.abs(xiaoqing.x - xiaoyu.x) >= 24, 'Two following neighbors keep friendly spacing');
});

test('camera smoothly tracks character up to twin chimney and round-trips screen coordinates', () => {
  const cam = { x: 3154, y: 634, zoom: 1.2, mode: 'follow' as const };
  const target = computeCameraTarget(
    'follow',
    TWIN_CHIMNEY_SPEC.centerX,
    TWIN_CHIMNEY_SPEC.platformY,
    1,
    1280,
    800
  );
  for (let i = 0; i < 120; i++) {
    stepCamera(cam, target, 0.016);
  }
  assert.ok(Math.abs(cam.x - target.x) < 2);
  assert.ok(Math.abs(cam.y - target.y) < 2);

  const roundTrip = screenPointToWorld(640, 400, 1280, 800, cam);
  assert.ok(Math.abs(roundTrip.x - cam.x) < 0.01);
});
