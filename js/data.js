'use strict';
// ================= Grunddaten =================
const W = 1000, H = 650, PATH_W = 46;
const BASE_SPEED = 62; // Pixel pro Sekunde bei Geschwindigkeit 1

// ---------- Quallen ----------
const ENEMIES = {
  red:      { name: 'Feuerqualle',      hp: 1,    speed: 1.0,  color: '#ff2e2e', size: 12, children: [] },
  blue:     { name: 'Blauqualle',       hp: 1,    speed: 1.4,  color: '#2b7dff', size: 13, children: ['red'] },
  green:    { name: 'Grünqualle',       hp: 1,    speed: 1.8,  color: '#22d44a', size: 14, children: ['blue'] },
  yellow:   { name: 'Blitzqualle',      hp: 1,    speed: 3.2,  color: '#ffe01a', size: 14, children: ['green'] },
  pink:     { name: 'Rosaqualle',       hp: 1,    speed: 3.5,  color: '#ff4fc0', size: 15, children: ['yellow'] },
  black:    { name: 'Schattenqualle',   hp: 1,    speed: 1.8,  color: '#24243a', size: 10, children: ['pink', 'pink'], immune: ['explosive'] },
  white:    { name: 'Schneequalle',     hp: 1,    speed: 2.0,  color: '#f6faff', size: 10, children: ['pink', 'pink'], immune: ['cold'] },
  lead:     { name: 'Panzerqualle',     hp: 1,    speed: 1.0,  color: '#97a3bb', size: 15, children: ['black', 'black'], immune: ['sharp', 'cold'] },
  zebra:    { name: 'Tigerqualle',      hp: 1,    speed: 1.8,  color: '#ffffff', size: 15, children: ['black', 'white'], immune: ['explosive', 'cold'] },
  rainbow:  { name: 'Regenbogenqualle', hp: 1,    speed: 2.2,  color: '#ff9f1c', size: 16, children: ['zebra', 'zebra'] },
  ceramic:  { name: 'Steinqualle',      hp: 10,   speed: 2.5,  color: '#d0742a', size: 17, children: ['rainbow', 'rainbow'] },
  ship:     { name: 'Quallenschiff',    hp: 200,  speed: 1.0,  color: '#2fa8ff', size: 36, children: ['ceramic', 'ceramic', 'ceramic', 'ceramic'], ship: true, reward: 40 },
  cruiser:  { name: 'Quallenkreuzer',   hp: 700,  speed: 0.8,  color: '#ff6a14', size: 46, children: ['ship', 'ship', 'ship', 'ship'], ship: true, reward: 80 },
  leviathan:{ name: 'Quallen-Leviathan',hp: 4000, speed: 0.55, color: '#8a4dff', size: 58, children: ['cruiser', 'cruiser'], ship: true, reward: 200 },
  ddt:      { name: 'Schattenschiff',   hp: 400,  speed: 2.75, color: '#3a4250', size: 32, children: ['ceramic', 'ceramic', 'ceramic', 'ceramic'], ship: true, reward: 60, camo: true, regenKids: true, immune: ['sharp', 'explosive'] },
};
(function computeRBE() {
  const rbe = k => { const d = ENEMIES[k]; if (d.rbe) return d.rbe; d.rbe = d.hp + d.children.reduce((a, c) => a + rbe(c), 0); return d.rbe; };
  Object.keys(ENEMIES).forEach(rbe);
})();
const RANK = { red: 0, blue: 1, green: 2, yellow: 3, pink: 4, black: 5, white: 5, zebra: 6, rainbow: 7, ceramic: 8 };
function regrowNext(t, max) {
  switch (t) {
    case 'red': return 'blue'; case 'blue': return 'green'; case 'green': return 'yellow';
    case 'yellow': return 'pink'; case 'pink': return max === 'white' ? 'white' : 'black';
    case 'black': case 'white': return 'zebra'; case 'zebra': return 'rainbow'; case 'rainbow': return 'ceramic';
  }
  return null;
}

// ---------- Hilfen für Turmdaten ----------
const u = (n, c, d, f) => ({ n, c, d, f });
const sec = (s, tag) => s.secondaries.find(x => x.tag === tag) || {};
const SPEC = {
  fireball: () => ({ tag: 'fireball', kind: 'proj', rate: 2.2, dmg: 2, pierce: 1, speed: 380, type: 'explosive', proj: 'fireball', size: 8, blast: 42, blastPierce: 18 }),
  flame:    () => ({ tag: 'flame', kind: 'proj', rate: 0.09, dmg: 1, pierce: 3, speed: 360, type: 'magic', proj: 'flame', size: 9, jitter: 0.18, lifeMul: 0.8 }),
  chain:    () => ({ tag: 'chain', kind: 'chain', rate: 1.0, dmg: 2, chain: 9, type: 'magic', jump: 110 }),
  shards:   () => ({ tag: 'shards', kind: 'radial', rate: 1.2, dmg: 2, pierce: 2, speed: 380, type: 'cold', count: 8, proj: 'shard', size: 5 }),
  flash:    () => ({ tag: 'flash', kind: 'proj', rate: 2.4, dmg: 2, pierce: 1, speed: 460, type: 'explosive', proj: 'flash', size: 8, blast: 55, blastPierce: 30, stun: 0.7 }),
  missile:  () => ({ tag: 'missile', kind: 'proj', rate: 1.5, dmg: 2, pierce: 1, speed: 420, type: 'explosive', proj: 'missile', size: 6, blast: 35, blastPierce: 12, homing: true }),
  bombsec:  () => ({ tag: 'bomb', kind: 'proj', rate: 1.5, dmg: 1, pierce: 1, speed: 430, type: 'explosive', proj: 'bomb', size: 7, blast: 35, blastPierce: 12 }),
};

// ---------- Schildkröten (Türme) ----------
// Schadensarten: sharp, explosive, cold, magic, normal, ink
// Jeder Turm: 3 Pfade × 4 Stufen. looks = Farben der Pfad-Verzierungen
const TOWERS = {
  // ===== Primär =====
  dart: {
    name: 'Pfeil-Schildkröte', short: 'Pfeil', cat: 0, cost: 200, shell: '#2fbf4a', looks: ['#e03131', '#1c7ed6', '#f59f00'],
    desc: 'Wirft spitze Seeigel-Stacheln. Günstig und vielseitig.',
    base: { kind: 'proj', range: 125, rate: 0.95, dmg: 1, pierce: 2, speed: 640, type: 'sharp', count: 1, spread: 0, proj: 'spike', size: 5 },
    paths: [
      [u('Spitze Stacheln', 140, '+1 Durchschlag', s => { s.pierce += 1; }),
       u('Messerscharf', 220, '+2 Durchschlag', s => { s.pierce += 2; }),
       u('Stachelkugel', 1200, 'Rollende Stachelkugel mit 18 Durchschlag', s => { s.pierce = 18; s.dmg += 1; s.proj = 'ball'; s.size = 13; s.speed = 430; s.lifeMul = 2.2; }),
       u('Riesenwalze', 5000, 'Gigantische Walze: 50 Durchschlag, 4 Schaden', s => { s.pierce = 50; s.dmg = 4; s.proj = 'bigball'; s.size = 19; s.shipMult = 2; })],
      [u('Schnellwurf', 110, 'Wirft 25% schneller', s => { s.rate *= 0.75; }),
       u('Blitzwurf', 260, 'Wirft noch 30% schneller', s => { s.rate *= 0.7; }),
       u('Dreifachwurf', 600, 'Wirft drei Stacheln auf einmal', s => { s.count = 3; s.spread = 0.2; }),
       u('Schildi-Fanclub', 6500, 'Fähigkeit: Pfeil-Schildkröten in der Nähe werden zu Superwerfern', s => { s.rate *= 0.6; s.ability = { name: 'Fanclub', cd: 50, kind: 'boostArea', key: 'dart', range: 230, dur: 12, rate: 0.25, dmg: 1 }; })],
      [u('Adlerauge', 120, '+Reichweite', s => { s.range += 30; }),
       u('Nachtsicht', 200, 'Erkennt getarnte Quallen', s => { s.camo = true; s.range += 15; }),
       u('Scharfschleuder', 900, 'Schnellere Stacheln, +1 Schaden, +Reichweite', s => { s.speed *= 1.5; s.dmg += 1; s.range += 40; }),
       u('Präzisionsmeister', 4500, 'Zielsuchende Stacheln, +3 Schaden, 3× gegen Schiffe', s => { s.dmg += 3; s.shipMult = 3; s.homing = true; })],
    ],
  },
  boomer: {
    name: 'Bumerang-Schildkröte', short: 'Bumerang', cat: 0, cost: 380, shell: '#ff6a1a', looks: ['#fab005', '#15aabf', '#e64980'],
    desc: 'Wirft gebogene Panzerschalen, die im Bogen zurückkehren.',
    base: { kind: 'boomer', range: 125, rate: 1.2, dmg: 1, pierce: 4, speed: 330, type: 'sharp', count: 1, spread: 0, proj: 'boomer', size: 8 },
    paths: [
      [u('Mehrfachtreffer', 200, '+4 Durchschlag', s => { s.pierce += 4; }),
       u('Klingenschale', 320, '+6 Durchschlag', s => { s.pierce += 6; s.proj = 'glaive'; }),
       u('Abprallklinge', 1300, '+10 Durchschlag, +1 Schaden', s => { s.pierce += 10; s.dmg += 1; }),
       u('Klingenlord', 6000, 'Schalen kreisen dauerhaft um die Schildkröte', s => { s.pierce += 20; s.dmg += 1; s.secondaries.push({ tag: 'orbit', kind: 'ring', rate: 0.2, range: 48, dmg: 2, pierce: 30, type: 'sharp' }); })],
      [u('Schnellwurf', 180, 'Wirft 25% schneller', s => { s.rate *= 0.75; }),
       u('Doppelwurf', 400, 'Wirft zwei Schalen', s => { s.count = 2; s.spread = 0.5; }),
       u('Turbo-Wurf', 1600, 'Wirft doppelt so schnell', s => { s.rate *= 0.5; s.speed *= 1.3; }),
       u('Bumerang-Sturm', 5500, 'Fähigkeit: Schalenhagel in alle Richtungen', s => { s.dmg += 2; s.rate *= 0.6; s.ability = { name: 'Schalenhagel', cd: 40, kind: 'burst', count: 32, spec: { dmg: 3, pierce: 12, speed: 420, type: 'sharp', proj: 'glaive', size: 9 } }; })],
      [u('Glühende Schalen', 250, 'Zerplatzt auch Panzerquallen', s => { s.type = 'magic'; }),
       u('Weitwurf', 200, '+Reichweite', s => { s.range += 30; }),
       u('Schiffsbrecher', 1800, '3× Schaden gegen Schiffe, +1 Schaden', s => { s.shipMult = 3; s.dmg += 1; }),
       u('Donnerschale', 5000, 'Blitze springen von den Schalen über', s => { const c = SPEC.chain(); c.dmg = 3; c.chain = 6; s.secondaries.push(c); })],
    ],
  },
  bomb: {
    name: 'Kanonen-Schildkröte', short: 'Kanone', cat: 0, cost: 520, shell: '#3d4a5c', looks: ['#fd7e14', '#868e96', '#e03131'],
    desc: 'Feuert Seeminen, die mehrere Quallen zerplatzen lassen. Nicht gegen Schattenquallen.',
    base: { kind: 'proj', range: 135, rate: 1.5, dmg: 1, pierce: 1, speed: 430, type: 'explosive', count: 1, spread: 0, proj: 'bomb', size: 7, blast: 40, blastPierce: 16 },
    paths: [
      [u('Größere Minen', 300, 'Größerer Explosionsradius', s => { s.blast += 14; s.blastPierce += 8; }),
       u('Schwere Minen', 700, '+1 Schaden, mehr Ziele', s => { s.dmg += 1; s.blastPierce += 10; }),
       u('Riesenmine', 2400, 'Riesige Minen mit +2 Schaden', s => { s.dmg += 2; s.blast += 15; s.proj = 'bigbomb'; s.size = 10; }),
       u('Bombentitan', 8000, '10 Schaden, gewaltiger Radius', s => { s.dmg = 10; s.blast = 95; s.blastPierce = 60; s.size = 13; })],
      [u('Schnelles Laden', 250, 'Feuert 25% schneller', s => { s.rate *= 0.75; }),
       u('Doppelrohr', 600, 'Feuert zwei Minen', s => { s.count = 2; s.spread = 0.2; }),
       u('Splitterminen', 900, 'Explosion verschießt 8 Splitter', s => { s.frag = 8; }),
       u('Clustersturm', 5000, '16 Splitter mit 2 Schaden, schneller', s => { s.frag = 16; s.fragDmg = 2; s.rate *= 0.6; })],
      [u('Periskop', 200, '+Reichweite', s => { s.range += 40; }),
       u('Torpedos', 400, 'Viel schnellere Geschosse', s => { s.speed = 750; s.proj = 'missile'; }),
       u('Schiffsjäger', 2500, '6× gegen Schiffe. Fähigkeit: Schiffsangriff', s => { s.shipMult = 6; s.ability = { name: 'Schiffsangriff', cd: 30, kind: 'shipStrike', dmg: 750, count: 1 }; }),
       u('Schiffsvernichter', 9000, '8× gegen Schiffe, starke Fähigkeit', s => { s.shipMult = 8; s.dmg += 3; s.ability = { name: 'Vernichtung', cd: 40, kind: 'shipStrike', dmg: 4000, count: 2 }; })],
    ],
  },
  tack: {
    name: 'Igel-Schildkröte', short: 'Igel', cat: 0, cost: 280, shell: '#f0631e', looks: ['#fde68a', '#ff6b6b', '#74c0fc'],
    desc: 'Schießt Panzerstacheln in alle Richtungen. Stark an Kurven.',
    base: { kind: 'radial', range: 85, rate: 1.3, dmg: 1, pierce: 1, speed: 420, type: 'sharp', count: 8, proj: 'needle', size: 4 },
    paths: [
      [u('Mehr Stacheln', 150, '10 statt 8 Stacheln', s => { s.count = 10; }),
       u('Stachelkranz', 320, '12 Stacheln, +1 Durchschlag', s => { s.count = 12; s.pierce += 1; }),
       u('Stachelsturm', 900, '+8 Stacheln, schneller', s => { s.count += 8; s.rate *= 0.6; }),
       u('Klingenwirbel', 5000, 'Klingen statt Stacheln. Fähigkeit: Klingensturm', s => { s.proj = 'blade'; s.pierce += 5; s.dmg += 1; s.size = 7; s.ability = { name: 'Klingensturm', cd: 40, kind: 'burst', count: 64, spec: { dmg: 2, pierce: 6, speed: 420, type: 'sharp', proj: 'blade', size: 7 } }; })],
      [u('Flinker Panzer', 120, 'Schießt 25% schneller', s => { s.rate *= 0.75; }),
       u('Noch flinker', 260, 'Schießt nochmal 25% schneller', s => { s.rate *= 0.75; }),
       u('Strudelring', 2300, 'Wirbelring trifft alles in Reichweite', s => { s.kind = 'ring'; s.rate = 0.33; s.pierce = 60; s.type = 'magic'; s.range += 6; }),
       u('Glutring', 7000, 'Glühender Ring: 3 Schaden, sehr schnell', s => { s.dmg = 3; s.rate = 0.15; s.pierce = 120; s.range += 20; })],
      [u('Lange Stacheln', 200, '+Reichweite', s => { s.range += 22; }),
       u('Heiße Stacheln', 300, 'Zerplatzt auch Panzerquallen', s => { s.type = 'magic'; }),
       u('Stachelregen', 1100, '+3 Durchschlag', s => { s.pierce += 3; }),
       u('Igel-Festung', 4500, '+Reichweite, +6 Stacheln, 3× gegen Schiffe', s => { s.range += 30; s.count += 6; s.shipMult = 3; s.dmg += 1; })],
    ],
  },
  ice: {
    name: 'Frost-Schildkröte', short: 'Frost', cat: 0, cost: 400, shell: '#3fc6ff', looks: ['#e7f5ff', '#4dabf7', '#9775fa'],
    desc: 'Friert Quallen in der Nähe ein. Nicht gegen Schnee- und Panzerquallen.',
    base: { kind: 'pulse', range: 72, rate: 2.2, dmg: 1, pierce: 40, type: 'cold', freeze: 1.0 },
    paths: [
      [u('Kältewelle', 200, 'Quallen bleiben länger eingefroren', s => { s.freeze += 0.6; }),
       u('Permafrost', 350, 'Aufgetaute Quallen bleiben verlangsamt', s => { s.perma = true; }),
       u('Gefrierschock', 1400, '+2 Schaden beim Einfrieren', s => { s.dmg += 2; }),
       u('Absoluter Nullpunkt', 6000, 'Bremst Schiffe. Fähigkeit: friert alles ein', s => { s.freezeShips = true; s.rate *= 0.6; s.ability = { name: 'Nullpunkt', cd: 50, kind: 'freezeAll', dur: 4 }; })],
      [u('Eiskalte Aura', 180, '+Reichweite', s => { s.range += 22; }),
       u('Weite Kälte', 350, '+Reichweite, mehr Ziele', s => { s.range += 18; s.pierce += 30; }),
       u('Eissplitter', 1500, 'Verschießt zusätzlich Eissplitter', s => { s.secondaries.push(SPEC.shards()); }),
       u('Gletscher', 5000, '16 starke Eissplitter, schneller', s => { const x = sec(s, 'shards'); x.count = 16; x.dmg = 3; x.rate = 0.8; s.rate *= 0.7; })],
      [u('Frostbiss', 400, '+1 Schaden, erkennt Tarnung', s => { s.dmg += 1; s.camo = true; }),
       u('Schneesturm', 600, 'Friert öfter und länger ein', s => { s.rate *= 0.75; s.freeze += 0.3; }),
       u('Eiskristall', 1600, 'Bremst auch Quallenschiffe, +1 Schaden', s => { s.freezeShips = true; s.dmg += 1; }),
       u('Ewiges Eis', 5500, '+3 Schaden, 3× gegen Schiffe', s => { s.dmg += 3; s.pierce += 60; s.shipMult = 3; })],
    ],
  },
  ink: {
    name: 'Tinten-Schildkröte', short: 'Tinte', cat: 0, cost: 270, shell: '#3d44c4', looks: ['#82c91e', '#7950f2', '#22b8cf'],
    desc: 'Verlangsamt Quallen mit klebriger Tinte.',
    base: { kind: 'proj', range: 115, rate: 1.0, dmg: 0, pierce: 1, speed: 520, type: 'ink', count: 1, spread: 0, proj: 'ink', size: 6, ink: { slow: 0.5, dur: 4, dot: 0, dotRate: 1, ships: false } },
    paths: [
      [u('Ätzende Tinte', 220, 'Tinte lässt Schichten zerplatzen', s => { s.ink.dot = 1; s.ink.dotRate = 1.5; }),
       u('Auflösende Tinte', 600, 'Zerplatzt Schichten schneller', s => { s.ink.dotRate = 0.5; }),
       u('Säureflut', 2200, 'Starke Säure, +2 Durchschlag', s => { s.ink.dot = 2; s.ink.dotRate = 0.35; s.pierce += 2; }),
       u('Säureschwall', 5000, 'Wirkt auf Schiffe. Fähigkeit: Tinte auf alle', s => { s.ink.dot = 5; s.ink.dotRate = 0.3; s.ink.ships = true; s.ability = { name: 'Tintenschlag', cd: 45, kind: 'inkAll' }; })],
      [u('Zähe Tinte', 120, 'Verlangsamung hält länger', s => { s.ink.dur += 3; }),
       u('Tintenspritzer', 400, 'Spritzt auf bis zu 6 Quallen', s => { s.blast = 34; s.blastPierce = 6; }),
       u('Tintenwolke', 1800, 'Große Wolke, bremst Schiffe', s => { s.ink.ships = true; s.ink.slow = 0.35; s.blast = 55; s.blastPierce = 14; }),
       u('Tintenflut', 4000, 'Riesige Wolken, schneller', s => { s.blast = 80; s.blastPierce = 40; s.rate *= 0.6; })],
      [u('Schnellspritzer', 200, 'Spritzt 30% schneller', s => { s.rate *= 0.7; }),
       u('Weitspritzer', 300, '+Reichweite, +1 Durchschlag', s => { s.range += 30; s.pierce += 1; }),
       u('Dreifachstrahl', 1200, 'Spritzt drei Kleckse', s => { s.count = 3; s.spread = 0.25; }),
       u('Tintenkanone', 4500, 'Dauerfeuer aus Tinte', s => { s.rate *= 0.4; s.pierce += 3; })],
    ],
  },
  // ===== Militär =====
  sniper: {
    name: 'Scharfschützen-Schildkröte', short: 'Sniper', cat: 1, cost: 350, shell: '#6aa02a', looks: ['#f08c00', '#adb5bd', '#2f9e44'],
    desc: 'Trifft Quallen auf der ganzen Karte, auch Panzerquallen.',
    base: { kind: 'hitscan', range: 2000, rate: 1.6, dmg: 2, type: 'normal', global: true },
    paths: [
      [u('Vollmantel', 350, '4 Schaden pro Schuss', s => { s.dmg = 4; }),
       u('Panzerbrecher', 1100, '7 Schaden, mehr gegen Schiffe', s => { s.dmg = 7; s.shipMult = 1.5; }),
       u('Schiffsjäger', 3500, '18 Schaden, 2,5× gegen Schiffe', s => { s.dmg = 18; s.shipMult = 2.5; }),
       u('Kaltblütig', 9000, '45 Schaden, 3× gegen Schiffe', s => { s.dmg = 45; s.shipMult = 3; })],
      [u('Schnellladen', 300, 'Schießt 30% schneller', s => { s.rate *= 0.7; }),
       u('Halbautomatik', 1200, 'Schießt doppelt so schnell', s => { s.rate *= 0.5; }),
       u('Dauerfeuer', 3500, 'Schießt extrem schnell', s => { s.rate *= 0.4; }),
       u('Versorgungsabwurf', 6000, 'Fähigkeit: Münzkiste abwerfen', s => { s.rate *= 0.7; s.ability = { name: 'Münzkiste', cd: 60, kind: 'cash', amount: 1200 }; })],
      [u('Nachtsicht', 400, 'Erkennt getarnte Quallen', s => { s.camo = true; }),
       u('Splittergeschoss', 600, 'Treffer verschießen 4 Splitter', s => { s.shrap = 4; }),
       u('Leuchtspur', 1800, '+2 Schaden, 8 Splitter', s => { s.dmg += 2; s.shrap = 8; }),
       u('Elite-Schütze', 5000, '+4 Schaden, schneller', s => { s.dmg += 4; s.rate *= 0.7; })],
    ],
  },
  boat: {
    name: 'Floß-Schildkröte', short: 'Floß', cat: 1, cost: 500, shell: '#2fbf4a', looks: ['#495057', '#c92a2a', '#fab005'], water: true,
    desc: 'Segelt auf Wasser und wirft Stacheln. Nur auf Wasserflächen platzierbar.',
    base: { kind: 'proj', range: 140, rate: 0.9, dmg: 1, pierce: 3, speed: 620, type: 'sharp', count: 2, spread: 0.25, proj: 'spike', size: 5 },
    paths: [
      [u('Schnelle Ruder', 300, 'Wirft 25% schneller', s => { s.rate *= 0.75; }),
       u('Bordkanone', 500, 'Feuert zusätzlich Minen', s => { s.secondaries.push(SPEC.bombsec()); }),
       u('Zerstörer', 2600, 'Wirft extrem schnell', s => { s.rate *= 0.25; }),
       u('Flaggschiff', 7000, '+1 Schaden, +2 Durchschlag, Minen schneller', s => { s.dmg += 1; s.pierce += 2; s.rate *= 0.7; sec(s, 'bomb').rate = 0.6; })],
      [u('Langbogen', 180, '+Reichweite, +1 Durchschlag', s => { s.range += 30; s.pierce += 1; }),
       u('Krähennest', 300, 'Erkennt Tarnung', s => { s.camo = true; s.range += 15; }),
       u('Traubenschuss', 600, 'Schrotladung in alle Richtungen', s => { s.secondaries.push({ tag: 'grape', kind: 'radial', rate: 1.2, dmg: 1, pierce: 1, speed: 450, type: 'sharp', count: 6, proj: 'needle', size: 4 }); }),
       u('Flugzeugträger', 6000, 'Startet Mini-Flieger, die überall angreifen', s => { s.secondaries.push({ tag: 'planes', kind: 'proj', rate: 0.25, range: 2000, dmg: 2, pierce: 3, speed: 520, type: 'sharp', proj: 'miniplane', size: 7, homing: true, lifeMul: 0.25 }); })],
      [u('Händler', 700, '+150 Münzen pro Runde', s => { s.income = 150; }),
       u('Handelsflotte', 1500, '+400 Münzen pro Runde', s => { s.income = 400; }),
       u('Enterhaken', 3500, 'Hakt regelmäßig Schiffe und schadet ihnen schwer', s => { s.secondaries.push({ tag: 'hook', kind: 'hook', rate: 8, range: 260, dmg: 1500 }); }),
       u('Piratenkönig', 9000, 'Stärkerer Haken. Fähigkeit: Schiff entern', s => { const h = sec(s, 'hook'); h.rate = 4; h.dmg = 4000; s.ability = { name: 'Entern', cd: 40, kind: 'shipStrike', dmg: 8000, count: 1 }; })],
    ],
  },
  heli: {
    name: 'Heli-Schildkröte', short: 'Heli', cat: 1, cost: 900, shell: '#7cc416', looks: ['#495057', '#fab005', '#1971c2'], air: 'heli',
    desc: 'Fliegt mit Propeller über die Karte und verfolgt Quallen. Kann der Maus folgen.',
    base: { kind: 'proj', range: 160, rate: 0.45, dmg: 1, pierce: 2, speed: 700, type: 'sharp', count: 2, spread: 0.1, proj: 'spike', size: 5, heliSpeed: 170 },
    paths: [
      [u('Vierfachpfeile', 450, 'Wirft 4 Pfeile', s => { s.count = 4; s.spread = 0.12; }),
       u('Raketen', 900, 'Feuert zielsuchende Raketen', s => { s.secondaries.push(SPEC.missile()); }),
       u('Kampfheli', 6000, 'Viel schneller, mehr Raketen', s => { s.rate *= 0.5; s.dmg += 1; sec(s, 'missile').rate = 0.6; }),
       u('Sturmheli Prime', 14000, '6 Pfeile, +2 Schaden, Raketenhagel', s => { s.count = 6; s.dmg += 2; sec(s, 'missile').rate = 0.3; })],
      [u('Schnelle Rotoren', 300, 'Fliegt 50% schneller', s => { s.heliSpeed *= 1.5; }),
       u('Rotorklingen', 600, 'Rotoren zerschneiden Quallen in der Nähe', s => { s.secondaries.push({ tag: 'rotor', kind: 'ring', rate: 0.4, range: 45, dmg: 1, pierce: 10, type: 'sharp', noFx: true }); }),
       u('Schiffsdrücker', 2500, 'Drückt Quallenschiffe zurück', s => { s.secondaries.push({ tag: 'push', kind: 'push', rate: 0.1, range: 70, push: 6 }); }),
       u('Versorgungsheli', 5000, 'Fähigkeit: liefert Münzen und Leben', s => { s.range += 30; s.ability = { name: 'Lieferung', cd: 60, kind: 'cash', amount: 800, lives: 25 }; })],
      [u('Nachtsicht', 400, 'Erkennt getarnte Quallen', s => { s.camo = true; }),
       u('Weitblick', 250, '+Reichweite', s => { s.range += 40; }),
       u('Turbo-Verfolgung', 1200, 'Schneller fliegen und werfen', s => { s.heliSpeed *= 1.5; s.rate *= 0.75; }),
       u('Sturmjäger', 5000, '+2 Schaden, +4 Durchschlag, 2× gegen Schiffe', s => { s.dmg += 2; s.pierce += 4; s.shipMult = 2; })],
    ],
  },
  ace: {
    name: 'Flieger-Schildkröte', short: 'Flieger', cat: 1, cost: 800, shell: '#1e88ff', looks: ['#f03e3e', '#fab005', '#adb5bd'], air: 'plane',
    desc: 'Kreist im Flugzeug über der Karte und wirft Stacheln in alle Richtungen.',
    base: { kind: 'radial', range: 260, rate: 1.4, dmg: 1, pierce: 4, speed: 500, type: 'sharp', count: 8, proj: 'spike', size: 5, planeSpeed: 170 },
    paths: [
      [u('Schnellfeuer', 400, 'Wirft 25% schneller', s => { s.rate *= 0.75; }),
       u('12 Stacheln', 500, 'Wirft 12 Stacheln pro Salve', s => { s.count = 12; }),
       u('Phantom', 6000, 'Zielsuchender Pfeilhagel', s => { s.secondaries.push({ tag: 'spectre', kind: 'proj', rate: 0.1, range: 2000, dmg: 2, pierce: 2, speed: 600, type: 'sharp', proj: 'spike', size: 5, homing: true, lifeMul: 0.4 }); }),
       u('Geisterflieger', 14000, 'Doppelter Hagel mit 3 Schaden', s => { const x = sec(s, 'spectre'); x.rate = 0.05; x.dmg = 3; })],
      [u('Zielsuchend', 650, 'Stacheln suchen ihr Ziel', s => { s.homing = true; }),
       u('Ananasbomben', 700, 'Wirft Bomben auf den Pfad', s => { s.secondaries.push({ tag: 'drop', kind: 'drop', rate: 2.5, dmg: 2, blast: 50, blastPierce: 20, type: 'explosive' }); }),
       u('Bomberstaffel', 2500, 'Mehr und stärkere Bomben', s => { const x = sec(s, 'drop'); x.rate = 1; x.dmg = 3; }),
       u('Nullpunkt-Bombe', 10000, 'Fähigkeit: trifft jede Qualle auf der Karte', s => { s.ability = { name: 'Großbombe', cd: 60, kind: 'nuke', dmg: 700, range: 0 }; })],
      [u('Schnelljet', 300, 'Fliegt schneller', s => { s.planeSpeed *= 1.3; s.rate *= 0.9; }),
       u('Radar', 400, 'Erkennt getarnte Quallen', s => { s.camo = true; }),
       u('Schiffsraketen', 2800, 'Raketen gegen Schiffe (4×)', s => { const m = SPEC.missile(); m.range = 2000; m.shipMult = 4; m.rate = 1; s.secondaries.push(m); }),
       u('Luftüberlegenheit', 7000, '16 Stacheln, +1 Schaden, +2 Durchschlag', s => { s.count = 16; s.dmg += 1; s.pierce += 2; })],
    ],
  },
  mortar: {
    name: 'Mörser-Schildkröte', short: 'Mörser', cat: 1, cost: 750, shell: '#7f8a4a', looks: ['#e8590c', '#ced4da', '#c92a2a'],
    desc: 'Schießt Granaten auf einen Zielpunkt irgendwo auf der Karte. Ziel im Menü setzen.',
    base: { kind: 'mortar', range: 2000, rate: 2.0, dmg: 1, blast: 45, blastPierce: 25, type: 'explosive', spread: 30, count: 1, global: true },
    paths: [
      [u('Größere Granaten', 400, 'Größerer Radius', s => { s.blast += 15; s.blastPierce += 10; }),
       u('Schwere Granaten', 800, '+1 Schaden', s => { s.dmg += 1; s.blastPierce += 15; }),
       u('Schocksprengung', 2600, 'Betäubt Quallen, +1 Schaden', s => { s.stun = 0.6; s.dmg += 1; }),
       u('Seebeben', 9000, '+5 Schaden, riesiger Radius', s => { s.dmg += 5; s.blast += 30; s.blastPierce += 40; s.shipMult = 2; })],
      [u('Schnelles Nachladen', 300, 'Feuert 25% schneller', s => { s.rate *= 0.75; }),
       u('Präzision', 400, 'Viel genauer', s => { s.spread = 10; }),
       u('Salve', 2400, 'Drei Granaten pro Schuss', s => { s.count = 3; }),
       u('Artilleriebatterie', 7000, 'Feuert 3× so schnell. Fähigkeit: Schockwelle', s => { s.rate *= 0.33; s.ability = { name: 'Schockwelle', cd: 60, kind: 'stunAll', dur: 3, dmg: 10 }; })],
      [u('Brandgranaten', 500, 'Setzt Quallen in Brand', s => { s.ink = { slow: 1, dur: 3, dot: 1, dotRate: 0.5, ships: true }; }),
       u('Zielverfolgung', 400, 'Zielt automatisch auf die erste Qualle', s => { s.autoAim = true; }),
       u('Splittergranaten', 1500, '8 Splitter pro Explosion', s => { s.frag = 8; }),
       u('Feuersturm', 5500, 'Heißeres Feuer, größerer Radius', s => { s.ink = { slow: 1, dur: 4, dot: 3, dotRate: 0.3, ships: true }; s.blast += 20; })],
    ],
  },
  dartling: {
    name: 'Gatling-Schildkröte', short: 'Gatling', cat: 1, cost: 950, shell: '#3b5bff', looks: ['#e03131', '#fab005', '#212529'],
    desc: 'Schnellfeuer-Kanone. Zielmodus „Maus“ schießt in Richtung des Mauszeigers.',
    base: { kind: 'proj', range: 260, rate: 0.2, dmg: 1, pierce: 1, speed: 800, type: 'sharp', count: 1, spread: 0, jitter: 0.25, proj: 'bullet', size: 4, mouseAim: true },
    paths: [
      [u('Fokussiert', 400, 'Viel genauer', s => { s.jitter = 0.1; }),
       u('Laserkanone', 1200, 'Laser: 3 Durchschlag, platzt Panzer', s => { s.pierce = 3; s.type = 'magic'; s.proj = 'laser'; }),
       u('Plasmakanone', 5000, '6 Durchschlag, 2 Schaden, schneller', s => { s.pierce = 6; s.dmg = 2; s.rate *= 0.7; s.proj = 'plasma'; }),
       u('Vernichtungsstrahl', 15000, 'Dauerstrahl, der alles durchdringt', s => { s.kind = 'beam'; s.rate = 0.1; s.dmg = 3; s.pierce = 100; s.range = 600; })],
      [u('Schnellfeuer', 400, '30% schneller', s => { s.rate *= 0.7; }),
       u('Hydraulik', 900, 'Nochmal 30% schneller', s => { s.rate *= 0.7; }),
       u('Raketenwerfer', 3000, 'Feuert explosive Raketen', s => { s.proj = 'missile'; s.type = 'explosive'; s.blast = 30; s.blastPierce = 10; s.dmg = 2; s.size = 6; }),
       u('Raketensturm', 10000, 'Fähigkeit: 60 zielsuchende Raketen', s => { s.ability = { name: 'Raketensturm', cd: 45, kind: 'missiles', count: 60 }; })],
      [u('Nachtsicht', 300, 'Erkennt getarnte Quallen', s => { s.camo = true; }),
       u('Panzerbrechend', 900, 'Platzt Panzer, mehr gegen Schiffe', s => { if (s.type === 'sharp') s.type = 'normal'; s.shipMult = 1.5; }),
       u('Doppellauf', 2000, 'Zwei Läufe', s => { s.count = 2; s.spread = 0.08; }),
       u('Kriegsmaschine', 8000, 'Drei Läufe, +2 Schaden, 2,5× gegen Schiffe', s => { s.count = 3; s.dmg += 2; s.shipMult = 2.5; })],
    ],
  },
  // ===== Magie =====
  wizard: {
    name: 'Zauber-Schildkröte', short: 'Zauber', cat: 2, cost: 450, shell: '#b83ee6', looks: ['#ff922b', '#ffd43b', '#20c997'],
    desc: 'Magische Blasen platzen jede Quallenart.',
    base: { kind: 'proj', range: 115, rate: 1.05, dmg: 1, pierce: 3, speed: 480, type: 'magic', count: 1, spread: 0, proj: 'orb', size: 7 },
    paths: [
      [u('Starke Magie', 300, '+4 Durchschlag, schneller', s => { s.pierce += 4; s.rate *= 0.9; }),
       u('Feuerball', 700, 'Wirft explosive Feuerbälle', s => { s.secondaries.push(SPEC.fireball()); }),
       u('Drachenatem', 3000, 'Dauerhafter Feuerstrahl', s => { s.secondaries.push(SPEC.flame()); }),
       u('Phönix', 10000, '+1 Schaden. Fähigkeit: Phönixfeuer', s => { s.dmg += 1; s.ability = { name: 'Phönix', cd: 50, kind: 'boostSelf', dur: 15, rate: 0.25, dmg: 2 }; })],
      [u('Weitsicht', 200, '+Reichweite', s => { s.range += 25; }),
       u('Seherauge', 400, 'Zeigt Tarnung auch Türmen in Reichweite', s => { s.camo = true; s.camoAura = true; }),
       u('Kettenblitz', 2200, 'Blitze springen von Qualle zu Qualle', s => { s.secondaries.push(SPEC.chain()); }),
       u('Erzmagier', 8000, 'Riesige Blitzketten', s => { const c = sec(s, 'chain'); c.dmg = 4; c.chain = 15; c.rate = 0.5; s.dmg += 1; })],
      [u('Arkane Wucht', 350, '+1 Schaden', s => { s.dmg += 1; }),
       u('Zwillingszauber', 900, 'Zwei Blasen', s => { s.count = 2; s.spread = 0.15; }),
       u('Seelensauger', 2500, '3× gegen Schiffe, +5 Durchschlag', s => { s.shipMult = 3; s.pierce += 5; }),
       u('Nekromant', 7000, 'Vier Blasen, +2 Schaden, schneller', s => { s.count = 4; s.dmg += 2; s.rate *= 0.7; })],
    ],
  },
  super: {
    name: 'Super-Schildkröte', short: 'Super', cat: 2, cost: 2500, shell: '#1c86ff', looks: ['#ffd43b', '#adb5bd', '#5f3dc4'],
    desc: 'Unglaublich schnell. Wirft Stacheln wie ein Wirbelsturm.',
    base: { kind: 'proj', range: 170, rate: 0.055, dmg: 1, pierce: 1, speed: 800, type: 'sharp', count: 1, spread: 0, proj: 'spike', size: 5 },
    paths: [
      [u('Laseraugen', 3000, 'Laser: platzt Panzer, 2 Durchschlag', s => { s.type = 'magic'; s.pierce = 2; s.proj = 'laser'; }),
       u('Plasmaaugen', 5500, '2 Schaden, 3 Durchschlag, schneller', s => { s.dmg = 2; s.pierce = 3; s.rate *= 0.6; s.proj = 'plasma'; }),
       u('Sonnenstrahl', 15000, 'Durchdringender Sonnenstrahl', s => { s.kind = 'beam'; s.dmg = 4; s.pierce = 30; s.rate = 0.06; }),
       u('Sonnengott', 30000, 'Göttlicher Strahl: 10 Schaden', s => { s.dmg = 10; s.pierce = 60; s.range += 40; })],
      [u('Superreichweite', 1000, '+Reichweite', s => { s.range += 60; }),
       u('Robo-Schildkröte', 7000, 'Zwei Arme werfen gleichzeitig', s => { s.count = 2; s.spread = 0.3; }),
       u('Technoschrecken', 15000, 'Fähigkeit: vernichtet alles in der Nähe', s => { s.count = 3; s.ability = { name: 'Vernichtung', cd: 45, kind: 'nuke', dmg: 2000, range: 230 }; }),
       u('Weltraum-Schildkröte', 30000, 'Vier Arme, +3 Schaden', s => { s.count = 4; s.dmg += 3; })],
      [u('Nachtsicht', 800, 'Erkennt getarnte Quallen', s => { s.camo = true; }),
       u('Dunkler Ritter', 4000, '+2 Schaden, 2× gegen Schiffe', s => { s.dmg += 2; s.shipMult = 2; }),
       u('Dunkler Champion', 10000, '+4 Schaden, 3× gegen Schiffe', s => { s.dmg += 4; s.shipMult = 3; }),
       u('Legende der Tiefe', 25000, '+8 Schaden, 4× gegen Schiffe', s => { s.dmg += 8; s.shipMult = 4; s.pierce += 4; })],
    ],
  },
  shadow: {
    name: 'Schatten-Schildkröte', short: 'Schatten', cat: 2, cost: 460, shell: '#6c3fe0', looks: ['#ff922b', '#e64980', '#40c057'],
    desc: 'Wirft blitzschnell Seesterne. Erkennt getarnte Quallen von Anfang an.',
    base: { kind: 'proj', range: 115, rate: 0.62, dmg: 1, pierce: 2, speed: 720, type: 'sharp', count: 1, spread: 0, proj: 'star', size: 6, camo: true },
    paths: [
      [u('Spitze Seesterne', 300, '+2 Durchschlag', s => { s.pierce += 2; }),
       u('Doppelwurf', 500, 'Wirft 2 Seesterne', s => { s.count = 2; s.spread = 0.14; }),
       u('Seestern-Sturm', 2500, '5 Seesterne, +1 Schaden', s => { s.count = 5; s.spread = 0.18; s.dmg += 1; s.rate *= 0.7; }),
       u('Großmeister', 8000, '8 Seesterne, +2 Schaden', s => { s.count = 8; s.spread = 0.14; s.dmg += 2; s.pierce += 3; })],
      [u('Schattentempo', 250, 'Wirft 30% schneller', s => { s.rate *= 0.7; }),
       u('Ablenkung', 400, 'Stößt Quallen manchmal zurück', s => { s.knock = 30; s.rate *= 0.9; }),
       u('Blendkugeln', 1200, 'Betäubende Blendkugeln', s => { s.secondaries.push(SPEC.flash()); }),
       u('Sabotage', 5000, 'Fähigkeit: alle Quallen werden langsam', s => { s.rate *= 0.7; s.ability = { name: 'Sabotage', cd: 50, kind: 'slowAll', dur: 15, f: 0.5 }; })],
      [u('Weitwurf', 220, '+Reichweite, +1 Durchschlag', s => { s.range += 25; s.pierce += 1; }),
       u('Giftsterne', 500, 'Seesterne vergiften', s => { s.ink = { slow: 1, dur: 4, dot: 1, dotRate: 1, ships: true }; }),
       u('Haftbomben', 2000, 'Wirft starke Haftbomben', s => { s.secondaries.push({ tag: 'sticky', kind: 'proj', rate: 3, dmg: 4, pierce: 1, speed: 500, type: 'explosive', proj: 'sbomb', size: 7, blast: 50, blastPierce: 20, shipMult: 4 }); }),
       u('Schattenmeister', 6000, '3× gegen Schiffe, mehr Haftbomben', s => { s.shipMult = 3; s.dmg += 2; sec(s, 'sticky').rate = 1.5; })],
    ],
  },
  // ===== Unterstützung =====
  farm: {
    name: 'Perlen-Schildkröte', short: 'Perlen', cat: 3, cost: 1000, shell: '#e599f7', looks: ['#e599f7', '#ffd43b', '#20c997'],
    desc: 'Züchtet in jeder Runde Perlen, die Münzen bringen.',
    base: { kind: 'farm', range: 0, pearls: 4, value: 25 },
    paths: [
      [u('Mehr Muscheln', 400, '6 Perlen pro Runde', s => { s.pearls = 6; }),
       u('Perlenzucht', 900, '9 Perlen pro Runde', s => { s.pearls = 9; }),
       u('Perlenplantage', 3500, '16 Perlen pro Runde', s => { s.pearls = 16; }),
       u('Perlenimperium', 12000, '28 Perlen pro Runde', s => { s.pearls = 28; })],
      [u('Glanzperlen', 500, 'Perlen sind 35 wert', s => { s.value = 35; }),
       u('Schwarze Perlen', 1200, 'Perlen sind 55 wert', s => { s.value = 55; }),
       u('Perlenbank', 4000, 'Perlen sind 85 wert', s => { s.value = 85; }),
       u('Königsperlen', 10000, 'Perlen sind 140 wert', s => { s.value = 140; })],
      [u('Heilalgen', 600, '+3 Leben pro Runde', s => { s.lives = 3; }),
       u('Muschelmarkt', 1500, '+150 Münzen pro Runde', s => { s.income = 150; }),
       u('Perlenbörse', 4000, '+500 Münzen pro Runde', s => { s.income = 500; }),
       u('Schatzkammer', 9000, '+1200 pro Runde, +10 Leben. Fähigkeit: Schatz', s => { s.income = 1200; s.lives = 10; s.ability = { name: 'Schatz', cd: 90, kind: 'cash', amount: 3000 }; })],
    ],
  },
  spikes: {
    name: 'Stachelfabrik', short: 'Fabrik', cat: 3, cost: 650, shell: '#a61e4d', looks: ['#868e96', '#fab005', '#e64980'],
    desc: 'Legt Stachelhaufen auf den Pfad. Haufen verschwinden am Rundenende.',
    base: { kind: 'spikes', range: 95, rate: 2.0, pile: 5, dmg: 1, type: 'sharp', life: 40 },
    paths: [
      [u('Mehr Stacheln', 400, '8 Stacheln pro Haufen', s => { s.pile = 8; }),
       u('Stachelminen', 1600, 'Leere Haufen explodieren', s => { s.pileBlast = 50; }),
       u('Stachelteppich', 4000, '14 Stacheln, 2 Schaden', s => { s.pile = 14; s.dmg = 2; }),
       u('Ewige Stacheln', 9000, '25 Stacheln, 3 Schaden. Fähigkeit: Stachelregen', s => { s.pile = 25; s.dmg = 3; s.ability = { name: 'Stachelregen', cd: 50, kind: 'spikeStorm', count: 60 }; })],
      [u('Schnelle Fabrik', 300, 'Produziert 25% schneller', s => { s.rate *= 0.75; }),
       u('Fließband', 700, 'Nochmal 30% schneller', s => { s.rate *= 0.7; }),
       u('Massenproduktion', 2500, 'Doppelt so schnell', s => { s.rate *= 0.5; }),
       u('Stachelfluss', 6000, 'Extrem schnell', s => { s.rate *= 0.4; })],
      [u('Weiter Wurf', 200, '+Reichweite', s => { s.range += 40; }),
       u('Haltbare Stacheln', 400, 'Haufen bleiben über das Rundenende', s => { s.persist = true; s.life = 90; }),
       u('Glühende Stacheln', 1200, 'Platzen auch Panzerquallen', s => { s.type = 'magic'; }),
       u('Schiffsdorn', 4000, '4× gegen Schiffe, +1 Schaden', s => { s.shipMult = 4; s.dmg += 1; })],
    ],
  },
  village: {
    name: 'Schildkröten-Dorf', short: 'Dorf', cat: 3, cost: 1000, shell: '#8d6e63', looks: ['#e03131', '#228be6', '#fab005'],
    desc: 'Stärkt alle Türme in seiner Nähe. Greift selbst nicht an.',
    base: { kind: 'village', range: 120, buffRange: 1.1 },
    paths: [
      [u('Großes Dorf', 400, 'Größerer Einflussbereich', s => { s.range += 30; }),
       u('Trommeln', 1500, 'Türme greifen 15% schneller an', s => { s.buffRate = 0.85; }),
       u('Kriegstrommeln', 4000, '30% schneller, +1 Durchschlag', s => { s.buffRate = 0.7; s.buffPierce = 1; }),
       u('Hauptquartier', 10000, '40% schneller, +2 Durchschlag, +1 Schaden', s => { s.buffRate = 0.6; s.buffPierce = 2; s.buffDmg = 1; })],
      [u('Radar', 1500, 'Türme erkennen Tarnung', s => { s.buffCamo = true; }),
       u('Seherkreis', 2500, 'Enttarnt Quallen im Bereich', s => { s.reveal = true; }),
       u('Weitsichtturm', 3000, '+15% Reichweite für Türme', s => { s.buffRange = 1.25; }),
       u('Signalfeuer', 7000, '1,5× Schaden gegen Schiffe', s => { s.buffShip = 1.5; s.buffRange = 1.35; })],
      [u('Rabatt', 600, '10% günstiger in der Nähe', s => { s.discount = 0.1; }),
       u('Großhandel', 1500, '20% günstiger in der Nähe', s => { s.discount = 0.2; }),
       u('Handelsstadt', 3000, '+300 Münzen pro Runde', s => { s.income = 300; }),
       u('Schildkrötenstadt', 9000, '+800 pro Runde. Fähigkeit: Steuern', s => { s.income = 800; s.ability = { name: 'Steuern', cd: 60, kind: 'cash', amount: 2500 }; })],
    ],
  },
};
const CATEGORIES = ['Primär', 'Militär', 'Magie', 'Hilfe'];
const TOWER_ORDER = ['dart', 'boomer', 'bomb', 'tack', 'ice', 'ink', 'sniper', 'boat', 'heli', 'ace', 'mortar', 'dartling', 'wizard', 'super', 'shadow', 'farm', 'spikes', 'village'];

// ---------- Karten ----------
const THEMES = {
  meadow:  { ground: '#5fcf3e', patch: '#86e35a', path: '#ffd98a', edge: '#d9973e', ink: '#24501a', tex: 'grass', bush: '#2fae3a', leaf: '#3fd04a', rock: '#a3adbd', deco: ['bush', 'bush', 'flower', 'flower', 'seaweed', 'rock', 'starfish', 'anemone'] },
  sand:    { ground: '#ffd66b', patch: '#ffe79a', path: '#fff4cf', edge: '#e8a33a', ink: '#7a4a10', tex: 'sand', bush: '#3cc24a', leaf: '#46cf52', rock: '#b9b0a4', deco: ['shell', 'starfish', 'starfish', 'rock', 'seaweed', 'pebbles', 'bush'] },
  coral:   { ground: '#ff94ae', patch: '#ffb8c9', path: '#fff2da', edge: '#ee7a98', ink: '#7d1f3f', tex: 'sand', bush: '#ff5ec4', leaf: '#ff7ab8', rock: '#c49ab8', deco: ['coral', 'coral', 'anemone', 'shell', 'bush', 'flower'] },
  kelp:    { ground: '#35c060', patch: '#5ad883', path: '#ffd67a', edge: '#c88a2c', ink: '#124d24', tex: 'grass', bush: '#1f9b3c', leaf: '#2fcf52', rock: '#9aa6b2', deco: ['bush', 'bush', 'seaweed', 'seaweed', 'rock', 'anemone', 'flower'] },
  wreck:   { ground: '#f2c46c', patch: '#f8d998', path: '#fff0c4', edge: '#c9852f', ink: '#5a3410', tex: 'sand', bush: '#3cb44a', leaf: '#3fc84d', rock: '#a4a9b3', deco: ['rock', 'barrel', 'seaweed', 'shell', 'anchor', 'starfish'] },
  tide:    { ground: '#3fd0bf', patch: '#6fe3d5', path: '#ffe7ad', edge: '#e09a45', ink: '#0d5e55', tex: 'sand', bush: '#26b04a', leaf: '#3fd462', rock: '#8fa2b8', deco: ['rock', 'rock', 'starfish', 'anemone', 'shell', 'coral'] },
  ice:     { ground: '#e8f8ff', patch: '#ffffff', path: '#86d4ff', edge: '#2f9be0', ink: '#174f80', tex: 'ice', bush: '#5fd0ff', leaf: '#7fe0ff', rock: '#9fb6cc', deco: ['iceblock', 'iceblock', 'rock', 'snow', 'snow'] },
  volcano: { ground: '#7a3328', patch: '#93412f', path: '#ffb24a', edge: '#ff6a1a', ink: '#260a06', tex: 'lava', bush: '#5a2a22', leaf: '#8a3a2a', rock: '#5c4040', deco: ['rock', 'rock', 'ember', 'ember', 'vent'] },
  deep:    { ground: '#2449d8', patch: '#3a63ee', path: '#5fd8ff', edge: '#b6f4ff', ink: '#0a1766', tex: 'deep', bush: '#1fd6b4', leaf: '#3fe6c4', rock: '#4a62b8', deco: ['glow', 'glow', 'rock', 'anemone', 'coral'] },
  current: { ground: '#1fd2b0', patch: '#52e6cb', path: '#f6ffd6', edge: '#7cc95a', ink: '#0a5e4f', tex: 'grass', bush: '#16a35a', leaf: '#2fdc7a', rock: '#8fb0b8', deco: ['bush', 'seaweed', 'coral', 'rock', 'starfish', 'flower'] },
};

// water: Lagunen (Ellipsen), auf denen nur Floß-Schildkröten stehen können
const MAPS = [
  { id: 'seegras', name: 'Seegraswiese', diff: 'Anfänger', theme: 'meadow', seed: 11,
    paths: [[[-40, 110], [210, 110], [210, 320], [90, 320], [90, 540], [380, 540], [380, 210], [580, 210], [580, 560], [780, 560], [780, 110], [910, 110], [910, 380], [1040, 380]]],
    water: [{ x: 295, y: 330, rx: 55, ry: 135 }],
    obstacles: [{ x: 480, y: 400, r: 28, k: 'rock' }, { x: 680, y: 330, r: 26, k: 'rock' }] },
  { id: 'muschel', name: 'Muschelbucht', diff: 'Anfänger', theme: 'sand', seed: 22,
    paths: [[[-40, 560], [260, 560], [260, 110], [520, 110], [520, 470], [760, 470], [760, 180], [920, 180], [920, 690]]],
    water: [{ x: 390, y: 380, rx: 70, ry: 120 }, { x: 640, y: 585, rx: 85, ry: 45 }],
    obstacles: [{ x: 130, y: 250, r: 32, k: 'bigshell' }, { x: 640, y: 300, r: 28, k: 'rock' }] },
  { id: 'koralle', name: 'Korallengarten', diff: 'Anfänger', theme: 'coral', seed: 33, smooth: true,
    paths: [[[-40, 200], [180, 120], [340, 260], [200, 420], [360, 570], [560, 480], [520, 280], [700, 140], [860, 260], [780, 460], [960, 560], [1060, 520]]],
    water: [{ x: 420, y: 395, rx: 50, ry: 55 }],
    obstacles: [{ x: 80, y: 560, r: 30, k: 'bigcoral' }, { x: 920, y: 90, r: 28, k: 'bigcoral' }] },
  { id: 'kelp', name: 'Kelpwald', diff: 'Mittel', theme: 'kelp', seed: 44,
    paths: [[[-40, 100], [160, 100], [160, 540], [340, 540], [340, 100], [520, 100], [520, 540], [700, 540], [700, 100], [1040, 100]]],
    water: [],
    obstacles: [{ x: 860, y: 380, r: 40, k: 'kelptree' }, { x: 250, y: 320, r: 22, k: 'kelptree' }, { x: 610, y: 320, r: 22, k: 'kelptree' }] },
  { id: 'wrack', name: 'Schiffswrack', diff: 'Mittel', theme: 'wreck', seed: 55,
    paths: [[[-40, 80], [860, 80], [860, 570], [140, 570], [140, 240], [620, 240], [620, 420], [400, 420]]],
    water: [{ x: 255, y: 420, rx: 80, ry: 110 }, { x: 750, y: 470, rx: 65, ry: 55 }],
    obstacles: [{ x: 290, y: 400, r: 40, k: 'wreck' }, { x: 740, y: 330, r: 34, k: 'rock' }] },
  { id: 'gezeiten', name: 'Gezeitenpools', diff: 'Mittel', theme: 'tide', seed: 66,
    paths: [[[-40, 150], [280, 150], [280, 300], [640, 300], [640, 140], [1040, 140]],
            [[-40, 500], [340, 500], [340, 400], [700, 400], [700, 540], [1040, 540]]],
    water: [{ x: 130, y: 330, rx: 60, ry: 70 }, { x: 860, y: 340, rx: 70, ry: 80 }, { x: 470, y: 590, rx: 55, ry: 32 }],
    obstacles: [] },
  { id: 'eis', name: 'Eisschollen', diff: 'Schwer', theme: 'ice', seed: 77,
    paths: [[[-40, 325], [300, 325], [300, 120], [700, 120], [700, 530], [1040, 530]]],
    water: [{ x: 150, y: 520, rx: 110, ry: 70 }, { x: 870, y: 320, rx: 90, ry: 85 }, { x: 500, y: 565, rx: 115, ry: 45 }],
    obstacles: [{ x: 500, y: 330, r: 42, k: 'iceberg' }, { x: 150, y: 140, r: 36, k: 'iceberg' }] },
  { id: 'vulkan', name: 'Vulkanschlot', diff: 'Schwer', theme: 'volcano', seed: 88,
    paths: [[[-40, 600], [200, 600], [200, 200], [800, 200], [800, 450], [480, 450]]],
    water: [],
    obstacles: [{ x: 480, y: 80, r: 34, k: 'bigvent' }, { x: 910, y: 560, r: 40, k: 'bigvent' }, { x: 80, y: 300, r: 30, k: 'rock' }] },
  { id: 'graben', name: 'Tiefseegraben', diff: 'Experte', theme: 'deep', seed: 99, smooth: true,
    paths: [[[-40, 300], [250, 380], [520, 250], [780, 370], [1040, 300]]],
    water: [{ x: 420, y: 470, rx: 70, ry: 45 }],
    obstacles: [{ x: 200, y: 150, r: 46, k: 'trench' }, { x: 650, y: 540, r: 46, k: 'trench' }, { x: 850, y: 140, r: 40, k: 'trench' }] },
  { id: 'kreuz', name: 'Kreuzströmung', diff: 'Experte', theme: 'current', seed: 111,
    paths: [[[-40, 100], [700, 550], [860, 450], [860, 200], [700, 100], [300, 550], [-40, 550]]],
    water: [{ x: 130, y: 330, rx: 55, ry: 65 }],
    obstacles: [{ x: 950, y: 600, r: 30, k: 'rock' }] },
];

const DIFFICULTIES = {
  easy:   { name: 'Leicht', rounds: 40, lives: 200, price: 0.85, money: 650 },
  medium: { name: 'Mittel', rounds: 60, lives: 150, price: 1.0,  money: 650 },
  hard:   { name: 'Schwer', rounds: 80, lives: 100, price: 1.08, money: 650 },
};

// ---------- Runden ----------
const ROUND_ORDER = ['red', 'blue', 'green', 'yellow', 'pink', 'black', 'white', 'zebra', 'lead', 'rainbow', 'ceramic'];
const UNLOCK = { red: 1, blue: 3, green: 6, yellow: 11, pink: 15, black: 20, white: 22, zebra: 26, lead: 28, rainbow: 31, ceramic: 36 };
function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const HAND_ROUNDS = {
  1: [{ t: 'red', n: 20, gap: 0.9 }],
  2: [{ t: 'red', n: 32, gap: 0.6 }],
  3: [{ t: 'red', n: 20, gap: 0.7 }, { t: 'blue', n: 6, gap: 1, at: 6 }],
  4: [{ t: 'red', n: 30, gap: 0.5 }, { t: 'blue', n: 16, gap: 0.8, at: 4 }],
  5: [{ t: 'blue', n: 24, gap: 0.6 }, { t: 'red', n: 12, gap: 0.6, at: 8 }],
  6: [{ t: 'red', n: 15, gap: 0.5 }, { t: 'blue', n: 15, gap: 0.6, at: 3 }, { t: 'green', n: 6, gap: 1.2, at: 8 }],
  7: [{ t: 'blue', n: 20, gap: 0.5 }, { t: 'green', n: 12, gap: 0.9, at: 5 }],
  8: [{ t: 'green', n: 24, gap: 0.6 }, { t: 'blue', n: 10, gap: 0.4, at: 10 }],
  9: [{ t: 'green', n: 30, gap: 0.5 }],
  10: [{ t: 'blue', n: 90, gap: 0.18 }],
};

function buildRound(n) {
  if (HAND_ROUNDS[n]) return HAND_ROUNDS[n].map(g => Object.assign({ at: 0 }, g));
  const r = mulberry32(n * 7919 + 13);
  let budget = 15 + 5 * n + 0.5 * n * n + (n > 40 ? 0.035 * Math.pow(n - 40, 3) : 0);
  const groups = [];
  let ship = null;
  if (n >= 40) {
    if (n >= 80 && n % 5 === 0) ship = ['leviathan', 1 + Math.floor((n - 80) / 10)];
    else if (n >= 60 && n % 5 === 0) ship = ['cruiser', 1 + Math.floor((n - 60) / 8)];
    else if (n >= 66 && r() < 0.35) ship = ['ddt', 2 + Math.floor((n - 66) / 5)];
    else if (n % 5 === 0 || (n > 44 && r() < 0.45)) ship = ['ship', 1 + Math.floor((n - 40) / 7)];
  }
  if (ship) {
    groups.push({ t: ship[0], n: ship[1], gap: ship[0] === 'ddt' ? 1.2 : 3.5, at: 5 });
    budget = Math.max(budget * 0.35, budget - ENEMIES[ship[0]].rbe * ship[1] * 0.6);
  }
  const unlocked = ROUND_ORDER.filter(t => UNLOCK[t] <= n);
  const top = unlocked.slice(-3);
  const pick = arr => arr[Math.floor(r() * arr.length)];
  const main = r() < 0.6 ? top[top.length - 1] : pick(top);
  const shares = [[main, 0.55], [pick(unlocked), 0.3], [pick(unlocked.slice(-5)), 0.15]];
  const duration = 10 + Math.min(n * 0.25, 22);
  let camoUsed = 0;
  const camoMax = n >= 50 ? 2 : 1;
  shares.forEach(([t, share], idx) => {
    let count = Math.max(1, Math.round(budget * share / ENEMIES[t].rbe));
    count = Math.min(count, 220);
    const gap = Math.max(0.04, Math.min(1.4, duration / count));
    const g = { t, n: count, gap, at: Math.floor(r() * 6) };
    if (n >= 24 && camoUsed < camoMax && (idx > 0 || n >= 40) && r() < 0.25 + (n - 24) * 0.01) { g.camo = true; camoUsed++; }
    if (n >= 20 && t !== 'lead' && (RANK[t] <= 4 || n >= 40) && (!g.camo || n >= 45) && r() < 0.18) g.regen = true;
    groups.push(g);
  });
  return groups;
}
