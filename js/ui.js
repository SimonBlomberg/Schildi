'use strict';
// ================= Oberfläche & Hauptschleife =================
const $ = id => document.getElementById(id);
const canvas = $('game-canvas');
const ctx = canvas.getContext('2d');
let VIEW = { scale: 1, dpr: 1 };
let bgCanvas = null;

function towerIcon(key, size = 56, tiers = [0, 0, 0]) {
  const c = document.createElement('canvas'); c.width = size * 2; c.height = size * 2;
  const cx = c.getContext('2d'); cx.scale(2 * size / 56, 2 * size / 56);
  if (TOWERS[key].air) drawPad(cx, 28, 30, key);
  drawTurtle(cx, 28, 28, -Math.PI / 2, key, tiers, 0, { noPips: true, scale: TOWERS[key].air ? 0.8 : 1, noShadow: !!TOWERS[key].air });
  return c;
}

const UI = {
  shopButtons: {},
  infoTower: null,
  sig: '',
  tab: 0,
  abilitySig: '',
  mode: 'standard',
  mapCat: 0,

  init() {
    this.buildMenu();
    this.buildTabs();
    this.buildShop();
    $('btn-play').onclick = () => { Sound.init(); this.playPressed(); };
    $('btn-pause').onclick = () => { G.paused = !G.paused; this.refresh(); };
    $('chk-auto').onchange = e => { G.auto = e.target.checked; if (G.auto && !G.roundActive && !G.over) G.autoTimer = 0.3; };
    $('btn-menu').onclick = () => this.showMaps();
    $('btn-sound').onclick = () => { Sound.on = !Sound.on; $('btn-sound').textContent = Sound.on ? '🔊' : '🔈'; };
    $('btn-end-retry').onclick = () => { this.hideEnd(); newGame(G.mapIdx, G.diffKey, this.lastOpts || {}); };
    $('btn-end-menu').onclick = () => { this.hideEnd(); this.showMaps(); };
    $('btn-end-free').onclick = () => { G.freeplay = true; G.over = false; G.won = false; this.hideEnd(); this.refresh(); };
    $('diff-close').onclick = () => $('diff-modal').classList.add('hidden');
    $('t-help').onclick = () => $('help-modal').classList.remove('hidden');
    $('t-play').onclick = () => { Sound.init(); this.showMaps(); };
    $('t-build').onclick = () => this.showBuildings();
    $('bld-close').onclick = () => { $('bld-modal').classList.add('hidden'); this.buildProfile(); };
    $('maps-back').onclick = () => this.showTitle();
    $('help-close').onclick = () => $('help-modal').classList.add('hidden');
    $('t-ach').onclick = () => this.showAchievements();
    $('ach-close').onclick = () => $('ach-modal').classList.add('hidden');

    canvas.addEventListener('pointermove', e => {
      if (!G) return;
      if (e.pointerType === 'mouse' || e.buttons) Object.assign(G.mouse, this.toGame(e), { in: true });
    });
    canvas.addEventListener('pointerleave', e => { if (G && e.pointerType === 'mouse') G.mouse.in = false; });
    canvas.addEventListener('pointerdown', e => {
      Sound.init();
      this.touch = e.pointerType !== 'mouse';
      if (!this.touch) return this.onCanvasClick(e);
      e.preventDefault();
      this.onTouch(e);
    });
    $('tb-ok').onclick = () => { if (G && G.mouse.in) this.actAt(G.mouse.x, G.mouse.y, false); };
    $('tb-cancel').onclick = () => this.cancelAction();
    $('sel-close').onclick = () => this.cancelAction();
    canvas.addEventListener('contextmenu', e => { e.preventDefault(); if (G) { G.placing = null; G.aiming = null; G.placingPower = null; G.selected = null; this.showTowerInfo(null); } });
    window.addEventListener('keydown', e => this.onKey(e));
    window.addEventListener('resize', () => this.resize());
    this.startTitleAnim();
  },

  toGame(e) { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; },

  // ----- Menü -----
  buildProfile() {
    const P = Profile.d, r = Profile.rank(), lo = r > 1 ? Profile.need(r - 1) : 0, hi = Profile.need(r);
    const pct = Math.round((P.xp - lo) / (hi - lo) * 100);
    const done = ACHIEVEMENTS.filter(a => P.ach[a.id]).length;
    $('profile-bar').innerHTML = `<div class="rank"><div class="rank-badge">${r}</div><div><b>Rang ${r}</b><div class="xpbar"><span style="width:${pct}%"></span></div><small>${P.xp - lo} / ${hi - lo} EP</small></div></div>
      <div class="pstat">★ <b>${P.stars}</b> Seesterne</div><div class="pstat">🏆 <b>${done}</b> / ${ACHIEVEMENTS.length} Erfolge</div>`;
  },
  buildDaily() {
    const dc = dailyChallenge(), done = Profile.d.daily[dc.key], m = MAPS[dc.mapIdx];
    const icons = dc.allowed.map(k => `<span class="mini" title="${TOWERS[k].name}"></span>`).join('');
    $('daily-box').innerHTML = `<div class="daily-head"><span class="daily-tag">Tägliche Herausforderung</span><span class="daily-date">${dc.key.split('-').reverse().join('.')}</span></div>
      <div class="daily-body"><div><b>${m.name}</b> · ${MODES[dc.mode].name} · ${dc.rounds} Runden · ${dc.money} Perlen Start</div>
      <div class="daily-towers">Erlaubt: ${icons}</div></div>
      <button class="btn ${done ? 'blue' : ''}" id="daily-start">${done ? 'Geschafft ✓ Nochmal' : 'Spielen (+30 ★)'}</button>`;
    const minis = $('daily-box').querySelectorAll('.mini');
    dc.allowed.forEach((k, i) => minis[i].appendChild(towerIcon(k, 30)));
    $('daily-start').onclick = () => { Sound.init(); this.startGame(dc.mapIdx, dc.diff, { mode: dc.mode, daily: dc }); };
  },
  showAchievements() {
    const P = Profile.d;
    $('ach-list').innerHTML = ACHIEVEMENTS.map(a => {
      const got = P.ach[a.id], prog = a.stat && !got ? ` <small>(${Math.min(P.stats[a.stat] || 0, a.goal).toLocaleString('de-DE')} / ${a.goal.toLocaleString('de-DE')})</small>` : '';
      return `<div class="ach ${got ? 'got' : ''}"><span class="ach-icon">${got ? '🏆' : '🔒'}</span><div><b>${a.name}</b><div>${a.desc}${prog}</div></div></div>`;
    }).join('');
    $('ach-modal').classList.remove('hidden');
  },
  buildMenu() { this.buildProfile(); this.buildDaily(); this.buildMaps(); },
  buildMaps() {
    const r = Profile.rank();
    $('maps-profile').textContent = `Rang ${r} · ★ ${Profile.d.stars}`;
    const tabs = $('map-tabs'); tabs.innerHTML = '';
    const tabCol = { 'Anfänger': '#2f9e44', 'Mittel': '#f08c00', 'Schwer': '#e03131', 'Experte': '#5f3dc4' };
    MAP_CATS.forEach((c, i) => {
      const b = document.createElement('button'); b.className = 'map-tab' + (i === this.mapCat ? ' on' : ''); b.style.background = tabCol[c];
      b.innerHTML = c + (r < MAP_RANK[c] ? `<small>🔒 ab Rang ${MAP_RANK[c]}</small>` : `<small>${MAPS.filter(m => m.diff === c).length} Karten</small>`);
      b.onclick = () => { this.mapCat = i; this.buildMaps(); };
      tabs.appendChild(b);
    });
    const grid = $('map-grid'); grid.innerHTML = '';
    const medals = loadMedals();
    MAPS.forEach((m, i) => {
      if (m.diff !== MAP_CATS[this.mapCat]) return;
      const open = mapUnlocked(m);
      const card = document.createElement('button'); card.className = 'map-card' + (open ? '' : ' locked');
      const c = document.createElement('canvas'); c.width = 300; c.height = 195;
      renderMapBackground(c.getContext('2d'), m, m.paths.map(p => makePath(p, m.smooth)), 0.3);
      const md = medals[m.id] || {};
      const medalHtml = ['easy', 'medium', 'hard'].map(k => `<span class="medal ${md[k] ? 'won ' + k : ''}" title="${DIFFICULTIES[k].name}">●</span>`).join('');
      const modeHtml = Object.keys(MODES).filter(k => k !== 'standard').map(k => `<span class="mm ${md['m_' + k] ? 'won' : ''}" title="${MODES[k].name}"></span>`).join('');
      card.innerHTML = `<div class="map-name">${m.name}</div><div class="map-meta"><span class="badge b-${m.diff}">${m.diff}</span>${m.water && m.water.length ? '<span class="water-tag">Wasser</span>' : ''}<span class="medals">${medalHtml}</span></div><div class="mode-medals" title="Medaillen der Spielmodi">${modeHtml}</div>`
        + (open ? '' : `<div class="lock"><b>🔒</b>Ab Rang ${MAP_RANK[m.diff]}</div>`);
      card.prepend(c);
      if (open) card.onclick = () => this.pickDifficulty(i);
      grid.appendChild(card);
    });
  },
  showBuildings() {
    const list = $('bld-list'); list.innerHTML = '';
    for (const k of Object.keys(BUILDINGS)) {
      const B = BUILDINGS[k], lv = bld(k), c = B.cost[lv];
      const el = document.createElement('div'); el.className = 'bld';
      el.innerHTML = `<div class="bld-icon">${B.icon}</div><div class="bld-body"><b>${B.name}</b><div class="bld-pips">${B.cost.map((_, i) => `<span class="${i < lv ? 'on' : ''}"></span>`).join('')}</div><div>Pro Stufe: ${B.per}</div></div>`;
      const btn = document.createElement('button'); btn.className = 'btn small';
      if (c === undefined) { btn.textContent = 'Maximal'; btn.disabled = true; }
      else { btn.textContent = `★ ${c}`; btn.disabled = Profile.d.stars < c; btn.onclick = () => { if (buyBuilding(k)) { Sound.upgrade && Sound.upgrade(); this.showBuildings(); } }; }
      el.appendChild(btn); list.appendChild(el);
    }
    $('bld-modal').querySelector('p').textContent = `Dauerhafte Boni für alle Spiele. Bezahlt wird mit Seesternen. Du hast ★ ${Profile.d.stars}.`;
    $('bld-modal').classList.remove('hidden');
  },
  showTitle() {
    $('menu').classList.add('hidden'); $('game').classList.add('hidden'); $('title').classList.remove('hidden');
    this.buildProfile(); this.buildDaily();
  },
  showMaps() {
    if (G) { G.paused = true; Profile.addXp(G.sessionXp || 0); G.sessionXp = 0; Profile.save(); }
    this.hideEnd(); this.buildMaps();
    $('game').classList.add('hidden'); $('title').classList.add('hidden'); $('menu').classList.remove('hidden');
  },
  showMenu() { this.showMaps(); },
  startTitleAnim() {
    const c = $('title-bg'), x = c.getContext('2d');
    const jellies = [], kinds = ['red', 'blue', 'green', 'yellow', 'pink', 'rainbow', 'white', 'zebra'];
    for (let i = 0; i < 14; i++) jellies.push({ t: kinds[i % kinds.length], fx: Math.random(), y: Math.random(), v: 0.02 + Math.random() * 0.03, seed: Math.random() * 10, s: 1.4 + Math.random() * 1.2 });
    const turtles = ['dart', 'boomer', 'wizard', 'super'].map((k, i) => ({ k, y: 0.2 + i * 0.2, x: Math.random(), v: 0.03 + Math.random() * 0.02, tiers: [i % 3 === 0 ? 3 : 0, i % 3 === 1 ? 3 : 0, i % 3 === 2 ? 3 : 0] }));
    let last = performance.now();
    const frame = now => {
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      if (!$('title').classList.contains('hidden')) {
        const w = c.clientWidth, h = c.clientHeight, dpr = Math.min(2, devicePixelRatio || 1);
        if (c.width !== Math.round(w * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
        x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, h);
        const t = now / 1000;
        x.globalAlpha = 0.5;
        for (const j of jellies) {
          j.y -= j.v * dt; if (j.y < -0.1) { j.y = 1.1; j.fx = Math.random(); }
          x.save(); x.translate(j.fx * w + Math.sin(t + j.seed) * 20, j.y * h); x.scale(j.s, j.s);
          drawJelly(x, { t: j.t, x: 0, y: 0, seed: j.seed, hp: 1, frozen: 0, slowT: 0 }, t); x.restore();
        }
        x.globalAlpha = 0.85;
        for (const tu of turtles) {
          tu.x += tu.v * dt; if (tu.x > 1.15) tu.x = -0.15;
          x.save(); x.translate(tu.x * w, tu.y * h + Math.sin(t * 1.5 + tu.y * 9) * 12); x.scale(1.6, 1.6);
          drawTurtle(x, 0, 0, 0, tu.k, tu.tiers, t, { noPips: true, noShadow: true, seed: tu.y * 10 }); x.restore();
        }
        x.globalAlpha = 1;
      }
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  },
  pickDifficulty(i) {
    $('diff-title').textContent = MAPS[i].name;
    const mb = $('mode-buttons'); mb.innerHTML = '';
    for (const k of Object.keys(MODES)) {
      const open = modeUnlocked(MAPS[i], k);
      if (!open && this.mode === k) this.mode = 'standard';
      const b = document.createElement('button'); b.className = 'mode' + (k === this.mode ? ' on' : '') + (open ? '' : ' locked'); b.textContent = (open ? '' : '🔒 ') + MODES[k].name; b.title = MODES[k].desc;
      b.onclick = () => {
        if (!open) { $('mode-desc').textContent = 'Gewinne diese Karte einmal, um die Spielmodi freizuschalten.'; return; } this.mode = k; [...mb.children].forEach(c => c.classList.toggle('on', c === b)); $('mode-desc').textContent = MODES[k].desc + (MODES[k].mult > 1 ? ` Belohnung ×${MODES[k].mult} ★` : ''); };
      mb.appendChild(b);
    }
    if (!modeUnlocked(MAPS[i], 'apoc')) this.mode = 'standard';
    $('mode-desc').textContent = MODES[this.mode].desc;
    [...mb.children].forEach((c, j) => c.classList.toggle('on', Object.keys(MODES)[j] === this.mode));
    const box = $('diff-buttons'); box.innerHTML = '';
    for (const k of Object.keys(DIFFICULTIES)) {
      const d = DIFFICULTIES[k];
      const b = document.createElement('button'); b.className = 'btn diff-' + k;
      b.innerHTML = `<b>${d.name}</b><small>${d.rounds} Runden · ${d.lives} ❤</small>`;
      b.onclick = () => { Sound.init(); $('diff-modal').classList.add('hidden'); this.startGame(i, k, { mode: this.mode }); };
      box.appendChild(b);
    }
    $('diff-modal').classList.remove('hidden');
  },
  startGame(i, k, opts = {}) { $('menu').classList.add('hidden'); $('title').classList.add('hidden'); $('game').classList.remove('hidden'); this.lastOpts = opts; newGame(i, k, opts); },
  showMenu() {
    if (G) { G.paused = true; Profile.addXp(G.sessionXp || 0); G.sessionXp = 0; Profile.save(); }
    this.hideEnd(); this.buildMenu();
    $('game').classList.add('hidden'); $('menu').classList.remove('hidden');
  },
  onNewGame() {
    $('chk-auto').checked = false;
    G.selected = null; G.placing = null;
    this.abilitySig = null;
    this.hideEnd();
    this.resize();
    this.showTowerInfo(null);
    G.placingPower = null;
    $('map-label').textContent = G.daily ? `${G.map.name} · Tagesaufgabe` : `${G.map.name} · ${G.diff.name}` + (G.mode !== 'standard' ? ` · ${MODES[G.mode].name}` : '');
    this.buildShop();
    this.refresh();
  },

  // ----- Shop -----
  buildTabs() {
    const box = $('tabs'); box.innerHTML = '';
    CATEGORIES.concat('Extras').forEach((name, i) => {
      const b = document.createElement('button'); b.className = 'tab' + (i === this.tab ? ' on' : ''); b.textContent = name;
      b.onclick = () => { this.tab = i; [...box.children].forEach((c, j) => c.classList.toggle('on', j === i)); this.buildShop(); };
      box.appendChild(b);
    });
  },
  buildShop() {
    const shop = $('shop'); shop.innerHTML = '';
    this.shopButtons = {}; this.powerButtons = {};
    if (this.tab === CATEGORIES.length) {
      POWER_ORDER.forEach((k, i) => {
        const p = POWERS[k];
        const b = document.createElement('button'); b.className = 'shop-item power';
        b.appendChild(powerIcon(k));
        b.insertAdjacentHTML('beforeend', `<div class="shop-label"><span class="hk">${i + 1}</span>${p.short}</div><div class="shop-price star">★ ${p.stars}</div>`);
        b.onclick = () => { Sound.init(); this.selectPower(k); };
        b.onmouseenter = () => { if (G && !G.selected && !G.placing && !G.placingPower) this.showPowerInfo(k); };
        b.onmouseleave = () => { if (G && !G.selected && !G.placing && !G.placingPower) { this.sig = ''; this.showTowerInfo(null); } };
        shop.appendChild(b); this.powerButtons[k] = b;
      });
      if (G) this.refresh();
      return;
    }
    TOWER_ORDER.filter(k => TOWERS[k].cat === this.tab).forEach((k, i) => {
      const def = TOWERS[k];
      const b = document.createElement('button'); b.className = 'shop-item' + (towerAllowed(k) ? '' : ' locked');
      b.appendChild(towerIcon(k));
      const lab = document.createElement('div'); lab.className = 'shop-label'; lab.innerHTML = `<span class="hk">${i + 1}</span>${def.short}`;
      const pr = document.createElement('div'); pr.className = 'shop-price';
      b.appendChild(lab); b.appendChild(pr);
      if (!towerUnlocked(k) && !(G && G.daily)) b.insertAdjacentHTML('beforeend', `<div class="lockrank">🔒 Rang ${TOWER_RANK[k]}</div>`);
      b.onclick = () => { Sound.init(); this.selectShop(k); };
      b.onmouseenter = () => { if (G && !G.selected && !G.placing) this.showShopInfo(k); };
      b.onmouseleave = () => { if (G && !G.selected && !G.placing) { this.sig = ''; this.showTowerInfo(null); } };
      shop.appendChild(b);
      this.shopButtons[k] = { b, pr };
    });
    if (G) this.refresh();
  },
  selectPower(k) {
    if (!G || G.over || Profile.d.stars < POWERS[k].stars) return;
    G.placing = null; G.selected = null; G.aiming = null;
    if (POWERS[k].place === 'none') { usePower(k); this.refresh(); return; }
    G.placingPower = G.placingPower === k ? null : k;
    if (this.touch) G.mouse.in = false;
    if (G.placingPower) this.showPowerInfo(k); else this.showTowerInfo(null);
  },
  showPowerInfo(k) {
    const p = POWERS[k];
    $('info').innerHTML = `<div class="info-title">${p.name}</div><div class="info-desc">${p.desc}</div>
      <div class="info-desc dim">Kosten: <b>★ ${p.stars}</b> Seesterne (du hast ${Profile.d.stars}). ${p.place === 'path' ? 'Auf den Pfad legen.' : p.place === 'any' ? 'Irgendwo auf der Karte platzieren.' : 'Wirkt sofort.'}</div>
      <div class="info-desc dim">Seesterne verdienst du mit Siegen, Rangaufstiegen, Erfolgen und der täglichen Herausforderung.</div>`;
    this.infoTower = null;
  },
  selectShop(k) {
    if (!G || G.over) return;
    if (!towerAllowed(k) || G.money < towerPrice(k)) { G.placing = null; this.showShopInfo(k); return; }
    G.placing = G.placing === k ? null : k; G.selected = null; G.aiming = null;
    if (this.touch) G.mouse.in = false;
    if (G.placing) this.showShopInfo(k); else this.showTowerInfo(null);
  },
  showShopInfo(k) {
    const def = TOWERS[k];
    const hint = (def.water ? ' <b>Nur auf Wasser.</b>' : def.air ? ' Startet von einem Landeplatz.' : '') + (towerAllowed(k) ? '' : towerUnlocked(k) || (G && G.daily) ? ' <b>In diesem Spiel gesperrt.</b>' : ` <b>Wird mit Rang ${TOWER_RANK[k]} freigeschaltet.</b>`);
    $('info').innerHTML = `<div class="info-title">${def.name}</div><div class="info-desc">${def.desc}${hint}</div>
      <div class="info-desc dim">Preis: <b>${towerPrice(k)}</b> · ${G.placing ? (this.touch ? 'Tippe auf die Karte für die Vorschau, dann nochmal tippen oder ✓ zum Platzieren.' : 'Klicke auf die Karte, Shift+Klick für mehrere, Rechtsklick bricht ab.') : (this.touch ? 'Antippen zum Kaufen' : 'Klicken zum Kaufen')}</div>`;
    this.infoTower = null;
  },

  // ----- Turm-Info -----
  showTowerInfo(tw) {
    this.infoTower = tw;
    $('panel').classList.toggle('has-sel', !!tw);
    const box = $('info');
    if (!tw) { box.innerHTML = this.idleInfo(); return; }
    const def = TOWERS[tw.key];
    let ctrl = '';
    if (def.air === 'heli') ctrl += `<button class="btn small" id="ti-heli">Flug: ${HELI_NAMES[tw.heliMode]}</button>`;
    if (tw.key === 'mortar') ctrl += `<button class="btn small" id="ti-aim">${G.aiming === tw ? 'Klicke Ziel…' : 'Ziel setzen'}</button>`;
    if (!['farm', 'village', 'spikes', 'mortar'].includes(tw.key)) ctrl += `<button class="btn small" id="ti-target">Ziel: ${TARGET_NAMES[tw.target]}</button>`;
    let html = `<div class="info-title">${def.name}</div><div class="info-row"><span>Zerplatzt: <b id="ti-pops">${tw.pops}</b></span><span class="ctrl">${ctrl}</span></div><div class="paths">`;
    for (let p = 0; p < 3; p++) {
      const u = upgradeState(tw, p);
      const pips = [0, 1, 2, 3].map(i => `<span class="pip ${i < tw.tiers[p] ? 'on' : ''}"></span>`).join('');
      let body;
      if (u.state === 'max') body = `<div class="up-name">Maximal</div><div class="up-desc">${def.paths[p][3].n}</div>`;
      else if (u.state === 'locked') body = `<div class="up-name">Gesperrt</div><div class="up-desc">${u.why}</div>`;
      else body = `<div class="up-name">${u.up.n}</div><div class="up-desc">${u.up.d}</div><div class="up-cost">${u.cost}</div>`;
      html += `<button class="upgrade" id="ti-up${p}" style="--pc:${def.looks[p]}" ${u.state !== 'ok' ? 'disabled' : ''}><div class="pips">${pips}</div>${body}</button>`;
    }
    html += `</div><button class="btn sell" id="ti-sell">Verkaufen: ${sellValue(tw)}</button>`;
    box.innerHTML = html;
    for (let p = 0; p < 3; p++) { const b = $('ti-up' + p); if (b) b.onclick = () => buyUpgrade(tw, p); }
    const tb = $('ti-target');
    if (tb) tb.onclick = () => { const ms = targetModes(tw); tw.target = ms[(ms.indexOf(tw.target) + 1) % ms.length]; tb.textContent = 'Ziel: ' + TARGET_NAMES[tw.target]; };
    const hb = $('ti-heli');
    if (hb) hb.onclick = () => { tw.heliMode = HELI_MODES[(HELI_MODES.indexOf(tw.heliMode) + 1) % 3]; hb.textContent = 'Flug: ' + HELI_NAMES[tw.heliMode]; };
    const ab = $('ti-aim');
    if (ab) ab.onclick = () => { G.aiming = tw; if (this.touch) G.mouse.in = false; ab.textContent = this.touch ? 'Tippe Ziel…' : 'Klicke Ziel…'; };
    $('ti-sell').onclick = () => sellTower(tw);
  },
  idleInfo() {
    if (!G) return '';
    const next = G.round + 1;
    const icons = buildRound(next).map(g => `<span class="chip" style="--c:${ENEMIES[g.t].color}">${g.n}× ${ENEMIES[g.t].name}${g.camo ? ' 🌿' : ''}${g.regen ? ' ♥' : ''}</span>`).join('');
    return `<div class="info-title">Nächste Runde: ${next}</div><div class="chips">${icons}</div>
      <div class="info-desc dim">Wähle eine Schildkröte und platziere sie neben dem Pfad. Klicke eine Schildkröte an, um sie zu verbessern (Q / W / E).</div>`;
  },

  // ----- Fähigkeiten -----
  buildAbilities() {
    const list = G.towers.filter(t => t.stats.ability);
    const sig = list.map(t => t.id + t.stats.ability.name).join('|');
    if (sig === this.abilitySig) return;
    this.abilitySig = sig;
    const bar = $('abilities'); bar.innerHTML = '';
    for (const tw of list) {
      const b = document.createElement('button'); b.className = 'ability'; b.title = tw.stats.ability.name;
      b.appendChild(towerIcon(tw.key, 40, tw.tiers));
      const cd = document.createElement('div'); cd.className = 'cd'; b.appendChild(cd);
      const lab = document.createElement('div'); lab.className = 'ab-name'; lab.textContent = tw.stats.ability.name; b.appendChild(lab);
      b.onclick = () => useAbility(tw);
      b.dataset.id = tw.id;
      bar.appendChild(b);
    }
  },
  refreshAbilities() {
    this.buildAbilities();
    for (const b of $('abilities').children) {
      const tw = G.towers.find(t => t.id === +b.dataset.id); if (!tw) continue;
      const k = Math.max(0, tw.abCd) / tw.stats.ability.cd;
      b.querySelector('.cd').style.height = (k * 100) + '%';
      b.classList.toggle('ready', k <= 0);
    }
  },

  // ----- Laufende Aktualisierung -----
  refresh() {
    if (!G) return;
    $('lives').textContent = Math.max(0, Math.ceil(G.lives));
    $('money').textContent = Math.floor(G.money);
    $('stars').textContent = Profile.d.stars;
    for (const k in this.powerButtons) { const b = this.powerButtons[k]; b.classList.toggle('poor', Profile.d.stars < POWERS[k].stars); b.classList.toggle('active', G.placingPower === k); }
    $('round').textContent = `${Math.max(G.round, 1)}${G.freeplay ? '' : ' / ' + G.maxRound}`;
    for (const k in this.shopButtons) {
      const { b, pr } = this.shopButtons[k], c = towerPrice(k);
      pr.textContent = c;
      b.classList.toggle('poor', G.money < c || !towerAllowed(k));
      b.classList.toggle('active', G.placing === k);
    }
    const play = $('btn-play');
    if (!G.roundActive) { play.innerHTML = '▶ <span>Start</span>'; play.classList.remove('speed'); }
    else { play.innerHTML = (G.speed === 1 ? '▶▶' : '▶▶▶') + ` <span>${G.speed}×</span>`; play.classList.add('speed'); }
    $('btn-pause').textContent = G.paused ? '▶' : '⏸';
    $('btn-pause').classList.toggle('on', G.paused);
    $('pause-banner').classList.toggle('hidden', !G.paused);
    this.refreshAbilities();
    const tw = this.infoTower;
    if (tw) {
      const pops = $('ti-pops'); if (pops) pops.textContent = tw.pops;
      for (let p = 0; p < 3; p++) {
        const b = $('ti-up' + p); if (!b) continue;
        const u = upgradeState(tw, p);
        b.disabled = u.state !== 'ok' || G.money < u.cost;
        b.classList.toggle('poor', u.state === 'ok' && G.money < u.cost);
      }
    } else if (!G.placing && !G.selected && !G.placingPower) {
      const s = 'idle' + G.round;
      if (this.sig !== s) { this.sig = s; $('info').innerHTML = this.idleInfo(); }
    }
  },
  playPressed() {
    if (!G || G.over) return;
    if (G.paused) G.paused = false;
    else if (!G.roundActive) startRound();
    else G.speed = G.speed === 1 ? 3 : 1;
    this.refresh();
  },

  // ----- Eingabe -----
  onTouch(e) {
    if (!G) return;
    const p = this.toGame(e);
    if (G.placing || G.placingPower || G.aiming) {
      // Erstes Tippen: Vorschau. Nochmal an derselben Stelle tippen (oder ✓): ausführen.
      if (G.mouse.in && Math.hypot(G.mouse.x - p.x, G.mouse.y - p.y) < 28) this.actAt(G.mouse.x, G.mouse.y, false);
      else Object.assign(G.mouse, p, { in: true });
      return;
    }
    Object.assign(G.mouse, p, { in: true });
    this.actAt(p.x, p.y, false);
  },
  cancelAction() {
    if (!G) return;
    G.placing = null; G.aiming = null; G.placingPower = null; G.selected = null; this.sig = ''; this.showTowerInfo(null);
  },
  syncTouchBar() {
    const bar = $('touch-bar'), act = G && this.touch && (G.placing || G.placingPower || G.aiming);
    const sig = act ? (G.mouse.in ? 'ok' : 'wait') + (G.placing ? canPlace(G.placing, G.mouse.x, G.mouse.y) : G.placingPower ? canUsePower(G.placingPower, G.mouse.x, G.mouse.y) : true) : '';
    if (sig === this.tbSig) return;
    this.tbSig = sig;
    bar.classList.toggle('hidden', !act);
    if (!act) return;
    const ok = $('tb-ok'), can = G.mouse.in && sig.endsWith('true');
    ok.disabled = !can;
    ok.textContent = !G.mouse.in ? 'Tippe auf die Karte' : can ? (G.aiming ? '✓ Ziel setzen' : '✓ Hier platzieren') : 'Hier nicht möglich';
  },
  onCanvasClick(e) {
    if (!G || e.button !== 0) return;
    const p = this.toGame(e);
    this.actAt(p.x, p.y, e.shiftKey);
  },
  actAt(x, y, shift) {
    const p = { x, y }, e = { shiftKey: shift };
    if (G.aiming) { G.aiming.aim = { x: p.x, y: p.y }; const tw = G.aiming; G.aiming = null; this.showTowerInfo(tw); return; }
    if (G.placingPower) {
      const k = G.placingPower;
      if (usePower(k, p.x, p.y) && (!e.shiftKey || Profile.d.stars < POWERS[k].stars)) { G.placingPower = null; this.sig = ''; this.showTowerInfo(null); }
      return;
    }
    if (G.placing) {
      const tw = placeTower(G.placing, p.x, p.y);
      if (tw && (!e.shiftKey || G.money < towerPrice(G.placing))) { G.placing = null; G.selected = tw; this.showTowerInfo(tw); }
      return;
    }
    const hit = G.towers.find(t => Math.hypot(t.x - p.x, t.y - p.y) < t.r + 4) || G.towers.find(t => TOWERS[t.key].air && Math.hypot(t.ox - p.x, t.oy - p.y) < 24);
    G.selected = hit || null;
    this.sig = '';
    this.showTowerInfo(hit || null);
  },
  onKey(e) {
    if (!G || $('game').classList.contains('hidden')) return;
    const k = e.key.toLowerCase();
    if (e.key >= '1' && e.key <= '9' && this.tab === CATEGORIES.length) { const key = POWER_ORDER[+e.key - 1]; if (key) this.selectPower(key); }
    else if (e.key >= '1' && e.key <= '9') { const list = TOWER_ORDER.filter(t => TOWERS[t].cat === this.tab); const key = list[+e.key - 1]; if (key) this.selectShop(key); }
    else if (e.key === 'Escape') { G.placing = null; G.aiming = null; G.placingPower = null; G.selected = null; this.sig = ''; this.showTowerInfo(null); }
    else if (e.key === ' ') { e.preventDefault(); Sound.init(); this.playPressed(); }
    else if (k === 'p') { G.paused = !G.paused; }
    else if (G.selected && (k === 'q' || k === 'w' || k === 'e')) buyUpgrade(G.selected, 'qwe'.indexOf(k));
    else if (G.selected && (e.key === 'Backspace' || e.key === 'Delete')) sellTower(G.selected);
    else if (G.selected && e.key === 'Tab') { e.preventDefault(); const tw = G.selected; const ms = targetModes(tw); tw.target = ms[(ms.indexOf(tw.target) + 1) % ms.length]; this.showTowerInfo(tw); }
  },

  showEnd(won) {
    $('end-title').textContent = won ? 'Gewonnen!' : 'Verloren!';
    $('end-text').textContent = won
      ? `Du hast alle ${G.maxRound} Runden auf „${G.map.name}“ (${G.diff.name}) überstanden und eine Medaille verdient!`
      : `Die Quallen sind in Runde ${G.round} durchgebrochen.`;
    if (won && !G.daily) $('end-text').textContent += ` Medaille: ${G.mode === 'standard' ? G.diff.name : MODES[G.mode].name}.`;
    if (won && G.starsWon) $('end-text').textContent += ` Belohnung: +${G.starsWon} ★ Seesterne.`;
    if (!won) { Profile.addXp(G.sessionXp || 0); G.sessionXp = 0; Profile.save(); }
    $('btn-end-free').classList.toggle('hidden', !won);
    $('end-modal').className = 'overlay ' + (won ? 'won' : 'lost');
  },
  hideEnd() { $('end-modal').classList.add('hidden'); },

  resize() {
    if (!G) return;
    const stage = $('stage');
    const sw = stage.clientWidth, sh = stage.clientHeight;
    const scale = Math.max(0.3, Math.min(sw / W, sh / H));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.style.width = W * scale + 'px'; canvas.style.height = H * scale + 'px';
    canvas.width = Math.round(W * scale * dpr); canvas.height = Math.round(H * scale * dpr);
    VIEW = { scale, dpr };
    bgCanvas = document.createElement('canvas'); bgCanvas.width = canvas.width; bgCanvas.height = canvas.height;
    renderMapBackground(bgCanvas.getContext('2d'), G.map, G.paths, scale * dpr);
  },
};

// ---------- Zeichnen eines Frames ----------
function drawPile(pl) {
  const n = Math.min(6, Math.ceil(pl.count / 3));
  for (let i = 0; i < n; i++) {
    const q = pl.rot + i * 2.1, r = i ? 5 : 0;
    drawStar(ctx, pl.x + Math.cos(q) * r, pl.y + Math.sin(q) * r, 4.5, pl.type === 'magic' ? '#ffa94d' : '#ced4da', q, 6, 0.4);
  }
}
function drawFrame() {
  const S = VIEW.scale * VIEW.dpr;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (bgCanvas) ctx.drawImage(bgCanvas, 0, 0);
  ctx.setTransform(S, 0, 0, S, 0, 0);
  const t = G.time;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 3; i++) {
    const x = ((t * 12 + i * 380) % (W + 400)) - 200;
    const g = ctx.createLinearGradient(x, 0, x + 140, H);
    g.addColorStop(0, 'rgba(255,255,255,0.045)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + 90, 0); ctx.lineTo(x + 260, H); ctx.lineTo(x + 120, H); ctx.fill();
  }
  ctx.restore();
  for (const pl of G.piles) drawPile(pl);
  drawTraps(ctx, t);
  const sel = G.selected;
  if (sel && !sel.stats.global && sel.stats.range) {
    const plane = TOWERS[sel.key].air === 'plane';
    drawRange(plane ? sel.cx : sel.ox, plane ? sel.cy : sel.oy, plane ? 130 : sel.stats.range * (sel.stats.kind === 'village' ? 1 : (sel.mods.range || 1)), true);
  }
  if (sel && sel.key === 'mortar' && sel.aim && !sel.stats.autoAim) drawCross(sel.aim.x, sel.aim.y, sel.stats.blast + sel.stats.spread);
  for (const e of G.enemies) if (ENEMIES[e.t].ship) drawShip(ctx, e, t);
  for (const e of G.enemies) if (!ENEMIES[e.t].ship) drawJelly(ctx, e, t);
  const thrown = new Set();
  for (const p of G.projs) if (p.tower && (p.proj === 'boomer' || p.proj === 'glaive')) thrown.add(p.tower);
  // Bodentürme
  for (const tw of G.towers) {
    const air = TOWERS[tw.key].air;
    if (air) { drawPad(ctx, tw.x, tw.y, tw.key); continue; }
    drawTurtle(ctx, tw.x, tw.y, tw.ang, tw.key, tw.tiers, t, { kick: tw.kick, pop: tw.pop, seed: tw.id * 1.7, thrown: thrown.has(tw) });
    if (tw === sel) selRing(tw.x, tw.y, tw.r);
    if (tw.camo && !tw.stats.camo) { ctx.fillStyle = '#b197fc'; ctx.beginPath(); ctx.arc(tw.x + 15, tw.y - 15, 3.5, 0, TAU); ctx.fill(); }
    if (tw.boostT > 0) { ctx.strokeStyle = 'rgba(255,212,59,0.8)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(tw.x, tw.y, 26 + Math.sin(t * 10) * 2, 0, TAU); ctx.stroke(); }
  }
  for (const p of G.projs) drawProj(ctx, p, t);
  for (const sh of G.shells) {
    const k = sh.t / sh.max;
    ctx.strokeStyle = 'rgba(255,80,80,0.6)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sh.x, sh.y, 6 + k * 14, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#212529'; ctx.beginPath(); ctx.arc(sh.x, sh.y - k * 60, 5 + k * 3, 0, TAU); ctx.fill();
  }
  // Flugtürme
  for (const tw of G.towers) {
    if (!TOWERS[tw.key].air) continue;
    drawTurtle(ctx, tw.ox, tw.oy, tw.ang, tw.key, tw.tiers, t, { scale: 0.9, kick: tw.kick, pop: tw.pop, seed: tw.id * 1.7 });
    if (tw === sel) selRing(tw.ox, tw.oy, 24);
  }
  for (const f of G.fx) drawFx(ctx, f);
  ctx.strokeStyle = 'rgba(255,255,255,0.45)'; ctx.lineWidth = 1;
  for (const b of G.bubbles) { ctx.beginPath(); ctx.arc(b.x + Math.sin(t * 2 + b.w) * 4, b.y, b.r, 0, TAU); ctx.stroke(); }
  if (G.placing && G.mouse.in) {
    const k = G.placing, ok = canPlace(k, G.mouse.x, G.mouse.y), base = TOWERS[k].base;
    if (base.range && !base.global) drawRange(G.mouse.x, G.mouse.y, TOWERS[k].air === 'plane' ? 130 : base.range, ok);
    ctx.globalAlpha = 0.75;
    if (TOWERS[k].air) drawPad(ctx, G.mouse.x, G.mouse.y, k);
    drawTurtle(ctx, G.mouse.x, G.mouse.y, -Math.PI / 2, k, [0, 0, 0], t, { noPips: true, scale: TOWERS[k].air ? 0.8 : 1 });
    ctx.globalAlpha = 1;
    if (!ok) { ctx.strokeStyle = '#ff6b6b'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(G.mouse.x, G.mouse.y, 22, 0, TAU); ctx.stroke(); }
  }
  if (G.placingPower && G.mouse.in) {
    const k = G.placingPower, ok = canUsePower(k, G.mouse.x, G.mouse.y);
    if (k === 'puffer') drawRange(G.mouse.x, G.mouse.y, 110, ok);
    ctx.globalAlpha = 0.85; ctx.fillStyle = ok ? 'rgba(255,255,255,0.3)' : 'rgba(255,80,80,0.35)'; ctx.strokeStyle = ok ? '#fff' : '#ff6b6b'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(G.mouse.x, G.mouse.y, 20, 0, TAU); ctx.fill(); ctx.stroke(); ctx.globalAlpha = 1;
  }
  if (G.aiming && G.mouse.in) drawCross(G.mouse.x, G.mouse.y, G.aiming.stats.blast + G.aiming.stats.spread);
}
function selRing(x, y, r) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(x, y, r + 6, 0, TAU); ctx.stroke(); ctx.setLineDash([]); }
function drawCross(x, y, r) {
  ctx.strokeStyle = 'rgba(255,60,60,0.9)'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - r - 6, y); ctx.lineTo(x + r + 6, y); ctx.moveTo(x, y - r - 6); ctx.lineTo(x, y + r + 6); ctx.stroke();
}
function drawRange(x, y, r, ok) {
  ctx.fillStyle = ok ? 'rgba(255,255,255,0.18)' : 'rgba(255,80,80,0.25)';
  ctx.strokeStyle = ok ? 'rgba(255,255,255,0.7)' : 'rgba(255,80,80,0.8)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); ctx.stroke();
}

// ---------- Hauptschleife ----------
let lastT = performance.now(), acc = 0, uiTimer = 0;
const DT = 1 / 60;
function loop(now) {
  const real = Math.min(0.1, (now - lastT) / 1000); lastT = now;
  if (G && !$('game').classList.contains('hidden')) {
    if (!G.paused) {
      acc += real * G.speed;
      let n = 0;
      while (acc >= DT && n < 12) { step(DT); acc -= DT; n++; }
      if (n >= 12) acc = 0;
      for (const b of G.bubbles) { b.y -= b.v * real; if (b.y < -10) { b.y = H + 10; b.x = Math.random() * W; } }
    }
    drawFrame();
    UI.syncTouchBar();
    uiTimer -= real;
    if (uiTimer <= 0) { uiTimer = 0.1; UI.refresh(); }
  }
  requestAnimationFrame(loop);
}

UI.init();
requestAnimationFrame(loop);
