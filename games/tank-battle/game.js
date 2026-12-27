(() => {
  'use strict';
  const { $ } = KIT,
    { t, chapter, places } = TankText,
    M = BattleMaps,
    { Match, power } = Frontline,
    store = KIT.store('amg-tank');
  const draw = BattleArt.render($('game')),
    dialog = $('modal'),
    sheet = $('sheet');
  const num = (n) => String(n).padStart(2, '0'),
    clamp = (n, a, b) => Math.min(b, Math.max(a, n));
  const bounded = (key, fallback, limit) => clamp(parseInt(store.get(key, fallback), 10) || 0, 0, limit);
  const get = (key, initial) => store.get('rail-' + key, initial);
  const save = (key, value) => store.set('rail-' + key, value);
  let count = bounded('players', 1, 2) || 1,
    diff = bounded('diff', 1, 2);
  let unlocked = bounded('rail-unlock', bounded('unlock', 0, 11), 24);
  let selected = bounded('rail-pick', bounded('pick', 0, 11), unlocked);
  let best = bounded('rail-best', bounded('best', 0, 1e9), 1e9);
  let awards = get('medals', []);
  if (!Array.isArray(awards)) awards = [];
  let state = 'lobby',
    match = null,
    custom = false,
    lap = 0,
    carry = [],
    bank = 0,
    mod = 'rapid',
    timer = 0,
    fx = [],
    clock = 0,
    last = 0,
    acc = 0;
  const commands = new Map(),
    pads = [false, false];
  const controls = [
    [['KeyW'], ['KeyD'], ['KeyS'], ['KeyA'], ['Space', 'KeyJ', 'KeyF'], ['KeyK', 'KeyE']],
    [
      ['ArrowUp'],
      ['ArrowRight'],
      ['ArrowDown'],
      ['ArrowLeft'],
      ['Enter', 'NumpadEnter', 'Numpad0', 'Slash', 'Period'],
      ['ShiftRight', 'ShiftLeft'],
    ],
  ];
  const playKeys = new Set(controls.flat(2));
  window.GAME_STR = { zh: { muteTitle: t('muteTitle') } };
  AMG.apply(window.GAME_STR);
  for (const el of document.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t);
  for (const el of document.querySelectorAll('[data-hint]')) {
    el.title = t(el.dataset.hint);
    el.setAttribute('aria-label', el.title);
  }
  $('home').href = '../../?lang=' + AMG.lang;
  $('language').value = AMG.lang;
  $('language').onchange = (e) => AMG.setLang(e.target.value);
  KIT.mountMute($('audio'));
  $('full').hidden = !document.fullscreenEnabled;
  $('full').onclick = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.().catch(() => {});
  };
  document.title = t('name') + ' · ' + t('sub');
  function click() {
    KIT.tone(570, 0.09, { to: 740, type: 'triangle', vol: 0.06 });
  }
  function press(code, on) {
    if (on && !commands.has(code)) commands.set(code, ++sequence);
    else if (!on) commands.delete(code);
  }
  let sequence = 0;
  function reset() {
    commands.clear();
    $('pad').querySelector('i').style.transform = 'translate(-50%,-50%)';
    for (const el of document.querySelectorAll('#touch button')) el.classList.remove('held');
  }
  function profile() {
    for (const [i, b] of [...$('squad').children].entries()) b.setAttribute('aria-pressed', count === i + 1);
    for (const [i, b] of [...$('difficulty').children].entries()) b.setAttribute('aria-pressed', diff === i);
    $('current').innerHTML =
      '<b>' +
      num(selected + 1) +
      ' / 25</b>　' +
      chapter[Math.floor(selected / 5)][0] +
      ' · ' +
      places[selected];
    $('record').innerHTML = t('best') + '　<b>' + String(best).padStart(6, '0') + '</b>';
  }
  for (const [i, b] of [...$('squad').children].entries())
    b.onclick = () => {
      count = i + 1;
      store.set('players', count);
      profile();
      click();
    };
  for (const [i, b] of [...$('difficulty').children].entries())
    b.onclick = () => {
      diff = i;
      store.set('diff', i);
      profile();
      click();
    };
  function lobby() {
    if (dialog.open) dialog.close();
    KIT.stopMusic();
    state = 'lobby';
    custom = false;
    match = null;
    reset();
    $('lobby').hidden = false;
    $('battle').hidden = true;
    profile();
  }
  function make(tag, text, parent = sheet) {
    const el = document.createElement(tag);
    el.textContent = text;
    parent.append(el);
    return el;
  }
  function button(name, fn, parent = sheet, id = '') {
    const b = make('button', name, parent);
    if (id) b.id = id;
    b.onclick = () => {
      click();
      fn();
    };
    return b;
  }
  function modal(title, close) {
    sheet.replaceChildren();
    make('h2', title).id = 'heading';
    if (close) {
      const b = button('×', close, sheet, 'close');
      b.title = t('close');
      b.setAttribute('aria-label', t('close'));
    }
    dialog.showModal();
  }
  $('manual').onclick = () => {
    modal(t('guide'), () => dialog.close());
    make('p', t('rules'));
    make('p', t('keys') + '\n' + t('touch'));
    make('p', t('detail'));
    make('h3', t('strategy'));
    make('p', power.map((key, i) => ['★', 'S', '+', 'Ⅱ', 'B', '1UP'][i] + ' ' + t(key)).join('　'));
    make('p', '★ ' + t('medals'));
  };
  $('stages').onclick = () => {
    modal(t('level'), () => dialog.close());
    for (let i = 0; i < 5; i++) {
      make('h3', num(i + 1) + ' / ' + chapter[i][0] + '　·　' + chapter[i][1]);
      const row = make('div', '');
      row.className = 'missions';
      for (let j = 0; j < 5; j++) {
        const k = i * 5 + j,
          stars = clamp(+awards[k] || 0, 0, 3);
        const b = button(
          num(k + 1),
          () => {
            selected = k;
            save('pick', k);
            profile();
            dialog.close();
          },
          row,
          'stage-' + k,
        );
        b.title = places[k];
        b.disabled = k > unlocked;
        b.setAttribute('aria-pressed', k === selected);
        make('small', b.disabled ? '×' : '★'.repeat(stars) + '☆'.repeat(3 - stars), b);
      }
    }
    make('p', t('medals'));
  };
  function alertText(text, seconds = 1.45) {
    $('alert').textContent = text;
    timer = seconds;
  }
  function world(edit) {
    $('lobby').hidden = true;
    $('battle').hidden = false;
    $('battle').classList.toggle('editor', edit);
    $('tools').hidden = !edit;
    $('stats').hidden = edit;
    $('pause').hidden = edit;
    $('alert').textContent = '';
    timer = 0;
    reset();
    fx = [];
  }
  function begin() {
    if (dialog.open) dialog.close();
    world(false);
    state = 'play';
    last = performance.now();
    acc = 0;
    match = new Match({
      players: count,
      difficulty: diff,
      level: custom ? 0 : selected,
      loadouts: carry,
      map: custom ? draft : null,
      seed: Math.floor(Math.random() * 2 ** 32),
      loop: lap,
    });
    const [region, boss, story] = chapter[match.chapter];
    $('title').textContent = custom ? t('custom') : num(selected + 1) + '　' + places[selected];
    $('zone').textContent = custom
      ? t('test')
      : region + (match.night ? ' · ' + t('night') : '') + (lap ? ' · ×' + (lap + 1) : '');
    $('intelTitle').textContent = match.bossRound ? t('boss') + ' · ' + boss : region;
    $('objective').textContent = custom ? t('rules') : story;
    $('dispatch').textContent = custom ? '' : dispatches[selected];
    $('mobileBrief').textContent = custom ? t('strategy') : dispatches[selected];
    $('roster').replaceChildren();
    for (let i = 0; i < match.total; i++) {
      const icon = make('i', '', $('roster'));
      icon.className = match.kind(i) === 5 ? 'chief' : '';
    }
    $('kb').textContent = t('keys');
    alertText(t('wave') + ' 1 / 3', 1.2);
    KIT.music('tank-march');
    hud();
    draw(match, clock);
  }
  function launch(test = false) {
    custom = test;
    carry = [];
    lap = bank = 0;
    begin();
  }
  $('btn-start').onclick = () => launch();
  function resume() {
    if (state !== 'paused') return;
    dialog.close();
    reset();
    last = performance.now();
    acc = 0;
    state = 'play';
    KIT.music('tank-march');
  }
  function pause() {
    if (state !== 'play') return;
    KIT.stopMusic();
    reset();
    state = 'paused';
    modal(t('paused'), resume);
    make('p', custom ? t('custom') : chapter[match.chapter][2] + '\n' + dispatches[selected]);
    make('p', t('keys'));
    button(t('resume'), resume, sheet, 'resume').className = 'gold';
    button(t('retry'), begin, sheet, 'retry');
    button(t(custom ? 'edit' : 'menu'), custom ? editor : lobby, sheet, 'quit');
  }
  $('pause').onclick = pause;
  dialog.oncancel = (e) => {
    e.preventDefault();
    if (state === 'paused') resume();
    else if (state === 'lobby') dialog.close();
  };
  function finish() {
    state = 'result';
    KIT.stopMusic();
    reset();
    const won = match.state === 'win',
      final = won && !custom && selected === 24;
    const total = bank + match.score;
    if (!custom) {
      best = Math.max(best, total);
      save('best', best);
      if (won) {
        unlocked = Math.max(unlocked, Math.min(24, selected + 1));
        save('unlock', unlocked);
        awards[selected] = Math.max(+awards[selected] || 0, match.stars);
        save('medals', awards);
        save('pick', Math.min(selected + 1, 24));
      }
    }
    if (won) KIT.arp([554, 698, 932, 1108], 0.094, { dur: 0.34 });
    else KIT.tone(316, 0.84, { type: 'sawtooth', to: 43, vol: 0.11 });
    modal(t(final ? 'end' : won ? 'win' : match.state === 'base' ? 'down' : 'lost'));
    if (won) {
      make('div', '★'.repeat(match.stars) + '☆'.repeat(3 - match.stars)).className = 'stars';
      make('p', t('medals'));
    }
    make(
      'p',
      t('score') +
        '　' +
        total +
        '　·　' +
        match.kills +
        ' / ' +
        match.total +
        '　·　' +
        Math.ceil(match.time) +
        ' s',
    );
    if (count === 2) make('p', match.players.map((p) => 'P' + (p.id + 1) + '　' + p.score).join('　/　'));
    if (final) make('p', t('final'));
    else if (won && !custom)
      make('p', chapter[Math.floor((selected + 1) / 5)][2] + ' ' + dispatches[selected + 1]);
    if (won && !custom) {
      make('h3', t('upgrade'));
      const options = make('div', '');
      options.className = 'pair';
      function highlight() {
        for (const el of options.children) el.setAttribute('aria-pressed', el.id === mod);
      }
      for (const key of ['rapid', 'pierce', 'turbo'])
        button(
          t(key),
          () => {
            mod = key;
            highlight();
          },
          options,
          key,
        );
      highlight();
      button(
        t(final ? 'replay' : 'next'),
        () => {
          carry = match.players.map((p) => ({ rank: p.rank, mod }));
          bank = total;
          if (final) {
            lap++;
            selected = 0;
          } else selected++;
          save('pick', selected);
          begin();
        },
        sheet,
        'next',
      ).className = 'gold';
    }
    button(t('retry'), begin, sheet, 'retry');
    button(
      t(custom ? 'edit' : 'menu'),
      () => {
        if (custom) editor();
        else {
          if (won && !final) selected++;
          lobby();
        }
      },
      sheet,
      'quit',
    );
  }
  const _hudCache = { counter: '', base: '', baseCol: '', team: '', charge: -1, ready: false, kills: -1, skill: '' };
  function hud() {
    const m = match;
    const boss = m.enemies.find((e) => e.kind === 5);
    const cntTxt = boss
      ? chapter[m.chapter][1] + '　' + boss.hp + '/' + boss.max
      : t('wave') + ' ' + (m.wave + 1) + '/3　' + t('enemies') + ' ' + (m.total - m.kills);
    if (_hudCache.counter !== cntTxt) { _hudCache.counter = cntTxt; $('counter').textContent = cntTxt; }
    const baseTxt = '▮'.repeat(m.base) + '▯'.repeat(m.baseMax - m.base);
    if (_hudCache.base !== baseTxt) { _hudCache.base = baseTxt; $('base').textContent = baseTxt; }
    const baseCol = m.base <= 1 ? '#ff7762' : '';
    if (_hudCache.baseCol !== baseCol) { _hudCache.baseCol = baseCol; $('base').style.color = baseCol; }
    const teamHtml =
      m.players.map((p) => '<div>P' + (p.id + 1) + ' ×' + p.lives + '　★' + p.rank + '</div>').join('') +
      '<div>' +
      String(bank + m.score).padStart(6, '0') +
      '</div>';
    if (_hudCache.team !== teamHtml) { _hudCache.team = teamHtml; $('team').innerHTML = teamHtml; }
    if (_hudCache.charge !== m.charge) { _hudCache.charge = m.charge; $('charge').value = m.charge; }
    const ready = m.charge >= 100;
    if (_hudCache.ready !== ready) { _hudCache.ready = ready; $('pulse').classList.toggle('ready', ready); }
    if (_hudCache.kills !== m.kills) {
      _hudCache.kills = m.kills;
      const kids = $('roster').children;
      for (let i = 0; i < kids.length; i++) kids[i].classList.toggle('dead', i < m.kills);
    }
    const combo = m.comboTime > 0 && m.combo > 1 ? '　×' + m.combo : '';
    const skillTxt = t('pulse') + ' ' + Math.floor(m.charge) + '%' + combo;
    if (_hudCache.skill !== skillTxt) { _hudCache.skill = skillTxt; $('skill').firstElementChild.textContent = skillTxt; }
  }
  function event(ev) {
    const x = 16 + ev.x * 32,
      y = 16 + ev.y * 32;
    const burst = (n, colors, speed, life) => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2,
          k = Math.random() * speed;
        fx.push({
          x,
          y,
          vx: k * Math.cos(a),
          vy: k * Math.sin(a),
          age: 0,
          life: life * (0.6 + Math.random() * 0.4),
          color: colors[i % colors.length],
          size: n > 12 ? 8 : 4,
        });
      }
    };
    const ring = (v, color) => fx.push({ x, y, ring: v, life: 0.43, age: 0, color });
    const text = (value) =>
      fx.push({
        x: clamp(x, 36, 380),
        y: clamp(y - 8, 30, 392),
        life: 1,
        age: 0,
        text: value,
        color: '#ffe683',
      });
    switch (ev.type) {
      case 'shot':
        KIT.tone(ev.detail ? 190 : 126, 0.145, { to: 43, type: 'triangle', vol: ev.detail ? 0.19 : 0.08 });
        KIT.noise(0.11, { lp: ev.detail ? 1550 : 700, vol: 0.09 });
        break;
      case 'wall':
      case 'spark':
      case 'hit':
        burst(7, ['#ffd775', '#d67f44', '#eee1af'], 52, 0.21);
        KIT.noise(0.085, { lp: 2600, vol: 0.05 });
        break;
      case 'boom':
      case 'blast':
        burst(25, ['#ff742f', '#ffb12f', '#ffe894', '#914c3f', '#302932'], 84, 0.44);
        ring(68, '#ff9637');
        if (ev.detail) text('+' + ev.detail);
        KIT.noise(0.46, { lp: 860, vol: 0.35 });
        KIT.tone(130, 0.37, { to: 26, vol: 0.24 });
        break;
      case 'base':
        alertText(t('danger'), 0.85);
        KIT.tone(412, 0.33, { type: 'square', to: 122, vol: 0.07 });
        break;
      case 'wave':
        alertText(t('wave') + ' ' + ev.detail + ' / 3', 1);
        break;
      case 'pickup':
        text(t(ev.detail));
        KIT.arp([535, 890, 1060], 0.06);
        break;
      case 'pulse':
        ring(900, '#87fff2');
        KIT.tone(1220, 0.54, { to: 68, vol: 0.18 });
        break;
      case 'boss':
        alertText(t('boss') + ' · ' + chapter[match.chapter][1], 1.24);
        KIT.tone(90, 0.85, { to: 248, type: 'sawtooth', vol: 0.08 });
        break;
      case 'alarm':
        text(t('dodge'));
        KIT.tone(780, 0.21, { to: 590, type: 'square', vol: 0.05 });
        break;
    }
  }
  function input(id) {
    const order = [-1, -1, -1, -1, -1, -1];
    for (let k = 0; k < 6; k++) {
      const codes = [...controls[id][k], 'pad' + id + k];
      if (id === 0) {
        codes.push('touch' + k);
        if (count === 1) codes.push(...controls[1][k]);
      }
      order[k] = Math.max(...codes.map((code) => commands.get(code) || -1));
    }
    const recent = Math.max(...order.slice(0, 4));
    return { d: recent < 0 ? -1 : order.indexOf(recent), fire: order[4] > 0, pulse: order[5] > 0 };
  }
  document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'SELECT' || e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.code;
    if (state === 'play' && playKeys.has(k)) e.preventDefault();
    if (e.repeat) return;
    if (k === 'Escape' || k === 'KeyP') {
      if (state === 'play') {
        e.preventDefault();
        pause();
      } else if (state === 'paused') {
        e.preventDefault();
        resume();
      } else if (state === 'edit') lobby();
      return;
    }
    if (state === 'edit' && /^[0-5]$/.test(e.key)) choose(+e.key);
    if (
      state === 'lobby' &&
      !dialog.open &&
      e.target.tagName !== 'BUTTON' &&
      (k === 'Enter' || k === 'Space')
    ) {
      e.preventDefault();
      launch();
      return;
    }
    if (state === 'play' && playKeys.has(k)) press(k, true);
  });
  addEventListener('keyup', (e) => press(e.code, false));
  addEventListener('blur', pause);
  KIT.onHide(pause);
  function gamepad() {
    let list = [];
    try {
      list = navigator.getGamepads?.() || [];
    } catch {}
    for (let id = 0; id < 2; id++) {
      const p = list[id],
        hit = (n) => !!p?.buttons[n]?.pressed;
      const left = p?.axes[0] || 0,
        top = p?.axes[1] || 0;
      const start = hit(9);
      if (start && !pads[id]) {
        if (state === 'play') pause();
        else if (state === 'paused') resume();
        else if (state === 'lobby' && !dialog.open) launch();
      }
      pads[id] = start;
      const held = [
        hit(12) || top < -0.5,
        hit(15) || left > 0.5,
        hit(13) || top > 0.5,
        hit(14) || left < -0.5,
        hit(0) || hit(2),
        hit(1) || hit(3),
      ];
      held.forEach((on, i) => press('pad' + id + i, state === 'play' && on));
    }
  }
  function track(el, change) {
    let pointer = null;
    el.onpointerdown = (e) => {
      if (state !== 'play' || pointer !== null) return;
      e.preventDefault();
      pointer = e.pointerId;
      el.setPointerCapture(pointer);
      change(e);
    };
    el.onpointermove = (e) => {
      if (e.pointerId === pointer) change(e);
    };
    el.onlostpointercapture = (e) => {
      if (e.pointerId === pointer) {
        pointer = null;
        change(null);
      }
    };
  }
  track($('pad'), (e) => {
    const r = $('pad').getBoundingClientRect();
    const x = e ? e.clientX - r.left - r.width / 2 : 0,
      y = e ? e.clientY - r.top - r.height / 2 : 0;
    const d = Math.hypot(x, y) < 8 ? -1 : Math.abs(x) > Math.abs(y) ? (x > 0 ? 1 : 3) : y > 0 ? 2 : 0;
    for (let i = 0; i < 4; i++) press('touch' + i, d === i);
    const scale = Math.min(1, (r.width * 0.24) / (Math.hypot(x, y) || 1));
    $('pad').querySelector('i').style.transform =
      'translate(-50%,-50%) translate(' + x * scale + 'px,' + y * scale + 'px)';
  });
  for (const [i, key] of ['fire', 'pulse'].entries())
    track($(key), (e) => {
      press('touch' + (4 + i), !!e);
      $(key).classList.toggle('held', !!e);
    });
  // Workshop drafts are separate from live battles and legacy custom maps.
  const prior = get('draft', store.get('custom', ''));
  let draft =
    typeof prior === 'string' && /^[0-5]{676}$/.test(prior)
      ? M.protect(Uint8Array.from(prior, Number))
      : M.make(0);
  let brush = 1,
    size = 2,
    undo = [],
    pointer = null,
    erasing = false;
  function snapshot() {
    undo.push(draft.slice());
    if (undo.length > 60) undo.shift();
  }
  function preview() {
    draw({ map: draft, chapter: 0, base: 3, baseMax: 3 }, 0, [], true);
    $('undo').disabled = !undo.length;
    $('size').textContent = t('size') + ' ' + size + '×' + size;
    save('draft', draft.join(''));
  }
  function choose(k) {
    brush = k;
    [...$('brushes').children].forEach((b, i) => b.setAttribute('aria-pressed', k === i));
  }
  t('brushes')
    .split(' ')
    .forEach((v, i) => {
      const b = button('', () => choose(i), $('brushes'), 'brush-' + i);
      const sw = make('i', '', b);
      sw.style.setProperty('--swatch', ['#465356', '#d97745', '#becbd2', '#2b91d5', '#78bf4b', '#adfaff'][i]);
      b.append(v);
    });
  function editor() {
    if (dialog.open) dialog.close();
    custom = true;
    state = 'edit';
    world(true);
    KIT.stopMusic();
    $('title').textContent = t('edit');
    $('zone').textContent = t(count === 1 ? 'single' : 'coop');
    $('counter').textContent = '13 × 13';
    choose(brush);
    preview();
  }
  function paint(e) {
    const r = $('game').getBoundingClientRect(),
      x = Math.floor(((e.clientX - r.left) * 26) / r.width / size) * size,
      y = Math.floor(((e.clientY - r.top) * 26) / r.height / size) * size;
    if (x < 0 || y < 0 || x >= 26 || y >= 26) return;
    for (let j = y; j < y + size; j++)
      for (let i = x; i < x + size; i++) if (!M.locked(i, j)) draft[i + j * 26] = erasing ? 0 : brush;
    preview();
  }
  $('game').oncontextmenu = (e) => e.preventDefault();
  $('game').onpointerdown = (e) => {
    if (state !== 'edit' || pointer !== null) return;
    pointer = e.pointerId;
    erasing = e.button === 2;
    $('game').setPointerCapture(pointer);
    snapshot();
    paint(e);
  };
  $('game').onpointermove = (e) => {
    if (state === 'edit' && pointer === e.pointerId) paint(e);
  };
  $('game').onlostpointercapture = () => (pointer = null);
  $('size').onclick = () => {
    size = 3 - size;
    preview();
  };
  $('clear').onclick = () => {
    snapshot();
    draft = M.protect(new Uint8Array(676));
    preview();
  };
  $('random').onclick = () => {
    snapshot();
    draft = M.make(Math.floor(Math.random() * M.count));
    preview();
  };
  $('undo').onclick = () => {
    if (undo.length) draft = undo.pop();
    preview();
  };
  $('test').onclick = () => {
    if (!M.valid(draft)) {
      alertText(t('invalid'), 3);
      return;
    }
    launch(true);
  };
  $('exit').onclick = lobby;
  $('workshop').onclick = editor;
  let nextHud = 0;
  function loop(now) {
    const elapsed = clamp((now - last) / 1000, 0, 0.12);
    last = now;
    clock += elapsed;
    gamepad();
    if (state === 'play') {
      acc += elapsed;
      const cmds = match.players.map((p) => input(p.id));
      while (acc >= Frontline.step && match.state === 'play') {
        match.tick(cmds);
        acc -= Frontline.step;
        match.events.forEach(event);
      }
      fx = fx.filter((p) => (p.age += elapsed) < p.life);
      draw(match, clock, fx);
      if (clock >= nextHud || match.state !== 'play') {
        hud();
        nextHud = clock + 0.09;
      }
      if (match.state !== 'play') finish();
    }
    if (timer > 0 && (state === 'play' || state === 'edit') && (timer -= elapsed) <= 0)
      $('alert').textContent = '';
    requestAnimationFrame(loop);
  }
  lobby();
  requestAnimationFrame(loop);
})();
