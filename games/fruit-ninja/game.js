(() => {
// 水果忍者：抛物线抛射 + 划屏刀光切割（线段-圆相交）+ 离屏精灵/半块飞散/果汁溅射，经典 & 街机双模式
const STR = window.GAME_STR || { zh: {} };
const T = (k, ...a) => AMG.tf(STR, k, ...a);
const W = 480, H = 620, GRAV = 720;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d', { alpha: false });
const $ = id => document.getElementById(id);
const dpr = Math.min(window.devicePixelRatio || 1, 2);
canvas.width = W * dpr; canvas.height = H * dpr;
ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",system-ui';

const FRUITS = [
  { e: '🍉', r: 36, c: '#ef4444' }, { e: '🍊', r: 27, c: '#fb923c' }, { e: '🍎', r: 26, c: '#dc2626' },
  { e: '🍋', r: 25, c: '#facc15' }, { e: '🍍', r: 31, c: '#fbbf24' }, { e: '🥝', r: 24, c: '#84cc16' },
  { e: '🍓', r: 22, c: '#e11d48' }, { e: '🍑', r: 26, c: '#fb7185' }, { e: '🥥', r: 28, c: '#f5f5f4' },
  { e: '🍐', r: 26, c: '#bef264' }
];
const BANANAS = { freeze: '#38bdf8', frenzy: '#f97316', double: '#a855f7' };

// 预渲染离屏精灵（整果 + 左右切面半块 + 光晕），彻底避免运行时旋转 Emoji、clip() 与 shadowBlur
function makeEmojiSprite(emoji, r, side, cutColor) {
  const pad = Math.ceil(r * 0.5), sz = Math.ceil((r + pad) * 2);
  const c = document.createElement('canvas');
  c.width = sz * dpr; c.height = sz * dpr;
  const g = c.getContext('2d');
  g.scale(dpr, dpr);
  g.translate(sz / 2, sz / 2);
  if (side) {
    g.beginPath();
    g.rect(-sz / 2, side < 0 ? -sz / 2 : 0, sz, sz / 2);
    g.clip();
  }
  g.font = Math.round(r * 2.05) + 'px ' + EMOJI_FONT;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(emoji, 0, r * 0.08);
  if (side) {
    g.strokeStyle = cutColor; g.lineWidth = 4; g.globalAlpha = 0.85;
    g.beginPath(); g.moveTo(-r * 0.85, 0); g.lineTo(r * 0.85, 0); g.stroke();
  }
  return { c, sz };
}
function makeGlowSprite(color, radius) {
  const sz = Math.ceil(radius * 2);
  const c = document.createElement('canvas');
  c.width = sz; c.height = sz;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(radius, radius, radius * 0.15, radius, radius, radius);
  gr.addColorStop(0, color);
  gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, sz, sz);
  return c;
}
const FRUIT_SPR = new Map();
const HALF_SPR = new Map();
for (const f of FRUITS) {
  FRUIT_SPR.set(f.e, makeEmojiSprite(f.e, f.r, 0, f.c));
  HALF_SPR.set(f.e + ':-1', makeEmojiSprite(f.e, f.r, -1, f.c));
  HALF_SPR.set(f.e + ':1', makeEmojiSprite(f.e, f.r, 1, f.c));
}
FRUIT_SPR.set('🍌', makeEmojiSprite('🍌', 26, 0, '#facc15'));
HALF_SPR.set('🍌:-1', makeEmojiSprite('🍌', 26, -1, '#facc15'));
HALF_SPR.set('🍌:1', makeEmojiSprite('🍌', 26, 1, '#facc15'));
FRUIT_SPR.set('💣', makeEmojiSprite('💣', 25, 0, '#ef4444'));
const GLOW_SPR = {
  bomb: makeGlowSprite('rgba(239,68,68,0.8)', 48),
  freeze: makeGlowSprite('rgba(56,189,248,0.75)', 48),
  frenzy: makeGlowSprite('rgba(249,115,22,0.75)', 48),
  double: makeGlowSprite('rgba(168,85,247,0.75)', 48)
};

const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
};
const bestCache = { classic: +(LS.get('fn-best-classic', 0)), arcade: +(LS.get('fn-best-arcade', 0)) };
const store = {
  best(m) { return bestCache[m] || 0; },
  setBest(m, v) { bestCache[m] = v; LS.set('fn-best-' + m, v); },
  get muted() { return LS.get('fn-muted', '') === '1'; },
  set muted(v) { LS.set('fn-muted', v ? '1' : '0'); }
};
let actx = null, muted = store.muted, noise = null, activeVoices = 0;
function ac() {
  if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
  if (actx.state === 'suspended') actx.resume();
  return actx;
}
function tone(f, dur, type, vol, f2) {
  if (muted || activeVoices > 20) return;
  try {
    const a = ac(), o = a.createOscillator(), g = a.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f, a.currentTime);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, a.currentTime + dur);
    g.gain.setValueAtTime(vol || .07, a.currentTime);
    g.gain.exponentialRampToValueAtTime(.001, a.currentTime + dur);
    o.connect(g); g.connect(a.destination);
    activeVoices++;
    o.onended = () => { activeVoices = Math.max(0, activeVoices - 1); try { o.disconnect(); g.disconnect(); } catch (_) {} };
    o.start(); o.stop(a.currentTime + dur);
  } catch (e) {}
}
function hiss(dur, vol, hp) {
  if (muted || activeVoices > 20) return;
  try {
    const a = ac();
    if (!noise) {
      noise = a.createBuffer(1, a.sampleRate, a.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    s.buffer = noise; f.type = 'highpass'; f.frequency.value = hp || 2500;
    g.gain.setValueAtTime(vol, a.currentTime);
    g.gain.exponentialRampToValueAtTime(.001, a.currentTime + dur);
    s.connect(f); f.connect(g); g.connect(a.destination);
    activeVoices++;
    s.onended = () => { activeVoices = Math.max(0, activeVoices - 1); try { s.disconnect(); f.disconnect(); g.disconnect(); } catch (_) {} };
    s.start(); s.stop(a.currentTime + dur);
  } catch (e) {}
}
const sfx = {
  swing: () => hiss(.12, .05, 3500),
  slice: () => { hiss(.1, .12, 1800); tone(240 + Math.random() * 80, .12, 'triangle', .05, 120); },
  throw: () => tone(180, .15, 'sine', .03, 320),
  bomb: () => { hiss(.8, .35, 80); tone(90, .6, 'sawtooth', .08, 30); },
  miss: () => tone(200, .25, 'square', .04, 110),
  combo: n => [660, 880, 1100].slice(0, Math.min(3, n - 1)).forEach((f, i) => setTimeout(() => tone(f, .1, 'triangle', .07), i * 70)),
  power: () => [523, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, .12, 'sine', .07), i * 80)),
  over: () => [392, 311, 233].forEach((f, i) => setTimeout(() => tone(f, .25, 'sine', .08), i * 160))
};

function removeAt(arr, i) { const last = arr.length - 1; if (i !== last) arr[i] = arr[last]; arr.pop(); }

const G = {
  state: 'menu', mode: 'classic', score: 0, lives: 3, time: 60, objs: [], halves: [], parts: [], splats: [], pops: [],
  blade: [], down: false, spawnT: 1, queue: [], elapsed: 0, combo: 0, comboT: 0, comboPos: null,
  freeze: 0, frenzy: 0, double: 0, flash: 0, shake: 0, sliced: 0, bestCombo: 0, overT: 0, t: 0
};

let rafId = 0, last = performance.now();
function ensureLoop() {
  if (!rafId && !document.hidden) { last = performance.now(); rafId = requestAnimationFrame(loop); }
}

function startGame(mode) {
  G.mode = mode || G.mode;
  Object.assign(G, {
    state: 'play', score: 0, lives: 3, time: 60, objs: [], halves: [], parts: [], splats: [], pops: [], blade: [],
    spawnT: .8, queue: [], elapsed: 0, combo: 0, comboT: 0, freeze: 0, frenzy: 0, double: 0, flash: 0, shake: 0,
    sliced: 0, bestCombo: 0, overT: 0
  });
  showScreen(null);
  ensureLoop();
}

// ---------- 生成 ----------
function launch(kind, opts) {
  opts = opts || {};
  const x = opts.x !== undefined ? opts.x : 70 + Math.random() * (W - 140);
  const apex = 70 + Math.random() * 190;
  const y0 = H + 40;
  const vy = opts.vy !== undefined ? opts.vy : -Math.sqrt(2 * GRAV * (y0 - apex));
  const flight = -vy / GRAV * 2;
  const tx = W * (.25 + Math.random() * .5);
  const vx = opts.vx !== undefined ? opts.vx : (tx - x) / flight * (.8 + Math.random() * .6);
  const o = { kind, x, y: opts.y !== undefined ? opts.y : y0, vx, vy, rot: Math.random() * 6, vr: (Math.random() - .5) * 5, sliced: false };
  if (kind === 'fruit') { const f = FRUITS[Math.random() * FRUITS.length | 0]; o.f = f; o.r = f.r; }
  else if (kind === 'bomb') o.r = 25;
  else { o.r = 26; o.power = opts.power; }
  G.objs.push(o);
  return o;
}
function planWave() {
  const lvl = Math.min(1, G.elapsed / 90);
  const n = 1 + Math.floor(Math.random() * (2 + lvl * 3.5));
  const bombP = G.mode === 'classic' ? .08 + lvl * .14 : .13;
  const burst = Math.random() < .35;
  for (let i = 0; i < n; i++) {
    let kind = Math.random() < bombP && G.elapsed > 4 ? 'bomb' : 'fruit';
    G.queue.push({ at: burst ? 0 : i * (.22 + Math.random() * .2), kind });
  }
  if (G.mode === 'arcade' && Math.random() < .16) {
    const ps = Object.keys(BANANAS);
    G.queue.push({ at: .3, kind: 'banana', power: ps[Math.random() * ps.length | 0] });
  }
  if (n >= 3 || burst) sfx.throw();
  G.spawnT = (1.9 - lvl * .8) + Math.random() * .7;
}

// ---------- 切割 ----------
function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
  let t = l2 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}
function cutCheck(ax, ay, bx, by) {
  if (Math.hypot(bx - ax, by - ay) < 3) return;
  const ang = Math.atan2(by - ay, bx - ax);
  for (let i = G.objs.length - 1; i >= 0; i--) {
    const o = G.objs[i];
    if (o.sliced) continue;
    if (segDist(o.x, o.y, ax, ay, bx, by) > o.r * .92) continue;
    o.sliced = true;
    if (o.kind === 'bomb') return hitBomb(o, i);
    sliceObj(o, ang);
  }
}
function sliceObj(o, ang) {
  const color = o.kind === 'fruit' ? o.f.c : BANANAS[o.power];
  const e = o.kind === 'fruit' ? o.f.e : '🍌';
  const nx = -Math.sin(ang), ny = Math.cos(ang);
  for (const side of [-1, 1]) {
    G.halves.push({ e, r: o.r, x: o.x, y: o.y, vx: o.vx * .6 + nx * side * 110, vy: Math.min(o.vy, 0) * .4 + ny * side * 110 - 60,
      rot: o.rot, vr: o.vr + side * 4, cut: ang - o.rot, side, c: color, t: 0 });
  }
  for (let i = 0; i < 16 && G.parts.length < 220; i++) {
    const a = Math.random() * Math.PI * 2, s = 60 + Math.random() * 260;
    G.parts.push({ x: o.x, y: o.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 80, t: .4 + Math.random() * .4, c: color, r: 2 + Math.random() * 3 });
  }
  // 预计算液滴偏移坐标，避免渲染时每帧做 7 次 sin/cos
  const seed = Math.random() * 100, sr = o.r * (1.1 + Math.random() * .5);
  const drops = [];
  for (let i = 0; i < 7; i++) {
    const a = seed + i * 1.7, d = sr * (.7 + (Math.sin(seed * (i + 1)) * .5 + .5) * .7);
    drops.push([o.x + Math.cos(a) * d, o.y + Math.sin(a) * d, sr * (.12 + (i % 3) * .06)]);
  }
  G.splats.push({ x: o.x, y: o.y, c: color, r: sr, t: 3.5, drops });
  if (G.splats.length > 14) G.splats.shift();
  sfx.slice();
  if (o.kind === 'banana') {
    sfx.power();
    if (o.power === 'freeze') G.freeze = 5;
    if (o.power === 'frenzy') G.frenzy = 4;
    if (o.power === 'double') G.double = 7;
    G.pops.push({ x: o.x, y: o.y - 20, txt: T('pw_' + o.power), t: 1.3, c: color, big: true });
    return;
  }
  const pts = G.double > 0 ? 2 : 1;
  addScore(pts);
  G.sliced++;
  G.combo++; G.comboT = .28; G.comboPos = { x: o.x, y: o.y };
}
function addScore(n) { G.score = Math.max(0, G.score + n); }
function hitBomb(o, idx) {
  G.flash = 1; G.shake = .6; sfx.bomb();
  for (let i = 0; i < 40 && G.parts.length < 240; i++) {
    const a = Math.random() * Math.PI * 2, s = 100 + Math.random() * 400;
    G.parts.push({ x: o.x, y: o.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: .5 + Math.random() * .5, c: i % 2 ? '#fde68a' : '#f97316', r: 2 + Math.random() * 4 });
  }
  if (G.mode === 'classic') {
    G.state = 'dying'; G.overT = 1.4; G.reason = 'bomb';
  } else {
    addScore(-10);
    G.pops.push({ x: o.x, y: o.y, txt: '-10', t: 1.1, c: '#ef4444', big: true });
    if (idx !== undefined && G.objs[idx] === o) removeAt(G.objs, idx);
    else { const p = G.objs.indexOf(o); if (p >= 0) removeAt(G.objs, p); }
  }
}
function endCombo() {
  if (G.combo >= 3) {
    const bonus = G.combo * (G.double > 0 ? 2 : 1);
    addScore(bonus);
    G.bestCombo = Math.max(G.bestCombo, G.combo);
    G.pops.push({ x: G.comboPos.x, y: G.comboPos.y - 30, txt: T('combo', G.combo, bonus), t: 1.3, c: '#fde047', big: true });
    sfx.combo(G.combo);
  }
  G.combo = 0;
}

// ---------- 更新 ----------
function update(rdt) {
  G.t += rdt;
  const dt = rdt * (G.freeze > 0 ? .45 : 1);
  if (G.state === 'dying') {
    G.overT -= rdt;
    stepFx(rdt, dt);
    if (G.overT <= 0) gameOver();
    return;
  }
  G.elapsed += rdt;
  if (G.mode === 'arcade') {
    G.time -= rdt;
    if (G.time <= 0) { G.time = 0; G.state = 'dying'; G.overT = .9; G.reason = 'time'; return; }
  }
  if (G.freeze > 0) G.freeze -= rdt;
  if (G.frenzy > 0) G.frenzy -= rdt;
  if (G.double > 0) G.double -= rdt;
  G.spawnT -= dt;
  if (G.spawnT <= 0 && !G.queue.length) planWave();
  for (let i = G.queue.length - 1; i >= 0; i--) {
    const q = G.queue[i]; q.at -= dt;
    if (q.at <= 0) { launch(q.kind, { power: q.power }); removeAt(G.queue, i); }
  }
  if (G.frenzy > 0 && Math.random() < dt * 9) {
    const fromLeft = Math.random() < .5;
    launch('fruit', { x: fromLeft ? -30 : W + 30, y: 200 + Math.random() * 260, vx: (fromLeft ? 1 : -1) * (260 + Math.random() * 120), vy: -300 - Math.random() * 200 });
  }
  for (let i = G.objs.length - 1; i >= 0; i--) {
    const o = G.objs[i];
    o.vy += GRAV * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.rot += o.vr * dt;
    if (o.sliced || o.y > H + 80 || (o.vy > 0 && (o.x < -90 || o.x > W + 90))) {
      if (!o.sliced && o.kind === 'fruit' && o.y > H + 80 && G.mode === 'classic' && G.state === 'play') {
        G.lives--; sfx.miss();
        G.pops.push({ x: Math.max(30, Math.min(W - 30, o.x)), y: H - 40, txt: '✖', t: 1, c: '#ef4444', big: true });
        if (G.lives <= 0) { G.state = 'dying'; G.overT = 1; G.reason = 'miss'; }
      }
      removeAt(G.objs, i);
    }
  }
  if (G.comboT > 0) { G.comboT -= rdt; if (G.comboT <= 0) endCombo(); }
  stepFx(rdt, dt);
}
function stepFx(rdt, dt) {
  for (let i = G.halves.length - 1; i >= 0; i--) {
    const h = G.halves[i]; h.vy += GRAV * dt; h.x += h.vx * dt; h.y += h.vy * dt; h.rot += h.vr * dt; h.t += dt;
    if (h.y >= H + 100) removeAt(G.halves, i);
  }
  for (let i = G.parts.length - 1; i >= 0; i--) {
    const p = G.parts[i]; p.vy += 600 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.t -= dt;
    if (p.t <= 0) removeAt(G.parts, i);
  }
  for (let i = G.splats.length - 1; i >= 0; i--) {
    const s = G.splats[i]; s.t -= rdt;
    if (s.t <= 0) removeAt(G.splats, i);
  }
  for (let i = G.pops.length - 1; i >= 0; i--) {
    const p = G.pops[i]; p.y -= 30 * rdt; p.t -= rdt;
    if (p.t <= 0) removeAt(G.pops, i);
  }
  if (G.flash > 0) G.flash -= rdt * 1.4;
  if (G.shake > 0) G.shake -= rdt;
  const cutT = G.t - 0.16;
  let keep = 0;
  for (let i = 0; i < G.blade.length; i++) if (G.blade[i].t > cutT) G.blade[keep++] = G.blade[i];
  G.blade.length = keep;
}
function gameOver() {
  endCombo();
  G.state = 'over'; sfx.over();
  const best = store.best(G.mode);
  const isNew = G.score > best;
  if (isNew) store.setBest(G.mode, G.score);
  $('over-title').textContent = T(G.reason === 'bomb' ? 'overBomb' : G.reason === 'time' ? 'overTime' : 'overMiss');
  $('over-sub').textContent = T('overSub', G.score, G.sliced, G.bestCombo) + (isNew ? T('newBest') : '');
  showScreen('over');
}
function showScreen(name) {
  for (const k of ['screen-menu', 'screen-over'])
    $(k).classList.toggle('hidden', k !== 'screen-' + name);
}
function togglePause() {
  if (G.state === 'play') { G.state = 'pause'; render(); }
  else if (G.state === 'pause') { G.state = 'play'; ensureLoop(); }
}

// ---------- 输入 ----------
function toLocal(e, rect) {
  const r = rect || canvas.getBoundingClientRect();
  return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H];
}
canvas.addEventListener('pointerdown', e => {
  if (G.state !== 'play') return;
  G.down = true;
  try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
  const [x, y] = toLocal(e);
  G.blade = [{ x, y, t: G.t }];
});
canvas.addEventListener('pointermove', e => {
  if (!G.down || G.state !== 'play') return;
  const r = canvas.getBoundingClientRect();
  const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
  for (const ev of (evs.length ? evs : [e])) {
    const [x, y] = toLocal(ev, r);
    const lastP = G.blade[G.blade.length - 1];
    if (lastP) {
      const d = Math.hypot(x - lastP.x, y - lastP.y);
      if (d < 4) continue;
      if (d > 40 && (!G.lastSwing || G.t - G.lastSwing > .18)) { sfx.swing(); G.lastSwing = G.t; }
      cutCheck(lastP.x, lastP.y, x, y);
      if (G.state !== 'play') break;
    }
    G.blade.push({ x, y, t: G.t });
  }
});
const up = () => { G.down = false; };
canvas.addEventListener('pointerup', up);
canvas.addEventListener('pointercancel', up);
window.addEventListener('keydown', e => {
  if (e.code === 'KeyM') toggleMute();
  else if (e.code === 'KeyP' || e.code === 'Escape') togglePause();
  else if (e.code === 'KeyR' || e.code === 'Enter' || e.code === 'Space') {
    e.preventDefault();
    if (G.state === 'over' || G.state === 'menu') startGame(G.mode);
  }
});
$('btn-classic').onclick = () => startGame('classic');
$('btn-arcade').onclick = () => startGame('arcade');
$('btn-retry').onclick = () => startGame(G.mode);
$('btn-menu').onclick = () => { G.state = 'menu'; refreshMenu(); showScreen('menu'); ensureLoop(); };
function refreshMenu() { $('menu-best').textContent = T('best', store.best('classic'), store.best('arcade')); }
function toggleMute() {
  muted = !muted; store.muted = muted;
  $('btn-mute').textContent = muted ? '🔇' : '🔊';
}
$('btn-mute').onclick = toggleMute;
$('btn-mute').textContent = muted ? '🔇' : '🔊';
window.__refreshLang = function () {
  AMG.apply(STR);
  $('btn-mute').title = T('muteTitle');
  refreshMenu();
};
AMG.mountBtn();
window.__refreshLang();

// ---------- 渲染 ----------
const bgCanvas = document.createElement('canvas');
(function paintBg() {
  bgCanvas.width = W * dpr; bgCanvas.height = H * dpr;
  const b = bgCanvas.getContext('2d');
  b.scale(dpr, dpr);
  const plank = 80;
  for (let i = 0; i * plank < W; i++) {
    const g = b.createLinearGradient(i * plank, 0, (i + 1) * plank, 0);
    const base = i % 2 ? [120, 72, 38] : [134, 82, 44];
    g.addColorStop(0, `rgb(${base[0] - 18},${base[1] - 12},${base[2] - 8})`);
    g.addColorStop(.5, `rgb(${base})`);
    g.addColorStop(1, `rgb(${base[0] - 24},${base[1] - 16},${base[2] - 10})`);
    b.fillStyle = g; b.fillRect(i * plank, 0, plank, H);
    b.strokeStyle = 'rgba(60,30,10,.35)'; b.lineWidth = 1;
    for (let k = 0; k < 6; k++) {
      const x = i * plank + 10 + k * 12 + (k % 2) * 3;
      b.beginPath(); b.moveTo(x, 0);
      for (let y = 0; y <= H; y += 40) b.lineTo(x + Math.sin(y / 70 + i + k) * 3, y);
      b.stroke();
    }
    b.fillStyle = 'rgba(30,14,4,.55)'; b.fillRect((i + 1) * plank - 2, 0, 2, H);
  }
  const v = b.createRadialGradient(W / 2, H / 2, 120, W / 2, H / 2, 460);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.5)');
  b.fillStyle = v; b.fillRect(0, 0, W, H);
})();

function drawObj(o) {
  ctx.save();
  ctx.translate(o.x, o.y);
  if (o.kind === 'banana') {
    const gl = GLOW_SPR[o.power];
    if (gl) ctx.drawImage(gl, -48, -48, 96, 96);
  } else if (o.kind === 'bomb') {
    ctx.globalAlpha = 0.65 + 0.35 * Math.sin(G.t * 12);
    ctx.drawImage(GLOW_SPR.bomb, -46, -46, 92, 92);
    ctx.globalAlpha = 1;
  }
  ctx.rotate(o.rot);
  const key = o.kind === 'fruit' ? o.f.e : (o.kind === 'bomb' ? '💣' : '🍌');
  const sp = FRUIT_SPR.get(key);
  if (sp) ctx.drawImage(sp.c, -sp.sz / 2, -sp.sz / 2, sp.sz, sp.sz);
  if (o.kind === 'bomb') {
    ctx.fillStyle = '#fde047';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath(); ctx.arc(o.r * .55 + Math.random() * 6 - 3, -o.r * .75 + Math.random() * 6 - 3, 2.2 + Math.random() * 1.6, 0, 7); ctx.fill();
    }
  }
  ctx.restore();
}
function drawHalf(h) {
  const sp = HALF_SPR.get(h.e + ':' + h.side);
  if (!sp) return;
  ctx.save();
  ctx.translate(h.x, h.y);
  ctx.rotate(h.rot + h.cut);
  ctx.globalAlpha = Math.max(0, 1 - h.t / 1.6);
  ctx.drawImage(sp.c, -sp.sz / 2, -sp.sz / 2, sp.sz, sp.sz);
  ctx.restore();
}
function drawSplat(s) {
  ctx.globalAlpha = Math.min(.5, s.t / 3.5 * .55);
  ctx.fillStyle = s.c;
  ctx.beginPath();
  ctx.arc(s.x, s.y, s.r * .7, 0, 7);
  for (let i = 0; i < s.drops.length; i++) {
    const d = s.drops[i];
    ctx.moveTo(d[0] + d[2], d[1]);
    ctx.arc(d[0], d[1], d[2], 0, 7);
  }
  ctx.fill();
  ctx.globalAlpha = 1;
}
function drawBladeRibbon(pts, now, halfWidth, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  const lx = [], ly = [];
  for (let i = 0; i < pts.length; i++) {
    const k = Math.max(0, 1 - (now - pts[i].t) / .16);
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[Math.min(pts.length - 1, i + 1)];
    let dx = p1.x - p0.x, dy = p1.y - p0.y;
    const len = Math.hypot(dx, dy) || 1;
    dx = -dy / len * halfWidth * k; dy = (p1.x - p0.x) / len * halfWidth * k;
    if (i === 0) ctx.moveTo(pts[i].x + dx, pts[i].y + dy);
    else ctx.lineTo(pts[i].x + dx, pts[i].y + dy);
    lx.push(pts[i].x - dx); ly.push(pts[i].y - dy);
  }
  for (let i = lx.length - 1; i >= 0; i--) ctx.lineTo(lx[i], ly[i]);
  ctx.closePath();
  ctx.fill();
}
function drawBlade() {
  const pts = G.blade;
  if (pts.length < 2) return;
  drawBladeRibbon(pts, G.t, 7, 'rgba(125,211,252,0.5)');
  drawBladeRibbon(pts, G.t, 3, 'rgba(255,255,255,0.95)');
}
function render() {
  ctx.save();
  if (G.shake > 0) ctx.translate((Math.random() - .5) * 14 * G.shake, (Math.random() - .5) * 14 * G.shake);
  ctx.drawImage(bgCanvas, 0, 0, W, H);
  for (let i = 0; i < G.splats.length; i++) drawSplat(G.splats[i]);
  if (G.freeze > 0) { ctx.fillStyle = 'rgba(125,211,252,.16)'; ctx.fillRect(0, 0, W, H); }
  for (let i = 0; i < G.halves.length; i++) drawHalf(G.halves[i]);
  for (let i = 0; i < G.objs.length; i++) drawObj(G.objs[i]);
  for (let i = 0; i < G.parts.length; i++) {
    const p = G.parts[i];
    ctx.globalAlpha = Math.min(1, p.t * 2.5); ctx.fillStyle = p.c;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawBlade();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let i = 0; i < G.pops.length; i++) {
    const p = G.pops[i];
    ctx.globalAlpha = Math.min(1, p.t * 2);
    ctx.font = (p.big ? '900 24px ' : '900 18px ') + 'system-ui';
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.strokeText(p.txt, p.x, p.y);
    ctx.fillStyle = p.c || '#fff'; ctx.fillText(p.txt, p.x, p.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();
  if (G.state !== 'menu') {
    ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
    ctx.font = '22px ' + EMOJI_FONT; ctx.fillText('🍉', 16, 44);
    ctx.font = '900 32px system-ui'; ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(0,0,0,.55)';
    ctx.strokeText(G.score, 48, 46); ctx.fillStyle = '#fde047'; ctx.fillText(G.score, 48, 46);
    ctx.font = '800 13px system-ui'; ctx.fillStyle = 'rgba(255,255,255,.85)';
    ctx.fillText(T('hudBest') + ' ' + Math.max(store.best(G.mode), G.score), 18, 70);
    ctx.textAlign = 'right';
    if (G.mode === 'classic') {
      ctx.font = '900 30px system-ui';
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = i >= G.lives ? '#ef4444' : 'rgba(255,255,255,.35)';
        ctx.fillText('✖', W - 16 - (2 - i) * 32, 46);
      }
    } else {
      const s = Math.ceil(G.time);
      ctx.font = '900 30px system-ui'; ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 5;
      const txt = '⏱ ' + s;
      ctx.strokeText(txt, W - 16, 46); ctx.fillStyle = s <= 10 ? '#f87171' : '#fff'; ctx.fillText(txt, W - 16, 46);
      let yy = 72;
      ctx.font = '800 13px system-ui';
      for (const k of ['freeze', 'frenzy', 'double']) if (G[k] > 0) {
        ctx.fillStyle = BANANAS[k]; ctx.fillText(T('pw_' + k) + ' ' + G[k].toFixed(1) + 's', W - 16, yy); yy += 18;
      }
    }
  }
  if (G.flash > 0) { ctx.fillStyle = `rgba(255,255,255,${Math.min(1, G.flash)})`; ctx.fillRect(0, 0, W, H); }
  if (G.state === 'pause') {
    ctx.fillStyle = 'rgba(20,10,4,.6)'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#fff'; ctx.font = '900 32px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(T('paused'), W / 2, H / 2);
  }
  ctx.textBaseline = 'alphabetic';
}

let demoT = 0;
function menuDemo(dt) {
  demoT -= dt;
  if (demoT <= 0) { launch('fruit'); demoT = .9; }
  for (let i = G.objs.length - 1; i >= 0; i--) {
    const o = G.objs[i];
    o.vy += GRAV * dt * .6; o.x += o.vx * dt * .6; o.y += o.vy * dt * .6; o.rot += o.vr * dt;
    if (o.y >= H + 90) removeAt(G.objs, i);
  }
}

function overHasFx() {
  return G.halves.length > 0 || G.parts.length > 0 || G.splats.length > 0 || G.pops.length > 0 || G.flash > 0 || G.shake > 0;
}
function loop(now) {
  rafId = 0;
  if (document.hidden || G.state === 'pause') return;
  const dt = Math.min((now - last) / 1000, .05);
  last = now;
  if (G.state === 'play' || G.state === 'dying') update(dt);
  else if (G.state === 'menu') { G.t += dt; menuDemo(dt); }
  else if (G.state === 'over') { G.t += dt; stepFx(dt, dt); }
  render();
  if (G.state !== 'over' || overHasFx()) rafId = requestAnimationFrame(loop);
}
ensureLoop();
window.__game = G;
window.__gameApi = { startGame, launch, cutCheck, update };
window.__gameErrors = [];
window.addEventListener('error', e => window.__gameErrors.push(String(e.message)));
document.addEventListener('visibilitychange', () => {
  if (document.hidden && G.state === 'play') togglePause();
  else if (!document.hidden && G.state !== 'pause') ensureLoop();
});
})();
