import {
  FLOORS,
  HOUSE_BODY,
  HouseInteractiveState,
  NEIGHBOR_HOUSE,
  TWIN_HOUSE_BODY,
} from './houseLayout';
import { NeighborState } from './neighbor';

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

function drawPlaque(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  text: string,
  w: number,
  isNight: boolean,
  accent: 'green' | 'teal' = 'teal'
): void {
  ctx.save();
  ctx.fillStyle = isNight ? 'rgba(38, 34, 30, 0.86)' : 'rgba(255, 251, 244, 0.92)';
  roundRect(ctx, cx - w / 2, cy - 10, w, 20, 4);
  ctx.fill();
  ctx.strokeStyle = isNight
    ? 'rgba(180, 212, 214, 0.34)'
    : accent === 'teal'
    ? 'rgba(74, 124, 130, 0.38)'
    : 'rgba(92, 134, 88, 0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.font = '600 11px "Noto Sans SC", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = isNight ? '#E7EFEF' : accent === 'teal' ? '#2F5C61' : '#3E6241';
  ctx.fillText(text, cx, cy + 0.5);
  ctx.restore();
}

function drawRightSideTree(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  isNight: boolean
): void {
  ctx.save();
  ctx.translate(x, groundY);
  ctx.fillStyle = isNight ? '#4F3828' : '#7C5336';
  ctx.beginPath();
  ctx.moveTo(-10, 0);
  ctx.lineTo(-6, -74);
  ctx.lineTo(6, -74);
  ctx.lineTo(10, 0);
  ctx.closePath();
  ctx.fill();

  const leafMain = isNight ? '#2D5140' : '#588B5D';
  const leafLight = isNight ? '#3A6650' : '#73A675';
  ctx.fillStyle = leafMain;
  ctx.beginPath();
  ctx.arc(0, -98, 36, 0, Math.PI * 2);
  ctx.arc(-24, -84, 24, 0, Math.PI * 2);
  ctx.arc(24, -82, 23, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = leafLight;
  ctx.beginPath();
  ctx.arc(-8, -104, 22, 0, Math.PI * 2);
  ctx.fill();

  // Warm little red apples
  ctx.fillStyle = isNight ? '#9C4B42' : '#D95D4B';
  ctx.beginPath();
  ctx.arc(-14, -92, 4, 0, Math.PI * 2);
  ctx.arc(14, -102, 4, 0, Math.PI * 2);
  ctx.arc(6, -78, 3.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHydrangeaBush(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  isNight: boolean,
  bloomColor: string
): void {
  ctx.save();
  ctx.fillStyle = isNight ? '#2C4C3D' : '#5D8E62';
  ctx.beginPath();
  ctx.arc(x - 10, groundY - 9, 12, Math.PI, 0);
  ctx.arc(x + 10, groundY - 9, 12, Math.PI, 0);
  ctx.arc(x, groundY - 14, 15, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = isNight ? '#7B9AA8' : bloomColor;
  const pts = [
    [-9, -15],
    [0, -21],
    [10, -14],
    [-2, -11],
  ];
  for (const [dx, dy] of pts) {
    ctx.beginPath();
    ctx.arc(x + dx, groundY + dy, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawNeighborMailbox(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  isOpen: boolean,
  isNight: boolean
): void {
  ctx.save();
  // Wooden post
  ctx.fillStyle = isNight ? '#5C4331' : '#8A5E3B';
  ctx.fillRect(x - 3.5, groundY - 46, 7, 46);
  // Base collar
  ctx.fillStyle = isNight ? '#443225' : '#6D492C';
  roundRect(ctx, x - 8, groundY - 6, 16, 6, 2);
  ctx.fill();

  // Classic arched red mailbox box
  ctx.fillStyle = isNight ? '#963D34' : '#C94B3E';
  roundRect(ctx, x - 14, groundY - 64, 28, 22, 8);
  ctx.fill();
  ctx.strokeStyle = isNight ? '#632620' : '#8C3027';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Cream front slot + cute postcard peeking out when open!
  ctx.fillStyle = isNight ? '#2B1D19' : '#4E221D';
  roundRect(ctx, x - 9, groundY - 56, 18, 4.5, 2);
  ctx.fill();
  if (isOpen) {
    ctx.fillStyle = '#FFFDF6';
    ctx.save();
    ctx.translate(x, groundY - 56);
    ctx.rotate(-0.12);
    roundRect(ctx, -8, -9, 16, 11, 1.5);
    ctx.fill();
    ctx.strokeStyle = '#C94B3E';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#D96B52';
    ctx.fillRect(2, -7, 4, 3);
    ctx.restore();
  }

  // Little flag on the right side (tilts up when opened!)
  ctx.save();
  ctx.translate(x + 14, groundY - 53);
  ctx.rotate(isOpen ? -0.45 : 0.35);
  ctx.strokeStyle = '#F2C14E';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -14);
  ctx.stroke();
  ctx.fillStyle = '#F2C14E';
  ctx.fillRect(0, -15, 7, 5);
  ctx.restore();

  ctx.restore();
}

function drawNeighborCat(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  time: number,
  happyTimer: number,
  isNight: boolean
): void {
  const isHappy = happyTimer > 0;
  const hop = isHappy ? Math.abs(Math.sin(time * 10)) * 7 : 0;
  const tailSway = Math.sin(time * (isHappy ? 9 : 3.2)) * 0.4;

  ctx.save();
  // Soft mint cat cushion
  ctx.fillStyle = isNight ? '#35544E' : '#84B0A4';
  ctx.beginPath();
  ctx.ellipse(x, groundY - 4, 20, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = isNight ? '#4A726A' : '#A6CEC3';
  ctx.beginPath();
  ctx.ellipse(x, groundY - 6, 15, 3.8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(x, groundY - 8 - hop);

  // Curled swishing orange tabby tail
  ctx.save();
  ctx.translate(10, -6);
  ctx.rotate(tailSway);
  ctx.strokeStyle = '#DF8A41';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(10, -6, 7, -15);
  ctx.stroke();
  ctx.restore();

  // Plump tabby body
  ctx.fillStyle = '#E8974C';
  ctx.beginPath();
  ctx.ellipse(0, -8, 12, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cream belly patch
  ctx.fillStyle = '#FCEBD4';
  ctx.beginPath();
  ctx.ellipse(-2, -6, 6, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Cute back tabby stripes
  ctx.strokeStyle = '#BE6B28';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(2, -15);
  ctx.lineTo(4, -10);
  ctx.moveTo(6, -13);
  ctx.lineTo(8, -9);
  ctx.stroke();

  // Head
  ctx.fillStyle = '#E8974C';
  ctx.beginPath();
  ctx.arc(-8, -17, 8.5, 0, Math.PI * 2);
  ctx.fill();

  // Pointy cat ears
  ctx.beginPath();
  ctx.moveTo(-15, -22);
  ctx.lineTo(-14, -30);
  ctx.lineTo(-8, -24);
  ctx.moveTo(-2, -23);
  ctx.lineTo(-1, -30);
  ctx.lineTo(-7, -24);
  ctx.fill();
  ctx.fillStyle = '#F5B5AC';
  ctx.beginPath();
  ctx.moveTo(-13.5, -23);
  ctx.lineTo(-13, -27.5);
  ctx.lineTo(-9.5, -24);
  ctx.moveTo(-3.2, -23.5);
  ctx.lineTo(-2.5, -27.5);
  ctx.lineTo(-6, -24);
  ctx.fill();

  // Cute eyes & whiskers
  if (isHappy) {
    ctx.strokeStyle = '#3B281B';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(-11, -17.5, 2, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-5.5, -17.5, 2, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#2F2016';
    ctx.beginPath();
    ctx.arc(-11, -17.5, 1.5, 0, Math.PI * 2);
    ctx.arc(-5.5, -17.5, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Tiny pink nose + rosy cheeks
  ctx.fillStyle = '#EA868F';
  ctx.beginPath();
  ctx.arc(-8.2, -15, 1.4, 0, Math.PI * 2);
  ctx.fill();
  // Little collar with golden bell
  ctx.fillStyle = '#4A7C82';
  ctx.fillRect(-13, -10.5, 10, 2.5);
  ctx.fillStyle = '#F2C14E';
  ctx.beginPath();
  ctx.arc(-8, -8.5, 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawNeighborTeaTable(
  ctx: CanvasRenderingContext2D,
  cx: number,
  floorY: number,
  cakeCount: number,
  time: number,
  isNight: boolean
): void {
  ctx.save();
  // Soft mint woven rug beneath the tea table
  ctx.fillStyle = '#D5E5DF';
  roundRect(ctx, cx - 58, floorY - 5, 116, 5, 2.5);
  ctx.fill();

  // Hanging cream dome pendant lamp over tea table
  ctx.strokeStyle = '#5D6E6E';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx, NEIGHBOR_HOUSE.topY + 12);
  ctx.lineTo(cx, floorY - 122);
  ctx.stroke();
  ctx.fillStyle = '#5D9396';
  ctx.beginPath();
  ctx.moveTo(cx - 15, floorY - 110);
  ctx.quadraticCurveTo(cx, floorY - 126, cx + 15, floorY - 110);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = isNight ? '#FFEBA8' : '#FFF7D6';
  ctx.beginPath();
  ctx.arc(cx, floorY - 109, 4.5, 0, Math.PI * 2);
  ctx.fill();

  // Two cute cream-and-oak tea chairs
  const drawTeaChair = (chairX: number, facingRight: boolean) => {
    const dir = facingRight ? 1 : -1;
    ctx.fillStyle = '#8F6A4A';
    ctx.fillRect(chairX - dir * 12, floorY - 44, 4, 44);
    ctx.fillRect(chairX + dir * 6, floorY - 22, 3.8, 22);
    ctx.fillStyle = '#A9815C';
    roundRect(ctx, chairX - dir * 13, floorY - 42, 5.5, 15, 2);
    ctx.fill();
    roundRect(ctx, chairX - 12, floorY - 24, 24, 5.5, 2);
    ctx.fill();
    ctx.fillStyle = '#6EA29E';
    roundRect(ctx, chairX - 9, floorY - 26, 18, 3.5, 1.5);
    ctx.fill();
  };
  drawTeaChair(cx - 40, true);
  drawTeaChair(cx + 40, false);

  // Round-edged cozy tea table
  const tableW = 72;
  const tableH = 35;
  const tableY = floorY - tableH;
  ctx.fillStyle = '#855E3E';
  ctx.fillRect(cx - tableW / 2 + 6, tableY + 6, 4.5, tableH - 6);
  ctx.fillRect(cx + tableW / 2 - 10.5, tableY + 6, 4.5, tableH - 6);
  ctx.fillStyle = '#BA8B5C';
  roundRect(ctx, cx - tableW / 2, tableY, tableW, 8, 3);
  ctx.fill();
  ctx.strokeStyle = '#6E4C31';
  ctx.lineWidth = 1.1;
  ctx.stroke();
  // Lace-edged sage table runner
  ctx.fillStyle = '#EEF6F2';
  ctx.fillRect(cx - 20, tableY, 40, 10);
  ctx.fillStyle = '#6FA29E';
  ctx.fillRect(cx - 20, tableY + 8, 40, 2);

  // Ceramic floral teapot on the left of the table
  const potX = cx - 16;
  ctx.fillStyle = '#FFFDF8';
  ctx.strokeStyle = '#5B8B8C';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(potX, tableY - 7, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Teapot spout & handle
  ctx.beginPath();
  ctx.moveTo(potX + 6, tableY - 8);
  ctx.lineTo(potX + 11, tableY - 12);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(potX - 7, tableY - 7, 3.5, Math.PI * 0.5, Math.PI * 1.5);
  ctx.stroke();
  ctx.fillStyle = '#5B8B8C';
  ctx.beginPath();
  ctx.arc(potX, tableY - 14.5, 2, 0, Math.PI * 2);
  ctx.fill();

  // Gentle tea steam
  const lift = (time * 13) % 12;
  ctx.strokeStyle = `rgba(255, 255, 255, ${(0.58 - lift / 24).toFixed(2)})`;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.moveTo(potX + 10, tableY - 14 - lift * 0.4);
  ctx.quadraticCurveTo(potX + 13, tableY - 19 - lift * 0.6, potX + 9, tableY - 24 - lift * 0.8);
  ctx.stroke();

  // Strawberry cream cake stand on the right!
  const cakeX = cx + 13;
  ctx.fillStyle = '#EAE2D2';
  ctx.fillRect(cakeX - 11, tableY - 2.5, 22, 2.5);
  if (cakeCount > 0) {
    // Fluffy sponge cake + cream frosting + strawberries
    ctx.fillStyle = '#F7DFB3';
    roundRect(ctx, cakeX - 9, tableY - 11, 18, 8.5, 2);
    ctx.fill();
    ctx.fillStyle = '#FFFDF9';
    roundRect(ctx, cakeX - 9.5, tableY - 13, 19, 3.5, 1.5);
    ctx.fill();
    // Little red strawberries on top
    ctx.fillStyle = '#DE5256';
    const berries = Math.min(3, cakeCount + 1);
    for (let i = 0; i < berries; i++) {
      const bx = cakeX - 5 + i * 5;
      ctx.beginPath();
      ctx.arc(bx, tableY - 14.5, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.restore();
}

function drawGramophoneAndShelf(
  ctx: CanvasRenderingContext2D,
  x: number,
  floorY: number,
  isPlaying: boolean,
  time: number
): void {
  ctx.save();
  // Cozy wooden record shelf cabinet
  const w = 48;
  const h = 44;
  const topY = floorY - h;
  ctx.fillStyle = '#926743';
  roundRect(ctx, x - w / 2, topY, w, h, 3);
  ctx.fill();
  ctx.strokeStyle = '#614127';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Vinyl sleeves inside lower shelf
  ctx.fillStyle = '#5A3D28';
  ctx.fillRect(x - w / 2 + 5, topY + 12, w - 10, 26);
  const sleeveColors = ['#D96B43', '#629894', '#E6B95E', '#C97B84', '#6E8EAD', '#82A67D'];
  for (let i = 0; i < sleeveColors.length; i++) {
    ctx.fillStyle = sleeveColors[i];
    ctx.fillRect(x - w / 2 + 7 + i * 5.6, topY + 15, 4.2, 22);
  }

  // Vintage Gramophone wooden base + spinning vinyl disc
  ctx.fillStyle = '#734828';
  roundRect(ctx, x - 14, topY - 10, 28, 10, 2);
  ctx.fill();
  ctx.fillStyle = '#2B2928';
  ctx.beginPath();
  ctx.ellipse(x - 2, topY - 11, 10, 2.8, 0, 0, Math.PI * 2);
  ctx.fill();
  // Brass horn!
  const hornBounce = isPlaying ? Math.sin(time * 7) * 0.05 : 0;
  ctx.save();
  ctx.translate(x + 8, topY - 11);
  ctx.rotate(hornBounce);
  ctx.strokeStyle = '#D6A64B';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(4, -12, -4, -17);
  ctx.stroke();
  ctx.fillStyle = '#E5B95E';
  ctx.beginPath();
  ctx.moveTo(-3, -15);
  ctx.lineTo(-14, -27);
  ctx.lineTo(-16, -13);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#B08432';
  ctx.lineWidth = 1.1;
  ctx.stroke();
  ctx.restore();

  // Floating animated musical notes when gramophone is playing!
  if (isPlaying) {
    ctx.font = '700 13px sans-serif';
    ctx.textAlign = 'center';
    for (let i = 0; i < 2; i++) {
      const prog = ((time * 0.55 + i * 0.5) % 1);
      const nx = x - 14 - prog * 18 + Math.sin(time * 3 + i * 2) * 5;
      const ny = topY - 28 - prog * 34;
      const alpha = Math.sin(prog * Math.PI) * 0.9;
      ctx.fillStyle = i === 0
        ? `rgba(74, 124, 130, ${alpha.toFixed(2)})`
        : `rgba(217, 107, 67, ${alpha.toFixed(2)})`;
      ctx.fillText(i === 0 ? '♪' : '♫', nx, ny);
    }
  }

  ctx.restore();
}

function drawNeighborSofaAndPlant(
  ctx: CanvasRenderingContext2D,
  x: number,
  floorY: number
): void {
  ctx.save();
  // Cozy warm-mustard sofa
  const w = 78;
  const h = 48;
  const sx = x - w / 2;
  const sy = floorY - h;
  ctx.fillStyle = '#5D3E26';
  ctx.fillRect(sx + 6, floorY - 7, 4.5, 7);
  ctx.fillRect(sx + w - 10.5, floorY - 7, 4.5, 7);

  ctx.fillStyle = '#D49A4B';
  roundRect(ctx, sx + 4, sy, w - 8, h - 13, 9);
  ctx.fill();
  ctx.fillStyle = '#E2AE60';
  roundRect(ctx, sx + 8, sy + 18, (w - 18) / 2, 16, 4.5);
  ctx.fill();
  roundRect(ctx, sx + 10 + (w - 18) / 2, sy + 18, (w - 18) / 2, 16, 4.5);
  ctx.fill();
  // Accent teal & cream pillows
  ctx.fillStyle = '#5B8F8E';
  roundRect(ctx, sx + 11, sy + 7, 14, 12, 3.5);
  ctx.fill();
  ctx.fillStyle = '#FAF2E4';
  roundRect(ctx, sx + w - 25, sy + 8, 13, 11, 3.5);
  ctx.fill();
  ctx.fillStyle = '#B88039';
  roundRect(ctx, sx, sy + 12, 10, h - 18, 4.5);
  ctx.fill();
  roundRect(ctx, sx + w - 10, sy + 12, 10, h - 18, 4.5);
  ctx.fill();
  roundRect(ctx, sx + 4, floorY - 14, w - 8, 9, 3);
  ctx.fill();

  // Tall potted plant tucked right of the sofa
  const px = sx + w + 14;
  ctx.fillStyle = '#C86D4A';
  ctx.beginPath();
  ctx.moveTo(px - 8, floorY - 18);
  ctx.lineTo(px + 8, floorY - 18);
  ctx.lineTo(px + 6, floorY);
  ctx.lineTo(px - 6, floorY);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#53865D';
  ctx.beginPath();
  ctx.ellipse(px - 6, floorY - 28, 7, 11, -0.4, 0, Math.PI * 2);
  ctx.ellipse(px + 6, floorY - 27, 7, 10, 0.4, 0, Math.PI * 2);
  ctx.ellipse(px, floorY - 34, 6.5, 12, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Renders the side garden doorway on our main house's right 1F wall, the Shared Neighbor Garden Lane
 * (picket fence, roses, stepping stones, mailbox, orange tabby cat), and Neighbor's Cozy Cutaway Cottage!
 */
export function drawNeighborWorldAndCottage(
  ctx: CanvasRenderingContext2D,
  house: HouseInteractiveState,
  time: number,
  isNight: boolean
): void {
  const groundY = FLOORS[1].floorY;
  const { leftX, rightX, topY, baseY, wallThickness, roofApexX, roofApexY, eaveLeftX, eaveRightX } =
    NEIGHBOR_HOUSE;

  ctx.save();

  // === 1. SIDE GARDEN DOORWAY ON OUR MAIN HOUSE RIGHT 1F WALL (x = 2168) ===
  ctx.fillStyle = isNight ? '#5C402C' : '#7D553A';
  roundRect(ctx, HOUSE_BODY.rightX - 14, groundY - 96, 18, 96, 4);
  ctx.fill();
  // Warm open side garden passage leading right into Neighbor's Garden Lane
  ctx.fillStyle = isNight ? '#2B3E44' : '#DCEBE8';
  roundRect(ctx, HOUSE_BODY.rightX - 10, groundY - 90, 12, 90, 3);
  ctx.fill();
  // Little side porch roof overhang
  ctx.fillStyle = isNight ? '#753B2E' : '#B8543B';
  ctx.beginPath();
  ctx.moveTo(HOUSE_BODY.rightX - 2, groundY - 108);
  ctx.lineTo(HOUSE_BODY.rightX + 34, groundY - 96);
  ctx.lineTo(HOUSE_BODY.rightX + 34, groundY - 90);
  ctx.lineTo(HOUSE_BODY.rightX - 2, groundY - 101);
  ctx.closePath();
  ctx.fill();

  // === 2. SHARED NEIGHBOR GARDEN LANE (x = 2168..2456) ===
  const fenceColor = isNight ? '#5C544B' : '#EFE7D8';
  const fenceStroke = isNight ? '#3D3731' : '#CBBCA6';
  ctx.fillStyle = fenceColor;
  ctx.strokeStyle = fenceStroke;
  ctx.lineWidth = 1.2;
  ctx.fillRect(2182, groundY - 36, 260, 5);
  ctx.fillRect(2182, groundY - 17, 260, 5);
  ctx.beginPath();
  for (let fx = 2186; fx <= 2430; fx += 20) {
    ctx.moveTo(fx, groundY);
    ctx.lineTo(fx, groundY - 42);
    ctx.lineTo(fx + 5, groundY - 48);
    ctx.lineTo(fx + 10, groundY - 42);
    ctx.lineTo(fx + 10, groundY);
    ctx.closePath();
  }
  ctx.fill();
  ctx.stroke();

  // Stepping stone path linking our side door straight to Neighbor's porch
  ctx.fillStyle = isNight ? '#4C565E' : '#DDD3C2';
  for (const sx of [2198, 2246, 2302, 2354, 2410, 2466]) {
    ctx.beginPath();
    ctx.ellipse(sx, groundY + 7, 16, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Hydrangea bushes along the garden lane
  drawHydrangeaBush(ctx, 2222, groundY, isNight, '#E78FA0');
  drawHydrangeaBush(ctx, 2330, groundY, isNight, '#8EBBE0');

  // Outdoor plaque for Neighbor's Garden Lane
  drawPlaque(ctx, 2318, groundY - 150, '邻里小院', 68, isNight, 'green');

  // Red Neighbor Mailbox (interactive!) & Orange Tabby Cat 「橘宝」 (interactive!)
  drawNeighborMailbox(ctx, 2274, groundY, house.mailboxOpen, isNight);
  drawNeighborCat(ctx, 2384, groundY, time, house.catHappyTimer, isNight);

  // === 3. NEIGHBOR'S COZY CUTAWAY COTTAGE (x = 2456..2968) ===
  // Foundation shadow & stone plinth
  ctx.fillStyle = isNight ? 'rgba(8, 12, 18, 0.42)' : 'rgba(56, 74, 58, 0.16)';
  ctx.beginPath();
  ctx.ellipse((leftX + rightX) / 2, baseY + 12, (rightX - leftX) / 2 + 24, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = isNight ? '#494542' : '#8E8277';
  roundRect(ctx, leftX - 8, baseY, rightX - leftX + 16, 16, 4);
  ctx.fill();
  ctx.strokeStyle = isNight ? '#312E2C' : '#6A6056';
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Cute mini brick chimney rising from right roof slope
  const chX = 2852;
  ctx.fillStyle = isNight ? '#6E453B' : '#A95C47';
  roundRect(ctx, chX - 14, roofApexY + 46, 28, 66, 2);
  ctx.fill();
  ctx.fillStyle = isNight ? '#574E47' : '#7E6E61';
  roundRect(ctx, chX - 18, roofApexY + 41, 36, 8, 2);
  ctx.fill();

  // Exterior wall box
  ctx.fillStyle = isNight ? '#4B5B5E' : '#6C8485';
  ctx.fillRect(leftX, topY, rightX - leftX, baseY - topY);

  // Interior cutaway backdrop
  const innerL = leftX + wallThickness;
  const innerR = rightX - wallThickness;
  const innerTop = topY + wallThickness;
  const innerW = innerR - innerL;
  const innerH = baseY - innerTop;

  ctx.fillStyle = '#F7F1E5';
  ctx.fillRect(innerL, innerTop, innerW, innerH);
  // Soft sage botanical wainscoting
  ctx.fillStyle = 'rgba(110, 162, 158, 0.15)';
  ctx.fillRect(innerL, baseY - 52, innerW, 52);
  ctx.fillStyle = 'rgba(92, 140, 136, 0.25)';
  ctx.fillRect(innerL, baseY - 54, innerW, 3);
  // Warm hardwood floorboards
  ctx.fillStyle = isNight ? '#7B6048' : '#B28C65';
  ctx.fillRect(innerL, baseY - 8, innerW, 8);

  // Welcoming porch awning & hanging warm lantern on left side of Neighbor's Cottage
  ctx.fillStyle = isNight ? '#355A60' : '#4A7C82';
  ctx.beginPath();
  ctx.moveTo(leftX + 4, baseY - 122);
  ctx.lineTo(leftX - 38, baseY - 108);
  ctx.lineTo(leftX - 38, baseY - 101);
  ctx.lineTo(leftX + 4, baseY - 114);
  ctx.closePath();
  ctx.fill();
  // Warm porch lantern
  ctx.strokeStyle = '#4B3A2C';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(leftX - 20, baseY - 105);
  ctx.lineTo(leftX - 20, baseY - 94);
  ctx.stroke();
  ctx.fillStyle = isNight ? '#FFE599' : '#F4C96B';
  roundRect(ctx, leftX - 25, baseY - 94, 10, 12, 3);
  ctx.fill();

  // Open cutaway entrance doorway on the left wall of Neighbor's Cottage!
  ctx.fillStyle = isNight ? '#5B402D' : '#855A3C';
  roundRect(ctx, leftX - 2, baseY - 102, 54, 102, 14);
  ctx.fill();
  ctx.fillStyle = isNight ? '#2C4249' : '#DFEFEF';
  roundRect(ctx, leftX + 4, baseY - 96, 42, 96, 11);
  ctx.fill();
  // Open teal wooden door leaf swung inward slightly
  ctx.fillStyle = '#53868A';
  ctx.fillRect(leftX + 42, baseY - 94, 7, 94);
  ctx.fillStyle = '#F2C14E';
  ctx.beginPath();
  ctx.arc(leftX + 46, baseY - 48, 2.2, 0, Math.PI * 2);
  ctx.fill();
  // Cozy welcome mat
  ctx.fillStyle = '#C96A4B';
  roundRect(ctx, leftX + 8, baseY - 4, 34, 4, 2);
  ctx.fill();

  // Sunny wide bay window above the neighbor's sofa (x = 2844..2916)
  const winX = 2848;
  const winY = baseY - 126;
  const winW = 64;
  const winH = 44;
  ctx.fillStyle = isNight ? '#24354F' : '#C9E5EC';
  roundRect(ctx, winX, winY, winW, winH, 4);
  ctx.fill();
  if (!isNight) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.beginPath();
    ctx.arc(winX + 18, winY + 14, 7, 0, Math.PI * 2);
    ctx.arc(winX + 27, winY + 13, 5.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#FCE6A4';
    ctx.beginPath();
    ctx.arc(winX + 48, winY + 12, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#7A593E';
  ctx.lineWidth = 2.4;
  roundRect(ctx, winX, winY, winW, winH, 4);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(winX + winW / 2, winY);
  ctx.lineTo(winX + winW / 2, winY + winH);
  ctx.moveTo(winX, winY + winH / 2);
  ctx.lineTo(winX + winW, winY + winH / 2);
  ctx.stroke();

  // Framed botanical wall art between doorway and tea table
  ctx.fillStyle = '#7F593A';
  roundRect(ctx, 2536, baseY - 118, 36, 28, 2);
  ctx.fill();
  ctx.fillStyle = '#FBF6EC';
  ctx.fillRect(2540, baseY - 114, 28, 20);
  ctx.fillStyle = '#5E9287';
  ctx.beginPath();
  ctx.arc(2554, baseY - 104, 6.5, 0, Math.PI * 2);
  ctx.fill();

  // Interior furniture: Afternoon Tea Table + Gramophone Shelf + Window Sofa & Plant
  drawNeighborTeaTable(ctx, 2636, baseY, house.neighborCakeCount, time, isNight);
  drawGramophoneAndShelf(ctx, 2776, baseY, house.gramophoneOn, time);
  drawNeighborSofaAndPlant(ctx, 2886, baseY);

  // Clean interior plaque (clear of pendant cord at 2636 and bay window at 2848!)
  drawPlaque(ctx, 2554, baseY - 156, '邻居家 · 茶室', 84, isNight, 'teal');

  // Night warm lighting overlay inside Neighbor's Cottage
  if (isNight) {
    ctx.save();
    ctx.fillStyle = 'rgba(20, 28, 46, 0.28)';
    ctx.fillRect(innerL, innerTop, innerW, innerH);
    const g = ctx.createRadialGradient(2636, baseY - 102, 8, 2636, baseY - 102, 180);
    g.addColorStop(0, 'rgba(255, 218, 138, 0.28)');
    g.addColorStop(1, 'rgba(255, 200, 120, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(2636, baseY - 102, 180, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Charming Sage-Teal Pitched Triangular Roof sitting atop Neighbor's Cottage!
  ctx.beginPath();
  ctx.moveTo(roofApexX, roofApexY);
  ctx.lineTo(eaveRightX, topY + 10);
  ctx.lineTo(eaveLeftX, topY + 10);
  ctx.closePath();
  ctx.fillStyle = isNight ? '#31545A' : '#4A7C82';
  ctx.fill();

  // Cozy cream gable triangle inset on the roof front + circular attic window
  ctx.beginPath();
  ctx.moveTo(roofApexX, roofApexY + 26);
  ctx.lineTo(rightX - 18, topY + 2);
  ctx.lineTo(leftX + 18, topY + 2);
  ctx.closePath();
  ctx.fillStyle = isNight ? '#5C544B' : '#EFE7D8';
  ctx.fill();
  // Horizontal siding lines on gable
  ctx.strokeStyle = isNight ? 'rgba(255,255,255,0.08)' : 'rgba(122, 92, 66, 0.14)';
  ctx.lineWidth = 1;
  for (let gy = roofApexY + 50; gy < topY; gy += 16) {
    const t = (gy - (roofApexY + 26)) / (topY + 2 - (roofApexY + 26));
    const halfW = t * ((rightX - leftX) / 2 - 20);
    ctx.beginPath();
    ctx.moveTo(roofApexX - halfW, gy);
    ctx.lineTo(roofApexX + halfW, gy);
    ctx.stroke();
  }

  // Round attic window in Neighbor's gable
  const awY = 454;
  ctx.fillStyle = isNight ? '#F8DE94' : '#C6E2E8';
  ctx.beginPath();
  ctx.arc(roofApexX, awY, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = isNight ? '#3B5E63' : '#4A7C82';
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(roofApexX - 22, awY);
  ctx.lineTo(roofApexX + 22, awY);
  ctx.moveTo(roofApexX, awY - 22);
  ctx.lineTo(roofApexX, awY + 22);
  ctx.stroke();

  // Teal roof eaves trim & ridge cap
  ctx.strokeStyle = isNight ? '#243F44' : '#356065';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(eaveLeftX, topY + 10);
  ctx.lineTo(roofApexX, roofApexY);
  ctx.lineTo(eaveRightX, topY + 10);
  ctx.stroke();
  ctx.strokeStyle = isNight ? '#446F75' : '#659AA0';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(eaveLeftX + 6, topY + 6);
  ctx.lineTo(roofApexX, roofApexY + 2);
  ctx.lineTo(eaveRightX - 6, topY + 6);
  ctx.stroke();

  // Small wooden sign on roof gable: "邻居小晴家"
  drawPlaque(ctx, roofApexX, 504, '邻居小晴家', 74, isNight, 'teal');

  // === 3b. SIDE GARDEN PASSAGE OUT OF XIAOQING'S COTTAGE -> XIAOYU'S IDENTICAL 3-STORY HOUSE (x = 2968..3108) ===
  ctx.fillStyle = isNight ? '#5C402C' : '#7D553A';
  roundRect(ctx, rightX - 14, groundY - 96, 18, 96, 4);
  ctx.fill();
  ctx.fillStyle = isNight ? '#2B3E44' : '#DCEBE8';
  roundRect(ctx, rightX - 10, groundY - 90, 12, 90, 3);
  ctx.fill();
  ctx.fillStyle = isNight ? '#355A60' : '#4A7C82';
  ctx.beginPath();
  ctx.moveTo(rightX - 2, groundY - 108);
  ctx.lineTo(rightX + 30, groundY - 96);
  ctx.lineTo(rightX + 30, groundY - 90);
  ctx.lineTo(rightX - 2, groundY - 101);
  ctx.closePath();
  ctx.fill();

  // Garden stepping stones & blooming hydrangea linking 小晴家 to 小宇家's front porch
  ctx.fillStyle = isNight ? '#4C565E' : '#DDD3C2';
  for (const sx of [2996, 3042, 3088]) {
    ctx.beginPath();
    ctx.ellipse(sx, groundY + 7, 16, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  drawHydrangeaBush(ctx, 3004, groundY, isNight, '#F2C14E');

  // === 4. FAR-RIGHT ORCHARD TREE FRAMING THE WORLD (right of Xiaoyu's Twin House!) ===
  drawRightSideTree(ctx, TWIN_HOUSE_BODY.rightX + 70, groundY, isNight);
  drawHydrangeaBush(ctx, TWIN_HOUSE_BODY.rightX + 36, groundY, isNight, '#8EBBE0');

  ctx.restore();
}

/**
 * Renders the living, animated Neighbor Xiaoqing (邻居小晴) with sage cardigan, mustard skirt,
 * chestnut bun with golden daisy hairpin, expressive waving animation, and warm speech bubbles!
 */
export function drawNeighborCharacter(
  ctx: CanvasRenderingContext2D,
  neighbor: NeighborState,
  time: number,
  isNight: boolean,
  hideEmote = false,
  liftEmote = false
): void {
  const isWalking = neighbor.pose === 'walk';
  const isWaving = neighbor.pose === 'wave' || neighbor.waveTimer > 0;
  const isHappy = neighbor.pose === 'happy' || neighbor.happyTimer > 0;

  const bob = isWalking
    ? Math.abs(Math.sin(neighbor.walkCycle)) * -3.5
    : isHappy
    ? Math.abs(Math.sin(time * 9)) * -5
    : Math.sin(time * 2.1 + 1.2) * 1.1;

  const walkSwing = isWalking ? Math.sin(neighbor.walkCycle) * 0.55 : 0;

  ctx.save();
  ctx.translate(neighbor.x, neighbor.y);

  // Ground contact shadow
  ctx.fillStyle = 'rgba(40, 32, 24, 0.22)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 14, 4.2, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.translate(0, bob);

  const isXiaoyu = neighbor.id === 'xiaoyu';

  if (isXiaoyu) {
    // === NEIGHBOR XIAOYU (邻居小宇): Sky-blue pullover hoodie, khaki pants & dark-navy fluffy hair ===
    const legY = -14;
    ctx.save();
    ctx.translate(-4.5, legY);
    ctx.rotate(walkSwing * 0.52);
    ctx.fillStyle = '#C5A477';
    roundRect(ctx, -3, 0, 6, 11, 2);
    ctx.fill();
    ctx.fillStyle = '#3B526B';
    roundRect(ctx, -3.5, 9, 8, 5, 2.2);
    ctx.fill();
    ctx.fillStyle = '#FAF7F0';
    ctx.fillRect(-3.5, 12.5, 8, 1.5);
    ctx.restore();

    ctx.save();
    ctx.translate(4.5, legY);
    ctx.rotate(-walkSwing * 0.52);
    ctx.fillStyle = '#B7966B';
    roundRect(ctx, -3, 0, 6, 11, 2);
    ctx.fill();
    ctx.fillStyle = '#3B526B';
    roundRect(ctx, -3.5, 9, 8, 5, 2.2);
    ctx.fill();
    ctx.fillStyle = '#FAF7F0';
    ctx.fillRect(-3.5, 12.5, 8, 1.5);
    ctx.restore();

    // Sky-blue hoodie torso + kangaroo pocket + cream drawstrings
    ctx.fillStyle = '#4E82A8';
    roundRect(ctx, -10.5, -35, 21, 22, 6);
    ctx.fill();
    ctx.fillStyle = '#3F6F94';
    roundRect(ctx, -6.5, -23, 13, 8, 3);
    ctx.fill();
    ctx.strokeStyle = '#FFF9EE';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-2.5, -34);
    ctx.lineTo(-2.5, -26);
    ctx.moveTo(2.5, -34);
    ctx.lineTo(2.5, -26);
    ctx.stroke();

    const leftArmAngle = isWaving && neighbor.facing < 0
      ? 2.4 + Math.sin(time * 13) * 0.35
      : isWalking
      ? -walkSwing * 0.45
      : 0.08;
    const rightArmAngle = isWaving && neighbor.facing > 0
      ? -2.4 - Math.sin(time * 13) * 0.35
      : isWalking
      ? walkSwing * 0.45
      : -0.08;

    ctx.save();
    ctx.translate(-10.5, -32);
    ctx.rotate(leftArmAngle);
    ctx.fillStyle = '#44759A';
    roundRect(ctx, -2.5, 0, 5, 12.5, 2.5);
    ctx.fill();
    ctx.fillStyle = '#F7D8BC';
    ctx.beginPath();
    ctx.arc(0, 13.5, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.translate(10.5, -32);
    ctx.rotate(rightArmAngle);
    ctx.fillStyle = '#5B8FB5';
    roundRect(ctx, -2.5, 0, 5, 12.5, 2.5);
    ctx.fill();
    ctx.fillStyle = '#F7D8BC';
    ctx.beginPath();
    ctx.arc(0, 13.5, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Head & Fluffy Dark-Navy Short Hair
    const headY = -46;
    ctx.fillStyle = '#F8DAC0';
    ctx.beginPath();
    ctx.arc(0, headY, 11.6, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#2F3B4D';
    ctx.beginPath();
    ctx.arc(0, headY - 2.5, 12.3, Math.PI * 0.9, Math.PI * 2.1);
    ctx.fill();
    // Playful hair tuft
    ctx.beginPath();
    ctx.ellipse(neighbor.facing * -3, headY - 13.5, 5.5, 3.2, -0.25 * neighbor.facing, 0, Math.PI * 2);
    ctx.fill();

    const eyeOffsetX = neighbor.facing * 2.8;
    const isBlinking = Math.sin(time * 1.4 + 0.7) > 0.985;
    if (isBlinking || isHappy || isWaving) {
      ctx.strokeStyle = '#2A2320';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(eyeOffsetX - 3, headY - 0.5, 2, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(eyeOffsetX + 3, headY - 0.5, 2, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#2A2320';
      ctx.beginPath();
      ctx.arc(eyeOffsetX - 3, headY - 1, 1.7, 0, Math.PI * 2);
      ctx.arc(eyeOffsetX + 3, headY - 1, 1.7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(235, 132, 124, 0.42)';
    ctx.beginPath();
    ctx.arc(eyeOffsetX - 5.5, headY + 2.5, 2.1, 0, Math.PI * 2);
    ctx.arc(eyeOffsetX + 5.5, headY + 2.5, 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6B4230';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(eyeOffsetX, headY + 2, 2.8, 0.15, Math.PI - 0.15);
    ctx.stroke();

    // Name badge below feet
    ctx.save();
    ctx.translate(0, -bob);
    const tagText = neighbor.followingPlayer ? '邻居小宇 · 同行中' : '邻居小宇';
    ctx.font = '600 10.5px "Noto Sans SC", sans-serif';
    const tagW = ctx.measureText(tagText).width + 12;
    ctx.fillStyle = isNight ? 'rgba(30, 44, 58, 0.9)' : 'rgba(244, 250, 255, 0.94)';
    roundRect(ctx, -tagW / 2, 6, tagW, 17, 8);
    ctx.fill();
    ctx.strokeStyle = isNight ? 'rgba(130, 182, 224, 0.45)' : 'rgba(78, 130, 168, 0.46)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = isNight ? '#D9ECFA' : '#2E5A7B';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tagText, 0, 14.8);
    ctx.restore();

    if (!hideEmote && neighbor.emoteText && neighbor.emoteTimer > 0) {
      const fade = Math.min(1, neighbor.emoteTimer * 2.2);
      ctx.save();
      ctx.globalAlpha = fade;
      ctx.font = '500 12px "Noto Sans SC", sans-serif';
      const textW = ctx.measureText(neighbor.emoteText).width + 18;
      const bx = -textW / 2;
      const by = headY - (liftEmote ? 70 : 40);
      ctx.fillStyle = 'rgba(244, 250, 255, 0.96)';
      roundRect(ctx, bx, by, textW, 24, 10);
      ctx.fill();
      ctx.strokeStyle = 'rgba(78, 130, 168, 0.42)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-4, by + 24);
      ctx.lineTo(0, by + 29);
      ctx.lineTo(4, by + 24);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#244158';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(neighbor.emoteText, 0, by + 12.5);
      ctx.restore();
    }

    ctx.restore();
    return;
  }

  // === NEIGHBOR XIAOQING (邻居小晴): Sage cardigan, mustard skirt & daisy bun ===
  // Legs & cute brown shoes
  const legY = -12;
  ctx.save();
  ctx.translate(-4.5, legY);
  ctx.rotate(walkSwing * 0.55);
  ctx.fillStyle = '#F7D8BC';
  roundRect(ctx, -2.5, 0, 5, 8, 2);
  ctx.fill();
  ctx.fillStyle = '#6D452B';
  roundRect(ctx, -3.5, 7, 7.5, 5, 2.5);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(4.5, legY);
  ctx.rotate(-walkSwing * 0.55);
  ctx.fillStyle = '#F7D8BC';
  roundRect(ctx, -2.5, 0, 5, 8, 2);
  ctx.fill();
  ctx.fillStyle = '#6D452B';
  roundRect(ctx, -3.5, 7, 7.5, 5, 2.5);
  ctx.fill();
  ctx.restore();

  // Warm mustard pleated skirt
  ctx.fillStyle = '#E0A84B';
  ctx.beginPath();
  ctx.moveTo(-9, -22);
  ctx.lineTo(9, -22);
  ctx.lineTo(13, -10);
  ctx.lineTo(-13, -10);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#B8822E';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-4, -21);
  ctx.lineTo(-5, -10);
  ctx.moveTo(4, -21);
  ctx.lineTo(5, -10);
  ctx.stroke();

  // Sage-green knitted cardigan torso + cream blouse collar
  ctx.fillStyle = '#5D9287';
  roundRect(ctx, -10, -35, 20, 15, 5);
  ctx.fill();
  // Cream V-neck blouse + tiny wooden buttons
  ctx.fillStyle = '#FFF9EE';
  ctx.beginPath();
  ctx.moveTo(-4.5, -35);
  ctx.lineTo(4.5, -35);
  ctx.lineTo(0, -27);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#E6C27A';
  ctx.beginPath();
  ctx.arc(0, -25.5, 1.3, 0, Math.PI * 2);
  ctx.arc(0, -22.5, 1.3, 0, Math.PI * 2);
  ctx.fill();

  // Arms (raises arm & waves cheerfully when greeting!)
  const leftArmAngle = isWaving && neighbor.facing < 0
    ? 2.4 + Math.sin(time * 13) * 0.35
    : isWalking
    ? -walkSwing * 0.45
    : 0.08;
  const rightArmAngle = isWaving && neighbor.facing > 0
    ? -2.4 - Math.sin(time * 13) * 0.35
    : isWalking
    ? walkSwing * 0.45
    : -0.08;

  ctx.save();
  ctx.translate(-10, -32);
  ctx.rotate(leftArmAngle);
  ctx.fillStyle = '#4F8278';
  roundRect(ctx, -2.5, 0, 5, 12.5, 2.5);
  ctx.fill();
  ctx.fillStyle = '#F7D8BC';
  ctx.beginPath();
  ctx.arc(0, 13.5, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(10, -32);
  ctx.rotate(rightArmAngle);
  ctx.fillStyle = '#68A095';
  roundRect(ctx, -2.5, 0, 5, 12.5, 2.5);
  ctx.fill();
  ctx.fillStyle = '#F7D8BC';
  ctx.beginPath();
  ctx.arc(0, 13.5, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Head & Chestnut Bob + Side Bun with Golden Daisy Hairpin!
  const headY = -46;
  // Back hair bob + cute side bun
  ctx.fillStyle = '#6A4430';
  ctx.beginPath();
  ctx.arc(-neighbor.facing * 9, headY - 8, 5.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, headY + 1, 13, Math.PI * 0.78, Math.PI * 2.22);
  ctx.fill();

  // Face
  ctx.fillStyle = '#F8DAC0';
  ctx.beginPath();
  ctx.arc(0, headY, 11.6, 0, Math.PI * 2);
  ctx.fill();

  // Bangs
  ctx.fillStyle = '#6A4430';
  ctx.beginPath();
  ctx.arc(0, headY - 2.5, 12, Math.PI * 0.96, Math.PI * 2.04);
  ctx.fill();
  // Golden daisy hairpin!
  ctx.fillStyle = '#FFFDF5';
  ctx.beginPath();
  ctx.arc(neighbor.facing * -5.5, headY - 8.5, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#F2B830';
  ctx.beginPath();
  ctx.arc(neighbor.facing * -5.5, headY - 8.5, 1.5, 0, Math.PI * 2);
  ctx.fill();

  // Expressive Eyes, Rosy Cheeks & Warm Smile
  const eyeOffsetX = neighbor.facing * 2.8;
  const isBlinking = Math.sin(time * 1.3 + 2.1) > 0.985;
  if (isBlinking || isHappy || isWaving) {
    ctx.strokeStyle = '#3B261B';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(eyeOffsetX - 3, headY - 0.5, 2, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(eyeOffsetX + 3, headY - 0.5, 2, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#3B261B';
    ctx.beginPath();
    ctx.arc(eyeOffsetX - 3, headY - 1, 1.7, 0, Math.PI * 2);
    ctx.arc(eyeOffsetX + 3, headY - 1, 1.7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(235, 132, 124, 0.45)';
  ctx.beginPath();
  ctx.arc(eyeOffsetX - 5.5, headY + 2.5, 2.2, 0, Math.PI * 2);
  ctx.arc(eyeOffsetX + 5.5, headY + 2.5, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#754636';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(eyeOffsetX, headY + 2, 2.7, 0.15, Math.PI - 0.15);
  ctx.stroke();

  // Crisp subtle name badge below feet so the user ALWAYS spots Neighbor Xiaoqing!
  ctx.save();
  ctx.translate(0, -bob); // keep tag anchored cleanly to ground
  const tagText = neighbor.followingPlayer ? '邻居小晴 · 同行中' : '邻居小晴';
  ctx.font = '600 10.5px "Noto Sans SC", sans-serif';
  const tagW = ctx.measureText(tagText).width + 12;
  ctx.fillStyle = isNight ? 'rgba(36, 52, 54, 0.88)' : 'rgba(247, 252, 250, 0.92)';
  roundRect(ctx, -tagW / 2, 6, tagW, 17, 8);
  ctx.fill();
  ctx.strokeStyle = isNight ? 'rgba(130, 192, 186, 0.4)' : 'rgba(74, 124, 130, 0.42)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = isNight ? '#D9F0EC' : '#2D5E62';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(tagText, 0, 14.8);
  ctx.restore();

  // Speech Bubble (suppressed on title screen so overview stays uncluttered)
  if (!hideEmote && neighbor.emoteText && neighbor.emoteTimer > 0) {
    const fade = Math.min(1, neighbor.emoteTimer * 2.2);
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.font = '500 12px "Noto Sans SC", sans-serif';
    const textW = ctx.measureText(neighbor.emoteText).width + 18;
    const bx = -textW / 2;
    const by = headY - (liftEmote ? 70 : 40);
    ctx.fillStyle = 'rgba(245, 252, 250, 0.96)';
    roundRect(ctx, bx, by, textW, 24, 10);
    ctx.fill();
    ctx.strokeStyle = 'rgba(74, 124, 130, 0.36)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-4, by + 24);
    ctx.lineTo(0, by + 29);
    ctx.lineTo(4, by + 24);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#24474A';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(neighbor.emoteText, 0, by + 12.5);
    ctx.restore();
  }

  ctx.restore();
}
