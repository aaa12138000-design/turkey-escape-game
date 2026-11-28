// Gobble Run — everything the player sees, drawn with canvas shapes.
// No images, no fonts from the network: the art is all geometry, and
// the type is the platform's own sans-serif. The render functions take
// the world and draw one frame; they never change the world.
import { CONFIG, TAUNTS } from './config.js';
import { turkeyBox } from './world.js';

const SKY_TOP = '#ff9e4f';
const SKY_MID = '#ffc98a';
const SKY_LOW = '#fff3d6';
const HILL_FAR = '#e8a35c';
const HILL_NEAR = '#c98a4b';
const GRASS = '#7da05c';
const DIRT = '#8a5a2b';
const DIRT_DARK = '#6f4520';
const BARN = '#b3402e';
const BARN_ROOF = '#7e2a1d';
const INK = '#3a2415';
const CREAM = '#fff7e8';
const ORANGE = '#e8701f';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function text(ctx, s, x, y, size, color, align = 'center', weight = 'bold') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, -apple-system, 'Segoe UI', sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

// --- background -------------------------------------------------------

function drawBackground(ctx, world) {
  const { width, height, groundY } = CONFIG;
  const sky = ctx.createLinearGradient(0, 0, 0, groundY);
  sky.addColorStop(0, SKY_TOP);
  sky.addColorStop(0.55, SKY_MID);
  sky.addColorStop(1, SKY_LOW);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, groundY);

  // Sun and drifting clouds.
  ctx.fillStyle = '#fff2b0';
  ellipse(ctx, 830, 72, 34, 34);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const [cx, cy, s] of [[150, 90, 1], [520, 60, 0.7], [760, 140, 0.55]]) {
    const x = ((cx - world.time * 12 * s) % (width + 240) + width + 240) % (width + 240) - 120;
    ellipse(ctx, x, cy, 44 * s, 15 * s);
    ellipse(ctx, x + 30 * s, cy + 5, 30 * s, 12 * s);
    ellipse(ctx, x - 32 * s, cy + 6, 28 * s, 11 * s);
  }

  // Rolling hills, two parallax layers.
  ctx.fillStyle = HILL_FAR;
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  for (let x = 0; x <= width; x += 60) {
    ctx.lineTo(x, groundY - 58 - Math.sin((x + world.hills * 0.5) * 0.006) * 26);
  }
  ctx.lineTo(width, groundY);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = HILL_NEAR;
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  for (let x = 0; x <= width; x += 60) {
    ctx.lineTo(x, groundY - 26 - Math.sin((x + world.hills) * 0.008 + 2) * 16);
  }
  ctx.lineTo(width, groundY);
  ctx.closePath();
  ctx.fill();

  // A red barn, far in the distance.
  const barnX = 700 - ((world.hills * 0.35) % 1400);
  ctx.fillStyle = BARN;
  ctx.fillRect(barnX, groundY - 108, 120, 108);
  ctx.fillStyle = BARN_ROOF;
  ctx.beginPath();
  ctx.moveTo(barnX - 10, groundY - 108);
  ctx.lineTo(barnX + 60, groundY - 150);
  ctx.lineTo(barnX + 130, groundY - 108);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5d1d12';
  ctx.fillRect(barnX + 44, groundY - 62, 32, 62);
  ctx.fillStyle = CREAM;
  ctx.fillRect(barnX + 18, groundY - 92, 20, 20);
  ctx.fillRect(barnX + 82, groundY - 92, 20, 20);

  // Ground: dirt with a grass lip, and a scrolling fence.
  ctx.fillStyle = DIRT;
  ctx.fillRect(0, groundY, width, height - groundY);
  ctx.fillStyle = GRASS;
  ctx.fillRect(0, groundY, width, 10);
  ctx.fillStyle = DIRT_DARK;
  for (let i = 0; i < 26; i++) {
    const x = ((i * 173 + world.fence * 1.4) % (width + 40)) - 20;
    ellipse(ctx, x, groundY + 30 + ((i * 37) % 30), 7, 3);
  }
  ctx.strokeStyle = '#6b4423';
  ctx.lineWidth = 4;
  const fenceOff = world.fence % 90;
  for (let x = -fenceOff; x < width + 90; x += 90) {
    ctx.beginPath();
    ctx.moveTo(x, groundY - 34);
    ctx.lineTo(x, groundY + 2);
    ctx.stroke();
  }
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, groundY - 26);
  ctx.lineTo(width, groundY - 26);
  ctx.moveTo(0, groundY - 12);
  ctx.lineTo(width, groundY - 12);
  ctx.stroke();
}

// --- the turkey -------------------------------------------------------

function drawTurkey(ctx, t, time) {
  const running = Math.sin(t.runPhase) * 4;
  const air = !t.onGround;
  ctx.save();
  ctx.translate(t.x, t.y);
  if (t.invulnerable > 0 && Math.floor(time * 12) % 2 === 0) ctx.globalAlpha = 0.45;

  // Tail feathers: a fan of five.
  const tailColors = ['#c96f2e', '#a63d2a', '#e8a33d', '#8d5a2b', '#d97b2f'];
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i - 2) * 0.36;
    ctx.save();
    ctx.rotate(a);
    ctx.fillStyle = tailColors[i];
    ctx.beginPath();
    ctx.ellipse(-30, -6, 26, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Body and wing.
  ctx.fillStyle = '#8d5a2b';
  ellipse(ctx, 0, -26, 30, 24);
  ctx.fillStyle = '#6f4520';
  ctx.beginPath();
  ctx.ellipse(-6, -24, 18, 12, air ? -0.5 : -0.15, 0, Math.PI * 2);
  ctx.fill();

  // Legs: running when on the ground, tucked in the air.
  ctx.strokeStyle = '#e8701f';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  if (air) {
    ctx.beginPath();
    ctx.moveTo(-8, -6);
    ctx.lineTo(-12, 2);
    ctx.moveTo(8, -6);
    ctx.lineTo(12, 2);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-8, -6);
    ctx.lineTo(-8 + running, 2);
    ctx.moveTo(8, -6);
    ctx.lineTo(8 - running, 2);
    ctx.stroke();
  }

  // Head, beak, wattle, eye.
  ctx.fillStyle = '#a8642f';
  ellipse(ctx, 24, -48, 13, 12);
  ctx.fillStyle = '#e8701f';
  ctx.beginPath();
  ctx.moveTo(34, -50);
  ctx.lineTo(46, -46);
  ctx.lineTo(34, -43);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#c0392b';
  ctx.beginPath();
  ctx.ellipse(30, -38, 4, 7, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ellipse(ctx, 27, -52, 3.4, 3.4);
  ctx.fillStyle = '#1d1d1d';
  ellipse(ctx, 28, -52, 1.8, 1.8);
  ctx.restore();
}

// --- the farmer -------------------------------------------------------

function drawFarmer(ctx, world) {
  const gap = world.farmerGap;
  const x = CONFIG.turkeyX - gap;
  if (x < -70) return; // off screen to the left, still a threat
  const y = CONFIG.groundY;
  const step = Math.sin(world.farmerPhase) * 5;
  ctx.save();
  ctx.translate(x, y);
  // Legs and overalls.
  ctx.strokeStyle = '#2c2c34';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, -34);
  ctx.lineTo(-4 + step, 0);
  ctx.moveTo(6, -34);
  ctx.lineTo(6 - step, 0);
  ctx.stroke();
  ctx.fillStyle = '#3a5a8c';
  roundRect(ctx, -12, -58, 26, 30, 5);
  ctx.fill();
  // Red shirt and arms pumping.
  ctx.fillStyle = '#b3402e';
  roundRect(ctx, -14, -78, 30, 24, 6);
  ctx.fill();
  ctx.strokeStyle = '#b3402e';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(12, -72);
  ctx.lineTo(24, -58 + step);
  ctx.moveTo(-12, -72);
  ctx.lineTo(-22, -58 - step);
  ctx.stroke();
  // Head and straw hat.
  ctx.fillStyle = '#e8b98a';
  ellipse(ctx, 2, -88, 11, 11);
  ctx.fillStyle = '#e8c96a';
  ellipse(ctx, 2, -96, 20, 5);
  ctx.fillStyle = '#d9b45a';
  roundRect(ctx, -7, -106, 18, 10, 4);
  ctx.fill();
  // A butterfly net, held high.
  ctx.strokeStyle = '#7a5a2e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(20, -66);
  ctx.lineTo(38, -96);
  ctx.stroke();
  ctx.strokeStyle = '#c9c9c9';
  ctx.beginPath();
  ctx.ellipse(44, -100, 12, 9, 0.5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

// --- obstacles and pickups --------------------------------------------

function drawObstacle(ctx, o) {
  ctx.save();
  ctx.translate(o.x, o.y);
  if (o.kind === 'oven') {
    ctx.fillStyle = '#5a5f6a';
    roundRect(ctx, -36, -80, 72, 80, 6);
    ctx.fill();
    ctx.fillStyle = '#2e3238';
    roundRect(ctx, -26, -58, 52, 40, 4);
    ctx.fill();
    ctx.fillStyle = '#ff9e4f';
    ctx.fillRect(-26, -58, 52, 6);
    ctx.fillStyle = '#7a7f8a';
    ctx.fillRect(-8, -34, 16, 4);
    ctx.fillStyle = '#4a4f5a';
    ctx.fillRect(22, -96, 10, 18);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ellipse(ctx, 27, -104, 8, 4);
    ctx.fillStyle = '#c0392b';
    text(ctx, 'HOT', 0, -70, 13, '#ffb35c');
  } else if (o.kind === 'knife') {
    ctx.rotate(o.spin);
    ctx.fillStyle = '#d7dde3';
    ctx.beginPath();
    ctx.moveTo(-28, -6);
    ctx.lineTo(14, -6);
    ctx.lineTo(28, 0);
    ctx.lineTo(14, 6);
    ctx.lineTo(-28, 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#4a3226';
    roundRect(ctx, -28, -6, 12, 12, 3);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillRect(-8, -4, 14, 2);
  } else {
    // Fence.
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(-23, -54, 8, 54);
    ctx.fillRect(15, -54, 8, 54);
    ctx.fillRect(-26, -48, 52, 7);
    ctx.fillRect(-26, -28, 52, 7);
  }
  ctx.restore();
}

function drawPickup(ctx, p, time) {
  const y = p.y + Math.sin(p.bob) * 5;
  ctx.save();
  ctx.translate(p.x, y);
  if (p.kind === 'corn') {
    ctx.fillStyle = '#5d8a3c';
    ctx.beginPath();
    ctx.moveTo(0, 16);
    ctx.lineTo(-12, -6);
    ctx.lineTo(0, -2);
    ctx.lineTo(12, -6);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f2c230';
    roundRect(ctx, -9, -18, 18, 30, 9);
    ctx.fill();
    ctx.fillStyle = '#d9a41f';
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 2; c++) {
        ellipse(ctx, -4 + c * 8, -12 + r * 9, 2.4, 2.4);
      }
    }
  } else {
    ctx.rotate(Math.sin(time * 2 + p.bob) * 0.25);
    ctx.fillStyle = '#f2b705';
    ctx.beginPath();
    ctx.ellipse(0, -2, 9, 16, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c98a04';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.lineTo(6, -16);
    ctx.stroke();
  }
  ctx.restore();
}

// --- HUD and screens ---------------------------------------------------

function drawHearts(ctx, lives, x, y) {
  for (let i = 0; i < CONFIG.lives; i++) {
    const hx = x + i * 26;
    ctx.fillStyle = i < lives ? '#d9382b' : 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.moveTo(hx, y + 8);
    ctx.bezierCurveTo(hx - 11, y - 3, hx - 5, y - 11, hx, y - 4);
    ctx.bezierCurveTo(hx + 5, y - 11, hx + 11, y - 3, hx, y + 8);
    ctx.fill();
  }
}

export function drawHUD(ctx, world, muted) {
  const { width, height } = CONFIG;
  ctx.fillStyle = 'rgba(58,36,21,0.55)';
  roundRect(ctx, 12, 10, width - 24, 44, 10);
  ctx.fill();
  text(ctx, `SCORE ${world.score}`, 28, 32, 20, CREAM, 'left');
  text(ctx, `${Math.floor(world.distance)} m`, width / 2, 32, 20, CREAM);
  drawHearts(ctx, world.lives, width - 118, 26);
  // Farmer gap meter: how close he is.
  const frac = 1 - world.farmerGap / CONFIG.farmerMaxGap;
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, 12, 62, 190, 12, 6);
  ctx.fill();
  ctx.fillStyle = frac > 0.75 ? '#d9382b' : frac > 0.45 ? '#e8701f' : '#7da05c';
  roundRect(ctx, 12, 62, Math.max(10, 190 * frac), 12, 6);
  ctx.fill();
  text(ctx, 'FARMER', 208, 68, 12, CREAM, 'left');
  if (muted) text(ctx, 'MUTED (M)', width - 14, 68, 12, CREAM, 'right');
  // Controls hint, bottom-right over the dark dirt so it stays readable.
  ctx.fillStyle = 'rgba(58,36,21,0.55)';
  roundRect(ctx, width - 176, height - 30, 164, 20, 10);
  ctx.fill();
  text(ctx, 'P pause · M mute', width - 94, height - 19, 11, 'rgba(255,255,255,0.85)');
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(58,36,21,0.78)';
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,247,232,0.5)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 16);
  ctx.stroke();
}

export function drawTitle(ctx, best) {
  const { width, height } = CONFIG;
  panel(ctx, width / 2 - 300, 72, 600, 352);
  text(ctx, 'GOBBLE RUN', width / 2, 122, 54, '#ffb35c');
  text(ctx, 'A turkey escape game', width / 2, 162, 18, CREAM);
  text(ctx, 'The farmer wants you for Thanksgiving dinner.', width / 2, 208, 16, CREAM);
  text(ctx, 'Run 1500 m, dodge the oven and the carving knife,', width / 2, 234, 16, CREAM);
  text(ctx, 'grab the corn — and do not let him catch you.', width / 2, 258, 16, CREAM);
  text(ctx, 'SPACE / ↑ jump · SPACE again to flap · ↓ dive', width / 2, 300, 15, '#ffd9a0');
  text(ctx, '← → speed up or slow down · P pause · M mute', width / 2, 324, 15, '#ffd9a0');
  text(ctx, 'PRESS SPACE OR CLICK TO START', width / 2, 368, 18, '#fff2b0');
  if (best > 0) text(ctx, `Best score: ${best}`, width / 2, 398, 14, CREAM);
  void height;
}

export function drawEnd(ctx, world, won, best, taunt) {
  const { width } = CONFIG;
  panel(ctx, width / 2 - 280, 110, 560, 290);
  text(ctx, won ? 'ESCAPED!' : 'CAUGHT!', width / 2, 162, 52, won ? '#8fce6e' : '#ff6b5e');
  text(
    ctx,
    won
      ? 'You outran the farmer and Thanksgiving is cancelled.'
      : taunt,
    width / 2,
    210,
    16,
    CREAM,
  );
  text(ctx, `Score: ${world.score}   ·   Distance: ${Math.floor(world.distance)} m`, width / 2, 252, 18, CREAM);
  text(ctx, `Best score: ${Math.max(best, world.score)}`, width / 2, 282, 15, '#ffd9a0');
  text(ctx, 'PRESS R OR CLICK TO PLAY AGAIN', width / 2, 330, 17, '#fff2b0');
  text(ctx, 'A turkey escape game · Gobble Run', width / 2, 368, 13, 'rgba(255,247,232,0.6)');
}

export function drawPaused(ctx) {
  const { width, height } = CONFIG;
  ctx.fillStyle = 'rgba(20,12,6,0.45)';
  ctx.fillRect(0, 0, width, height);
  text(ctx, 'PAUSED', width / 2, height / 2 - 10, 44, CREAM);
  text(ctx, 'Press P to keep running', width / 2, height / 2 + 34, 16, CREAM);
}

// --- one frame ---------------------------------------------------------

export function render(ctx, world, view, best, muted, taunt) {
  const { width, height } = CONFIG;
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake * 22, (Math.random() - 0.5) * world.shake * 22);
  }
  drawBackground(ctx, world);
  for (const p of world.pickups) drawPickup(ctx, p, world.time);
  for (const o of world.obstacles) drawObstacle(ctx, o);
  drawFarmer(ctx, world);
  drawTurkey(ctx, world.turkey, world.time);
  if (view === 'playing' || view === 'paused') drawHUD(ctx, world, muted);
  if (view === 'title') drawTitle(ctx, best);
  if (view === 'caught') drawEnd(ctx, world, false, best, taunt);
  if (view === 'escaped') drawEnd(ctx, world, true, best, '');
  if (view === 'paused') drawPaused(ctx);
  ctx.restore();
  void height;
}

export { TAUNTS };
