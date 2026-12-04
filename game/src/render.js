// Canvas rendering for STARFALL SURVEY: the star map, the ship, the HUD
// (fuel, hull, resources, clock, discovery log) and the title / pause /
// game-over / victory screens. All art is drawn in code — no images.
import { CFG } from './config.js';
import { clamp } from './random.js';

const RESOURCE_LABEL = { he3: 'He-3', xeno: 'XENOCRYSTAL', salvage: 'SALVAGE' };

function fmtClock(t) {
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function bar(ctx, x, y, w, h, frac, fill, label) {
  ctx.fillStyle = 'rgba(8,12,24,0.85)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x + 1, y + 1, Math.max(0, (w - 2) * clamp(frac, 0, 1)), h - 2);
  ctx.strokeStyle = 'rgba(160,200,255,0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  if (label) {
    ctx.fillStyle = '#dfe9ff';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, x + 6, y + h / 2 + 0.5);
  }
}

function drawShip(ctx, x, y, angle, thrusting, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (thrusting) {
    const flick = 14 + Math.sin(t * 40) * 5;
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.moveTo(-12, 5);
    ctx.lineTo(-12 - flick, 0);
    ctx.lineTo(-12, -5);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a swept survey dart.
  ctx.fillStyle = '#cfe3ff';
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-10, 9);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-10, -9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3f6fb5';
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-6, 0);
  ctx.lineTo(2, -5);
  ctx.closePath();
  ctx.fill();
  // Cockpit and survey dish.
  ctx.fillStyle = '#7fe7d4';
  ctx.beginPath();
  ctx.arc(5, 0, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7fe7d4';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(-8, 0, 5, -0.9, 0.9);
  ctx.stroke();
  ctx.restore();
}

function drawPlanet(ctx, p, t) {
  ctx.save();
  ctx.translate(p.x, p.y);
  const g = ctx.createRadialGradient(-p.r * 0.35, -p.r * 0.4, p.r * 0.1, 0, 0, p.r);
  g.addColorStop(0, p.color);
  g.addColorStop(1, '#0a0e1a');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, p.r, 0, Math.PI * 2);
  ctx.fill();
  // Surface bands.
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(0, -p.r * 0.45 + i * p.r * 0.42, p.r * 0.92, p.r * 0.14, 0.15, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  if (p.ring) {
    ctx.strokeStyle = 'rgba(220,225,255,0.55)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.r * 1.55, p.r * 0.42, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Scanned marker or pulsing beacon for unscanned planets.
  if (p.scanned) {
    ctx.fillStyle = '#7fe7d4';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('✓', 0, -p.r - 10);
  } else {
    const pulse = 0.5 + 0.5 * Math.sin(t * 3);
    ctx.strokeStyle = `rgba(255,214,90,${0.35 + pulse * 0.5})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, p.r + 8 + pulse * 5, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Name label.
  ctx.fillStyle = 'rgba(223,233,255,0.95)';
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(p.name.toUpperCase(), 0, p.r + 20);
  ctx.fillStyle = 'rgba(160,190,230,0.8)';
  ctx.font = '11px monospace';
  ctx.fillText(p.scanned ? `${p.kind} — SURVEYED` : `${p.kind} — press E in range to scan`, 0, p.r + 36);
  ctx.restore();
}

function drawSite(ctx, s, t) {
  ctx.save();
  ctx.translate(s.x, s.y);
  const pulse = 0.5 + 0.5 * Math.sin(t * 3.5 + s.x);
  if (s.scanned) {
    ctx.fillStyle = '#7fe7d4';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('✓', 0, -24);
  } else {
    ctx.strokeStyle = `rgba(255,214,90,${0.4 + pulse * 0.5})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 22 + pulse * 6, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Icon by kind.
  ctx.fillStyle = s.scanned ? '#5fae9d' : '#ffd65a';
  if (s.kind.startsWith('derelict') || s.kind.startsWith('lost probe')) {
    ctx.beginPath();
    ctx.moveTo(-12, -4);
    ctx.lineTo(10, -8);
    ctx.lineTo(14, 2);
    ctx.lineTo(-8, 8);
    ctx.closePath();
    ctx.fill();
  } else if (s.kind.startsWith('void anomaly')) {
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c9a7e8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 14, t, t + Math.PI * 1.4);
    ctx.stroke();
  } else {
    ctx.save();
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-7, -7, 14, 14);
    ctx.restore();
  }
  ctx.fillStyle = 'rgba(223,233,255,0.95)';
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(s.name.toUpperCase(), 0, 34);
  ctx.restore();
}

function drawAsteroid(ctx, a) {
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.rotate(a.rot);
  ctx.fillStyle = '#6b6f7a';
  ctx.beginPath();
  for (let i = 0; i < a.verts.length; i++) {
    const ang = (i / a.verts.length) * Math.PI * 2;
    const r = a.r * a.verts[i];
    if (i === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
    else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath();
  ctx.arc(-a.r * 0.25, -a.r * 0.3, a.r * 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBase(ctx, base, t) {
  ctx.save();
  ctx.translate(base.x, base.y);
  const pulse = 0.5 + 0.5 * Math.sin(t * 2);
  ctx.strokeStyle = `rgba(127,231,212,${0.4 + pulse * 0.4})`;
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.arc(0, 0, CFG.dockRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#1d3a4a';
  ctx.strokeStyle = '#7fe7d4';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + t * 0.1;
    const x = Math.cos(a) * 34;
    const y = Math.sin(a) * 34;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffd65a';
  ctx.beginPath();
  ctx.arc(0, 0, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(223,233,255,0.95)';
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('LANTERN BASE', 0, -CFG.dockRadius - 8);
  ctx.fillStyle = 'rgba(160,190,230,0.85)';
  ctx.font = '11px monospace';
  ctx.fillText('DOCK HERE TO REFUEL + REPAIR', 0, CFG.dockRadius + 18);
  ctx.restore();
}

function drawFlare(ctx, f, t) {
  const pulse = 0.5 + 0.5 * Math.sin(t * 1.8 + f.phase);
  const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
  g.addColorStop(0, `rgba(232,93,61,${0.28 + pulse * 0.18})`);
  g.addColorStop(1, 'rgba(232,93,61,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = `rgba(255,150,90,${0.4 + pulse * 0.3})`;
  ctx.setLineDash([6, 8]);
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(255,190,140,0.9)';
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('⚠ SOLAR FLARE', f.x, f.y - f.r - 8);
}

function drawPirate(ctx, p) {
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  ctx.fillStyle = '#e84b4b';
  ctx.beginPath();
  ctx.moveTo(16, 0);
  ctx.lineTo(-10, 10);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-10, -10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd65a';
  ctx.beginPath();
  ctx.arc(4, 0, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = 'rgba(255,120,120,0.9)';
  ctx.font = 'bold 10px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('PIRATE', p.x, p.y - 22);
}

export function renderWorld(ctx, world, cam, input, t, thrusting) {
  const W = CFG.viewW;
  const H = CFG.viewH;
  ctx.fillStyle = '#05070f';
  ctx.fillRect(0, 0, W, H);

  // Nebulae (parallax 0.3) and stars (parallax 0.5).
  for (const n of world.nebulae) {
    const sx = n.x * 0.3 - cam.x * 0.3 + W / 2;
    const sy = n.y * 0.3 - cam.y * 0.3 + H / 2;
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, n.r * 0.5);
    g.addColorStop(0, n.color + '55');
    g.addColorStop(1, n.color + '00');
    ctx.fillStyle = g;
    ctx.fillRect(sx - n.r * 0.5, sy - n.r * 0.5, n.r, n.r);
  }
  for (const s of world.stars) {
    const sx = s.x - cam.x;
    const sy = s.y - cam.y;
    if (sx < -4 || sx > W + 4 || sy < -4 || sy > H + 4) continue;
    const tw = 0.5 + 0.5 * Math.sin(t * 2 + s.tw);
    ctx.fillStyle = `rgba(220,230,255,${0.35 + tw * 0.6})`;
    ctx.beginPath();
    ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // World-space pass: everything below is drawn in world coordinates
  // under one camera translation.
  ctx.save();
  ctx.translate(-cam.x, -cam.y);

  // World bounds.
  ctx.strokeStyle = 'rgba(120,160,220,0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, CFG.worldW, CFG.worldH);

  for (const f of world.flares) drawFlare(ctx, f, t);
  for (const p of world.planets) drawPlanet(ctx, p, t);
  for (const s of world.sites) drawSite(ctx, s, t);
  drawBase(ctx, world.base, t);
  for (const a of world.asteroids) drawAsteroid(ctx, a);
  for (const p of world.pirates) drawPirate(ctx, p);

  // Autopilot course line.
  if (world.autopilot) {
    ctx.strokeStyle = 'rgba(127,231,212,0.7)';
    ctx.setLineDash([4, 8]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(world.ship.x, world.ship.y);
    ctx.lineTo(world.autopilot.x, world.autopilot.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#7fe7d4';
    ctx.beginPath();
    ctx.arc(world.autopilot.x, world.autopilot.y, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Scan ring while scanning.
  if (world.scanTarget) {
    const s = world.scanTarget;
    ctx.strokeStyle = '#7fe7d4';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r + 26, -Math.PI / 2, -Math.PI / 2 + world.scanProgress * Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#7fe7d4';
    ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`SCANNING ${s.name.toUpperCase()}… ${Math.floor(world.scanProgress * 100)}%`, s.x, s.y - s.r - 34);
  } else {
    const near = world.planets.concat(world.sites).find((s) => {
      if (s.scanned) return false;
      const d = Math.hypot(world.ship.x - s.x, world.ship.y - s.y);
      return d < s.r + CFG.scanRange + 30;
    });
    if (near) {
      ctx.fillStyle = '#ffd65a';
      ctx.font = 'bold 13px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`HOLD E TO SCAN ${near.name.toUpperCase()}`, world.ship.x, world.ship.y - 34);
    }
  }

  drawShip(ctx, world.ship.x, world.ship.y, world.ship.angle, thrusting, t);
  ctx.restore();
}

export function renderHud(ctx, world, showMap) {
  const W = CFG.viewW;
  const H = CFG.viewH;
  // Top bar.
  ctx.fillStyle = 'rgba(5,8,16,0.82)';
  ctx.fillRect(0, 0, W, 46);
  ctx.fillStyle = '#7fe7d4';
  ctx.font = 'bold 16px monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('STARFALL SURVEY', 14, 24);
  bar(ctx, 210, 14, 150, 18, world.ship.fuel / CFG.fuelMax, '#4fa8e8', `FUEL ${Math.round(world.ship.fuel)}`);
  bar(ctx, 372, 14, 150, 18, world.ship.hull / CFG.hullMax, world.ship.hull < 30 ? '#e84b4b' : '#6fc46a', `HULL ${Math.round(world.ship.hull)}`);
  ctx.fillStyle = '#dfe9ff';
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'left';
  let rx = 540;
  for (const key of ['he3', 'xeno', 'salvage']) {
    ctx.fillText(`${RESOURCE_LABEL[key]} ${world.resources[key]}`, rx, 24);
    rx += key === 'xeno' ? 168 : 108;
  }
  ctx.fillStyle = '#ffd65a';
  ctx.fillText(`◈ ${world.resources.credits} CR`, rx, 24);
  ctx.fillStyle = '#dfe9ff';
  ctx.textAlign = 'right';
  ctx.fillText(`SITES ${world.scannedCount}/${world.totalSites}`, W - 210, 24);
  ctx.fillText(`⏱ ${fmtClock(world.time)}`, W - 90, 24);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // Discovery log panel (right side).
  const logW = 320;
  const logX = W - logW - 12;
  const logY = 58;
  ctx.fillStyle = 'rgba(5,8,16,0.78)';
  ctx.fillRect(logX, logY, logW, 26 + world.log.length * 20 + 8);
  ctx.fillStyle = '#7fe7d4';
  ctx.font = 'bold 12px monospace';
  ctx.textAlign = 'left';
  ctx.fillText('▸ DISCOVERY LOG', logX + 10, logY + 17);
  ctx.font = '11px monospace';
  ctx.fillStyle = '#cfe0ff';
  world.log.forEach((line, i) => {
    ctx.fillText(line.slice(0, 44), logX + 10, logY + 40 + i * 20);
  });
  if (world.log.length === 0) {
    ctx.fillStyle = 'rgba(180,200,235,0.75)';
    ctx.fillText('No discoveries yet — fly to a', logX + 10, logY + 40);
    ctx.fillText('gold-ringed world or site and scan it.', logX + 10, logY + 58);
  }

  // Minimap (bottom-left) + large map overlay (M).
  drawMinimap(ctx, world, 14, H - 148, 200, 134, false);
  if (showMap) {
    ctx.fillStyle = 'rgba(3,5,10,0.88)';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#7fe7d4';
    ctx.font = 'bold 18px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('STAR CHART — THE EMBER REACH  (M to close)', W / 2, 40);
    drawMinimap(ctx, world, W / 2 - 330, 70, 660, 440, true);
    ctx.fillStyle = '#cfe0ff';
    ctx.font = '13px monospace';
    ctx.fillText('Gold ring = unscanned site  ·  Teal ✓ = surveyed  ·  Green hex = Lantern Base', W / 2, 540);
    ctx.fillText('Red triangle = pirate  ·  Orange ring = solar flare  ·  Grey rocks = asteroid belt', W / 2, 562);
  }

  // Pulse cooldown indicator.
  if (world.pulseCooldown > 0) {
    ctx.fillStyle = 'rgba(180,200,235,0.8)';
    ctx.font = '11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`PULSE ${world.pulseCooldown.toFixed(1)}s`, 14, H - 158);
  } else {
    ctx.fillStyle = '#7fe7d4';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText('SPACE — REPULSOR PULSE READY', 14, H - 158);
  }

  // Controls hint.
  ctx.fillStyle = 'rgba(180,200,235,0.7)';
  ctx.font = '11px monospace';
  ctx.textAlign = 'right';
  ctx.fillText('WASD thrust · CLICK set course · E scan · SPACE pulse · M map · P pause', W - 14, H - 14);
}

function drawMinimap(ctx, world, x, y, w, h, big) {
  ctx.fillStyle = 'rgba(5,8,16,0.82)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(127,231,212,0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  const sx = w / CFG.worldW;
  const sy = h / CFG.worldH;
  const px = (wx) => x + wx * sx;
  const py = (wy) => y + wy * sy;
  for (const f of world.flares) {
    ctx.fillStyle = 'rgba(232,93,61,0.35)';
    ctx.beginPath();
    ctx.arc(px(f.x), py(f.y), Math.max(3, f.r * sx), 0, Math.PI * 2);
    ctx.fill();
  }
  for (const p of world.planets) {
    ctx.fillStyle = p.scanned ? '#7fe7d4' : '#ffd65a';
    ctx.beginPath();
    ctx.arc(px(p.x), py(p.y), big ? 7 : 4, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const s of world.sites) {
    ctx.fillStyle = s.scanned ? '#7fe7d4' : '#ffd65a';
    ctx.fillRect(px(s.x) - 3, py(s.y) - 3, 6, 6);
  }
  for (const p of world.pirates) {
    ctx.fillStyle = '#e84b4b';
    ctx.beginPath();
    ctx.arc(px(p.x), py(p.y), 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Base.
  ctx.fillStyle = '#7fe7d4';
  ctx.beginPath();
  ctx.arc(px(world.base.x), py(world.base.y), big ? 8 : 5, 0, Math.PI * 2);
  ctx.fill();
  // Ship.
  ctx.fillStyle = '#ffffff';
  ctx.save();
  ctx.translate(px(world.ship.x), py(world.ship.y));
  ctx.rotate(world.ship.angle);
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.lineTo(-5, 5);
  ctx.lineTo(-5, -5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function overlay(ctx, title, lines, accent) {
  const W = CFG.viewW;
  const H = CFG.viewH;
  ctx.fillStyle = 'rgba(3,5,12,0.86)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = accent;
  ctx.font = 'bold 44px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(title, W / 2, H / 2 - 90);
  ctx.fillStyle = '#dfe9ff';
  ctx.font = '16px monospace';
  lines.forEach((line, i) => {
    ctx.fillText(line, W / 2, H / 2 - 40 + i * 28);
  });
}

export function renderTitle(ctx, world, t) {
  renderWorld(ctx, world, { x: world.ship.x - CFG.viewW / 2, y: world.ship.y - CFG.viewH / 2 }, null, t, false);
  ctx.fillStyle = 'rgba(3,5,12,0.66)';
  ctx.fillRect(0, 0, CFG.viewW, CFG.viewH);
  ctx.fillStyle = '#7fe7d4';
  ctx.font = 'bold 58px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('STARFALL SURVEY', CFG.viewW / 2, 150);
  ctx.fillStyle = '#ffd65a';
  ctx.font = 'bold 18px monospace';
  ctx.fillText('CHART THE EMBER REACH — SCAN EVERY WORLD, BRING THE CHART HOME', CFG.viewW / 2, 192);
  ctx.fillStyle = '#dfe9ff';
  ctx.font = '15px monospace';
  const lines = [
    'You are the survey pilot of the Kestrel-9, alone in an unmapped sector.',
    'Fly to the gold-ringed planets and sites, hold E to scan them,',
    'harvest Helium-3, Xenocrystals and Salvage, and mind your fuel and hull.',
    'Dodge the asteroid belt, solar flares and pirate drones.',
    'When all 14 sites are surveyed, dock at Lantern Base to win.',
    '',
    'WASD / ARROWS — thrust      CLICK — set course      E — scan (hold)',
    'SPACE — repulsor pulse      M — star chart      P — pause      N — mute',
    '',
    'CLICK OR PRESS ENTER TO LAUNCH',
  ];
  lines.forEach((line, i) => ctx.fillText(line, CFG.viewW / 2, 250 + i * 26));
  ctx.fillStyle = `rgba(127,231,212,${0.5 + 0.5 * Math.sin(t * 3)})`;
  ctx.font = 'bold 17px monospace';
  ctx.fillText('— 9 PLANETS · 14 SITES · 1 SHIP · NO MAP, ONLY STARS —', CFG.viewW / 2, 250 + lines.length * 26 + 12);
}

export function renderPause(ctx) {
  overlay(ctx, 'PAUSED', ['The Kestrel-9 holds position.', 'P / ESC — resume      R — restart survey'], '#dfe9ff');
}

export function renderGameOver(ctx, world) {
  overlay(ctx, 'MISSION LOST', [
    world.endReason,
    '',
    `Sites surveyed: ${world.scannedCount}/${world.totalSites}`,
    `Helium-3 ${world.resources.he3}   Xenocrystal ${world.resources.xeno}   Salvage ${world.resources.salvage}`,
    `Credits earned: ${world.resources.credits}`,
    `FINAL SCORE: ${world.score}`,
    '',
    'R / ENTER — fly again',
  ], '#e84b4b');
}

export function renderVictory(ctx, world) {
  const mins = Math.floor(world.time / 60);
  const secs = Math.floor(world.time % 60);
  overlay(ctx, 'SURVEY COMPLETE', [
    world.endReason,
    '',
    `All ${world.totalSites} sites surveyed in ${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`,
    `Helium-3 ${world.resources.he3}   Xenocrystal ${world.resources.xeno}   Salvage ${world.resources.salvage}`,
    `Credits earned: ${world.resources.credits}`,
    `Hull ${Math.round(world.ship.hull)}   Fuel ${Math.round(world.ship.fuel)}`,
    `FINAL SCORE: ${world.score}`,
    '',
    'R / ENTER — survey a new sector',
  ], '#7fe7d4');
}
