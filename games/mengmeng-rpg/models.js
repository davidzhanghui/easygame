'use strict';
// 模型局部坐标以脚底为原点，+Y 向上，+Z 朝向镜头。相同几何体在场景中合批。
function createModels(T) {
  const PI = Math.PI,
    gold = '#ffb42e',
    white = '#fff7da',
    leather = '#743b32',
    ink = '#29192c';
  const shapes = {
    ball: new T.SphereGeometry(1, 18, 12),
    pebble: new T.IcosahedronGeometry(1, 0),
    bush: new T.DodecahedronGeometry(1, 0),
    box: new T.BoxGeometry(),
    tube: new T.CylinderGeometry(1, 1, 1, 16),
    skirt: new T.CylinderGeometry(0.67, 1, 1, 14),
    spike: new T.ConeGeometry(1, 1, 10),
    gem: new T.OctahedronGeometry(1),
    ring: new T.TorusGeometry(1, 0.095, 6, 32),
    bow: new T.TorusGeometry(1, 0.09, 6, 24, PI),
    shine: new T.SphereGeometry(1, 10, 8),
    glowRing: new T.TorusGeometry(1, 0.032, 6, 44),
  };
  function group(parent, x = 0, y = 0, z = 0, turn = 0, scale = 1) {
    const g = new T.Group();
    g.position.set(x, y, z);
    g.rotation.y = turn;
    g.scale.setScalar(scale);
    if (parent) parent.add(g);
    return g;
  }
  function part(p, type, c, x, y, z, w, h = w, d = w, rz = 0, rx = 0, ry = 0) {
    const obj = new T.Object3D();
    obj.shape = type;
    obj.tint = new T.Color(c);
    obj.position.set(x, y, z);
    obj.scale.set(w, h, d);
    obj.rotation.set(rx, ry, rz);
    p.add(obj);
    return obj;
  }
  const ball = (p, ...a) => part(p, 'ball', ...a);
  const block = (p, ...a) => part(p, 'box', ...a);
  const cone = (p, ...a) => part(p, 'spike', ...a);
  function eyes(p, x, y, z, size, blush = true) {
    for (const s of [-1, 1]) {
      const eye = group(p, s * x, y, z, s * 0.28, size);
      ball(eye, ink, 0, 0, 0, 1, 1.48, 0.55);
      part(eye, 'shine', '#fff', -0.18, 0.67, 0.46, 0.34);
      if (blush) ball(eye, '#ff9183', 1.6 * s, -1.16, -0.38, 1.12, 0.49, 0.32);
    }
    part(p, 'bow', ink, 0, y - size * 1.07, z + x * 0.13, size * 0.68, size * 0.5, size * 1.5, PI);
  }
  function weapon(p, cls) {
    const staff = group(p, cls === 'archer' ? 19 : 15, 15, 6);
    staff.rotation.z = cls === 'warrior' ? -0.76 : -0.46;
    if (cls === 'warrior') {
      part(staff, 'tube', leather, 0, 2, 0, 1.6, 15, 1.6);
      block(staff, gold, 0, 8, 0, 14, 3, 3);
      part(staff, 'gem', '#15c9ef', 0, 8, 2, 2.4);
      block(staff, '#a1d4ff', 0, 20, 0, 7, 22, 1.8);
      block(staff, '#ecffff', 1.7, 20, 0.97, 3.4, 22, 0.4);
      cone(staff, '#d5f8ff', 0, 34, 0, 3.7, 6, 1.3);
      ball(staff, gold, 0, -5, 0, 2.2);
    } else if (cls === 'mage') {
      part(staff, 'tube', leather, 0, 6, 0, 1.3, 45, 1.3);
      part(staff, 'ring', gold, 0, 31, 0, 7);
      part(staff, 'gem', '#58eaff', 0, 31, 0, 4.7, 7, 4.7);
      for (const y of [21, 24, -13]) part(staff, 'tube', gold, 0, y, 0, 1.9, 2, 1.9);
    } else {
      const bow = group(staff, -8, -3, 0);
      part(bow, 'bow', leather, 0, 3, 0, 19, 8, 15, -PI / 2);
      block(bow, white, 0, 3, 0, 0.52, 38, 0.52);
      for (const s of [-1, 1]) ball(bow, gold, 0, 3 + 19 * s, 0, 1.85);
      block(bow, gold, 8, 3, 0, 2.5, 8, 3);
    }
    return staff;
  }
  function human(spec, cls) {
    const p = group(),
      body = group(p),
      { hair, cloth, hat } = spec,
      skin = '#ffd3a1';
    const boots = [];
    for (const s of [-1, 1]) {
      const leg = group(p, 5.4 * s, 9, 0);
      boots.push(leg);
      ball(leg, ink, 0, -2, 0, 4.3, 5, 4);
      ball(leg, leather, 0, -5, 1.4, 4.8, 4, 6);
      part(leg, 'tube', '#a65b39', 0, -3, 0, 4.9, 2.2, 4.9);
      ball(leg, gold, 0, -3, 4.6, 1.4);
      const arm = group(body, 10 * s, 20, 0);
      arm.rotation.z = s === 1 && cls === 'archer' ? 1.02 : s * 0.36;
      ball(arm, cloth, 0, -2, 0, 4.4, 6, 4.6);
      part(arm, 'tube', gold, 0, -5, 0, 4.4, 1.8, 4.4);
      ball(arm, skin, 0, -8, 1.8, 3.9, 4, 4.2);
    }
    part(body, 'skirt', cloth, 0, 16, 0, 11.4, 17, 9);
    part(body, 'tube', gold, 0, 8.7, 0, 11.5, 1.6, 9.2);
    part(body, 'tube', leather, 0, 13, 0, 10.8, 3, 8.6);
    block(body, gold, 0, 13, 8.5, 5, 3.9, 1.3);
    const scarf = hat === 'band' ? '#f43835' : gold;
    ball(body, scarf, 0, 24, 0, 12.6, 4.2, 11);
    part(body, 'gem', '#3ad8f5', 0, 22, 10.6, 2.8, 3.2, 1.6);
    const cape = group(body, 0, 22, -6);
    part(cape, 'skirt', scarf, 0, -7, -4, 13, 18, 3, 0, 0.41);
    const h = group(body, 0, 41, 0);
    h.rotation.x = -0.12;
    ball(h, hair, 0, 3, -2, 21, 19, 18);
    ball(h, skin, 0, -1.4, 2, 19, 16.8, 16.8);
    for (const s of [-1, 1]) {
      ball(h, skin, s * 18, -4, 2, 3.3, 4, 3.6);
      ball(h, hair, s * 16.6, 3, 6, 4.2, 9, 6, s * 0.22);
      ball(h, hair, s * 14, 9, 3, 7.3, 8, 11, s * 0.15);
    }
    eyes(h, 7.4, -4, 17.2, 2.25);
    for (let j = -2; j <= 2; j++) {
      const tuft = group(h, j * 6.05, 10.2 - Math.abs(j) * 0.65, 15.3 - j * j * 1.12, 0.285 * j);
      ball(tuft, hair, 0, 0, 0, 5.35, j === 0 ? 10 : 7.9, 4.25, -0.41 + j * 0.08);
    }
    if (hat === 'wizard') {
      const cap = group(h, 0, 14, 0);
      cap.rotation.z = -0.13;
      ball(cap, cloth, 0, 0, 0, 27, 3.8, 24);
      part(cap, 'tube', gold, 0, 0, 0, 27.85, 1.2, 24.85);
      cone(cap, cloth, -3, 14, 0, 20, 31, 18, 0.21);
      part(cap, 'skirt', leather, -1, 6, 0, 18.8, 6, 18);
      part(cap, 'gem', gold, 0, 6, 16, 4.6, 5.5, 2.6);
      ball(cap, gold, -7, 29, 0, 3);
    } else if (hat === 'cap') {
      ball(h, cloth, 0, 16, -2, 22, 8, 18, -0.14);
      part(h, 'tube', leather, 0, 11, 0, 21.7, 3.8, 20.5);
      ball(h, cloth, 0, 11, 13, 19, 2.6, 11);
      ball(h, gold, 12, 13, 17, 2.8);
      cone(h, cloth, -10, 19, -5, 12, 24, 12, 0.94);
      ball(h, white, 16, 21, 14, 3, 11, 2, -0.55);
      ball(h, gold, 11, 14, 8, 3);
    } else if (hat === 'band') {
      for (let j = -2; j <= 2; j++) {
        cone(h, hair, j * 6, 19 - Math.abs(j) * 1.4, -3, 8, 14 + 2 * (j % 2), 9, 0.58 - j * 0.24);
      }
      part(h, 'tube', '#a33125', 0, 9, 0, 21.5, 4, 20);
      part(h, 'tube', gold, 0, 10, 0, 21.65, 1.2, 20.1);
      part(h, 'gem', gold, 0, 9, 20, 4, 5, 2);
      part(h, 'gem', '#45dcff', 0, 9, 21.8, 2.3, 3, 1.2);
    } else if (spec.id === 'chief') {
      ball(h, white, 0, -14, 12, 12, 8, 5);
      for (const s of [-1, 1]) ball(h, white, 5 * s, -9, 17, 6, 2.4, 2, -s * 0.3);
    }
    const hand = cls && weapon(body, cls),
      rest = hand?.rotation.z;
    p.animate = (t, step, swing, dead) => {
      body.position.y = Math.abs(step) * 2 + Math.sin(t * 3) * 0.7;
      boots[0].rotation.x = step * 0.65;
      boots[1].rotation.x = -step * 0.65;
      cape.rotation.x = 0.1 + step * 0.2 + Math.sin(t * 4) * 0.1;
      body.rotation.y = Math.sin(swing * PI) * 0.67;
      if (hand) {
        hand.rotation.z = rest + swing * 0.84;
        hand.rotation.x = Math.sin(swing * PI) * 1.12;
      }
      p.rotation.z = dead ? PI / 2 : 0;
    };
    return p;
  }
  function creature(shape, c, boss = false) {
    const p = group(),
      body = group(p),
      wings = [];
    const y = {
      slime: 14,
      bug: 14,
      beast: 19,
      shroom: 15,
      bat: 26,
      cactus: 20,
      skull: 32,
      golem: 36,
      sprite: 28,
      eye: 26,
      ghost: 27,
      dragon: 30,
      demon: 34,
    }[shape];
    const base = shape === 'shroom' ? white : shape === 'skull' ? '#fff0ce' : c;
    const h = group(body, 0, y, 0);
    h.rotation.x = -0.18;
    if (shape === 'golem') {
      block(h, c, 0, 0, 0, 32, 27, 27);
      block(h, ink, 0, 0, 14, 27, 9, 1);
      for (const s of [-1, 1]) {
        block(h, c, s * 20, -12, 0, 12, 22, 16, -s * 0.28);
        block(h, c, s * 9, -26, 0, 13, 18, 18);
        part(h, 'shine', '#77fff4', s * 6, 1, 15, 3, 2, 1);
      }
      part(h, 'gem', gold, 0, 11, 13, 4, 6, 3);
    } else {
      ball(h, base, 0, 0, 0, 17, shape === 'slime' ? 13 : 15, 15);
      if (shape === 'eye') {
        ball(h, white, 0, 0, 10, 13, 12, 8);
        ball(h, '#fc553d', 0, 0, 16, 8, 9, 3);
        ball(h, ink, 0, 0, 19, 3, 7, 1);
        ball(h, white, -2, 4, 20, 2);
      } else eyes(h, 6, 0, 14, shape === 'skull' ? 3.6 : 2.1);
      if (shape === 'shroom') {
        ball(h, c, 0, 12, 0, 23, 14, 22);
        for (let j = 0; j < 7; j++) ball(h, white, 17 * Math.cos(j * 0.9), 19, 17 * Math.sin(j * 0.9), 4.3, 3.6, 4.3);
        ball(h, white, 0, 25, 0, 6, 2, 6);
      } else if (shape === 'slime') {
        ball(h, c, 0, -7, 0, 19, 7.5, 16);
        ball(h, '#edffff', -7, 8, 9, 4, 2, 2, 0.34);
        ball(h, '#edffff', -2, 10, 9, 1.4);
      } else if (shape === 'beast') {
        ball(h, '#ffaf92', 0, -5, 15, 7, 4.5, 3);
      } else if (shape === 'sprite') {
        cone(h, c, 2, 15, 0, 12, 22, 12, -0.29);
      } else if (shape === 'skull' || shape === 'dragon' || shape === 'demon') {
        part(body, 'skirt', c, 0, 12, 0, 14, 23, 11);
        part(body, 'gem', gold, 0, 14, 11, 4, 5, 3);
        if (shape === 'skull') for (let i = -1; i <= 1; i++) block(h, white, 4 * i, -10, 11, 3.6, 7, 3);
      }
      for (const s of [-1, 1]) {
        if (['beast', 'bug', 'shroom', 'dragon', 'demon'].includes(shape)) ball(body, leather, s * 8, 4, 3, 5, 4, 6);
        if (['bat', 'beast', 'dragon', 'demon'].includes(shape))
          cone(h, shape === 'beast' ? c : white, s * 11, 14, -2, 5, 14, 5, -s * 0.36);
        if (['bat', 'dragon', 'eye', 'demon', 'sprite'].includes(shape)) {
          const wing = group(h, s * 14, 0, -3);
          wings.push(wing);
          for (let i = 0; i < 3; i++)
            ball(
              wing,
              shape === 'sprite' ? white : c,
              s * (7 - i),
              5 - i * 5,
              0,
              10 - i * 1.7,
              4,
              3,
              s * (0.59 - i * 0.28)
            );
        }
        if (shape === 'beast') ball(h, ink, 3 * s, -5, 18, 1.3);
        if (shape === 'bug') {
          for (let j = 0; j < 2; j++) ball(h, ink, s * (10 - j * 5), 9 + j * 4, 7, 3);
          ball(h, ink, s * 7, 16, 5, 2.7);
        }
        if (shape === 'cactus') {
          ball(h, c, 18 * s, -3, 0, 5, 10, 5, -s * 0.38);
          cone(h, white, 11 * s, 10, 5, 2.8, 9, 3, -s * 0.72);
          ball(h, '#fc6e91', s * 3, 15, 0, 4);
        }
        if (shape === 'ghost') ball(h, c, s * 12, -8, 0, 5, 10, 5, s * 0.65);
      }
    }
    if (boss) {
      const crown = group(h, 0, shape === 'shroom' ? 29 : 18, 0);
      part(crown, 'tube', gold, 0, 0, 0, 11, 5, 10);
      for (let i = 0; i < 6; i++) cone(crown, gold, 8 * Math.cos((i * PI) / 3), 5, 8 * Math.sin((i * PI) / 3), 3.4, 8);
      part(crown, 'gem', '#f23d72', 0, 1, 10, 3, 4, 2);
    }
    p.animate = (t, wind) => {
      body.position.y = (wind ? 5 : 0) + Math.abs(Math.sin(t * 3)) * 3;
      body.scale.y = 1 + Math.sin(t * 6) * 0.042;
      wings.forEach((w, i) => (w.rotation.z = Math.sin(t * 10) * (i ? 1 : -1) * 0.53));
    };
    return p;
  }
  return { shapes, group, part, ball, block, cone, human, creature };
}
