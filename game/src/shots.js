// Astral Chart — deterministic staging for screenshots (?shot=...&seed=...).
// Each shot puts the game in a readable, information-rich moment: the ship
// on a map, worlds worth reaching, resource figures, and a discovery log.
// Nothing here runs in normal play; it only answers the ?shot= query.
import { SYSTEMS, CONTRACTS } from './data.js';
import { worldPos, logLine } from './state.js';

export function stageShot(state, shot, seed) {
  void seed;
  if (shot === 'cover') {
    state.screen = 'title';
    return;
  }
  if (shot === 'hangar') {
    state.screen = 'hangar';
    state.credits = 640;
    state.ownedShips = ['kestrel', 'mule', 'dart'];
    state.upgrades = ['tank', 'scanner', 'cargo', 'shield', 'engine', 'probe'];
    state.feats = ['f1', 'f2', 'f5'];
    state.surveyed = { cinder: true, kiln: true, ashfall: true, brine: true, kelp: true };
    state.contractsDone = ['c1', 'c2'];
    return;
  }
  if (shot === 'survey') {
    state.sysIndex = 1; // Tidewater Reach
    state.screen = 'flight';
    state.credits = 410;
    state.fuel = 74; state.hull = 88;
    state.cargo = { he3: 0, ore: 12, bio: 26, data: 18 };
    state.activeContract = 'c4';
    state.contractTimer = 132;
    state.flightTime = 214;
    state.surveyed = { cinder: true, kiln: true, ashfall: true };
    const p = worldPos(SYSTEMS[1].worlds[0]); // BRINE
    state.ship.x = p.x - 120; state.ship.y = p.y - 60;
    state.ship.vx = 4; state.ship.vy = 2; state.ship.angle = 0.5;
    state.surveyProgress = 0.35;
    logLine(state, 'SCAN — 3 bodies in range. Nearest: BRINE 74u', 'info');
    logLine(state, 'SURVEYED KELP SHELF — The kelp spells out prime numbers.', 'find');
    logLine(state, '+44 BIO stowed (Shallow sea)', 'res');
    logLine(state, 'CONTRACT PAID +140 cr — Prime kelp', 'pay');
    logLine(state, 'SOLAR FLARE INBOUND — shelter or ride it out.', 'warn');
    logLine(state, 'FEAT — First Light: Complete your first survey', 'feat');
    return;
  }
  // Default: 'flight' — mid-route in Ember Gate, chasing CINDER.
  state.sysIndex = 0;
  state.screen = 'flight';
  state.credits = 340;
  state.fuel = 68; state.hull = 92;
  state.cargo = { he3: 0, ore: 24, bio: 12, data: 8 };
  state.activeContract = 'c1';
  state.contractTimer = 87;
  state.flightTime = 156;
  state.surveyed = { kiln: true };
  const p = worldPos(SYSTEMS[0].worlds[0]); // CINDER
  state.ship.x = p.x - 260; state.ship.y = p.y - 130;
  state.ship.vx = 55; state.ship.vy = 28; state.ship.angle = 0.46;
  state.flareX = 2100;
  logLine(state, 'SURVEYED KILN — Smelter ghosts still warm the rock.', 'find');
  logLine(state, '+35 ORE stowed (Foundry moon)', 'res');
  logLine(state, 'Contract accepted: Glass dune census — Survey CINDER (90 cr).', 'pay');
  logLine(state, 'SCAN — 2 bodies in range. Nearest: CINDER 212u', 'info');
  logLine(state, 'ROCK STRIKE — hull 92', 'warn');
}
