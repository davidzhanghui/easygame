(() => {
  const { say: t, init } = Diorama,
    $ = KIT.$,
    db = KIT.store('sky-farm'),
    sound = init(db),
    island = createIsland(),
    panel = $('panel');
  const txt = (k) => t(FarmText[k]),
    names = FarmText.items.map(t),
    weather = FarmText.weather.map(t);
  const icon = ['🥕', '🌾', '🍓', '🎃', '🌻', '🥚', '🍞', '🍰', '🥧'],
    sky = ['☀️', '⛅', '🌧️', '⛈️', '🌫️'];
  const cost = [2, 4, 8, 14, 20],
    sell = [9, 16, 29, 49, 72, 12, 57, 128, 182],
    duration = [12, 22, 35, 48, 60],
    recipes = [
      [1, 1, 5],
      [2, 2, 5, 1],
      [3, 3, 1, 5],
    ],
    xp = [0, 25, 80, 175, 330, 550, 850, 1200, 1700, 2300];
  function makePlot(seed = null, left = 0, wet = false) {
    return { dug: true, seed, left, wet, total: duration[seed] || 0 };
  }
  function fresh() {
    let plots = Array.from({ length: 56 }, (_, i) =>
      i % 8 < 3 && i < 40
        ? makePlot(0, i < 16 ? 0 : i < 24 ? 6 : 12, i < 24)
        : { dug: i % 8 < 4, seed: null },
    );
    return {
      day: 1,
      hour: 9,
      wx: -1,
      coins: 80,
      xp: 0,
      bag: Array(9).fill(0),
      rows: 4,
      hens: 2,
      eggs: 2,
      lay: 0,
      seed: 0,
      spray: false,
      oven: false,
      plots,
      order: 0,
    };
  }
  let imported = false,
    hover = -1;
  function load() {
    let data = db.get('island-v2');
    if (data?.plots?.length === 56 && data.bag?.length === 9) return data;
    const old = db.get('save');
    let s = fresh();
    if (old?.v !== 1) return s;
    imported = true;
    s.coins = old.coins ?? 80;
    s.xp = old.xp || 0;
    s.hens = old.chickens || 2;
    s.eggs = old.eggs?.length || 0;
    s.spray = !!old.sprinkler;
    s.day = old.day || 1;
    s.hour = old.time ?? 9;
    const list = Object.values(old.plots || {}),
      ids = ['carrot', 'wheat', 'strawberry', 'pumpkin', 'sunflower'];
    s.rows = old.zones?.B || list.length > 42 ? 8 : old.zones?.A || list.length > 28 ? 6 : 4;
    s.seed = Math.max(0, ids.indexOf(old.seed));
    if (old.autoWx === false) s.wx = ['clear', 'cloudy', 'rain', 'storm', 'mist'].indexOf(old.weather);
    const oldDurations = [36, 54, 80, 128, 160];
    let n = 0;
    s.plots = s.plots.map((_, i) => {
      if (i % 8 >= s.rows || !list[n]) return { dug: false, seed: null };
      let p = list[n++],
        id = ids.indexOf(p.crop);
      if (id < 0) return makePlot();
      const progress = (p.stage || 0) / 3 + (p.prog || 0) / oldDurations[id];
      return makePlot(id, duration[id] * Math.max(0, 1 - progress), p.wet || p.stage === 3);
    });
    return s;
  }
  const s = load(),
    save = () => db.set('island-v2', s);
  let lastLvXp = -1, cachedLv = 1, lastOrderHtml = '';
  const lv = () => {
    if (s.xp !== lastLvXp) {
      lastLvXp = s.xp;
      let n = 0; for (let i = 0; i < xp.length; i++) if (xp[i] <= s.xp) n++;
      cachedLv = n;
    }
    return cachedLv;
  };
  const wx = () => (s.wx < 0 ? [1, 0, 2, 0, 4, 3][Math.floor(((s.day - 1) * 24 + s.hour) / 6) % 6] : s.wx);
  const wet = () => [2, 3].includes(wx()) || s.spray;
  const unlocked = (i) => i % 8 < s.rows;
  function order() {
    const item = [0, 5, 1, 0, 2, 1, 5, 3, 4, 2, 1, 3][s.order % 12];
    let id = Math.min(item, lv() - 1, 4);
    if (item === 5) id = 5;
    if (s.oven && lv() >= 2 && s.order % 4 === 3) id = 6 + Math.min(2, Math.max(0, lv() - 2));
    const count = id > 5 ? 1 : id === 5 ? 2 : 3 + (s.order % 3);
    return { id, count, reward: Math.round(sell[id] * count * 1.6) };
  }
  function action(p) {
    return !p.dug ? 'hoe' : p.seed == null ? 'grow' : p.left <= 0 ? 'pick' : !p.wet ? 'water' : 'wait';
  }
  function update(i) {
    island.tile(i, s.plots[i], !unlocked(i));
  }
  function redraw() {
    s.plots.forEach((_, i) => update(i));
  }
  function hud() {
    $('balance').textContent = '🪙 ' + s.coins;
    $('level').textContent = 'Lv. ' + lv();
    $('xp').value = lv() >= xp.length ? 1 : (s.xp - xp[lv() - 1]) / (xp[lv()] - xp[lv() - 1]);
    $('clock').textContent =
      sky[wx()] +
      ' ' +
      txt('day').replace('@', s.day) +
      '　' +
      [Math.floor(s.hour), Math.floor((s.hour % 1) * 60)].map((n) => String(n).padStart(2, '0')).join(':');
    const { id, count, reward } = order();
    const ordHtml =
      '<b>✉　' +
      txt('order') +
      '</b><span>' +
      icon[id] +
      ' ' +
      Math.min(s.bag[id], count) +
      ' / ' +
      count +
      '　🪙 ' +
      reward +
      '</span>';
    if (ordHtml !== lastOrderHtml) { lastOrderHtml = ordHtml; $('order').innerHTML = ordHtml; }
    $('order').classList.toggle('complete', s.bag[id] >= count);
    $('seeds').firstElementChild.textContent = icon[s.seed];
    hint();
  }
  function hint() {
    let label = s.xp === 0 && !imported ? txt('first') : txt('more');
    if (hover >= 0) {
      const p = s.plots[hover],
        act = action(p);
      if (!unlocked(hover)) label = txt('field');
      else if (act === 'grow') label = goods(s.seed) + ' · ' + txt('grow') + '　🪙 ' + cost[s.seed];
      else if (act === 'hoe') label = txt(act);
      else label = goods(p.seed) + ' · ' + (act === 'wait' ? Math.ceil(p.left) + ' s' : txt(act));
    }
    $('tip').textContent = label;
  }
  let timer;
  function toast(message) {
    clearTimeout(timer);
    $('toast').textContent = message;
    $('toast').classList.add('on');
    timer = setTimeout(() => $('toast').classList.remove('on'), 1800);
  }
  function goods(id) {
    return icon[id] + ' ' + names[id];
  }
  function earn(n) {
    let before = lv();
    s.xp += n;
    if (lv() > before) {
      toast('★ Lv. ' + lv() + (lv() <= 5 ? '　' + goods(lv() - 1) : ''));
      sound.fx(550, 0.55, 1420);
    }
  }
  function work(i, expected) {
    if (i < 0 || !unlocked(i)) return;
    let p = s.plots[i],
      act = action(p);
    if (expected && expected !== act) return;
    if (act === 'hoe') {
      p.dug = true;
      sound.noise(0.18, 720);
    }
    if (act === 'grow') {
      if (s.coins < cost[s.seed]) {
        toast(txt('coins'));
        return;
      }
      s.coins -= cost[s.seed];
      s.plots[i] = makePlot(s.seed, duration[s.seed], wet());
      sound.fx(340, 0.14, 190);
    }
    if (act === 'water') {
      p.wet = true;
      sound.noise(0.31, 2100, 0.09);
      sound.fx(880, 0.16, 560, 0.06);
    }
    if (act === 'pick') {
      let id = p.seed;
      s.bag[id]++;
      s.plots[i] = makePlot();
      toast('+1 ' + goods(id));
      earn(3 + id * 2);
      sound.fx(540 + id * 80, 0.25, 1020);
    }
    if (act === 'wait') toast(goods(p.seed) + ' · ' + Math.ceil(p.left) + ' s');
    update(i);
    hud();
    markers();
    save();
  }
  function collect() {
    if (!s.eggs) return;
    toast('+' + s.eggs + ' ' + goods(5));
    s.bag[5] += s.eggs;
    earn(s.eggs);
    s.eggs = 0;
    sound.fx(850, 0.23, 1210);
    hud();
    save();
    markers();
  }
  function open(name) {
    panel.innerHTML = '<header><h2>' + txt(name) + '</h2><button id="close">×</button></header>';
    $('close').onclick = () => panel.close();
    function row(label, button, fn, enabled = true) {
      const div = document.createElement('section'),
        el = document.createElement('button');
      div.innerHTML = '<div>' + label + '</div>';
      el.textContent = button;
      el.disabled = !enabled;
      el.onclick = () => {
        fn();
        sound.fx(490, 0.18, 740);
        hud();
        save();
        markers();
      };
      div.append(el);
      panel.append(div);
    }
    function note(s) {
      const p = document.createElement('p');
      p.textContent = s;
      panel.append(p);
    }
    if (['market', 'build', 'seeds'].includes(name)) note('🪙 ' + s.coins + '　 ·　 Lv. ' + lv());
    if (name === 'seeds')
      duration.forEach((d, i) =>
        row(
          goods(i) + '<small>🪙 ' + cost[i] + '　→　' + sell[i] + '　·　' + d + ' s</small>',
          i >= lv() ? 'Lv. ' + (i + 1) : i === s.seed ? '✓' : txt('grow'),
          () => {
            s.seed = i;
            panel.close();
          },
          i < lv(),
        ),
      );
    if (name === 'market')
      s.bag.forEach((n, i) => {
        if (!n && i > 4 && i !== 5) return;
        row(
          goods(i) + ' × ' + n + '<small>🪙 ' + sell[i] + ' / 1</small>',
          txt('sell') + ' +' + sell[i] * n,
          () => {
            s.coins += sell[i] * n;
            s.bag[i] = 0;
            open(name);
          },
          n > 0,
        );
      });
    if (name === 'order') {
      let { id, count, reward } = order();
      row(
        goods(id) + '　' + s.bag[id] + ' / ' + count + '<small>🪙 ' + reward + '　★ +15 XP</small>',
        txt('send'),
        () => {
          s.bag[id] -= count;
          s.coins += reward;
          island.deliver();
          s.order++;
          panel.close();
          toast('✉　+' + reward + ' 🪙');
          earn(15);
        },
        s.bag[id] >= count,
      );
      row('↻', txt('next'), () => {
        s.order++;
        open(name);
      });
    }
    if (name === 'build') {
      function buy(k, price, owned, fn, extra = '') {
        row(
          txt(k) + extra,
          owned ? txt('used') : '🪙 ' + price,
          () => {
            s.coins -= price;
            fn();
            redraw();
            open(name);
          },
          !owned && s.coins >= price,
        );
      }
      buy('hen', 65 + s.hens * 12, s.hens >= 6, () => s.hens++, '　' + s.hens + '/6');
      buy('field', s.rows === 4 ? 125 : 345, s.rows >= 8, () => (s.rows += 2), '　' + s.rows + '/8');
      buy('oven', 175, s.oven, () => (s.oven = true));
      buy('spray', 480, s.spray, () => (s.spray = true));
    }
    if (name === 'mill') {
      if (!s.oven) row(txt('oven') + ' · 🪙 175', txt('build'), () => open('build'));
      recipes.forEach((recipe, i) => {
        const stock = s.bag.slice(),
          ok = recipe.every((id) => --stock[id] >= 0);
        row(
          goods(i + 6) +
            '　🪙 ' +
            sell[i + 6] +
            '<small>' +
            recipe.map((i) => icon[i]).join(' + ') +
            '</small>',
          txt('ready'),
          () => {
            recipe.forEach((id) => s.bag[id]--);
            s.bag[i + 6]++;
            earn(12);
            open(name);
          },
          ok && s.oven,
        );
      });
      note(txt('trade'));
    }
    if (name === 'cloud') {
      const times = [6, 12, 18, 23];
      row('🕐 ' + $('clock').textContent, '＋', () => {
        if (s.hour >= 23) s.day++;
        s.hour = times.find((h) => h > s.hour) ?? 6;
        hud();
        open(name);
      });
      [txt('auto'), ...weather].forEach((v, i) =>
        row((sky[i - 1] || '↻') + ' ' + v, i - 1 === s.wx ? '✓' : '→', () => {
          s.wx = i - 1;
          panel.close();
        }),
      );
    }
    if (name === 'help') {
      note(txt('guide'));
      note(txt('trade'));
      note(txt('cam'));
      row('↻', txt('reset'), () => {
        if (confirm(txt('confirm'))) {
          Object.assign(s, fresh());
          imported = false;
          redraw();
          panel.close();
          island.reset();
        }
      });
    }
    if (!panel.open) panel.showModal();
  }
  const dock = $('dock');
  for (let [id, symbol] of [
    ['seeds', '🥕'],
    ['market', '🧺'],
    ['mill', '🍞'],
    ['build', '🔨'],
    ['help', '?'],
  ]) {
    let button = document.createElement('button');
    button.id = id;
    button.innerHTML = '<b>' + symbol + '</b>' + txt(id);
    button.onclick = () => open(id);
    dock.append(button);
  }
  $('order').onclick = () => open('order');
  $('clock').onclick = () => open('cloud');
  const controls = {
    focus: island.focus,
    left: () => island.move(-Math.PI / 2),
    right: () => island.move(Math.PI / 2),
    zoom: () => island.move(0, 1.25),
    out: () => island.move(0, 0.8),
    resetCam: island.reset,
  };
  for (const [id, fn] of Object.entries(controls))
    $(id).onclick = () => {
      fn();
      markers();
    };
  addEventListener('keydown', (e) => {
    if (!panel.open) ({ KeyQ: controls.left, KeyE: controls.right, KeyR: island.reset })[e.code]?.();
  });
  const canvas = $('view'),
    points = new Map();
  let drag = null;
  function hit(e) {
    return island.hit(e.clientX, e.clientY);
  }
  canvas.onwheel = (e) => {
    e.preventDefault();
    island.move(0, Math.exp(-e.deltaY * 0.0012));
    markers();
  };
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    points.set(e.pointerId, e);
    if (points.size > 1) {
      drag = null;
      return;
    }
    let i = hit(e);
    drag = {
      i,
      x: e.clientX,
      y: e.clientY,
      act: i >= 0 && unlocked(i) ? action(s.plots[i]) : null,
      seen: new Set(),
    };
  };
  function pinch() {
    let [a, b] = points.values();
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  }
  canvas.onpointermove = (e) => {
    if (!points.has(e.pointerId)) {
      hover = hit(e);
      hint();
      canvas.style.cursor = hover >= 0 ? 'pointer' : 'grab';
      return;
    }
    const prev = points.get(e.pointerId),
      d = points.size === 2 ? pinch() : 0;
    points.set(e.pointerId, e);
    if (d > 1) {
      island.move(0, Math.max(1, pinch()) / d);
      markers();
      return;
    }
    if (!drag) return;
    let i = hit(e);
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) drag.moved = true;
    if (!drag.moved) return;
    if (!drag.act) {
      island.move(0, 1, e.clientX - prev.clientX, e.clientY - prev.clientY);
      markers();
      return;
    }
    for (let k of [drag.i, i])
      if (k >= 0 && !drag.seen.has(k)) {
        drag.seen.add(k);
        work(k, drag.act);
      }
  };
  canvas.onpointerup = (e) => {
    if (drag && !drag.moved && drag.i >= 0) {
      if (unlocked(drag.i)) work(drag.i);
      else open('build');
    }
    drag = null;
    points.delete(e.pointerId);
    island.marker.visible = false;
  };
  canvas.onpointercancel = (e) => {
    points.delete(e.pointerId);
    drag = null;
  };
  canvas.onpointerleave = () => {
    island.marker.visible = false;
    hover = -1;
    hint();
  };
  function pin(label, fn) {
    const b = document.createElement('button');
    b.textContent = label;
    b.onclick = fn;
    $('markers').append(b);
    return b;
  }
  const eggs = pin('', collect),
    drops = s.plots.map((_, i) => pin('💧', () => work(i)));
  function locate(el, x, y, z) {
    const [a, b] = island.project(x, y, z);
    el.style.left = a + 'px';
    el.style.top = b + 'px';
  }
  function markers() {
    eggs.hidden = !s.eggs;
    eggs.textContent = '🥚 × ' + s.eggs;
    eggs.title = txt('collect');
    locate(eggs, 7.3, 2, -2.6);
    drops.forEach((el, i) => {
      el.hidden = action(s.plots[i]) !== 'water' || !unlocked(i);
      if (!el.hidden) locate(el, (i % 8) - 2, 0.58, Math.floor(i / 8) - 1);
    });
  }
  function tick(dt) {
    s.hour += dt / 12;
    if (s.hour >= 24) {
      s.day++;
      s.hour -= 24;
    }
    s.lay += dt;
    if (s.lay >= 32) {
      s.lay %= 32;
      if (s.eggs < s.hens * 3) s.eggs = Math.min(s.hens * 3, s.eggs + s.hens);
    }
    s.plots.forEach((p, i) => {
      if (p.seed == null || p.left <= 0) return;
      const wasWet = p.wet;
      const prevStage = p.left <= 0 ? 4 : 1 + Math.floor((1 - p.left / p.total) * 3);
      if (wet()) p.wet = true;
      if (p.wet) p.left = Math.max(0, p.left - dt);
      const nextStage = p.left <= 0 ? 4 : 1 + Math.floor((1 - p.left / p.total) * 3);
      if (p.wet !== wasWet || nextStage !== prevStage) update(i);
    });
  }
  let last = 0,
    time = 0,
    nextHud = 0,
    nextSave = 0;
  function frame(now) {
    let dt = Math.min(0.2, (now - last) / 1000);
    last = now;
    if (!document.hidden) {
      time += dt;
      tick(dt);
      if (time > nextHud) {
        nextHud = time + 0.3;
        hud();
        markers();
      }
      if (time > nextSave) {
        nextSave = time + 4;
        save();
      }
      island.draw(s, time, wx());
    }
    requestAnimationFrame(frame);
  }
  addEventListener('resize', island.resize);
  addEventListener('pagehide', save);
  KIT.onHide(save);
  document.addEventListener('pointerdown', () => sound.music(true), { once: true });
  save();
  redraw();
  hud();
  markers();
  if (imported) toast(txt('imported'));
  requestAnimationFrame(frame);
})();
