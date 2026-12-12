'use strict';
// ================= Zeichnen =================
const TAU = Math.PI * 2;

function shade(hex, amt) {
  let c = hex.replace('#', '');
  if (c.length === 3) c = c.split('').map(x => x + x).join('');
  let r = parseInt(c.substr(0, 2), 16), g = parseInt(c.substr(2, 2), 16), b = parseInt(c.substr(4, 2), 16);
  if (amt >= 0) { r += (255 - r) * amt; g += (255 - g) * amt; b += (255 - b) * amt; }
  else { r *= 1 + amt; g *= 1 + amt; b *= 1 + amt; }
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}

// ---------- Pfade ----------
function catmull(raw, segs) {
  const p = raw.map(a => ({ x: a[0], y: a[1] }));
  const out = [];
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[i - 1] || p[i], p1 = p[i], p2 = p[i + 1], p3 = p[i + 2] || p2;
    for (let k = 0; k < segs; k++) {
      const t = k / segs, t2 = t * t, t3 = t2 * t;
      out.push({
        x: 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3),
        y: 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3),
      });
    }
  }
  out.push(p[p.length - 1]);
  return out;
}
function makePath(raw, smooth) {
  const pts = smooth ? catmull(raw, 16) : raw.map(a => ({ x: a[0], y: a[1] }));
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  return { pts, cum, len: cum[cum.length - 1] };
}
function pathPos(path, d) {
  const { pts, cum } = path;
  if (d <= 0) return { x: pts[0].x, y: pts[0].y, a: Math.atan2(pts[1].y - pts[0].y, pts[1].x - pts[0].x) };
  let lo = 0, hi = cum.length - 1;
  if (d >= cum[hi]) { const a = pts[hi - 1], b = pts[hi]; return { x: b.x, y: b.y, a: Math.atan2(b.y - a.y, b.x - a.x) }; }
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] <= d) lo = m; else hi = m; }
  const a = pts[lo], b = pts[lo + 1], t = (d - cum[lo]) / (cum[lo + 1] - cum[lo] || 1);
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, a: Math.atan2(b.y - a.y, b.x - a.x) };
}
function distToSeg(px, py, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy;
  let t = l2 ? ((px - a.x) * dx + (py - a.y) * dy) / l2 : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (a.x + dx * t), py - (a.y + dy * t));
}
function distToPaths(paths, x, y) {
  let m = 1e9;
  for (const p of paths) for (let i = 0; i < p.pts.length - 1; i++) m = Math.min(m, distToSeg(x, y, p.pts[i], p.pts[i + 1]));
  return m;
}

// ---------- Hintergrund-Deko (kräftige Cartoon-Optik) ----------
let INK = '#1d3a14';
function softShadow(ctx, x, y, rx, ry) {
  ctx.save(); ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(x + 3, y + 5, rx, ry, 0, 0, TAU); ctx.fill(); ctx.restore();
}
// Runder Busch / Seegrasbusch im Stil klassischer Cartoon-Bäume
function drawBush(ctx, x, y, s, col, rnd) {
  const n = 5 + Math.floor(rnd() * 3), cs = [];
  for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd() * 0.5, d = s * 0.42; cs.push([x + Math.cos(a) * d, y + Math.sin(a) * d * 0.85, s * (0.42 + rnd() * 0.16)]); }
  cs.push([x, y, s * 0.55]);
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(x + 5, y + 8, s * 1.05, s * 0.85, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = INK; for (const [cx, cy, r] of cs) { ctx.beginPath(); ctx.arc(cx, cy, r + 2.5, 0, TAU); ctx.fill(); }
  ctx.fillStyle = shade(col, -0.12); for (const [cx, cy, r] of cs) { ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.fill(); }
  ctx.fillStyle = col; for (const [cx, cy, r] of cs) { ctx.beginPath(); ctx.arc(cx - r * 0.12, cy - r * 0.15, r * 0.82, 0, TAU); ctx.fill(); }
  ctx.fillStyle = shade(col, 0.3); for (const [cx, cy, r] of cs) { ctx.beginPath(); ctx.arc(cx - r * 0.3, cy - r * 0.35, r * 0.38, 0, TAU); ctx.fill(); }
  ctx.fillStyle = 'rgba(255,255,255,0.55)'; for (const [cx, cy, r] of cs.slice(0, 3)) { ctx.beginPath(); ctx.arc(cx - r * 0.4, cy - r * 0.45, r * 0.12, 0, TAU); ctx.fill(); }
}
function drawLeafClump(ctx, x, y, s, col, rnd) {
  softShadow(ctx, x, y, s * 0.9, s * 0.7);
  const n = 6 + Math.floor(rnd() * 3);
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + rnd() * 0.4, l = s * (0.85 + rnd() * 0.5);
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    ctx.fillStyle = col; ctx.strokeStyle = INK; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(l * 0.5, -l * 0.34, l, 0); ctx.quadraticCurveTo(l * 0.5, l * 0.34, 0, 0); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = shade(col, 0.35); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(l * 0.15, 0); ctx.lineTo(l * 0.8, 0); ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = shade(col, -0.35); ctx.beginPath(); ctx.arc(x, y, s * 0.18, 0, TAU); ctx.fill();
}
function drawRock(ctx, x, y, r, col, rnd) {
  softShadow(ctx, x, y, r, r * 0.75);
  const n = 8; ctx.beginPath();
  for (let i = 0; i < n; i++) { const a = i / n * TAU, rr = r * (0.82 + rnd() * 0.25); const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * 0.85; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
  ctx.closePath();
  ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2.8; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.save(); ctx.clip();
  ctx.fillStyle = shade(col, -0.22); ctx.beginPath(); ctx.ellipse(x + r * 0.3, y + r * 0.45, r * 1.0, r * 0.55, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = shade(col, 0.3); ctx.beginPath(); ctx.ellipse(x - r * 0.3, y - r * 0.35, r * 0.45, r * 0.25, -0.4, 0, TAU); ctx.fill();
  ctx.restore();
}
function drawShell(ctx, x, y, s, col, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); softShadow(ctx, 0, 0, s, s * 0.7);
  ctx.fillStyle = col; ctx.strokeStyle = shade(col, -0.6); ctx.lineWidth = 2.2; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(0, s * 0.6); ctx.arc(0, s * 0.6, s * 1.2, -Math.PI * 0.82, -Math.PI * 0.18); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.lineWidth = 1.4; ctx.strokeStyle = shade(col, -0.35);
  for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(0, s * 0.6); const a = -Math.PI / 2 + i * 0.2; ctx.lineTo(Math.cos(a) * s * 1.12, s * 0.6 + Math.sin(a) * s * 1.12); ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.ellipse(-s * 0.3, -s * 0.3, s * 0.25, s * 0.12, -0.5, 0, TAU); ctx.fill();
  ctx.restore();
}
function drawStar(ctx, x, y, r, col, rot, points = 5, inner = 0.45, ink) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.beginPath();
  for (let i = 0; i < points * 2; i++) { const a = i / (points * 2) * TAU - Math.PI / 2, rr = i % 2 ? r * inner : r; ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = ink || shade(col, -0.5); ctx.lineWidth = r > 8 ? 2.2 : 1.5; ctx.lineJoin = 'round'; ctx.stroke(); ctx.restore();
}
function drawStarfish(ctx, x, y, r, col, rot) {
  softShadow(ctx, x, y, r * 0.8, r * 0.6);
  drawStar(ctx, x, y, r, col, rot, 5, 0.45, shade(col, -0.55));
  ctx.fillStyle = shade(col, 0.45);
  for (let i = 0; i < 5; i++) { const a = rot + i / 5 * TAU - Math.PI / 2; for (let k = 1; k <= 2; k++) { ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * 0.3 * k, y + Math.sin(a) * r * 0.3 * k, 1.3, 0, TAU); ctx.fill(); } }
}
function drawCoral(ctx, x, y, s, col, rnd) {
  softShadow(ctx, x, y, s, s * 0.8);
  const n = 5 + Math.floor(rnd() * 4), cs = [];
  for (let i = 0; i < n; i++) { const a = rnd() * TAU, d = rnd() * s * 0.6; cs.push([x + Math.cos(a) * d, y + Math.sin(a) * d, s * (0.3 + rnd() * 0.3)]); }
  ctx.fillStyle = shade(col, -0.6); for (const [px, py, r] of cs) { ctx.beginPath(); ctx.arc(px, py, r + 2.2, 0, TAU); ctx.fill(); }
  for (const [px, py, r] of cs) {
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(px, py, r, 0, TAU); ctx.fill();
    ctx.fillStyle = shade(col, 0.35); ctx.beginPath(); ctx.arc(px - r * 0.3, py - r * 0.3, r * 0.4, 0, TAU); ctx.fill();
    ctx.fillStyle = shade(col, -0.3);
    for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(px + (rnd() - 0.3) * r * 0.9, py + (rnd() - 0.3) * r * 0.9, 1.4, 0, TAU); ctx.fill(); }
  }
}
function drawAnemone(ctx, x, y, s, col) {
  softShadow(ctx, x, y, s, s * 0.8);
  ctx.lineCap = 'round';
  ctx.strokeStyle = shade(col, -0.6); ctx.lineWidth = s * 0.25 + 3;
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s); ctx.stroke(); }
  ctx.strokeStyle = col; ctx.lineWidth = s * 0.25;
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s); ctx.stroke(); }
  ctx.fillStyle = shade(col, 0.55);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; ctx.beginPath(); ctx.arc(x + Math.cos(a) * s, y + Math.sin(a) * s, s * 0.15, 0, TAU); ctx.fill(); }
  ctx.fillStyle = shade(col, -0.35); ctx.strokeStyle = shade(col, -0.6); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, s * 0.35, 0, TAU); ctx.fill(); ctx.stroke();
}
function drawFlower(ctx, x, y, s, col) {
  ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.fillStyle = col;
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; ctx.beginPath(); ctx.arc(x + Math.cos(a) * s * 0.5, y + Math.sin(a) * s * 0.5, s * 0.42, 0, TAU); ctx.fill(); ctx.stroke(); }
  ctx.fillStyle = '#ffe14d'; ctx.beginPath(); ctx.arc(x, y, s * 0.35, 0, TAU); ctx.fill(); ctx.stroke();
}
function drawIceBlock(ctx, x, y, s, rnd) {
  softShadow(ctx, x, y, s, s * 0.7);
  ctx.beginPath(); const n = 6;
  for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd() * 0.3, rr = s * (0.8 + rnd() * 0.3); ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr * 0.85); }
  ctx.closePath();
  const g = ctx.createLinearGradient(x - s, y - s, x + s, y + s); g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#bdeaff'); g.addColorStop(1, '#5cc2f2');
  ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#1b6fa8'; ctx.lineWidth = 2.6; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x - s * 0.45, y - s * 0.25); ctx.lineTo(x - s * 0.05, y - s * 0.5); ctx.stroke();
}
function drawVent(ctx, x, y, s) {
  const g = ctx.createRadialGradient(x, y, 1, x, y, s * 1.8);
  g.addColorStop(0, 'rgba(255,190,60,0.7)'); g.addColorStop(1, 'rgba(255,90,0,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, s * 1.8, 0, TAU); ctx.fill();
  drawRock(ctx, x, y, s, '#4a2c2c', mulberry32(x * 13 + y));
  const g2 = ctx.createRadialGradient(x, y, 1, x, y, s * 0.5); g2.addColorStop(0, '#fff7c2'); g2.addColorStop(0.5, '#ffa41b'); g2.addColorStop(1, '#ff3b1f');
  ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(x, y, s * 0.45, 0, TAU); ctx.fill();
}
function drawWreck(ctx, x, y, r) {
  softShadow(ctx, x, y, r * 1.5, r * 0.8);
  ctx.save(); ctx.translate(x, y); ctx.rotate(-0.4);
  ctx.fillStyle = '#b36a2e'; ctx.strokeStyle = '#3d1f08'; ctx.lineWidth = 3.5; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(-r * 1.4, -r * 0.5); ctx.lineTo(r * 1.0, -r * 0.55); ctx.quadraticCurveTo(r * 1.6, 0, r * 1.0, r * 0.55); ctx.lineTo(-r * 1.4, r * 0.5); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#7a4214'; ctx.lineWidth = 1.8; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(-r * 1.35, i * r * 0.2); ctx.lineTo(r * 1.1, i * r * 0.2); ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,220,160,0.35)'; ctx.fillRect(-r * 1.3, -r * 0.48, r * 2.3, r * 0.14);
  ctx.fillStyle = '#7a4214'; ctx.strokeStyle = '#3d1f08'; ctx.lineWidth = 2; ctx.fillRect(-r * 0.2, -r * 0.08, r * 1.0, r * 0.16); ctx.strokeRect(-r * 0.2, -r * 0.08, r * 1.0, r * 0.16);
  ctx.fillStyle = '#2b1606'; ctx.beginPath(); ctx.arc(-r * 0.6, 0.1 * r, r * 0.22, 0, TAU); ctx.fill();
  ctx.restore();
}
function drawTrench(ctx, x, y, r) {
  const g = ctx.createRadialGradient(x, y, 2, x, y, r * 1.2);
  g.addColorStop(0, '#050a3a'); g.addColorStop(0.7, '#13238a'); g.addColorStop(1, 'rgba(19,35,138,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, r * 1.2, r, 0.3, 0, TAU); ctx.fill();
  ctx.fillStyle = '#5effe0';
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(x + Math.cos(i * 1.3) * r * 0.9, y + Math.sin(i * 1.3) * r * 0.7, 2.2, 0, TAU); ctx.fill(); }
}
function drawGlow(ctx, x, y, s, col) {
  const g = ctx.createRadialGradient(x, y, 1, x, y, s * 2); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, s * 2, 0, TAU); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(x, y, s * 0.3, 0, TAU); ctx.fill();
}
function drawBarrel(ctx, x, y, s) {
  softShadow(ctx, x, y, s, s * 0.8);
  ctx.fillStyle = '#d0843e'; ctx.strokeStyle = '#3d1f08'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(x, y, s, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(x, y, s * 0.6, 0, TAU); ctx.stroke();
  ctx.strokeStyle = '#8a95a3'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, s * 0.86, 0, TAU); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.beginPath(); ctx.arc(x - s * 0.35, y - s * 0.35, s * 0.2, 0, TAU); ctx.fill();
}
function drawAnchor(ctx, x, y, s, rot) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.lineCap = 'round';
  for (const [w, c] of [[s * 0.22 + 3, '#1f2a33'], [s * 0.22, '#7d8b99']]) {
    ctx.strokeStyle = c; ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(0, -s); ctx.lineTo(0, s); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, s, 0.3, Math.PI - 0.3); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -s * 1.15, s * 0.25, 0, TAU); ctx.stroke();
  }
  ctx.restore();
}

const FLOWER_COLS = ['#ff5ea8', '#ffffff', '#ffd23f', '#b46cff', '#ff7b3a'];
function decoFor(ctx, kind, x, y, s, rnd, theme) {
  const th = THEMES[theme];
  switch (kind) {
    case 'bush': drawBush(ctx, x, y, s * 1.05, th.bush || '#3fbf3f', rnd); break;
    case 'flower': drawFlower(ctx, x, y, s * 0.32, FLOWER_COLS[Math.floor(rnd() * FLOWER_COLS.length)]); break;
    case 'seaweed': drawLeafClump(ctx, x, y, s, th.leaf || '#3cc84a', rnd); break;
    case 'rock': drawRock(ctx, x, y, s * 0.7, th.rock || '#9aa5b8', rnd); break;
    case 'shell': drawShell(ctx, x, y, s * 0.5, ['#ffc58a', '#ff9ccb', '#fff07a', '#9be7ff'][Math.floor(rnd() * 4)], rnd() * TAU); break;
    case 'starfish': drawStarfish(ctx, x, y, s * 0.6, ['#ff7a1a', '#ff3d8b', '#ffc51a', '#b14dff'][Math.floor(rnd() * 4)], rnd() * TAU); break;
    case 'coral': drawCoral(ctx, x, y, s * 0.8, ['#ff4d5e', '#ff8a1f', '#c95cff', '#ff5ec4', '#1fd6c4'][Math.floor(rnd() * 5)], rnd); break;
    case 'anemone': drawAnemone(ctx, x, y, s * 0.55, ['#ff3d8b', '#b14dff', '#1fd6a4', '#ff8a1f'][Math.floor(rnd() * 4)]); break;
    case 'pebbles': for (let i = 0; i < 5; i++) { ctx.fillStyle = shade(th.path, -0.1 - rnd() * 0.2); ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(x + (rnd() - 0.5) * s, y + (rnd() - 0.5) * s, 3 + rnd() * 3, 2 + rnd() * 2, rnd() * 3, 0, TAU); ctx.fill(); ctx.stroke(); } break;
    case 'iceblock': drawIceBlock(ctx, x, y, s * 0.6, rnd); break;
    case 'snow': ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#8fcfee'; ctx.lineWidth = 1.2; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(x + (rnd() - 0.5) * s * 2, y + (rnd() - 0.5) * s * 2, 2 + rnd() * 3, 0, TAU); ctx.fill(); ctx.stroke(); } break;
    case 'ember': drawGlow(ctx, x, y, s * 0.45, 'rgba(255,140,30,0.75)'); break;
    case 'vent': drawVent(ctx, x, y, s * 0.45); break;
    case 'glow': drawGlow(ctx, x, y, s * 0.5, ['rgba(80,255,210,0.75)', 'rgba(190,110,255,0.75)', 'rgba(80,200,255,0.75)'][Math.floor(rnd() * 3)]); break;
    case 'barrel': drawBarrel(ctx, x, y, s * 0.45); break;
    case 'anchor': drawAnchor(ctx, x, y, s * 0.6, rnd() * TAU); break;
  }
}
function drawObstacle(ctx, o, theme) {
  const rnd = mulberry32(o.x * 31 + o.y * 7), th = THEMES[theme];
  switch (o.k) {
    case 'rock': drawRock(ctx, o.x, o.y, o.r, th.rock || '#9aa5b8', rnd); break;
    case 'bigshell': drawShell(ctx, o.x, o.y + o.r * 0.3, o.r * 0.9, '#ffa8d2', 0.2); break;
    case 'bigcoral': drawCoral(ctx, o.x, o.y, o.r, '#ff4d5e', rnd); break;
    case 'kelptree': drawBush(ctx, o.x, o.y, o.r * 1.05, th.bush || '#2fb84a', rnd); break;
    case 'wreck': drawWreck(ctx, o.x, o.y, o.r); break;
    case 'iceberg': drawIceBlock(ctx, o.x, o.y, o.r, rnd); break;
    case 'bigvent': drawVent(ctx, o.x, o.y, o.r * 0.8); break;
    case 'trench': drawTrench(ctx, o.x, o.y, o.r); break;
  }
}

function drawWater(ctx, w, theme) {
  const ice = theme === 'ice', deep = theme === 'deep';
  ctx.save();
  // Uferkante: Sandstreifen + dunkle Linie
  ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(w.x, w.y, w.rx + 10, w.ry + 10, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = ice ? '#ffffff' : deep ? '#5fd3ff' : '#ffe9a8'; ctx.beginPath(); ctx.ellipse(w.x, w.y, w.rx + 7, w.ry + 7, 0, 0, TAU); ctx.fill();
  const g = ctx.createRadialGradient(w.x - w.rx * 0.3, w.y - w.ry * 0.35, 4, w.x, w.y, Math.max(w.rx, w.ry) * 1.05);
  g.addColorStop(0, ice ? '#bff0ff' : '#5ef0ff'); g.addColorStop(0.55, ice ? '#4cc3f5' : '#14b8f0'); g.addColorStop(1, ice ? '#1a86d6' : '#0a6fd1');
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(w.x, w.y, w.rx, w.ry, 0, 0, TAU); ctx.fill();
  ctx.clip();
  // Schaumrand innen
  ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(w.x, w.y, w.rx - 3, w.ry - 3, 0, 0, TAU); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
  const rnd = mulberry32(w.x * 7 + w.y);
  for (let i = 0; i < Math.max(4, (w.rx * w.ry) / 700); i++) {
    const x = w.x + (rnd() - 0.5) * w.rx * 1.5, y = w.y + (rnd() - 0.5) * w.ry * 1.5;
    ctx.beginPath(); ctx.moveTo(x - 8, y); ctx.quadraticCurveTo(x - 4, y - 4, x, y); ctx.quadraticCurveTo(x + 4, y + 4, x + 8, y); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.ellipse(w.x - w.rx * 0.35, w.y - w.ry * 0.4, w.rx * 0.28, w.ry * 0.12, -0.3, 0, TAU); ctx.fill();
  ctx.restore();
}
function drawVortex(ctx, x, y) {
  const g = ctx.createRadialGradient(x, y, 2, x, y, 36);
  g.addColorStop(0, '#08115c'); g.addColorStop(0.55, '#1c6cf0'); g.addColorStop(1, 'rgba(90,200,255,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 36, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 2.5;
  for (let k = 0; k < 3; k++) { ctx.beginPath(); for (let i = 0; i < 40; i++) { const a = i * 0.25 + k * 2.1, r = 4 + i * 0.7; ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } ctx.stroke(); }
}

// Bodenstruktur je Thema
function groundTexture(ctx, th, rnd, paths) {
  // große helle Flecken (wie Wiesen-Patches)
  for (let i = 0; i < 16; i++) {
    const x = rnd() * W, y = rnd() * H, s = 50 + rnd() * 70;
    ctx.fillStyle = th.patch; ctx.globalAlpha = 0.55;
    ctx.beginPath(); for (let k = 0; k < 6; k++) { const a = rnd() * TAU, d = rnd() * s * 0.6; ctx.moveTo(x + Math.cos(a) * d + s * 0.5, y + Math.sin(a) * d); ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.7, s * (0.35 + rnd() * 0.3), 0, TAU); } ctx.fill();
  }
  ctx.globalAlpha = 1;
  const tuft = shade(th.ground, -0.18), tuftL = shade(th.ground, 0.22);
  ctx.lineCap = 'round';
  for (let i = 0; i < 420; i++) {
    const x = rnd() * W, y = rnd() * H;
    if (th.tex === 'grass') {
      ctx.strokeStyle = rnd() < 0.7 ? tuft : tuftL; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x - 3, y - 4); ctx.lineTo(x, y + 2); ctx.lineTo(x + 1, y - 6); ctx.moveTo(x, y + 2); ctx.lineTo(x + 4, y - 3); ctx.stroke();
    } else if (th.tex === 'sand') {
      if (i % 3) { ctx.fillStyle = rnd() < 0.5 ? tuft : tuftL; ctx.beginPath(); ctx.arc(x, y, 1.2 + rnd() * 1.6, 0, TAU); ctx.fill(); }
      else { ctx.strokeStyle = tuftL; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y + 14, 14 + rnd() * 8, -2.1, -1.0); ctx.stroke(); }
    } else if (th.tex === 'ice') {
      if (i % 4 === 0) { ctx.strokeStyle = 'rgba(120,190,230,0.55)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + (rnd() - 0.5) * 30, y + (rnd() - 0.5) * 30); ctx.stroke(); }
      else { ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.arc(x, y, 1 + rnd() * 1.5, 0, TAU); ctx.fill(); }
    } else if (th.tex === 'lava') {
      if (i % 5 === 0) { ctx.strokeStyle = 'rgba(255,120,30,0.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y); let px = x, py = y; for (let k = 0; k < 3; k++) { px += (rnd() - 0.5) * 22; py += (rnd() - 0.5) * 22; ctx.lineTo(px, py); } ctx.stroke(); }
      else { ctx.fillStyle = rnd() < 0.5 ? tuft : tuftL; ctx.beginPath(); ctx.arc(x, y, 1 + rnd() * 2, 0, TAU); ctx.fill(); }
    } else { // deep: Leuchtpartikel
      ctx.fillStyle = rnd() < 0.15 ? 'rgba(120,255,230,0.8)' : tuftL; ctx.beginPath(); ctx.arc(x, y, 1 + rnd() * 1.6, 0, TAU); ctx.fill();
    }
  }
}

// Rendert den statischen Kartenhintergrund
function renderMapBackground(ctx, map, paths, scale) {
  const th = THEMES[map.theme];
  INK = th.ink;
  ctx.save(); ctx.scale(scale, scale);
  const rnd = mulberry32(map.seed);
  ctx.fillStyle = th.ground; ctx.fillRect(0, 0, W, H);
  groundTexture(ctx, th, rnd, paths);
  for (const w of (map.water || [])) drawWater(ctx, w, map.theme);
  // Pfad: Schatten, dunkle Kontur, Randstreifen, Füllung, Glanzstreifen
  const strokePaths = (w, col) => {
    ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    for (const p of paths) { ctx.beginPath(); p.pts.forEach((q, i) => i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)); ctx.stroke(); }
  };
  ctx.save(); ctx.translate(4, 6); strokePaths(PATH_W + 16, 'rgba(0,0,0,0.22)'); ctx.restore();
  strokePaths(PATH_W + 16, th.ink);
  strokePaths(PATH_W + 10, th.edge);
  strokePaths(PATH_W, th.path);
  ctx.save(); ctx.translate(-2, -3); strokePaths(PATH_W * 0.45, 'rgba(255,255,255,0.22)'); ctx.restore();
  // Steinchen im Pfad
  for (const p of paths) {
    for (let d = 10; d < p.len; d += 30) {
      const q = pathPos(p, d), off = (rnd() - 0.5) * PATH_W * 0.7;
      const px = q.x + Math.cos(q.a + 1.57) * off, py = q.y + Math.sin(q.a + 1.57) * off;
      ctx.fillStyle = shade(th.path, -0.18); ctx.beginPath(); ctx.ellipse(px, py, 2.5 + rnd() * 2, 1.8 + rnd() * 1.5, rnd() * 3, 0, TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.arc(px - 1, py - 1, 0.9, 0, TAU); ctx.fill();
    }
  }
  // Deko (nicht auf dem Pfad, nicht auf Hindernissen)
  const placed = [];
  const items = [];
  for (let i = 0; i < 140; i++) {
    const x = rnd() * W, y = rnd() * H, kind = th.deco[Math.floor(rnd() * th.deco.length)];
    const s = (kind === 'bush' ? 20 : kind === 'flower' ? 9 : 12) + rnd() * 12;
    if (distToPaths(paths, x, y) < PATH_W / 2 + s + 8) continue;
    if (map.obstacles.some(o => Math.hypot(o.x - x, o.y - y) < o.r + s)) continue;
    if ((map.water || []).some(w => ((x - w.x) / (w.rx + s + 8)) ** 2 + ((y - w.y) / (w.ry + s + 8)) ** 2 < 1)) continue;
    if (placed.some(p => Math.hypot(p.x - x, p.y - y) < p.s + s)) continue;
    placed.push({ x, y, s });
    items.push({ kind, x, y, s, r: rnd() });
  }
  items.sort((a, b) => (a.kind === 'bush') - (b.kind === 'bush') || a.y - b.y);
  for (const it of items) decoFor(ctx, it.kind, it.x, it.y, it.s, mulberry32(it.r * 1e6), map.theme);
  for (const o of map.obstacles) drawObstacle(ctx, o, map.theme);
  for (const p of paths) {
    const a = p.pts[0], b = p.pts[p.pts.length - 1];
    if (b.x > 0 && b.x < W && b.y > 0 && b.y < H) drawVortex(ctx, b.x, b.y);
    if (a.x > 0 && a.x < W && a.y > 0 && a.y < H) drawVortex(ctx, a.x, a.y);
  }
  // leichter Sonnenschein von oben links
  const v = ctx.createLinearGradient(0, 0, W, H);
  v.addColorStop(0, 'rgba(255,255,220,0.10)'); v.addColorStop(0.6, 'rgba(255,255,255,0)'); v.addColorStop(1, 'rgba(0,20,60,0.10)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  ctx.restore();
}

// ---------- Quallen ----------
function jellyBellPath(ctx, s) {
  ctx.beginPath();
  ctx.moveTo(-s, s * 0.22);
  ctx.bezierCurveTo(-s * 1.04, -s * 1.32, s * 1.04, -s * 1.32, s, s * 0.22);
  const n = 4, w = 2 * s / n;
  for (let i = 0; i < n; i++) ctx.quadraticCurveTo(s - w * (i + 0.5), s * 0.5, s - w * (i + 1), s * 0.22);
  ctx.closePath();
}
const PALE = { white: 1, zebra: 1 };
function jellyInk(e) { return e.t === 'black' ? '#000000' : PALE[e.t] ? '#4a5462' : e.t === 'rainbow' ? '#3b1f6e' : shade(ENEMIES[e.t].color, -0.62); }
function drawJelly(ctx, e, t) {
  const d = ENEMIES[e.t], s = d.size * 1.3, col = d.color;
  const ph = t * 6.5 + e.seed;
  const pulse = Math.sin(ph);
  const bob = -pulse * 1.8;
  const ink = jellyInk(e);
  ctx.save(); ctx.translate(e.x, e.y);
  ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(2, s * 1.3, s * (0.75 - pulse * 0.05), s * 0.24, 0, 0, TAU); ctx.fill();
  ctx.translate(0, bob);
  if (e.camo) ctx.globalAlpha = 0.85;
  // Tentakel (mit Kontur)
  const tcol = e.t === 'rainbow' ? '#c49bff' : PALE[e.t] ? '#e9edf2' : shade(col, 0.2);
  const tw = Math.max(2, s * 0.15);
  const tent = () => {
    for (let i = 0; i < 4; i++) {
      const tx = (-0.6 + i * 0.4) * s; let px = tx, py = s * 0.3;
      ctx.beginPath(); ctx.moveTo(px, py);
      for (let k = 1; k <= 3; k++) {
        const nx = tx * (1 + k * 0.1 * (1 + pulse * 0.4)) + Math.sin(ph * 1.2 + i * 1.7 + k * 1.1) * s * 0.17;
        const ny = s * 0.3 + k * s * 0.3 * (1 - pulse * 0.12);
        ctx.quadraticCurveTo((px + nx) / 2 + Math.sin(ph + k + i) * s * 0.12, (py + ny) / 2, nx, ny); px = nx; py = ny;
      }
      ctx.stroke();
    }
  };
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = ink; ctx.lineWidth = tw + 3; tent();
  ctx.strokeStyle = tcol; ctx.lineWidth = tw; tent();
  // Glocke mit Squash & Stretch
  ctx.save(); ctx.scale(1 + pulse * 0.08, 1 - pulse * 0.08);
  jellyBellPath(ctx, s);
  let fill;
  if (e.t === 'rainbow') {
    fill = ctx.createLinearGradient(0, -s * 1.1, 0, s * 0.5);
    ['#ff3b3b', '#ff9f1a', '#ffe81a', '#3be05a', '#1fa8ff', '#9b4dff'].forEach((c, i) => fill.addColorStop(i / 5, c));
  } else {
    fill = ctx.createRadialGradient(-s * 0.35, -s * 0.65, s * 0.08, 0, -s * 0.2, s * 1.35);
    fill.addColorStop(0, shade(col, 0.6)); fill.addColorStop(0.45, col); fill.addColorStop(1, shade(col, -0.28));
  }
  ctx.fillStyle = fill; ctx.fill();
  ctx.save(); ctx.clip();
  // heller Saum unten
  ctx.fillStyle = 'rgba(255,255,255,0.3)'; ctx.beginPath(); ctx.ellipse(0, s * 0.32, s * 1.2, s * 0.26, 0, 0, TAU); ctx.fill();
  if (e.t === 'zebra') { ctx.fillStyle = '#1b1b24'; for (let i = -3; i <= 3; i++) { ctx.save(); ctx.rotate(0.5); ctx.fillRect(i * s * 0.55, -s * 2, s * 0.22, s * 4); ctx.restore(); } }
  if (e.t === 'lead') { ctx.fillStyle = 'rgba(40,48,64,0.45)'; ctx.fillRect(-s * 1.2, -s * 0.42, s * 2.4, s * 0.22); ctx.fillStyle = '#e9eef5'; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.arc(i * s * 0.4, -s * 0.31, 1.7, 0, TAU); ctx.fill(); } }
  if (e.t === 'ceramic') { ctx.strokeStyle = '#4a2208'; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(0, -s * 0.2, s * 0.65, 0, TAU); ctx.stroke(); const cracks = Math.floor((1 - e.hp / d.hp) * 4); for (let i = 0; i < cracks; i++) { ctx.beginPath(); ctx.moveTo(-s * 0.6 + i * s * 0.4, -s); ctx.lineTo(-s * 0.4 + i * s * 0.4, -s * 0.4); ctx.lineTo(-s * 0.55 + i * s * 0.4, 0); ctx.stroke(); } }
  if (e.camo) { ctx.fillStyle = 'rgba(40,110,40,0.6)'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(Math.cos(i * 2.3 + e.seed) * s * 0.6, -s * 0.4 + Math.sin(i * 1.7) * s * 0.4, s * 0.35, s * 0.2, i, 0, TAU); ctx.fill(); } }
  ctx.restore();
  jellyBellPath(ctx, s); ctx.strokeStyle = ink; ctx.lineWidth = 2.6; ctx.stroke();
  // Glanzlichter
  ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.beginPath(); ctx.ellipse(-s * 0.45, -s * 0.58, s * 0.26, s * 0.13, -0.75, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(-s * 0.12, -s * 0.84, s * 0.07, 0, TAU); ctx.fill();
  // Gesicht
  const blink = ((t * 0.6 + e.seed) % 4) < 0.1;
  const ex = s * 0.3, ey = -s * 0.12, er = Math.max(1.8, s * 0.15);
  if (blink) { ctx.strokeStyle = e.t === 'black' ? '#fff' : '#1a1a2e'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-ex - er, ey); ctx.lineTo(-ex + er, ey); ctx.moveTo(ex - er, ey); ctx.lineTo(ex + er, ey); ctx.stroke(); }
  else {
    ctx.fillStyle = '#fff'; ctx.strokeStyle = ink; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(-ex, ey, er, er * 1.2, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(ex, ey, er, er * 1.2, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#14142a'; ctx.beginPath(); ctx.arc(-ex + er * 0.2, ey + er * 0.25, er * 0.62, 0, TAU); ctx.arc(ex + er * 0.2, ey + er * 0.25, er * 0.62, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-ex, ey, er * 0.25, 0, TAU); ctx.arc(ex, ey, er * 0.25, 0, TAU); ctx.fill();
  }
  if (s > 14 && e.t !== 'black') { ctx.fillStyle = 'rgba(255,90,140,0.35)'; ctx.beginPath(); ctx.ellipse(-s * 0.58, s * 0.05, s * 0.13, s * 0.08, 0, 0, TAU); ctx.ellipse(s * 0.58, s * 0.05, s * 0.13, s * 0.08, 0, 0, TAU); ctx.fill(); }
  ctx.restore();
  ctx.restore();
  // Status-Overlays
  ctx.save(); ctx.translate(e.x, e.y + bob);
  if (e.regen) { drawHeart(ctx, s * 0.75, -s * 0.95, s * 0.38); }
  if (e.frozen > 0) {
    ctx.fillStyle = 'rgba(170,230,255,0.55)'; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
    roundRect(ctx, -s * 1.15, -s * 1.15, s * 2.3, s * 2.3, 5); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.moveTo(-s * 0.8, -s * 0.5); ctx.lineTo(-s * 0.4, -s * 0.9); ctx.stroke();
  }
  if (e.slowT > 0) { ctx.fillStyle = 'rgba(40,30,110,0.9)'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(-s * 0.5 + i * s * 0.5, -s * 0.5 + ((t * 20 + i * 7) % 10) * 0.15 * s, 2.4, 0, TAU); ctx.fill(); } }
  ctx.restore();
}
function drawHeart(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.fillStyle = '#ff3d8b'; ctx.strokeStyle = '#5a0026'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(0, s * 0.35); ctx.bezierCurveTo(-s, -s * 0.3, -s * 0.5, -s, 0, -s * 0.4); ctx.bezierCurveTo(s * 0.5, -s, s, -s * 0.3, 0, s * 0.35); ctx.fill(); ctx.stroke(); ctx.restore();
}
function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }

function shipBody(ctx, s) {
  ctx.beginPath();
  ctx.moveTo(-s * 0.95, -s * 0.62);
  ctx.bezierCurveTo(s * 0.3, -s * 0.88, s * 1.45, -s * 0.62, s * 1.45, 0);
  ctx.bezierCurveTo(s * 1.45, s * 0.62, s * 0.3, s * 0.88, -s * 0.95, s * 0.62);
  for (let i = 0; i < 5; i++) { const y1 = s * 0.62 - (i + 0.5) * s * 0.248, y2 = s * 0.62 - (i + 1) * s * 0.248; ctx.quadraticCurveTo(-s * 1.12, y1, -s * 0.95, y2); }
  ctx.closePath();
}
function drawShip(ctx, e, t) {
  const d = ENEMIES[e.t], s = d.size, col = d.color, ink = shade(col, -0.7);
  ctx.save(); ctx.translate(e.x, e.y);
  if (e.camo) ctx.globalAlpha = 0.75;
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(6, 12, s * 1.3, s * 0.7, e.ang, 0, TAU); ctx.fill();
  ctx.rotate(e.ang);
  ctx.translate(0, Math.sin(t * 3 + e.seed) * 1.5);
  // Tentakel hinten
  ctx.lineCap = 'round';
  const tent = () => { for (let i = 0; i < 6; i++) { const oy = (-0.5 + i * 0.2) * s; ctx.beginPath(); ctx.moveTo(-s * 0.9, oy); for (let k = 1; k <= 5; k++) ctx.lineTo(-s * 0.9 - k * s * 0.22, oy + Math.sin(t * 6 + i + k * 0.9) * s * 0.1); ctx.stroke(); } };
  ctx.strokeStyle = ink; ctx.lineWidth = s * 0.13 + 3; tent();
  ctx.strokeStyle = shade(col, 0.15); ctx.lineWidth = s * 0.13; tent();
  // Flossen oben/unten
  ctx.fillStyle = shade(col, -0.15); ctx.strokeStyle = ink; ctx.lineWidth = 3; ctx.lineJoin = 'round';
  for (const sg of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-s * 0.5, sg * s * 0.6); ctx.lineTo(-s * 1.0, sg * s * 1.05); ctx.lineTo(-s * 0.05, sg * s * 0.7); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  // Körper
  shipBody(ctx, s);
  const g = ctx.createLinearGradient(0, -s * 0.9, 0, s * 0.9); g.addColorStop(0, shade(col, 0.5)); g.addColorStop(0.45, col); g.addColorStop(1, shade(col, -0.4));
  ctx.fillStyle = g; ctx.fill();
  ctx.save(); ctx.clip();
  // Panzerplatten
  ctx.strokeStyle = shade(col, -0.45); ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-s * 0.3 + i * s * 0.55, -s); ctx.quadraticCurveTo(-s * 0.1 + i * s * 0.55, 0, -s * 0.3 + i * s * 0.55, s); ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,255,255,0.32)'; ctx.beginPath(); ctx.ellipse(s * 0.35, -s * 0.48, s * 0.85, s * 0.16, 0, 0, TAU); ctx.fill();
  ctx.restore();
  shipBody(ctx, s); ctx.strokeStyle = ink; ctx.lineWidth = 3.5; ctx.stroke();
  // Metallband mit Nieten
  ctx.fillStyle = '#3a4250'; ctx.strokeStyle = '#151a22'; ctx.lineWidth = 2;
  roundRect(ctx, -s * 0.92, -s * 0.09, s * 2.28, s * 0.18, s * 0.06); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#c9d2de'; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc(-s * 0.8 + i * s * 0.26, 0, 1.6, 0, TAU); ctx.fill(); }
  // Bullaugen (leuchtend)
  for (let i = 0; i < 3; i++) {
    const px = -s * 0.35 + i * s * 0.5, py = -s * 0.33;
    ctx.fillStyle = '#2a313c'; ctx.strokeStyle = '#11161d'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(px, py, s * 0.13, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = `rgba(120,255,240,${0.75 + Math.sin(t * 5 + i) * 0.25})`; ctx.beginPath(); ctx.arc(px, py, s * 0.085, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(px - s * 0.03, py - s * 0.03, s * 0.025, 0, TAU); ctx.fill();
  }
  // Augen vorne, grimmig
  for (const sg of [-1, 1]) {
    ctx.fillStyle = '#fff'; ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(s * 1.08, sg * s * 0.25, s * 0.13, s * 0.15, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = e.t === 'ddt' ? '#ff2a2a' : '#14142a'; ctx.beginPath(); ctx.arc(s * 1.13, sg * s * 0.25, s * 0.075, 0, TAU); ctx.fill();
    ctx.strokeStyle = ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(s * 0.92, sg * s * 0.47); ctx.lineTo(s * 1.2, sg * s * 0.36); ctx.stroke();
  }
  // Schaden: Risse und Funken
  const dmg = 1 - e.hp / e.maxHp;
  ctx.strokeStyle = 'rgba(20,10,10,0.75)'; ctx.lineWidth = 2.2;
  for (let i = 0; i < Math.floor(dmg * 5); i++) { ctx.beginPath(); ctx.moveTo(-s * 0.6 + i * s * 0.4, -s * 0.6); ctx.lineTo(-s * 0.45 + i * s * 0.4, -s * 0.3); ctx.lineTo(-s * 0.6 + i * s * 0.4, -s * 0.12); ctx.stroke(); }
  ctx.restore();
  // Lebensbalken
  if (e.hp < e.maxHp) {
    const bw = s * 1.6; ctx.fillStyle = '#111'; roundRect(ctx, e.x - bw / 2 - 2, e.y - s - 14, bw + 4, 9, 4); ctx.fill();
    ctx.fillStyle = dmg > 0.66 ? '#ff3b3b' : dmg > 0.33 ? '#ffc61a' : '#3be05a'; roundRect(ctx, e.x - bw / 2, e.y - s - 12, Math.max(2, bw * (1 - dmg)), 5, 2.5); ctx.fill();
  }
  if (e.slowT > 0 || e.frozen > 0) { ctx.fillStyle = e.frozen > 0 ? 'rgba(170,230,255,0.4)' : 'rgba(40,30,110,0.3)'; ctx.beginPath(); ctx.arc(e.x, e.y, s * 1.2, 0, TAU); ctx.fill(); }
}

// ---------- Schildkröten ----------
const SKIN = '#86e04f', SKIN_D = '#1f4d12';
function blades(ctx, n, len, w, rot, col) {
  ctx.save(); ctx.rotate(rot); ctx.fillStyle = col;
  for (let i = 0; i < n; i++) { ctx.rotate(TAU / n); ctx.beginPath(); ctx.ellipse(len / 2, 0, len / 2, w, 0, 0, TAU); ctx.fill(); }
  ctx.restore();
}
function drawPad(ctx, x, y, key) {
  ctx.save(); ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(2, 4, 20, 16, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#4a5568'; ctx.strokeStyle = '#11151c'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, 18, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#ffd21a'; ctx.lineWidth = 2.5; ctx.setLineDash([5, 3]); ctx.beginPath(); ctx.arc(0, 0, 14, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 15px "Trebuchet MS",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(key === 'heli' ? 'H' : '✈', 0, 1);
  ctx.restore();
}
function drawPips(ctx, x, y, key, tiers) {
  const L = TOWERS[key].looks, tot = tiers[0] + tiers[1] + tiers[2];
  if (!tot) return;
  let px = x - (tot * 5.5 + (tiers.filter(v => v).length - 1) * 3) / 2 + 2.5;
  for (let p = 0; p < 3; p++) {
    if (!tiers[p]) continue;
    for (let i = 0; i < tiers[p]; i++) {
      ctx.fillStyle = L[p]; ctx.strokeStyle = '#111'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(px, y, 2.4, 0, TAU); ctx.fill(); ctx.stroke(); px += 5.5;
    }
    px += 3;
  }
}
function domPath(tiers) { let m = 0; for (let p = 1; p < 3; p++) if (tiers[p] > tiers[m]) m = p; return tiers[m] ? m : -1; }

let TURTLE_OPTS = {};
function drawTurtle(ctx, x, y, ang, key, tiers, t, opts = {}) {
  TURTLE_OPTS = opts;
  const def = TOWERS[key], L = def.looks;
  const [a, b, c] = tiers;
  const tot = a + b + c, top = Math.max(a, b, c) >= 4;
  const pop = opts.pop || 0, kick = opts.kick || 0, seed = opts.seed || 0;
  const sc = (opts.scale || 1) * (1 + tot * 0.035) * (1 + Math.sin(pop * Math.PI) * 0.22);
  const breath = Math.sin(t * 2.6 + seed) * 0.03;
  ctx.save(); ctx.translate(x, y);
  if (Math.max(a, b, c) >= 5) drawMasterAura(ctx, t, sc, seed);
  if (key === 'farm' || key === 'village' || key === 'spikes') {
    if (!opts.noShadow) { ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(3, 6, 24 * sc, 18 * sc, 0, 0, TAU); ctx.fill(); }
    if (top) topGlow(ctx, sc);
    ctx.scale(sc * (1 + breath * 0.5), sc * (1 - breath * 0.5));
    if (key === 'farm') drawFarm(ctx, tiers, t); else if (key === 'village') drawVillage(ctx, tiers, t); else drawFactory(ctx, tiers, t);
    ctx.restore();
    if (!opts.noPips) drawPips(ctx, x, y + 26 * sc, key, tiers);
    if (Math.max(a, b, c) >= 5) drawCrown(ctx, x, y - 30 * sc, 1.2);
    return;
  }
  const fly = def.air ? 1 : 0;
  if (!opts.noShadow) {
    ctx.fillStyle = fly ? 'rgba(0,0,0,0.16)' : 'rgba(0,0,0,0.22)';
    ctx.beginPath(); ctx.ellipse(3 + fly * 10, 6 + fly * 18, 21 * sc, 16 * sc, 0, 0, TAU); ctx.fill();
  }
  if (c >= 4) { // Aura
    ctx.save(); ctx.rotate(t * 1.5); ctx.strokeStyle = L[2]; ctx.globalAlpha = 0.6; ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.arc(0, 0, 31 * sc, 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
    ctx.fillStyle = L[2]; for (let i = 0; i < 6; i++) { const q = i / 6 * TAU; ctx.beginPath(); ctx.arc(Math.cos(q) * 31 * sc, Math.sin(q) * 31 * sc, 2.5, 0, TAU); ctx.fill(); }
    ctx.restore();
  }
  if (top) topGlow(ctx, sc);
  ctx.scale(sc, sc); ctx.rotate(ang);
  ctx.translate(-kick * 3, 0);
  ctx.scale(1 + breath, 1 - breath);
  if (key === 'boat') drawRaft(ctx, tiers, t);
  if (key === 'ace') drawWings(ctx, tiers, t);
  if (key === 'super') drawCape(ctx, tiers, t);
  if (b >= 4) { // Düsen/Flossen hinten
    ctx.fillStyle = L[1]; ctx.strokeStyle = '#222'; ctx.lineWidth = 1.5;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(-8, s * 10); ctx.lineTo(-26, s * 20); ctx.lineTo(-20, s * 6); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    const fl = 6 + Math.sin(t * 30) * 2; ctx.fillStyle = 'rgba(255,170,40,0.85)';
    ctx.beginPath(); ctx.moveTo(-19, -4); ctx.lineTo(-19 - fl * 2, 0); ctx.lineTo(-19, 4); ctx.fill();
  }
  // Flossen
  ctx.fillStyle = SKIN; ctx.strokeStyle = SKIN_D; ctx.lineWidth = 2.4;
  const flip = Math.sin(t * 4 + seed) * 0.15;
  [[9, -14, -0.5 - flip + kick * 0.9], [9, 14, 0.5 + flip - kick * 0.9], [-10, -13, -2.4 + Math.sin(t * 3 + seed) * 0.1], [-10, 13, 2.4 - Math.sin(t * 3 + seed) * 0.1]].forEach(([fx, fy, fa], i) => {
    ctx.save(); ctx.translate(fx, fy); ctx.rotate(fa); ctx.beginPath(); ctx.ellipse(4, 0, 8.5, 4.8, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.ellipse(5, -1.5, 4, 1.4, 0, 0, TAU); ctx.fill(); ctx.fillStyle = SKIN;
    if (i < 2 && a >= 1) { ctx.fillStyle = L[0]; ctx.strokeStyle = SKIN_D; ctx.lineWidth = 1.2; ctx.fillRect(1, -4.8, 3.5, 9.6); ctx.strokeRect(1, -4.8, 3.5, 9.6); ctx.fillStyle = SKIN; ctx.lineWidth = 2.4; } // Armbänder
    ctx.restore();
  });
  ctx.beginPath(); ctx.moveTo(-17, -3); ctx.lineTo(-24, 0); ctx.lineTo(-17, 3); ctx.closePath(); ctx.fill(); ctx.stroke();
  // Kopf (schiebt sich beim Angriff nach vorn)
  const hx = 20 + kick * 2.5;
  ctx.save(); ctx.translate(hx - 20, 0);
  ctx.fillStyle = SKIN; ctx.strokeStyle = SKIN_D; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(20, 0, 8, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.beginPath(); ctx.ellipse(18, -3.5, 3.5, 1.8, -0.3, 0, TAU); ctx.fill();
  ctx.restore();
  weaponUnder(ctx, key, tiers, t);
  // Panzer
  const shellCol = a >= 4 ? L[0] : shade(def.shell, -tot * 0.03);
  const g = ctx.createRadialGradient(-5, -6, 1, 0, 0, 19);
  if (a >= 4) { g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, shade(shellCol, 0.3)); g.addColorStop(1, shade(shellCol, -0.35)); }
  else { g.addColorStop(0, shade(shellCol, 0.5)); g.addColorStop(0.5, shellCol); g.addColorStop(1, shade(shellCol, -0.25)); }
  ctx.fillStyle = shade(shellCol, -0.65); ctx.beginPath(); ctx.ellipse(0, 0, 19, 17, 0, 0, TAU); ctx.fill();
  if (a >= 3) { ctx.fillStyle = L[0]; ctx.beginPath(); ctx.ellipse(0, 0, 17.6, 15.6, 0, 0, TAU); ctx.fill(); }
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, a >= 3 ? 15.4 : 17, a >= 3 ? 13.4 : 15, 0, 0, TAU); ctx.fill();
  // Schuppen-Platten
  ctx.fillStyle = shade(shellCol, 0.18); ctx.strokeStyle = shade(shellCol, -0.5); ctx.lineWidth = 1.6; ctx.lineJoin = 'round';
  ctx.beginPath(); for (let i = 0; i < 6; i++) { const q = i / 6 * TAU; ctx.lineTo(Math.cos(q) * 6.5, Math.sin(q) * 6); } ctx.closePath(); ctx.fill(); ctx.stroke();
  for (let i = 0; i < 6; i++) { const q = i / 6 * TAU; ctx.beginPath(); ctx.moveTo(Math.cos(q) * 6.5, Math.sin(q) * 6); ctx.lineTo(Math.cos(q) * 14.5, Math.sin(q) * 12.8); ctx.stroke(); }
  // Glanz
  ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.beginPath(); ctx.ellipse(-6, -7, 6, 2.6, -0.45, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(1, -10, 1.3, 0, TAU); ctx.fill();
  // Pfad 1: Angriff
  if (a >= 2) { ctx.fillStyle = L[0]; ctx.strokeStyle = '#222'; ctx.lineWidth = 1.2; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(4, s * 13); ctx.lineTo(9, s * 22); ctx.lineTo(-2, s * 14); ctx.closePath(); ctx.fill(); ctx.stroke(); } }
  if (a >= 3) { ctx.fillStyle = L[0]; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 5 - 2, 0); ctx.lineTo(i * 5, -4); ctx.lineTo(i * 5 + 2, 0); ctx.fill(); } }
  if (a >= 4) { const pg = ctx.createRadialGradient(0, 0, 1, 0, 0, 7); pg.addColorStop(0, '#fff'); pg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(0, 0, 6 + Math.sin(t * 6), 0, TAU); ctx.fill(); }
  // Pfad 2: Tempo
  if (b >= 3) { ctx.strokeStyle = L[1]; ctx.lineWidth = 2.5; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-12 + i * 5, -6); ctx.lineTo(-8 + i * 5, 0); ctx.lineTo(-12 + i * 5, 6); ctx.stroke(); } }
  // Pfad 3: Spezial
  if (c >= 1) { ctx.fillStyle = L[2]; ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(-9, 0, 3.5, 0, TAU); ctx.fill(); ctx.stroke(); }
  if (c >= 2) { ctx.fillStyle = shade(L[2], -0.2); ctx.strokeStyle = '#222'; ctx.lineWidth = 1.5; roundRect(ctx, -22, -7, 8, 14, 3); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fillRect(-20, -4, 4, 2); }
  weaponOver(ctx, key, tiers, t);
  // Kopfschmuck
  if (b >= 1) { ctx.fillStyle = L[1]; ctx.fillRect(16, -8, 3.5, 16); ctx.strokeStyle = L[1]; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(16, -6); ctx.quadraticCurveTo(10, -10 + Math.sin(t * 12) * 2, 6, -12); ctx.stroke(); }
  if (c >= 3) { ctx.strokeStyle = '#222'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(13, 0); ctx.stroke(); ctx.fillStyle = L[2]; ctx.beginPath(); ctx.arc(12, 0, 2.5 + Math.sin(t * 8) * 0.6, 0, TAU); ctx.fill(); }
  if (c >= 4) { ctx.fillStyle = '#ffd43b'; ctx.strokeStyle = '#a07400'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(15, -6); ctx.lineTo(13, -3); ctx.lineTo(16, 0); ctx.lineTo(13, 3); ctx.lineTo(15, 6); ctx.lineTo(19, 5); ctx.lineTo(19, -5); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  // Augen
  ctx.save(); ctx.translate(kick * 2.5, 0);
  const blink = ((t * 0.45 + seed * 0.37) % 4.2) < 0.1;
  if (blink && b < 2) { ctx.strokeStyle = '#111'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(23, -5.4); ctx.lineTo(23, -1); ctx.moveTo(23, 1); ctx.lineTo(23, 5.4); ctx.stroke(); }
  else {
    if (b >= 2) {
      ctx.fillStyle = '#222'; ctx.fillRect(21, -6, 2, 12);
      ctx.fillStyle = 'rgba(165,216,255,0.95)'; ctx.strokeStyle = '#222'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(23.5, -3.4, 2.8, 0, TAU); ctx.arc(23.5, 3.4, 2.8, 0, TAU); ctx.fill(); ctx.stroke();
    } else {
      ctx.fillStyle = '#fff'; ctx.strokeStyle = SKIN_D; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(23, -3.3, 2.4, 2.8, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.ellipse(23, 3.3, 2.4, 2.8, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(24, -3.3, 1.5, 0, TAU); ctx.arc(24, 3.3, 1.5, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(24.4, -3.9, 0.55, 0, TAU); ctx.arc(24.4, 2.7, 0.55, 0, TAU); ctx.fill();
    }
  }
  ctx.restore();
  if (key === 'heli') drawRotor(ctx, tiers, t);
  ctx.restore();
  if (!opts.noPips) drawPips(ctx, x + (fly ? 0 : 0), y + 24 * sc, key, tiers);
  if (Math.max(a, b, c) >= 5) drawCrown(ctx, x, y - 26 * sc + Math.sin(t * 3 + seed) * 1.5, 1.2);
}
function topGlow(ctx, sc) {
  const g = ctx.createRadialGradient(0, 0, 10, 0, 0, 36 * sc); g.addColorStop(0, 'rgba(255,224,102,0.55)'); g.addColorStop(1, 'rgba(255,224,102,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 36 * sc, 0, TAU); ctx.fill();
}
function weaponUnder(ctx, key, [a, b, c], t) {
  const L = TOWERS[key].looks;
  ctx.lineCap = 'round';
  switch (key) {
    case 'dart':
      if (a >= 3) { drawStar(ctx, 16, 17, 4 + a, a >= 4 ? '#5f3dc4' : '#7950f2', t * 3, 9, 0.7); }
      else { ctx.strokeStyle = '#5f3dc4'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(8, 15); ctx.lineTo(22 + c * 2, 15); ctx.stroke(); }
      if (b >= 3) { ctx.strokeStyle = '#5f3dc4'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(8, -15); ctx.lineTo(22, -15); ctx.stroke(); }
      break;
    case 'boomer':
      if (!TURTLE_OPTS.thrown) for (const s of b >= 2 ? [1, -1] : [1]) { ctx.save(); ctx.translate(13, 16 * s); ctx.rotate(-0.6 * s + Math.sin(t * 3) * 0.1); boomerShape(ctx, 6.5 + a * 0.4, a >= 3 ? '#ced4da' : c >= 1 ? '#ff6b6b' : '#ffa62b', a >= 3 ? '#343a40' : '#6b3500'); ctx.restore(); }
      break;
    case 'bomb': {
      const len = 24 + a * 3, w = 11 + (a >= 3 ? 3 : 0) + (a >= 4 ? 3 : 0);
      const offs = b >= 2 ? [-6, 6] : [0];
      for (const o of offs) {
        ctx.fillStyle = c >= 2 ? '#495057' : '#343a40'; ctx.strokeStyle = '#000'; ctx.lineWidth = 2;
        roundRect(ctx, 2, o - w / 2, len, w, 3); ctx.fill(); ctx.stroke();
        ctx.fillStyle = a >= 1 ? L[0] : '#868e96'; ctx.fillRect(len - 2, o - w / 2 - 1, 4, w + 2);
      }
      break; }
    case 'sniper': {
      const len = 20 + a * 4;
      ctx.fillStyle = '#5c4033'; ctx.fillRect(6, 5, 18, 4); ctx.fillStyle = '#212529'; ctx.fillRect(20, 5.5, len, 3);
      if (c >= 1) { ctx.fillStyle = '#2b8a3e'; ctx.fillRect(16, 3, 8, 2.5); }
      if (b >= 3) { ctx.fillStyle = '#495057'; ctx.fillRect(14, 8, 5, 6); }
      break; }
    case 'dartling': {
      ctx.save(); ctx.translate(6, 0);
      const n = 3 + (b >= 2 ? 1 : 0), spin = t * (10 + b * 8);
      const cnt = c >= 3 ? 2 : 1;
      for (let k = 0; k < cnt; k++) {
        const oy = cnt > 1 ? (k ? 7 : -7) : 0;
        ctx.fillStyle = '#343a40'; ctx.strokeStyle = '#000'; ctx.lineWidth = 1.5; roundRect(ctx, 0, oy - 7, 30 + a * 2, 14, 4); ctx.fill(); ctx.stroke();
        for (let i = 0; i < n; i++) { const yy = oy + Math.sin(spin + i / n * TAU) * 4.5; ctx.fillStyle = a >= 2 ? L[0] : '#adb5bd'; ctx.fillRect(10, yy - 1, 22 + a * 2, 2); }
      }
      if (b >= 3) { ctx.fillStyle = L[1]; for (const s of [-1, 1]) { roundRect(ctx, -4, s * 14 - 4, 14, 8, 3); ctx.fill(); } }
      ctx.restore(); break; }
    case 'shadow': drawStar(ctx, 9, 15, 4 + a * 0.7, '#ff922b', t * 6, 5, 0.45); if (a >= 2) drawStar(ctx, 9, -15, 4 + a * 0.7, '#ff922b', -t * 6, 5, 0.45); break;
    case 'ink': ctx.fillStyle = '#212245'; roundRect(ctx, 6, 9, 16 + a * 2, 5, 2); ctx.fill(); if (c >= 3) { roundRect(ctx, 6, -14, 16, 5, 2); ctx.fill(); } break;
    case 'wizard': ctx.strokeStyle = '#8d6e63'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(4, 17); ctx.lineTo(24, 17); ctx.stroke();
      ctx.fillStyle = ['#cc5de8', '#ff922b', '#ffd43b', '#20c997'][domPath([a, b, c]) + 1]; ctx.beginPath(); ctx.arc(25, 17, 3.5 + Math.max(a, b, c) * 0.6 + Math.sin(t * 6) * 0.5, 0, TAU); ctx.fill(); break;
    case 'heli': ctx.fillStyle = '#495057'; ctx.fillRect(-36, -2.5, 22, 5); ctx.save(); ctx.translate(-36, 0); blades(ctx, 2, 9, 1.8, t * 40, '#212529'); ctx.restore();
      if (a >= 2) { ctx.fillStyle = L[0]; for (const s of [-1, 1]) { roundRect(ctx, 0, s * 17 - 3, 14, 6, 2); ctx.fill(); } } break;
    case 'boat': break;
  }
}
function weaponOver(ctx, key, [a, b, c], t) {
  const L = TOWERS[key].looks;
  switch (key) {
    case 'tack': {
      ctx.fillStyle = a >= 4 ? '#e9ecef' : (c >= 2 ? '#ff8787' : '#fde68a'); ctx.strokeStyle = '#7c4a03'; ctx.lineWidth = 1;
      const n = 10 + a * 2 + c, len = 21 + c * 1.5;
      for (let i = 0; i < n; i++) { const q = i / n * TAU; ctx.beginPath(); ctx.moveTo(Math.cos(q - 0.15) * 15, Math.sin(q - 0.15) * 13.5); ctx.lineTo(Math.cos(q) * len, Math.sin(q) * (len - 1.5)); ctx.lineTo(Math.cos(q + 0.15) * 15, Math.sin(q + 0.15) * 13.5); ctx.fill(); ctx.stroke(); }
      if (b >= 3) { ctx.strokeStyle = b >= 4 ? 'rgba(255,120,40,0.9)' : 'rgba(116,192,252,0.85)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 26, t * 5, t * 5 + 4.5); ctx.stroke(); }
      break; }
    case 'ice': drawStar(ctx, 0, 0, 6 + a, '#ffffff', t * (b >= 3 ? 2 : 0), 6, 0.35); if (b >= 3) { ctx.fillStyle = '#d0ebff'; for (let i = 0; i < 6; i++) { const q = i / 6 * TAU + t; ctx.beginPath(); ctx.moveTo(Math.cos(q) * 20, Math.sin(q) * 18); ctx.lineTo(Math.cos(q + 0.1) * 26, Math.sin(q + 0.1) * 24); ctx.lineTo(Math.cos(q + 0.2) * 20, Math.sin(q + 0.2) * 18); ctx.fill(); } } break;
    case 'bomb': ctx.fillStyle = '#212529'; ctx.beginPath(); ctx.arc(0, 0, 5, 0, TAU); ctx.fill(); if (c >= 3) { ctx.fillStyle = L[2]; ctx.beginPath(); ctx.arc(0, 0, 3, 0, TAU); ctx.fill(); } break;
    case 'ink': ctx.fillStyle = a >= 1 ? L[0] : '#212245'; ctx.beginPath(); ctx.arc(-4, 0, 6 + a * 0.6, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.beginPath(); ctx.arc(-6, -2, 2, 0, TAU); ctx.fill(); break;
    case 'sniper': ctx.fillStyle = '#2b3a1a'; ctx.beginPath(); ctx.arc(20, 0, 8, -1.8, 1.8); ctx.fill(); break;
    case 'shadow': ctx.fillStyle = '#1a1a2e'; ctx.fillRect(17, -8, 4, 16); break;
    case 'wizard': {
      const hc = ['#5f3dc4', '#e8590c', '#f59f00', '#0ca678'][domPath([a, b, c]) + 1];
      ctx.fillStyle = hc; ctx.strokeStyle = shade(hc, -0.5); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(20, 0, 8.5 + Math.max(a, b, c) * 0.5, 0, TAU); ctx.fill(); ctx.stroke();
      drawStar(ctx, 20, 0, 5, '#ffd43b', t * (Math.max(a, b, c) >= 3 ? 2 : 0), 5, 0.45); break; }
    case 'mortar': {
      const r = 7 + a * 1.2; const offs = b >= 3 ? [[-3, -6], [-3, 6], [5, 0]] : [[0, 0]];
      for (const [ox, oy] of offs) { ctx.fillStyle = '#343a40'; ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(ox, oy, offs.length > 1 ? r * 0.7 : r, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(ox, oy, (offs.length > 1 ? r * 0.7 : r) * 0.55, 0, TAU); ctx.fill(); }
      if (c >= 1) { ctx.fillStyle = 'rgba(255,120,40,0.7)'; ctx.beginPath(); ctx.arc(0, 0, 3 + Math.sin(t * 9), 0, TAU); ctx.fill(); }
      break; }
    case 'super': ctx.fillStyle = '#ffd43b'; ctx.strokeStyle = '#a07400'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-6, -7); ctx.lineTo(6, 0); ctx.lineTo(-6, 7); ctx.lineTo(-3, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = b >= 2 ? '#adb5bd' : '#e03131'; ctx.fillRect(18, -7, 3, 14); break;
    case 'boat': break;
  }
}
function drawRaft(ctx, [a, b, c], t) {
  const len = 34 + a * 4;
  ctx.save(); ctx.rotate(Math.sin(t * 2) * 0.04);
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.ellipse(-len * 0.6, 0, 10, 20, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = a >= 3 ? '#495057' : '#9c6b3d'; ctx.strokeStyle = '#3d2914'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.moveTo(-len * 0.7, -17); ctx.lineTo(len * 0.6, -15); ctx.quadraticCurveTo(len, 0, len * 0.6, 15); ctx.lineTo(-len * 0.7, 17); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.lineWidth = 1; for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(-len * 0.7, i * 8); ctx.lineTo(len * 0.7, i * 7); ctx.stroke(); }
  if (a >= 2) { ctx.fillStyle = '#212529'; for (const s of [-1, 1]) { roundRect(ctx, 2, s * 16 - 3, 14, 6, 2); ctx.fill(); } }
  if (b >= 1) { ctx.fillStyle = '#fff'; ctx.strokeStyle = '#555'; ctx.beginPath(); ctx.moveTo(-6, -2); ctx.lineTo(-6, -26 - b * 2); ctx.lineTo(8, -14); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = TOWERS.boat.looks[1]; ctx.fillRect(-7, -30 - b * 2, 8, 5); }
  if (b >= 4) { ctx.fillStyle = '#868e96'; roundRect(ctx, -len * 0.6, 6, len * 0.9, 9, 2); ctx.fill(); }
  if (c >= 1) { ctx.fillStyle = '#fab005'; ctx.strokeStyle = '#7c4a03'; ctx.lineWidth = 1; roundRect(ctx, -len * 0.62, -6, 7, 12, 2); ctx.fill(); ctx.stroke(); }
  if (c >= 3) { ctx.strokeStyle = '#495057'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(len * 0.7, 0); ctx.lineTo(len * 0.9, -8); ctx.stroke(); }
  if (c >= 4) { ctx.fillStyle = '#111'; ctx.beginPath(); ctx.moveTo(-8, 2); ctx.lineTo(-8, 22); ctx.lineTo(4, 12); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-5, 12, 2, 0, TAU); ctx.fill(); }
  ctx.restore();
}
function drawWings(ctx, [a, b, c], t) {
  const span = 30 + a * 2, L = TOWERS.ace.looks;
  ctx.fillStyle = c >= 3 ? '#868e96' : '#1971c2'; ctx.strokeStyle = '#0b3d73'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(-4, -span); ctx.lineTo(-12, -span); ctx.lineTo(-8, 0); ctx.lineTo(-12, span); ctx.lineTo(-4, span); ctx.closePath(); ctx.fill(); ctx.stroke();
  if (a >= 1) { ctx.fillStyle = L[0]; ctx.fillRect(-9, -span + 2, 4, 6); ctx.fillRect(-9, span - 8, 4, 6); }
  if (b >= 2) { ctx.fillStyle = '#ffd43b'; ctx.strokeStyle = '#7c4a03'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(-6, s * span * 0.6, 4, 0, TAU); ctx.fill(); ctx.stroke(); } }
  ctx.fillStyle = '#1864ab'; ctx.beginPath(); ctx.moveTo(-18, 0); ctx.lineTo(-30, -10); ctx.lineTo(-30, 10); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.save(); ctx.translate(29, 0); ctx.fillStyle = 'rgba(200,200,200,0.5)'; ctx.beginPath(); ctx.ellipse(0, 0, 2.5, 13, 0, 0, TAU); ctx.fill(); blades(ctx, 2, 12, 2, t * 50, '#343a40'); ctx.restore();
}
function drawCape(ctx, tiers, t) {
  const d = domPath(tiers), col = ['#c92a2a', '#f59f00', '#868e96', '#3b2e7e'][d + 1];
  ctx.fillStyle = col; ctx.strokeStyle = shade(col, -0.5); ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(8, -14); ctx.quadraticCurveTo(-24, -20 + Math.sin(t * 6) * 3, -34, -8); ctx.lineTo(-34, 8); ctx.quadraticCurveTo(-24, 20 + Math.sin(t * 6 + 1) * 3, 8, 14); ctx.closePath(); ctx.fill(); ctx.stroke();
}
function drawRotor(ctx, [a, b], t) {
  ctx.fillStyle = 'rgba(220,220,220,0.35)'; ctx.beginPath(); ctx.arc(0, 0, 30, 0, TAU); ctx.fill();
  blades(ctx, b >= 2 ? 4 : 2, 30, 3, t * 35, b >= 2 ? '#c92a2a' : '#212529');
  ctx.fillStyle = '#495057'; ctx.beginPath(); ctx.arc(0, 0, 4, 0, TAU); ctx.fill();
}
function drawFarm(ctx, tiers, t) {
  const [a, b, c] = tiers;
  ctx.fillStyle = '#c8a97e'; ctx.strokeStyle = '#7d5f36'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(0, 4, 25, 18, 0, 0, TAU); ctx.fill(); ctx.stroke();
  const n = 3 + a * 1;
  for (let i = 0; i < n; i++) {
    const q = i / n * TAU + 0.3, px = Math.cos(q) * 15, py = 4 + Math.sin(q) * 10;
    ctx.fillStyle = '#e599f7'; ctx.strokeStyle = '#862e9c'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.ellipse(px, py, 7, 5, q, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = ['#ffffff', '#fff3bf', '#343a40', '#ffd43b', '#ff6b6b'][b]; ctx.beginPath(); ctx.arc(px, py - 1, 2.4, 0, TAU); ctx.fill();
  }
  if (c >= 1) { ctx.fillStyle = '#20c997'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(-20 + i * 4, -12, 2, 7, 0.3, 0, TAU); ctx.fill(); } }
  if (c >= 2) { ctx.fillStyle = '#9c6b3d'; ctx.strokeStyle = '#3d2914'; ctx.lineWidth = 1.5; roundRect(ctx, 12, -18, 14, 10, 2); ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ffd43b'; ctx.fillRect(17, -15, 4, 4); }
  if (c >= 4) { ctx.fillStyle = '#ffd43b'; for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(-22 + i * 3, 18, 3, 0, TAU); ctx.fill(); } }
  ctx.fillStyle = SKIN; ctx.strokeStyle = SKIN_D; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(0, -8, 5, 0, TAU); ctx.fill(); ctx.stroke();
  const g = ctx.createRadialGradient(-2, 0, 1, 0, 2, 10); g.addColorStop(0, '#fcc2d7'); g.addColorStop(1, a >= 4 ? '#f59f00' : '#c2255c');
  ctx.fillStyle = g; ctx.strokeStyle = '#7a1238'; ctx.beginPath(); ctx.ellipse(0, 2, 10, 8.5, 0, 0, TAU); ctx.fill(); ctx.stroke();
  if (b >= 1) { ctx.fillStyle = '#ffd43b'; ctx.fillRect(-4, -14, 8, 3); }
  ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(-2, -9, 1, 0, TAU); ctx.arc(2, -9, 1, 0, TAU); ctx.fill();
}
function drawVillage(ctx, [a, b, c], t) {
  const L = TOWERS.village.looks;
  ctx.fillStyle = '#d9b382'; ctx.strokeStyle = '#7d5f36'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, 22, 0, TAU); ctx.fill(); ctx.stroke();
  const roof = c >= 3 ? '#fab005' : '#a0522d';
  const g = ctx.createRadialGradient(-5, -5, 2, 0, 0, 18); g.addColorStop(0, shade(roof, 0.3)); g.addColorStop(1, roof);
  ctx.fillStyle = g; ctx.strokeStyle = shade(roof, -0.5); ctx.beginPath(); ctx.arc(0, 0, 16 + a, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.lineWidth = 1; for (let i = 0; i < 8; i++) { const q = i / 8 * TAU; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(q) * (16 + a), Math.sin(q) * (16 + a)); ctx.stroke(); }
  if (a >= 2) { for (let i = 0; i < Math.min(a, 4); i++) { const q = i / 4 * TAU + 0.8; ctx.fillStyle = L[0]; ctx.strokeStyle = '#fff'; ctx.beginPath(); ctx.arc(Math.cos(q) * 24, Math.sin(q) * 24, 4, 0, TAU); ctx.fill(); ctx.stroke(); } }
  if (b >= 1) { ctx.save(); ctx.translate(0, -2); ctx.rotate(t * (b >= 2 ? 2 : 0.5)); ctx.fillStyle = L[1]; ctx.strokeStyle = '#0b3d73'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(0, -6, 7, 3.5, 0, 0, TAU); ctx.fill(); ctx.stroke(); ctx.restore(); }
  if (b >= 3) { ctx.strokeStyle = '#495057'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(14, -22); ctx.stroke(); ctx.fillStyle = b >= 4 ? '#ff922b' : L[1]; ctx.beginPath(); ctx.arc(14, -23, 3 + (b >= 4 ? Math.sin(t * 10) : 0), 0, TAU); ctx.fill(); }
  if (c >= 1) { ctx.fillStyle = L[2]; for (let i = 0; i < c * 2; i++) { ctx.beginPath(); ctx.arc(-14 + (i % 4) * 4, 16 - Math.floor(i / 4) * 3, 2.5, 0, TAU); ctx.fill(); } }
  // Fahne
  ctx.strokeStyle = '#3d2914'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -18); ctx.stroke();
  ctx.fillStyle = '#40c057'; ctx.beginPath(); ctx.moveTo(0, -18); ctx.lineTo(10, -15 + Math.sin(t * 5)); ctx.lineTo(0, -12); ctx.fill();
}
function drawFactory(ctx, [a, b, c], t) {
  const L = TOWERS.spikes.looks;
  ctx.fillStyle = c >= 3 ? '#c2255c' : '#868e96'; ctx.strokeStyle = '#343a40'; ctx.lineWidth = 2;
  roundRect(ctx, -20, -16, 40, 32, 5); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#495057'; roundRect(ctx, -14, -10, 28, 20, 3); ctx.fill();
  // Zahnrad
  ctx.save(); ctx.translate(-6, 0); ctx.rotate(t * (1 + b)); ctx.fillStyle = L[1];
  for (let i = 0; i < 8; i++) { ctx.rotate(TAU / 8); ctx.fillRect(5, -1.5, 3, 3); } ctx.beginPath(); ctx.arc(0, 0, 6, 0, TAU); ctx.fill(); ctx.fillStyle = '#495057'; ctx.beginPath(); ctx.arc(0, 0, 2, 0, TAU); ctx.fill(); ctx.restore();
  // Stachelhaufen
  const n = 2 + a;
  for (let i = 0; i < n; i++) drawStar(ctx, 8 + (i % 2) * 5, -6 + i * 4, 3, a >= 3 ? '#ffd43b' : '#ced4da', i, 6, 0.4);
  if (b >= 2) { ctx.fillStyle = '#495057'; ctx.fillRect(10, -24, 6, 10); ctx.fillStyle = 'rgba(220,220,220,0.6)'; ctx.beginPath(); ctx.arc(13, -28 - (t * 10 % 6), 3, 0, TAU); ctx.fill(); }
  if (c >= 1) { ctx.strokeStyle = L[2]; ctx.lineWidth = 2; ctx.strokeRect(-20, -16, 40, 32); }
  ctx.fillStyle = SKIN; ctx.strokeStyle = SKIN_D; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(-14, 14, 5, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffd43b'; ctx.beginPath(); ctx.arc(-14, 12, 4, Math.PI, 0); ctx.fill();
}

// ---------- Projektile ----------
const TRAIL_COL = { spike: 'rgba(255,255,255,0.7)', needle: 'rgba(255,240,180,0.6)', boomer: 'rgba(255,220,120,0.55)', glaive: 'rgba(220,230,255,0.6)', orb: 'rgba(220,140,255,0.7)', fireball: 'rgba(255,150,40,0.8)', plasma: 'rgba(80,230,255,0.8)', flash: 'rgba(255,255,200,0.8)', star: 'rgba(255,170,60,0.6)', shard: 'rgba(180,230,255,0.7)', bullet: 'rgba(255,230,100,0.8)', laser: 'rgba(255,60,60,0.9)', missile: 'smoke', ink: 'rgba(60,50,140,0.6)', bomb: 'smoke', bigbomb: 'smoke', sbomb: 'smoke', ball: 'rgba(170,140,255,0.5)', bigball: 'rgba(180,180,190,0.5)', miniplane: 'rgba(255,255,255,0.5)' };
function drawTrail(ctx, p) {
  const tr = p.tr; if (!tr || tr.length < 4) return;
  const col = TRAIL_COL[p.proj]; if (!col) return;
  const n = tr.length / 2;
  if (col === 'smoke') {
    for (let i = 0; i < n; i++) { const k = i / n; ctx.fillStyle = `rgba(200,200,210,${0.12 + k * 0.3})`; ctx.beginPath(); ctx.arc(tr[i * 2], tr[i * 2 + 1], 2 + (1 - k) * 4, 0, TAU); ctx.fill(); }
    return;
  }
  ctx.save(); ctx.lineCap = 'round'; ctx.strokeStyle = col;
  for (let i = 1; i < n; i++) {
    const k = i / n; ctx.globalAlpha = k; ctx.lineWidth = Math.max(1, p.size * 0.9 * k);
    ctx.beginPath(); ctx.moveTo(tr[i * 2 - 2], tr[i * 2 - 1]); ctx.lineTo(tr[i * 2], tr[i * 2 + 1]); ctx.stroke();
  }
  ctx.globalAlpha = 1; ctx.beginPath(); ctx.moveTo(tr[tr.length - 2], tr[tr.length - 1]); ctx.lineTo(p.x, p.y); ctx.lineWidth = p.size * 0.9; ctx.stroke();
  ctx.restore();
}
// Bumerang in Panzerschalen-Optik: gebogenes V mit Kontur
function boomerShape(ctx, s, col, ink) {
  ctx.beginPath();
  ctx.moveTo(-s * 1.15, -s * 0.75);
  ctx.quadraticCurveTo(-s * 1.35, -s * 0.2, -s * 0.8, s * 0.3);
  ctx.quadraticCurveTo(0, s * 1.15, s * 0.8, s * 0.3);
  ctx.quadraticCurveTo(s * 1.35, -s * 0.2, s * 1.15, -s * 0.75);
  ctx.quadraticCurveTo(s * 0.95, -s * 0.85, s * 0.75, -s * 0.55);
  ctx.quadraticCurveTo(0, s * 0.3, -s * 0.75, -s * 0.55);
  ctx.quadraticCurveTo(-s * 0.95, -s * 0.85, -s * 1.15, -s * 0.75);
  ctx.closePath();
  ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = ink; ctx.lineWidth = Math.max(1.5, s * 0.22); ctx.lineJoin = 'round'; ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = Math.max(1, s * 0.16); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-s * 0.95, -s * 0.4); ctx.quadraticCurveTo(-s * 0.4, s * 0.55, 0, s * 0.45); ctx.stroke();
  ctx.fillStyle = shade(col, -0.25); ctx.beginPath(); ctx.arc(0, s * 0.42, s * 0.14, 0, TAU); ctx.fill();
}
function drawProj(ctx, p, t) {
  drawTrail(ctx, p);
  ctx.save(); ctx.translate(p.x, p.y);
  const a = Math.atan2(p.vy, p.vx);
  switch (p.proj) {
    case 'spike':
      ctx.rotate(a);
      ctx.strokeStyle = '#1d1238'; ctx.lineWidth = 4.5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(8, 0); ctx.stroke();
      ctx.strokeStyle = '#7b4dd6'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(7, 0); ctx.stroke();
      ctx.fillStyle = '#ff5e7a'; ctx.strokeStyle = '#1d1238'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(-11, -4); ctx.lineTo(-9, 0); ctx.lineTo(-11, 4); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#f1f3f5'; ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(5, -3); ctx.lineTo(5, 3); ctx.closePath(); ctx.fill(); ctx.stroke(); break;
    case 'needle': ctx.rotate(a); ctx.fillStyle = '#ffe066'; ctx.strokeStyle = '#7c4a03'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(-5, -2.8); ctx.lineTo(-5, 2.8); ctx.closePath(); ctx.fill(); ctx.stroke(); break;
    case 'ball': drawStar(ctx, 0, 0, p.size + 3, '#7048e8', t * 10, 10, 0.7, '#1d1238'); ctx.fillStyle = '#b197fc'; ctx.beginPath(); ctx.arc(0, 0, p.size * 0.6, 0, TAU); ctx.fill(); break;
    case 'bigball': drawStar(ctx, 0, 0, p.size + 4, '#495057', t * 8, 14, 0.75, '#111'); ctx.fillStyle = '#adb5bd'; ctx.beginPath(); ctx.arc(0, 0, p.size * 0.65, 0, TAU); ctx.fill(); break;
    case 'bomb': case 'bigbomb': case 'sbomb': {
      const r = p.size, k = 1 - p.life / p.maxLife, lift = Math.sin(Math.min(1, k * 1.6) * Math.PI) * 0.25;
      ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.beginPath(); ctx.ellipse(3, r + 6, r * 0.9, r * 0.35, 0, 0, TAU); ctx.fill();
      ctx.scale(1 + lift, 1 + lift); ctx.rotate(t * 6 + p.id);
      ctx.fillStyle = p.proj === 'sbomb' ? '#66a80f' : '#2b2f36'; ctx.strokeStyle = '#000'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#868e96'; ctx.fillRect(-2.5, -r - 3, 5, 4);
      const fl = 3 + Math.random() * 2.5; drawStar(ctx, 0, -r - 5, fl, Math.random() < 0.5 ? '#ffe066' : '#ff922b', Math.random() * 3, 5, 0.4, '#d9480f');
      ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.beginPath(); ctx.arc(-r * 0.35, -r * 0.3, r * 0.3, 0, TAU); ctx.fill(); break; }
    case 'orb': case 'fireball': case 'flash': case 'plasma': {
      const c = p.proj === 'orb' ? ['#fbe8ff', '#cc5de8'] : p.proj === 'fireball' ? ['#fff3bf', '#fd7e14'] : p.proj === 'plasma' ? ['#e3fafc', '#15aabf'] : ['#ffffff', '#ffd43b'];
      const pul = 1 + Math.sin(t * 25 + p.id) * 0.12;
      const g = ctx.createRadialGradient(0, 0, 1, 0, 0, p.size * 1.8 * pul); g.addColorStop(0, c[0]); g.addColorStop(0.45, c[1]); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, p.size * 1.8 * pul, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, p.size * 0.45, 0, TAU); ctx.fill();
      if (p.proj === 'orb' || p.proj === 'plasma') for (let i = 0; i < 3; i++) { const q = t * 12 + i * 2.1 + p.id; drawStar(ctx, Math.cos(q) * p.size * 1.3, Math.sin(q) * p.size * 1.3, 2.5, '#fff', q, 4, 0.4, c[1]); }
      break; }
    case 'flame': {
      const k = 1 - p.life / p.maxLife; ctx.globalAlpha = Math.max(0, 1 - k);
      const g = ctx.createRadialGradient(0, 0, 1, 0, 0, p.size * (1 + k));
      g.addColorStop(0, '#fff3bf'); g.addColorStop(0.5, '#ff922b'); g.addColorStop(1, 'rgba(250,82,82,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, p.size * (1 + k), 0, TAU); ctx.fill(); break; }
    case 'star': drawStar(ctx, 0, 0, p.size + 1.5, '#ff922b', t * 20 + p.id, 4, 0.35, '#5c2a00'); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, 1.5, 0, TAU); ctx.fill(); break;
    case 'ink': {
      ctx.rotate(a); ctx.fillStyle = '#2b2a6e'; ctx.strokeStyle = '#0d0c33'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.ellipse(0, 0, p.size * 1.25, p.size * 0.9, 0, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.arc(-p.size * 1.3, 0, p.size * 0.4, 0, TAU); ctx.fill();
      ctx.fillStyle = '#9775fa'; ctx.beginPath(); ctx.arc(2, -2, 2, 0, TAU); ctx.fill(); break; }
    case 'shard': ctx.rotate(a); ctx.fillStyle = '#e7f7ff'; ctx.strokeStyle = '#1c7ed6'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-5, -3.5); ctx.lineTo(-2, 0); ctx.lineTo(-5, 3.5); ctx.closePath(); ctx.fill(); ctx.stroke(); break;
    case 'boomer': case 'glaive': {
      // Nachbilder für Schwung
      const spin = t * 24 + p.id * 1.3, s = p.size * 0.95;
      const col = p.proj === 'glaive' ? '#ced4da' : '#ffa62b', ink = p.proj === 'glaive' ? '#343a40' : '#6b3500';
      ctx.scale(1, 0.85);
      for (let i = 3; i >= 1; i--) { ctx.save(); ctx.globalAlpha = 0.14 * (4 - i); ctx.rotate(spin - i * 0.45); boomerShape(ctx, s, col, ink); ctx.restore(); }
      ctx.rotate(spin); boomerShape(ctx, s, col, ink);
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, s * 1.35, 0.2, 1.4); ctx.stroke(); ctx.beginPath(); ctx.arc(0, 0, s * 1.35, Math.PI + 0.2, Math.PI + 1.4); ctx.stroke();
      break; }
    case 'blade': ctx.rotate(t * 22); ctx.fillStyle = '#e9ecef'; ctx.strokeStyle = '#343a40'; ctx.lineWidth = 1.2;
      for (let i = 0; i < 4; i++) { ctx.rotate(TAU / 4); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(p.size + 3, -2.5); ctx.lineTo(p.size + 3, 2.5); ctx.closePath(); ctx.fill(); ctx.stroke(); } break;
    case 'bullet': ctx.rotate(a); ctx.fillStyle = '#fff3bf'; ctx.strokeStyle = '#e67700'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(0, 0, 5.5, 2, 0, 0, TAU); ctx.fill(); ctx.stroke(); break;
    case 'laser': ctx.rotate(a); ctx.strokeStyle = '#ff4d4d'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(9, 0); ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(8, 0); ctx.stroke(); break;
    case 'missile': ctx.rotate(a); ctx.fillStyle = Math.random() < 0.5 ? '#ffd43b' : '#ff922b'; ctx.beginPath(); ctx.moveTo(-6, -2.5); ctx.lineTo(-14 - Math.random() * 5, 0); ctx.lineTo(-6, 2.5); ctx.fill();
      ctx.fillStyle = '#f1f3f5'; ctx.strokeStyle = '#343a40'; ctx.lineWidth = 1.2; roundRect(ctx, -6, -2.8, 12, 5.6, 2.5); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e03131'; ctx.beginPath(); ctx.moveTo(6, -2.8); ctx.lineTo(11, 0); ctx.lineTo(6, 2.8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#e03131'; ctx.beginPath(); ctx.moveTo(-6, -2.8); ctx.lineTo(-9, -5.5); ctx.lineTo(-3, -2.8); ctx.moveTo(-6, 2.8); ctx.lineTo(-9, 5.5); ctx.lineTo(-3, 2.8); ctx.fill(); break;
    case 'miniplane': ctx.rotate(a); ctx.fillStyle = '#1c86ff'; ctx.strokeStyle = '#0b3d73'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(9, 0); ctx.lineTo(-6, -2.5); ctx.lineTo(-6, 2.5); ctx.closePath(); ctx.fill(); ctx.stroke(); roundRect(ctx, -2, -8, 4, 16, 1.5); ctx.fill(); ctx.stroke(); break;
  }
  ctx.restore();
}

// ---------- Effekte ----------
function cartoonBurst(ctx, x, y, r, n, inner, fill, stroke, rot) {
  ctx.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = rot + i / (n * 2) * TAU, rr = i % 2 ? r * inner : r; ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; ctx.stroke(); }
}
const easeOut = k => 1 - (1 - k) * (1 - k);
function drawFx(ctx, f) {
  const k = f.t / f.life;
  ctx.save();
  switch (f.type) {
    case 'pop': {
      // weißer Zacken-Blitz wie ein Comic-"Plopp" + fliegende Glibberstücke
      const e = easeOut(k), r = f.r * (0.7 + e * 0.9);
      if (k < 0.55) { ctx.globalAlpha = 1 - k / 0.55; cartoonBurst(ctx, f.x, f.y, r, 7, 0.55, '#ffffff', 'rgba(30,30,50,0.85)', f.seed); }
      ctx.globalAlpha = 1 - k;
      ctx.fillStyle = f.color; ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1;
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * TAU + f.seed, d = f.r * (0.5 + e * 1.8);
        ctx.beginPath(); ctx.ellipse(f.x + Math.cos(a) * d, f.y + Math.sin(a) * d + k * k * 10, 3 * (1 - k) + 1, 2 * (1 - k) + 0.8, a, 0, TAU); ctx.fill(); ctx.stroke();
      }
      if (f.big) {
        ctx.globalAlpha = 1 - k; ctx.font = `900 ${18 + e * 6}px "Trebuchet MS",sans-serif`; ctx.textAlign = 'center';
        ctx.lineWidth = 4; ctx.strokeStyle = '#1a1a2e'; ctx.strokeText('BLUB!', f.x, f.y - 14 - e * 12); ctx.fillStyle = '#fff'; ctx.fillText('BLUB!', f.x, f.y - 14 - e * 12);
      }
      break; }
    case 'boom': {
      const e = easeOut(Math.min(1, k * 1.6)), r = f.r * (0.45 + e * 0.65);
      if (f.color && f.color.startsWith('rgba(52')) { // Tinte: Klecks
        ctx.globalAlpha = 1 - k * 0.8; ctx.fillStyle = 'rgba(43,42,110,0.85)';
        ctx.beginPath(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, rr = r * (0.75 + Math.sin(i * 2.7 + f.x) * 0.25); ctx.lineTo(f.x + Math.cos(a) * rr, f.y + Math.sin(a) * rr); } ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(151,117,250,0.6)'; for (let i = 0; i < 5; i++) { const a = i * 1.3 + f.y; ctx.beginPath(); ctx.arc(f.x + Math.cos(a) * r * 1.1, f.y + Math.sin(a) * r * 1.1, 3, 0, TAU); ctx.fill(); }
        break;
      }
      if (f.color && f.color.startsWith('rgba(200')) { // Mündungsrauch
        ctx.globalAlpha = 1 - k; ctx.fillStyle = '#e9ecef'; ctx.beginPath(); ctx.arc(f.x, f.y, r, 0, TAU); ctx.fill(); break;
      }
      // Rauchwolken
      ctx.globalAlpha = Math.max(0, 1 - k) * 0.8;
      for (let i = 0; i < 7; i++) {
        const a = i / 7 * TAU + f.x * 0.1, d = f.r * (0.3 + e * 0.75);
        ctx.fillStyle = i % 2 ? '#868e96' : '#adb5bd';
        ctx.beginPath(); ctx.arc(f.x + Math.cos(a) * d, f.y + Math.sin(a) * d - k * 8, f.r * 0.28 * (1 - k * 0.4), 0, TAU); ctx.fill();
      }
      // Feuerball als Comic-Explosion
      if (k < 0.7) {
        ctx.globalAlpha = 1 - k / 0.7;
        const white = f.color && f.color.startsWith('rgba(255,255,255');
        cartoonBurst(ctx, f.x, f.y, r, 9, 0.68, white ? '#ffffff' : '#ff7a1a', '#5c1a00', f.y * 0.1);
        cartoonBurst(ctx, f.x, f.y, r * 0.68, 9, 0.65, white ? '#fff9db' : '#ffd43b', null, f.y * 0.1 + 0.3);
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(f.x, f.y, r * 0.28 * (1 - k), 0, TAU); ctx.fill();
      }
      // Funken
      ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 2; ctx.lineCap = 'round';
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + 0.2, d1 = f.r * (0.4 + e), d2 = d1 + 6; ctx.beginPath(); ctx.moveTo(f.x + Math.cos(a) * d1, f.y + Math.sin(a) * d1); ctx.lineTo(f.x + Math.cos(a) * d2, f.y + Math.sin(a) * d2); ctx.stroke(); }
      break; }
    case 'muzzle': {
      ctx.globalAlpha = 1 - k; ctx.translate(f.x, f.y); ctx.rotate(f.a);
      cartoonBurst(ctx, 4, 0, (f.r || 9) * (1 - k * 0.5), 6, 0.45, '#fff3bf', '#e8590c', 0);
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(2, 0, 2.5, 0, TAU); ctx.fill(); break; }
    case 'puff': {
      ctx.globalAlpha = (1 - k) * 0.9; ctx.strokeStyle = f.color || '#fff'; ctx.lineWidth = 3 * (1 - k) + 1;
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r * easeOut(k), 0, TAU); ctx.stroke(); break; }
    case 'ring': ctx.globalAlpha = 1 - k; ctx.strokeStyle = f.color; ctx.lineWidth = 5 * (1 - k) + 1; ctx.beginPath(); ctx.arc(f.x, f.y, f.r * (0.3 + easeOut(k) * 0.7), 0, TAU); ctx.stroke(); break;
    case 'frost': {
      const r = f.r * (0.3 + easeOut(k) * 0.7);
      ctx.globalAlpha = (1 - k) * 0.55;
      const g = ctx.createRadialGradient(f.x, f.y, 1, f.x, f.y, r); g.addColorStop(0, 'rgba(255,255,255,0.05)'); g.addColorStop(0.75, 'rgba(160,220,255,0.6)'); g.addColorStop(1, 'rgba(160,220,255,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(f.x, f.y, r, 0, TAU); ctx.fill();
      ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#e7f7ff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(f.x, f.y, r, 0, TAU); ctx.stroke();
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + k; drawStar(ctx, f.x + Math.cos(a) * r, f.y + Math.sin(a) * r, 4.5 * (1 - k * 0.5), '#ffffff', a + k * 3, 6, 0.35, '#4dabf7'); }
      break; }
    case 'bolt':
      ctx.globalAlpha = 1 - k; ctx.lineJoin = 'round';
      for (const [w, c] of [[7, 'rgba(151,117,250,0.6)'], [3, '#e5dbff'], [1.5, '#fff']]) {
        ctx.strokeStyle = c; ctx.lineWidth = w;
        ctx.beginPath(); f.pts.forEach((q, i) => i ? ctx.lineTo(q.x + (Math.sin(f.t * 90 + i * 7) * 5), q.y + (Math.cos(f.t * 80 + i * 5) * 5)) : ctx.moveTo(q.x, q.y)); ctx.stroke();
      }
      break;
    case 'beam':
      ctx.globalAlpha = 1 - k; ctx.lineCap = 'round';
      ctx.strokeStyle = f.color || '#ffe066'; ctx.lineWidth = (f.w || 8) * (1.3 - k * 0.6) + 4; ctx.globalAlpha = (1 - k) * 0.4;
      ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x2, f.y2); ctx.stroke();
      ctx.globalAlpha = 1 - k; ctx.lineWidth = (f.w || 8) * (1 - k * 0.5);
      ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x2, f.y2); ctx.stroke();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x2, f.y2); ctx.stroke(); break;
    case 'hook': {
      const reach = k < 0.4 ? k / 0.4 : 1 - (k - 0.4) / 0.6;
      const hx = f.x + (f.x2 - f.x) * reach, hy = f.y + (f.y2 - f.y) * reach;
      ctx.strokeStyle = '#495057'; ctx.lineWidth = 3; ctx.setLineDash([5, 3]);
      ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(hx, hy); ctx.stroke(); ctx.setLineDash([]);
      ctx.strokeStyle = '#212529'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.arc(hx, hy, 7, 0, Math.PI * 1.3); ctx.stroke(); break; }
    case 'flashscreen':
      ctx.globalAlpha = (1 - k) * 0.7; ctx.fillStyle = f.color || '#fff'; ctx.fillRect(0, 0, W, H); break;
    case 'storm': {
      ctx.restore(); ctx.save();
      const rnd = mulberry32(f.seed * 1000);
      for (let i = 0; i < 16; i++) {
        const y = 30 + rnd() * (H - 60), delay = rnd() * 0.35, sp = 0.9 + rnd() * 0.5;
        const kk = (k - delay) / (1 - 0.35) * sp; if (kk <= 0 || kk >= 1.2) continue;
        drawTurtle(ctx, -60 + kk * (W + 120), y + Math.sin(kk * 9 + i) * 10, 0, 'super', [0, 0, 0], f.t * 3 + i, { noPips: true, scale: 0.85, seed: i });
      }
      break; }
    case 'shot': {
      ctx.globalAlpha = 1 - k; ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(255,212,59,0.5)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x2, f.y2); ctx.stroke();
      ctx.strokeStyle = '#fff9db'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x2, f.y2); ctx.stroke();
      cartoonBurst(ctx, f.x2, f.y2, 9 * (1 - k * 0.5), 6, 0.45, '#fff3bf', '#e8590c', f.x);
      cartoonBurst(ctx, f.x, f.y, 8 * (1 - k), 5, 0.45, '#ffe066', null, f.y); break; }
    case 'text':
      ctx.globalAlpha = 1 - k * k; ctx.font = `900 ${f.size || 15}px "Trebuchet MS",sans-serif`; ctx.textAlign = 'center';
      ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.strokeStyle = '#1a1a2e'; ctx.strokeText(f.text, f.x, f.y - k * 25);
      ctx.fillStyle = f.color || '#ffe066'; ctx.fillText(f.text, f.x, f.y - k * 25); break;
    case 'banner': {
      const inK = Math.min(1, k * 5), outK = k > 0.8 ? (k - 0.8) / 0.2 : 0;
      ctx.globalAlpha = 1 - outK; ctx.translate(W / 2, H / 2 - 60); ctx.scale(0.6 + easeOut(inK) * 0.4 + Math.sin(inK * Math.PI) * 0.15, 0.6 + easeOut(inK) * 0.4 + Math.sin(inK * Math.PI) * 0.15);
      ctx.font = '900 54px "Trebuchet MS",sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = 10; ctx.lineJoin = 'round'; ctx.strokeStyle = '#0a2350'; ctx.strokeText(f.text, 0, 0);
      const g = ctx.createLinearGradient(0, -25, 0, 25); g.addColorStop(0, '#fff3a0'); g.addColorStop(1, f.color || '#ffb31a');
      ctx.fillStyle = g; ctx.fillText(f.text, 0, 0);
      if (f.sub) { ctx.font = '900 22px "Trebuchet MS",sans-serif'; ctx.lineWidth = 6; ctx.strokeText(f.sub, 0, 42); ctx.fillStyle = '#fff'; ctx.fillText(f.sub, 0, 42); }
      break; }
    case 'clank':
      ctx.globalAlpha = 1 - k; ctx.strokeStyle = '#f1f3f5'; ctx.lineWidth = 2.5; ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.6; ctx.beginPath(); ctx.moveTo(f.x + Math.cos(a) * 4, f.y + Math.sin(a) * 4); ctx.lineTo(f.x + Math.cos(a) * (8 + k * 7), f.y + Math.sin(a) * (8 + k * 7)); ctx.stroke(); }
      break;
    case 'pearl': {
      const x = f.x + (f.x2 - f.x) * k, y = f.y + (f.y2 - f.y) * k - Math.sin(k * Math.PI) * 60;
      ctx.fillStyle = '#fff'; ctx.strokeStyle = '#d17ad8'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(x, y, 6.5, 0, TAU); ctx.fill(); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); ctx.arc(x - 2, y - 2, 2, 0, TAU); ctx.fill(); break; }
  }
  ctx.restore();
}

// Goldene Aura und Krone für Schildkröten mit Meisterstufe
function drawMasterAura(ctx, t, sc, seed) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const R = 30 * sc;
  const g = ctx.createRadialGradient(0, 0, R * 0.3, 0, 0, R * 1.3);
  g.addColorStop(0, 'rgba(255,220,80,0.45)'); g.addColorStop(1, 'rgba(255,180,0,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R * 1.3, 0, TAU); ctx.fill();
  ctx.rotate(t * 0.8 + seed);
  ctx.fillStyle = 'rgba(255,230,120,0.35)';
  for (let i = 0; i < 8; i++) {
    ctx.rotate(TAU / 8);
    ctx.beginPath(); ctx.moveTo(R * 0.55, -3); ctx.lineTo(R * 1.25, 0); ctx.lineTo(R * 0.55, 3); ctx.fill();
  }
  ctx.restore();
  for (let i = 0; i < 3; i++) {
    const q = t * 2 + i * TAU / 3 + seed;
    drawStar(ctx, Math.cos(q) * R * 0.95, Math.sin(q) * R * 0.95, 3, '#fff3bf', q, 4, 0.5);
  }
}
function drawCrown(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#ffd43b'; ctx.strokeStyle = '#7a5200'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(-7, 3); ctx.lineTo(-8, -5); ctx.lineTo(-4, -1); ctx.lineTo(0, -7); ctx.lineTo(4, -1); ctx.lineTo(8, -5); ctx.lineTo(7, 3); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#e03131'; ctx.beginPath(); ctx.arc(0, 0, 1.6, 0, TAU); ctx.fill();
  ctx.restore();
}
