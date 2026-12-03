// Astral Chart — game state: resources, fleet, career, log, flight.
// Pure state + transitions; rendering lives in render.js, input in input.js.
import { SYSTEMS, SHIPS, UPGRADES, CONTRACTS, RANKS, FEATS } from './data.js';
import { CFG, clamp } from './config.js';

export function newState() {
  return {
    screen: 'title', // title | hangar | map | flight | debrief
    sysIndex: 0,
    ship: { ...SHIPS[0], x: 0, y: 0, vx: 0, vy: 0, angle: -Math.PI / 2, thrusting: false },
    ownedShips: ['kestrel'],
    upgrades: [],
    credits: 120,
    fuel: 100, hull: 100,
    cargo: { he3: 0, ore: 0, bio: 0, data: 0 },
    cargoMax: 60,
    surveyed: {},          // world id -> true
    contractsDone: [],
    activeContract: null,
    log: [],
    feats: [],
    season: 1,
    flightTime: 0,
    contractTimer: 0,
    surveyProgress: 0,
    surveyTarget: null,
    flareT: 0,             // time until next flare front
    flareX: -9999,         // flare front x position (world units)
    rocks: [],
    particles: [],
    message: '',
    messageT: 0,
    systemsVisited: [0],
    worldsThisFlight: 0,
    debrief: null,
    paused: false,
    muted: false,
    stats: { surveys: 0, jumps: 0, rocksHit: 0, flaresSurvived: 0 },
  };
}

export function shipDef(state) { return SHIPS.find((s) => s.id === state.ship.id); }
export function systemDef(state) { return SYSTEMS[state.sysIndex]; }
export function hasUpgrade(state, id) { return state.upgrades.includes(id); }

export function maxFuel(state) {
  let m = shipDef(state).maxFuel + (hasUpgrade(state, 'tank') ? 40 : 0);
  return m;
}
export function thrustOf(state) {
  return shipDef(state).thrust * (hasUpgrade(state, 'engine') ? 1.18 : 1);
}
export function scanRange(state) {
  let r = shipDef(state).scan + (hasUpgrade(state, 'scanner') ? 70 : 0);
  if (hasUpgrade(state, 'probe')) r *= 1.5;
  return r;
}
export function surveyRange(state) {
  return CFG.surveyRange * (hasUpgrade(state, 'probe') ? 1.5 : 1);
}
export function cargoMax(state) {
  return shipDef(state).cargo + (hasUpgrade(state, 'cargo') ? 50 : 0);
}
export function maxHull(state) {
  return shipDef(state).hull + (hasUpgrade(state, 'hull') ? 60 : 0);
}
export function cargoUsed(state) {
  return state.cargo.he3 + state.cargo.ore + state.cargo.bio + state.cargo.data;
}

export function rankOf(state) {
  const n = Object.keys(state.surveyed).length;
  let rank = RANKS[0];
  for (const r of RANKS) if (n >= r.at) rank = r;
  return { rank, count: n };
}

export function logLine(state, text, kind = 'info') {
  state.log.unshift({ t: state.flightTime, text, kind });
  if (state.log.length > 14) state.log.length = 14;
}

export function awardFeat(state, id) {
  if (state.feats.includes(id)) return;
  state.feats.push(id);
  const f = FEATS.find((x) => x.id === id);
  if (f) logLine(state, 'FEAT — ' + f.name + ': ' + f.desc, 'feat');
}

export function surveyWorld(state, world) {
  if (state.surveyed[world.id]) return false;
  state.surveyed[world.id] = true;
  state.stats.surveys++;
  state.worldsThisFlight++;
  const yieldAmt = Math.round(world.resAmt * (hasUpgrade(state, 'vault') ? 1.5 : 1));
  if (world.res !== 'fuel') {
    const room = cargoMax(state) - cargoUsed(state);
    const take = Math.min(yieldAmt, Math.max(0, room));
    state.cargo[world.res] += take;
  } else {
    state.fuel = clamp(state.fuel + 40, 0, maxFuel(state));
  }
  logLine(state, 'SURVEYED ' + world.name + ' — ' + world.survey, 'find');
  if (world.res !== 'fuel') logLine(state, '+' + yieldAmt + ' ' + world.res.toUpperCase() + ' stowed (' + world.kind + ')', 'res');
  awardFeat(state, 'f1');
  if (state.worldsThisFlight >= 3) awardFeat(state, 'f7');
  if (cargoUsed(state) >= cargoMax(state)) awardFeat(state, 'f5');
  if (Object.keys(state.surveyed).length >= 10) awardFeat(state, 'f11');
  if (Object.keys(state.surveyed).length >= 12) awardFeat(state, 'f12');
  checkContract(state, world);
  return true;
}

export function checkContract(state, world) {
  const c = state.activeContract;
  if (!c) return;
  const def = CONTRACTS.find((x) => x.id === c);
  if (!def) return;
  const done = def.id === 'c12'
    ? Object.keys(state.surveyed).length >= 12
    : state.surveyed[def.world];
  if (!done) return;
  if (def.id === 'c2' && state.cargo.ore < 20) { logLine(state, 'Contract needs 20 ORE in hold.', 'warn'); return; }
  if (def.id === 'c4' && state.cargo.bio < 20) { logLine(state, 'Contract needs 20 BIO in hold.', 'warn'); return; }
  if (def.id === 'c8' && state.cargo.he3 < 25) { logLine(state, 'Contract needs 25 He-3 in hold.', 'warn'); return; }
  state.credits += def.pay;
  state.contractsDone.push(def.id);
  state.activeContract = null;
  logLine(state, 'CONTRACT PAID +' + def.pay + ' cr — ' + def.title, 'pay');
  if (state.contractTimer < 90) awardFeat(state, 'f10');
  if (state.fuel >= 60) awardFeat(state, 'f2');
}

export function sellCargo(state) {
  const prices = { he3: 6, ore: 3, bio: 4, data: 5 };
  let gain = 0;
  for (const k of Object.keys(prices)) { gain += state.cargo[k] * prices[k]; state.cargo[k] = 0; }
  if (gain > 0) { state.credits += gain; logLine(state, 'Sold survey cargo +' + gain + ' cr at Hearth.', 'pay'); }
  return gain;
}

export function dockAtStation(state) {
  sellCargo(state);
  const fuelNeed = Math.round(maxFuel(state) - state.fuel);
  const fuelCost = Math.min(state.credits, fuelNeed * CFG.refuelPrice);
  const bought = Math.floor(fuelCost / CFG.refuelPrice);
  state.fuel += bought; state.credits -= bought * CFG.refuelPrice;
  const hullNeed = Math.round(maxHull(state) - state.hull);
  const repCost = Math.min(state.credits, hullNeed * CFG.repairPrice);
  const fixed = Math.floor(repCost / CFG.repairPrice);
  state.hull += fixed; state.credits -= fixed * CFG.repairPrice;
  if (bought > 0 || fixed > 0) logLine(state, 'Docked: +' + bought + ' fuel, +' + fixed + ' hull.', 'info');
}

export function jumpSystem(state, index) {
  if (index === state.sysIndex) return false;
  if (state.fuel < CFG.jumpCost) { state.message = 'Need ' + CFG.jumpCost + ' fuel to jump systems.'; state.messageT = 3; return false; }
  state.fuel -= CFG.jumpCost;
  state.sysIndex = index;
  state.stats.jumps++;
  if (!state.systemsVisited.includes(index)) state.systemsVisited.push(index);
  if (state.systemsVisited.length >= 3) awardFeat(state, 'f6');
  resetFlight(state);
  logLine(state, 'Jumped to ' + SYSTEMS[index].name + ' — ' + SYSTEMS[index].blurb, 'info');
  return true;
}

export function resetFlight(state) {
  const sys = SYSTEMS[state.sysIndex];
  const station = sys.worlds.find((w) => w.id === 'hearth');
  const start = station || sys.worlds[0];
  state.ship.x = start.x / 100 * CFG.worldW * 0.0 + 300;
  state.ship.y = CFG.worldH / 2;
  state.ship.vx = 0; state.ship.vy = 0; state.ship.angle = 0;
  state.flareT = CFG.flarePeriod * 0.6;
  state.flareX = -9999;
  state.surveyProgress = 0; state.surveyTarget = null;
  state.worldsThisFlight = 0;
  state.flightTime = 0; state.contractTimer = 0;
  buildRocks(state);
}

export function buildRocks(state) {
  // Deterministic asteroid belt between the inner and outer worlds.
  const sys = SYSTEMS[state.sysIndex];
  const rnd = (state.sysIndex + 1) * 7919 + 13;
  let seed = rnd;
  const next = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  state.rocks = [];
  for (let i = 0; i < 26; i++) {
    const a = next() * Math.PI * 2;
    const r = 420 + next() * 260;
    state.rocks.push({
      x: CFG.worldW * 0.5 + Math.cos(a) * r,
      y: CFG.worldH * 0.5 + Math.sin(a) * r * 0.7,
      r: 9 + next() * 16, vx: (next() - 0.5) * 8, vy: (next() - 0.5) * 8,
      spin: (next() - 0.5) * 0.6, a: next() * Math.PI * 2,
    });
  }
  void sys;
}

export function worldPos(world) {
  return { x: (world.x / 1) * CFG.worldW * 0.96 + 60, y: world.y * CFG.worldH * 0.96 + 40 };
}
