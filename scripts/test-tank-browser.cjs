// With the local game server up: NODE_PATH="$(npm root -g)" node scripts/test-tank-browser.cjs
const { chromium } = require('playwright'),
  assert = require('node:assert/strict');
const pilot = require('./test-tank-engine.cjs');
const base = process.env.BASE_URL || 'http://127.0.0.1:8000',
  url = base + '/games/tank-battle/?lang=';
async function run() {
  const browser = await chromium.launch();
  const errors = [];
  async function page(width, height, touch = false) {
    const p = await browser.newPage({ viewport: { width, height }, isMobile: touch, hasTouch: touch });
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    p.setDefaultTimeout(5000);
    return p;
  }
  // Observe real inputs on simulation ticks. This wraps the engine in the test page only.
  async function trace(p) {
    await p.evaluate(() => {
      const original = Frontline.Match.prototype.tick;
      window.samples = [];
      Frontline.Match.prototype.tick = function (cmd) {
        original.call(this, cmd);
        samples.push({
          time: this.time,
          cmd,
          shots: this.players.map((p) => p.shots),
          mod: this.players[0].mod,
        });
      };
    });
  }
  const fits = async (p) =>
    assert(
      await p.evaluate(
        () =>
          document.documentElement.scrollWidth <= innerWidth + 1 &&
          document.documentElement.scrollHeight <= innerHeight + 1,
      ),
      JSON.stringify(
        await p.evaluate(() => [
          innerWidth,
          innerHeight,
          document.documentElement.scrollWidth,
          document.documentElement.scrollHeight,
        ]),
      ),
    );
  try {
    const p = await page(1280, 800);
    await p.goto(url + 'zh');
    await trace(p);
    await fits(p);
    await p.click('#stages');
    assert.equal(await p.locator('.missions button:disabled').count(), 24);
    await p.click('#close');
    await p.click('#manual');
    await p.keyboard.press('Escape');
    await p.click('#squad button:last-child');
    await p.click('#btn-start');
    await fits(p);
    for (const k of ['a', 'ArrowRight', 'Space', 'Enter']) await p.keyboard.down(k);
    await p.waitForTimeout(380);
    for (const k of ['a', 'ArrowRight', 'Space', 'Enter']) await p.keyboard.up(k);
    assert(
      await p.evaluate(() =>
        samples.some(({ cmd, shots }) => cmd[0].d === 3 && cmd[1].d === 1 && shots.every((n) => n > 0)),
      ),
    );
    await p.evaluate(() => dispatchEvent(new Event('blur')));
    await p.waitForSelector('#resume');
    const paused = await p.evaluate(() => samples.length);
    await p.waitForTimeout(300);
    assert.equal(await p.evaluate(() => samples.length), paused);
    await p.click('#resume');
    await p.keyboard.press('p');
    await p.click('#retry');
    await p.waitForTimeout(160);
    assert(await p.evaluate(() => samples.at(-1).time < 0.4));
    await p.evaluate(() => {
      Object.defineProperty(navigator, 'getGamepads', {
        value: () => [
          { buttons: [{ pressed: true }], axes: [0, -1] },
          { buttons: [{ pressed: true }], axes: [1, 0] },
        ],
      });
    });
    await p.waitForFunction(() =>
      samples.some(({ cmd }) => cmd[0].d === 0 && cmd[0].fire && cmd[1].d === 1 && cmd[1].fire),
    );
    await p.click('#pause');
    await p.click('#quit');
    console.log('Co-op, keyboard, gamepad simulation, pause, resume and retry passed');
    await p.evaluate(() => {
      localStorage.setItem('amg-tank:unlock', '8');
      localStorage.setItem('amg-tank:best', '9280');
      localStorage.setItem('amg-tank:custom', JSON.stringify('0'.repeat(52) + '2' + '0'.repeat(623)));
    });
    await p.reload();
    assert.match(await p.innerText('#record'), /9280/);
    await p.click('#stages');
    await p.click('#stage-8');
    await p.click('#btn-start');
    assert.match(await p.innerText('#zone'), /夜战/);
    await p.click('#pause');
    await p.click('#quit');
    await p.click('#workshop');
    await fits(p);
    const draft = () => p.evaluate(() => JSON.parse(localStorage.getItem('amg-tank:rail-draft')));
    assert.equal((await draft())[52], '2');
    await p.click('#clear');
    const clear = await draft();
    const box = await p.locator('#game').boundingBox();
    const tap = (x, y) =>
      p.mouse.click(box.x + ((x + 0.5) * box.width) / 26, box.y + ((y + 0.5) * box.height) / 26);
    await p.click('#brush-2');
    await p.click('#size');
    await tap(0, 0);
    assert.equal(await draft(), clear);
    await tap(7, 9);
    assert.equal((await draft())[241], '2');
    assert.equal((await draft())[240], '0');
    await p.click('#undo');
    assert.equal(await draft(), clear);
    await p.click('#size');
    for (let x = 0; x < 26; x += 2) await tap(x, 10);
    await p.click('#test');
    await p.waitForSelector('#alert:visible');
    assert(await p.isVisible('#tools'));
    await p.click('#undo');
    const before = await draft();
    await p.click('#test');
    await p.click('#pause');
    await p.click('#quit');
    assert.equal(await draft(), before);
    await p.reload();
    await p.click('#workshop');
    assert.equal(await draft(), before);
    assert(await p.evaluate(() => JSON.parse(localStorage.getItem('amg-tank:custom'))[52] === '2'));
    console.log(
      'Legacy data, workshop editing, protected cells, validation, undo, test battle and reload passed',
    );
    await p.close();
    for (const [width, height, lang] of [
      [390, 844, 'zh'],
      [844, 390, 'en'],
      [360, 640, 'ko'],
      [412, 915, 'ja'],
    ]) {
      const mobile = await page(width, height, true);
      await mobile.goto(url + lang);
      await trace(mobile);
      await fits(mobile);
      await mobile.tap('#workshop');
      await fits(mobile);
      await mobile.tap('#exit');
      await mobile.tap('#btn-start');
      await fits(mobile);
      const pad = await mobile.locator('#pad').boundingBox(),
        fire = await mobile.locator('#fire').boundingBox();
      const cdp = await mobile.context().newCDPSession(mobile);
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [
          { id: 1, x: pad.x + 15, y: pad.y + pad.height / 2 },
          { id: 2, x: fire.x + 25, y: fire.y + 25 },
        ],
      });
      await mobile.waitForFunction(() =>
        samples.some((s) => s.cmd[0].d === 3 && s.cmd[0].fire && s.shots[0] > 0),
      );
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await mobile.waitForFunction(() => samples.at(-1).cmd[0].d === -1 && !samples.at(-1).cmd[0].fire);
      await mobile.tap('#pause');
      await mobile.tap('#quit');
      await mobile.close();
    }
    console.log('4 languages, touch, simultaneous move and fire, portrait and landscape passed');
    // Replay a deterministic mission using only keyboard events. Control the frame
    // clock, not the game state, to test unlock, results, loadouts and persistence.
    const replay = await page(1100, 760);
    await replay.addInitScript(() => {
      window.requestAnimationFrame = (fn) => {
        window.frame = fn;
      };
      localStorage.setItem('amg-audio', JSON.stringify({ muted: true, vol: 0.8 }));
    });
    await replay.goto(url + 'zh');
    await trace(replay);
    const end = await replay.evaluate((driver) => {
      const { at } = Frontline,
        M = BattleMaps;
      const bot = eval('(' + driver + ')');
      const orig = Frontline.Match.prototype.tick;
      let game;
      Frontline.Match.prototype.tick = function (c) {
        game = this;
        orig.call(this, c);
      };
      const rand = Math.random;
      Math.random = () => 214 / 4294967296;
      document.querySelector('#btn-start').click();
      Math.random = rand;
      const start = performance.now();
      frame(start + 17);
      const held = new Set(),
        keys = ['KeyW', 'KeyD', 'KeyS', 'KeyA', 'KeyJ', 'KeyK'];
      for (let n = 2; n < 9000 && game.state === 'play'; n++) {
        const cmd = bot(game, game.players[0]);
        keys.forEach((code, k) => {
          const on = !!(k === 4 ? cmd.fire : k === 5 ? cmd.pulse : cmd.d === k);
          if (on === held.has(code)) return;
          if (on) held.add(code);
          else held.delete(code);
          document.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code }));
        });
        frame(start + (n * 1000) / 60 + 0.4);
      }
      return [game.state, game.kills];
    }, String(pilot));
    assert.deepEqual(end, ['win', 12]);
    await replay.evaluate(() => {
      document.querySelector('#pierce').click();
      document.querySelector('#next').click();
      frame(performance.now() + 40);
    });
    assert.equal(await replay.evaluate(() => samples.at(-1).mod), 'pierce');
    await replay.reload();
    assert.match(await replay.textContent('#current'), /02 \/ 25/);
    assert.equal(await replay.evaluate(() => JSON.parse(localStorage.getItem('amg-tank:rail-unlock'))), 1);
    assert(await replay.evaluate(() => JSON.parse(localStorage.getItem('amg-tank:rail-best')) > 0));
    console.log('Browser mission clear, upgrade selection, stage unlock and persistence passed');
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
