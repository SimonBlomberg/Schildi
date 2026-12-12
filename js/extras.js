'use strict';
// ================= Spielmodi, Extras, Rang, Erfolge, tägliche Herausforderung =================

const MODES = {
  standard: { name: 'Standard', desc: 'Das klassische Spiel.', mult: 1 },
  apoc:     { name: 'Apokalypse', desc: 'Die Runden kommen ohne Pause direkt hintereinander.', mult: 1.6 },
  ebbe:     { name: 'Ebbe', desc: 'Start mit 20.000 Perlen, aber kein Einkommen. Runden 31 bis 50.', mult: 1.5 },
  half:     { name: 'Halbe Perlen', desc: 'Du verdienst nur die Hälfte.', mult: 1.4 },
  reverse:  { name: 'Gegenströmung', desc: 'Die Quallen schwimmen den Pfad rückwärts.', mult: 1.1 },
  primary:  { name: 'Nur Primär', desc: 'Nur Schildkröten aus dem Reiter Primär.', mult: 1.3 },
};

const POWERS = {
  roadspikes: { name: 'Stachelstraße', short: 'Stacheln', stars: 3, place: 'path', desc: 'Legt 25 Stacheln auf den Pfad.' },
  glue:       { name: 'Klebefalle', short: 'Kleber', stars: 4, place: 'path', desc: 'Verlangsamt die nächsten 50 Quallen stark.' },
  puffer:     { name: 'Kugelfisch-Bombe', short: 'Kugelfisch', stars: 5, place: 'any', desc: 'Bläst sich 3 Sekunden auf und explodiert. Trifft alles im Umkreis.' },
  mine:       { name: 'Schiffsmine', short: 'Mine', stars: 8, place: 'path', desc: 'Trifft das nächste Quallenschiff mit 1.500 Schaden.' },
  freeze:     { name: 'Eiswelle', short: 'Eiswelle', stars: 6, place: 'none', desc: 'Friert alle Quallen 4 Sekunden ein.' },
  cash:       { name: 'Perlenregen', short: 'Perlen', stars: 6, place: 'none', desc: 'Sofort Perlen: 300 plus 15 pro Runde.' },
  storm:      { name: 'Schildkrötensturm', short: 'Sturm', stars: 10, place: 'none', desc: 'Ein Schwarm fliegender Schildkröten: jede Qualle verliert 2 Schichten, Schiffe 500 Leben.' },
};
const POWER_ORDER = ['roadspikes', 'glue', 'puffer', 'mine', 'freeze', 'cash', 'storm'];

const ACHIEVEMENTS = [
  { id: 'first', name: 'Erster Sieg', desc: 'Gewinne ein Spiel.' },
  { id: 'pop1k', name: 'Blubberer', desc: 'Lass 1.000 Quallen platzen.', stat: 'pops', goal: 1000 },
  { id: 'pop25k', name: 'Quallenschreck', desc: 'Lass 25.000 Quallen platzen.', stat: 'pops', goal: 25000 },
  { id: 'pop250k', name: 'Riffwächter', desc: 'Lass 250.000 Quallen platzen.', stat: 'pops', goal: 250000 },
  { id: 'ships', name: 'Schiffeversenker', desc: 'Zerstöre 25 Quallenschiffe.', stat: 'ships', goal: 25 },
  { id: 'levi', name: 'Leviathan-Bezwinger', desc: 'Zerstöre einen Quallen-Leviathan.' },
  { id: 'tier4', name: 'Meisterschildkröte', desc: 'Kaufe ein Upgrade der Stufe 4.' },
  { id: 'towers', name: 'Baumeister', desc: 'Platziere 200 Schildkröten.', stat: 'towers', goal: 200 },
  { id: 'abilities', name: 'Knopfdrücker', desc: 'Setze 50 Fähigkeiten ein.', stat: 'abilities', goal: 50 },
  { id: 'powers', name: 'Trickkiste', desc: 'Setze 10 Extras ein.', stat: 'powers', goal: 10 },
  { id: 'hard', name: 'Harter Panzer', desc: 'Gewinne auf Schwer.' },
  { id: 'perfect', name: 'Kein Kratzer', desc: 'Gewinne, ohne ein Leben zu verlieren.' },
  { id: 'expert', name: 'Tiefseetaucher', desc: 'Gewinne auf einer Experten-Karte.' },
  { id: 'maps', name: 'Weltenbummler', desc: 'Gewinne auf 5 verschiedenen Karten.' },
  { id: 'apoc', name: 'Überlebender', desc: 'Gewinne im Modus Apokalypse.' },
  { id: 'ebbe', name: 'Sparfuchs', desc: 'Gewinne im Modus Ebbe.' },
  { id: 'daily', name: 'Tagwerk', desc: 'Schaffe eine tägliche Herausforderung.' },
];

// ---------- Profil (localStorage) ----------
const Profile = {
  d: null,
  load() {
    let d = null;
    try { d = JSON.parse(localStorage.getItem('quallentd_profile') || 'null'); } catch (e) { }
    this.d = Object.assign({ xp: 0, stars: 25, stats: {}, ach: {}, daily: {}, wins: {}, bld: {}, skills: {}, coral: 60 }, d || {});
    const b = this.d.bld;
    if (!b.hall) b.hall = Math.max(1, ...Object.values(b).map(v => +v || 0));
    return this.d;
  },
  save() { try { localStorage.setItem('quallentd_profile', JSON.stringify(this.d)); } catch (e) { } },
  rank(xp = this.d.xp) { let r = 1; while (xp >= this.need(r)) r++; return r; },
  need(r) { return Math.round(400 * Math.pow(r, 1.75)); }, // XP gesamt für Rang r+1
  addXp(n) {
    const before = this.rank();
    this.d.xp += Math.round(n * (1 + 0.1 * bld('akademie')));
    const after = this.rank();
    if (after > before) {
      this.d.stars += 5 * (after - before);
      const un = []; for (let r = before + 1; r <= after; r++) un.push(...unlocksAt(r));
      toast(`Rang ${after} erreicht!`, `+${5 * (after - before)} ★` + (un.length ? ' · Neu: ' + un.join(', ') : ''));
      if (typeof UI !== 'undefined' && G) { UI.buildShop(); }
    }
  },
  stat(k, n = 1) {
    const s = this.d.stats; s[k] = (s[k] || 0) + n;
    for (const a of ACHIEVEMENTS) if (a.stat === k && s[k] >= a.goal) this.unlock(a.id);
  },
  unlock(id) {
    if (this.d.ach[id]) return;
    this.d.ach[id] = Date.now();
    this.d.stars += 5;
    const a = ACHIEVEMENTS.find(x => x.id === id);
    toast('Erfolg: ' + a.name, a.desc + ' +5 ★');
    this.save();
  },
};
Profile.load();

function toast(title, text) {
  const box = document.getElementById('toasts'); if (!box) return;
  const el = document.createElement('div'); el.className = 'toast';
  el.innerHTML = `<b>${title}</b><span>${text}</span>`;
  box.appendChild(el);
  setTimeout(() => el.classList.add('out'), 3200);
  setTimeout(() => el.remove(), 3800);
}

// ---------- Tägliche Herausforderung ----------
function todayKey() { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function dailyChallenge(key = todayKey()) {
  let h = 0; for (const c of key) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const r = mulberry32(h);
  const mapIdx = Math.floor(r() * MAPS.length);
  const mode = ['standard', 'standard', 'half', 'reverse', 'apoc'][Math.floor(r() * 5)];
  const attackers = ['dart', 'boomer', 'bomb', 'tack', 'ink', 'sniper', 'mortar', 'wizard', 'shadow'];
  const pool = TOWER_ORDER.filter(k => !TOWERS[k].water || (MAPS[mapIdx].water || []).length);
  const allowed = new Set([attackers[Math.floor(r() * attackers.length)]]);
  while (allowed.size < 5) allowed.add(pool[Math.floor(r() * pool.length)]);
  const rounds = [30, 35, 40][Math.floor(r() * 3)];
  const money = 500 + Math.floor(r() * 6) * 100;
  return { key, mapIdx, mode, allowed: [...allowed], rounds, money, diff: 'medium' };
}

// ---------- Hooks ins Spiel ----------
function setupMode(opts) {
  const mode = opts.mode || 'standard';
  G.mode = mode; G.cashMul = 1; G.noIncome = false; G.allowed = null; G.daily = opts.daily || null;
  G.traps = []; G.startLives = G.lives; G.powersUsed = 0;
  if (mode === 'reverse') G.paths = G.map.paths.map(p => makePath(p.slice().reverse(), G.map.smooth));
  if (mode === 'half') G.cashMul = 0.5;
  if (mode === 'primary') G.allowed = TOWER_ORDER.filter(k => TOWERS[k].cat === 0);
  if (mode === 'ebbe') { G.money = 20000; G.round = 30; G.maxRound = 50; G.noIncome = true; }
  if (G.daily) { G.allowed = G.daily.allowed; G.maxRound = G.daily.rounds; G.money = G.daily.money; }
  G.money += 100 * bld('bank'); G.lives += 15 * bld('lazarett'); G.coralWon = 0; G.startLives = G.lives;
}
function earn(v) {
  if (G.noIncome) return 0;
  v *= G.cashMul; G.money += v; return v;
}
function towerAllowed(k) {
  if (G && G.daily) return G.daily.allowed.includes(k);
  if (!towerUnlocked(k)) return false;
  return !G || !G.allowed || G.allowed.includes(k);
}

function onEnemyPopped(e) {
  const d = ENEMIES[e.t];
  Profile.d.stats.pops = (Profile.d.stats.pops || 0) + 1;
  G.sessionXp = (G.sessionXp || 0) + (d.ship ? 25 : 1);
  if (d.ship) { Profile.stat('ships'); if (e.t === 'leviathan') Profile.unlock('levi'); }
}
function onRoundEnd() {
  for (const a of ACHIEVEMENTS) if (a.stat === 'pops' && (Profile.d.stats.pops || 0) >= a.goal) Profile.unlock(a.id);
  Profile.addXp((G.sessionXp || 0) + G.round * 3); G.sessionXp = 0;
  addCoral(1 + Math.floor(G.round / 20));
  if (G.round % 10 === 0) { Profile.d.stars += 1; addFx({ type: 'text', x: W / 2, y: 90, text: '+1 ★', life: 1.6, size: 20, color: '#ffe066' }); }
  Profile.save();
}
function onWin() {
  const base = { easy: 10, medium: 20, hard: 35 }[G.diffKey] || 10;
  let stars = Math.round(base * MODES[G.mode].mult);
  Profile.unlock('first');
  if (G.diffKey === 'hard') Profile.unlock('hard');
  if (G.lives >= G.startLives) Profile.unlock('perfect');
  if (G.map.diff === 'Experte') Profile.unlock('expert');
  if (G.mode === 'apoc') Profile.unlock('apoc');
  if (G.mode === 'ebbe') Profile.unlock('ebbe');
  Profile.d.wins[G.map.id] = true;
  if (Object.keys(Profile.d.wins).length >= 5) Profile.unlock('maps');
  if (G.daily && !Profile.d.daily[G.daily.key]) { Profile.d.daily[G.daily.key] = true; stars += 30; Profile.unlock('daily'); }
  stars = Math.round(stars * (1 + 0.1 * bld('sternwarte')));
  Profile.d.stars += stars;
  G.starsWon = stars;
  addCoral(Math.round(({ easy: 15, medium: 25, hard: 40 }[G.diffKey] || 15) * MODES[G.mode].mult));
  Profile.save();
}

// ---------- Extras einsetzen ----------
function onPathSpot(x, y) { return distToPaths(G.paths, x, y) < PATH_W / 2 + 4; }
function canUsePower(k, x, y) {
  const p = POWERS[k];
  if (Profile.d.stars < p.stars || G.over) return false;
  if (p.place === 'path') return onPathSpot(x, y);
  return true;
}
function usePower(k, x, y) {
  const p = POWERS[k];
  if (p.place !== 'none' && !canUsePower(k, x, y)) return false;
  if (Profile.d.stars < p.stars || G.over) return false;
  Profile.d.stars -= p.stars; Profile.stat('powers'); Profile.save();
  Sound.ability();
  switch (k) {
    case 'roadspikes':
      G.piles.push({ x, y, count: 25, dmg: 1, type: 'normal', shipMult: 1, life: 9999, persist: true, blast: 0, hit: new Set(), tower: null, rot: Math.random() * TAU, road: true });
      break;
    case 'glue': G.traps.push({ kind: 'glue', x, y, uses: 50, hit: new Set() }); break;
    case 'mine': G.traps.push({ kind: 'mine', x, y }); break;
    case 'puffer': G.traps.push({ kind: 'puffer', x, y, t: 3 }); break;
    case 'freeze':
      for (const e of G.enemies) { if (ENEMIES[e.t].ship) { e.slowT = 4; e.slowF = 0.5; } else e.frozen = Math.max(e.frozen, 4); }
      addFx({ type: 'flashscreen', life: 0.5, color: '#d0f0ff' });
      break;
    case 'cash': { const v = 300 + G.round * 15; G.money += v; addFx({ type: 'text', x: W / 2, y: H / 2, text: `+${v} Perlen`, life: 1.6, size: 26, color: '#ffe066' }); Sound.coin(); break; }
    case 'storm': {
      const list = G.enemies.slice();
      for (const e of list) { if (e.dead) continue; if (ENEMIES[e.t].ship) damageEnemy(e, 500, 'normal', null); else damageEnemy(e, 2, 'normal', null); }
      addFx({ type: 'storm', life: 1.6, seed: Math.random() * 100 });
      break;
    }
  }
  return true;
}
function updateTraps(dt) {
  for (const tr of G.traps) {
    if (tr.kind === 'glue') {
      for (const e of G.enemies) {
        if (e.dead || tr.hit.has(e.id) || ENEMIES[e.t].ship) continue;
        if (Math.hypot(e.x - tr.x, e.y - tr.y) > 22) continue;
        tr.hit.add(e.id); e.slowT = 8; e.slowF = 0.35;
        if (--tr.uses <= 0) { tr.dead = true; break; }
      }
    } else if (tr.kind === 'mine') {
      const s = G.enemies.find(e => !e.dead && ENEMIES[e.t].ship && Math.hypot(e.x - tr.x, e.y - tr.y) < ENEMIES[e.t].size);
      if (s) { tr.dead = true; damageEnemy(s, 1500, 'normal', null); addFx({ type: 'boom', x: tr.x, y: tr.y, r: 90, life: 0.6 }); Sound.boom(); }
    } else if (tr.kind === 'puffer') {
      tr.t -= dt;
      if (tr.t <= 0) {
        tr.dead = true;
        for (const e of G.enemies.slice()) { if (e.dead || Math.hypot(e.x - tr.x, e.y - tr.y) > 110) continue; damageEnemy(e, ENEMIES[e.t].ship ? 250 : 12, 'normal', null); }
        addFx({ type: 'boom', x: tr.x, y: tr.y, r: 120, life: 0.6 }); addFx({ type: 'ring', x: tr.x, y: tr.y, r: 115, color: '#ffe066', life: 0.5 }); Sound.boom();
      }
    }
  }
  G.traps = G.traps.filter(t => !t.dead);
}
function drawTraps(ctx, t) {
  for (const tr of G.traps) {
    ctx.save(); ctx.translate(tr.x, tr.y);
    if (tr.kind === 'glue') {
      ctx.fillStyle = 'rgba(150,230,40,0.85)'; ctx.strokeStyle = '#2f5a07'; ctx.lineWidth = 2.5;
      ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, r = 18 + Math.sin(i * 2.3) * 4; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.8); } ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.ellipse(-6, -5, 5, 2.5, -0.4, 0, TAU); ctx.fill();
      ctx.fillStyle = '#2f5a07'; ctx.font = 'bold 10px "Trebuchet MS",sans-serif'; ctx.textAlign = 'center'; ctx.fillText(tr.uses, 0, 4);
    } else if (tr.kind === 'mine') {
      ctx.fillStyle = '#2a313c'; ctx.strokeStyle = '#0d1117'; ctx.lineWidth = 2.5;
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 9, Math.sin(a) * 9); ctx.lineTo(Math.cos(a) * 15, Math.sin(a) * 15); ctx.stroke(); }
      ctx.beginPath(); ctx.arc(0, 0, 11, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = Math.sin(t * 8) > 0 ? '#ff3b3b' : '#7a1010'; ctx.beginPath(); ctx.arc(0, 0, 3.5, 0, TAU); ctx.fill();
    } else if (tr.kind === 'puffer') {
      const k = 1 - tr.t / 3, r = 9 + k * 9 + Math.sin(t * 20) * k * 1.5;
      ctx.fillStyle = '#ffd21a'; ctx.strokeStyle = '#7a5000'; ctx.lineWidth = 2.5;
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); ctx.lineTo(Math.cos(a) * (r + 5), Math.sin(a) * (r + 5)); ctx.stroke(); }
      ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(r * 0.35, -r * 0.25, r * 0.25, 0, TAU); ctx.fill();
      ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(r * 0.42, -r * 0.25, r * 0.13, 0, TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(255,60,60,0.5)'; ctx.lineWidth = 2; ctx.setLineDash([6, 5]); ctx.beginPath(); ctx.arc(0, 0, 110, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    }
    ctx.restore();
  }
}
function powerIcon(k, size = 56) {
  const c = document.createElement('canvas'); c.width = size * 2; c.height = size * 2;
  const x = c.getContext('2d'); x.scale(2 * size / 56, 2 * size / 56); x.translate(28, 28);
  switch (k) {
    case 'roadspikes': for (let i = 0; i < 5; i++) drawStar(x, -10 + (i % 3) * 10, -6 + Math.floor(i / 3) * 12, 6, '#e9ecef', i, 6, 0.4, '#343a40'); break;
    case 'glue': x.fillStyle = '#96e628'; x.strokeStyle = '#2f5a07'; x.lineWidth = 3; x.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, r = 18 + Math.sin(i * 2.3) * 4; x.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.8); } x.closePath(); x.fill(); x.stroke(); break;
    case 'puffer': x.fillStyle = '#ffd21a'; x.strokeStyle = '#7a5000'; x.lineWidth = 3; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; x.beginPath(); x.moveTo(Math.cos(a) * 15, Math.sin(a) * 15); x.lineTo(Math.cos(a) * 21, Math.sin(a) * 21); x.stroke(); } x.beginPath(); x.arc(0, 0, 15, 0, TAU); x.fill(); x.stroke(); x.fillStyle = '#111'; x.beginPath(); x.arc(6, -4, 2.5, 0, TAU); x.fill(); break;
    case 'mine': x.fillStyle = '#2a313c'; x.strokeStyle = '#0d1117'; x.lineWidth = 3; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; x.beginPath(); x.moveTo(Math.cos(a) * 12, Math.sin(a) * 12); x.lineTo(Math.cos(a) * 20, Math.sin(a) * 20); x.stroke(); } x.beginPath(); x.arc(0, 0, 14, 0, TAU); x.fill(); x.stroke(); x.fillStyle = '#ff3b3b'; x.beginPath(); x.arc(0, 0, 4, 0, TAU); x.fill(); break;
    case 'freeze': drawStar(x, 0, 0, 20, '#bfefff', 0, 6, 0.35, '#1b6fa8'); break;
    case 'cash': for (let i = 0; i < 4; i++) { x.fillStyle = '#fff'; x.strokeStyle = '#d17ad8'; x.lineWidth = 2.5; x.beginPath(); x.arc(-9 + (i % 2) * 16, -7 + Math.floor(i / 2) * 15, 8, 0, TAU); x.fill(); x.stroke(); } break;
    case 'storm': for (let i = 0; i < 3; i++) drawTurtle(x, -10 + i * 10, -8 + i * 8, 0, 'dart', [0, 0, 0], 0, { noPips: true, noShadow: true, scale: 0.55 }); break;
  }
  return c;
}

// ---------- Freischaltungen über den Rang (wie in BTD5) ----------
const TOWER_RANK = { dart: 1, tack: 1, boomer: 2, bomb: 3, ice: 4, ink: 5, sniper: 6, farm: 7, wizard: 8, boat: 9, mortar: 10, heli: 11, ace: 12, village: 13, spikes: 14, shadow: 15, dartling: 16, super: 18 };
const MAP_RANK = { 'Anfänger': 1, 'Mittel': 3, 'Schwer': 6, 'Experte': 10 };
const MAP_CATS = ['Anfänger', 'Mittel', 'Schwer', 'Experte'];
function towerUnlocked(k) { return Profile.rank() >= (TOWER_RANK[k] || 1); }
function mapUnlocked(m) { return Profile.rank() >= (MAP_RANK[m.diff] || 1); }
function mapWon(m) { const md = loadMedals()[m.id] || {}; return !!(md.easy || md.medium || md.hard); }
function modeUnlocked(m, mode) { return mode === 'standard' || mapWon(m); }
function unlocksAt(r) {
  const out = [];
  for (const k of TOWER_ORDER) if (TOWER_RANK[k] === r) out.push(TOWERS[k].short);
  for (const c of MAP_CATS) if (MAP_RANK[c] === r && r > 1) out.push('Karten: ' + c);
  return out;
}

// ---------- Stadt-Gebäude (dauerhafte Boni, mit Korallen gebaut) ----------
// ---------- Schildi-Stadt ----------
// Gebäude der Stadt. Jede Stufe kostet Korallen; kein Gebäude darf höher sein als die Panzerhalle.
const BUILDINGS = {
  hall:       { name: 'Panzerhalle', icon: '🏛️', per: 'Herz der Stadt: erlaubt höhere Stufen bei allen Gebäuden', cost: [0, 60, 150, 300, 500], eff: lv => `Gebäude bis Stufe ${lv}` },
  bank:       { name: 'Perlenbank', icon: '🏦', per: '+100 Startperlen', cost: [15, 35, 70, 120, 200], eff: lv => `+${100 * lv} Startperlen` },
  lazarett:   { name: 'Riff-Lazarett', icon: '⛑️', per: '+15 Startleben', cost: [15, 35, 70, 120, 200], eff: lv => `+${15 * lv} Startleben` },
  schmiede:   { name: 'Korallenschmiede', icon: '⚒️', per: 'Primär-Schildkröten 5 % schneller', cost: [20, 40, 80, 140, 220], eff: lv => `Primär +${5 * lv} % Tempo` },
  kaserne:    { name: 'Hafenkaserne', icon: '🏰', per: 'Militär-Schildkröten +5 % Reichweite', cost: [20, 40, 80, 140, 220], eff: lv => `Militär +${5 * lv} % Reichweite` },
  zauber:     { name: 'Zauberturm', icon: '🔮', per: 'Magie-Schildkröten +1 Durchschlag', cost: [20, 40, 80, 140, 220], eff: lv => `Magie +${lv} Durchschlag` },
  markt:      { name: 'Muschelmarkt', icon: '🐚', per: 'Alles 2 % günstiger', cost: [20, 45, 90, 150, 240], eff: lv => `${2 * lv} % Rabatt` },
  leuchtturm: { name: 'Leuchtturm', icon: '🗼', per: 'Fähigkeiten laden 6 % schneller', cost: [20, 40, 80, 140, 220], eff: lv => `Fähigkeiten −${6 * lv} % Abklingzeit` },
  akademie:   { name: 'Schildi-Akademie', icon: '🎓', per: '+10 % Erfahrung. Schaltet Skills (ab Stufe 1) und Meisterstufen (ab Stufe 2) frei', cost: [25, 50, 100, 160, 250], eff: lv => `+${10 * lv} % EP` + (lv >= 2 ? ', Meisterstufen frei' : lv >= 1 ? ', Skills frei' : '') },
  korallen:   { name: 'Korallenfarm', icon: '🪸', per: '+15 % Korallen aus jedem Spiel', cost: [15, 35, 70, 120, 200], eff: lv => `+${15 * lv} % Korallen` },
  werft:      { name: 'Werft', icon: '⛵', per: 'Wasser-Schildkröten 6 % schneller und +4 % Reichweite', cost: [20, 40, 80, 140, 220], eff: lv => `Wasser +${6 * lv} % Tempo, +${4 * lv} % Reichweite` },
  flugfeld:   { name: 'Flugfeld', icon: '🛩️', per: 'Luft-Schildkröten 6 % schneller', cost: [20, 40, 80, 140, 220], eff: lv => `Luft +${6 * lv} % Tempo` },
  sternwarte: { name: 'Sternwarte', icon: '🔭', per: '+10 % Seesterne aus Siegen', cost: [25, 50, 100, 160, 250], eff: lv => `+${10 * lv} % Seesterne` },
};
const BUILDING_ORDER = Object.keys(BUILDINGS);
function bld(k) { return ((Profile.d && Profile.d.bld) || {})[k] || 0; }
function addCoral(n) {
  n = Math.round(n * (1 + 0.15 * bld('korallen')));
  Profile.d.coral = (Profile.d.coral || 0) + n;
  if (typeof G !== 'undefined' && G) G.coralWon = (G.coralWon || 0) + n;
  return n;
}
function buildState(k) {
  const lv = bld(k), B = BUILDINGS[k], c = B.cost[lv];
  if (c === undefined) return { state: 'max', lv };
  if (k !== 'hall' && lv >= bld('hall')) return { state: 'locked', lv, cost: c, why: `Panzerhalle Stufe ${lv + 1} nötig` };
  return { state: (Profile.d.coral || 0) >= c ? 'ok' : 'poor', lv, cost: c };
}
function buyBuilding(k) {
  const st = buildState(k);
  if (st.state !== 'ok') return false;
  Profile.d.coral -= st.cost; Profile.d.bld[k] = st.lv + 1; Profile.save();
  return true;
}

// ---------- Akademie: Skills und Meisterstufe ----------
const SKILLS = {
  range:  { name: 'Weitblick', desc: '+8 % Reichweite', cost: 6 },
  rate:   { name: 'Flinke Flossen', desc: '8 % schneller', cost: 8 },
  pierce: { name: 'Harter Panzer', desc: '+1 Durchschlag', cost: 8 },
  master: { name: 'Meisterstufe', desc: 'Schaltet eine 5. Upgrade-Stufe in jedem Pfad frei', cost: 30 },
};
function skill(k, s) { return !!(((Profile.d && Profile.d.skills) || {})[k] || {})[s]; }
function skillState(k, s) {
  if (skill(k, s)) return 'owned';
  if (!towerUnlocked(k)) return 'rank';
  const need = s === 'master' ? 2 : 1;
  if (bld('akademie') < need) return 'acad';
  return Profile.d.stars >= SKILLS[s].cost ? 'ok' : 'poor';
}
function buySkill(k, s) {
  if (skillState(k, s) !== 'ok') return false;
  Profile.d.stars -= SKILLS[s].cost;
  (Profile.d.skills[k] = Profile.d.skills[k] || {})[s] = true;
  Profile.save();
  return true;
}
function masterUnlocked(k) { return skill(k, 'master'); }
// Stufe 5 für jeden Pfad: verstärkt den fertigen Turm (wird nach allen Upgrades angewendet).
for (const k of Object.keys(TOWERS)) {
  const def = TOWERS[k];
  def.paths.forEach((path, p) => {
    if (path.length > 4) return;
    const t4 = path[3];
    path.push({ n: 'Meister: ' + t4.n, c: Math.round(t4.c * 2.5 / 50) * 50, d: 'Meisterstufe: viel mehr Schaden, Durchschlag, Tempo und Reichweite', f: s => { s.master = true; }, master: true });
  });
}
function boostAttack(a) {
  if (a.dmg) a.dmg = Math.ceil(a.dmg * 1.6) + 1;
  if (a.pierce) a.pierce = Math.ceil(a.pierce * 1.5) + 2;
  if (a.rate) a.rate *= 0.75;
  if (a.range && !a.global) a.range *= 1.1;
  if (a.blast) a.blast *= 1.15;
}

function applyBuildings(def, s, key) {
  if (s.master) {
    boostAttack(s);
    for (const a of s.secondaries || []) boostAttack(a);
    if (s.pearls) { s.pearls = Math.ceil(s.pearls * 1.5); s.value = Math.round(s.value * 1.4); }
  }
  const cat = def.cat;
  let rate = 1, range = 1;
  if (cat === 0) rate *= 1 - 0.05 * bld('schmiede');
  if (cat === 1) range *= 1 + 0.05 * bld('kaserne');
  if (cat === 2 && s.pierce) s.pierce += bld('zauber');
  if (def.water) { rate *= 1 - 0.06 * bld('werft'); range *= 1 + 0.04 * bld('werft'); }
  if (def.air) rate *= 1 - 0.06 * bld('flugfeld');
  if (key && skill(key, 'range')) range *= 1.08;
  if (key && skill(key, 'rate')) rate *= 0.92;
  if (key && skill(key, 'pierce') && s.pierce) s.pierce += 1;
  if (s.rate) s.rate *= rate;
  if (s.range && !s.global) s.range *= range;
  for (const a of s.secondaries || []) { if (a.rate) a.rate *= rate; if (a.range && !a.global) a.range *= range; }
}
