'use strict';
// =====================================================================
// Schildi-Stadt: isometrische Insel, auf der man Gebäude ausbaut.
// Stil: weiche Formen, Licht von oben links, violett verschobene Schatten,
// Konturen in einer dunklen Variante der eigenen Farbe.
// =====================================================================

const CW = 1000, CH = 660;
const CT = { TW: 104, TH: 52, OX: 500, OY: 190 };
const CITY_PLOTS = [
  { k: 'bank', u: 0, v: 0 }, { k: 'markt', u: 2, v: 0 }, { k: 'leuchtturm', u: 4, v: 0 }, { k: 'werft', u: 6, v: 0 },
  { k: 'lazarett', u: 0, v: 2 }, { k: 'hall', u: 2, v: 2 }, { k: 'd_brunnen', u: 4, v: 2 }, { k: 'flugfeld', u: 6, v: 2 },
  { k: 'schmiede', u: 0, v: 4 }, { k: 'kaserne', u: 2, v: 4 }, { k: 'akademie', u: 4, v: 4 }, { k: 'sternwarte', u: 6, v: 4 },
  { k: 'zauber', u: 0, v: 6 }, { k: 'korallen', u: 2, v: 6 }, { k: 'd_park', u: 4, v: 6 }, { k: 'd_statue', u: 6, v: 6 },
];
const DECOR = {
  d_brunnen: { name: 'Muschelbrunnen', icon: '⛲', desc: 'Der Treffpunkt der Stadt. Hier erzählen sich die Schildkröten von ihren Siegen.' },
  d_park: { name: 'Seegraspark', icon: '🌳', desc: 'Ein ruhiger Park zum Sonnen nach einer langen Quallenwelle.' },
  d_statue: { name: 'Denkmal', icon: '🗿', desc: 'Zu Ehren der ersten Schildkröte, die je eine Qualle zum Platzen brachte.' },
};
const ISL = { a0: -1.4, a1: 7.4, cliff: 30 };

// ---------- Farben ----------
function hex2rgb(h) { h = h.replace('#', ''); if (h.length === 3) h = h.split('').map(x => x + x).join(''); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function mix(a, b, t) { const A = hex2rgb(a), B = hex2rgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); }
const SHD = '#3a2a6e', HLT = '#fff6d8', INKC = '#1d1433';
const topC = c => mix(c, HLT, 0.28), rightC = c => mix(c, SHD, 0.34), edgeC = c => mix(c, INKC, 0.62);
function rnd(i) { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

// ---------- Grundformen ----------
function P(u, v, z = 0) { return [CT.OX + (u - v) * CT.TW / 2, CT.OY + (u + v) * CT.TH / 2 - z]; }
function cpoly(c, pts, fill, stroke, lw = 1.6) {
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); }
}
function isoBox(c, u, v, hw, hd, z0, h, col, opt = {}) {
  const u0 = u - hw, u1 = u + hw, v0 = v - hd, v1 = v + hd, z1 = z0 + h, e = opt.edge || edgeC(col);
  cpoly(c, [P(u0, v1, z0), P(u1, v1, z0), P(u1, v1, z1), P(u0, v1, z1)], opt.left || col, e);
  cpoly(c, [P(u1, v0, z0), P(u1, v1, z0), P(u1, v1, z1), P(u1, v0, z1)], opt.right || rightC(col), e);
  if (!opt.noTop) cpoly(c, [P(u0, v0, z1), P(u1, v0, z1), P(u1, v1, z1), P(u0, v1, z1)], opt.top || topC(col), e);
  if (!opt.noBevel) { c.strokeStyle = 'rgba(255,255,255,0.45)'; c.lineWidth = 1.2; const a = P(u0 + 0.02, v1 - 0.02, z1 - 1), b = P(u1 - 0.02, v1 - 0.02, z1 - 1), d = P(u1 - 0.02, v0 + 0.02, z1 - 1); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(d[0], d[1]); c.stroke(); }
}
// Viereck auf der linken (L, Seite v+hd) oder rechten (R, Seite u+hw) Wand; s0..s1 entlang der Wand, z0..z1 Höhe
function faceQuad(c, side, u, v, hw, hd, s0, s1, z0, z1, fill, stroke = null, lw = 1) {
  let pts;
  if (side === 'L') { const a = u - hw + s0 * 2 * hw, b = u - hw + s1 * 2 * hw, vv = v + hd + 0.002; pts = [P(a, vv, z0), P(b, vv, z0), P(b, vv, z1), P(a, vv, z1)]; }
  else { const a = v - hd + s0 * 2 * hd, b = v - hd + s1 * 2 * hd, uu = u + hw + 0.002; pts = [P(uu, a, z0), P(uu, b, z0), P(uu, b, z1), P(uu, a, z1)]; }
  cpoly(c, pts, fill, stroke, lw);
}
function win(c, side, u, v, hw, hd, s0, s1, z0, z1, lit, frame = '#fff8e7') {
  const ds = (s1 - s0) * 0.16, dz = (z1 - z0) * 0.14;
  faceQuad(c, side, u, v, hw, hd, s0, s1, z0, z1, frame, 'rgba(40,30,70,0.55)');
  faceQuad(c, side, u, v, hw, hd, s0 + ds, s1 - ds, z0 + dz, z1 - dz, lit ? (side === 'L' ? '#ffe28a' : '#f2c95e') : (side === 'L' ? '#7cc4ff' : '#5aa3e6'));
  faceQuad(c, side, u, v, hw, hd, s0 - ds * 0.5, s1 + ds * 0.5, z0 - 2, z0, '#e9dcc0', 'rgba(40,30,70,0.4)');
}
function windowsRow(c, u, v, hw, hd, z0, h, n, lit, t, sides = 'LR', skipMid = false) {
  const rows = Math.max(1, Math.floor((h - 6) / 15));
  for (let r = 0; r < rows; r++) {
    const za = z0 + 7 + r * 15, zb = za + 8;
    for (let i = 0; i < n; i++) {
      if (skipMid && r === 0 && i === (n - 1) / 2) continue;
      const s0 = (i + 0.28) / n, s1 = (i + 0.72) / n;
      const on = lit && Math.sin(t * 0.5 + i * 2.1 + r * 3.3 + u) > -0.2;
      for (const sd of sides) win(c, sd, u, v, hw, hd, s0, s1, za, zb, on);
    }
  }
}
function door(c, u, v, hw, hd, z0, w = 0.22, h = 16, col = '#8a5527') {
  const s0 = 0.5 - w / (4 * hw), s1 = 0.5 + w / (4 * hw);
  faceQuad(c, 'L', u, v, hw, hd, s0 - 0.03, s1 + 0.03, z0, z0 + h + 2, '#e9dcc0', 'rgba(40,30,70,0.5)');
  faceQuad(c, 'L', u, v, hw, hd, s0, s1, z0, z0 + h, col, edgeC(col));
  const [kx, ky] = P(u - hw + (s1 - 0.02) * 2 * hw, v + hd, z0 + h * 0.45); c.fillStyle = '#ffd43b'; c.beginPath(); c.arc(kx, ky, 1.6, 0, TAU); c.fill();
}
// Satteldach. axis 'u': First entlang u, Giebel rechts; axis 'v': First entlang v, Giebel links.
function gableRoof(c, u, v, hw, hd, z, rh, col, wall, axis = 'u', o = 0.1) {
  const e = edgeC(col), u0 = u - hw - o, u1 = u + hw + o, v0 = v - hd - o, v1 = v + hd + o;
  if (axis === 'u') {
    cpoly(c, [P(u + hw, v - hd, z), P(u + hw, v + hd, z), P(u + hw, v, z + rh)], rightC(wall), edgeC(wall));
    const s = [P(u0, v1, z - 3), P(u1, v1, z - 3), P(u1, v, z + rh), P(u0, v, z + rh)];
    cpoly(c, s, col, e);
    c.strokeStyle = mix(col, SHD, 0.3); c.lineWidth = 1;
    for (let i = 1; i < 5; i++) { const k = i / 5, a = P(u0, v1 - (v1 - v) * k, z - 3 + (rh + 3) * k), b = P(u1, v1 - (v1 - v) * k, z - 3 + (rh + 3) * k); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
    cpoly(c, [P(u0, v1, z - 3), P(u1, v1, z - 3), P(u1, v1, z - 7), P(u0, v1, z - 7)], mix(col, SHD, 0.45), e, 1.2);
    c.strokeStyle = e; c.lineWidth = 4; c.lineCap = 'round'; const g1 = P(u1, v1, z - 3), g2 = P(u1, v, z + rh), g3 = P(u1, v0, z - 3);
    c.beginPath(); c.moveTo(g1[0], g1[1]); c.lineTo(g2[0], g2[1]); c.lineTo(g3[0], g3[1]); c.stroke();
    c.strokeStyle = mix(col, SHD, 0.2); c.lineWidth = 2; c.beginPath(); c.moveTo(g1[0], g1[1]); c.lineTo(g2[0], g2[1]); c.lineTo(g3[0], g3[1]); c.stroke();
    const r1 = P(u0, v, z + rh), r2 = P(u1, v, z + rh); c.strokeStyle = topC(col); c.lineWidth = 3; c.beginPath(); c.moveTo(r1[0], r1[1]); c.lineTo(r2[0], r2[1]); c.stroke(); c.lineCap = 'butt';
  } else {
    cpoly(c, [P(u - hw, v + hd, z), P(u + hw, v + hd, z), P(u, v + hd, z + rh)], wall, edgeC(wall));
    const s = [P(u, v0, z + rh), P(u, v1, z + rh), P(u1, v1, z - 3), P(u1, v0, z - 3)];
    const sc = mix(col, SHD, 0.18);
    cpoly(c, s, sc, e);
    c.strokeStyle = mix(col, SHD, 0.4); c.lineWidth = 1;
    for (let i = 1; i < 5; i++) { const k = i / 5, a = P(u1 - (u1 - u) * k, v0, z - 3 + (rh + 3) * k), b = P(u1 - (u1 - u) * k, v1, z - 3 + (rh + 3) * k); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
    cpoly(c, [P(u1, v0, z - 3), P(u1, v1, z - 3), P(u1, v1, z - 7), P(u1, v0, z - 7)], mix(col, SHD, 0.5), e, 1.2);
    c.strokeStyle = e; c.lineWidth = 4; c.lineCap = 'round'; const g1 = P(u0, v1, z - 3), g2 = P(u, v1, z + rh), g3 = P(u1, v1, z - 3);
    c.beginPath(); c.moveTo(g1[0], g1[1]); c.lineTo(g2[0], g2[1]); c.lineTo(g3[0], g3[1]); c.stroke();
    c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); c.moveTo(g1[0], g1[1]); c.lineTo(g2[0], g2[1]); c.lineTo(g3[0], g3[1]); c.stroke();
    const r1 = P(u, v0, z + rh), r2 = P(u, v1, z + rh); c.strokeStyle = topC(col); c.lineWidth = 3; c.beginPath(); c.moveTo(r1[0], r1[1]); c.lineTo(r2[0], r2[1]); c.stroke(); c.lineCap = 'butt';
  }
}
function hipRoof(c, u, v, hw, hd, z, h, col, o = 0.1) {
  const ap = P(u, v, z + h), e = edgeC(col);
  cpoly(c, [P(u - hw - o, v + hd + o, z - 3), P(u + hw + o, v + hd + o, z - 3), ap], col, e);
  cpoly(c, [P(u + hw + o, v - hd - o, z - 3), P(u + hw + o, v + hd + o, z - 3), ap], mix(col, SHD, 0.25), e);
  cpoly(c, [P(u - hw - o, v + hd + o, z - 3), P(u + hw + o, v + hd + o, z - 3), P(u + hw + o, v + hd + o, z - 6), P(u - hw - o, v + hd + o, z - 6)], mix(col, SHD, 0.45), e, 1);
  cpoly(c, [P(u + hw + o, v - hd - o, z - 3), P(u + hw + o, v + hd + o, z - 3), P(u + hw + o, v + hd + o, z - 6), P(u + hw + o, v - hd - o, z - 6)], mix(col, SHD, 0.55), e, 1);
}
function isoR(r) { return [r * CT.TW / 2 * Math.SQRT2, r * CT.TH / 2 * Math.SQRT2]; }
function cylinder(c, u, v, r, z, h, col, bands) {
  const [cx, cy] = P(u, v, z), [rx, ry] = isoR(r);
  const g = c.createLinearGradient(cx - rx, 0, cx + rx, 0);
  g.addColorStop(0, topC(col)); g.addColorStop(0.35, col); g.addColorStop(1, rightC(col));
  const body = () => { c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI); c.lineTo(cx - rx, cy - h); c.ellipse(cx, cy - h, rx, ry, 0, Math.PI, 0, true); c.closePath(); };
  body(); c.fillStyle = g; c.fill();
  if (bands) {
    c.save(); body(); c.clip();
    const bg = c.createLinearGradient(cx - rx, 0, cx + rx, 0); bg.addColorStop(0, topC(bands.col)); bg.addColorStop(0.35, bands.col); bg.addColorStop(1, rightC(bands.col));
    c.fillStyle = bg;
    for (let i = 0; i < bands.n; i += 2) { const za = h * i / bands.n, zb = h * (i + 1) / bands.n; c.beginPath(); c.ellipse(cx, cy - za, rx, ry, 0, 0, Math.PI); c.lineTo(cx - rx, cy - zb); c.ellipse(cx, cy - zb, rx, ry, 0, Math.PI, 0, true); c.closePath(); c.fill(); }
    c.restore();
  }
  body(); c.strokeStyle = edgeC(col); c.lineWidth = 1.6; c.stroke();
  c.fillStyle = topC(col); c.beginPath(); c.ellipse(cx, cy - h, rx, ry, 0, 0, TAU); c.fill(); c.stroke();
}
function cone(c, u, v, r, z, h, col, bend = 0) {
  const [cx, cy] = P(u, v, z), [rx, ry] = isoR(r);
  const g = c.createLinearGradient(cx - rx, 0, cx + rx, 0); g.addColorStop(0, topC(col)); g.addColorStop(0.4, col); g.addColorStop(1, rightC(col));
  c.beginPath(); c.moveTo(cx - rx, cy); c.quadraticCurveTo(cx - rx * 0.3 + bend * 0.5, cy - h * 0.6, cx + bend, cy - h); c.quadraticCurveTo(cx + rx * 0.3 + bend * 0.5, cy - h * 0.6, cx + rx, cy); c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI); c.closePath();
  c.fillStyle = g; c.fill(); c.strokeStyle = edgeC(col); c.lineWidth = 1.6; c.stroke();
}
function dome(c, u, v, r, z, hh, col, shell) {
  const [cx, cy] = P(u, v, z), [rx, ry] = isoR(r);
  const g = c.createRadialGradient(cx - rx * 0.35, cy - hh * 0.75, 2, cx, cy - hh * 0.3, rx * 1.25);
  g.addColorStop(0, mix(col, HLT, 0.55)); g.addColorStop(0.5, col); g.addColorStop(1, rightC(col));
  const shape = () => { c.beginPath(); c.ellipse(cx, cy, rx, hh, 0, Math.PI, 0); c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI); c.closePath(); };
  shape(); c.fillStyle = g; c.fill();
  if (shell) {
    c.save(); shape(); c.clip(); c.strokeStyle = mix(col, SHD, 0.45); c.lineWidth = 2;
    for (let i = -2; i <= 2; i++) { c.beginPath(); c.ellipse(cx + i * rx * 0.38, cy, rx * 0.2, hh * 1.04, 0, Math.PI, 0); c.stroke(); }
    c.beginPath(); c.ellipse(cx, cy - hh * 0.02, rx, hh * 0.55, 0, Math.PI, 0); c.stroke();
    c.restore();
  }
  shape(); c.strokeStyle = edgeC(col); c.lineWidth = 1.8; c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.55)'; c.beginPath(); c.ellipse(cx - rx * 0.38, cy - hh * 0.62, rx * 0.16, hh * 0.1, -0.5, 0, TAU); c.fill();
}
function flag(c, x, y, col, t, h = 22) {
  c.strokeStyle = '#4a4458'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - h); c.stroke();
  c.fillStyle = '#ffd43b'; c.beginPath(); c.arc(x, y - h - 1, 2, 0, TAU); c.fill();
  c.fillStyle = col; c.strokeStyle = edgeC(col.startsWith('#') ? col : '#ff6b6b'); c.lineWidth = 1;
  c.beginPath(); c.moveTo(x, y - h);
  for (let i = 0; i <= 6; i++) c.lineTo(x + i * 3, y - h + Math.sin(t * 6 + i * 0.9) * 1.6 * (i / 6));
  for (let i = 6; i >= 0; i--) c.lineTo(x + i * 3, y - h + 9 + Math.sin(t * 6 + i * 0.9) * 1.6 * (i / 6));
  c.closePath(); c.fill(); c.stroke();
}
function cityTree(c, u, v, s, t, col = '#5ccf4c', seed = 0) {
  const [x, y] = P(u, v, 0);
  c.fillStyle = '#8a5a2e'; c.strokeStyle = '#4a2e14'; c.lineWidth = 1.4;
  c.beginPath(); c.moveTo(x - 2.5 * s, y); c.lineTo(x - 1.8 * s, y - 14 * s); c.lineTo(x + 1.8 * s, y - 14 * s); c.lineTo(x + 2.5 * s, y); c.closePath(); c.fill(); c.stroke();
  const sway = Math.sin(t * 1.4 + seed) * 1.2 * s;
  const blob = (bx, by, r, k) => {
    const g = c.createRadialGradient(bx - r * 0.4, by - r * 0.5, 1, bx, by, r * 1.1);
    g.addColorStop(0, mix(col, HLT, 0.45 - k * 0.15)); g.addColorStop(0.6, col); g.addColorStop(1, mix(col, SHD, 0.35));
    c.fillStyle = g; c.beginPath(); c.arc(bx, by, r, 0, TAU); c.fill(); c.strokeStyle = edgeC(col); c.lineWidth = 1.5; c.stroke();
  };
  blob(x + 6 * s + sway, y - 18 * s, 8 * s, 1); blob(x - 6 * s + sway, y - 19 * s, 8.5 * s, 1); blob(x + sway, y - 27 * s, 10 * s, 0);
}
function lamp(c, u, v, t) {
  const [x, y] = P(u, v, 0);
  c.strokeStyle = '#3d3550'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 26); c.stroke();
  c.fillStyle = '#3d3550'; c.fillRect(x - 3, y - 2, 6, 3);
  const g = c.createRadialGradient(x, y - 30, 1, x, y - 30, 14); g.addColorStop(0, 'rgba(255,240,170,0.9)'); g.addColorStop(1, 'rgba(255,240,170,0)');
  c.fillStyle = g; c.beginPath(); c.arc(x, y - 30, 14, 0, TAU); c.fill();
  c.fillStyle = '#ffe9a0'; c.strokeStyle = '#3d3550'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x - 4, y - 26); c.lineTo(x + 4, y - 26); c.lineTo(x + 3, y - 34); c.lineTo(x - 3, y - 34); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#3d3550'; c.beginPath(); c.moveTo(x - 5, y - 34); c.lineTo(x, y - 38); c.lineTo(x + 5, y - 34); c.fill();
}
function barrel(c, u, v, z = 5) { cylinder(c, u, v, 0.07, z, 10, '#b5793e'); const [x, y] = P(u, v, z + 5); c.strokeStyle = '#5c3a1a'; c.lineWidth = 1; c.beginPath(); c.ellipse(x, y, isoR(0.07)[0], isoR(0.07)[1], 0, 0, Math.PI); c.stroke(); }
function crate(c, u, v, z, fruit) { isoBox(c, u, v, 0.08, 0.08, z, 7, '#c98b4b', { noBevel: true }); if (fruit) { const [x, y] = P(u, v, z + 8); for (let i = 0; i < 3; i++) { c.fillStyle = fruit; c.beginPath(); c.arc(x - 3 + i * 3, y - (i % 2) * 2, 2.6, 0, TAU); c.fill(); } } }

// ---------- Gebäude ----------
const BASEZ = 6;
function buildingTop(k, lv) {
  const T = { hall: 70 + 6 * lv, bank: 46 + 4 * lv, lazarett: 44 + 4 * lv, schmiede: 56 + 4 * lv, kaserne: 52 + 5 * lv, zauber: 80 + 10 * lv, markt: 34, leuchtturm: 90 + 12 * lv, akademie: 60 + 5 * lv, korallen: 22 + lv * 2, werft: 44 + 3 * lv, flugfeld: 30 + 8 * lv, sternwarte: 56 + 5 * lv };
  if (DECOR[k]) return 46;
  return lv ? (T[k] || 50) : 34;
}
function shadowBox(k, lv) {
  if (DECOR[k]) return { hw: 0.45, hd: 0.45, h: k === 'd_park' ? 28 : 30 };
  if (!lv) return { hw: 0.5, hd: 0.5, h: 16 };
  const narrow = { zauber: 0.36, leuchtturm: 0.32, sternwarte: 0.42 }[k];
  return { hw: narrow || 0.58, hd: narrow || 0.52, h: buildingTop(k, lv) * 0.8 };
}
function drawPlotBuilding(c, k, lv, t, u, v) {
  if (DECOR[k]) return drawDecor(c, k, t, u, v);
  if (!lv) return drawConstruction(c, t, u, v);
  const z = BASEZ, L = lv, gold = L >= 5;
  switch (k) {
    case 'hall': {
      const hw = 0.46 + 0.025 * L, hd = 0.42 + 0.02 * L, h = 24 + 4 * L, wall = '#f6e2b0';
      const tw = (du, dv) => { cylinder(c, u + du, v + dv, 0.13, z, h + 12, '#efd59a'); win(c, 'L', u + du, v + dv, 0.07, 0.09, 0.2, 0.8, z + h - 4, z + h + 6, true); cone(c, u + du, v + dv, 0.17, z + h + 12, 18, gold ? '#ffcf3a' : '#ef6a3a'); };
      if (L >= 3) tw(-hw, -hd);
      isoBox(c, u, v, hw, hd, z, h, wall);
      faceQuad(c, 'L', u, v, hw, hd, 0, 1, z + h - 5, z + h, '#e3c27a'); faceQuad(c, 'R', u, v, hw, hd, 0, 1, z + h - 5, z + h, mix('#e3c27a', SHD, 0.3));
      windowsRow(c, u, v, hw, hd, z, h - 4, 3, true, t, 'LR', true);
      door(c, u, v, hw, hd, z, 0.26, 17, '#9b5e2a');
      isoBox(c, u, v + hd + 0.08, 0.2, 0.08, z - 1, 3, '#d8d0c0', { noBevel: true });
      if (L >= 4) { for (const s of [0.18, 0.82]) faceQuad(c, 'L', u, v, hw, hd, s - 0.05, s + 0.05, z + 6, z + h - 6, '#e5484d', edgeC('#e5484d')); }
      dome(c, u, v, 0.4, z + h, 28 + 3 * L, gold ? '#ffcf3a' : '#58c95a', true);
      const [fx, fy] = P(u, v, z + h + 28 + 3 * L); flag(c, fx, fy, '#ff6b6b', t, 18);
      if (L >= 3) { tw(-hw, hd); tw(hw, -hd); tw(hw, hd); }
      break;
    }
    case 'bank': {
      const hw = 0.5, hd = 0.4, h = 20 + 4 * L, wall = '#eef2fb';
      isoBox(c, u, v, hw, hd, z, h, wall);
      windowsRow(c, u, v, hw, hd, z, h, 2, false, t, 'R');
      faceQuad(c, 'L', u, v, hw, hd, 0.08, 0.92, z, z + h, '#d9e0ee');
      door(c, u, v, hw, hd, z, 0.24, 15, '#3b5bdb');
      isoBox(c, u, v + hd + 0.14, hw, 0.1, z - 1, 3, '#e3e7ef', { noBevel: true });
      for (let i = 0; i < 4; i++) cylinder(c, u - hw + 0.12 + i * (2 * hw - 0.24) / 3, v + hd + 0.16, 0.045, z + 2, h - 2, '#ffffff');
      isoBox(c, u, v + 0.07, hw + 0.03, hd + 0.12, z + h, 5, '#f8f9fc');
      gableRoof(c, u, v + 0.07, hw + 0.03, hd + 0.12, z + h + 5, 16 + L, gold ? '#ffcf3a' : '#5b7cfa', '#f3f6fc', 'v');
      const [x, y] = P(u, v + hd + 0.19, z + h + 11); c.fillStyle = '#ffd43b'; c.strokeStyle = '#a07400'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, 5, 0, TAU); c.fill(); c.stroke();
      if (L >= 3) for (let i = 0; i < L - 2; i++) { const [px, py] = P(u + hw + 0.12, v - 0.3 + i * 0.18, z); c.fillStyle = '#fff4e6'; c.strokeStyle = '#a07400'; c.beginPath(); c.arc(px, py - 4, 4, 0, TAU); c.fill(); c.stroke(); }
      break;
    }
    case 'lazarett': {
      const hw = 0.5, hd = 0.4, h = 18 + 4 * L, wall = '#fbfbf6';
      isoBox(c, u, v, hw, hd, z, h, wall);
      windowsRow(c, u, v, hw, hd, z, h, 3, false, t, 'R');
      win(c, 'L', u, v, hw, hd, 0.08, 0.26, z + 8, z + 16, false); win(c, 'L', u, v, hw, hd, 0.74, 0.92, z + 8, z + 16, false);
      door(c, u, v, hw, hd, z, 0.22, 14, '#3aa86b');
      const cz = z + h * 0.62; const cr = gold ? '#ffcf3a' : '#ff4d4f';
      faceQuad(c, 'L', u, v, hw, hd, 0.44, 0.56, cz - 7, cz + 7, cr, edgeC(cr)); faceQuad(c, 'L', u, v, hw, hd, 0.36, 0.64, cz - 2.5, cz + 2.5, cr, null);
      for (const s of [0.17, 0.83]) faceQuad(c, 'L', u, v, hw, hd, s - 0.09, s + 0.09, z + 5, z + 8, '#8a5a2e');
      gableRoof(c, u, v, hw, hd, z + h, 18 + L, '#ff6b6b', wall, 'u');
      if (L >= 3) isoBox(c, u + hw + 0.12, v - 0.1, 0.1, 0.22, z, 12, '#e9f7ef');
      break;
    }
    case 'schmiede': {
      const hw = 0.46, hd = 0.42, h1 = 10, h2 = 12 + 3 * L;
      isoBox(c, u, v, hw, hd, z, h1, '#a5abb6');
      for (let i = 0; i < 5; i++) faceQuad(c, 'L', u, v, hw, hd, i * 0.2 + 0.02, i * 0.2 + 0.18, z + 2, z + 5, mix('#a5abb6', SHD, 0.15));
      isoBox(c, u, v, hw, hd, z + h1, h2, '#d79a5e');
      for (const s of [0.02, 0.5, 0.98]) { faceQuad(c, 'L', u, v, hw, hd, s - 0.02, s + 0.02, z + h1, z + h1 + h2, '#6b4325'); faceQuad(c, 'R', u, v, hw, hd, s - 0.02, s + 0.02, z + h1, z + h1 + h2, '#5a3820'); }
      win(c, 'R', u, v, hw, hd, 0.25, 0.42, z + h1 + 3, z + h1 + 10, true); win(c, 'R', u, v, hw, hd, 0.58, 0.75, z + h1 + 3, z + h1 + 10, true);
      const glow = `rgb(255,${150 + Math.sin(t * 9) * 50 | 0},50)`;
      faceQuad(c, 'L', u, v, hw, hd, 0.32, 0.68, z, z + 12, '#3a2418', edgeC('#3a2418'));
      faceQuad(c, 'L', u, v, hw, hd, 0.36, 0.64, z, z + 9, glow);
      gableRoof(c, u, v, hw, hd, z + h1 + h2, 16, '#8a5a3c', '#d79a5e', 'v');
      isoBox(c, u + 0.24, v - 0.22, 0.09, 0.09, z + h1 + h2 - 6, 26 + L * 3, '#d9643a');
      isoBox(c, u + 0.24, v - 0.22, 0.12, 0.12, z + h1 + h2 + 20 + L * 3, 4, '#b8502d');
      cityPuff(u + 0.24, v - 0.22, z + h1 + h2 + 26 + L * 3, 'smoke', 0.06 + L * 0.025);
      isoBox(c, u + 0.1, v + hd + 0.2, 0.08, 0.05, z, 5, '#4a4458', { noBevel: true }); isoBox(c, u + 0.1, v + hd + 0.2, 0.12, 0.06, z + 5, 3, '#5c5670', { noBevel: true });
      if (L >= 3) barrel(c, u - hw + 0.08, v + hd + 0.18);
      break;
    }
    case 'kaserne': {
      const hw = 0.5, hd = 0.44, h = 18 + 4 * L, wall = '#bfc5cf';
      isoBox(c, u, v, hw, hd, z, h, wall);
      c.save(); for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) { faceQuad(c, 'L', u, v, hw, hd, i * 0.2 + (r % 2) * 0.1, i * 0.2 + 0.2 + (r % 2) * 0.1, z + 3 + r * 7, z + 9 + r * 7, null, 'rgba(70,70,100,0.25)'); } c.restore();
      windowsRow(c, u, v, hw, hd, z + 6, h - 8, 2, false, t, 'R');
      faceQuad(c, 'L', u, v, hw, hd, 0.36, 0.64, z, z + 16, '#6b4325', edgeC('#6b4325'));
      for (let i = 0; i < 5; i++) { isoBox(c, u - hw + 0.07 + i * 0.215, v + hd - 0.06, 0.06, 0.06, z + h, 7, wall, { noBevel: true }); isoBox(c, u + hw - 0.06, v - hd + 0.07 + i * 0.19, 0.06, 0.06, z + h, 7, wall, { noBevel: true }); }
      const [fx, fy] = P(u - 0.15, v - 0.15, z + h); flag(c, fx, fy, '#339af0', t, 24 + L * 2);
      if (L >= 2) { cylinder(c, u + hw, v + hd, 0.16, z, h + 16, '#d0d5dd'); win(c, 'L', u + hw, v + hd, 0.09, 0.11, 0.3, 0.7, z + h + 2, z + h + 10, false); cone(c, u + hw, v + hd, 0.2, z + h + 16, 18, '#339af0'); }
      if (L >= 3) { barrel(c, u - hw - 0.02, v + hd + 0.12); barrel(c, u - hw + 0.14, v + hd + 0.14); }
      break;
    }
    case 'zauber': {
      const h = 40 + 9 * L;
      isoBox(c, u, v, 0.36, 0.36, z, 8, '#a59cb8');
      cylinder(c, u, v, 0.3, z + 8, h, '#9b7bff', { n: 7, col: '#7e5ce6' });
      for (let i = 0; i < Math.floor(h / 22); i++) { const [wx, wy] = P(u + 0.14, v + 0.25, z + 18 + i * 22); c.fillStyle = Math.sin(t * 2 + i) > 0 ? '#ffe28a' : '#e7c6ff'; c.strokeStyle = '#3d2a7a'; c.lineWidth = 1.2; roundRect(c, wx - 3, wy - 6, 6, 10, 3); c.fill(); c.stroke(); }
      cylinder(c, u, v, 0.37, z + 8 + h, 4, '#7048e8');
      cone(c, u, v, 0.42, z + 12 + h, 40 + L * 3, '#5f3dc4', Math.sin(t * 0.8) * 4 + 8);
      for (let i = 0; i < 4; i++) { const [sx, sy] = P(u - 0.1 + i * 0.07, v + 0.32 - i * 0.04, z + 18 + h + i * 6); drawStar(c, sx, sy, 2.5, '#ffe066', 0, 5, 0.45); }
      const [x, y] = P(u, v, z + h + 64 + L * 3 + Math.sin(t * 2) * 5);
      const g = c.createRadialGradient(x, y, 1, x, y, 18); g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.4, 'rgba(229,153,247,0.7)'); g.addColorStop(1, 'rgba(204,93,232,0)');
      c.fillStyle = g; c.beginPath(); c.arc(x, y, 18, 0, TAU); c.fill();
      c.fillStyle = '#e599f7'; c.strokeStyle = '#862e9c'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y - 9); c.lineTo(x + 5, y); c.lineTo(x, y + 9); c.lineTo(x - 5, y); c.closePath(); c.fill(); c.stroke();
      for (let i = 0; i < 2 + L; i++) { const q = t * 1.6 + i * TAU / (2 + L); const [sx, sy] = P(u + Math.cos(q) * 0.55, v + Math.sin(q) * 0.55, z + h * 0.55 + Math.sin(q * 2) * 10); drawStar(c, sx, sy, 3, '#f3d9fa', q, 4, 0.5); }
      break;
    }
    case 'markt': {
      const cols = [['#ff6b6b', '#fff5f5'], ['#4dabf7', '#f1f8ff'], ['#ffd43b', '#fffbe6'], ['#69db7c', '#f2fff4']];
      const n = Math.min(4, 1 + Math.ceil(L * 0.75));
      const spots = [[-0.28, -0.26], [0.3, -0.26], [-0.28, 0.3], [0.3, 0.3]].slice(0, n);
      spots.sort((a, b) => (a[0] + a[1]) - (b[0] + b[1]));
      spots.forEach(([du, dv], i) => {
        const su = u + du, sv = v + dv, cc = cols[(i + L) % 4];
        for (const [pu, pv] of [[-0.18, -0.16], [0.18, -0.16], [-0.18, 0.16], [0.18, 0.16]]) { const a = P(su + pu, sv + pv, z), b = P(su + pu, sv + pv, z + 18); c.strokeStyle = '#6b4325'; c.lineWidth = 2; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
        isoBox(c, su, sv, 0.2, 0.16, z, 7, '#c98b4b');
        crate(c, su - 0.08, sv + 0.22, z, ['#ff6b6b', '#ffa94d', '#a9e34b', '#fcc419'][(i + L) % 4]);
        // gestreifte Markise
        const ah = 8, o = 0.04, u0 = su - 0.22 - o, u1 = su + 0.22 + o, v0 = sv - 0.19 - o, v1 = sv + 0.19 + o, zz = z + 18;
        for (let s = 0; s < 6; s++) {
          const a0 = u0 + (u1 - u0) * s / 6, a1 = u0 + (u1 - u0) * (s + 1) / 6, col = s % 2 ? cc[1] : cc[0];
          cpoly(c, [P(a0, v1, zz), P(a1, v1, zz), P(a1, sv, zz + ah), P(a0, sv, zz + ah)], col, null);
          cpoly(c, [P(a0, v1, zz), P(a1, v1, zz), P(a1, v1, zz - 3), P(a0, v1, zz - 3)], s % 2 ? mix(cc[1], SHD, 0.2) : mix(cc[0], SHD, 0.2), null);
        }
        cpoly(c, [P(u0, v1, zz), P(u1, v1, zz), P(u1, sv, zz + ah), P(u0, sv, zz + ah)], null, edgeC(cc[0]));
        cpoly(c, [P(u1, v0, zz), P(u1, v1, zz), P(u1, sv, zz + ah)], rightC(cc[0]), edgeC(cc[0]));
      });
      if (L >= 5) { const [x, y] = P(u, v, z + 40); drawStar(c, x, y, 7, '#ffd43b', t, 5, 0.5); }
      break;
    }
    case 'leuchtturm': {
      const h = 48 + 11 * L;
      for (let i = 0; i < 5; i++) { const q = i * 1.3; isoBox(c, u + Math.cos(q) * 0.22, v + Math.sin(q) * 0.22, 0.14, 0.12, z, 6 + (i % 2) * 3, '#9aa1ab', { noBevel: true }); }
      cylinder(c, u, v, 0.26, z + 6, h, '#fbfbfb', { n: 6 + L, col: '#f03e3e' });
      cylinder(c, u, v, 0.33, z + 6 + h, 3, '#495057');
      const zl = z + 9 + h; const [lx, ly] = P(u, v, zl); const [rx2, ry2] = isoR(0.2);
      c.fillStyle = '#fff3bf'; c.strokeStyle = '#495057'; c.lineWidth = 1.6; c.fillRect(lx - rx2, ly - 14, rx2 * 2, 14); c.strokeRect(lx - rx2, ly - 14, rx2 * 2, 14);
      for (let i = 1; i < 3; i++) { c.beginPath(); c.moveTo(lx - rx2 + i * rx2 * 2 / 3, ly); c.lineTo(lx - rx2 + i * rx2 * 2 / 3, ly - 14); c.stroke(); }
      cone(c, u, v, 0.28, zl + 14, 16, '#e03131');
      const bx = lx, by = ly - 7;
      c.save(); c.globalCompositeOperation = 'lighter';
      const a = t * 1.4;
      const g = c.createRadialGradient(bx, by, 2, bx, by, 190); g.addColorStop(0, 'rgba(255,240,150,0.55)'); g.addColorStop(1, 'rgba(255,240,150,0)');
      c.fillStyle = g;
      for (const off of [0, Math.PI]) { c.beginPath(); c.moveTo(bx, by); c.arc(bx, by, 190, a + off - 0.13, a + off + 0.13); c.closePath(); c.fill(); }
      const g2 = c.createRadialGradient(bx, by, 0, bx, by, 16); g2.addColorStop(0, 'rgba(255,250,200,0.9)'); g2.addColorStop(1, 'rgba(255,250,200,0)'); c.fillStyle = g2; c.beginPath(); c.arc(bx, by, 16, 0, TAU); c.fill();
      c.restore();
      break;
    }
    case 'akademie': {
      const hw = 0.52, hd = 0.4, h = 22 + 4 * L, wall = '#6fb6ff';
      if (L >= 3) { isoBox(c, u - 0.12, v - hd - 0.05, 0.3, 0.12, z, h * 0.7, '#8cc5ff'); }
      isoBox(c, u, v, hw, hd, z, h, wall);
      faceQuad(c, 'L', u, v, hw, hd, 0, 1, z, z + 4, '#4a8fd9'); faceQuad(c, 'R', u, v, hw, hd, 0, 1, z, z + 4, rightC('#4a8fd9'));
      windowsRow(c, u, v, hw, hd, z + 2, h - 2, 3, true, t, 'LR', true);
      door(c, u, v, hw, hd, z, 0.22, 14, '#2f4ab3');
      gableRoof(c, u, v, hw, hd, z + h, 16 + L, gold ? '#ffcf3a' : '#3352c9', wall, 'u');
      const th = 16 + 2 * L;
      isoBox(c, u, v + 0.02, 0.13, 0.13, z + h + 6, th, '#f1f3f5');
      const [cx, cy] = P(u, v + 0.15, z + h + 6 + th * 0.55);
      c.fillStyle = '#fff'; c.strokeStyle = '#2f4ab3'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(cx, cy, 5, 5.5, 0, 0, TAU); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(t * 0.5) * 3.5, cy + Math.sin(t * 0.5) * 3.5); c.moveTo(cx, cy); c.lineTo(cx, cy - 4); c.stroke();
      hipRoof(c, u, v + 0.02, 0.13, 0.13, z + h + 6 + th, 12, gold ? '#ffcf3a' : '#3352c9', 0.04);
      break;
    }
    case 'korallen': {
      isoBox(c, u, v, 0.6, 0.6, z, 6, '#d9cfbd');
      const top = [P(u - 0.5, v - 0.5, z + 6), P(u + 0.5, v - 0.5, z + 6), P(u + 0.5, v + 0.5, z + 6), P(u - 0.5, v + 0.5, z + 6)];
      const [px, py] = P(u, v, z + 6); const wg = c.createLinearGradient(px, py - 30, px, py + 30); wg.addColorStop(0, '#74e0f0'); wg.addColorStop(1, '#16a9c4');
      cpoly(c, top, wg, '#0b7285');
      c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 1.5; for (let i = 0; i < 3; i++) { const k = (t * 0.4 + i / 3) % 1; c.globalAlpha = 1 - k; c.beginPath(); c.ellipse(px, py, 10 + k * 40, 5 + k * 20, 0, 0, TAU); c.stroke(); } c.globalAlpha = 1;
      const n = 3 + L * 2, cols = ['#ff8787', '#ffa94d', '#f783ac', '#da77f2', '#ff6b6b'];
      const pts = []; for (let i = 0; i < n; i++) pts.push([u - 0.38 + rnd(i + 3) * 0.76, v - 0.38 + rnd(i + 17) * 0.76, i]);
      pts.sort((a, b) => (a[0] + a[1]) - (b[0] + b[1]));
      for (const [pu, pv, i] of pts) {
        const [x, y] = P(pu, pv, z + 6), col = cols[i % 5], sw = Math.sin(t * 2 + i) * 2, hh = 12 + L * 1.5 + rnd(i) * 6;
        c.lineCap = 'round'; c.strokeStyle = edgeC(col); c.lineWidth = 6;
        const br = () => { c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + sw, y - hh * 0.6, x - 4 + sw, y - hh); c.moveTo(x, y - hh * 0.4); c.quadraticCurveTo(x + 5 + sw, y - hh * 0.6, x + 6 + sw, y - hh * 0.9); c.stroke(); };
        br(); c.strokeStyle = col; c.lineWidth = 3.5; br(); c.lineCap = 'butt';
      }
      if (Math.random() < 0.08) { const [bx, by] = P(u - 0.3 + Math.random() * 0.6, v - 0.3 + Math.random() * 0.6, z + 6); cityFx.push({ type: 'bubble', x: bx, y: by, vx: 0, vy: -16, life: 1.4, t: 0 }); }
      const [sx, sy] = P(u + 0.48, v + 0.52, z + 6); drawStarfish ? drawStarfish(c, sx, sy, 6, '#ff922b', 0.3) : 0;
      break;
    }
    case 'werft': {
      isoBox(c, u + 0.05, v, 0.62, 0.6, 0, z + 2, '#b9824e', { top: '#d39a63' });
      for (let i = 0; i < 7; i++) { const a = P(u - 0.57 + i * 0.2, v - 0.6, z + 2), b = P(u - 0.57 + i * 0.2, v + 0.6, z + 2); c.strokeStyle = 'rgba(90,50,20,0.45)'; c.lineWidth = 1; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
      isoBox(c, u - 0.28, v - 0.25, 0.25, 0.25, z + 2, 14 + 2 * L, '#f1ece2');
      faceQuad(c, 'L', u - 0.28, v - 0.25, 0.25, 0.25, 0.25, 0.75, z + 2, z + 14, '#6b4325', edgeC('#6b4325'));
      gableRoof(c, u - 0.28, v - 0.25, 0.25, 0.25, z + 16 + 2 * L, 12, '#e8590c', '#f1ece2', 'u', 0.06);
      const bob = Math.sin(t * 2) * 1.5, [bx, by] = P(u + 0.42, v + 0.4, z + 2 + bob);
      c.fillStyle = '#c0392b'; c.strokeStyle = '#5c1d16'; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(bx - 18, by - 2); c.lineTo(bx + 16, by - 2); c.lineTo(bx + 10, by + 7); c.lineTo(bx - 13, by + 7); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = '#fff'; c.fillRect(bx - 16, by - 2, 30, 2);
      c.strokeStyle = '#5c3a1a'; c.beginPath(); c.moveTo(bx, by - 2); c.lineTo(bx, by - 28); c.stroke();
      c.fillStyle = L >= 3 ? '#ffe066' : '#f8f9fa'; c.strokeStyle = '#868e96'; c.beginPath(); c.moveTo(bx + 1, by - 27); c.quadraticCurveTo(bx + 16 + Math.sin(t * 2) * 2, by - 16, bx + 1, by - 6); c.closePath(); c.fill(); c.stroke();
      if (L >= 2) { const [cx, cy] = P(u + 0.45, v - 0.42, z + 2); c.strokeStyle = '#f59f00'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx, cy - 40 - L * 3); c.lineTo(cx - 30, cy - 36 - L * 3); c.stroke(); c.strokeStyle = '#a05e00'; c.lineWidth = 1.5; c.stroke(); c.lineCap = 'butt'; c.strokeStyle = '#495057'; c.lineWidth = 1; const hy = cy - 16 + Math.sin(t) * 4; c.beginPath(); c.moveTo(cx - 26, cy - 37 - L * 3); c.lineTo(cx - 26, hy); c.stroke(); crate(c, u + 0.45 - 0.26, v - 0.42 + 0.26, z + 2 + (hy - cy + 16) * -0.2 + 14); }
      barrel(c, u - 0.5, v + 0.45, z + 2);
      break;
    }
    case 'flugfeld': {
      isoBox(c, u, v, 0.62, 0.62, 0, z + 1, '#7d8794', { top: '#8f99a6' });
      const [x, y] = P(u + 0.1, v + 0.1, z + 1);
      c.strokeStyle = '#ffd43b'; c.lineWidth = 3; c.beginPath(); c.ellipse(x, y, 30, 15, 0, 0, TAU); c.stroke();
      c.fillStyle = '#fff'; c.font = 'bold 16px sans-serif'; c.textAlign = 'center'; c.save(); c.translate(x, y); c.scale(1, 0.5); c.fillText('H', 0, 6); c.restore();
      for (const [du, dv] of [[-0.55, -0.55], [0.55, -0.55], [0.55, 0.55], [-0.55, 0.55]]) { const [lx, ly] = P(u + du, v + dv, z + 1); const on = Math.sin(t * 4 + du * 3 + dv) > 0; c.fillStyle = on ? '#ff6b6b' : '#7a1f1f'; c.beginPath(); c.arc(lx, ly, 2.4, 0, TAU); c.fill(); }
      if (L >= 3) { cylinder(c, u - 0.42, v - 0.42, 0.12, z + 1, 24 + L * 3, '#e9ecef'); cylinder(c, u - 0.42, v - 0.42, 0.17, z + 25 + L * 3, 8, '#74c0fc'); cylinder(c, u - 0.42, v - 0.42, 0.19, z + 33 + L * 3, 2, '#495057'); }
      if (L >= 2) { const hov = L >= 4 ? 12 + Math.sin(t * 2) * 4 : 0; drawTurtle(c, x, y - 8 - hov, -Math.PI / 4, 'heli', [L >= 4 ? 2 : 0, 0, 0], t, { noPips: true, noShadow: true, scale: 0.65 }); }
      const [wx, wy] = P(u + 0.52, v - 0.5, z + 1);
      c.strokeStyle = '#495057'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(wx, wy); c.lineTo(wx, wy - 22); c.stroke();
      c.fillStyle = '#ff922b'; c.strokeStyle = '#a5450a'; c.beginPath(); c.moveTo(wx, wy - 22); c.lineTo(wx + 13, wy - 20 + Math.sin(t * 4) * 2); c.lineTo(wx + 13, wy - 16 + Math.sin(t * 4) * 2); c.lineTo(wx, wy - 16); c.closePath(); c.fill(); c.stroke();
      break;
    }
    case 'sternwarte': {
      const h = 22 + 5 * L;
      if (L >= 3) { isoBox(c, u + 0.3, v + 0.32, 0.16, 0.14, z, 14, '#f1f3f5'); hipRoof(c, u + 0.3, v + 0.32, 0.16, 0.14, z + 14, 8, '#748ffc', 0.04); }
      cylinder(c, u, v, 0.38, z, h, '#f4f5f8');
      win(c, 'L', u - 0.02, v, 0.2, 0.36, 0.35, 0.65, z + 6, z + 16, true);
      dome(c, u, v, 0.4, z + h, 26, gold ? '#ffcf3a' : '#aeb6c2');
      const slit = Math.sin(t * 0.3) * 0.25, [sx, sy] = P(u + slit * 0.4, v - slit * 0.4, z + h);
      c.fillStyle = '#2b2f4a'; c.beginPath(); c.ellipse(sx, sy - 13, 4, 13, slit, 0, TAU); c.fill();
      c.save(); c.translate(sx, sy - 18); c.rotate(-0.8 + Math.sin(t * 0.4) * 0.15);
      c.fillStyle = '#4a4458'; c.strokeStyle = '#1d1433'; c.lineWidth = 1.2; roundRect(c, 0, -3.5, 26, 7, 3); c.fill(); c.stroke(); c.fillStyle = '#74c0fc'; c.fillRect(24, -4, 3, 8); c.restore();
      for (let i = 0; i < L + 1; i++) { const [px, py] = P(u - 0.6 + i * 0.32, v - 0.7, z + h + 48 + (i % 2) * 14); drawStar(c, px, py, 2.5 + Math.sin(t * 3 + i) * 1, '#fff3bf', t + i, 5, 0.45); }
      break;
    }
  }
}
function drawConstruction(c, t, u, v) {
  const z = BASEZ;
  for (let i = 0; i < 8; i++) { const [x, y] = P(u - 0.45 + rnd(i * 7 + u) * 0.9, v - 0.45 + rnd(i * 3 + v) * 0.9, z); c.fillStyle = 'rgba(120,80,30,0.35)'; c.beginPath(); c.ellipse(x, y, 5, 2.5, 0, 0, TAU); c.fill(); }
  // Gerüst
  const poles = [[-0.35, -0.35], [0.35, -0.35], [0.35, 0.35], [-0.35, 0.35]];
  c.strokeStyle = '#b07a3e'; c.lineWidth = 2.5;
  for (const [du, dv] of poles) { const a = P(u + du, v + dv, z), b = P(u + du, v + dv, z + 26); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
  for (const zz of [z + 12, z + 24]) { isoBox(c, u, v + 0.35, 0.38, 0.04, zz, 2, '#d39a63', { noBevel: true }); isoBox(c, u + 0.35, v, 0.04, 0.38, zz, 2, '#c98b4b', { noBevel: true }); }
  c.strokeStyle = 'rgba(120,80,40,0.8)'; c.lineWidth = 1.5; const x1 = P(u - 0.35, v + 0.35, z), x2 = P(u + 0.35, v + 0.35, z + 24); c.beginPath(); c.moveTo(x1[0], x1[1]); c.lineTo(x2[0], x2[1]); c.stroke();
  // Hütchen und Steine
  for (const [du, dv] of [[-0.5, 0.52], [0.52, -0.5]]) { const [x, y] = P(u + du, v + dv, z); c.fillStyle = '#ff922b'; c.strokeStyle = '#a5450a'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x - 4, y); c.lineTo(x, y - 11); c.lineTo(x + 4, y); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.fillRect(x - 2.2, y - 6, 4.4, 2); }
  isoBox(c, u - 0.1, v - 0.05, 0.14, 0.1, z, 5, '#c9c2b4', { noBevel: true }); isoBox(c, u - 0.08, v - 0.06, 0.1, 0.08, z + 5, 4, '#d8d0c0', { noBevel: true });
  // Schild
  const [sx, sy] = P(u + 0.15, v + 0.45, z);
  c.fillStyle = '#8a5a2e'; c.fillRect(sx - 1.5, sy - 22, 3, 22);
  c.fillStyle = '#fff4e6'; c.strokeStyle = '#8a5a2e'; c.lineWidth = 2; roundRect(c, sx - 16, sy - 38, 32, 18, 4); c.fill(); c.stroke();
  c.font = '12px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('🔨', sx, sy - 29 + Math.sin(t * 3) * 0.6); c.textBaseline = 'alphabetic';
}
function drawDecor(c, k, t, u, v) {
  const z = BASEZ;
  if (k === 'd_brunnen') {
    cylinder(c, u, v, 0.5, z, 9, '#d8d0c0');
    const [x, y] = P(u, v, z + 9), [rx, ry] = isoR(0.42);
    const wg = c.createLinearGradient(x, y - ry, x, y + ry); wg.addColorStop(0, '#8ee3f5'); wg.addColorStop(1, '#22b8cf');
    c.fillStyle = wg; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 1.5; for (let i = 0; i < 2; i++) { const kk = (t * 0.5 + i / 2) % 1; c.globalAlpha = 1 - kk; c.beginPath(); c.ellipse(x, y, rx * kk, ry * kk, 0, 0, TAU); c.stroke(); } c.globalAlpha = 1;
    cylinder(c, u, v, 0.09, z + 9, 14, '#e9e3d6'); cylinder(c, u, v, 0.2, z + 23, 3, '#d8d0c0');
    for (let i = 0; i < 10; i++) { const q = i * TAU / 10, ph = (t * 1.1 + i * 0.1) % 1; const px = x + Math.cos(q) * rx * 0.8 * ph, py = y - 16 + ph * ph * 16 - Math.sin(ph * Math.PI) * 10 + Math.sin(q) * ry * 0.8 * ph; c.fillStyle = 'rgba(220,245,255,0.95)'; c.beginPath(); c.arc(px, py, 2, 0, TAU); c.fill(); }
    for (const [du, dv] of [[-0.62, 0.62], [0.62, -0.62]]) { const [bx, by] = P(u + du, v + dv, z); isoBox(c, u + du, v + dv, 0.14, 0.05, z, 4, '#a5703c', { noBevel: true }); }
  } else if (k === 'd_park') {
    const [x, y] = P(u + 0.2, v + 0.22, z); const pg = c.createLinearGradient(x, y - 10, x, y + 10); pg.addColorStop(0, '#8ee3f5'); pg.addColorStop(1, '#3bc9db');
    c.fillStyle = pg; c.strokeStyle = '#d8d0c0'; c.lineWidth = 3; c.beginPath(); c.ellipse(x, y, 24, 11, 0, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = '#69db7c'; c.beginPath(); c.ellipse(x - 6, y - 1, 4, 2, 0, 0, TAU); c.fill();
    isoBox(c, u - 0.45, v + 0.35, 0.16, 0.05, z, 4, '#a5703c', { noBevel: true }); isoBox(c, u - 0.45, v + 0.31, 0.16, 0.02, z + 4, 6, '#a5703c', { noBevel: true });
    cityTree(c, u - 0.35, v - 0.38, 1.05, t, '#5ccf4c', 1); cityTree(c, u + 0.38, v - 0.4, 0.9, t, '#47b83b', 2); cityTree(c, u - 0.45, v + 0.05, 0.8, t, '#82c91e', 3);
    for (let i = 0; i < 5; i++) { const [fx, fy] = P(u + 0.1 + rnd(i) * 0.4, v - 0.35 + rnd(i + 9) * 0.3, z); c.fillStyle = ['#ff8787', '#ffd43b', '#f783ac'][i % 3]; c.beginPath(); c.arc(fx, fy - 2, 2.4, 0, TAU); c.fill(); }
  } else {
    isoBox(c, u, v, 0.32, 0.32, z, 6, '#d8d0c0'); isoBox(c, u, v, 0.24, 0.24, z + 6, 16, '#e9e3d6');
    faceQuad(c, 'L', u, v, 0.24, 0.24, 0.2, 0.8, z + 10, z + 16, '#c9a227', edgeC('#c9a227'));
    const [x, y] = P(u, v, z + 32 + Math.sin(t * 1.3) * 0.8);
    c.save(); c.translate(x, y); c.scale(0.9, 0.9); drawTurtle(c, 0, 0, -Math.PI / 2 - 0.5, 'dart', [4, 0, 0], 0, { noPips: true, noShadow: true }); c.restore();
  }
}

// ---------- Partikel und Spaziergänger ----------
let cityFx = [];
function cityPuff(u, v, z, type, chance) {
  if (Math.random() < chance) { const [x, y] = P(u, v, z); cityFx.push({ type, x, y, vx: (Math.random() - 0.3) * 8, vy: -14 - Math.random() * 6, life: 2.2, t: 0, r: 4 }); }
}
const walkers = [];
for (let i = 0; i < 12; i++) {
  const keys = ['dart', 'tack', 'ice', 'wizard', 'boomer', 'ink', 'sniper', 'bomb', 'farm', 'super', 'ninja', 'glue'].filter(k => TOWERS[k]);
  walkers.push({ along: i % 2, line: [1, 3, 5][i % 3], p: Math.random() * 7 - 0.5, sp: (0.22 + Math.random() * 0.2) * (Math.random() < 0.5 ? -1 : 1), key: keys[i % keys.length], seed: i * 1.3 });
}
const gulls = [0, 1, 2].map(i => ({ x: Math.random() * CW, y: 60 + i * 40, v: 30 + i * 8, ph: i * 2 }));

// ---------- Konvexe Hülle für Schatten ----------
function hull(pts) {
  pts = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const p of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}

// ---------- Boden (wird einmal vorgezeichnet) ----------
let cityGround = null;
function buildGround() {
  const S = 2, cv = document.createElement('canvas'); cv.width = CW * S; cv.height = CH * S;
  const c = cv.getContext('2d'); c.scale(S, S);
  const { a0, a1, cliff } = ISL;
  // Klippen vorne links und vorne rechts
  const fl = [P(a0, a1), P(a1, a1)], fr = [P(a1, a0), P(a1, a1)];
  const face = (A, B, col) => cpoly(c, [A, B, [B[0], B[1] + cliff], [A[0], A[1] + cliff]], col, edgeC(col));
  face(fl[0], fl[1], '#c48b52'); face(fr[0], fr[1], mix('#c48b52', SHD, 0.3));
  for (const [A, B, dk] of [[fl[0], fl[1], 0], [fr[0], fr[1], 0.3]]) {
    c.strokeStyle = mix('#a06a38', SHD, dk); c.lineWidth = 1.5;
    for (const k of [0.45, 0.72]) { c.beginPath(); for (let i = 0; i <= 20; i++) { const x = A[0] + (B[0] - A[0]) * i / 20, y = A[1] + (B[1] - A[1]) * i / 20 + cliff * k + Math.sin(i * 1.7) * 1.5; i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
    for (let i = 0; i < 9; i++) { const k = (i + 0.5) / 9, x = A[0] + (B[0] - A[0]) * k, y = A[1] + (B[1] - A[1]) * k + cliff * (0.55 + rnd(i * 5 + dk * 10) * 0.3); c.fillStyle = mix('#9aa1ab', SHD, dk); c.strokeStyle = mix('#5c6370', SHD, dk); c.lineWidth = 1.2; c.beginPath(); c.ellipse(x, y, 6 + rnd(i) * 4, 3.5, 0, 0, TAU); c.fill(); c.stroke(); }
    c.fillStyle = mix('#4fa83a', SHD, dk); c.beginPath(); c.moveTo(A[0], A[1]);
    for (let i = 0; i <= 24; i++) { const x = A[0] + (B[0] - A[0]) * i / 24, y = A[1] + (B[1] - A[1]) * i / 24; c.lineTo(x, y + 6 + (i % 2) * 4); }
    c.lineTo(B[0], B[1]); c.closePath(); c.fill();
  }
  // Grasfläche mit leichter Schachbrett-Variation
  cpoly(c, [P(a0, a0), P(a1, a0), P(a1, a1), P(a0, a1)], '#7fd350', '#3d8a2a', 2);
  for (let i = -1; i < 7; i++) for (let j = -1; j < 7; j++) if ((i + j) % 2 === 0) cpoly(c, [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], 'rgba(255,255,255,0.05)', null);
  for (let i = 0; i < 260; i++) {
    const u = a0 + 0.1 + rnd(i * 3.1) * (a1 - a0 - 0.2), v = a0 + 0.1 + rnd(i * 7.7) * (a1 - a0 - 0.2), [x, y] = P(u, v);
    if (rnd(i) < 0.12) { c.fillStyle = ['#ffffff', '#ffd43b', '#ff8fab', '#b197fc'][i % 4]; c.beginPath(); c.arc(x, y - 1, 1.8, 0, TAU); c.fill(); }
    else { c.strokeStyle = rnd(i + 1) < 0.5 ? '#5cb83b' : '#9be36b'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(x - 2, y); c.lineTo(x - 1, y - 4); c.moveTo(x, y); c.lineTo(x + 0.5, y - 5); c.moveTo(x + 2, y); c.lineTo(x + 2.5, y - 3.5); c.stroke(); }
  }
  // Kopfsteinpflaster-Wege mit Bordstein
  const road = (u0, v0, u1, v1) => {
    cpoly(c, [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)], '#a39a8a', null);
    cpoly(c, [P(u0 + 0.04, v0 + 0.04), P(u1 - 0.04, v0 + 0.04), P(u1 - 0.04, v1 - 0.04), P(u0 + 0.04, v1 - 0.04)], '#e6d8bb', null);
  };
  for (const k of [1, 3, 5]) { road(k - 0.28, -0.75, k + 0.28, 6.75); road(-0.75, k - 0.28, 6.75, k + 0.28); }
  let n = 0;
  for (const k of [1, 3, 5]) for (let s = -0.65; s < 6.7; s += 0.19) for (let w = -0.18; w <= 0.19; w += 0.18) {
    n++;
    for (const [u, v] of [[k + w + (Math.floor(s / 0.19) % 2) * 0.09 - 0.045, s], [s, k + w + (Math.floor(s / 0.19) % 2) * 0.09 - 0.045]]) {
      const [x, y] = P(u, v), col = ['#efe3c8', '#e2d3b2', '#d9c9a6', '#eadcbe'][(n + Math.floor(u * 7)) % 4];
      c.fillStyle = col; c.strokeStyle = 'rgba(140,120,90,0.45)'; c.lineWidth = 0.8;
      c.beginPath(); c.ellipse(x, y, 4.2, 2.1, 0, 0, TAU); c.fill(); c.stroke();
    }
  }
  // Plätze an den Kreuzungen
  for (const a of [1, 3, 5]) for (const b of [1, 3, 5]) { const [x, y] = P(a, b); c.fillStyle = '#efe3c8'; c.strokeStyle = 'rgba(140,120,90,0.6)'; c.lineWidth = 1; c.beginPath(); c.ellipse(x, y, 20, 10, 0, 0, TAU); c.fill(); c.stroke(); c.beginPath(); c.ellipse(x, y, 11, 5.5, 0, 0, TAU); c.stroke(); }
  // Bauplatz-Fundamente
  for (const pl of CITY_PLOTS) {
    const { u, v } = pl;
    isoBox(c, u, v, 0.72, 0.72, 0, BASEZ, '#d6cbb5', { top: '#d6cbb5', noBevel: true });
    for (let i = 0; i < 6; i++) faceQuad(c, 'L', u, v, 0.72, 0.72, i / 6 + 0.01, (i + 1) / 6 - 0.01, 0.8, BASEZ - 0.8, null, 'rgba(110,95,70,0.35)');
    for (let i = 0; i < 6; i++) faceQuad(c, 'R', u, v, 0.72, 0.72, i / 6 + 0.01, (i + 1) / 6 - 0.01, 0.8, BASEZ - 0.8, null, 'rgba(80,70,90,0.35)');
  }
  return cv;
}

// ---------- Stadtbildschirm ----------
const City = {
  sel: 'hall', hover: null, anim: {}, running: false,
  cam: { x: 500, y: 350, z: 1.1 }, view: { s: 1, dpr: 1, w: 1, h: 1 }, ptrs: new Map(), drag: null,
  open() {
    $('title').classList.add('hidden'); $('city').classList.remove('hidden');
    this.card(); this.res();
    this.fit();
    if (!this.running) { this.running = true; this.last = performance.now(); requestAnimationFrame(n => this.frame(n)); }
  },
  close() { $('city').classList.add('hidden'); UI.showTitle(); },
  res() { $('city-coral').textContent = Profile.d.coral || 0; $('city-stars').textContent = Profile.d.stars; },
  fit() {
    const cv = $('city-canvas'), box = cv.parentElement;
    const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    const s0 = Math.min(w / 960, h / 600);
    if (!this.view.s0) { this.cam.z = h > w ? 1.6 : 1.22; this.cam.x = 500; this.cam.y = 345; }
    this.view = { s0, dpr, w, h };
    this.clamp();
  },
  scale() { return this.view.s0 * this.cam.z; },
  clamp() { const C = this.cam; C.z = Math.max(0.85, Math.min(2.4, C.z)); C.x = Math.max(160, Math.min(840, C.x)); C.y = Math.max(140, Math.min(580, C.y)); },
  toCity(e) { const r = $('city-canvas').getBoundingClientRect(), s = this.scale(); return [(e.clientX - r.left - this.view.w / 2) / s + this.cam.x, (e.clientY - r.top - this.view.h / 2) / s + this.cam.y]; },
  pick(x, y) {
    let best = null;
    const du = (x - CT.OX) / (CT.TW / 2), dv = (y - CT.OY) / (CT.TH / 2), u = (du + dv) / 2, v = (dv - du) / 2;
    for (const pl of CITY_PLOTS) {
      const [cx, cy] = P(pl.u, pl.v, 0), top = buildingTop(pl.k, bld(pl.k));
      const base = Math.abs(u - pl.u) < 0.78 && Math.abs(v - pl.v) < 0.78;
      const above = Math.abs(x - cx) < CT.TW * 0.45 && y < cy && y > cy - top - 10;
      if ((base || above) && (!best || pl.u + pl.v > best.u + best.v)) best = pl;
    }
    return best;
  },
  frame(now) {
    if ($('city').classList.contains('hidden')) { this.running = false; return; }
    const dt = Math.min(0.1, (now - this.last) / 1000); this.last = now;
    const t = now / 1000, cv = $('city-canvas'), c = cv.getContext('2d'), V = this.view;
    if (cv.width !== Math.round(cv.parentElement.clientWidth * V.dpr) || cv.height !== Math.round(cv.parentElement.clientHeight * V.dpr)) this.fit();
    const s = this.scale();
    c.setTransform(1, 0, 0, 1, 0, 0);
    const sea = c.createLinearGradient(0, 0, 0, cv.height); sea.addColorStop(0, '#5fd8f5'); sea.addColorStop(1, '#1c8fd6');
    c.fillStyle = sea; c.fillRect(0, 0, cv.width, cv.height);
    c.setTransform(s * V.dpr, 0, 0, s * V.dpr, (V.w / 2 - this.cam.x * s) * V.dpr, (V.h / 2 - this.cam.y * s) * V.dpr);
    this.draw(c, t, dt);
    requestAnimationFrame(n => this.frame(n));
  },
  draw(c, t, dt) {
    const { a0, a1, cliff } = ISL;
    // Wasser: Wellenlinien, Glitzern
    c.strokeStyle = 'rgba(255,255,255,0.28)'; c.lineWidth = 2;
    for (let i = 0; i < 26; i++) { const y = (i * 47 + t * 6) % (CH + 300) - 150, x = (rnd(i) * (CW + 600)) - 300 + Math.sin(t + i) * 6; c.beginPath(); c.moveTo(x - 12, y); c.quadraticCurveTo(x, y - 5, x + 12, y); c.stroke(); }
    // Flachwasser und Strand
    const ring = (o, col) => cpoly(c, [[P(a0 - o, a0 - o)[0], P(a0 - o, a0 - o)[1] + cliff], [P(a1 + o, a0 - o)[0], P(a1 + o, a0 - o)[1] + cliff], [P(a1 + o, a1 + o)[0], P(a1 + o, a1 + o)[1] + cliff], [P(a0 - o, a1 + o)[0], P(a0 - o, a1 + o)[1] + cliff]], col, null);
    ring(1.5, 'rgba(140,240,255,0.35)'); ring(1.05, 'rgba(160,245,255,0.45)');
    c.save(); c.setLineDash([14, 10]); c.lineDashOffset = -t * 10; c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 3;
    const fo = 0.85 + Math.sin(t * 1.4) * 0.05; const q = [P(a0 - fo, a0 - fo), P(a1 + fo, a0 - fo), P(a1 + fo, a1 + fo), P(a0 - fo, a1 + fo)].map(p => [p[0], p[1] + cliff]);
    c.beginPath(); c.moveTo(q[0][0], q[0][1]); for (const p of q.slice(1)) c.lineTo(p[0], p[1]); c.closePath(); c.stroke(); c.restore();
    ring(0.6, '#ffe2a0');
    // Insel (vorgezeichnet)
    if (!cityGround) cityGround = buildGround();
    c.drawImage(cityGround, 0, 0, CW, CH);
    // Quallen und Boot im Wasser
    for (let i = 0; i < 4; i++) {
      const x = [70, 930, 120, 900][i] + Math.sin(t * 0.5 + i) * 14, y = [150, 170, 560, 580][i] + Math.sin(t * 0.8 + i * 2) * 8;
      c.save(); c.globalAlpha = 0.8; c.translate(x, y); c.scale(0.85, 0.85); drawJelly(c, { t: ['red', 'blue', 'green', 'pink'][i], x: 0, y: 0, seed: i * 3, hp: 1, frozen: 0, slowT: 0 }, t); c.restore();
    }
    // Rasen bzw. Erde auf den Fundamenten
    for (const pl of CITY_PLOTS) { const lawn = DECOR[pl.k] || bld(pl.k) ? '#8fdc5a' : '#c9a46b'; cpoly(c, [P(pl.u - 0.64, pl.v - 0.64, BASEZ), P(pl.u + 0.64, pl.v - 0.64, BASEZ), P(pl.u + 0.64, pl.v + 0.64, BASEZ), P(pl.u - 0.64, pl.v + 0.64, BASEZ)], lawn, mix(lawn, SHD, 0.35), 1.2); }
    // Schatten (alle zusammen, damit sie sich nicht verdoppeln)
    const lx = 0.62, ly = 0.24;
    c.beginPath();
    const addHull = pts => { const hpts = hull(pts); c.moveTo(hpts[0][0], hpts[0][1]); for (const p of hpts.slice(1)) c.lineTo(p[0], p[1]); c.closePath(); };
    for (const pl of CITY_PLOTS) {
      const b = shadowBox(pl.k, bld(pl.k)), pts = [];
      for (const [du, dv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const [x, y] = P(pl.u + du * b.hw, pl.v + dv * b.hd, BASEZ); pts.push([x, y], [x + b.h * lx, y + b.h * ly]); }
      addHull(pts);
    }
    for (const tr of this.trees()) { const [x, y] = P(tr.u, tr.v, 0); c.moveTo(x + 26 * tr.s, y + 4 * tr.s); c.ellipse(x + 12 * tr.s, y + 4 * tr.s, 14 * tr.s, 6 * tr.s, 0, 0, TAU); }
    c.fillStyle = 'rgba(58,42,110,0.22)'; c.fill('nonzero');
    // Auswahl am Boden
    const ringAt = (k, col, lw, pulse) => { const pl = CITY_PLOTS.find(p => p.k === k); if (!pl) return; const o = 0.76 + (pulse ? Math.sin(t * 5) * 0.03 : 0); cpoly(c, [P(pl.u - o, pl.v - o, BASEZ), P(pl.u + o, pl.v - o, BASEZ), P(pl.u + o, pl.v + o, BASEZ), P(pl.u - o, pl.v + o, BASEZ)], null, col, lw); };
    if (this.hover && this.hover !== this.sel) ringAt(this.hover, 'rgba(255,255,255,0.85)', 2.5);
    ringAt(this.sel, '#ffd43b', 4, true);
    // Tiefensortiert zeichnen
    const items = CITY_PLOTS.map(pl => ({ d: pl.u + pl.v, f: () => this.drawPlot(c, pl, t) }));
    for (const tr of this.trees()) items.push({ d: tr.u + tr.v, f: () => cityTree(c, tr.u, tr.v, tr.s, t, tr.col, tr.seed) });
    for (const a of [1, 3, 5]) for (const b of [1, 3, 5]) items.push({ d: a + b + 0.2, f: () => lamp(c, a + 0.24, b + 0.24, t) });
    for (const w of walkers) {
      w.p += w.sp * dt; if (w.p > 6.7) { w.p = 6.7; w.sp *= -1; } if (w.p < -0.7) { w.p = -0.7; w.sp *= -1; }
      const u = w.along ? w.line + 0.08 : w.p, v = w.along ? w.p : w.line - 0.08;
      items.push({ d: u + v + 0.01, f: () => { const [x, y] = P(u, v, 0); const ang = w.along ? (w.sp > 0 ? 2.03 : -1.11) : (w.sp > 0 ? 0.46 : 3.6); c.fillStyle = 'rgba(58,42,110,0.25)'; c.beginPath(); c.ellipse(x + 2, y + 1, 8, 3.5, 0, 0, TAU); c.fill(); c.save(); c.translate(x, y - 3 - Math.abs(Math.sin(t * 8 + w.seed)) * 2); c.scale(0.44, 0.44); drawTurtle(c, 0, 0, ang, w.key, [0, 0, 0], t, { noPips: true, noShadow: true, seed: w.seed }); c.restore(); } });
    }
    items.sort((a, b) => a.d - b.d);
    for (const it of items) it.f();
    // Partikel
    for (const f of cityFx) {
      f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt;
      const k = f.t / f.life;
      if (f.type === 'smoke') { c.fillStyle = `rgba(235,232,240,${0.7 * (1 - k)})`; c.beginPath(); c.arc(f.x, f.y, f.r + k * 11, 0, TAU); c.fill(); }
      else if (f.type === 'bubble') { c.strokeStyle = `rgba(255,255,255,${0.9 * (1 - k)})`; c.lineWidth = 1.2; c.beginPath(); c.arc(f.x + Math.sin(f.t * 6) * 2, f.y, 2.5, 0, TAU); c.stroke(); }
      else { drawStar(c, f.x, f.y, 4 * (1 - k) + 1.5, f.col || '#ffe066', f.t * 6, 5, 0.45); f.vy += 50 * dt; }
    }
    cityFx = cityFx.filter(f => f.t < f.life);
    // Möwen
    for (const g of gulls) { g.x += g.v * dt; if (g.x > CW + 300) g.x = -300; const y = g.y + Math.sin(t + g.ph) * 10, fl = Math.sin(t * 8 + g.ph) * 5; c.strokeStyle = '#fff'; c.lineWidth = 2.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(g.x - 10, y - fl); c.quadraticCurveTo(g.x - 4, y - 6, g.x, y); c.quadraticCurveTo(g.x + 4, y - 6, g.x + 10, y - fl); c.stroke(); c.lineCap = 'butt'; }
    // Stufen-Schilde, Namensschild, Pfeile
    for (const pl of CITY_PLOTS) {
      if (DECOR[pl.k]) continue;
      const lv = bld(pl.k), [x, y] = P(pl.u + 0.74, pl.v + 0.74, BASEZ), st = buildState(pl.k);
      const col = lv >= 5 ? '#ffcf3a' : lv ? '#3b82f6' : '#9aa1ab';
      c.save(); c.translate(x, y - 6);
      c.fillStyle = col; c.strokeStyle = edgeC(col); c.lineWidth = 2;
      c.beginPath(); c.moveTo(-10, -10); c.lineTo(10, -10); c.lineTo(10, 2); c.quadraticCurveTo(10, 9, 0, 13); c.quadraticCurveTo(-10, 9, -10, 2); c.closePath(); c.fill(); c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(-8, -8, 16, 5);
      c.fillStyle = '#fff'; c.font = 'bold 13px "Trebuchet MS",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.strokeStyle = edgeC(col); c.lineWidth = 3; c.strokeText(lv, 0, 1); c.fillText(lv, 0, 1);
      if (st.state === 'ok') { const b = Math.sin(t * 5) * 2.5; c.fillStyle = '#51cf66'; c.strokeStyle = '#1b5e20'; c.lineWidth = 2; c.beginPath(); c.moveTo(14, -16 + b); c.lineTo(22, -6 + b); c.lineTo(17, -6 + b); c.lineTo(17, 2 + b); c.lineTo(11, 2 + b); c.lineTo(11, -6 + b); c.lineTo(6, -6 + b); c.closePath(); c.fill(); c.stroke(); }
      c.restore();
    }
    const showName = this.hover || this.sel;
    const pl = CITY_PLOTS.find(p => p.k === showName);
    if (pl) {
      const name = DECOR[pl.k] ? DECOR[pl.k].name : `${BUILDINGS[pl.k].name} · ${bld(pl.k) ? 'Stufe ' + bld(pl.k) : 'Bauplatz'}`;
      const [x, y] = P(pl.u, pl.v, BASEZ + buildingTop(pl.k, bld(pl.k)) + 14);
      c.font = 'bold 13px "Trebuchet MS",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      const w = c.measureText(name).width + 18, by = y + Math.sin(t * 2) * 2;
      c.fillStyle = 'rgba(29,20,51,0.82)'; roundRect(c, x - w / 2, by - 11, w, 22, 11); c.fill();
      c.beginPath(); c.moveTo(x - 6, by + 10); c.lineTo(x, by + 16); c.lineTo(x + 6, by + 10); c.fill();
      c.fillStyle = '#fff'; c.fillText(name, x, by + 1);
      c.textBaseline = 'alphabetic';
    }
  },
  trees() {
    if (this._trees) return this._trees;
    const T = [], { a0, a1 } = ISL, cols = ['#5ccf4c', '#47b83b', '#82c91e', '#3fae5c'];
    let i = 0;
    for (let s = a0 + 0.3; s < a1 - 0.2; s += 0.62) {
      for (const [u, v] of [[a0 + 0.3, s], [s, a0 + 0.3], [a1 - 0.25, s], [s, a1 - 0.25]]) {
        i++; if (rnd(i * 3) < 0.25) continue;
        if ([1, 3, 5].some(k => Math.abs(u - k) < 0.4 || Math.abs(v - k) < 0.4)) continue;
        T.push({ u: u + (rnd(i) - 0.5) * 0.15, v: v + (rnd(i + 5) - 0.5) * 0.15, s: 0.75 + rnd(i + 2) * 0.35, col: cols[i % 4], seed: i });
      }
    }
    return (this._trees = T);
  },
  drawPlot(c, pl, t) {
    const an = this.anim[pl.k] || 0;
    if (an > 0) this.anim[pl.k] = Math.max(0, an - 0.02);
    const [x, y] = P(pl.u, pl.v, BASEZ);
    c.save();
    if (an > 0) { const s = 1 + Math.sin(an * Math.PI * 3) * 0.12 * an; c.translate(x, y); c.scale(1 / s, s); c.translate(-x, -y); }
    const lv = bld(pl.k);
    drawPlotBuilding(c, pl.k, lv, t, pl.u, pl.v);
    c.restore();
  },
  burst(k) {
    const pl = CITY_PLOTS.find(p => p.k === k); const [x, y] = P(pl.u, pl.v, 40);
    for (let i = 0; i < 30; i++) { const q = Math.random() * TAU, sp = 40 + Math.random() * 90; cityFx.push({ type: 'spark', x, y, vx: Math.cos(q) * sp, vy: Math.sin(q) * sp - 70, life: 1 + Math.random() * 0.6, t: 0, col: ['#ffe066', '#fff', '#8ce99a', '#74c0fc'][i % 4] }); }
    for (let i = 0; i < 8; i++) { const [px, py] = P(pl.u - 0.6 + Math.random() * 1.2, pl.v + 0.6, BASEZ); cityFx.push({ type: 'smoke', x: px, y: py, vx: (Math.random() - 0.5) * 20, vy: -10, life: 1.2, t: 0, r: 6 }); }
    this.anim[k] = 1;
  },
  card() {
    const k = this.sel, box = $('city-card');
    if (DECOR[k]) { const D = DECOR[k]; box.innerHTML = `<div class="cc-head"><span class="cc-icon">${D.icon}</span><div><b>${D.name}</b><small>Dekoration</small></div></div><p>${D.desc}</p><p class="dim">Tippe ein Gebäude an, um es auszubauen. Ziehen verschiebt die Ansicht, Mausrad oder zwei Finger zoomen.</p>`; return; }
    const B = BUILDINGS[k], st = buildState(k), lv = st.lv;
    let btn;
    if (st.state === 'max') btn = `<button class="btn" disabled>Maximale Stufe</button>`;
    else if (st.state === 'locked') btn = `<button class="btn" disabled>🔒 ${st.why}</button>`;
    else btn = `<button class="btn ${st.state === 'poor' ? 'poor' : ''}" id="cc-buy" ${st.state === 'poor' ? 'disabled' : ''}>${lv ? 'Ausbauen' : 'Bauen'} · 🪸 ${st.cost}</button>`;
    box.innerHTML = `<div class="cc-head"><span class="cc-icon">${B.icon}</span><div><b>${B.name}</b><small>Stufe ${lv} / 5</small></div></div>
      <div class="bld-pips big">${[0, 1, 2, 3, 4].map(i => `<span class="${i < lv ? 'on' : ''}"></span>`).join('')}</div>
      <p>${B.per}${k === 'hall' || k === 'akademie' ? '' : ' (pro Stufe)'}.</p>
      <div class="cc-eff"><div><small>Jetzt</small><b>${lv ? B.eff(lv) : '–'}</b></div>${st.state !== 'max' ? `<div><small>Nächste Stufe</small><b>${B.eff(lv + 1)}</b></div>` : ''}</div>
      ${btn}
      ${k === 'akademie' ? `<button class="btn orange" id="cc-acad">🎓 Akademie öffnen</button>` : ''}
      ${st.state === 'poor' ? `<p class="dim">Korallen bekommst du für jede überstandene Runde und für Siege.</p>` : ''}`;
    const b = $('cc-buy');
    if (b) b.onclick = () => { if (buyBuilding(k)) { Sound.upgrade && Sound.upgrade(); this.burst(k); this.card(); this.res(); toast(`${B.name} Stufe ${lv + 1}`, B.eff(lv + 1)); } };
    const a = $('cc-acad'); if (a) a.onclick = () => Academy.open();
  },
  init() {
    const cv = $('city-canvas');
    cv.addEventListener('pointerdown', e => {
      try { cv.setPointerCapture(e.pointerId); } catch (err) { }
      this.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.ptrs.size === 1) this.drag = { x: e.clientX, y: e.clientY, cx: this.cam.x, cy: this.cam.y, moved: false };
      else if (this.ptrs.size === 2) { const [a, b] = [...this.ptrs.values()]; this.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: this.cam.z }; this.drag = null; }
    });
    cv.addEventListener('pointermove', e => {
      if (this.ptrs.has(e.pointerId)) this.ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pinch && this.ptrs.size === 2) { const [a, b] = [...this.ptrs.values()]; this.cam.z = this.pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / this.pinch.d; this.clamp(); return; }
      if (this.drag && this.ptrs.size === 1) {
        const dx = e.clientX - this.drag.x, dy = e.clientY - this.drag.y;
        if (Math.hypot(dx, dy) > 6) this.drag.moved = true;
        if (this.drag.moved) { const s = this.scale(); this.cam.x = this.drag.cx - dx / s; this.cam.y = this.drag.cy - dy / s; this.clamp(); cv.style.cursor = 'grabbing'; return; }
      }
      const [x, y] = this.toCity(e); const pl = this.pick(x, y); this.hover = pl ? pl.k : null; cv.style.cursor = pl ? 'pointer' : 'grab';
    });
    const up = e => {
      const wasTap = this.drag && !this.drag.moved && this.ptrs.size === 1;
      this.ptrs.delete(e.pointerId);
      if (this.ptrs.size < 2) this.pinch = null;
      if (wasTap) { const [x, y] = this.toCity(e); const pl = this.pick(x, y); if (pl) { this.sel = pl.k; this.card(); Sound.init && Sound.init(); } }
      if (!this.ptrs.size) this.drag = null;
      if (e.pointerType !== 'mouse') this.hover = null;
    };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') this.hover = null; });
    cv.addEventListener('wheel', e => {
      e.preventDefault();
      const [x, y] = this.toCity(e), f = Math.exp(-e.deltaY * 0.0015);
      this.cam.z *= f; this.clamp();
      const [x2, y2] = this.toCity(e); this.cam.x += x - x2; this.cam.y += y - y2; this.clamp();
    }, { passive: false });
    $('city-back').onclick = () => this.close();
    window.addEventListener('resize', () => { if (!$('city').classList.contains('hidden')) this.fit(); });
  },
};

// ---------- Akademie ----------
const Academy = {
  open() { this.build(); $('acad-modal').classList.remove('hidden'); },
  build() {
    const lv = bld('akademie');
    $('acad-info').innerHTML = `Du hast <b>★ ${Profile.d.stars}</b> Seesterne. Akademie Stufe ${lv}: ` +
      (lv >= 2 ? 'Skills und Meisterstufen verfügbar.' : lv >= 1 ? 'Skills verfügbar. Meisterstufen ab Stufe 2.' : '<b>Baue zuerst die Schildi-Akademie in der Stadt.</b>');
    const list = $('acad-list'); list.innerHTML = '';
    for (const k of TOWER_ORDER) {
      const row = document.createElement('div'); row.className = 'acad-row' + (towerUnlocked(k) ? '' : ' locked');
      const ic = document.createElement('div'); ic.className = 'acad-icon'; ic.appendChild(towerIcon(k, 44, skill(k, 'master') ? [5, 0, 0] : [0, 0, 0]));
      row.appendChild(ic);
      const name = document.createElement('div'); name.className = 'acad-name'; name.innerHTML = `<b>${TOWERS[k].name}</b>` + (towerUnlocked(k) ? '' : `<small>🔒 Rang ${TOWER_RANK[k]}</small>`);
      row.appendChild(name);
      const sk = document.createElement('div'); sk.className = 'acad-skills';
      for (const s of Object.keys(SKILLS)) {
        const S = SKILLS[s], st = skillState(k, s);
        const b = document.createElement('button'); b.className = 'skill ' + st + (s === 'master' ? ' master' : '');
        b.title = S.desc;
        b.innerHTML = `<b>${s === 'master' ? '👑 ' : ''}${S.name}</b><small>${S.desc}</small><span>${st === 'owned' ? '✓ Gelernt' : st === 'rank' ? '🔒 Rang' : st === 'acad' ? (s === 'master' ? '🔒 Akademie 2' : '🔒 Akademie 1') : '★ ' + S.cost}</span>`;
        b.disabled = st !== 'ok';
        b.onclick = () => { if (buySkill(k, s)) { Sound.upgrade && Sound.upgrade(); toast(`${TOWERS[k].name}: ${S.name}`, S.desc); this.build(); City.res(); } };
        sk.appendChild(b);
      }
      row.appendChild(sk);
      list.appendChild(row);
    }
  },
  init() { $('acad-close').onclick = () => { $('acad-modal').classList.add('hidden'); UI.buildProfile(); }; },
};

City.init();
Academy.init();
