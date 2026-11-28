// Gobble Run — the game loop and state machine. States: 'title',
// 'playing', 'paused', 'caught', 'escaped'. The loop runs on
// requestAnimationFrame with a clamped delta; a screenshot pose
// (?shot=...) renders one fixed frame instead. The game is also
// exposed as window.__game so a headless driver can start it, press
// keys and read its state.
import { CONFIG, TAUNTS } from './config.js';
import { makeRng, pick } from './random.js';
import { Input } from './input.js';
import { Sound } from './audio.js';
import { makeWorld, resetWorld, updateWorld, initWorldBonus } from './world.js';
import { render } from './render.js';
import { parseShot, poseForShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / CONFIG.width, window.innerHeight / CONFIG.height);
  canvas.width = CONFIG.width;
  canvas.height = CONFIG.height;
  canvas.style.width = `${Math.floor(CONFIG.width * scale)}px`;
  canvas.style.height = `${Math.floor(CONFIG.height * scale)}px`;
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

const input = new Input(canvas);
const sound = new Sound();
input.onFirstGesture = () => sound.unlock();

const rng = makeRng((Date.now() ^ 0x9e3779b9) >>> 0);
let world = makeWorld(rng);
let view = 'title';
let best = 0;
let taunt = TAUNTS[0];
let lastTime = 0;
let statusText = '';

try {
  best = Number(window.localStorage.getItem('gobble-run-best') || '0') || 0;
} catch {
  best = 0;
}

function saveBest() {
  if (world.score > best) {
    best = world.score;
    try {
      window.localStorage.setItem('gobble-run-best', String(best));
    } catch {
      // Storage may be unavailable (private mode); the score still shows.
    }
  }
}

function announce(text) {
  if (text !== statusText) {
    statusText = text;
    if (statusEl) statusEl.textContent = text;
  }
}

function startRun() {
  resetWorld(world, rng);
  initWorldBonus(world);
  view = 'playing';
  announce('Running! Jump with Space, dive with Down.');
}

function endRun(won) {
  view = won ? 'escaped' : 'caught';
  saveBest();
  if (won) {
    sound.escaped();
    announce(`Escaped! Score ${world.score}. Press R to play again.`);
  } else {
    taunt = pick(rng, TAUNTS);
    sound.gameOver();
    announce(`Caught! Score ${world.score}. Press R to play again.`);
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min((now - lastTime) / 1000 || 0, 1 / 30);
  lastTime = now;

  if (input.mutePressed()) {
    const muted = sound.toggleMute();
    announce(muted ? 'Sound muted.' : 'Sound on.');
  }

  if (view === 'title') {
    if (input.startPressed()) startRun();
  } else if (view === 'playing') {
    if (input.pausePressed()) {
      view = 'paused';
      announce('Paused. Press P to keep running.');
    } else {
      const beforeFlap = world.turkey.flaps;
      const beforeAte = world._ate;
      const beforeHit = world._hit;
      const beforeCaught = world._caught;
      const beforeLives = world.lives;
      updateWorld(world, input, dt);
      if (world.turkey.flaps > beforeFlap) sound.flap();
      if (world._ate && world._ate !== beforeAte) sound.pickup();
      if (world._hit && !beforeHit) sound.thud();
      if (world._caught && !beforeCaught) sound.caught();
      if (world.lives < beforeLives && world.lives > 0) {
        announce(`The farmer caught you! ${world.lives} ${world.lives === 1 ? 'life' : 'lives'} left.`);
      }
      world._flapped = false;
      world._ate = null;
      world._hit = false;
      world._caught = false;
      if (world.distance >= CONFIG.escapeDistance) {
        endRun(true);
      } else if (world.lives <= 0) {
        endRun(false);
      }
    }
  } else if (view === 'paused') {
    if (input.pausePressed()) {
      view = 'playing';
      announce('Running!');
    }
  } else if (view === 'caught' || view === 'escaped') {
    if (input.restartPressed()) startRun();
  }

  render(ctx, world, view, best, sound.muted, taunt);
  input.endFrame();
}

// A screenshot pose (?shot=start|play|end&seed=N) renders one fixed
// frame and never starts the loop, so the capture is reproducible.
const shot = parseShot();
if (shot) {
  const posed = poseForShot(shot.shot, shot.seed);
  world = posed.world;
  view = posed.view;
  if (view === 'caught') taunt = pick(makeRng(shot.seed), TAUNTS);
  render(ctx, world, view, 342, false, taunt);
  document.title = `Gobble Run — ${shot.shot}`;
} else {
  requestAnimationFrame(frame);
}

// Headless driving and testing hook.
window.__game = {
  get view() {
    return view;
  },
  get score() {
    return world.score;
  },
  get distance() {
    return world.distance;
  },
  get lives() {
    return world.lives;
  },
  get farmerGap() {
    return world.farmerGap;
  },
  get best() {
    return best;
  },
  start: () => startRun(),
  restart: () => startRun(),
  press(code) {
    input.pressed.add(code);
    input.held.add(code);
  },
  release(code) {
    input.held.delete(code);
  },
  click: () => {
    input.clicked = true;
  },
  world,
};
