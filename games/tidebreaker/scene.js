// TB–07 and its enemies are assembled in local coordinates, facing +Z.
window.makeSea = function () {
  const T = THREE,
    { batch, group, seeded, renderer, sun } = Diorama;
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 200),
    r = renderer();
  const sky = new T.HemisphereLight(0xcceeff, 0x8091b1, 1.65);
  scene.add(sky);
  const key = sun(scene, -16, 26, 12, 9, 2.35);
  const rim = new T.DirectionalLight(0xff7344, 4);
  rim.position.set(3, 5, -8);
  scene.add(rim);
  const dock = group(scene),
    sea = group(scene),
    stage = group(scene);
  const ink = 0x142339,
    iron = 0x3a506a,
    ice = 0xe5f3ff,
    blue = 0x246a90,
    teal = 0x24fff3,
    hot = 0xff5223;
  const lit = new T.MeshBasicMaterial();
  function ring(parent, radius, color, width = 0.06) {
    let mesh = new T.Mesh(
      new T.RingGeometry(radius - width, radius, 64),
      new T.MeshBasicMaterial({ color, transparent: true, side: T.DoubleSide, depthWrite: false }),
    );
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = 0.03;
    parent.add(mesh);
    return mesh;
  }
  function mech(parent) {
    const root = group(parent),
      body = group(root, 0, 2.25, 0),
      legs = [];
    for (const s of [-1, 1]) {
      const leg = group(root, 0.56 * s, 2.15, 0);
      legs.push(leg);
      batch(leg, (b) => {
        b(0, -0.47, 0, 0.53, 1, 0.6, iron, -0.18);
        b(0, -0.48, 0.25, 0.59, 0.66, 0.48, ice, -0.2);
        b(0.22 * s, -0.36, 0, 0.35, 0.6, 0.76, blue, 0, 0, s * 0.15);
        b(0, -1.1, 0, 0.56, 0.67, 0.68, ink);
        b(0, -1.48, -0.06, 0.7, 0.93, 0.83, ice, 0.14);
        b(0.32 * s, -1.42, -0.15, 0.21, 0.83, 0.76, blue, 0.14);
        b(0, -1, 0.42, 0.61, 0.59, 0.42, iron, -0.29);
        b(0, -0.92, 0.66, 0.5, 0.1, 0.04, hot, -0.29);
        b(0, -1.95, 0.18, 0.8, 0.38, 1.32, ink);
        b(0, -1.8, 0.54, 0.78, 0.31, 0.69, blue, 0.22);
        for (let i = 0; i < 3; i++) b(s * 0.44, -1.22 - i * 0.12, 0.02, 0.04, 0.052, 0.39, ink, 0.16);
      });
      leg.rotation.z = s * 0.14;
      leg.rotation.y = s * 0.23;
    }
    batch(body, (b) => {
      b(0, 0, 0, 1.36, 0.52, 0.94, ink);
      b(0, 0.53, 0, 1.08, 0.84, 0.87, iron);
      for (let j = 0; j < 3; j++) b(0, 0.19 + j * 0.16, 0.47, 0.77, 0.115, 0.24, ink);
      b(0, 1.03, 0, 1.93, 0.95, 1.22, blue);
      b(0, 1.04, 0.54, 0.83, 0.69, 0.42, ink, -0.23);
      b(0, 1.87, 0, 0.79, 0.86, 0.76, ink);
      b(0, 2.21, 0, 0.86, 0.33, 0.93, ice, 0.04);
      b(0, 2.06, 0.41, 0.63, 0.2, 0.18, ink);
      b(0, 1.78, 0.42, 0.39, 0.31, 0.22, iron, 0.3);
      b(0, 1.68, 0.5, 0.23, 0.22, 0.21, hot);
      for (const s of [-1, 1]) {
        b(s * 0.39, 1.98, 0, 0.17, 0.6, 0.85, ice, 0.12);
        b(s * 0.49, 2.32, 0, 0.09, s === 1 ? 1 : 0.61, 0.14, iron, -0.24);
        b(s * 0.69, 1.19, 0.61, 0.88, 0.49, 0.46, ice, -0.24, 0.17 * s, 0.25 * s);
        b(s * 0.81, 0.79, 0.51, 0.53, 0.27, 0.39, ink, 0.25, 0, 0.31 * s);
        for (let j = 0; j < 3; j++)
          b(s * (0.63 + j * 0.14), 0.86, 0.73, 0.07, 0.26, 0.09, hot, 0.2, 0, -0.18);
        b(s * 0.62, 0.08, 0.45, 0.48, 0.55, 0.33, ice, -0.27, 0, 0.12 * s);
        // Twin vector fins, thrust vents and shoulder hardpoints
        b(s * 0.86, 1.47, -0.8, 0.54, 1.88, 0.72, ink, -0.31, 0, -0.14 * s);
        b(s * 1.27, 1.77, -1, 0.35, 2.42, 0.47, blue, -0.53, 0, -0.36 * s);
        b(s * 1.31, 1.91, -1.04, 0.41, 1.9, 0.36, ice, -0.53, 0, -0.36 * s);
        b(s * 1.46, 1.12, 0, 0.86, 0.81, 1.18, ink);
        b(s * 1.55, 1.42, 0, 1.19, 0.59, 1.38, ice, 0, 0, -s * 0.19);
        b(s * 1.99, 1.34, 0, 0.23, 0.6, 1.4, hot, 0, 0, -s * 0.19);
        b(s * 1.42, 1.38, 0.71, 0.54, 0.19, 0.03, iron);
        b(s * 1.57, 0.48, 0, 0.58, 1, 0.59, iron, 0.2);
        b(s * 1.7, -0.05, 0.23, 0.79, 0.99, 0.83, blue, -0.33, 0, 0.09 * s);
        b(s * 1.74, -0.02, 0.56, 0.74, 0.82, 0.28, ice, -0.33);
        b(s * 1.68, -0.65, 0.47, 0.56, 0.5, 0.62, ink);
        for (let j = 0; j < 3; j++) b(s * 1.69, -0.56 - 0.12 * j, 0.78, 0.53, 0.07, 0.1, iron);
      }
      // Coil cannon
      b(-1.7, -0.59, 1.13, 0.71, 0.72, 1.22, iron, 0.24);
      b(-1.7, -0.8, 1.84, 0.53, 0.54, 1.29, ink, 0.24);
      for (const s of [-1, 1]) b(-1.7 + s * 0.29, -0.83, 1.94, 0.11, 0.54, 1.35, ice, 0.24);
      b(-1.7, -0.99, 2.52, 0.77, 0.67, 0.37, blue, 0.24);
      b(-1.7, -1.04, 2.72, 0.59, 0.48, 0.07, ink, 0.24);
    });
    batch(
      body,
      (b) => {
        b(0, 2.06, 0.51, 0.61, 0.088, 0.055, teal);
        b(0, 1.06, 0.78, 0.38, 0.38, 0.06, teal, -0.23, 0, 0.785);
        b(-1.7, -1.06, 2.77, 0.41, 0.14, 0.09, teal, 0.24);
        for (const s of [-1, 1]) {
          b(s * 1.44, 1.38, 0.735, 0.35, 0.055, 0.04, teal);
          b(s * 0.86, 0.36, -0.49, 0.31, 0.62, 0.36, teal, -0.31);
        }
      },
      lit,
    );
    return { root, body, legs };
  }
  const unit = mech(scene),
    rand = seeded(71);
  // Industrial launch deck
  batch(dock, (b) => {
    b(0, -0.43, 0, 8, 0.8, 7, ink);
    for (let i = -3; i <= 3; i++)
      for (let j = -3; j <= 3; j++) b(i, -0.08, j, 0.98, 0.16, 0.98, (i + j) % 2 ? iron : 0x2c435e);
    for (const s of [-1, 1]) {
      b(s * 3.58, 0, 0, 0.12, 0.05, 7, hot);
      b(s * 3.83, 0.63, -2, 0.26, 1.4, 0.29, iron);
      for (let j = 0; j < 8; j++) b(s * (1.4 + j * 0.25), 0.02, 3, 0.12, 0.03, 0.46, hot, 0, 0.5);
    }
  });
  ring(dock, 3.02, teal);
  ring(dock, 2.77, 0x6488ad, 0.025);
  batch(dock, (b) => {
    for (let i = 0; i < 83; i++) {
      const x = rand() * 48 - 24,
        h = rand() ** 3 * 2.6 + 0.6,
        z = -7 - rand() * 9;
      b(x, h / 2 - 2, z, 0.36 + rand() * 1.2, h, 1, rand() > 0.5 ? 0x284967 : 0x406181);
      b(x, h - 1.65, z, 0.09, 1.1, 0.1, ink);
      b(x, h - 1.08, z, 0.12, 0.12, 0.12, hot);
    }
    for (let i = 0; i < 220; i++)
      b(
        rand() * 40 - 20,
        -1.7 + rand() * 0.16,
        rand() * 16 - 9,
        0.4 + rand() * 3,
        0.08,
        0.3,
        rand() > 0.75 ? 0xfdaa65 : 0x5984a2,
      );
    b(0, -1.9, 0, 45, 0.3, 27, 0x275276);
  });
  const tiles = batch(sea, (b) => {
    for (let i = -9; i <= 9; i++)
      for (let j = -9; j <= 9; j++)
        b(2 * i, -0.18, 2 * j, 1.99, 0.36, 1.99, rand() > 0.6 ? 0x304d63 : 0x294156);
  });
  tiles.castShadow = false;

  const surf = batch(sea, (b) => {
    for (let n = 0; n < 650; n++) {
      let x = rand() * 72 - 36,
        z = rand() * 54 - 27;
      b(
        x,
        -0.48 + rand() * 0.2,
        z,
        rand() * 3 + 0.35,
        0.09,
        rand() * 0.24 + 0.04,
        rand() > 0.6 ? 0x31748b : 0x1c4863,
      );
    }
  });
  const edge = batch(sea, (b) => {
    for (let s of [-1, 1]) {
      for (let n = -5; n <= 5; n++) {
        b(n * 2, 0.09, s * 8.98, 1.94, 0.32, 0.67, iron);
        b(n * 2, 0.25, s * 8.98, 1.27, 0.05, 0.17, 0xff8a42);
        if (n % 2 === 0) b(n * 2, 0.34, s * 9.44, 0.73, 0.7, 0.55, ink);
      }
      for (let j = -6; j <= 6; j++) {
        b(s * 11.3, 0.1, j * 1.33, 0.64, 0.34, 1.28, iron);
        b(s * 11.3, 0.27, j * 1.33, 0.16, 0.05, 0.72, 0xff8a42);
      }
      for (let j = 0; j < 4; j++) {
        b(s * (8.2 - 0.45 * j), 0.018, 0, 0.17, 0.03, 1.12, 0x7895a2, 0, 0.39);
      }
    }
  });
  const rail = batch(
    sea,
    (b) => {
      for (let s of [-1, 1]) {
        for (let i = -10; i <= 10; i++) {
          b(i, 0.02, 8.2 * s, 0.7, 0.04, 0.09, teal);
          b(i * 0.8, 0.02, 8.45 * s, 0.35, 0.04, 0.09, iron);
        }
        for (let j = -8; j <= 8; j++) b(s * 10.5, 0.02, j, 0.09, 0.04, 0.71, teal);
      }
    },
    lit,
  );
  const scenery = batch(sea, (b) => {
    for (let j = 0; j < 110; j++) {
      let x = rand() * 40 - 20,
        z = -10 - rand() * 7,
        h = rand() * 5;
      b(x, h / 2, z, 1.4, h, 1.4, iron);
      b(x, h, z, 0.85, 0.22, 0.85, hot);
    }
  });
  function enemy(kind, id) {
    const boss = kind === 3,
      root = group(stage),
      shell = group(root, 0, 1, 0),
      c = boss
        ? [0xffbc47, 0xff5e39, 0x71ffab, 0xbebdff, 0xff6faa, 0xffd45e][id]
        : [0xf14562, 0xa969ff, 0xff8139][kind];
    batch(shell, (b) => {
      b(0, 0, 0, 1.27, 0.69, 1.12, ink);
      b(0, 0.33, 0, 0.8, 0.32, 0.91, c);
      for (let s of [-1, 1]) {
        b(s * 0.76, 0.04, 0, 0.37, 0.81, 1.35, iron);
        b(s * 0.73, 0.32, 0.2, 0.43, 0.3, 1.18, c);
        if (kind !== 0) b(s * 0.71, -0.34, 0.49, 0.24, 0.32, 1.73, ink);
        if (kind === 0 || boss) b(s * 1.02, 0.19, -0.28, 0.68, 0.29, 0.87, c, 0.12, 0, -s * 0.4);
        if (boss) {
          if (id === 1 || id === 4) b(s * 1.48, 0.08, 0.65, 0.3, 0.46, 1.8, c, 0, -s * 0.45);
          if (id === 2 || id === 5) b(s * 1.42, 0.34, 0, 1.2, 0.38, 0.64, c, 0, -s * 0.5, -s * 0.38);
          if (id === 3 || id === 5) b(s * 0.82, 0.75, 0, 0.62, 0.54, 1.5, iron, 0.22);
          b(s * 0.67, -0.62, -0.25, 0.67, 0.84, 0.88, iron);
          for (let k = 0; k <= id; k++)
            b(
              s * (0.6 + 0.19 * k),
              0.5,
              -0.61,
              0.13,
              1.2 + 0.16 * k,
              0.38,
              k % 2 ? c : ink,
              -0.58,
              0,
              -0.42 * s,
            );
        }
      }
    });
    batch(
      shell,
      (b) => {
        b(0, 0.12, 0.59, 0.9, 0.19, 0.12, 0xff3959);
        b(0, 0.52, 0, 0.43, 0.06, 0.48, 0xff3959);
      },
      lit,
    );
    if (boss) root.scale.setScalar(1.42);
    return root;
  }
  function beacon() {
    const o = group(stage);
    const outer = ring(o, 2, teal, 0.15);
    const inner = ring(o, 1.68, 0x62faff, 0.035);
    batch(
      o,
      (b) => {
        for (const s of [-1, 1])
          for (const k of [-1, 1]) b(s * 1.38, 0.27, k * 1.38, 0.2, 0.54, 0.2, 0x67fffd);
        for (let s of [-1, 1]) b(s * 0.22, 0.12, 0, 0.6, 0.05, 0.16, teal, 0, -s * 0.62);
      },
      lit,
    );
    return { o, outer, inner, p: 0 };
  }
  const sphere = new T.IcosahedronGeometry(1, 1),
    mats = new Map();
  function dot(c) {
    if (!mats.has(c)) mats.set(c, new T.MeshBasicMaterial({ color: c }));
    const o = new T.Mesh(sphere, mats.get(c));
    stage.add(o);
    return o;
  }
  let menu = true,
    hx,
    hz;
  function layout(port) {
    menu = port;
    let w = innerWidth,
      h = innerHeight,
      a = w / h,
      mobile = a < 0.94;
    r.setSize(w, h, false);
    r.setPixelRatio(Math.min(1.65, devicePixelRatio));
    let height = port ? (mobile ? 12.9 : Math.max(7.9, 10 / a)) : Math.max(25, Math.min(34, 30 / a));
    hx = Math.min(16, height * a * 0.43);
    hz = Math.min(10, height * 0.36);
    Object.assign(cam, {
      top: height / 2,
      bottom: -height / 2,
      left: (-height * a) / 2,
      right: (height * a) / 2,
    });
    cam.updateProjectionMatrix();
    let x = port && !mobile ? -height * a * 0.194 : 0,
      y = port ? (mobile ? -0.05 : 2.58) : 0;
    cam.position.set(x, y + (port ? 6 : 32), port ? 23 : 20);
    cam.lookAt(x, y, 0);
    dock.visible = port;
    stage.visible = sea.visible = !port;
    scene.background = port ? null : new T.Color(0x133248);
    unit.root.scale.setScalar(port ? 1 : 0.53);
    rail.scale.set(hx / 10.6, 1, hz / 8.4);
    edge.scale.copy(rail.scale);
    tiles.scale.set((hx + 1.2) / 19, 1, (hz + 1) / 19);
    scenery.position.z = 8 - hz;
    key.shadow.camera.left = key.shadow.camera.bottom = port ? -8 : -22;
    key.shadow.camera.right = key.shadow.camera.top = port ? 8 : 22;
    key.shadow.camera.updateProjectionMatrix();
    if (port) {
      unit.root.visible = true;
      unit.root.position.set(0, 0.08, 0);
      unit.root.rotation.y = -0.42;
    }
    return { hx, hz };
  }
  function draw(time, moving) {
    unit.body.position.y = 2.25 + 0.04 * Math.sin(time * 3);
    unit.legs.forEach((l, i) => (l.rotation.x = moving ? 0.43 * Math.sin(time * 17 + i * Math.PI) : 0));
    surf.position.x = Math.sin(time * 0.55) * 1.5;
    if (menu) unit.root.rotation.y = -0.46 + 0.18 * Math.sin(time * 0.62);
    r.render(scene, cam);
  }
  function clear() {
    stage.traverse((o) => {
      if (o.isInstancedMesh) {
        o.dispose();
        if (o.material !== lit) o.material.dispose();
      }
      if (o.geometry?.type === 'RingGeometry') {
        o.geometry.dispose();
        o.material.dispose();
      }
    });
    stage.clear();
  }
  function tint(color) {
    tiles.material.color.set(color);
    sky.color.set(color);
    rim.color.set(color);
  }
  return { layout, beacon, draw, hero: unit.root, stage, enemy, dot, ring, clear, tint, cam };
};
