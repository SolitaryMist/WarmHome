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

test('expanded world has spacious outdoor park, dining room, kitchens, and climbable chimney', () => {
  assert.ok(WORLD_WIDTH >= 2500, 'World should be very wide');
  assert.ok(HOUSE_BODY.leftX >= 1000, 'Left outdoor park+yard should be >1000px wide');
  assert.ok(HOUSE_BODY.rightX - HOUSE_BODY.leftX >= 1050, 'House should comfortably fit dining room + all rooms');
  assert.equal(ROOF_TRIANGLE.baseY, HOUSE_BODY.topY, 'Triangular roof sits flush on rectangular body');
  assert.equal(FLOORS[4].floorY, CHIMNEY_SPEC.platformY, 'Floor 4 stands inside the rooftop chimney');
});

test('all 15 outdoor, walk-in tent, indoor, dining, and chimney rooms exist and resolve cleanly', () => {
  assert.equal(ROOMS.length, 15);
  assert.equal(getRoomAtPosition(1, 148).id, 'park_pond');
  assert.equal(getRoomAtPosition(1, 456).id, 'camping_tent');
  assert.equal(getRoomAtPosition(1, 786).id, 'yard');
  assert.equal(getRoomAtPosition(1, 1546).id, 'dining');
  assert.equal(getRoomAtPosition(1, 1730).id, 'kitchen_1f');
  assert.equal(getRoomAtPosition(2, 1968).id, 'kitchen_2f');
  assert.equal(getRoomAtPosition(3, 1450).id, 'warehouse_3f');
  assert.equal(getRoomAtPosition(4, CHIMNEY_SPEC.centerX).id, 'chimney_4f');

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

  // Verify clicking inside the walk-in tent resolves to Floor 1 inside camping_tent
  const tentClick = resolveHouseClickTarget(456, 650);
  assert.ok(tentClick);
  assert.equal(tentClick.floor, 1);
  assert.equal(getRoomAtPosition(tentClick.floor, tentClick.x).id, 'camping_tent');
});

test('character can walk from 1F kitchen to dining room and climb all the way into the rooftop chimney (4F)', () => {
  const char = createInitialCharacter();
  // Walk from entrance to 1F kitchen food counter, then to dining table
  char.path = computePathToTarget(char.floor, char.x, 1, 1776);
  for (let i = 0; i < 300; i++) {
    stepCharacterMovement(char, { left: false, right: false, up: false, down: false }, 0.03);
    if (char.path.length === 0) break;
  }
  assert.equal(getRoomAtPosition(char.floor, char.x).id, 'kitchen_1f');

  // Now climb all the way from 1F -> 2F -> 3F -> 4F chimney!
  char.path = computePathToTarget(char.floor, char.x, 4, CHIMNEY_SPEC.centerX);
  assert.ok(
    char.path.filter((w) => w.kind === 'climb').length === 3,
    'Path from 1F to 4F chimney should include 3 climb segments (1->2, 2->3, 3->4)'
  );
  for (let i = 0; i < 900; i++) {
    stepCharacterMovement(char, { left: false, right: false, up: false, down: false }, 0.03);
    if (char.path.length === 0) break;
  }
  assert.equal(char.floor, 4);
  assert.equal(getRoomAtPosition(char.floor, char.x).id, 'chimney_4f');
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
