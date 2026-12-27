// Start the local static preview first. NODE_PATH="$(npm root -g)" node scripts/test-racing-arcade.cjs
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const base = process.env.BASE_URL || 'http://127.0.0.1:8000';

async function run() {
  const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  try {
    const errors = [];
    const watch = (page) => {
      page.setDefaultTimeout(11000);
      page.on('pageerror', (e) => errors.push(e.stack));
      page.on('response', (r) => {
        if (r.url().startsWith(base) && r.status() >= 400) errors.push(r.url());
      });
    };
    const page = await browser.newPage({ viewport: { width: 1160, height: 900 } });
    watch(page);
    // Expose fixtures only to the test browser. Run long sections synchronously with the game's own physics.
    async function open(game, fixture) {
      await page.route('**/' + game + '/game.js*', async (route) => {
        const response = await route.fetch();
        const body = (await response.text()).replace(
          /\}\)\(\);\s*$/,
          () => 'window.exercise = ' + fixture.toString() + ';})();',
        );
        await route.fulfill({ response, body });
      });
      await page.goto(base + '/games/' + game + '/?lang=zh#debug');
    }
    const click = (s) => page.locator(s).first().click();
    await open('super-mario-bros', function () {
      for (let i = 0; i < 8; i++) {
        window.__mb.go(i);
        step();
        step();
        const targets = GEMS[i];
        for (const [x, y] of targets) {
          if (tileAt(x, y) !== '.') throw Error('Blocked crystal ' + [i, x, y]);
          window.__mb.tp(x, y);
          heroVsItems();
          heroVsItems();
        }
        if (lives !== 4 || score !== 1500 || gems !== 7) throw Error('Crystal rewards ' + i);
        checkpoint = true;
        hero = null;
        startLevel(i, true);
        for (let j = 0; j < 60; j++) step();
        if (!hero.onGround || hero.state !== 'play' || gems !== 7) throw Error('Checkpoint ' + i);
        render();
      }
      return KIT.store('amg-mario').get('prog').gems;
    });
    await click('#btn-start');
    await page.waitForFunction(() => __mb.info().ground);
    await page.keyboard.press('Space');
    await page.waitForFunction(() => __mb.info().y < 184);
    await page.keyboard.press('p');
    assert.equal(await page.evaluate(() => __mb.info().state), 'pause');
    await click('#btn-resume');
    assert.deepEqual(await page.evaluate(() => exercise()), Array(8).fill(7));
    console.log('8 levels, 24 crystals, rewards, checkpoints and short jumps OK');
    await open('galaga', function () {
      window.__gl.stage(1);
      phase = 'fight';
      for (let i = 0; i < 5; i++) {
        enemies = [{ type: 'bee', mode: 'form', hp: 1, x: 100, y: 90 }];
        pb = [{ x: 100, y: 99 }];
        shots++;
        stepBullets();
      }
      if (boost !== 240 || chain !== 5 || peak !== 5 || hits !== 5) throw Error('Combo');
      keys.add('Space');
      stepPlayer();
      keys.clear();
      if (!pb[0].hot) throw Error('Rapid fire');
      enemies = [{ type: 'bee', mode: 'dive', hp: 1, x: player.x, y: PY }];
      stepBullets();
      if (boost || hits !== 5 || player.alive) throw Error('Collision stats');
      window.__gl.stage(2);
      phase = 'fight';
      const boss = {
        type: 'boss',
        mode: 'beam',
        hp: 2,
        x: player.x,
        y: 292,
        beamT: 60,
        slot: { r: 0, c: 4 },
        t: 0,
      };
      enemies = [boss];
      stepBeam(boss);
      for (let i = 0; i < 160; i++) stepPlayer();
      if (!boss.captive || player.alive) throw Error('Capture');
      player.alive = true;
      if (!window.__gl.rescue()) throw Error('Rescue');
      for (let i = 0; i < 150 && !player.dual; i++) stepEnemy(boss.captive);
      if (!player.dual) throw Error('Dual fighter');
      window.__gl.stage(3);
      for (let i = 0; i < 2600 && phase !== 'chResult'; i++) tick();
      if (phase !== 'chResult' || !player.alive || eb.length) throw Error('Challenge');
      return true;
    });
    await click('#btn-start');
    await page.keyboard.down('Space');
    await page.waitForFunction(() => __gl.info().shots > 0);
    await page.keyboard.up('Space');
    await page.keyboard.press('p');
    assert.equal(await page.evaluate(() => __gl.info().state), 'pause');
    await click('#btn-resume');
    assert(await page.evaluate(() => exercise()));
    console.log('Rapid fire, collision accuracy, capture, rescue and challenge OK');
    await open('kart-racer', function (mode) {
      const k = game.views[0].kart;
      if (mode === 'race') {
        if (!game.trial || boxes.some((b) => b.mesh.visible) || game.karts.length !== 1)
          throw Error('Trial mode');
        // Let a CPU driver complete a real lap.
        k.auto = true;
        for (let i = 0; i < 7200 && !k.finished; i++) tick(1 / 60);
        if (!k.finished || !game.trial.record) throw Error('Trial failed ' + k.s);
        for (let i = 0; i < 180; i++) tick(1 / 60);
        return k.time;
      }
      if (mode === 'ghost') {
        for (let i = 0; i < 240; i++) tick(1 / 60);
        return ghost.visible && game.trial.best.time;
      }
      if (mode === 'split') {
        if (game.views.length !== 2 || game.karts.length !== 6 || ghost.visible) throw Error('Split screen');
        k.charge = 2.6;
        releaseDrift(k);
        if (k.boostT !== 1.8) throw Error('Drift');
        k.shieldT = 1;
        hitKart(k);
        return k.shieldT === 0 && k.spinT === 0;
      }
    });
    await click('[data-trial]');
    await click('.kr-card');
    const best = await page.evaluate(() => exercise('race'));
    assert(best > 10);
    await click('#again');
    assert.equal(await page.evaluate(() => exercise('ghost')), best);
    await page.keyboard.press('p');
    await click('#quit');
    await click('[data-mode="2"]');
    await click('.kr-card');
    await click('.kr-card:not(.taken)');
    assert(await page.evaluate(() => exercise('split')));
    console.log('Timed lap, replay, split screen, boost and shield OK');
    await page.close();
    const mobile = await browser.newPage({
      viewport: { width: 375, height: 812 },
      hasTouch: true,
      isMobile: true,
    });
    watch(mobile);
    for (const name of ['super-mario-bros', 'galaga', 'kart-racer']) {
      await mobile.goto(base + '/games/' + name + '/?lang=en#debug');
      if (name === 'kart-racer') {
        await mobile.tap('[data-trial]');
        await mobile.locator('.kr-card').first().tap();
        await mobile.tap('#btnPause');
        await mobile.tap('#resume');
        await mobile.waitForFunction(() => KART.game.karts[0].speed > 0);
      } else {
        await mobile.tap('#btn-start');
        if (name === 'super-mario-bros') {
          await mobile.waitForFunction(() => __mb.info().ground);
          await mobile.tap('[data-k="jump"]');
          await mobile.waitForFunction(() => __mb.info().y < 185);
        } else {
          await mobile.waitForFunction(() => __gl.info().phase === 'fight');
          await mobile.tap('#game');
          await mobile.waitForFunction(() => __gl.info().shots > 0);
        }
      }
      assert(
        await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        name + ' overflow',
      );
    }
    console.log('Touch controls OK');
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
