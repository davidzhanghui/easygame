// Run against the static game server. Playwright is only used by this test.
// NODE_PATH="$(npm root -g)" node scripts/test-sky-talon.cjs
// Set HEADED=1 for a visible browser. Screenshots go to a fresh temporary directory.
const { chromium } = require('playwright');
const { mkdtempSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
const assert = require('node:assert/strict');
const url = process.env.GAME_URL || 'http://127.0.0.1:8000/games/sky-talon/?lang=zh';
const output = mkdtempSync(join(tmpdir(), 'sky-talon-'));
async function play() {
  const browser = await chromium.launch({
    headless: !process.env.HEADED,
    args: ['--enable-unsafe-swiftshader'],
  });
  try {
    const context = await browser.newContext({ viewport: { width: 1120, height: 680 } });
    const p = await context.newPage();
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    p.on('response', (res) => {
      if (res.status() >= 400) errors.push(res.url());
    });
    const wait = (t) => p.waitForTimeout(t);
    const shot = async (n) => p.screenshot({ path: join(output, n + '.jpg'), quality: 90 });
    console.log(output);
    await p.goto(url);
    await shot('hangar');
    // Chrome's test runner may keep all tabs visible. Exercise focus loss explicitly.
    await p.click('#start');
    await wait(1000);
    await p.evaluate(() => window.dispatchEvent(new Event('blur')));
    await p.waitForSelector('#do-resume', { timeout: 3000 });
    console.log('Blur pause passed');
    await p.click('#do-menu');
    // Observe only the sight brackets and text the game paints on its canvas.
    await p.evaluate(() => {
      const c = document.querySelector('#hud').getContext('2d');
      const wrap = (name, read) => {
        const fn = c[name];
        c[name] = function (...args) {
          read(...args);
          return fn.apply(this, args);
        };
      };
      let a, b, pt;
      window.display = { targets: [], items: [], labels: [], n: 0 };
      wrap('clearRect', () => {
        display.targets = [];
        display.labels = [];
        display.items = [];
        display.n++;
      });
      wrap('moveTo', (x, y) => {
        a = x;
        b = y;
      });
      wrap('lineTo', (x, y) => {
        pt = [x, y];
      });
      wrap('stroke', () => {
        if (
          ['#ff4356', '#ffe653'].includes(c.strokeStyle) &&
          c.lineWidth === 2.5 &&
          pt[1] === b &&
          pt[0] > a &&
          a > 0
        ) {
          const r = (pt[0] - a) / 0.36;
          if (r >= 15 && r < 200) display.targets.push({ x: a + r, y: b + r * 0.68, r });
        }
      });
      wrap('arc', (x, y, r) => {
        if (Math.abs(r - 21.76) < 0.01) display.items.push({ x, y });
      });
      wrap('fillText', (s) => display.labels.push(s));
    });
    await p.click('#selectStage');
    assert.equal(await p.locator('.stage:disabled').count(), 5);
    await p.click('.stage');
    let last = { x: 560, y: 340 };
    for (let k = 1; k <= 6; k++) {
      const tiers = new Set();
      let side = '';
      let start = Date.now(),
        lastReport = 0,
        fired = 0,
        rolled = 0,
        flag = 0,
        shotCount = 0;
      await p.mouse.move(560, 340);
      await p.mouse.down();
      while (Date.now() - start < 150000) {
        const { targets, labels, items, n, done } = await p.evaluate(() => ({
          ...display,
          done: document.querySelector('#panel').open,
        }));
        if (done) break;
        for (const label of labels) if (label.startsWith('LV.')) tiers.add(label.slice(0, 4));

        const now = Date.now(),
          sec = (now - start) / 1000,
          top = labels.join(' ');
        if (now - lastReport > 3000) {
          console.log(k, Math.floor(sec), n, top);
          lastReport = now;
        }
        let list = targets.filter((a, i) => i % 2 === 0);
        let target =
          items[0] ||
          list.sort(
            (a, b) => Math.hypot(a.x - last.x, a.y - last.y) - Math.hypot(b.x - last.x, b.y - last.y),
          )[0];
        if (target) {
          last = target;
          await p.mouse.move(Math.max(30, Math.min(1090, last.x)), Math.max(85, Math.min(620, last.y)));
          if (now - fired > 900 && top.includes('[E]') && (list.length >= 3 || target.r > 80)) {
            await p.keyboard.press('e');
            fired = now;
          }
        }
        if (/堡垒|猎手|之眼|女王|巨兽|主宰/.test(top)) {
          const key = Math.floor(sec * 1.3) % 2 ? 'a' : 'd';
          if (side !== key) {
            if (side) await p.keyboard.up(side);
            await p.keyboard.down(key);
            side = key;
          }
        }
        if (top.includes('躲避') && !flag) flag = now;
        if ((!flag || now - flag > 870) && now - rolled > 1550 && top.includes('[Space]') && sec > 3) {
          await p.keyboard.press('Space');
          rolled = now;
        }
        if (!top.includes('躲避')) flag = 0;
        if (
          (shotCount === 0 && sec > 4) ||
          (shotCount === 1 && sec > 12) ||
          (shotCount === 2 && /堡垒|猎手|之眼|女王|巨兽|主宰/.test(top) && target?.r > 105) ||
          (shotCount === 3 && flag)
        ) {
          await shot('run' + k + '-' + shotCount);
          shotCount++;
        }
        await wait(50);
      }
      if (side) await p.keyboard.up(side);
      await p.mouse.up();
      await shot('end' + k);
      console.log(k, await p.locator('#inside').innerText({ timeout: 1000 }));
      assert.equal(await p.locator('#heading').innerText(), k === 6 ? '全境制霸' : '任务完成');
      assert.deepEqual([...tiers], ['LV.1', 'LV.2', 'LV.3', 'LV.4', 'LV.5']);
      if (k !== 6) await p.click('#do-next');
    }
    await p.click('#do-menu');
    await p.reload();
    await p.click('#selectStage');
    assert.equal(await p.locator('.stage:disabled').count(), 0);
    await shot('levels');
    console.log('PASS', await p.locator('#inside').innerText());
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
play().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
