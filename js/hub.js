'use strict';
// =====================================================================
// Hauptmenü: animierte Insel-Szene mit antippbaren Orten.
// Gleicher Stil wie die Stadt: Licht von oben links, violette Schatten,
// Konturen in dunkler Eigenfarbe, Dunst in der Ferne.
// Nutzt mix/SHD/HLT/topC/rightC/edgeC/rnd aus city.js.
// =====================================================================

const HW = 1280, HH = 720;
const SUN = { x: 230, y: 70 };

// ---------- Helfer ----------
function hShadow(c, x, y, rx, ry, a = 0.25) { c.fillStyle = `rgba(58,42,110,${a})`; c.beginPath(); c.ellipse(x + rx * 0.18, y, rx, ry, 0, 0, TAU); c.fill(); }
function haze(col, k) { return mix(col, '#bfe6ff', k); }
function poly2(c, pts, fill, stroke, lw = 2.5) {
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); }
}
// Schräg-Quader: Vorderseite (x..x+w, y-h..y), Tiefe d nach rechts oben
function oBox(c, x, y, w, h, d, col, opt = {}) {
  const dx = d * 0.55, dy = -d * 0.38, e = opt.edge || edgeC(col);
  poly2(c, [[x + w, y], [x + w + dx, y + dy], [x + w + dx, y + dy - h], [x + w, y - h]], opt.side || rightC(col), e);
  if (!opt.noTop) poly2(c, [[x, y - h], [x + w, y - h], [x + w + dx, y + dy - h], [x + dx, y + dy - h]], opt.top || topC(col), e);
  const g = c.createLinearGradient(x, y - h, x + w, y); g.addColorStop(0, mix(col, HLT, 0.15)); g.addColorStop(1, col);
  poly2(c, [[x, y], [x + w, y], [x + w, y - h], [x, y - h]], opt.front || g, e);
}
function gloss(c, x, y, rx, ry, a = 0.5) { c.fillStyle = `rgba(255,255,255,${a})`; c.beginPath(); c.ellipse(x, y, rx, ry, -0.5, 0, TAU); c.fill(); }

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
    const a = -Math.PI / 2 + (i - 3.5) * 0.5 + Math.sin(t * 1.5 + i) * 0.05, back = i % 2 === 0;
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
  c.fillStyle = '#5c3a1a'; c.strokeStyle = '#2b1a0c'; c.lineWidth = 1.5; c.fillRect(x - 3, y - 26, 6, 26); c.strokeRect(x - 3, y - 26, 6, 26);
  c.fillStyle = '#495057'; c.fillRect(x - 6, y - 30, 12, 5);
  const f = Math.sin(t * 13) * 2 + Math.sin(t * 7.3) * 1.5;
  c.save(); c.globalCompositeOperation = 'lighter';
  const g = c.createRadialGradient(x, y - 40, 2, x, y - 40, 34); g.addColorStop(0, 'rgba(255,200,90,0.55)'); g.addColorStop(1, 'rgba(255,160,40,0)'); c.fillStyle = g; c.beginPath(); c.arc(x, y - 40, 34, 0, TAU); c.fill(); c.restore();
  c.fillStyle = '#ff922b'; c.beginPath(); c.moveTo(x - 7, y - 30); c.quadraticCurveTo(x - 8, y - 44, x + f * 0.5, y - 52 - f); c.quadraticCurveTo(x + 8, y - 42, x + 7, y - 30); c.closePath(); c.fill();
  c.fillStyle = '#ffe066'; c.beginPath(); c.moveTo(x - 3.5, y - 30); c.quadraticCurveTo(x - 4, y - 40, x + f * 0.3, y - 44 - f * 0.6); c.quadraticCurveTo(x + 4, y - 38, x + 3.5, y - 30); c.closePath(); c.fill();
}

// ---------- Akademie-Hütte ----------
function hubHut(c, x, y, t, hot) {
  c.save(); c.translate(x, y); if (hot) { c.translate(0, -4); c.scale(1.03, 1.03); }
  hShadow(c, 30, 8, 150, 26, 0.28);
  // Pfahlplattform
  const wood = '#b97a3e';
  oBox(c, -112, 4, 210, 14, 46, '#a86e36');
  for (const px of [-104, -20, 70]) oBox(c, px, 20, 12, 18, 8, '#7a4a1e', { noTop: true });
  // Wände
  oBox(c, -96, -10, 176, 106, 52, '#f0b35c');
  c.strokeStyle = 'rgba(120,70,20,0.35)'; c.lineWidth = 2;
  for (let i = 1; i < 7; i++) { c.beginPath(); c.moveTo(-96, -10 - i * 15); c.lineTo(80, -10 - i * 15); c.stroke(); c.beginPath(); c.moveTo(80, -10 - i * 15); c.lineTo(80 + 28.6, -10 - i * 15 - 19.8); c.stroke(); }
  for (const bx of [-96, 76]) { c.fillStyle = '#8a5527'; c.fillRect(bx, -116, 6, 106); }
  // Tür mit Bogen
  c.fillStyle = '#e9c48c'; c.strokeStyle = '#5c3a1a'; c.lineWidth = 2.5;
  c.beginPath(); c.moveTo(-30, -10); c.lineTo(-30, -58); c.arc(-6, -58, 24, Math.PI, 0); c.lineTo(18, -10); c.closePath(); c.fill(); c.stroke();
  const dg = c.createLinearGradient(-24, -80, 14, -10); dg.addColorStop(0, '#9b5e2a'); dg.addColorStop(1, '#6b3d14');
  c.fillStyle = dg; c.beginPath(); c.moveTo(-24, -10); c.lineTo(-24, -58); c.arc(-6, -58, 18, Math.PI, 0); c.lineTo(12, -10); c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = 'rgba(40,20,5,0.4)'; c.lineWidth = 1.5; for (const lx of [-12, 0]) { c.beginPath(); c.moveTo(lx, -12); c.lineTo(lx, -72); c.stroke(); }
  c.fillStyle = '#ffd43b'; c.beginPath(); c.arc(6, -38, 3, 0, TAU); c.fill();
  // Fenster mit warmem Licht und Blumenkasten
  for (const wx of [-80, 34]) {
    c.fillStyle = '#e9c48c'; c.strokeStyle = '#5c3a1a'; c.lineWidth = 2.5; roundRect(c, wx - 3, -92, 42, 38, 6); c.fill(); c.stroke();
    const wg = c.createLinearGradient(wx, -88, wx, -58); wg.addColorStop(0, '#fff3bf'); wg.addColorStop(1, `rgb(255,${190 + Math.sin(t * 2 + wx) * 20 | 0},90)`);
    c.fillStyle = wg; roundRect(c, wx + 2, -87, 32, 28, 4); c.fill();
    c.strokeStyle = '#5c3a1a'; c.lineWidth = 2; c.beginPath(); c.moveTo(wx + 18, -87); c.lineTo(wx + 18, -59); c.moveTo(wx + 2, -73); c.lineTo(wx + 34, -73); c.stroke();
    oBox(c, wx - 5, -50, 46, 7, 6, '#8a5527');
    for (let i = 0; i < 4; i++) hubFlower(c, wx + 3 + i * 11, -60, ['#ff6b8a', '#fff', '#b197fc', '#ffd43b'][i], t, 0.8);
  }
  // Strohdach mit Überstand (Vorderseite und Seite)
  const thatch = '#eab04a', tE = edgeC(thatch);
  const fx0 = -128, fx1 = 112, fy = -112, top = [-8, -222], dx = 32, dy = -22;
  poly2(c, [[fx1, fy], [fx1 + dx, fy + dy], [top[0] + dx, top[1] + dy], top], rightC(thatch), tE, 3);
  const rg = c.createLinearGradient(0, -222, 0, -110); rg.addColorStop(0, mix(thatch, HLT, 0.3)); rg.addColorStop(1, thatch);
  poly2(c, [[fx0, fy], [fx1, fy], top], rg, tE, 3);
  c.strokeStyle = mix(thatch, SHD, 0.35); c.lineWidth = 2;
  for (let i = 0; i < 16; i++) { const k = i / 15, bx = fx0 + (fx1 - fx0) * k; c.beginPath(); c.moveTo(top[0] + (bx - top[0]) * 0.15, top[1] + (fy - top[1]) * 0.15); c.lineTo(bx, fy - 2); c.stroke(); }
  for (let r = 1; r < 4; r++) { const k = r / 4; c.beginPath(); c.moveTo(top[0] + (fx0 - top[0]) * k, top[1] + (fy - top[1]) * k); c.lineTo(top[0] + (fx1 - top[0]) * k, top[1] + (fy - top[1]) * k); c.stroke(); }
  c.fillStyle = mix(thatch, HLT, 0.15); c.strokeStyle = tE; c.lineWidth = 2;
  for (let i = 0; i < 13; i++) { const bx = fx0 + i * 20; c.beginPath(); c.moveTo(bx, fy - 1); c.quadraticCurveTo(bx + 10, fy + 14, bx + 20, fy - 1); c.fill(); c.stroke(); }
  // Schild mit Doktorhut
  c.save(); c.translate(-8, -168); c.rotate(Math.sin(t * 1.4) * 0.04);
  c.strokeStyle = '#5c3a1a'; c.lineWidth = 2; c.beginPath(); c.moveTo(-20, -30); c.lineTo(-16, -20); c.moveTo(20, -30); c.lineTo(16, -20); c.stroke();
  oBox(c, -34, 20, 68, 42, 6, '#fff4e0');
  c.fillStyle = '#2b2f4a'; c.beginPath(); c.moveTo(-20, -2); c.lineTo(0, -12); c.lineTo(20, -2); c.lineTo(0, 8); c.closePath(); c.fill();
  c.fillRect(-10, 2, 20, 9); c.strokeStyle = '#fab005'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(16, -3); c.quadraticCurveTo(19, 6, 17, 12); c.stroke();
  c.restore();
  // Bücherstapel und Laterne
  for (let i = 0; i < 3; i++) oBox(c, 92 - i * 2, 4 - i * 7, 26, 7, 14, ['#e5484d', '#3b82f6', '#40c057'][i], { edge: '#2b1a3a' });
  c.restore();
}

// ---------- Stadttor mit Leuchtturm ----------
function hubGate(c, x, y, t, hot) {
  c.save(); c.translate(x, y); if (hot) { c.translate(0, -4); c.scale(1.03, 1.03); }
  hShadow(c, 40, 8, 175, 28, 0.28);
  // Leuchtturm hinten rechts
  const lx = 92, lb = -30, lh = 240;
  hShadow(c, lx + 20, lb + 2, 40, 9, 0.2);
  c.save();
  const lt = [[lx - 28, lb], [lx - 17, lb - lh], [lx + 17, lb - lh], [lx + 28, lb]];
  poly2(c, lt, '#fbfbfb', null); c.beginPath(); c.moveTo(lt[0][0], lt[0][1]); for (const p of lt.slice(1)) c.lineTo(p[0], p[1]); c.closePath(); c.clip();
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
  const g = c.createRadialGradient(bx, by, 2, bx, by, 300); g.addColorStop(0, 'rgba(255,245,170,0.5)'); g.addColorStop(1, 'rgba(255,245,170,0)');
  c.fillStyle = g; c.beginPath(); c.moveTo(bx, by); c.arc(bx, by, 300, a - 0.12, a + 0.12); c.closePath(); c.fill();
  const g2 = c.createRadialGradient(bx, by, 0, bx, by, 26); g2.addColorStop(0, 'rgba(255,252,210,0.95)'); g2.addColorStop(1, 'rgba(255,250,200,0)'); c.fillStyle = g2; c.beginPath(); c.arc(bx, by, 26, 0, TAU); c.fill();
  c.restore();
  // Kuppel der Panzerhalle hinter der Mauer
  const dome = '#4fc25a';
  const dgr = c.createRadialGradient(-64, -170, 6, -44, -120, 80); dgr.addColorStop(0, mix(dome, HLT, 0.6)); dgr.addColorStop(0.5, dome); dgr.addColorStop(1, rightC(dome));
  c.fillStyle = dgr; c.beginPath(); c.ellipse(-44, -120, 62, 56, 0, Math.PI, 0); c.closePath(); c.fill(); c.strokeStyle = edgeC(dome); c.lineWidth = 2.5; c.stroke();
  c.save(); c.beginPath(); c.ellipse(-44, -120, 62, 56, 0, Math.PI, 0); c.closePath(); c.clip(); c.strokeStyle = mix(dome, SHD, 0.45); c.lineWidth = 2.5;
  for (let i = -2; i <= 2; i++) { c.beginPath(); c.ellipse(-44 + i * 24, -120, 12, 58, 0, Math.PI, 0); c.stroke(); } c.beginPath(); c.ellipse(-44, -122, 62, 30, 0, Math.PI, 0); c.stroke(); c.restore();
  gloss(c, -68, -158, 10, 5, 0.6);
  const [fx, fy] = [-44, -176]; c.strokeStyle = '#4a4458'; c.lineWidth = 3; c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx, fy - 36); c.stroke();
  c.fillStyle = '#ff6b6b'; c.strokeStyle = edgeC('#ff6b6b'); c.lineWidth = 1.5; c.beginPath(); c.moveTo(fx, fy - 36); for (let i = 0; i <= 8; i++) c.lineTo(fx + i * 4, fy - 36 + Math.sin(t * 6 + i) * 2 * i / 8); for (let i = 8; i >= 0; i--) c.lineTo(fx + i * 4, fy - 22 + Math.sin(t * 6 + i) * 2 * i / 8); c.closePath(); c.fill(); c.stroke();
  // Mauer
  const stone = '#c5ccd6';
  oBox(c, -150, 0, 210, 104, 40, stone);
  c.strokeStyle = 'rgba(70,70,110,0.28)'; c.lineWidth = 1.5;
  for (let r = 0; r < 5; r++) for (let i = 0; i < 8; i++) c.strokeRect(-150 + i * 27 + (r % 2) * 13 - 13, -104 + r * 21, 27, 21);
  c.save(); c.beginPath(); c.rect(-150, -104, 210, 104); c.clip(); c.restore();
  for (let i = 0; i < 6; i++) oBox(c, -150 + i * 38, -104, 22, 18, 40, stone);
  // Tor
  c.fillStyle = '#7d8590'; c.strokeStyle = edgeC(stone); c.lineWidth = 3;
  c.beginPath(); c.moveTo(-92, 0); c.lineTo(-92, -54); c.arc(-56, -54, 36, Math.PI, 0); c.lineTo(-20, 0); c.closePath(); c.fill(); c.stroke();
  const gd = c.createLinearGradient(-86, -90, -26, 0); gd.addColorStop(0, '#9b5e2a'); gd.addColorStop(1, '#5c3414');
  c.fillStyle = gd; c.beginPath(); c.moveTo(-86, 0); c.lineTo(-86, -54); c.arc(-56, -54, 30, Math.PI, 0); c.lineTo(-26, 0); c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = '#343a40'; c.lineWidth = 3; for (const hy of [-22, -56]) { c.beginPath(); c.moveTo(-86, hy); c.lineTo(-26, hy); c.stroke(); }
  c.strokeStyle = 'rgba(30,15,5,0.45)'; c.lineWidth = 1.5; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(-86 + i * 15, 0); c.lineTo(-86 + i * 15, -80); c.stroke(); }
  c.fillStyle = '#ffd43b'; c.beginPath(); c.arc(-62, -30, 3, 0, TAU); c.arc(-50, -30, 3, 0, TAU); c.fill();
  // Banner mit Panzer-Wappen
  for (const [bx, col] of [[-136, '#2f9e44'], [24, '#1c7ed6']]) {
    const sw = Math.sin(t * 2 + bx) * 2;
    poly2(c, [[bx, -96], [bx + 26, -96], [bx + 26 + sw, -40], [bx + 13 + sw, -50], [bx + sw, -40]], col, edgeC(col));
    c.fillStyle = '#ffd43b'; c.beginPath(); c.arc(bx + 13 + sw * 0.5, -74, 7, 0, TAU); c.fill();
    c.strokeStyle = '#a07400'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(bx + 9 + sw * 0.5, -74); c.lineTo(bx + 17 + sw * 0.5, -74); c.moveTo(bx + 13 + sw * 0.5, -78); c.lineTo(bx + 13 + sw * 0.5, -70); c.stroke();
  }
  torch(c, -112, 4, t); torch(c, 0, 4, t + 1.3);
  c.restore();
}

// ---------- Brunnen mit Schildkröten-Statue ----------
function hubFountain(c, x, y, t) {
  c.save(); c.translate(x, y);
  hShadow(c, 10, 10, 150, 36, 0.28);
  const stone = '#d8d2c6';
  // unteres Becken
  const sg = c.createLinearGradient(-130, 0, 130, 0); sg.addColorStop(0, mix(stone, HLT, 0.3)); sg.addColorStop(0.5, stone); sg.addColorStop(1, rightC(stone));
  c.fillStyle = sg; c.beginPath(); c.ellipse(0, 0, 130, 34, 0, 0, Math.PI); c.lineTo(-130, -20); c.ellipse(0, -20, 130, 34, 0, Math.PI, 0, true); c.closePath(); c.fill();
  c.strokeStyle = edgeC(stone); c.lineWidth = 2.5; c.stroke();
  c.strokeStyle = 'rgba(90,80,110,0.25)'; c.lineWidth = 1.5; for (let i = -5; i <= 5; i++) { const px = i * 24; c.beginPath(); c.moveTo(px, 32 * Math.sqrt(Math.max(0, 1 - (px / 130) ** 2))); c.lineTo(px, -20 + 32 * Math.sqrt(Math.max(0, 1 - (px / 130) ** 2))); c.stroke(); }
  c.fillStyle = topC(stone); c.beginPath(); c.ellipse(0, -20, 130, 34, 0, 0, TAU); c.fill(); c.strokeStyle = edgeC(stone); c.lineWidth = 2.5; c.stroke();
  const wg = c.createLinearGradient(0, -48, 0, 8); wg.addColorStop(0, '#9be7f7'); wg.addColorStop(1, '#1ca3c9');
  c.fillStyle = wg; c.beginPath(); c.ellipse(0, -18, 114, 26, 0, 0, TAU); c.fill();
  c.save(); c.beginPath(); c.ellipse(0, -18, 114, 26, 0, 0, TAU); c.clip();
  c.strokeStyle = 'rgba(255,255,255,0.65)'; c.lineWidth = 2;
  for (let i = 0; i < 4; i++) { const k = ((t * 0.45 + i / 4) % 1); c.globalAlpha = 1 - k; c.beginPath(); c.ellipse(0, -18, 24 + k * 100, 6 + k * 22, 0, 0, TAU); c.stroke(); }
  c.globalAlpha = 1; c.fillStyle = 'rgba(255,255,255,0.25)'; c.beginPath(); c.ellipse(-50, -28, 30, 5, 0, 0, TAU); c.fill();
  c.restore();
  // Sockel
  oBox(c, -30, -24, 60, 70, 20, '#c8c1b3');
  oBox(c, -42, -94, 84, 12, 26, '#d8d2c6');
  c.fillStyle = '#c9a227'; roundRect(c, -18, -64, 36, 14, 3); c.fill(); c.strokeStyle = edgeC('#c9a227'); c.lineWidth = 1.5; c.stroke();
  // Statue
  c.save(); c.translate(0, -140);
  const st = '#c9d0d8', dk = edgeC(st);
  const fl = (fx, fy, r) => { c.save(); c.translate(fx, fy); c.rotate(r); const g = c.createLinearGradient(-20, -10, 20, 10); g.addColorStop(0, topC(st)); g.addColorStop(1, rightC(st)); c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, 23, 11, 0, 0, TAU); c.fill(); c.strokeStyle = dk; c.lineWidth = 2.5; c.stroke(); c.restore(); };
  fl(-44, -18, -0.9); fl(44, -18, 0.9); fl(-48, 22, -0.5); fl(48, 22, 0.5);
  const hg = c.createRadialGradient(-8, -54, 3, 0, -46, 26); hg.addColorStop(0, mix(st, HLT, 0.5)); hg.addColorStop(1, rightC(st));
  c.fillStyle = hg; c.beginPath(); c.arc(0, -48, 23, 0, TAU); c.fill(); c.strokeStyle = dk; c.lineWidth = 2.5; c.stroke();
  c.fillStyle = dk; c.beginPath(); c.arc(-8, -52, 3.2, 0, TAU); c.arc(8, -52, 3.2, 0, TAU); c.fill();
  c.strokeStyle = dk; c.lineWidth = 2; c.beginPath(); c.arc(0, -44, 8, 0.25, Math.PI - 0.25); c.stroke();
  const shg = c.createRadialGradient(-18, -10, 4, 0, 6, 62); shg.addColorStop(0, mix(st, HLT, 0.55)); shg.addColorStop(0.6, st); shg.addColorStop(1, rightC(st));
  c.fillStyle = shg; c.beginPath(); c.ellipse(0, 6, 52, 42, 0, Math.PI, 0); c.quadraticCurveTo(52, 32, 0, 34); c.quadraticCurveTo(-52, 32, -52, 6); c.fill(); c.strokeStyle = dk; c.lineWidth = 2.5; c.stroke();
  c.strokeStyle = mix(st, SHD, 0.4); c.lineWidth = 2.2;
  c.beginPath(); c.moveTo(-15, -28); c.lineTo(15, -28); c.lineTo(23, -6); c.lineTo(0, 9); c.lineTo(-23, -6); c.closePath(); c.stroke();
  for (const [a, b, cc, d] of [[-23, -6, -48, -1], [23, -6, 48, -1], [0, 9, 0, 32], [-15, -28, -32, -23], [15, -28, 32, -23], [-23, -6, -30, 26], [23, -6, 30, 26]]) { c.beginPath(); c.moveTo(a, b); c.lineTo(cc, d); c.stroke(); }
  gloss(c, -24, -18, 12, 5, 0.55);
  c.fillStyle = 'rgba(105,200,95,0.7)'; c.beginPath(); c.ellipse(-34, 24, 11, 4, 0.3, 0, TAU); c.ellipse(28, -28, 8, 3, -0.4, 0, TAU); c.fill();
  c.restore();
  // Wasserstrahlen
  for (let s = -1; s <= 1; s += 2) {
    c.strokeStyle = 'rgba(200,240,255,0.75)'; c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(s * 14, -186); c.quadraticCurveTo(s * 60, -240, s * 92, -40); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 2; c.stroke(); c.lineCap = 'butt';
    for (let i = 0; i < 8; i++) { const k = (t * 1.1 + i / 8) % 1, px = s * (14 + k * 78), py = -186 + (-108 * k + 254 * k * k) * 1; c.fillStyle = `rgba(255,255,255,${0.9 - k * 0.5})`; c.beginPath(); c.arc(px, py, 3.2 - k, 0, TAU); c.fill(); }
    for (let i = 0; i < 3; i++) { const k = (t * 1.6 + i / 3) % 1; c.strokeStyle = `rgba(255,255,255,${0.8 * (1 - k)})`; c.lineWidth = 1.5; c.beginPath(); c.ellipse(s * 92, -32, 4 + k * 14, 1.5 + k * 4, 0, 0, TAU); c.stroke(); }
  }
  c.restore();
}

// ---------- Schatzkiste ----------
function hubChest(c, x, y, t, hot, glow) {
  c.save(); c.translate(x, y); if (hot) c.scale(1.08, 1.08);
  if (glow) { c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(0, -34, 4, 0, -34, 100); g.addColorStop(0, `rgba(255,220,80,${0.45 + Math.sin(t * 4) * 0.15})`); g.addColorStop(1, 'rgba(255,220,80,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, -34, 100, 0, TAU); c.fill(); c.restore(); }
  hShadow(c, 8, 4, 62, 13, 0.3);
  const wood = '#b8742f', band = '#ffcf3a';
  oBox(c, -50, 0, 92, 46, 30, wood);
  for (const bx of [-36, 20]) { oBox(c, bx, 0, 8, 46, 30, band, { noTop: true }); }
  const lid = glow ? Math.max(0, Math.sin(t * 2.2)) * 7 : 0;
  c.save(); c.translate(-50, -46); c.rotate(-lid * 0.012);
  const lg = c.createLinearGradient(0, -36, 0, 0); lg.addColorStop(0, mix(wood, HLT, 0.3)); lg.addColorStop(1, wood);
  c.fillStyle = rightC(wood); c.strokeStyle = edgeC(wood); c.lineWidth = 2.5;
  c.beginPath(); c.moveTo(92, 0); c.lineTo(92 + 16.5, -11.4); c.quadraticCurveTo(62 + 16.5, -52, 46 + 16.5, -46); c.lineTo(46, -36); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = lg; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(46, -50, 92, 0); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = band; c.strokeStyle = edgeC(band); c.lineWidth = 2;
  for (const bx of [14, 70]) { c.beginPath(); c.moveTo(bx, -2); c.quadraticCurveTo(bx + 4, -30, bx + 6, -36); c.lineTo(bx + 14, -36); c.quadraticCurveTo(bx + 12, -30, bx + 8, -2); c.closePath(); c.fill(); c.stroke(); }
  c.restore();
  oBox(c, -12, -22, 20, 20, 4, band);
  c.fillStyle = '#3d2410'; c.beginPath(); c.arc(-2, -14, 3, 0, TAU); c.fill();
  if (glow) { c.save(); c.globalCompositeOperation = 'lighter'; const bg = c.createLinearGradient(0, -48, 0, -120); bg.addColorStop(0, 'rgba(255,220,110,0.35)'); bg.addColorStop(1, 'rgba(255,220,110,0)'); c.fillStyle = bg; c.beginPath(); c.moveTo(-36, -48); c.lineTo(-52, -120); c.lineTo(44, -120); c.lineTo(32, -48); c.closePath(); c.fill(); c.restore(); for (let i = 0; i < 4; i++) { const q = t * 2 + i * 1.6; drawStar(c, Math.cos(q) * 44, -74 + Math.sin(q * 1.3) * 18, 5, '#fff3bf', q, 5, 0.45); } }
  c.restore();
}

// ---------- Szene ----------
const Hub = {
  view: { s: 1, ox: 0, oy: 0, dpr: 1 }, hover: null, last: 0,
  walkers: [
    { k: 'dart', x: 470, y: 568, v: 34, tiers: [2, 0, 0], seed: 1 },
    { k: 'boomer', x: 820, y: 590, v: -26, tiers: [0, 3, 0], seed: 2 },
    { k: 'wizard', x: 640, y: 612, v: 18, tiers: [0, 0, 2], seed: 3 },
  ],
  butterflies: [0, 1, 2, 3].map(i => ({ x: 300 + i * 220, y: 380 + (i % 2) * 60, ph: i * 1.7, col: ['#ff8fab', '#ffd43b', '#74c0fc', '#b197fc'][i] })),
  motes: Array.from({ length: 26 }, (_, i) => ({ x: rnd(i) * HW, y: rnd(i + 40) * 520, s: 1 + rnd(i + 80) * 2, v: 6 + rnd(i + 9) * 10 })),
  layout() {
    return this.view.portrait
      ? { acad: [478, 640, 0.6], city: [820, 640, 0.58], chest: [640, 668, 0.75] }
      : { acad: [270, 480, 1], city: [1000, 480, 1], chest: [440, 590, 1] };
  },
  spots() {
    const Lo = this.layout(), sp = (id, w, h, tip, go) => ({ id, x: Lo[id][0], y: Lo[id][1], w: w * Lo[id][2], h: h * Lo[id][2], tip, go });
    return [
      sp('acad', 280, 250, 'Akademie', () => Academy.open()),
      sp('city', 320, 330, 'Schildi-Stadt', () => City.open()),
      sp('chest', 130, 100, 'Tägliche Herausforderung', () => UI.openDaily()),
      { id: 'statue', x: 640, y: 470, w: 260, h: 270, tip: 'Spielen', go: () => UI.showMaps() },
    ];
  },
  fit() {
    const cv = $('title-bg'), w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    const portrait = h > w;
    const s = Math.max(w / HW, (h / HH) * (portrait ? 0.62 : 1));
    this.view = { s, ox: (w - HW * s) / 2, oy: h - HH * s - (portrait ? h * 0.12 : 0), dpr, w, h, portrait };
  },
  toScene(e) { const r = $('title-bg').getBoundingClientRect(), V = this.view; return [(e.clientX - r.left - V.ox) / V.s, (e.clientY - r.top - V.oy) / V.s]; },
  hit(x, y) { let best = null; for (const s of this.spots()) if (Math.abs(x - s.x) < s.w / 2 && y < s.y + 30 && y > s.y - s.h) best = s; return best; },
  init() {
    const cv = $('title-bg');
    cv.addEventListener('pointermove', e => {
      const [x, y] = this.toScene(e), s = this.hit(x, y);
      this.hover = s ? s.id : null; cv.style.cursor = s ? 'pointer' : 'default';
      const tip = $('hub-tip');
      if (s && e.pointerType === 'mouse') { const V = this.view; tip.textContent = s.tip; tip.style.left = (V.ox + s.x * V.s) + 'px'; tip.style.top = (V.oy + (s.y - s.h - 10) * V.s) + 'px'; tip.classList.remove('hidden'); }
      else tip.classList.add('hidden');
    });
    cv.addEventListener('pointerleave', () => { this.hover = null; $('hub-tip').classList.add('hidden'); });
    cv.addEventListener('pointerdown', e => { const [x, y] = this.toScene(e), s = this.hit(x, y); if (s) { Sound.init(); $('hub-tip').classList.add('hidden'); s.go(); } });
    window.addEventListener('resize', () => this.fit());
    $('t-daily').onclick = () => { Sound.init(); UI.openDaily(); };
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
    $('hub-ic-acad').appendChild(towerIcon('wizard', 84, [0, 3, 0]));
    const ci = document.createElement('canvas'); ci.width = 168; ci.height = 168;
    const cx = ci.getContext('2d'); cx.scale(2, 2);
    const [px, py] = P(0, 0);
    cx.translate(42, 66); cx.scale(0.72, 0.72); cx.translate(-px, -py);
    drawPlotBuilding(cx, 'hall', 3, 0, 0, 0);
    $('hub-ic-city').appendChild(ci);
    UI.buildProfile();
    this.fit();
    this.last = performance.now();
    requestAnimationFrame(n => this.frame(n));
  },
  frame(now) {
    requestAnimationFrame(n => this.frame(n));
    if ($('title').classList.contains('hidden')) return;
    const dt = Math.min(0.1, (now - this.last) / 1000); this.last = now;
    const cv = $('title-bg');
    if (cv.width !== Math.round(cv.clientWidth * this.view.dpr) || cv.height !== Math.round(cv.clientHeight * this.view.dpr)) this.fit();
    const c = cv.getContext('2d'), V = this.view, t = now / 1000;
    c.setTransform(V.dpr, 0, 0, V.dpr, 0, 0);
    const sky = c.createLinearGradient(0, 0, 0, V.h);
    sky.addColorStop(0, '#3fb6f2'); sky.addColorStop(0.45, '#9fe2ff'); sky.addColorStop(0.75, '#e4f8ff'); sky.addColorStop(1, '#1aa6d8');
    c.fillStyle = sky; c.fillRect(0, 0, V.w, V.h);
    c.setTransform(V.s * V.dpr, 0, 0, V.s * V.dpr, V.ox * V.dpr, V.oy * V.dpr);
    this.draw(c, t, dt);
    // Vignette in Bildschirm-Koordinaten
    c.setTransform(V.dpr, 0, 0, V.dpr, 0, 0);
    const vg = c.createRadialGradient(V.w / 2, V.h * 0.55, Math.min(V.w, V.h) * 0.35, V.w / 2, V.h * 0.55, Math.max(V.w, V.h) * 0.8);
    vg.addColorStop(0, 'rgba(29,20,51,0)'); vg.addColorStop(1, 'rgba(29,20,51,0.35)');
    c.fillStyle = vg; c.fillRect(0, 0, V.w, V.h);
  },
  draw(c, t, dt) {
    const L = -900, R = HW + 900;
    // Sonne mit Strahlen
    c.save(); c.globalCompositeOperation = 'lighter';
    const sg = c.createRadialGradient(SUN.x, SUN.y, 10, SUN.x, SUN.y, 420); sg.addColorStop(0, 'rgba(255,250,220,0.9)'); sg.addColorStop(0.15, 'rgba(255,240,190,0.45)'); sg.addColorStop(1, 'rgba(255,240,190,0)');
    c.fillStyle = sg; c.beginPath(); c.arc(SUN.x, SUN.y, 420, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,250,225,0.08)';
    for (let i = 0; i < 7; i++) { const a = 0.25 + i * 0.22 + Math.sin(t * 0.2 + i) * 0.03; c.beginPath(); c.moveTo(SUN.x, SUN.y); c.lineTo(SUN.x + Math.cos(a - 0.05) * 1400, SUN.y + Math.sin(a - 0.05) * 1400); c.lineTo(SUN.x + Math.cos(a + 0.05) * 1400, SUN.y + Math.sin(a + 0.05) * 1400); c.closePath(); c.fill(); }
    c.restore();
    // Wolken mit violetter Unterseite
    for (let i = 0; i < 7; i++) {
      const x = ((i * 260 + t * (6 + i % 3 * 3)) % (HW + 700)) - 350, y = 50 + (i % 3) * 46, s = 0.8 + (i % 2) * 0.5;
      c.save(); c.translate(x, y); c.scale(s, s);
      c.fillStyle = '#d7d4f2'; c.beginPath(); c.arc(0, 8, 26, 0, TAU); c.arc(34, -4, 34, 0, TAU); c.arc(72, 8, 26, 0, TAU); c.arc(36, 14, 30, 0, TAU); c.fill();
      c.fillStyle = '#ffffff'; c.beginPath(); c.arc(0, 2, 24, 0, TAU); c.arc(34, -10, 32, 0, TAU); c.arc(70, 2, 23, 0, TAU); c.fill();
      c.restore();
    }
    // Ferne: Meer am Horizont und Inseln im Dunst
    const hz = c.createLinearGradient(0, 270, 0, 360); hz.addColorStop(0, '#9fdcf0'); hz.addColorStop(1, '#5cc7e6');
    c.fillStyle = hz; c.fillRect(L, 280, R - L, 120);
    c.fillStyle = 'rgba(255,255,255,0.5)'; for (let i = 0; i < 14; i++) { const x = (rnd(i) * HW * 1.6) - 150 + Math.sin(t * 0.6 + i) * 8; c.fillRect(x, 292 + rnd(i + 3) * 40, 16 + rnd(i + 5) * 22, 2); }
    // Schildkröten-Berg in der Ferne
    const far = haze('#4fa36e', 0.55);
    c.fillStyle = far; c.beginPath(); c.ellipse(640, 300, 280, 110, 0, Math.PI, 0); c.fill();
    c.fillStyle = haze('#3e8d5c', 0.55); c.beginPath(); c.arc(640, 200, 62, 0, TAU); c.fill();
    c.fillStyle = haze('#2f6e48', 0.5); c.beginPath(); c.arc(618, 192, 8, 0, TAU); c.arc(662, 192, 8, 0, TAU); c.fill();
    c.strokeStyle = haze('#2f6e48', 0.55); c.lineWidth = 3; c.beginPath(); c.ellipse(640, 300, 200, 70, 0, Math.PI, 0); c.stroke();
    c.fillStyle = 'rgba(220,245,255,0.65)'; for (let i = 0; i < 5; i++) { const k = (t * 0.6 + i / 5) % 1; c.fillRect(700 + Math.sin(i) * 3, 230 + k * 60, 4, 10); }
    // Dschungel-Hügel mit Dunst nach hinten
    const hills = [['#5bc275', 330, 0.9, 0.45], ['#45b25e', 370, 1.2, 0.25], ['#33a04a', 410, 1.6, 0.08]];
    hills.forEach(([col, base, f, hzk], hi) => {
      const cc = haze(col, hzk);
      const g = c.createLinearGradient(0, base - 70, 0, base + 60); g.addColorStop(0, mix(cc, HLT, 0.15)); g.addColorStop(1, mix(cc, SHD, 0.2));
      c.fillStyle = g; c.beginPath(); c.moveTo(L, HH);
      for (let x = L; x <= R; x += 30) c.lineTo(x, base - 30 - Math.sin(x * 0.008 * f + f) * 28 - Math.sin(x * 0.021 + f * 3) * 12);
      c.lineTo(R, HH); c.closePath(); c.fill();
      for (let i = 0; i < 9; i++) hubPalm(c, -260 + i * 200 + hi * 70 + (i % 2) * 30, base + 10 + (i % 3) * 6, 0.42 + hi * 0.1, t, i % 2 ? 1 : -1, hzk);
    });
    // Meer vorne
    const sea = c.createLinearGradient(0, 600, 0, HH); sea.addColorStop(0, '#45d4e6'); sea.addColorStop(1, '#0f8fb0');
    c.fillStyle = sea; c.fillRect(L, 610, R - L, 400);
    // Insel: Strand mit Schaum, Graskante, Gras
    c.fillStyle = '#c9a15c'; c.beginPath(); c.ellipse(640, 572, 770, 172, 0, 0, TAU); c.fill();
    const sand = c.createLinearGradient(0, 420, 0, 740); sand.addColorStop(0, '#fff0c2'); sand.addColorStop(1, '#f2cf86');
    c.fillStyle = sand; c.beginPath(); c.ellipse(640, 564, 765, 168, 0, 0, TAU); c.fill();
    c.save(); c.setLineDash([22, 14]); c.lineDashOffset = -t * 14; c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 5;
    c.beginPath(); c.ellipse(640, 574 + Math.sin(t * 1.4) * 3, 790, 182, 0, 0.12, Math.PI - 0.12); c.stroke(); c.restore();
    c.fillStyle = '#3e9a2c'; c.beginPath(); c.ellipse(640, 540, 705, 152, 0, 0, TAU); c.fill();
    const grass = c.createLinearGradient(0, 390, 0, 680); grass.addColorStop(0, '#a6e34a'); grass.addColorStop(1, '#5fbe36');
    c.fillStyle = grass; c.beginPath(); c.ellipse(640, 532, 700, 148, 0, 0, TAU); c.fill();
    for (let i = 0; i < 120; i++) { const a = rnd(i) * TAU, r = Math.sqrt(rnd(i + 7)); const x = 640 + Math.cos(a) * 680 * r, y = 532 + Math.sin(a) * 140 * r; if (Math.abs(x - 640) < 340 && Math.abs(y - 528) < 96 * Math.sqrt(1 - ((x - 640) / 340) ** 2)) continue; c.strokeStyle = rnd(i + 2) < 0.5 ? '#4aa82e' : '#c3ef72'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x - 3, y); c.lineTo(x - 1.5, y - 6); c.moveTo(x, y); c.lineTo(x + 0.6, y - 7); c.moveTo(x + 3, y); c.lineTo(x + 3.6, y - 5); c.stroke(); }
    // Steinplatz mit Pflaster
    c.fillStyle = '#9e9583'; c.beginPath(); c.ellipse(640, 532, 342, 100, 0, 0, TAU); c.fill();
    const pg = c.createRadialGradient(560, 490, 20, 640, 530, 360); pg.addColorStop(0, '#f6efe0'); pg.addColorStop(1, '#d8cdb6');
    c.fillStyle = pg; c.beginPath(); c.ellipse(640, 528, 336, 96, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(130,115,90,0.45)'; c.lineWidth = 1.5;
    for (let r = 1; r < 5; r++) { c.beginPath(); c.ellipse(640, 528, 336 * r / 5, 96 * r / 5, 0, 0, TAU); c.stroke(); }
    for (let r = 1; r < 5; r++) { const n = 8 + r * 6; for (let i = 0; i < n; i++) { const a = i * TAU / n + r * 0.3, r0 = 336 * (r - 1) / 5, r1 = 336 * r / 5; c.beginPath(); c.moveTo(640 + Math.cos(a) * r0, 528 + Math.sin(a) * r0 * 96 / 336); c.lineTo(640 + Math.cos(a) * r1, 528 + Math.sin(a) * r1 * 96 / 336); c.stroke(); } }
    // Zaun hinten
    for (let i = 0; i < 28; i++) {
      const a = Math.PI + 0.1 + i * (Math.PI - 0.2) / 27, x = 640 + Math.cos(a) * 650, y = 530 + Math.sin(a) * 136;
      if (Math.abs(x - 270) < 150 || Math.abs(x - 1010) < 175) continue;
      oBox(c, x - 6, y + 2, 12, 34, 6, '#b5793e');
      if (i < 27) { const a2 = Math.PI + 0.1 + (i + 1) * (Math.PI - 0.2) / 27, x2 = 640 + Math.cos(a2) * 650, y2 = 530 + Math.sin(a2) * 136; if (!(Math.abs(x2 - 270) < 150 || Math.abs(x2 - 1010) < 175)) { c.strokeStyle = '#7a4a1e'; c.lineWidth = 4; c.beginPath(); c.moveTo(x + 3, y - 22); c.lineTo(x2 - 3, y2 - 22); c.moveTo(x + 3, y - 10); c.lineTo(x2 - 3, y2 - 10); c.stroke(); } }
    }
    // Deko hinten
    hubBush(c, 110, 450, 1.25, '#4fc24a', t); hubBush(c, 1180, 450, 1.3, '#3fb54a', t); hubBush(c, 500, 432, 0.85, '#7fcf3a', t); hubBush(c, 790, 432, 0.9, '#4fc24a', t);
    hubRock(c, 905, 424, 0.8);
    // Hauptgebäude und Figuren, nach Tiefe sortiert
    const Lo = this.layout(), at = (k, fn) => ({ y: Lo[k][1], f: () => { const [x, y, sc] = Lo[k]; c.save(); c.translate(x, y); c.scale(sc, sc); fn(); c.restore(); } });
    const items = [
      at('acad', () => hubHut(c, 0, 0, t, this.hover === 'acad')),
      at('city', () => hubGate(c, 0, 0, t, this.hover === 'city')),
      { y: 476, f: () => hubFountain(c, 640, 476, t) },
      at('chest', () => hubChest(c, 0, 0, t, this.hover === 'chest', !Profile.d.daily[todayKey()])),
    ];
    for (const w of this.walkers) {
      w.x += w.v * dt; if (w.x > 900) w.v = -Math.abs(w.v); if (w.x < 480) w.v = Math.abs(w.v);
      items.push({ y: w.y, f: () => { hShadow(c, w.x, w.y + 6, 22, 7, 0.25); c.save(); c.translate(w.x, w.y - Math.abs(Math.sin(t * 7 + w.seed)) * 4); c.scale(1.5, 1.5); drawTurtle(c, 0, 0, w.v > 0 ? 0.2 : Math.PI - 0.2, w.k, w.tiers, t, { noPips: true, noShadow: true, seed: w.seed }); c.restore(); } });
    }
    items.sort((a, b) => a.y - b.y);
    for (const it of items) it.f();
    // Vordergrund: Blumen, Steine, Palmen als Rahmen
    for (let i = 0; i < 16; i++) hubFlower(c, 110 + i * 72 + (i % 3) * 12, 628 + (i % 2) * 18, ['#ff6b8a', '#ffd43b', '#ffffff', '#b197fc'][i % 4], t);
    hubRock(c, 170, 660, 1.3); hubRock(c, 1110, 668, 1.1, '#b8bfca');
    hubBush(c, 30, 640, 1.4, '#3fb54a', t); hubBush(c, 1250, 650, 1.5, '#4fc24a', t);
    hubPalm(c, 40, 690, 1.25, t, 1); hubPalm(c, 1240, 700, 1.3, t, -1);
    // Quallen im Wasser
    for (let i = 0; i < 3; i++) {
      const x = [140, 640, 1150][i] + Math.sin(t * 0.6 + i) * 30, y = 712 + Math.sin(t * 1.3 + i * 2) * 5;
      c.save(); c.translate(x, y); c.scale(1.25, 1.25); drawJelly(c, { t: ['red', 'blue', 'pink'][i], x: 0, y: 0, seed: i * 2, hp: 1, frozen: 0, slowT: 0 }, t); c.restore();
    }
    // Schmetterlinge und schwebende Lichtpunkte
    for (const b of this.butterflies) {
      b.ph += dt; const x = b.x + Math.sin(b.ph * 0.7) * 80, y = b.y + Math.sin(b.ph * 1.3) * 30, f = Math.abs(Math.sin(b.ph * 14));
      c.fillStyle = b.col; c.strokeStyle = edgeC(b.col); c.lineWidth = 1;
      c.beginPath(); c.ellipse(x - 4 * f, y, 5 * f + 1, 4, -0.4, 0, TAU); c.ellipse(x + 4 * f, y, 5 * f + 1, 4, 0.4, 0, TAU); c.fill(); c.stroke();
    }
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const m of this.motes) { m.y -= m.v * dt; m.x += Math.sin(t + m.y * 0.02) * 0.3; if (m.y < 0) { m.y = 560; m.x = Math.random() * HW; } c.fillStyle = `rgba(255,250,210,${0.25 + 0.2 * Math.sin(t * 2 + m.x)})`; c.beginPath(); c.arc(m.x, m.y, m.s, 0, TAU); c.fill(); }
    c.restore();
  },
};
Hub.init();
