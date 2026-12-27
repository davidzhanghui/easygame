// Start the project's static preview first, then run with NODE_PATH="$(npm root -g)".
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const url = process.env.BASE_URL || 'http://127.0.0.1:8000';
async function run() {
  const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  try {
    const p = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    p.setDefaultTimeout(6000);
    const click = (sel) => p.click(sel);
    const data = () => p.evaluate(() => JSON.parse(localStorage.getItem('sky-farm:island-v2')));
    await p.goto(url + '/games/sky-farm/?lang=zh');
    // The initial three carrots are on the upper left of the first row.
    await p.mouse.move(611, 354);
    await p.mouse.down();
    await p.mouse.move(660, 381, { steps: 12 });
    await p.mouse.up();
    assert.equal((await data()).bag[0], 3);
    await click('#order');
    await click('#panel section button');
    assert.equal((await data()).order, 1);
    await click('#markers button:first-child');
    assert.equal((await data()).bag[5], 2);
    await p.mouse.click(611, 354);
    await p.mouse.click(611, 354);
    assert.equal((await data()).plots[0].wet, true);
    await click('#clock');
    await p.getByRole('button', { name: '→', exact: true }).nth(2).click();
    assert.equal((await data()).wx, 2);
    await click('#build');
    await p.locator('#panel section button').first().click();
    await click('#close');
    await p.reload();
    assert.equal((await data()).hens, 3);
    await click('#focus');
    await click('#right');
    await click('#resetCam');
    await p.goto(url + '/favicon.svg');
    await p.evaluate(() => {
      localStorage.removeItem('sky-farm:island-v2');
      localStorage.setItem(
        'sky-farm:save',
        JSON.stringify({
          v: 1,
          coins: 2000,
          xp: 501,
          chickens: 5,
          eggs: [{}],
          zones: { A: true, B: true },
          sprinkler: true,
          plots: Array.from({ length: 53 }, () => ({ crop: 'wheat', stage: 3 })),
        }),
      );
    });
    await p.goto(url + '/games/sky-farm/?lang=zh');
    const farm = await data();
    assert.equal(farm.plots.filter((c) => c.seed === 1).length, 53);
    assert.equal(farm.rows, 8);
    assert(farm.spray);
    assert.equal(farm.hens, 5);
    assert.equal(farm.coins, 2000);
    await click('#build');
    await p.locator('#panel section button').nth(2).click();
    await click('#close');
    await click('#markers button:first-child');
    await p.mouse.click(611, 354);
    await p.mouse.click(636, 367);
    await click('#mill');
    await p.locator('#panel section button').first().click();
    await click('#close');
    assert.equal((await data()).bag[6], 1);
    await click('#market');
    await p.locator('#panel section').filter({ hasText: '奶香面包' }).locator('button').click();
    assert.equal((await data()).bag[6], 0);
    assert.equal((await data()).coins, 1882);
    assert(await p.evaluate(() => JSON.parse(localStorage.getItem('sky-farm:save')).coins === 2000));
    console.log('Farm harvest, delivery, watering, rain, upgrades, legacy import, crafting and sales passed');
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
