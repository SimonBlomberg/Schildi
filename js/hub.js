'use strict';
// =====================================================================
// Hauptmenü: lebendige Insel-Szene.
// - Gebäude reagieren auf Zeigen und Antippen (Tür öffnet sich, Quetsch-Effekt, Funken)
// - Schildkröten laufen mit echtem Laufzyklus, gehen in Gebäude, winken, reden
// - Ebenen mit Parallaxe, Licht von oben links, violette Schatten
// Nutzt mix/SHD/HLT/topC/rightC/edgeC/rnd aus city.js.
// =====================================================================

const HW = 1280, HH = 720;
const SUN = { x: 230, y: 70 };
const REDUCED = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const rr = (a, b) => a + Math.random() * (b - a);

// ---------- Helfer ----------
function hShadow(c, x, y, rx, ry, a = 0.25) { c.fillStyle = `rgba(58,42,110,${a})`; c.beginPath(); c.ellipse(x + rx * 0.18, y, rx, ry, 0, 0, TAU); c.fill(); }
function haze(col, k) { return mix(col, '#bfe6ff', k); }
function poly2(c, pts, fill, stroke, lw = 2.5) {
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); }
}
// Quader in Schrägansicht: Vorderseite (x..x+w, y-h..y), Tiefe d nach rechts oben
function oBox(c, x, y, w, h, d, col, opt = {}) {
  const dx = d * 0.55, dy = -d * 0.38, e = opt.edge || edgeC(col);
  poly2(c, [[x + w, y], [x + w + dx, y + dy], [x + w + dx, y + dy - h], [x + w, y - h]], opt.side || rightC(col), e);
  if (!opt.noTop) poly2(c, [[x, y - h], [x + w, y - h], [x + w + dx, y + dy - h], [x + dx, y + dy - h]], opt.top || topC(col), e);
  const g = c.createLinearGradient(x, y - h, x + w, y); g.addColorStop(0, mix(col, HLT, 0.15)); g.addColorStop(1, col);
  poly2(c, [[x, y], [x + w, y], [x + w, y - h], [x, y - h]], opt.front || g, e);
}
function gloss(c, x, y, rx, ry, a = 0.5) { c.fillStyle = `rgba(255,255,255,${a})`; c.beginPath(); c.ellipse(x, y, rx, ry, -0.5, 0, TAU); c.fill(); }
function glowAt(c, x, y, r, col, a) { c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.restore(); }

function hubPalm(c, x, y, s, t, flip = 1, hz = 0) {
  c.save(); c.translate(x, y); c.scale(s * flip, s);
  c.rotate(Math.sin(t * 1.1 + x * 0.01) * 0.04);
  const trunk = haze('#9a6232', hz), tE = edgeC(trunk);
  c.lineCap = 'round';
  c.strokeStyle = tE; c.lineWidth = 17; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(22, -80, 8, -160); c.stroke();
  c.strokeStyle = trunk; c.lineWidth = 12; c.stroke();
  c.strokeStyle = haze('#c98a4b', hz); c.lineWidth = 4; c.beginPath(); c.moveTo(-3, -4); c.quadraticCurveTo(17, -80, 4, -158); c.stroke();
  c.strokeStyle = mix(tE, trunk, 0.4); c.lineWidth = 2;
  for (let i = 1; i < 10; i++) { const k = i / 10, px = 22 * 2 * k * (1 - k) + 8 * k * k, py = -160 * k; c.beginPath(); c.moveTo(px - 7, py + 2); c.quadraticCurveTo(px, py - 2, px + 7, py); c.stroke(); }
  c.lineCap = 'butt';
  c.translate(8, -160);
  const leaf = haze('#3fb54a', hz);
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI / 2 + (i - 3.5) * 0.5 + Math.sin(t * 1.5 + i + x) * 0.06, back = i % 2 === 0;
    c.save(); c.rotate(a + Math.PI / 2);
    const col = back ? mix(leaf, SHD, 0.25) : leaf;
    c.fillStyle = col; c.strokeStyle = edgeC(leaf); c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(34, -30, 92, 10); c.quadraticCurveTo(40, -4, 0, 7); c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = mix(col, HLT, 0.35); c.lineWidth = 1.5; c.beginPath(); c.moveTo(4, 2); c.quadraticCurveTo(40, -16, 86, 8); c.stroke();
    c.strokeStyle = mix(col, SHD, 0.35); c.lineWidth = 1.2;
    for (let j = 1; j < 7; j++) { const k = j / 7, px = 92 * k, py = -30 * 2 * k * (1 - k) * 0.6 + 10 * k * k; c.beginPath(); c.moveTo(px, py); c.lineTo(px - 4, py + 7); c.stroke(); }
    c.restore();
  }
  for (const [cx, cy] of [[-7, 6], [7, 8], [0, 13]]) { const g = c.createRadialGradient(cx - 2, cy - 2, 1, cx, cy, 7); g.addColorStop(0, haze('#c98a4b', hz)); g.addColorStop(1, haze('#6b3d14', hz)); c.fillStyle = g; c.strokeStyle = tE; c.lineWidth = 1.5; c.beginPath(); c.arc(cx, cy, 7, 0, TAU); c.fill(); c.stroke(); }
  c.restore();
}
function hubBush(c, x, y, s, col = '#4fc24a', t = 0) {
  const sw = Math.sin(t * 1.3 + x) * 1.2;
  hShadow(c, x + 4, y + 2, 46 * s, 9 * s, 0.22);
  const blob = (bx, by, r, k) => { const g = c.createRadialGradient(bx - r * 0.45, by - r * 0.55, 1, bx, by, r * 1.15); g.addColorStop(0, mix(col, HLT, 0.5 - k * 0.2)); g.addColorStop(0.55, col); g.addColorStop(1, mix(col, SHD, 0.4)); c.fillStyle = g; c.beginPath(); c.arc(bx, by, r, 0, TAU); c.fill(); c.strokeStyle = edgeC(col); c.lineWidth = 2.5; c.stroke(); };
  blob(x + 24 * s + sw, y - 10 * s, 18 * s, 1); blob(x - 24 * s + sw, y - 10 * s, 18 * s, 1); blob(x + sw, y - 20 * s, 24 * s, 0);
  for (let i = 0; i < 3; i++) { c.fillStyle = ['#ff6b8a', '#fff', '#ffd43b'][i]; c.beginPath(); c.arc(x - 14 * s + i * 14 * s + sw, y - 18 * s - (i % 2) * 8 * s, 2.8 * s, 0, TAU); c.fill(); }
}
function hubRock(c, x, y, s, col = '#a9b1bd') {
  hShadow(c, x + 4, y + 1, 26 * s, 6 * s, 0.25);
  poly2(c, [[x - 24 * s, y], [x - 19 * s, y - 16 * s], [x + 2 * s, y - 24 * s], [x + 22 * s, y - 12 * s], [x + 25 * s, y]], col, edgeC(col));
  poly2(c, [[x + 2 * s, y - 24 * s], [x + 22 * s, y - 12 * s], [x + 25 * s, y], [x + 6 * s, y]], rightC(col), null);
  poly2(c, [[x - 18 * s, y - 15 * s], [x + 1 * s, y - 22 * s], [x - 5 * s, y - 11 * s]], topC(col), null);
  c.fillStyle = 'rgba(110,200,90,0.7)'; c.beginPath(); c.ellipse(x - 8 * s, y - 19 * s, 7 * s, 3 * s, -0.3, 0, TAU); c.fill();
}
function hubFlower(c, x, y, col, t, s = 1) {
  c.strokeStyle = '#3c9a3a'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y + 8 * s); c.lineTo(x, y); c.stroke();
  const sw = Math.sin(t * 2 + x) * 0.25;
  for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + sw; c.fillStyle = i < 2 ? mix(col, HLT, 0.3) : col; c.beginPath(); c.arc(x + Math.cos(a) * 4.5 * s, y + Math.sin(a) * 4.5 * s, 3.6 * s, 0, TAU); c.fill(); }
  c.fillStyle = '#ffd43b'; c.beginPath(); c.arc(x, y, 3 * s, 0, TAU); c.fill();
}
function torch(c, x, y, t) {
  c.fillStyle = '#5c3a1a'; c.strokeStyle = '#2b1a0c'; c.lineWidth = 1.5; c.fillRect(x - 3, y - 20, 6, 20); c.strokeRect(x - 3, y - 20, 6, 20);
  c.fillStyle = '#495057'; c.fillRect(x - 6, y - 24, 12, 5);
  const f = Math.sin(t * 13) * 2 + Math.sin(t * 7.3) * 1.5;
  glowAt(c, x, y - 34, 34, '255,190,90', 0.5);
  c.fillStyle = '#ff922b'; c.beginPath(); c.moveTo(x - 7, y - 24); c.quadraticCurveTo(x - 8, y - 38, x + f * 0.5, y - 46 - f); c.quadraticCurveTo(x + 8, y - 36, x + 7, y - 24); c.closePath(); c.fill();
  c.fillStyle = '#ffe066'; c.beginPath(); c.moveTo(x - 3.5, y - 24); c.quadraticCurveTo(x - 4, y - 34, x + f * 0.3, y - 38 - f * 0.6); c.quadraticCurveTo(x + 4, y - 32, x + 3.5, y - 24); c.closePath(); c.fill();
}
function bigLeaf(c, x, y, s, rot, col, t) {
  c.save(); c.translate(x, y); c.rotate(rot + Math.sin(t * 0.9 + x) * 0.03); c.scale(s, s);
  const g = c.createLinearGradient(0, 0, 0, -220); g.addColorStop(0, mix(col, SHD, 0.45)); g.addColorStop(1, col);
  c.fillStyle = g; c.strokeStyle = edgeC(col); c.lineWidth = 3;
  c.beginPath(); c.moveTo(0, 0);
  for (let i = 0; i <= 8; i++) { const k = i / 8, w = Math.sin(k * Math.PI) * 70; c.lineTo(-w + (i % 2 ? 14 : 0) * Math.sin(k * Math.PI), -220 * k); }
  for (let i = 8; i >= 0; i--) { const k = i / 8, w = Math.sin(k * Math.PI) * 70; c.lineTo(w - (i % 2 ? 14 : 0) * Math.sin(k * Math.PI), -220 * k); }
  c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = mix(col, HLT, 0.2); c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(4, -110, 0, -215); c.stroke();
  c.lineWidth = 1.5; for (let i = 1; i < 8; i++) { const yy = -220 * i / 8, w = Math.sin(i / 8 * Math.PI) * 58; c.beginPath(); c.moveTo(1, yy + 10); c.quadraticCurveTo(w * 0.5, yy, w, yy - 14); c.moveTo(1, yy + 10); c.quadraticCurveTo(-w * 0.5, yy, -w, yy - 14); c.stroke(); }
  c.restore();
}

// ---------- Schildkröte in Seitenansicht mit Laufzyklus ----------
const HATS = { wizard: 'wizard', shadow: 'ninja', farm: 'straw', ice: 'beanie', boomer: 'cap', sniper: 'helmet', dart: 'bandana', super: 'cape', bomb: 'goggles', tack: 'spikes', village: 'crown' };
function hubTurtle(c, x, y, sc, o) {
  const t = o.t || 0, sh = o.shell || '#2fbf4a', skin = o.skin || '#93d75c', sk = edgeC(skin), se = edgeC(sh);
  const mv = o.moving, ph = o.phase || 0, j = o.jump || 0, sq = o.squash || 0, hat = o.hat;
  c.save(); c.translate(x, y); c.scale(sc, sc);
  if (o.alpha !== undefined && o.alpha < 1) c.globalAlpha = Math.max(0, o.alpha);
  const shr = 1 / (1 + j / 50);
  if (!o.statue) { c.fillStyle = 'rgba(58,42,110,0.28)'; c.beginPath(); c.ellipse(4, 0, 34 * shr, 7 * shr, 0, 0, TAU); c.fill(); }
  c.translate(0, -j); c.scale((o.dir || 1) * (1 + sq), 1 - sq);
  const bob = mv ? Math.abs(Math.sin(ph)) * 2.6 : Math.sin(t * 2.2 + (o.seed || 0)) * 0.7;
  const limb = (x0, y0, x1, y1, far) => {
    c.lineCap = 'round'; c.strokeStyle = sk; c.lineWidth = 12.5; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
    c.strokeStyle = far ? mix(skin, SHD, 0.3) : skin; c.lineWidth = 8.5; c.stroke(); c.lineCap = 'butt';
  };
  const legPos = (lx, off) => { const a = mv ? Math.sin(ph + off) : 0, lift = mv ? Math.max(0, Math.cos(ph + off)) * 6 : 0; return [lx + a * 7, -4 - lift]; };
  if (hat === 'cape') { const fl = Math.sin(t * 6) * 3 + (mv ? 5 : 0); poly2(c, [[-4, -38 - bob], [16, -32 - bob], [-30 - fl, -2], [-42 - fl, -14]], '#e5484d', edgeC('#e5484d'), 2); }
  let p = legPos(-14, Math.PI); limb(-12, -14 - bob, p[0], p[1], true);
  p = legPos(18, 0); limb(17, -14 - bob, p[0], p[1], true);
  poly2(c, [[-26, -15 - bob], [-39, -9 - bob + Math.sin(t * 5) * 1], [-26, -8 - bob]], skin, sk, 2);
  const hb = mv ? Math.sin(ph * 2) * 1.2 : Math.sin(t * 1.6 + (o.seed || 0)) * 1;
  const hx = 35, hy = -25 - bob + hb + (o.nod || 0);
  limb(18, -18 - bob, hx - 7, hy + 4, false);
  // Panzer
  const cy = -16 - bob;
  const g = c.createRadialGradient(-10, cy - 20, 3, 0, cy - 8, 36); g.addColorStop(0, mix(sh, HLT, 0.45)); g.addColorStop(0.55, sh); g.addColorStop(1, mix(sh, SHD, 0.35));
  c.fillStyle = g; c.beginPath(); c.ellipse(0, cy, 30, 26, 0, Math.PI, 0); c.closePath(); c.fill(); c.strokeStyle = se; c.lineWidth = 2.6; c.stroke();
  c.save(); c.beginPath(); c.ellipse(0, cy, 30, 26, 0, Math.PI, 0); c.closePath(); c.clip();
  c.strokeStyle = mix(sh, SHD, 0.45); c.lineWidth = 2;
  const hx0 = 2, hy0 = cy - 13, hp = [];
  for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + Math.PI / 6; hp.push([hx0 + Math.cos(a) * 9, hy0 + Math.sin(a) * 7]); }
  c.beginPath(); hp.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); c.stroke();
  for (const q of hp) { c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(hx0 + (q[0] - hx0) * 3.4, hy0 + (q[1] - hy0) * 3.4); c.stroke(); }
  c.restore();
  gloss(c, -11, cy - 18, 9, 4, 0.55);
  c.fillStyle = '#f4d98a'; c.strokeStyle = edgeC('#f4d98a'); c.lineWidth = 2; roundRect(c, -33, cy - 3, 66, 8, 4); c.fill(); c.stroke();
  if (hat === 'spikes') for (let i = -2; i <= 2; i++) { const a = -Math.PI / 2 + i * 0.5, bx = Math.cos(a) * 29, by = cy + Math.sin(a) * 25; poly2(c, [[bx - 4, by + 2], [bx + Math.cos(a) * 9, by + Math.sin(a) * 9], [bx + 4, by + 2]], '#ced4da', '#495057', 1.5); }
  // nahe Beine
  p = legPos(-18, 0); limb(-18, -10 - bob, p[0], p[1], false);
  if (o.wave) { const w = Math.sin(t * 12) * 0.45; limb(20, -14 - bob, 24 + Math.cos(-1.25 + w) * 20, -14 - bob + Math.sin(-1.25 + w) * 20 - 6, false); }
  else { p = legPos(20, Math.PI); limb(20, -10 - bob, p[0], p[1], false); }
  // Kopf
  const hg = c.createRadialGradient(hx - 4, hy - 5, 2, hx, hy, 14); hg.addColorStop(0, mix(skin, HLT, 0.4)); hg.addColorStop(1, mix(skin, SHD, 0.15));
  c.fillStyle = hg; c.beginPath(); c.arc(hx, hy, 12.5, 0, TAU); c.fill(); c.strokeStyle = sk; c.lineWidth = 2.5; c.stroke();
  const ex = hx + 4, ey = hy - 3;
  if (o.blink || o.statue) { c.strokeStyle = sk; c.lineWidth = 2; c.beginPath(); c.arc(ex, ey, 3.6, 0.2, Math.PI - 0.2); c.stroke(); }
  else {
    c.fillStyle = '#fff'; c.strokeStyle = sk; c.lineWidth = 1.5; c.beginPath(); c.ellipse(ex, ey, 4.6, 5.4, 0, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = '#1d1433'; c.beginPath(); c.arc(ex + 1.4 + (o.look || 0) * 1.2, ey + 0.6, 2.8, 0, TAU); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(ex + 0.4 + (o.look || 0), ey - 1, 1.1, 0, TAU); c.fill();
  }
  if (!o.statue) { c.fillStyle = 'rgba(255,120,140,0.5)'; c.beginPath(); c.ellipse(hx + 2, hy + 5, 3.4, 2.2, 0, 0, TAU); c.fill(); }
  if (o.talk && Math.sin(t * 16) > -0.2) { c.fillStyle = '#7a1c3a'; c.beginPath(); c.ellipse(hx + 8, hy + 4, 2.6, 2.4, 0, 0, TAU); c.fill(); }
  else { c.strokeStyle = sk; c.lineWidth = 1.8; c.beginPath(); c.arc(hx + 6, hy + 2, 4, 0.3, 1.5); c.stroke(); }
  // Hüte
  if (hat === 'wizard') {
    poly2(c, [[hx - 12, hy - 8], [hx + 12, hy - 8], [hx - 8 + Math.sin(t * 2) * 2, hy - 38]], '#7048e8', edgeC('#7048e8'), 2);
    c.fillStyle = '#5f3dc4'; c.beginPath(); c.ellipse(hx, hy - 8, 17, 4, 0, 0, TAU); c.fill(); c.strokeStyle = edgeC('#7048e8'); c.lineWidth = 2; c.stroke();
    drawStar(c, hx - 2, hy - 20, 3.5, '#ffd43b', 0, 5, 0.45);
  } else if (hat === 'ninja') {
    c.fillStyle = '#25262b'; roundRect(c, hx - 12.5, hy - 8, 25, 6, 2); c.fill();
    c.strokeStyle = '#25262b'; c.lineWidth = 3; c.lineCap = 'round'; const w = Math.sin(t * 8) * 3 - (mv ? 4 : 0);
    c.beginPath(); c.moveTo(hx - 12, hy - 5); c.quadraticCurveTo(hx - 20, hy - 6 + w, hx - 26, hy - 2 + w); c.moveTo(hx - 12, hy - 5); c.quadraticCurveTo(hx - 19, hy + w, hx - 24, hy + 5 + w); c.stroke(); c.lineCap = 'butt';
  } else if (hat === 'straw') {
    c.fillStyle = '#f2c94c'; c.strokeStyle = '#a07400'; c.lineWidth = 1.8; c.beginPath(); c.ellipse(hx, hy - 9, 20, 5, 0, 0, TAU); c.fill(); c.stroke();
    c.beginPath(); c.ellipse(hx, hy - 10, 10, 9, 0, Math.PI, 0); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#e03131'; c.fillRect(hx - 10, hy - 12, 20, 3);
  } else if (hat === 'beanie') {
    c.fillStyle = '#4dabf7'; c.strokeStyle = '#1864ab'; c.lineWidth = 1.8; c.beginPath(); c.arc(hx, hy - 4, 13, Math.PI, 0); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#fff'; c.fillRect(hx - 13, hy - 7, 26, 3); c.beginPath(); c.arc(hx, hy - 18, 4, 0, TAU); c.fill(); c.stroke();
  } else if (hat === 'cap') {
    c.fillStyle = '#ff922b'; c.strokeStyle = '#a5450a'; c.lineWidth = 1.8; c.beginPath(); c.ellipse(hx, hy - 6, 12.5, 10, 0, Math.PI, 0); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.ellipse(hx - 13, hy - 6, 9, 3, 0, 0, TAU); c.fill(); c.stroke();
  } else if (hat === 'helmet') {
    c.fillStyle = '#5c7a2e'; c.strokeStyle = '#2b3d12'; c.lineWidth = 1.8; c.beginPath(); c.ellipse(hx, hy - 4, 14.5, 13, 0, Math.PI, 0); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#4a6424'; c.fillRect(hx - 15, hy - 5, 30, 3);
  } else if (hat === 'bandana') {
    c.fillStyle = '#e03131'; roundRect(c, hx - 12.5, hy - 9, 25, 6, 2); c.fill();
    c.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(hx - 6 + i * 6, hy - 6, 1.1, 0, TAU); c.fill(); }
    poly2(c, [[hx - 12, hy - 7], [hx - 20, hy - 12 + Math.sin(t * 7) * 2], [hx - 19, hy - 3 + Math.sin(t * 7) * 2]], '#e03131', '#8a1c1c', 1.5);
  } else if (hat === 'goggles') {
    c.fillStyle = '#495057'; c.fillRect(hx - 12.5, hy - 10, 25, 4);
    for (const gx of [hx - 3, hx + 6]) { c.fillStyle = '#74c0fc'; c.strokeStyle = '#343a40'; c.lineWidth = 2; c.beginPath(); c.arc(gx, hy - 8, 4.5, 0, TAU); c.fill(); c.stroke(); }
  } else if (hat === 'captain') {
    c.fillStyle = '#1d2b53'; c.strokeStyle = '#0b1230'; c.lineWidth = 1.8;
    c.beginPath(); c.moveTo(hx - 20, hy - 8); c.quadraticCurveTo(hx, hy - 4, hx + 18, hy - 9); c.quadraticCurveTo(hx + 10, hy - 30, hx, hy - 28); c.quadraticCurveTo(hx - 12, hy - 30, hx - 20, hy - 8); c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = '#ffd43b'; c.lineWidth = 2; c.beginPath(); c.moveTo(hx - 18, hy - 9); c.quadraticCurveTo(hx, hy - 5, hx + 16, hy - 10); c.stroke();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(hx - 1, hy - 18, 3.4, 0, TAU); c.fill();
    c.fillStyle = '#e03131'; c.beginPath(); c.moveTo(hx - 8, hy - 26); c.quadraticCurveTo(hx - 22, hy - 40 + Math.sin(t * 3) * 2, hx - 28, hy - 30); c.quadraticCurveTo(hx - 16, hy - 30, hx - 8, hy - 26); c.fill();
  } else if (hat === 'crown') {
    poly2(c, [[hx - 10, hy - 9], [hx - 10, hy - 20], [hx - 5, hy - 14], [hx, hy - 22], [hx + 5, hy - 14], [hx + 10, hy - 20], [hx + 10, hy - 9]], '#ffd43b', '#a07400', 1.8);
  }
  c.restore();
}

// ---------- Akademie-Hütte ----------
function hubHut(c, t, st) {
  const o = st.open || 0;
  hShadow(c, 30, 8, 150, 26, 0.28);
  oBox(c, -112, 4, 210, 14, 46, '#a86e36');
  // Stufen
  oBox(c, -30, 18, 48, 7, 14, '#c98b4b'); oBox(c, -26, 11, 40, 7, 10, '#d39a63');
  oBox(c, -96, -10, 176, 106, 52, '#f0b35c');
  c.strokeStyle = 'rgba(120,70,20,0.35)'; c.lineWidth = 2;
  for (let i = 1; i < 7; i++) { c.beginPath(); c.moveTo(-96, -10 - i * 15); c.lineTo(80, -10 - i * 15); c.stroke(); c.beginPath(); c.moveTo(80, -10 - i * 15); c.lineTo(80 + 28.6, -10 - i * 15 - 19.8); c.stroke(); }
  for (const bx of [-96, 76]) { c.fillStyle = '#8a5527'; c.fillRect(bx, -116, 6, 106); }
  // Efeu
  c.fillStyle = '#3fae4a'; for (let i = 0; i < 14; i++) { const lx = -94 + rnd(i) * 10 + Math.sin(i) * 4, ly = -20 - i * 6.5; c.beginPath(); c.ellipse(lx, ly, 5, 3, 0.6 + Math.sin(t + i) * 0.1, 0, TAU); c.fill(); }
  // Türrahmen und Innenraum
  c.fillStyle = '#e9c48c'; c.strokeStyle = '#5c3a1a'; c.lineWidth = 2.5;
  c.beginPath(); c.moveTo(-30, -10); c.lineTo(-30, -58); c.arc(-6, -58, 24, Math.PI, 0); c.lineTo(18, -10); c.closePath(); c.fill(); c.stroke();
  const arch = () => { c.beginPath(); c.moveTo(-24, -10); c.lineTo(-24, -58); c.arc(-6, -58, 18, Math.PI, 0); c.lineTo(12, -10); c.closePath(); };
  const ig = c.createLinearGradient(0, -76, 0, -10); ig.addColorStop(0, '#ffd98a'); ig.addColorStop(1, '#b8641e');
  arch(); c.fillStyle = ig; c.fill();
  c.save(); arch(); c.clip();
  c.fillStyle = '#7a3d12'; c.fillRect(-22, -60, 32, 4); c.fillRect(-22, -42, 32, 4);
  for (let i = 0; i < 6; i++) { c.fillStyle = ['#e5484d', '#3b82f6', '#40c057', '#fab005', '#9775fa', '#ff922b'][i]; c.fillRect(-20 + i * 5, -70 + (i % 2) * 2, 4, 10 - (i % 2) * 2); c.fillRect(-20 + i * 5, -52, 4, 10); }
  // Türblatt öffnet sich (Scharnier links)
  const dw = 36 * (1 - o * 0.82), sk = o * 7;
  const dg = c.createLinearGradient(-24, -80, -24 + dw, -10); dg.addColorStop(0, '#9b5e2a'); dg.addColorStop(1, '#6b3d14');
  c.fillStyle = dg; c.strokeStyle = '#5c3a1a'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(-24, -10); c.lineTo(-24, -58); c.quadraticCurveTo(-24, -76, -24 + dw * 0.5, -76 - sk * 0.3); c.quadraticCurveTo(-24 + dw, -74 + sk, -24 + dw, -58 + sk * 0.5); c.lineTo(-24 + dw, -10 + sk * 0.6); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#ffd43b'; c.beginPath(); c.arc(-24 + dw * 0.83, -38, 2.6, 0, TAU); c.fill();
  c.restore();
  if (o > 0.1) glowAt(c, -6, -40, 60, '255,200,110', 0.35 * o);
  arch(); c.strokeStyle = '#5c3a1a'; c.lineWidth = 2.5; c.stroke();
  // Fenster
  for (const wx of [-80, 34]) {
    c.fillStyle = '#e9c48c'; c.strokeStyle = '#5c3a1a'; c.lineWidth = 2.5; roundRect(c, wx - 3, -92, 42, 38, 6); c.fill(); c.stroke();
    const wg = c.createLinearGradient(wx, -88, wx, -58); wg.addColorStop(0, '#fff3bf'); wg.addColorStop(1, `rgb(255,${190 + Math.sin(t * 2 + wx) * 20 | 0},90)`);
    c.fillStyle = wg; roundRect(c, wx + 2, -87, 32, 28, 4); c.fill();
    if (st.hot) glowAt(c, wx + 18, -73, 36, '255,220,120', 0.35);
    c.strokeStyle = '#5c3a1a'; c.lineWidth = 2; c.beginPath(); c.moveTo(wx + 18, -87); c.lineTo(wx + 18, -59); c.moveTo(wx + 2, -73); c.lineTo(wx + 34, -73); c.stroke();
    oBox(c, wx - 5, -50, 46, 7, 6, '#8a5527');
    for (let i = 0; i < 4; i++) hubFlower(c, wx + 3 + i * 11, -60, ['#ff6b8a', '#fff', '#b197fc', '#ffd43b'][i], t, 0.8);
  }
  // Schornstein
  oBox(c, 36, -150, 22, 58, 14, '#c0563b');
  c.strokeStyle = 'rgba(80,20,10,0.35)'; c.lineWidth = 1.2; for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(36, -150 - i * 11); c.lineTo(58, -150 - i * 11); c.stroke(); }
  oBox(c, 32, -206, 30, 6, 16, '#8a3a26');
  // Strohdach
  const thatch = '#eab04a', tE = edgeC(thatch);
  const fx0 = -128, fx1 = 112, fy = -112, top = [-8, -222], dx = 32, dy = -22;
  poly2(c, [[fx1, fy], [fx1 + dx, fy + dy], [top[0] + dx, top[1] + dy], top], rightC(thatch), tE, 3);
  c.strokeStyle = mix(rightC(thatch), SHD, 0.3); c.lineWidth = 1.6;
  for (let i = 1; i < 8; i++) { const k = i / 8, x0 = fx1 + (top[0] - fx1) * k, y0 = fy + (top[1] - fy) * k; c.beginPath(); c.moveTo(x0 + 3, y0 - 2); c.lineTo(x0 + dx - 3, y0 + dy + 2); c.stroke(); }
  const rg = c.createLinearGradient(0, -222, 0, -110); rg.addColorStop(0, mix(thatch, HLT, 0.3)); rg.addColorStop(1, thatch);
  poly2(c, [[fx0, fy], [fx1, fy], top], rg, tE, 3);
  c.strokeStyle = mix(thatch, SHD, 0.35); c.lineWidth = 2;
  for (let i = 0; i < 16; i++) { const k = i / 15, bx = fx0 + (fx1 - fx0) * k; c.beginPath(); c.moveTo(top[0] + (bx - top[0]) * 0.15, top[1] + (fy - top[1]) * 0.15); c.lineTo(bx, fy - 2); c.stroke(); }
  for (let r = 1; r < 4; r++) { const k = r / 4; c.beginPath(); c.moveTo(top[0] + (fx0 - top[0]) * k, top[1] + (fy - top[1]) * k); c.lineTo(top[0] + (fx1 - top[0]) * k, top[1] + (fy - top[1]) * k); c.stroke(); }
  c.fillStyle = mix(thatch, HLT, 0.15); c.strokeStyle = tE; c.lineWidth = 2;
  for (let i = 0; i < 12; i++) { const bx = fx0 + i * 20; c.beginPath(); c.moveTo(bx, fy - 1); c.quadraticCurveTo(bx + 10, fy + 14 + Math.sin(t * 2 + i) * 1.5, bx + 20, fy - 1); c.fill(); c.stroke(); }
  // Laterne
  c.strokeStyle = '#3d3550'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(98, -106); c.lineTo(98 + Math.sin(t * 1.5) * 2, -92); c.stroke();
  const lxp = 98 + Math.sin(t * 1.5) * 2.5; glowAt(c, lxp, -84, 28, '255,220,130', 0.55);
  c.fillStyle = '#ffe9a0'; c.strokeStyle = '#3d3550'; c.lineWidth = 1.5; roundRect(c, lxp - 5, -92, 10, 14, 3); c.fill(); c.stroke();
  // Schild mit Doktorhut
  c.save(); c.translate(-8, -168); c.rotate(Math.sin(t * 1.4) * 0.04 + (st.hot ? Math.sin(t * 9) * 0.04 : 0));
  c.strokeStyle = '#5c3a1a'; c.lineWidth = 2; c.beginPath(); c.moveTo(-20, -30); c.lineTo(-16, -20); c.moveTo(20, -30); c.lineTo(16, -20); c.stroke();
  oBox(c, -34, 20, 68, 42, 6, '#fff4e0');
  c.fillStyle = '#2b2f4a'; c.beginPath(); c.moveTo(-20, -2); c.lineTo(0, -12); c.lineTo(20, -2); c.lineTo(0, 8); c.closePath(); c.fill();
  c.fillRect(-10, 2, 20, 9); c.strokeStyle = '#fab005'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(16, -3); c.quadraticCurveTo(19, 6, 17, 12); c.stroke();
  c.restore();
  // Eule auf dem First
  c.save(); c.translate(-8, -224);
  const tilt = Math.sin(t * 0.7) * 0.25 + (st.hot ? 0.3 : 0); c.rotate(tilt * 0.3);
  c.fillStyle = '#8a5a2e'; c.strokeStyle = '#3d2410'; c.lineWidth = 2; c.beginPath(); c.ellipse(0, -14, 12, 15, 0, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = '#e9c48c'; c.beginPath(); c.ellipse(0, -9, 7, 9, 0, 0, TAU); c.fill();
  poly2(c, [[-10, -26], [-7, -34], [-3, -27]], '#8a5a2e', '#3d2410', 1.5); poly2(c, [[10, -26], [7, -34], [3, -27]], '#8a5a2e', '#3d2410', 1.5);
  const blink = (t % 4.3) < 0.15;
  for (const s of [-1, 1]) { c.fillStyle = '#fff'; c.beginPath(); c.arc(s * 5, -20, 5, 0, TAU); c.fill(); c.strokeStyle = '#3d2410'; c.lineWidth = 1.2; c.stroke(); if (blink) { c.beginPath(); c.moveTo(s * 5 - 4, -20); c.lineTo(s * 5 + 4, -20); c.stroke(); } else { c.fillStyle = '#ffb703'; c.beginPath(); c.arc(s * 5 + tilt * 3, -20, 3, 0, TAU); c.fill(); c.fillStyle = '#1d1433'; c.beginPath(); c.arc(s * 5 + tilt * 3, -20, 1.6, 0, TAU); c.fill(); } }
  poly2(c, [[-2, -15], [2, -15], [0, -11]], '#fab005', '#a05e00', 1);
  c.restore();
  // Bücherstapel
  for (let i = 0; i < 3; i++) oBox(c, 92 - i * 2, 4 - i * 7, 26, 7, 14, ['#e5484d', '#3b82f6', '#40c057'][i], { edge: '#2b1a3a' });
}

// ---------- Stadttor mit Leuchtturm ----------
function hubGate(c, t, st) {
  const o = st.open || 0;
  hShadow(c, 40, 8, 175, 28, 0.28);
  // Leuchtturm hinten rechts
  const lx = 92, lb = -30, lh = 240;
  hShadow(c, lx + 20, lb + 2, 40, 9, 0.2);
  c.save();
  const lt = [[lx - 28, lb], [lx - 17, lb - lh], [lx + 17, lb - lh], [lx + 28, lb]];
  poly2(c, lt, '#fbfbfb', null); c.beginPath(); c.moveTo(lt[0][0], lt[0][1]); for (const q of lt.slice(1)) c.lineTo(q[0], q[1]); c.closePath(); c.clip();
  for (let i = 0; i < 5; i++) { c.fillStyle = '#f03e3e'; c.fillRect(lx - 34, lb - 26 - i * 46, 68, 23); }
  const sg = c.createLinearGradient(lx - 28, 0, lx + 28, 0); sg.addColorStop(0, 'rgba(255,246,216,0.35)'); sg.addColorStop(0.45, 'rgba(0,0,0,0)'); sg.addColorStop(1, 'rgba(58,42,110,0.4)');
  c.fillStyle = sg; c.fillRect(lx - 34, lb - lh, 68, lh);
  c.restore();
  poly2(c, lt, null, edgeC('#f03e3e'), 2.5);
  for (let i = 0; i < 3; i++) { c.fillStyle = '#2b2f4a'; roundRect(c, lx - 5, lb - 60 - i * 62, 10, 16, 5); c.fill(); }
  oBox(c, lx - 30, lb - lh, 60, 6, 12, '#495057');
  const ly = lb - lh - 6;
  c.fillStyle = 'rgba(255,243,191,0.95)'; c.strokeStyle = '#343a40'; c.lineWidth = 2.5; c.fillRect(lx - 19, ly - 32, 38, 32); c.strokeRect(lx - 19, ly - 32, 38, 32);
  c.beginPath(); c.moveTo(lx - 6, ly); c.lineTo(lx - 6, ly - 32); c.moveTo(lx + 6, ly); c.lineTo(lx + 6, ly - 32); c.stroke();
  poly2(c, [[lx - 26, ly - 32], [lx, ly - 60], [lx + 26, ly - 32]], '#e03131', edgeC('#e03131'));
  poly2(c, [[lx, ly - 60], [lx + 26, ly - 32], [lx + 8, ly - 32]], rightC('#e03131'), null);
  c.save(); c.globalCompositeOperation = 'lighter';
  const a = t * 1.1, bx = lx, by = ly - 16;
  const g = c.createRadialGradient(bx, by, 2, bx, by, 300); g.addColorStop(0, 'rgba(255,245,170,0.45)'); g.addColorStop(1, 'rgba(255,245,170,0)');
  c.fillStyle = g; c.beginPath(); c.moveTo(bx, by); c.arc(bx, by, 300, a - 0.12, a + 0.12); c.closePath(); c.fill();
  c.restore();
  glowAt(c, bx, by, 26, '255,252,210', 0.9);
  // Kuppel der Panzerhalle
  const dome = '#4fc25a';
  const dgr = c.createRadialGradient(-64, -170, 6, -44, -120, 80); dgr.addColorStop(0, mix(dome, HLT, 0.6)); dgr.addColorStop(0.5, dome); dgr.addColorStop(1, rightC(dome));
  c.fillStyle = dgr; c.beginPath(); c.ellipse(-44, -120, 62, 56, 0, Math.PI, 0); c.closePath(); c.fill(); c.strokeStyle = edgeC(dome); c.lineWidth = 2.5; c.stroke();
  c.save(); c.beginPath(); c.ellipse(-44, -120, 62, 56, 0, Math.PI, 0); c.closePath(); c.clip(); c.strokeStyle = mix(dome, SHD, 0.45); c.lineWidth = 2.5;
  for (let i = -2; i <= 2; i++) { c.beginPath(); c.ellipse(-44 + i * 24, -120, 12, 58, 0, Math.PI, 0); c.stroke(); } c.beginPath(); c.ellipse(-44, -122, 62, 30, 0, Math.PI, 0); c.stroke(); c.restore();
  gloss(c, -68, -158, 10, 5, 0.6);
  const fx = -44, fy = -176; c.strokeStyle = '#4a4458'; c.lineWidth = 3; c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx, fy - 36); c.stroke();
  c.fillStyle = '#ff6b6b'; c.strokeStyle = edgeC('#ff6b6b'); c.lineWidth = 1.5; c.beginPath(); c.moveTo(fx, fy - 36); for (let i = 0; i <= 8; i++) c.lineTo(fx + i * 4, fy - 36 + Math.sin(t * 6 + i) * 2 * i / 8); for (let i = 8; i >= 0; i--) c.lineTo(fx + i * 4, fy - 22 + Math.sin(t * 6 + i) * 2 * i / 8); c.closePath(); c.fill(); c.stroke();
  // Mauer
  const stone = '#c5ccd6';
  oBox(c, -150, 0, 210, 104, 40, stone);
  c.save(); c.beginPath(); c.rect(-150, -104, 210, 104); c.clip();
  for (let r = 0; r < 5; r++) for (let i = 0; i < 9; i++) {
    const bx = -150 + i * 27 + (r % 2) * 13 - 13, by = -104 + r * 21, v = rnd(r * 9 + i + 3);
    c.fillStyle = v < 0.33 ? 'rgba(255,255,255,0.16)' : v < 0.66 ? 'rgba(70,70,110,0.07)' : 'rgba(0,0,0,0)'; c.fillRect(bx + 1, by + 1, 25, 19);
    c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(bx + 2, by + 2, 22, 2);
    c.strokeStyle = 'rgba(70,70,110,0.45)'; c.lineWidth = 1.6; c.strokeRect(bx, by, 27, 21);
  }
  c.restore();
  c.fillStyle = 'rgba(105,200,95,0.55)'; for (const [mx, my] of [[-140, -6], [40, -8], [-10, -98]]) { c.beginPath(); c.ellipse(mx, my, 12, 4, 0, 0, TAU); c.fill(); }
  for (let i = 0; i < 6; i++) oBox(c, -150 + i * 38, -104, 22, 18, 40, stone);
  // Torbogen mit Blick in die Stadt
  c.fillStyle = '#7d8590'; c.strokeStyle = edgeC(stone); c.lineWidth = 3;
  c.beginPath(); c.moveTo(-92, 0); c.lineTo(-92, -54); c.arc(-56, -54, 36, Math.PI, 0); c.lineTo(-20, 0); c.closePath(); c.fill(); c.stroke();
  const archP = () => { c.beginPath(); c.moveTo(-86, 0); c.lineTo(-86, -54); c.arc(-56, -54, 30, Math.PI, 0); c.lineTo(-26, 0); c.closePath(); };
  const vg = c.createLinearGradient(0, -84, 0, 0); vg.addColorStop(0, '#ffe8a8'); vg.addColorStop(1, '#f4a35c');
  archP(); c.fillStyle = vg; c.fill();
  c.save(); archP(); c.clip();
  c.fillStyle = '#d9a066'; c.fillRect(-86, -14, 60, 14);
  for (const [hx, hh, col] of [[-82, 30, '#ff8787'], [-66, 40, '#74c0fc'], [-48, 26, '#ffd43b'], [-36, 36, '#8ce99a']]) { c.fillStyle = mix(col, '#f4a35c', 0.35); c.fillRect(hx, -14 - hh, 13, hh); c.fillStyle = mix(col, SHD, 0.3); c.beginPath(); c.moveTo(hx - 2, -14 - hh); c.lineTo(hx + 6.5, -24 - hh); c.lineTo(hx + 15, -14 - hh); c.fill(); }
  // Torflügel
  const lw = 30 * (1 - o * 0.85);
  const gd = c.createLinearGradient(-86, -90, -26, 0); gd.addColorStop(0, '#9b5e2a'); gd.addColorStop(1, '#5c3414');
  c.fillStyle = gd; c.strokeStyle = '#343a40'; c.lineWidth = 2;
  c.fillRect(-86, -90, lw, 90); c.strokeRect(-86, -90, lw, 90);
  c.fillRect(-26 - lw, -90, lw, 90); c.strokeRect(-26 - lw, -90, lw, 90);
  c.strokeStyle = '#343a40'; c.lineWidth = 3; for (const hy of [-22, -56]) { c.beginPath(); c.moveTo(-86, hy); c.lineTo(-86 + lw, hy); c.moveTo(-26 - lw, hy); c.lineTo(-26, hy); c.stroke(); }
  c.fillStyle = '#ffd43b'; if (lw > 6) { c.beginPath(); c.arc(-86 + lw - 4, -32, 3, 0, TAU); c.arc(-26 - lw + 4, -32, 3, 0, TAU); c.fill(); }
  c.restore();
  if (o > 0.1) glowAt(c, -56, -40, 70, '255,210,130', 0.35 * o);
  archP(); c.strokeStyle = edgeC(stone); c.lineWidth = 3; c.stroke();
  // Wappen über dem Tor
  c.fillStyle = '#ffd43b'; c.strokeStyle = '#a07400'; c.lineWidth = 2; c.beginPath(); c.ellipse(-56, -96, 12, 9, 0, 0, TAU); c.fill(); c.stroke();
  c.strokeStyle = '#a07400'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-62, -96); c.lineTo(-50, -96); c.moveTo(-56, -103); c.lineTo(-56, -89); c.stroke();
  // Banner
  for (const [bx, col] of [[-136, '#2f9e44'], [24, '#1c7ed6']]) {
    const sw = Math.sin(t * 2 + bx) * 2;
    poly2(c, [[bx, -96], [bx + 26, -96], [bx + 26 + sw, -40], [bx + 13 + sw, -50], [bx + sw, -40]], col, edgeC(col));
    c.fillStyle = '#ffd43b'; c.beginPath(); c.arc(bx + 13 + sw * 0.5, -74, 7, 0, TAU); c.fill();
  }
  torch(c, -104, -46, t); torch(c, -8, -46, t + 1.3);
  // Wachen
  const sal = st.hot ? 1 : 0;
  for (const [gx, dir, sd] of [[-120, 1, 1], [8, -1, 2]]) {
    hubTurtle(c, gx, 10, 0.8, { t, shell: '#3b5bdb', dir, hat: 'helmet', seed: sd, wave: sal, look: 0.5 });
    if (!sal) { const sx = gx + dir * 30; c.lineCap = 'round'; c.strokeStyle = '#3d2410'; c.lineWidth = 6; c.beginPath(); c.moveTo(sx, 8); c.lineTo(sx, -66); c.stroke(); c.strokeStyle = '#b5793e'; c.lineWidth = 3.5; c.stroke(); c.lineCap = 'butt'; poly2(c, [[sx - 6, -64], [sx, -82], [sx + 6, -64]], '#e9ecef', '#495057', 2); }
  }
}

// ---------- Erfolgs-Pavillon ----------
function hubPavilion(c, t, st) {
  hShadow(c, 20, 6, 120, 20, 0.28);
  oBox(c, -96, 6, 180, 16, 40, '#e6dccb');
  oBox(c, -44, 16, 76, 9, 12, '#d8cdb6');
  const col = (x, back) => {
    const cc = back ? '#d6d0c4' : '#fbf8f1';
    oBox(c, x - 4, -10, 24, 6, 10, '#e6dccb');
    const g = c.createLinearGradient(x, 0, x + 16, 0); g.addColorStop(0, mix(cc, HLT, 0.3)); g.addColorStop(0.4, cc); g.addColorStop(1, mix(cc, SHD, 0.25));
    c.fillStyle = g; c.strokeStyle = edgeC('#d8cdb6'); c.lineWidth = 2; c.fillRect(x, -124, 16, 114); c.strokeRect(x, -124, 16, 114);
    c.strokeStyle = 'rgba(120,110,140,0.3)'; c.lineWidth = 1; for (const fx of [5, 11]) { c.beginPath(); c.moveTo(x + fx, -120); c.lineTo(x + fx, -14); c.stroke(); }
    oBox(c, x - 4, -124, 24, 6, 10, '#e6dccb');
  };
  col(-62, true); col(42, true);
  // Sockel mit Pokal
  oBox(c, -20, -10, 40, 44, 16, '#c9bfae');
  const ty = -54, glow = st.hot ? 1 : 0.5;
  glowAt(c, 0, ty - 26, 60 + glow * 20, '255,215,90', 0.35 + glow * 0.25);
  c.fillStyle = '#d9a400'; c.strokeStyle = '#7a5200'; c.lineWidth = 2;
  c.fillRect(-12, ty - 6, 24, 6); c.strokeRect(-12, ty - 6, 24, 6);
  c.beginPath(); c.moveTo(-4, ty - 6); c.lineTo(-3, ty - 16); c.lineTo(3, ty - 16); c.lineTo(4, ty - 6); c.closePath(); c.fill(); c.stroke();
  const cg = c.createLinearGradient(-18, 0, 18, 0); cg.addColorStop(0, '#fff3bf'); cg.addColorStop(0.35, '#ffd43b'); cg.addColorStop(1, '#c78a00');
  c.fillStyle = cg; c.beginPath(); c.moveTo(-18, ty - 48); c.lineTo(18, ty - 48); c.quadraticCurveTo(18, ty - 18, 0, ty - 16); c.quadraticCurveTo(-18, ty - 18, -18, ty - 48); c.closePath(); c.fill(); c.stroke();
  c.lineWidth = 3; c.strokeStyle = '#c78a00'; c.beginPath(); c.arc(-19, ty - 38, 7, Math.PI * 0.5, Math.PI * 1.5); c.stroke(); c.beginPath(); c.arc(19, ty - 38, 7, -Math.PI * 0.5, Math.PI * 0.5); c.stroke();
  gloss(c, -9, ty - 38, 3, 7, 0.7);
  drawStar(c, 10, ty - 44, 4 + Math.sin(t * 3) * 2, '#fff', t * 2, 4, 0.3);
  // vordere Säulen
  col(-82, false); col(62, false);
  // Gebälk und Kuppel
  oBox(c, -94, -130, 184, 16, 40, '#f3ede0');
  c.fillStyle = '#c9a227'; for (let i = 0; i < 8; i++) { c.beginPath(); c.arc(-82 + i * 23, -122, 2.6, 0, TAU); c.fill(); }
  const dg = c.createRadialGradient(-30, -196, 6, -2, -160, 90); dg.addColorStop(0, '#fff3bf'); dg.addColorStop(0.5, '#ffcf3a'); dg.addColorStop(1, '#c78a00');
  c.fillStyle = dg; c.beginPath(); c.ellipse(4, -148, 84, 62, 0, Math.PI, 0); c.closePath(); c.fill(); c.strokeStyle = '#8a5a00'; c.lineWidth = 2.5; c.stroke();
  c.save(); c.beginPath(); c.ellipse(4, -148, 84, 62, 0, Math.PI, 0); c.closePath(); c.clip(); c.strokeStyle = 'rgba(138,90,0,0.5)'; c.lineWidth = 2;
  for (let i = -3; i <= 3; i++) { c.beginPath(); c.ellipse(4 + i * 24, -148, 10, 64, 0, Math.PI, 0); c.stroke(); } c.restore();
  gloss(c, -26, -186, 14, 6, 0.6);
  drawStar(c, 4, -216, 9, '#ffd43b', Math.sin(t) * 0.3, 5, 0.45, '#8a5a00');
}

// ---------- Brunnen: Muschelschale auf Felsen, zwei speiende Stein-Schildkröten ----------
function hubFountain(c, t, st) {
  const boost = st.boost || 0;
  const R = 150, RY = 40, H = 26, stone = '#e6dccb';
  hShadow(c, 14, 10, 172, 40, 0.3);
  // Beckenwand
  const sg = c.createLinearGradient(-R, 0, R, 0); sg.addColorStop(0, mix(stone, HLT, 0.35)); sg.addColorStop(0.45, stone); sg.addColorStop(1, mix(stone, SHD, 0.3));
  const wall = () => { c.beginPath(); c.ellipse(0, 0, R, RY, 0, 0, Math.PI); c.lineTo(-R, -H); c.ellipse(0, -H, R, RY, 0, Math.PI, 0, true); c.closePath(); };
  wall(); c.fillStyle = sg; c.fill();
  c.save(); wall(); c.clip();
  for (let i = 0; i < 15; i++) { const a = Math.PI * (i + 0.5) / 15, x = Math.cos(a) * R, y = Math.sin(a) * RY; c.strokeStyle = 'rgba(110,95,120,0.35)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - H); c.stroke(); }
  c.strokeStyle = 'rgba(110,95,120,0.3)'; c.beginPath(); c.ellipse(0, -H / 2, R, RY, 0, 0, Math.PI); c.stroke();
  c.fillStyle = 'rgba(105,190,90,0.55)'; for (const [mx, w] of [[-120, 16], [-40, 12], [70, 18]]) { c.beginPath(); c.ellipse(mx, Math.sqrt(1 - (mx / R) ** 2) * RY - 3, w, 4, 0, 0, TAU); c.fill(); }
  c.restore();
  wall(); c.strokeStyle = edgeC(stone); c.lineWidth = 2.5; c.stroke();
  // Rand oben
  c.fillStyle = topC(stone); c.beginPath(); c.ellipse(0, -H, R, RY, 0, 0, TAU); c.ellipse(0, -H + 2, R - 16, RY - 5, 0, 0, TAU, true); c.fill('evenodd');
  c.strokeStyle = 'rgba(110,95,120,0.35)'; c.lineWidth = 1.2;
  for (let i = 0; i < 22; i++) { const a = i * TAU / 22; c.beginPath(); c.moveTo(Math.cos(a) * (R - 16), -H + 2 + Math.sin(a) * (RY - 5)); c.lineTo(Math.cos(a) * R, -H + Math.sin(a) * RY); c.stroke(); }
  c.strokeStyle = edgeC(stone); c.lineWidth = 2.5; c.beginPath(); c.ellipse(0, -H, R, RY, 0, 0, TAU); c.stroke();
  // Wasser mit Mosaik, Lichtnetz, Seerosen, Fischen
  const wy = -H + 3, wr = R - 17, wry = RY - 6;
  c.save(); c.beginPath(); c.ellipse(0, wy, wr, wry, 0, 0, TAU); c.clip();
  const wg = c.createLinearGradient(0, wy - wry, 0, wy + wry); wg.addColorStop(0, '#5fd3ea'); wg.addColorStop(1, '#1597bd');
  c.fillStyle = wg; c.fillRect(-wr, wy - wry, wr * 2, wry * 2);
  c.globalAlpha = 0.35; c.strokeStyle = '#0d6f8f'; c.lineWidth = 2;
  for (let i = 0; i < 6; i++) { const a = i * TAU / 6; c.beginPath(); c.moveTo(Math.cos(a) * 26, wy + Math.sin(a) * 7); c.lineTo(Math.cos(a) * 80, wy + Math.sin(a) * 21); c.stroke(); }
  c.beginPath(); for (let i = 0; i <= 6; i++) { const a = i * TAU / 6; c.lineTo(Math.cos(a) * 26, wy + Math.sin(a) * 7); } c.stroke();
  c.globalAlpha = 1;
  c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 1.3;
  for (let i = 0; i < 9; i++) { c.beginPath(); for (let k = 0; k <= 12; k++) { const x = -wr + k * wr / 6, y = wy - wry + i * wry / 4 + Math.sin(t * 1.6 + k * 1.3 + i * 2) * 3; k ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
  for (let i = 0; i < 2; i++) { const a = t * (0.5 + i * 0.2) + i * 3, fx = Math.cos(a) * 95, fy = wy + Math.sin(a) * 22, dir = -Math.sin(a) > 0 ? 1 : -1; c.save(); c.translate(fx, fy); c.scale(dir, 1); c.fillStyle = ['#ff922b', '#ffd43b'][i]; c.globalAlpha = 0.85; c.beginPath(); c.ellipse(0, 0, 9, 3.5, 0, 0, TAU); c.fill(); c.beginPath(); c.moveTo(-7, 0); c.lineTo(-13, -4); c.lineTo(-13, 4); c.fill(); c.restore(); }
  c.restore();
  for (const [lx, ly, r] of [[-96, wy + 8, 13], [100, wy + 4, 11], [-30, wy + 24, 9]]) { c.fillStyle = '#5cbf4a'; c.strokeStyle = '#2f7a2a'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(lx, ly, r, r * 0.38, 0, 0.3, TAU - 0.1); c.lineTo(lx, ly); c.closePath(); c.fill(); c.stroke(); }
  hubFlower(c, -96, wy + 2, '#ff8fab', t, 0.9);
  // Felsen in der Mitte
  for (const [rx, ry, w, h, col] of [[-36, wy + 4, 38, 30, '#9aa3b0'], [34, wy + 6, 34, 26, '#a9b1bd'], [0, wy - 4, 44, 40, '#b8c0ca']]) {
    c.fillStyle = col; c.strokeStyle = edgeC(col); c.lineWidth = 2.2; c.beginPath(); c.ellipse(rx, ry, w, h, 0, Math.PI, 0); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = 'rgba(255,255,255,0.28)'; c.beginPath(); c.ellipse(rx - w * 0.35, ry - h * 0.6, w * 0.3, h * 0.18, -0.4, 0, TAU); c.fill();
    c.fillStyle = 'rgba(95,180,80,0.75)'; c.beginPath(); c.ellipse(rx + w * 0.2, ry - h * 0.78, w * 0.35, 4, 0.2, 0, TAU); c.fill();
  }
  // Säule: verjüngt, mit Goldringen und Blattkranz
  const cg = c.createLinearGradient(-14, 0, 14, 0); cg.addColorStop(0, '#fbf6ec'); cg.addColorStop(0.5, '#e9dfcc'); cg.addColorStop(1, '#bfb39c');
  c.fillStyle = cg; c.strokeStyle = edgeC(stone); c.lineWidth = 2.2; c.beginPath(); c.moveTo(-16, wy - 26); c.quadraticCurveTo(-8, wy - 76, -11, wy - 112); c.lineTo(11, wy - 112); c.quadraticCurveTo(8, wy - 76, 16, wy - 26); c.closePath(); c.fill(); c.stroke();
  for (const [ry, rw] of [[wy - 34, 17], [wy - 104, 12]]) { c.fillStyle = '#ffcf3a'; c.strokeStyle = '#8a5a00'; c.lineWidth = 1.6; roundRect(c, -rw, ry - 4, rw * 2, 8, 4); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,255,255,0.6)'; c.fillRect(-rw + 3, ry - 3, rw, 2); }
  for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i - 2) * 0.55; c.fillStyle = i % 2 ? '#5cbf4a' : '#4aa83c'; c.strokeStyle = '#2f7a2a'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(Math.cos(a) * 14, wy - 30 + Math.sin(a) * 4, 6, 14, a + Math.PI / 2, 0, TAU); c.fill(); c.stroke(); }
  const sy = wy - 118;
  // Wasserstrahlen, die aus der Muschel ins Becken fallen
  c.save(); c.lineCap = 'round';
  for (let i = 0; i < 11; i++) {
    const u = (i - 5) / 5, x0 = u * 64, y0 = sy + 6 + (1 - u * u) * 10, x1 = u * 92, y1 = wy - 8 + (1 - u * u) * 14;
    c.strokeStyle = 'rgba(190,240,255,0.55)'; c.lineWidth = 5; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x0 + u * 26, y0 + 8, x1, y1); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 1.6; c.setLineDash([7, 9]); c.lineDashOffset = -t * 40 - i * 5; c.stroke(); c.setLineDash([]);
    if (i % 2 === 0) { const q = (t * 1.3 + i * 0.29) % 1; c.strokeStyle = `rgba(255,255,255,${0.7 * (1 - q)})`; c.lineWidth = 1.3; c.beginPath(); c.ellipse(x1, y1, 3 + q * 9, 1 + q * 3, 0, 0, TAU); c.stroke(); }
  }
  c.restore();
  // Muschelschale mit gewelltem Rand
  const shell = '#ffd6c2', N = 9;
  const sg2 = c.createLinearGradient(0, sy - 6, 0, sy + 30); sg2.addColorStop(0, '#ffe8dc'); sg2.addColorStop(1, '#f0a98f');
  c.fillStyle = sg2; c.strokeStyle = '#b5614a'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-70, sy);
  for (let i = 0; i < N; i++) { const a0 = Math.PI - i * Math.PI / N, a1 = Math.PI - (i + 1) * Math.PI / N, am = (a0 + a1) / 2; c.quadraticCurveTo(Math.cos(am) * 82, sy + Math.sin(am) * 30, Math.cos(a1) * 70, sy + Math.sin(a1) * 22); }
  c.quadraticCurveTo(0, sy + 40, -70, sy); c.closePath(); c.fill(); c.stroke();
  c.save(); c.clip();
  for (let i = 1; i < N; i++) { const a = Math.PI - i * Math.PI / N; c.strokeStyle = 'rgba(181,97,74,0.45)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(Math.cos(a) * 70, sy + Math.sin(a) * 22); c.lineTo(0, sy + 34); c.stroke(); }
  c.restore();
  c.fillStyle = '#8ee3f5'; c.beginPath(); c.ellipse(0, sy - 1, 64, 12, 0, 0, TAU); c.fill(); c.strokeStyle = '#b5614a'; c.lineWidth = 2; c.stroke();
  c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 1.5; for (let i = 0; i < 2; i++) { const k = (t * 0.8 + i / 2) % 1; c.globalAlpha = 1 - k; c.beginPath(); c.ellipse(0, sy - 1, 10 + k * 50, 2 + k * 9, 0, 0, TAU); c.stroke(); } c.globalAlpha = 1;
  // Perle und Fontäne
  const jh = 34 + boost * 80 + Math.sin(t * 6) * 3;
  c.fillStyle = 'rgba(225,250,255,0.85)'; c.beginPath(); c.moveTo(-6, sy - 8); c.quadraticCurveTo(-3, sy - jh, 0, sy - jh - 6); c.quadraticCurveTo(3, sy - jh, 6, sy - 8); c.closePath(); c.fill();
  for (let i = 0; i < 10; i++) { const k = (t * 1.2 + i / 10) % 1, a = i * 2.4, px = Math.cos(a) * k * (40 + boost * 30), py = sy - jh - 4 + (-30 * k + 70 * k * k) * (1 + boost); c.fillStyle = `rgba(255,255,255,${0.9 - k * 0.6})`; c.beginPath(); c.arc(px, py, 2.6 - k, 0, TAU); c.fill(); }
  const pg = c.createRadialGradient(-4, sy - 16, 1, 0, sy - 12, 12); pg.addColorStop(0, '#ffffff'); pg.addColorStop(0.6, '#ffe3ef'); pg.addColorStop(1, '#d9a3c0');
  c.fillStyle = pg; c.beginPath(); c.arc(0, sy - 12, 10, 0, TAU); c.fill(); c.strokeStyle = '#a0607e'; c.lineWidth = 1.5; c.stroke();
  drawStar(c, 4, sy - 17, 2.5 + Math.sin(t * 3) * 1.2, '#fff', t, 4, 0.3);
  // speiende Stein-Schildkröten
  for (const dir of [-1, 1]) {
    const tx = dir * 66, ty = wy + 2;
    hubTurtle(c, tx, ty, 0.92, { t, shell: '#4fb39a', skin: '#86d1bb', dir, statue: true, seed: dir });
    const mx = tx + dir * 43 * 0.92, my = ty - 23 * 0.92, ex = dir * (wr - 14), ey = wy + 6, k = 1 + boost * 0.6;
    c.strokeStyle = 'rgba(200,242,255,0.8)'; c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(mx, my); c.quadraticCurveTo((mx + ex) / 2 + dir * 10, my - 26 * k, ex, ey); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineWidth = 1.6; c.stroke(); c.lineCap = 'butt';
    for (let i = 0; i < 3; i++) { const q = (t * 1.5 + i / 3) % 1; c.strokeStyle = `rgba(255,255,255,${0.8 * (1 - q)})`; c.lineWidth = 1.3; c.beginPath(); c.ellipse(ex, ey, 3 + q * 12, 1 + q * 3.5, 0, 0, TAU); c.stroke(); }
  }
  // Regenbogen
  if (st.rainbow > 0) {
    c.save(); c.globalAlpha = Math.min(1, st.rainbow) * 0.55;
    ['#ff6b6b', '#ffa94d', '#ffe066', '#8ce99a', '#74c0fc', '#b197fc'].forEach((col, i) => { c.strokeStyle = col; c.lineWidth = 6; c.beginPath(); c.ellipse(0, wy, 150 - i * 6, 150 - i * 6, 0, Math.PI, 0); c.stroke(); });
    c.restore();
  }
}

// ---------- Schiff: der Ort zum Spielen ----------
function hubShip(c, t, st) {
  const bil = 1 + (st.h || 0) * 0.5, hot = (st.h || 0) > 0.5;
  // Takelage hinten
  const rope = (a, b) => { c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); };
  c.strokeStyle = 'rgba(70,45,20,0.8)'; c.lineWidth = 1.5;
  rope([-10, -322], [-160, -108]); rope([-10, -322], [186, -90]); rope([80, -262], [186, -90]);
  for (let i = 0; i < 6; i++) { const k = i / 6; rope([-60 + k * 40, -64], [-10, -300 + k * 200]); }
  // Masten
  const mast = (x, top) => { c.fillStyle = '#7a4a1e'; c.strokeStyle = '#3d2410'; c.lineWidth = 2; c.fillRect(x - 4, top, 8, -62 - top); c.strokeRect(x - 4, top, 8, -62 - top); };
  mast(-10, -324); mast(80, -264);
  const yard = (x, y, w) => { c.fillStyle = '#6b4325'; c.fillRect(x - w / 2, y - 3, w, 6); };
  // Segel mit Wölbung
  const sail = (x, top, bot, w, emblem) => {
    const b = 14 * bil, hw = w / 2;
    yard(x, top, w + 12); yard(x, bot, w + 16);
    const g = c.createLinearGradient(x - hw, 0, x + hw, 0); g.addColorStop(0, '#fffaf0'); g.addColorStop(0.55, '#f6ead2'); g.addColorStop(1, '#d9c7a5');
    c.fillStyle = g; c.strokeStyle = '#8a7350'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(x - hw, top); c.lineTo(x + hw, top); c.quadraticCurveTo(x + hw + b, (top + bot) / 2, x + hw, bot); c.quadraticCurveTo(x, bot + b * 0.9, x - hw, bot); c.quadraticCurveTo(x - hw - b * 0.6, (top + bot) / 2, x - hw, top); c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = 'rgba(140,115,80,0.35)'; c.lineWidth = 1.2; for (let i = 1; i < 4; i++) { const xx = x - hw + i * w / 4; c.beginPath(); c.moveTo(xx, top + 2); c.quadraticCurveTo(xx + b * 0.5, (top + bot) / 2, xx, bot + b * 0.5 * (1 - Math.abs(i - 2) / 2)); c.stroke(); }
    if (emblem) {
      const ex = x + b * 0.3, ey = (top + bot) / 2 + 4, r = Math.min(w, bot - top) * 0.28;
      const pu = 1 + Math.sin(t * 4) * 0.05 + (st.h || 0) * 0.08;
      c.save(); c.translate(ex, ey); c.scale(pu, pu);
      glowAt(c, 0, 0, r * 2.2, '180,255,170', 0.35 + 0.15 * Math.sin(t * 4));
      c.fillStyle = '#1b5e20'; c.beginPath(); c.arc(0, 4, r + 6, 0, TAU); c.fill();
      const pg = c.createRadialGradient(-r * 0.3, -r * 0.4, 2, 0, 0, r + 6); pg.addColorStop(0, '#d3f9d8'); pg.addColorStop(0.45, '#51cf66'); pg.addColorStop(1, '#2b8a3e');
      c.fillStyle = '#ffd43b'; c.beginPath(); c.arc(0, 0, r + 6, 0, TAU); c.fill(); c.strokeStyle = '#8a5a00'; c.lineWidth = 2.5; c.stroke();
      c.fillStyle = pg; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.fill(); c.strokeStyle = '#1b5e20'; c.lineWidth = 2.5; c.stroke();
      c.fillStyle = '#fff'; c.strokeStyle = '#1b5e20'; c.lineWidth = 2; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-r * 0.32, -r * 0.48); c.lineTo(r * 0.55, 0); c.lineTo(-r * 0.32, r * 0.48); c.closePath(); c.fill(); c.stroke(); c.lineJoin = 'miter';
      c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); c.ellipse(-r * 0.35, -r * 0.55, r * 0.4, r * 0.18, -0.5, 0, TAU); c.fill();
      c.restore();
    }
  };
  sail(-10, -300, -192, 132, true); sail(-10, -182, -98, 166, false); sail(80, -244, -126, 104, false);
  // Klüver
  c.fillStyle = '#f6ead2'; c.strokeStyle = '#8a7350'; c.lineWidth = 2; c.beginPath(); c.moveTo(84, -256); c.quadraticCurveTo(150 + 10 * bil, -170, 182, -92); c.lineTo(96, -100); c.closePath(); c.fill(); c.stroke();
  // Krähennest und Flagge
  c.fillStyle = '#8a5527'; c.strokeStyle = '#3d2410'; c.lineWidth = 2; c.beginPath(); c.moveTo(-24, -296); c.lineTo(4, -296); c.lineTo(0, -280); c.lineTo(-20, -280); c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = '#3d2410'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-10, -324); c.lineTo(-10, -350); c.stroke();
  const fw = (hot ? 9 : 6);
  c.fillStyle = '#e03131'; c.strokeStyle = '#7a1c1c'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-10, -350);
  for (let i = 0; i <= 8; i++) c.lineTo(-10 - i * 6, -350 + Math.sin(t * fw + i * 0.8) * 2.5 * i / 8 + i * 0.6);
  for (let i = 8; i >= 0; i--) c.lineTo(-10 - i * 6, -336 + Math.sin(t * fw + i * 0.8) * 2.5 * i / 8 - i * 0.6);
  c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#fff'; c.beginPath(); c.arc(-28, -343 + Math.sin(t * fw + 3) * 1.2, 3.5, 0, TAU); c.fill();
  // Rumpf
  const hull = () => { c.beginPath(); c.moveTo(188, -92); c.quadraticCurveTo(172, -30, 120, -6); c.lineTo(-104, -6); c.quadraticCurveTo(-150, -14, -162, -64); c.lineTo(-162, -110); c.lineTo(-98, -110); c.lineTo(-98, -64); c.lineTo(150, -64); c.closePath(); };
  const hg = c.createLinearGradient(0, -110, 0, -6); hg.addColorStop(0, '#c98544'); hg.addColorStop(1, '#6b3a18');
  hull(); c.fillStyle = hg; c.fill();
  c.save(); hull(); c.clip();
  c.strokeStyle = 'rgba(60,30,10,0.4)'; c.lineWidth = 1.5;
  for (const y of [-50, -38, -26, -14]) { c.beginPath(); c.moveTo(-170, y); c.quadraticCurveTo(20, y + 6, 200, y - 14); c.stroke(); }
  c.fillStyle = '#ffcf3a'; c.beginPath(); c.moveTo(-170, -62); c.quadraticCurveTo(20, -56, 200, -72); c.lineTo(200, -66); c.quadraticCurveTo(20, -50, -170, -56); c.closePath(); c.fill();
  c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(-170, -64, 380, 10);
  c.restore();
  hull(); c.strokeStyle = '#3d2410'; c.lineWidth = 2.6; c.stroke();
  // Kanonenluken
  for (const x of [-56, 6, 68]) { c.fillStyle = '#ffcf3a'; roundRect(c, x - 11, -42, 22, 15, 4); c.fill(); c.fillStyle = '#2b1a0c'; roundRect(c, x - 8, -39, 16, 10, 3); c.fill(); c.fillStyle = '#495057'; c.beginPath(); c.arc(x, -34, 3.5, 0, TAU); c.fill(); }
  // Heckfenster
  for (const y of [-100, -82]) { c.fillStyle = '#ffe28a'; c.strokeStyle = '#3d2410'; c.lineWidth = 1.5; roundRect(c, -150, y, 14, 12, 3); c.fill(); c.stroke(); roundRect(c, -128, y, 14, 12, 3); c.fill(); c.stroke(); }
  glowAt(c, -132, -90, 30, '255,220,130', 0.35);
  // Reling mit Panzer-Schilden
  c.strokeStyle = '#5c3414'; c.lineWidth = 2; for (let x = -92; x <= 146; x += 17) { c.beginPath(); c.moveTo(x, -64); c.lineTo(x, -78); c.stroke(); }
  c.lineWidth = 3; c.beginPath(); c.moveTo(-98, -78); c.lineTo(150, -78); c.stroke();
  c.beginPath(); c.moveTo(-162, -110); c.lineTo(-162, -122); c.lineTo(-98, -122); c.lineTo(-98, -110); c.stroke();
  ['#2fbf4a', '#ffd43b', '#4dabf7', '#2fbf4a', '#ff922b', '#4dabf7'].forEach((col, i) => {
    const x = -72 + i * 40, y = -72;
    c.fillStyle = col; c.strokeStyle = edgeC(col); c.lineWidth = 2; c.beginPath(); c.arc(x, y, 11, 0, TAU); c.fill(); c.stroke();
    c.strokeStyle = mix(col, SHD, 0.4); c.lineWidth = 1.3; c.beginPath(); for (let k = 0; k < 6; k++) { const a = k * TAU / 6; c.lineTo(x + Math.cos(a) * 5, y + Math.sin(a) * 5); } c.closePath(); c.stroke();
    gloss(c, x - 4, y - 4, 3.5, 2, 0.6);
  });
  // Galionsfigur
  c.fillStyle = '#5cbf4a'; c.strokeStyle = '#2f7a2a'; c.lineWidth = 2; c.beginPath(); c.arc(194, -98, 13, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = '#fff'; c.beginPath(); c.ellipse(199, -101, 4, 4.6, 0, 0, TAU); c.fill(); c.fillStyle = '#1d1433'; c.beginPath(); c.arc(200.5, -100.5, 2.3, 0, TAU); c.fill();
  c.strokeStyle = '#2f7a2a'; c.lineWidth = 1.5; c.beginPath(); c.arc(199, -94, 4, 0.2, 1.5); c.stroke();
  c.fillStyle = '#ffcf3a'; c.beginPath(); c.moveTo(184, -108); c.lineTo(190, -118); c.lineTo(196, -110); c.lineTo(202, -118); c.lineTo(206, -106); c.closePath(); c.fill();
  // Anker
  if (!st.sailing) { c.strokeStyle = '#495057'; c.lineWidth = 2; c.beginPath(); c.moveTo(150, -62); c.lineTo(150, -24); c.stroke(); c.lineWidth = 3.5; c.beginPath(); c.arc(150, -22, 9, 0.1, Math.PI - 0.1); c.stroke(); c.beginPath(); c.moveTo(144, -30); c.lineTo(156, -30); c.stroke(); }
  // Laterne
  c.strokeStyle = '#3d3550'; c.lineWidth = 2; c.beginPath(); c.moveTo(-162, -122); c.lineTo(-162, -140); c.stroke();
  glowAt(c, -162, -146, 30, '255,220,130', 0.6);
  c.fillStyle = '#ffe9a0'; c.strokeStyle = '#3d3550'; c.lineWidth = 1.5; roundRect(c, -168, -154, 12, 14, 3); c.fill(); c.stroke();
  // Kapitän
  hubTurtle(c, -126, -110, 0.9, { t, shell: '#2fbf4a', dir: 1, hat: 'captain', wave: hot, seed: 9, look: 0.6 });
}

// ---------- Lichterkette ----------
function hubLights(c, pts, t, seed = 0) {
  for (let s = 0; s < pts.length - 1; s++) {
    const [x0, y0] = pts[s], [x1, y1] = pts[s + 1], sag = Math.hypot(x1 - x0, y1 - y0) * 0.12 + Math.sin(t * 0.8 + s) * 1.5;
    const at = k => [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k + Math.sin(k * Math.PI) * sag];
    c.strokeStyle = '#3d2a1a'; c.lineWidth = 1.6; c.beginPath();
    for (let i = 0; i <= 20; i++) { const [x, y] = at(i / 20); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
    const n = Math.max(3, Math.round(Math.hypot(x1 - x0, y1 - y0) / 26));
    for (let i = 1; i < n; i++) {
      const [x, y] = at(i / n), col = ['255,236,170', '255,170,120', '150,230,255', '255,150,200'][(i + s + seed) % 4];
      const tw = 0.65 + 0.35 * Math.sin(t * 2.4 + i * 1.7 + s * 3);
      glowAt(c, x, y + 5, 16, col, 0.45 * tw);
      c.fillStyle = `rgb(${col})`; c.beginPath(); c.ellipse(x, y + 5, 3.4, 4.4, 0, 0, TAU); c.fill();
      c.fillStyle = '#3d2a1a'; c.fillRect(x - 2, y, 4, 2.5);
    }
  }
}

// ---------- Innenräume ----------
function hubInside(c, id, W, H, t) {
  const portrait = H > W, s = portrait ? Math.max(W / 820, H / 1100) : Math.max(W / 1280, H / 720);
  const fx = portrait && id === 'acad' ? 420 : 640, ox = W / 2 - fx * s, oy = portrait ? H - 770 * s : (H - 720 * s) / 2;
  c.save(); c.translate(ox, oy); c.scale(s, s);
  if (id === 'acad') {
    // Wand aus Holzbrettern
    const wg = c.createLinearGradient(0, 0, 0, 520); wg.addColorStop(0, '#a8692f'); wg.addColorStop(1, '#c98b4b');
    c.fillStyle = '#a8692f'; c.fillRect(-400, -1600, 2100, 1600); c.fillStyle = wg; c.fillRect(-400, 0, 2100, 540);
    for (let x = -400; x < 1700; x += 46) { c.fillStyle = rnd(x) < 0.5 ? 'rgba(90,45,10,0.12)' : 'rgba(255,220,170,0.07)'; c.fillRect(x, -1600, 44, 2120); c.fillStyle = 'rgba(70,35,10,0.35)'; c.fillRect(x + 44, -1600, 2, 2120); }
    c.fillStyle = '#7a4a1e'; c.fillRect(-400, -260, 2100, 18);
    c.fillStyle = '#7a4a1e'; c.fillRect(-400, 96, 2100, 18); c.fillRect(-400, 452, 2100, 16);
    c.fillStyle = '#8a5527'; c.fillRect(-400, 468, 2100, 56);
    // Boden
    c.fillStyle = '#8a5527'; c.fillRect(-400, 520, 2100, 700);
    c.strokeStyle = 'rgba(50,25,5,0.4)'; c.lineWidth = 2;
    for (let i = -14; i <= 30; i++) { c.beginPath(); c.moveTo(640 + (i - 8) * 22, 520); c.lineTo(640 + (i - 8) * 90, 760); c.stroke(); }
    for (const y of [560, 615, 690]) { c.beginPath(); c.moveTo(-400, y); c.lineTo(1700, y); c.stroke(); }
    // Teppich
    c.fillStyle = '#b8323a'; c.beginPath(); c.ellipse(640, 640, 380, 74, 0, 0, TAU); c.fill();
    c.strokeStyle = '#ffcf3a'; c.lineWidth = 6; c.beginPath(); c.ellipse(640, 640, 350, 62, 0, 0, TAU); c.stroke();
    c.lineWidth = 2; c.beginPath(); c.ellipse(640, 640, 330, 54, 0, 0, TAU); c.stroke();
    // Rundes Fenster mit Lichtstrahl
    c.fillStyle = '#5c3414'; c.beginPath(); c.arc(900, 230, 92, 0, TAU); c.fill();
    const sky = c.createLinearGradient(0, 150, 0, 310); sky.addColorStop(0, '#74d0ff'); sky.addColorStop(1, '#d6f3ff');
    c.fillStyle = sky; c.beginPath(); c.arc(900, 230, 78, 0, TAU); c.fill();
    c.fillStyle = '#fff'; c.beginPath(); c.arc(870, 210, 18, 0, TAU); c.arc(895, 204, 22, 0, TAU); c.arc(920, 212, 16, 0, TAU); c.fill();
    c.strokeStyle = '#5c3414'; c.lineWidth = 8; c.beginPath(); c.moveTo(822, 230); c.lineTo(978, 230); c.moveTo(900, 152); c.lineTo(900, 308); c.stroke();
    c.save(); c.globalCompositeOperation = 'lighter';
    const lg = c.createLinearGradient(900, 230, 640, 700); lg.addColorStop(0, 'rgba(255,240,190,0.28)'); lg.addColorStop(1, 'rgba(255,240,190,0)');
    c.fillStyle = lg; c.beginPath(); c.moveTo(840, 180); c.lineTo(960, 280); c.lineTo(780, 720); c.lineTo(420, 720); c.closePath(); c.fill();
    for (let i = 0; i < 18; i++) { const k = (t * 0.05 + rnd(i)) % 1, x = 860 - k * 300 + Math.sin(t + i) * 12 + rnd(i + 3) * 80, y = 240 + k * 420; c.fillStyle = `rgba(255,250,220,${0.5 * Math.sin(k * Math.PI)})`; c.beginPath(); c.arc(x, y, 1.8, 0, TAU); c.fill(); }
    c.restore();
    // Tafel
    c.fillStyle = '#7a4a1e'; roundRect(c, 282, 150, 436, 262, 10); c.fill();
    const bg = c.createLinearGradient(0, 166, 0, 396); bg.addColorStop(0, '#2f5d46'); bg.addColorStop(1, '#244a38');
    c.fillStyle = bg; c.fillRect(298, 166, 404, 230);
    c.strokeStyle = 'rgba(255,255,255,0.85)'; c.fillStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 3; c.lineCap = 'round';
    c.beginPath(); for (let i = 0; i <= 6; i++) { const a = i * TAU / 6 + Math.PI / 6; c.lineTo(390 + Math.cos(a) * 46, 250 + Math.sin(a) * 40); } c.stroke();
    c.beginPath(); for (let i = 0; i <= 6; i++) { const a = i * TAU / 6 + Math.PI / 6; c.lineTo(390 + Math.cos(a) * 18, 250 + Math.sin(a) * 16); } c.stroke();
    c.beginPath(); c.moveTo(450, 250); c.lineTo(520, 220); c.moveTo(450, 260); c.lineTo(520, 260); c.moveTo(450, 270); c.lineTo(520, 300); c.stroke();
    c.font = 'italic bold 22px "Trebuchet MS",sans-serif'; c.textAlign = 'left';
    c.fillText('Pfad 1', 532, 228); c.fillText('Pfad 2', 532, 268); c.fillText('Pfad 3', 532, 308);
    c.font = 'italic bold 20px "Trebuchet MS",sans-serif'; c.fillText('Panzer + Übung = ★', 330, 360);
    c.lineCap = 'butt';
    c.fillStyle = '#e9e3d6'; c.fillRect(310, 398, 380, 8); c.fillStyle = '#fff'; c.fillRect(600, 392, 20, 6);
    // Regale
    const shelf = x => {
      c.fillStyle = '#6b3d14'; c.fillRect(x, 120, 200, 400); c.fillStyle = '#4a2a0c'; c.fillRect(x + 10, 130, 180, 380);
      for (let r = 0; r < 4; r++) {
        const y = 210 + r * 96; c.fillStyle = '#8a5527'; c.fillRect(x + 4, y, 192, 10);
        let bx = x + 14; let i = 0;
        while (bx < x + 180) { const w = 12 + rnd(x + r * 13 + i) * 10, h = 50 + rnd(x + r * 7 + i * 3) * 30, col = ['#e5484d', '#3b82f6', '#40c057', '#fab005', '#9775fa', '#ff922b', '#15aabf'][(i + r) % 7];
          if (rnd(x + i + r) < 0.12) { c.fillStyle = 'rgba(120,255,200,0.8)'; c.beginPath(); c.arc(bx + 8, y - 12, 9, 0, TAU); c.fill(); glowAt(c, bx + 8, y - 12, 22, '120,255,200', 0.35 + 0.15 * Math.sin(t * 2 + i)); bx += 22; i++; continue; }
          c.fillStyle = col; c.fillRect(bx, y - h, w, h); c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(bx + 2, y - h + 6, w - 4, 3); bx += w + 2; i++; }
      }
    };
    shelf(30); shelf(1050);
    // Globus
    c.fillStyle = '#6b3d14'; c.fillRect(1140, 100, 8, 22); c.fillStyle = '#4dabf7'; c.beginPath(); c.arc(1144, 84, 24, 0, TAU); c.fill(); c.fillStyle = '#69db7c'; c.beginPath(); c.ellipse(1136 + Math.sin(t * 0.5) * 6, 80, 10, 7, 0.5, 0, TAU); c.fill();
    // Hängelampe
    c.strokeStyle = '#3d3550'; c.lineWidth = 3; c.beginPath(); c.moveTo(640, -1600); c.lineTo(640, 62); c.stroke();
    glowAt(c, 640, 86, 140, '255,215,140', 0.4);
    c.fillStyle = '#c9a227'; c.strokeStyle = '#7a5200'; c.lineWidth = 2; c.beginPath(); c.moveTo(610, 92); c.quadraticCurveTo(640, 50, 670, 92); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = '#fff3bf'; c.beginPath(); c.arc(640, 96, 9, 0, TAU); c.fill();
    // Pult mit Kerze und Buch
    c.fillStyle = '#7a4a1e'; c.fillRect(760, 520, 260, 22); c.fillStyle = '#5c3414'; c.fillRect(772, 542, 18, 90); c.fillRect(990, 542, 18, 90);
    c.fillStyle = '#fff8e7'; c.beginPath(); c.moveTo(800, 520); c.quadraticCurveTo(850, 500, 890, 516); c.quadraticCurveTo(930, 500, 980, 520); c.closePath(); c.fill(); c.strokeStyle = '#8a7350'; c.lineWidth = 1.5; c.stroke();
    c.fillStyle = '#fff'; c.fillRect(940, 470, 12, 46); const f = Math.sin(t * 11) * 2;
    glowAt(c, 946, 462, 50, '255,200,110', 0.5);
    c.fillStyle = '#ffa94d'; c.beginPath(); c.moveTo(940, 470); c.quadraticCurveTo(944 + f, 448, 946, 444); c.quadraticCurveTo(950 + f, 456, 952, 470); c.closePath(); c.fill();
    // Lehrer und Schüler
    hubTurtle(c, 230, 660, 3.1, { t, shell: '#7048e8', hat: 'wizard', dir: 1, wave: Math.sin(t * 0.5) > 0.6, seed: 2, look: 0.3 });
    for (let i = 0; i < 6; i++) { const q = t * 1.5 + i; drawStar(c, 300 + Math.cos(q) * 70, 470 + Math.sin(q * 1.3) * 40, 4, '#ffe066', q, 5, 0.45); }
    hubTurtle(c, 540, 690, 1.9, { t, shell: '#2fbf4a', hat: 'bandana', dir: -1, seed: 4, look: -0.2 });
    hubTurtle(c, 660, 660, 1.6, { t, shell: '#3fc6ff', hat: 'beanie', dir: -1, seed: 6 });
  } else if (id === 'trophy') {
    const wg = c.createLinearGradient(0, -200, 0, 520); wg.addColorStop(0, '#e9dfc9'); wg.addColorStop(1, '#f8f2e4');
    c.fillStyle = '#e9dfc9'; c.fillRect(-400, -1600, 2100, 1400); c.fillStyle = wg; c.fillRect(-400, -200, 2100, 740);
    // Bogenfenster
    for (const x of [200, 640, 1080]) {
      c.fillStyle = '#d6cbb5'; c.beginPath(); c.moveTo(x - 80, 430); c.lineTo(x - 80, 140); c.arc(x, 140, 80, Math.PI, 0); c.lineTo(x + 80, 430); c.closePath(); c.fill();
      const sk = c.createLinearGradient(0, 60, 0, 420); sk.addColorStop(0, '#74d0ff'); sk.addColorStop(1, '#dff6ff');
      c.fillStyle = sk; c.beginPath(); c.moveTo(x - 66, 420); c.lineTo(x - 66, 140); c.arc(x, 140, 66, Math.PI, 0); c.lineTo(x + 66, 420); c.closePath(); c.fill();
      c.strokeStyle = '#c9a227'; c.lineWidth = 5; c.beginPath(); c.moveTo(x, 74); c.lineTo(x, 420); c.moveTo(x - 66, 240); c.lineTo(x + 66, 240); c.stroke();
      c.save(); c.globalCompositeOperation = 'lighter'; const lg = c.createLinearGradient(x, 200, x - 120, 720); lg.addColorStop(0, 'rgba(255,245,200,0.25)'); lg.addColorStop(1, 'rgba(255,245,200,0)'); c.fillStyle = lg; c.beginPath(); c.moveTo(x - 60, 200); c.lineTo(x + 60, 200); c.lineTo(x - 40, 720); c.lineTo(x - 220, 720); c.closePath(); c.fill(); c.restore();
    }
    // Säulen
    for (const x of [420, 860]) { const g = c.createLinearGradient(x - 30, 0, x + 30, 0); g.addColorStop(0, '#fffdf6'); g.addColorStop(1, '#cfc3aa'); c.fillStyle = g; c.fillRect(x - 30, 40, 60, 480); c.fillStyle = '#e6dccb'; c.fillRect(x - 40, 30, 80, 20); c.fillRect(x - 40, 505, 80, 20); }
    // Banner
    ['#2f9e44', '#1c7ed6', '#e03131', '#f08c00'].forEach((col, i) => { const x = 330 + i * 210, sw = Math.sin(t + i) * 3; c.fillStyle = col; c.beginPath(); c.moveTo(x - 30, -10); c.lineTo(x + 30, -10); c.lineTo(x + 30 + sw, 120); c.lineTo(x + sw, 100); c.lineTo(x - 30 + sw, 120); c.closePath(); c.fill(); c.fillStyle = '#ffd43b'; c.beginPath(); c.arc(x + sw * 0.5, 40, 12, 0, TAU); c.fill(); });
    // polierter Marmorboden mit Fluchtlinien
    const fg = c.createLinearGradient(0, 520, 0, 760); fg.addColorStop(0, '#d9cfba'); fg.addColorStop(1, '#f6efe0');
    c.fillStyle = fg; c.fillRect(-400, 520, 2100, 700);
    c.strokeStyle = 'rgba(150,135,105,0.35)'; c.lineWidth = 2;
    for (let i = -16; i <= 16; i++) { c.beginPath(); c.moveTo(640 + i * 50, 520); c.lineTo(640 + i * 210, 760); c.stroke(); }
    for (let r = 1; r < 8; r++) { const y = 520 + r * r * 4.2; c.beginPath(); c.moveTo(-400, y); c.lineTo(1700, y); c.stroke(); }
    c.fillStyle = 'rgba(255,255,255,0.25)'; for (const x of [200, 640, 1080]) { c.beginPath(); c.ellipse(x - 40, 600, 70, 20, 0, 0, TAU); c.fill(); }
    // roter Teppich
    c.fillStyle = '#b8323a'; c.beginPath(); c.moveTo(580, 520); c.lineTo(700, 520); c.lineTo(820, 760); c.lineTo(460, 760); c.closePath(); c.fill();
    c.strokeStyle = '#ffcf3a'; c.lineWidth = 4; c.beginPath(); c.moveTo(592, 520); c.lineTo(478, 760); c.moveTo(688, 520); c.lineTo(802, 760); c.stroke();
    // goldene Statue
    c.fillStyle = '#d8cdb6'; c.fillRect(580, 430, 120, 90); c.fillStyle = '#e6dccb'; c.fillRect(570, 420, 140, 16);
    glowAt(c, 640, 360, 130, '255,215,90', 0.45);
    hubTurtle(c, 640, 420, 2.2, { t: 0, shell: '#ffcf3a', skin: '#f2c94c', dir: 1, statue: true, hat: 'crown', seed: 1 });
    // Pokale auf Sockeln
    const got = Object.keys(Profile.d.ach || {}).length, all = typeof ACHIEVEMENTS !== 'undefined' ? ACHIEVEMENTS.length : 12;
    const slots = [[120, 600], [260, 570], [1020, 570], [1160, 600], [190, 680], [1090, 680]];
    slots.forEach(([x, y], i) => {
      const on = i < got;
      c.fillStyle = '#e6dccb'; c.fillRect(x - 30, y - 50, 60, 56); c.fillStyle = '#f3ede0'; c.fillRect(x - 36, y - 58, 72, 12);
      const col = on ? ['#ffd43b', '#e9ecef', '#e8a15c'][i % 3] : '#b9b0a0';
      if (on) glowAt(c, x, y - 90, 50, '255,220,120', 0.3);
      c.fillStyle = col; c.strokeStyle = edgeC(col); c.lineWidth = 2;
      c.beginPath(); c.moveTo(x - 22, y - 120); c.lineTo(x + 22, y - 120); c.quadraticCurveTo(x + 22, y - 84, x, y - 82); c.quadraticCurveTo(x - 22, y - 84, x - 22, y - 120); c.closePath(); c.fill(); c.stroke();
      c.fillRect(x - 4, y - 82, 8, 14); c.fillRect(x - 14, y - 68, 28, 8);
      if (on) drawStar(c, x + 10, y - 112, 3 + Math.sin(t * 3 + i) * 1.5, '#fff', t, 4, 0.3);
      else { c.fillStyle = '#7a705f'; c.font = 'bold 20px sans-serif'; c.textAlign = 'center'; c.fillText('?', x, y - 94); }
    });
    hubTurtle(c, 330, 690, 2.6, { t, shell: '#f08c00', hat: 'crown', dir: 1, seed: 3 });
  }
  c.restore();
  // Vignette
  const vg = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75);
  vg.addColorStop(0, 'rgba(29,20,51,0)'); vg.addColorStop(1, 'rgba(29,20,51,0.45)'); c.fillStyle = vg; c.fillRect(0, 0, W, H);
}

// ---------- Schatzkiste ----------
function hubChest(c, t, st, glow) {
  // klar gebaute Truhe: Korpus schräg von vorn, gewölbter Deckel mit Scharnier hinten
  const o = Math.max(st.open || 0, glow ? Math.pow(Math.max(0, Math.sin(t * 2.2)), 8) * 0.16 : 0);
  if (glow) glowAt(c, 6, -40, 110, '255,214,90', 0.32 + Math.sin(t * 3) * 0.08);
  hShadow(c, 10, 4, 70, 14, 0.32);
  const wood = '#b8742f', ink = '#5c3414', band = '#ffcf3a', bInk = '#8a5a00', D = [16, -10];
  // Seitenfläche
  poly2(c, [[46, 0], [46 + D[0], D[1]], [46 + D[0], -44 + D[1]], [46, -44]], rightC(wood), ink, 2.5);
  for (const yy of [-10, -32]) { c.fillStyle = band; c.strokeStyle = bInk; c.lineWidth = 1.5; poly2(c, [[46, yy], [62, yy - 10], [62, yy - 16], [46, yy - 6]], band, bInk, 1.5); }
  // Vorderseite
  const fg = c.createLinearGradient(0, -44, 0, 0); fg.addColorStop(0, mix(wood, HLT, 0.18)); fg.addColorStop(1, mix(wood, SHD, 0.12));
  c.fillStyle = fg; c.strokeStyle = ink; c.lineWidth = 2.5; c.beginPath(); c.rect(-46, -44, 92, 44); c.fill(); c.stroke();
  c.strokeStyle = 'rgba(92,52,20,0.45)'; c.lineWidth = 1.5; for (const yy of [-29, -15]) { c.beginPath(); c.moveTo(-44, yy); c.lineTo(44, yy); c.stroke(); }
  for (const bx of [-38, 26]) { c.fillStyle = band; c.strokeStyle = bInk; c.lineWidth = 1.5; c.fillRect(bx, -44, 12, 44); c.strokeRect(bx, -44, 12, 44); c.fillStyle = '#fff3bf'; c.fillRect(bx + 2, -42, 3, 40); for (const ry of [-36, -8]) { c.fillStyle = bInk; c.beginPath(); c.arc(bx + 6, ry, 1.6, 0, TAU); c.fill(); } }
  // aufgeklappter Deckel steht hinter der Öffnung
  if (o >= 0.35) {
    const h = 40 * Math.min(1, (o - 0.35) / 0.4 + 0.3);
    c.beginPath(); c.moveTo(-30, -54); c.lineTo(62, -54); c.lineTo(62, -54 - h * 0.6); c.bezierCurveTo(62, -54 - h * 1.25, -30, -54 - h * 1.25, -30, -54 - h * 0.6); c.closePath();
    const ug = c.createLinearGradient(0, -54 - h, 0, -54); ug.addColorStop(0, '#8a5527'); ug.addColorStop(1, '#5c3414');
    c.fillStyle = ug; c.fill(); c.strokeStyle = ink; c.lineWidth = 2.5; c.stroke();
    for (const bx of [-22, 44]) { c.fillStyle = band; c.strokeStyle = bInk; c.lineWidth = 1.5; c.fillRect(bx, -54 - h * 0.95, 10, h * 0.95); c.strokeRect(bx, -54 - h * 0.95, 10, h * 0.95); }
  }
  // Inneres mit Gold, wenn offen
  if (o > 0.05) {
    poly2(c, [[-46, -44], [46, -44], [62, -54], [-30, -54]], '#3d2410', ink, 2);
    c.save(); c.globalAlpha = Math.min(1, o * 2);
    glowAt(c, 8, -58, 48, '255,230,120', 0.32 * o);
    for (let i = 0; i < 9; i++) { const x = -34 + (i % 5) * 18 + (i > 4 ? 9 : 0), y = -48 - (i > 4 ? 6 : 0) - Math.sin(i * 1.7) * 2; c.fillStyle = i % 2 ? '#ffe066' : '#ffd43b'; c.strokeStyle = bInk; c.lineWidth = 1.2; c.beginPath(); c.ellipse(x, y, 8, 3.6, 0, 0, TAU); c.fill(); c.stroke(); }
    c.restore();
  }
  // Deckel: zu (leicht angehoben beim Wackeln) oder aufgeklappt hinten stehend
  const dome = (dx, dy) => { c.beginPath(); c.moveTo(-46 + dx, -44 + dy); c.bezierCurveTo(-46 + dx, -76 + dy, 46 + dx, -76 + dy, 46 + dx, -44 + dy); c.closePath(); };
  if (o < 0.35) {
    const lift = o * 16;
    c.save(); c.translate(0, -lift); c.translate(54, -50); c.rotate(-o * 0.25); c.translate(-54, 50);
    dome(D[0], D[1]); c.fillStyle = rightC(wood); c.fill(); c.strokeStyle = ink; c.lineWidth = 2.5; c.stroke();
    c.fillStyle = rightC(wood); c.beginPath(); c.moveTo(46, -44); c.lineTo(62, -54); c.lineTo(52, -70); c.lineTo(28, -66); c.closePath(); c.fill();
    const lg = c.createLinearGradient(0, -70, 0, -44); lg.addColorStop(0, mix(wood, HLT, 0.35)); lg.addColorStop(1, wood);
    dome(0, 0); c.fillStyle = lg; c.fill();
    c.save(); dome(0, 0); c.clip();
    for (const bx of [-38, 26]) { c.fillStyle = band; c.fillRect(bx, -80, 12, 40); c.strokeStyle = bInk; c.lineWidth = 1.5; c.strokeRect(bx, -80, 12, 40); }
    c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.ellipse(-14, -62, 22, 4, -0.15, 0, TAU); c.fill();
    c.restore(); dome(0, 0); c.strokeStyle = ink; c.lineWidth = 2.5; c.stroke();
    c.restore();
  }
  // Schloss
  if (o < 0.5) { c.globalAlpha = 1 - o * 2; c.fillStyle = band; c.strokeStyle = bInk; c.lineWidth = 2; roundRect(c, -9, -52, 18, 20, 4); c.fill(); c.stroke(); c.fillStyle = '#3d2410'; c.beginPath(); c.arc(0, -44, 2.6, 0, TAU); c.fill(); c.fillRect(-1.2, -44, 2.4, 6); c.globalAlpha = 1; }
  if (glow) for (let i = 0; i < 3; i++) { const q = t * 1.6 + i * 2.1; drawStar(c, Math.cos(q) * 48 + 8, -84 + Math.sin(q * 1.3) * 12, 4.5, '#fff3bf', q, 4, 0.35); }
}

// ---------- Szene ----------
const Hub = {
  view: { s: 1, ox: 0, oy: 0, dpr: 1 }, hover: null, last: 0, busy: false,
  par: { x: 0, y: 0, tx: 0, ty: 0 }, fx: [], agents: [], bs: {}, fishT: 3, ground: null, groundKey: '',
  butterflies: [0, 1, 2, 3].map(i => ({ x: 300 + i * 220, y: 380 + (i % 2) * 60, ph: i * 1.7, col: ['#ff8fab', '#ffd43b', '#74c0fc', '#b197fc'][i] })),
  motes: Array.from({ length: 12 }, (_, i) => ({ x: rnd(i) * HW, y: rnd(i + 40) * 520, s: 1 + rnd(i + 80) * 2, v: 6 + rnd(i + 9) * 10 })),
  gulls: [0, 1, 2].map(i => ({ x: i * 500, y: 90 + i * 35, v: 26 + i * 7, ph: i * 2 })),
  F: { x: 640, y: 478, rx: 158, ry: 46 },
  layout() {
    return this.view.portrait
      ? { acad: [470, 640, 0.56], city: [820, 640, 0.55], trophy: [500, 404, 0.4], chest: [808, 436, 0.48], fountain: [640, 476, 0.92], ship: [648, 836, 0.6] }
      : { acad: [262, 480, 1], city: [1015, 480, 1], trophy: [438, 410, 0.7], chest: [452, 622, 0.9], fountain: [640, 476, 1], ship: [650, 738, 0.74] };
  },
  defs() {
    return {
      acad: { w: 300, h: 270, cx: 10, door: [-6, 22], tip: 'Akademie', focus: [-6, -70], zoom: 3.4, inside: 'acad', modal: 'acad-modal', go: () => Academy.open() },
      city: { w: 340, h: 330, cx: 20, door: [-56, 16], tip: 'Stadt', focus: [-56, -60], zoom: 3, inside: 'fade', go: () => City.open() },
      trophy: { w: 210, h: 240, cx: 0, door: [0, 26], tip: 'Erfolge', focus: [0, -80], zoom: 3.6, inside: 'trophy', modal: 'ach-modal', go: () => UI.showAchievements() },
      chest: { w: 140, h: 110, cx: 0, door: [0, 22], tip: 'Tägliche Belohnung', focus: [0, -40], zoom: 1.7, modal: 'daily-modal', go: () => UI.openDaily() },
      fountain: { w: 300, h: 300, cx: 0, tip: 'Brunnen', splash: true },
      ship: { w: 400, h: 350, cx: 20, tip: 'Spielen', sail: true, go: () => UI.showMaps() },
    };
  },
  spots() {
    const Lo = this.layout(), D = this.defs();
    return Object.keys(D).map(id => { const [x, y, s] = Lo[id], d = D[id]; return { id, x: x + d.cx * s, y, w: d.w * s, h: d.h * s, go: d.go }; });
  },
  fit() {
    const cv = $('title-bg'), w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    const portrait = h > w;
    const s = Math.max(w / HW, (h / HH) * (portrait ? 0.62 : 1));
    this.view = { s, ox: (w - HW * s) / 2, oy: h - HH * s - (portrait ? h * 0.12 : 0), dpr, w, h, portrait };
    // sichtbarer Bereich in Szenen-Koordinaten (für Laufziele)
    this.vis = { x0: -this.view.ox / s + 30, x1: (w - this.view.ox) / s - 30, y1: (h - this.view.oy - (portrait ? 120 : 110)) / s };
  },
  toScene(e) { const r = $('title-bg').getBoundingClientRect(), V = this.view; return [(e.clientX - r.left - V.ox) / V.s, (e.clientY - r.top - V.oy) / V.s]; },
  hit(x, y) { let best = null; for (const s of this.spots()) if (Math.abs(x - s.x) < s.w / 2 && y < s.y + 30 && y > s.y - s.h && (!best || s.y > best.y)) best = s; return best; },
  tscale(y) { return Math.max(0.6, Math.min(1.45, 0.78 + (y - 430) / 200 * 0.5)) * (this.view.portrait ? 0.8 : 1); },
  hitTurtle(x, y) {
    let best = null;
    for (const a of this.agents) {
      if (a.alpha < 0.5) continue;
      const s = this.tscale(a.y);
      if (Math.hypot(x - a.x - 4 * s * a.dir, y - (a.y - 22 * s - a.jump * s)) < 34 * s && (!best || a.y > best.y)) best = a;
    }
    return best;
  },
  // ---------- Schildkröten-Verhalten ----------
  makeAgents() {
    const keys = ['dart', 'wizard', 'farm', 'ice', 'boomer'].filter(k => TOWERS[k]);
    this.agents = keys.map((k, i) => {
      const V = this.vis || { x0: 0, x1: HW, y1: 600 }, fx = V.x0 + 60 + (V.x1 - V.x0 - 120) * (i + 0.5) / keys.length;
      let p = [fx + (i % 2 ? 18 : -18), Math.min(V.y1 - 10, 548 + ((i * 37) % 3) * 24)];
      if (this.inF(p[0], p[1], 1.15) || (Math.abs(p[0] - 650) < 210 && p[1] > 556)) p = [fx, 540 - (i % 2) * 10];
      if (this.inF(p[0], p[1], 1.15)) p = this.randPoint(i);
      return { k, shell: TOWERS[k].shell, hat: HATS[k], x: p[0], y: p[1], dir: i % 2 ? -1 : 1, st: 'idle', timer: 0.5 + i * 0.6, phase: 0, path: [], alpha: 1, jump: 0, vj: 0, squash: 0, blinkT: rr(1, 4), blink: 0, wave: 0, look: 0, bubble: null, seed: i * 1.7, act: null, goal: null };
    });
  },
  randPoint(i) {
    const V = this.vis || { x0: 0, x1: HW, y1: 600 };
    for (let n = 0; n < 30; n++) {
      const a = (i !== undefined ? rnd(i * 7 + n) : Math.random()) * TAU, r = Math.sqrt(i !== undefined ? rnd(i * 3 + n + 1) : Math.random());
      const x = 640 + Math.cos(a) * 470 * r, y = 545 + Math.sin(a) * 70 * r;
      if (x < V.x0 + 20 || x > V.x1 - 20 || y > V.y1) continue;
      if (this.inF(x, y, 1.15)) continue;
      if (Math.abs(x - 650) < 210 && y > 556) continue;
      { const [cx0, cy0] = this.layout().chest; if (Math.hypot((x - cx0) / 80, (y - cy0) / 34) < 1) continue; }
      return [x, y];
    }
    return [640, 560];
  },
  inF(x, y, k = 1) { const F = this.F; return ((x - F.x) / (F.rx * k)) ** 2 + ((y - F.y) / (F.ry * k)) ** 2 < 1; },
  route(a, tx, ty) {
    let cross = false;
    for (let i = 1; i < 12; i++) { const k = i / 12; if (this.inF(a.x + (tx - a.x) * k, a.y + (ty - a.y) * k, 1.05)) { cross = true; break; } }
    a.path = [];
    if (cross) { const side = (a.x + tx) / 2 < 640 ? -1 : 1; a.path.push([640 + side * (this.F.rx + 30 + rr(0, 40)), Math.min(this.vis ? this.vis.y1 : 600, this.F.y + this.F.ry + 22 + rr(0, 36))]); }
    a.path.push([tx, ty]); a.st = 'walk';
  },
  pickGoal(a) {
    const Lo = this.layout(), D = this.defs(), r = Math.random();
    let tx, ty, act;
    if (r < 0.34) {
      const id = ['acad', 'city', 'trophy'][Math.floor(Math.random() * 3)], [bx, by, s] = Lo[id];
      tx = bx + D[id].door[0] * s; ty = by + D[id].door[1] * s; act = { kind: 'enter', id };
    } else if (r < 0.46) {
      const [bx, by, s] = Lo.chest; tx = bx + rr(-40, 40) * s; ty = by + 30 * s; act = { kind: 'chest' };
    } else if (r < 0.68) {
      const ang = rr(0.35, Math.PI - 0.35); tx = this.F.x + Math.cos(ang) * (this.F.rx + 14); ty = this.F.y + Math.sin(ang) * (this.F.ry + 10); act = { kind: 'fountain' };
    } else {
      [tx, ty] = this.randPoint(); act = { kind: ['wave', 'dance', 'look', 'idle'][Math.floor(Math.random() * 4)] };
    }
    if (this.vis && (tx < this.vis.x0 || tx > this.vis.x1 || ty > this.vis.y1 + 4)) { [tx, ty] = this.randPoint(); act = { kind: 'idle' }; }
    a.goal = act; this.route(a, tx, ty);
  },
  say() { },
  updAgent(a, dt, t) {
    a.blinkT -= dt; if (a.blinkT <= 0) { a.blink = 0.13; a.blinkT = rr(2, 5); } a.blink = Math.max(0, a.blink - dt);
    if (a.jump > 0 || a.vj > 0) { a.vj -= 1100 * dt; a.jump += a.vj * dt; a.squash = -0.1; if (a.jump <= 0) { a.jump = 0; a.vj = 0; a.squash = 0.2; } }
    else a.squash *= Math.exp(-dt * 12);
    if (a.bubble) { a.bubble.t -= dt; if (a.bubble.t <= 0) a.bubble = null; }
    a.wave = Math.max(0, a.wave - dt);
    const s = this.tscale(a.y);
    switch (a.st) {
      case 'idle': a.timer -= dt; if (a.timer <= 0) this.pickGoal(a); break;
      case 'walk': {
        const [tx, ty] = a.path[0], dx = tx - a.x, dy = ty - a.y, d = Math.hypot(dx, dy), sp = 58 * s;
        if (Math.abs(dx) > 2) a.dir = dx > 0 ? 1 : -1;
        if (d < sp * dt + 1) { a.x = tx; a.y = ty; a.path.shift(); if (!a.path.length) this.arrive(a); }
        else { a.x += dx / d * sp * dt; a.y += dy / d * sp * dt; a.phase += dt * 9; }
        break;
      }
      case 'act': {
        a.timer -= dt;
        const k = a.goal && a.goal.kind;
        if (k === 'dance' && a.jump === 0 && Math.random() < dt * 2.2) { a.vj = 170; a.jump = 0.01; a.dir *= -1; }
        if (k === 'look') a.look = Math.sin(t * 1.4 + a.seed);
        if (k === 'wave') a.wave = 0.2;
        if (a.timer <= 0) { a.st = 'idle'; a.timer = rr(0.4, 1.8); a.look = 0; }
        break;
      }
      case 'enter': {
        a.alpha -= dt * 2.2; a.y -= dt * 14 * s;
        if (a.alpha <= 0) { a.alpha = 0; a.st = 'inside'; a.timer = rr(2.5, 6); }
        break;
      }
      case 'inside': a.timer -= dt; if (a.timer <= 0) { a.st = 'exit'; this.bs[a.goal.id].occ = 1.2; a.dir = Math.random() < 0.5 ? 1 : -1; } break;
      case 'exit': {
        a.alpha += dt * 2.2; a.y += dt * 14 * s;
        if (a.alpha >= 1) { a.alpha = 1; a.st = 'idle'; a.timer = 0.2; if (Math.random() < 0.35) this.say(a, ['Wieder draußen!', 'Viel gelernt heute!', 'Das war spannend!'][Math.floor(Math.random() * 3)], 2); }
        break;
      }
    }
    if (a.st === 'walk' || a.st === 'idle' || a.st === 'act') {
      // Abstand zu anderen und zum Brunnen
      for (const b of this.agents) { if (b === a || b.alpha < 1) continue; const dx = a.x - b.x, dy = (a.y - b.y) * 2, d = Math.hypot(dx, dy); if (d > 0 && d < 70) { a.x += dx / d * (70 - d) * dt * 2; a.y += dy / d * (70 - d) * dt; } }
      if (this.inF(a.x, a.y)) { const F = this.F, ux = (a.x - F.x) / F.rx, uy = (a.y - F.y) / F.ry, l = Math.hypot(ux, uy) || 1; a.x = F.x + ux / l * F.rx * 1.01; a.y = F.y + uy / l * F.ry * 1.01; }
    }
  },
  arrive(a) {
    const g = a.goal || { kind: 'idle' };
    if (g.kind === 'enter') { a.st = 'enter'; this.bs[g.id].occ = 1.2; return; }
    a.st = 'act';
    if (g.kind === 'fountain') { a.dir = a.x < this.F.x ? 1 : -1; a.timer = rr(2, 4); if (Math.random() < 0.3) this.say(a, ['Ein Wunsch für die nächste Welle …', 'So ein schöner Brunnen!', 'Plitsch, platsch!'][Math.floor(Math.random() * 3)]); }
    else if (g.kind === 'chest') { const [bx] = this.layout().chest; a.dir = a.x < bx ? 1 : -1; a.timer = rr(1.5, 3); if (!Profile.d.daily[todayKey()]) { a.vj = 220; a.jump = 0.01; this.say(a, 'Die Kiste glitzert!'); } }
    else if (g.kind === 'wave') { a.timer = rr(1.2, 2.2); if (Math.random() < 0.4) this.say(a, 'Hallo!', 1.5); }
    else if (g.kind === 'dance') a.timer = rr(1.6, 3);
    else a.timer = rr(1, 3);
  },
  tapTurtle(a) {
    Sound.init(); Sound.place && Sound.place();
    if (a.st === 'walk') { a.st = 'act'; a.goal = { kind: 'wave' }; a.timer = 1.6; a.path = []; }
    a.vj = 300; a.jump = 0.01; a.squash = 0.25; a.wave = 1.2; this.say(a);
    const s = this.tscale(a.y);
    for (let i = 0; i < 6; i++) this.fx.push({ type: 'heart', x: a.x + rr(-12, 12) * s, y: a.y - 50 * s, vx: rr(-30, 30), vy: rr(-80, -40), life: 0.9, t: 0, col: ['#ff6b8a', '#ffd43b', '#fff'][i % 3] });
  },
  pressBuilding(id) {
    if (this.busy || this.cam) return;
    const b = this.bs[id], d = this.defs()[id], [x, y, sc] = this.layout()[id];
    b.p = 1; b.occ = 1.5;
    Sound.init();
    const burst = (n, cols, py, sp = 1) => { for (let i = 0; i < n; i++) { const q = rr(-Math.PI * 0.95, -Math.PI * 0.05), v = rr(120, 260) * sp; this.fx.push({ type: 'star', x: x + d.cx * sc, y: py, vx: Math.cos(q) * v, vy: Math.sin(q) * v, life: rr(0.6, 1), t: 0, col: cols[i % cols.length] }); } };
    for (const a of this.agents) if (a.alpha === 1 && Math.abs(a.x - x) < 260) { a.dir = a.x < x ? 1 : -1; a.wave = 1; }
    if (d.splash) {
      // Brunnen: Fontäne schießt hoch, Regenbogen, Schildkröten jubeln
      b.splash = 1.4; b.rainbow = 3; Sound.coin && Sound.coin(); setTimeout(() => Sound.pop && Sound.pop(), 120);
      const top = y - 300 * sc;
      for (let i = 0; i < 46; i++) { const q = rr(-Math.PI * 0.92, -Math.PI * 0.08), v = rr(140, 340); this.fx.push({ type: 'drop', x, y: top + 40, vx: Math.cos(q) * v, vy: Math.sin(q) * v - 80, life: rr(0.9, 1.4), t: 0, g: 520 }); }
      for (let i = 0; i < 4; i++) this.fx.push({ type: 'ring', x: x + rr(-90, 90), y: y - 20, vx: 0, vy: 0, life: 1, t: -i * 0.15 });
      burst(10, ['#fff', '#a5f3ff', '#ffe066'], top + 30, 0.8);
      for (const a of this.agents) if (a.alpha === 1 && a.st !== 'inside' && Math.hypot(a.x - x, (a.y - y) * 2) < 420) { a.vj = rr(260, 340); a.jump = 0.01; a.squash = 0.2; if (Math.random() < 0.5) this.say(a, ['Juhu!', 'Huii, nass!', 'Ein Regenbogen!', 'Nochmal!'][Math.floor(Math.random() * 4)], 1.8); }
      return;
    }
    if (d.sail) {
      // Schiff: Segel blähen sich, Horn, es legt ab – dann geht's zur Kartenwahl
      this.busy = true; b.sail = 0.001; Sound.ability && Sound.ability();
      burst(14, ['#ffe066', '#fff', '#8ce99a'], y - 200 * sc);
      for (const a of this.agents) if (a.alpha === 1) { a.wave = 2; a.dir = a.x < x ? 1 : -1; }
      setTimeout(() => { this.busy = false; d.go(); }, REDUCED ? 80 : 1100);
      return;
    }
    Sound.upgrade && Sound.upgrade();
    burst(18, ['#ffe066', '#fff', '#8ce99a', '#74c0fc'], y - d.h * sc * 0.55);
    if (id === 'chest') { b.burst = 1; for (let i = 0; i < 14; i++) { const q = rr(-Math.PI * 0.85, -Math.PI * 0.15), v = rr(160, 300); this.fx.push({ type: 'coin', x, y: y - 50 * sc, vx: Math.cos(q) * v, vy: Math.sin(q) * v, life: 1.1, t: 0 }); } Sound.coin && Sound.coin(); }
    // Kamera fährt zur Tür hinein
    document.body.classList.add('hub-cam');
    this.cam = { id, k: 0, dir: 1, x: x + d.focus[0] * sc, y: y + d.focus[1] * sc, z: d.zoom, inside: d.inside, modal: d.modal, go: d.go, opened: false };
    $('hub-tip').classList.add('hidden');
  },
  updCam(dt) {
    const C = this.cam; if (!C) return;
    const sp = REDUCED ? 8 : (C.dir > 0 ? 1.45 : 1.8);
    C.k = Math.max(0, Math.min(1, C.k + C.dir * dt * sp));
    if (C.dir > 0 && C.k >= 1 && !C.opened) {
      C.opened = true;
      if (C.modal) document.body.classList.add('hub-in');
      C.go();
      if (!C.modal) { this.cam = null; document.body.classList.remove('hub-cam'); return; }
    }
    if (C.opened && C.modal && C.dir > 0 && $(C.modal).classList.contains('hidden')) { C.dir = -1; document.body.classList.remove('hub-in'); }
    if (C.dir < 0 && C.k <= 0) { this.cam = null; document.body.classList.remove('hub-cam'); }
  },
  init() {
    const cv = $('title-bg');
    this.fit();
    for (const id of Object.keys(this.defs())) this.bs[id] = { h: 0, p: 0, open: 0, occ: 0, splash: 0, rainbow: 0, sail: 0, burst: 0 };
    this.makeAgents();
    cv.addEventListener('pointermove', e => {
      const [x, y] = this.toScene(e);
      if (e.pointerType === 'mouse' && !REDUCED) { const V = this.view; this.par.tx = ((e.clientX - cv.getBoundingClientRect().left) / V.w - 0.5) * 2; this.par.ty = ((e.clientY - cv.getBoundingClientRect().top) / V.h - 0.5) * 2; }
      if (this.cam) return;
      const tt = this.hitTurtle(x, y), s = tt ? null : this.hit(x, y);
      this.hover = s ? s.id : null; this.hoverT = tt;
      cv.style.cursor = s || tt ? 'pointer' : 'default';
      // kleiner Hinweis nur bei Maus-Hover, keine festen Schilder
      const tip = $('hub-tip');
      if (s && e.pointerType === 'mouse') { const r = cv.getBoundingClientRect(); tip.textContent = this.defs()[s.id].tip; tip.style.left = (e.clientX - r.left) + 'px'; tip.style.top = (e.clientY - r.top - 18) + 'px'; tip.classList.remove('hidden'); }
      else tip.classList.add('hidden');
    });
    cv.addEventListener('pointerleave', () => { this.hover = null; this.hoverT = null; this.par.tx = this.par.ty = 0; $('hub-tip').classList.add('hidden'); });
    cv.addEventListener('pointerdown', e => {
      if (this.cam) return;
      const [x, y] = this.toScene(e), tt = this.hitTurtle(x, y);
      if (tt) { this.tapTurtle(tt); return; }
      const s = this.hit(x, y); if (s) { this.hover = s.id; this.pressBuilding(s.id); }
    });
    window.addEventListener('resize', () => this.fit());
    $('daily-close').onclick = () => $('daily-modal').classList.add('hidden');
    $('t-sound').onclick = () => { Sound.on = !Sound.on; $('t-sound').textContent = Sound.on ? '🔊' : '🔈'; $('btn-sound').textContent = Sound.on ? '🔊' : '🔈'; };
    $('t-full').onclick = () => {
      const d = document, el = d.documentElement;
      if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
      else if (el.requestFullscreen) el.requestFullscreen().catch(() => { });
      else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
    };
    if (!document.documentElement.requestFullscreen && !document.documentElement.webkitRequestFullscreen) $('t-full').classList.add('hidden');
    UI.openDaily = () => { UI.buildDaily(); $('daily-modal').classList.remove('hidden'); };
    $('hub-avatar').appendChild(towerIcon('dart', 64, [2, 2, 0]));
    UI.buildProfile();
    this.last = performance.now();
    requestAnimationFrame(n => this.frame(n));
  },
  frame(now) {
    requestAnimationFrame(n => this.frame(n));
    if ($('title').classList.contains('hidden')) {
      this.last = now; this.away = true;
      if (this.cam && this.cam.opened) { this.cam = null; document.body.classList.remove('hub-in', 'hub-cam'); }
      return;
    }
    if (this.away) { this.away = false; if (this.bs.ship) this.bs.ship.sail = 0; this.busy = false; }
    const dt = Math.min(0.05, (now - this.last) / 1000); this.last = now;
    this.updCam(dt);
    const cv = $('title-bg');
    if (cv.width !== Math.round(cv.clientWidth * this.view.dpr) || cv.height !== Math.round(cv.clientHeight * this.view.dpr)) this.fit();
    const c = cv.getContext('2d'), V = this.view, t = now / 1000;
    c.setTransform(V.dpr, 0, 0, V.dpr, 0, 0);
    const sky = c.createLinearGradient(0, 0, 0, V.h);
    sky.addColorStop(0, '#3fb6f2'); sky.addColorStop(0.45, '#9fe2ff'); sky.addColorStop(0.75, '#e4f8ff'); sky.addColorStop(1, '#1aa6d8');
    c.fillStyle = sky; c.fillRect(0, 0, V.w, V.h);
    const C = this.cam, e = C ? (C.k < 0.5 ? 4 * C.k ** 3 : 1 - (-2 * C.k + 2) ** 3 / 2) : 0;
    if (C) {
      // Zoom auf die Tür, die dabei zur Bildmitte wandert
      const z = 1 + (C.z - 1) * e, fx = V.ox + C.x * V.s, fy = V.oy + C.y * V.s;
      const px = fx + (V.w / 2 - fx) * e, py = fy + (V.h * 0.52 - fy) * e, S = V.s * z;
      c.setTransform(S * V.dpr, 0, 0, S * V.dpr, (px - C.x * S) * V.dpr, (py - C.y * S) * V.dpr);
    } else c.setTransform(V.s * V.dpr, 0, 0, V.s * V.dpr, V.ox * V.dpr, V.oy * V.dpr);
    this.draw(c, t, dt);
    c.setTransform(V.dpr, 0, 0, V.dpr, 0, 0);
    if (C && C.inside) {
      const al = Math.max(0, Math.min(1, (e - 0.45) / 0.45));
      if (al > 0) {
        c.save(); c.globalAlpha = al;
        if (C.inside === 'fade') { c.fillStyle = '#fff8e1'; c.fillRect(0, 0, V.w, V.h); }
        else { c.fillStyle = '#2b1a0c'; c.fillRect(0, 0, V.w, V.h); hubInside(c, C.inside, V.w, V.h, t); }
        c.restore();
      }
    }
    const vg = c.createRadialGradient(V.w / 2, V.h * 0.55, Math.min(V.w, V.h) * 0.35, V.w / 2, V.h * 0.55, Math.max(V.w, V.h) * 0.8);
    vg.addColorStop(0, 'rgba(29,20,51,0)'); vg.addColorStop(1, 'rgba(29,20,51,0.35)');
    c.fillStyle = vg; c.fillRect(0, 0, V.w, V.h);
  },
  // Statischer Boden (Strand, Gras, Platz, Wege) wird einmal vorgezeichnet
  buildGround() {
    const X0 = -260, Y0 = 370, GW = 1800, GH = 520, S = 2;
    const cv = document.createElement('canvas'); cv.width = GW * S; cv.height = GH * S;
    const c = cv.getContext('2d'); c.scale(S, S); c.translate(-X0, -Y0);
    c.fillStyle = '#c9a15c'; c.beginPath(); c.ellipse(640, 572, 770, 172, 0, 0, TAU); c.fill();
    const sand = c.createLinearGradient(0, 420, 0, 740); sand.addColorStop(0, '#fff0c2'); sand.addColorStop(1, '#f2cf86');
    c.fillStyle = sand; c.beginPath(); c.ellipse(640, 564, 765, 168, 0, 0, TAU); c.fill();
    for (let i = 0; i < 40; i++) { const a = rnd(i + 300) * Math.PI, x = 640 + Math.cos(a) * 740, y = 566 + Math.sin(a) * 150; c.fillStyle = ['#fff', '#ffc9d9', '#f4d98a'][i % 3]; c.beginPath(); c.ellipse(x, y, 3, 1.6, 0, 0, TAU); c.fill(); }
    c.fillStyle = '#3e9a2c'; c.beginPath(); c.ellipse(640, 540, 705, 152, 0, 0, TAU); c.fill();
    const grass = c.createLinearGradient(0, 390, 0, 680); grass.addColorStop(0, '#a6e34a'); grass.addColorStop(1, '#5fbe36');
    c.fillStyle = grass; c.beginPath(); c.ellipse(640, 532, 700, 148, 0, 0, TAU); c.fill();
    // Rasen-Muster (gemähte Streifen)
    c.save(); c.beginPath(); c.ellipse(640, 532, 700, 148, 0, 0, TAU); c.clip();
    c.fillStyle = 'rgba(255,255,255,0.06)'; for (let i = -8; i < 10; i += 2) { c.beginPath(); c.moveTo(640 + i * 80, 380); c.lineTo(640 + (i + 1) * 80, 380); c.lineTo(640 + (i + 1) * 80 + 120, 690); c.lineTo(640 + i * 80 + 120, 690); c.closePath(); c.fill(); }
    c.restore();
    for (let i = 0; i < 420; i++) {
      const a = rnd(i) * TAU, r = Math.sqrt(rnd(i + 7)), x = 640 + Math.cos(a) * 690 * r, y = 532 + Math.sin(a) * 144 * r;
      if (((x - 640) / 345) ** 2 + ((y - 528) / 99) ** 2 < 1) continue;
      if (rnd(i + 50) < 0.1) { c.fillStyle = ['#ffffff', '#ffd43b', '#ff8fab', '#b197fc'][i % 4]; c.beginPath(); c.arc(x, y - 1, 2, 0, TAU); c.fill(); continue; }
      c.strokeStyle = rnd(i + 2) < 0.5 ? '#4aa82e' : '#c3ef72'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x - 3, y); c.lineTo(x - 1.5, y - 6); c.moveTo(x, y); c.lineTo(x + 0.6, y - 7); c.moveTo(x + 3, y); c.lineTo(x + 3.6, y - 5); c.stroke();
    }
    // Wege zu den Gebäuden (Trittsteine)
    const Lo = this.layout(), D = this.defs();
    for (const id of ['acad', 'city', 'trophy', 'chest']) {
      const [bx, by, s] = Lo[id], dx = bx + D[id].door[0] * s, dy = by + D[id].door[1] * s;
      for (let i = 0; i < 9; i++) {
        const k = i / 8, x = dx + (640 - dx) * k * 0.55, y = dy + (528 - dy) * k * 0.55, sc = this.tscale(y);
        c.fillStyle = '#b9ad95'; c.beginPath(); c.ellipse(x + 1, y + 1.5, 16 * sc, 6 * sc, 0, 0, TAU); c.fill();
        c.fillStyle = ['#efe6d2', '#e6dcc4', '#f3ecdc'][i % 3]; c.beginPath(); c.ellipse(x, y, 15 * sc, 5.5 * sc, 0, 0, TAU); c.fill();
      }
    }
    // Platz: Mosaik aus Sechsecken (Panzermuster)
    c.fillStyle = '#9e9583'; c.beginPath(); c.ellipse(640, 532, 348, 102, 0, 0, TAU); c.fill();
    c.fillStyle = '#c9bea6'; c.beginPath(); c.ellipse(640, 528, 340, 97, 0, 0, TAU); c.fill();
    c.save(); c.beginPath(); c.ellipse(640, 528, 330, 92, 0, 0, TAU); c.clip();
    const R = 22;
    for (let q = -18; q <= 18; q++) for (let r = -20; r <= 20; r++) {
      const u = R * 1.5 * q, v = R * Math.sqrt(3) * (r + q / 2), d = Math.hypot(u / 330, v / 318);
      if (d > 1.05) continue;
      const X = 640 + u, Y = 528 + v * 0.29;
      const n = q * 31 + r * 17;
      let col = ['#f3ecdc', '#ebe2cc', '#e2d7bd', '#f7f1e4'][((n % 4) + 4) % 4];
      if (d > 0.86 && d < 0.93) col = '#d9c79c';
      c.beginPath(); for (let k = 0; k < 6; k++) { const ang = k * Math.PI / 3; const px = X + Math.cos(ang) * R * 0.9, py = Y + Math.sin(ang) * R * 0.9 * 0.29; k ? c.lineTo(px, py) : c.moveTo(px, py); } c.closePath();
      c.fillStyle = col; c.fill(); c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 1; c.stroke();
    }
    c.restore();
    c.strokeStyle = 'rgba(110,95,70,0.5)'; c.lineWidth = 2; c.beginPath(); c.ellipse(640, 528, 331, 93, 0, 0, TAU); c.stroke();
    // Bucht vorne, in der das Schiff liegt
    const by = this.view.portrait ? 800 : 752;
    c.fillStyle = '#f7dea0'; c.beginPath(); c.ellipse(650, by, 380, 96, 0, Math.PI, 0); c.fill();
    c.fillStyle = '#e8c27a'; c.beginPath(); c.ellipse(650, by + 2, 352, 82, 0, Math.PI, 0); c.fill();
    const cg = c.createLinearGradient(0, by - 76, 0, by); cg.addColorStop(0, '#7fe3ef'); cg.addColorStop(0.4, '#45d4e6'); cg.addColorStop(1, '#1aa6c8');
    c.fillStyle = cg; c.beginPath(); c.ellipse(650, by + 4, 338, 76, 0, Math.PI, 0); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 3; c.beginPath(); c.ellipse(650, by + 4, 336, 75, 0, Math.PI + 0.05, -0.05); c.stroke();
    return { cv, X0, Y0, GW, GH };
  },
  shipItem(c, t) {
    const [x, y, sc] = this.layout().ship, b = this.bs.ship;
    return { y, f: () => {
      const sl = Math.min(1, b.sail), go = sl * sl;
      const e = Math.sin(b.p * Math.PI * 2.5) * b.p;
      c.save(); c.translate(x + go * 1100, y - b.h * 4 * sc + Math.sin(t * 1.3) * 3); c.rotate(Math.sin(t * 1.1) * 0.02 - sl * 0.03);
      c.scale(sc * (1 + e * 0.05), sc * (1 - e * 0.05));
      // Leuchtring auf dem Wasser als Einladung
      const pu = (t * 0.7) % 1;
      c.strokeStyle = `rgba(255,236,140,${0.55 * (1 - pu)})`; c.lineWidth = 5; c.beginPath(); c.ellipse(10, -4, 210 + pu * 60, 34 + pu * 12, 0, 0, TAU); c.stroke();
      if (b.h > 0.02) glowAt(c, 20, -180, 260, '255,250,220', 0.25 * b.h);
      hubShip(c, t, { h: Math.max(b.h, sl), sailing: sl > 0 });
      // Wasserlinie: weicher Wasserrock mit Schaumkante am Rumpf
      const wg = c.createRadialGradient(18, 6, 20, 18, 6, 230); wg.addColorStop(0, 'rgba(60,200,225,0.9)'); wg.addColorStop(0.7, 'rgba(60,200,225,0.6)'); wg.addColorStop(1, 'rgba(60,200,225,0)');
      c.save(); c.scale(1, 0.12); c.fillStyle = wg; c.beginPath(); c.arc(18, 6 / 0.12, 230, 0, TAU); c.fill(); c.restore();
      const hg2 = c.createLinearGradient(0, -18, 0, 10); hg2.addColorStop(0, 'rgba(60,200,225,1)'); hg2.addColorStop(1, 'rgba(60,200,225,0)');
      c.fillStyle = hg2; c.beginPath(); c.moveTo(-175, 10);
      for (let xx = -175; xx <= 205; xx += 8) c.lineTo(xx, -14 + Math.sin(xx * 0.05 + t * 3) * 3);
      c.lineTo(205, 10); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineWidth = 3.5; c.lineCap = 'round'; c.beginPath();
      for (let xx = -175; xx <= 205; xx += 8) c.lineTo(xx, -14 + Math.sin(xx * 0.05 + t * 3) * 3);
      c.stroke(); c.lineCap = 'butt';
      c.restore();
      if (sl > 0) for (let i = 0; i < 3; i++) this.fx.push({ type: 'ring', x: x + go * 1100 - 90 * sc + rr(-10, 10), y: y - 6, vx: -40, vy: 0, life: 0.7, t: 0 });
    } };
  },
  bgLayer(i, fn) {
    // Hintergrund einmal unscharf vorzeichnen (Tiefenschärfe wie in BTD6)
    this.bgc = this.bgc || {};
    if (this.bgc[i]) return this.bgc[i];
    const S = 0.5, X0 = -900, Y0 = 100, W = 3080, H = 620;
    const cv = document.createElement('canvas'); cv.width = W * S; cv.height = H * S;
    const g = cv.getContext('2d');
    const blur = [1.2, 1.6, 1.1, 0.6][i];
    if ('filter' in g) g.filter = `blur(${blur}px)`;
    g.scale(S, S); g.translate(-X0, -Y0); fn(g);
    return (this.bgc[i] = { cv, X0, Y0, W, H });
  },
  draw(c, t, dt) {
    const L = -900, R = HW + 900, V = this.view;
    const P2 = this.par; P2.x += (P2.tx - P2.x) * Math.min(1, dt * 3); P2.y += (P2.ty - P2.y) * Math.min(1, dt * 3);
    const layer = (k, fn) => { c.save(); c.translate(P2.x * k, P2.y * k * 0.4); fn(); c.restore(); };
    // Sonne
    layer(4, () => {
      c.save(); c.globalCompositeOperation = 'lighter';
      const sg = c.createRadialGradient(SUN.x, SUN.y, 10, SUN.x, SUN.y, 420); sg.addColorStop(0, 'rgba(255,250,220,0.75)'); sg.addColorStop(0.15, 'rgba(255,240,190,0.3)'); sg.addColorStop(1, 'rgba(255,240,190,0)');
      c.fillStyle = sg; c.beginPath(); c.arc(SUN.x, SUN.y, 420, 0, TAU); c.fill();
      c.fillStyle = 'rgba(255,250,225,0.045)';
      for (let i = 0; i < 5; i++) { const a = 0.25 + i * 0.22 + Math.sin(t * 0.2 + i) * 0.03; c.beginPath(); c.moveTo(SUN.x, SUN.y); c.lineTo(SUN.x + Math.cos(a - 0.05) * 1400, SUN.y + Math.sin(a - 0.05) * 1400); c.lineTo(SUN.x + Math.cos(a + 0.05) * 1400, SUN.y + Math.sin(a + 0.05) * 1400); c.closePath(); c.fill(); }
      c.restore();
    });
    // Wolken und Möwen
    layer(7, () => {
      for (let i = 0; i < 7; i++) {
        const x = ((i * 260 + t * (6 + i % 3 * 3)) % (HW + 700)) - 350, y = 50 + (i % 3) * 46, s = 0.8 + (i % 2) * 0.5;
        c.save(); c.translate(x, y); c.scale(s, s);
        c.fillStyle = '#d7d4f2'; c.beginPath(); c.arc(0, 8, 26, 0, TAU); c.arc(34, -4, 34, 0, TAU); c.arc(72, 8, 26, 0, TAU); c.arc(36, 14, 30, 0, TAU); c.fill();
        c.fillStyle = '#ffffff'; c.beginPath(); c.arc(0, 2, 24, 0, TAU); c.arc(34, -10, 32, 0, TAU); c.arc(70, 2, 23, 0, TAU); c.fill();
        c.restore();
      }
      for (const g of this.gulls) { g.x += g.v * dt; if (g.x > HW + 300) g.x = -300; const y = g.y + Math.sin(t + g.ph) * 10, fl = Math.sin(t * 7 + g.ph) * 6; c.strokeStyle = '#fff'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(g.x - 12, y - fl); c.quadraticCurveTo(g.x - 5, y - 7, g.x, y); c.quadraticCurveTo(g.x + 5, y - 7, g.x + 12, y - fl); c.stroke(); c.lineCap = 'butt'; }
    });
    // Horizont, Berg, Hügel
    const drawBg = (i, k, fn, live) => layer(k, () => { const B = this.bgLayer(i, fn); c.drawImage(B.cv, B.X0, B.Y0, B.W, B.H); if (live) live(); });
    drawBg(0, 10, c => {
      const hz = c.createLinearGradient(0, 270, 0, 360); hz.addColorStop(0, '#9fdcf0'); hz.addColorStop(1, '#5cc7e6');
      c.fillStyle = hz; c.fillRect(L, 280, R - L, 120);
      const far = haze('#4fa36e', 0.3);
      c.fillStyle = far; c.beginPath(); c.ellipse(640, 300, 280, 110, 0, Math.PI, 0); c.fill();
      c.strokeStyle = haze('#2f6e48', 0.35); c.lineWidth = 3; c.beginPath(); c.ellipse(640, 300, 200, 70, 0, Math.PI, 0); c.stroke();
    }, () => {
      c.fillStyle = 'rgba(255,255,255,0.45)'; for (let i = 0; i < 14; i++) { const x = (rnd(i) * HW * 1.6) - 150 + Math.sin(t * 0.6 + i) * 8; c.fillRect(x, 292 + rnd(i + 3) * 40, 16 + rnd(i + 5) * 22, 2); }
      c.fillStyle = 'rgba(220,245,255,0.55)'; for (let i = 0; i < 5; i++) { const k = (t * 0.6 + i / 5) % 1; c.fillRect(700 + Math.sin(i) * 3, 230 + k * 60, 4, 10); }
    });
    const hills = [['#5bc275', 330, 0.9, 0.45, 13], ['#45b25e', 370, 1.2, 0.25, 16], ['#33a04a', 410, 1.6, 0.08, 20]];
    hills.forEach(([col, base, f, hzk, k], hi) => drawBg(hi + 1, k, c => {
      const cc = haze(col, hzk);
      const g = c.createLinearGradient(0, base - 70, 0, base + 60); g.addColorStop(0, mix(cc, HLT, 0.15)); g.addColorStop(1, mix(cc, SHD, 0.2));
      c.fillStyle = g; c.beginPath(); c.moveTo(L, HH);
      for (let x = L; x <= R; x += 30) c.lineTo(x, base - 30 - Math.sin(x * 0.008 * f + f) * 28 - Math.sin(x * 0.021 + f * 3) * 12);
      c.lineTo(R, HH); c.closePath(); c.fill();
      for (let i = 0; i < 9; i++) hubPalm(c, -260 + i * 200 + hi * 70 + (i % 2) * 30, base + 10 + (i % 3) * 6, 0.42 + hi * 0.1, 0, i % 2 ? 1 : -1, hzk);
    }));
    // Meer vorne mit Spiegelungen und springenden Fischen
    const sea = c.createLinearGradient(0, 600, 0, HH); sea.addColorStop(0, '#45d4e6'); sea.addColorStop(1, '#0f8fb0');
    c.fillStyle = sea; c.fillRect(L, 610, R - L, 400);
    c.fillStyle = 'rgba(255,255,255,0.45)'; for (let i = 0; i < 24; i++) { const x = rnd(i + 70) * (HW + 400) - 200 + Math.sin(t * 0.8 + i) * 10, y = 690 + rnd(i + 90) * 60; c.fillRect(x, y, 10 + rnd(i) * 18 * (0.6 + 0.4 * Math.sin(t * 2 + i)), 2); }
    this.fishT -= dt;
    if (this.fishT <= 0) { this.fishT = rr(3, 6); const fx0 = rr(V.portrait ? 420 : 60, V.portrait ? 860 : 1220); this.fx.push({ type: 'fish', x: fx0, y: 712, vx: rr(-60, 60), vy: -220, life: 1.2, t: 0, col: ['#ff922b', '#ffd43b', '#f783ac'][Math.floor(Math.random() * 3)] }); }
    // Boden
    const gk = V.portrait ? 'p' : 'l';
    if (!this.ground || this.groundKey !== gk) { this.ground = this.buildGround(); this.groundKey = gk; }
    const G = this.ground; c.drawImage(G.cv, G.X0, G.Y0, G.GW, G.GH);
    // Brandung: weiche, atmende Schaumkante statt gestrichelter Linie
    const surf = (k, al, lw) => { const wy0 = 572 + k + Math.sin(t * 1.2 + k) * 3; c.strokeStyle = `rgba(255,255,255,${al})`; c.lineWidth = lw; c.beginPath(); c.ellipse(640, wy0, 784 + k, 178 + k * 0.4, 0, 0.1, 0.98); c.stroke(); c.beginPath(); c.ellipse(640, wy0, 784 + k, 178 + k * 0.4, 0, 2.15, Math.PI - 0.1); c.stroke(); };
    surf(0, 0.85, 4); surf(9 + Math.sin(t * 0.9) * 3, 0.35, 3);
    // Lichtflecken durch die Palmen
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 9; i++) { const x = 360 + rnd(i + 5) * 560 + Math.sin(t * 0.4 + i) * 14, y = 470 + rnd(i + 8) * 110; const g = c.createRadialGradient(x, y, 1, x, y, 40); g.addColorStop(0, 'rgba(255,245,200,0.13)'); g.addColorStop(1, 'rgba(255,245,200,0)'); c.fillStyle = g; c.beginPath(); c.ellipse(x, y, 40, 12, 0, 0, TAU); c.fill(); }
    c.restore();
    // Hecke hinten statt Zaunstücken: ruhiger, geschlossener Rand
    const Lo = this.layout(), D = this.defs();
    const blocked = x => ['acad', 'city', 'trophy'].some(id => Math.abs(x - Lo[id][0] - D[id].cx * Lo[id][2]) < D[id].w * Lo[id][2] * 0.45);
    for (let i = 0; i < 26; i++) {
      const a = Math.PI + 0.1 + i * (Math.PI - 0.2) / 25, x = 640 + Math.cos(a) * 662, y = 532 + Math.sin(a) * 140;
      if (blocked(x) || Math.abs(x - 640) < 150) continue;
      hubBush(c, x, y + 6, 0.62 + rnd(i + 11) * 0.18, ['#4fc24a', '#45b83f', '#5ccb4f'][i % 3], t + i);
    }
    hubBush(c, 110, 450, 1.25, '#4fc24a', t); hubBush(c, 1180, 450, 1.3, '#3fb54a', t); hubBush(c, 560, 418, 0.75, '#7fcf3a', t);
    hubRock(c, 960, 400, 0.7);
    if (!V.portrait) { hubBush(c, 800, 424, 0.85, '#5cc94a', t + 2); hubFlower(c, 770, 440, '#ff8fab', t, 1.2); hubFlower(c, 832, 444, '#ffd43b', t + 1, 1.2); }
    // Lichterketten an Pfosten hinter dem Platz
    const poles = V.portrait ? [[420, 452], [560, 424], [720, 424], [862, 452]] : [[340, 418], [540, 404], [740, 404], [920, 418]];
    const tops = poles.map(([x, y]) => [x, y - 88]);
    for (const [x, y] of poles) { oBox(c, x - 4, y, 8, 90, 4, '#8a5527'); c.fillStyle = '#ffcf3a'; c.beginPath(); c.arc(x, y - 92, 4, 0, TAU); c.fill(); }
    hubLights(c, tops, t);
    // Gebäude-Zustände
    for (const id of Object.keys(D)) {
      const b = this.bs[id], hot = this.hover === id;
      b.h += ((hot ? 1 : 0) - b.h) * Math.min(1, dt * 10);
      b.p = Math.max(0, b.p - dt * 3.2);
      b.occ = Math.max(0, b.occ - dt);
      b.open += (((hot || b.occ > 0) ? 1 : 0) - b.open) * Math.min(1, dt * 7);
      b.splash = Math.max(0, b.splash - dt * 0.9); b.rainbow = Math.max(0, b.rainbow - dt); b.burst = Math.max(0, b.burst - dt * 1.2);
      if (b.sail > 0) b.sail = Math.min(1.5, b.sail + dt * (REDUCED ? 4 : 1));
    }
    if (this.cam && this.bs[this.cam.id]) this.bs[this.cam.id].open = 1;
    // Tiefensortierte Szene
    const at = (id, fn) => {
      const [x, y, sc] = Lo[id], b = this.bs[id];
      const e = Math.sin(b.p * Math.PI * 2.5) * b.p;
      return { y, f: () => {
        c.save(); c.translate(x, y - b.h * 5 * sc); c.scale(sc * (1 + b.h * 0.025 + e * 0.07), sc * (1 + b.h * 0.025 - e * 0.07));
        if (b.h > 0.02) { const d = D[id]; glowAt(c, d.cx, -d.h * 0.45, d.w * 0.6, '255,250,220', 0.22 * b.h); }
        fn(b); c.restore();
      } };
    };
    const items = [
      at('acad', b => hubHut(c, t, { open: b.open, hot: b.h > 0.5 })),
      at('city', b => hubGate(c, t, { open: b.open, hot: b.h > 0.5 })),
      at('trophy', b => hubPavilion(c, t, { hot: b.h > 0.5 })),
      at('chest', b => hubChest(c, t, { open: Math.max(b.open, b.burst) }, !Profile.d.daily[todayKey()])),
      at('fountain', b => hubFountain(c, t, { boost: b.h * 0.35 + Math.min(1, b.splash), rainbow: b.rainbow })),
      this.shipItem(c, t),
    ];
    for (const a of this.agents) {
      this.updAgent(a, dt, t);
      if (a.alpha <= 0) continue;
      items.push({ y: a.y, f: () => {
        const s = this.tscale(a.y);
        if (this.hoverT === a) glowAt(c, a.x, a.y - 22 * s, 40 * s, '255,255,220', 0.35);
        hubTurtle(c, a.x, a.y, s, { t, shell: a.shell, hat: a.hat, dir: a.dir, moving: a.st === 'walk', phase: a.phase, jump: a.jump, squash: a.squash, blink: a.blink > 0, wave: a.wave > 0, look: a.look, alpha: a.alpha, seed: a.seed });
      } });
    }
    // Quallen im Wasser (in die Tiefensortierung, damit das Schiff sie verdeckt)
    for (let i = 0; i < 3; i++) {
      const x = [V.portrait ? 430 : 130, V.portrait ? 870 : 1010, V.portrait ? 980 : 1170][i] + Math.sin(t * 0.6 + i) * 24, y = 716 + Math.sin(t * 1.3 + i * 2) * 5;
      items.push({ y: 716, f: () => { c.save(); c.translate(x, y); c.scale(1.2, 1.2); drawJelly(c, { t: ['red', 'blue', 'pink'][i], x: 0, y: 0, seed: i * 2, hp: 1, frozen: 0, slowT: 0 }, t); c.restore(); } });
    }
    items.sort((p, q) => p.y - q.y);
    for (const it of items) it.f();
    // Partikel
    for (const f of this.fx) {
      f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt;
      const k = f.t / f.life;
      if (f.type === 'star') { f.vy += 320 * dt; drawStar(c, f.x, f.y, 5 * (1 - k) + 2, f.col, f.t * 6, 5, 0.45); }
      else if (f.type === 'heart') { f.vy += 60 * dt; c.globalAlpha = 1 - k; c.fillStyle = f.col; const r = 4.5; c.beginPath(); c.arc(f.x - r * 0.5, f.y, r * 0.6, Math.PI, 0); c.arc(f.x + r * 0.5, f.y, r * 0.6, Math.PI, 0); c.lineTo(f.x, f.y + r); c.closePath(); c.fill(); c.globalAlpha = 1; }
      else if (f.type === 'fish') {
        f.vy += 380 * dt; const ang = Math.atan2(f.vy, f.vx);
        c.save(); c.translate(f.x, f.y); c.rotate(ang); c.fillStyle = f.col; c.strokeStyle = edgeC(f.col); c.lineWidth = 1.5;
        c.beginPath(); c.ellipse(0, 0, 11, 5.5, 0, 0, TAU); c.fill(); c.stroke(); poly2(c, [[-9, 0], [-17, -6], [-17, 6]], f.col, edgeC(f.col), 1.5);
        c.fillStyle = '#1d1433'; c.beginPath(); c.arc(6, -1.5, 1.4, 0, TAU); c.fill(); c.restore();
        if (f.y > 712 && f.vy > 0 && !f.splashed) { f.splashed = true; f.life = f.t; for (let i = 0; i < 6; i++) this.fx.push({ type: 'drop', x: f.x, y: 712, vx: rr(-50, 50), vy: rr(-120, -60), life: 0.6, t: 0 }); this.fx.push({ type: 'ring', x: f.x, y: 714, vx: 0, vy: 0, life: 0.8, t: 0 }); }
      }
      else if (f.type === 'drop') { f.vy += (f.g || 400) * dt; c.fillStyle = `rgba(220,248,255,${0.95 - k * 0.5})`; c.beginPath(); c.ellipse(f.x, f.y, 2.4, 3.2, 0, 0, TAU); c.fill(); }
      else if (f.type === 'coin') { f.vy += 520 * dt; const w = Math.abs(Math.cos(f.t * 12)) * 7 + 1; c.fillStyle = '#ffd43b'; c.strokeStyle = '#a07400'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(f.x, f.y, w, 7, 0, 0, TAU); c.fill(); c.stroke(); }
      else if (f.type === 'ring') { if (k < 0) continue; c.strokeStyle = `rgba(255,255,255,${0.8 * (1 - k)})`; c.lineWidth = 2; c.beginPath(); c.ellipse(f.x, f.y, 6 + k * 24, 2 + k * 6, 0, 0, TAU); c.stroke(); }
    }
    this.fx = this.fx.filter(f => f.t < f.life);
    // Schmetterlinge und Lichtpunkte
    for (const b of this.butterflies) {
      b.ph += dt; const x = b.x + Math.sin(b.ph * 0.7) * 80, y = b.y + Math.sin(b.ph * 1.3) * 30, f = Math.abs(Math.sin(b.ph * 14));
      c.fillStyle = b.col; c.strokeStyle = edgeC(b.col); c.lineWidth = 1;
      c.beginPath(); c.ellipse(x - 4 * f, y, 5 * f + 1, 4, -0.4, 0, TAU); c.ellipse(x + 4 * f, y, 5 * f + 1, 4, 0.4, 0, TAU); c.fill(); c.stroke();
    }
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const m of this.motes) { m.y -= m.v * dt; m.x += Math.sin(t + m.y * 0.02) * 0.3; if (m.y < 0) { m.y = 560; m.x = Math.random() * HW; } c.fillStyle = `rgba(255,250,210,${0.18 + 0.12 * Math.sin(t * 2 + m.x)})`; c.beginPath(); c.arc(m.x, m.y, m.s, 0, TAU); c.fill(); }
    c.restore();
    // Vordergrund: große Blätter als Rahmen
    layer(-26, () => {
      // Vordergrund leicht unscharf (einmal vorgezeichnet, dann nur gewiegt – Echtzeit-Blur wäre zu teuer)
      const pt = V.portrait, lx = pt ? 350 : -30, rx = pt ? 930 : 1310, k = pt ? 0.5 : 1, by = pt ? 800 : 760;
      const key = (pt ? 'p' : 'l') + V.dpr + '_' + V.s.toFixed(2);
      if (!this.leafC || this.leafC.key !== key) {
        const mk = (x0, fn) => {
          const S = V.dpr * Math.max(V.s, 0.5), W = 760, H = 560, cv = document.createElement('canvas');
          cv.width = W * S; cv.height = H * S; const g = cv.getContext('2d');
          if ('filter' in g && !REDUCED) g.filter = `blur(${(1.6 * S).toFixed(2)}px)`;
          g.scale(S, S); g.translate(-(x0 - W / 2), -(by - H + 80)); fn(g);
          return { cv, x: x0 - W / 2, y: by - H + 80, W, H };
        };
        this.leafC = { key,
          L: mk(lx, g => { bigLeaf(g, lx, by, 0.95 * k, 0.55, '#2f8f3a', 0); bigLeaf(g, lx + 40 * k, by + 10, 0.8 * k, 0.95, '#3aa246', 1); bigLeaf(g, lx - 20 * k, by + 10, 0.7 * k, 0.2, '#267a32', 2); }),
          R: mk(rx, g => { bigLeaf(g, rx, by, 0.95 * k, -0.55, '#2f8f3a', 3); bigLeaf(g, rx - 40 * k, by + 10, 0.8 * k, -0.95, '#3aa246', 4); bigLeaf(g, rx + 20 * k, by + 10, 0.7 * k, -0.2, '#267a32', 5); }) };
      }
      for (const [L, bx, ph] of [[this.leafC.L, lx, 0], [this.leafC.R, rx, 2]]) {
        c.save(); c.translate(bx, by); c.rotate(REDUCED ? 0 : Math.sin(t * 0.8 + ph) * 0.025); c.translate(-bx, -by);
        c.drawImage(L.cv, L.x, L.y, L.W, L.H); c.restore();
      }
    });
  },
};
Hub.init();
