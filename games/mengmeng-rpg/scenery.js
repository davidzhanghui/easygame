'use strict';
function createScenery(T, models) {
  const { group, part, ball, block, cone } = models;
  const cream = '#fff1c6',
    wood = '#955438',
    gold = '#ffb634',
    tau = Math.PI * 2;
  function cottage(p, roof) {
    block(p, cream, 0, 36, 0, 121, 72, 82);
    block(p, '#9a7370', 0, 6, 0, 127, 12, 87);
    block(p, wood, 0, 63, 0, 134, 9, 94);
    for (const s of [-1, 1]) {
      block(p, wood, 58 * s, 37, 42, 7, 63, 5);
      block(p, wood, 38 * s, 37, 42, 28, 32, 5);
      block(p, '#ffcd5b', 38 * s, 37, 45, 23, 27, 3);
      block(p, wood, 38 * s, 37, 47, 2, 28, 2);
      block(p, wood, 38 * s, 37, 47, 24, 2, 2);
      block(p, wood, 38 * s, 20, 47, 31, 7, 11);
      for (let i = -1; i <= 1; i++) {
        part(p, 'bush', '#60a444', 38 * s + i * 9, 26, 49, 6, 6, 5);
        part(p, 'pebble', i === 0 ? '#fff8eb' : '#ff6388', 38 * s + i * 9, 30, 51, 4);
      }
      for (let i = 0; i < 4; i++) {
        const z = s * (42 - 12 * i),
          y = 73 + 10 * i;
        block(p, roof, 0, y, z, 146 - i * 3, 9, 22, 0, s * 0.69);
        block(p, shade(roof, -19), 0, y - 3, z + s * 9, 147 - i * 3, 5, 5, 0, s * 0.69);
        for (let x = -3; x <= 3; x++)
          block(p, shade(roof, 11), x * 19 + (i % 2) * 6, y + 4, z, 2, 2.2, 16, 0, s * 0.69);
      }
    }
    block(p, roof, 0, 110, 0, 138, 11, 13);
    part(p, 'tube', wood, 0, 32, 42, 17, 5, 17, 0, Math.PI / 2);
    block(p, wood, 0, 17, 43, 34, 34, 5);
    for (let i = -2; i <= 2; i++) block(p, '#c77a40', i * 5.5, 19, 46, 5, 38 - Math.abs(i) * 3, 3);
    ball(p, gold, 8, 19, 49, 2.9);
    block(p, '#ddbf91', 0, 2, 51, 41, 4, 13);
    block(p, '#bb7053', 42, 103, -10, 17, 40, 15);
    block(p, cream, 42, 122, -10, 22, 6, 20);
    block(p, wood, 0, 69, 47, 36, 27, 10);
    block(p, cream, 0, 69, 53, 30, 21, 3);
    part(p, 'ring', wood, 0, 69, 56, 9);
    block(p, wood, 0, 69, 56, 3, 19, 2);
    block(p, wood, 0, 69, 56, 19, 3, 2);
  }
  function flower(p, x, z, c, r) {
    part(p, 'tube', '#538c33', x, r * 0.87, z, 0.14 * r, 1.8 * r, 0.14 * r);
    for (let j = 0; j < 5; j++) {
      const a = (j * tau) / 5;
      part(
        p,
        'pebble',
        c,
        x + r * 0.6 * Math.cos(a),
        r * (2 + 0.45 * Math.sin(a)),
        z + r * 0.4 * Math.sin(a),
        r * 0.54,
        r * 0.43,
        r * 0.45
      );
    }
    part(p, 'pebble', gold, x, 2.15 * r, z + r * 0.23, r * 0.49);
  }
  function tree(p, type, th, s) {
    if (type === 'tree') {
      part(p, 'skirt', wood, 0, 27, 0, 9, 52, 9);
      const foliage = s < 0.25 ? '#7fbd39' : th.leaf;
      for (let j = 0; j < 4; j++) {
        const a = j * 2.1;
        part(
          p,
          'bush',
          j === 3 ? shade(foliage, 24) : foliage,
          j === 3 ? 0 : Math.sin(a) * 15,
          j === 3 ? 68 : 47 + 5 * Math.cos(a),
          j === 3 ? 0 : Math.cos(a) * 14,
          27,
          26,
          26,
          0,
          0,
          a
        );
      }
      if (s < 0.42)
        for (let i = -1; i <= 1; i++)
          part(p, 'bush', i === 0 ? '#ffc231' : '#f85b40', i * 18, 50 + i * 6, 35 - Math.abs(i) * 6, 4.4);
    } else if (type === 'pine') {
      part(p, 'skirt', wood, 0, 14, 0, 7, 28, 7);
      for (let i = 0; i < 3; i++) {
        cone(p, th.leaf, 0, 34 + i * 21, 0, 34 - i * 6, 48);
        cone(p, '#f6fbff', 0, 41 + i * 21, 0, 30 - i * 6, 43);
      }
    } else if (type === 'deadtree') {
      part(p, 'skirt', th.leaf, 0, 30, 0, 8, 60, 7, 0.1);
      for (const k of [-1, 1]) {
        block(p, th.leaf, k * 12, 37 - k * 7, 0, 7, 34, 7, -k * 0.81);
        cone(p, th.leaf, k * 23, 56 - k * 7, 0, 5, 22);
      }
      cone(p, th.leaf, -5, 68, 0, 5, 21, 5, -0.26);
    } else if (type === 'cactus') {
      for (let i = -1; i <= 1; i++) {
        const y = i ? 32 + i * 9 : 62;
        part(p, 'tube', th.leaf, i * 18, y - 14, 0, i ? 7 : 11, i ? 29 : 63, i ? 7 : 11);
        ball(p, th.leaf, i * 18, y, 0, i ? 7 : 11);
        if (i) block(p, th.leaf, i * 12, y - 24, 0, 17, 12, 13);
      }
      part(p, 'bush', '#ff656e', 4, 72, 0, 7);
    } else if (type === 'bigshroom') {
      part(p, 'skirt', cream, 0, 19, 0, 11, 38, 11);
      ball(p, cream, 0, 33, 0, 28, 8, 28);
      ball(p, th.dark > 0.1 ? '#bb59e1' : '#f55738', 0, 42, 0, 30, 20, 30);
      for (let j = 0; j < 6; j++) ball(p, cream, 24 * Math.cos(j), 53, 24 * Math.sin(j), 5, 3, 5);
    } else if (type === 'crystal' || type === 'icerock') {
      for (let i = -1; i <= 1; i++)
        part(p, 'gem', i ? '#65d9ff' : th.leaf, i * 12, i ? 20 : 33, 0, 17, i ? 30 : 48, 17, -i * 0.4);
    } else if (type === 'pillar') {
      const col = th.dark ? '#686480' : '#fff1df';
      part(p, 'tube', col, 0, 39, 0, 16, 72, 16);
      for (const y of [7, 74]) {
        block(p, col, 0, y, 0, 42, 13, 42);
        block(p, gold, 0, y + 4, 0, 44, 4, 44);
      }
      part(p, 'gem', th.dark ? '#ff395d' : '#32ccfc', 0, 92, 0, 9, 15, 9);
    } else if (type === 'torch') {
      part(p, 'tube', '#29223d', 0, 22, 0, 7, 44, 7);
      part(p, 'tube', gold, 0, 43, 0, 15, 7, 15);
      part(p, 'shine', '#ff6515', 0, 56, 0, 12, 19, 12);
      part(p, 'shine', '#ffea69', 0, 54, 7, 8, 14, 8);
    } else if (type === 'cloud') {
      for (let i = -1; i <= 1; i++) ball(p, '#ffffff', i * 18, i ? 14 : 23, 0, 22, 18, 19);
    } else {
      const c = th.dark > 0.05 ? shade(th.g, -20) : th === THEMES.desert ? '#d79751' : '#91a798';
      part(p, 'bush', c, 0, 10, 0, 25, 24, 19, 0, 0.4, s * 6);
      part(p, 'pebble', shade(c, 23), 17, 6, 11, 13, 12, 14);
    }
  }
  // 纹理只生成一次，寻路、河岸和道路共用原地图格。
  function terrain(m, root, R) {
    const { th, w, h, T: tiles, id } = m,
      W = w * TILE,
      H = h * TILE,
      TEX_SCALE = 0.67;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(W * TEX_SCALE);
    canvas.height = Math.round(H * TEX_SCALE);
    const c = canvas.getContext('2d');
    c.scale(TEX_SCALE, TEX_SCALE);
    c.fillStyle = th.g;
    c.fillRect(0, 0, W, H);
    for (let i = 0; i < w * h * 2; i++) {
      const x = R() * W,
        y = R() * H;
      c.fillStyle = R() < 0.6 ? th.g2 : shade(th.g, 7);
      c.globalAlpha = 0.5;
      c.beginPath();
      c.ellipse(x, y, 11 + R() * 56, 9 + R() * 27, 0, 0, tau);
      c.fill();
    }
    c.globalAlpha = 1;
    if (id === 8 || id === 9) {
      c.strokeStyle = th.g2;
      c.lineWidth = 3;
      tiles.forEach((v, i) => c.strokeRect((i % w) * TILE, Math.floor(i / w) * TILE, TILE, TILE));
    }
    for (const [v, pad, col] of [
      [1, 5, shade(th.path, -22)],
      [1, 2, th.path],
      [2, 6, th.rim],
      [2, 1, th.liq],
    ]) {
      c.fillStyle = col;
      c.beginPath();
      tiles.forEach((t, i) => {
        if (v === t)
          c.roundRect((i % w) * TILE - pad, Math.floor(i / w) * TILE - pad, TILE + 2 * pad, TILE + 2 * pad, 14);
      });
      c.fill();
    }
    tiles.forEach((v, i) => {
      const x = (i % w) * TILE,
        z = Math.floor(i / w) * TILE;
      for (let k = 0; k < 6; k++) {
        const a = x + R() * 46,
          b = z + R() * 46;
        c.fillStyle = v === 2 ? '#ffffff54' : R() < 0.5 ? '#ffffff34' : '#4e39151a';
        c.beginPath();
        c.ellipse(a, b, v === 2 ? 8 : 1 + R() * 4, 1 + R() * 2, 0, 0, tau);
        c.fill();
      }
      if (v === 1 && R() < 0.78) {
        c.fillStyle = id === 9 ? '#923c50' : '#ffffff38';
        c.beginPath();
        c.roundRect(x + 6 + R() * 14, z + 6 + R() * 12, 18 + R() * 9, 15 + R() * 9, 6);
        c.fill();
      }
      if (v === 0) {
        const a = x + R() * 44,
          b = z + R() * 44;
        if (R() < 0.18) {
          if (id <= 2 || id === 7) flower(root, a, b, R() < 0.45 ? cream : th.deco, 3.8);
          else part(root, 'pebble', th.deco, a, 2, b, 4, 4 + R() * 6, 4);
        } else if (R() < 0.55)
          for (let j = -1; j <= 1; j++) cone(root, shade(th.g, -24), a + j * 3, 3, b, 2.3, 6 + R() * 6, 2, -j * 0.45);
      }
    });
    for (const o of m.objs) {
      const r = o.type === 'house' ? 116 : 48;
      const g = c.createRadialGradient(o.x, o.y - 13, 0, o.x, o.y - 13, r);
      g.addColorStop(0, '#232b2e77');
      g.addColorStop(1, '#232b2e00');
      c.fillStyle = g;
      c.fillRect(o.x - r, o.y - 13 - r, 2 * r, 2 * r);
    }
    if (m.boss) {
      const { x, y } = m.boss;
      c.strokeStyle = '#ffdc8875';
      c.lineWidth = 4;
      for (const r of [141, 156]) {
        c.beginPath();
        c.arc(x, y, r, 0, tau);
        c.stroke();
      }
      for (let j = 0; j < 12; j++) {
        c.save();
        c.translate(x + 148 * Math.sin((j * tau) / 12), y + 148 * Math.cos((j * tau) / 12));
        c.rotate(0.785);
        c.fillStyle = '#fff2bb';
        c.fillRect(-5, -5, 10, 10);
        c.restore();
      }
    }
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    const floor = new T.Mesh(new T.PlaneGeometry(W, H), new T.MeshLambertMaterial({ map }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(W / 2, 0, H / 2);
    floor.receiveShadow = true;
    return floor;
  }
  function field(m, root, actors) {
    const R = mulberry32(m.id + 150);
    const floor = terrain(m, root, R),
      movable = [];
    for (const o of m.objs) {
      const house = o.type === 'house';
      const p = group(
        actors,
        o.x,
        0,
        o.y - (house ? 42 : 16),
        house ? 0 : o.s * 1.3 - 0.65,
        house ? 1 : 0.72 + o.s * 0.46
      );
      if (house) cottage(p, o.col);
      else tree(p, o.type, m.th, o.s);
      movable.push({ p, house, scale: p.scale.x });
    }
    if (!m.id) {
      for (const x of [476, 936])
        for (const z of [459, 671]) {
          const post = group(root, x, 0, z);
          block(post, wood, 0, 30, 0, 6, 60, 6);
          block(post, wood, 9, 56, 0, 25, 5, 5);
          part(post, 'shine', '#ffe684', 17, 45, 0, 8, 10, 8);
          for (const y of [35, 54]) block(post, wood, 17, y, 0, 14, 3, 14);
          for (let i = -1; i <= 1; i++) flower(post, i * 11, 6, cream, 4);
        }
      for (const x of [252, 527, 964, 1240])
        for (const z of [393, 826]) {
          for (let j = -1; j <= 1; j++) block(root, cream, x + 21 * j, 13, z, 7, 27, 7);
          for (const y of [8, 18]) block(root, '#edb56c', x, y, z, 61, 5, 4);
        }
    }
    // 地标沿不可通行的外沿布置，给各区域不同的轮廓。
    if (m.id === 8 || m.id === 9) {
      const dark = m.id === 9;
      for (let x = 120; x < m.w * TILE; x += 240) {
        const tower = group(root, x, 0, 48),
          wall = dark ? '#494261' : '#fff0c7';
        part(tower, 'tube', wall, 0, 67, 0, 41, 134, 41);
        part(tower, 'tube', gold, 0, 121, 0, 45, 6, 45);
        cone(tower, dark ? '#9c3050' : '#5c98ee', 0, 170, 0, 51, 86);
        for (const y of [59, 99]) part(tower, 'shine', dark ? '#ff7433' : '#a2dfff', 0, y, 41, 7, 14, 4);
      }
    }
    const ripples = [];
    m.T.forEach((v, i) => {
      if (v !== 2 || m.V[i] > 53) return;
      const x = ((i % m.w) + 0.5) * TILE,
        z = (Math.floor(i / m.w) + 0.5) * TILE;
      const wave = part(actors, 'shine', shade(m.th.liq, 65), x, 1, z, 9, 1, 1);
      ripples.push({ wave, x });
    });
    const gates = m.portals.map((o) => {
      const gate = group(actors, o.x, 36, o.y);
      part(gate, 'ring', '#7659bf', 0, 0, 0, 33, 37, 36);
      part(gate, 'shine', '#619cff', 0, 0, 0, 30, 34, 6);
      part(gate, 'glowRing', '#f7ffff', 0, 0, 6, 25, 29, 22);
      const wheel = group(gate, 0, 0, 8);
      for (let i = 0; i < 8; i++)
        part(
          wheel,
          'gem',
          i % 2 ? '#8ffaff' : gold,
          32 * Math.sin((i * tau) / 8),
          32 * Math.cos((i * tau) / 8),
          0,
          4,
          6,
          4,
          (i * tau) / 8
        );
      return wheel;
    });
    return {
      floor,
      animate(t) {
        for (const { p, house, scale } of movable) {
          const dx = Math.abs(p.position.x - G.p.x),
            dz = p.position.z - G.p.y;
          p.visible = dx < 700 && Math.abs(dz) < 730;
          if (p.visible) {
            const obscure = dx < (house ? 82 : 39) && dz > 0 && dz < (house ? 167 : 111);
            p.scale.y = scale * (obscure ? 0.19 : 1);
          }
        }
        for (const { wave, x } of ripples) {
          wave.position.x = x + 7 * Math.sin(t + x);
          wave.scale.x = 6 + 5 * Math.cos(2 * t + x);
        }
        for (const wheel of gates) wheel.rotation.z = t;
      },
    };
  }
  function title(root, actors) {
    const R = mulberry32(39);
    block(root, '#90d251', 0, -4, -60, 520, 8, 400);
    for (let i = 0; i < 24; i++) {
      const x = R() * 940 - 470,
        y = 75 + R() * 95,
        z = -390 - R() * 190;
      cone(root, '#65aac8', x, 0, z, 95, y * 2);
      cone(root, '#fffafa', x, y * 0.81, z, 20, y * 0.4);
      part(root, 'bush', '#56b782', x, -7, -254 - R() * 80, 92, 39 + R() * 35, 80);
    }
    for (let i = 0; i < 13; i++) {
      const cloud = group(root, R() * 800 - 400, 54 + R() * 68, -280 - R() * 110);
      for (let j = -2; j <= 2; j++) ball(cloud, '#fffefa', j * 16, 0, 0, 21, 22 - 7 * Math.abs(j), 21);
    }
    for (let i = -8; i <= 8; i++)
      tree(group(root, i * 24, 0, -150 + R() * 22, 0, 0.38 + R() * 0.34), 'tree', THEMES.village, R());
    cottage(group(root, 112, 0, -91, -0.39, 0.51), '#ee5940');
    cottage(group(root, -46, 0, -102, 0.27, 0.53), '#ffaf31');
    const mill = group(root, 5, 0, -165, -0.08);
    part(mill, 'skirt', cream, 0, 35, 0, 19, 70, 19);
    cone(mill, '#ed6038', 0, 81, 0, 22, 29);
    const wheel = group(actors, 5, 60, -146);
    for (let i = 0; i < 4; i++) {
      const arm = group(wheel);
      arm.rotation.z = (i * Math.PI) / 2;
      block(arm, wood, 0, 21, 0, 2, 43, 2);
      block(arm, cream, 5, 27, 0, 9, 30, 1);
      block(arm, '#f36441', 5, 39, 1, 9, 5, 1);
    }
    ball(wheel, wood, 0, 0, 2, 5);
    for (const x of [-96, -72, 98]) tree(group(root, x, 0, -21, 0, 0.91), 'tree', THEMES.village, 0.16);
    for (let i = -10; i <= 10; i++) {
      block(root, cream, i * 12, 6, -43, 3, 13, 3);
      block(root, '#cd884b', i * 12, 8, -43, 13, 2, 2);
    }
    for (let i = 0; i < 190; i++) {
      const x = R() * 180 - 90,
        z = R() * 90 - 40;
      if (Math.hypot((x - 34) * 0.64, z) < 24) continue;
      if (i % 3 === 0) flower(root, x, z, ['#ff6785', cream, '#ffda39'][(i % 5) % 3], 1.3 + R() * 1.5);
      else
        for (let j = -1; j <= 1; j++)
          cone(root, i % 2 ? '#68bb40' : '#acd936', x + j, 1.7, z, 1, 3 + R() * 4, 1, -j * 0.47);
    }
    part(root, 'tube', '#d59552', 34, 1, 0, 34, 3, 26);
    part(root, 'tube', '#ffdc93', 34, 2.7, 0, 33, 2, 25);
    part(root, 'ring', cream, 34, 3.8, 0, 30, 22, 3, 0, Math.PI / 2);
    const slime = models.creature('slime', '#52cfee'),
      shroom = models.creature('shroom', '#ff5851');
    actors.add(slime, shroom);
    slime.position.set(1, 0, 17);
    slime.scale.setScalar(0.59);
    slime.rotation.y = 0.35;
    shroom.position.set(70, 0, 11);
    shroom.scale.setScalar(0.51);
    shroom.rotation.y = -0.45;
    const heroes = Object.fromEntries(
      Object.keys(CLASSES).map((cls) => {
        const hero = models.human(CLASSES[cls], cls);
        actors.add(hero);
        hero.position.set(34, 4, 0);
        if (cls === 'mage') hero.scale.setScalar(0.88);
        return [cls, hero];
      })
    );
    return {
      animate(t) {
        wheel.rotation.z = -t * 0.29;
        slime.animate(t);
        shroom.animate(t + 1);
        for (const [cls, h] of Object.entries(heroes)) {
          h.visible = cls === pickCls;
          h.rotation.y = -0.36 + Math.sin(t * 0.75) * 0.13;
          h.animate(t, 0, 0, false);
        }
      },
    };
  }
  return { title, field };
}
