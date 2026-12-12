'use strict';
// =====================================================================
// Hauptmenü: animierte Insel-Szene mit antippbaren Orten.
// =====================================================================

const HW = 1280, HH = 720;

function hubPalm(c, x, y, s, t, flip = 1) {
  c.save(); c.translate(x, y); c.scale(s * flip, s);
  const sway = Math.sin(t * 1.2 + x) * 0.05;
  c.rotate(sway);
  // Stamm
  c.strokeStyle = '#7a4a1e'; c.lineWidth = 14; c.lineCap = 'round';
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(18, -70, 6, -150); c.stroke();
  c.strokeStyle = '#a8692e'; c.lineWidth = 8;
  c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(18, -70, 6, -150); c.stroke();
  c.strokeStyle = 'rgba(80,40,10,0.5)'; c.lineWidth = 2;
  for (let i = 1; i < 9; i++) { const k = i / 9, px = 18 * 2 * k * (1 - k) + 6 * k * k, py = -150 * k; c.beginPath(); c.moveTo(px - 6, py); c.lineTo(px + 6, py - 3); c.stroke(); }
  c.lineCap = 'butt';
  // Wedel
  c.translate(6, -150);
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI / 2 + (i - 3) * 0.55 + Math.sin(t * 1.6 + i) * 0.06;
    c.save(); c.rotate(a + Math.PI / 2);
    c.fillStyle = i % 2 ? '#2f9e44' : '#40c057'; c.strokeStyle = '#1b4d2b'; c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(30, -26, 80, 6); c.quadraticCurveTo(36, -6, 0, 6); c.closePath(); c.fill(); c.stroke();
    c.restore();
  }
  c.fillStyle = '#8d5a2b'; for (const [cx, cy] of [[-6, 6], [6, 8], [0, 12]]) { c.beginPath(); c.arc(cx, cy, 6, 0, TAU); c.fill(); c.stroke(); }
  c.restore();
}
function hubBush(c, x, y, s, col = '#51cf66') {
  c.fillStyle = shade(col, -0.2); c.strokeStyle = '#1b4d2b'; c.lineWidth = 3;
  c.beginPath(); c.arc(x - 18 * s, y, 18 * s, Math.PI, 0); c.arc(x, y - 10 * s, 22 * s, Math.PI, 0); c.arc(x + 20 * s, y, 18 * s, Math.PI, 0); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.25)'; c.beginPath(); c.ellipse(x - 6 * s, y - 22 * s, 10 * s, 5 * s, -0.4, 0, TAU); c.fill();
}
function hubRock(c, x, y, s) {
  c.fillStyle = '#adb5bd'; c.strokeStyle = '#343a40'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(x - 24 * s, y); c.lineTo(x - 18 * s, y - 16 * s); c.lineTo(x + 4 * s, y - 22 * s); c.lineTo(x + 24 * s, y - 8 * s); c.lineTo(x + 22 * s, y); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.moveTo(x - 16 * s, y - 14 * s); c.lineTo(x + 2 * s, y - 19 * s); c.lineTo(x - 4 * s, y - 10 * s); c.fill();
}
function hubFlower(c, x, y, col, t) {
  c.fillStyle = col; for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + Math.sin(t + x) * 0.2; c.beginPath(); c.arc(x + Math.cos(a) * 5, y + Math.sin(a) * 5, 4, 0, TAU); c.fill(); }
  c.fillStyle = '#ffe066'; c.beginPath(); c.arc(x, y, 3.5, 0, TAU); c.fill();
}

// Akademie-Hütte links (öffnet die Akademie)
function hubHut(c, x, y, t, hot) {
  c.save(); c.translate(x, y); if (hot) c.scale(1.04, 1.04);
  c.fillStyle = 'rgba(0,0,0,0.2)'; c.beginPath(); c.ellipse(0, 6, 120, 26, 0, 0, TAU); c.fill();
  // Pfähle
  c.fillStyle = '#7a4a1e'; c.strokeStyle = '#3d2410'; c.lineWidth = 3;
  for (const px of [-80, 70]) { c.fillRect(px, -30, 12, 34); c.strokeRect(px, -30, 12, 34); }
  // Wände
  const wall = c.createLinearGradient(-90, 0, 90, 0); wall.addColorStop(0, '#f2b45a'); wall.addColorStop(1, '#c97f2a');
  c.fillStyle = wall; c.beginPath(); c.rect(-90, -130, 180, 104); c.fill(); c.stroke();
  c.strokeStyle = 'rgba(90,50,10,0.35)'; c.lineWidth = 2; for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(-90, -130 + i * 17); c.lineTo(90, -130 + i * 17); c.stroke(); }
  c.strokeStyle = '#3d2410'; c.lineWidth = 3;
  // Tür und Fenster
  c.fillStyle = '#6b3d14'; roundRect(c, -22, -82, 44, 56, 18); c.fill(); c.stroke();
  c.fillStyle = '#ffd43b'; c.beginPath(); c.arc(12, -54, 3.5, 0, TAU); c.fill();
  c.fillStyle = `rgba(255,${220 + Math.sin(t * 2) * 20 | 0},120,1)`; roundRect(c, -76, -110, 36, 30, 6); c.fill(); c.stroke(); roundRect(c, 40, -110, 36, 30, 6); c.fill(); c.stroke();
  // Strohdach
  c.fillStyle = '#e8a33b'; c.beginPath(); c.moveTo(-122, -118); c.lineTo(0, -214); c.lineTo(122, -118); c.quadraticCurveTo(0, -100, -122, -118); c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = 'rgba(120,70,10,0.5)'; c.lineWidth = 2;
  for (let i = -5; i <= 5; i++) { c.beginPath(); c.moveTo(i * 4, -206); c.lineTo(i * 22, -112 + Math.abs(i) * 1.5); c.stroke(); }
  c.fillStyle = '#ffd8a8'; c.strokeStyle = '#3d2410'; c.lineWidth = 3;
  for (let i = -6; i <= 6; i++) { c.beginPath(); c.moveTo(i * 20 - 10, -113 + Math.abs(i) * 0.8); c.lineTo(i * 20, -98); c.lineTo(i * 20 + 10, -113 + Math.abs(i) * 0.8); c.fill(); }
  // Schild mit Doktorhut
  c.save(); c.translate(0, -168); c.rotate(Math.sin(t * 1.5) * 0.04);
  c.fillStyle = '#fff4e6'; c.strokeStyle = '#3d2410'; c.lineWidth = 3; roundRect(c, -30, -22, 60, 40, 8); c.fill(); c.stroke();
  c.fillStyle = '#212529'; c.beginPath(); c.moveTo(-18, -4); c.lineTo(0, -13); c.lineTo(18, -4); c.lineTo(0, 5); c.closePath(); c.fill();
  c.fillRect(-9, 0, 18, 9); c.strokeStyle = '#fab005'; c.lineWidth = 2; c.beginPath(); c.moveTo(14, -5); c.lineTo(16, 10); c.stroke();
  c.restore();
  c.restore();
}
// Stadttor rechts mit Leuchtturm (öffnet die Stadt)
function hubGate(c, x, y, t, hot) {
  c.save(); c.translate(x, y); if (hot) c.scale(1.04, 1.04);
  c.fillStyle = 'rgba(0,0,0,0.2)'; c.beginPath(); c.ellipse(0, 6, 140, 28, 0, 0, TAU); c.fill();
  c.strokeStyle = '#1a2a4a'; c.lineWidth = 3;
  // Leuchtturm hinten
  const lx = 70, lh = 230;
  c.save(); c.beginPath(); c.moveTo(lx - 26, -20); c.lineTo(lx - 16, -lh); c.lineTo(lx + 16, -lh); c.lineTo(lx + 26, -20); c.closePath();
  c.fillStyle = '#f8f9fa'; c.fill(); c.clip();
  c.fillStyle = '#fa5252'; for (let i = 0; i < 5; i++) c.fillRect(lx - 30, -40 - i * 44, 60, 22);
  c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(lx + 6, -lh, 30, lh);
  c.restore(); c.beginPath(); c.moveTo(lx - 26, -20); c.lineTo(lx - 16, -lh); c.lineTo(lx + 16, -lh); c.lineTo(lx + 26, -20); c.closePath(); c.stroke();
  c.fillStyle = '#fff3bf'; c.fillRect(lx - 18, -lh - 28, 36, 28); c.strokeRect(lx - 18, -lh - 28, 36, 28);
  c.fillStyle = '#c92a2a'; c.beginPath(); c.moveTo(lx - 24, -lh - 28); c.lineTo(lx, -lh - 52); c.lineTo(lx + 24, -lh - 28); c.closePath(); c.fill(); c.stroke();
  c.save(); c.globalCompositeOperation = 'lighter';
  const a = t * 1.2, bx = lx, by = -lh - 14;
  const g = c.createRadialGradient(bx, by, 2, bx, by, 260); g.addColorStop(0, 'rgba(255,245,170,0.55)'); g.addColorStop(1, 'rgba(255,245,170,0)');
  c.fillStyle = g; c.beginPath(); c.moveTo(bx, by); c.arc(bx, by, 260, a - 0.14, a + 0.14); c.closePath(); c.fill();
  c.restore();
  // Mauer mit Tor
  const wall = c.createLinearGradient(0, -120, 0, 0); wall.addColorStop(0, '#dee2e6'); wall.addColorStop(1, '#adb5bd');
  c.fillStyle = wall; c.beginPath(); c.rect(-130, -100, 180, 100); c.fill(); c.stroke();
  for (let i = 0; i < 6; i++) { c.fillStyle = '#ced4da'; c.fillRect(-130 + i * 32, -118, 20, 18); c.strokeRect(-130 + i * 32, -118, 20, 18); }
  c.strokeStyle = 'rgba(60,70,80,0.35)'; c.lineWidth = 2;
  for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) c.strokeRect(-130 + i * 30 + (r % 2) * 15, -100 + r * 25, 30, 25);
  c.strokeStyle = '#1a2a4a'; c.lineWidth = 3;
  c.fillStyle = '#5c3a1a'; c.beginPath(); c.moveTo(-72, 0); c.lineTo(-72, -52); c.arc(-40, -52, 32, Math.PI, 0); c.lineTo(-8, 0); c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = 'rgba(0,0,0,0.35)'; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(-72 + i * 16, 0); c.lineTo(-72 + i * 16, -78); c.stroke(); }
  // Fahnen
  c.strokeStyle = '#1a2a4a';
  flag(c, -122, -118, '#40c057', t, 40); flag(c, 40, -118, '#ffd43b', t + 1, 40);
  // Kuppel der Panzerhalle über der Mauer
  const dg = c.createRadialGradient(-50, -150, 4, -40, -120, 60); dg.addColorStop(0, '#b2f2bb'); dg.addColorStop(1, '#2b8a3e');
  c.fillStyle = dg; c.beginPath(); c.ellipse(-40, -118, 52, 44, 0, Math.PI, 0); c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = '#1b5e20'; c.lineWidth = 2; for (let i = -1; i <= 1; i++) { c.beginPath(); c.ellipse(-40 + i * 18, -118, 9, 44, 0, Math.PI, 0); c.stroke(); }
  c.restore();
}
// Brunnen mit Schildkröten-Statue in der Mitte
function hubFountain(c, x, y, t) {
  c.save(); c.translate(x, y);
  c.fillStyle = 'rgba(0,0,0,0.15)'; c.beginPath(); c.ellipse(0, 8, 130, 34, 0, 0, TAU); c.fill();
  c.strokeStyle = '#343a40'; c.lineWidth = 3;
  c.fillStyle = '#ced4da'; c.beginPath(); c.ellipse(0, 0, 120, 32, 0, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = '#adb5bd'; c.beginPath(); c.rect(-120, -16, 240, 16); c.fill();
  c.beginPath(); c.ellipse(0, -16, 120, 32, 0, 0, TAU); c.fillStyle = '#dee2e6'; c.fill(); c.stroke();
  const wg = c.createLinearGradient(0, -40, 0, 0); wg.addColorStop(0, '#74c0fc'); wg.addColorStop(1, '#1c7ed6');
  c.fillStyle = wg; c.beginPath(); c.ellipse(0, -16, 104, 24, 0, 0, TAU); c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 2;
  for (let i = 0; i < 3; i++) { const k = ((t * 0.5 + i / 3) % 1); c.globalAlpha = 1 - k; c.beginPath(); c.ellipse(0, -16, 30 + k * 70, 7 + k * 16, 0, 0, TAU); c.stroke(); }
  c.globalAlpha = 1;
  // Sockel
  c.strokeStyle = '#343a40'; c.lineWidth = 3;
  c.fillStyle = '#adb5bd'; roundRect(c, -34, -96, 68, 80, 8); c.fill(); c.stroke();
  c.fillStyle = '#ced4da'; roundRect(c, -44, -108, 88, 16, 6); c.fill(); c.stroke();
  // Steinerne Schildkröte
  c.save(); c.translate(0, -150 + Math.sin(t) * 0);
  const stone = '#c5ccd3', dark = '#5c636a';
  c.fillStyle = stone; c.strokeStyle = dark; c.lineWidth = 3;
  for (const [fx, fy, r] of [[-46, 20, -0.5], [46, 20, 0.5], [-38, -18, -0.9], [38, -18, 0.9]]) { c.save(); c.translate(fx, fy); c.rotate(r); c.beginPath(); c.ellipse(0, 0, 22, 11, 0, 0, TAU); c.fill(); c.stroke(); c.restore(); }
  c.beginPath(); c.arc(0, -46, 22, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = dark; c.beginPath(); c.arc(-8, -50, 3, 0, TAU); c.arc(8, -50, 3, 0, TAU); c.fill();
  c.strokeStyle = dark; c.beginPath(); c.arc(0, -42, 8, 0.2, Math.PI - 0.2); c.stroke();
  const sg = c.createRadialGradient(-14, -8, 4, 0, 6, 56); sg.addColorStop(0, '#f1f3f5'); sg.addColorStop(1, '#868e96');
  c.fillStyle = sg; c.beginPath(); c.ellipse(0, 6, 50, 40, 0, Math.PI, 0); c.quadraticCurveTo(50, 30, 0, 32); c.quadraticCurveTo(-50, 30, -50, 6); c.fill(); c.stroke();
  c.strokeStyle = 'rgba(70,75,80,0.7)'; c.lineWidth = 2.5;
  c.beginPath(); c.moveTo(-14, -28); c.lineTo(14, -28); c.lineTo(22, -6); c.lineTo(0, 8); c.lineTo(-22, -6); c.closePath(); c.stroke();
  for (const [a, b, cc, d] of [[-22, -6, -46, -2], [22, -6, 46, -2], [0, 8, 0, 30], [-14, -28, -30, -22], [14, -28, 30, -22]]) { c.beginPath(); c.moveTo(a, b); c.lineTo(cc, d); c.stroke(); }
  // Moos und Glanz
  c.fillStyle = 'rgba(105,219,124,0.6)'; c.beginPath(); c.ellipse(-30, 22, 10, 4, 0.3, 0, TAU); c.ellipse(26, -26, 8, 3, -0.4, 0, TAU); c.fill();
  c.restore();
  // Wasserstrahlen aus dem Maul
  for (let i = 0; i < 14; i++) {
    const k = (t * 0.9 + i / 14) % 1, side = i % 2 ? 1 : -1;
    const px = side * k * 80, py = -190 + k * 30 - Math.sin(k * Math.PI) * 50 + k * k * 120;
    c.fillStyle = `rgba(208,235,255,${0.95 - k * 0.5})`; c.beginPath(); c.arc(px, py + 0, 4 - k * 1.5, 0, TAU); c.fill();
  }
  c.restore();
}
// Schatzkiste (öffnet die Tagesaufgabe)
function hubChest(c, x, y, t, hot, glow) {
  c.save(); c.translate(x, y); if (hot) c.scale(1.08, 1.08);
  if (glow) { c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(0, -30, 4, 0, -30, 90); g.addColorStop(0, `rgba(255,220,80,${0.5 + Math.sin(t * 4) * 0.2})`); g.addColorStop(1, 'rgba(255,220,80,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, -30, 90, 0, TAU); c.fill(); c.restore(); }
  c.fillStyle = 'rgba(0,0,0,0.2)'; c.beginPath(); c.ellipse(0, 4, 56, 12, 0, 0, TAU); c.fill();
  c.strokeStyle = '#3d2410'; c.lineWidth = 3;
  const body = c.createLinearGradient(0, -50, 0, 0); body.addColorStop(0, '#c97f2a'); body.addColorStop(1, '#8a4f14');
  c.fillStyle = body; roundRect(c, -48, -46, 96, 46, 6); c.fill(); c.stroke();
  const lid = glow ? Math.max(0, Math.sin(t * 2)) * 6 : 0;
  c.fillStyle = '#d9892f'; c.beginPath(); c.moveTo(-50, -46); c.quadraticCurveTo(0, -82 - lid, 50, -46); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#ffd43b'; c.fillRect(-52, -50, 104, 8); c.strokeRect(-52, -50, 104, 8);
  for (const bx of [-30, 26]) { c.fillRect(bx, -80, 6, 80); c.strokeRect(bx, -80, 6, 80); }
  c.fillStyle = '#ffd43b'; roundRect(c, -9, -40, 18, 20, 4); c.fill(); c.stroke();
  c.fillStyle = '#3d2410'; c.beginPath(); c.arc(0, -32, 3, 0, TAU); c.fill();
  if (glow) for (let i = 0; i < 3; i++) { const q = t * 2 + i * 2.1; drawStar(c, Math.cos(q) * 40, -70 + Math.sin(q * 1.3) * 14, 5, '#fff3bf', q, 5, 0.45); }
  c.restore();
}

const Hub = {
  view: { s: 1, ox: 0, oy: 0, dpr: 1 }, hover: null, last: 0,
  walkers: [
    { k: 'dart', x: 470, y: 560, v: 34, tiers: [2, 0, 0], seed: 1 },
    { k: 'boomer', x: 820, y: 590, v: -26, tiers: [0, 3, 0], seed: 2 },
    { k: 'wizard', x: 640, y: 610, v: 18, tiers: [0, 0, 2], seed: 3 },
  ],
  spots() {
    return [
      { id: 'acad', x: 280, y: 470, w: 260, h: 240, tip: 'Akademie', go: () => Academy.open() },
      { id: 'city', x: 1000, y: 470, w: 300, h: 320, tip: 'Schildi-Stadt', go: () => City.open() },
      { id: 'chest', x: 440, y: 575, w: 120, h: 100, tip: 'Tägliche Herausforderung', go: () => UI.openDaily() },
      { id: 'statue', x: 640, y: 450, w: 260, h: 260, tip: 'Spielen', go: () => UI.showMaps() },
    ];
  },
  fit() {
    const cv = $('title-bg'), w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    const portrait = h > w;
    const s = Math.max(w / HW, (h / HH) * (portrait ? 0.62 : 1));
    this.view = { s, ox: (w - HW * s) / 2, oy: h - HH * s - (portrait ? h * 0.12 : 0), dpr, w, h };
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
    // Knöpfe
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
    // Symbole
    $('hub-avatar').appendChild(towerIcon('dart', 64, [2, 2, 0]));
    $('hub-ic-acad').appendChild(towerIcon('wizard', 84, [0, 3, 0]));
    const ci = document.createElement('canvas'); ci.width = 168; ci.height = 168;
    const cx = ci.getContext('2d'); cx.scale(2, 2);
    cx.translate(42 - P(0, 0)[0], 62 - P(0, 0)[1]); cx.scale(1, 1);
    cx.save(); cx.translate(P(0, 0)[0], P(0, 0)[1]); cx.scale(0.78, 0.78); cx.translate(-P(0, 0)[0], -P(0, 0)[1]);
    drawPlotBuilding(cx, 'hall', 3, 0, 0, 0); cx.restore();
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
    // Himmel über die ganze Fläche
    const sky = c.createLinearGradient(0, 0, 0, V.h); sky.addColorStop(0, '#5fd0ff'); sky.addColorStop(0.55, '#bdf0ff'); sky.addColorStop(1, '#2bb3e8');
    c.fillStyle = sky; c.fillRect(0, 0, V.w, V.h);
    c.setTransform(V.s * V.dpr, 0, 0, V.s * V.dpr, V.ox * V.dpr, V.oy * V.dpr);
    this.draw(c, t, dt);
  },
  draw(c, t, dt) {
    const L = -900, R = HW + 900;
    // Wolken
    c.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 6; i++) { const x = ((i * 300 + t * 10) % (HW + 600)) - 300, y = 60 + (i % 3) * 40; c.beginPath(); c.arc(x, y, 26, 0, TAU); c.arc(x + 30, y - 12, 32, 0, TAU); c.arc(x + 64, y, 24, 0, TAU); c.fill(); }
    // Ferne Schildkröten-Insel
    c.fillStyle = '#7cc7a0';
    c.beginPath(); c.ellipse(640, 300, 260, 120, 0, Math.PI, 0); c.fill();
    c.fillStyle = '#5fb38a'; c.beginPath(); c.arc(640, 210, 70, 0, TAU); c.fill();
    c.fillStyle = 'rgba(40,90,70,0.5)'; c.beginPath(); c.arc(616, 200, 9, 0, TAU); c.arc(664, 200, 9, 0, TAU); c.fill();
    // Dschungel-Hügel
    const hills = [['#56c271', 330, 0.9], ['#3fae5c', 370, 1.2], ['#2f9e44', 410, 1.6]];
    for (const [col, base, f] of hills) {
      c.fillStyle = col; c.beginPath(); c.moveTo(L, HH);
      for (let x = L; x <= R; x += 40) c.lineTo(x, base - 30 - Math.sin(x * 0.008 * f + f) * 28 - Math.sin(x * 0.021 + f * 3) * 12);
      c.lineTo(R, HH); c.closePath(); c.fill();
    }
    for (let i = 0; i < 12; i++) hubPalm(c, -220 + i * 150 + (i % 2) * 40, 400 + (i % 3) * 8, 0.55, t, i % 2 ? 1 : -1);
    // Meer vorne
    const sea = c.createLinearGradient(0, 560, 0, HH); sea.addColorStop(0, '#3bc9db'); sea.addColorStop(1, '#1098ad');
    c.fillStyle = sea; c.fillRect(L, 600, R - L, 400);
    // Insel
    c.fillStyle = '#ffe3a3'; c.strokeStyle = '#d9a441'; c.lineWidth = 4;
    c.beginPath(); c.ellipse(640, 560, 760, 170, 0, 0, TAU); c.fill(); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 5;
    c.beginPath(); c.ellipse(640, 566 + Math.sin(t * 1.5) * 3, 775, 176, 0, 0.15, Math.PI - 0.15); c.stroke();
    const grass = c.createLinearGradient(0, 400, 0, 640); grass.addColorStop(0, '#94d82d'); grass.addColorStop(1, '#69c13d');
    c.fillStyle = grass; c.strokeStyle = '#4c9a2a'; c.lineWidth = 4;
    c.beginPath(); c.ellipse(640, 530, 700, 150, 0, 0, TAU); c.fill(); c.stroke();
    // Steinplatz
    c.fillStyle = '#dee2e6'; c.strokeStyle = '#868e96'; c.lineWidth = 3;
    c.beginPath(); c.ellipse(640, 520, 320, 92, 0, 0, TAU); c.fill(); c.stroke();
    c.strokeStyle = 'rgba(134,142,150,0.5)'; c.lineWidth = 2;
    for (let r = 1; r < 4; r++) { c.beginPath(); c.ellipse(640, 520, 320 * r / 4, 92 * r / 4, 0, 0, TAU); c.stroke(); }
    for (let i = 0; i < 16; i++) { const a = i * TAU / 16; c.beginPath(); c.moveTo(640 + Math.cos(a) * 80, 520 + Math.sin(a) * 23); c.lineTo(640 + Math.cos(a) * 320, 520 + Math.sin(a) * 92); c.stroke(); }
    // Zaun hinten
    c.fillStyle = '#a8692e'; c.strokeStyle = '#5c3a1a'; c.lineWidth = 2;
    for (let i = 0; i < 26; i++) { const a = Math.PI + 0.12 + i * (Math.PI - 0.24) / 25, x = 640 + Math.cos(a) * 640, y = 520 + Math.sin(a) * 130; roundRect(c, x - 6, y - 34, 12, 36, 4); c.fill(); c.stroke(); }
    // Deko hinten
    hubBush(c, 120, 440, 1.2); hubBush(c, 1160, 440, 1.3, '#40c057'); hubBush(c, 520, 420, 0.8, '#82c91e'); hubBush(c, 780, 420, 0.9);
    hubRock(c, 180, 640, 1.2); hubRock(c, 1100, 650, 1); hubRock(c, 900, 410, 0.7);
    for (let i = 0; i < 14; i++) hubFlower(c, 120 + i * 80 + (i % 3) * 12, 610 + (i % 2) * 22, ['#ff6b6b', '#f783ac', '#fcc419', '#ffffff'][i % 4], t);
    // Hauptgebäude
    const items = [
      { y: 470, f: () => hubHut(c, 280, 470, t, this.hover === 'acad') },
      { y: 470, f: () => hubGate(c, 1000, 470, t, this.hover === 'city') },
      { y: 470, f: () => hubFountain(c, 640, 470, t) },
      { y: 575, f: () => hubChest(c, 440, 575, t, this.hover === 'chest', !Profile.d.daily[todayKey()]) },
    ];
    for (const w of this.walkers) {
      w.x += w.v * dt; if (w.x > 900) w.v = -Math.abs(w.v); if (w.x < 420) w.v = Math.abs(w.v);
      items.push({ y: w.y, f: () => { c.save(); c.translate(w.x, w.y + Math.abs(Math.sin(t * 7 + w.seed)) * -3); c.scale(1.5, 1.5); drawTurtle(c, 0, 0, w.v > 0 ? 0.2 : Math.PI - 0.2, w.k, w.tiers, t, { noPips: true, seed: w.seed }); c.restore(); } });
    }
    items.push({ y: 700, f: () => { hubPalm(c, 60, 640, 1.1, t, 1); hubPalm(c, 1220, 650, 1.15, t, -1); } });
    items.sort((a, b) => a.y - b.y);
    for (const it of items) it.f();
    // Quallen im Wasser
    for (let i = 0; i < 3; i++) {
      const x = [120, 640, 1170][i] + Math.sin(t * 0.6 + i) * 30, y = 705 + Math.sin(t * 1.3 + i * 2) * 5;
      c.save(); c.translate(x, y); c.scale(1.2, 1.2); drawJelly(c, { t: ['red', 'blue', 'pink'][i], x: 0, y: 0, seed: i * 2, hp: 1, frozen: 0, slowT: 0 }, t); c.restore();
    }
  },
};
Hub.init();
