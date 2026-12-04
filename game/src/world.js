// STARFALL SURVEY — the world: a seeded star map, the survey ship, the
// scan sites, the hazards, and the rules. DOM-free on purpose: the same
// code runs the live game, the staged screenshots and the Node tests.
//
// Win: scan every site, then dock at home base.
// Lose: hull reaches 0, or fuel reaches 0 while adrift away from base.
import { CFG } from './config.js';
import { mulberry32, range, pick, clamp, dist2, angleTo, turnToward } from './random.js';

const PLANET_NAMES = [
  'Veyra Prime', 'Kessho', 'Tarnmoor', 'Ilyss', 'Bracken-4',
  'Sable Reach', 'Ondine', 'Ferrux', 'Halcyon Minor',
];
const PLANET_KINDS = [
  { kind: 'gas giant', color: '#e8b34b', resource: 'he3', amount: 40, credits: 100, note: 'helium-3 vents' },
  { kind: 'crystal world', color: '#7fe7d4', resource: 'xeno', amount: 25, credits: 140, note: 'xenocrystal seams' },
  { kind: 'ocean world', color: '#4fa8e8', resource: 'he3', amount: 30, credits: 90, note: 'deuterium-rich seas' },
  { kind: 'desert world', color: '#d98a4b', resource: 'salvage', amount: 28, credits: 80, note: 'buried wreck fields' },
  { kind: 'ice world', color: '#bfe8f2', resource: 'he3', amount: 35, credits: 95, note: 'frozen volatiles' },
  { kind: 'volcanic world', color: '#e85d3d', resource: 'xeno', amount: 22, credits: 130, note: 'molten crystal flows' },
  { kind: 'jungle world', color: '#6fc46a', resource: 'salvage', amount: 24, credits: 85, note: 'overgrown ruins' },
  { kind: 'barren rock', color: '#9a938a', resource: 'salvage', amount: 20, credits: 70, note: 'impact craters' },
  { kind: 'ringed giant', color: '#c9a7e8', resource: 'he3', amount: 45, credits: 120, note: 'ring ice harvest' },
];
const SITE_KINDS = [
  { kind: 'derelict freighter', resource: 'salvage', amount: 30, credits: 120, note: 'cargo pods intact' },
  { kind: 'ancient beacon', resource: 'xeno', amount: 18, credits: 200, note: 'a signal older than the Reach' },
  { kind: 'comet tail', resource: 'he3', amount: 25, credits: 60, note: 'fresh volatiles' },
  { kind: 'alien ruin', resource: 'xeno', amount: 15, credits: 150, note: 'glyphs no one can read yet' },
  { kind: 'lost probe', resource: 'salvage', amount: 22, credits: 90, note: 'black box recovered' },
  { kind: 'void anomaly', resource: 'xeno', amount: 28, credits: 240, note: 'readings that should not exist' },
  { kind: 'supply cache', resource: 'salvage', amount: 35, credits: 80, note: 'someone left this here on purpose' },
];
const RESOURCE_LABEL = { he3: 'He-3', xeno: 'Xenocrystal', salvage: 'Salvage' };

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const base = { x: 600, y: 1600, name: 'Lantern Base' };

  // Planets: spread across the map, never too close to base or each other.
  const planets = [];
  let guard = 0;
  while (planets.length < CFG.planetCount && guard++ < 4000) {
    const x = range(rng, 500, CFG.worldW - 500);
    const y = range(rng, 400, CFG.worldH - 400);
    if (dist2(x, y, base.x, base.y) < 700 * 700) continue;
    if (planets.some((p) => dist2(x, y, p.x, p.y) < 560 * 560)) continue;
    const def = PLANET_KINDS[planets.length % PLANET_KINDS.length];
    planets.push({
      name: PLANET_NAMES[planets.length],
      kind: def.kind,
      color: def.color,
      resource: def.resource,
      amount: def.amount,
      credits: def.credits,
      note: def.note,
      x, y,
      r: range(rng, 42, 78),
      ring: rng() < 0.3,
      scanned: false,
    });
  }

  // Free-floating sites: anomalies, wrecks and caches between the planets.
  const sites = [];
  guard = 0;
  const totalSites = CFG.siteCount - planets.length;
  while (sites.length < totalSites && guard++ < 6000) {
    const x = range(rng, 350, CFG.worldW - 350);
    const y = range(rng, 300, CFG.worldH - 300);
    if (dist2(x, y, base.x, base.y) < 520 * 520) continue;
    if (planets.some((p) => dist2(x, y, p.x, p.y) < p.r + 260)) continue;
    if (sites.some((s) => dist2(x, y, s.x, s.y) < 420 * 420)) continue;
    const def = pick(rng, SITE_KINDS);
    sites.push({
      name: `${def.kind} ${String.fromCharCode(65 + sites.length)}`,
      kind: def.kind,
      resource: def.resource,
      amount: def.amount,
      credits: def.credits,
      note: def.note,
      x, y,
      r: 16,
      scanned: false,
    });
  }

  // Asteroid belt: a diagonal band of drifting rocks.
  const asteroids = [];
  for (let i = 0; i < CFG.asteroidCount; i++) {
    const t = rng();
    const x = 1400 + t * 2200 + range(rng, -260, 260);
    const y = 500 + t * 2200 + range(rng, -260, 260);
    asteroids.push({
      x, y,
      r: range(rng, 10, 26),
      vx: range(rng, -14, 14),
      vy: range(rng, -14, 14),
      rot: range(rng, 0, Math.PI * 2),
      spin: range(rng, -0.4, 0.4),
      verts: Array.from({ length: 8 }, () => range(rng, 0.72, 1.15)),
    });
  }

  // Solar flare zones: pulsing circles that burn the hull inside.
  const flares = [];
  for (let i = 0; i < 3; i++) {
    flares.push({
      x: range(rng, 900, CFG.worldW - 900),
      y: range(rng, 600, CFG.worldH - 600),
      r: range(rng, 130, 180),
      phase: range(rng, 0, Math.PI * 2),
    });
  }

  // Pirates: drones on patrol loops that ram the ship when it comes close.
  const pirates = [];
  for (let i = 0; i < CFG.pirateCount; i++) {
    const cx = range(rng, 1000, CFG.worldW - 1000);
    const cy = range(rng, 800, CFG.worldH - 800);
    pirates.push({
      x: cx, y: cy, vx: 0, vy: 0,
      angle: range(rng, 0, Math.PI * 2),
      patrolX: cx, patrolY: cy,
      patrolR: range(rng, 180, 320),
      patrolA: range(rng, 0, Math.PI * 2),
      retreat: 0,
      ramCooldown: 0,
    });
  }

  // Starfield and nebulae, fixed by the seed.
  const stars = [];
  for (let i = 0; i < 420; i++) {
    stars.push({ x: rng() * CFG.worldW, y: rng() * CFG.worldH, r: range(rng, 0.6, 2.2), tw: range(rng, 0, Math.PI * 2) });
  }
  const nebulae = [];
  for (let i = 0; i < 7; i++) {
    nebulae.push({
      x: rng() * CFG.worldW, y: rng() * CFG.worldH,
      r: range(rng, 320, 620),
      color: pick(rng, ['#274b8f', '#5b2a6e', '#1f6e5e', '#7a3b2e']),
    });
  }

  return {
    seed,
    time: 0,
    base,
    planets,
    sites,
    asteroids,
    flares,
    pirates,
    stars,
    nebulae,
    ship: {
      x: base.x, y: base.y + 150, vx: 0, vy: 0,
      angle: -Math.PI / 2, fuel: CFG.fuelMax, hull: CFG.hullMax,
    },
    resources: { he3: 0, xeno: 0, salvage: 0, credits: 0 },
    scannedCount: 0,
    totalSites: CFG.siteCount,
    log: [],
    scanTarget: null,
    scanProgress: 0,
    pulseCooldown: 0,
    autopilot: null,
    shake: 0,
    status: 'playing',
    endReason: '',
    score: 0,
  };
}

export function allSites(world) {
  return [...world.planets, ...world.sites];
}

export function nearestUnscanned(world, x, y, maxDist) {
  let best = null;
  let bestD = maxDist * maxDist;
  for (const s of allSites(world)) {
    if (s.scanned) continue;
    const d = dist2(x, y, s.x, s.y);
    const reach = (s.r + CFG.scanRange) * (s.r + CFG.scanRange);
    if (d < Math.min(bestD, reach)) {
      best = s;
      bestD = d;
    }
  }
  return best;
}

function logDiscovery(world, site) {
  const mins = Math.floor(world.time / 60);
  const secs = Math.floor(world.time % 60);
  const stamp = `T+${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const label = RESOURCE_LABEL[site.resource];
  // Compact on purpose: the log panel fits ~44 monospace characters.
  world.log.unshift(`${stamp} ${site.name}: +${site.amount} ${label}, +${site.credits} cr`);
  if (world.log.length > 8) world.log.length = 8;
}

function scanComplete(world, site, events) {
  site.scanned = true;
  world.scannedCount++;
  world.resources[site.resource] += site.amount;
  world.resources.credits += site.credits;
  world.score += CFG.discoveryScore + site.credits * CFG.creditScore;
  logDiscovery(world, site);
  world.scanTarget = null;
  world.scanProgress = 0;
  events.push({ type: 'discovered', site });
}

function damageHull(world, amount, events) {
  if (world.status !== 'playing') return;
  world.ship.hull = Math.max(0, world.ship.hull - amount);
  world.shake = Math.min(16, world.shake + 7);
  events.push({ type: 'hit', amount });
  if (world.ship.hull <= 0) {
    world.status = 'gameover';
    world.endReason = 'Hull breached — the Kestrel-9 is lost.';
    world.score = finalScore(world);
    events.push({ type: 'gameover' });
  }
}

function finalScore(world) {
  return (
    world.resources.credits +
    world.scannedCount * CFG.discoveryScore +
    Math.round(world.ship.hull) * CFG.victoryHullBonus +
    Math.round(world.ship.fuel) * CFG.victoryFuelBonus
  );
}

export function step(world, input, dt) {
  const events = [];
  if (world.status !== 'playing') return events;
  world.time += dt;
  const ship = world.ship;

  // --- Steering: keyboard thrust, or autopilot toward a clicked point. ---
  let thrustX = 0;
  let thrustY = 0;
  if (input.held('w', 'ArrowUp')) thrustY -= 1;
  if (input.held('s', 'ArrowDown')) thrustY += 1;
  if (input.held('a', 'ArrowLeft')) thrustX -= 1;
  if (input.held('d', 'ArrowRight')) thrustX += 1;
  const manual = thrustX !== 0 || thrustY !== 0;
  if (manual) world.autopilot = null;
  if (world.autopilot && !manual) {
    const dx = world.autopilot.x - ship.x;
    const dy = world.autopilot.y - ship.y;
    const d = Math.hypot(dx, dy);
    if (d < 26) {
      world.autopilot = null;
    } else {
      thrustX = dx / d;
      thrustY = dy / d;
      if (d < 130) {
        thrustX *= d / 130;
        thrustY *= d / 130;
      }
    }
  }
  if (input.mouseClicked && !manual) {
    world.autopilot = { x: input.worldX, y: input.worldY };
  }

  const thrusting = (thrustX !== 0 || thrustY !== 0) && ship.fuel > 0;
  if (thrusting) {
    const len = Math.hypot(thrustX, thrustY) || 1;
    ship.vx += (thrustX / len) * CFG.thrustAccel * dt;
    ship.vy += (thrustY / len) * CFG.thrustAccel * dt;
    ship.fuel = Math.max(0, ship.fuel - CFG.fuelBurnPerSec * dt);
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 40) ship.angle = angleTo(0, 0, ship.vx, ship.vy);
  }
  const damp = Math.exp(-CFG.dragPerSec * dt);
  ship.vx *= damp;
  ship.vy *= damp;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > CFG.maxSpeed) {
    ship.vx = (ship.vx / speed) * CFG.maxSpeed;
    ship.vy = (ship.vy / speed) * CFG.maxSpeed;
  }
  ship.x = clamp(ship.x + ship.vx * dt, 40, CFG.worldW - 40);
  ship.y = clamp(ship.y + ship.vy * dt, 40, CFG.worldH - 40);

  // --- Repulsor pulse: Space knocks hazards away. ---
  world.pulseCooldown = Math.max(0, world.pulseCooldown - dt);
  if (input.wasPressed(' ') && world.pulseCooldown <= 0 && ship.fuel > CFG.fuelBurnPulse) {
    world.pulseCooldown = CFG.pulseCooldownSec;
    ship.fuel -= CFG.fuelBurnPulse;
    for (const a of world.asteroids) {
      const d = Math.hypot(a.x - ship.x, a.y - ship.y);
      if (d < CFG.pulseRadius + a.r && d > 1) {
        const push = CFG.pulsePower * (1 - d / (CFG.pulseRadius + a.r));
        a.vx += ((a.x - ship.x) / d) * push;
        a.vy += ((a.y - ship.y) / d) * push;
      }
    }
    for (const p of world.pirates) {
      const d = Math.hypot(p.x - ship.x, p.y - ship.y);
      if (d < CFG.pulseRadius && d > 1) {
        p.vx += ((p.x - ship.x) / d) * CFG.pulsePower;
        p.vy += ((p.y - ship.y) / d) * CFG.pulsePower;
        p.retreat = CFG.pirateRetreatSec;
      }
    }
    events.push({ type: 'pulse' });
  }

  // --- Docking: near base, refuel and repair. ---
  const nearBase = Math.hypot(ship.x - world.base.x, ship.y - world.base.y) < CFG.dockRadius;
  if (nearBase) {
    const wasFull = ship.fuel >= CFG.fuelMax - 0.5 && ship.hull >= CFG.hullMax - 0.5;
    ship.fuel = Math.min(CFG.fuelMax, ship.fuel + CFG.dockRefuelPerSec * dt);
    ship.hull = Math.min(CFG.hullMax, ship.hull + CFG.dockRepairPerSec * dt);
    if (!wasFull && ship.fuel >= CFG.fuelMax - 0.5 && ship.hull >= CFG.hullMax - 0.5) {
      events.push({ type: 'docked' });
    }
    if (world.scannedCount >= world.totalSites && world.status === 'playing') {
      world.status = 'victory';
      world.endReason = 'Full survey complete — chart delivered to Lantern Base.';
      world.score = finalScore(world);
      events.push({ type: 'victory' });
      return events;
    }
  }

  // --- Scanning: hold E near an unscanned site. ---
  const target = nearestUnscanned(world, ship.x, ship.y, CFG.scanRange + 90);
  if (target && input.held('e') && ship.fuel > 0) {
    // Holding scan near a site holds position: drop any autopilot course.
    world.autopilot = null;
    if (world.scanTarget !== target) {
      world.scanTarget = target;
      world.scanProgress = 0;
    }
    world.scanProgress += dt / CFG.scanTimeSec;
    ship.fuel = Math.max(0, ship.fuel - CFG.scanFuelPerSec * dt);
    if (Math.floor(world.scanProgress * 8) !== Math.floor((world.scanProgress - dt / CFG.scanTimeSec) * 8)) {
      events.push({ type: 'scanTick' });
    }
    if (world.scanProgress >= 1) scanComplete(world, target, events);
  } else {
    world.scanTarget = null;
    world.scanProgress = 0;
  }

  // --- Asteroids drift; a hit costs hull and bounces the ship. ---
  for (const a of world.asteroids) {
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.rot += a.spin * dt;
    if (a.x < 20 || a.x > CFG.worldW - 20) a.vx *= -1;
    if (a.y < 20 || a.y > CFG.worldH - 20) a.vy *= -1;
    const d = Math.hypot(a.x - ship.x, a.y - ship.y);
    if (d < a.r + CFG.shipRadius && world.status === 'playing') {
      const nx = (ship.x - a.x) / (d || 1);
      const ny = (ship.y - a.y) / (d || 1);
      ship.vx = nx * 260;
      ship.vy = ny * 260;
      ship.x = a.x + nx * (a.r + CFG.shipRadius + 2);
      ship.y = a.y + ny * (a.r + CFG.shipRadius + 2);
      damageHull(world, CFG.asteroidDamage, events);
    }
  }

  // --- Solar flares burn the hull while the ship sits inside one. ---
  for (const f of world.flares) {
    const d = Math.hypot(f.x - ship.x, f.y - ship.y);
    if (d < f.r) {
      damageHull(world, CFG.flareDamagePerSec * dt, events);
      if (Math.random() < dt * 2) events.push({ type: 'alarm' });
    }
  }

  // --- Pirates patrol, chase, ram, then back off. ---
  for (const p of world.pirates) {
    p.ramCooldown = Math.max(0, p.ramCooldown - dt);
    const dShip = Math.hypot(p.x - ship.x, p.y - ship.y);
    let tx;
    let ty;
    if (p.retreat > 0) {
      p.retreat -= dt;
      tx = p.x + (p.x - ship.x);
      ty = p.y + (p.y - ship.y);
    } else if (dShip < CFG.pirateChaseRange && world.status === 'playing') {
      tx = ship.x;
      ty = ship.y;
    } else {
      p.patrolA += dt * 0.25;
      tx = p.patrolX + Math.cos(p.patrolA) * p.patrolR;
      ty = p.patrolY + Math.sin(p.patrolA) * p.patrolR;
    }
    const want = angleTo(p.x, p.y, tx, ty);
    p.angle += turnToward(p.angle, want, CFG.turnRate * dt);
    const spd = p.retreat > 0 ? 300 : dShip < CFG.pirateChaseRange ? 235 : 120;
    p.vx += Math.cos(p.angle) * spd * dt * 2;
    p.vy += Math.sin(p.angle) * spd * dt * 2;
    p.vx *= Math.exp(-1.6 * dt);
    p.vy *= Math.exp(-1.6 * dt);
    p.x = clamp(p.x + p.vx * dt, 40, CFG.worldW - 40);
    p.y = clamp(p.y + p.vy * dt, 40, CFG.worldH - 40);
    if (dShip < CFG.shipRadius + 16 && p.ramCooldown <= 0 && world.status === 'playing') {
      p.ramCooldown = 1.5;
      p.retreat = CFG.pirateRetreatSec;
      const nx = (ship.x - p.x) / (dShip || 1);
      const ny = (ship.y - p.y) / (dShip || 1);
      ship.vx = nx * 300;
      ship.vy = ny * 300;
      damageHull(world, CFG.pirateRamDamage, events);
    }
  }

  // --- Stranded: out of fuel, far from base, drifting to a stop. ---
  if (ship.fuel <= 0 && !nearBase && Math.hypot(ship.vx, ship.vy) < 12) {
    world.status = 'gameover';
    world.endReason = 'Fuel exhausted — the Kestrel-9 drifts dark in the Reach.';
    world.score = finalScore(world);
    events.push({ type: 'gameover' });
  }

  world.shake = Math.max(0, world.shake - dt * 30);
  return events;
}
