// Start the static preview, then use NODE_PATH="$(npm root -g)" node scripts/test-arcade.cjs.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const base = process.env.BASE_URL || 'http://127.0.0.1:8000';

async function run() {
  const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  const errors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1152, height: 880 }, hasTouch: true });
    page.on('pageerror', (e) => errors.push(e.stack));
    page.on('response', (r) => {
      if (r.url().startsWith(base) && r.status() >= 400) errors.push(r.url());
    });
    page.setDefaultTimeout(11000);
    const open = (name, lang = 'zh') => page.goto(base + '/games/' + name + '/?lang=' + lang + '#debug');
    const click = (s) => page.locator(s).click();
    const key = (k) => page.keyboard.press(k);
    await page.goto(base + '/?lang=zh');
    const count = await page.locator('#grid article').count();
    assert.equal(count, parseInt(await page.textContent('#countLine'), 10));
    assert.equal(
      count,
      await page.evaluate(
        () =>
          Array.from(document.querySelectorAll('script[type="application/ld+json"]'), (s) =>
            JSON.parse(s.textContent),
          ).find((o) => o.itemListElement).itemListElement.length,
      ),
    );
    for (const name of ['raiden', 'snake', 'flappy-bird', 'talking-cat']) {
      assert.equal(await page.locator('#grid a[href*="/' + name + '/"]').count(), 1);
    }
    console.log('Catalog', count);
    await open('snake');
    assert(await page.evaluate(() => !!document.querySelector('#game').getContext('webgl2')));
    await click('[data-m="wrap"]');
    await click('#btn-start');
    await key('ArrowRight');
    await page.waitForFunction(() => document.getElementById('score').textContent === '10');
    assert.equal(await page.textContent('#length'), '5');
    await key('e');
    await page.waitForFunction(() => document.querySelector('#jump').textContent.endsWith('s'));
    await click('#view');
    await key('p');
    await click('#btn-resume');
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    await click('#btn-quit');
    await click('[data-m="classic"]');
    await click('#btn-start');
    await key('ArrowRight');
    await page.waitForSelector('#screen-over:not(.hidden)');
    await click('#btn-retry');
    await page.waitForSelector('#ready:visible');
    console.log('Snake growth, jump, view, pause, death and retry passed');

    await open('raiden');
    await click('[data-n="2"]');
    await click('#btn-start');
    await page.waitForFunction(() => __rd.info().stageT > 1.2);
    const before = await page.evaluate(() => __rd.info().players);
    await page.keyboard.down('a');
    await page.keyboard.down('ArrowRight');
    await page.waitForTimeout(180);
    await page.keyboard.up('a');
    await page.keyboard.up('ArrowRight');
    await key('Enter');
    await key('p');
    const after = await page.evaluate(() => __rd.info().players);
    assert(after[0].x < before[0].x && after[1].x > before[1].x);
    assert.equal(after[1].bombs, 2);
    await click('#btn-resume');
    await key('p');
    await click('#btn-restart');
    assert.equal(await page.evaluate(() => __rd.info().players[1].bombs), 3);
    console.log('Independent 2P movement, bomb, pause and restart passed');

    await page.setViewportSize({ width: 390, height: 844 });
    await open('talking-cat');
    await click('#btn-start');
    await click('[data-act="ball"]');
    await page.waitForSelector('#rally:visible');
    await page.evaluate(() => {
      const { ball, camera, renderer } = __cat;
      const pos = ball.position.clone().project(camera);
      const el = renderer.domElement,
        r = el.getBoundingClientRect();
      el.dispatchEvent(
        new PointerEvent('pointerdown', {
          clientX: r.x + ((1 + pos.x) * r.width) / 2,
          clientY: r.y + ((1 - pos.y) * r.height) / 2,
        }),
      );
    });
    await page.waitForFunction(() => document.querySelector('#rally').textContent.includes('● 1'));
    await click('[data-act="ball"]');
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('cat-save')).ballBest), 1);
    await click('[data-act="sleep"]');
    await click('[data-act="sleep"]');
    await click('[data-act="fish"]');
    await page.waitForFunction(() => __cat.C.mode === 'idle');
    assert(await page.evaluate(() => __cat.D.hunger > 80));
    await click('[data-act="color"]');
    assert.equal(await page.evaluate(() => __cat.D.fur), 1);
    console.log('Mobile rally scoring, persistence, sleep, feeding and fur passed');

    await open('flappy-bird');
    await click('[data-lv="easy"]');
    await click('#btn-start');
    await page.tap('#game');
    await click('#pause');
    assert.equal(await page.textContent('#pause'), '▶');
    await click('#pause');
    await page.waitForSelector('#screen-over:not(.hidden)');
    await click('#btn-retry');
    await key('Space');
    await key('p');
    assert.equal(await page.textContent('#pause'), '▶');
    console.log('Flappy tap, pause, game over and retry passed');
    for (const [game, lang] of [
      ['snake', 'en'],
      ['flappy-bird', 'ko'],
      ['raiden', 'ja'],
      ['talking-cat', 'zh'],
    ]) {
      await open(game, lang);
      await page.waitForSelector('#btn-start');
      const clipped = await page.evaluate(() => {
        const menu = document.querySelector('#screen-menu'),
          r = menu.getBoundingClientRect();
        return Array.from(menu.querySelectorAll('button'))
          .filter((b) => {
            const q = b.getBoundingClientRect();
            return (
              q.left < r.left - 1 || q.right > r.right + 1 || q.top < r.top - 1 || q.bottom > r.bottom + 1
            );
          })
          .map((b) => b.textContent);
      });
      assert.deepEqual(clipped, [], game + ' clipped buttons: ' + clipped);
    }
    assert.deepEqual(errors, []);
    console.log('Mobile menus and localization passed');
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
