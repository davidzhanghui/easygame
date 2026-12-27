// Start the local static preview first. NODE_PATH="$(npm root -g)" node scripts/test-puzzle-arcade.cjs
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
    const check = async () => assert.equal(await page.evaluate(() => exercise()), true);
    await open('tetris', function () {
      if (layersLeft() !== 10) throw Error('Dig layout');
      __tt.skipCount();
      tick();
      if (!holdUsed || pieces !== 0) throw Error('pre-hold / PPS');
      __tt.setCur('I', 1, 1, 1);
      hardDrop();
      if (!clearAnim || clearAnim.rows.length !== 2) throw Error('Dig double');
      queue[0] = 'T';
      press('cw');
      press('hard');
      for (let i = 0; i < 15; i++) tick();
      if (layersLeft() !== 8 || pieces !== 1 || cur.rot !== 1) throw Error('Buffered rotation');
      grid = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
      __tt.setGrid(['###....###']);
      __tt.setCur('I', 3, 0);
      hardDrop();
      for (let i = 0; i < 15; i++) tick();
      return state === 'over' && finished && lines === 3 && pieces === 2;
    });
    await click('[data-m=dig]');
    await click('#btn-start');
    await page.keyboard.press('c');
    await check();
    await click('#btn-menu');
    assert(await page.evaluate(() => JSON.parse(localStorage.getItem('amg-tetris:best')).dig > 0));
    for (const m of ['marathon', 'ultra', 'sprint']) {
      await click('[data-m=' + m + ']');
      await click('#btn-start');
      await page.evaluate(() => __tt.skipCount());
      await page.waitForFunction(() => !!__tt.info().cur);
      await page.keyboard.press('Space');
      await page.keyboard.press('p');
      await click('#btn-quit');
    }
    console.log('All four block modes, pre-hold, PPS, clear buffer and dig record OK');
    await open('breakout', function () {
      for (let i = 0; i < LEVELS.length; i++) {
        startLevel(i, true);
        launch();
        for (let j = 0; j < 240; j++) update(STEP);
        if (!balls.length || !Number.isFinite(balls[0].x)) throw Error('ball state ' + i);
      }
      startLevel(3, true);
      launch();
      const brick = bricks.find((r) => r.type === 'h');
      bricks = [brick];
      const b = balls[0];
      Object.assign(b, { x: brick.x + 12, y: brick.y + BH + b.r + 1, vx: 0, vy: -800 });
      stepBall(b, 0.045);
      if (b.vy <= 0 || brick.hp !== 1) throw Error('Contact');
      b.y = H - 19;
      b.vy = 360;
      charge = SHIELD_COST;
      stepBall(b, 0.02);
      if (charge !== 0 || b.vy >= 0 || saved !== 1) throw Error('Shield');
      startLevel(3, true);
      launch();
      const bombs = bricks.filter((r) => r.type === 'x');
      bricks = bombs;
      damage(bombs[0], true, true);
      pause(true);
      if (mode !== 'pause') throw Error('Pause');
      update(0.1);
      if (!bombs[1].alive) throw Error('Paused blast');
      pause(false);
      balls = [];
      update(0.09);
      if (bombs[1].alive || lives !== 3) throw Error('last brick');
      for (let j = 0; j < 90; j++) update(STEP);
      if (mode !== 'clear') throw Error('Clear');
      startLevel(0, true);
      launch();
      applyPower('M');
      return balls.length === 3 && !blasts.length && !clearAt;
    });
    await click('#btn-start');
    await page.keyboard.press('Space');
    await check();
    console.log('Ten brick boards, high-speed hit, save, paused TNT, clear and multiball OK');
    await open('bubble-dragon', function () {
      for (let i = 0; i < LV.length; i++) {
        start(i, false);
        for (let j = 0; j <= 100; j++) {
          aim = -Math.PI + 0.13 + ((Math.PI - 0.26) * j) / 100;
          const { end, turns } = guidePath();
          if (!end || cell(...end) || !turns.every((t) => t.every(Number.isFinite)))
            throw Error('Invalid preview ' + [i, j]);
        }
        cur = { k: 'n', c: 99 };
        guide = null;
        aim = -0.36;
        const [r, c] = guidePath().end;
        fire();
        for (let j = 0; j < 600 && shot; j++) updateShot(j % 2 ? 1 / 144 : 1 / 24);
        if (shot || cell(r, c)?.c !== 99) throw Error('Prediction drift ' + i);
      }
      start(0, true);
      pushRow();
      cur = { k: 'rainbow', c: -1 };
      aim = -0.42;
      const g = guidePath();
      fire();
      updateShot(5);
      if (!bankBonus || popped !== g.group.length) throw Error('Rainbow or bank bonus');
      start(0, true);
      cur = { k: 'bomb', c: -1 };
      const blast = guidePath();
      fire();
      updateShot(2);
      if (popped !== blast.group.length || shot) throw Error('Bomb');
      grid = [
        [{ k: 'n', c: 0 }, null, null, null, null, null, null, null, null, null, null, null],
        Array(12).fill(null),
        Array(12).fill(null),
      ];
      grid[2][9] = { k: 'n', c: 0 };
      return removeFloating(false) === 1 && count() === 1;
    });
    await click('#btn-start');
    await check();
    console.log('1212 aim samples, 12 variable-step shots, endless shift, bomb, rainbow and drops OK');
    await open('pacman', function () {
      for (const row of G.grid)
        for (const [x, ch] of row.entries()) {
          if (!['.', 'o'].includes(ch)) continue;
          const y = G.grid.indexOf(row);
          if (!Number.isFinite(homeDist[y][x])) throw Error('Unreachable dot ' + [x, y]);
          const eyes = { x, y, state: 'eyes', dir: 0 };
          if (homeDist[y][x] === 0) continue;
          ghostDecide(eyes);
          for (let i = 0; i < 400 && eyes.state === 'eyes'; i++) updateGhost(eyes, 1 / 60);
          if (eyes.state !== 'entering') throw Error('Trapped ' + [x, y]);
        }
      G.state = 'play';
      const p = G.pac;
      Object.assign(p, { x: 1.2, y: 1, dir: 2, moving: true });
      setWant(3);
      updatePac(0.01);
      if (p.x !== 1 || p.dir !== 3 || p.y <= 1) throw Error('Corner');
      Object.assign(p, { x: -0.98, y: 14, dir: 0 });
      updatePac(0.01);
      if (p.x < 27) throw Error('Tunnel');
      eatAt(1, orbit ? 4 : 3);
      if (!G.frightT) throw Error('Power');
      Object.assign(G.ghosts[0], { x: p.x, y: p.y });
      checkCollide();
      if (G.ghostCount !== 1) throw Error('Counterattack');
      G.freeze = 0;
      G.dots = 1;
      eatAt(2, 1);
      if (G.state !== 'clear') throw Error('Maze clear');
      update(2.5);
      return G.level === 2 && G.state === 'ready';
    });
    for (const name of ['classic', 'orbit']) {
      await click('[data-map=' + name + ']');
      await click('#btn-start');
      await check();
      await page.evaluate(() => window.dispatchEvent(new Event('blur')));
      await click('#btn-resume');
      await click('#pause-game');
      await click('#btn-quit');
    }
    console.log('Every pellet and return path, corners, tunnel, power, pause, next level OK');
    const mobile = await browser.newPage({
      viewport: { width: 375, height: 812 },
      hasTouch: true,
      isMobile: true,
    });
    watch(mobile);
    for (const name of ['tetris', 'breakout', 'bubble-dragon', 'pacman']) {
      await mobile.goto(base + '/games/' + name + '/?lang=en#debug');
      await mobile.tap('#btn-start');
      const area = await mobile.locator('#game').boundingBox();
      if (name === 'tetris') {
        await mobile.evaluate(() => __tt.skipCount());
        await mobile.waitForFunction(() => !!__tt.info().cur);
        await mobile.tap('[data-a=left]');
        assert.equal(await mobile.evaluate(() => __tt.info().cur.x), 2);
        await mobile.tap('[data-a=pause]');
      } else {
        await mobile.touchscreen.tap(area.x + area.width * 0.65, area.y + area.height * 0.55);
        await mobile.tap(name === 'pacman' ? '#pause-game' : '#btn-pause');
      }
      await mobile.tap('#btn-resume');
      assert(
        await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        name + ' overflow',
      );
    }
    console.log('Mobile start, tap, pause and resume OK');
    for (const width of [320, 360]) {
      await mobile.setViewportSize({ width, height: 780 });
      for (const lang of ['zh', 'en', 'ja', 'ko']) {
        for (const name of ['tetris', 'breakout', 'bubble-dragon', 'pacman']) {
          await mobile.goto(base + '/games/' + name + '/?lang=' + lang);
          const fits = await mobile.locator('#screen-menu').evaluate(async (menu) => {
            await document.fonts.ready;
            return menu.scrollHeight <= menu.clientHeight + 1 &&
              menu.scrollWidth <= menu.clientWidth + 1 &&
              document.documentElement.scrollWidth <= innerWidth + 1;
          });
          assert(fits, [name, lang, width, 'menu overflow'].join(' '));
        }
      }
    }
    console.log('Four languages and four menus at 320px and 360px OK');
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
