// STARFALL SURVEY — boot, fixed-step loop, screen machine and ?shot=
// staging. The canvas is the logical 1280x720 view, scaled to the window.
import { CFG } from './config.js';
import { createWorld, step } from './world.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import {
  renderWorld, renderHud, renderTitle, renderPause,
  renderGameOver, renderVictory,
} from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CFG.viewW;
canvas.height = CFG.viewH;

const params = new URLSearchParams(location.search);
const seed = parseInt(params.get('seed') || '1', 10) || 1;
const shotName = params.get('shot');

const input = new Input();
input.attach(canvas);
const sounds = new SoundBank();

let world = createWorld(seed);
let screen = 'title';
let showMap = false;
let camera = { x: 0, y: 0 };
let elapsed = 0;
let thrusting = false;
let shotReady = false;

function reset(newSeed) {
  world = createWorld(newSeed === undefined ? seed : newSeed);
  screen = 'title';
  showMap = false;
  camera = { x: world.ship.x - CFG.viewW / 2, y: world.ship.y - CFG.viewH / 2 };
}

function updateCamera(dt) {
  const tx = world.ship.x - CFG.viewW / 2;
  const ty = world.ship.y - CFG.viewH / 2;
  const k = 1 - Math.exp(-6 * dt);
  camera.x += (tx - camera.x) * k;
  camera.y += (ty - camera.y) * k;
  camera.x = Math.max(-80, Math.min(CFG.worldW - CFG.viewW + 80, camera.x));
  camera.y = Math.max(-80, Math.min(CFG.worldH - CFG.viewH + 80, camera.y));
}

function applyEvents(events) {
  for (const e of events) {
    if (e.type === 'discovered') sounds.discovered();
    else if (e.type === 'hit') sounds.hit();
    else if (e.type === 'pulse') sounds.pulse();
    else if (e.type === 'scanTick') sounds.scanTick();
    else if (e.type === 'alarm') sounds.alarm();
    else if (e.type === 'docked') sounds.dock();
    else if (e.type === 'victory') sounds.victory();
    else if (e.type === 'gameover') sounds.gameOver();
  }
}

function frame(now) {
  const dt = Math.min(0.05, 1 / 60);
  elapsed += dt;

  // Screen-machine keys.
  if (screen === 'title' && (input.wasPressed('Enter') || input.mouseClicked)) {
    sounds.ensure();
    screen = 'playing';
  } else if (screen === 'playing') {
    if (input.wasPressed('p', 'Escape')) screen = 'paused';
    if (input.wasPressed('m')) showMap = !showMap;
  } else if (screen === 'paused') {
    if (input.wasPressed('p', 'Escape')) screen = 'playing';
    if (input.wasPressed('r')) {
      reset();
      screen = 'playing';
    }
  } else if ((screen === 'gameover' || screen === 'victory') && input.wasPressed('r', 'Enter')) {
    reset();
    screen = 'playing';
  }
  if (input.wasPressed('n')) sounds.toggleMute();

  if (screen === 'playing' && !showMap) {
    // Translate the mouse click into world coordinates for autopilot.
    input.worldX = input.mouseX + camera.x;
    input.worldY = input.mouseY + camera.y;
    thrusting = input.held('w', 'a', 's', 'd', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight');
    const events = step(world, input, dt);
    applyEvents(events);
    sounds.setThrust(thrusting && world.ship.fuel > 0);
    if (world.status === 'victory') screen = 'victory';
    else if (world.status === 'gameover') screen = 'gameover';
  } else {
    sounds.setThrust(false);
    thrusting = false;
  }
  updateCamera(dt);

  // Draw.
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  if (screen === 'title') {
    renderTitle(ctx, world, elapsed);
  } else {
    renderWorld(ctx, world, camera, input, elapsed, thrusting);
    renderHud(ctx, world, showMap);
    if (screen === 'paused') renderPause(ctx);
    else if (screen === 'gameover') renderGameOver(ctx, world);
    else if (screen === 'victory') renderVictory(ctx, world);
  }
  ctx.restore();

  input.endFrame();
  requestAnimationFrame(frame);
}

// Staged screenshots: build the scene once, draw one frame, flag ready.
if (shotName) {
  const staged = stageShot(shotName, seed);
  world = staged.world;
  screen = staged.screen;
  camera = staged.camera || { x: world.ship.x - CFG.viewW / 2, y: world.ship.y - CFG.viewH / 2 };
  camera.x = Math.max(-80, Math.min(CFG.worldW - CFG.viewW + 80, camera.x));
  camera.y = Math.max(-80, Math.min(CFG.worldH - CFG.viewH + 80, camera.y));
  elapsed = 12;
  ctx.save();
  if (screen === 'title') {
    renderTitle(ctx, world, elapsed);
  } else {
    renderWorld(ctx, world, camera, input, elapsed, false);
    renderHud(ctx, world, false);
    if (screen === 'victory') renderVictory(ctx, world);
    else if (screen === 'gameover') renderGameOver(ctx, world);
  }
  ctx.restore();
  shotReady = true;
  window.__shotReady = true;
} else {
  reset();
  requestAnimationFrame(frame);
}

// Test handle: the playtest drives the real game through this.
window.__starfall = {
  get world() { return world; },
  get screen() { return screen; },
  set screen(s) { screen = s; },
  get camera() { return camera; },
  reset,
  step(dt, fakeInput) { return step(world, fakeInput, dt); },
  get shotReady() { return shotReady; },
};
