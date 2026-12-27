// Shared rendering primitives for the two procedural worlds.
window.Diorama = (() => {
  const T = THREE,
    $ = KIT.$,
    lang = ['zh', 'en', 'ja', 'ko'].indexOf(AMG.lang);
  const say = (s) => s.split('|')[lang] || s.split('|')[0];
  const defaultMat = new T.MeshLambertMaterial();
  function batch(parent, build, material = defaultMat) {
    const parts = [],
      obj = new T.Object3D();
    function box(x, y, z, w, h, d, c, rx = 0, ry = 0, rz = 0) {
      obj.position.set(x, y, z);
      obj.scale.set(w, h, d);
      obj.rotation.set(rx, ry, rz);
      obj.updateMatrix();
      parts.push([obj.matrix.clone(), new T.Color(c)]);
    }
    build(box);
    const mesh = new T.InstancedMesh(cube, material, parts.length);
    parts.forEach(([matrix, color], i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, color);
    });
    mesh.receiveShadow = mesh.castShadow = true;
    parent.add(mesh);
    return mesh;
  }
  const cube = new T.BoxGeometry();
  function group(p, x = 0, y = 0, z = 0) {
    const o = new T.Group();
    o.position.set(x, y, z);
    p.add(o);
    return o;
  }
  function seeded(seed) {
    return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  }
  function init(store) {
    $('language').value = AMG.lang;
    $('language').onchange = (e) => AMG.setLang(e.target.value);
    $('home').href = '../../?lang=' + AMG.lang;
    for (const el of document.querySelectorAll('[data-text]')) el.textContent = say(el.dataset.text);
    for (const el of document.querySelectorAll('[data-label]')) {
      el.title = say(el.dataset.label);
      el.setAttribute('aria-label', el.title);
    }

    AMG.apply({ zh: {} });
    $('full').onclick = () => {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen?.().catch(() => {});
    };
    if (!document.fullscreenEnabled) $('full').hidden = true;
    const track = new Audio('theme.mp3');
    track.preload = 'none';
    track.loop = true;
    track.volume = 0.46;
    let muted = store.get('mute', false),
      active = false;
    function sync() {
      $('sound').classList.toggle('muted', muted);
      $('sound').setAttribute('aria-pressed', String(!muted));
      if (!muted && active && !document.hidden) track.play().catch(() => {});
      else track.pause();
    }
    $('sound').onclick = () => {
      muted = !muted;
      store.set('mute', muted);
      sync();
    };
    document.addEventListener('visibilitychange', sync);
    sync();
    return {
      music(on) {
        if (active !== on) {
          active = on;
          sync();
        }
      },
      fx(f, d, to, vol = 0.1, type = 'triangle') {
        if (!muted) KIT.tone(f, d, { to, vol, type });
      },
      noise(d, lp, vol = 0.12) {
        if (!muted) KIT.noise(d, { lp, vol });
      },
    };
  }
  function renderer(pixel = false) {
    try {
      const r = new T.WebGLRenderer({ canvas: $('view'), antialias: !pixel, alpha: true });
      r.shadowMap.enabled = true;
      r.shadowMap.type = pixel ? T.BasicShadowMap : T.PCFShadowMap;
      return r;
    } catch (err) {
      $('error').hidden = false;
      throw err;
    }
  }
  function sun(scene, x, y, z, extent, strength) {
    const light = new T.DirectionalLight(0xffe4bc, strength);
    light.position.set(x, y, z);
    light.castShadow = true;
    light.shadow.mapSize.set(1024, 1024);
    light.shadow.normalBias = 0.035;
    light.shadow.bias = -0.0005;
    Object.assign(light.shadow.camera, {
      left: -extent,
      right: extent,
      top: extent,
      bottom: -extent,
      near: 0.1,
      far: 120,
    });
    light.shadow.camera.updateProjectionMatrix();
    scene.add(light);
    return light;
  }
  return { batch, group, seeded, init, renderer, sun, say };
})();
