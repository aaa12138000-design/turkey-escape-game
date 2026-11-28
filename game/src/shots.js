// Deterministic screenshot poses for Gobble Run. Opening the game
// with ?shot=start, ?shot=play or ?shot=end (and an optional
// &seed=N) puts it in a fixed, reproducible scene and renders one
// frame, so the screenshots are real renders of the game's own code.
// The play pose runs the world forward a fixed number of ticks with a
// scripted jump, so the turkey is mid-air, obstacles and corn are on
// screen, and the HUD already shows a score.
import { makeRng } from './random.js';
import { makeWorld, updateWorld } from './world.js';
import { CONFIG } from './config.js';

// A minimal stand-in for the real Input, so the scripted play pose
// can press jump and dive at fixed times.
function scriptedInput(jumpAt, diveAt) {
  let t = 0;
  return {
    jumpPressed: () => t === jumpAt,
    divePressed: () => t === diveAt,
    slowHeld: () => false,
    fastHeld: () => false,
    endFrame: () => {},
    tick() {
      t += 1;
    },
  };
}

export function parseShot() {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot || !['start', 'play', 'end'].includes(shot)) return null;
  const seed = Number(params.get('seed') || '7');
  return { shot, seed: Number.isFinite(seed) ? seed : 7 };
}

// Build the world for a screenshot pose. Returns the view to render
// ('title', 'playing' or 'caught') and the world to draw.
export function poseForShot(shot, seed) {
  const rng = makeRng(seed);
  const world = makeWorld(rng);
  if (shot === 'start') {
    // A quiet title scene: a few clouds, the barn, no obstacles.
    world.time = 3;
    return { view: 'title', world };
  }
  if (shot === 'end') {
    // A caught scene: the farmer is right on the turkey.
    world.lives = 0;
    world.score = 342;
    world.distance = 317;
    world.farmerGap = 8;
    world.time = 5;
    world.obstacles.push({ kind: 'oven', x: 640, y: CONFIG.groundY, w: 72, h: 80, hit: false, spin: 0 });
    world.pickups.push({ kind: 'corn', x: 780, y: 410, w: 32, h: 36, taken: false, bob: 0.8 });
    return { view: 'caught', world };
  }
  // Play: run the world forward 4.2 seconds (252 ticks at 60 fps)
  // with a jump near the end, so the turkey is mid-air in the frame.
  const input = scriptedInput(228, -1);
  for (let i = 0; i < 252; i++) {
    input.tick();
    updateWorld(world, input, 1 / 60);
    if (world.lives <= 0) break;
  }
  return { view: 'playing', world };
}
