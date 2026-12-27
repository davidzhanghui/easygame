window.createIsland = function () {
  const T = THREE,
    { batch, group, seeded, sun, renderer } = Diorama,
    rand = seeded(2305);
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 240),
    r = renderer(true);
  const hemi = new T.HemisphereLight(0xfff9dd, 0xadb7dd, 1.75);
  scene.add(hemi);
  const light = sun(scene, -14, 24, 9, 16, 2.05),
    root = group(scene);
  let blades = group(root, 1, 3.7, -4.94),
    clouds = [],
    falls = [],
    flock = [],
    windows = [];
  const dark = 0x653d2d,
    wood = 0xb4713d,
    cream = 0xffe4ac,
    red = 0xd94926;
  const pond = (x, z) =>
    x === -7 + (z < -3 ? 1 : 0) || (x === -7 && z === -4) || Math.hypot(x + 6.7, z - 2.5) < 2.38;
  const top = (x, z) => (z <= -7 ? 1.15 : z <= -5 ? 0.62 : 0);
  function tree(b, x, y, z, i) {
    const size = 0.73 + rand() * 0.48;
    b(x, y + 0.68, z, 0.34, 1.36, 0.34, dark);
    if (i % 3 === 0) {
      for (let k = 0; k < 5; k++)
        b(
          x,
          y + 1 + k * 0.4 * size,
          z,
          (1.76 - k * 0.32) * size,
          0.65,
          (1.76 - k * 0.32) * size,
          [0x17633d, 0x217347, 0x27844b, 0x36954b, 0x51a64a][k],
        );
    } else {
      const c = i % 4 === 1 ? [0xdf6936, 0xf79034, 0xffb731] : [0x3c842e, 0x65ab32, 0x94c83e];
      for (let k = 0; k < 7; k++) {
        let a = k * 1.05;
        b(
          x + 0.43 * Math.sin(a) * size,
          y + 1.52 + rand() * 0.47,
          z + 0.43 * Math.cos(a) * size,
          0.93 * size,
          1.14 * size,
          0.85 * size,
          c[k % 2],
        );
      }
      b(x, y + 2.2 * size, z, 1.1 * size, 0.91 * size, 1.08 * size, c[2]);
    }
  }
  function fence(b, x, z, len, alongX) {
    for (let j = 0; j <= len; j++) {
      const X = x + (alongX ? j : 0),
        Z = z + (alongX ? 0 : j);
      b(X, 0.34, Z, 0.14, 0.7, 0.14, wood);
      b(X, 0.68, Z, 0.17, 0.09, 0.17, cream);
      if (j < len)
        for (let h of [0.22, 0.49])
          b(
            X + (alongX ? 0.5 : 0),
            h,
            Z + (alongX ? 0 : 0.5),
            alongX ? 1 : 0.09,
            0.11,
            alongX ? 0.09 : 1,
            dark,
          );
    }
  }
  function cottage(b, x, y, z, s, roof) {
    const part = (X, Y, Z, w, h, d, c) => b(x + X * s, y + Y * s, z + Z * s, w * s, h * s, d * s, c);
    part(0, 0.89, 0, 3, 1.78, 2.5, cream);
    part(0, 0.19, 0, 3.16, 0.38, 2.62, dark);
    for (let j = 0; j < 6; j++) {
      part(0, 1.8 + j * 0.21, 0, 3 - j * 0.48, 0.23, 2.5, cream);
      for (let k of [-1, 1])
        part((1.59 - j * 0.27) * k, 1.84 + j * 0.21, 0, 0.52, 0.28, 3.1, j % 2 ? roof : red);
    }
    part(0.87, 2.78, -0.47, 0.42, 1.3, 0.47, dark);
    part(0.87, 3.43, -0.47, 0.58, 0.17, 0.59, wood);
    for (let k of [-1, 1]) {
      part(k * 1.41, 0.89, 1.25, 0.18, 1.75, 0.15, dark);
      part(k * 0.96, 1.04, 1.28, 0.65, 0.7, 0.09, wood);
      windows.push([x + k * 0.96 * s, y + 1.04 * s, z + 1.34 * s, 0.5 * s, 0.52 * s, 0.06 * s]);
      part(k * 0.96, 1.04, 1.39, 0.07, 0.55, 0.05, dark);
      part(1.51, 1, k * 0.54, 0.12, 0.76, 0.54, dark);
      windows.push([x + 1.59 * s, y + s, z + k * 0.54 * s, 0.06 * s, 0.56 * s, 0.38 * s]);
    }
    part(0, 0.65, 1.28, 0.75, 1.3, 0.14, dark);
    part(0, 0.6, 1.39, 0.59, 1.18, 0.09, wood);
    part(0.21, 0.64, 1.45, 0.11, 0.11, 0.11, 0xffd641);
    part(0, 0.09, 1.59, 1.17, 0.2, 0.47, wood);
  }
  batch(root, (b) => {
    let index = 0;
    for (let x = -10; x <= 10; x++)
      for (let z = -9; z <= 9; z++) {
        const edge = (x / 11.2) ** 4 + (z / 9.65) ** 4;
        if (edge > 1 && !(x === -7 && z === 9)) continue;
        const wet = pond(x, z),
          y = wet ? -0.13 : top(x, z),
          h = 2.1 + 2.4 * (1 - edge) + rand() * 0.94;
        b(x, -h / 2 - 0.6, z, 1, h, 1, [0x685453, 0x544750, 0x7c6054, 0x604a4a][Math.floor(rand() * 4)]);
        b(x, (y - 0.9) / 2, z, 1, y + 0.89, 1, rand() < 0.5 ? 0xa1663a : 0x915331);
        b(
          x,
          y - 0.14,
          z,
          1,
          0.28,
          1,
          wet ? (rand() < 0.4 ? 0x35b8d2 : 0x32c3da) : [0x8ac53e, 0x93cb43, 0x96c945, 0x92c73d][index++ % 4],
        );
        if (wet) {
          if (rand() > 0.5) b(x, y + 0.01, z, 0.51, 0.03, 0.07, 0x9deafa);
          continue;
        }
        if ((z === 6 && x < 7 && x > -7) || (x === -3 && z > 0 && z < 7) || (z === -3 && x > -3 && x < 7)) {
          for (let j = 0; j < 4; j++)
            b(
              x + rand() * 0.65 - 0.32,
              y + 0.02,
              z + rand() * 0.65 - 0.32,
              0.43,
              0.05,
              0.38,
              rand() < 0.6 ? 0xe8c17c : 0xe0ab5a,
            );
        } else if (
          (edge > 0.51 || z <= -6) &&
          !(z > 5 && x > -6 && x < 8) &&
          !(x > 5 && z >= -5 && z <= 1) &&
          Math.abs(x - 1) + Math.abs(z + 6) > 3 &&
          rand() < 0.44
        ) {
          tree(b, x, y, z, index);
        } else if (!(x >= -2 && x <= 5 && z >= -1 && z <= 5)) {
          for (let k = 0; k < 5; k++) {
            let X = x + rand() - 0.5,
              Z = z + rand() - 0.5;
            b(X, y + 0.018, Z, 0.12, 0.04, 0.14, k % 2 ? 0x6cb032 : 0xb4d94d);
            if (rand() < 0.09) {
              b(X, y + 0.13, Z, 0.05, 0.27, 0.05, 0x419141);
              b(X, y + 0.26, Z, 0.16, 0.14, 0.16, [0xffefbd, 0xff6352, 0xffda39][index % 3]);
            }
          }
        }
      }
    cottage(b, -4.1, 0, -1.85, 1.04, 0xbf381e);
    cottage(b, 7.3, 0, -3.42, 0.62, 0x873421);
    fence(b, 5.7, -4.4, 3, true);
    fence(b, 8.7, -4.4, 5, false);
    fence(b, 5.7, 0.6, 3, true);
    fence(b, -2.55, 5.55, 8, true);
    fence(b, -2.55, -1.55, 8, true);
    // The mill stands on the upper terrace.
    b(1, 2.1, -6, 1.6, 3, 1.58, cream);
    for (let j = 0; j < 5; j++) b(1, 3.73 + 0.23 * j, -6, 2.2 - 0.39 * j, 0.24, 2.2 - 0.39 * j, red);
    for (let h of [0.8, 2.8, 3.5]) b(1, h, -6, 1.76, 0.16, 1.72, wood);
    b(1, 1.4, -5.15, 0.67, 1.31, 0.15, dark);
    for (let j = 0; j < 4; j++) b(1, 0.56 - 0.16 * j, -4.58 + 0.35 * j, 1.52, 0.27, 0.4, 0xafa189);
    for (let j = 0; j < 9; j++) b(-8.13 + j * 0.28, 0.13, 5.76, 0.25, 0.21, 1.2, wood);
  });
  batch(blades, (b) => {
    for (let k = 0; k < 4; k++) {
      let a = Math.PI * 0.5 * k,
        c = Math.cos(a),
        s = Math.sin(a);
      b(c * 0.97, s * 0.97, 0, 2.1, 0.12, 0.15, dark, 0, 0, a);
      for (let j = 0; j < 6; j++)
        b(
          c * (0.68 + 0.22 * j) - s * 0.22,
          s * (0.68 + 0.22 * j) + c * 0.22,
          0,
          0.19,
          0.42,
          0.1,
          0xffefcd,
          0,
          0,
          a,
        );
    }
    b(0, 0, 0.11, 0.4, 0.4, 0.35, wood);
  });
  const glow = batch(root, (b) => windows.forEach((args) => b(...args, 0xffdf71)), new T.MeshBasicMaterial());
  batch(root, (b) => {
    for (let i = 0; i < 8; i++)
      b(-7.44 + i * 0.125, -2.2, 9.54, 0.126, 4.1 + rand() * 1.2, 0.17, i % 3 ? 0x63ddf3 : 0xc4f8ff);
  });
  const fallsMesh = batch(root, (b) => {
    for (let i = 0; i < 15; i++) b(rand() - 0.5, -i * 0.32, 0, 0.1, 0.2 + rand() * 0.56, 0.1, 0xf0ffff);
  });
  fallsMesh.castShadow = false;
  fallsMesh.position.set(-7, 0, 9.71);
  falls = [fallsMesh];
  const henMat = new T.MeshLambertMaterial();
  for (let i = 0; i < 6; i++) {
    const hen = batch(root, (b) => {
      b(0, 0.31, 0, 0.41, 0.34, 0.51, 0xfffee5);
      b(0, 0.54, 0.17, 0.31, 0.32, 0.3, 0xfffee5);
      b(0, 0.74, 0.15, 0.12, 0.14, 0.18, red);
      b(0, 0.51, 0.37, 0.15, 0.09, 0.13, 0xffaa11);
      for (let s of [-1, 1]) {
        b(0.09 * s, 0.59, 0.32, 0.05, 0.05, 0.05, dark);
        b(0.12 * s, 0.09, 0, 0.06, 0.19, 0.06, wood);
      }
    }, henMat);
    flock.push(hen);
  }
  const cloudMat = new T.MeshLambertMaterial();
  for (let i = 0; i < 22; i++) {
    const cloud = batch(scene, (b) => {
      for (let k = 0; k < 11; k++) b(rand() * 5, rand() * 0.64, rand() * 2, 1.8, 1 + rand(), 1.9, 0xf9fcff);
    }, cloudMat);
    cloud.castShadow = false;
    cloud.receiveShadow = false;
    cloud.position.set(rand() * 62 - 31, -6 - rand() * 8, rand() * 55 - 26);
    clouds.push(cloud);
  }
  const bakery = group(root, -3, 0.01, -5.8);
  batch(bakery, (b) => {
    b(0, 1.18, 0, 1.6, 1.32, 1.32, red);
    b(0, 1.27, 0.7, 1, 0.85, 0.12, dark);
    b(0, 1.1, 0.79, 0.74, 0.28, 0.16, 0xff8c18);
    b(0, 1.9, 0, 1.81, 0.2, 1.55, wood);
    b(0.53, 2.2, 0, 0.43, 0.75, 0.5, dark);
  });
  const sprinklers = group(root);
  batch(sprinklers, (b) => {
    for (let x of [-2.45, 5.55])
      for (let z of [0, 4]) {
        b(x, 0.39, z, 0.09, 0.78, 0.09, 0x496778);
        b(x, 0.78, z, 0.36, 0.16, 0.36, 0x66e4ff);
      }
  });

  // Order airship carries a suspended cargo crate.
  const ship = group(scene);
  batch(ship, (b) => {
    for (let n = -4; n <= 4; n++) {
      let k = Math.sqrt(1 - (n / 4.4) ** 2);
      b(n * 0.46, 0, 0, 0.48, 2 * k, 1.74 * k, n % 3 ? 0xea6141 : 0xffdfa3);
    }
    b(0, -1.38, 0, 1.54, 0.47, 0.9, wood);
    for (let k of [-1, 1]) {
      b(k * 0.61, -1.04, 0, 0.08, 0.51, 0.08, dark);
      b(1.76, k * 0.43, 0, 0.58, 0.72, 0.08, red);
      b(k * 0.53, -1.85, 0, 0.06, 0.63, 0.08, dark);
    }
    b(0, -2.35, 0, 1.22, 0.84, 0.81, 0xb47939);
    for (let k of [-1, 1]) b(k * 0.38, -2.35, 0, 0.09, 0.86, 0.84, cream);
  });
  const rainGeometry = new T.BufferGeometry(),
    rainPoints = [];
  for (let j = 0; j < 900; j++) {
    let x = rand() * 42 - 21,
      y = rand() * 26 - 8,
      z = rand() * 38 - 19;
    rainPoints.push(x, y, z, x + 0.08, y + 0.51, z);
  }
  rainGeometry.setAttribute('position', new T.Float32BufferAttribute(rainPoints, 3));
  const rain = new T.LineSegments(
    rainGeometry,
    new T.LineBasicMaterial({ color: 0xd9faff, transparent: true, opacity: 0.62 }),
  );
  scene.add(rain);
  const tiles = [],
    mat = new T.MeshLambertMaterial();
  function tile(i, p, locked) {
    let stage = p.seed == null ? 0 : p.left <= 0 ? 4 : 1 + Math.floor((1 - p.left / p.total) * 3);
    const key = [locked, p.dug, p.seed, p.wet, stage].join('/');
    if (tiles[i]?.key === key) return;
    if (tiles[i]) {
      root.remove(tiles[i].mesh);
      tiles[i].mesh.dispose();
    }
    const mesh = batch(
      root,
      (b) => {
        const dug = p.dug && !locked;
        b(0, 0.055, 0, 0.964, 0.12, 0.96, dug ? (p.wet ? 0x6b3623 : 0xa86535) : locked ? 0x85b937 : 0xbece54);
        for (let j = -1; j <= 1; j++)
          b(
            0,
            0.145,
            j * 0.29,
            0.89,
            0.085,
            0.16,
            dug ? (p.wet ? 0x8d472b : 0xc08044) : locked ? 0x92c73a : 0xd6dd70,
          );
        if (!stage || locked) return;
        for (let x of [-0.22, 0.22])
          for (let z of [-0.22, 0.22]) {
            let y = 0.19,
              h = 0.12 * stage;
            b(x, y + h / 2, z, 0.07, h, 0.08, 0x288734);
            for (let s of [-1, 1])
              b(
                x + 0.09 * s,
                y + h * 0.73,
                z,
                0.18,
                0.075,
                0.14,
                s > 0 ? 0x4caa20 : 0x79be31,
                0,
                0,
                s * 0.49,
              );
            if (stage < 3) continue;
            const a = stage === 4 ? 0.32 : 0.18;
            if (p.seed === 0) b(x, y + 0.14, z, a * 0.7, a, 0.21, 0xff7010);
            if (p.seed === 1)
              for (let k of [-1, 0, 1])
                b(x + k * 0.12, y + h * 0.84, z, 0.09, h, 0.12, 0xffcd2d, 0, 0, k * -0.12);
            if (p.seed === 2) b(x, y + h * 0.87, z, a * 0.75, a * 0.8, a * 0.73, 0xf12837);
            if (p.seed === 3) {
              b(x, y + 0.15, z, a, a, a, 0xff8e0a);
              b(x, y + 0.16, z, 0.12, a * 1.12, a * 1.1, 0xffb91c);
            }
            if (p.seed === 4) {
              b(x, y + h, z, a, a, 0.12, 0xffc213);
              b(x, y + h, z + 0.06, a * 0.54, a * 0.56, 0.09, dark);
            }
          }
      },
      mat,
    );
    mesh.position.set((i % 8) - 2, 0, Math.floor(i / 8) - 1);
    tiles[i] = { key, mesh };
  }
  const marker = new T.Mesh(
    new T.BoxGeometry(1, 0.05, 1),
    new T.MeshBasicMaterial({ color: 0xfff496, transparent: true, opacity: 0.48 }),
  );
  root.add(marker);
  marker.visible = false;
  const ray = new T.Raycaster(),
    plane = new T.Plane(new T.Vector3(0, 1, 0), -0.17);
  let yaw = 0.69,
    zoom = 1,
    offset = new T.Vector3(),
    size;
  function camera() {
    size = Math.max(25, (30 * innerHeight) / innerWidth) / zoom;
    const w = (size * innerWidth) / innerHeight;
    cam.left = -w / 2;
    cam.right = w / 2;
    cam.top = size / 2;
    cam.bottom = -size / 2;
    cam.updateProjectionMatrix();
    cam.position.set(36 * Math.sin(yaw), 30, 36 * Math.cos(yaw)).add(offset);
    cam.lookAt(offset);
    cam.updateMatrixWorld();
  }
  function resize() {
    r.setSize(Math.ceil(innerWidth / 1.55), Math.ceil(innerHeight / 1.55), false);
    camera();
  }
  function move(a, m = 1, dx = 0, dy = 0) {
    yaw += a;
    zoom = Math.min(3.4, Math.max(0.8, zoom * m));
    offset.x -= ((dx * Math.cos(yaw) + dy * Math.sin(yaw) * 1.55) * size) / innerHeight;
    offset.z -= ((dy * Math.cos(yaw) * 1.55 - dx * Math.sin(yaw)) * size) / innerHeight;
    offset.clampLength(0, 11);
    camera();
  }
  function reset() {
    yaw = 0.69;
    zoom = 1;
    offset.set(0, 0, 0);
    camera();
  }
  function focus() {
    offset.set(1.5, 0, 2);
    zoom = Math.min(
      3.4,
      Math.max(1.6, Math.min((size * zoom) / 15, (size * zoom * innerWidth) / innerHeight / 12)),
    );
    camera();
  }
  const _tmpV = new T.Vector3();
  const _hitNdc = { x: 0, y: 0 };
  function hit(x, y) {
    _hitNdc.x = (x / innerWidth) * 2 - 1;
    _hitNdc.y = 1 - (2 * y) / innerHeight;
    ray.setFromCamera(_hitNdc, cam);
    const v = ray.ray.intersectPlane(plane, _tmpV);
    if (!v) { marker.visible = false; return -1; }
    let col = Math.round(v.x) + 2,
      row = Math.round(v.z) + 1;
    marker.visible = col >= 0 && col < 8 && row >= 0 && row < 7;
    marker.position.set(col - 2, 0.21, row - 1);
    return marker.visible ? row * 8 + col : -1;
  }
  function project(x, y, z) {
    _tmpV.set(x, y, z).project(cam);
    return [((_tmpV.x + 1) * innerWidth) / 2, ((1 - _tmpV.y) * innerHeight) / 2];
  }
  const fog = new T.Fog(0xf0fafb, 33, 72);
  let sail = 0, lastSky = '', lastHor = '', shadowTick = 0;
  r.shadowMap.autoUpdate = false;
  r.shadowMap.needsUpdate = true;
  function deliver() {
    sail = 6;
  }
  function draw(s, time, wx) {
    const screen = innerWidth / innerHeight;
    ship.position.set(-0.71, 0.53, -0.57).unproject(cam);
    ship.visible = zoom <= 1.3;
    ship.scale.setScalar(Math.min(size * screen * 0.033, 1.3));
    if (screen < 0.8) ship.position.y += size * 0.042;
    ship.position.y += Math.sin(time) * 0.36 + sail;
    ship.position.x += Math.sin(time * 0.4) * 0.8;
    sail = Math.max(0, sail - 0.06);
    ship.rotation.y = yaw - 0.32;

    const night = Math.max(0, Math.min(1, 0.5 - Math.sin(((s.hour - 6) * Math.PI) / 12) * 1.5));
    const wet = wx === 2 || wx === 3;
    const bright = (wet ? 0.66 : wx === 1 ? 0.82 : 1) * (1 - 0.69 * night);
    light.intensity = 2.1 * bright + (wx === 3 && time % 8 < 0.11 ? 2.5 : 0);
    hemi.intensity = 1.67 * bright + 0.36;
    glow.material.color.set(night > 0.45 ? 0xffb359 : 0x98d6f1);
    const nextSky = night > 0.67 ? '#1c2a57' : night > 0.26 ? '#f89f85' : wet ? '#607f9f' : '#74c5ef';
    const nextHor = night > 0.67 ? '#704885' : wet ? '#cce0ea' : '#fff3ce';
    if (nextSky !== lastSky) { lastSky = nextSky; document.body.style.setProperty('--sky', nextSky); }
    if (nextHor !== lastHor) { lastHor = nextHor; document.body.style.setProperty('--horizon', nextHor); }
    scene.fog = wx === 4 ? fog : null;
    blades.rotation.z = -time * 0.63;
    for (let i = 0; i < clouds.length; i++) {
      const o = clouds[i];
      o.position.x = ((i * 12.7 + time * 0.34) % 68) - 34;
      o.visible = i < 10 || wx !== 0;
    }
    fallsMesh.position.y = -(time * 4) % 5;
    for (let i = 0; i < flock.length; i++) {
      const o = flock[i];
      o.visible = i < s.hens;
      if (!o.visible) continue;
      let a = time * 0.76 + i * 2.34;
      o.position.set(
        7.23 + Math.sin(a) * 1.15,
        0.04 * Math.abs(Math.sin(time * 6)),
        -1.4 + 0.95 * Math.cos(a * 1.42),
      );
      o.rotation.y = Math.atan2(Math.cos(a), -Math.sin(a * 1.42));
    }
    bakery.visible = s.oven;
    sprinklers.visible = s.spray;
    rain.visible = wet;
    rain.position.y = -(time * 14) % 8;
    if ((shadowTick++ % 6) === 0) r.shadowMap.needsUpdate = true;
    r.render(scene, cam);
  }
  resize();
  return { draw, deliver, focus, move, reset, hit, project, resize, tile, marker };
};
