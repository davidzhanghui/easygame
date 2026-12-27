(() => {
  'use strict';
  // Gameplay runs on a fixed grid. The view interpolates every segment, including the jump arc.
  const { $, T } = KIT;
  const store = KIT.store('amg-snake');
  const COLS = 17,
    ROWS = 17;
  const drawIsland = createIsland($('game'), COLS);
  let topView = store.get('top', false),
    jump = false,
    cooldown = 0,
    chain = 0,
    chainTime = 0,
    peak = 0;
  const SPEEDS = [215, 162, 114];
  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const OPP = { up: 'down', down: 'up', left: 'right', right: 'left' };

  let gm = store.get('mode', 'classic'),
    sp = store.get('speed', 1);
  if (!['classic', 'wrap', 'maze'].includes(gm)) gm = 'classic';
  let state = 'menu'; // menu | ready | play | pause | dead | over
  let snake = [],
    prev = [],
    dir = 'right',
    queue = [],
    grow = 0;
  let apple = null,
    extra = null,
    rocks = new Set();
  let score = 0,
    apples = 0,
    stepMs = 140,
    acc = 0,
    slowT = 0,
    playT = 0,
    mapIdx = 0;
  let deathCause = '',
    bestAtStart = 0,
    eatPulse = 0;

  // ---------------- 音效 ----------------
  const sfx = {
    eat: (n) => {
      KIT.tone(520 + (n % 8) * 40, 0.08, { type: 'square', vol: 0.04 });
      KIT.tone(780 + (n % 8) * 40, 0.08, { type: 'square', vol: 0.03, delay: 0.05 });
    },
    gold: () => KIT.arp([784, 988, 1175, 1568], 0.05, { vol: 0.07, dur: 0.14 }),
    shrink: () => KIT.tone(600, 0.25, { type: 'sine', vol: 0.07, to: 200 }),
    slow: () => KIT.tone(1200, 0.4, { type: 'sine', vol: 0.05, to: 500 }),
    turn: () => KIT.tone(220, 0.025, { type: 'triangle', vol: 0.015 }),
    die: () => {
      KIT.noise(0.3, { vol: 0.16, lp: 1200 });
      KIT.arp([392, 330, 262, 196], 0.14, { type: 'triangle', vol: 0.08, dur: 0.24, delay: 0.15 });
    },
    spawn: () => KIT.tone(1046, 0.1, { type: 'sine', vol: 0.04 }),
  };

  // ---------------- 地图 ----------------
  const key = (x, y) => x + ',' + y;
  const MAZES = [
    (x, y) => Math.max(Math.abs(x), Math.abs(y)) === 5 && Math.min(Math.abs(x), Math.abs(y)) >= 2,
    (x, y) => Math.abs(y) === 3 && Math.abs(x) < 6 && x !== Math.sign(y) * 3,
    (x, y) => (Math.abs(x) === 3 && Math.abs(y) < 6 && y !== 0) || (x === 0 && Math.abs(y) === 6),
    (x, y) => x % 4 === 0 && y % 4 === 0 && Math.max(Math.abs(x), Math.abs(y)) < 8,
  ];
  function loadMaze(i) {
    rocks = new Set();
    if (gm !== 'maze') return;
    const head = snake[0];
    const safe = new Set(snake.map((s) => key(s.x, s.y)));
    for (let k = 1; k <= 4; k++) safe.add(key(head.x + DIRS[dir][0] * k, head.y + DIRS[dir][1] * k));
    if (extra) safe.add(key(extra.x, extra.y));
    for (let y = 0; y < ROWS; y++)
      for (let x = 0; x < COLS; x++)
        if (!safe.has(key(x, y)) && MAZES[i % MAZES.length](x - 8, y - 8)) rocks.add(key(x, y));
  }

  function freeCell() {
    const taken = new Set(snake.map((s) => key(s.x, s.y)));
    rocks.forEach((k) => taken.add(k));
    if (apple) taken.add(key(apple.x, apple.y));
    if (extra) taken.add(key(extra.x, extra.y));
    const free = [];
    for (let y = 0; y < ROWS; y++)
      for (let x = 0; x < COLS; x++) if (!taken.has(key(x, y))) free.push({ x, y });
    return free.length ? free[(Math.random() * free.length) | 0] : null;
  }

  // ---------------- 流程 ----------------
  function newGame() {
    snake = [];
    for (let i = 0; i < 4; i++) snake.push({ x: 6 - i, y: 8 });
    prev = snake.map((s) => ({ ...s }));
    dir = 'right';
    queue = [];
    grow = 0;
    score = 0;
    apples = 0;
    slowT = 0;
    playT = 0;
    mapIdx = 0;
    acc = 0;
    stepMs = SPEEDS[sp];
    extra = null;
    apple = null;
    loadMaze(0);
    apple = { x: 10, y: 8 };
    jump = false;
    cooldown = chain = chainTime = peak = eatPulse = 0;
    $('view').setAttribute('aria-pressed', String(topView));
    $('controls').hidden = false;
    $('status').hidden = false;
    bestAtStart = store.get('best-' + gm, 0);
    state = 'ready';
    hideScreens();
    KIT.music('arcade-run');
  }

  function input(d) {
    if (state === 'menu' || state === 'over' || state === 'dead') return;
    if (state === 'pause') return;
    const lastD = queue.length ? queue[queue.length - 1] : dir;
    if (d === lastD || d === OPP[lastD]) {
      if (state === 'ready' && d !== OPP[dir]) state = 'play';
      return;
    }
    if (queue.length < 3) queue.push(d);
    if (state === 'ready') state = 'play';
  }

  function step() {
    if (queue.length) {
      dir = queue.shift();
      sfx.turn();
    }
    const head = snake[0];
    let nx = head.x + DIRS[dir][0],
      ny = head.y + DIRS[dir][1];
    if (gm === 'wrap') {
      nx = (nx + COLS) % COLS;
      ny = (ny + ROWS) % ROWS;
    } else if (nx < 0 || nx >= COLS || ny < 0 || ny >= ROWS) {
      die('wall');
      return;
    }
    // A jump raises exactly one grid cell. The following step must land on a free cell.
    if (!jump && rocks.has(key(nx, ny))) return die('rock');
    const eat = apple && apple.x === nx && apple.y === ny;
    const body = grow || eat ? snake : snake.slice(0, -1);
    if (!jump && body.some((p) => !p.air && p.x === nx && p.y === ny)) return die('self');
    prev = snake.slice();
    snake.unshift({ x: nx, y: ny, air: jump });
    if (jump) {
      jump = false;
      cooldown = 3.5;
    }
    if (!eat) {
      if (grow) grow--;
      else snake.pop();
    }
    if (eat) eatApple();
    if (extra && extra.x === nx && extra.y === ny) eatExtra();
  }

  function requestJump() {
    if (state !== 'play' || jump || cooldown > 0) return;
    jump = true;
    KIT.tone(340, 0.18, { to: 940, type: 'sine', vol: 0.06 });
  }

  function eatApple() {
    apples++;
    chain = chainTime > 0 ? Math.min(5, chain + 1) : 1;
    chainTime = 4.5;
    peak = Math.max(peak, chain);
    score += 10 * chain;
    eatPulse = 1;
    sfx.eat(apples);
    stepMs = Math.max(82, stepMs - 2.4);
    if (gm === 'maze' && apples % 8 === 0) {
      loadMaze(++mapIdx);
      KIT.toast($('toast'), T('newMap'));
    }
    apple = freeCell();
    if (!apple && extra) {
      extra = null;
      apple = freeCell();
    }
    if (!apple) return die('win');
    if (!extra && apples % 3 === 0) spawnExtra(apples % 9 === 0 ? 'mush' : apples % 6 === 0 ? 'ice' : 'gold');
  }
  function spawnExtra(kind) {
    const c = freeCell();
    if (!c) return;
    extra = { ...c, kind, life: kind === 'gold' ? 6 : 8, max: kind === 'gold' ? 6 : 8 };
    if (kind === 'gold') KIT.toast($('toast'), T('gold'), '#f6c445');
    sfx.spawn();
  }
  function eatExtra() {
    const e = extra;
    extra = null;
    if (e.kind === 'gold') {
      const pts = Math.max(15, Math.round((50 * e.life) / e.max));
      score += pts;
      grow += 2;
      sfx.gold();
      KIT.toast($('toast'), '+' + pts, '#fff5a0');
    } else if (e.kind === 'mush') {
      const cut = Math.min(3, snake.length - 3);
      snake.length -= cut;
      prev = prev.slice(0, snake.length);
      score += 5;
      sfx.shrink();
      KIT.toast($('toast'), T('shrink'));
    } else {
      slowT = 5;
      sfx.slow();
      KIT.toast($('toast'), T('slow'), '#8fd3f4');
    }
  }

  function die(cause) {
    state = 'dead';
    deathCause = cause;
    prev = snake.slice();
    if (cause === 'win') sfx.gold();
    else sfx.die();
    KIT.stopMusic();
    if (score > store.get('best-' + gm, 0)) store.set('best-' + gm, score);
    setTimeout(showOver, 900);
  }

  function label(id, value) {
    if ($(id).textContent !== String(value)) $(id).textContent = value;
  }
  function draw(now) {
    const menu = state === 'menu',
      t = Math.min(1, acc / curStep());
    const segments = snake.map((p, i) => {
      const q = prev[i] || p;
      const k = Math.hypot(p.x - q.x, p.y - q.y) > 1.1 ? 1 : t;
      const height = menu
        ? 0.15 + 0.08 * Math.sin(now * 0.003 + i)
        : 1.48 * (p.air ? Math.sin((k * Math.PI) / 2) : q.air ? Math.cos((k * Math.PI) / 2) : 0);
      return { x: q.x + (p.x - q.x) * k, y: q.y + (p.y - q.y) * k, height };
    });
    drawIsland({
      segments,
      dir: DIRS[dir],
      apple,
      extra,
      rocks,
      mode: gm,
      time: now / 1000,
      menu,
      top: topView,
      pulse: eatPulse,
      dead: state === 'dead' && deathCause !== 'win',
    });
    if (menu) return;
    label('score', score);
    label('length', snake.length);
    label('best', Math.max(bestAtStart, score));
    label('streak', chainTime > 0 ? '×' + chain : '—');
    $('meter').style.transform = 'scaleX(' + chainTime / 4.5 + ')';
    label(
      'bonus',
      extra
        ? { gold: '🌟', mush: '🍄', ice: '❄️' }[extra.kind] + ' ' + Math.ceil(extra.life) + 's'
        : slowT > 0
          ? '❄️ ' + Math.ceil(slowT) + 's'
          : '',
    );
    label('jump', cooldown > 0 ? cooldown.toFixed(1) + 's' : jump ? '↑' : T('jump'));
    $('jump').disabled = state !== 'play' || cooldown > 0 || jump;
    $('ready').hidden = state !== 'ready';
  }

  // ---------------- 主循环 ----------------
  const curStep = () => stepMs * (slowT > 0 ? 1.6 : 1);
  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (state === 'over' || state === 'pause' || document.hidden) {
      requestAnimationFrame(loop);
      return;
    }
    eatPulse = Math.max(0, eatPulse - dt * 4);
    if (state === 'play') {
      playT += dt;
      cooldown = Math.max(0, cooldown - dt);
      chainTime = Math.max(0, chainTime - dt);
      slowT = Math.max(0, slowT - dt);
      if (extra) {
        extra.life -= dt;
        if (extra.life <= 0) extra = null;
      }
      acc += dt * 1000;
      let guard = 0;
      while (acc >= curStep() && state === 'play' && guard++ < 4) {
        acc -= curStep();
        step();
      }
    }
    draw(now);
    requestAnimationFrame(loop);
  }

  // ---------------- 界面 ----------------
  function hideScreens() {
    ['screen-menu', 'screen-pause', 'screen-over'].forEach((id) => $(id).classList.add('hidden'));
  }
  function showMenu() {
    state = 'menu';
    KIT.stopMusic();
    hideScreens();
    $('controls').hidden = $('status').hidden = $('ready').hidden = true;
    snake = Array.from({ length: 12 }, (_, i) => ({ x: 7.3 - i * 0.73, y: 3.9 - Math.sin(i * 0.76) * 1.12 }));
    prev = snake.slice();
    dir = 'right';
    extra = null;
    apple = { x: 9.94, y: 4.3 };
    rocks = new Set();
    renderMenu();
    $('screen-menu').classList.remove('hidden');
  }
  function renderMenu() {
    document
      .querySelectorAll('#mode-seg button')
      .forEach((b) => b.classList.toggle('on', b.dataset.m === gm));
    document
      .querySelectorAll('#speed-seg button')
      .forEach((b) => b.classList.toggle('on', +b.dataset.s === sp));
    $('mode-desc').textContent = T('modeDesc')[gm];
    $('menu-best').textContent = T('best', store.get('best-' + gm, 0));
  }
  function showOver() {
    if (state !== 'dead') return;
    state = 'over';
    $('over-title').textContent =
      deathCause === 'win'
        ? '🏆 100%'
        : deathCause === 'wall'
          ? T('overWall')
          : deathCause === 'rock'
            ? T('overRock')
            : T('overSelf');
    $('over-record').classList.toggle('hidden', score <= bestAtStart || !score);
    $('over-stats').innerHTML =
      `<span>${T('stScore')}</span><b>${score}</b><span>${T('stLen')}</span><b>${snake.length}</b>` +
      `<span>${T('stApples')}</span><b>${apples}</b><span>${T('stTime')}</span><b>${T('sec', Math.round(playT))}</b>` +
      `<span>${T('combo')}</span><b>×${peak}</b><span>${T('stBest')}</span><b>${Math.max(score, store.get('best-' + gm, 0))}</b>`;
    $('screen-over').classList.remove('hidden');
  }
  function pause(on) {
    if (on && state === 'ready') return showMenu();
    if (on && state === 'play') {
      state = 'pause';
      $('screen-pause').classList.remove('hidden');
      KIT.stopMusic();
    } else if (!on && state === 'pause') {
      state = 'play';
      $('screen-pause').classList.add('hidden');
      KIT.music('arcade-run');
    }
  }

  document.querySelectorAll('#mode-seg button').forEach((b) =>
    b.addEventListener('click', () => {
      gm = b.dataset.m;
      store.set('mode', gm);
      KIT.tone(560, 0.06, { type: 'triangle', vol: 0.05 });
      renderMenu();
    }),
  );
  document.querySelectorAll('#speed-seg button').forEach((b) =>
    b.addEventListener('click', () => {
      sp = +b.dataset.s;
      store.set('speed', sp);
      KIT.tone(500 + sp * 120, 0.06, { type: 'triangle', vol: 0.05 });
      renderMenu();
    }),
  );
  $('btn-start').onclick = newGame;
  $('btn-retry').onclick = newGame;
  $('btn-menu').onclick = showMenu;
  $('btn-quit').onclick = showMenu;
  $('btn-resume').onclick = () => pause(false);

  const KEYS = {
    ArrowUp: 'up',
    ArrowDown: 'down',
    ArrowLeft: 'left',
    ArrowRight: 'right',
    w: 'up',
    s: 'down',
    a: 'left',
    d: 'right',
    W: 'up',
    S: 'down',
    A: 'left',
    D: 'right',
  };
  document.addEventListener('keydown', (e) => {
    if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
    if (e.code === 'KeyE' && !e.repeat) {
      requestJump();
      return;
    }
    const d = KEYS[e.key];
    if (d) {
      if (e.repeat) {
        e.preventDefault();
        return;
      }
      if (state !== 'menu' && state !== 'over') e.preventDefault();
      if (state === 'pause') return;
      input(d);
      return;
    }
    if (e.key === ' ' || e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
      if (state === 'menu' || state === 'over') {
        if (e.key === ' ') {
          e.preventDefault();
          newGame();
        }
        return;
      }
      e.preventDefault();
      pause(state !== 'pause');
    } else if (e.key === 'Enter' && (state === 'menu' || state === 'over')) newGame();
  });
  $('view').onclick = () => {
    topView = !topView;
    store.set('top', topView);
    $('view').setAttribute('aria-pressed', String(topView));
  };
  $('jump').onclick = requestJump;
  $('pause').onclick = () => pause(true);
  window.addEventListener('blur', () => {
    if (state === 'play') pause(true);
  });
  KIT.swipe($('game'), (d) => input(d), 18);
  document.querySelectorAll('#pad button').forEach((b) =>
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const d = b.dataset.d;
      if (d === 'pause') {
        if (state === 'play' || state === 'pause') pause(state !== 'pause');
        return;
      }
      input(d);
    }),
  );
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause(true);
  });

  const syncMute = KIT.mountMute($('btn-mute'));
  KIT.boot(() => {
    syncMute();
    renderMenu();
  });
  showMenu();
  requestAnimationFrame(loop);
})();
