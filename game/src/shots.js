// Staged screenshot scenes for ?shot=<name>&seed=<n>. Each scene replays the
// real world code with scripted inputs, so every screenshot is a genuine
// render of the game — never a mock. Deterministic: same seed, same frame.
//
// Staging keeps the ship fuelled and repaired between steps (the way a
// demo reel would top up between takes) so a long scripted flight is not
// cut short by a stray asteroid; the game rules themselves are untouched.
import { CFG } from './config.js';
import { createWorld, step } from './world.js';

function scriptedInput(holdE) {
  return {
    held: (...names) => holdE && names.includes('e'),
    wasPressed: () => false,
    mouseClicked: false,
    worldX: 0,
    worldY: 0,
  };
}

// Step the world for up to `seconds`, steering at `target` each step.
// opts: holdE (hold the scan key), stopWhen(world) -> true to stop early,
// stage (top up fuel + hull each step so staging never dies).
function runSteps(world, seconds, target, opts) {
  const dt = 1 / 60;
  const n = Math.round(seconds / dt);
  for (let i = 0; i < n; i++) {
    if (target) world.autopilot = { x: target.x, y: target.y };
    step(world, scriptedInput(!!(opts && opts.holdE)), dt);
    if (opts && opts.stage) {
      world.ship.fuel = CFG.fuelMax;
      world.ship.hull = CFG.hullMax;
    }
    if (world.status !== 'playing') break;
    if (opts && opts.stopWhen && opts.stopWhen(world)) break;
  }
}

function distToShip(world, thing) {
  return Math.hypot(world.ship.x - thing.x, world.ship.y - thing.y);
}

// Fly to a site and scan it, in simulation time.
function flyAndScan(world, site, maxSeconds) {
  runSteps(world, maxSeconds, site, {
    holdE: true,
    stage: true,
    stopWhen: () => site.scanned,
  });
}

export function stageShot(name, seed) {
  const world = createWorld(seed);
  if (name === 'title') {
    // Frame a planet behind the title: park the ship beside Veyra Prime.
    const p = world.planets[0];
    world.ship.x = p.x - 260;
    world.ship.y = p.y + 120;
    world.ship.angle = -0.4;
    return { world, screen: 'title', camera: { x: world.ship.x - CFG.viewW / 2, y: world.ship.y - CFG.viewH / 2 } };
  }
  if (name === 'explore') {
    // Survey three sites across the map so the log and the HUD are full,
    // then close on a fourth planet and stop with it in frame.
    const sites = [...world.planets.slice(0, 2), ...world.sites.slice(0, 1)];
    for (const s of sites) flyAndScan(world, s, 45);
    const next = world.planets[2];
    runSteps(world, 20, next, {
      holdE: false,
      stage: true,
      stopWhen: (w) => distToShip(w, next) < next.r + 260,
    });
    // Frame the planet, not the ship: the cover shows a world worth reaching.
    return {
      world,
      screen: 'playing',
      camera: { x: next.x - CFG.viewW / 2 + 120, y: next.y - CFG.viewH / 2 },
    };
  }
  if (name === 'scan') {
    // One discovery already logged, then a live scan in progress: approach
    // the next planet without scanning, then hold E until the scan starts
    // and freeze the ring at 62%.
    const first = world.planets[0];
    flyAndScan(world, first, 45);
    const target = world.planets[1];
    runSteps(world, 25, target, {
      holdE: false,
      stage: true,
      stopWhen: (w) => distToShip(w, target) < target.r + CFG.scanRange - 30,
    });
    const dt = 1 / 60;
    for (let i = 0; i < Math.round(3 / dt); i++) {
      world.autopilot = { x: target.x, y: target.y };
      step(world, scriptedInput(true), dt);
      world.ship.fuel = CFG.fuelMax;
      world.ship.hull = CFG.hullMax;
      if (world.scanTarget) break;
    }
    if (world.scanTarget) world.scanProgress = 0.62;
    return { world, screen: 'playing', camera: null };
  }
  if (name === 'victory') {
    // Survey everything, then dock: the real win path, fast-forwarded.
    const all = [...world.planets, ...world.sites];
    for (const s of all) flyAndScan(world, s, 45);
    runSteps(world, 40, world.base, {
      holdE: false,
      stage: true,
      stopWhen: (w) => w.status === 'victory',
    });
    return { world, screen: world.status === 'victory' ? 'victory' : 'playing', camera: null };
  }
  // Unknown shot name: plain gameplay frame.
  runSteps(world, 8, world.planets[0], { holdE: false, stage: true });
  return { world, screen: 'playing', camera: null };
}

export function shotList() {
  return ['title', 'explore', 'scan', 'victory'];
}
