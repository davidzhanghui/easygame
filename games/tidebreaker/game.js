(() => {
  const $ = KIT.$,
    { say: t, init } = Diorama,
    store = KIT.store('tidebreaker'),
    sound = init(store),
    world = makeSea();
  const { hero, ring, stage } = world,
    panel = $('panel'),
    keys = new Set(),
    TAU = Math.PI * 2;
  const names = (i) => t(Tides[i][0]),
    bossName = () => t(Tides[level][1]),
    max = Math.max,
    min = Math.min;
  const saved = store.get('scores', []);
  let records = Array.isArray(saved) ? saved.slice(0, 6).map((v) => Math.max(0, Number(v) || 0)) : [],
    open = min(5, records.length),
    level = open,
    mode = 'menu',
    bounds,
    time = 0,
    last = 0,
    joy = null;
  let foes,
    shots,
    signals,
    sparks,
    hazards,
    boss,
    hp,
    charge,
    dash,
    dashTime,
    guard,
    fire,
    spawn,
    elapsed,
    points,
    flash,
    mods;
  const skill = [
    '速射线圈 · 射速 +35%|Rapid coil · Fire rate +35%|速射コイル · 連射 +35%|속사 코일 · 연사 +35%',
    '双联炮 · 增加一发侧弹|Twin barrels · Extra shot|連装砲 · 弾数 +1|쌍포 · 추가 탄환',
    '维修舱 · 恢复 45 装甲|Repair · Restore 45 armor|修理 · 装甲 +45|수리 · 장갑 +45',
  ];
  const back = '返回港口|Back to port|港に戻る|항구로',
    again = '重新出击|Retry|再出撃|재도전';
  function show(title, body, options) {
    panel.innerHTML = '<h2>' + title + '</h2>' + (body ? '<p>' + body + '</p>' : '');
    for (const [id, label, fn] of options) {
      const btn = document.createElement('button');
      btn.id = id;
      btn.textContent = t(label);
      btn.disabled = !fn;
      if (!panel.querySelector('button:enabled')) btn.className = 'main';
      btn.onclick = () => {
        panel.close();
        sound.fx(390, 0.12, 820);
        fn();
      };
      panel.append(btn);
    }
    panel.showModal();
  }
  function layout() {
    bounds = world.layout(mode === 'menu');
    if (signals)
      signals.forEach((s, i) => {
        s.x = (i ? 1 : -1) * bounds.hx * 0.62;
        s.z = (i ? 1 : -1) * bounds.hz * [0.48, -0.48, 0.6, -0.6, 0.53, -0.53][level];
        s.o.position.set(s.x, 0.04, s.z);
      });
  }
  function menu() {
    mode = 'menu';
    sound.music(false);
    world.clear();
    signals = null;
    world.tint(0xffffff);
    layout();
    $('hud').hidden = true;
    $('port').hidden = false;
    $('region').textContent = '0' + (level + 1) + '   /   ' + names(level);
    $('story').textContent = t(Tides[level][3]);
    $('best').textContent = 'BEST  ' + String(records[level] || 0).padStart(6, '0');
  }
  $('sectors').onclick = () =>
    show(t('战区档案|Sectors|戦域|전투 구역'), '', [
      ...Tides.map((_, i) => [
        'zone' + i,
        '0' + (i + 1) + '　' + names(i) + '　' + (i > open ? '×' : records[i] || '→'),
        i > open
          ? null
          : () => {
              level = i;
              menu();
            },
      ]),
      ['homeBtn', back, menu],
    ]);
  $('guide').onclick = () =>
    show(
      t('驾驶指南|Controls|操作方法|조작법'),
      t(
        'WASD、方向键或拖动屏幕移动，自动向最近的敌人开火。在两个青色光圈内各停留 2 秒，选择改装后击败守卫。红圈收缩时离开落点。空格冲刺闪避，击中敌人蓄能，按 E 释放清弹冲击波。Esc 暂停。|Move with WASD, arrows or drag. Guns target the nearest enemy. Hold each cyan ring for 2 seconds, choose upgrades and defeat the guard. Dodge red rings with Space. Hits charge E to clear bullets and deal damage. Esc pauses.|WASD・矢印・ドラッグで移動、自動射撃。二つの青い輪に各2秒留まり、機体を強化して守衛を倒せ。空白で赤い輪を回避、命中で溜まる E で弾を消去。Esc で一時停止。|WASD, 방향키 또는 드래그로 이동하며 자동 사격합니다. 청록색 원 두 곳에서 각각 2초 머물고 개조 후 보스를 처치하세요. 스페이스로 빨간 원 회피, 명중으로 충전한 E로 탄막 제거, Esc 일시 정지.',
      ),
      [['homeBtn', back, menu]],
    );
  function message(text) {
    $('banner').textContent = text;
    flash = 1.65;
  }
  function resetInput() {
    keys.clear();
    joy = null;
    $('pad').hidden = true;
  }
  function play() {
    mode = 'play';
    sound.music(true);
    resetInput();
    last = performance.now();
  }
  function start() {
    world.clear();
    world.tint(Tides[level][2]);
    $('port').hidden = true;
    $('hud').hidden = false;
    $('boss').hidden = true;
    hero.visible = true;
    hero.position.set(0, 0, 0);
    hero.rotation.y = Math.PI;
    foes = [];
    shots = [];
    sparks = [];
    hazards = [];
    mods = [0, 0, 0];
    boss = null;
    hp = 100;
    guard = 1;
    fire = elapsed = points = dash = dashTime = 0;
    spawn = 0.55;
    charge = 25;
    signals = [world.beacon(), world.beacon()];
    play();
    layout();
    message(
      t(
        '移入青色信标 · 自动开火|Move into cyan rings · Auto fire|青い輪へ · 自動射撃|청록색 원으로 · 자동 사격',
      ),
    );
    sound.fx(170, 0.55, 760);
  }
  $('start').onclick = start;
  function pause() {
    if (mode !== 'play') return;
    mode = 'pause';
    sound.music(false);
    resetInput();
    show(t('已暂停|Paused|一時停止|일시 정지'), names(level), [
      ['resume', '继续|Resume|再開|계속', play],
      ['retry', again, start],
      ['leave', back, menu],
    ]);
  }
  $('pause').onclick = pause;
  KIT.onHide(pause);
  addEventListener('blur', pause);
  panel.oncancel = (e) => {
    e.preventDefault();
    if (mode === 'pause') $('resume').click();
    else if (mode === 'menu') panel.close();
  };
  function result(win) {
    mode = 'end';
    sound.music(false);
    resetInput();
    const final = level === 5;
    if (win) {
      points += Math.ceil(hp * 10 + max(0, 1800 - elapsed * 10));
      records[level] = max(records[level] || 0, points);
      store.set('scores', records);
      open = min(5, records.length);
      sound.fx(440, 0.85, 1320);
    } else sound.fx(300, 0.72, 44);
    const next = () => {
      level++;
      menu();
    };
    show(
      t(
        win
          ? final
            ? '全城撤离成功|City evacuated|避難完了|전원 대피 완료'
            : '战区收复|Sector secured|戦域奪還|구역 탈환'
          : '机体离线|Unit offline|機体停止|기체 정지',
      ),
      (win && final
        ? t(
            '三千人全部登船。潮水退去，港口第一次由人亲手点亮。|All 3,000 aboard. As the tide recedes, human hands light the harbor again.|三千人が乗船した。潮が引き、人々が港に灯をともした。|삼천 명 전원이 승선했다. 물이 빠지자 사람들이 직접 항구의 불을 켰다.',
          ) + '<br>'
        : '') +
        names(level) +
        '　' +
        points +
        ' PT　' +
        Math.ceil(elapsed) +
        ' s',
      [
        ...(win && !final ? [['next', '下一战区|Next sector|次の戦域|다음 구역', next]] : []),
        ['retry', again, start],
        ['leave', back, menu],
      ],
    );
  }
  function summon(kind) {
    const angle = Math.random() * TAU,
      o = world.enemy(kind, level),
      big = kind === 3;
    o.position.set(
      big ? 0 : Math.sin(angle) * bounds.hx,
      0,
      big ? -bounds.hz * 0.79 : Math.cos(angle) * bounds.hz,
    );
    let life = big ? 850 + level * 230 : [25, 46, 31][kind] + level * 3;
    let e = { o, kind, life, max: life, cool: 1.1, phase: 0 };
    foes.push(e);
    if (big) {
      e.strike = 1.8;
      e.round = 0;
      boss = e;
      $('boss').hidden = false;
      $('boss').firstElementChild.textContent = bossName();
      message(bossName());
      sound.fx(96, 0.7, 40, 0.24, 'sawtooth');
    }
  }
  function upgrade() {
    mode = 'mod';
    resetInput();
    let ready = signals.every((s) => s.p >= 2);
    show(
      t('信标已接通|Beacon online|接続完了|신호기 연결'),
      ready ? bossName() + '　/　BOSS' : '01 / 02',
      skill.map((s, i) => [
        'mod' + i,
        s,
        () => {
          mods[i]++;
          if (i === 2) hp = min(100, hp + 45);
          guard = 1;
          play();
          if (ready) summon(3);
        },
      ]),
    );
  }
  // Each guard uses a different torpedo array. The inner ring counts down to impact.
  const spreads = [
    [[0, 0]],
    [
      [0, 0],
      [-4, 0],
      [4, 0],
    ],
    [
      [0, 0],
      [0, -4],
      [0, 4],
    ],
    [
      [0, 0],
      [3.4, 3.4],
      [-3.4, -3.4],
      [-3.4, 3.4],
      [3.4, -3.4],
    ],
    [
      [0, 0],
      [0, 4],
      [0, -4],
      [4, 0],
      [-4, 0],
    ],
    [
      [0, 0],
      [3, 0],
      [6, 0],
      [-3, 0],
      [-6, 0],
      [0, 3],
      [0, -3],
      [0, 6],
      [0, -6],
    ],
  ];
  const volleys = [
    [0, 2],
    [2, 1],
    [1, 0],
    [0, 1, 2],
    [1, 2, 1],
    [2, 0, 1, 0],
  ];
  function strike(e) {
    const rage = e.life < e.max * 0.5;
    e.strike = (rage ? 3.25 : 4.35) - level * 0.15;
    let angle = (e.round++ * Math.PI) / 4;
    for (const [dx, dz] of spreads[level]) {
      let x = hero.position.x + dx * Math.cos(angle) - dz * Math.sin(angle);
      let z = hero.position.z + dz * Math.cos(angle) + dx * Math.sin(angle);
      if (Math.abs(x) > bounds.hx + 1 || Math.abs(z) > bounds.hz + 1) continue;
      const outer = ring(stage, 2.42, 0xff3026, 0.17),
        timer = ring(stage, 2.4, 0xff9936, 0.09);
      outer.position.set(x, 0.08, z);
      timer.position.set(x, 0.12, z);
      hazards.push({ x, z, outer, timer, life: 1.45 });
    }
    sound.fx(930, 0.34, 480, 0.12, 'square');
  }
  function updateHazards(dt) {
    hazards = hazards.filter((h) => {
      h.life -= dt;
      h.timer.scale.setScalar(Math.max(0.01, h.life / 1.45));
      h.outer.material.opacity = 0.75 + 0.24 * Math.cos(h.life * 20);
      if (h.life > 0) return true;
      for (const o of [h.timer, h.outer]) {
        o.geometry.dispose();
        o.material.dispose();
        stage.remove(o);
      }
      effect(h.outer.position, 0xff4624, 2.7);
      if (Math.hypot(h.x - hero.position.x, h.z - hero.position.z) < 2.42) hurt(24);
      sound.noise(0.36, 460, 0.12);
      return false;
    });
  }
  function shoot(p, a, friendly, speed) {
    const o = world.dot(friendly ? 0x68fffc : 0xff3a4b);
    o.position.copy(p);
    o.position.y = 0.89;
    o.scale.setScalar(friendly ? 0.16 : 0.26);
    if (friendly) o.scale.z = 0.55;
    o.rotation.y = a;
    shots.push({ o, x: Math.sin(a) * speed, z: Math.cos(a) * speed, friendly, life: 4 });
  }
  function effect(p, c, size) {
    const o = ring(stage, 1, c, 0.1);
    o.position.set(p.x, 0.4, p.z);
    sparks.push({ o, size, life: 0.42 });
  }
  function damage(e, n) {
    if (e.life <= 0) return;
    e.life -= n;
    charge = min(100, charge + 2);
    effect(e.o.position, 0xffdb88, 0.8);
    if (e.life <= 0) {
      points += e === boss ? 2000 : 120;
      effect(e.o.position, 0xff7733, 2.7);
      sound.noise(0.35, 770, 0.3);
      e.o.traverse((o) => {
        if (o.isInstancedMesh) {
          o.dispose();
          if (!o.material.isMeshBasicMaterial) o.material.dispose();
        }
      });
      stage.remove(e.o);
      if (e === boss) result(true);
    }
  }
  function hurt(n) {
    if (mode !== 'play' || guard > 0 || dashTime > 0) return;
    hp = max(0, hp - n);
    guard = 0.67;
    sound.noise(0.27, 430, 0.5);
    effect(hero.position, 0xff2545, 2.3);
    if (!hp) result(false);
  }
  function boost() {
    if (mode === 'play' && dash <= 0) {
      dashTime = 0.21;
      dash = 1.65;
      guard = 0.36;
      sound.noise(0.28, 2200);
      sound.fx(150, 0.22, 930);
    }
  }
  function nova() {
    if (mode !== 'play' || charge < 100) return;
    shots = shots.filter((s) => {
      if (!s.friendly) stage.remove(s.o);
      return s.friendly;
    });
    effect(hero.position, 0x54ffff, 25);
    charge = 0;
    guard = 0.9;
    sound.noise(0.7, 930, 0.44);
    sound.fx(370, 0.46, 55, 0.28);
    for (let e of foes) {
      damage(e, 76);
      if (mode !== 'play') break;
    }
  }
  $('burst').onclick = nova;
  $('dash').onclick = boost;
  addEventListener('keydown', (e) => {
    if (e.code === 'Escape' && mode === 'play') {
      e.preventDefault();
      pause();
      return;
    }
    if (mode !== 'play') return;
    keys.add(e.code);
    if (e.code === 'Space') {
      e.preventDefault();
      boost();
    }
    if (e.code === 'KeyE') nova();
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  const hud = $('hud'),
    pad = $('pad');
  hud.onpointerdown = (e) => {
    if (mode !== 'play' || joy || e.target.closest('button')) return;
    hud.setPointerCapture(e.pointerId);
    joy = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dz: 0 };
    pad.hidden = false;
    pad.style.left = joy.x - 50 + 'px';
    pad.style.top = joy.y - 50 + 'px';
    pad.firstElementChild.style.transform = '';
  };
  hud.onpointermove = (e) => {
    if (joy?.id !== e.pointerId) return;
    let x = e.clientX - joy.x,
      z = e.clientY - joy.y,
      d = max(40, Math.hypot(x, z));
    joy.dx = x / d;
    joy.dz = z / d;
    pad.firstElementChild.style.transform = 'translate(' + joy.dx * 40 + 'px,' + joy.dz * 40 + 'px)';
  };
  hud.onlostpointercapture = (e) => {
    if (joy?.id === e.pointerId) {
      joy = null;
      pad.hidden = true;
    }
  };
  const held = (a, b) => +(keys.has('Key' + a) || keys.has('Arrow' + b));
  const limit = (x, l) => max(-l, min(l, x));
  function step(dt) {
    elapsed += dt;
    guard -= dt;
    dash -= dt;
    fire -= dt;
    spawn -= dt;
    flash -= dt;
    if (flash < 0) $('banner').textContent = '';
    const p = hero.position;
    let x = joy?.dx ?? held('D', 'Right') - held('A', 'Left'),
      z = joy?.dz ?? held('S', 'Down') - held('W', 'Up');
    if (dashTime > 0 && !x && !z) {
      x = Math.sin(hero.rotation.y);
      z = Math.cos(hero.rotation.y);
    }
    const speed = ((dashTime > 0 ? 24 : 7.8) * dt) / max(1, Math.hypot(x, z));
    dashTime -= dt;
    p.x = limit(p.x + x * speed, bounds.hx);
    p.z = limit(p.z + z * speed, bounds.hz);
    hero.visible = guard <= 0 || Math.floor(guard * 14) % 3 !== 1;
    for (const s of signals) {
      if (s.p >= 2) continue;
      s.outer.material.opacity = 0.76 + 0.24 * Math.sin(elapsed * 6);
      s.o.rotation.y = elapsed * 0.68;
      if (Math.hypot(p.x - s.x, p.z - s.z) < 2.1) {
        s.p += dt;
        s.inner.scale.setScalar(1 - s.p * 0.42);
        if (s.p >= 2) {
          s.o.visible = false;
          effect(s.o.position, 0x42ff94, 3.2);
          sound.fx(580, 0.5, 1200);
          upgrade();
          return;
        }
      }
    }
    updateHazards(dt);
    if (mode !== 'play') return;
    if (spawn <= 0 && foes.length < 8) {
      summon(Math.floor(Math.random() * min(3, 2 + level)));
      spawn = (boss ? 4.7 : 1.8) - level * 0.13;
    }
    let target = null,
      nearest = Infinity;
    for (const e of foes) {
      if (e.life <= 0) continue;
      const q = e.o.position,
        dx = p.x - q.x,
        dz = p.z - q.z,
        d = Math.hypot(dx, dz),
        a = Math.atan2(dx, dz),
        big = e === boss;
      let v = big ? (level === 1 || level === 4 ? 4 : 2.1) : e.kind === 2 ? 5.4 : 2.8;
      if (d < nearest) {
        nearest = d;
        target = q;
      }
      e.o.rotation.y = a;
      const drift = big ? Math.sin(elapsed * 1.7) * 3 : e.kind === 1 ? 1.4 : 0,
        move = d > (big ? 6 : e.kind === 1 ? 7 : 1) ? v : 0;
      q.x = limit(q.x + dt * (Math.sin(a) * move + Math.cos(a) * drift), bounds.hx);
      q.z = limit(q.z + dt * (Math.cos(a) * move - Math.sin(a) * drift), bounds.hz);
      if (d < (big ? 2.2 : 1.38)) hurt(big ? 18 : 10);
      if (mode !== 'play') return;
      if (big && (e.strike -= dt) <= 0) strike(e);
      e.cool -= dt;
      if (e.cool <= 0) {
        e.phase++;
        e.cool = big ? (e.life < e.max / 2 ? 0.86 : 1.35) : 2.3;
        if (big) {
          const pattern = volleys[level][(e.phase - 1) % volleys[level].length];
          const count = pattern === 0 ? 5 + level : pattern === 1 ? 12 + level : 3;
          for (let j = 0; j < count; j++)
            shoot(
              q,
              pattern === 1
                ? (j * TAU) / count + elapsed * 0.7
                : a + (j - (count - 1) / 2) * (pattern === 2 ? 0.32 : 0.17),
              false,
              pattern === 2 ? 9 : 5.4,
            );
          if (level >= 3 && e.phase % 3 === 0)
            for (let j = 0; j < 8; j++) shoot(q, (TAU * j) / 8, false, 3.5);
        } else if (e.kind !== 2) shoot(q, a, false, 5.6);
      }
    }
    if (target) {
      hero.rotation.y = Math.atan2(target.x - p.x, target.z - p.z);
      if (fire <= 0) {
        fire = 0.185 / (1 + mods[0] * 0.35);
        for (let i = 0; i <= mods[1]; i++)
          shoot(p, hero.rotation.y + (i === 0 ? 0 : i === 1 ? 0.092 : -0.092), true, 26);
        sound.fx(620, 0.11, 110, 0.055, 'triangle');
      }
    }
    for (const s of shots) {
      let q = s.o.position;
      q.x += s.x * dt;
      q.z += s.z * dt;
      s.life -= dt;
      if (s.friendly) {
        for (const e of foes)
          if (e.life > 0 && q.distanceToSquared(e.o.position) < (boss === e ? 4.6 : 1.99)) {
            damage(e, 10);
            s.life = 0;
            break;
          }
      } else if (Math.hypot(q.x - p.x, q.z - p.z) < 0.79) {
        hurt(9);
        s.life = 0;
      }
      if (mode !== 'play') return;
      if (s.life <= 0) stage.remove(s.o);
    }
    shots = shots.filter((s) => s.life > 0);
    foes = foes.filter((e) => e.life > 0);
    sparks = sparks.filter((s) => {
      s.life -= dt;
      s.o.scale.setScalar(s.size * (1 - s.life / 0.42));
      s.o.material.opacity = max(0, s.life / 0.42);
      if (s.life > 0) return true;
      stage.remove(s.o);
      s.o.geometry.dispose();
      s.o.material.dispose();
      return false;
    });
    $('armor').value = hp / 100;
    $('hp').textContent = 'TB–07　' + hp + '%';
    $('goal').textContent = boss
      ? points + ' PT'
      : t('信标|Link|接続|신호') +
        '　' +
        signals.map((s) => min(100, Math.floor(s.p * 50)) + '%').join(' / ');
    if (boss) $('boss').lastElementChild.value = boss.life / boss.max;
    $('dash').textContent = t('冲刺|Dash|回避|회피') + ' ' + (dash > 0 ? dash.toFixed(1) : '␣');
    $('burst').textContent = t('脉冲|Pulse|パルス|펄스') + ' ' + (charge >= 100 ? '[E]' : charge + '%');
    $('burst').disabled = charge < 100;
    $('dash').disabled = dash > 0;
    return !!(x || z);
  }
  function loop(now) {
    let dt = min(0.08, max(0, (now - last) / 1000));
    last = now;
    if (!document.hidden && (mode === 'menu' || mode === 'play')) {
      time += dt;
      let moving = false;
      while (mode === 'play' && dt > 0) {
        let slice = min(dt, 1 / 60);
        moving = step(slice);
        dt -= slice;
      }
      world.draw(time, moving);
    }
    requestAnimationFrame(loop);
  }
  addEventListener('resize', () => {
    layout();
    world.draw(time, false);
  });
  menu();
  requestAnimationFrame(loop);
})();
