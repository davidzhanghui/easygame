/* 海绵宝宝大战僵尸 · 比奇堡保卫战 — Canvas 2D 程序化美术渲染（离屏精灵缓存优化版） */
(function () {
  'use strict';

  var SCENES = {
    krusty:     { sky1: '#15a8d6', sky2: '#4cd3ea', sand1: '#f0d88c', sand2: '#e4c772', ray: 'rgba(255,255,220,0.14)', flower: 'rgba(255,255,255,0.22)', fog: null },
    jelly:      { sky1: '#4c79d6', sky2: '#89b7f5', sand1: '#e4d3a4', sand2: '#d7c18a', ray: 'rgba(230,210,255,0.14)', flower: 'rgba(255,190,245,0.24)', fog: null },
    sunset:     { sky1: '#c86048', sky2: '#f2a950', sand1: '#e6bd7c', sand2: '#d8ab65', ray: 'rgba(255,220,140,0.16)', flower: 'rgba(255,235,190,0.20)', fog: null },
    abyss:      { sky1: '#0c1c3d', sky2: '#1a3668', sand1: '#3a546d', sand2: '#2e455c', ray: 'rgba(110,220,255,0.08)', flower: 'rgba(120,230,255,0.13)', fog: 'rgba(6,16,38,0.25)' },
    dutchman:   { sky1: '#0f382e', sky2: '#246b53', sand1: '#547864', sand2: '#446552', ray: 'rgba(140,255,190,0.12)', flower: 'rgba(160,255,200,0.16)', fog: 'rgba(18,65,48,0.22)' },
    lagoon:     { sky1: '#1fb5c9', sky2: '#7fe3e0', sand1: '#f6e2a6', sand2: '#ecd18a', ray: 'rgba(255,255,230,0.16)', flower: 'rgba(255,255,255,0.26)', fog: null },
    kelp:       { sky1: '#11665a', sky2: '#3fa38a', sand1: '#c9c08a', sand2: '#b5ab74', ray: 'rgba(200,255,200,0.12)', flower: 'rgba(190,255,210,0.18)', fog: 'rgba(10,60,40,0.12)' },
    glove:      { sky1: '#c2569b', sky2: '#f29ac8', sand1: '#f5dcc0', sand2: '#e9c7a6', ray: 'rgba(255,230,250,0.16)', flower: 'rgba(255,255,255,0.24)', fog: null },
    chumbucket: { sky1: '#283845', sky2: '#4f6878', sand1: '#8f9aa0', sand2: '#7c878d', ray: 'rgba(255,120,120,0.08)', flower: 'rgba(200,220,230,0.12)', fog: 'rgba(30,20,20,0.18)' },
    trench:     { sky1: '#060d24', sky2: '#122a52', sand1: '#2c3d57', sand2: '#23324a', ray: 'rgba(120,180,255,0.07)', flower: 'rgba(140,200,255,0.10)', fog: 'rgba(2,6,20,0.32)' },
    volcano:    { sky1: '#4a1a1a', sky2: '#8a3a22', sand1: '#6b4a3a', sand2: '#5a3d30', ray: 'rgba(255,140,60,0.12)', flower: 'rgba(255,180,120,0.14)', fog: 'rgba(60,10,0,0.18)' },
    finale:     { sky1: '#3a0f3f', sky2: '#7a2a6e', sand1: '#8a6a8a', sand2: '#755a77', ray: 'rgba(255,90,90,0.12)', flower: 'rgba(255,170,220,0.16)', fog: 'rgba(40,0,30,0.20)' }
  };

  var TWO_PI = Math.PI * 2;
  var SPRITE_DPR = Math.max(1.5, Math.min(window.devicePixelRatio || 1, 2));

  function makeCanvas(w, h) {
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  }

  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // ---------------- Scene Static Layer Cache ----------------
  var sceneCache = {
    key: '',
    sky: null,
    floor: null,
    floorTop: 80,
    skyH: 140
  };
  var flowerCache = {};

  function getFlowerSprite(color) {
    if (flowerCache[color]) return flowerCache[color];
    var r = 34;
    var size = 80;
    var c = makeCanvas(size * SPRITE_DPR, size * SPRITE_DPR);
    var cx = c.getContext('2d');
    cx.scale(SPRITE_DPR, SPRITE_DPR);
    cx.translate(size / 2, size / 2);
    cx.fillStyle = color;
    cx.beginPath();
    for (var i = 0; i < 5; i++) {
      var a = (i * TWO_PI) / 5;
      var px = Math.cos(a) * r * 0.55;
      var py = Math.sin(a) * r * 0.55;
      var pr = r * 0.42;
      cx.moveTo(px + pr, py);
      cx.arc(px, py, pr, 0, TWO_PI);
    }
    cx.fill();
    var entry = { canvas: c, size: size, baseR: r };
    flowerCache[color] = entry;
    return entry;
  }

  function drawReef(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y + 10);
    // Coral rock obstacle
    ctx.fillStyle = '#3b4a5e';
    ctx.beginPath();
    ctx.ellipse(0, 6, 30, 18, 0, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = '#536782';
    ctx.beginPath();
    ctx.ellipse(-8, -4, 18, 16, -0.2, 0, TWO_PI);
    ctx.ellipse(10, -2, 16, 14, 0.2, 0, TWO_PI);
    ctx.fill();
    // Barnacles
    ctx.fillStyle = '#a89ac4';
    ctx.beginPath();
    ctx.arc(-12, -8, 6, 0, TWO_PI);
    ctx.moveTo(15, -10);
    ctx.arc(10, -10, 5, 0, TWO_PI);
    ctx.moveTo(6.5, 2);
    ctx.arc(2, 2, 4.5, 0, TWO_PI);
    ctx.fill();
    ctx.restore();
  }

  function ensureSceneCache(W, H, grid, sceneKey, reefs) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var reefSig = '';
    if (reefs && reefs.length) {
      for (var i = 0; i < reefs.length; i++) {
        reefSig += reefs[i].row + ':' + reefs[i].col + ',';
      }
    }
    var key = sceneKey + '|' + W + 'x' + H + '|' + grid.x + ',' + grid.y + ',' + grid.cw + ',' + grid.ch + ',' + grid.rows + ',' + grid.cols + '|' + reefSig + '|' + dpr;
    if (sceneCache.key === key && sceneCache.sky && sceneCache.floor) return;

    var sc = SCENES[sceneKey] || SCENES.krusty;
    var floorTop = Math.max(0, grid.y - 48);
    var skyH = Math.min(H, grid.y + 18);

    // 1. Sky backdrop cache (top strip behind hills/clouds)
    var sky = makeCanvas(W * dpr, skyH * dpr);
    var sctx = sky.getContext('2d', { alpha: false });
    sctx.scale(dpr, dpr);
    var g = sctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, sc.sky1);
    g.addColorStop(0.32, sc.sky2);
    g.addColorStop(1, sc.sky1);
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, W, skyH);
    if (sc.fog) {
      sctx.fillStyle = sc.fog;
      sctx.fillRect(0, 0, W, skyH);
    }

    // 2. Floor + hills + Pineapple House + checkerboard + static reefs cache
    var floorH = H - floorTop;
    var floor = makeCanvas(W * dpr, floorH * dpr);
    var fctx = floor.getContext('2d');
    fctx.scale(dpr, dpr);
    fctx.translate(0, -floorTop);

    // Distant reef hills
    fctx.fillStyle = (sceneKey === 'abyss' || sceneKey === 'trench') ? 'rgba(10,25,52,0.55)' :
                     (sceneKey === 'dutchman' || sceneKey === 'kelp') ? 'rgba(14,50,40,0.55)' : 'rgba(20,90,115,0.22)';
    fctx.beginPath();
    fctx.moveTo(0, grid.y + 8);
    fctx.quadraticCurveTo(180, grid.y - 46, 360, grid.y + 4);
    fctx.quadraticCurveTo(600, grid.y - 54, 820, grid.y + 2);
    fctx.quadraticCurveTo(980, grid.y - 36, W, grid.y + 8);
    fctx.lineTo(W, H);
    fctx.lineTo(0, H);
    fctx.closePath();
    fctx.fill();

    // Left home-zone sandbank
    fctx.fillStyle = sc.sand2;
    fctx.fillRect(0, grid.y - 12, W, H - grid.y + 12);

    // Pineapple House accent on far left
    fctx.save();
    var px = 42, py = grid.y + 115;
    fctx.fillStyle = '#38a14c';
    for (var lf = -2; lf <= 2; lf++) {
      fctx.beginPath();
      fctx.ellipse(px + lf * 10, py - 68, 9, 26, lf * 0.28, 0, TWO_PI);
      fctx.fill();
    }
    fctx.fillStyle = '#f29f29';
    fctx.beginPath();
    fctx.ellipse(px, py, 44, 62, 0, 0, TWO_PI);
    fctx.fill();
    fctx.strokeStyle = 'rgba(166,85,12,0.45)';
    fctx.lineWidth = 2;
    fctx.beginPath();
    for (var d = -2; d <= 2; d++) {
      fctx.moveTo(px - 36, py + d * 20 - 15);
      fctx.lineTo(px + 36, py + d * 20 + 25);
    }
    fctx.stroke();
    fctx.fillStyle = '#6ec6e6';
    fctx.strokeStyle = '#536f85';
    fctx.lineWidth = 4;
    fctx.beginPath();
    fctx.arc(px + 12, py - 10, 12, 0, TWO_PI);
    fctx.fill();
    fctx.stroke();
    fctx.restore();

    // Seafloor checkerboard grid (batched sand ripples & lane dividers)
    for (var r = 0; r < grid.rows; r++) {
      for (var c = 0; c < grid.cols; c++) {
        var tx = grid.x + c * grid.cw;
        var ty = grid.y + r * grid.ch;
        fctx.fillStyle = (r + c) % 2 === 0 ? sc.sand1 : sc.sand2;
        fctx.fillRect(tx, ty, grid.cw, grid.ch);
      }
    }

    // Batched sand ripple dots
    fctx.fillStyle = 'rgba(255,255,255,0.10)';
    fctx.beginPath();
    for (var r2 = 0; r2 < grid.rows; r2++) {
      for (var c2 = 0; c2 < grid.cols; c2++) {
        var tx2 = grid.x + c2 * grid.cw;
        var ty2 = grid.y + r2 * grid.ch;
        fctx.moveTo(tx2 + 20.2, ty2 + 20);
        fctx.arc(tx2 + 18, ty2 + 20, 2.2, 0, TWO_PI);
        fctx.moveTo(tx2 + grid.cw - 20.2, ty2 + grid.ch - 18);
        fctx.arc(tx2 + grid.cw - 22, ty2 + grid.ch - 18, 1.8, 0, TWO_PI);
      }
    }
    fctx.fill();

    // Batched lane dividers
    fctx.strokeStyle = 'rgba(255,255,255,0.12)';
    fctx.lineWidth = 1;
    fctx.beginPath();
    for (var r3 = 0; r3 < grid.rows; r3++) {
      var ly = grid.y + r3 * grid.ch;
      fctx.moveTo(grid.x, ly);
      fctx.lineTo(grid.x + grid.cols * grid.cw, ly);
    }
    fctx.stroke();

    // Grid outer border
    fctx.strokeStyle = 'rgba(255,255,255,0.22)';
    fctx.lineWidth = 2;
    fctx.strokeRect(grid.x, grid.y, grid.cols * grid.cw, grid.rows * grid.ch);

    // Reef obstacles
    if (reefs && reefs.length) {
      for (var ri = 0; ri < reefs.length; ri++) {
        var rf = reefs[ri];
        var rx = grid.x + rf.col * grid.cw + grid.cw / 2;
        var ry = grid.y + rf.row * grid.ch + grid.ch / 2;
        drawReef(fctx, rx, ry);
      }
    }

    // Bake optional night/haunted fog tint onto non-transparent floor area to avoid full-screen overdraw per frame
    if (sc.fog) {
      fctx.save();
      fctx.globalCompositeOperation = 'source-atop';
      fctx.fillStyle = sc.fog;
      fctx.fillRect(0, floorTop, W, floorH);
      fctx.restore();
    }

    sceneCache.key = key;
    sceneCache.sky = sky;
    sceneCache.floor = floor;
    sceneCache.floorTop = floorTop;
    sceneCache.skyH = skyH;
  }

  function drawScene(ctx, W, H, grid, sceneKey, t, reefs) {
    var sc = SCENES[sceneKey] || SCENES.krusty;
    ensureSceneCache(W, H, grid, sceneKey, reefs);

    // 1. Cached top ocean sky
    ctx.drawImage(sceneCache.sky, 0, 0, W, sceneCache.skyH);

    // 2. Shimmering sunbeams (clipped naturally by floorTop overlay, batched into 1 path)
    var rayBottom = sceneCache.skyH;
    var rayRatio = rayBottom / H;
    ctx.fillStyle = sc.ray;
    ctx.beginPath();
    for (var i = 0; i < 6; i++) {
      var bx = 90 + i * 200 + Math.sin(t * 0.5 + i) * 28;
      ctx.moveTo(bx, 0);
      ctx.lineTo(bx + 70, 0);
      ctx.lineTo(bx + 70 - 110 * rayRatio, rayBottom);
      ctx.lineTo(bx - 130 * rayRatio, rayBottom);
      ctx.closePath();
    }
    ctx.fill();

    // 3. Cached Bikini Bottom sky flower-clouds (4 drawImage calls)
    var fl = getFlowerSprite(sc.flower);
    var fs = fl.size;
    var br = fl.baseR;
    var c1s = (30 / br) * fs;
    var c2s = (24 / br) * fs;
    var c3s = (34 / br) * fs;
    var c4s = (22 / br) * fs;
    ctx.drawImage(fl.canvas, 210 + Math.sin(t * 0.15) * 14 - c1s * 0.5, 108 - c1s * 0.5, c1s, c1s);
    ctx.drawImage(fl.canvas, 520 + Math.cos(t * 0.12) * 18 - c2s * 0.5, 96 - c2s * 0.5, c2s, c2s);
    ctx.drawImage(fl.canvas, 840 + Math.sin(t * 0.18 + 2) * 16 - c3s * 0.5, 114 - c3s * 0.5, c3s, c3s);
    ctx.drawImage(fl.canvas, 1030 + Math.cos(t * 0.14 + 1) * 12 - c4s * 0.5, 92 - c4s * 0.5, c4s, c4s);

    // 4. Cached hills, sandbank, Pineapple House, checkerboard & reefs (1 drawImage!)
    ctx.drawImage(sceneCache.floor, 0, sceneCache.floorTop, W, H - sceneCache.floorTop);

    // 5. Swaying decorative kelp on far right edge (batched into 1 stroke)
    ctx.strokeStyle = sceneKey === 'abyss' ? '#1c6b63' : '#2ea86b';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    var kelpBaseX = grid.x + grid.cols * grid.cw + 22;
    for (var k = 0; k < 5; k++) {
      var kx = kelpBaseX + (k & 1) * 18;
      var ky = grid.y + k * grid.ch + grid.ch * 0.8;
      ctx.moveTo(kx, ky);
      ctx.quadraticCurveTo(kx + Math.sin(t * 2 + k) * 10, ky - 26, kx + Math.cos(t * 1.7 + k) * 8, ky - 54);
    }
    ctx.stroke();

    // 6. Ambient rising bubbles (batched into 1 fill + 1 stroke)
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (var b = 0; b < 14; b++) {
      var bx2 = (b * 91 + Math.sin(t + b) * 18) % W;
      if (bx2 < 0) bx2 += W;
      var by2 = H - ((t * (26 + (b & 3) * 9) + b * 67) % H);
      var br2 = 3 + (b & 3) * 2;
      ctx.moveTo(bx2 + br2, by2);
      ctx.arc(bx2, by2, br2, 0, TWO_PI);
    }
    ctx.fill();
    ctx.stroke();
  }

  // ---------------- Boatmobile Sprite Cache ----------------
  var boatSprite = null;
  var BOAT_W = 76, BOAT_H = 52, BOAT_AX = 36, BOAT_AY = 22;

  function getBoatSprite() {
    if (boatSprite) return boatSprite;
    var c = makeCanvas(BOAT_W * SPRITE_DPR, BOAT_H * SPRITE_DPR);
    var ctx = c.getContext('2d');
    ctx.scale(SPRITE_DPR, SPRITE_DPR);
    ctx.translate(BOAT_AX, BOAT_AY);
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 18, 30, 8, 0, 0, TWO_PI);
    ctx.fill();
    // Hull
    ctx.fillStyle = '#e54d42';
    ctx.beginPath();
    ctx.moveTo(-28, 6);
    ctx.lineTo(30, 6);
    ctx.quadraticCurveTo(36, 18, 22, 18);
    ctx.lineTo(-24, 18);
    ctx.closePath();
    ctx.fill();
    // Deck
    ctx.fillStyle = '#ffcb3d';
    rr(ctx, -24, -4, 46, 12, 4);
    ctx.fill();
    // Windshield
    ctx.fillStyle = '#9be8ff';
    ctx.beginPath();
    ctx.moveTo(4, -4);
    ctx.lineTo(14, -14);
    ctx.lineTo(18, -4);
    ctx.closePath();
    ctx.fill();
    // Wheels
    ctx.fillStyle = '#222831';
    ctx.beginPath();
    ctx.arc(-14, 16, 7, 0, TWO_PI);
    ctx.moveTo(21, 16);
    ctx.arc(14, 16, 7, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = '#cfd8dc';
    ctx.beginPath();
    ctx.arc(-14, 16, 3, 0, TWO_PI);
    ctx.moveTo(17, 16);
    ctx.arc(14, 16, 3, 0, TWO_PI);
    ctx.fill();
    boatSprite = c;
    return c;
  }

  function drawBoatmobile(ctx, x, y, active, t) {
    var dy = active ? Math.sin(t * 28) * 2 : Math.sin(t * 3) * 1;
    var bx = x;
    var by = y + dy;
    ctx.drawImage(getBoatSprite(), bx - BOAT_AX, by - BOAT_AY, BOAT_W, BOAT_H);
    if (active) {
      ctx.fillStyle = 'rgba(200,245,255,0.85)';
      ctx.beginPath();
      var b1x = bx - 34 - ((t * 40) % 12);
      var b2x = bx - 44 - ((t * 40) % 10);
      ctx.arc(b1x, by + 8, 5, 0, TWO_PI);
      ctx.moveTo(b2x + 3.5, by + 4);
      ctx.arc(b2x, by + 4, 3.5, 0, TWO_PI);
      ctx.fill();
    }
  }

  // ---------------- Defender Vector Renderer & Offscreen Sprite Cache ----------------
  var DEF_W = 108, DEF_H = 92, DEF_AX = 46, DEF_AY = 52;
  var defSpriteCache = {};

  function renderDefenderBody(ctx, id, phaseVal, hpTier, armed, blinkOn, punchAmt) {
    if (id === 'spongebob' || id === 'icesponge' || id === 'chefsponge') {
      var isIce = id === 'icesponge';
      var isChef = id === 'chefsponge';
      // Legs
      ctx.strokeStyle = isIce ? '#9be5ff' : '#ffe347';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-9, 14); ctx.lineTo(-9, 25);
      ctx.moveTo(9, 14); ctx.lineTo(9, 25);
      ctx.stroke();
      // Shoes
      ctx.fillStyle = '#1e1e24';
      ctx.beginPath();
      ctx.ellipse(-9, 26, 7, 4, 0, 0, TWO_PI);
      ctx.ellipse(9, 26, 7, 4, 0, 0, TWO_PI);
      ctx.fill();

      // Main yellow square body
      ctx.fillStyle = isIce ? '#7ce0ff' : '#ffea42';
      ctx.strokeStyle = isIce ? '#2b8db5' : '#c99712';
      ctx.lineWidth = 2.4;
      rr(ctx, -22, -26, 44, 42, 7);
      ctx.fill();
      ctx.stroke();

      // Sponge pores
      ctx.fillStyle = isIce ? 'rgba(43,141,181,0.32)' : 'rgba(180,145,20,0.32)';
      ctx.beginPath();
      ctx.arc(-14, -18, 3.2, 0, TWO_PI);
      ctx.moveTo(17.6, -17); ctx.arc(15, -17, 2.6, 0, TWO_PI);
      ctx.moveTo(-12.6, -2); ctx.arc(-15, -2, 2.4, 0, TWO_PI);
      ctx.moveTo(17, 0); ctx.arc(14, 0, 3.0, 0, TWO_PI);
      ctx.fill();

      // White shirt & brown pants
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-21, 3, 42, 6);
      ctx.fillStyle = isIce ? '#2f658a' : '#8d5524';
      ctx.fillRect(-21, 9, 42, 7);
      // Red tie
      ctx.fillStyle = isIce ? '#36b5f5' : '#e53935';
      ctx.beginPath();
      ctx.moveTo(-3, 3); ctx.lineTo(3, 3); ctx.lineTo(4, 12); ctx.lineTo(0, 15); ctx.lineTo(-4, 12);
      ctx.closePath();
      ctx.fill();

      // Big expressive eyes
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-7, -10, 7.2, 0, TWO_PI);
      ctx.moveTo(15.2, -10); ctx.arc(8, -10, 7.2, 0, TWO_PI);
      ctx.fill();
      ctx.fillStyle = isIce ? '#00b4ff' : '#26a0f2';
      ctx.beginPath();
      ctx.arc(-6, -10, 3.8, 0, TWO_PI);
      ctx.moveTo(12.8, -10); ctx.arc(9, -10, 3.8, 0, TWO_PI);
      ctx.fill();
      ctx.fillStyle = '#111';
      ctx.beginPath();
      ctx.arc(-5.5, -10, 2, 0, TWO_PI);
      ctx.moveTo(11.5, -10); ctx.arc(9.5, -10, 2, 0, TWO_PI);
      ctx.fill();

      // Nose & smile + two buck teeth
      ctx.fillStyle = isIce ? '#9be5ff' : '#ffea42';
      ctx.strokeStyle = isIce ? '#2b8db5' : '#b8860b';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(2, -4, 4.5, 2.6, 0, 0, TWO_PI);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#6b2020';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(1, -2, 10, 0.25, Math.PI - 0.25);
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.fillRect(-3.5, 1, 3.2, 3.6);
      ctx.fillRect(1.2, 1, 3.2, 3.6);

      // Variant accessories
      if (isIce) {
        ctx.strokeStyle = '#1b5d99';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, -18, 23, Math.PI * 1.05, Math.PI * 1.95);
        ctx.stroke();
        ctx.fillStyle = '#dff6ff';
        ctx.beginPath();
        ctx.ellipse(-24, -12, 5, 8, 0, 0, TWO_PI);
        ctx.ellipse(24, -12, 5, 8, 0, 0, TWO_PI);
        ctx.fill();
      } else if (isChef) {
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#4c6d85';
        ctx.lineWidth = 2;
        rr(ctx, -16, -40, 32, 16, 4);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#1d6fd6';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -37); ctx.lineTo(0, -27);
        ctx.moveTo(-5, -31); ctx.quadraticCurveTo(0, -25, 5, -31);
        ctx.stroke();
        ctx.strokeStyle = '#c4c8cf';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(20, 0); ctx.lineTo(31, -12);
        ctx.stroke();
        ctx.fillStyle = '#ffd54f';
        rr(ctx, 27, -20, 10, 10, 2);
        ctx.fill();
      }
    } else if (id === 'krabs') {
      // Legs
      ctx.strokeStyle = '#b71c1c';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-10, 16); ctx.lineTo(-14, 27);
      ctx.moveTo(10, 16); ctx.lineTo(14, 27);
      ctx.stroke();
      // Body & blue shirt
      ctx.fillStyle = '#e53935';
      ctx.beginPath();
      ctx.ellipse(0, -4, 22, 18, 0, 0, TWO_PI);
      ctx.fill();
      ctx.fillStyle = '#6ec6f5';
      ctx.fillRect(-19, 3, 38, 10);
      ctx.fillStyle = '#3b4a7a';
      ctx.fillRect(-18, 12, 36, 7);
      ctx.fillStyle = '#222';
      ctx.fillRect(-18, 11, 36, 3);
      ctx.fillStyle = '#ffd54f';
      ctx.fillRect(-4, 10, 8, 5);
      // Tall eyestalks
      ctx.fillStyle = '#e53935';
      rr(ctx, -12, -36, 8, 22, 4); ctx.fill();
      rr(ctx, 4, -36, 8, 22, 4); ctx.fill();
      ctx.fillStyle = '#fff9c4';
      ctx.beginPath();
      ctx.ellipse(-8, -28, 5, 7, 0, 0, TWO_PI);
      ctx.ellipse(8, -28, 5, 7, 0, 0, TWO_PI);
      ctx.fill();
      ctx.fillStyle = '#111';
      ctx.beginPath();
      ctx.arc(-8, -28, 2.3, 0, TWO_PI);
      ctx.moveTo(10.3, -28); ctx.arc(8, -28, 2.3, 0, TWO_PI);
      ctx.fill();
      // Raised snapping pincers
      var snap = phaseVal * 0.16;
      ctx.save();
      ctx.translate(-24, -8); ctx.rotate(-0.3 + snap);
      ctx.fillStyle = '#d32f2f';
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0.4, Math.PI * 1.9);
      ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
      ctx.restore();
      ctx.save();
      ctx.translate(24, -8); ctx.rotate(0.3 - snap);
      ctx.fillStyle = '#d32f2f';
      ctx.beginPath();
      ctx.arc(0, 0, 10, Math.PI * 1.1, Math.PI * 0.6 + TWO_PI);
      ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
      ctx.restore();
      // Grin
      ctx.strokeStyle = '#5c0e0e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -5, 10, 0.2, Math.PI - 0.2);
      ctx.stroke();
    } else if (id === 'patrick') {
      // Plump pink starfish body
      ctx.fillStyle = '#ff8a9e';
      ctx.strokeStyle = '#d45a70';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(0, -34);
      ctx.quadraticCurveTo(14, -14, 28, -6);
      ctx.quadraticCurveTo(22, 6, 18, 24);
      ctx.lineTo(-18, 24);
      ctx.quadraticCurveTo(-22, 6, -28, -6);
      ctx.quadraticCurveTo(-14, -14, 0, -34);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Green shorts with purple flowers
      ctx.fillStyle = '#9be048';
      ctx.fillRect(-19, 10, 38, 13);
      ctx.fillStyle = '#9b59b6';
      ctx.beginPath();
      ctx.arc(-10, 16, 3.5, 0, TWO_PI);
      ctx.moveTo(12.8, 17); ctx.arc(9, 17, 3.8, 0, TWO_PI);
      ctx.fill();
      // Thick eyebrows
      ctx.strokeStyle = '#333';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-11, -18); ctx.lineTo(-3, -16);
      ctx.moveTo(11, -18); ctx.lineTo(3, -16);
      ctx.stroke();
      // Eyes based on HP tier (2=high, 1=mid, 0=low)
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.ellipse(-5, -10, 5, 6.5, 0, 0, TWO_PI);
      ctx.ellipse(5, -10, 5, 6.5, 0, 0, TWO_PI);
      ctx.fill();
      if (hpTier >= 1) {
        ctx.fillStyle = '#111';
        ctx.beginPath();
        ctx.arc(-4.5, -10, 2.2, 0, TWO_PI);
        ctx.moveTo(7.7, -10); ctx.arc(5.5, -10, 2.2, 0, TWO_PI);
        ctx.fill();
      } else {
        ctx.strokeStyle = '#222';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-7, -12); ctx.lineTo(-3, -8); ctx.moveTo(-3, -12); ctx.lineTo(-7, -8);
        ctx.moveTo(3, -12); ctx.lineTo(7, -8); ctx.moveTo(7, -12); ctx.lineTo(3, -8);
        ctx.stroke();
      }
      // Mouth
      ctx.strokeStyle = '#7a2538';
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (hpTier >= 2) {
        ctx.arc(0, -2, 8, 0.15, Math.PI - 0.15);
      } else {
        ctx.arc(0, 4, 6, Math.PI + 0.3, -0.3);
      }
      ctx.stroke();
    } else if (id === 'sandy') {
      // Fluffy tail
      ctx.fillStyle = '#a46a3c';
      ctx.beginPath();
      ctx.ellipse(-20, 6, 12, 7, -0.5, 0, TWO_PI);
      ctx.fill();
      // White diving suit
      ctx.fillStyle = '#f5f8fa';
      ctx.strokeStyle = '#8fa6b8';
      ctx.lineWidth = 2;
      rr(ctx, -14, -2, 28, 25, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ff6b9d';
      ctx.fillRect(-13, 6, 26, 4);
      // Squirrel head inside glass dome
      ctx.fillStyle = '#b57b4c';
      ctx.beginPath();
      ctx.arc(0, -14, 12, 0, TWO_PI);
      ctx.moveTo(-3.5, -23); ctx.arc(-8, -23, 4.5, 0, TWO_PI);
      ctx.moveTo(12.5, -23); ctx.arc(8, -23, 4.5, 0, TWO_PI);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(-4, -15, 3.2, 0, TWO_PI);
      ctx.moveTo(7.2, -15); ctx.arc(4, -15, 3.2, 0, TWO_PI);
      ctx.fill();
      ctx.fillStyle = '#111';
      ctx.beginPath();
      ctx.arc(-3.5, -15, 1.6, 0, TWO_PI);
      ctx.moveTo(6.1, -15); ctx.arc(4.5, -15, 1.6, 0, TWO_PI);
      ctx.fill();
      // Glass air helmet
      ctx.fillStyle = 'rgba(180,238,255,0.28)';
      ctx.strokeStyle = '#9ee2ff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, -14, 19, 0, TWO_PI);
      ctx.fill();
      ctx.stroke();
      // Pink flower on helmet
      ctx.fillStyle = '#ff5ca8';
      ctx.beginPath();
      ctx.arc(14, -26, 6, 0, TWO_PI);
      ctx.fill();
      ctx.fillStyle = '#ffe066';
      ctx.beginPath();
      ctx.arc(14, -26, 2.5, 0, TWO_PI);
      ctx.fill();
    } else if (id === 'squidward') {
      // Tentacle legs
      ctx.strokeStyle = '#6db5aa';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      for (var tl = -1; tl <= 1; tl++) {
        ctx.moveTo(tl * 7, 14);
        ctx.quadraticCurveTo(tl * 11, 22, tl * 9, 27);
      }
      ctx.stroke();
      // Brown shirt
      ctx.fillStyle = '#9c6639';
      rr(ctx, -12, 0, 24, 16, 5);
      ctx.fill();
      // Bulbous teal head
      ctx.fillStyle = '#7ec4b8';
      ctx.strokeStyle = '#4e8a80';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, -17, 16, 14, 0, 0, TWO_PI);
      ctx.fill();
      ctx.stroke();
      // Half-lidded unimpressed eyes
      ctx.fillStyle = '#fff59d';
      ctx.beginPath();
      ctx.ellipse(-5, -14, 4.5, 5, 0, 0, TWO_PI);
      ctx.ellipse(5, -14, 4.5, 5, 0, 0, TWO_PI);
      ctx.fill();
      ctx.fillStyle = '#8b1e1e';
      ctx.fillRect(-6, -15, 2.5, 3);
      ctx.fillRect(4, -15, 2.5, 3);
      ctx.fillStyle = '#7ec4b8';
      ctx.fillRect(-10, -20, 20, 5);
      // Big drooping nose
      ctx.fillStyle = '#7ec4b8';
      ctx.beginPath();
      ctx.ellipse(1, -6, 5, 9, 0.1, 0, TWO_PI);
      ctx.fill();
      ctx.stroke();
      // Black clarinet
      ctx.strokeStyle = '#1f2329';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(6, -2); ctx.lineTo(28, 7);
      ctx.stroke();
      ctx.fillStyle = '#cfd8dc';
      ctx.beginPath();
      ctx.arc(28, 7, 3.5, 0, TWO_PI);
      ctx.fill();
    } else if (id === 'gary') {
      // Slime spike trail
      ctx.fillStyle = 'rgba(80,235,195,0.55)';
      ctx.beginPath();
      ctx.ellipse(0, 18, 34, 12, 0, 0, TWO_PI);
      ctx.fill();
      ctx.fillStyle = '#b9f6ca';
      ctx.beginPath();
      for (var sp = -24; sp <= 24; sp += 12) {
        ctx.moveTo(sp - 4, 20); ctx.lineTo(sp, 10); ctx.lineTo(sp + 4, 20);
        ctx.closePath();
      }
      ctx.fill();
      // Snail body
      ctx.fillStyle = '#6ec6f5';
      ctx.beginPath();
      ctx.ellipse(4, 13, 20, 7, 0, 0, TWO_PI);
      ctx.fill();
      // Pink spiral shell
      ctx.fillStyle = '#f48fb1';
      ctx.strokeStyle = '#ad1457';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-5, 2, 14, 0, TWO_PI);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#7e57c2';
      ctx.beginPath();
      ctx.arc(-10, -2, 3, 0, TWO_PI);
      ctx.moveTo(1.5, -5); ctx.arc(-1, -5, 2.5, 0, TWO_PI);
      ctx.moveTo(-1, 5); ctx.arc(-4, 5, 3, 0, TWO_PI);
      ctx.fill();
      // Eyestalks
      ctx.strokeStyle = '#6ec6f5';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(14, 10); ctx.lineTo(18, -6);
      ctx.moveTo(19, 10); ctx.lineTo(25, -4);
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(18, -7, 4.2, 0, TWO_PI);
      ctx.moveTo(29.2, -5); ctx.arc(25, -5, 4.2, 0, TWO_PI);
      ctx.fill();
      ctx.fillStyle = '#e53935';
      ctx.beginPath();
      ctx.arc(19, -7, 2, 0, TWO_PI);
      ctx.moveTo(28, -5); ctx.arc(26, -5, 2, 0, TWO_PI);
      ctx.fill();
    } else if (id === 'rockmine') {
      ctx.fillStyle = '#6d4c41';
      ctx.strokeStyle = '#3e2723';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, armed ? 16 : 22, armed ? 22 : 16, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (armed) {
        ctx.strokeStyle = '#cfd8dc';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(0, -6); ctx.lineTo(0, -18);
        ctx.stroke();
        ctx.fillStyle = blinkOn ? '#ff3d00' : '#ffea00';
        ctx.beginPath();
        ctx.arc(0, -20, 5, 0, TWO_PI);
        ctx.fill();
      }
    } else if (id === 'jellybomb') {
      ctx.strokeStyle = 'rgba(130,230,255,0.85)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, -4, 28, 0, TWO_PI);
      ctx.stroke();
      ctx.strokeStyle = '#e040fb';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (var jt = -2; jt <= 2; jt++) {
        ctx.moveTo(jt * 6, 4);
        ctx.quadraticCurveTo(jt * 8 + phaseVal * 5, 16, jt * 6, 26);
      }
      ctx.stroke();
      ctx.fillStyle = '#ff6ec7';
      ctx.strokeStyle = '#b0006d';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 4, 20, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#c51162';
      ctx.beginPath();
      ctx.arc(-7, -5, 4, 0, TWO_PI);
      ctx.moveTo(9.5, -7); ctx.arc(6, -7, 3.5, 0, TWO_PI);
      ctx.fill();
    } else if (id === 'larry') {
      ctx.fillStyle = '#e53935';
      ctx.strokeStyle = '#8e0000';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(-18, -14);
      ctx.lineTo(18, -14);
      ctx.lineTo(12, 16);
      ctx.lineTo(-12, 16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1e88e5';
      ctx.fillRect(-13, 12, 26, 10);
      ctx.fillStyle = '#e53935';
      ctx.beginPath();
      ctx.arc(0, -21, 11, 0, TWO_PI);
      ctx.fill();
      ctx.fillStyle = '#111';
      ctx.fillRect(-9, -24, 8, 5);
      ctx.fillRect(1, -24, 8, 5);
      var punchOff = punchAmt * 18;
      ctx.fillStyle = '#c62828';
      ctx.beginPath();
      ctx.ellipse(-22, -4, 9, 12, -0.3, 0, TWO_PI);
      ctx.ellipse(22 + punchOff, -4, 11, 13, 0.3, 0, TWO_PI);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.fillRect(15 + punchOff, -8, 12, 4);
    } else if (id === 'grill') {
      ctx.fillStyle = '#78909c';
      ctx.strokeStyle = '#37474f';
      ctx.lineWidth = 2.2;
      rr(ctx, -22, -2, 44, 26, 5);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#263238';
      ctx.beginPath();
      ctx.arc(-11, 10, 4, 0, TWO_PI);
      ctx.moveTo(4, 10); ctx.arc(0, 10, 4, 0, TWO_PI);
      ctx.moveTo(15, 10); ctx.arc(11, 10, 4, 0, TWO_PI);
      ctx.fill();
      var fl = phaseVal * 3;
      ctx.fillStyle = '#ff6d00';
      ctx.beginPath();
      ctx.moveTo(-18, -2);
      ctx.quadraticCurveTo(-10, -28 + fl, 0, -14);
      ctx.quadraticCurveTo(10, -32 - fl, 18, -2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ffd600';
      ctx.beginPath();
      ctx.moveTo(-10, -2);
      ctx.quadraticCurveTo(0, -22 - fl, 10, -2);
      ctx.closePath();
      ctx.fill();
    }
  }

  function getDefenderSprite(id, keySuffix, phaseVal, hpTier, armed, blinkOn, punchAmt) {
    var key = id + '|' + keySuffix;
    var cached = defSpriteCache[key];
    if (cached) return cached;
    var c = makeCanvas(DEF_W * SPRITE_DPR, DEF_H * SPRITE_DPR);
    var sctx = c.getContext('2d');
    sctx.scale(SPRITE_DPR, SPRITE_DPR);
    sctx.translate(DEF_AX, DEF_AY);
    renderDefenderBody(sctx, id, phaseVal, hpTier, armed, blinkOn, punchAmt);
    defSpriteCache[key] = c;
    return c;
  }

  function drawDefender(ctx, id, x, y, s, t, st) {
    st = st || {};
    var bob = Math.sin(t * 4 + (st.seed || 0)) * 2.2;
    var kick = st.recoil ? -st.recoil * 6 : 0;

    // Ground shadow
    if (id !== 'gary') {
      ctx.fillStyle = 'rgba(0,0,0,0.20)';
      ctx.beginPath();
      ctx.ellipse(x, y + 28 * s, 24 * s, 7 * s, 0, 0, TWO_PI);
      ctx.fill();
    }

    var cx = x + kick * s;
    var cy = y + bob * s;

    // Mr. Krabs glow aura when about to produce
    if (id === 'krabs' && st.glow > 0) {
      ctx.fillStyle = 'rgba(255,220,80,0.35)';
      ctx.beginPath();
      ctx.arc(cx, cy - 4 * s, 34 * s, 0, TWO_PI);
      ctx.fill();
    }

    var sp;
    var scaleMul = 1;
    if (id === 'patrick') {
      var hpR = st.hpRatio != null ? st.hpRatio : 1;
      var tier = hpR > 0.65 ? 2 : (hpR > 0.35 ? 1 : 0);
      sp = getDefenderSprite(id, String(tier), 0, tier, true, false, 0);
    } else if (id === 'rockmine') {
      var armed = st.armed !== false;
      var blinkOn = armed && Math.sin(t * 10) > 0;
      sp = getDefenderSprite(id, armed ? (blinkOn ? '1' : '2') : '0', 0, 2, armed, blinkOn, 0);
    } else if (id === 'krabs') {
      var kf = Math.floor((((t * 7) % TWO_PI) + TWO_PI) % TWO_PI / TWO_PI * 6) & 7;
      if (kf >= 6) kf = 0;
      sp = getDefenderSprite(id, String(kf), Math.sin((kf * TWO_PI) / 6), 2, true, false, 0);
    } else if (id === 'grill') {
      var gf = Math.floor((((t * 14) % TWO_PI) + TWO_PI) % TWO_PI / TWO_PI * 6) & 7;
      if (gf >= 6) gf = 0;
      sp = getDefenderSprite(id, String(gf), Math.sin((gf * TWO_PI) / 6), 2, true, false, 0);
    } else if (id === 'larry') {
      var pStep = st.punch ? Math.min(3, Math.ceil(st.punch * 3)) : 0;
      sp = getDefenderSprite(id, String(pStep), 0, 2, true, false, pStep / 3);
    } else if (id === 'jellybomb') {
      scaleMul = 1 + Math.sin(t * 16) * 0.12;
      var jf = Math.floor((((t * 12) % TWO_PI) + TWO_PI) % TWO_PI / TWO_PI * 4) & 3;
      sp = getDefenderSprite(id, String(jf), Math.sin((jf * TWO_PI) / 4), 2, true, false, 0);
    } else {
      sp = getDefenderSprite(id, '0', 0, 2, true, false, 0);
    }

    var effS = s * scaleMul;
    var dx = cx - DEF_AX * effS;
    var dy = cy - DEF_AY * effS;
    var dw = DEF_W * effS;
    var dh = DEF_H * effS;
    ctx.drawImage(sp, dx, dy, dw, dh);

    // Zero-filter hit flash via additive blend
    if (st.flash > 0) {
      var prevComp = ctx.globalCompositeOperation;
      var prevAlpha = ctx.globalAlpha;
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = prevAlpha * 0.45;
      ctx.drawImage(sp, dx, dy, dw, dh);
      ctx.globalCompositeOperation = prevComp;
      ctx.globalAlpha = prevAlpha;
    }
  }

  // ---------------- Zombie 8-Frame Gait Sprite Sheet Cache ----------------
  var ZOM_W = 96, ZOM_H = 96, ZOM_AX = 50, ZOM_AY = 54;
  var ZOM_FRAMES = 8;
  var zomSheetCache = {};
  var zomSheetKeys = [];
  var MAX_ZOM_SHEETS = 56;

  function renderZombieFrame(ctx, type, shamble, hasArmor, rage, hasBoard) {
    if (type === 'mech') {
      // Heavy stomping legs
      ctx.fillStyle = '#455a64';
      ctx.fillRect(-20, 8, 14, 22 + shamble * 4);
      ctx.fillRect(6, 8, 14, 22 - shamble * 4);
      // Armored torso
      ctx.fillStyle = '#546e7a';
      ctx.strokeStyle = '#263238';
      ctx.lineWidth = 2.6;
      rr(ctx, -26, -24, 52, 36, 8);
      ctx.fill();
      ctx.stroke();
      // Warning stripes
      ctx.fillStyle = '#ffca28';
      ctx.fillRect(-20, 2, 40, 6);
      // Glass dome cockpit with Plankton inside
      ctx.fillStyle = 'rgba(140,255,220,0.38)';
      ctx.strokeStyle = '#80cbc4';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, -26, 18, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Tiny green Plankton
      ctx.fillStyle = '#2e7d32';
      ctx.beginPath();
      ctx.ellipse(0, -30, 5, 8, 0, 0, TWO_PI);
      ctx.fill();
      ctx.fillStyle = '#ffeb3b';
      ctx.beginPath();
      ctx.arc(-1, -32, 3.2, 0, TWO_PI);
      ctx.fill();
      ctx.fillStyle = '#d50000';
      ctx.beginPath();
      ctx.arc(-1, -32, 1.5, 0, TWO_PI);
      ctx.fill();
      // Giant robotic claws
      ctx.fillStyle = '#37474f';
      ctx.beginPath();
      ctx.arc(-30, -4, 11, 0, TWO_PI);
      ctx.moveTo(38, -6); ctx.arc(28, -6, 10, 0, TWO_PI);
      ctx.fill();
      return;
    }

    // Standard humanoid sea-zombie base
    ctx.strokeStyle = '#385c4f';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-6, 12); ctx.lineTo(-9 - shamble * 5, 27);
    ctx.moveTo(6, 12); ctx.lineTo(9 + shamble * 5, 27);
    ctx.stroke();

    // Surfboard for Surfer Zombie (before vault)
    if (hasBoard) {
      ctx.fillStyle = '#ffca28';
      ctx.strokeStyle = '#e65100';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 27, 28, 5, 0, 0, TWO_PI);
      ctx.fill();
      ctx.stroke();
    }

    // Torso
    ctx.fillStyle = type === 'bruiser' ? '#b71c1c' : '#4a6b82';
    ctx.strokeStyle = '#243542';
    ctx.lineWidth = 2;
    rr(ctx, -13, -8, 26, 23, 5);
    ctx.fill();
    ctx.stroke();

    // Outstretched zombie arms
    ctx.strokeStyle = '#6da876';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-10, -2); ctx.lineTo(-26, -4 + shamble * 3);
    ctx.moveTo(-8, 4); ctx.lineTo(-24, 5 - shamble * 3);
    ctx.stroke();

    // Seaweed drape
    ctx.strokeStyle = '#2e7d32';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-6, -7); ctx.quadraticCurveTo(-2, 4, -8, 12);
    ctx.moveTo(5, -6); ctx.quadraticCurveTo(9, 4, 4, 11);
    ctx.stroke();

    // Head
    ctx.fillStyle = type === 'chumimp' ? '#58b368' : '#78b882';
    ctx.strokeStyle = '#3c6e44';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, -19, 13, 14, 0, 0, TWO_PI);
    ctx.fill();
    ctx.stroke();

    // Glowing zombie eyes
    ctx.fillStyle = rage ? '#ff1744' : '#ffeb3b';
    ctx.beginPath();
    ctx.arc(-5, -20, 3.6, 0, TWO_PI);
    ctx.moveTo(6.2, -20); ctx.arc(3, -20, 3.2, 0, TWO_PI);
    ctx.fill();
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.arc(-6, -20, 1.5, 0, TWO_PI);
    ctx.moveTo(3.4, -20); ctx.arc(2, -20, 1.4, 0, TWO_PI);
    ctx.fill();

    // Mouth
    ctx.fillStyle = '#3e1f1f';
    ctx.fillRect(-7, -13, 10, 4);

    // Armor pieces
    if (hasArmor) {
      if (type === 'conch') {
        ctx.fillStyle = '#ff8a65';
        ctx.strokeStyle = '#bf360c';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-14, -27);
        ctx.lineTo(14, -27);
        ctx.lineTo(4, -46);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (type === 'chumbuck') {
        ctx.fillStyle = '#90a4ae';
        ctx.strokeStyle = '#37474f';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-15, -26);
        ctx.lineTo(15, -26);
        ctx.lineTo(12, -45);
        ctx.lineTo(-12, -45);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#e53935';
        ctx.fillRect(-7, -38, 14, 5);
      } else if (type === 'bruiser') {
        ctx.fillStyle = '#c62828';
        ctx.strokeStyle = '#ffd54f';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, -22, 16, Math.PI * 0.9, Math.PI * 2.1);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#cfd8dc';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-15, -18); ctx.lineTo(-4, -15);
        ctx.moveTo(-15, -13); ctx.lineTo(-4, -12);
        ctx.stroke();
      } else if (type === 'paperfish') {
        ctx.fillStyle = '#eceff1';
        ctx.strokeStyle = '#78909c';
        ctx.lineWidth = 1.8;
        ctx.fillRect(-30, -14, 16, 22);
        ctx.strokeRect(-30, -14, 16, 22);
        ctx.fillStyle = '#90a4ae';
        ctx.fillRect(-27, -10, 10, 3);
        ctx.fillRect(-27, -4, 10, 2);
        ctx.fillRect(-27, 1, 8, 2);
      } else if (type === 'chumdoor') {
        ctx.fillStyle = '#78909c';
        ctx.strokeStyle = '#263238';
        ctx.lineWidth = 2.4;
        rr(ctx, -28, -22, 14, 42, 3);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#cfd8dc';
        ctx.beginPath();
        ctx.arc(-21, -14, 2, 0, TWO_PI);
        ctx.moveTo(-19, 12); ctx.arc(-21, 12, 2, 0, TWO_PI);
        ctx.fill();
      }
    }
  }

  function getZombieSheet(type, hasArmor, rage, slow, hasBoard) {
    var key = type + '|' + (hasArmor ? 1 : 0) + '|' + (rage ? 1 : 0) + '|' + (slow ? 1 : 0) + '|' + (hasBoard ? 1 : 0);
    var entry = zomSheetCache[key];
    if (entry) return entry;

    if (zomSheetKeys.length >= MAX_ZOM_SHEETS) {
      var oldest = zomSheetKeys.shift();
      delete zomSheetCache[oldest];
    }

    var res = type === 'mech' ? Math.min(2.5, SPRITE_DPR * 1.35) : SPRITE_DPR;
    var fw = Math.round(ZOM_W * res);
    var fh = Math.round(ZOM_H * res);
    var c = makeCanvas(fw * ZOM_FRAMES, fh);
    var sctx = c.getContext('2d');

    for (var fi = 0; fi < ZOM_FRAMES; fi++) {
      var shamble = Math.sin((fi * TWO_PI) / ZOM_FRAMES);
      sctx.save();
      sctx.translate(fi * fw + ZOM_AX * res, ZOM_AY * res);
      sctx.scale(res, res);
      renderZombieFrame(sctx, type, shamble, hasArmor, rage, hasBoard);
      sctx.restore();
    }

    // One-time offscreen frost tint for slowed zombies (eliminates per-frame ctx.filter!)
    if (slow) {
      sctx.save();
      sctx.globalCompositeOperation = 'source-atop';
      sctx.fillStyle = 'rgba(72, 200, 255, 0.45)';
      sctx.fillRect(0, 0, c.width, c.height);
      sctx.restore();
    }

    entry = { canvas: c, fw: fw, fh: fh };
    zomSheetCache[key] = entry;
    zomSheetKeys.push(key);
    return entry;
  }

  function drawZombie(ctx, type, x, y, s, t, z) {
    z = z || {};
    var phase = t * (z.rage ? 12 : 5.5) + (z.seed || 0);
    var norm = ((phase % TWO_PI) + TWO_PI) % TWO_PI;
    var fi = Math.floor((norm / TWO_PI) * ZOM_FRAMES);
    if (fi >= ZOM_FRAMES) fi = 0;
    var bob = Math.abs(Math.sin(phase)) * 3;

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    ctx.beginPath();
    ctx.ellipse(x, y + 29 * s, 22 * s, 7 * s, 0, 0, TWO_PI);
    ctx.fill();

    var hasArmor = z.armor == null ? true : z.armor > 0;
    var hasBoard = type === 'surfer' && !z.vaulted;
    var sheet = getZombieSheet(type, hasArmor, !!z.rage, z.slow > 0, hasBoard);

    var dx = x - ZOM_AX * s;
    var dy = (y - bob * s) - ZOM_AY * s;
    var dw = ZOM_W * s;
    var dh = ZOM_H * s;
    var sx = fi * sheet.fw;

    ctx.drawImage(sheet.canvas, sx, 0, sheet.fw, sheet.fh, dx, dy, dw, dh);

    // Zero-filter hit flash via additive blend
    if (z.flash > 0) {
      var prevComp = ctx.globalCompositeOperation;
      var prevAlpha = ctx.globalAlpha;
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = prevAlpha * 0.45;
      ctx.drawImage(sheet.canvas, sx, 0, sheet.fw, sheet.fh, dx, dy, dw, dh);
      ctx.globalCompositeOperation = prevComp;
      ctx.globalAlpha = prevAlpha;
    }
  }

  // ---------------- Projectile Offscreen Sprite Cache ----------------
  var projCache = {};

  function getProjectileSprite(kind) {
    if (projCache[kind]) return projCache[kind];
    var w = 32, h = 32, ax = 16, ay = 16;
    if (kind === 'fire') { w = 46; h = 36; ax = 24; ay = 18; }
    else if (kind === 'sonic') { w = 48; h = 44; ax = 30; ay = 22; }

    var c = makeCanvas(w * SPRITE_DPR, h * SPRITE_DPR);
    var ctx = c.getContext('2d');
    ctx.scale(SPRITE_DPR, SPRITE_DPR);
    ctx.translate(ax, ay);

    if (kind === 'bubble') {
      ctx.fillStyle = 'rgba(130,235,255,0.68)';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 9.5, 0, TWO_PI);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.arc(-3, -3, 3, 0, TWO_PI);
      ctx.fill();
    } else if (kind === 'ice') {
      ctx.fillStyle = 'rgba(90,210,255,0.88)';
      ctx.strokeStyle = '#e1f5fe';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, TWO_PI);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-4, -1, 8, 2);
      ctx.fillRect(-1, -4, 2, 8);
    } else if (kind === 'patty') {
      ctx.fillStyle = '#f5a623';
      ctx.beginPath();
      ctx.ellipse(0, -3, 10, 5, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#4caf50';
      ctx.fillRect(-10, -3, 20, 3);
      ctx.fillStyle = '#6d4c41';
      ctx.fillRect(-9, 0, 18, 4);
      ctx.fillStyle = '#f5a623';
      ctx.fillRect(-9, 4, 18, 3);
    } else if (kind === 'fire') {
      ctx.fillStyle = 'rgba(255,100,0,0.4)';
      ctx.beginPath();
      ctx.arc(-5, 0, 15, 0, TWO_PI);
      ctx.fill();
      ctx.fillStyle = '#ff5722';
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, TWO_PI);
      ctx.fill();
      ctx.fillStyle = '#ffeb3b';
      ctx.beginPath();
      ctx.arc(2, 0, 6, 0, TWO_PI);
      ctx.fill();
    } else if (kind === 'acorn') {
      ctx.fillStyle = '#8d5524';
      ctx.beginPath();
      ctx.ellipse(0, 2, 7, 8, 0, 0, TWO_PI);
      ctx.fill();
      ctx.fillStyle = '#5d3a1a';
      ctx.beginPath();
      ctx.arc(0, -3, 7.5, Math.PI, 0);
      ctx.fill();
    } else if (kind === 'sonic') {
      ctx.strokeStyle = '#ce93d8';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(-6, 0, 16, -0.9, 0.9);
      ctx.stroke();
      ctx.strokeStyle = '#80deea';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(-13, 0, 12, -0.8, 0.8);
      ctx.stroke();
    }

    var entry = { canvas: c, w: w, h: h, ax: ax, ay: ay };
    projCache[kind] = entry;
    return entry;
  }

  function drawProjectile(ctx, p, t) {
    var sp = getProjectileSprite(p.kind);
    if (p.kind === 'acorn') {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(t * 14);
      ctx.drawImage(sp.canvas, -sp.ax, -sp.ay, sp.w, sp.h);
      ctx.restore();
    } else {
      ctx.drawImage(sp.canvas, p.x - sp.ax, p.y - sp.ay, sp.w, sp.h);
    }
  }

  // ---------------- Energy Offscreen Sprite Cache ----------------
  var energyCache = {};
  var EN_SIZE = 56, EN_HALF = 28;

  function getEnergySprite(badgeVal) {
    var key = badgeVal > 25 ? String(badgeVal) : '0';
    if (energyCache[key]) return energyCache[key];

    var c = makeCanvas(EN_SIZE * SPRITE_DPR, EN_SIZE * SPRITE_DPR);
    var ctx = c.getContext('2d');
    ctx.scale(SPRITE_DPR, SPRITE_DPR);
    ctx.translate(EN_HALF, EN_HALF);

    // Outer glowing bubble (radial gradient created once per badge value!)
    var grad = ctx.createRadialGradient(-5, -6, 3, 0, 0, 23);
    grad.addColorStop(0, 'rgba(255,255,220,0.95)');
    grad.addColorStop(0.65, 'rgba(255,213,79,0.55)');
    grad.addColorStop(1, 'rgba(255,179,0,0.18)');
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#fff59d';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, TWO_PI);
    ctx.fill();
    ctx.stroke();

    // Mini Krabby Patty inside
    ctx.fillStyle = '#f5a623';
    ctx.beginPath();
    ctx.ellipse(0, -2, 12, 7, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#66bb6a';
    ctx.fillRect(-12, -2, 24, 3);
    ctx.fillStyle = '#6d4c41';
    ctx.fillRect(-11, 1, 22, 4);
    ctx.fillStyle = '#f5a623';
    ctx.fillRect(-11, 5, 22, 4);
    // Sesame seeds
    ctx.fillStyle = '#fff9c4';
    ctx.fillRect(-5, -6, 2, 1.5);
    ctx.fillRect(2, -7, 2, 1.5);
    ctx.fillRect(6, -5, 2, 1.5);

    if (badgeVal > 25) {
      ctx.fillStyle = '#0a2540';
      rr(ctx, -14, 11, 28, 13, 6);
      ctx.fill();
      ctx.fillStyle = '#ffeb3b';
      ctx.font = '800 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('+' + badgeVal, 0, 21);
    }

    energyCache[key] = c;
    return c;
  }

  function drawEnergy(ctx, e, t) {
    var sp = getEnergySprite(e.val || 0);
    var cy = e.y + Math.sin(t * 5 + e.id) * 3;
    var pulse = 1 + Math.sin(t * 7 + e.id) * 0.06;
    var sz = EN_SIZE * pulse;
    var half = sz * 0.5;
    if (e.life < 2.2) {
      var prevAlpha = ctx.globalAlpha;
      ctx.globalAlpha = prevAlpha * (0.45 + 0.55 * Math.abs(Math.sin(t * 12)));
      ctx.drawImage(sp, e.x - half, cy - half, sz, sz);
      ctx.globalAlpha = prevAlpha;
    } else {
      ctx.drawImage(sp, e.x - half, cy - half, sz, sz);
    }
  }

  // Render a tiny portrait onto an offscreen canvas dataURL for HTML deck/almanac cards
  var iconCache = {};
  function getIcon(kind, id) {
    var key = kind + ':' + id;
    if (iconCache[key]) return iconCache[key];
    var c = document.createElement('canvas');
    c.width = 96; c.height = 96;
    var ctx = c.getContext('2d');
    if (kind === 'def') {
      drawDefender(ctx, id, 48, 56, 1.15, 0, {});
    } else {
      drawZombie(ctx, id, 52, 58, id === 'mech' ? 0.78 : 1.08, 0, {});
    }
    var url = c.toDataURL();
    iconCache[key] = url;
    return url;
  }

  window.SBZ_ART = {
    drawScene: drawScene,
    drawBoatmobile: drawBoatmobile,
    drawDefender: drawDefender,
    drawZombie: drawZombie,
    drawProjectile: drawProjectile,
    drawEnergy: drawEnergy,
    getIcon: getIcon
  };
})();
