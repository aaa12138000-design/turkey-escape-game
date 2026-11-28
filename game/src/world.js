// Gobble Run — the world: the turkey, the farmer, the obstacles and
// the pickups, and how they move, collide and get harder. Rendering
// lives in render.js; this file only knows positions and rules.
import { CONFIG } from './config.js';
import { range } from './random.js';

// What the turkey can be standing on: the ground, or the air.
export function makeWorld(rng) {
  return {
    rng,
    // Run state.
    distance: 0, // metres
    score: 0,
    lives: CONFIG.lives,
    speed: CONFIG.baseSpeed,
    time: 0,
    // The turkey: x is fixed on screen, y is its feet.
    turkey: { x: CONFIG.turkeyX, y: CONFIG.groundY, vy: 0, flaps: 0, onGround: true, stumble: 0, invulnerable: 0, runPhase: 0 },
    // The farmer: how many pixels behind the turkey he is.
    farmerGap: CONFIG.farmerStartGap,
    farmerPhase: 0,
    // Things in the world, all moving left at `speed`.
    obstacles: [], // {kind:'oven'|'knife'|'fence', x, y, w, h, hit, spin}
    pickups: [], // {kind:'corn'|'feather', x, y, w, h, taken, bob}
    spawnTimer: 1.1,
    shake: 0,
    // Scenery offsets for the parallax background.
    hills: 0,
    fence: 0,
    // Event flags the loop reads each frame (cleared by main.js).
    _bonus: 0,
    _flapped: false,
    _ate: null,
    _hit: false,
    _caught: false,
  };
}

export function resetWorld(world, rng) {
  const fresh = makeWorld(rng);
  Object.assign(world, fresh);
}

function obstacleSize(kind) {
  if (kind === 'oven') return { w: 72, h: 80 };
  if (kind === 'knife') return { w: 58, h: 34 };
  return { w: 46, h: 54 }; // fence
}

function spawn(world) {
  const { rng } = world;
  const roll = rng();
  if (roll < CONFIG.obstacleChance) {
    const kindRoll = rng();
    const kind = kindRoll < CONFIG.knifeChance ? 'knife' : kindRoll < CONFIG.knifeChance + CONFIG.fenceChance ? 'fence' : 'oven';
    const size = obstacleSize(kind);
    // Knives hover at jump height; ovens and fences sit on the ground.
    const y = kind === 'knife' ? range(rng, 356, 408) : CONFIG.groundY;
    world.obstacles.push({ kind, x: CONFIG.width + 60, y, w: size.w, h: size.h, hit: false, spin: rng() * Math.PI * 2 });
  } else {
    const kind = rng() < 0.72 ? 'corn' : 'feather';
    const y = kind === 'corn' ? range(rng, 380, 436) : range(rng, 296, 356);
    world.pickups.push({ kind, x: CONFIG.width + 60, y, w: 32, h: 36, taken: false, bob: rng() * Math.PI * 2 });
  }
  const shrink = Math.min(0.45, world.distance * CONFIG.spawnShrinkPerMetre);
  world.spawnTimer = range(rng, CONFIG.spawnMin, CONFIG.spawnMax) * (1 - shrink);
}

// A forgiving overlap test: both boxes shrink a little, so a graze
// is not a hit.
function overlaps(ax, ay, aw, ah, bx, by, bw, bh, shrink) {
  return ax + shrink < bx + bw - shrink && ax + aw - shrink > bx + shrink && ay + shrink < by + bh - shrink && ay + ah - shrink > by + shrink;
}

export function updateWorld(world, input, dt) {
  const t = world.turkey;
  world.time += dt;

  // --- difficulty: the run gets faster the further the turkey gets.
  const target = Math.min(CONFIG.maxSpeed, CONFIG.baseSpeed + world.distance * CONFIG.speedPerMetre);
  let speed = target;
  if (input.slowHeld()) speed *= 0.82;
  if (input.fastHeld()) speed *= 1.12;
  if (t.stumble > 0) {
    speed *= 0.55;
    t.stumble -= dt;
  }
  world.speed = speed;
  world.distance += (speed * dt) / CONFIG.pxPerMetre;
  world.score = Math.floor(world.distance) + world._bonus;
  world.hills += speed * dt * 0.25;
  world.fence += speed * dt * 0.6;

  // --- the turkey: jump, double-flap, dive, gravity.
  if (input.jumpPressed() && t.flaps < CONFIG.maxFlaps) {
    t.vy = t.flaps === 0 ? -CONFIG.jumpSpeed : -CONFIG.flapSpeed;
    t.flaps += 1;
    t.onGround = false;
    world._flapped = true;
  }
  if (input.divePressed() && !t.onGround) t.vy = Math.max(t.vy, CONFIG.diveSpeed);
  t.vy += CONFIG.gravity * dt;
  t.y += t.vy * dt;
  if (t.y >= CONFIG.groundY) {
    t.y = CONFIG.groundY;
    t.vy = 0;
    t.flaps = 0;
    t.onGround = true;
  }
  t.runPhase += (speed * dt) / 26;
  if (t.invulnerable > 0) t.invulnerable -= dt;

  // --- the farmer: he drifts closer when the turkey dawdles, and
  // falls behind when it runs clean. Corn and feathers push him back.
  world.farmerGap += CONFIG.farmerDrift * dt * (world.speed < CONFIG.baseSpeed ? 1.6 : 1);
  world.farmerGap -= (world.speed - CONFIG.baseSpeed) * dt * 0.12;
  world.farmerGap = Math.min(world.farmerGap, CONFIG.farmerMaxGap);
  world.farmerPhase += (speed * dt) / 22;

  // --- spawning.
  world.spawnTimer -= dt;
  if (world.spawnTimer <= 0) spawn(world);

  // --- move everything left, and drop what left the screen.
  for (const o of world.obstacles) {
    o.x -= speed * dt;
    if (o.kind === 'knife') o.spin += dt * 9;
  }
  for (const p of world.pickups) {
    p.x -= speed * dt;
    p.bob += dt * 4;
  }
  world.obstacles = world.obstacles.filter((o) => o.x > -120);
  world.pickups = world.pickups.filter((p) => p.x > -80);

  // --- pickups: corn and feathers.
  const tb = turkeyBox(t);
  for (const p of world.pickups) {
    if (p.taken) continue;
    const py = p.y + Math.sin(p.bob) * 5;
    if (overlaps(tb.x, tb.y, tb.w, tb.h, p.x - p.w / 2, py - p.h / 2, p.w, p.h, 4)) {
      p.taken = true;
      if (p.kind === 'corn') {
        world._bonus += CONFIG.cornScore;
        world.farmerGap = Math.min(CONFIG.farmerMaxGap, world.farmerGap + CONFIG.cornGapGain);
        world._ate = 'corn';
      } else {
        world._bonus += CONFIG.featherScore;
        world.farmerGap = Math.min(CONFIG.farmerMaxGap, world.farmerGap + CONFIG.featherGapGain);
        world._ate = 'feather';
      }
    }
  }
  world.pickups = world.pickups.filter((p) => !p.taken);

  // --- obstacles: a hit stumbles the turkey and lets the farmer close in.
  if (t.invulnerable <= 0) {
    for (const o of world.obstacles) {
      if (o.hit) continue;
      const oy = o.kind === 'knife' ? o.y - o.h / 2 : o.y - o.h;
      if (overlaps(tb.x, tb.y, tb.w, tb.h, o.x - o.w / 2, oy, o.w, o.h, 7)) {
        o.hit = true;
        t.stumble = CONFIG.stumbleSeconds;
        t.invulnerable = CONFIG.invulnerableSeconds;
        world.farmerGap -= CONFIG.hitGapLoss;
        world.shake = 0.35;
        world._hit = true;
        break;
      }
    }
  }
  if (world.shake > 0) world.shake -= dt;

  // --- the farmer catches the turkey.
  if (world.farmerGap <= CONFIG.farmerCatchGap) {
    world.lives -= 1;
    world.farmerGap = CONFIG.catchResetGap;
    t.invulnerable = CONFIG.invulnerableSeconds;
    world._caught = true;
    world.shake = 0.5;
  }

  return world;
}

// The turkey's collision box (feet at y, body above it).
export function turkeyBox(t) {
  return { x: t.x - CONFIG.turkeyW / 2, y: t.y - CONFIG.turkeyH, w: CONFIG.turkeyW, h: CONFIG.turkeyH };
}

// Bonus score from pickups (kept apart from the distance score).
export function bonusOf(world) {
  return world._bonus || 0;
}

export function initWorldBonus(world) {
  world._bonus = 0;
  world._flapped = false;
  world._ate = null;
  world._hit = false;
  world._caught = false;
}
