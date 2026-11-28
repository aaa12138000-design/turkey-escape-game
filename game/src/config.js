// Gobble Run — tuning constants. One place for every number the game
// balances on, so the feel can be changed without touching the logic.
export const CONFIG = {
  // Canvas (internal resolution; the page scales it to the window).
  width: 960,
  height: 540,
  groundY: 470,

  // The turkey.
  turkeyX: 190,
  turkeyW: 62,
  turkeyH: 54,
  gravity: 2500,
  jumpSpeed: 800,
  flapSpeed: 660,
  maxFlaps: 2,
  diveSpeed: 1150,

  // The run.
  baseSpeed: 265,
  speedPerMetre: 0.085,
  maxSpeed: 430,
  pxPerMetre: 12,
  escapeDistance: 1500,

  // The farmer.
  farmerStartGap: 150,
  farmerMaxGap: 190,
  farmerCatchGap: 0,
  farmerDrift: 7,
  hitGapLoss: 50,
  cornGapGain: 18,
  featherGapGain: 30,
  catchResetGap: 120,
  stumbleSeconds: 0.6,
  invulnerableSeconds: 1.3,

  // Spawning (seconds between spawns, shrinking as the run gets faster).
  spawnMin: 0.95,
  spawnMax: 1.7,
  spawnShrinkPerMetre: 0.00042,
  obstacleChance: 0.62,
  knifeChance: 0.3,
  fenceChance: 0.22,

  // Scoring.
  cornScore: 10,
  featherScore: 25,

  lives: 3,
};

// A short list of the farmer's taunts, shown on the caught screen.
export const TAUNTS = [
  '“Dinner is served!”',
  '“You can run, but you cannot hide.”',
  '“The oven is already warm.”',
  '“Nice try, bird.”',
];
