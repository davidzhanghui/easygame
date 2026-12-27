// Start the local preview, then run NODE_PATH="$(npm root -g)" node scripts/test-lobby.cjs
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const base = process.env.BASE_URL || 'http://127.0.0.1:8000';

async function test() {
  const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  try {
    const errors = [];
    const p = await browser.newPage({hasTouch:true});
    p.on('pageerror', e => errors.push(e.message));
    p.on('response', r => { if (r.status() >= 400) errors.push(r.url()); });
    p.setDefaultTimeout(15000);
    await p.goto(base + '/?lang=zh');
    const tiles = p.locator('#grid article');
    assert.equal(await tiles.count(), 24);
    const catalog = await p.evaluate(async () => {
      const covers = [...document.querySelectorAll('#grid .art')];
      await Promise.all(covers.map(img => img.decode()));
      return covers.map(img => ({
        id: img.closest('article').dataset.id,
        path: img.getAttribute('src'),
        width: img.naturalWidth
      }));
    });
    assert.equal(new Set(catalog.map(game => game.id)).size, 24);
    for (const game of catalog) {
      assert(game.path.startsWith('games/' + game.id + '/') && game.path.endsWith('.webp'));
      assert(game.width > 256, game.id);
    }
    await p.evaluate(() => {
      for (const list of ['favorites','recent']) {
        localStorage.setItem('easygame.lobby.' + list, JSON.stringify(['retired-game']));
      }
    });
    await p.reload();
    assert.equal(await p.getAttribute('#hotLink','data-launch'), 'raiden');
    assert.equal(await p.locator('video').count(), 1);
    for (const lang of ['en','ko','ja','zh']) {
      await p.selectOption('#langBtn',lang);
      for (const width of [320,375,390,560,561,760,761,930,931,960,1081,1280]) {
        await p.setViewportSize({width, height:800});
        const fits = await p.evaluate(async () => {
          await document.fonts.ready;
          const bounds = s => document.querySelector(s).getBoundingClientRect();
          return document.documentElement.scrollWidth <= innerWidth &&
            bounds('.lives').top > bounds('.hero').top &&
            bounds('.actions').bottom < bounds('.hero').bottom &&
            bounds('.search svg').width > 14 && bounds('#shelves').right <= innerWidth;
        });
        assert(fits, lang + ' overflow at ' + width);
      }
    }
    await p.click('[data-theme-set=dark]');
    await p.click('[data-shelf=favorites]');
    await p.click('#reset');
    await p.click('[data-cat=puzzle]');
    await p.keyboard.press('/');
    await p.keyboard.type('tetris');
    assert.equal(await tiles.count(), 1);
    await p.click('.save');
    await p.click('.infoBtn');
    assert.equal(await p.textContent('#gameName'), '俄罗斯方块');
    await p.keyboard.press('Escape');
    assert(await p.locator('.infoBtn').evaluate(el => el === document.activeElement));
    await p.focus('#q');
    await p.keyboard.press('Enter');
    await p.waitForURL(/\/games\/tetris\/(index\.html)?\?lang=zh$/);
    await p.goBack();
    assert.equal(await p.inputValue('#q'), 'tetris');
    assert.equal(await p.getAttribute('[data-cat=puzzle]','aria-pressed'), 'true');
    assert.equal(await p.getAttribute('html','data-theme'), 'dark');
    assert.equal(await tiles.count(), 1);
    await p.fill('#q','__unmatched__');
    await p.click('#reset');
    assert.equal(await tiles.count(), 24);
    await p.setViewportSize({width:375,height:800});
    await p.tap('[data-shelf=favorites]');
    assert.equal(await tiles.count(),1);
    await p.tap('.save');
    assert.equal(await tiles.count(),0);
    await p.tap('[data-shelf=recent]');
    assert.equal(await tiles.first().getAttribute('data-id'), 'tetris');
    await p.selectOption('#langBtn','ja');
    await p.tap('#random');
    await p.waitForURL(/\/games\/[^/]+\/(index\.html)?\?lang=ja$/);
    assert(!p.url().includes('tetris/'));
    await p.goBack();
    assert.equal(await tiles.count(),2);
    for (const game of ['suika', 'fruit-ninja']) {
      await p.goto(base + '/games/' + game + '/?lang=zh');
      const state = await p.evaluate(() => {
        window.__gameApi.startGame();
        Object.defineProperty(document, 'hidden', {value:true, configurable:true});
        document.dispatchEvent(new Event('visibilitychange'));
        return window.__game.state;
      });
      assert.equal(state, 'pause', game);
    }
    await p.addInitScript(() => { window.__TAURI_INTERNALS__ = {}; });
    await p.goto(base + '/?lang=en');
    assert.equal(await p.locator('.web-only:visible,video').count(),0);
    assert.equal(await tiles.count(), 24);
    assert.deepEqual(errors,[]);
    console.log('Lobby OK: 48 layouts, themes, filters, history, save/remove, dialog, keyboard, touch and desktop visibility');
  } finally { await browser.close(); }
}
test().catch(err => { console.error(err); process.exitCode=1; });
