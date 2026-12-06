import {
  CHIMNEY_SPEC,
  FLOORS,
  FOOD_DISHES,
  FoodDishId,
  HOUSE_BODY,
  HouseInteractiveState,
  InteractableItem,
  ROOF_TRIANGLE,
  ROOMS,
  STAIRS,
  TWIN_HOUSE_OFFSET_X,
  VASE_SPOTS,
  VASE_STYLES,
  VaseStyleId,
  WORLD_HEIGHT,
  WORLD_WIDTH,
  getRoofInteriorBoundsAtY,
} from './houseLayout';
import { CharacterState } from './navigation';
import { NeighborState } from './neighbor';
import { drawNeighborCharacter, drawNeighborWorldAndCottage } from './neighborRenderer';

type ParticleKind = 'smoke' | 'steam' | 'bubble' | 'sparkle' | 'dust' | 'zzz' | 'heart';

interface Particle {
  active: boolean;
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

const PARTICLE_POOL_SIZE = 128;

export class ParticleSystem {
  private pool: Particle[];
  private cursor = 0;

  constructor() {
    this.pool = Array.from({ length: PARTICLE_POOL_SIZE }, () => ({
      active: false,
      kind: 'smoke',
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 1,
      size: 4,
      color: '#ffffff',
    }));
  }

  public spawn(
    kind: ParticleKind,
    x: number,
    y: number,
    vx: number,
    vy: number,
    maxLife: number,
    size: number,
    color: string
  ): void {
    const p = this.pool[this.cursor];
    this.cursor = (this.cursor + 1) % PARTICLE_POOL_SIZE;
    p.active = true;
    p.kind = kind;
    p.x = x;
    p.y = y;
    p.vx = vx;
    p.vy = vy;
    p.life = 0;
    p.maxLife = maxLife;
    p.size = size;
    p.color = color;
  }

  public update(dt: number): void {
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const p = this.pool[i];
      if (!p.active) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'smoke' || p.kind === 'steam') {
        p.vx += Math.sin(p.life * 3 + i) * 4 * dt;
        p.size += 5.2 * dt;
      } else if (p.kind === 'bubble') {
        p.x += Math.sin(p.life * 4.5 + i) * 10 * dt;
      } else if (p.kind === 'dust') {
        p.vx *= 0.94;
      }
    }
  }

  public render(ctx: CanvasRenderingContext2D): void {
    for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
      const p = this.pool[i];
      if (!p.active) continue;
      const t = p.life / p.maxLife;
      const alpha = Math.sin(Math.min(1, t) * Math.PI);

      ctx.save();
      if (p.kind === 'zzz') {
        ctx.globalAlpha = Math.max(0, alpha * 0.9);
        ctx.fillStyle = p.color;
        ctx.font = `700 ${Math.round(p.size)}px "Noto Sans SC", sans-serif`;
        ctx.fillText('Z', p.x, p.y);
      } else if (p.kind === 'heart') {
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.fillStyle = p.color;
        ctx.translate(p.x, p.y);
        const s = p.size * 0.55;
        ctx.beginPath();
        ctx.moveTo(0, s);
        ctx.bezierCurveTo(-s * 1.6, -s * 0.2, -s * 1.1, -s * 1.4, 0, -s * 0.5);
        ctx.bezierCurveTo(s * 1.1, -s * 1.4, s * 1.6, -s * 0.2, 0, s);
        ctx.fill();
      } else if (p.kind === 'bubble') {
        ctx.globalAlpha = Math.max(0, alpha * 0.85);
        ctx.strokeStyle = p.color;
        ctx.fillStyle = 'rgba(225, 248, 255, 0.32)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Specular highlight dot
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.beginPath();
        ctx.arc(p.x - p.size * 0.32, p.y - p.size * 0.32, Math.max(1, p.size * 0.24), 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'sparkle') {
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.fillStyle = p.color;
        ctx.translate(p.x, p.y);
        ctx.rotate(t * 2.5);
        const s = p.size * (1 - t * 0.35);
        ctx.beginPath();
        ctx.moveTo(0, -s);
        ctx.lineTo(s * 0.3, -s * 0.3);
        ctx.lineTo(s, 0);
        ctx.lineTo(s * 0.3, s * 0.3);
        ctx.lineTo(0, s);
        ctx.lineTo(-s * 0.3, s * 0.3);
        ctx.lineTo(-s, 0);
        ctx.lineTo(-s * 0.3, -s * 0.3);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.globalAlpha = Math.max(0, alpha * (p.kind === 'smoke' ? 0.34 : 0.45));
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
}

export interface RenderContextState {
  time: number;
  character: CharacterState;
  neighbors: NeighborState[];
  house: HouseInteractiveState;
  nearestInteractable: InteractableItem | null;
  hoveredWorld: { x: number; y: number } | null;
  isDraggingChar: boolean;
  dragWorld: { x: number; y: number } | null;
  showVaseHighlights: boolean;
  hideEmote?: boolean;
  particles: ParticleSystem;
  visibleWorldRect?: { left: number; right: number; top: number; bottom: number };
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawCompleteThreeStoryHouse(
  ctx: CanvasRenderingContext2D,
  state: RenderContextState,
  isTwin: boolean
): void {
  const { house, time } = state;
  const isNight = house.isNight;

  // House Foundation Shadow & Rectangular 2-Story Exterior Shell + Triangular Roof Shell
  drawHouseShadowAndFoundation(ctx, isNight);
  drawHouseOuterShell(ctx, isNight);

  // Clipped Interior Rooms (Rectangular 1F+2F + Triangular 3F Attic!)
  ctx.save();
  buildHouseInteriorClipPath(ctx);
  ctx.clip();

  drawRoomWallpapers(ctx, isNight);
  drawInteriorDividersAndArchways(ctx, isNight);
  drawAllRoomFurniture(ctx, state, isTwin);
  drawStairsAndLadders(ctx);
  drawFloorSlabs(ctx);
  drawRoomLabels(ctx, isNight);

  ctx.restore();

  // Crisp Exterior Walls, Corner Trim & Triangular Roof Shingles Frame
  drawHouseExteriorFrameAndRoof(ctx, isNight);

  // Climbable Cutaway Brick Chimney Shaft + 3F->4F Chimney Ladder
  drawChimneyCutawayBackAndLadder(ctx, isNight);

  // Front Entrance Porch Awning, Doorway & Interactive Flower Vases
  drawFrontEntrancePorchAndVases(ctx, state, isTwin);

  // Crisp sky plaque above Neighbor Xiaoyu's identical 3-story house peak!
  if (isTwin) {
    drawOutdoorPlaque(
      ctx,
      ROOF_TRIANGLE.apexX,
      ROOF_TRIANGLE.apexY - 34,
      '邻居小宇家 · 同款三层小屋',
      152,
      isNight
    );
  }

  // Cozy Night Lamp Lighting Overlay inside the House
  if (isNight) {
    drawNightLampLighting(ctx, house, time);
  }
}

export function renderHouseScene(
  ctx: CanvasRenderingContext2D,
  state: RenderContextState
): void {
  const { time, character, house, nearestInteractable, particles, visibleWorldRect } = state;
  const isNight = house.isNight;
  const isVisibleX = (left: number, right: number): boolean => {
    if (!visibleWorldRect) return true;
    return right >= visibleWorldRect.left && left <= visibleWorldRect.right;
  };

  // 1. Seamless Full-Bleed Sky, Hills & Meadow Backdrop
  drawBackdrop(ctx, time, isNight, visibleWorldRect);

  // 2. Outdoor Yard Background Elements (Fence, Tree Canopy, Pinwheel, Doghouse, Trampoline, Bubble Machine)
  if (isVisibleX(-80, 1140)) {
    drawOutdoorYard(ctx, state);
  }

  // 3. Our Main 3-Story Triangular-Roof Cutaway House (x = 1068..2168)
  if (isVisibleX(980, 2220)) {
    drawCompleteThreeStoryHouse(ctx, state, false);
  }

  // 4. Side Garden Door, Shared Neighbor Garden Lane & Neighbor Xiaoqing's Cozy Cutaway Cottage!
  if (isVisibleX(2140, 4340)) {
    drawNeighborWorldAndCottage(ctx, house, time, isNight);
  }

  // 5. Neighbor Xiaoyu's 100% Identical 3-Story Triangular-Roof Cutaway House (x = 3108..4208)!
  if (isVisibleX(3020, 4260)) {
    ctx.save();
    ctx.translate(TWIN_HOUSE_OFFSET_X, 0);
    drawCompleteThreeStoryHouse(ctx, state, true);
    ctx.restore();
  }

  // 6. Click Target Ring
  if (character.path.length > 0) {
    const dest = character.path[character.path.length - 1];
    const pulse = 0.65 + 0.35 * Math.sin(time * 7);
    ctx.save();
    ctx.strokeStyle = isNight ? '#F6C96E' : '#C2593F';
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.75 * pulse;
    ctx.beginPath();
    ctx.ellipse(dest.x, dest.y - 3, 12 + pulse * 4, 4.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 7. Proximity Highlight Ring for Nearest Interactable
  if (nearestInteractable && !state.isDraggingChar) {
    drawInteractableHighlight(ctx, nearestInteractable, time, isNight);
  }

  // 8a. Living Animated Neighbor Characters (邻居小晴 & 邻居小宇!)
  const playerHasBubble =
    !state.hideEmote && Boolean(character.emoteText) && character.emoteTimer > 0 && !state.isDraggingChar;
  for (const neighbor of state.neighbors) {
    if (isVisibleX(neighbor.x - 160, neighbor.x + 160)) {
      const liftEmote =
        playerHasBubble && character.floor === 1 && Math.abs(neighbor.x - character.x) < 190;
      drawNeighborCharacter(ctx, neighbor, time, isNight, Boolean(state.hideEmote), liftEmote);
    }
  }

  // 8b. Animated Resident Character (walk, climb, sit, sleep, eat, brush_wash, swing, bounce, carrying food!)
  drawCharacter(
    ctx,
    character,
    house.carryingFood,
    time,
    state.isDraggingChar,
    state.dragWorld,
    Boolean(state.hideEmote)
  );

  // 9. Cutaway Glamping Tent Front Rolled Flaps & Both Houses' Chimney Front Parapet Frames
  if (isVisibleX(280, 580)) {
    drawWalkInTentFrontFlaps(ctx, FLOORS[1].floorY, isNight);
  }
  if (isVisibleX(1780, 1940)) {
    drawChimneyCutawayFront(ctx, isNight, house.chimneyRingTimer, time);
  }
  if (isVisibleX(1780 + TWIN_HOUSE_OFFSET_X, 1940 + TWIN_HOUSE_OFFSET_X)) {
    ctx.save();
    ctx.translate(TWIN_HOUSE_OFFSET_X, 0);
    drawChimneyCutawayFront(ctx, isNight, house.chimneyRingTimer, time);
    ctx.restore();
  }

  // 10. Yard Puppy Foreground
  if (isVisibleX(900, 1020)) {
    drawYardPuppy(ctx, time, house.puppyHappyTimer);
  }

  // 11. Pooled Particles (smoke, steam, soap bubbles, sparkles, hearts, Zzz)
  particles.render(ctx);

  // 12. Foreground Garden Grass Tufts
  drawForegroundGarden(ctx, time, isNight);
}

function drawBackdrop(
  ctx: CanvasRenderingContext2D,
  time: number,
  isNight: boolean,
  visibleRect?: { left: number; right: number; top: number; bottom: number }
): void {
  const minX = visibleRect ? visibleRect.left : -460;
  const maxX = visibleRect ? visibleRect.right : WORLD_WIDTH + 460;
  const minY = visibleRect ? Math.min(0, visibleRect.top) : -220;
  const maxY = visibleRect ? Math.max(WORLD_HEIGHT, visibleRect.bottom) : WORLD_HEIGHT + 240;

  const skyGrad = ctx.createLinearGradient(0, minY, 0, WORLD_HEIGHT);
  if (isNight) {
    skyGrad.addColorStop(0, '#161F30');
    skyGrad.addColorStop(0.58, '#233046');
    skyGrad.addColorStop(1, '#2D3A4A');
  } else {
    skyGrad.addColorStop(0, '#CBE0E4');
    skyGrad.addColorStop(0.55, '#E6EFEA');
    skyGrad.addColorStop(1, '#F2EFE6');
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(minX, minY, maxX - minX, maxY - minY);

  if (isNight) {
    const stars = [
      [-120, 110], [80, 92], [220, 146], [360, 74], [520, 128], [680, 82],
      [840, 140], [1020, 88], [1220, 62], [1420, 95], [1660, 58], [1860, 84],
      [2040, 126], [2210, 78], [2380, 142], [2560, 105], [2780, 72], [2980, 118],
      [3220, 68], [3460, 102], [3720, 64], [3960, 94], [4180, 122], [4380, 86],
      [160, 224], [540, 210], [940, 214], [2180, 206], [2420, 232], [3020, 214], [4260, 220],
    ];
    for (let i = 0; i < stars.length; i++) {
      const [sx, sy] = stars[i];
      if (sx < minX - 10 || sx > maxX + 10) continue;
      const twinkle = 0.45 + 0.55 * Math.sin(time * 2.1 + i * 1.7);
      ctx.fillStyle = `rgba(255, 248, 220, ${twinkle.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, i % 3 === 0 ? 2.2 : 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
    if (2240 >= minX - 60 && 2240 <= maxX + 60) {
      ctx.save();
      ctx.fillStyle = '#F7E7B4';
      ctx.beginPath();
      ctx.arc(2240, 118, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1D293E';
      ctx.beginPath();
      ctx.arc(2253, 112, 25, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else {
    if (2240 >= minX - 110 && 2240 <= maxX + 110) {
      const sunGrad = ctx.createRadialGradient(2240, 116, 10, 2240, 116, 92);
      sunGrad.addColorStop(0, 'rgba(255, 241, 194, 0.95)');
      sunGrad.addColorStop(0.45, 'rgba(255, 235, 178, 0.35)');
      sunGrad.addColorStop(1, 'rgba(255, 235, 178, 0)');
      ctx.fillStyle = sunGrad;
      ctx.beginPath();
      ctx.arc(2240, 116, 92, 0, Math.PI * 2);
      ctx.fill();
    }

    const cloudSpan = WORLD_WIDTH + 480;
    const clouds: [number, number, number][] = [
      [((140 + time * 6.5) % cloudSpan) - 180, 126, 0.98],
      [((640 + time * 4.4) % cloudSpan) - 180, 96, 0.78],
      [((1160 + time * 5.2) % cloudSpan) - 180, 148, 0.85],
      [((1740 + time * 4.0) % cloudSpan) - 180, 92, 0.76],
      [((2280 + time * 5.6) % cloudSpan) - 180, 152, 0.9],
      [((2860 + time * 4.8) % cloudSpan) - 180, 108, 0.82],
      [((3480 + time * 5.4) % cloudSpan) - 180, 138, 0.88],
      [((4080 + time * 4.2) % cloudSpan) - 180, 96, 0.78],
    ];
    for (const [cx, cy, cs] of clouds) {
      if (cx >= minX - 110 && cx <= maxX + 110) {
        drawCloud(ctx, cx, cy, cs);
      }
    }
  }

  // Distant rolling hills spanning the entire countryside (x up to 4340+)
  ctx.fillStyle = isNight ? '#21313D' : '#C1D6C2';
  ctx.beginPath();
  ctx.moveTo(minX, 650);
  ctx.quadraticCurveTo(180, 566, 520, 628);
  ctx.quadraticCurveTo(860, 578, 1240, 622);
  ctx.quadraticCurveTo(1640, 574, 2060, 618);
  ctx.quadraticCurveTo(2540, 566, 3040, 624);
  ctx.quadraticCurveTo(3520, 572, 3980, 620);
  ctx.quadraticCurveTo(4260, 576, maxX, 636);
  ctx.lineTo(maxX, maxY);
  ctx.lineTo(minX, maxY);
  ctx.closePath();
  ctx.fill();

  // Midground soft hillside band
  ctx.fillStyle = isNight ? '#1D2D34' : '#B7CEB2';
  ctx.beginPath();
  ctx.moveTo(minX, 682);
  ctx.quadraticCurveTo(320, 638, 760, 672);
  ctx.quadraticCurveTo(1480, 646, 2120, 668);
  ctx.quadraticCurveTo(2860, 640, 3580, 670);
  ctx.quadraticCurveTo(4080, 642, maxX, 676);
  ctx.lineTo(maxX, maxY);
  ctx.lineTo(minX, maxY);
  ctx.closePath();
  ctx.fill();

  // Expansive meadow lawn
  ctx.fillStyle = isNight ? '#1B2A2B' : '#AFC7A7';
  ctx.fillRect(minX, 696, maxX - minX, maxY - 696);

  // Subtle meadow horizon strip
  ctx.fillStyle = isNight ? '#243736' : '#9CB793';
  ctx.fillRect(minX, 696, maxX - minX, 5);
}

function drawCloud(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(255, 253, 248, 0.78)';
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.arc(24, -8, 28, 0, Math.PI * 2);
  ctx.arc(54, -2, 23, 0, Math.PI * 2);
  ctx.arc(74, 6, 16, 0, Math.PI * 2);
  ctx.arc(-20, 7, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawOutdoorYard(ctx: CanvasRenderingContext2D, state: RenderContextState): void {
  const { time, character, house } = state;
  const isNight = house.isNight;
  const groundY = FLOORS[1].floorY;

  ctx.save();

  // === A. FAR-LEFT PARK, DUCK POND & WALK-IN GLAMPING TENT (x = 40..544) ===
  // Decorative tree framing the far-left park meadow
  drawDecorativeTree(ctx, 50, groundY, 0.9, isNight, false);

  // Sparkling duck pond with lily pads, wooden mini-dock, and animated swimming ducks! (x = 148)
  drawDuckPond(ctx, 148, groundY, time, house.duckFeedTimer, isNight);

  // Cozy wooden park bench (x = 258)
  drawParkBench(ctx, 258, groundY, isNight);

  // Park zone wooden plaque
  drawOutdoorPlaque(ctx, 182, groundY - 166, '鸭子池塘', 68, isNight);

  // Cutaway Walk-In Glamping Tent (x = 312..540) with Sleeping Cot, Brush/Wash Basin & Restroom!
  const isBrushingInTent =
    character.pose === 'brush_wash' && character.activeItemId === 'tent_washbasin';
  drawWalkInTentBack(ctx, 426, groundY, house.tentLampOn, isBrushingInTent, time, isNight);

  // === B. FRONT YARD PLAYGROUND (x = 544..1044) ===
  const fenceColor = isNight ? '#5C544B' : '#EFE7D8';
  const fenceStroke = isNight ? '#3D3731' : '#CBBCA6';
  ctx.fillStyle = fenceColor;
  ctx.strokeStyle = fenceStroke;
  ctx.lineWidth = 1.2;
  ctx.fillRect(546, groundY - 38, 486, 5);
  ctx.fillRect(546, groundY - 18, 486, 5);
  ctx.beginPath();
  for (let fx = 550; fx <= 1026; fx += 20) {
    ctx.moveTo(fx, groundY);
    ctx.lineTo(fx, groundY - 46);
    ctx.lineTo(fx + 5, groundY - 52);
    ctx.lineTo(fx + 10, groundY - 46);
    ctx.lineTo(fx + 10, groundY);
    ctx.closePath();
  }
  ctx.fill();
  ctx.stroke();

  // Playground zone wooden plaque
  drawOutdoorPlaque(ctx, 786, groundY - 166, '室外游乐场', 78, isNight);

  // Winding stone walkway stretching from the pond past the glamping tent to the front door
  const stones = [
    { x: 224, y: 722, rx: 14, ry: 5 },
    { x: 286, y: 724, rx: 15, ry: 5 },
    { x: 356, y: 724, rx: 15, ry: 5 },
    { x: 426, y: 724, rx: 16, ry: 5 },
    { x: 498, y: 724, rx: 15, ry: 5 },
    { x: 586, y: 722, rx: 16, ry: 5 },
    { x: 668, y: 724, rx: 17, ry: 5.5 },
    { x: 744, y: 722, rx: 16, ry: 5.5 },
    { x: 838, y: 724, rx: 17, ry: 5.5 },
    { x: 922, y: 722, rx: 18, ry: 6 },
    { x: 1002, y: 720, rx: 19, ry: 6 },
    { x: 1084, y: 718, rx: 24, ry: 7 },
  ];
  ctx.fillStyle = isNight ? '#4C565E' : '#DDD3C2';
  for (const s of stones) {
    ctx.beginPath();
    ctx.ellipse(s.x, s.y, s.rx, s.ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Big Leafy Yard Tree + Wooden Rope Swing (trunkX = 584, pivotX = 634)
  drawTreeAndSwing(ctx, time, character.pose === 'swing', isNight);

  // Two Colorful Spinning Garden Pinwheels
  drawPinwheel(ctx, 712, groundY, time, isNight);
  drawPinwheel(ctx, 926, groundY, time * 1.15 + 1.2, isNight);

  // Bouncy Garden Trampoline (x = 786)
  const isBouncing = character.pose === 'bounce';
  const matDip = isBouncing ? Math.max(0, -Math.sin(time * 7.2)) * 8 : 0;
  drawTrampoline(ctx, 786, groundY, matDip, isNight);

  // Colorful Soap Bubble Machine (x = 888)
  drawBubbleMachine(ctx, 888, groundY, house.bubbleMachineOn, time);

  // Cozy Wooden Doghouse behind Puppy (x = 974)
  drawDoghouse(ctx, 974, groundY, isNight);

  // Fluttering daytime butterflies across the spacious lawn
  if (!isNight) {
    drawButterfly(ctx, 412 + Math.sin(time * 0.9) * 34, groundY - 88 + Math.cos(time * 2.1) * 14, time, '#F4C65E');
    drawButterfly(ctx, 742 + Math.cos(time * 0.8) * 38, groundY - 102 + Math.sin(time * 2.4) * 12, time + 1.5, '#E98FA2');
  }

  ctx.restore();
}

function drawOutdoorPlaque(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  text: string,
  w: number,
  isNight: boolean
): void {
  ctx.save();
  ctx.fillStyle = isNight ? 'rgba(42, 34, 28, 0.85)' : 'rgba(255, 250, 241, 0.9)';
  roundRect(ctx, cx - w / 2, cy - 10, w, 20, 4);
  ctx.fill();
  ctx.strokeStyle = isNight ? 'rgba(218, 178, 128, 0.3)' : 'rgba(92, 134, 88, 0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.font = '600 11px "Noto Sans SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = isNight ? '#E7D5BE' : '#3E6241';
  ctx.fillText(text, cx, cy + 0.5);
  ctx.restore();
}

function drawDecorativeTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  scale: number,
  isNight: boolean,
  withFruit: boolean
): void {
  ctx.save();
  ctx.translate(x, groundY);
  ctx.scale(scale, scale);

  ctx.fillStyle = isNight ? '#4F3828' : '#7C5336';
  ctx.beginPath();
  ctx.moveTo(-11, 0);
  ctx.quadraticCurveTo(-7, -68, -8, -138);
  ctx.lineTo(8, -138);
  ctx.quadraticCurveTo(7, -68, 13, 0);
  ctx.closePath();
  ctx.fill();

  const leafDark = isNight ? '#264336' : '#4E8255';
  const leafMid = isNight ? '#315442' : '#639C66';
  const leafLight = isNight ? '#3D674E' : '#7DB67B';
  const puffs: [number, number, number, string][] = [
    [-30, -148, 34, leafDark],
    [28, -146, 32, leafDark],
    [0, -172, 40, leafMid],
    [-16, -158, 30, leafLight],
    [18, -152, 26, leafLight],
  ];
  for (const [px, py, pr, col] of puffs) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }

  if (withFruit) {
    ctx.fillStyle = '#E06449';
    for (const [fx, fy] of [[-18, -154], [14, -172], [22, -142]]) {
      ctx.beginPath();
      ctx.arc(fx, fy, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawFlowerBush(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  isNight: boolean,
  flowerColor: string
): void {
  ctx.save();
  ctx.fillStyle = isNight ? '#274435' : '#5E925F';
  ctx.beginPath();
  ctx.arc(x - 14, groundY - 12, 14, 0, Math.PI * 2);
  ctx.arc(x, groundY - 18, 17, 0, Math.PI * 2);
  ctx.arc(x + 15, groundY - 11, 13, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = flowerColor;
  for (const [fx, fy] of [[x - 12, groundY - 16], [x + 2, groundY - 22], [x + 13, groundY - 13], [x - 3, groundY - 11]]) {
    ctx.beginPath();
    ctx.arc(fx, fy, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawDuckPond(
  ctx: CanvasRenderingContext2D,
  cx: number,
  groundY: number,
  time: number,
  feedTimer: number,
  isNight: boolean
): void {
  ctx.save();
  const pondY = groundY + 6;
  // Soft sandy/pebble bank
  ctx.fillStyle = isNight ? '#444F4D' : '#C9C0AA';
  ctx.beginPath();
  ctx.ellipse(cx, pondY, 72, 20, 0, 0, Math.PI * 2);
  ctx.fill();

  // Pond water surface
  ctx.fillStyle = isNight ? '#24455A' : '#7BC1CE';
  ctx.beginPath();
  ctx.ellipse(cx, pondY, 64, 15.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Water shimmer ripples
  ctx.strokeStyle = isNight ? 'rgba(182, 222, 240, 0.28)' : 'rgba(255, 255, 255, 0.48)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 3; i++) {
    const rx = 18 + i * 14 + Math.sin(time * 2 + i) * 3;
    ctx.beginPath();
    ctx.ellipse(cx - 8 + i * 9, pondY + (i - 1) * 4, rx * 0.45, 3, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Green lily pads with a tiny pink lotus bloom
  ctx.fillStyle = isNight ? '#2D5E47' : '#5C9B68';
  ctx.beginPath();
  ctx.ellipse(cx - 38, pondY + 4, 10, 4, 0, 0.3, Math.PI * 1.9);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx + 36, pondY - 2, 9, 3.8, 0, 0.4, Math.PI * 1.95);
  ctx.fill();
  ctx.fillStyle = '#F29BB0';
  ctx.beginPath();
  ctx.arc(cx - 38, pondY + 1, 3.6, 0, Math.PI * 2);
  ctx.fill();

  // Tall pond reeds on the left bank
  ctx.strokeStyle = isNight ? '#355E44' : '#538956';
  ctx.lineWidth = 2.2;
  for (let i = 0; i < 4; i++) {
    const rx = cx - 64 + i * 7;
    const sway = Math.sin(time * 1.8 + i) * 3;
    ctx.beginPath();
    ctx.moveTo(rx, groundY + 4);
    ctx.quadraticCurveTo(rx + sway, groundY - 22, rx + sway * 1.4, groundY - 40 - (i % 2) * 8);
    ctx.stroke();
    if (i === 1 || i === 3) {
      ctx.fillStyle = '#734B2E';
      ctx.beginPath();
      ctx.ellipse(rx + sway * 1.3, groundY - 38 - (i % 2) * 8, 2.5, 6, 0.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Mini wooden viewing pier on the right edge of the pond
  ctx.fillStyle = isNight ? '#694A32' : '#A67449';
  ctx.fillRect(cx + 46, groundY - 12, 26, 6);
  ctx.fillStyle = isNight ? '#4F3623' : '#7C5332';
  ctx.fillRect(cx + 50, groundY - 6, 4, 14);
  ctx.fillRect(cx + 66, groundY - 6, 4, 14);

  // Two cute swimming ducks (hop and splash joyfully when fed!)
  const excited = feedTimer > 0;
  const speed = excited ? 4.8 : 1.1;
  const d1x = cx - 15 + Math.sin(time * speed) * (excited ? 15 : 10);
  const d1y = pondY - 2 - (excited ? Math.abs(Math.sin(time * 10)) * 5 : 0);
  const d1dir = Math.cos(time * speed) >= 0 ? 1 : -1;
  drawLittleDuck(ctx, d1x, d1y, d1dir, '#FFFDF7', '#F2B830');

  const d2x = cx + 18 + Math.cos(time * speed * 0.85) * (excited ? 12 : 9);
  const d2y = pondY + 3 - (excited ? Math.abs(Math.cos(time * 11)) * 4 : 0);
  const d2dir = -Math.sin(time * speed * 0.85) >= 0 ? 1 : -1;
  drawLittleDuck(ctx, d2x, d2y, d2dir, '#FBE27E', '#E38B2C');

  ctx.restore();
}

function drawLittleDuck(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dir: number,
  bodyColor: string,
  beakColor: string
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  // Body
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.ellipse(0, 0, 9.5, 5.2, 0, 0, Math.PI * 2);
  ctx.fill();
  // Head
  ctx.beginPath();
  ctx.arc(7, -6, 4.6, 0, Math.PI * 2);
  ctx.fill();
  // Beak
  ctx.fillStyle = beakColor;
  ctx.beginPath();
  ctx.moveTo(11, -6.5);
  ctx.lineTo(15.5, -5.2);
  ctx.lineTo(11, -4);
  ctx.closePath();
  ctx.fill();
  // Eye
  ctx.fillStyle = '#2B2018';
  ctx.beginPath();
  ctx.arc(8.2, -6.8, 1.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawParkBench(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  isNight: boolean
): void {
  ctx.save();
  // Wrought-iron dark legs
  ctx.fillStyle = '#3B4046';
  ctx.fillRect(x - 30, groundY - 20, 4, 20);
  ctx.fillRect(x + 26, groundY - 20, 4, 20);
  ctx.fillRect(x - 30, groundY - 38, 3.5, 22);
  ctx.fillRect(x + 26.5, groundY - 38, 3.5, 22);

  // Warm wooden backrest slats & seat
  ctx.fillStyle = isNight ? '#7E5739' : '#B57F4E';
  roundRect(ctx, x - 35, groundY - 38, 70, 7, 2);
  ctx.fill();
  roundRect(ctx, x - 35, groundY - 29, 70, 7, 2);
  ctx.fill();
  ctx.fillStyle = isNight ? '#8D6342' : '#C79260';
  roundRect(ctx, x - 36, groundY - 19, 72, 7, 2.5);
  ctx.fill();
  ctx.restore();
}

function drawWalkInTentBack(
  ctx: CanvasRenderingContext2D,
  cx: number,
  groundY: number,
  lampOn: boolean,
  waterRunning: boolean,
  time: number,
  isNight: boolean
): void {
  const halfW = 114; // spans x = 312..540
  const leftX = cx - halfW;
  const rightX = cx + halfW;
  const eaveY = groundY - 94;
  const peakY = groundY - 160;

  ctx.save();

  // 1. Tent shadow & warm raised timber camping deck
  ctx.fillStyle = isNight ? 'rgba(10, 14, 20, 0.35)' : 'rgba(56, 74, 58, 0.16)';
  ctx.beginPath();
  ctx.ellipse(cx, groundY + 7, halfW + 14, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = isNight ? '#6E4C32' : '#A9784B';
  roundRect(ctx, leftX - 4, groundY - 4, halfW * 2 + 8, 9, 3);
  ctx.fill();
  ctx.fillStyle = isNight ? '#876042' : '#C69564';
  ctx.fillRect(leftX - 2, groundY - 4, halfW * 2 + 4, 3);

  // 2. Crossed wooden ridge pole tip & tiny pennant flag on top of the tent
  ctx.strokeStyle = '#6E482A';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(cx, peakY - 16);
  ctx.lineTo(cx, peakY + 4);
  ctx.stroke();
  ctx.fillStyle = '#D9644A';
  ctx.beginPath();
  ctx.moveTo(cx, peakY - 16);
  ctx.lineTo(cx + 16, peakY - 11 + Math.sin(time * 4) * 1.5);
  ctx.lineTo(cx, peakY - 6);
  ctx.closePath();
  ctx.fill();

  // 3. Pitched Glamping Tent Canvas Roof (cream + warm terracotta stripes!)
  ctx.fillStyle = isNight ? '#B8A68E' : '#F8EFE0';
  ctx.beginPath();
  ctx.moveTo(cx, peakY);
  ctx.lineTo(rightX + 8, eaveY + 2);
  ctx.lineTo(leftX - 8, eaveY + 2);
  ctx.closePath();
  ctx.fill();

  // Decorative terracotta stripes on the pitched roof
  ctx.fillStyle = isNight ? '#8A4433' : '#C85E44';
  ctx.beginPath();
  ctx.moveTo(cx, peakY);
  ctx.lineTo(leftX - 8, eaveY + 2);
  ctx.lineTo(leftX + 32, eaveY + 2);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx, peakY);
  ctx.lineTo(rightX + 8, eaveY + 2);
  ctx.lineTo(rightX - 32, eaveY + 2);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx, peakY);
  ctx.lineTo(cx - 24, eaveY + 2);
  ctx.lineTo(cx + 24, eaveY + 2);
  ctx.closePath();
  ctx.fill();

  // Roof ridge border stroke
  ctx.strokeStyle = isNight ? '#6E3628' : '#9E4732';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(leftX - 8, eaveY + 2);
  ctx.lineTo(cx, peakY);
  ctx.lineTo(rightX + 8, eaveY + 2);
  ctx.stroke();

  // 4. Cutaway Walk-In Tent Interior Back Wall (split into Cozy Camp Zone & Private Wash/Toilet Zone!)
  ctx.fillStyle = isNight ? '#4A3B2E' : '#FAF3E4';
  ctx.fillRect(leftX + 6, eaveY, halfW * 2 - 12, groundY - eaveY - 4);

  // Soft aqua waterproof splashback panel on the right half (x = 422..534) for brushing teeth & toilet!
  ctx.fillStyle = isNight ? '#334B4E' : '#E3F1EF';
  ctx.fillRect(422, eaveY + 2, rightX - 6 - 422, groundY - eaveY - 6);
  ctx.strokeStyle = isNight ? 'rgba(130, 180, 184, 0.2)' : 'rgba(92, 146, 150, 0.22)';
  ctx.lineWidth = 1;
  for (let ty = eaveY + 22; ty < groundY - 4; ty += 16) {
    ctx.beginPath();
    ctx.moveTo(422, ty);
    ctx.lineTo(rightX - 6, ty);
    ctx.stroke();
  }

  // Tent interior vertical support posts
  ctx.fillStyle = '#7E5432';
  ctx.fillRect(leftX + 6, eaveY, 5, groundY - eaveY - 4);
  ctx.fillRect(rightX - 11, eaveY, 5, groundY - eaveY - 4);
  ctx.fillRect(420, eaveY, 4, groundY - eaveY - 4);

  // Cute tied-back sage privacy curtain between sleeping zone and wash/toilet zone (x = 422)
  ctx.fillStyle = '#789A84';
  ctx.beginPath();
  ctx.moveTo(418, eaveY + 4);
  ctx.lineTo(429, eaveY + 4);
  ctx.quadraticCurveTo(426, eaveY + 34, 421, eaveY + 48);
  ctx.quadraticCurveTo(416, eaveY + 32, 418, eaveY + 4);
  ctx.closePath();
  ctx.fill();

  // Warm fairy string lights draped inside the tent ceiling!
  ctx.strokeStyle = '#6E4C32';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(leftX + 12, eaveY + 6);
  ctx.quadraticCurveTo(cx - 50, eaveY + 18, 420, eaveY + 7);
  ctx.quadraticCurveTo(478, eaveY + 16, rightX - 12, eaveY + 6);
  ctx.stroke();
  if (lampOn) {
    const bulbXs = [338, 366, 394, 448, 478, 508];
    for (let i = 0; i < bulbXs.length; i++) {
      const bx = bulbXs[i];
      const by = eaveY + 12 + (i % 2 === 1 ? 2 : 0);
      ctx.fillStyle = isNight ? 'rgba(255, 224, 130, 0.32)' : 'rgba(255, 226, 148, 0.24)';
      ctx.beginPath();
      ctx.arc(bx, by, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFE799';
      ctx.beginPath();
      ctx.arc(bx, by, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // === LEFT HALF INSIDE TENT: Cozy Sleeping Bag Camp Cot (x = 372) ===
  // Soft braided rug
  ctx.fillStyle = '#DFC39D';
  roundRect(ctx, 330, groundY - 8, 84, 5, 2.5);
  ctx.fill();
  // Low wooden camp cot + sage sleeping bag + white pillow
  ctx.fillStyle = '#7A5030';
  ctx.fillRect(334, groundY - 20, 76, 8);
  ctx.fillRect(338, groundY - 12, 4, 8);
  ctx.fillRect(402, groundY - 12, 4, 8);
  ctx.fillStyle = '#F7EFE2';
  roundRect(ctx, 335, groundY - 27, 74, 10, 4);
  ctx.fill();
  ctx.fillStyle = '#FFFDF9';
  roundRect(ctx, 338, groundY - 34, 19, 10, 4.5);
  ctx.fill();
  ctx.fillStyle = '#6A9471';
  roundRect(ctx, 355, groundY - 30, 52, 13, 5);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.fillRect(357, groundY - 29, 8, 11);

  // Hanging camping lantern above the sleeping area
  ctx.strokeStyle = '#5C3D24';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(372, eaveY + 12);
  ctx.lineTo(372, eaveY + 24);
  ctx.stroke();
  ctx.fillStyle = '#FFE799';
  roundRect(ctx, 367, eaveY + 24, 10, 12, 3);
  ctx.fill();
  ctx.strokeStyle = '#734A2A';
  ctx.strokeRect(367, eaveY + 24, 10, 12);

  // === RIGHT HALF INSIDE TENT: Brush Teeth & Wash Face Vanity (x = 456) + Toilet (x = 506) ===
  drawBrushWashVanity(ctx, 456, groundY - 4, waterRunning, time);
  drawToilet(ctx, 506, groundY - 4, '#FFFFFF');

  // Little toilet paper roll holder next to tent toilet
  ctx.fillStyle = '#B8A692';
  ctx.fillRect(486, groundY - 36, 9, 2);
  ctx.fillStyle = '#FFFFFF';
  roundRect(ctx, 487, groundY - 34, 7, 8, 2);
  ctx.fill();

  // Screened tent ventilation window above tent toilet
  ctx.fillStyle = isNight ? '#21354D' : '#C6E5EC';
  ctx.beginPath();
  ctx.arc(506, eaveY + 30, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7A5438';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Clear outdoor wooden plaque right above the tent peak
  drawOutdoorPlaque(ctx, cx, peakY - 28, '露营大帐篷 · 洗漱与卫生间', 142, isNight);

  ctx.restore();
}

function drawBrushWashVanity(
  ctx: CanvasRenderingContext2D,
  x: number,
  floorY: number,
  waterRunning: boolean,
  time: number
): void {
  ctx.save();
  // Round framed mirror
  ctx.fillStyle = '#D2ECEF';
  ctx.strokeStyle = '#8A6747';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x, floorY - 64, 12, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Mirror sheen
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x - 5, floorY - 71);
  ctx.lineTo(x + 2, floorY - 62);
  ctx.stroke();

  // Curved silver faucet
  ctx.strokeStyle = '#9BAEB2';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x, floorY - 40);
  ctx.lineTo(x, floorY - 48);
  ctx.quadraticCurveTo(x + 3, floorY - 51, x + 5, floorY - 46);
  ctx.stroke();

  // Sparkling animated water stream when brushing teeth / washing face!
  if (waterRunning) {
    const shimmer = 0.7 + 0.3 * Math.sin(time * 22);
    ctx.strokeStyle = `rgba(118, 208, 232, ${shimmer.toFixed(2)})`;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(x + 5, floorY - 46);
    ctx.lineTo(x + 4, floorY - 38);
    ctx.stroke();
  }

  // Toothbrush mug with two colorful toothbrushes on the sink rim!
  ctx.fillStyle = '#F3C75F';
  roundRect(ctx, x - 14, floorY - 47, 7, 8, 1.5);
  ctx.fill();
  ctx.strokeStyle = '#4A9AD4';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x - 12, floorY - 47);
  ctx.lineTo(x - 14, floorY - 54);
  ctx.stroke();
  ctx.strokeStyle = '#E0697A';
  ctx.beginPath();
  ctx.moveTo(x - 9, floorY - 47);
  ctx.lineTo(x - 8, floorY - 54);
  ctx.stroke();

  // Ceramic washbasin & warm wooden cabinet
  ctx.fillStyle = '#FFFFFF';
  ctx.strokeStyle = '#B8CACA';
  ctx.lineWidth = 1.2;
  roundRect(ctx, x - 16, floorY - 40, 32, 9, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#B58458';
  roundRect(ctx, x - 14, floorY - 31, 28, 31, 2);
  ctx.fill();
  ctx.fillStyle = '#E6B95E';
  ctx.beginPath();
  ctx.arc(x - 3, floorY - 17, 1.8, 0, Math.PI * 2);
  ctx.arc(x + 3, floorY - 17, 1.8, 0, Math.PI * 2);
  ctx.fill();

  // Fluffy peach face towel hanging on the right side of the cabinet
  ctx.fillStyle = '#E9967A';
  roundRect(ctx, x + 14, floorY - 31, 6, 15, 2);
  ctx.fill();
  ctx.restore();
}

function drawWalkInTentFrontFlaps(
  ctx: CanvasRenderingContext2D,
  groundY: number,
  isNight: boolean
): void {
  const cx = 426;
  const halfW = 114;
  const leftX = cx - halfW;
  const rightX = cx + halfW;
  const eaveY = groundY - 94;

  ctx.save();
  // Subtle scalloped terracotta roof eave valance strip along the top edge of the tent opening
  ctx.fillStyle = isNight ? '#8A4433' : '#C85E44';
  ctx.fillRect(leftX - 8, eaveY - 2, halfW * 2 + 16, 7);

  // Rolled-back cream canvas entrance flaps framing the far-left & far-right doorway posts
  ctx.fillStyle = isNight ? '#B8A68E' : '#F3E8D4';
  ctx.strokeStyle = isNight ? '#7A6852' : '#C2AE8E';
  ctx.lineWidth = 1.2;
  roundRect(ctx, leftX - 4, eaveY + 4, 14, groundY - eaveY - 8, 5);
  ctx.fill();
  ctx.stroke();
  roundRect(ctx, rightX - 10, eaveY + 4, 14, groundY - eaveY - 8, 5);
  ctx.fill();
  ctx.stroke();

  // Cute tie-back straps holding the tent flaps open so people can walk right inside!
  ctx.fillStyle = '#C85E44';
  ctx.fillRect(leftX - 5, eaveY + 44, 16, 4);
  ctx.fillRect(rightX - 11, eaveY + 44, 16, 4);

  // Angled tent guy ropes staked cleanly into the grass
  ctx.strokeStyle = isNight ? 'rgba(210, 198, 178, 0.45)' : 'rgba(130, 102, 74, 0.55)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(leftX - 6, eaveY + 2);
  ctx.lineTo(leftX - 20, groundY + 2);
  ctx.moveTo(rightX + 6, eaveY + 2);
  ctx.lineTo(rightX + 20, groundY + 2);
  ctx.stroke();
  ctx.restore();
}

function drawButterfly(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  time: number,
  color: string
): void {
  const flap = 0.45 + 0.55 * Math.abs(Math.sin(time * 12));
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(-3.5, -1, 4.2 * flap, 3, -0.35, 0, Math.PI * 2);
  ctx.ellipse(3.5, -1, 4.2 * flap, 3, 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTreeAndSwing(
  ctx: CanvasRenderingContext2D,
  time: number,
  isSwinging: boolean,
  isNight: boolean
): void {
  const groundY = FLOORS[1].floorY;
  const trunkX = 584;

  ctx.save();
  // Sturdy tree trunk + overhanging branch for the swing
  ctx.fillStyle = isNight ? '#533A29' : '#7C5336';
  ctx.beginPath();
  ctx.moveTo(trunkX - 14, groundY);
  ctx.quadraticCurveTo(trunkX - 9, groundY - 98, trunkX - 12, groundY - 202);
  ctx.lineTo(trunkX + 12, groundY - 202);
  ctx.quadraticCurveTo(trunkX + 10, groundY - 98, trunkX + 18, groundY);
  ctx.closePath();
  ctx.fill();

  // Strong horizontal branch reaching over x = 634 for the swing
  ctx.strokeStyle = isNight ? '#533A29' : '#7C5336';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(trunkX + 2, groundY - 166);
  ctx.quadraticCurveTo(trunkX + 44, groundY - 178, trunkX + 86, groundY - 170);
  ctx.stroke();

  // Lush storybook tree foliage puffs
  const leafDark = isNight ? '#284537' : '#4E8255';
  const leafMid = isNight ? '#335743' : '#639C66';
  const leafLight = isNight ? '#3F6A50' : '#7CB57A';
  const puffs: [number, number, number, string][] = [
    [trunkX - 24, groundY - 214, 44, leafDark],
    [trunkX + 26, groundY - 228, 48, leafDark],
    [trunkX + 76, groundY - 208, 42, leafDark],
    [trunkX + 4, groundY - 250, 48, leafMid],
    [trunkX + 56, groundY - 238, 44, leafMid],
    [trunkX + 28, groundY - 208, 38, leafLight],
  ];
  for (const [px, py, pr, col] of puffs) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Little bright red apples in the tree!
  ctx.fillStyle = '#D95448';
  const apples = [
    [trunkX - 8, groundY - 220],
    [trunkX + 38, groundY - 238],
    [trunkX + 68, groundY - 204],
  ];
  for (const [ax, ay] of apples) {
    ctx.beginPath();
    ctx.arc(ax, ay, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Wooden rope swing hanging from pivot (634, groundY - 172)
  const pivotX = 634;
  const pivotY = groundY - 172;
  const ropeLen = 138;
  const swingAngle = isSwinging ? Math.sin(time * 3.1) * 0.32 : Math.sin(time * 1.1) * 0.03;

  ctx.save();
  ctx.translate(pivotX, pivotY);
  ctx.rotate(swingAngle);

  // Two taut ropes
  ctx.strokeStyle = '#C8A575';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-13, 0);
  ctx.lineTo(-14, ropeLen);
  ctx.moveTo(13, 0);
  ctx.lineTo(14, ropeLen);
  ctx.stroke();

  // Wooden swing plank seat
  ctx.fillStyle = '#A66F42';
  roundRect(ctx, -20, ropeLen - 3, 40, 8, 3);
  ctx.fill();
  ctx.strokeStyle = '#6E4526';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

function drawPinwheel(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  time: number,
  isNight: boolean
): void {
  ctx.save();
  ctx.fillStyle = isNight ? '#73573D' : '#9B7552';
  ctx.fillRect(x - 1.5, groundY - 46, 3, 46);

  ctx.translate(x, groundY - 46);
  ctx.rotate(time * 2.4);
  const colors = ['#E0624C', '#F2B830', '#5897A6', '#72A86E'];
  for (let i = 0; i < 4; i++) {
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = colors[i];
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(12, -3);
    ctx.lineTo(8, -12);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#FFFDF8';
  ctx.beginPath();
  ctx.arc(0, 0, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTrampoline(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  dip: number,
  isNight: boolean
): void {
  const w = 82;
  const topY = groundY - 22;
  ctx.save();
  // Legs
  ctx.strokeStyle = isNight ? '#6E7A85' : '#5E6B73';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(x - w / 2 + 8, topY + 4);
  ctx.lineTo(x - w / 2 + 4, groundY);
  ctx.moveTo(x + w / 2 - 8, topY + 4);
  ctx.lineTo(x + w / 2 - 4, groundY);
  ctx.moveTo(x, topY + 6);
  ctx.lineTo(x, groundY);
  ctx.stroke();

  // Stretchy jumping mat
  ctx.fillStyle = '#33404D';
  ctx.beginPath();
  ctx.moveTo(x - w / 2 + 7, topY);
  ctx.quadraticCurveTo(x, topY + 6 + dip, x + w / 2 - 7, topY);
  ctx.lineTo(x + w / 2 - 7, topY + 7);
  ctx.quadraticCurveTo(x, topY + 12 + dip, x - w / 2 + 7, topY + 7);
  ctx.closePath();
  ctx.fill();

  // Bright cheerful safety spring rim pad
  ctx.fillStyle = '#4A9396';
  roundRect(ctx, x - w / 2, topY - 3, w, 9, 4.5);
  ctx.fill();
  ctx.fillStyle = '#F2B830';
  ctx.fillRect(x - w / 2 + 10, topY - 3, 12, 9);
  ctx.fillRect(x + w / 2 - 22, topY - 3, 12, 9);
  ctx.restore();
}

function drawBubbleMachine(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  isOn: boolean,
  time: number
): void {
  ctx.save();
  // Cute tabletop stand
  ctx.fillStyle = '#8F623C';
  roundRect(ctx, x - 12, groundY - 16, 24, 16, 2);
  ctx.fill();

  // Retro coral-red bubble machine body
  ctx.fillStyle = '#D9644A';
  roundRect(ctx, x - 14, groundY - 38, 28, 22, 6);
  ctx.fill();
  ctx.fillStyle = '#F6E7CB';
  roundRect(ctx, x - 9, groundY - 33, 18, 10, 3);
  ctx.fill();

  // Bubble nozzle ring (pulses slightly when ON)
  const pulse = isOn ? 1 + 0.1 * Math.sin(time * 9) : 1;
  ctx.strokeStyle = '#538E96';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(x - 10, groundY - 40, 6.5 * pulse, 0, Math.PI * 2);
  ctx.stroke();

  // Status indicator light
  ctx.fillStyle = isOn ? '#6EE084' : '#786F68';
  ctx.beginPath();
  ctx.arc(x + 7, groundY - 22, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawDoghouse(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  isNight: boolean
): void {
  ctx.save();
  // Wooden doghouse body
  ctx.fillStyle = isNight ? '#7B583D' : '#C59563';
  ctx.fillRect(x - 18, groundY - 28, 36, 28);
  // Arched entryway
  ctx.fillStyle = '#3B281B';
  roundRect(ctx, x - 9, groundY - 20, 18, 20, 9);
  ctx.fill();
  // Cute pitched red roof
  ctx.fillStyle = isNight ? '#7E3C2D' : '#C2593F';
  ctx.beginPath();
  ctx.moveTo(x - 23, groundY - 26);
  ctx.lineTo(x, groundY - 44);
  ctx.lineTo(x + 23, groundY - 26);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawYardPuppy(
  ctx: CanvasRenderingContext2D,
  time: number,
  happyTimer: number
): void {
  const x = 958;
  const groundY = FLOORS[1].floorY;
  const isHappy = happyTimer > 0;
  const hop = isHappy ? Math.abs(Math.sin(time * 12)) * 10 : Math.sin(time * 2.5) * 0.8;
  const tailSpeed = isHappy ? 22 : 6;
  const tailWag = Math.sin(time * tailSpeed) * 0.55;

  ctx.save();
  ctx.translate(x, groundY - hop);

  // Soft shadow
  ctx.fillStyle = 'rgba(40, 28, 18, 0.18)';
  ctx.beginPath();
  ctx.ellipse(0, hop - 1, 11, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Wagging tail
  ctx.save();
  ctx.translate(10, -13);
  ctx.rotate(tailWag - 0.5);
  ctx.strokeStyle = '#C98A48';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(7, -6);
  ctx.stroke();
  ctx.restore();

  // Legs
  ctx.fillStyle = '#BD7C3B';
  ctx.fillRect(-8, -7, 3.5, 7);
  ctx.fillRect(-3, -7, 3.5, 7);
  ctx.fillRect(4, -7, 3.5, 7);
  ctx.fillRect(8, -7, 3.5, 7);

  // Golden body
  ctx.fillStyle = '#DFA058';
  roundRect(ctx, -10, -17, 22, 12, 5);
  ctx.fill();

  // Cute red collar
  ctx.fillStyle = '#C24A38';
  ctx.fillRect(-10, -16, 4, 9);

  // Head
  ctx.fillStyle = '#E6AC65';
  ctx.beginPath();
  ctx.arc(-11, -18, 8.5, 0, Math.PI * 2);
  ctx.fill();

  // Floppy ear
  ctx.fillStyle = '#B37234';
  ctx.beginPath();
  ctx.ellipse(-6, -18, 3.2, 6, 0.25, 0, Math.PI * 2);
  ctx.fill();

  // Eye & little dark nose
  ctx.fillStyle = '#2E1F16';
  ctx.beginPath();
  ctx.arc(-13.5, -19.5, 1.5, 0, Math.PI * 2);
  ctx.arc(-18.5, -17.5, 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawChimneyCutawayBackAndLadder(ctx: CanvasRenderingContext2D, isNight: boolean): void {
  const { centerX, outerLeftX, outerRightX, innerLeftX, innerRightX, topY, platformY, bottomY } =
    CHIMNEY_SPEC;
  const outerW = outerRightX - outerLeftX;
  const innerW = innerRightX - innerLeftX;
  // Approximate roof intersection height for the right roof slope at chimney sides
  const shaftJoinY = 198;

  ctx.save();

  // 1. Exterior terracotta brick shaft rising above the roof slope
  ctx.fillStyle = isNight ? '#6E463B' : '#A95C46';
  ctx.fillRect(outerLeftX, topY, outerW, shaftJoinY - topY + 14);

  // Subtle brick mortar lines on the exterior cheeks
  ctx.strokeStyle = isNight ? '#4E3028' : '#854331';
  ctx.lineWidth = 1;
  for (let y = topY + 10; y < shaftJoinY + 10; y += 10) {
    ctx.beginPath();
    ctx.moveTo(outerLeftX, y);
    ctx.lineTo(outerRightX, y);
    ctx.stroke();
  }

  // Recessed warm dark soot-brick cutaway interior chamber inside the chimney!
  ctx.fillStyle = isNight ? '#33221D' : '#583A30';
  ctx.fillRect(innerLeftX, topY + 4, innerW, shaftJoinY - topY + 12);

  // Interior brick texture lines
  ctx.strokeStyle = isNight ? 'rgba(20,12,10,0.4)' : 'rgba(42,24,18,0.28)';
  ctx.lineWidth = 1;
  for (let y = topY + 14; y < shaftJoinY + 12; y += 12) {
    ctx.beginPath();
    ctx.moveTo(innerLeftX + 1, y);
    ctx.lineTo(innerRightX - 1, y);
    ctx.stroke();
  }

  // Cozy ceiling hatch frame where the chimney shaft opens into the 3F attic bedroom
  ctx.fillStyle = isNight ? '#5A3A24' : '#7D5335';
  roundRect(ctx, outerLeftX + 2, shaftJoinY - 4, outerW - 4, 10, 3);
  ctx.fill();

  // Wooden standing lookout platform inside the chimney at platformY (y = 148)
  ctx.fillStyle = '#8F603B';
  ctx.fillRect(innerLeftX, platformY, innerW, 7);
  ctx.fillStyle = '#C29162';
  ctx.fillRect(innerLeftX, platformY, innerW, 2.5);

  // 2. Climbable Wooden Chimney Ladder (STAIRS[2]: 3F floorY=348 straight up to platformY=148!)
  const ladderTopY = platformY - 4;
  const ladderBotY = bottomY;
  const rungs = 9;
  const rungH = (ladderBotY - ladderTopY) / (rungs + 1);

  ctx.strokeStyle = '#6B4326';
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.moveTo(centerX - 14, ladderBotY);
  ctx.lineTo(centerX - 14, ladderTopY);
  ctx.moveTo(centerX + 14, ladderBotY);
  ctx.lineTo(centerX + 14, ladderTopY);
  ctx.stroke();

  for (let i = 1; i <= rungs; i++) {
    const ry = ladderBotY - i * rungH;
    ctx.fillStyle = '#CFA06E';
    roundRect(ctx, centerX - 13, ry - 2.5, 26, 5, 2);
    ctx.fill();
  }

  // Cute wooden plaque next to the chimney indicating it's climbable!
  drawOutdoorPlaque(ctx, outerRightX + 42, topY + 20, '可爬烟囱', 60, isNight);

  ctx.restore();
}

function drawChimneyCutawayFront(
  ctx: CanvasRenderingContext2D,
  isNight: boolean,
  ringTimer: number,
  time: number
): void {
  const { centerX, outerLeftX, outerRightX, innerLeftX, innerRightX, topY, platformY } =
    CHIMNEY_SPEC;
  ctx.save();

  // Left and right brick front pillar trims + crown stone caps framing the cutaway chimney opening
  ctx.fillStyle = isNight ? '#754B3E' : '#B6664F';
  ctx.fillRect(outerLeftX, topY, innerLeftX - outerLeftX, 60);
  ctx.fillRect(innerRightX, topY, outerRightX - innerRightX, 60);

  // Stone chimney crown cap corners
  ctx.fillStyle = isNight ? '#60534A' : '#857061';
  roundRect(ctx, outerLeftX - 5, topY - 7, innerLeftX - outerLeftX + 7, 10, 2.5);
  ctx.fill();
  roundRect(ctx, innerRightX - 2, topY - 7, outerRightX - innerRightX + 7, 10, 2.5);
  ctx.fill();

  // Low front wooden-brick sill right along the character's feet ledge (platformY)
  ctx.fillStyle = isNight ? '#6E463B' : '#A95C46';
  ctx.fillRect(outerLeftX, platformY - 4, outerRightX - outerLeftX, 9);
  ctx.fillStyle = isNight ? '#875B4B' : '#C87A5E';
  ctx.fillRect(outerLeftX, platformY - 4, outerRightX - outerLeftX, 2.5);

  // Expanding joyful white smoke ring when the resident blows a smoke ring from inside the chimney!
  if (ringTimer > 0) {
    const prog = (time * 1.4) % 1;
    const ry = topY - 12 - prog * 54;
    const rx = 14 + prog * 28;
    const alpha = Math.sin(prog * Math.PI) * 0.85;
    ctx.strokeStyle = `rgba(255, 255, 255, ${alpha.toFixed(2)})`;
    ctx.lineWidth = 4.5 - prog * 2.5;
    ctx.beginPath();
    ctx.ellipse(centerX + prog * 14, ry, rx, rx * 0.36, -0.08, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function drawHouseShadowAndFoundation(ctx: CanvasRenderingContext2D, isNight: boolean): void {
  ctx.save();
  ctx.fillStyle = isNight ? 'rgba(8, 12, 18, 0.45)' : 'rgba(56, 74, 58, 0.16)';
  ctx.beginPath();
  ctx.ellipse(
    (HOUSE_BODY.leftX + HOUSE_BODY.rightX) / 2,
    HOUSE_BODY.baseY + 12,
    (HOUSE_BODY.rightX - HOUSE_BODY.leftX) / 2 + 28,
    15,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  // Stone foundation plinth strictly beneath the rectangular house body
  ctx.fillStyle = isNight ? '#49423D' : '#8D7D6E';
  roundRect(ctx, HOUSE_BODY.leftX - 10, HOUSE_BODY.baseY, HOUSE_BODY.rightX - HOUSE_BODY.leftX + 20, 18, 4);
  ctx.fill();
  ctx.strokeStyle = isNight ? '#332E2A' : '#6C5E52';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

function drawHouseOuterShell(ctx: CanvasRenderingContext2D, isNight: boolean): void {
  const { leftX, rightX, topY, baseY } = HOUSE_BODY;
  const { apexX, apexY, eaveLeftX, eaveRightX } = ROOF_TRIANGLE;
  ctx.save();
  // Rectangular 1F & 2F exterior timber/stucco box
  ctx.fillStyle = isNight ? '#644630' : '#8F6445';
  ctx.fillRect(leftX, topY, rightX - leftX, baseY - topY);

  // Triangular pitched roof shell sitting on top of the rectangular box!
  ctx.beginPath();
  ctx.moveTo(apexX, apexY - 10);
  ctx.lineTo(eaveRightX + 6, topY + 6);
  ctx.lineTo(eaveLeftX - 6, topY + 6);
  ctx.closePath();
  ctx.fillStyle = isNight ? '#6E3629' : '#B8543B';
  ctx.fill();
  ctx.restore();
}

/**
 * Combined classic house interior clip path:
 * Rectangular 1F + 2F box + Triangular 3F roof attic on top!
 */
function buildHouseInteriorClipPath(ctx: CanvasRenderingContext2D): void {
  const { leftX, rightX, topY, baseY, wallThickness } = HOUSE_BODY;
  const { apexX, apexY, wallInset } = ROOF_TRIANGLE;
  const roofBase = getRoofInteriorBoundsAtY(topY);

  ctx.beginPath();
  // Start at triangular roof peak
  ctx.moveTo(apexX, apexY + wallInset + 2);
  // Slanted right roof down to 3F floor
  ctx.lineTo(Math.min(rightX - wallThickness, roofBase.right), topY);
  // Right outer corner of rectangular 2F/1F box
  ctx.lineTo(rightX - wallThickness, topY);
  ctx.lineTo(rightX - wallThickness, baseY);
  // Bottom across 1F
  ctx.lineTo(leftX + wallThickness, baseY);
  // Left straight vertical wall up 1F & 2F
  ctx.lineTo(leftX + wallThickness, topY);
  ctx.lineTo(Math.max(leftX + wallThickness, roofBase.left), topY);
  ctx.closePath();
}

function drawRoomWallpapers(ctx: CanvasRenderingContext2D, isNight: boolean): void {
  for (const room of ROOMS) {
    if (
      room.isOutdoor ||
      room.floor === 4 ||
      room.id === 'neighbor_house' ||
      room.id.startsWith('twin_')
    ) {
      continue;
    }
    const floorSpec = FLOORS[room.floor];
    const topY = room.floor === 3 ? ROOF_TRIANGLE.apexY + 18 : floorSpec.ceilingY;
    const h = floorSpec.floorY - topY;
    const w = room.maxX - room.minX;

    ctx.fillStyle = room.wallColor;
    ctx.fillRect(room.minX, topY, w, h);

    ctx.save();
    if (room.id === 'bathroom_2f' || room.id === 'toilet_1f') {
      const tileTop = floorSpec.floorY - 74;
      ctx.fillStyle = 'rgba(128, 178, 178, 0.16)';
      ctx.fillRect(room.minX, tileTop, w, 74);
      ctx.strokeStyle = 'rgba(92, 142, 146, 0.22)';
      ctx.lineWidth = 1;
      for (let ty = tileTop; ty < floorSpec.floorY; ty += 16) {
        ctx.beginPath();
        ctx.moveTo(room.minX, ty);
        ctx.lineTo(room.maxX, ty);
        ctx.stroke();
      }
      for (let tx = room.minX; tx < room.maxX; tx += 22) {
        ctx.beginPath();
        ctx.moveTo(tx, tileTop);
        ctx.lineTo(tx, floorSpec.floorY);
        ctx.stroke();
      }
    } else if (room.id === 'warehouse_3f') {
      ctx.strokeStyle = 'rgba(124, 84, 52, 0.16)';
      ctx.lineWidth = 1;
      for (let py = topY + 20; py < floorSpec.floorY; py += 20) {
        ctx.beginPath();
        ctx.moveTo(room.minX, py);
        ctx.lineTo(room.maxX, py);
        ctx.stroke();
      }
    } else if (room.id === 'kitchen_1f' || room.id === 'kitchen_2f') {
      const backTop = floorSpec.floorY - 94;
      ctx.fillStyle = 'rgba(220, 196, 152, 0.2)';
      ctx.fillRect(room.minX, backTop, w, 34);
      ctx.strokeStyle = 'rgba(182, 152, 108, 0.22)';
      ctx.lineWidth = 1;
      for (let tx = room.minX; tx < room.maxX; tx += 18) {
        ctx.beginPath();
        ctx.moveTo(tx, backTop);
        ctx.lineTo(tx, backTop + 34);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = 'rgba(154, 120, 88, 0.08)';
      ctx.fillRect(room.minX, floorSpec.floorY - 46, w, 46);
      ctx.fillStyle = 'rgba(138, 106, 76, 0.18)';
      ctx.fillRect(room.minX, floorSpec.floorY - 48, w, 3);
    }

    ctx.fillStyle = isNight ? '#7E6148' : '#A98867';
    ctx.fillRect(room.minX, floorSpec.floorY - 8, w, 8);
    ctx.restore();
  }
}

function drawInteriorDividersAndArchways(
  ctx: CanvasRenderingContext2D,
  isNight: boolean
): void {
  const wallColor = isNight ? '#5E422E' : '#7D583E';
  const trimColor = isNight ? '#876449' : '#B58D68';

  const drawPartitionWithDoorway = (
    x: number,
    floorY: number,
    ceilY: number,
    doorHeight: number,
    arched = false
  ) => {
    ctx.fillStyle = wallColor;
    ctx.fillRect(x - 5, ceilY, 10, floorY - ceilY - doorHeight);
    ctx.fillStyle = trimColor;
    ctx.fillRect(x - 6, floorY - doorHeight, 12, 6);
    if (arched) {
      ctx.strokeStyle = trimColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - 5, floorY);
      ctx.lineTo(x - 5, floorY - doorHeight + 12);
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(125, 88, 62, 0.25)';
      ctx.fillRect(x - 3, floorY - doorHeight + 6, 6, doorHeight - 6);
    }
  };

  // Floor 1 dividers: Entrance | Living | Dining | 1F Kitchen -> Inner Bedroom -> Inner Toilet
  drawPartitionWithDoorway(1180, FLOORS[1].floorY, FLOORS[1].ceilingY, 110, true);
  drawPartitionWithDoorway(1458, FLOORS[1].floorY, FLOORS[1].ceilingY, 112, true);
  drawPartitionWithDoorway(1634, FLOORS[1].floorY, FLOORS[1].ceilingY, 112, true);
  drawPartitionWithDoorway(1826, FLOORS[1].floorY, FLOORS[1].ceilingY, 106, true);
  drawPartitionWithDoorway(2004, FLOORS[1].floorY, FLOORS[1].ceilingY, 100, false);

  // Floor 2 dividers: Bathroom | Bedroom | Kitchen
  drawPartitionWithDoorway(1396, FLOORS[2].floorY, FLOORS[2].ceilingY, 106, false);
  drawPartitionWithDoorway(1782, FLOORS[2].floorY, FLOORS[2].ceilingY, 108, true);

  // Floor 3 divider inside triangular attic: Warehouse | Attic Bedroom
  drawPartitionWithDoorway(1618, FLOORS[3].floorY, ROOF_TRIANGLE.apexY + 24, 98, false);

  // Attic collar tie beam across the upper triangular roof peak
  const beamY = 196;
  const beamBounds = getRoofInteriorBoundsAtY(beamY, -4);
  ctx.fillStyle = wallColor;
  ctx.fillRect(beamBounds.left, beamY, beamBounds.right - beamBounds.left, 10);
}

function drawFloorSlabs(ctx: CanvasRenderingContext2D): void {
  const { leftX, rightX } = HOUSE_BODY;
  const drawSlab = (floorY: number, thickness: number) => {
    ctx.fillStyle = '#6B472E';
    ctx.fillRect(leftX, floorY, rightX - leftX, thickness);
    ctx.fillStyle = '#9E734E';
    ctx.fillRect(leftX, floorY, rightX - leftX, 3.5);
  };

  drawSlab(FLOORS[2].floorY, 12);
  drawSlab(FLOORS[3].floorY, 12);
  ctx.fillStyle = '#8B6240';
  ctx.fillRect(leftX, FLOORS[1].floorY - 3, rightX - leftX, 4);
}

function drawStairsAndLadders(ctx: CanvasRenderingContext2D): void {
  // 1F <-> 2F Wooden Staircase (x = 696)
  const s1 = STAIRS[0];
  const topY1 = FLOORS[2].floorY;
  const botY1 = FLOORS[1].floorY;
  const steps1 = 9;
  const stepH1 = (botY1 - topY1) / steps1;

  ctx.save();
  ctx.strokeStyle = '#7A4F30';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(s1.x - 20, botY1);
  ctx.lineTo(s1.x - 15, topY1);
  ctx.moveTo(s1.x + 20, botY1);
  ctx.lineTo(s1.x + 15, topY1);
  ctx.stroke();

  for (let i = 0; i <= steps1; i++) {
    const y = botY1 - i * stepH1;
    const t = i / steps1;
    const halfW = 20 - t * 5;
    ctx.fillStyle = i % 2 === 0 ? '#B58356' : '#A67549';
    roundRect(ctx, s1.x - halfW, y - 4, halfW * 2, 6, 2);
    ctx.fill();
  }

  ctx.strokeStyle = '#94653F';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(s1.x - 22, botY1 - 24);
  ctx.lineTo(s1.x - 17, topY1 - 24);
  ctx.stroke();

  // 2F <-> 3F Wooden Attic Ladder (x = 804)
  const s2 = STAIRS[1];
  const topY2 = FLOORS[3].floorY;
  const botY2 = FLOORS[2].floorY;
  const rungs = 8;
  const rungH = (botY2 - topY2) / (rungs + 1);

  ctx.strokeStyle = '#6F472B';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(s2.x - 16, botY2);
  ctx.lineTo(s2.x - 16, topY2 - 8);
  ctx.moveTo(s2.x + 16, botY2);
  ctx.lineTo(s2.x + 16, topY2 - 8);
  ctx.stroke();

  for (let i = 1; i <= rungs; i++) {
    const y = botY2 - i * rungH;
    ctx.fillStyle = '#C29162';
    roundRect(ctx, s2.x - 15, y - 3, 30, 5.5, 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawRoomLabels(ctx: CanvasRenderingContext2D, isNight: boolean): void {
  ctx.save();
  ctx.font = '600 11px "Noto Sans SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const labelPlacements: { text: string; x: number; y: number; w: number }[] = [
    { text: '一楼客厅', x: 1318, y: 562, w: 62 },
    { text: '一楼餐厅', x: 1500, y: 562, w: 62 },
    { text: '一楼厨房', x: 1730, y: 562, w: 62 },
    { text: '厨房内卧室', x: 1915, y: 562, w: 72 },
    { text: '一楼厕所', x: 2080, y: 562, w: 62 },
    { text: '二楼卫生间', x: 1238, y: 378, w: 72 },
    { text: '二楼卧室', x: 1534, y: 378, w: 62 },
    { text: '二楼厨房', x: 1968, y: 378, w: 62 },
    { text: '三楼仓库', x: 1446, y: 218, w: 62 },
    { text: '三楼卧室', x: 1720, y: 218, w: 62 },
  ];

  for (const l of labelPlacements) {
    ctx.fillStyle = isNight ? 'rgba(42, 34, 28, 0.78)' : 'rgba(255, 250, 241, 0.86)';
    roundRect(ctx, l.x - l.w / 2, l.y - 10, l.w, 20, 4);
    ctx.fill();
    ctx.strokeStyle = isNight ? 'rgba(218, 178, 128, 0.25)' : 'rgba(122, 82, 56, 0.22)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = isNight ? '#E7D5BE' : '#5E422E';
    ctx.fillText(l.text, l.x, l.y + 0.5);
  }
  ctx.restore();
}

function drawAllRoomFurniture(
  ctx: CanvasRenderingContext2D,
  state: RenderContextState,
  isTwin = false
): void {
  const { house, time } = state;
  const f1 = FLOORS[1].floorY;
  const f2 = FLOORS[2].floorY;
  const f3 = FLOORS[3].floorY;
  const p = isTwin ? 'twin_' : '';

  // === FLOOR 1: LIVING ROOM (柜子 + 沙发 + 电视机) ===
  ctx.fillStyle = '#D7B996';
  roundRect(ctx, 1238, f1 - 6, 176, 6, 3);
  ctx.fill();
  ctx.fillStyle = '#B95E45';
  ctx.fillRect(1250, f1 - 6, 152, 3);

  drawWallCabinet(ctx, 1258, f1 - 128, 72, 26);
  drawTallCabinet(ctx, 1191, f1, 50, 104, !!house.openCabinets[`${p}cabinet_1f_tall`]);
  drawSofa(ctx, 1250, f1, 88, 50);
  drawTvAndStand(ctx, 1345, f1, 66, house.tvOn, house.tvChannel, time);

  // === FLOOR 1: DEDICATED DINING ROOM ===
  drawDiningRoomInterior(ctx, 1546, f1, house.diningDishes, time, house.isNight);

  // === FLOOR 1: KITCHEN (灶台 + 热饭端菜餐台) ===
  drawWindow(ctx, 1766, f1 - 126, 42, 36, house.isNight);
  drawWallCabinet(ctx, 1652, f1 - 126, 44, 24);
  drawStoveUnit(
    ctx,
    1654,
    f1,
    76,
    isTwin ? house.stoveLit['twin_stove_1f'] ?? true : !!house.stoveLit['stove_1f'],
    time
  );
  drawFoodServingCounter(ctx, 1776, f1, 'soup_rice', time);

  // === FLOOR 1: INNER BEDROOM (inside 1F kitchen wing) ===
  drawBed(ctx, 1870, f1, 108, '#A5636E', '#F3E5D8');
  drawBedsideLamp(ctx, 1852, f1, house.isNight);
  drawFramedArt(ctx, 1900, f1 - 120, 48, 32, '#82A68C');

  // === FLOOR 1: INNER TOILET ===
  drawCompactSink(ctx, 2038, f1);
  drawToilet(ctx, 2092, f1, '#FFFFFF');
  drawSmallWindow(ctx, 2092, f1 - 110, 28, 30, house.isNight);

  // === FLOOR 2: BATHROOM ===
  drawWindow(ctx, 1168, f2 - 124, 48, 40, house.isNight);
  drawBathtub(ctx, 1117, f2, 114, house.bathBubbles, time);
  drawVanityMirror(ctx, 1294, f2);
  drawToilet(ctx, 1352, f2, '#F7FAFA');

  // === FLOOR 2: BEDROOM ===
  drawWindow(ctx, 1706, f2 - 122, 52, 42, house.isNight);
  drawTallCabinet(ctx, 1499, f2, 58, 108, !!house.openCabinets[`${p}cabinet_2f_wardrobe`]);
  drawBed(ctx, 1648, f2, 116, '#C56C47', '#F8EFE3');
  drawBedsideLamp(ctx, 1452, f2, house.isNight);

  // === FLOOR 2: KITCHEN (灶台 + 二楼热饭餐台 + 冰箱) ===
  drawWindow(ctx, 1946, f2 - 122, 44, 38, house.isNight);
  drawWallCabinet(ctx, 2044, f2 - 130, 48, 22);
  drawStoveUnit(ctx, 1823, f2, 82, !!house.stoveLit[`${p}stove_2f`], time);
  drawFoodServingCounter(ctx, 1968, f2, 'noodles', time);
  drawFridgeCabinet(ctx, 2038, f2, 60, 102, !!house.openCabinets[`${p}cabinet_2f_fridge`]);

  // === FLOOR 3: TRIANGULAR ROOF ATTIC WAREHOUSE (仓库 + 仓库里的小床) ===
  drawWarehouseRoom(ctx, f3, house.warehouseLampOn, house.isNight);

  // === FLOOR 3: TRIANGULAR ROOF ATTIC BEDROOM (with chimney ladder on right!) ===
  drawAtticBedroom(ctx, f3, house.isNight);
}

function drawFoodBowl(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dishId: FoodDishId,
  scale = 1
): void {
  const dish = FOOD_DISHES.find((d) => d.id === dishId) ?? FOOD_DISHES[0];
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Warm wooden coaster / mini plate
  ctx.fillStyle = '#B88450';
  ctx.beginPath();
  ctx.ellipse(0, 1, 11.5, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Ceramic bowl
  ctx.fillStyle = dish.bowlColor;
  ctx.strokeStyle = '#7C5D46';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(0, -6.5, 9.5, 0.08 * Math.PI, 0.92 * Math.PI);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Steaming food mound (rice / noodles / dumplings)
  ctx.fillStyle = dish.fillColor;
  ctx.beginPath();
  ctx.ellipse(0, -6.5, 8.2, 4.2, 0, Math.PI, 0);
  ctx.fill();

  // Tasty topping accents
  ctx.fillStyle = dish.accentColor;
  if (dish.id === 'soup_rice') {
    ctx.beginPath();
    ctx.ellipse(-2.5, -7.5, 4.2, 2.3, -0.2, 0, Math.PI * 2);
    ctx.ellipse(3, -7, 3.2, 2, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#629E5E';
    ctx.beginPath();
    ctx.arc(0, -9, 1.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (dish.id === 'noodles') {
    ctx.beginPath();
    ctx.arc(-3, -7.5, 2.5, 0, Math.PI * 2);
    ctx.arc(3, -8, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFDF5';
    ctx.beginPath();
    ctx.arc(0, -8.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Dumplings + green garnish
    ctx.fillStyle = '#FFF9EC';
    ctx.beginPath();
    ctx.ellipse(-3.5, -7.5, 3.3, 2.2, -0.25, 0, Math.PI * 2);
    ctx.ellipse(3.2, -7.5, 3.3, 2.2, 0.25, 0, Math.PI * 2);
    ctx.ellipse(0, -9, 3.3, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = dish.accentColor;
    ctx.fillRect(-1.5, -9.5, 3, 1.5);
  }

  // Tiny wooden chopsticks resting on the bowl rim
  ctx.strokeStyle = '#6D4423';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(4, -7.5);
  ctx.lineTo(12, -13);
  ctx.moveTo(5.5, -6.5);
  ctx.lineTo(13, -11);
  ctx.stroke();

  ctx.restore();
}

function drawDiningRoomInterior(
  ctx: CanvasRenderingContext2D,
  cx: number,
  floorY: number,
  dishes: FoodDishId[],
  time: number,
  isNight: boolean
): void {
  ctx.save();
  // Warm woven dining rug
  ctx.fillStyle = '#E4CBA8';
  roundRect(ctx, cx - 64, floorY - 5, 128, 5, 2.5);
  ctx.fill();

  // Warm hanging pendant lamp over the dining table
  ctx.strokeStyle = '#6B492D';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx, floorY - 172);
  ctx.lineTo(cx, floorY - 118);
  ctx.stroke();
  ctx.fillStyle = '#D97B48';
  ctx.beginPath();
  ctx.moveTo(cx - 16, floorY - 106);
  ctx.quadraticCurveTo(cx, floorY - 124, cx + 16, floorY - 106);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = isNight ? '#FFE9A3' : '#FFF4CC';
  ctx.beginPath();
  ctx.arc(cx, floorY - 105, 5, 0, Math.PI * 2);
  ctx.fill();

  // Cozy food-art framed print neatly tucked to the right wall, clear of plaque & pendant lamp
  drawFramedArt(ctx, cx + 30, floorY - 122, 34, 24, '#D98E5C');

  // Left & Right wooden dining chairs
  const drawChair = (chairX: number, facingRight: boolean) => {
    const dir = facingRight ? 1 : -1;
    ctx.fillStyle = '#8D5E39';
    // Backrest post
    ctx.fillRect(chairX - dir * 13, floorY - 46, 4.5, 46);
    // Front leg
    ctx.fillRect(chairX + dir * 7, floorY - 22, 4, 22);
    // Backrest slats
    ctx.fillStyle = '#A9774E';
    roundRect(ctx, chairX - dir * 14, floorY - 44, 6, 16, 2);
    ctx.fill();
    // Seat cushion
    ctx.fillStyle = '#B88455';
    roundRect(ctx, chairX - 13, floorY - 24, 26, 6, 2);
    ctx.fill();
    ctx.fillStyle = '#D8754E';
    roundRect(ctx, chairX - 10, floorY - 26, 20, 3.5, 1.5);
    ctx.fill();
  };
  drawChair(cx - 42, true);
  drawChair(cx + 42, false);

  // Sturdy oak dining table
  const tableW = 76;
  const tableH = 36;
  const tableY = floorY - tableH;
  ctx.fillStyle = '#7C502E';
  ctx.fillRect(cx - tableW / 2 + 6, tableY + 6, 5, tableH - 6);
  ctx.fillRect(cx + tableW / 2 - 11, tableY + 6, 5, tableH - 6);
  // Table tabletop
  ctx.fillStyle = '#B07B4B';
  roundRect(ctx, cx - tableW / 2, tableY, tableW, 8, 3);
  ctx.fill();
  ctx.strokeStyle = '#6E4627';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  // Cream linen tablecloth runner draped slightly over center
  ctx.fillStyle = '#FAF3E4';
  ctx.fillRect(cx - 18, tableY, 36, 10);
  ctx.fillStyle = '#D47B52';
  ctx.fillRect(cx - 18, tableY + 8, 36, 2);

  // Render hot meals served on the dining table (up to 3 bowls!)
  const slots =
    dishes.length === 1
      ? [cx]
      : dishes.length === 2
      ? [cx - 16, cx + 16]
      : [cx - 22, cx, cx + 22];
  dishes.slice(0, 3).forEach((dishId, idx) => {
    const bx = slots[idx] ?? cx;
    drawFoodBowl(ctx, bx, tableY, dishId, 0.92);
    // Subtle animated rising steam curl
    const lift = ((time * 14 + idx * 7) % 14);
    ctx.strokeStyle = `rgba(255, 255, 255, ${(0.55 - lift / 28).toFixed(2)})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(bx, tableY - 12 - lift * 0.4);
    ctx.quadraticCurveTo(bx + 3, tableY - 18 - lift * 0.6, bx - 1, tableY - 23 - lift * 0.8);
    ctx.stroke();
  });

  ctx.restore();
}

function drawFoodServingCounter(
  ctx: CanvasRenderingContext2D,
  cx: number,
  floorY: number,
  featuredDish: FoodDishId,
  time: number
): void {
  const w = 52;
  const h = 44;
  const x = cx - w / 2;
  const y = floorY - h;
  ctx.save();
  // Warm wooden kitchen counter base
  ctx.fillStyle = '#9D6F47';
  roundRect(ctx, x, y, w, h, 3);
  ctx.fill();
  ctx.strokeStyle = '#68462A';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Cream marble countertop
  ctx.fillStyle = '#EFE6D8';
  ctx.fillRect(x - 3, y - 4, w + 6, 6);

  // Drawer handle detail
  ctx.fillStyle = '#B8885C';
  ctx.fillRect(x + 5, y + 6, w - 10, 12);
  ctx.fillRect(x + 5, y + 22, w - 10, 16);
  ctx.fillStyle = '#E6B95E';
  ctx.fillRect(cx - 5, y + 11, 10, 2.5);
  ctx.fillRect(cx - 5, y + 29, 10, 2.5);

  // Wooden serving tray with steaming hot food ready to pick up!
  ctx.fillStyle = '#7E512E';
  roundRect(ctx, cx - 18, y - 7, 36, 4, 2);
  ctx.fill();
  drawFoodBowl(ctx, cx, y - 7, featuredDish, 0.96);

  // Gentle beckoning steam wisp
  const lift = (time * 16) % 14;
  ctx.strokeStyle = `rgba(255, 255, 255, ${(0.6 - lift / 26).toFixed(2)})`;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(cx, y - 19 - lift * 0.4);
  ctx.quadraticCurveTo(cx + 3, y - 25 - lift * 0.6, cx - 1, y - 30 - lift * 0.8);
  ctx.stroke();
  ctx.restore();
}

function drawWallCabinet(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  ctx.save();
  ctx.fillStyle = '#9C6D46';
  roundRect(ctx, x, y, w, h, 3);
  ctx.fill();
  ctx.strokeStyle = '#6E492D';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(x + w / 2, y + 2);
  ctx.lineTo(x + w / 2, y + h - 2);
  ctx.stroke();

  ctx.fillStyle = '#E6B95E';
  ctx.beginPath();
  ctx.arc(x + w / 2 - 5, y + h / 2, 2.2, 0, Math.PI * 2);
  ctx.arc(x + w / 2 + 5, y + h / 2, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawTallCabinet(
  ctx: CanvasRenderingContext2D,
  x: number,
  floorY: number,
  w: number,
  h: number,
  isOpen: boolean
): void {
  const y = floorY - h;
  ctx.save();
  ctx.fillStyle = '#8F603B';
  roundRect(ctx, x, y, w, h, 4);
  ctx.fill();
  ctx.strokeStyle = '#5D3C22';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  if (isOpen) {
    ctx.fillStyle = '#583A24';
    ctx.fillRect(x + 4, y + 5, w - 8, h - 10);
    ctx.fillStyle = '#A8784E';
    for (let s = 1; s <= 3; s++) {
      ctx.fillRect(x + 4, y + (h / 4) * s, w - 8, 3);
    }
    ctx.fillStyle = '#D96B43';
    ctx.fillRect(x + 7, y + 12, 8, 12);
    ctx.fillStyle = '#53827A';
    ctx.fillRect(x + 17, y + 10, 8, 14);
    ctx.fillStyle = '#E6B95E';
    ctx.fillRect(x + 28, y + 14, 10, 10);

    ctx.fillStyle = '#F2EBE0';
    ctx.beginPath();
    ctx.arc(x + 16, y + 44, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#6C8EAD';
    ctx.fillRect(x + 25, y + 38, 12, 10);

    ctx.fillStyle = '#C98A55';
    ctx.fillRect(x + 9, y + 66, 26, 10);

    ctx.fillStyle = '#A67349';
    ctx.fillRect(x - 9, y + 3, 9, h - 6);
    ctx.strokeRect(x - 9, y + 3, 9, h - 6);
    ctx.fillRect(x + w, y + 3, 9, h - 6);
    ctx.strokeRect(x + w, y + 3, 9, h - 6);
  } else {
    ctx.fillStyle = '#A67349';
    ctx.fillRect(x + 4, y + 5, w / 2 - 5, h - 12);
    ctx.fillRect(x + w / 2 + 1, y + 5, w / 2 - 5, h - 12);
    ctx.strokeStyle = '#6E482C';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 7, y + 9, w / 2 - 11, h - 22);
    ctx.strokeRect(x + w / 2 + 4, y + 9, w / 2 - 11, h - 22);

    ctx.fillStyle = '#E7BC63';
    ctx.beginPath();
    ctx.arc(x + w / 2 - 4, y + h * 0.48, 2.5, 0, Math.PI * 2);
    ctx.arc(x + w / 2 + 4, y + h * 0.48, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawLowCabinet(
  ctx: CanvasRenderingContext2D,
  x: number,
  floorY: number,
  w: number,
  h: number,
  isOpen: boolean
): void {
  const y = floorY - h;
  ctx.save();
  ctx.fillStyle = '#9D6F47';
  roundRect(ctx, x, y, w, h, 3);
  ctx.fill();
  ctx.strokeStyle = '#68462A';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#EAE0D0';
  ctx.fillRect(x - 3, y - 4, w + 6, 6);

  if (isOpen) {
    ctx.fillStyle = '#5D3E26';
    ctx.fillRect(x + 5, y + 6, w - 10, h - 12);
    ctx.fillStyle = '#F3ECE0';
    ctx.fillRect(x + 9, y + 20, 13, 7);
    ctx.fillStyle = '#D4804D';
    ctx.fillRect(x + 25, y + 16, 12, 11);
  } else {
    ctx.strokeStyle = '#6F4B2E';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + w / 2, y + 4);
    ctx.lineTo(x + w / 2, floorY - 4);
    ctx.stroke();
    ctx.fillStyle = '#E6B95E';
    ctx.fillRect(x + w / 2 - 6, y + 18, 3, 8);
    ctx.fillRect(x + w / 2 + 3, y + 18, 3, 8);
  }

  ctx.fillStyle = '#53827A';
  ctx.beginPath();
  ctx.arc(x + 24, y - 11, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#EAE0D0';
  ctx.fillRect(x + 21, y - 19, 6, 3);
  ctx.restore();
}

function drawSofa(
  ctx: CanvasRenderingContext2D,
  x: number,
  floorY: number,
  w: number,
  h: number
): void {
  const y = floorY - h;
  ctx.save();
  ctx.fillStyle = '#5C3B22';
  ctx.fillRect(x + 7, floorY - 8, 5, 8);
  ctx.fillRect(x + w - 12, floorY - 8, 5, 8);

  ctx.fillStyle = '#5D7B68';
  roundRect(ctx, x + 4, y, w - 8, h - 14, 10);
  ctx.fill();

  ctx.fillStyle = '#70917B';
  roundRect(ctx, x + 9, y + 19, (w - 20) / 2, 17, 5);
  ctx.fill();
  roundRect(ctx, x + 11 + (w - 20) / 2, y + 19, (w - 20) / 2, 17, 5);
  ctx.fill();

  ctx.fillStyle = '#D8744E';
  roundRect(ctx, x + 12, y + 7, 15, 13, 4);
  ctx.fill();
  ctx.fillStyle = '#F2DFC4';
  roundRect(ctx, x + w - 27, y + 8, 14, 12, 4);
  ctx.fill();

  ctx.fillStyle = '#4E6B59';
  roundRect(ctx, x, y + 13, 11, h - 19, 5);
  ctx.fill();
  roundRect(ctx, x + w - 11, y + 13, 11, h - 19, 5);
  ctx.fill();
  roundRect(ctx, x + 4, floorY - 15, w - 8, 10, 3);
  ctx.fill();
  ctx.restore();
}

function drawTvAndStand(
  ctx: CanvasRenderingContext2D,
  x: number,
  floorY: number,
  w: number,
  tvOn: boolean,
  channel: number,
  time: number
): void {
  ctx.save();
  const standH = 26;
  const standY = floorY - standH;
  ctx.fillStyle = '#8B5D38';
  roundRect(ctx, x, standY, w, standH - 4, 3);
  ctx.fill();
  ctx.fillStyle = '#5A3A20';
  ctx.fillRect(x + 5, floorY - 4, 5, 4);
  ctx.fillRect(x + w - 10, floorY - 4, 5, 4);
  ctx.fillStyle = '#A6744B';
  ctx.fillRect(x + 5, standY + 4, w / 2 - 7, 13);
  ctx.fillRect(x + w / 2 + 2, standY + 4, w / 2 - 7, 13);
  ctx.fillStyle = '#E8BE67';
  ctx.fillRect(x + w / 4 - 2, standY + 9, 6, 2.5);
  ctx.fillRect(x + (w * 3) / 4 - 4, standY + 9, 6, 2.5);

  ctx.fillStyle = '#3B3633';
  ctx.fillRect(x + w / 2 - 6, standY - 7, 12, 7);

  const tvW = 54;
  const tvH = 36;
  const tvX = x + (w - tvW) / 2;
  const tvY = standY - 7 - tvH;
  ctx.fillStyle = '#3A322D';
  roundRect(ctx, tvX, tvY, tvW, tvH, 4);
  ctx.fill();

  const sx = tvX + 4;
  const sy = tvY + 4;
  const sw = tvW - 8;
  const sh = tvH - 8;

  if (tvOn) {
    if (channel % 3 === 0) {
      ctx.fillStyle = '#8DC5D8';
      ctx.fillRect(sx, sy, sw, sh);
      ctx.fillStyle = '#73AD79';
      ctx.beginPath();
      ctx.arc(sx + 14, sy + sh + 4, 17, Math.PI, 0);
      ctx.arc(sx + 36, sy + sh + 6, 15, Math.PI, 0);
      ctx.fill();
      const cloudX = sx + ((time * 12) % (sw + 10)) - 5;
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(cloudX, sy + 9, 4.2, 0, Math.PI * 2);
      ctx.arc(cloudX + 5, sy + 8, 4.6, 0, Math.PI * 2);
      ctx.fill();
    } else if (channel % 3 === 1) {
      ctx.fillStyle = '#36231C';
      ctx.fillRect(sx, sy, sw, sh);
      const flick = Math.sin(time * 14) * 2;
      ctx.fillStyle = '#E8742B';
      ctx.beginPath();
      ctx.moveTo(sx + 13, sy + sh - 2);
      ctx.quadraticCurveTo(sx + 23, sy + 6 + flick, sx + 34, sy + sh - 2);
      ctx.fill();
      ctx.fillStyle = '#F7CA4D';
      ctx.beginPath();
      ctx.moveTo(sx + 18, sy + sh - 2);
      ctx.quadraticCurveTo(sx + 23, sy + 13 - flick, sx + 29, sy + sh - 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#243C5A';
      ctx.fillRect(sx, sy, sw, sh);
      const fishX = sx + ((time * 16) % (sw - 8)) + 4;
      ctx.fillStyle = '#F2A359';
      ctx.beginPath();
      ctx.ellipse(fishX, sy + 14 + Math.sin(time * 4) * 3, 5, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#74D680';
    ctx.fillRect(tvX + tvW - 8, tvY + tvH - 3, 4, 2);
  } else {
    ctx.fillStyle = '#23262B';
    ctx.fillRect(sx, sy, sw, sh);
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx + 6, sy + 5);
    ctx.lineTo(sx + 16, sy + 15);
    ctx.stroke();
    ctx.fillStyle = '#B84A39';
    ctx.fillRect(tvX + tvW - 8, tvY + tvH - 3, 4, 2);
  }
  ctx.restore();
}

function drawStoveUnit(
  ctx: CanvasRenderingContext2D,
  x: number,
  floorY: number,
  w: number,
  isLit: boolean,
  time: number
): void {
  const h = 46;
  const y = floorY - h;
  ctx.save();
  ctx.fillStyle = '#9EA7AA';
  ctx.beginPath();
  ctx.moveTo(x + 20, y - 54);
  ctx.lineTo(x + w - 20, y - 54);
  ctx.lineTo(x + w - 7, y - 33);
  ctx.lineTo(x + 7, y - 33);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#F3EFE6';
  roundRect(ctx, x, y, w, h, 3);
  ctx.fill();
  ctx.strokeStyle = '#B8AD9B';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = isLit ? '#683E26' : '#45484C';
  roundRect(ctx, x + 9, y + 15, w - 18, 21, 3);
  ctx.fill();
  if (isLit) {
    ctx.fillStyle = `rgba(255, 165, 70, ${(0.35 + 0.12 * Math.sin(time * 8)).toFixed(2)})`;
    roundRect(ctx, x + 11, y + 17, w - 22, 17, 2);
    ctx.fill();
  }

  ctx.fillStyle = '#5A534B';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(x + 13 + i * 15, y + 8, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }

  const potX = x + 15;
  const potY = y - 16;
  if (isLit) {
    ctx.fillStyle = '#F28B30';
    ctx.fillRect(potX + 4, y - 3, 22, 3);
  }
  ctx.fillStyle = '#C95A3E';
  roundRect(ctx, potX, potY, 30, 15, 3);
  ctx.fill();
  ctx.fillStyle = '#9E3E26';
  ctx.fillRect(potX - 3, potY + 3, 4, 3);
  ctx.fillRect(potX + 29, potY + 3, 4, 3);
  ctx.fillStyle = '#D9D2C5';
  ctx.fillRect(potX - 1, potY - 2, 32, 3);
  ctx.beginPath();
  ctx.arc(potX + 15, potY - 4, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#60868D';
  ctx.beginPath();
  ctx.arc(x + w - 14, y - 7, 7.5, Math.PI, 0);
  ctx.lineTo(x + w - 6.5, y);
  ctx.lineTo(x + w - 21.5, y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawFridgeCabinet(
  ctx: CanvasRenderingContext2D,
  x: number,
  floorY: number,
  w: number,
  h: number,
  isOpen: boolean
): void {
  const y = floorY - h;
  ctx.save();
  ctx.fillStyle = '#DDE7E1';
  roundRect(ctx, x, y, w, h, 5);
  ctx.fill();
  ctx.strokeStyle = '#9EB0A6';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  if (isOpen) {
    ctx.fillStyle = '#FFFDF5';
    ctx.fillRect(x + 5, y + 6, w - 10, h - 12);
    ctx.fillStyle = '#D5E5DE';
    ctx.fillRect(x + 5, y + 34, w - 10, 3);
    ctx.fillRect(x + 5, y + 62, w - 10, 3);
    ctx.fillStyle = '#E06D4C';
    ctx.beginPath();
    ctx.arc(x + 16, y + 26, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#F2C14E';
    ctx.fillRect(x + 28, y + 18, 10, 14);
    ctx.fillStyle = '#649B74';
    ctx.fillRect(x + 12, y + 46, 16, 12);
    ctx.fillStyle = '#6B9AC4';
    ctx.fillRect(x + 32, y + 42, 10, 18);
  } else {
    ctx.strokeStyle = '#9EB0A6';
    ctx.beginPath();
    ctx.moveTo(x + 2, y + 36);
    ctx.lineTo(x + w - 2, y + 36);
    ctx.stroke();
    ctx.fillStyle = '#7E8E86';
    roundRect(ctx, x + 8, y + 14, 3, 14, 1.5);
    ctx.fill();
    roundRect(ctx, x + 8, y + 44, 3, 18, 1.5);
    ctx.fill();
  }
  ctx.restore();
}

function drawBed(
  ctx: CanvasRenderingContext2D,
  x: number,
  floorY: number,
  w: number,
  quiltColor: string,
  sheetColor: string
): void {
  ctx.save();
  ctx.fillStyle = '#7D5232';
  roundRect(ctx, x, floorY - 46, 9, 46, 3);
  ctx.fill();
  roundRect(ctx, x + w - 8, floorY - 30, 8, 30, 3);
  ctx.fill();

  ctx.fillStyle = '#8F603B';
  ctx.fillRect(x + 7, floorY - 18, w - 14, 10);

  ctx.fillStyle = sheetColor;
  roundRect(ctx, x + 8, floorY - 28, w - 16, 13, 4);
  ctx.fill();

  ctx.fillStyle = '#FFFDF9';
  roundRect(ctx, x + 11, floorY - 36, 24, 11, 5);
  ctx.fill();

  ctx.fillStyle = quiltColor;
  roundRect(ctx, x + 30, floorY - 30, w - 38, 16, 5);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.28)';
  ctx.fillRect(x + 32, floorY - 29, 10, 14);
  ctx.restore();
}

function drawBedsideLamp(
  ctx: CanvasRenderingContext2D,
  x: number,
  floorY: number,
  isNight: boolean
): void {
  ctx.save();
  ctx.fillStyle = '#8E613D';
  roundRect(ctx, x - 11, floorY - 28, 22, 28, 2);
  ctx.fill();
  ctx.fillStyle = '#E6B95E';
  ctx.beginPath();
  ctx.arc(x, floorY - 16, 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#C9A258';
  ctx.fillRect(x - 1.5, floorY - 40, 3, 12);
  ctx.fillStyle = isNight ? '#FFE599' : '#F2D29B';
  ctx.beginPath();
  ctx.moveTo(x - 6, floorY - 50);
  ctx.lineTo(x + 6, floorY - 50);
  ctx.lineTo(x + 10, floorY - 39);
  ctx.lineTo(x - 10, floorY - 39);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawBathtub(
  ctx: CanvasRenderingContext2D,
  x: number,
  floorY: number,
  w: number,
  bubbles: boolean,
  time: number
): void {
  ctx.save();
  if (bubbles) {
    ctx.fillStyle = '#D9F1F4';
    ctx.fillRect(x + 8, floorY - 36, w - 16, 10);
    ctx.fillStyle = '#FFFFFF';
    for (let i = 0; i < 6; i++) {
      const bx = x + 16 + i * 14;
      const by = floorY - 37 + Math.sin(time * 2.5 + i) * 1.8;
      ctx.beginPath();
      ctx.arc(bx, by, 6 + (i % 2) * 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.strokeStyle = '#C79B4B';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + w - 10, floorY - 34);
  ctx.lineTo(x + w - 10, floorY - 48);
  ctx.quadraticCurveTo(x + w - 16, floorY - 52, x + w - 20, floorY - 45);
  ctx.stroke();

  ctx.fillStyle = '#B88D44';
  ctx.fillRect(x + 14, floorY - 6, 7, 6);
  ctx.fillRect(x + w - 21, floorY - 6, 7, 6);

  ctx.fillStyle = '#FAFDFD';
  ctx.strokeStyle = '#B5CACA';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(x, floorY - 34);
  ctx.lineTo(x + w, floorY - 34);
  ctx.quadraticCurveTo(x + w - 4, floorY - 6, x + w - 18, floorY - 6);
  ctx.lineTo(x + 18, floorY - 6);
  ctx.quadraticCurveTo(x + 4, floorY - 6, x, floorY - 34);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  roundRect(ctx, x - 3, floorY - 37, w + 6, 5, 2.5);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawVanityMirror(ctx: CanvasRenderingContext2D, x: number, floorY: number): void {
  ctx.save();
  ctx.fillStyle = '#CBE3E8';
  ctx.strokeStyle = '#8FA9AD';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x, floorY - 68, 12, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  roundRect(ctx, x - 14, floorY - 42, 28, 10, 4);
  ctx.fill();
  ctx.fillStyle = '#88A6A4';
  roundRect(ctx, x - 12, floorY - 32, 24, 32, 2);
  ctx.fill();
  ctx.restore();
}

function drawCompactSink(ctx: CanvasRenderingContext2D, x: number, floorY: number): void {
  ctx.save();
  ctx.fillStyle = '#CBE3E8';
  ctx.strokeStyle = '#8BA7A4';
  ctx.lineWidth = 1.5;
  roundRect(ctx, x - 9, floorY - 70, 18, 22, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  roundRect(ctx, x - 11, floorY - 38, 22, 8, 3);
  ctx.fill();
  ctx.fillStyle = '#DCE6E4';
  ctx.fillRect(x - 4, floorY - 30, 8, 30);
  ctx.restore();
}

function drawToilet(
  ctx: CanvasRenderingContext2D,
  x: number,
  floorY: number,
  color: string
): void {
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = '#B8C4C4';
  ctx.lineWidth = 1.4;
  roundRect(ctx, x - 14, floorY - 42, 12, 22, 2);
  ctx.fill();
  ctx.stroke();
  roundRect(ctx, x - 6, floorY - 22, 22, 11, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillRect(x - 3, floorY - 12, 13, 12);
  ctx.strokeRect(x - 3, floorY - 12, 13, 12);
  ctx.restore();
}

function drawWarehouseRoom(
  ctx: CanvasRenderingContext2D,
  floorY: number,
  lampOn: boolean,
  isNight: boolean
): void {
  ctx.save();
  // Hanging warehouse cord bulb from the attic collar tie beam
  const lampX = 1518;
  ctx.strokeStyle = '#5A4331';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(lampX, 206);
  ctx.lineTo(lampX, 238);
  ctx.stroke();
  ctx.fillStyle = lampOn ? '#FFE68F' : '#8C8478';
  ctx.beginPath();
  ctx.arc(lampX, 242, 6, 0, Math.PI * 2);
  ctx.fill();

  // Warehouse storage wooden shelving unit packed with boxes & jars
  const sx = 1480;
  const sy = floorY - 98;
  ctx.fillStyle = '#825735';
  ctx.fillRect(sx, sy, 4, 98);
  ctx.fillRect(sx + 70, sy, 4, 98);
  for (let row = 0; row < 4; row++) {
    ctx.fillRect(sx, sy + row * 24, 74, 4);
  }
  ctx.fillStyle = '#C99862';
  ctx.fillRect(sx + 8, sy + 7, 24, 17);
  ctx.fillStyle = '#B27C47';
  ctx.fillRect(sx + 37, sy + 10, 26, 14);
  ctx.fillStyle = '#6A8B82';
  roundRect(ctx, sx + 9, sy + 31, 18, 17, 3);
  ctx.fill();
  ctx.fillStyle = '#C66A4B';
  roundRect(ctx, sx + 32, sy + 33, 30, 15, 2);
  ctx.fill();
  ctx.fillStyle = '#D5AE78';
  ctx.fillRect(sx + 10, sy + 55, 28, 17);
  ctx.fillStyle = '#9D7249';
  ctx.fillRect(sx + 42, sy + 57, 22, 15);

  // Stacked wooden warehouse crates
  drawCrate(ctx, 1484, floorY - 30, 32, 30);
  drawCrate(ctx, 1520, floorY - 26, 28, 26);
  drawCrate(ctx, 1502, floorY - 54, 28, 24);
  drawCrate(ctx, 1276, floorY - 28, 28, 28);
  drawCrate(ctx, 1246, floorY - 22, 24, 22);

  // Cozy spare bed inside the warehouse! ("那些仓库还有一个床")
  drawBed(ctx, 1327, floorY, 102, '#738C6B', '#F4EAD8');

  if (lampOn && !isNight) {
    const g = ctx.createRadialGradient(lampX, 242, 4, lampX, 242, 76);
    g.addColorStop(0, 'rgba(255, 232, 156, 0.25)');
    g.addColorStop(1, 'rgba(255, 232, 156, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(lampX, 242, 76, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawCrate(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number
): void {
  ctx.save();
  ctx.fillStyle = '#C2915B';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#7E542E';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(x, y, w, h);
  ctx.beginPath();
  ctx.moveTo(x + 3, y + 3);
  ctx.lineTo(x + w - 3, y + h - 3);
  ctx.moveTo(x + w - 3, y + 3);
  ctx.lineTo(x + 3, y + h - 3);
  ctx.stroke();
  ctx.restore();
}

function drawAtticBedroom(
  ctx: CanvasRenderingContext2D,
  floorY: number,
  isNight: boolean
): void {
  ctx.save();
  // Round gable attic window
  const wx = 1716;
  const wy = 252;
  ctx.fillStyle = isNight ? '#21324E' : '#BFE0EB';
  ctx.beginPath();
  ctx.arc(wx, wy, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7C5438';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(wx - 22, wy);
  ctx.lineTo(wx + 22, wy);
  ctx.moveTo(wx, wy - 22);
  ctx.lineTo(wx, wy + 22);
  ctx.stroke();

  // Cozy attic bedroom bed (clear of the chimney ladder on x = 1848!)
  drawBed(ctx, 1690, floorY, 108, '#537692', '#F7F1E8');
  drawBedsideLamp(ctx, 1666, floorY, isNight);

  // Small patterned rug
  ctx.fillStyle = '#D9B591';
  roundRect(ctx, 1682, floorY - 5, 122, 5, 2.5);
  ctx.fill();
  ctx.restore();
}

function drawWindow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  isNight: boolean
): void {
  ctx.save();
  ctx.fillStyle = isNight ? '#20314A' : '#C5E4EC';
  roundRect(ctx, x - w / 2, y, w, h, 3);
  ctx.fill();
  ctx.strokeStyle = '#855C3D';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y + h);
  ctx.moveTo(x - w / 2, y + h / 2);
  ctx.lineTo(x + w / 2, y + h / 2);
  ctx.stroke();
  ctx.fillStyle = '#A17550';
  ctx.fillRect(x - w / 2 - 4, y + h, w + 8, 4);
  ctx.restore();
}

function drawSmallWindow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  isNight: boolean
): void {
  ctx.save();
  ctx.fillStyle = isNight ? '#253852' : '#D5ECEE';
  roundRect(ctx, x - w / 2, y, w, h, 4);
  ctx.fill();
  ctx.strokeStyle = '#7D5B42';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function drawFramedArt(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  tint: string
): void {
  ctx.save();
  ctx.fillStyle = '#EFE9DD';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = tint;
  ctx.beginPath();
  ctx.moveTo(x + 4, y + h - 4);
  ctx.lineTo(x + w * 0.4, y + 10);
  ctx.lineTo(x + w * 0.72, y + h - 4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#8A6242';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(x, y, w, h);
  ctx.restore();
}

/**
 * Draws the crisp vertical exterior walls of the rectangular 1F & 2F house body
 * and the iconic triangular terracotta shingle roof perched neatly on top!
 */
function drawHouseExteriorFrameAndRoof(ctx: CanvasRenderingContext2D, isNight: boolean): void {
  const { leftX, rightX, topY, baseY, wallThickness } = HOUSE_BODY;
  const { apexX, apexY, eaveLeftX, eaveRightX } = ROOF_TRIANGLE;
  ctx.save();

  // Rectangular 1F & 2F exterior timber side columns (left wall leaves open doorway gap on 1F!)
  const wallFill = isNight ? '#5C3B24' : '#7A5033';
  const wallHighlight = isNight ? '#7A5236' : '#A6744C';

  // Left vertical exterior wall (2F down to top of 1F doorway)
  ctx.fillStyle = wallFill;
  ctx.fillRect(leftX, topY, wallThickness, FLOORS[1].floorY - topY - 102);
  ctx.fillStyle = wallHighlight;
  ctx.fillRect(leftX + 2, topY, 3, FLOORS[1].floorY - topY - 102);

  // Right vertical exterior wall (full 2F + 1F height)
  ctx.fillStyle = wallFill;
  ctx.fillRect(rightX - wallThickness, topY, wallThickness, baseY - topY);
  ctx.fillStyle = wallHighlight;
  ctx.fillRect(rightX - wallThickness + 2, topY, 3, baseY - topY);

  // Horizontal cornice molding separating rectangular 2F from triangular roof 3F
  ctx.fillStyle = wallFill;
  ctx.fillRect(leftX - 8, topY - 2, rightX - leftX + 16, 12);
  ctx.fillStyle = wallHighlight;
  ctx.fillRect(leftX - 8, topY - 2, rightX - leftX + 16, 3);

  // Triangular terracotta pitched roof beams sitting on top of the rectangular box!
  ctx.strokeStyle = isNight ? '#874231' : '#C2593F';
  ctx.lineWidth = 20;
  ctx.lineJoin = 'miter';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(eaveLeftX, topY + 2);
  ctx.lineTo(apexX, apexY);
  ctx.lineTo(eaveRightX, topY + 2);
  ctx.stroke();

  // Inner cedar gable fascia trim
  ctx.strokeStyle = wallFill;
  ctx.lineWidth = 6.5;
  ctx.beginPath();
  ctx.moveTo(eaveLeftX + 18, topY + 2);
  ctx.lineTo(apexX, apexY + 18);
  ctx.lineTo(eaveRightX - 18, topY + 2);
  ctx.stroke();

  // Terracotta shingle ridges along the triangular roof slopes
  ctx.strokeStyle = isNight ? '#5E2A1E' : '#963D27';
  ctx.lineWidth = 2;
  const steps = 14;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const lx = apexX + (eaveLeftX - apexX) * t;
    const ly = apexY + (topY + 2 - apexY) * t;
    ctx.beginPath();
    ctx.moveTo(lx - 8, ly - 4);
    ctx.lineTo(lx + 4, ly + 4);
    ctx.stroke();

    const rx = apexX + (eaveRightX - apexX) * t;
    ctx.beginPath();
    ctx.moveTo(rx + 8, ly - 4);
    ctx.lineTo(rx - 4, ly + 4);
    ctx.stroke();
  }

  // Peak finial
  ctx.fillStyle = isNight ? '#7D5438' : '#A67247';
  ctx.beginPath();
  ctx.arc(apexX, apexY - 14, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(apexX - 2.5, apexY - 10, 5, 12);
  ctx.restore();
}

function drawFrontEntrancePorchAndVases(
  ctx: CanvasRenderingContext2D,
  state: RenderContextState,
  isTwin = false
): void {
  const { house, showVaseHighlights, time } = state;
  const f1 = FLOORS[1].floorY;
  const isNight = house.isNight;

  ctx.save();
  // Welcoming porch awning sticking out over the left side of the 1F entrance
  ctx.fillStyle = isNight ? '#7B3C2B' : '#BC563C';
  ctx.beginPath();
  ctx.moveTo(1002, f1 - 114);
  ctx.lineTo(1078, f1 - 130);
  ctx.lineTo(1078, f1 - 118);
  ctx.lineTo(1004, f1 - 102);
  ctx.closePath();
  ctx.fill();

  // Porch supporting wooden post
  ctx.fillStyle = '#734B2E';
  ctx.fillRect(1010, f1 - 104, 6, 104);

  // Hanging warm porch lantern
  ctx.fillStyle = '#4A382C';
  ctx.fillRect(1040, f1 - 120, 2, 10);
  ctx.fillStyle = isNight ? '#FFE694' : '#F4D896';
  roundRect(ctx, 1035, f1 - 110, 12, 15, 4);
  ctx.fill();

  // Grand arched wooden front door (center x = 1100, x = 1074..1126)
  const doorX = 1074;
  const doorW = 52;
  const doorH = 102;
  ctx.fillStyle = '#6E472B';
  roundRect(ctx, doorX - 4, f1 - doorH - 4, doorW + 8, doorH + 4, 16);
  ctx.fill();

  if (house.frontDoorOpen) {
    ctx.fillStyle = isNight ? '#24344C' : '#DCECE8';
    roundRect(ctx, doorX, f1 - doorH, doorW, doorH, 13);
    ctx.fill();
    ctx.fillStyle = '#9D663E';
    ctx.fillRect(doorX, f1 - doorH + 10, 11, doorH - 10);
    ctx.strokeStyle = '#684024';
    ctx.lineWidth = 1.2;
    ctx.strokeRect(doorX, f1 - doorH + 10, 11, doorH - 10);
  } else {
    ctx.fillStyle = '#A86E43';
    roundRect(ctx, doorX, f1 - doorH, doorW, doorH, 13);
    ctx.fill();
    ctx.fillStyle = isNight ? '#3B4E68' : '#CDE4EA';
    roundRect(ctx, doorX + 11, f1 - doorH + 14, doorW - 22, 24, 8);
    ctx.fill();
    ctx.fillStyle = '#E6BA5E';
    ctx.beginPath();
    ctx.arc(doorX + doorW - 10, f1 - 44, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Welcome doormat
  ctx.fillStyle = '#B77D4B';
  roundRect(ctx, doorX + 2, f1 - 4, doorW - 4, 5, 2);
  ctx.fill();

  // Draw all 4 doorway flower vase pedestals (same flower vases as our house!)
  for (let i = 0; i < VASE_SPOTS.length; i++) {
    const spot = VASE_SPOTS[i];
    const vaseId = house.vases[i];

    ctx.fillStyle = i === 3 ? '#8C5F3B' : '#B9AA98';
    roundRect(ctx, spot.x - 11, spot.y - spot.pedestalHeight, 22, spot.pedestalHeight, 2);
    ctx.fill();
    ctx.fillStyle = i === 3 ? '#A6744C' : '#D2C6B7';
    ctx.fillRect(spot.x - 13, spot.y - spot.pedestalHeight - 3, 26, 4);

    const topY = spot.y - spot.pedestalHeight - 3;

    if (vaseId) {
      drawFlowerVase(ctx, spot.x, topY, vaseId, time + i * 0.9);
    } else if (!isTwin && showVaseHighlights) {
      ctx.save();
      ctx.strokeStyle = isNight ? '#F4CA6E' : '#C2593F';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 3]);
      roundRect(ctx, spot.x - 9, topY - 26, 18, 24, 6);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Clean unclipped wooden plaque label above the doorway
  const doorLabel = isTwin ? '小宇家门口' : '大门口';
  const plaqueW = isTwin ? 68 : 54;
  ctx.fillStyle = isNight ? 'rgba(42, 34, 28, 0.85)' : 'rgba(255, 250, 241, 0.92)';
  roundRect(ctx, 1100 - plaqueW / 2, f1 - 160, plaqueW, 20, 4);
  ctx.fill();
  ctx.strokeStyle = isNight ? 'rgba(218, 178, 128, 0.3)' : 'rgba(122, 82, 56, 0.28)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.font = '600 11px "Noto Sans SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = isNight ? '#E7D5BE' : '#5E422E';
  ctx.fillText(doorLabel, 1100, f1 - 149.5);

  ctx.restore();
}

function drawFlowerVase(
  ctx: CanvasRenderingContext2D,
  x: number,
  baseY: number,
  styleId: VaseStyleId,
  phase: number
): void {
  const style = VASE_STYLES.find((v) => v.id === styleId) ?? VASE_STYLES[0];
  const sway = Math.sin(phase * 1.8) * 1.8;

  ctx.save();
  ctx.strokeStyle = '#4A7B52';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(x - 2, baseY - 20);
  ctx.quadraticCurveTo(x - 7 + sway, baseY - 34, x - 9 + sway, baseY - 40);
  ctx.moveTo(x, baseY - 20);
  ctx.quadraticCurveTo(x + sway * 0.6, baseY - 36, x + 1 + sway, baseY - 45);
  ctx.moveTo(x + 2, baseY - 20);
  ctx.quadraticCurveTo(x + 8 + sway, baseY - 33, x + 9 + sway, baseY - 38);
  ctx.stroke();

  ctx.fillStyle = '#5E9664';
  ctx.beginPath();
  ctx.ellipse(x - 7 + sway * 0.5, baseY - 29, 5, 2.4, -0.5, 0, Math.PI * 2);
  ctx.ellipse(x + 7 + sway * 0.5, baseY - 28, 5, 2.4, 0.5, 0, Math.PI * 2);
  ctx.fill();

  const tips = [
    [x - 9 + sway, baseY - 40],
    [x + 1 + sway, baseY - 45],
    [x + 9 + sway, baseY - 38],
  ];
  for (const [fx, fy] of tips) {
    ctx.fillStyle = style.flowerColor;
    ctx.beginPath();
    ctx.arc(fx, fy, styleId === 'sunflower_clay' ? 5.2 : 4.2, 0, Math.PI * 2);
    ctx.fill();
    if (styleId === 'sunflower_clay') {
      ctx.fillStyle = '#6A3F1F';
      ctx.beginPath();
      ctx.arc(fx, fy, 2.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (styleId === 'blue_porcelain') {
      ctx.fillStyle = '#F2C94C';
      ctx.beginPath();
      ctx.arc(fx, fy, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.fillStyle = style.vaseColor;
  ctx.strokeStyle = style.accentColor;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x - 5, baseY - 22);
  ctx.lineTo(x + 5, baseY - 22);
  ctx.quadraticCurveTo(x + 4, baseY - 17, x + 9, baseY - 11);
  ctx.quadraticCurveTo(x + 10, baseY - 2, x + 6, baseY);
  ctx.lineTo(x - 6, baseY);
  ctx.quadraticCurveTo(x - 10, baseY - 2, x - 9, baseY - 11);
  ctx.quadraticCurveTo(x - 4, baseY - 17, x - 5, baseY - 22);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = style.accentColor;
  ctx.fillRect(x - 7.5, baseY - 11, 15, 2.5);
  ctx.restore();
}

function drawNightLampLighting(
  ctx: CanvasRenderingContext2D,
  house: HouseInteractiveState,
  time: number
): void {
  ctx.save();
  buildHouseInteriorClipPath(ctx);
  ctx.clip();
  ctx.fillStyle = 'rgba(20, 26, 44, 0.30)';
  ctx.fillRect(HOUSE_BODY.leftX - 40, ROOF_TRIANGLE.apexY, HOUSE_BODY.rightX - HOUSE_BODY.leftX + 80, WORLD_HEIGHT);

  const glows: [number, number, number, string][] = [
    [1300, 626, 175, 'rgba(255, 214, 134, 0.20)'],
    [1546, 620, 165, 'rgba(255, 214, 134, 0.24)'],
    [1860, 634, 210, 'rgba(255, 208, 128, 0.18)'],
    [1600, 456, 250, 'rgba(255, 210, 132, 0.18)'],
    [1726, 286, 155, 'rgba(255, 212, 136, 0.22)'],
  ];

  if (house.warehouseLampOn) {
    glows.push([1518, 242, 145, 'rgba(255, 220, 138, 0.24)']);
  }
  if (house.tvOn) {
    const flick = 0.16 + 0.03 * Math.sin(time * 8);
    glows.push([1378, 650, 92, `rgba(170, 224, 255, ${flick.toFixed(2)})`]);
  }

  for (const [gx, gy, gr, color] of glows) {
    const grad = ctx.createRadialGradient(gx, gy, 4, gx, gy, gr);
    grad.addColorStop(0, color);
    grad.addColorStop(1, 'rgba(255, 200, 120, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(gx, gy, gr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawInteractableHighlight(
  ctx: CanvasRenderingContext2D,
  item: InteractableItem,
  time: number,
  isNight: boolean
): void {
  const pulse = 0.55 + 0.45 * Math.sin(time * 5.2);
  ctx.save();
  ctx.strokeStyle = isNight ? '#F6CA6E' : '#C2593F';
  ctx.lineWidth = 2;
  ctx.globalAlpha = 0.35 + pulse * 0.45;
  ctx.setLineDash([5, 4]);
  roundRect(
    ctx,
    item.x - item.width / 2 - 4,
    item.y - item.height - 4,
    item.width + 8,
    item.height + 6,
    7
  );
  ctx.stroke();
  ctx.restore();
}

function drawCharacter(
  ctx: CanvasRenderingContext2D,
  char: CharacterState,
  carryingFood: FoodDishId | null,
  time: number,
  isDragging: boolean,
  dragWorld: { x: number; y: number } | null,
  hideEmote = false
): void {
  let drawX = isDragging && dragWorld ? dragWorld.x : char.x;
  let drawY = isDragging && dragWorld ? dragWorld.y : char.y;
  let extraRotate = 0;
  let bounceSquashX = 1;
  let bounceSquashY = 1;

  // Special joyful outdoor toy animations!
  if (!isDragging && char.pose === 'swing') {
    const pivotX = 634;
    const pivotY = FLOORS[1].floorY - 172;
    const ropeLen = 138;
    const angle = Math.sin(time * 3.1) * 0.32;
    drawX = pivotX - Math.sin(angle) * ropeLen;
    drawY = pivotY + Math.cos(angle) * ropeLen + 2;
    extraRotate = angle;
  } else if (!isDragging && char.pose === 'bounce') {
    const wave = Math.sin(time * 7.2);
    const jumpHeight = Math.max(0, wave) * 56;
    const dip = Math.max(0, -wave) * 7;
    drawY = FLOORS[1].floorY - 22 - jumpHeight + dip;
    if (wave < 0) {
      bounceSquashX = 1.16;
      bounceSquashY = 0.86;
    } else if (wave > 0.65) {
      bounceSquashX = 0.9;
      bounceSquashY = 1.12;
    }
  }

  ctx.save();
  ctx.translate(drawX, drawY);
  if (extraRotate !== 0) {
    ctx.rotate(extraRotate);
  }

  // Soft ground shadow (only when grounded/walking/sitting/eating)
  if (char.pose !== 'sleep' && char.pose !== 'swing' && char.pose !== 'bounce') {
    ctx.fillStyle = 'rgba(40, 28, 18, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, -1, isDragging ? 9 : 13, 3.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (char.pose === 'sleep' && !isDragging) {
    ctx.translate(0, -10);
    ctx.fillStyle = '#F7D4B6';
    ctx.beginPath();
    ctx.arc(-20, -4, 10.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4B3224';
    ctx.beginPath();
    ctx.arc(-22, -6, 10.5, Math.PI * 0.7, Math.PI * 1.9);
    ctx.fill();
    ctx.strokeStyle = '#3B281E';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(-16, -3, 2.4, 0.2, Math.PI - 0.2);
    ctx.stroke();
    const breath = Math.sin(time * 2.2) * 1.2;
    ctx.fillStyle = '#D96B43';
    roundRect(ctx, -9, -11 - breath, 32, 13 + breath, 6);
    ctx.fill();
    ctx.restore();
    return;
  }

  const walkSwing = char.pose === 'walk' ? Math.sin(char.walkCycle) : 0;
  const walkBob = char.pose === 'walk' ? Math.abs(Math.cos(char.walkCycle)) * 3.5 : 0;
  const idleBob = char.pose === 'idle' ? Math.sin(time * 3) * 1.1 : 0;
  const eatBob = char.pose === 'eat' ? Math.abs(Math.sin(time * 5.2)) * 1.8 : 0;
  const climbSwing = char.pose === 'climb' ? Math.sin(char.walkCycle * 1.2) : 0;

  ctx.translate(0, -walkBob - idleBob - eatBob - (isDragging ? 8 : 0));
  ctx.scale(char.squashX * bounceSquashX, char.squashY * bounceSquashY);

  const isSeated = char.pose === 'sit' || char.pose === 'swing' || char.pose === 'eat';
  const showCarryTray =
    carryingFood !== null &&
    !isDragging &&
    (char.pose === 'idle' || char.pose === 'walk' || char.pose === 'climb');

  if (isSeated) {
    // Seated on sofa, wooden swing, or dining chair
    ctx.fillStyle = '#3B5B78';
    roundRect(ctx, -9, -18, 18, 10, 4);
    ctx.fill();
    ctx.fillStyle = '#334E68';
    ctx.fillRect(-7, -10, 5, 10);
    ctx.fillRect(2, -10, 5, 10);
    ctx.fillStyle = '#6B4229';
    roundRect(ctx, -8, -2, 7, 4, 2);
    ctx.fill();
    roundRect(ctx, 1, -2, 7, 4, 2);
    ctx.fill();

    ctx.fillStyle = '#D96B43';
    roundRect(ctx, -10, -34, 20, 19, 6);
    ctx.fill();

    if (char.pose === 'eat') {
      // Animated eating arm holding chopsticks toward the dining table!
      const chewLift = Math.sin(time * 5.2) * 5;
      ctx.fillStyle = '#C95E38';
      roundRect(ctx, -12, -31, 5, 12, 2.5);
      ctx.fill();
      ctx.save();
      ctx.translate(8, -30);
      ctx.rotate(-0.85 - chewLift * 0.06);
      ctx.fillStyle = '#E1774E';
      roundRect(ctx, -2, 0, 5, 13, 2.5);
      ctx.fill();
      ctx.fillStyle = '#F7D4B6';
      ctx.beginPath();
      ctx.arc(0.5, 14, 2.7, 0, Math.PI * 2);
      ctx.fill();
      // Chopsticks
      ctx.strokeStyle = '#6B4222';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(1, 14);
      ctx.lineTo(12, 18);
      ctx.moveTo(1, 15.5);
      ctx.lineTo(12, 20.5);
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.fillStyle = '#C95E38';
      roundRect(ctx, -13, -31, 5, 13, 2.5);
      ctx.fill();
      roundRect(ctx, 8, -31, 5, 13, 2.5);
      ctx.fill();
    }
  } else {
    const leftLegY = char.pose === 'climb' ? climbSwing * 4 : 0;
    const rightLegY = char.pose === 'climb' ? -climbSwing * 4 : 0;
    const leftLegAngle =
      char.pose === 'walk' ? walkSwing * 0.45 : char.pose === 'bounce' ? -0.22 : 0;
    const rightLegAngle =
      char.pose === 'walk' ? -walkSwing * 0.45 : char.pose === 'bounce' ? 0.22 : 0;

    ctx.save();
    ctx.translate(-4, -15 + leftLegY);
    ctx.rotate(leftLegAngle);
    ctx.fillStyle = '#334E68';
    roundRect(ctx, -3, 0, 6, 13, 2.5);
    ctx.fill();
    ctx.fillStyle = '#6B4229';
    roundRect(ctx, -3.5, 11, 8, 4.5, 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(4, -15 + rightLegY);
    ctx.rotate(rightLegAngle);
    ctx.fillStyle = '#3E6080';
    roundRect(ctx, -3, 0, 6, 13, 2.5);
    ctx.fill();
    ctx.fillStyle = '#7A4C30';
    roundRect(ctx, -3.5, 11, 8, 4.5, 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = '#D96B43';
    roundRect(ctx, -10, -35, 20, 21, 6);
    ctx.fill();
    ctx.fillStyle = '#3B5B78';
    roundRect(ctx, -7, -25, 14, 12, 3);
    ctx.fill();
    ctx.fillStyle = '#E8BE67';
    ctx.beginPath();
    ctx.arc(-4, -23, 1.3, 0, Math.PI * 2);
    ctx.arc(4, -23, 1.3, 0, Math.PI * 2);
    ctx.fill();

    // Arms reach forward when carrying steaming food or brushing teeth & washing face!
    const brushOsc = Math.sin(time * 16);
    const leftArmAngle = showCarryTray
      ? char.facing > 0
        ? -0.75
        : 0.75
      : char.pose === 'brush_wash'
      ? 0.45 + Math.sin(time * 6) * 0.12
      : char.pose === 'bounce'
      ? 2.4
      : char.pose === 'walk'
      ? -walkSwing * 0.5
      : char.pose === 'climb'
      ? climbSwing * 0.6
      : 0;
    const rightArmAngle = showCarryTray
      ? char.facing > 0
        ? -0.95
        : 0.95
      : char.pose === 'brush_wash'
      ? -2.25 + brushOsc * 0.22
      : char.pose === 'bounce'
      ? -2.4
      : char.pose === 'walk'
      ? walkSwing * 0.5
      : char.pose === 'climb'
      ? -climbSwing * 0.6
      : 0;

    ctx.save();
    ctx.translate(-10, -32);
    ctx.rotate(leftArmAngle);
    ctx.fillStyle = '#C95E38';
    roundRect(ctx, -2.5, 0, 5, 13, 2.5);
    ctx.fill();
    ctx.fillStyle = '#F7D4B6';
    ctx.beginPath();
    ctx.arc(0, 14, 2.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(10, -32);
    ctx.rotate(rightArmAngle);
    ctx.fillStyle = '#E1774E';
    roundRect(ctx, -2.5, 0, 5, 13, 2.5);
    ctx.fill();
    ctx.fillStyle = '#F7D4B6';
    ctx.beginPath();
    ctx.arc(0, 14, 2.7, 0, Math.PI * 2);
    ctx.fill();
    // Bright blue toothbrush in hand while brushing teeth & washing face!
    if (char.pose === 'brush_wash') {
      ctx.strokeStyle = '#3B95D9';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 14);
      ctx.lineTo(-9, 12);
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-11, 9.5, 3.5, 3);
    }
    ctx.restore();
  }

  // Head
  const headY = isSeated ? -45 : -46;
  ctx.fillStyle = '#F7D4B6';
  ctx.beginPath();
  ctx.arc(0, headY, 12, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#4B3224';
  ctx.beginPath();
  ctx.arc(0, headY - 2, 12.2, Math.PI * 0.92, Math.PI * 2.08);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-2 * char.facing, headY - 13, 5, 3, -0.3 * char.facing, 0, Math.PI * 2);
  ctx.fill();

  if (char.pose !== 'climb') {
    const eyeOffsetX = char.pose === 'brush_wash' ? 0 : char.facing * 3.2;
    const isBlinking = Math.sin(time * 1.4) > 0.985;
    ctx.fillStyle = '#2F2018';
    if (isBlinking || char.pose === 'eat' || char.pose === 'brush_wash') {
      // Happy squinted eating/brushing eyes or blink
      ctx.strokeStyle = '#2F2018';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(eyeOffsetX - 3, headY - 0.5, 2, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(eyeOffsetX + 3, headY - 0.5, 2, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(eyeOffsetX - 3, headY - 1, 1.7, 0, Math.PI * 2);
      ctx.arc(eyeOffsetX + 3, headY - 1, 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(232, 126, 108, 0.45)';
    ctx.beginPath();
    ctx.arc(eyeOffsetX - 5.5, headY + 2.5, 2.2, 0, Math.PI * 2);
    ctx.arc(eyeOffsetX + 5.5, headY + 2.5, 2.2, 0, Math.PI * 2);
    ctx.fill();
    if (char.pose === 'brush_wash') {
      // Cute fluffy white toothpaste foam bubbles around mouth!
      const foamPulse = Math.sin(time * 14) * 0.8;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
      ctx.beginPath();
      ctx.arc(eyeOffsetX - 3.5, headY + 4 + foamPulse * 0.4, 2.6, 0, Math.PI * 2);
      ctx.arc(eyeOffsetX, headY + 5 - foamPulse * 0.3, 3.1, 0, Math.PI * 2);
      ctx.arc(eyeOffsetX + 3.5, headY + 4 + foamPulse * 0.4, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = '#6B4230';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(eyeOffsetX, headY + 2.2, 2.6, 0.15, Math.PI - 0.15);
      ctx.stroke();
    }
  }

  // Carried steaming food tray in the character's hands!
  if (showCarryTray && carryingFood) {
    const trayX = char.pose === 'climb' ? 14 : char.facing * 15;
    const trayY = -22;
    ctx.fillStyle = '#7E512E';
    roundRect(ctx, trayX - 13, trayY, 26, 3.8, 1.8);
    ctx.fill();
    drawFoodBowl(ctx, trayX, trayY, carryingFood, 0.88);
  }

  // Speech / Emote Bubble
  if (!hideEmote && char.emoteText && char.emoteTimer > 0 && !isDragging) {
    const fade = Math.min(1, char.emoteTimer * 2.2);
    ctx.save();
    if (extraRotate !== 0) ctx.rotate(-extraRotate);
    ctx.globalAlpha = fade;
    ctx.font = '500 12px "Noto Sans SC", sans-serif';
    const textW = ctx.measureText(char.emoteText).width + 18;
    const bx = -textW / 2;
    const by = headY - 40;
    ctx.fillStyle = 'rgba(255, 252, 245, 0.95)';
    roundRect(ctx, bx, by, textW, 24, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(122, 82, 56, 0.3)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-4, by + 24);
    ctx.lineTo(0, by + 29);
    ctx.lineTo(4, by + 24);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#3B2B20';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(char.emoteText, 0, by + 12.5);
    ctx.restore();
  }

  ctx.restore();
}

function drawForegroundGarden(
  ctx: CanvasRenderingContext2D,
  time: number,
  isNight: boolean
): void {
  const tufts = [
    { x: 64, y: 748, color: '#6E9467' },
    { x: 312, y: 752, color: '#789E70' },
    { x: 548, y: 746, color: '#6F9668' },
    { x: 842, y: 752, color: '#789E70' },
    { x: 1184, y: 754, color: '#6E9467' },
    { x: 1620, y: 756, color: '#789E70' },
    { x: 2046, y: 750, color: '#6F9668' },
    { x: 2344, y: 752, color: '#789E70' },
    { x: 2668, y: 754, color: '#6E9467' },
    { x: 3016, y: 748, color: '#789E70' },
    { x: 3360, y: 754, color: '#6E9467' },
    { x: 3748, y: 756, color: '#789E70' },
    { x: 4120, y: 750, color: '#6F9668' },
    { x: 4296, y: 752, color: '#789E70' },
  ];
  ctx.save();
  for (let i = 0; i < tufts.length; i++) {
    const t = tufts[i];
    const sway = Math.sin(time * 1.6 + i) * 2;
    ctx.strokeStyle = isNight ? '#345243' : t.color;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(t.x, t.y);
    ctx.quadraticCurveTo(t.x - 5 + sway, t.y - 10, t.x - 8 + sway, t.y - 15);
    ctx.moveTo(t.x, t.y);
    ctx.quadraticCurveTo(t.x + sway, t.y - 12, t.x + 1 + sway, t.y - 18);
    ctx.moveTo(t.x, t.y);
    ctx.quadraticCurveTo(t.x + 6 + sway, t.y - 9, t.x + 9 + sway, t.y - 13);
    ctx.stroke();
  }
  ctx.restore();
}
