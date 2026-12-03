// Astral Chart — game data: the Vela Reach, its worlds, ships, upgrades,
// contracts and feats. All fiction is original: invented names, places and
// factions of the Meridian Survey, a small charting cooperative.
export const SYSTEMS = [
  {
    id: 'ember', name: 'EMBER GATE', color: '#ff9a4d', x: 0.18, y: 0.42,
    blurb: 'Inner system. A tired orange dwarf, furnace worlds and old mines.',
    worlds: [
      { id: 'cinder', name: 'CINDER', kind: 'Furnace world', x: 0.30, y: 0.30, r: 26, color: '#e8632c', temp: '812 K', res: 'ore', resAmt: 42, danger: 'Solar flares scour the day side.', survey: 'Glass dunes remember a river.' },
      { id: 'kiln', name: 'KILN', kind: 'Foundry moon', x: 0.52, y: 0.62, r: 18, color: '#c98a4b', temp: '388 K', res: 'ore', resAmt: 35, danger: 'Debris ring from the old smelter.', survey: 'Smelter ghosts still warm the rock.' },
      { id: 'ashfall', name: 'ASHFALL', kind: 'Ash plain', x: 0.72, y: 0.28, r: 22, color: '#8d8578', temp: '301 K', res: 'data', resAmt: 30, danger: 'Ash storms cut visibility to zero.', survey: 'A beacon answers in a dead language.' },
      { id: 'hearth', name: 'HEARTH STATION', kind: 'Survey station', x: 0.14, y: 0.70, r: 16, color: '#7fd4ff', temp: 'Dock', res: 'fuel', resAmt: 0, danger: 'Home berth. Fuel, repairs, contracts.', survey: 'The smell of coffee and ozone.' },
    ],
  },
  {
    id: 'tide', name: 'TIDEWATER REACH', color: '#4dc9ff', x: 0.52, y: 0.45,
    blurb: 'Blue giant, ocean moons and a drowned relay chain.',
    worlds: [
      { id: 'brine', name: 'BRINE', kind: 'Ocean moon', x: 0.28, y: 0.55, r: 24, color: '#2f7fd0', temp: '276 K', res: 'bio', resAmt: 48, danger: 'Tide surge under thin ice.', survey: 'Something glows beneath the ice.' },
      { id: 'kelp', name: 'KELP SHELF', kind: 'Shallow sea', x: 0.55, y: 0.30, r: 20, color: '#3fae8a', temp: '289 K', res: 'bio', resAmt: 44, danger: 'Kelp forests snag low passes.', survey: 'The kelp spells out prime numbers.' },
      { id: 'relay', name: 'DROWNED RELAY', kind: 'Sunken array', x: 0.74, y: 0.66, r: 15, color: '#9fb6c9', temp: '271 K', res: 'data', resAmt: 52, danger: 'The array still broadcasts static.', survey: 'Relay logs name a fourth system.' },
      { id: 'gull', name: 'GULL ROCK', kind: 'Storm islet', x: 0.44, y: 0.78, r: 17, color: '#b8a06a', temp: '295 K', res: 'ore', resAmt: 33, danger: 'Perpetual squall line.', survey: 'Gulls nest in a crashed skiff.' },
    ],
  },
  {
    id: 'verge', name: 'THE PALE VERGE', color: '#c9a7ff', x: 0.85, y: 0.42,
    blurb: 'Far dark. A white dwarf, ice giants and things left behind.',
    worlds: [
      { id: 'pale', name: 'PALE', kind: 'Ice giant', x: 0.30, y: 0.32, r: 30, color: '#a8c8e8', temp: '71 K', res: 'he3', resAmt: 60, danger: 'Methane storms, no daylight.', survey: 'Rings hum at 41 hertz.' },
      { id: 'hollow', name: 'HOLLOW', kind: 'Hollow moon', x: 0.58, y: 0.60, r: 19, color: '#d8d2c4', temp: '96 K', res: 'data', resAmt: 58, danger: 'The moon rings like a bell.', survey: 'Inside: corridors, no doors.' },
      { id: 'wreck', name: 'THE LONG WRECK', kind: 'Derelict ark', x: 0.76, y: 0.30, r: 16, color: '#8a7f70', temp: 'Cold', res: 'ore', resAmt: 55, danger: 'The ark drifts through its own debris.', survey: 'A garden grows in the dark.' },
      { id: 'lantern', name: 'LANTERN', kind: 'Ice comet', x: 0.46, y: 0.80, r: 14, color: '#cfe8ff', temp: '54 K', res: 'he3', resAmt: 50, danger: 'Outgassing jets shove ships aside.', survey: 'The comet keeps a slow appointment.' },
    ],
  },
];

export const SHIPS = [
  { id: 'kestrel', name: 'KESTREL', role: 'Survey scout', thrust: 150, maxFuel: 100, cargo: 60, scan: 130, hull: 100, turn: 3.4, color: '#ffd166', cost: 0, blurb: 'Quick, light, honest. The Survey default.' },
  { id: 'mule', name: 'LONGHAUL MULE', role: 'Hauler', thrust: 105, maxFuel: 150, cargo: 140, scan: 95, hull: 160, turn: 2.4, color: '#f4845f', cost: 220, blurb: 'Slow as rent day, carries a whole season.' },
  { id: 'dart', name: 'NEEDLE DART', role: 'Courier', thrust: 215, maxFuel: 80, cargo: 35, scan: 110, hull: 70, turn: 4.4, color: '#7ef0c1', cost: 320, blurb: 'Outruns weather. Forgives nothing.' },
  { id: 'bulwark', name: 'AEGIS BULWARK', role: 'Storm rider', thrust: 125, maxFuel: 120, cargo: 80, scan: 120, hull: 220, turn: 2.8, color: '#8ab4ff', cost: 420, blurb: 'Built to sit inside a flare and take notes.' },
];

export const UPGRADES = [
  { id: 'tank', name: 'Drop Tanks', desc: '+40 max fuel', cost: 60, apply: 'fuel' },
  { id: 'engine', name: 'Tuned Nozzles', desc: '+18% thrust, -10% burn', cost: 90, apply: 'thrust' },
  { id: 'scanner', name: 'Longeye Array', desc: '+70 scan range', cost: 80, apply: 'scan' },
  { id: 'cargo', name: 'Rack Extension', desc: '+50 cargo', cost: 70, apply: 'cargo' },
  { id: 'shield', name: 'Flare Shielding', desc: 'Halves flare damage', cost: 110, apply: 'shield' },
  { id: 'hull', name: 'Whipple Plating', desc: '+60 hull, rock-proof', cost: 100, apply: 'hull' },
  { id: 'scoop', name: 'Bussard Scoop', desc: 'Slow fuel trickle in flight', cost: 130, apply: 'scoop' },
  { id: 'auto', name: 'Autopilot', desc: 'Click a world to fly there', cost: 120, apply: 'auto' },
  { id: 'probe', name: 'Probe Bay', desc: 'Survey from 1.5x range', cost: 95, apply: 'probe' },
  { id: 'cooler', name: 'Cryo Coolant', desc: 'Survey twice as fast', cost: 85, apply: 'cooler' },
  { id: 'beacon', name: 'Wayfarer Beacon', desc: 'Free return jump to station', cost: 150, apply: 'beacon' },
  { id: 'vault', name: 'Sample Vault', desc: 'Survey yields +50%', cost: 140, apply: 'vault' },
];

export const CONTRACTS = [
  { id: 'c1', sys: 'ember', world: 'cinder', title: 'Glass dune census', pay: 90, need: 'Survey CINDER', flavor: 'Count the dunes. All of them.' },
  { id: 'c2', sys: 'ember', world: 'kiln', title: 'Smelter salvage', pay: 110, need: 'Survey KILN, bring 20 ore', flavor: 'The old smelter owes us rent.' },
  { id: 'c3', sys: 'ember', world: 'ashfall', title: 'Dead-language beacon', pay: 130, need: 'Survey ASHFALL', flavor: 'Translate the thing that answers.' },
  { id: 'c4', sys: 'tide', world: 'brine', title: 'Under-ice glow', pay: 150, need: 'Survey BRINE, bring 20 bio', flavor: 'Find what lights the deep.' },
  { id: 'c5', sys: 'tide', world: 'kelp', title: 'Prime kelp', pay: 140, need: 'Survey KELP SHELF', flavor: 'The kelp is counting. Count back.' },
  { id: 'c6', sys: 'tide', world: 'relay', title: 'Drowned relay logs', pay: 170, need: 'Survey DROWNED RELAY', flavor: 'Drain the logs, keep the static.' },
  { id: 'c7', sys: 'tide', world: 'gull', title: 'Skiff recovery', pay: 120, need: 'Survey GULL ROCK', flavor: 'Bring the gulls a postcard.' },
  { id: 'c8', sys: 'verge', world: 'pale', title: 'Ring hum study', pay: 200, need: 'Survey PALE, bring 25 He-3', flavor: 'Record the 41-hertz hum.' },
  { id: 'c9', sys: 'verge', world: 'hollow', title: 'Corridors, no doors', pay: 230, need: 'Survey HOLLOW', flavor: 'Map the inside. Do not knock.' },
  { id: 'c10', sys: 'verge', world: 'wreck', title: 'Ark garden', pay: 210, need: 'Survey THE LONG WRECK', flavor: 'Taste nothing. Photograph everything.' },
  { id: 'c11', sys: 'verge', world: 'lantern', title: 'Comet appointment', pay: 190, need: 'Survey LANTERN', flavor: 'Be there when it keeps its date.' },
  { id: 'c12', sys: 'ember', world: 'hearth', title: 'The Long Survey', pay: 400, need: 'Survey all 12 worlds', flavor: 'Chart the whole Reach. Come home.' },
];

export const RANKS = [
  { at: 0, name: 'PROBATIONER', note: 'First flight out of Hearth.' },
  { at: 3, name: 'SURVEYOR', note: 'Three worlds charted.' },
  { at: 6, name: 'CARTOGRAPHER', note: 'Half the Reach on your chart.' },
  { at: 9, name: 'MASTER SURVEYOR', note: 'Nine worlds. The Reach knows you.' },
  { at: 12, name: 'MASTER OF THE REACH', note: 'Every world charted. The Long Survey is done.' },
];

export const FEATS = [
  { id: 'f1', name: 'First Light', desc: 'Complete your first survey' },
  { id: 'f2', name: 'Fuel Miser', desc: 'Finish a contract with 60+ fuel left' },
  { id: 'f3', name: 'Storm Rider', desc: 'Survey during a solar flare' },
  { id: 'f4', name: 'Rock Dodger', desc: 'Cross the belt without a scratch' },
  { id: 'f5', name: 'Full Hold', desc: 'Fill your cargo to the brim' },
  { id: 'f6', name: 'System Hopper', desc: 'Visit all 3 systems in one season' },
  { id: 'f7', name: 'Night Shift', desc: 'Survey 3 worlds in one flight' },
  { id: 'f8', name: 'Bargain Hunter', desc: 'Buy 5 upgrades' },
  { id: 'f9', name: 'Fleet Captain', desc: 'Own 3 ships' },
  { id: 'f10', name: 'Speed Run', desc: 'Finish a contract in under 90 seconds' },
  { id: 'f11', name: 'Librarian', desc: 'Log 10 discoveries' },
  { id: 'f12', name: 'The Long Survey', desc: 'Chart all 12 worlds' },
];

export const RES_NAMES = { fuel: 'FUEL', he3: 'He-3', ore: 'ORE', bio: 'BIO', data: 'DATA', credits: 'CREDITS' };
export const RES_COLORS = { fuel: '#ffb347', he3: '#c9a7ff', ore: '#e8632c', bio: '#3fae8a', data: '#4dc9ff', credits: '#ffd166' };
