/* 五子棋 · 黑白对弈 —— 人机（三档 AI，Web Worker 异步）/ 双人，可选连珠禁手 */
(() => {
'use strict';
const { $, T } = KIT;
const store = KIT.store('amg-gomoku');
const { N, EMPTY, BLACK, WHITE, createPos } = window.GM_CORE;
const W = 640, H = 640, M = 40, CELL = 40;
const cv = $('game'), c = KIT.canvas(cv, W, H, { alpha: false });
const DISP = '"AMG Display", "PingFang SC", system-ui, sans-serif';
const NUMF = '"Helvetica Neue", Arial, system-ui, sans-serif';

const pos = createPos();
const LEVELS = [{ depth: 1, width: 8, time: 200, noise: 400 }, { depth: 3, width: 10, time: 700, noise: 20 }, { depth: 6, width: 12, time: 1800, noise: 0 }];

// ---------------- Web Worker ----------------
let worker = null, workerDead = false;
const pending = new Map();
let reqId = 0;
function getWorker() {
  if (workerDead || typeof Worker === 'undefined') return null;
  if (!worker) {
    try {
      worker = new Worker('ai.js?v=1');
      worker.onmessage = e => {
        const cb = pending.get(e.data.id);
        if (cb) { pending.delete(e.data.id); cb(e.data.move); }
      };
      worker.onerror = () => {
        workerDead = true;
        worker = null;
        pending.forEach(cb => cb(null));
        pending.clear();
      };
    } catch (_) {
      workerDead = true;
      worker = null;
    }
  }
  return worker;
}
function cancelWorker() {
  pending.clear();
  if (worker) { try { worker.terminate(); } catch (_) {} worker = null; }
}
function requestSearch(col, opt, delayMs, cb) {
  const tk = ++token;
  const w = getWorker();
  if (w) {
    const id = ++reqId;
    pending.set(id, q => {
      if (tk !== token || state !== 'play') return;
      if (q === null) { cb(pos.search(col, opt, renju)); return; }
      cb(q);
    });
    const payload = { id, moves: moves.slice(), col, opt, renju };
    if (delayMs > 0) setTimeout(() => { if (tk === token && state === 'play') w.postMessage(payload); }, delayMs);
    else w.postMessage(payload);
  } else {
    setTimeout(() => {
      if (tk !== token || state !== 'play') return;
      cb(pos.search(col, opt, renju));
    }, Math.max(30, delayMs));
  }
}

// ---------------- 状态 ----------------
let state = 'menu', mode = store.get('mode', 'ai'), humanCol = store.get('side', BLACK), level = store.get('level', 1), renju = store.get('renju', false), showNum = store.get('nums', false);
let moves = [], turn = BLACK, winLine = null, hover = -1, thinking = false, hintAt = -1, drops = {}, stamp = null, token = 0, rec = store.get('rec', { w: [0, 0, 0], l: [0, 0, 0] }), startTime = 0, result = null;
const fx = new KIT.Particles();

// ---------------- 声音 ----------------
const SFX = {
  stone: () => { KIT.noise(0.05, { vol: 0.14, hp: 1200, lp: 5000 }); KIT.tone(520, 0.05, { type: 'triangle', vol: 0.05, to: 380 }); },
  bad: () => KIT.tone(180, 0.1, { type: 'square', vol: 0.03 }),
  win: () => KIT.arp([523, 659, 784, 1047, 1319], 0.1, { type: 'triangle', vol: 0.08 }),
  lose: () => KIT.arp([523, 466, 392, 330], 0.14, { type: 'triangle', vol: 0.07 }),
  warn: () => KIT.arp([880, 660], 0.08, { type: 'square', vol: 0.03 })
};

// ---------------- 坐标 ----------------
const px = p => [M + (p % N) * CELL, M + ((p / N) | 0) * CELL];
function cellAt(x, y) {
  const cx = Math.round((x - M) / CELL), cy = Math.round((y - M) / CELL);
  if (cx < 0 || cy < 0 || cx >= N || cy >= N) return -1;
  if (Math.hypot(x - M - cx * CELL, y - M - cy * CELL) > CELL * 0.48) return -1;
  return cy * N + cx;
}

// ---------------- 棋盘与棋子预渲染 ----------------
const [boardCv, bg] = (() => { const o = document.createElement('canvas'); o.width = W * 2; o.height = H * 2; const g = o.getContext('2d'); g.scale(2, 2); return [o, g]; })();
function renderBoard() {
  bg.clearRect(0, 0, W, H);
  const gr = bg.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#f2cf86'); gr.addColorStop(1, '#d9a85a');
  bg.fillStyle = gr; bg.fillRect(0, 0, W, H);
  bg.save(); bg.globalAlpha = 0.08; bg.strokeStyle = '#7a4a16';
  for (let i = 0; i < 40; i++) { bg.lineWidth = 0.6 + (i % 3) * 0.5; bg.beginPath(); const x0 = i * 17; bg.moveTo(x0, 0); for (let y = 0; y <= H; y += 20) bg.lineTo(x0 + Math.sin(y * 0.013 + i) * 7, y); bg.stroke(); }
  bg.restore();
  bg.strokeStyle = '#5a3412'; bg.lineWidth = 1.2; bg.beginPath();
  for (let i = 0; i < N; i++) { bg.moveTo(M, M + i * CELL); bg.lineTo(M + (N - 1) * CELL, M + i * CELL); bg.moveTo(M + i * CELL, M); bg.lineTo(M + i * CELL, M + (N - 1) * CELL); }
  bg.stroke();
  bg.lineWidth = 2.4; bg.strokeRect(M, M, (N - 1) * CELL, (N - 1) * CELL);
  bg.fillStyle = '#5a3412';
  for (const [x, y] of [[7, 7], [3, 3], [11, 3], [3, 11], [11, 11]]) { bg.beginPath(); bg.arc(M + x * CELL, M + y * CELL, 4.5, 0, 7); bg.fill(); }
  bg.font = 'bold 11px ' + NUMF; bg.textAlign = 'center'; bg.textBaseline = 'middle'; bg.fillStyle = 'rgba(90,52,18,.7)';
  for (let i = 0; i < N; i++) { bg.fillText('ABCDEFGHJKLMNOP'[i], M + i * CELL, 16); bg.fillText(String(N - i), 16, M + i * CELL); }
}

const SPR_SIZE = CELL;
function makeStoneSprite(col) {
  const o = document.createElement('canvas');
  o.width = SPR_SIZE * 2; o.height = SPR_SIZE * 2;
  const g = o.getContext('2d'); g.scale(2, 2);
  const cx = SPR_SIZE / 2, cy = SPR_SIZE / 2, r = CELL * 0.45;
  g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.arc(cx + 2, cy + 3, r, 0, 7); g.fill();
  const gr = g.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r);
  if (col === BLACK) { gr.addColorStop(0, '#6a6a6a'); gr.addColorStop(0.35, '#2a2a2a'); gr.addColorStop(1, '#050505'); }
  else { gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.6, '#f0ece2'); gr.addColorStop(1, '#c9c1b0'); }
  g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
  return o;
}
const STONE_SPR = { [BLACK]: makeStoneSprite(BLACK), [WHITE]: makeStoneSprite(WHITE) };
function stone(x, y, col, sc = 1, alpha = 1) {
  const s = SPR_SIZE * sc;
  if (alpha !== 1) c.globalAlpha = alpha;
  c.drawImage(STONE_SPR[col], x - s / 2, y - s / 2, s, s);
  if (alpha !== 1) c.globalAlpha = 1;
}

// ---------------- 按需渲染调度 ----------------
let rafId = 0, lastT = performance.now(), fbKey = -1, fbSet = [];
function needsAnim() {
  if (document.hidden) return false;
  if (fx.list.length > 0 || stamp || winLine || hintAt >= 0) return true;
  for (const _ in drops) return true;
  return false;
}
function kick() {
  if (document.hidden) return;
  if (!rafId) { lastT = performance.now(); rafId = requestAnimationFrame(frame); }
}

// ---------------- 流程 ----------------
const isHumanTurn = () => state === 'play' && !thinking && (mode === 'pvp' || turn === humanCol);
function play(p) {
  pos.place(p, turn);
  moves.push(p); drops[p] = 0; hintAt = -1;
  SFX.stone();
  const f = pos.fiveAt(p);
  if (f) { winLine = f; endGame(turn, 'five'); kick(); return; }
  if (moves.length === N * N) { endGame(0, 'full'); kick(); return; }
  turn = turn === BLACK ? WHITE : BLACK;
  syncStatus();
  kick();
  if (mode === 'ai' && turn !== humanCol) aiMove();
}
function aiMove() {
  thinking = true; syncStatus();
  requestSearch(turn, LEVELS[level], 200, q => {
    thinking = false;
    if (q >= 0 && !pos.board[q]) play(q);
    syncStatus(); kick();
  });
}
function endGame(winner, why) {
  state = 'over'; thinking = false; token++; cancelWorker();
  result = { winner, why };
  KIT.stopMusic();
  const good = mode === 'pvp' || winner === humanCol;
  if (mode === 'ai' && winner) { if (winner === humanCol) rec.w[level]++; else rec.l[level]++; store.set('rec', rec); }
  stamp = { text: winner ? (mode === 'pvp' ? (winner === BLACK ? T('blackWin') : T('whiteWin')) : winner === humanCol ? T('youWin') : T('aiWin')) : T('draw'), t: 0 };
  if (winLine) {
    const [x1, y1] = px(winLine[0]), [x2, y2] = px(winLine[4]);
    for (let k = 0; k <= 10; k++) fx.burst(x1 + (x2 - x1) * k / 10, y1 + (y2 - y1) * k / 10, { n: 4, color: ['#ffd25a', '#fff', '#ff9a3a'], speed: 150, life: 0.8, size: 3, gravity: 120, shape: 'spark' });
  }
  if (winner && good) { SFX.win(); fx.burst(W / 2, H / 2, { n: 60, color: ['#ffd25a', '#ff7a5a', '#7ad8ff', '#9aff8a'], speed: 360, life: 1.4, size: 5, gravity: 260, shape: 'square' }); }
  else SFX.lose();
  setTimeout(showOver, 1500);
  syncStatus(); kick();
}
function undo() {
  if (state !== 'play' || !moves.length) return;
  token++; thinking = false; cancelWorker();
  let n = mode === 'pvp' ? 1 : (turn === humanCol ? 2 : 1);
  n = Math.min(n, moves.length);
  for (let i = 0; i < n; i++) { pos.remove(moves.pop()); turn = turn === BLACK ? WHITE : BLACK; }
  hintAt = -1; syncStatus(); kick();
  if (mode === 'ai' && turn !== humanCol) aiMove();
}
function hint() {
  if (!isHumanTurn()) return;
  thinking = true; syncStatus();
  requestSearch(turn, LEVELS[1], 0, q => {
    thinking = false;
    hintAt = q;
    syncStatus(); kick();
  });
}
function clickCell(p) {
  if (!isHumanTurn() || p < 0 || pos.board[p]) return;
  if (renju && turn === BLACK && pos.forbidden(p)) { SFX.bad(); toast(T('forbidden')); return; }
  play(p);
}

// ---------------- 绘制 ----------------
function render(now, dt) {
  c.drawImage(boardCv, 0, 0, W, H);
  if (renju && state === 'play' && turn === BLACK && isHumanTurn() && moves.length > 4) {
    if (fbKey !== moves.length) {
      fbKey = moves.length; fbSet = [];
      for (let p = 0; p < N * N; p++) if (!pos.board[p] && pos.nearCount[p] && pos.forbidden(p)) fbSet.push(p);
    }
    c.strokeStyle = 'rgba(220,40,30,.75)'; c.lineWidth = 2; c.beginPath();
    for (let i = 0; i < fbSet.length; i++) {
      const [x, y] = px(fbSet[i]); c.moveTo(x - 6, y - 6); c.lineTo(x + 6, y + 6); c.moveTo(x + 6, y - 6); c.lineTo(x - 6, y + 6);
    }
    c.stroke();
  }
  for (let i = 0; i < moves.length; i++) {
    const p = moves[i], [x, y] = px(p), col = i % 2 === 0 ? BLACK : WHITE;
    let sc = 1;
    if (drops[p] !== undefined) { drops[p] += dt; const k = Math.min(1, drops[p] / 0.18); sc = 1 + (1 - KIT.ease.outBack(k)) * 0.35; if (k >= 1) delete drops[p]; }
    if (winLine && winLine.includes(p)) { const k = 0.5 + 0.5 * Math.sin(now / 150); c.fillStyle = `rgba(255,200,40,${0.35 + 0.35 * k})`; c.beginPath(); c.arc(x, y, CELL * 0.6, 0, 7); c.fill(); }
    stone(x, y, col, sc);
    if (showNum) { c.fillStyle = col === BLACK ? '#fff' : '#222'; c.font = 'bold ' + (i >= 99 ? 11 : 13) + 'px ' + NUMF; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(i + 1, x, y + 1); }
    else if (i === moves.length - 1) { c.fillStyle = '#e8392b'; c.beginPath(); c.arc(x, y, 4.5, 0, 7); c.fill(); }
  }
  if (winLine) {
    const [x1, y1] = px(winLine[0]), [x2, y2] = px(winLine[4]);
    c.lineCap = 'round';
    c.strokeStyle = 'rgba(255,176,48,.35)'; c.lineWidth = 14; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    c.strokeStyle = 'rgba(255,90,40,.92)'; c.lineWidth = 5; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
  }
  if (hover >= 0 && isHumanTurn() && !pos.board[hover]) { const [x, y] = px(hover); stone(x, y, turn, 1, 0.45); }
  if (hintAt >= 0 && !pos.board[hintAt]) {
    const [x, y] = px(hintAt), k = 0.5 + 0.5 * Math.sin(now / 140);
    c.strokeStyle = `rgba(40,160,90,${0.6 + 0.4 * k})`; c.lineWidth = 3; c.beginPath(); c.arc(x, y, CELL * 0.42 + k * 4, 0, 7); c.stroke();
  }
  fx.update(dt); fx.draw(c);
  if (stamp) {
    stamp.t += dt;
    const k = stamp.t, sc = k < 0.3 ? 2 - KIT.ease.outBack(k / 0.3) : 1;
    c.save(); c.translate(W / 2, H / 2); c.rotate(-0.08); c.scale(sc, sc); c.globalAlpha = Math.min(1, k * 4) * 0.94;
    c.font = '58px ' + DISP; c.textAlign = 'center'; c.textBaseline = 'middle';
    const w = c.measureText(stamp.text).width + 50;
    c.fillStyle = 'rgba(255,250,240,.85)'; KIT.roundRect(c, -w / 2, -46, w, 92, 16); c.fill();
    c.strokeStyle = '#c0281c'; c.lineWidth = 5; c.stroke();
    c.fillStyle = '#c0281c'; c.fillText(stamp.text, 0, 4);
    c.restore();
  }
}
function frame(now) {
  rafId = 0;
  const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
  render(now, dt);
  if (needsAnim()) rafId = requestAnimationFrame(frame);
}

// ---------------- DOM ----------------
const toastEl = $('toast');
function toast(t) { KIT.toast(toastEl, t); }
function syncStatus() {
  const el = $('status');
  let s;
  if (state === 'menu') s = T('stMenu');
  else if (state === 'over' && result) s = stamp ? stamp.text : '';
  else if (thinking) s = T('thinking');
  else s = (turn === BLACK ? T('blackTurn') : T('whiteTurn')) + (mode === 'ai' ? (turn === humanCol ? ' · ' + T('yourTurn') : '') : '');
  el.textContent = s;
  el.classList.toggle('busy', thinking);
  el.classList.toggle('white', turn === WHITE);
  $('btn-undo').disabled = state !== 'play' || !moves.length;
  $('btn-hint').disabled = !isHumanTurn();
  $('btn-resign').disabled = state !== 'play';
  $('btn-num').classList.toggle('on', showNum);
}
function hideScreens() { ['screen-menu', 'screen-over'].forEach(id => $(id).classList.add('hidden')); }
function newGame() {
  token++; cancelWorker(); hideScreens(); KIT.audio();
  pos.reset(); moves = []; turn = BLACK; winLine = null; hintAt = -1; drops = {}; stamp = null; result = null; thinking = false; fbKey = -1; fx.clear();
  humanCol = mode === 'ai' ? store.get('side', BLACK) : BLACK;
  state = 'play'; startTime = Date.now();
  KIT.music('zen-board');
  syncStatus(); kick();
  if (mode === 'ai' && humanCol === WHITE) { thinking = true; syncStatus(); setTimeout(() => { thinking = false; if (state === 'play' && !moves.length) play(7 * N + 7); }, 500); }
}
function showOver() {
  if (state !== 'over') return;
  const r = result, human = mode === 'ai' ? humanCol : 0;
  $('over-emo').textContent = !r.winner ? '🤝' : mode === 'pvp' || r.winner === human ? '🏆' : '😤';
  $('over-title').textContent = stamp ? stamp.text : '';
  $('over-sub').textContent = r.why === 'resign' ? T('whyResign') : r.why === 'full' ? T('whyFull') : T('whyFive');
  const secs = Math.round((Date.now() - startTime) / 1000);
  const rows = [[T('stMoves'), moves.length], [T('stTime'), Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0')]];
  if (mode === 'ai') rows.push([T('stRec', T('lvNames')[level]), rec.w[level] + ' / ' + rec.l[level]]);
  $('over-stats').innerHTML = rows.map(([a, b]) => `<span>${a}</span><b>${b}</b>`).join('');
  $('screen-over').classList.remove('hidden');
}
function toMenu() { token++; cancelWorker(); hideScreens(); state = 'menu'; thinking = false; KIT.stopMusic(); renderMenu(); syncStatus(); $('screen-menu').classList.remove('hidden'); kick(); }
function renderMenu() {
  document.querySelectorAll('#mode-seg button').forEach(b => b.classList.toggle('on', b.dataset.m === mode));
  document.querySelectorAll('#side-seg button').forEach(b => b.classList.toggle('on', +b.dataset.s === store.get('side', BLACK)));
  document.querySelectorAll('#lv-seg button').forEach(b => b.classList.toggle('on', +b.dataset.l === level));
  document.querySelectorAll('#rule-seg button').forEach(b => b.classList.toggle('on', (b.dataset.r === '1') === renju));
  $('ai-opts').classList.toggle('hidden', mode !== 'ai');
  const tot = rec.w.reduce((a, b) => a + b, 0);
  $('menu-best').textContent = T('menuRec', tot);
}
document.querySelectorAll('#mode-seg button').forEach(b => b.onclick = () => { mode = b.dataset.m; store.set('mode', mode); renderMenu(); });
document.querySelectorAll('#side-seg button').forEach(b => b.onclick = () => { store.set('side', +b.dataset.s); renderMenu(); });
document.querySelectorAll('#lv-seg button').forEach(b => b.onclick = () => { level = +b.dataset.l; store.set('level', level); renderMenu(); });
document.querySelectorAll('#rule-seg button').forEach(b => b.onclick = () => { renju = b.dataset.r === '1'; store.set('renju', renju); renderMenu(); });
$('btn-start').onclick = newGame;
$('btn-again').onclick = newGame;
$('btn-view').onclick = () => { $('screen-over').classList.add('hidden'); kick(); };
$('btn-menu').onclick = toMenu;
$('btn-undo').onclick = undo;
$('btn-hint').onclick = hint;
$('btn-num').onclick = () => { showNum = !showNum; store.set('nums', showNum); syncStatus(); kick(); };
$('btn-resign').onclick = () => { if (state === 'play' && confirm(T('resignAsk'))) endGame(mode === 'pvp' ? (turn === BLACK ? WHITE : BLACK) : (humanCol === BLACK ? WHITE : BLACK), 'resign'); };
$('btn-home').onclick = toMenu;
cv.addEventListener('pointermove', e => {
  const p = KIT.point(cv, e, W, H);
  const nh = cellAt(p.x, p.y);
  if (nh !== hover) { hover = nh; kick(); }
});
cv.addEventListener('pointerleave', () => { if (hover !== -1) { hover = -1; kick(); } });
cv.addEventListener('pointerdown', e => { const p = KIT.point(cv, e, W, H); clickCell(cellAt(p.x, p.y)); });
document.addEventListener('keydown', e => {
  if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
  if (state === 'menu' && e.code === 'Enter') { newGame(); return; }
  if (state !== 'play') return;
  if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ' || e.code === 'KeyU') { e.preventDefault(); undo(); }
  else if (e.code === 'KeyH') hint();
  else if (e.code === 'KeyN') $('btn-num').click();
});
document.addEventListener('visibilitychange', () => { if (!document.hidden) kick(); });

if (location.hash === '#debug') window.__gm = {
  info: () => ({ state, turn, moves: moves.slice(), thinking, result, evalB: pos.evalB }),
  play: (x, y) => clickCell(y * N + x),
  ai: col => pos.search(col, LEVELS[2], renju),
  forbidden: (x, y) => pos.forbidden(y * N + x)
};
renderBoard();
const syncMute = KIT.mountMute($('btn-mute'));
KIT.boot(() => { syncMute(); renderMenu(); syncStatus(); kick(); });
toMenu();
})();
