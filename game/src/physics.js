// Astral Chart — flight physics: thrust, drift, gravity wells, rocks,
// solar flare fronts, docking, surveying. One fixed step from main.js.
import { CFG, clamp, dist } from './config.js';
import { SYSTEMS } from './data.js';
import { hasUpgrade, maxFuel, thrustOf, surveyRange, worldPos, dockAtStation, surveyWorld, logLine, awardFeat } from './state.js';

export function stepFlight(state, input, dt) {
  const ship = state.ship;
  const sys = SYSTEMS[state.sysIndex];
  state.flightTime += dt;
  if (state.activeContract) state.contractTimer += dt;
  if (state.messageT > 0) state.messageT -= dt;

  // --- thrust & steering ---
  const thrust = thrustOf(state);
  if (input.up && state.fuel > 0) {
    ship.vx += Math.cos(ship.angle) * thrust * dt;
    ship.vy += Math.sin(ship.angle) * thrust * dt;
    state.fuel = Math.max(0, state.fuel - CFG.burnRate * (hasUpgrade(state, 'engine') ? 0.9 : 1) * dt);
    ship.thrusting = true;
    spawnExhaust(state);
  } else ship.thrusting = false;
  if (input.left) ship.angle -= 3.4 * dt * (ship.id === 'dart' ? 1.3 : 1);
  if (input.right) ship.angle += 3.4 * dt * (ship.id === 'dart' ? 1.3 : 1);
  if (input.brake) { ship.vx *= Math.pow(0.12, dt); ship.vy *= Math.pow(0.12, dt); }

  // --- gravity wells: each world's pull, gentle but real ---
  for (const w of sys.worlds) {
    const p = worldPos(w);
    const d = dist(ship.x, ship.y, p.x, p.y);
    const accel = 40000 * (w.r / 22) / Math.max(d * d, 150 * 150);
    ship.vx += ((p.x - ship.x) / Math.max(d, 1)) * accel * dt;
    ship.vy += ((p.y - ship.y) / Math.max(d, 1)) * accel * dt;
  }

  // --- drag, integrate, clamp to the map ---
  ship.vx *= Math.pow(1 - CFG.drag, dt * 10);
  ship.vy *= Math.pow(1 - CFG.drag, dt * 10);
  ship.x = clamp(ship.x + ship.vx * dt, 20, CFG.worldW - 20);
  ship.y = clamp(ship.y + ship.vy * dt, 20, CFG.worldH - 20);
  if (ship.x <= 21 || ship.x >= CFG.worldW - 21) ship.vx *= -0.4;
  if (ship.y <= 21 || ship.y >= CFG.worldH - 21) ship.vy *= -0.4;

  // --- autopilot: click a world, the ship steers itself there ---
  if (state.autoTarget && hasUpgrade(state, 'auto')) {
    const p = worldPos(state.autoTarget);
    const d = dist(ship.x, ship.y, p.x, p.y);
    if (d < 60) state.autoTarget = null;
    else {
      const want = Math.atan2(p.y - ship.y, p.x - ship.x);
      let diff = want - ship.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      ship.angle += clamp(diff, -2.2 * dt, 2.2 * dt);
      if (Math.abs(diff) < 0.6 && state.fuel > 0) {
        ship.vx += Math.cos(ship.angle) * thrust * 0.7 * dt;
        ship.vy += Math.sin(ship.angle) * thrust * 0.7 * dt;
        state.fuel = Math.max(0, state.fuel - CFG.burnRate * 0.6 * dt);
        ship.thrusting = true;
      }
    }
  }

  // --- Bussard scoop: a slow fuel trickle while moving ---
  if (hasUpgrade(state, 'scoop')) state.fuel = clamp(state.fuel + 0.5 * dt, 0, maxFuel(state));

  // --- asteroids drift; hits cost hull ---
  for (const r of state.rocks) {
    r.x += r.vx * dt; r.y += r.vy * dt; r.a += r.spin * dt;
    if (r.x < 0) r.x = CFG.worldW; if (r.x > CFG.worldW) r.x = 0;
    if (r.y < 0) r.y = CFG.worldH; if (r.y > CFG.worldH) r.y = 0;
    const d = dist(ship.x, ship.y, r.x, r.y);
    if (d < r.r + 12) {
      state.hull -= CFG.rockDamage * (hasUpgrade(state, 'hull') ? 0.4 : 1);
      state.stats.rocksHit++;
      ship.vx += ((ship.x - r.x) / Math.max(d, 1)) * 120;
      ship.vy += ((ship.y - r.y) / Math.max(d, 1)) * 120;
      r.x += (r.x - ship.x) * 0.5; r.y += (r.y - ship.y) * 0.5;
      logLine(state, 'ROCK STRIKE — hull ' + Math.max(0, Math.round(state.hull)), 'warn');
      burst(state, ship.x, ship.y, '#c98a4b', 14);
    }
  }

  // --- solar flare front sweeps the map, then passes ---
  state.flareT -= dt;
  if (state.flareT <= 0 && state.flareX < -100) {
    state.flareX = -80;
    logLine(state, 'SOLAR FLARE INBOUND — shelter or ride it out.', 'warn');
  }
  if (state.flareX > -100) {
    state.flareX += CFG.flareSpeed * dt;
    const inFlare = Math.abs(ship.x - state.flareX) < 90;
    if (inFlare) {
      state.hull -= CFG.flareDamage * (hasUpgrade(state, 'shield') ? 0.5 : 1) * dt;
      if (state.surveyTarget) awardFeat(state, 'f3');
    }
    if (state.flareX > CFG.worldW + 200) { state.flareX = -9999; state.flareT = CFG.flarePeriod; state.stats.flaresSurvived++; }
  }

  // --- surveying: hold near a world, watch the ring fill ---
  let near = null, nearD = Infinity;
  for (const w of sys.worlds) {
    const p = worldPos(w);
    const d = dist(ship.x, ship.y, p.x, p.y) - w.r;
    if (d < nearD) { nearD = d; near = w; }
  }
  const speed = Math.hypot(ship.vx, ship.vy);
  if (near && nearD < surveyRange(state) && speed < 60 && !state.surveyed[near.id]) {
    state.surveyTarget = near;
    state.surveyProgress += dt / (CFG.surveyTime * (hasUpgrade(state, 'cooler') ? 0.5 : 1));
    if (Math.random() < dt * 8) burst(state, ship.x + (Math.random() - 0.5) * 40, ship.y + (Math.random() - 0.5) * 40, '#4dc9ff', 1);
    if (state.surveyProgress >= 1) {
      state.surveyProgress = 0;
      surveyWorld(state, near);
      state.surveyTarget = null;
    }
  } else {
    state.surveyTarget = null;
    state.surveyProgress = Math.max(0, state.surveyProgress - dt * 0.4);
  }

  // --- docking at Hearth station: refuel, repair, sell ---
  const hearth = sys.worlds.find((w) => w.id === 'hearth');
  if (hearth) {
    const p = worldPos(hearth);
    if (dist(ship.x, ship.y, p.x, p.y) < CFG.stationRadius && speed < 40) {
      if (!state.docked) { state.docked = true; dockAtStation(state); }
    } else state.docked = false;
  }

  // --- scan pulse (E): pings every world in range into the log ---
  if (input.scanPulse) {
    input.scanPulse = false;
    state.scanFlash = 1;
    let found = 0;
    for (const w of sys.worlds) {
      const p = worldPos(w);
      if (dist(ship.x, ship.y, p.x, p.y) < 520) { found++; }
    }
    logLine(state, 'SCAN — ' + found + ' bodies in range. Nearest: ' + (near ? near.name + ' ' + Math.round(nearD) + 'u' : 'none'), 'info');
  }
  if (state.scanFlash > 0) state.scanFlash -= dt * 2;

  // --- particles decay ---
  for (const pt of state.particles) { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.life -= dt; }
  state.particles = state.particles.filter((pt) => pt.life > 0);

  // --- hull zero: towed home, season ends in a debrief ---
  if (state.hull <= 0) {
    state.hull = 0;
    state.debrief = { title: 'SHIP LOST', body: 'The ' + shipDefName(state) + ' was towed home in pieces. The chart keeps what you found: ' + Object.keys(state.surveyed).length + ' worlds surveyed, ' + state.contractsDone.length + ' contracts paid.' };
    state.screen = 'debrief';
  }
  // --- out of fuel, adrift: a rescue tug finds you ---
  if (state.fuel <= 0 && speed < 5 && !state.docked) {
    state.fuel = 25; state.credits = Math.max(0, state.credits - 40);
    logLine(state, 'RESCUE TUG — out of fuel, towed to Hearth. -40 cr.', 'warn');
    const hp = worldPos(hearth || sys.worlds[0]);
    ship.x = hp.x + 120; ship.y = hp.y; ship.vx = 0; ship.vy = 0;
  }
}

function shipDefName(state) { return state.ship.name; }

function spawnExhaust(state) {
  const s = state.ship;
  state.particles.push({
    x: s.x - Math.cos(s.angle) * 16, y: s.y - Math.sin(s.angle) * 16,
    vx: -Math.cos(s.angle) * 60 + (Math.random() - 0.5) * 20,
    vy: -Math.sin(s.angle) * 60 + (Math.random() - 0.5) * 20,
    life: 0.5, size: 3, color: '#ffb347',
  });
  if (state.particles.length > 220) state.particles.splice(0, state.particles.length - 220);
}

export function burst(state, x, y, color, n) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, sp = 30 + Math.random() * 90;
    state.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.4 + Math.random() * 0.5, size: 2 + Math.random() * 3, color });
  }
}
