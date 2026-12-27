// Static hulls and scenery are baked once. Each hull is a single draw call.
function createFlightScene(canvas) {
  const T = THREE,
    scene = new T.Scene(),
    camera = new T.PerspectiveCamera(56, 1, 0.3, 260);
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'high-performance',
  });
  const half = Math.tan((camera.fov * Math.PI) / 360);
  const metal = new T.MeshPhongMaterial({
    vertexColors: true,
    flatShading: true,
    shininess: 28,
    specular: 0x383b48,
    side: T.DoubleSide,
  });
  const light = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide });
  const sun = new T.DirectionalLight(0xfff0d6, 2.5);
  sun.position.set(6, 10, -3);
  const fill = new T.DirectionalLight(0xd5ecff, 1.3);
  fill.position.set(-3, 2, 5);
  scene.add(sun, fill, new T.HemisphereLight(0xe8f5ff, 0x776b8f, 1.65));
  const box = new T.BoxGeometry(),
    ball = new T.IcosahedronGeometry(0.5, 1);
  const rock = new T.DodecahedronGeometry(0.5, 0);
  const tube = new T.CylinderGeometry(0.5, 0.5, 1, 10).rotateX(Math.PI / 2);
  const column = new T.CylinderGeometry(0.44, 0.55, 1, 7);
  const shard = new T.ConeGeometry(0.5, 1, 5);
  const ring = new T.TorusGeometry(0.5, 0.026, 6, 24);
  const white = 0xf9faff,
    blue = 0x164cc6,
    ink = 0x192439,
    grey = 0x56667e,
    yellow = 0xffa516,
    red = 0xe52a3c;
  function model(build) {
    const out = new T.Group(),
      sets = [[], []],
      colors = [[], []];
    function put(geo, color, x, y, z, w, h, d, rz = 0, rx = 0, ry = 0, lit = 0) {
      const mat = new T.Matrix4()
        .makeRotationFromEuler(new T.Euler(rx, ry, rz))
        .scale(new T.Vector3(w, h, d))
        .setPosition(x, y, z);
      const rgb = new T.Color(color),
        v = new T.Vector3(),
        attr = geo.attributes.position;
      for (let i = 0; i < (geo.index?.count || attr.count); i++) {
        v.fromBufferAttribute(attr, geo.index ? geo.index.getX(i) : i).applyMatrix4(mat);
        sets[lit].push(v.x, v.y, v.z);
        colors[lit].push(rgb.r, rgb.g, rgb.b);
      }
    }
    // Extrude an arbitrary convex planform, with optional sweep and dihedral.
    function wing(color, side, coords, y, h, tilt = 0) {
      const points = coords.map(([x, z]) => new T.Vector2(x * side, -z));
      const geom = new T.ExtrudeGeometry(new T.Shape(points), { depth: h, bevelEnabled: false }).rotateX(
        -Math.PI / 2,
      );
      put(geom, color, 0, y, 0, 1, 1, 1, tilt * side);
      geom.dispose();
    }
    build(put, wing);
    sets.forEach((xyz, i) => {
      if (!xyz.length) return;
      const geo = new T.BufferGeometry();
      geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
      geo.setAttribute('color', new T.Float32BufferAttribute(colors[i], 3));
      geo.computeVertexNormals();
      out.add(new T.Mesh(geo, i ? light : metal));
    });
    return out;
  }
  const plane = model((put, wing) => {
    for (const s of [-1, 1]) {
      wing(
        blue,
        s,
        [
          [0.1, -1.84],
          [0.61, -0.55],
          [1.94, 0.72],
          [1.88, 0.94],
          [0.2, 0.62],
        ],
        0,
        0.09,
      );
      wing(
        white,
        s,
        [
          [0.22, -1.43],
          [0.58, -0.51],
          [1.82, 0.68],
          [1.7, 0.78],
          [0.3, 0.54],
        ],
        0.09,
        0.045,
      );
      wing(
        yellow,
        s,
        [
          [1.22, 0.13],
          [1.43, 0.33],
          [1.34, 0.74],
          [1.08, 0.69],
        ],
        0.14,
        0.015,
      );
      wing(
        ink,
        s,
        [
          [1.77, 0.6],
          [1.91, 0.47],
          [1.98, 0.92],
          [1.78, 0.97],
        ],
        0.08,
        0.085,
      );
      wing(
        white,
        s,
        [
          [0.25, -0.7],
          [0.63, 0.05],
          [0.66, 0.78],
          [0.27, 0.76],
        ],
        0.13,
        0.09,
      );
      wing(
        blue,
        s,
        [
          [0.02, -1.98],
          [0.37, -0.69],
          [0.12, 0.66],
          [0, 0.7],
        ],
        0.12,
        0.1,
      );
      put(tube, ink, s * 0.43, 0.09, 0.19, 0.53, 0.51, 1.46);
      put(tube, white, s * 0.43, 0.1, 0.04, 0.55, 0.53, 1.15);
      put(tube, blue, s * 0.43, 0.11, 0.46, 0.56, 0.54, 0.14);
      put(tube, grey, s * 0.43, 0.09, 0.75, 0.55, 0.53, 0.18);
      put(tube, ink, s * 0.43, 0.09, 0.9, 0.48, 0.46, 0.2);
      put(tube, 0x22dfff, s * 0.43, 0.09, 1, 0.382, 0.37, 0.028, 0, 0, 0, 1);
      put(tube, white, s * 0.43, 0.09, 1.02, 0.26, 0.26, 0.03, 0, 0, 0, 1);
      for (let j = 0; j < 3; j++) put(box, ink, s * 0.46, 0.375, 0.12 * j - 0.16, 0.23, 0.02, 0.064);
      // Tall swept twin stabilizers with gold ID stripes.
      for (const [y, z, h, d, c] of [
        [0.47, 0.5, 0.66, 0.54, blue],
        [0.71, 0.68, 0.145, 0.51, yellow],
        [0.84, 0.76, 0.13, 0.48, white],
      ]) {
        put(box, c, s * (0.55 + y * 0.32), y, z, 0.07, h, d, -s * 0.32, 0.57);
      }
      put(box, grey, 1.58 * s, 0.055, 0.48, 0.12, 0.13, 0.8);
      put(box, 0x92ffff, 1.58 * s, 0.1, 0.04, 0.08, 0.07, 0.12, 0, 0, 0, 1);
    }
    put(ball, white, 0, 0.11, -0.5, 0.54, 0.48, 3.15);
    put(ball, ink, 0, 0.31, -0.68, 0.47, 0.45, 1.34);
    put(ball, 0x227eb0, 0, 0.37, -0.76, 0.39, 0.4, 1.13);
    put(box, blue, 0, 0.24, 0.36, 0.24, 0.18, 0.85);
    put(box, yellow, 0, 0.34, 0.45, 0.1, 0.01, 0.48);
  });
  function foe(type, stage) {
    const boss = type === 3,
      armor = type === 2,
      tone = boss
        ? [0xb62532, 0x673ab5, 0x263566, 0x448ac0, 0xb23817, 0x4f2372][stage]
        : armor
          ? 0x8241bc
          : type
            ? 0xff5e16
            : red;
    return model((put, wing) => {
      for (const s of [-1, 1]) {
        const tilt = type === 1 ? -0.65 : armor ? 0.48 : 0.09;
        wing(
          ink,
          s,
          [
            [0.18, 0.48],
            [1.58, -0.42],
            [1.34, -0.83],
            [0.26, -0.53],
          ],
          0,
          0.18,
          tilt,
        );
        wing(
          tone,
          s,
          [
            [0.22, 0.51],
            [1.49, -0.3],
            [1.28, -0.55],
            [0.28, -0.31],
          ],
          0.13,
          0.11,
          tilt,
        );
        put(box, ink, 0.86 * s, 0.04, 0.02, 0.29, 0.38, 1.05, -s * 0.12);
        put(box, tone, 0.86 * s, 0.19, 0.09, 0.31, 0.15, 0.82);
        put(tube, 0xff3b18, 0.86 * s, 0.05, 0.56, 0.17, 0.17, 0.12, 0, 0, 0, 1);
        put(box, tone, 0.45 * s, 0.27, -0.44, 0.12, 0.62, 0.48, -s * 0.49, -0.46);
        if (boss || armor) {
          put(rock, grey, 1.19 * s, 0.04, 0, 0.91, 0.86, 1.44);
          put(tube, ink, 1.19 * s, 0.04, 0.51, 0.55, 0.55, 0.65);
          put(tube, 0xff6522, 1.19 * s, 0.04, 0.85, 0.42, 0.42, 0.05, 0, 0, 0, 1);
          put(tube, 0xffec8b, 1.19 * s, 0.04, 0.88, 0.23, 0.23, 0.04, 0, 0, 0, 1);
        }
        if (boss) {
          if (stage === 3) {
            for (let j = 0; j < 4; j++) {
              put(
                shard,
                j % 2 ? white : 0x73c9ff,
                s * (1.2 + j * 0.25),
                0.5 - j * 0.22,
                -0.23,
                0.46,
                2.3 - j * 0.19,
                0.58,
                -s * 0.85,
              );
              put(
                box,
                0x55ffff,
                s * (1.21 + j * 0.25),
                0.54 - j * 0.22,
                0.2,
                0.07,
                1.5 - j * 0.17,
                0.1,
                -s * 0.85,
                0,
                0,
                1,
              );
            }
          }
          if (stage === 4) {
            for (const v of [-1, 1]) {
              put(tube, ink, 1.64 * s, 0.5 * v, 0.14, 0.95, 0.94, 1.64);
              put(tube, 0xff5800, 1.64 * s, 0.5 * v, 0.98, 0.66, 0.66, 0.1, 0, 0, 0, 1);
              put(tube, 0xffde4e, 1.64 * s, 0.5 * v, 1.05, 0.37, 0.37, 0.1, 0, 0, 0, 1);
            }
          }
          if (stage === 5) {
            put(ring, 0xffb13a, 0, 0, -0.83, 4.3, 1.64, 1, 0.52 * s, 0, 0, 1);
            put(rock, 0x852bcc, 1.7 * s, 0, 0, 0.98, 2.45, 1.3, -0.34 * s);
            put(ring, 0xf479ff, 1.7 * s, 0, 0.66, 0.62, 0.62, 0.7, 0, 0, 0, 1);
          }
          for (let i = 0; i < 4; i++) {
            const a = i * 0.21;
            put(box, i % 2 ? grey : tone, s * (1.58 + a), 0.22 - a, -0.2 - a, 0.27, 0.38, 1.65 - a);
            put(box, 0xff391b, s * (1.58 + a), 0.22 - a, 0.65 - a * 1.5, 0.17, 0.09, 0.04, 0, 0, 0, 1);
          }
          for (const f of [-1, 1]) {
            put(
              box,
              tone,
              s * 1.3,
              f * 0.65,
              -0.24,
              0.22,
              stage === 1 ? 1.75 : 1,
              0.71,
              -s * f * (stage === 0 ? 1 : 0.52),
              -0.36 * f,
            );
          }
        }
      }
      put(rock, tone, 0, 0, -0.12, 1.47, 1, 1.8);
      put(rock, ink, 0, 0, 0.34, 1.06, 0.81, 1.2);
      put(tube, 0xff2134, 0, 0, 0.87, 0.55, 0.55, 0.19, 0, 0, 0, 1);
      put(ball, 0xffefbc, 0, 0, 0.99, 0.35, 0.35, 0.23, 0, 0, 0, 1);
      if (boss) {
        put(ring, stage === 2 ? 0xe066ff : yellow, 0, 0, 1, 1, 1, 1, 0, 0, 0, 1);
        if (stage === 2) put(ring, 0xf46aff, 0, 0, -1, 3.35, 3.35, 2, 0, 0, 0, 1);
      }
    });
  }
  const drone = model((put) => {
    put(rock, ink, 0, 0, 0, 1.65, 1.65, 1.8);
    put(ring, 0xff6633, 0, 0, 0.55, 1.4, 1.4, 1.4, 0, 0, 0, 1);
    put(ball, 0xffcd4e, 0, 0, 0.76, 0.87, 0.87, 0.55, 0, 0, 0, 1);
    for (let j = 0; j < 6; j++) {
      const a = (j * Math.PI) / 3;
      put(box, j % 2 ? yellow : red, Math.cos(a) * 0.83, Math.sin(a) * 0.83, 0, 0.81, 0.24, 0.55, a);
    }
  });
  const prototypes = [foe(0), foe(1), foe(2), null, drone];
  const terrain = [];
  function scenery(stage, i) {
    return model((put) => {
      if (stage === 0) {
        const h = 14 + ((i * 17) % 23);
        for (let j = 0; j < 7; j++) {
          const a = j * 2.4,
            top = h - j * 1.4;
          const x = Math.cos(a) * 4,
            z = Math.sin(a) * 4;
          put(column, [0xac6544, 0xda8953, 0xebaf6f][j % 3], x, top - 29, z, 7, 58, 7);
          put(column, 0x4e9941, x, top + 0.2, z, 7.1, 0.75, 7.1);
          for (let k = 0; k < 3; k++) {
            const y = top - 2 - k * 6;
            put(rock, k % 2 ? 0xb66d45 : 0xcb864b, x + Math.sin(i + k) * 1.5, y, z, 8.4, 7.5, 8.2, i, k);
          }
          if (j < 3) {
            put(box, white, x, top + 2, z, 1.6, 5 + j, 1.6);
            put(box, blue, x, top + 3, z, 1.7, 0.7, 1.7);
            put(box, white, x, top + 5, z, 0.16, 5, 0.16);
          }
        }
      } else if (stage === 1) {
        for (let j = 0; j < 4; j++) {
          const h = 15 + ((i * 19 + j * 13) % 32),
            x = j * 3 - 4,
            z = Math.cos(j * 8) * 4;
          put(box, 0x36315e, x, h - 31, z, 4, 62, 5);
          put(box, 0x241e41, x, h, z, 3, 3, 4);
          put(box, 0xf97154, x, h + 2, z, 0.2, 4, 0.2, 0, 0, 0, 1);
          for (let m = 0; m < 13; m++)
            put(box, j % 2 ? 0xf7976a : 0x9b8de6, x, h - 1 - m * 2, z, 4.05, 0.18, 5.04, 0, 0, 0, 1);
        }
      } else if (stage === 3) {
        for (let j = 0; j < 10; j++) {
          const h = 22 + ((i * 11 + 7 * j) % 26);
          put(
            shard,
            [0x3882bc, 0x80dffc, 0xc6faff][j % 3],
            Math.sin(j * 7) * 5,
            -10,
            Math.cos(j * 5) * 6,
            6,
            h * 1.8,
            7,
            0.16 * Math.sin(j * 4),
            0,
            i,
          );
        }
      } else if (stage === 4) {
        for (let j = 0; j < 6; j++) {
          const h = 12 + ((17 * i + 5 * j) % 26);
          const x = Math.cos(j * 4) * 4,
            z = Math.sin(j * 4) * 4;
          put(column, 0x332843, x, h - 29, z, 6, 58, 6);
          put(column, 0xff5b0c, x, h, z, 5.3, 0.43, 5.3, 0, 0, 0, 1);
          put(column, 0x291b33, x, h + 1, z, 5.2, 1.65, 5.2);
          put(rock, 0xff9735, x, h + 3 + j, z, 0.45, 0.8, 0.5, i, j, 0, 1);
        }
      } else if (stage === 5) {
        for (let j = 0; j < 7; j++) {
          const x = Math.cos(j * 4) * 5,
            y = Math.sin(j * 4) * 11;
          put(rock, 0x301641, x, y, j, 5, 4, 7, i, j);
          put(ring, j % 2 ? 0xac4fff : 0xff9c40, x, y, j, 6.7, 6.7, 2, i, 0.78, j, 1);
        }
      } else {
        for (let j = 0; j < 9; j++)
          put(
            rock,
            j % 2 ? 0x554367 : 0x393754,
            Math.cos(j * 9) * 6,
            Math.sin(j * 3.6) * 13,
            j,
            3 + j,
            2 + j,
            3 + j,
            j,
            i,
          );
      }
    });
  }
  let level,
    ratio,
    lastW = 0,
    lastH = 0;
  function resize(w, h) {
    if (lastW === w && lastH === h) return;
    lastW = w;
    lastH = h;
    ratio = Math.min(window.devicePixelRatio || 1, 1.6, Math.sqrt(2500000 / (w * h)));
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(ratio);
    renderer.setSize(w, h, false);
  }
  function reset(stage) {
    scene.clear();
    scene.add(sun, fill, new T.HemisphereLight(0xe8f5ff, 0x776b8f, 1.65), plane);
    terrain.forEach((m) => m.children.forEach((c) => c.geometry.dispose()));
    terrain.length = 0;
    level = stage;
    prototypes[3]?.children.forEach((c) => c.geometry.dispose());
    prototypes[3] = foe(3, stage);
    scene.fog = new T.Fog([0xc6e8ff, 0xeb8693, 0x302859, 0x70a7c7, 0xa1402d, 0x33114c][stage], 26, 175);
    sun.color.set([0xfff3db, 0xffaa7d, 0xa6dbff, 0x98fff3, 0xff955b, 0xe6baff][stage]);
    for (let i = 0; i < 22; i++) {
      const m = scenery(stage, i);
      terrain.push(m);
      scene.add(m);
    }
  }
  function place(mesh, x, y, d) {
    mesh.position.set(x * d * half * camera.aspect, y * d * half, -d);
  }
  function draw(game) {
    const { time, player, aim, enemies, roll } = game;
    const scale = Math.min(1, camera.aspect * 0.92);
    terrain.forEach((m, i) => {
      const d = ((i * 8.7 + 190 - ((time * (level % 3 === 2 ? 26 : 37)) % 190)) % 190) - 7;
      const side = i % 2 ? 1 : -1;
      m.position.set(
        side * (11 + camera.aspect * (7 + Math.max(d, 0) * 0.28) + Math.sin(i * 7) * 3) - player.x * 2,
        (level % 3 === 2 ? Math.sin(i * 19) * 12 : -27) - player.y * 1.6,
        -d,
      );
      m.rotation.y = i + (level % 3 === 2 ? time * 0.28 : 0);
    });
    plane.visible = game.hp > 0;
    place(plane, player.x, player.y, 8);
    plane.scale.setScalar(0.87 * scale);
    plane.rotation.set(0.18 + aim.y * 0.13, -aim.x * 0.24, -(aim.x * 0.21 + game.bank) + roll, 'YXZ');
    for (const e of enemies) {
      if (!e.mesh) {
        e.mesh = prototypes[e.kind].clone();
        scene.add(e.mesh);
      }
      place(e.mesh, e.x, e.y, e.d);
      e.mesh.scale.setScalar(e.size * scale);
      e.mesh.rotation.set(0.12, -e.x * 0.36, -e.tilt);
      e.mesh.children[0].material = e.flash > 0 ? light : metal;
    }
    renderer.render(scene, camera);
  }
  function engine(side) {
    return plane.localToWorld(new T.Vector3(side * 0.43, 0.09, 1.05)).project(camera);
  }
  return {
    reset,
    resize,
    draw,
    engine,
    remove: (e) => {
      if (e.mesh) scene.remove(e.mesh);
    },
  };
}
