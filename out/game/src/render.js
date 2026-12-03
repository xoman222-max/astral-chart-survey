// Astral Chart — all canvas drawing: starfield, flight view, planets, ship,
// HUD (resources, discovery log, contract, minimap), and every screen.
import { CFG, clamp, fmtClock } from './config.js';
import { SYSTEMS, SHIPS, UPGRADES, CONTRACTS, RANKS, FEATS, RES_COLORS } from './data.js';
import { worldPos, rankOf, cargoUsed, cargoMax, maxFuel, maxHull, scanRange } from './state.js';

function panel(ctx, x, y, w, h, alpha = 0.72) {
  ctx.fillStyle = 'rgba(8,14,26,' + alpha + ')';
  ctx.strokeStyle = 'rgba(127,212,255,0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 6); ctx.fill(); ctx.stroke();
}
function bar(ctx, x, y, w, h, frac, color, bg = 'rgba(255,255,255,0.12)') {
  ctx.fillStyle = bg; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color; ctx.fillRect(x, y, w * clamp(frac, 0, 1), h);
}
function text(ctx, s, x, y, size = 13, color = '#dfe9f5', align = 'left', weight = '') {
  ctx.font = weight + ' ' + size + 'px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = color; ctx.textAlign = align; ctx.textBaseline = 'top';
  ctx.fillText(s, x, y);
}
function title(ctx, s, x, y, size, color) { text(ctx, s, x, y, size, color, 'left', '700'); }

// Deterministic starfield per system, drawn in screen space with parallax.
export function drawStars(ctx, w, h, seed, ox, oy) {
  let s = seed;
  const next = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < 170; i++) {
    const x = ((next() * w * 1.4 - ox * (0.2 + next() * 0.3)) % (w + 40) + w + 40) % (w + 40) - 20;
    const y = ((next() * h * 1.4 - oy * (0.2 + next() * 0.3)) % (h + 40) + h + 40) % (h + 40) - 20;
    const b = 0.25 + next() * 0.75;
    ctx.fillStyle = 'rgba(255,255,255,' + b.toFixed(2) + ')';
    const r = next() < 0.08 ? 2 : 1;
    ctx.fillRect(x, y, r, r);
  }
}

function drawPlanet(ctx, p, cam) {
  const sx = p.x - cam.x, sy = p.y - cam.y;
  const w = p;
  const g = ctx.createRadialGradient(sx - w.r * 0.3, sy - w.r * 0.3, w.r * 0.1, sx, sy, w.r);
  g.addColorStop(0, w.color); g.addColorStop(1, '#0a0e18');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(sx, sy, w.r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.stroke();
  if (w.id === 'pale' || w.id === 'lantern') {
    ctx.strokeStyle = 'rgba(200,220,255,0.5)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(sx, sy, w.r * 1.7, w.r * 0.45, -0.4, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 1;
  }
  if (w.id === 'hearth') {
    ctx.strokeStyle = '#7fd4ff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(sx, sy, w.r + 7, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#7fd4ff';
    ctx.fillRect(sx - 2, sy - w.r - 16, 4, 10); ctx.fillRect(sx - 2, sy + w.r + 6, 4, 10);
    ctx.lineWidth = 1;
  }
  text(ctx, w.name, sx, sy + w.r + 8, 12, '#eaf3ff', 'center', '700');
  text(ctx, w.kind, sx, sy + w.r + 24, 10, 'rgba(223,233,245,0.65)', 'center');
}

function drawShip(ctx, ship, cam) {
  const sx = ship.x - cam.x, sy = ship.y - cam.y;
  ctx.save();
  ctx.translate(sx, sy); ctx.rotate(ship.angle);
  ctx.fillStyle = ship.color || '#ffd166';
  ctx.beginPath();
  ctx.moveTo(18, 0); ctx.lineTo(-12, -10); ctx.lineTo(-6, 0); ctx.lineTo(-12, 10);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(10,16,28,0.9)';
  ctx.beginPath(); ctx.arc(4, 0, 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#bfe9ff';
  ctx.beginPath(); ctx.arc(4, 0, 2, 0, Math.PI * 2); ctx.fill();
  if (ship.thrusting) {
    ctx.fillStyle = 'rgba(255,179,71,0.9)';
    ctx.beginPath();
    ctx.moveTo(-12, -5); ctx.lineTo(-26 - Math.random() * 8, 0); ctx.lineTo(-12, 5);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

export function drawFlight(ctx, state, w, h) {
  const ship = state.ship;
  const cam = { x: clamp(ship.x - w / 2, 0, CFG.worldW - w), y: clamp(ship.y - h / 2, 0, CFG.worldH - h) };
  if (CFG.worldW < w) cam.x = (CFG.worldW - w) / 2;
  if (CFG.worldH < h) cam.y = (CFG.worldH - h) / 2;
  ctx.fillStyle = '#05080f'; ctx.fillRect(0, 0, w, h);
  drawStars(ctx, w, h, 1234 + state.sysIndex * 77, cam.x, cam.y);
  const sys = SYSTEMS[state.sysIndex];
  // System sun glow, top-left of the map.
  const sunX = 120 - cam.x, sunY = 120 - cam.y;
  const sg = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 180);
  sg.addColorStop(0, sys.color); sg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sg; ctx.fillRect(sunX - 180, sunY - 180, 360, 360);
  // Flare front.
  if (state.flareX > -100) {
    const fx = state.flareX - cam.x;
    const fg = ctx.createLinearGradient(fx - 90, 0, fx + 90, 0);
    fg.addColorStop(0, 'rgba(255,80,40,0)'); fg.addColorStop(0.5, 'rgba(255,120,50,0.28)'); fg.addColorStop(1, 'rgba(255,80,40,0)');
    ctx.fillStyle = fg; ctx.fillRect(fx - 90, 0, 180, h);
    text(ctx, 'SOLAR FLARE', fx, 44, 13, '#ffb08a', 'center', '700');
  }
  // Scan flash ring.
  if (state.scanFlash > 0) {
    ctx.strokeStyle = 'rgba(77,201,255,' + state.scanFlash.toFixed(2) + ')';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(ship.x - cam.x, ship.y - cam.y, (1 - state.scanFlash) * scanRange(state) + 30, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 1;
  }
  // Survey range ring around the target.
  if (state.surveyTarget) {
    const p = worldPos(state.surveyTarget);
    ctx.strokeStyle = 'rgba(77,201,255,0.7)'; ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.arc(p.x - cam.x, p.y - cam.y, state.surveyTarget.r + 34, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
  // Rocks.
  ctx.fillStyle = '#8d8578';
  for (const r of state.rocks) {
    ctx.save();
    ctx.translate(r.x - cam.x, r.y - cam.y); ctx.rotate(r.a);
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2, rr = r.r * (0.75 + ((i * 37) % 10) / 40);
      i === 0 ? ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr) : ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.stroke();
    ctx.restore();
  }
  // Worlds.
  for (const wd of sys.worlds) {
    const p = worldPos(wd);
    drawPlanet(ctx, { ...wd, x: p.x, y: p.y }, cam);
    if (state.surveyed[wd.id]) {
      ctx.fillStyle = '#7ef0c1';
      ctx.beginPath(); ctx.arc(p.x - cam.x + wd.r + 8, p.y - cam.y - wd.r - 4, 5, 0, Math.PI * 2); ctx.fill();
      text(ctx, 'CHARTED', p.x - cam.x + wd.r + 16, p.y - cam.y - wd.r - 10, 10, '#7ef0c1', 'left', '700');
    }
  }
  // Autopilot line.
  if (state.autoTarget) {
    const p = worldPos(state.autoTarget);
    ctx.strokeStyle = 'rgba(126,240,193,0.55)'; ctx.setLineDash([4, 8]);
    ctx.beginPath(); ctx.moveTo(ship.x - cam.x, ship.y - cam.y); ctx.lineTo(p.x - cam.x, p.y - cam.y); ctx.stroke();
    ctx.setLineDash([]);
  }
  // Particles.
  for (const pt of state.particles) {
    ctx.globalAlpha = clamp(pt.life * 2, 0, 1);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - cam.x - pt.size / 2, pt.y - cam.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
  drawShip(ctx, ship, cam);
  drawHud(ctx, state, w, h);
  return cam;
}

export function drawHud(ctx, state, w, h) {
  const ship = state.ship;
  // Top bar: system, resources, time.
  panel(ctx, 8, 8, w - 16, 34, 0.8);
  const sys = SYSTEMS[state.sysIndex];
  title(ctx, sys.name, 20, 16, 14, sys.color);
  let x = 190;
  const res = [
    ['FUEL', Math.round(state.fuel) + '/' + maxFuel(state), RES_COLORS.fuel],
    ['HULL', Math.round(state.hull) + '/' + maxHull(state), '#ff6b6b'],
    ['He-3', state.cargo.he3, RES_COLORS.he3],
    ['ORE', state.cargo.ore, RES_COLORS.ore],
    ['BIO', state.cargo.bio, RES_COLORS.bio],
    ['DATA', state.cargo.data, RES_COLORS.data],
    ['CREDITS', state.credits + ' cr', RES_COLORS.credits],
    ['CARGO', cargoUsed(state) + '/' + cargoMax(state), '#dfe9f5'],
  ];
  for (const [k, v, c] of res) {
    ctx.font = '11px "Segoe UI", system-ui, sans-serif';
    const lw = ctx.measureText(k).width;
    text(ctx, k, x, 18, 11, 'rgba(223,233,245,0.6)');
    text(ctx, String(v), x + lw + 5, 18, 12, c, 'left', '700');
    ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
    x += lw + 5 + ctx.measureText(String(v)).width + 16;
  }
  text(ctx, 'T+' + fmtClock(state.flightTime), w - 24, 16, 13, '#dfe9f5', 'right', '700');
  // Fuel + hull bars under the top bar.
  bar(ctx, 190, 46, 130, 5, state.fuel / maxFuel(state), '#ffb347');
  bar(ctx, 330, 46, 90, 5, state.hull / maxHull(state), '#ff6b6b');
  text(ctx, 'WASD thrust · SPACE brake · E scan · M map · H hangar', 190, 56, 10, 'rgba(223,233,245,0.55)');
  // Discovery log, left.
  const logH = Math.min(150, 24 + state.log.length * 15);
  panel(ctx, 8, h - logH - 8, 400, logH, 0.72);
  title(ctx, 'DISCOVERY LOG', 20, h - logH + 2, 11, '#7fd4ff');
  state.log.slice(0, 8).forEach((e, i) => {
    const c = e.kind === 'find' ? '#7ef0c1' : e.kind === 'warn' ? '#ffb08a' : e.kind === 'pay' ? '#ffd166' : e.kind === 'feat' ? '#c9a7ff' : '#dfe9f5';
    text(ctx, e.text, 20, h - logH + 20 + i * 15, 11, c);
  });
  // Contract card, right.
  panel(ctx, w - 268, 52, 260, 118, 0.78);
  title(ctx, 'CONTRACT', w - 256, 60, 11, '#ffd166');
  const c = state.activeContract ? CONTRACTS.find((x) => x.id === state.activeContract) : null;
  if (c) {
    text(ctx, c.title, w - 256, 78, 13, '#fff', 'left', '700');
    text(ctx, c.need, w - 256, 98, 11, '#dfe9f5');
    text(ctx, 'Pay ' + c.pay + ' cr  ·  ' + fmtClock(state.contractTimer), w - 256, 116, 11, '#ffd166');
    text(ctx, '"' + c.flavor + '"', w - 256, 134, 10, 'rgba(223,233,245,0.6)');
  } else {
    text(ctx, 'No contract. Take one at Hearth', w - 256, 78, 12, '#dfe9f5');
    text(ctx, 'or on the star map (M).', w - 256, 96, 11, 'rgba(223,233,245,0.6)');
    text(ctx, 'Contracts done: ' + state.contractsDone.length + ' / 12', w - 256, 116, 11, '#ffd166');
  }
  // Survey progress ring text.
  if (state.surveyTarget) {
    const pct = Math.round(state.surveyProgress * 100);
    panel(ctx, w / 2 - 130, h - 52, 260, 34, 0.85);
    text(ctx, 'SURVEYING ' + state.surveyTarget.name + ' — ' + pct + '% (hold still)', w / 2, h - 42, 13, '#7fd4ff', 'center', '700');
    bar(ctx, w / 2 - 120, h - 24, 240, 5, state.surveyProgress, '#4dc9ff');
  }
  // Minimap, bottom-right.
  const mw = 150, mh = 92, mx = w - mw - 8, my = h - mh - 8;
  panel(ctx, mx, my, mw, mh, 0.7);
  const sx = mw / CFG.worldW, sy = mh / CFG.worldH;
  ctx.fillStyle = SYSTEMS[state.sysIndex].color;
  ctx.fillRect(mx + state.ship.x * sx - 2, my + state.ship.y * sy - 2, 4, 4);
  for (const wd of SYSTEMS[state.sysIndex].worlds) {
    const p = worldPos(wd);
    ctx.fillStyle = state.surveyed[wd.id] ? '#7ef0c1' : wd.color;
    ctx.beginPath(); ctx.arc(mx + p.x * sx, my + p.y * sy, wd.id === 'hearth' ? 3 : 2.5, 0, Math.PI * 2); ctx.fill();
  }
  if (state.messageT > 0) {
    panel(ctx, w / 2 - 220, 52, 440, 30, 0.9);
    text(ctx, state.message, w / 2, 60, 13, '#ffb08a', 'center', '700');
  }
  if (state.paused) {
    ctx.fillStyle = 'rgba(5,8,15,0.6)'; ctx.fillRect(0, 0, w, h);
    title(ctx, 'PAUSED', w / 2, h / 2 - 20, 28, '#fff');
    text(ctx, 'P to resume · H hangar · M star map', w / 2, h / 2 + 16, 13, '#dfe9f5', 'center');
  }
}

export function drawTitle(ctx, state, w, h) {
  ctx.fillStyle = '#05080f'; ctx.fillRect(0, 0, w, h);
  drawStars(ctx, w, h, 99, 0, 0);
  // Big ringed planet on the right.
  const px = w * 0.78, py = h * 0.42;
  const g = ctx.createRadialGradient(px - 40, py - 40, 10, px, py, 110);
  g.addColorStop(0, '#a8c8e8'); g.addColorStop(1, '#0a0e18');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, 95, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(200,220,255,0.55)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(px, py, 165, 42, -0.35, 0, Math.PI * 2); ctx.stroke();
  ctx.lineWidth = 1;
  // Ship silhouette.
  ctx.save(); ctx.translate(w * 0.60, h * 0.62); ctx.rotate(-0.5);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(-18, -14); ctx.lineTo(-9, 0); ctx.lineTo(-18, 14); ctx.closePath(); ctx.fill();
  ctx.restore();
  title(ctx, 'ASTRAL CHART', 48, h * 0.22, 54, '#fff');
  text(ctx, '— THE LONG SURVEY —', 50, h * 0.22 + 62, 18, '#7fd4ff');
  text(ctx, 'Chart the Vela Reach. 3 systems · 12 worlds · 4 ships · 12 contracts.', 50, h * 0.22 + 96, 15, '#dfe9f5');
  text(ctx, 'Fuel is a decision. Every world changes the next move.', 50, h * 0.22 + 120, 15, 'rgba(223,233,245,0.75)');
  panel(ctx, 48, h * 0.22 + 152, 430, 92, 0.8);
  text(ctx, 'CLICK or press ENTER — begin at Hearth Station', 64, h * 0.22 + 166, 15, '#ffd166', 'left', '700');
  text(ctx, 'WASD thrust · SPACE brake · E scan · M star map · H hangar', 64, h * 0.22 + 194, 12, '#dfe9f5');
  text(ctx, 'Meridian Survey Cooperative · an original game', 64, h * 0.22 + 216, 11, 'rgba(223,233,245,0.6)');
  // Bottom strip: systems.
  SYSTEMS.forEach((s, i) => {
    panel(ctx, 48 + i * 300, h - 64, 280, 48, 0.75);
    text(ctx, s.name, 64 + i * 300, h - 54, 13, s.color, 'left', '700');
    text(ctx, s.worlds.length + ' worlds · ' + s.blurb.slice(0, 34) + '…', 64 + i * 300, h - 34, 11, '#dfe9f5');
  });
}

export function drawHangar(ctx, state, w, h) {
  ctx.fillStyle = '#070c16'; ctx.fillRect(0, 0, w, h);
  drawStars(ctx, w, h, 55, 0, 0);
  title(ctx, 'HEARTH HANGAR', 36, 20, 26, '#fff');
  const { rank, count } = rankOf(state);
  text(ctx, 'Rank: ' + rank.name + ' · ' + count + '/12 worlds charted · ' + state.credits + ' cr · ' + state.feats.length + '/12 feats', 36, 52, 13, '#ffd166');
  // Ships row.
  SHIPS.forEach((s, i) => {
    const x = 36 + i * 305, y = 84;
    const owned = state.ownedShips.includes(s.id);
    const cur = state.ship.id === s.id;
    panel(ctx, x, y, 285, 150, cur ? 0.92 : 0.72);
    if (cur) { ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2; ctx.strokeRect(x, y, 285, 150); ctx.lineWidth = 1; }
    ctx.save(); ctx.translate(x + 40, y + 34); ctx.rotate(-0.4);
    ctx.fillStyle = s.color;
    ctx.beginPath(); ctx.moveTo(26, 0); ctx.lineTo(-18, -14); ctx.lineTo(-9, 0); ctx.lineTo(-18, 14); ctx.closePath(); ctx.fill();
    ctx.restore();
    title(ctx, s.name, x + 76, y + 14, 15, s.color);
    text(ctx, s.role, x + 76, y + 36, 11, '#dfe9f5');
    text(ctx, 'Thrust ' + s.thrust + ' · Fuel ' + s.maxFuel + ' · Cargo ' + s.cargo + ' · Hull ' + s.hull, x + 14, y + 66, 11, '#dfe9f5');
    text(ctx, 'Scan ' + s.scan, x + 14, y + 84, 11, '#dfe9f5');
    text(ctx, s.blurb, x + 14, y + 102, 11, 'rgba(223,233,245,0.7)');
    text(ctx, owned ? (cur ? '[FLYING]  click to fly' : '[OWNED]  click to fly') : '[BUY ' + s.cost + ' cr]  click to buy', x + 14, y + 126, 12, owned ? '#7ef0c1' : '#ffd166', 'left', '700');
  });
  // Upgrades grid.
  title(ctx, 'UPGRADES — click to buy', 36, 258, 16, '#7fd4ff');
  UPGRADES.forEach((u, i) => {
    const col = i % 4, row = Math.floor(i / 4);
    const x = 36 + col * 305, y = 284 + row * 62;
    const owned = state.upgrades.includes(u.id);
    panel(ctx, x, y, 285, 52, owned ? 0.9 : 0.65);
    text(ctx, u.name + (owned ? '  [INSTALLED]' : '  [' + u.cost + ' cr]'), x + 12, y + 8, 12, owned ? '#7ef0c1' : '#fff', 'left', '700');
    text(ctx, u.desc, x + 12, y + 28, 11, 'rgba(223,233,245,0.75)');
  });
  text(ctx, 'Click a ship to fly it · Click an upgrade to install it · M star map · ENTER fly', 36, h - 26, 12, 'rgba(223,233,245,0.65)');
}

export function drawMap(ctx, state, w, h) {
  ctx.fillStyle = '#05080f'; ctx.fillRect(0, 0, w, h);
  drawStars(ctx, w, h, 77, 0, 0);
  title(ctx, 'STAR MAP — THE VELA REACH', 36, 20, 24, '#fff');
  text(ctx, 'Click a system to jump (' + CFG.jumpCost + ' fuel) · Click a world for its brief · ENTER fly', 36, 52, 13, '#dfe9f5');
  SYSTEMS.forEach((s, i) => {
    const x = 60 + i * 400, y = 92, bw = 360, bh = 250;
    const cur = state.sysIndex === i;
    panel(ctx, x, y, bw, bh, cur ? 0.92 : 0.7);
    if (cur) { ctx.strokeStyle = s.color; ctx.lineWidth = 2; ctx.strokeRect(x, y, bw, bh); ctx.lineWidth = 1; }
    title(ctx, s.name, x + 16, y + 12, 16, s.color);
    text(ctx, s.blurb, x + 16, y + 36, 11, '#dfe9f5');
    s.worlds.forEach((wd, j) => {
      const wy = y + 62 + j * 44;
      ctx.fillStyle = state.surveyed[wd.id] ? '#7ef0c1' : wd.color;
      ctx.beginPath(); ctx.arc(x + 26, wy + 8, 8, 0, Math.PI * 2); ctx.fill();
      text(ctx, wd.name + ' — ' + wd.kind + (state.surveyed[wd.id] ? '  [CHARTED]' : ''), x + 44, wy, 12, '#fff', 'left', '700');
      text(ctx, wd.res === 'fuel' ? 'Station · refuel + repair' : '+' + wd.resAmt + ' ' + wd.res.toUpperCase() + ' · ' + wd.temp, x + 44, wy + 18, 10, 'rgba(223,233,245,0.7)');
    });
  });
  // Contracts column.
  panel(ctx, 60, 360, 1160, 96, 0.75);
  title(ctx, 'CONTRACT BOARD — click to accept (one at a time)', 76, 370, 13, '#ffd166');
  CONTRACTS.slice(0, 6).forEach((c, i) => {
    const x = 76 + i * 192;
    const done = state.contractsDone.includes(c.id);
    const act = state.activeContract === c.id;
    text(ctx, (done ? 'DONE ' : act ? 'ACTIVE ' : '') + c.title, x, 394, 11, done ? '#7ef0c1' : act ? '#ffd166' : '#fff', 'left', '700');
    text(ctx, c.pay + ' cr · ' + c.need, x, 412, 10, 'rgba(223,233,245,0.7)');
  });
  CONTRACTS.slice(6).forEach((c, i) => {
    const x = 76 + i * 192;
    const done = state.contractsDone.includes(c.id);
    const act = state.activeContract === c.id;
    text(ctx, (done ? 'DONE ' : act ? 'ACTIVE ' : '') + c.title, x, 432, 11, done ? '#7ef0c1' : act ? '#ffd166' : '#fff', 'left', '700');
  });
}

export function drawDebrief(ctx, state, w, h) {
  ctx.fillStyle = '#05080f'; ctx.fillRect(0, 0, w, h);
  drawStars(ctx, w, h, 31, 0, 0);
  const d = state.debrief || { title: 'SEASON REPORT', body: '' };
  title(ctx, d.title, 48, 80, 40, '#fff');
  const lines = (d.body || '').split('\n');
  lines.forEach((ln, i) => text(ctx, ln, 48, 150 + i * 24, 15, '#dfe9f5'));
  const { rank, count } = rankOf(state);
  text(ctx, 'Rank: ' + rank.name + ' · Worlds charted ' + count + '/12 · Contracts paid ' + state.contractsDone.length + '/12 · Feats ' + state.feats.length + '/12', 48, 150 + lines.length * 24 + 16, 14, '#ffd166');
  text(ctx, 'ENTER — new season (keep your chart, ships and upgrades)', 48, 150 + lines.length * 24 + 52, 14, '#7fd4ff');
}
