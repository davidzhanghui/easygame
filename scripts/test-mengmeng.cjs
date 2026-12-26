// NODE_PATH="$(npm root -g)" node scripts/test-mengmeng.cjs
// Each run uses an isolated browser profile, including its save and audio settings.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const url = process.env.GAME_URL || 'http://127.0.0.1:8000/games/mengmeng-rpg/?lang=zh';
(async () => {
  const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  try {
    const p = await browser.newPage({ viewport: { width: 1024, height: 720 }, hasTouch: true });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    await p.addInitScript(() => {
      window.played = [];
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        played.push([args[1], args[2], this.buffer.duration]);
        return start.apply(this, args);
      };
    });
    const wait = (fn) => p.waitForFunction(fn, null, { timeout: 20000 });
    await p.goto(url);
    assert.ok(await p.evaluate(() => view && DEPTH < 1 && QUESTS.length === 27));
    await p.tap('button[data-c=archer]');
    await p.fill('#nameIn', '小青');
    await p.tap('#btnNew');
    await wait(() => G.state === 'play' && played.length);
    const aim = async (selector) =>
      p.evaluate((s) => {
        const entity = s === 'chief' ? G.map.npcs[0] : G.mons[0];
        const r = cv.getBoundingClientRect();
        return [
          r.left + ((entity.x - G.cam.x) * r.width) / VW,
          r.top + (((entity.y - G.cam.y) * DEPTH - 23) * r.height) / VH,
        ];
      }, selector);
    await p.touchscreen.tap(...(await aim('chief')));
    await wait(() => UI.dlg);
    assert.ok(await p.evaluate(() => $('#dlg').textContent.includes(QUESTS[0].story)));
    await p.click('#dlg button:first-child');
    await wait(() => UI.tab === 'quest');
    await p.keyboard.press('Escape');
    await p.keyboard.press('Escape');
    await p.click('[data-act=fxVol][data-d="-1"]');
    assert.equal(await p.evaluate(() => Sounds.vol), 0.6);
    await p.keyboard.press('Escape');
    await p.keyboard.press('m');
    await wait(() => G.mute && BGM.el.muted);
    await p.keyboard.press('m');
    await wait(() => !G.mute && !BGM.el.muted);
    console.log('Title, touch navigation, NPC, quest, audio controls passed');
    // Put the player just inside the village gate, then walk across the map boundary.
    await p.evaluate(() => {
      const gate = G.map.portals[0];
      G.p.x = gate.x - 58;
      G.p.y = gate.y;
      G.portalT = 0;
      updCam(true);
    });
    await p.keyboard.down('d');
    await wait(() => G.map.id === 1);
    await p.keyboard.up('d');
    await p.evaluate(() => {
      G.mons.slice(1).forEach((m) => (m.dead = true));
      Object.assign(G.mons[0], { x: G.p.x + 146, y: G.p.y, hp: 1, stun: 5 });
      G.p.q.prog = 7;
      updCam(true);
    });
    await p.mouse.click(...(await aim('enemy')));
    await wait(() => G.p.kills === 1 && G.p.q.prog === 8);
    await p.keyboard.press('l');
    await p.click('[data-act=claimMain]');
    await wait(() => G.p.q.i === 1);
    await p.keyboard.press('Escape');
    await p.evaluate(() => {
      G.drops = [{ x: G.p.x, y: G.p.y, it: { gold: 42 }, t: 0.4 }];
      window.before = G.p.gold;
    });
    await wait(() => G.p.gold === before + 42);
    await p.keyboard.press('t');
    await wait(() => G.map.id === 0);
    await p.reload();
    await p.click('#btnCont');
    assert.deepEqual(await p.evaluate(() => [G.p.name, G.p.cls, G.p.q.i, G.p.kills, Sounds.vol]), [
      '小青',
      'archer',
      1,
      1,
      0.6,
    ]);
    console.log('Gate, targeted combat, rewards, pickup, recall, reload passed');
    await wait(() => played.length);
    await p.keyboard.press('z');
    await wait(() => G.auto);
    await p.keyboard.press('z');
    await wait(() => !G.auto);
    const result = await p.evaluate(() => {
      for (const cls of Object.keys(CLASSES)) {
        const player = newPlayer('实测', cls);
        player.lv = 60;
        player.pet = 'dragon';
        player.pets = ['dragon'];
        startGame(player);
        for (const [i, skill] of SKILLS[cls].entries()) {
          G.rt.dash = null;
          player.skills[skill.id] = 1;
          player.mp = G.st.maxMp;
          if (!cast(i)) throw Error(skill.id);
          update(0.04);
          render();
        }
      }
      for (const map of MAPS) {
        changeMap(map.id);
        G.rt.inv = 100;
        if (G.map.boss) {
          Object.assign(G.p, G.map.boss);
          G.p.x -= 80;
          updCam(true);
        }
        update(0.04);
        render();
        if (map.id === 9) killMon(G.mons.find((m) => m.boss));
      }
      return $('#banner').textContent;
    });
    assert.match(result, /通关/);
    assert.ok(await p.evaluate(() => played.every(([at, len, max]) => at >= 0 && len > 0 && at + len <= max)));
    await p.setViewportSize({ width: 844, height: 390 });
    await p.tap('[data-m=bag]');
    await wait(() => UI.tab === 'bag');
    assert.deepEqual(errors, []);
    console.log('All 12 skills, pets, 10 maps, ending, landscape touch passed');
    const fallback = await browser.newPage();
    fallback.on('pageerror', (e) => errors.push(e.message));
    await fallback.addInitScript(() => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (t, ...args) {
        return t === 'webgl2' ? null : get.call(this, t, ...args);
      };
    });
    await fallback.goto(url);
    await fallback.evaluate(() => {
      const saved = newPlayer('旧档', 'warrior');
      saved.mapId = 3;
      saved.q = { i: 6, prog: 4 };
      saved.lv = 15;
      saved.unlocked = [0, 1, 2, 3];
      localStorage.setItem(SAVE_KEY, JSON.stringify(saved));
      localStorage.setItem(OPT_KEY, JSON.stringify({ on: false, vol: 0.2, mode: 'one' }));
    });
    await fallback.reload();
    await fallback.click('#btnCont');
    assert.deepEqual(await fallback.evaluate(() => [G.p.lv, G.map.id, G.p.q.prog, BGM.on, Sounds.vol]), [
      15,
      3,
      4,
      false,
      0.7,
    ]);
    assert.ok(await fallback.evaluate(() => !view && G.state === 'play' && DEPTH === 1));
    assert.deepEqual(errors, []);
    console.log('Canvas fallback passed');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
