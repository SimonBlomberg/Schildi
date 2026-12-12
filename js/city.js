'use strict';
// =====================================================================
// Schildi-Stadt: isometrische Insel, auf der man Gebäude ausbaut.
// =====================================================================

const CW = 1000, CH = 640;
const CT = { TW: 104, TH: 52, OX: 500, OY: 190 };
// Bauplätze im Raster (u, v). Wege liegen zwischen den Plätzen.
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

function P(u, v, z = 0) { return [CT.OX + (u - v) * CT.TW / 2, CT.OY + (u + v) * CT.TH / 2 - z]; }
function cpoly(c, pts, fill, stroke = 'rgba(10,25,60,0.55)', lw = 1.5) {
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.lineJoin = 'round'; c.stroke(); }
}
function isoBox(c, u, v, hw, hd, z0, h, col, opt = {}) {
  const u0 = u - hw, u1 = u + hw, v0 = v - hd, v1 = v + hd;
  cpoly(c, [P(u0, v1, z0), P(u1, v1, z0), P(u1, v1, z0 + h), P(u0, v1, z0 + h)], opt.left || col);
  cpoly(c, [P(u1, v0, z0), P(u1, v1, z0), P(u1, v1, z0 + h), P(u1, v0, z0 + h)], opt.right || shade(col, -0.22));
  cpoly(c, [P(u0, v0, z0 + h), P(u1, v0, z0 + h), P(u1, v1, z0 + h), P(u0, v1, z0 + h)], opt.top || shade(col, 0.18));
}
// Fenster/Schilder auf der linken (v1) bzw. rechten (u1) Seite
function faceQuad(c, side, u, v, hw, hd, s0, s1, z0, z1, fill, stroke) {
  let pts;
  if (side === 'L') { const a = u - hw + s0 * 2 * hw, b = u - hw + s1 * 2 * hw, vv = v + hd; pts = [P(a, vv, z0), P(b, vv, z0), P(b, vv, z1), P(a, vv, z1)]; }
  else { const a = v - hd + s0 * 2 * hd, b = v - hd + s1 * 2 * hd, uu = u + hw; pts = [P(uu, a, z0), P(uu, b, z0), P(uu, b, z1), P(uu, a, z1)]; }
  cpoly(c, pts, fill, stroke === undefined ? 'rgba(10,25,60,0.5)' : stroke, 1);
}
function windows(c, u, v, hw, hd, z0, h, n, lit, t) {
  const rows = Math.max(1, Math.floor(h / 16));
  for (let r = 0; r < rows; r++) {
    const za = z0 + 6 + r * 16, zb = za + 8;
    if (zb > z0 + h - 3) break;
    for (let i = 0; i < n; i++) {
      const s0 = (i + 0.3) / n, s1 = (i + 0.7) / n;
      const on = lit && Math.sin(t * 0.7 + i * 2.1 + r * 3.3) > -0.4;
      faceQuad(c, 'L', u, v, hw, hd, s0, s1, za, zb, on ? '#ffe98a' : '#4dabf7');
      faceQuad(c, 'R', u, v, hw, hd, s0, s1, za, zb, on ? '#f5d76e' : '#339af0');
    }
  }
}
function pyramid(c, u, v, hw, hd, z, h, col) {
  const ap = P(u, v, z + h);
  cpoly(c, [P(u - hw, v + hd, z), P(u + hw, v + hd, z), ap], col);
  cpoly(c, [P(u + hw, v - hd, z), P(u + hw, v + hd, z), ap], shade(col, -0.2));
}
function isoR(r) { return [r * CT.TW / 2 * Math.SQRT2, r * CT.TH / 2 * Math.SQRT2]; }
function cylinder(c, u, v, r, z, h, col, bands) {
  const [cx, cy] = P(u, v, z), [rx, ry] = isoR(r);
  const g = c.createLinearGradient(cx - rx, 0, cx + rx, 0);
  g.addColorStop(0, shade(col, 0.15)); g.addColorStop(0.45, col); g.addColorStop(1, shade(col, -0.3));
  c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI); c.lineTo(cx - rx, cy - h); c.ellipse(cx, cy - h, rx, ry, 0, Math.PI, 0, true); c.closePath();
  c.fillStyle = g; c.fill();
  if (bands) {
    c.save(); c.clip();
    for (let i = 0; i < bands.n; i++) {
      if (i % 2) continue;
      const za = h * i / bands.n, zb = h * (i + 1) / bands.n;
      c.fillStyle = bands.col;
      c.beginPath(); c.ellipse(cx, cy - za, rx, ry, 0, 0, Math.PI); c.lineTo(cx - rx, cy - zb); c.ellipse(cx, cy - zb, rx, ry, 0, Math.PI, 0, true); c.closePath(); c.fill();
    }
    c.restore();
  }
  c.strokeStyle = 'rgba(10,25,60,0.55)'; c.lineWidth = 1.5;
  c.beginPath(); c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI); c.lineTo(cx - rx, cy - h); c.ellipse(cx, cy - h, rx, ry, 0, Math.PI, 0, true); c.closePath(); c.stroke();
  c.fillStyle = shade(col, 0.2); c.beginPath(); c.ellipse(cx, cy - h, rx, ry, 0, 0, TAU); c.fill(); c.stroke();
}
function cone(c, u, v, r, z, h, col) {
  const [cx, cy] = P(u, v, z), [rx, ry] = isoR(r);
  const g = c.createLinearGradient(cx - rx, 0, cx + rx, 0);
  g.addColorStop(0, shade(col, 0.2)); g.addColorStop(1, shade(col, -0.3));
  c.beginPath(); c.moveTo(cx - rx, cy); c.lineTo(cx, cy - h); c.lineTo(cx + rx, cy); c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI); c.closePath();
  c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(10,25,60,0.55)'; c.lineWidth = 1.5; c.stroke();
}
function dome(c, u, v, r, z, hh, col, shell) {
  const [cx, cy] = P(u, v, z), [rx, ry] = isoR(r);
  const g = c.createRadialGradient(cx - rx * 0.35, cy - hh * 0.7, 2, cx, cy - hh * 0.3, rx * 1.2);
  g.addColorStop(0, shade(col, 0.45)); g.addColorStop(0.5, col); g.addColorStop(1, shade(col, -0.35));
  c.beginPath(); c.ellipse(cx, cy, rx, hh, 0, Math.PI, 0); c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI); c.closePath();
  c.fillStyle = g; c.fill();
  if (shell) {
    c.save(); c.clip(); c.strokeStyle = shade(col, -0.45); c.lineWidth = 2;
    for (let i = -2; i <= 2; i++) { c.beginPath(); c.ellipse(cx + i * rx * 0.36, cy, rx * 0.2, hh * 1.05, 0, Math.PI, 0); c.stroke(); }
    c.beginPath(); c.ellipse(cx, cy - hh * 0.05, rx, hh * 0.55, 0, Math.PI, 0); c.stroke();
    c.restore();
  }
  c.strokeStyle = 'rgba(10,25,60,0.6)'; c.lineWidth = 1.8;
  c.beginPath(); c.ellipse(cx, cy, rx, hh, 0, Math.PI, 0); c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI); c.closePath(); c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.45)'; c.beginPath(); c.ellipse(cx - rx * 0.35, cy - hh * 0.6, rx * 0.18, hh * 0.12, -0.5, 0, TAU); c.fill();
}
function flag(c, x, y, col, t, h = 22) {
  c.strokeStyle = '#495057'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - h); c.stroke();
  c.fillStyle = col; c.strokeStyle = 'rgba(10,25,60,0.6)'; c.lineWidth = 1;
  c.beginPath(); c.moveTo(x, y - h);
  for (let i = 0; i <= 6; i++) c.lineTo(x + i * 3, y - h + Math.sin(t * 6 + i * 0.9) * 1.6 * (i / 6));
  for (let i = 6; i >= 0; i--) c.lineTo(x + i * 3, y - h + 9 + Math.sin(t * 6 + i * 0.9) * 1.6 * (i / 6));
  c.closePath(); c.fill(); c.stroke();
}
function sphereTree(c, u, v, s, t, col = '#51cf66') {
  const [x, y] = P(u, v, 0);
  c.fillStyle = 'rgba(0,0,0,0.18)'; c.beginPath(); c.ellipse(x, y, 10 * s, 5 * s, 0, 0, TAU); c.fill();
  c.fillStyle = '#8d5a2b'; c.fillRect(x - 2 * s, y - 14 * s, 4 * s, 14 * s);
  const sway = Math.sin(t * 1.5 + u * 3 + v) * 1.2;
  const g = c.createRadialGradient(x - 4 * s + sway, y - 24 * s, 2, x + sway, y - 20 * s, 13 * s);
  g.addColorStop(0, shade(col, 0.35)); g.addColorStop(1, shade(col, -0.25));
  c.fillStyle = g; c.strokeStyle = 'rgba(10,40,20,0.6)'; c.lineWidth = 1.5;
  c.beginPath(); c.arc(x + sway, y - 20 * s, 11 * s, 0, TAU); c.fill(); c.stroke();
}

// ---------- Einzelne Gebäude ----------
function drawPlotBuilding(c, k, lv, t, u, v) {
  const L = lv;
  if (DECOR[k]) return drawDecor(c, k, t, u, v);
  if (!L) return drawConstruction(c, t, u, v);
  const gold = L >= 5;
  switch (k) {
    case 'hall': {
      const h = 22 + 5 * L;
      isoBox(c, u, v, 0.62, 0.62, 2, h, '#ffe8b0');
      windows(c, u, v, 0.62, 0.62, 2, h, 3, true, t);
      faceQuad(c, 'L', u, v, 0.62, 0.62, 0.4, 0.6, 2, 18, '#8d5a2b');
      if (L >= 3) for (const [du, dv] of [[-0.55, 0.55], [0.55, 0.55], [0.55, -0.55]]) { cylinder(c, u + du, v + dv, 0.13, 2, h + 14, '#ffd8a8'); cone(c, u + du, v + dv, 0.16, h + 16, 16, gold ? '#ffd43b' : '#e8590c'); }
      dome(c, u, v, 0.5, h + 2, 30 + 4 * L, gold ? '#ffd43b' : '#40c057', true);
      const [fx, fy] = P(u, v, h + 32 + 4 * L);
      flag(c, fx, fy, '#ff6b6b', t, 18);
      break;
    }
    case 'bank': {
      const h = 18 + 5 * L;
      isoBox(c, u, v, 0.55, 0.5, 2, h, '#e7f5ff');
      for (let i = 0; i < 4; i++) faceQuad(c, 'L', u, v, 0.55, 0.5, 0.12 + i * 0.22, 0.2 + i * 0.22, 4, h - 2, '#ffffff');
      pyramid(c, u, v, 0.6, 0.55, h + 2, 18 + L * 2, '#ffd43b');
      const [x, y] = P(u + 0.55, v, 2 + h * 0.55);
      c.fillStyle = '#fff'; c.strokeStyle = '#1971c2'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 6, 0, TAU); c.fill(); c.stroke();
      if (L >= 3) { for (let i = 0; i < L - 1; i++) { const [px, py] = P(u - 0.4 + i * 0.18, v + 0.75, 0); c.fillStyle = '#fff4e6'; c.beginPath(); c.arc(px, py - 3, 3.5, 0, TAU); c.fill(); c.stroke(); } }
      break;
    }
    case 'lazarett': {
      const h = 16 + 5 * L;
      isoBox(c, u, v, 0.58, 0.5, 2, h, '#f8f9fa');
      windows(c, u, v, 0.58, 0.5, 2, h, 2, false, t);
      faceQuad(c, 'L', u, v, 0.58, 0.5, 0.42, 0.58, 2 + h * 0.25, 2 + h * 0.85, '#fa5252', null);
      faceQuad(c, 'L', u, v, 0.58, 0.5, 0.3, 0.7, 2 + h * 0.45, 2 + h * 0.65, '#fa5252', null);
      isoBox(c, u, v, 0.6, 0.52, 2 + h, 3, '#51cf66');
      if (L >= 4) { const [x, y] = P(u, v, h + 6); c.fillStyle = '#fff'; c.font = 'bold 14px sans-serif'; c.textAlign = 'center'; c.fillText('H', x, y + 5); }
      break;
    }
    case 'schmiede': {
      const h = 16 + 4 * L;
      isoBox(c, u, v, 0.55, 0.55, 2, h, '#e8590c');
      faceQuad(c, 'L', u, v, 0.55, 0.55, 0.35, 0.65, 2, 16, `rgba(255,${180 + Math.sin(t * 9) * 40 | 0},60,1)`);
      pyramid(c, u, v, 0.6, 0.6, h + 2, 12, '#862e9c');
      cylinder(c, u + 0.3, v - 0.3, 0.1, h, 16 + L * 3, '#868e96');
      cityPuff(u + 0.3, v - 0.3, h + 18 + L * 3, 'smoke', 0.05 + L * 0.02);
      if (L >= 3) { const [x, y] = P(u + 0.75, v + 0.3, 0); c.fillStyle = '#495057'; c.fillRect(x - 6, y - 8, 12, 6); c.fillRect(x - 3, y - 2, 6, 4); }
      break;
    }
    case 'kaserne': {
      const h = 18 + 5 * L;
      isoBox(c, u, v, 0.6, 0.55, 2, h, '#adb5bd');
      windows(c, u, v, 0.6, 0.55, 2, h, 2, false, t);
      for (const [du, dv] of [[-0.45, 0.45], [0, 0.45], [0.45, 0.45], [0.45, 0], [0.45, -0.45]]) isoBox(c, u + du, v + dv, 0.1, 0.1, 2 + h, 7, '#ced4da');
      const [fx, fy] = P(u - 0.3, v - 0.3, h + 2);
      flag(c, fx, fy, '#1c7ed6', t, 24 + L * 2);
      if (L >= 4) { cylinder(c, u - 0.5, v + 0.5, 0.18, 2, h + 16, '#ced4da'); cone(c, u - 0.5, v + 0.5, 0.22, h + 18, 14, '#1c7ed6'); }
      break;
    }
    case 'zauber': {
      const h = 34 + 9 * L;
      cylinder(c, u, v, 0.34, 2, h, '#9775fa', { n: 6, col: '#7048e8' });
      cone(c, u, v, 0.44, h + 2, 30 + L * 3, '#5f3dc4');
      const [x, y] = P(u, v, h + 44 + L * 3 + Math.sin(t * 2) * 4);
      const g = c.createRadialGradient(x, y, 1, x, y, 12); g.addColorStop(0, '#fff'); g.addColorStop(0.4, '#e599f7'); g.addColorStop(1, 'rgba(204,93,232,0)');
      c.fillStyle = g; c.beginPath(); c.arc(x, y, 12, 0, TAU); c.fill();
      for (let i = 0; i < 2 + L; i++) { const q = t * 1.8 + i * TAU / (2 + L); const [sx, sy] = P(u + Math.cos(q) * 0.6, v + Math.sin(q) * 0.6, h * 0.5 + Math.sin(q * 2) * 10); drawStar(c, sx, sy, 3, '#f3d9fa', q, 4, 0.5); }
      break;
    }
    case 'markt': {
      const cols = ['#ff6b6b', '#4dabf7', '#ffd43b', '#69db7c', '#f783ac'];
      const n = Math.min(4, 1 + Math.ceil(L / 1.5));
      const spots = [[-0.32, -0.32], [0.32, -0.32], [-0.32, 0.32], [0.32, 0.32]].slice(0, n);
      spots.sort((a, b) => (a[0] + a[1]) - (b[0] + b[1]));
      spots.forEach(([du, dv], i) => {
        isoBox(c, u + du, v + dv, 0.24, 0.24, 2, 12, '#e6c48a');
        pyramid(c, u + du, v + dv, 0.3, 0.3, 14, 12, cols[(i + L) % cols.length]);
      });
      if (L >= 5) { const [x, y] = P(u, v, 34); drawStar(c, x, y, 6, '#ffd43b', t, 5, 0.5); }
      break;
    }
    case 'leuchtturm': {
      const h = 46 + 11 * L;
      isoBox(c, u, v, 0.45, 0.45, 2, 8, '#ced4da');
      cylinder(c, u, v, 0.28, 10, h, '#f8f9fa', { n: 6 + L, col: '#fa5252' });
      cylinder(c, u, v, 0.24, 10 + h, 14, '#fff3bf');
      cone(c, u, v, 0.32, 24 + h, 14, '#c92a2a');
      const [x, y] = P(u, v, 17 + h);
      c.save(); c.globalCompositeOperation = 'lighter';
      const a = t * 1.5;
      const g = c.createRadialGradient(x, y, 2, x, y, 160); g.addColorStop(0, 'rgba(255,240,150,0.6)'); g.addColorStop(1, 'rgba(255,240,150,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(x, y); c.arc(x, y, 160, a - 0.16, a + 0.16); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(x, y); c.arc(x, y, 160, a + Math.PI - 0.16, a + Math.PI + 0.16); c.closePath(); c.fill();
      c.restore();
      break;
    }
    case 'akademie': {
      const h = 22 + 5 * L;
      isoBox(c, u, v, 0.6, 0.5, 2, h, '#4dabf7');
      windows(c, u, v, 0.6, 0.5, 2, h, 3, true, t);
      if (L >= 3) { isoBox(c, u - 0.1, v + 0.55, 0.35, 0.18, 2, h * 0.6, '#74c0fc'); }
      dome(c, u, v, 0.32, h + 2, 22 + L * 2, gold ? '#ffd43b' : '#f1f3f5');
      const [x, y] = P(u + 0.6, v, h * 0.6);
      c.fillStyle = '#fff'; c.strokeStyle = '#1864ab'; c.lineWidth = 1.5; c.fillRect(x - 2, y - 6, 10, 9); c.strokeRect(x - 2, y - 6, 10, 9);
      c.beginPath(); c.moveTo(x + 3, y - 6); c.lineTo(x + 3, y + 3); c.stroke();
      break;
    }
    case 'korallen': {
      isoBox(c, u, v, 0.62, 0.62, 0, 5, '#3bc9db', { top: '#66d9e8' });
      const n = 2 + L * 2;
      const cols = ['#ff8787', '#ffa94d', '#f783ac', '#da77f2'];
      const pts = [];
      for (let i = 0; i < n; i++) pts.push([u - 0.45 + ((i * 37) % 10) / 10 * 0.9, v - 0.45 + ((i * 61) % 10) / 10 * 0.9, i]);
      pts.sort((a, b) => (a[0] + a[1]) - (b[0] + b[1]));
      for (const [pu, pv, i] of pts) {
        const [x, y] = P(pu, pv, 5); const col = cols[i % 4]; const sw = Math.sin(t * 2 + i) * 2;
        c.strokeStyle = col; c.lineCap = 'round'; c.lineWidth = 4;
        c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + sw, y - 10, x - 4 + sw, y - 16 - L); c.moveTo(x, y - 6); c.quadraticCurveTo(x + 5 + sw, y - 10, x + 5 + sw, y - 14 - L); c.stroke();
        c.lineWidth = 1; c.lineCap = 'butt';
      }
      break;
    }
    case 'werft': {
      isoBox(c, u, v, 0.66, 0.66, 0, 5, '#a9744f', { top: '#c08a5c' });
      for (let i = 0; i < 5; i++) { const [a, b] = P(u - 0.66 + i * 0.33, v - 0.66, 5); const [a2, b2] = P(u - 0.66 + i * 0.33, v + 0.66, 5); c.strokeStyle = 'rgba(90,50,20,0.5)'; c.beginPath(); c.moveTo(a, b); c.lineTo(a2, b2); c.stroke(); }
      isoBox(c, u - 0.3, v - 0.3, 0.28, 0.28, 5, 14 + 2 * L, '#e9ecef');
      pyramid(c, u - 0.3, v - 0.3, 0.32, 0.32, 19 + 2 * L, 10, '#1c7ed6');
      const [bx, by] = P(u + 0.35, v + 0.3, 7 + Math.sin(t * 2) * 1.5);
      c.fillStyle = '#fff'; c.strokeStyle = '#495057'; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(bx - 14, by); c.lineTo(bx + 14, by); c.lineTo(bx + 9, by + 6); c.lineTo(bx - 9, by + 6); c.closePath(); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(bx, by); c.lineTo(bx, by - 18); c.lineTo(bx + 10, by - 4); c.closePath(); c.fillStyle = L >= 3 ? '#ffd43b' : '#f8f9fa'; c.fill(); c.stroke();
      if (L >= 2) { const [cx, cy] = P(u + 0.5, v - 0.5, 5); c.strokeStyle = '#f59f00'; c.lineWidth = 3; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx, cy - 34 - L * 3); c.lineTo(cx - 24, cy - 30 - L * 3); c.stroke(); c.lineWidth = 1; c.beginPath(); c.moveTo(cx - 20, cy - 31 - L * 3); c.lineTo(cx - 20, cy - 14 + Math.sin(t) * 3); c.stroke(); }
      break;
    }
    case 'flugfeld': {
      isoBox(c, u, v, 0.66, 0.66, 0, 4, '#868e96', { top: '#adb5bd' });
      const [x, y] = P(u, v, 4);
      c.strokeStyle = '#ffd43b'; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y, 30, 15, 0, 0, TAU); c.stroke();
      c.fillStyle = '#fff'; c.font = 'bold 15px sans-serif'; c.textAlign = 'center'; c.save(); c.translate(x, y); c.scale(1, 0.5); c.fillText('H', 0, 6); c.restore();
      if (L >= 3) { cylinder(c, u - 0.45, v - 0.45, 0.14, 4, 26 + L * 3, '#e9ecef'); cylinder(c, u - 0.45, v - 0.45, 0.18, 30 + L * 3, 8, '#74c0fc'); }
      if (L >= 2) {
        const hov = L >= 4 ? 10 + Math.sin(t * 2) * 4 : 0;
        drawTurtle(c, x + 4, y - 8 - hov, -Math.PI / 4, 'heli', [L >= 4 ? 2 : 0, 0, 0], t, { noPips: true, noShadow: true, scale: 0.6 });
      }
      const [wx, wy] = P(u + 0.55, v - 0.55, 4);
      c.strokeStyle = '#495057'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(wx, wy); c.lineTo(wx, wy - 20); c.stroke();
      c.fillStyle = '#ff922b'; c.beginPath(); c.moveTo(wx, wy - 20); c.lineTo(wx + 12, wy - 18 + Math.sin(t * 4) * 2); c.lineTo(wx, wy - 15); c.fill();
      break;
    }
    case 'sternwarte': {
      const h = 22 + 5 * L;
      cylinder(c, u, v, 0.4, 2, h, '#f1f3f5');
      dome(c, u, v, 0.4, h + 2, 26, gold ? '#ffd43b' : '#adb5bd');
      const [x, y] = P(u, v, h + 18);
      c.save(); c.translate(x, y); c.rotate(-0.7 + Math.sin(t * 0.4) * 0.2);
      c.fillStyle = '#495057'; c.fillRect(0, -3, 24, 6); c.fillStyle = '#74c0fc'; c.fillRect(22, -3.5, 3, 7); c.restore();
      for (let i = 0; i < L + 1; i++) { const [sx, sy] = P(u - 0.6 + i * 0.35, v - 0.8, h + 50 + (i % 2) * 14); drawStar(c, sx, sy, 2.5 + Math.sin(t * 3 + i) * 1, '#fff3bf', t + i, 5, 0.45); }
      break;
    }
  }
}
function drawConstruction(c, t, u, v) {
  cpoly(c, [P(u - 0.6, v - 0.6, 1), P(u + 0.6, v - 0.6, 1), P(u + 0.6, v + 0.6, 1), P(u - 0.6, v + 0.6, 1)], '#c9a46b', 'rgba(90,60,20,0.6)');
  for (let i = 0; i < 6; i++) { const [x, y] = P(u - 0.4 + (i * 0.37) % 0.8, v - 0.4 + (i * 0.53) % 0.8, 1); c.fillStyle = 'rgba(120,80,30,0.4)'; c.beginPath(); c.ellipse(x, y, 4, 2, 0, 0, TAU); c.fill(); }
  for (const [du, dv] of [[-0.6, -0.6], [0.6, -0.6], [0.6, 0.6], [-0.6, 0.6]]) { const [x, y] = P(u + du, v + dv, 0); c.fillStyle = '#8d5a2b'; c.fillRect(x - 1.5, y - 12, 3, 12); }
  const [x0, y0] = P(u - 0.6, v + 0.6, 8), [x1, y1] = P(u + 0.6, v + 0.6, 8), [x2, y2] = P(u + 0.6, v - 0.6, 8);
  c.strokeStyle = '#ffd43b'; c.lineWidth = 2; c.setLineDash([5, 4]); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.setLineDash([]);
  const [sx, sy] = P(u, v, 0);
  c.fillStyle = '#8d5a2b'; c.fillRect(sx - 1.5, sy - 22, 3, 22);
  c.fillStyle = '#fff4e6'; c.strokeStyle = '#8d5a2b'; c.lineWidth = 2; roundRect(c, sx - 13, sy - 36, 26, 16, 3); c.fill(); c.stroke();
  c.font = '12px sans-serif'; c.textAlign = 'center'; c.fillText('🔨', sx, sy - 24 + Math.sin(t * 3) * 0.5);
}
function drawDecor(c, k, t, u, v) {
  cpoly(c, [P(u - 0.66, v - 0.66, 2), P(u + 0.66, v - 0.66, 2), P(u + 0.66, v + 0.66, 2), P(u - 0.66, v + 0.66, 2)], '#69db7c', 'rgba(20,80,30,0.4)');
  if (k === 'd_brunnen') {
    cylinder(c, u, v, 0.48, 2, 8, '#ced4da');
    const [x, y] = P(u, v, 10); const [rx, ry] = isoR(0.42);
    c.fillStyle = '#4dabf7'; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill();
    cylinder(c, u, v, 0.08, 10, 16, '#e9ecef');
    for (let i = 0; i < 8; i++) { const q = i * TAU / 8, ph = (t * 1.2 + i * 0.13) % 1; const px = x + Math.cos(q) * rx * ph * 0.9, py = y - 26 + ph * ph * 26 * 1.0 - Math.sin(ph * Math.PI) * 12 + Math.sin(q) * ry * ph * 0.9; c.fillStyle = 'rgba(208,235,255,0.9)'; c.beginPath(); c.arc(px, py, 2.2, 0, TAU); c.fill(); }
  } else if (k === 'd_park') {
    const [x, y] = P(u + 0.25, v + 0.25, 2); c.fillStyle = '#74c0fc'; c.beginPath(); c.ellipse(x, y, 20, 9, 0, 0, TAU); c.fill(); c.strokeStyle = '#1c7ed6'; c.stroke();
    sphereTree(c, u - 0.35, v - 0.35, 1.1, t); sphereTree(c, u + 0.35, v - 0.4, 0.9, t, '#40c057'); sphereTree(c, u - 0.4, v + 0.35, 0.95, t, '#82c91e');
  } else {
    isoBox(c, u, v, 0.3, 0.3, 2, 14, '#dee2e6');
    const [x, y] = P(u, v, 26 + Math.sin(t * 1.3) * 1);
    c.save(); c.translate(x, y); c.scale(0.85, 0.85);
    drawTurtle(c, 0, 0, -Math.PI / 2 - 0.4, 'dart', [4, 0, 0], 0, { noPips: true, noShadow: true });
    c.restore();
  }
}

// ---------- Partikel und Spaziergänger ----------
let cityFx = [];
function cityPuff(u, v, z, type, chance) {
  if (Math.random() < chance) { const [x, y] = P(u, v, z); cityFx.push({ type, x, y, vx: (Math.random() - 0.3) * 8, vy: -14 - Math.random() * 6, life: 2, t: 0, r: 4 }); }
}
const walkers = [];
for (let i = 0; i < 10; i++) {
  const along = i % 2, line = [1, 3, 5][i % 3], keys = ['dart', 'tack', 'ice', 'wizard', 'boomer', 'ink', 'sniper', 'bomb', 'farm', 'super'];
  walkers.push({ along, line, p: Math.random() * 7 - 0.5, sp: (0.25 + Math.random() * 0.25) * (Math.random() < 0.5 ? -1 : 1), key: keys[i], seed: i * 1.3 });
}

// ---------- Stadtbildschirm ----------
const City = {
  sel: 'hall', hover: null, anim: {}, running: false, view: { s: 1, ox: 0, oy: 0 },
  open() {
    $('title').classList.add('hidden'); $('city').classList.remove('hidden');
    this.card(); this.res();
    if (!this.running) { this.running = true; this.last = performance.now(); requestAnimationFrame(n => this.frame(n)); }
    this.fit();
  },
  close() { $('city').classList.add('hidden'); UI.showTitle(); },
  res() { $('city-coral').textContent = Profile.d.coral || 0; $('city-stars').textContent = Profile.d.stars; },
  fit() {
    const cv = $('city-canvas'), box = cv.parentElement;
    const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    const s = Math.min(w / CW, h / CH);
    this.view = { s, ox: (w - CW * s) / 2, oy: (h - CH * s) / 2, dpr };
  },
  toCity(e) { const r = $('city-canvas').getBoundingClientRect(); const V = this.view; return [(e.clientX - r.left - V.ox) / V.s, (e.clientY - r.top - V.oy) / V.s]; },
  pick(x, y) {
    let best = null;
    const du = (x - CT.OX) / (CT.TW / 2), dv = (y - CT.OY) / (CT.TH / 2);
    const u = (du + dv) / 2, v = (dv - du) / 2;
    for (const pl of CITY_PLOTS) {
      const [cx, cy] = P(pl.u, pl.v, 0);
      const base = Math.abs(u - pl.u) < 0.75 && Math.abs(v - pl.v) < 0.75;
      const hgt = pl.k === 'leuchtturm' || pl.k === 'zauber' ? 130 : 80;
      const above = Math.abs(x - cx) < CT.TW * 0.42 && y < cy && y > cy - hgt;
      if ((base || above) && (!best || pl.u + pl.v > best.u + best.v)) best = pl;
    }
    return best;
  },
  frame(now) {
    if ($('city').classList.contains('hidden')) { this.running = false; return; }
    const dt = Math.min(0.1, (now - this.last) / 1000); this.last = now;
    const t = now / 1000;
    const cv = $('city-canvas'), c = cv.getContext('2d'), V = this.view;
    if (cv.width !== Math.round(cv.parentElement.clientWidth * (V.dpr || 1))) this.fit();
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
    c.setTransform(V.s * V.dpr, 0, 0, V.s * V.dpr, V.ox * V.dpr, V.oy * V.dpr);
    this.draw(c, t, dt);
    requestAnimationFrame(n => this.frame(n));
  },
  draw(c, t, dt) {
    // Meer
    const g = c.createLinearGradient(0, -200, 0, CH + 200);
    g.addColorStop(0, '#4fd1ff'); g.addColorStop(1, '#1565c0');
    c.fillStyle = g; c.fillRect(-600, -400, CW + 1200, CH + 800);
    c.strokeStyle = 'rgba(255,255,255,0.25)'; c.lineWidth = 2;
    for (let i = 0; i < 14; i++) { const y = (i * 53 + t * 8) % (CH + 100) - 50, x = (i * 173) % CW; c.beginPath(); c.arc(x, y, 14, 0.2 * Math.PI, 0.8 * Math.PI); c.stroke(); }
    // Quallen im Wasser
    for (let i = 0; i < 4; i++) {
      const x = [90, 900, 130, 880][i] + Math.sin(t * 0.5 + i) * 14, y = [120, 160, 520, 540][i] + Math.sin(t * 0.8 + i * 2) * 8;
      c.save(); c.globalAlpha = 0.75; c.translate(x, y); c.scale(0.8, 0.8);
      drawJelly(c, { t: ['red', 'blue', 'green', 'pink'][i], x: 0, y: 0, seed: i * 3, hp: 1, frozen: 0, slowT: 0 }, t); c.restore();
    }
    // Insel mit Seiten
    const a0 = -1.5, a1 = 7.5, depth = 34;
    const shore = [P(a0, a0, 0), P(a1, a0, 0), P(a1, a1, 0), P(a0, a1, 0)];
    c.fillStyle = 'rgba(255,255,255,0.35)';
    const wob = 1 + Math.sin(t * 1.5) * 0.01;
    c.save(); c.translate(CT.OX, CT.OY + 3.5 * CT.TH); c.scale(wob * 1.04, wob * 1.06); c.translate(-CT.OX, -(CT.OY + 3.5 * CT.TH));
    cpoly(c, shore, 'rgba(255,255,255,0.35)', null); c.restore();
    cpoly(c, [P(a0, a1, 0), P(a1, a1, 0), [P(a1, a1, 0)[0], P(a1, a1, 0)[1] + depth], [P(a0, a1, 0)[0], P(a0, a1, 0)[1] + depth]], '#c08a5c');
    cpoly(c, [P(a1, a0, 0), P(a1, a1, 0), [P(a1, a1, 0)[0], P(a1, a1, 0)[1] + depth], [P(a1, a0, 0)[0], P(a1, a0, 0)[1] + depth]], '#8d5a2b');
    cpoly(c, shore, '#ffe3a3');
    cpoly(c, [P(a0 + 0.35, a0 + 0.35), P(a1 - 0.35, a0 + 0.35), P(a1 - 0.35, a1 - 0.35), P(a0 + 0.35, a1 - 0.35)], '#8ce99a', null);
    // Wege
    const road = '#f1e3c6';
    for (const k of [1, 3, 5]) {
      cpoly(c, [P(k - 0.3, -0.8), P(k + 0.3, -0.8), P(k + 0.3, 6.8), P(k - 0.3, 6.8)], road, null);
      cpoly(c, [P(-0.8, k - 0.3), P(6.8, k - 0.3), P(6.8, k + 0.3), P(-0.8, k + 0.3)], road, null);
    }
    for (const k of [1, 3, 5]) for (let i = 0; i < 8; i++) { const [x, y] = P(k, i - 0.5 + 0.5, 0); c.fillStyle = 'rgba(160,120,70,0.25)'; c.beginPath(); c.ellipse(x, y, 5, 2.5, 0, 0, TAU); c.fill(); const [x2, y2] = P(i, k, 0); c.beginPath(); c.ellipse(x2, y2, 5, 2.5, 0, 0, TAU); c.fill(); }
    // Bäume am Rand
    for (let i = 0; i < 9; i++) { sphereTree(c, -1.05, i * 0.85 - 0.6, 0.7, t, i % 2 ? '#51cf66' : '#40c057'); }
    // Auswahl-Markierung
    const mark = (k, col, lw) => { const pl = CITY_PLOTS.find(p => p.k === k); if (!pl) return; cpoly(c, [P(pl.u - 0.72, pl.v - 0.72, 1), P(pl.u + 0.72, pl.v - 0.72, 1), P(pl.u + 0.72, pl.v + 0.72, 1), P(pl.u - 0.72, pl.v + 0.72, 1)], null, col, lw); };
    // Tiefensortiert zeichnen
    const items = CITY_PLOTS.map(pl => ({ d: pl.u + pl.v, f: () => this.drawPlot(c, pl, t) }));
    for (const w of walkers) {
      w.p += w.sp * dt; if (w.p > 6.8) { w.p = 6.8; w.sp *= -1; } if (w.p < -0.8) { w.p = -0.8; w.sp *= -1; }
      const u = w.along ? w.line : w.p, v = w.along ? w.p : w.line;
      items.push({ d: u + v + 0.01, f: () => { const [x, y] = P(u, v, 0); const ang = w.along ? (w.sp > 0 ? 2.03 : -1.11) : (w.sp > 0 ? 0.46 : 3.6); c.save(); c.translate(x, y - 2 + Math.abs(Math.sin(t * 8 + w.seed)) * -2); c.scale(0.42, 0.42); drawTurtle(c, 0, 0, ang, w.key, [0, 0, 0], t, { noPips: true, seed: w.seed }); c.restore(); } });
    }
    items.sort((a, b) => a.d - b.d);
    if (this.hover && this.hover !== this.sel) mark(this.hover, 'rgba(255,255,255,0.8)', 2);
    mark(this.sel, '#ffd43b', 3.5);
    for (const it of items) it.f();
    // Partikel
    for (const f of cityFx) {
      f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt;
      const k = f.t / f.life;
      if (f.type === 'smoke') { c.fillStyle = `rgba(230,230,235,${0.6 * (1 - k)})`; c.beginPath(); c.arc(f.x, f.y, f.r + k * 10, 0, TAU); c.fill(); }
      else { drawStar(c, f.x, f.y, 4 * (1 - k) + 1, f.col || '#ffe066', f.t * 6, 5, 0.45); f.vy += 40 * dt; }
    }
    cityFx = cityFx.filter(f => f.t < f.life);
    // Stufen-Schilder
    for (const pl of CITY_PLOTS) {
      if (DECOR[pl.k]) continue;
      const lv = bld(pl.k), [x, y] = P(pl.u + 0.62, pl.v + 0.62, 0);
      const st = buildState(pl.k);
      c.fillStyle = lv ? '#1259b8' : '#868e96'; c.strokeStyle = '#0a2350'; c.lineWidth = 2;
      c.beginPath(); c.arc(x, y - 4, 9, 0, TAU); c.fill(); c.stroke();
      c.fillStyle = '#fff'; c.font = 'bold 11px "Trebuchet MS",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(lv, x, y - 3.5);
      if (st.state === 'ok') { const b = Math.sin(t * 5) * 2; c.fillStyle = '#40c057'; c.beginPath(); c.moveTo(x + 9, y - 20 + b); c.lineTo(x + 15, y - 12 + b); c.lineTo(x + 3, y - 12 + b); c.closePath(); c.fill(); c.stroke(); }
      c.textBaseline = 'alphabetic';
    }
  },
  drawPlot(c, pl, t) {
    const an = this.anim[pl.k] || 0;
    if (an > 0) this.anim[pl.k] = Math.max(0, an - 0.02);
    const [x, y] = P(pl.u, pl.v, 0);
    c.save();
    if (an > 0) { const s = 1 + Math.sin(an * Math.PI * 3) * 0.12 * an; c.translate(x, y); c.scale(1 / s, s); c.translate(-x, -y); }
    // Bodenplatte
    if (!DECOR[pl.k]) cpoly(c, [P(pl.u - 0.68, pl.v - 0.68, 0), P(pl.u + 0.68, pl.v - 0.68, 0), P(pl.u + 0.68, pl.v + 0.68, 0), P(pl.u - 0.68, pl.v + 0.68, 0)], '#b2f2bb', 'rgba(20,80,30,0.35)');
    drawPlotBuilding(c, pl.k, bld(pl.k), t, pl.u, pl.v);
    c.restore();
  },
  burst(k) {
    const pl = CITY_PLOTS.find(p => p.k === k); const [x, y] = P(pl.u, pl.v, 30);
    for (let i = 0; i < 24; i++) { const q = Math.random() * TAU, sp = 40 + Math.random() * 80; cityFx.push({ type: 'spark', x, y, vx: Math.cos(q) * sp, vy: Math.sin(q) * sp - 60, life: 1 + Math.random() * 0.5, t: 0, col: ['#ffe066', '#fff', '#8ce99a', '#74c0fc'][i % 4] }); }
    this.anim[k] = 1;
  },
  card() {
    const k = this.sel, box = $('city-card');
    if (DECOR[k]) { const D = DECOR[k]; box.innerHTML = `<div class="cc-head"><span class="cc-icon">${D.icon}</span><div><b>${D.name}</b><small>Dekoration</small></div></div><p>${D.desc}</p><p class="dim">Tippe ein Gebäude an, um es auszubauen.</p>`; return; }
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
    cv.addEventListener('pointermove', e => { const [x, y] = this.toCity(e); const pl = this.pick(x, y); this.hover = pl ? pl.k : null; cv.style.cursor = pl ? 'pointer' : 'default'; });
    cv.addEventListener('pointerdown', e => { const [x, y] = this.toCity(e); const pl = this.pick(x, y); if (pl) { this.sel = pl.k; this.card(); Sound.init && Sound.init(); } });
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
