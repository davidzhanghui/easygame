/* AMG theme helper — shared by all mini-games. Zero dependencies.
 *
 * Theme resolution: localStorage "amg-theme" (system|dark|light) > system.
 * Mirrors the landing page logic, so a theme picked on the landing page
 * applies to every game automatically. Must be loaded in <head> (sync)
 * so <html data-theme> is set before first paint.
 *
 * Also mounts a ☀️/🌙 toggle into .brand-btns (or .top-links) on
 * DOMContentLoaded — i18n.js's 🏠 home link stays leftmost.
 */
(function () {
  'use strict';
  var KEY = 'amg-theme';
  var mq = (window.matchMedia) ? matchMedia('(prefers-color-scheme: light)') : null;

  function setting() {
    try { return localStorage.getItem(KEY) || 'system'; } catch (e) { return 'system'; }
  }
  function effective() {
    var s = setting();
    return s === 'system' ? (mq && mq.matches ? 'light' : 'dark') : s;
  }
  function apply() {
    try { document.documentElement.dataset.theme = effective(); } catch (e) {}
  }
  function syncBtn() {
    var b = document.getElementById('amg-theme-btn');
    if (!b) return;
    var dark = effective() === 'dark';
    b.textContent = dark ? '☀️' : '🌙';
    var lang = (window.AMG && AMG.lang) || 'zh';
    b.title = dark
      ? (lang === 'zh' ? '切换到白天' : 'Switch to light')
      : (lang === 'zh' ? '切换到夜间' : 'Switch to dark');
  }
  apply();

  if (mq && mq.addEventListener) {
    mq.addEventListener('change', function () { if (setting() === 'system') { apply(); syncBtn(); } });
  }

  function mount() {
    var host = document.querySelector('.brand-btns') || document.querySelector('.top-links');
    // 页面自带主题按钮（#btn-theme）时不重复挂载
    if (!host || document.getElementById('amg-theme-btn') || document.getElementById('btn-theme')) return;
    var b = document.createElement('button');
    b.id = 'amg-theme-btn';
    b.className = host.classList.contains('brand-btns') ? 'icon-btn' : 'ghost-btn';
    b.style.minWidth = '0';
    b.type = 'button';
    b.addEventListener('click', function () {
      var next = effective() === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(KEY, next); } catch (e) {}
      apply(); syncBtn();
    });
    // 插在第二位：🏠(i18n.js 稍后插到最前) | 语言 | 🌙 | 🔊
    host.insertBefore(b, host.children[1] || null);
    syncBtn();
  }

  window.AMG_THEME = { apply: apply, effective: effective };

  // ---- a11y：给纯符号按钮补 aria-label，画布标 role=img ----
  var SYM = {
    '▲': { zh: '上', en: 'Up', ja: '上', ko: '위' },
    '▼': { zh: '下', en: 'Down', ja: '下', ko: '아래' },
    '◀': { zh: '左', en: 'Left', ja: '左', ko: '왼쪽' },
    '▶': { zh: '右', en: 'Right', ja: '右', ko: '오른쪽' },
    '⏸': { zh: '暂停', en: 'Pause', ja: '一時停止', ko: '일시정지' },
    '🔊': { zh: '声音', en: 'Sound', ja: 'サウンド', ko: '소리' },
    '🔇': { zh: '声音', en: 'Sound', ja: 'サウンド', ko: '소리' },
    '☀️': { zh: '主题', en: 'Theme', ja: 'テーマ', ko: '테마' },
    '🌙': { zh: '主题', en: 'Theme', ja: 'テーマ', ko: '테마' }
  };
  function a11y() {
    var lang = (window.AMG && AMG.lang) || 'zh';
    var btns = document.querySelectorAll('button:not([aria-label])');
    for (var i = 0; i < btns.length; i++) {
      var b = btns[i], txt = (b.textContent || '').trim();
      if (b.title) b.setAttribute('aria-label', b.title);
      else if (SYM[txt]) b.setAttribute('aria-label', SYM[txt][lang] || SYM[txt].en);
    }
    var pads = document.querySelectorAll('.touch-pad:not([role])');
    for (var j = 0; j < pads.length; j++) pads[j].setAttribute('role', 'group');
    var cvs = document.querySelectorAll('canvas:not([role])');
    for (var k = 0; k < cvs.length; k++) {
      cvs[k].setAttribute('role', 'img');
      if (document.title) cvs[k].setAttribute('aria-label', document.title);
    }
  }

  // 全局兜底：未捕获异常只记录，不打断页面其余部分
  window.addEventListener('unhandledrejection', function (e) {
    try { console.warn('[amg] unhandled rejection:', e.reason); } catch (_) {}
  });

  // ---- 方案 A：统一影院主舞台壳层增强（仅作用于包含 .cabinet 的游戏详情页） ----
  var FS_LBL = { zh: ['全屏', '退出全屏'], en: ['Fullscreen', 'Exit'], ja: ['全画面', '終了'], ko: ['전체 화면', '나가기'] };
  var MUTE_LBL = { zh: '静音', en: 'Sound', ja: 'サウンド', ko: '소리' };
  function setupStageShell() {
    var cabinet = document.querySelector('main.page .cabinet');
    if (!cabinet || cabinet.querySelector(':scope > .stage-shell')) return;
    var main = cabinet.querySelector(':scope > .col') || cabinet.querySelector(':scope > .game-frame');
    if (!main) return;
    var frame = main.classList.contains('game-frame') ? main : main.querySelector('.game-frame');
    if (!frame) return;

    var shell = document.createElement('div');
    shell.className = 'stage-shell';
    var viewport = document.createElement('div');
    viewport.className = 'stage-viewport';
    var extra = document.createElement('div');
    extra.className = 'stage-extra';
    var bar = document.createElement('div');
    bar.className = 'stage-bar';

    cabinet.insertBefore(shell, main);
    viewport.appendChild(main);
    shell.appendChild(viewport);

    // 将外置工具条（如象棋/五子棋/斗地主 .toolbar）移至舞台下方保持整洁
    if (main !== frame) {
      var tb = main.querySelector(':scope > .toolbar');
      if (tb) extra.appendChild(tb);
      var tp = main.querySelector(':scope > .touch-pad');
      if (tp) extra.appendChild(tp);
    }
    shell.appendChild(extra);

    // 区分自适应模式：DOM 复合面板（2048/宝石/扫雷）保留自身宽高上限，其余按 aspect-ratio 居中贴合
    var path = (location.pathname || '');
    var isAuto = /\/(game-2048|match3|minesweeper)\//.test(path);
    var isWide = /\/(kart-racer|mengmeng-rpg|spongebob-vs-zombies|super-mario-bros|dou-dizhu)\//.test(path);
    if (isAuto) frame.classList.add('stage-fit-auto');
    else if (isWide) frame.classList.add('stage-fit-wide');
    else if (getComputedStyle(frame).aspectRatio && getComputedStyle(frame).aspectRatio !== 'auto') {
      frame.classList.add('stage-fit-ar');
    } else {
      frame.classList.add('stage-fit-auto');
    }

    // 底部统一机台操作栏（桌面端）
    var lang = (window.AMG && AMG.lang) || 'zh';
    var hints = document.createElement('div');
    hints.className = 'bar-hints';
    var menuHint = frame.querySelector('#screen-menu .hint') || frame.querySelector('.screen:not(.hidden) .hint');
    var nameEl = document.querySelector('.brand h1 span[data-i18n="name"]');
    if (menuHint && (menuHint.textContent || '').trim()) {
      hints.innerHTML = menuHint.innerHTML;
    } else if (nameEl) {
      hints.textContent = nameEl.textContent || document.title;
    } else {
      hints.textContent = document.title;
    }

    var actions = document.createElement('div');
    actions.className = 'bar-actions';

    var muteBtn = document.getElementById('btn-mute');
    if (muteBtn) {
      var barMute = document.createElement('button');
      barMute.type = 'button';
      barMute.className = 'bar-btn';
      barMute.textContent = (muteBtn.textContent || '🔊').trim() + ' ' + (MUTE_LBL[lang] || MUTE_LBL.en);
      barMute.addEventListener('click', function () { muteBtn.click(); });
      var syncMute = function () {
        var l = (window.AMG && AMG.lang) || 'zh';
        barMute.textContent = (muteBtn.textContent || '🔊').trim() + ' ' + (MUTE_LBL[l] || MUTE_LBL.en);
      };
      try { new MutationObserver(syncMute).observe(muteBtn, { childList: true, characterData: true, subtree: true }); } catch (e) {}
      actions.appendChild(barMute);
    }

    var fsBtn = document.createElement('button');
    fsBtn.type = 'button';
    fsBtn.className = 'bar-btn fs-btn';
    function syncFs() {
      var l = (window.AMG && AMG.lang) || 'zh';
      var pair = FS_LBL[l] || FS_LBL.en;
      var active = !!(document.fullscreenElement || document.webkitFullscreenElement);
      fsBtn.textContent = (active ? '✕ ' : '⛶ ') + (active ? pair[1] : pair[0]);
      fsBtn.setAttribute('aria-label', active ? pair[1] : pair[0]);
    }
    fsBtn.addEventListener('click', function () {
      var active = document.fullscreenElement || document.webkitFullscreenElement;
      if (active) {
        (document.exitFullscreen || document.webkitExitFullscreen || function () {}).call(document);
      } else {
        var target = shell;
        if (target.requestFullscreen) target.requestFullscreen().catch(function () {});
        else if (target.webkitRequestFullscreen) target.webkitRequestFullscreen();
      }
    });
    document.addEventListener('fullscreenchange', syncFs);
    document.addEventListener('webkitfullscreenchange', syncFs);
    syncFs();
    actions.appendChild(fsBtn);

    bar.appendChild(hints);
    bar.appendChild(actions);
    shell.appendChild(bar);

    // 供语言切换时同步
    var origRefresh = window.__refreshLang;
    if (typeof origRefresh === 'function' && !origRefresh._amgStage) {
      var wrapped = function () {
        origRefresh();
        syncFs();
        if (muteBtn) {
          var l = (window.AMG && AMG.lang) || 'zh';
          var bm = actions.querySelector('.bar-btn:not(.fs-btn)');
          if (bm) bm.textContent = (muteBtn.textContent || '🔊').trim() + ' ' + (MUTE_LBL[l] || MUTE_LBL.en);
        }
        if (menuHint && (menuHint.textContent || '').trim()) hints.innerHTML = menuHint.innerHTML;
      };
      wrapped._amgStage = true;
      window.__refreshLang = wrapped;
    }
  }

  function ready() { mount(); setupStageShell(); a11y(); window.addEventListener('load', a11y); }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', ready);
  } else {
    ready();
  }
})();
