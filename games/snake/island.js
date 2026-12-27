// The simulation owns grid coordinates. Only this view knows about camera angles and world space.
function createIsland(canvas, size) {
  const mid = (size - 1) / 2;
  const gl = window.THREE && canvas.getContext('webgl2', { antialias: true, alpha: false });
  if (!gl) {
    document.getElementById('view').hidden = true;
    return flatIsland(canvas, size);
  }
  const T = THREE,
    renderer = new T.WebGLRenderer({ canvas, context: gl, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(620, 620, false);
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-10, 10, 10, -10, 0.1, 110);
  scene.background = new T.Color(0x319ea4);
  scene.add(new T.HemisphereLight(0xfffbe2, 0xa7b7d8, 1.45));
  const sun = new T.DirectionalLight(0xfff2cc, 2.1);
  sun.position.set(-6, 12, 5);
  scene.add(sun);
  const sphere = new T.SphereGeometry(1, 14, 10),
    cube = new T.BoxGeometry(),
    pebble = new T.DodecahedronGeometry(1, 0);
  const mats = new Map();
  function mat(color) {
    if (!mats.has(color)) mats.set(color, new T.MeshLambertMaterial({ color }));
    return mats.get(color);
  }
  function mesh(parent, geo, color, x, y, z, a, b = a, c = a) {
    const m = new T.Mesh(geo, mat(color));
    m.position.set(x, y, z);
    m.scale.set(a, b, c);
    parent.add(m);
    return m;
  }
  const oval = (...p) => mesh(p[0], sphere, ...p.slice(1));
  const group = () => {
    const g = new T.Group();
    scene.add(g);
    return g;
  };
  // Batch the tiles, lily pads, shadows and body. The mesh buffers survive restarts.
  const obj = new T.Object3D(),
    tint = new T.Color();
  function batch(geometry, count) {
    const m = new T.InstancedMesh(geometry, mat(0xffffff), count);
    scene.add(m);
    m.frustumCulled = false;
    m.count = 0;
    return {
      reset() {
        m.count = 0;
      },
      put(color, x, y, z, w, h = w, d = w, angle = 0) {
        obj.position.set(x, y, z);
        obj.scale.set(w, h, d);
        obj.rotation.set(0, angle, 0);
        obj.updateMatrix();
        m.setMatrixAt(m.count, obj.matrix);
        m.setColorAt(m.count++, tint.set(color));
      },
      flush() {
        m.instanceMatrix.needsUpdate = true;
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
      },
    };
  }
  const board = batch(cube, 600),
    pond = batch(new T.SphereGeometry(1, 10, 7), 800);
  board.put(0x305d59, 0, -0.78, 0, size + 0.74, 1, size + 0.74);
  board.put(0xcb8042, 0, -0.48, 0, size + 0.6, 0.55, size + 0.6);
  board.put(0xffcb68, 0, -0.25, 0, size + 0.45, 0.25, size + 0.45);
  board.put(0x528750, 0, -0.15, 0, size + 0.1, 0.21, size + 0.1);
  for (let z = -mid; z <= mid; z++)
    for (let x = -mid; x <= mid; x++) {
      board.put((x + z) % 2 ? 0xa8d964 : 0xbbe67a, x, -0.08, z, 0.994, 0.16, 0.994);
    }
  const rim = batch(cube, 80);
  let lastMode;
  function borders(mode) {
    if (lastMode === mode) return;
    lastMode = mode;
    rim.reset();
    for (let i = -mid; i <= mid; i++)
      for (const side of [-1, 1]) {
        const edge = side * (mid + 0.61),
          warp = mode === 'wrap',
          color = warp ? 0x49f7ff : i % 2 ? 0xffde86 : 0xffefad;
        const l = warp ? 0.55 : 0.96;
        rim.put(color, i, 0.025, edge, l, 0.15, 0.2);
        rim.put(color, edge, 0.025, i, 0.2, 0.15, l);
      }
    rim.flush();
  }
  for (let i = 0; i < 140; i++) {
    const x = Math.sin(i * 4.25) * 12,
      z = Math.cos(i * 2.52) * 12;
    if (Math.max(Math.abs(x), Math.abs(z)) < 9) continue;
    pond.put(0x62d5c7, x, -1.1, z, 0.2 + (i % 7) * 0.11, 0.07, 0.06);
    if (i % 3 !== 0) continue;
    pond.put(0x187879, x + 0.08, -1.05, z + 0.13, 0.67, 0.06, 0.64);
    pond.put(i % 2 ? 0x77c752 : 0x4bc88d, x, -0.98, z, 0.59, 0.08, 0.57);
    if (i % 2) continue;
    for (let j = 0; j < 6; j++) {
      const a = (j * Math.PI) / 3;
      pond.put(0xffbad4, x + 0.21 * Math.cos(a), -0.8, z + 0.21 * Math.sin(a), 0.21, 0.15, 0.11, -a);
    }
    pond.put(0xffce52, x, -0.7, z, 0.16);
  }
  // Flowering tufts frame the corners, clear of the playable squares.
  for (const x of [-9, 9])
    for (const z of [-9, 9]) {
      for (let i = 0; i < 12; i++)
        pond.put(
          i % 2 ? 0x36a870 : 0x95d343,
          x + 0.55 * Math.sin(i * 2.3),
          -0.24,
          z + 0.55 * Math.cos(i * 2.3),
          0.35,
          0.6 + 0.2 * Math.sin(i),
          0.34,
        );
      for (let i = 0; i < 6; i++)
        pond.put(
          0xfff7e5,
          x + 0.33 * Math.sin(i * 1.05),
          0.47,
          z + 0.33 * Math.cos(i * 1.05),
          0.22,
          0.15,
          0.22,
        );
      pond.put(0xffaa32, x, 0.58, z, 0.25);
    }
  board.flush();
  pond.flush();
  const head = group(),
    eyes = [];
  oval(head, 0x107959, 0, 0, 0, 0.67, 0.61, 0.69);
  oval(head, 0x25c78b, 0, 0.075, 0.03, 0.665, 0.6, 0.68);
  oval(head, 0xffeca8, 0, -0.15, 0.345, 0.55, 0.32, 0.43);
  for (const s of [-1, 1]) {
    oval(head, 0x25c78b, s * 0.305, 0.36, 0.18, 0.29, 0.34, 0.29);
    const eye = new T.Group();
    head.add(eye);
    eyes.push(eye);
    eye.position.set(s * 0.315, 0.36, 0.36);
    oval(eye, 0xfffef5, 0, 0, 0, 0.247, 0.281, 0.21);
    oval(eye, 0x153242, s * 0.025, 0.03, 0.138, 0.169, 0.207, 0.135);
    oval(eye, 0xffffff, -0.024, 0.112, 0.247, 0.058);
    oval(head, 0xff9888, s * 0.453, 0.037, 0.483, 0.105, 0.052, 0.052);
    oval(head, 0x36533b, s * 0.105, 0.025, 0.704, 0.032, 0.04, 0.035);
    const leaf = oval(head, s === 1 ? 0x97de28 : 0xb9f42d, s * 0.12, 0.78, -0.12, 0.115, 0.26, 0.09);
    leaf.rotation.z = -s * 0.72;
  }
  const tongue = oval(head, 0xf33554, 0, -0.23, 0.79, 0.078, 0.035, 0.21);
  const food = {};
  for (const [kind, col] of Object.entries({
    apple: 0xff2337,
    gold: 0xffb000,
    mush: 0xe34926,
    ice: 0x5ddfff,
  })) {
    const g = (food[kind] = group());
    if (kind === 'ice') {
      mesh(g, pebble, col, 0, 0, 0, 0.59).rotation.y = 0.6;
      for (const s of [-1, 1]) mesh(g, cube, 0xf4ffff, 0, 0.47, 0, 0.77, 0.06, 0.085).rotation.y = s * 0.785;
    } else if (kind === 'mush') {
      oval(g, 0xffedbc, 0, -0.16, 0, 0.24, 0.38, 0.24);
      oval(g, col, 0, 0.15, 0, 0.56, 0.36, 0.56);
      for (let i = 0; i < 6; i++)
        oval(g, 0xfffeec, 0.33 * Math.sin(i * 1.05), 0.42, 0.33 * Math.cos(i * 1.05), 0.094);
    } else {
      for (const s of [-1, 1]) oval(g, col, s * 0.128, 0, 0, 0.383, 0.48, 0.46);
      oval(g, 0xffbcbc, -0.26, 0.259, 0.274, 0.072, 0.118, 0.069).rotation.z = -0.56;
      mesh(g, cube, 0x703420, 0, 0.52, 0, 0.085, 0.38, 0.085).rotation.z = -0.22;
      oval(g, 0x268742, 0.187, 0.63, 0, 0.25, 0.098, 0.128).rotation.z = 0.42;
    }
  }
  const ring = mesh(scene, new T.TorusGeometry(0.62, 0.045, 8, 36), 0xfff4ba, 0, 0.05, 0, 1);
  ring.rotation.x = Math.PI / 2;
  const stones = batch(pebble, 170),
    shade = batch(new T.SphereGeometry(1, 12, 6), 500);
  const body = batch(new T.SphereGeometry(1, 16, 10), size * size * 3);
  const sparks = batch(pebble, 12);
  let oldRocks, lastCamKey = '', sparksActive = false;
  return ({ segments, apple, extra, rocks, mode, dir, time, menu, top, pulse, dead }) => {
    borders(mode);
    const camKey = (menu ? 'm' : '') + (top ? 't' : '');
    if (camKey !== lastCamKey) {
      lastCamKey = camKey;
      const a = menu ? 0.48 : top ? 1.49 : 1.06;
      camera.zoom = menu ? 2.25 : 1;
      camera.updateProjectionMatrix();
      const z = menu ? -5.4 : 0;
      camera.position.set(0, Math.sin(a) * 42, z + Math.cos(a) * 42);
      camera.lookAt(0, 0, z);
    }
    shade.reset();
    body.reset();
    if (oldRocks !== rocks) {
      oldRocks = rocks;
      stones.reset();
      for (const k of rocks) {
        const [x, y] = k.split(',').map(Number);
        stones.put(0x525477, x - mid, 0.35, y - mid, 0.65, 0.68, 0.62, x * y);
        stones.put(0x938aae, x - mid - 0.065, 0.67, y - mid, 0.51, 0.38, 0.52, x * y);
      }
      stones.flush();
    }
    for (const [kind, g] of Object.entries(food)) {
      const target = kind === 'apple' ? apple : extra?.kind === kind ? extra : null;
      g.visible = !!target;
      if (!target) continue;
      g.position.set(target.x - mid, 0.59 + 0.08 * Math.sin(time * 4), target.y - mid);
      g.rotation.y = 0.32 * Math.sin(time * 3);
      g.scale.setScalar(menu ? 1.44 : 1);
      shade.put(0x769a45, g.position.x, 0.021, g.position.z, 0.46, 0.018, 0.37);
      if (kind !== 'apple') {
        ring.position.set(g.position.x, 0.05, g.position.z);
        ring.scale.setScalar(1 + 0.09 * Math.sin(time * 9));
        ring.material = mat(target.life < 2 ? 0xff4337 : 0xfff4ba);
      }
    }
    ring.visible = !!extra;
    for (let i = 0; i < segments.length; i++) {
      const p = segments[i],
        x = p.x - mid,
        z = p.y - mid,
        h = p.height;
      shade.put(0x689749, x + 0.09, 0.025, z - 0.04, 0.47, 0.022, 0.43);
      if (!i) {
        head.position.set(x, 0.57 + h, z);
        head.rotation.y = menu ? 0.64 : Math.atan2(dir[0], dir[1]);
        head.rotation.x = menu ? -0.18 : -0.35;
        head.scale.setScalar(menu ? 1.64 : 1.03 + pulse * 0.14);
        for (const eye of eyes) eye.scale.y = dead || time % 3.3 < 0.11 ? 0.1 : 1;
        tongue.visible = time % 2 < 0.63;
        tongue.scale.z = 0.22 + 0.08 * Math.sin(time * 30);
      } else {
        const r = menu ? 0.66 : Math.min(0.51, 0.3 + 0.09 * (segments.length - i));
        const col = i % 3 === 1 ? 0x007a67 : 0x09ae82;
        body.put(col, x, r + h, z, r * 1.075, r, r * 1.075);
        body.put(0xb8f45e, x, r * 1.94 + h, z, 0.156, 0.055, 0.156);
        const q = segments[i - 1];
        if (Math.hypot(q.x - p.x, q.y - p.y) < 1.6)
          body.put(
            col,
            (x + q.x - mid) / 2,
            r + (q.height + h) / 2,
            (z + q.y - mid) / 2,
            r * 0.91,
            r * 0.93,
            r * 0.91,
          );
      }
    }
    const wantSparks = !!(pulse && !menu);
    if (wantSparks || sparksActive) {
      sparksActive = wantSparks;
      sparks.reset();
      if (wantSparks) {
        for (let i = 0; i < 12; i++) {
          const a = (i * Math.PI) / 6,
            r = 0.6 + (1 - pulse) * 1.4;
          sparks.put(
            i % 2 ? 0xfff8ab : 0xff7356,
            head.position.x + r * Math.sin(a),
            0.8 + Math.sin(pulse * Math.PI),
            head.position.z + r * Math.cos(a),
            0.12 * pulse,
          );
        }
      }
      sparks.flush();
    }
    shade.flush();
    body.flush();
    renderer.render(scene, camera);
  };
}

// Non-WebGL browsers keep the same controls, jump timing and scoring.
function flatIsland(canvas, size) {
  const ctx = canvas.getContext('2d');
  canvas.width = canvas.height = 600;
  const s = 540 / size;
  return ({ segments, rocks, extra, apple, menu }) => {
    ctx.fillStyle = '#299ca7';
    ctx.fillRect(0, 0, 600, 600);
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        ctx.fillStyle = rocks.has(x + ',' + y) ? '#59547a' : (x + y) % 2 ? '#a8d964' : '#bbe67a';
        ctx.fillRect(30 + x * s, 30 + y * s, s, s);
      }
    const point = (p, icon) => ctx.fillText(icon, 30 + (p.x + 0.5) * s, 30 + (p.y + 0.55) * s);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '29px system-ui';
    for (const p of segments.slice(1)) {
      ctx.fillStyle = p.height ? '#47bcff' : '#027959';
      ctx.beginPath();
      ctx.arc(30 + (p.x + 0.5) * s, 30 + (p.y + 0.5) * s, s * 0.49, 0, 7);
      ctx.fill();
    }
    point(segments[0], '🐍');
    if (apple) point(apple, '🍎');
    if (extra) point(extra, { gold: '🌟', mush: '🍄', ice: '❄️' }[extra.kind]);
  };
}
