// Astral Chart — game loop and screen flow: title, hangar, star map,
// flight, debrief. Wires input, physics, rendering and sound together.
import { CFG } from './config.js';
import { SYSTEMS, SHIPS, UPGRADES, CONTRACTS } from './data.js';
import { newState, resetFlight, jumpSystem, logLine, worldPos, cargoMax, cargoUsed, maxFuel, maxHull, hasUpgrade, awardFeat, rankOf } from './state.js';
import { stepFlight } from './physics.js';
import { createInput, pressed, takeClick } from './input.js';
import { createAudio } from './audio.js';
import { drawFlight, drawTitle, drawHangar, drawMap, drawDebrief } from './render.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');
const state = newState();
window.__astralState = state; // debug hook for play-testing
const input = createInput(canvas);
const audio = createAudio();
resetFlight(state);
logLine(state, 'Meridian Survey — season 1. Hearth Station, Ember Gate.', 'info');
logLine(state, 'Take a contract (M), fly out, survey worlds, come home rich.', 'info');

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

// --- deterministic staging for screenshots: ?shot=cover|flight|survey|hangar ---
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) stageShot(state, shot, Number(params.get('seed') || 7));

let last = performance.now();
let acc = 0;

function announce(msg) { if (statusEl) statusEl.textContent = msg; }

function clickHangar(c) {
  // Ships row.
  for (let i = 0; i < SHIPS.length; i++) {
    const x = 36 + i * 305, y = 84;
    if (c.x >= x && c.x <= x + 285 && c.y >= y && c.y <= y + 150) {
      const s = SHIPS[i];
      if (state.ownedShips.includes(s.id)) {
        state.ship = { ...s, x: state.ship.x, y: state.ship.y, vx: 0, vy: 0, angle: state.ship.angle, thrusting: false };
        state.fuel = Math.min(state.fuel, maxFuel(state));
        state.hull = Math.min(state.hull, maxHull(state));
        audio.blip();
        if (state.ownedShips.length >= 3) awardFeat(state, 'f9');
      } else if (state.credits >= s.cost) {
        state.credits -= s.cost;
        state.ownedShips.push(s.id);
        logLine(state, 'Bought the ' + s.name + ' for ' + s.cost + ' cr.', 'pay');
        audio.coin();
      } else { state.message = 'Not enough credits for the ' + s.name + '.'; state.messageT = 3; }
      return;
    }
  }
  // Upgrades grid.
  for (let i = 0; i < UPGRADES.length; i++) {
    const col = i % 4, row = Math.floor(i / 4);
    const x = 36 + col * 305, y = 284 + row * 62;
    if (c.x >= x && c.x <= x + 285 && c.y >= y && c.y <= y + 52) {
      const u = UPGRADES[i];
      if (state.upgrades.includes(u.id)) return;
      if (state.credits >= u.cost) {
        state.credits -= u.cost;
        state.upgrades.push(u.id);
        logLine(state, 'Installed ' + u.name + ' (' + u.cost + ' cr).', 'pay');
        audio.coin();
        if (state.upgrades.length >= 5) awardFeat(state, 'f8');
      } else { state.message = 'Not enough credits for ' + u.name + '.'; state.messageT = 3; }
      return;
    }
  }
}

function clickMap(c) {
  for (let i = 0; i < SYSTEMS.length; i++) {
    const x = 60 + i * 400, y = 92;
    if (c.x >= x && c.x <= x + 360 && c.y >= y && c.y <= y + 250) {
      if (i !== state.sysIndex) { jumpSystem(state, i); audio.blip(); }
      return;
    }
  }
  // Contract board rows.
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 6; i++) {
      const x = 76 + i * 192, y = row === 0 ? 386 : 424;
      if (c.x >= x && c.x <= x + 185 && c.y >= y && c.y <= y + 30) {
        const idx = row * 6 + i;
        const ct = CONTRACTS[idx];
        if (!ct || state.contractsDone.includes(ct.id)) return;
        state.activeContract = ct.id;
        state.contractTimer = 0;
        logLine(state, 'Contract accepted: ' + ct.title + ' — ' + ct.need + ' (' + ct.pay + ' cr).', 'pay');
        audio.coin();
        return;
      }
    }
  }
}

function clickFlight(c) {
  // Click a world in flight: with autopilot, fly there; otherwise just note it.
  const cam = currentCam;
  if (!cam) return;
  const sys = SYSTEMS[state.sysIndex];
  for (const wd of sys.worlds) {
    const p = worldPos(wd);
    const sx = p.x - cam.x, sy = p.y - cam.y;
    if (Math.hypot(c.x - sx, c.y - sy) < wd.r + 22) {
      if (hasUpgrade(state, 'auto')) {
        state.autoTarget = wd;
        logLine(state, 'Autopilot set: ' + wd.name + '.', 'info');
      } else {
        state.message = wd.name + ' — ' + wd.kind + '. ' + wd.danger + ' (Autopilot upgrade flies you there.)';
        state.messageT = 4;
      }
      audio.blip();
      return;
    }
  }
}

let currentCam = null;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const w = canvas.width, h = canvas.height;
  const click = takeClick(input);

  if (pressed(input, 'KeyM') && state.screen !== 'title') {
    state.screen = state.screen === 'map' ? 'flight' : 'map';
    audio.blip();
  }
  if (pressed(input, 'KeyH') && state.screen !== 'title') {
    state.screen = state.screen === 'hangar' ? 'flight' : 'hangar';
    audio.blip();
  }
  if (pressed(input, 'KeyP') && state.screen === 'flight') state.paused = !state.paused;
  if (pressed(input, 'Enter')) {
    if (state.screen === 'title') { state.screen = 'flight'; announce('Flight. Fly to a world and survey it.'); }
    else if (state.screen === 'debrief') {
      state.season++;
      state.screen = 'flight';
      state.hull = maxHull(state);
      state.fuel = maxFuel(state);
      state.ship.x = 300; state.ship.y = 800; state.ship.vx = 0; state.ship.vy = 0;
      logLine(state, 'Season ' + state.season + ' begins. The Reach is still out there.', 'info');
    } else if (state.screen === 'hangar' || state.screen === 'map') state.screen = 'flight';
  }
  if (pressed(input, 'Escape')) {
    if (state.screen === 'map' || state.screen === 'hangar') state.screen = 'flight';
    else if (state.screen === 'flight') state.screen = 'map';
  }
  if (pressed(input, 'Digit1')) jumpSystem(state, 0);
  if (pressed(input, 'Digit2')) jumpSystem(state, 1);
  if (pressed(input, 'Digit3')) jumpSystem(state, 2);

  if (click) {
    if (state.screen === 'title') state.screen = 'flight';
    else if (state.screen === 'hangar') clickHangar(click);
    else if (state.screen === 'map') clickMap(click);
    else if (state.screen === 'flight') clickFlight(click);
    else if (state.screen === 'debrief') { /* Enter starts the next season */ }
  }

  if (state.screen === 'flight' && !state.paused) {
    stepFlight(state, input, dt);
    audio.setHum(input.up && state.fuel > 0);
    if (state.surveyTarget && state.surveyProgress > 0.02 && Math.random() < dt * 2) audio.scan();
  } else {
    audio.setHum(false);
  }

  // Render.
  if (state.screen === 'title') drawTitle(ctx, state, w, h);
  else if (state.screen === 'hangar') drawHangar(ctx, state, w, h);
  else if (state.screen === 'map') drawMap(ctx, state, w, h);
  else if (state.screen === 'debrief') drawDebrief(ctx, state, w, h);
  else currentCam = drawFlight(ctx, state, w, h);

  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
