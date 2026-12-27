'use strict';
function createView() {
  const T = window.THREE,
    canvas = $('#world');
  if (!T || !canvas.getContext('webgl2', { antialias: true, alpha: false })) return null;
  const renderer = new T.WebGLRenderer({ canvas, antialias: true });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const models = createModels(T),
    scenery = createScenery(T, models);
  const scene = new T.Scene(),
    sky = new T.HemisphereLight(0xfffdff, 0xffdeb4, 1.77);
  const sun = new T.DirectionalLight(0xfff1d0, 2.21);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.bias = -0.00044;
  scene.add(sky, sun, sun.target);
  const intro = new T.PerspectiveCamera(39, VW / VH, 1, 1100);
  intro.position.set(0, 54, 159);
  intro.lookAt(0, 31, 0);
  const camera = new T.OrthographicCamera(-VW / 2, VW / 2, VH / 2, -VH / 2, 1, 3400);
  const pitch = 0.69,
    rise = Math.sqrt(1 - pitch * pitch);
  const paint = document.createElement('canvas');
  paint.width = 8;
  paint.height = 512;
  const brush = paint.getContext('2d'),
    grad = brush.createLinearGradient(0, 0, 0, 290);
  grad.addColorStop(0, '#4bb8fa');
  grad.addColorStop(1, '#eaffed');
  brush.fillStyle = grad;
  brush.fillRect(0, 0, 8, 512);
  const blue = new T.CanvasTexture(paint);
  blue.colorSpace = T.SRGBColorSpace;
  const lit = new T.MeshLambertMaterial(),
    unlit = new T.MeshBasicMaterial();
  // 静态实例在切图时上传一次。可见角色按几何体归组，复用 GPU 缓冲。
  class Batch {
    constructor() {
      this.meshes = new Map();
      this.parts = new Map();
    }
    draw(root) {
      for (const a of this.parts.values()) a.length = 0;
      const visit = (o) => {
        if (!o.visible) return;
        o.updateMatrix();
        if (o.parent) o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix);
        else o.matrixWorld.copy(o.matrix);
        if (o.shape) {
          if (!this.parts.has(o.shape)) this.parts.set(o.shape, []);
          this.parts.get(o.shape).push(o);
        }
        for (const c of o.children) visit(c);
      };
      visit(root);
      for (const [key, a] of this.parts) {
        let mesh = this.meshes.get(key);
        if (!mesh || mesh.instanceMatrix.count < a.length) {
          if (mesh) {
            scene.remove(mesh);
            mesh.dispose();
          }
          const luminous = key === 'shine' || key === 'glowRing';
          mesh = new T.InstancedMesh(
            models.shapes[key],
            luminous ? unlit : lit,
            Math.max(16, 2 ** Math.ceil(Math.log2(a.length)))
          );
          mesh.castShadow = mesh.receiveShadow = !luminous;
          mesh.frustumCulled = false;
          scene.add(mesh);
          this.meshes.set(key, mesh);
        }
        mesh.count = a.length;
        for (let i = 0; i < a.length; i++) {
          mesh.setMatrixAt(i, a[i].matrixWorld);
          mesh.setColorAt(i, a[i].tint);
        }
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      }
    }
  }
  const fixed = new Batch(),
    moving = new Batch();
  let map, monsters, stage, actors, hero, companion, entities, particles;
  function build(m) {
    if (stage?.floor) {
      const f = stage.floor;
      scene.remove(f);
      f.geometry.dispose();
      f.material.map.dispose();
      f.material.dispose();
    }
    pool.length = 0;
    map = m;
    monsters = G.mons;
    actors = models.group();
    entities = new WeakMap();
    companion = null;
    const root = models.group(),
      span = m ? 750 : 142;
    Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 1, far: span * 5 });
    sun.shadow.normalBias = m ? 1.1 : 0.21;
    sun.shadow.camera.updateProjectionMatrix();
    scene.background = m ? new T.Color(shade(m.th.g, -48)) : blue;
    scene.fog = m ? null : new T.Fog('#c8eeff', 180, 701);
    sky.intensity = m ? 1.77 - m.th.dark * 1.8 : 1.92;
    sky.color.set(m?.th.dark > 0.1 ? '#c6ceff' : '#fffaff');
    if (m) {
      stage = scenery.field(m, root, actors);
      scene.add(stage.floor);
      hero = models.human(CLASSES[G.p.cls], G.p.cls);
      actors.add(hero);
      for (const n of m.npcs) {
        const npc = models.human(n);
        npc.position.set(n.x, 0, n.y);
        actors.add(npc);
        entities.set(n, npc);
      }
      particles = models.group(actors);
    } else {
      stage = scenery.title(root, actors);
      sun.position.set(-100, 205, 140);
      sun.target.position.set(0, 0, 0);
    }
    fixed.draw(root);
  }
  const _flashCol = new T.Color('#ff7668');
  function place(obj, entity, angle, hurt) {
    obj.position.set(entity.x, 0, entity.y);
    obj.rotation.y = angle;
    const flash = hurt > 0 && Math.floor(hurt * 28) % 2 === 0;
    if (!!obj.flash !== flash) {
      obj.flash = flash;
      obj.traverse((part) => {
        if (!part.shape) return;
        if (!part.original) {
          part.original = part.tint;
          part.flashTint = part.original.clone().lerp(_flashCol, 0.72);
        }
        part.tint = flash ? part.flashTint : part.original;
      });
    }
  }
  // 弹道和战利品保留原有地面坐标，用高度表现抛物与浮动。
  const pool = [];
  function effects(t) {
    let used = 0;
    function emit(type, col, x, y, z, w, h = w, d = w, angle = 0, tilt = 0) {
      const part = (pool[used] ??= models.part(particles, type, col, 0, 0, 0, 1));
      if (part.parent !== particles) particles.add(part);
      part.visible = true;
      part.shape = type;
      part.tint.set(col);
      part.position.set(x, y, z);
      part.scale.set(w, h, d);
      part.rotation.set(tilt, angle, 0);
      used++;
    }
    emit('glowRing', '#fff4a7', G.p.x, 1, G.p.y, 22, 22, 22, 0, Math.PI / 2);
    for (const m of G.mons)
      if (!m.dead && (m.elite || m === G.tgt || m.boss)) {
        const r = m.r + 5;
        emit('glowRing', m === G.tgt ? '#ff645b' : '#ffc42a', m.x, 1, m.y, r, r, r, 0, Math.PI / 2);
      }
    for (const o of G.drops) {
      const y = 12 + Math.sin(o.t * 4) * 3;
      if (o.it.gold) emit('tube', '#ffc11a', o.x, y, o.y, 8, 4, 8, t * 3, Math.PI / 2);
      else emit('gem', o.it.eq ? RAR[o.it.rar].c : '#8ceefe', o.x, y, o.y, 8, 11, 8, t * 2);
    }
    // 斩击、陨石与冰环使用世界坐标，跟随镜头并参与深度遮挡。
    for (const f of G.fx) {
      const k = f.t / f.dur;
      if (f.type === 'slash') {
        for (let j = 0; j < 12; j++) {
          const a = f.ang - 1.38 + k * 2.15 + j * 0.09;
          emit(
            'shine',
            j < 8 ? '#ffe898' : '#ffffff',
            f.x + 51 * Math.cos(a),
            18 + j * 0.75,
            f.y + 16 + 51 * Math.sin(a),
            1 + j * 0.36,
            1 + j * 0.33,
            5,
            a * -1
          );
        }
      } else if (f.type === 'fall') {
        const height = 185 * (1 - k);
        const meteor = G.p.cls === 'mage';
        emit(
          meteor ? 'bush' : 'gem',
          meteor ? '#f66228' : '#f1c177',
          f.x + height * 0.28,
          height + 7,
          f.y,
          meteor ? 11 : 3,
          14,
          meteor ? 11 : 3,
          k * 6
        );
        emit(
          'shine',
          meteor ? '#ffcc40' : '#e2ffac',
          f.x + height * 0.28 + 3,
          height + 20,
          f.y,
          meteor ? 5 : 1,
          22,
          meteor ? 5 : 1
        );
      } else if (f.type === 'ring' && f.r > 50) {
        const radius = f.r * (0.3 + 0.7 * k),
          ice = f.col === '140,220,255';
        for (let j = 0; j < 18; j++) {
          const a = (j * Math.PI) / 9 + k * 0.45,
            size = Math.sin(Math.PI * k) * (ice ? 9 : 4);
          emit(
            ice ? 'gem' : 'shine',
            'rgb(' + f.col + ')',
            f.x + radius * Math.cos(a),
            size * 1.8,
            f.y + radius * Math.sin(a),
            size,
            size * 2.8,
            size
          );
        }
      }
    }
    for (const o of G.projs) {
      const a = Math.atan2(o.vx, o.vy);
      if (o.kind === 'arrow') {
        emit('box', o.col, o.x, 20, o.y, 3, 3, 29, a);
        emit('gem', '#ffffff', o.x + Math.sin(a) * 13, 20, o.y + Math.cos(a) * 13, 5, 5, 7, a);
      } else {
        emit('shine', o.col, o.x, 21, o.y, o.r);
        for (let j = 1; j <= 3; j++)
          emit('shine', o.col, o.x - o.vx * j * 0.018, 21, o.y - o.vy * j * 0.018, o.r * (1 - j * 0.24));
      }
    }
    const snow = map.id === 5,
      lava = map.id === 6;
    for (let i = 0; i < (snow ? 105 : 40); i++) {
      const f = (t * (snow ? 0.25 : 0.16) + i * 0.627) % 1;
      const x = G.cam.x + ((i * 251.9 + t * 12) % VW),
        z = G.cam.y + ((i * 143.5) % 930);
      emit(
        'shine',
        snow ? '#ffffff' : lava ? '#ffb43d' : '#fff7ae',
        x,
        (snow ? 1 - f : f) * 182,
        z,
        (snow ? 2 : 1.7) * Math.sin(f * Math.PI)
      );
    }
    for (let i = used; i < pool.length; i++) pool[i].visible = false;
  }
  function frame() {
    const m = G.state === 'play' ? G.map : null,
      t = m ? G.t : performance.now() / 1000;
    if (map !== m || monsters !== G.mons) build(m);
    const scale = Math.min(1.65, KS);
    if (canvas.width !== Math.round(VW * scale))
      renderer.setSize(Math.round(VW * scale), Math.round(VH * scale), false);
    stage.animate(t);
    if (!m) {
      moving.draw(actors);
      renderer.render(scene, intro);
      return;
    }
    const { rt, p } = G,
      x = G.cam.x + VW / 2,
      z = G.cam.y + VH / 2 / pitch;
    camera.position.set(x, 1500 * pitch, z + 1500 * rise);
    camera.lookAt(x, 0, z);
    sun.position.set(x - 590, 1280, z + 690);
    sun.target.position.set(x, 0, z);
    place(hero, p, rt.swing || rt.moving ? Math.atan2(rt.fx, rt.fy) : rt.dir * 0.36, rt.hurtT);
    hero.animate(t, rt.moving ? Math.sin(rt.walk * 15) : 0, rt.swing, rt.dead);
    for (const n of m.npcs) {
      const npc = entities.get(n);
      npc.rotation.y = p.x < n.x ? -0.42 : 0.42;
      npc.animate(t + n.tx, 0, 0, false);
    }
    for (const o of G.mons) {
      let a = entities.get(o);
      if (o.dead || Math.abs(x - o.x) > 625 || Math.abs(z - o.y) > 625) {
        if (a) a.visible = false;
        continue;
      }
      if (!a) {
        a = models.creature(o.d.shape, o.d.c, o.boss);
        a.scale.setScalar(o.sc);
        entities.set(o, a);
        actors.add(a);
      }
      a.visible = true;
      place(a, o, o.face * 0.48, o.hurtT);
      a.animate(o.anim, o.wind > 0);
    }
    if (companion?.key !== p.pet) {
      if (companion) actors.remove(companion);
      companion = null;
      if (p.pet) {
        const d = PETS[p.pet];
        companion = models.creature(d.shape, d.c);
        companion.key = p.pet;
        companion.scale.setScalar(0.65);
        actors.add(companion);
      }
    }
    if (companion) {
      companion.visible = !!G.pet;
      if (G.pet) {
        place(companion, G.pet, G.pet.face * 0.4, 0);
        companion.animate(G.pet.anim);
      }
    }
    effects(t);
    moving.draw(actors);
    renderer.render(scene, camera);
  }
  return { frame, pitch };
}
