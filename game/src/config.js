// Astral Chart — tuning constants and the seeded random helper.
export const CFG = {
  worldW: 2600, worldH: 1600, // flight space per system, in world units
  drag: 0.12,                 // velocity damping per second
  burnRate: 2.2,              // fuel per second at full thrust
  surveyRange: 150,           // base distance to survey a world
  surveyTime: 4.0,            // seconds holding still to complete a survey
  flarePeriod: 55,            // seconds between solar flare fronts
  flareSpeed: 55,             // flare front speed across the map
  flareDamage: 9,             // hull per second inside a flare
  rockDamage: 14,             // hull per asteroid hit
  stationRadius: 90,          // dock / refuel radius around Hearth
  jumpCost: 15,               // fuel to jump between systems
  refuelPrice: 1,             // credits per unit of fuel
  repairPrice: 2,             // credits per hull point
};

// Deterministic RNG (mulberry32) so staged screenshots are reproducible.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
export function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }
export function fmtClock(sec) {
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}
