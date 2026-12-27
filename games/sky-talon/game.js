(() => {
  'use strict';
  const $ = KIT.$,
    data = KIT.store('sky-talon-v1'),
    sound = flightAudio(),
    ctx = $('hud').getContext('2d');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
    pad = (n) => String(n).padStart(2, '0');
  const maxHull = 200;
  const hullText = () => game.hp + ' / ' + maxHull;
  const weapons = [
    { kills: 0, interval: 0.094, color: '#40efff' },
    { kills: 4, interval: 0.075, color: '#60ffae' },
    { kills: 9, interval: 0.075, color: '#92baff' },
    { kills: 15, interval: 0.075, color: '#e49bff' },
    { kills: 22, interval: 0.075, color: '#ffb84d' },
  ];
  const weaponName = () => 'LV.' + (game.tier + 1) + '  ' + t('gun' + game.tier);
  // Formation codes: scout 0, interceptor 1, heavy 2, flagship 3, dive drone 4.
  const flights = [
    ['000', '0000', '10101', '444', '02020', '11011', '3'],
    ['01010', '11111', '20102', '44444', '102201', '14141', '21212', '3'],
    ['101101', '20202', '211112', '444444', '121212', '22022', '414414', '212212', '3'],
    ['21112', '101101', '22422', '141141', '212212', '422224', '112211', '241142', '222222', '3'],
    ['121212', '440044', '202202', '214412', '411114', '212121', '224422', '141414', '211112', '242242', '3'],
    [
      '211112',
      '214412',
      '242242',
      '414414',
      '121212',
      '222222',
      '144441',
      '212212',
      '422224',
      '441144',
      '222222',
      '3',
    ],
  ];
  const lastMission = flights.length - 1;
  const scores = flights.map((_, i) => Math.max(0, Number(data.get('score' + i, 0)) || 0));
  function unlocked() {
    const first = scores.findIndex((score) => !score);
    return first < 0 ? lastMission : first;
  }
  let stage = clamp(Math.trunc(Number(data.get('mission', 0))) || 0, 0, unlocked());
  let mode = 'menu',
    enabled = data.get('audio', true),
    scene,
    game,
    frame = 0,
    previous = 0,
    width,
    height,
    aspect,
    unit;
  const keys = new Set(),
    coarse = matchMedia('(pointer:coarse)'),
    reduced = matchMedia('(prefers-reduced-motion:reduce)');
  let pointer = null;
  const sector = (i) => pad(i + 1) + '  /  ' + t('stage' + i);
  function label(id, text) {
    $(id).title = text;
    $(id).setAttribute('aria-label', text);
  }
  function updateMenu() {
    document.documentElement.lang = AMG.lang;
    document.querySelectorAll('[data-t]').forEach((el) => (el.textContent = t(el.dataset.t)));
    $('home').href = '../../?lang=' + AMG.lang;
    $('language').value = AMG.lang;
    $('sector').textContent = sector(stage);
    $('record').textContent = String(Math.max(...scores)).padStart(6, '0');
    $('sound')
      .querySelector('use')
      .setAttribute('href', enabled ? '#volume' : '#mute');
    $('sound').setAttribute('aria-pressed', enabled);
    for (const id of ['sound', 'full', 'language', 'pauseBtn'])
      label(id, t({ language: 'lang', pauseBtn: 'pause' }[id] || id));
    $('full').hidden = !document.fullscreenEnabled;
  }
  window.__refreshLang = updateMenu;
  $('language').onchange = (e) => AMG.setLangLive(e.target.value);
  $('full').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {}
  };
  function toggle() {
    enabled = !enabled;
    data.set('audio', enabled);
    sound.sync(enabled, mode === 'play');
    sound.play('click');
    updateMenu();
  }
  $('sound').onclick = toggle;
  function dialog(title, body, actions = [], dismiss = true) {
    const panel = $('panel');
    $('inside').innerHTML =
      '<h2 id="heading">' +
      title +
      '</h2>' +
      (dismiss
        ? '<button id="dismiss" aria-label="' + t('close') + '"><svg><use href="#close"/></svg></button>'
        : '') +
      body +
      actions
        .map(
          ([key], i) =>
            '<button class="action ' +
            (!i ? 'primary' : '') +
            '" id="do-' +
            key +
            '">' +
            t(key) +
            '</button>',
        )
        .join('');
    if (dismiss) $('dismiss').onclick = closeDialog;
    for (const [key, fn] of actions) $('do-' + key).onclick = fn;
    if (!panel.open) panel.showModal();
    panel.scrollTop = 0;
    if (actions.length) $('do-' + actions[0][0]).focus({ preventScroll: true });
  }
  function closeDialog() {
    if (mode === 'pause') resume();
    else if (mode === 'menu') $('panel').close();
  }
  $('panel').oncancel = (e) => {
    e.preventDefault();
    closeDialog();
  };
  const row = (a, b) => '<div class="row"><span>' + t(a) + '</span><strong>' + b + '</strong></div>';
  $('selectStage').onclick = () => {
    dialog(
      t('stages'),
      scores
        .map(
          (score, i) =>
            '<button class="stage action" style="--img:url(sky' +
            i +
            '.webp)" ' +
            (i > unlocked() ? 'disabled' : '') +
            '><div><small>MISSION ' +
            pad(i + 1) +
            '</small>' +
            t('stage' + i) +
            '</div><em>' +
            (i > unlocked()
              ? t('locked')
              : score
                ? (data.get('rank' + i, '') + '  ' + score).replace(/[^SABC 0-9]/g, '')
                : '›') +
            '</em></button>',
        )
        .join(''),
    );
    document.querySelectorAll('.stage').forEach(
      (el, i) =>
        (el.onclick = () => {
          stage = i;
          start();
        }),
    );
  };
  $('help').onclick = () =>
    dialog(
      t('help'),
      '<p>' +
        t('guide') +
        '</p>' +
        row('aim', t('move')) +
        row('strafe', 'A / D') +
        row('shoot', t('fire')) +
        row('missile', t('missilekey')) +
        row('roll', 'Space') +
        row('pause', 'Esc / P') +
        '<p>' +
        t('touch') +
        '</p><p>' +
        t('items') +
        '</p><p>' +
        t('upgrade') +
        '</p>',
      [['start', start]],
    );
  function menu() {
    cancelAnimationFrame(frame);
    clearInput();
    mode = 'menu';
    $('panel').close();
    $('play').hidden = true;
    $('hangar').hidden = false;
    sound.sync(enabled, false);
    updateMenu();
    $('start').focus({ preventScroll: true });
  }
  function resize() {
    width = innerWidth;
    height = innerHeight;
    aspect = width / height;
    unit = Math.min(width, height);
    const r = Math.min(devicePixelRatio || 1, 2);
    $('hud').width = width * r;
    $('hud').height = height * r;
    ctx.setTransform(r, 0, 0, r, 0, 0);
    scene.resize(width, height);
  }
  function start() {
    $('panel').close();
    try {
      if (!scene) scene = createFlightScene($('world'));
      resize();
      scene.reset(stage);
    } catch (error) {
      console.error(error);
      mode = 'error';
      dialog(
        'WebGL',
        t('error'),
        [
          ['reload', () => location.reload()],
          ['menu', menu],
        ],
        false,
      );
      return;
    }
    data.set('mission', stage);
    clearInput();
    game = {
      player: { x: 0, y: -0.54 },
      aim: { x: 0, y: 0 },
      hp: maxHull,
      tier: 0,
      volley: 0,
      arcs: [],
      inv: 0,
      roll: 0,
      spin: 0,
      bank: 0,
      rollCD: 0,
      missileCD: 0,
      time: 0,
      wave: 0,
      delay: 1.5,
      boost: 0,
      shot: 0,
      score: 0,
      kills: 0,
      combo: 0,
      best: 0,
      chain: 0,
      enemies: [],
      shots: [],
      bullets: [],
      bursts: [],
      items: [],
      beam: null,
      ending: 0,
      flash: 0,
      notice: '',
      notify: 0,
      hit: 0,
    };
    $('hangar').hidden = true;
    $('play').hidden = false;
    $('play').style.backgroundImage = 'url(sky' + stage + '.webp)';
    resume();
    sound.play('roll');
  }
  function clearInput() {
    keys.clear();
    pointer = null;
  }
  function pause() {
    if (mode !== 'play') return;
    mode = 'pause';
    clearInput();
    cancelAnimationFrame(frame);
    sound.sync(enabled, false);
    dialog(
      t('paused'),
      row('current', sector(stage)) +
        row('score', game.score) +
        row('hull', hullText()) +
        row('weapon', weaponName()),
      [
        ['resume', resume],
        ['retry', start],
        ['menu', menu],
      ],
    );
  }
  function resume() {
    $('panel').close();
    mode = 'play';
    previous = performance.now();
    sound.sync(enabled, true);
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(loop);
  }
  function finish(win) {
    mode = 'result';
    clearInput();
    sound.sync(enabled, false);
    const g = game;
    const total = flights[stage].join('').length;
    const rank =
      g.kills === total && g.hp >= maxHull * 0.75
        ? 'S'
        : g.kills >= total * 0.85
          ? 'A'
          : g.kills >= total * 0.6
            ? 'B'
            : 'C';
    if (win) {
      g.score += Math.round((g.hp / maxHull) * 1000);
      if (g.score > scores[stage]) data.set('rank' + stage, rank);
      scores[stage] = Math.max(scores[stage], g.score);
      data.set('score' + stage, scores[stage]);
    }
    sound.play(win ? 'win' : 'loss');
    const actions = [
      ['retry', start],
      ['menu', menu],
    ];
    if (win && stage < lastMission)
      actions.unshift([
        'next',
        () => {
          stage++;
          start();
        },
      ]);
    dialog(
      t(win ? (stage === lastMission ? 'final' : 'win') : 'loss'),
      row('current', sector(stage)) +
        row('score', g.score) +
        row('kills', g.kills + ' / ' + total) +
        (win ? row('rank', rank) : '') +
        row('combo', g.best) +
        row('weapon', weaponName()) +
        row('hull', hullText()),
      actions,
      false,
    );
  }
  $('start').onclick = start;
  $('pauseBtn').onclick = pause;
  KIT.onHide(pause);
  window.addEventListener('blur', pause);
  window.addEventListener('resize', () => {
    if (scene && game && mode !== 'menu' && mode !== 'error') {
      resize();
      draw();
    }
  });
  $('world').addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    pause();
    mode = 'error';
    dialog('WebGL', t('error'), [['reload', () => location.reload()]], false);
  });
  function move(e) {
    if (e.pointerId === pointer && e.pointerType === 'mouse' && !(e.buttons & 1)) pointer = null;
    if (mode !== 'play' || (e.pointerType !== 'mouse' && e.pointerId !== pointer)) return;
    game.aim.x = clamp((e.clientX / width) * 2 - 1, -0.95, 0.95);
    game.aim.y = clamp(1 - (e.clientY / height) * 2 + (e.pointerType === 'touch' ? 0.14 : 0), -0.87, 0.87);
  }
  $('hud').onpointermove = move;
  $('hud').onpointerdown = (e) => {
    if (mode !== 'play') return;

    if (e.button !== 0 || pointer !== null) return;
    pointer = e.pointerId;
    e.target.setPointerCapture(pointer);
    move(e);
    fire();
  };
  // Mouse chords do not fire a second pointerdown while the cannon is held.
  $('hud').onmousedown = (e) => {
    if (e.button === 2) missiles();
  };
  $('play').oncontextmenu = (e) => e.preventDefault();
  $('hud').onlostpointercapture =
    $('hud').onpointercancel =
    $('hud').onpointerup =
      (e) => {
        if (e.pointerId === pointer) pointer = null;
      };
  $('roll').onpointerdown = roll;
  $('rocket').onpointerdown = missiles;
  document.addEventListener('keyup', (e) => keys.delete(e.code));
  document.addEventListener('keydown', (e) => {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code === 'KeyM' && e.target.tagName !== 'SELECT') {
      toggle();
      return;
    }
    if (mode === 'pause' && e.code === 'KeyP') {
      resume();
      return;
    }
    if (mode !== 'play') return;
    if (['Escape', 'KeyP'].includes(e.code)) {
      e.preventDefault();
      pause();
      return;
    }
    if (
      ![
        'Space',
        'ArrowLeft',
        'ArrowRight',
        'ArrowUp',
        'ArrowDown',
        'KeyW',
        'KeyA',
        'KeyS',
        'KeyD',
        'KeyJ',
        'KeyE',
      ].includes(e.code)
    )
      return;
    e.preventDefault();
    keys.add(e.code);
    if (e.code === 'Space') roll();
    if (e.code === 'KeyE') missiles();
    if (e.code === 'KeyJ') fire();
  });
  function roll() {
    const g = game;
    if (mode !== 'play' || g.ending || g.rollCD > 0) return;
    g.inv = 0.86;
    g.spin = 0.63;
    g.rollCD = 2.7;
    sound.play('roll');
  }
  function say(msg) {
    game.notice = msg;
    game.notify = 1.45;
  }
  function burst(x, y, size, color) {
    const g = game;
    g.bursts.push({ x, y, size, color, age: 0 });
    if (g.bursts.length > 60) g.bursts.shift();
  }
  function damage(n) {
    const g = game;
    if (g.inv > 0 || g.ending) return;
    g.hp = Math.max(0, g.hp - n);
    g.inv = 1.05;
    g.flash = 0.38;
    g.combo = 0;
    sound.play('hit');
    if (!g.hp) {
      burst(g.player.x, g.player.y, 0.24, '#ff782c');
      g.ending = 1;
      g.shots = [];
      g.beam = null;
      sound.play('boom');
    }
  }
  // Coordinates are projected into the same -1..1 space as the sight.
  // A shot locks only on trigger, so moving across the screen cannot sweep a beam.
  function distance(a, b) {
    return Math.hypot((a.x - b.x) * width, (a.y - b.y) * height) / unit;
  }
  function radius(e) {
    return e.item ? 0.062 : ((e.size / e.d) * 1.9 * Math.min(1, aspect * 0.92) * height) / unit;
  }
  function target() {
    let best = coarse.matches ? 0.18 : 0.125,
      locked;
    for (const e of [...game.items, ...game.enemies]) {
      const d = distance(game.aim, e) - radius(e);
      if (d < best) {
        best = d;
        locked = e;
      }
    }
    return locked;
  }
  function fire() {
    const g = game;
    if (g.shot > 0 || g.ending) return;
    const enemy = target();
    const gun = weapons[g.tier];
    g.shot = gun.interval;
    g.volley++;
    const triple = g.tier >= 2 && g.volley % 2 === 0;
    const surge = g.tier === 4 && g.volley % 5 === 0;
    const chain = g.tier >= 3 && g.volley % 3 === 0;
    const multiplier = g.boost > 0 ? 2 : 1;
    g.shots.push({
      x: g.player.x,
      y: g.player.y,
      end: enemy || { ...g.aim },
      enemy,
      life: 0,
      duration: 0.105,
      power: (1 + Number(triple) + Number(chain) + (surge ? 3 : 0)) * multiplier,
      triple,
      chain,
      surge,
      multiplier,
      color: g.boost ? '#ffdd3b' : gun.color,
    });
    sound.play(surge ? 'plasma' : 'fire');
  }
  function missiles() {
    if (mode !== 'play') return;
    const g = game,
      list = g.enemies;
    if (g.missileCD > 0 || !list.length || g.ending) return;
    g.missileCD = 5.5;
    sound.play('missile');
    for (let i = 0; i < 6; i++) {
      const enemy = list[i % list.length];
      g.shots.push({
        x: g.player.x,
        y: g.player.y,
        end: enemy,
        enemy,
        life: 0,
        duration: 0.47 + i * 0.034,
        power: 4,
        arc: (i % 2 ? 1 : -1) * (0.33 + i * 0.083),
      });
    }
  }
  // Secondary damage doesn't trigger another chain. The projectile keeps
  // the upgrade and boost it had at launch until it reaches the target.
  function strike(shot) {
    const g = game,
      e = shot.enemy;
    if (!e.item && g.enemies.includes(e)) {
      if (shot.chain) {
        const near = g.enemies
          .filter((n) => n !== e)
          .sort((a, b) => distance(e, a) - distance(e, b))
          .slice(0, 2);
        let prev = e;
        for (const n of near) {
          g.arcs.push({ from: { x: prev.x, y: prev.y }, to: { x: n.x, y: n.y }, age: 0 });
          impact(n, shot.multiplier);
          prev = n;
        }
      }
      if (shot.surge) {
        burst(e.x, e.y, 0.16, '#ffbd50');
        for (const n of [...g.enemies]) if (n !== e && distance(e, n) < 0.4) impact(n, 3 * shot.multiplier);
      }
    }
    impact(e, shot.power);
  }
  function impact(e, power) {
    const g = game;
    if (e.item) {
      if (!g.items.includes(e)) return;
      g.items.splice(g.items.indexOf(e), 1);
      if (e.item === 'gain') g.hp = Math.min(maxHull, g.hp + 56);
      else g.boost = 6;
      say(t(e.item));
      sound.play('pickup');
      burst(e.x, e.y, 0.09, '#64ffcb');
      return;
    }
    if (!g.enemies.includes(e)) return;
    e.hp -= power;
    e.flash = 0.05;
    g.hit = 0.11;
    burst(e.x, e.y, 0.035, '#ffe78a');
    if (e.hp > 0) return;
    scene.remove(e);
    g.enemies.splice(g.enemies.indexOf(e), 1);
    g.kills++;
    if (g.kills >= weapons[g.tier + 1]?.kills) {
      g.tier++;
      g.volley = 0;
      say('↑ ' + weaponName());
      sound.play('upgrade');
    }
    g.combo++;
    g.best = Math.max(g.combo, g.best);
    g.chain = 3.3;
    g.score += (e.kind === 3 ? 2500 : [120, 180, 300, 0, 240][e.kind]) + Math.min(g.combo - 1, 12) * 20;
    burst(e.x, e.y, e.kind === 3 ? 0.33 : 0.115, '#ff832f');
    sound.play('boom');
    if (e.kind === 3) {
      g.ending = 1.55;
      g.beam = null;
      g.bullets = [];
      for (let i = 0; i < 9; i++) {
        burst(e.x + Math.sin(i * 9) * 0.22, e.y + Math.cos(i * 7) * 0.2, 0.16, '#ffac32');
        g.bursts.at(-1).age = -0.09 * i;
      }
    } else if (g.kills % 5 === 0)
      g.items.push({ x: e.x, y: e.y, item: g.kills % 10 ? 'boost' : 'gain', life: 6 });
  }

  function wave() {
    const g = game,
      formation = flights[stage][g.wave++];
    if (formation.includes('4')) say(t('rush'));
    [...formation].forEach((c, i) => {
      const kind = +c,
        boss = kind === 3;
      const hp = boss
        ? [102, 145, 189, 330, 445, 560][stage]
        : [4, 5, 9, 0, 4][kind] + Math.max(0, stage - 2) * (kind === 2 ? 2 : 1);
      const base = formation.length === 1 ? 0 : (i / (formation.length - 1) - 0.5) * 1.32;
      g.enemies.push({
        kind,
        i,
        base,
        x: base,
        y: 0.34,
        d: 93,
        size: boss ? 3.45 : kind === 2 ? 1.22 : 1,
        age: -i * 0.21,
        fire: 1.85 + i * 0.19,
        laser: 4,
        hp,
        max: hp,
        tilt: 0,
        flash: 0,
      });
    });
  }
  function hostile(e, offset = 0) {
    const g = game;
    g.bullets.push({
      x: e.x,
      y: e.y,
      startX: e.x,
      startY: e.y,
      endX: g.player.x + offset,
      endY: g.player.y,
      age: 0,
      life: Math.max(0.91, 1.42 - stage * 0.15) - (e.kind === 1 ? 0.14 : 0),
      heavy: e.kind >= 2,
    });
  }
  function enemies(dt) {
    const g = game;
    if (!g.enemies.length) {
      g.delay -= dt;
      if (g.delay <= 0) {
        wave();
        g.delay = 1.35;
      }
    }
    for (const e of [...g.enemies]) {
      e.age += dt;
      e.flash -= dt;
      const a = Math.max(e.age, 0),
        boss = e.kind === 3,
        fast = e.kind === 1;
      const phase = boss && e.hp <= e.max * 0.5;
      if (phase && !e.enraged) {
        e.enraged = true;
        g.items.push({ x: e.x > 0 ? -0.48 : 0.48, y: 0.25, item: 'gain', life: 7 });
        burst(e.x, e.y, 0.16, '#ff8138');
        sound.play('boom');
      }
      e.d = (boss ? 30 : 23 + (e.i % 3) * 3) + 65 * Math.exp(-a * 1.48);
      const freq = (fast ? 1.95 : boss ? 0.76 + stage * 0.1 : 1.12) * (phase ? 1.4 : 1);
      e.angle = (e.angle ?? e.i * 1.4) + (e.age > 0 ? dt * freq : 0);
      const angle = e.angle;
      e.tilt = Math.cos(angle) * (boss ? 0.13 : 0.33);
      e.x = e.base + Math.sin(angle) * (boss ? 0.47 : fast ? 0.19 : 0.11);
      e.y = (boss ? 0.22 : 0.17) + Math.cos(angle * 1.26) * (boss ? 0.23 : 0.34);
      if (stage >= 3 && !boss) {
        if (stage === 3) e.y += Math.sin(2 * a + e.base * 4) * 0.13;
        if (stage === 4) e.x = e.base * Math.cos(a * 0.84) + 0.18 * Math.sin(angle);
        if (stage === 5) {
          e.x = e.base * Math.cos(a) + Math.sin(angle) * 0.16;
          e.y = 0.18 + e.base * Math.sin(a) * 0.62;
        }
      }
      // Dive bombers commit to a line of attack before their final pass.
      if (e.kind === 4) {
        const dive = clamp((a - 1.18) / 2.25, 0, 1);
        if (!e.intercept && dive > 0) e.intercept = { ...g.player };
        e.d = 8 + 48 * (1 - dive);
        e.tilt += a * 2.7;
        e.x = e.base * (1 - dive) + (e.intercept?.x || 0) * dive;
        e.y = 0.55 * (1 - dive) + (e.intercept?.y || 0) * dive;
        if (dive === 1) {
          if (distance(e, g.player) < 0.31) damage(18);
          burst(e.x, e.y, 0.12, '#ff9733');
          scene.remove(e);
          g.enemies.splice(g.enemies.indexOf(e), 1);
        }
        continue;
      }
      if (!boss && a > 8.5) {
        e.d -= 15 * (a - 8.5);
        e.y += 0.45 * (a - 8.5);
        if (e.d < 6) {
          g.enemies.splice(g.enemies.indexOf(e), 1);
          scene.remove(e);
          continue;
        }
      }
      e.fire -= dt;
      if (e.fire <= 0 && (a < 8.5 || boss)) {
        hostile(e);
        if (e.kind === 2 || boss) {
          const spread = phase || (boss && stage === 3) ? 2 : 1;
          for (let i = 1; i <= spread; i++) {
            hostile(e, 0.25 * i);
            hostile(e, -0.25 * i);
          }
        }
        e.fire = boss
          ? (phase ? 0.89 : 1.36) - Math.min(stage, 3) * 0.11
          : Math.max(1.6, 2.75 - stage * 0.31);
      }
      if (boss && (e.laser -= dt) <= 0) {
        e.laser = phase ? 4.2 : 5.6;
        e.salvo = (e.salvo || 0) + 1;
        g.beam = {
          x: g.player.x,
          age: 0,
          width: [0.16, 0.205, 0.25, 0.135, 0.155, 0.12][stage] + (phase ? 0.04 : 0),
          salvo: e.salvo,
          dir: g.player.x > 0 ? -1 : 1,
        };
        sound.play('warning');
      }
    }
    if (g.beam) {
      const b = g.beam;
      b.age += dt;
      if (b.age > 1.25) {
        if (stage === 1 || stage === 4) b.x += b.dir * dt * (stage === 4 ? 1.65 : 1.35);
        if (beamLanes(b).some((x) => Math.abs(g.player.x - x) < b.width)) damage(28);
      }
      if (b.age > 1.66) g.beam = null;
    }
  }
  function swapDrop(arr, i) { const l = arr.length - 1; if (i !== l) arr[i] = arr[l]; arr.pop(); }
  function step(dt) {
    const g = game,
      p = g.player;
    g.time += dt;
    for (let i = g.arcs.length - 1; i >= 0; i--) if ((g.arcs[i].age += dt) >= 0.16) swapDrop(g.arcs, i);
    for (let i = g.bursts.length - 1; i >= 0; i--) if ((g.bursts[i].age += dt) >= 0.56) swapDrop(g.bursts, i);
    if (g.ending) {
      g.flash = 0;
      g.spin = g.roll = 0;
      g.ending -= dt;
      if (g.ending <= 0) finish(g.hp > 0);
      return;
    }
    for (const key of [
      'shot',
      'inv',
      'rollCD',
      'missileCD',
      'boost',
      'flash',
      'spin',
      'chain',
      'notify',
      'hit',
    ])
      g[key] = Math.max(0, g[key] - dt);
    if (!g.chain) g.combo = 0;
    const dx = Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft'));
    const dy =
      Number(keys.has('ArrowUp') || keys.has('KeyW')) - Number(keys.has('ArrowDown') || keys.has('KeyS'));
    g.aim.x = clamp(g.aim.x + dx * dt * 1.7, -0.95, 0.95);
    g.aim.y = clamp(g.aim.y + dy * dt * 2, -0.87, 0.87);
    const strafe = Number(keys.has('KeyD')) - Number(keys.has('KeyA'));
    const desiredX = clamp(g.aim.x * 0.78 + strafe * 0.64, -0.76, 0.76);
    g.bank = clamp((desiredX - p.x) * 0.8, -0.75, 0.75);
    p.x += (desiredX - p.x) * (1 - Math.exp(-7 * dt));
    p.y += (-0.54 + g.aim.y * 0.32 - p.y) * (1 - Math.exp(-7 * dt));
    g.roll = g.spin ? Math.PI * (1 - Math.cos((g.spin / 0.63) * Math.PI)) : 0;
    if (pointer !== null || keys.has('KeyJ')) fire();
    g.items = g.items.filter((i) => (i.life -= dt) > 0);
    g.shots = g.shots.filter((s) => {
      if ((s.life += dt) < s.duration) return true;
      if (s.enemy && !g.ending) strike(s);
      return false;
    });
    if (g.ending) {
      g.shots = [];
      return;
    }
    enemies(dt);
    g.bullets = g.bullets.filter((b) => {
      const a = (b.age += dt) / b.life;
      const f = a / (2.4 - 1.4 * a);
      b.x = b.startX + (b.endX - b.startX) * f;
      b.y = b.startY + (b.endY - b.startY) * f;
      if (a < 1) return true;
      if (distance(p, b) < (b.heavy ? 0.235 : 0.195)) damage(b.heavy ? 15 : 12);
      return false;
    });
  }
  function loop(now) {
    let delta = Math.min(0.1, (now - previous) / 1000);
    previous = now;
    while (delta > 0 && mode === 'play') {
      const dt = Math.min(delta, 1 / 90);
      step(dt);
      delta -= dt;
    }
    if (mode === 'play') {
      draw();
      frame = requestAnimationFrame(loop);
    }
  }
  const X = (x) => ((x + 1) * width) / 2,
    Y = (y) => ((1 - y) * height) / 2;
  function line(x, y, x2, y2, c, w) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x2, y2);
    ctx.lineWidth = w;
    ctx.strokeStyle = c;
    ctx.stroke();
  }
  function circle(x, y, r, c, w = 0) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    if (w) {
      ctx.strokeStyle = c;
      ctx.lineWidth = w;
      ctx.stroke();
    } else {
      ctx.fillStyle = c;
      ctx.fill();
    }
  }
  const glowCache = new Map();
  function glow(x, y, r, c) {
    let spr = glowCache.get(c);
    if (!spr) {
      const sz = 64, cv = document.createElement('canvas');
      cv.width = cv.height = sz;
      const g = cv.getContext('2d');
      const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, c);
      grad.addColorStop(1, c.length === 7 ? c + '00' : 'rgba(255,255,255,0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, sz, sz);
      spr = cv;
      glowCache.set(c, spr);
    }
    ctx.drawImage(spr, x - r, y - r, r * 2, r * 2);
  }
  function text(str, x, y, size, color = '#ffffff', align = 'center') {
    ctx.font = 'italic 850 ' + size + 'px system-ui,sans-serif';
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#00163192';
    ctx.strokeText(str, x, y);
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
  }
  function bar(x, y, w, h, f, c) {
    ctx.fillStyle = '#051832ac';
    ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w * clamp(f, 0, 1), h);
  }
  function beamLanes(b) {
    if (stage === 3) return [b.x - 0.52, b.x, b.x + 0.52];
    if (stage === 4) return [b.x, b.x + 0.76 * b.dir];
    if (stage === 5) {
      const shift = b.salvo % 2 ? 0.27 : 0;
      return [-0.9, -0.3, 0.3, 0.9].map((x) => x + shift);
    }
    return stage === 2 ? [b.x, b.x + 0.86 * b.dir] : [b.x];
  }
  function effects(g) {
    const p = g.player,
      px = X(p.x),
      py = Y(p.y);
    if (!reduced.matches) {
      ctx.lineWidth = 1.5;
      const alphas = ['rgba(234,252,255,0.14)', 'rgba(234,252,255,0.28)', 'rgba(234,252,255,0.44)'];
      for (let b = 0; b < 3; b++) {
        ctx.strokeStyle = alphas[b];
        ctx.beginPath();
        for (let i = 0; i < 56; i++) {
          const r = ((g.time * 0.82 + i * 0.274) % 1) ** 2;
          const bucket = r < 0.33 ? 0 : r < 0.66 ? 1 : 2;
          if (bucket !== b) continue;
          const a = i * 71.22;
          const x = Math.cos(a) * width, y = Math.sin(a) * height;
          ctx.moveTo(width / 2 + x * r, height / 2 + y * r);
          ctx.lineTo(width / 2 + x * r * 1.085, height / 2 + y * r * 1.085);
        }
        ctx.stroke();
      }
    }
    if (g.hp)
      for (const s of [-1, 1]) {
        const engine = scene.engine(s),
          x = X(engine.x),
          y = Y(engine.y);
        const grad = ctx.createLinearGradient(x, y, x, y + unit * 0.19);
        grad.addColorStop(0, '#fff');
        grad.addColorStop(0.27, '#3ceaffee');
        grad.addColorStop(1, '#2caaff00');
        ctx.beginPath();
        ctx.moveTo(x - 0.015 * unit, y);
        ctx.lineTo(x + 0.015 * unit, y);
        ctx.lineTo(x + unit * (p.x * 0.08 + s * 0.03), y + unit * 0.21);
        ctx.fillStyle = grad;
        ctx.fill();
        glow(x, y, unit * 0.057, '#31faff');
        circle(x, y, 0.011 * unit, '#fff');
      }
    if (g.hp && g.inv > 0) circle(px, py, 0.155 * unit, '#81faffbc', 3);
    for (const s of g.shots) {
      const a = s.life / s.duration;
      const position = (f) => [
        X(s.x + (s.end.x - s.x) * f + (s.arc || 0) * Math.sin(f * Math.PI)),
        Y(s.y + (s.end.y - s.y) * f),
      ];
      const [x, y] = position(a),
        [x0, y0] = position(Math.max(0, a - 0.26));
      const c = s.arc ? '#ffad25' : s.color;
      for (const j of s.arc ? [0] : s.triple ? [-1, 0, 1] : [-1, 1]) {
        const dx = j * (1 - a) * 0.105 * unit;
        line(x0 + dx, y0, x + dx * 0.84, y, c, s.surge ? 10 : 5);
        line(x0 + dx, y0, x + dx * 0.84, y, 'white', 2);
        glow(x + dx * 0.84, y, s.surge ? 28 : 14, c);
      }
    }
    for (const arc of g.arcs) {
      let x = X(arc.from.x),
        y = Y(arc.from.y);
      for (let i = 1; i <= 9; i++) {
        const tx = X(arc.from.x + ((arc.to.x - arc.from.x) * i) / 9);
        const ty =
          Y(arc.from.y + ((arc.to.y - arc.from.y) * i) / 9) +
          (i === 9 ? 0 : Math.sin(i * 17 + arc.age * 32) * 8);
        line(x, y, tx, ty, '#bc65ff', 5);
        line(x, y, tx, ty, '#fff', 1.7);
        x = tx;
        y = ty;
      }
    }
    for (const b of g.bullets) {
      const a = b.age / b.life,
        r = Math.max(4, unit * (0.005 + 0.016 * a * a)),
        x = X(b.x),
        y = Y(b.y);
      line(x, y, x + (X(b.startX) - x) * 0.16, y + (Y(b.startY) - y) * 0.16, '#ff375e98', r);
      glow(x, y, r * 2.7, '#ff113f');
      circle(x, y, r, '#ff1b43');
      circle(x, y, r * 0.56, '#fff3ac');
    }
    if (g.beam) {
      const b = g.beam,
        r = (b.width * width) / 2;
      for (const lane of beamLanes(b)) {
        const x = X(lane);
        ctx.fillStyle = b.age > 1.25 ? '#ff3953cf' : '#ff254e42';
        ctx.fillRect(x - r, 0, 2 * r, height);
        for (const s of [-1, 1]) line(x + s * r, 0, x + s * r, height, '#ff2343', 3);
        if (b.age > 1.25) line(x, 0, x, height, '#fff6dc', r * 1.45);
      }
      text('!  ' + t('dodge'), width / 2, height * 0.63, 22, '#ffdb62');
    }
    for (const b of g.bursts) {
      if (b.age < 0) continue;
      const f = b.age / 0.56,
        x = X(b.x),
        y = Y(b.y),
        r = unit * b.size * Math.sqrt(f);
      ctx.globalAlpha = 1 - f;
      glow(x, y, r * 1.3, b.color);
      circle(x, y, r * 0.7, '#fff2b7', 2);
      if (f < 0.4) circle(x, y, r * (1 - f * 2), '#fff9cd');
      for (let j = 0; j < 13; j++) {
        const u = Math.cos(j * 12) * r,
          v = Math.sin(j * 12) * r;
        line(x + u * 0.75, y + v * 0.75, x + u, y + v, j % 2 ? b.color : '#fff5a4', 2.5);
      }
      ctx.globalAlpha = 1;
    }
  }
  function sights(g) {
    const locked = target();
    for (const e of g.enemies) {
      const x = X(e.x),
        y = Y(e.y),
        r = Math.max(16, radius(e) * unit),
        c = e === locked ? '#ffe653' : '#ff4356';
      for (const s of [-1, 1])
        for (const f of [-1, 1]) {
          line(x + s * r, y + f * r * 0.68, x + s * r * 0.64, y + f * r * 0.68, c, 2.5);
          line(x + s * r, y + f * r * 0.68, x + s * r, y + f * r * 0.32, c, 2.5);
        }
      if (e.kind !== 3 && e.hp < e.max) bar(x - r * 0.7, y - r * 0.68 - 8, r * 1.4, 3, e.hp / e.max, c);
    }
    for (const i of g.items) {
      const x = X(i.x),
        y = Y(i.y),
        r = Math.max(unit * 0.032, 17),
        c = i.item === 'gain' ? '#65ffad' : '#ffdd48';
      circle(x, y, r, '#031932e6');
      circle(x, y, r, c, 3);
      if (i.item === 'gain') {
        line(x - r * 0.57, y, x + r * 0.57, y, c, 5);
        line(x, y - r * 0.57, x, y + r * 0.57, c, 5);
      } else {
        ctx.beginPath();
        ctx.moveTo(x + 5, y - r * 0.75);
        ctx.lineTo(x - r * 0.46, y + 2);
        ctx.lineTo(x + 1, y + 2);
        ctx.lineTo(x - 5, y + r * 0.75);
        ctx.lineTo(x + r * 0.46, y - 2);
        ctx.lineTo(x - 1, y - 2);
        ctx.fillStyle = c;
        ctx.fill();
      }
    }
    const x = X(g.aim.x),
      y = Y(g.aim.y),
      r = Math.max(17, unit * 0.029),
      c = locked ? '#ffe653' : '#fff';
    circle(x, y, r, '#001939ae', 4);
    circle(x, y, r, c, 2);
    circle(x, y, 2.6, c);
    for (let j = 0; j < 4; j++) {
      const a = (j * Math.PI) / 2,
        u = Math.cos(a),
        v = Math.sin(a);
      line(x + u * r * 0.75, y + v * r * 0.75, x + u * r * 1.36, y + v * r * 1.36, c, 2.5);
      if (g.hit) line(x + 7 * (u - v), y + 7 * (u + v), x + 12 * (u - v), y + 12 * (u + v), '#ffef62', 3);
    }
  }
  function draw() {
    const g = game;
    scene.draw(g);
    ctx.clearRect(0, 0, width, height);
    effects(g);
    sights(g);
    const boss = g.enemies.find((e) => e.kind === 3);
    const narrow = width < 670,
      f = clamp(unit * 0.025, 14, 22),
      gold = '#ffda5b';
    const w = Math.min(width * 0.32, 220);
    text((width < 370 ? '' : t('hull') + '  ') + hullText(), 18, 25, f, 'white', 'left');
    bar(18, 44, w, 8, g.hp / maxHull, g.hp > maxHull * 0.3 ? '#4af4ea' : '#ff4057');
    line(18 + w / 2, 44, 18 + w / 2, 52, '#071731', 2);
    const gun = weapons[g.tier],
      next = weapons[g.tier + 1];
    text(weaponName(), 18, 69, narrow ? 12 : f * 0.9, gun.color, 'left');
    bar(18, 83, w, 3, next ? (g.kills - gun.kills) / (next.kills - gun.kills) : 1, gun.color);
    if (!narrow) text(sector(stage), width / 2, 27, f);
    text(String(g.score).padStart(6, '0'), width - 76, 27, f * 1.18, gold, 'right');
    if (g.combo > 1) text('× ' + g.combo, width - 76, 53, f, gold, 'right');
    if (boss) {
      const y = narrow ? 108 : 59;
      text(t('boss' + stage), width / 2, y, f);
      bar(width * 0.31, y + 17, width * 0.38, 7, boss.hp / boss.max, '#ff3751');
    } else if (!g.ending)
      text(
        t('wave') + ' ' + Math.max(1, g.wave) + ' / ' + flights[stage].length,
        width / 2,
        narrow ? 104 : 57,
        f * 0.9,
      );
    if (g.time < 1.4) text(sector(stage), width / 2, height * 0.35, f * 1.75, gold);
    if (g.wave === flights[stage].length - 1 && !g.enemies.length && !g.ending)
      text(t('warning'), width / 2, height * 0.38, f * 1.6, gold);
    if (g.notify > 0 && !g.ending) text(g.notice, width / 2, height * 0.29, f * 1.3, gold);
    const skill = (id, key, cd) => t(id) + '  ' + (cd > 0 ? cd.toFixed(1) + 's' : key);
    if (coarse.matches) {
      const rt = skill('roll', '✓', g.rollCD), mt = skill('missile', '✓', g.missileCD);
      if ($('roll').textContent !== rt) $('roll').textContent = rt;
      if ($('rocket').textContent !== mt) $('rocket').textContent = mt;
    } else {
      text(skill('roll', '[Space]', g.rollCD), 18, height - 31, f, g.rollCD ? '#cee5ef' : '#fff', 'left');
      text(
        skill('missile', '[E]', g.missileCD),
        width - 18,
        height - 31,
        f,
        g.missileCD ? '#cee5ef' : '#fff',
        'right',
      );
    }
    if (g.boost > 0) text(t('boost') + '  ' + g.boost.toFixed(1), width / 2, height - 58, f, gold);
    else if (!g.kills && g.time < 9) text(t(coarse.matches ? 'drag' : 'hint'), width / 2, height * 0.68, f);
    if (!coarse.matches && g.kills > 0 && g.time < 10 && width > 740)
      text(t('dodgeHint'), width / 2, height - 31, f * 0.84);
    if (g.flash > 0) {
      const vignette = ctx.createRadialGradient(
        width / 2,
        height / 2,
        unit * 0.25,
        width / 2,
        height / 2,
        width * 0.65,
      );
      vignette.addColorStop(0, '#ff123400');
      vignette.addColorStop(1, '#ff1234');
      ctx.globalAlpha = g.flash * 1.9;
      ctx.fillStyle = vignette;
      ctx.fillRect(0, 0, width, height);
      ctx.globalAlpha = 1;
    }
  }
  updateMenu();
})();
