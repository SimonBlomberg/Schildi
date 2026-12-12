'use strict';
// ================= Spiellogik =================
let G = null;
let nextId = 1;

// ---------- Sound ----------
const Sound = {
  ctx: null, on: true, last: 0, count: 0,
  init() { if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { this.on = false; } } },
  tone(f1, f2, dur, vol, type = 'sine') {
    if (!this.on || !this.ctx) return;
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
    o.type = type; o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
  },
  pop() {
    const now = performance.now();
    if (now - this.last > 1000) { this.last = now; this.count = 0; }
    if (++this.count > 18) return;
    this.tone(500 + Math.random() * 400, 120, 0.07, 0.05);
  },
  boom() { this.tone(160, 40, 0.25, 0.09, 'triangle'); },
  place() { this.tone(300, 600, 0.12, 0.08, 'triangle'); },
  upgrade() { this.tone(400, 900, 0.18, 0.08, 'triangle'); },
  leak() { this.tone(200, 90, 0.3, 0.08, 'sawtooth'); },
  coin() { this.tone(900, 1400, 0.08, 0.04, 'square'); },
  ability() { this.tone(200, 1200, 0.5, 0.1, 'sawtooth'); },
};

// ---------- Spielstart ----------
function newGame(mapIdx, diffKey, opts = {}) {
  const map = MAPS[mapIdx], diff = DIFFICULTIES[diffKey];
  G = {
    mapIdx, map, diffKey, diff,
    paths: map.paths.map(p => makePath(p, map.smooth)),
    towers: [], enemies: [], projs: [], fx: [], bubbles: [], piles: [], shells: [],
    money: diff.money, lives: diff.lives, round: 0, maxRound: diff.rounds,
    roundActive: false, spawnQueue: [], roundTime: 0, spawnCounter: 0,
    speed: 1, paused: false, auto: false, selected: null, placing: null, aiming: null,
    mouse: { x: -100, y: -100, in: false }, time: 0, over: false, won: false, freeplay: false,
    autoTimer: 0, sessionXp: 0,
  };
  setupMode(opts);
  for (let i = 0; i < 25; i++) G.bubbles.push({ x: Math.random() * W, y: Math.random() * H, r: 1 + Math.random() * 3, v: 10 + Math.random() * 25, w: Math.random() * TAU });
  UI.onNewGame();
}

function price(c) { return Math.round(c * G.diff.price * (1 - 0.02 * bld('markt')) / 5) * 5; }
function discountAt(x, y) {
  let d = 0;
  for (const v of G.towers) if (v.stats.discount && Math.hypot(v.x - x, v.y - y) <= v.stats.range) d = Math.max(d, v.stats.discount);
  return d;
}
function towerPrice(key, x, y) { const p = price(TOWERS[key].cost); return x === undefined ? p : Math.round(p * (1 - discountAt(x, y)) / 5) * 5; }

// ---------- Runden ----------
function startRound() {
  if (G.roundActive || G.over) return;
  G.round++;
  G.roundActive = true; G.roundTime = 0;
  const groups = buildRound(G.round);
  const q = [];
  for (const g of groups) for (let i = 0; i < g.n; i++) q.push({ time: (g.at || 0) + i * g.gap, t: g.t, camo: !!g.camo, regen: !!g.regen });
  q.sort((a, b) => a.time - b.time);
  G.spawnQueue = q;
  addFx({ type: 'banner', text: `Runde ${G.round}`, sub: q.some(s => ENEMIES[s.t].ship) ? 'Ein Quallenschiff naht!' : '', life: 1.6 });
  for (const tw of G.towers) if (tw.key === 'farm') {
    tw.pearlQueue = [];
    for (let i = 0; i < tw.stats.pearls; i++) tw.pearlQueue.push(1 + i * (12 / tw.stats.pearls));
  }
  UI.refresh();
}
function payRound() {
  let got = earn(100 + G.round), lives = 0;
  for (const tw of G.towers) {
    if (tw.stats.income) { const v = earn(tw.stats.income); got += v; if (v) addFx({ type: 'text', x: tw.x, y: tw.y - 22, text: `+${Math.round(v)}`, life: 1.4, color: '#ffe066' }); }
    if (tw.stats.lives) lives += tw.stats.lives;
  }
  G.lives += lives;
  onRoundEnd();
  return Math.round(got);
}
function endRound() {
  G.roundActive = false;
  const got = payRound();
  G.piles = G.piles.filter(p => p.persist);
  addFx({ type: 'text', x: W / 2, y: 60, text: `Runde ${G.round} geschafft!` + (got ? ` +${got}` : ''), life: 2, size: 22, color: '#b2f2bb' });
  if (G.round >= G.maxRound && !G.freeplay) {
    G.won = true; G.over = true; if (!G.daily) saveMedal(G.map.id, G.mode === 'standard' ? G.diffKey : 'm_' + G.mode); onWin(); UI.showEnd(true);
  } else if (G.auto) G.autoTimer = 0.8;
  UI.refresh();
}

// ---------- Quallen ----------
function makeEnemy(t, pathIdx, dist, opts = {}) {
  const d = ENEMIES[t];
  let hp = d.hp;
  if (d.ship && G.round > 80) hp = Math.round(hp * (1 + (G.round - 80) * 0.06));
  const e = {
    id: nextId++, t, path: pathIdx, dist: Math.max(0, dist), x: 0, y: 0, ang: 0,
    hp, maxHp: hp, camo: !!d.camo || (!!opts.camo && !d.ship), regen: !!opts.regen && !d.ship && t !== 'lead',
    regenMax: opts.regenMax || t, regenT: 4, frozen: 0, slowT: 0, slowF: 1, dot: null, dotT: 0,
    seed: Math.random() * 10, dead: false,
  };
  const p = pathPos(G.paths[pathIdx], e.dist); e.x = p.x; e.y = p.y; e.ang = p.a;
  return e;
}
function canHit(e, type) {
  const im = ENEMIES[e.t].immune;
  return !(im && im.includes(type));
}
function damageEnemy(e, dmg, type, src) {
  if (e.dead || dmg <= 0) return false;
  if (!canHit(e, type)) { addFx({ type: 'clank', x: e.x, y: e.y, life: 0.25 }); return false; }
  let d = dmg;
  if (ENEMIES[e.t].ship && src && src.shipMult) d *= src.shipMult;
  e.hp -= d;
  if (e.hp <= 0) popEnemy(e, -e.hp, type, src);
  return true;
}
function popEnemy(e, leftover, type, src) {
  const d = ENEMIES[e.t];
  e.dead = true;
  const income = d.ship ? d.reward : 1;
  earn(G.round > 50 ? income * 0.5 : income);
  onEnemyPopped(e);
  if (src && src.tower) src.tower.pops++;
  addFx({ type: d.ship ? 'boom' : 'pop', x: e.x, y: e.y, r: d.ship ? d.size * 2 : d.size, color: d.ship ? 'rgba(77,171,247,0.8)' : (e.t === 'white' || e.t === 'zebra' ? '#adb5bd' : d.color), life: d.ship ? 0.6 : 0.3, seed: e.seed, big: d.ship });
  if (d.ship) Sound.boom(); else Sound.pop();
  d.children.forEach((ct, i) => {
    const c = makeEnemy(ct, e.path, e.dist - i * 9 + (d.children.length > 1 ? 4 : 0), { camo: e.camo, regen: e.regen || d.regenKids, regenMax: d.regenKids ? ct : e.regenMax });
    if (e.slowT > 0 && !ENEMIES[ct].ship) { c.slowT = e.slowT; c.slowF = e.slowF; }
    if (src && src.hit) src.hit.add(c.id);
    G.enemies.push(c);
    if (leftover > 0) damageEnemy(c, leftover, type, src);
  });
}
function updateEnemy(e, dt) {
  const d = ENEMIES[e.t], path = G.paths[e.path];
  let mul = 1;
  if (e.frozen > 0) { e.frozen -= dt; mul = d.ship ? 0.5 : 0; }
  if (e.slowT > 0) { e.slowT -= dt; mul *= e.slowF; } else e.slowF = 1;
  e.dist += d.speed * BASE_SPEED * mul * dt;
  const p = pathPos(path, e.dist); e.x = p.x; e.y = p.y; e.ang = p.a;
  if (e.regen && RANK[e.t] !== undefined && RANK[e.t] < (RANK[e.regenMax] ?? 0)) {
    e.regenT -= dt;
    if (e.regenT <= 0) {
      const nt = regrowNext(e.t, e.regenMax);
      if (nt && ENEMIES[nt]) { e.t = nt; e.hp = e.maxHp = ENEMIES[nt].hp; addFx({ type: 'ring', x: e.x, y: e.y, r: 20, color: '#ff8cc6', life: 0.4 }); }
      e.regenT = 4;
    }
  }
  if (e.dot) {
    e.dotT -= dt;
    if (e.dotT <= 0) { e.dotT = e.dot.rate; damageEnemy(e, e.dot.dmg, 'magic', e.dot.src); }
  }
  if (!e.dead && e.dist >= path.len) {
    e.dead = true; e.leaked = true;
    const loss = Math.max(1, Math.ceil(d.rbe - (ENEMIES[e.t].hp - e.hp)));
    G.lives -= loss; Sound.leak();
    addFx({ type: 'text', x: Math.min(W - 40, Math.max(40, e.x)), y: Math.min(H - 20, Math.max(30, e.y)), text: `-${loss} ❤`, life: 1, color: '#ff8787' });
    if (G.lives <= 0) { G.lives = 0; G.over = true; UI.showEnd(false); }
  }
}

// ---------- Türme ----------
function computeStats(tw) {
  const def = TOWERS[tw.key];
  const s = JSON.parse(JSON.stringify(def.base));
  s.secondaries = [];
  for (let p = 0; p < 3; p++) for (let i = 0; i < tw.tiers[p]; i++) def.paths[p][i].f(s);
  applyBuildings(def, s, tw.key);
  tw.stats = s;
  tw.timers = [];
  if (s.kind === 'spikes') tw.spots = spikeSpots(tw);
  recomputeBuffs();
}
function recomputeBuffs() {
  for (const t of G.towers) t.mods = { range: 1, rate: 1, pierce: 0, dmg: 0, ship: 1, camo: false };
  for (const v of G.towers) {
    const s = v.stats;
    if (s.kind !== 'village' && !s.camoAura) continue;
    for (const t of G.towers) {
      if (t === v || Math.hypot(v.x - t.x, v.y - t.y) > s.range) continue;
      const m = t.mods;
      if (s.camoAura) m.camo = true;
      if (s.kind !== 'village') continue;
      m.range = Math.max(m.range, s.buffRange || 1); m.rate = Math.min(m.rate, s.buffRate || 1);
      m.pierce = Math.max(m.pierce, s.buffPierce || 0); m.dmg = Math.max(m.dmg, s.buffDmg || 0);
      m.ship = Math.max(m.ship, s.buffShip || 1); if (s.buffCamo) m.camo = true;
    }
  }
  for (const t of G.towers) t.camo = !!t.stats.camo || t.mods.camo;
}
function towerRadius(key) { return ['farm', 'village', 'spikes'].includes(key) ? 24 : 19; }
function inWater(x, y, margin = 0) {
  return (G.map.water || []).some(w => ((x - w.x) / (w.rx + margin)) ** 2 + ((y - w.y) / (w.ry + margin)) ** 2 <= 1);
}
function canPlace(key, x, y) {
  const r = towerRadius(key), def = TOWERS[key];
  if (x < r || y < r || x > W - r || y > H - r) return false;
  if (distToPaths(G.paths, x, y) < PATH_W / 2 + r - 3) return false;
  if (def.water) { if (!inWater(x, y, -r * 0.5)) return false; }
  else if (inWater(x, y, r * 0.4)) return false;
  for (const o of G.map.obstacles) if (Math.hypot(o.x - x, o.y - y) < o.r + r - 4) return false;
  for (const t of G.towers) if (Math.hypot(t.x - x, t.y - y) < t.r + r) return false;
  return true;
}
function placeTower(key, x, y) {
  const cost = towerPrice(key, x, y);
  if (G.money < cost || !canPlace(key, x, y) || !towerAllowed(key)) return null;
  G.money -= cost;
  const tw = { id: nextId++, key, x, y, ox: x, oy: y, r: towerRadius(key), tiers: [0, 0, 0], spent: cost, ang: -Math.PI / 2, timers: [], pops: 0, target: 'first', pearlQueue: [], abCd: 0, boostT: 0, mods: {}, kick: 0, pop: 1 };
  const def = TOWERS[key];
  if (def.air === 'heli') { tw.heliMode = 'patrol'; tw.ox = x; tw.oy = y - 30; }
  if (def.air === 'plane') { const R = 130; tw.cx = Math.max(R + 10, Math.min(W - R - 10, x)); tw.cy = Math.max(R * 0.75 + 10, Math.min(H - R * 0.75 - 10, y)); tw.pa = 0; }
  if (key === 'mortar') { tw.aim = nearestPathPoint(x, y); }
  if (key === 'dartling') tw.target = 'first';
  G.towers.push(tw);
  Profile.stat('towers');
  computeStats(tw);
  Sound.place();
  addFx({ type: 'ring', x, y, r: 34, color: '#ffffff', life: 0.35 });
  return tw;
}
function nearestPathPoint(x, y) {
  let best = null, bd = 1e9;
  for (const p of G.paths) for (let d = 0; d < p.len; d += 10) { const q = pathPos(p, d); if (q.x < 0 || q.x > W || q.y < 0 || q.y > H) continue; const dd = Math.hypot(q.x - x, q.y - y); if (dd < bd) { bd = dd; best = { x: q.x, y: q.y }; } }
  return best || { x: W / 2, y: H / 2 };
}
function spikeSpots(tw) {
  const out = [];
  for (const p of G.paths) for (let d = 0; d < p.len; d += 8) {
    const q = pathPos(p, d);
    if (q.x < 5 || q.x > W - 5 || q.y < 5 || q.y > H - 5) continue;
    if (Math.hypot(q.x - tw.x, q.y - tw.y) <= tw.stats.range) out.push({ x: q.x, y: q.y });
  }
  return out;
}
function upgradeState(tw, p) {
  const tier = tw.tiers[p];
  if (tier >= 5 || (tier === 4 && !masterUnlocked(tw.key))) return { state: 'max' };
  const others = tw.tiers.filter((v, i) => i !== p);
  if (tier === 0 && others.filter(v => v > 0).length >= 2) return { state: 'locked', why: 'Nur zwei Pfade pro Schildkröte' };
  if (tier + 1 > 2 && others.some(v => v > 2)) return { state: 'locked', why: 'Nur ein Pfad über Stufe 2' };
  const up = TOWERS[tw.key].paths[p][tier];
  const cost = Math.round(price(up.c) * (1 - discountAt(tw.x, tw.y)) / 5) * 5;
  return { state: 'ok', up, cost };
}
function buyUpgrade(tw, p) {
  const u = upgradeState(tw, p);
  if (u.state !== 'ok' || G.money < u.cost) return;
  G.money -= u.cost; tw.spent += u.cost; tw.tiers[p]++; tw.pop = 1;
  if (tw.tiers[p] >= 4) Profile.unlock('tier4');
  computeStats(tw);
  if (tw.stats.ability && tw.abCd <= 0 && !tw.hadAbility) { tw.abCd = 3; tw.hadAbility = true; }
  Sound.upgrade();
  addFx({ type: 'ring', x: tw.x, y: tw.y, r: 40, color: TOWERS[tw.key].looks[p], life: 0.5 });
  if (G.selected === tw) UI.showTowerInfo(tw);
  UI.abilitySig = null;
}
function sellValue(tw) { return Math.floor(tw.spent * 0.75); }
function sellTower(tw) {
  G.money += sellValue(tw);
  G.towers = G.towers.filter(t => t !== tw);
  addFx({ type: 'text', x: tw.x, y: tw.y, text: `+${sellValue(tw)}`, life: 1 });
  Sound.coin();
  recomputeBuffs();
  G.selected = null; UI.showTowerInfo(null); UI.abilitySig = null;
}

const TARGET_MODES = ['first', 'last', 'strong', 'close'];
const TARGET_NAMES = { first: 'Erste', last: 'Letzte', strong: 'Stärkste', close: 'Nächste', mouse: 'Maus/Finger', aim: 'Fixiert' };
// Fester Zielpunkt für Türme, die man selbst ausrichten kann (Gatling, Strahlen)
function aimPoint(tw) {
  if (tw.target === 'mouse' && G.mouse.in) return { x: G.mouse.x, y: G.mouse.y };
  if (tw.target === 'aim' && tw.aim) return tw.aim;
  return null;
}
const HELI_MODES = ['patrol', 'follow', 'lock'];
const HELI_NAMES = { patrol: 'Verfolgen', follow: 'Maus folgen', lock: 'Fixiert' };
function targetModes(tw) { return TOWERS[tw.key].base.mouseAim ? TARGET_MODES.concat('mouse', 'aim') : TARGET_MODES; }

function onScreen(e) { return e.x > -10 && e.x < W + 10 && e.y > -10 && e.y < H + 10; }
function findTarget(tw, range, a) {
  let best = null, bestV = -Infinity;
  const ox = tw.ox, oy = tw.oy;
  for (const e of G.enemies) {
    if (e.dead || !onScreen(e)) continue;
    if (e.camo && !tw.camo) continue;
    if (a.kind === 'pulse' && ENEMIES[e.t].ship && !a.freezeShips) continue;
    const d = Math.hypot(e.x - ox, e.y - oy);
    if (d > range + ENEMIES[e.t].size * 0.6) continue;
    const remain = G.paths[e.path].len - e.dist;
    let v;
    switch (tw.target) {
      case 'last': v = remain; break;
      case 'strong': v = ENEMIES[e.t].rbe * 10000 - remain; break;
      case 'close': v = -d; break;
      default: v = -remain;
    }
    if (v > bestV) { bestV = v; best = e; }
  }
  return best;
}
function findShip(ox, oy, range) {
  let best = null;
  for (const e of G.enemies) {
    if (e.dead || !ENEMIES[e.t].ship || !onScreen(e)) continue;
    if (Math.hypot(e.x - ox, e.y - oy) > range) continue;
    if (!best || e.hp > best.hp) best = e;
  }
  return best;
}

// Attacke mit Dorf-/Boost-Modifikatoren
function modAttack(tw, a) {
  const m = tw.mods || {}, boost = tw.boostT > 0 ? tw.boost : null;
  const dmgAdd = (m.dmg || 0) + (boost ? boost.dmg || 0 : 0);
  return Object.assign({}, a, {
    dmg: a.dmg > 0 ? a.dmg + dmgAdd : a.dmg,
    pierce: (a.pierce || 1) + (m.pierce || 0),
    shipMult: (a.shipMult || 1) * (m.ship || 1),
  });
}

function spawnProj(tw, a, x, y, ang, range) {
  const speed = a.speed || 400;
  const life = Math.max(0.25, (range * 1.15 * (a.lifeMul || 1)) / speed);
  const p = {
    id: nextId++, x, y, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, speed, life, maxLife: life,
    dmg: a.dmg, pierce: a.pierce || 1, type: a.type, proj: a.proj, size: a.size || 5,
    blast: a.blast || 0, blastPierce: a.blastPierce || 0, frag: a.frag || 0, fragDmg: a.fragDmg || 1, stun: a.stun || 0,
    shipMult: a.shipMult || 1, ink: a.ink ? Object.assign({}, a.ink) : null, homing: !!a.homing, knock: a.knock || 0,
    w: 0, tower: tw, hit: new Set(), camo: tw ? tw.camo : true,
  };
  G.projs.push(p);
  return p;
}

const MUZZLE = { bomb: [34, 12], sniper: [40, 9], dartling: [40, 8], boat: [30, 8], heli: [24, 6] };
function fire(tw, a0, target, range) {
  tw.kick = 1;
  const a = modAttack(tw, a0);
  const ox = tw.ox + Math.cos(tw.ang) * 16, oy = tw.oy + Math.sin(tw.ang) * 16;
  const mz = MUZZLE[tw.key];
  if (mz && a0 === tw.stats && (a.kind === 'proj' || a.kind === 'hitscan')) addFx({ type: 'muzzle', x: tw.ox + Math.cos(tw.ang) * mz[0], y: tw.oy + Math.sin(tw.ang) * mz[0], a: tw.ang, r: mz[1], life: 0.09 });
  if (a.kind === 'radial' && !TOWERS[tw.key].air) addFx({ type: 'puff', x: tw.ox, y: tw.oy, r: 30, color: 'rgba(255,240,200,0.9)', life: 0.22 });
  switch (a.kind) {
    case 'proj': {
      let base;
      const ap = a0 === tw.stats ? aimPoint(tw) : null;
      if (ap) base = Math.atan2(ap.y - oy, ap.x - ox);
      else base = Math.atan2(target.y - oy, target.x - ox);
      const n = a.count || 1;
      for (let c = 0; c < n; c++) {
        let ang = base + (c - (n - 1) / 2) * (a.spread || 0);
        if (a.jitter) ang += (Math.random() - 0.5) * a.jitter;
        spawnProj(tw, a, ox, oy, ang, ap ? 900 : range);
      }
      break;
    }
    case 'boomer': {
      const n = a.count || 1;
      for (let c = 0; c < n; c++) {
        const R = range * 0.55, d = Math.hypot(target.x - tw.ox, target.y - tw.oy);
        const phi = Math.asin(Math.min(1, d / (2 * R)));
        const sign = c % 2 ? -1 : 1;
        const ang = Math.atan2(target.y - tw.oy, target.x - tw.ox) - phi * sign;
        const p = spawnProj(tw, a, tw.ox, tw.oy, ang, range);
        p.w = sign * a.speed / R; p.life = p.maxLife = TAU * R / a.speed;
      }
      break;
    }
    case 'radial': {
      const n = a.count || 8, off = Math.random() * 0.3;
      for (let c = 0; c < n; c++) spawnProj(tw, a, tw.ox, tw.oy, off + c / n * TAU, range * 0.95);
      break;
    }
    case 'ring': {
      let left = a.pierce;
      const src = { tower: tw, hit: null, shipMult: a.shipMult };
      for (const e of G.enemies.slice()) {
        if (left <= 0) break;
        if (e.dead) continue;
        if (Math.hypot(e.x - tw.ox, e.y - tw.oy) <= range + ENEMIES[e.t].size * 0.5) { damageEnemy(e, a.dmg, a.type, src); left--; }
      }
      if (!a.noFx) addFx({ type: 'ring', x: tw.ox, y: tw.oy, r: range, color: a.dmg >= 3 ? 'rgba(255,120,40,0.9)' : 'rgba(116,192,252,0.9)', life: 0.3 });
      break;
    }
    case 'pulse': {
      let left = a.pierce;
      const src = { tower: tw, hit: null, shipMult: a.shipMult };
      for (const e of G.enemies.slice()) {
        if (left <= 0) break;
        if (e.dead) continue;
        const d = ENEMIES[e.t];
        if (Math.hypot(e.x - tw.x, e.y - tw.y) > range + d.size * 0.5) continue;
        if (d.ship && !a.freezeShips) continue;
        if (!canHit(e, 'cold')) continue;
        left--;
        damageEnemy(e, a.dmg, 'cold', src);
        if (!e.dead) {
          e.frozen = Math.max(e.frozen, a.freeze);
          if (a.perma) { e.slowT = Math.max(e.slowT, a.freeze + 2.5); e.slowF = Math.min(e.slowF, 0.6); }
        }
      }
      addFx({ type: 'frost', x: tw.x, y: tw.y, r: range + 10, life: 0.45 });
      break;
    }
    case 'hitscan': {
      damageEnemy(target, a.dmg, a.type, { tower: tw, shipMult: a.shipMult, hit: null });
      addFx({ type: 'shot', x: tw.x + Math.cos(tw.ang) * 30, y: tw.y + Math.sin(tw.ang) * 30, x2: target.x, y2: target.y, life: 0.12 });
      if (a.shrap) { const fr = { dmg: 1, pierce: 2, type: 'sharp', proj: 'needle', size: 4, speed: 380 }; for (let i = 0; i < a.shrap; i++) spawnProj(tw, fr, target.x, target.y, i / a.shrap * TAU, 60); }
      break;
    }
    case 'beam': {
      const bp = aimPoint(tw) || target;
      const ang = Math.atan2(bp.y - tw.oy, bp.x - tw.ox);
      const len = Math.max(range, 400), x2 = tw.ox + Math.cos(ang) * len, y2 = tw.oy + Math.sin(ang) * len;
      const A = { x: tw.ox, y: tw.oy }, B = { x: x2, y: y2 };
      const hits = G.enemies.filter(e => !e.dead && distToSeg(e.x, e.y, A, B) < ENEMIES[e.t].size + 6)
        .sort((p, q) => Math.hypot(p.x - A.x, p.y - A.y) - Math.hypot(q.x - A.x, q.y - A.y)).slice(0, a.pierce);
      const src = { tower: tw, hit: null, shipMult: a.shipMult };
      for (const e of hits) damageEnemy(e, a.dmg, a.type, src);
      addFx({ type: 'beam', x: tw.ox, y: tw.oy, x2, y2, life: 0.12, color: tw.key === 'super' ? '#ffd43b' : '#ff6b6b', w: 6 + a.dmg });
      break;
    }
    case 'chain': {
      const pts = [{ x: tw.ox, y: tw.oy }], done = new Set();
      let cur = target;
      const src = { tower: tw, hit: null, shipMult: a.shipMult };
      for (let i = 0; i < a.chain && cur; i++) {
        done.add(cur.id); pts.push({ x: cur.x, y: cur.y });
        const cx = cur.x, cy = cur.y;
        damageEnemy(cur, a.dmg, a.type, src);
        let nb = null, nd = a.jump;
        for (const e of G.enemies) { if (e.dead || done.has(e.id)) continue; const d = Math.hypot(e.x - cx, e.y - cy); if (d < nd) { nd = d; nb = e; } }
        cur = nb;
      }
      addFx({ type: 'bolt', pts, life: 0.2 });
      break;
    }
    case 'mortar': {
      const aim = (a.autoAim || !tw.aim) ? { x: target.x, y: target.y } : tw.aim;
      for (let i = 0; i < (a.count || 1); i++) {
        const r = Math.random() * a.spread, q = Math.random() * TAU;
        G.shells.push({ x: aim.x + Math.cos(q) * r, y: aim.y + Math.sin(q) * r, t: 0.55, max: 0.55, p: Object.assign({ hit: new Set(), tower: tw, proj: 'bomb' }, a, { ink: a.ink ? Object.assign({}, a.ink) : null }) });
      }
      addFx({ type: 'boom', x: tw.x, y: tw.y, r: 16, life: 0.2, color: 'rgba(200,200,200,0.8)', color2: '#fff' });
      break;
    }
    case 'drop': {
      G.shells.push({ x: tw.ox, y: tw.oy, t: 0.5, max: 0.5, p: Object.assign({ hit: new Set(), tower: tw, proj: 'bomb' }, a) });
      break;
    }
    case 'hook': {
      const dmg = a.dmg;
      damageEnemy(target, dmg, 'normal', { tower: tw, hit: null });
      addFx({ type: 'hook', x: tw.ox, y: tw.oy, x2: target.x, y2: target.y, life: 0.5 });
      break;
    }
    case 'push': {
      for (const e of G.enemies) if (!e.dead && ENEMIES[e.t].ship && Math.hypot(e.x - tw.ox, e.y - tw.oy) < range) e.dist = Math.max(0, e.dist - a.push);
      break;
    }
    case 'spikes': {
      if (!tw.spots || !tw.spots.length) break;
      const q = tw.spots[Math.floor(Math.random() * tw.spots.length)];
      addPile(tw, a, q.x + (Math.random() - 0.5) * 16, q.y + (Math.random() - 0.5) * 16);
      break;
    }
  }
}
function addPile(tw, a, x, y) {
  G.piles.push({ x, y, count: a.pile, dmg: a.dmg, type: a.type, shipMult: a.shipMult || 1, life: a.life, persist: !!a.persist, blast: a.pileBlast || 0, hit: new Set(), tower: tw, rot: Math.random() * TAU });
  if (G.piles.length > 400) G.piles.shift();
}

function updateMover(tw, dt) {
  const s = tw.stats, def = TOWERS[tw.key];
  if (def.air === 'heli') {
    let tx = tw.x, ty = tw.y - 30;
    if (tw.heliMode === 'follow' && G.mouse.in) { tx = G.mouse.x; ty = G.mouse.y; }
    else if (tw.heliMode === 'patrol') {
      let best = null, bv = -Infinity;
      for (const e of G.enemies) { if (e.dead || !onScreen(e) || (e.camo && !tw.camo)) continue; const v = -(G.paths[e.path].len - e.dist); if (v > bv) { bv = v; best = e; } }
      if (best) { tx = best.x + Math.cos(G.time) * 40; ty = best.y + Math.sin(G.time) * 40; }
    }
    const dx = tx - tw.ox, dy = ty - tw.oy, d = Math.hypot(dx, dy), v = s.heliSpeed * dt;
    if (d > v) { tw.ox += dx / d * v; tw.oy += dy / d * v; } else { tw.ox = tx; tw.oy = ty; }
    tw.ox = Math.max(10, Math.min(W - 10, tw.ox)); tw.oy = Math.max(10, Math.min(H - 10, tw.oy));
  } else if (def.air === 'plane') {
    const R = 130;
    tw.pa += (s.planeSpeed / R) * dt;
    tw.ox = tw.cx + Math.cos(tw.pa) * R; tw.oy = tw.cy + Math.sin(tw.pa) * R * 0.75;
    tw.ang = Math.atan2(Math.cos(tw.pa) * 0.75, -Math.sin(tw.pa));
  }
}

function updateTower(tw, dt) {
  const s = tw.stats;
  if (tw.abCd > 0) tw.abCd -= dt;
  if (tw.boostT > 0) tw.boostT -= dt;
  if (tw.kick > 0) tw.kick = Math.max(0, tw.kick - dt * 7);
  if (tw.pop > 0) tw.pop = Math.max(0, tw.pop - dt * 3);
  updateMover(tw, dt);
  if (s.kind === 'farm') {
    if (G.roundActive && tw.pearlQueue && tw.pearlQueue.length && G.roundTime >= tw.pearlQueue[0]) {
      tw.pearlQueue.shift();
      earn(s.value);
      addFx({ type: 'pearl', x: tw.x, y: tw.y, x2: W - 40, y2: 20, life: 0.8 });
      addFx({ type: 'text', x: tw.x, y: tw.y - 20, text: `+${s.value}`, life: 0.9, color: '#f3d9fa' });
      Sound.coin();
    }
    return;
  }
  if (s.kind === 'village') {
    if (s.reveal) for (const e of G.enemies) if (e.camo && Math.hypot(e.x - tw.x, e.y - tw.y) <= s.range) e.camo = false;
    return;
  }
  const attacks = [s].concat(s.secondaries);
  const m = tw.mods || {}, rateMul = (m.rate || 1) * (tw.boostT > 0 ? tw.boost.rate : 1);
  const anyEnemy = G.enemies.some(e => !e.dead && onScreen(e));
  for (let i = 0; i < attacks.length; i++) {
    const a = attacks[i];
    tw.timers[i] = (tw.timers[i] || 0) - dt;
    if (tw.timers[i] > 0) continue;
    const range = (a.range || s.range) * (s.global || a.range >= 2000 ? 1 : (m.range || 1));
    let target = null;
    if (a.kind === 'spikes') { if (!G.roundActive) { tw.timers[i] = 0; continue; } target = true; }
    else if (a.kind === 'drop') { if (!anyEnemy || distToPaths(G.paths, tw.ox, tw.oy) > 30) { tw.timers[i] = 0; continue; } target = true; }
    else if (a.kind === 'push' || a.kind === 'hook') { target = findShip(tw.ox, tw.oy, range); }
    else if (a.kind === 'mortar') { target = findTarget(tw, 5000, a) || (anyEnemy && tw.aim && !a.autoAim ? tw.aim : null); }
    else if (i === 0 && anyEnemy && aimPoint(tw)) target = aimPoint(tw);
    else target = findTarget(tw, range, a);
    if (!target) { tw.timers[i] = 0; continue; }
    tw.timers[i] = a.rate * rateMul;
    const turn = s.kind !== 'radial' && s.kind !== 'ring' && s.kind !== 'pulse' && s.kind !== 'spikes' && TOWERS[tw.key].air !== 'plane';
    if (turn && target !== true && (i === 0 || a.kind === 'proj' || a.kind === 'chain')) tw.ang = Math.atan2(target.y - tw.oy, target.x - tw.ox);
    fire(tw, a, target, range);
  }
}

// ---------- Fähigkeiten ----------
function useAbility(tw) {
  const ab = tw.stats.ability;
  if (!ab || tw.abCd > 0 || G.over) return;
  tw.abCd = ab.cd * (1 - 0.06 * bld('leuchtturm'));
  Profile.stat('abilities');
  Sound.ability();
  addFx({ type: 'text', x: tw.x, y: tw.y - 30, text: ab.name + '!', life: 1.4, size: 20, color: '#fff3bf' });
  const src = { tower: tw, hit: null };
  switch (ab.kind) {
    case 'boostSelf': tw.boostT = ab.dur; tw.boost = { rate: ab.rate, dmg: ab.dmg || 0 }; addFx({ type: 'ring', x: tw.x, y: tw.y, r: 60, color: '#ffd43b', life: 0.6 }); break;
    case 'boostArea':
      for (const t of G.towers) if (t.key === ab.key && Math.hypot(t.x - tw.x, t.y - tw.y) <= ab.range) { t.boostT = ab.dur; t.boost = { rate: ab.rate, dmg: ab.dmg || 0 }; addFx({ type: 'ring', x: t.x, y: t.y, r: 30, color: '#ffd43b', life: 0.6 }); }
      break;
    case 'shipStrike': {
      const ships = G.enemies.filter(e => !e.dead && ENEMIES[e.t].ship).sort((p, q) => q.hp - p.hp).slice(0, ab.count);
      for (const e of ships) { addFx({ type: 'beam', x: tw.x, y: tw.y, x2: e.x, y2: e.y, life: 0.4, color: '#ff6b6b', w: 12 }); addFx({ type: 'boom', x: e.x, y: e.y, r: 70, life: 0.6 }); damageEnemy(e, ab.dmg, 'normal', src); }
      break; }
    case 'nuke': {
      let n = 0;
      for (const e of G.enemies.slice()) { if (e.dead || !onScreen(e)) continue; if (ab.range && Math.hypot(e.x - tw.x, e.y - tw.y) > ab.range) continue; damageEnemy(e, ab.dmg, 'normal', src); if (++n > 400) break; }
      if (ab.range) addFx({ type: 'boom', x: tw.x, y: tw.y, r: ab.range, life: 0.6, color: 'rgba(255,212,59,0.8)' });
      else addFx({ type: 'flashscreen', life: 0.7 });
      Sound.boom(); break; }
    case 'freezeAll':
      for (const e of G.enemies) { if (ENEMIES[e.t].ship) { e.slowT = Math.max(e.slowT, ab.dur); e.slowF = 0.3; } else e.frozen = Math.max(e.frozen, ab.dur); }
      addFx({ type: 'flashscreen', life: 0.6, color: '#d0ebff' }); break;
    case 'stunAll':
      for (const e of G.enemies.slice()) { if (e.dead) continue; damageEnemy(e, ab.dmg, 'normal', src); if (!e.dead) e.frozen = Math.max(e.frozen, ab.dur); }
      addFx({ type: 'flashscreen', life: 0.5, color: '#ffe8cc' }); Sound.boom(); break;
    case 'slowAll':
      for (const e of G.enemies) { e.slowT = Math.max(e.slowT, ab.dur); e.slowF = Math.min(e.slowF, ab.f); }
      addFx({ type: 'flashscreen', life: 0.5, color: '#5f3dc4' }); break;
    case 'inkAll': {
      const ink = Object.assign({}, tw.stats.ink, { ships: true });
      for (const e of G.enemies) applyInk(ink, e, src);
      addFx({ type: 'flashscreen', life: 0.5, color: '#343a6e' }); break; }
    case 'cash':
      G.money += ab.amount; if (ab.lives) G.lives += ab.lives;
      addFx({ type: 'text', x: tw.x, y: tw.y - 10, text: `+${ab.amount}${ab.lives ? ' / +' + ab.lives + ' ❤' : ''}`, life: 1.6, size: 20 });
      Sound.coin(); break;
    case 'spikeStorm': {
      const st = tw.stats;
      for (let i = 0; i < ab.count; i++) { const p = G.paths[i % G.paths.length]; const q = pathPos(p, Math.random() * p.len); if (q.x > 0 && q.x < W && q.y > 0 && q.y < H) addPile(tw, st, q.x + (Math.random() - 0.5) * 20, q.y + (Math.random() - 0.5) * 20); }
      break; }
    case 'burst':
      for (let i = 0; i < ab.count; i++) spawnProj(tw, ab.spec, tw.ox, tw.oy, i / ab.count * TAU, 320);
      break;
    case 'missiles': {
      const spec = { dmg: 4, pierce: 1, speed: 420, type: 'explosive', proj: 'missile', size: 6, blast: 40, blastPierce: 15, homing: true, shipMult: 2, lifeMul: 3 };
      for (let i = 0; i < ab.count; i++) spawnProj(tw, spec, tw.ox, tw.oy, Math.random() * TAU, 600);
      break; }
  }
  UI.refresh();
}

// ---------- Projektile ----------
function applyInk(ink, e, src) {
  if (!ink || (ENEMIES[e.t].ship && !ink.ships)) return;
  if (ink.slow < 1) { e.slowT = Math.max(e.slowT, ink.dur); e.slowF = Math.min(e.slowF, ink.slow); }
  if (ink.dot > 0) { e.dot = { dmg: ink.dot, rate: ink.dotRate, src }; if (e.dotT <= 0) e.dotT = ink.dotRate; }
}
function explode(p, x, y) {
  let left = p.blastPierce || 10;
  for (const e of G.enemies.slice()) {
    if (left <= 0) break;
    if (e.dead) continue;
    if (Math.hypot(e.x - x, e.y - y) > p.blast + ENEMIES[e.t].size * 0.6) continue;
    left--;
    if (p.ink) applyInk(p.ink, e, p);
    if (p.dmg > 0) damageEnemy(e, p.dmg, p.type, p);
    if (p.stun && !e.dead && !ENEMIES[e.t].ship) e.frozen = Math.max(e.frozen, p.stun);
  }
  if (p.type === 'ink') addFx({ type: 'boom', x, y, r: p.blast + 8, life: 0.4, color: 'rgba(52,58,110,0.7)', color2: 'rgba(121,80,242,0.8)' });
  else if (p.proj === 'flash') addFx({ type: 'boom', x, y, r: p.blast + 10, life: 0.35, color: 'rgba(255,255,255,0.8)', color2: '#fff' });
  else { addFx({ type: 'boom', x, y, r: p.blast + 10, life: 0.4 }); Sound.boom(); }
  if (p.frag) {
    const frag = { dmg: p.fragDmg || 1, pierce: 1, type: 'sharp', proj: 'needle', size: 4, speed: 380 };
    for (let i = 0; i < p.frag; i++) spawnProj(p.tower, frag, x, y, i / p.frag * TAU, 60);
  }
}
function updateProj(p, dt) {
  if (p.w) { const c = Math.cos(p.w * dt), s = Math.sin(p.w * dt); const vx = p.vx * c - p.vy * s; p.vy = p.vx * s + p.vy * c; p.vx = vx; }
  if (p.homing) {
    p.ht = (p.ht || 0) - dt;
    if (p.ht <= 0) {
      p.ht = 0.1; let best = null, bd = 260;
      for (const e of G.enemies) { if (e.dead || p.hit.has(e.id) || (e.camo && !p.camo)) continue; const d = Math.hypot(e.x - p.x, e.y - p.y); if (d < bd) { bd = d; best = e; } }
      p.tgt = best;
    }
    if (p.tgt && !p.tgt.dead) {
      const want = Math.atan2(p.tgt.y - p.y, p.tgt.x - p.x), cur = Math.atan2(p.vy, p.vx);
      let dA = want - cur; while (dA > Math.PI) dA -= TAU; while (dA < -Math.PI) dA += TAU;
      const na = cur + Math.max(-8 * dt, Math.min(8 * dt, dA));
      p.vx = Math.cos(na) * p.speed; p.vy = Math.sin(na) * p.speed;
    }
  }
  if (TRAIL_COL[p.proj]) { (p.tr || (p.tr = [])).push(p.x, p.y); if (p.tr.length > 16) p.tr.splice(0, 2); }
  p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
  if (p.life <= 0 || p.x < -30 || p.x > W + 30 || p.y < -30 || p.y > H + 30) { p.dead = true; return; }
  for (const e of G.enemies) {
    if (e.dead || p.hit.has(e.id)) continue;
    const r = ENEMIES[e.t].size + p.size;
    const dx = e.x - p.x, dy = e.y - p.y;
    if (dx * dx + dy * dy > r * r) continue;
    p.hit.add(e.id);
    if (p.blast) { explode(p, p.x, p.y); p.dead = true; return; }
    if (p.ink) applyInk(p.ink, e, p);
    if (p.dmg > 0) damageEnemy(e, p.dmg, p.type, p);
    if (p.knock && !e.dead && !ENEMIES[e.t].ship && Math.random() < 0.3) e.dist = Math.max(0, e.dist - p.knock);
    p.pierce--;
    if (p.pierce <= 0) { p.dead = true; return; }
  }
}
function updatePiles(dt) {
  for (const pl of G.piles) {
    pl.life -= dt;
    if (pl.life <= 0) { pl.dead = true; continue; }
    for (const e of G.enemies) {
      if (e.dead || pl.hit.has(e.id)) continue;
      if (Math.hypot(e.x - pl.x, e.y - pl.y) > 11 + ENEMIES[e.t].size * 0.7) continue;
      pl.hit.add(e.id);
      damageEnemy(e, pl.dmg, pl.type, pl);
      if (--pl.count <= 0) {
        pl.dead = true;
        if (pl.blast) explode({ blast: pl.blast, blastPierce: 20, dmg: 2, type: 'explosive', tower: pl.tower, hit: new Set(), proj: 'bomb' }, pl.x, pl.y);
        break;
      }
    }
  }
  G.piles = G.piles.filter(p => !p.dead);
}
function updateShells(dt) {
  for (const sh of G.shells) { sh.t -= dt; if (sh.t <= 0) { sh.dead = true; explode(sh.p, sh.x, sh.y); } }
  G.shells = G.shells.filter(s => !s.dead);
}

function addFx(f) { f.t = 0; G.fx.push(f); }

// ---------- Hauptschritt ----------
function step(dt) {
  if (G.over && !G.won) return;
  G.time += dt;
  if (G.roundActive) {
    G.roundTime += dt;
    while (G.spawnQueue.length && G.spawnQueue[0].time <= G.roundTime) {
      const s = G.spawnQueue.shift();
      const pi = G.spawnCounter++ % G.paths.length;
      G.enemies.push(makeEnemy(s.t, pi, 0, { camo: s.camo, regen: s.regen }));
    }
    // Apokalypse: nächste Runde startet sofort, sobald alle Quallen unterwegs sind
    if (G.mode === 'apoc' && !G.spawnQueue.length && !G.over && (G.round < G.maxRound || G.freeplay)) {
      const got = payRound();
      addFx({ type: 'text', x: W / 2, y: 60, text: `Runde ${G.round + 1}!` + (got ? ` +${got}` : ''), life: 1.6, size: 22, color: '#ffc9c9' });
      G.roundActive = false; startRound();
    }
  } else if (G.auto && !G.over && G.autoTimer > 0) {
    G.autoTimer -= dt;
    if (G.autoTimer <= 0) startRound();
  }
  for (const e of G.enemies) if (!e.dead) updateEnemy(e, dt);
  for (const tw of G.towers) updateTower(tw, dt);
  for (const p of G.projs) if (!p.dead) updateProj(p, dt);
  updatePiles(dt);
  updateTraps(dt);
  updateShells(dt);
  G.enemies = G.enemies.filter(e => !e.dead);
  G.projs = G.projs.filter(p => !p.dead);
  for (const f of G.fx) f.t += dt;
  G.fx = G.fx.filter(f => f.t < f.life);
  if (G.roundActive && !G.spawnQueue.length && !G.enemies.length && !G.over) endRound();
}

// ---------- Fortschritt ----------
function loadMedals() { try { return JSON.parse(localStorage.getItem('quallentd_medals') || '{}'); } catch (e) { return {}; } }
function saveMedal(mapId, diff) {
  const m = loadMedals(); m[mapId] = m[mapId] || {}; m[mapId][diff] = true;
  try { localStorage.setItem('quallentd_medals', JSON.stringify(m)); } catch (e) { }
}
