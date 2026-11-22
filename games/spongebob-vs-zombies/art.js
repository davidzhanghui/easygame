/* 海绵宝宝大战僵尸 · 比奇堡保卫战 — Canvas 2D 程序化美术渲染 */
(function () {
  'use strict';

  var SCENES = {
    krusty:   { sky1: '#15a8d6', sky2: '#4cd3ea', sand1: '#f0d88c', sand2: '#e4c772', ray: 'rgba(255,255,220,0.14)', flower: 'rgba(255,255,255,0.22)', fog: null },
    jelly:    { sky1: '#4c79d6', sky2: '#89b7f5', sand1: '#e4d3a4', sand2: '#d7c18a', ray: 'rgba(230,210,255,0.14)', flower: 'rgba(255,190,245,0.24)', fog: null },
    sunset:   { sky1: '#c86048', sky2: '#f2a950', sand1: '#e6bd7c', sand2: '#d8ab65', ray: 'rgba(255,220,140,0.16)', flower: 'rgba(255,235,190,0.20)', fog: null },
    abyss:    { sky1: '#0c1c3d', sky2: '#1a3668', sand1: '#3a546d', sand2: '#2e455c', ray: 'rgba(110,220,255,0.08)', flower: 'rgba(120,230,255,0.13)', fog: 'rgba(6,16,38,0.25)' },
    dutchman: { sky1: '#0f382e', sky2: '#246b53', sand1: '#547864', sand2: '#446552', ray: 'rgba(140,255,190,0.12)', flower: 'rgba(160,255,200,0.16)', fog: 'rgba(18,65,48,0.22)' },
    lagoon:     { sky1: '#1fb5c9', sky2: '#7fe3e0', sand1: '#f6e2a6', sand2: '#ecd18a', ray: 'rgba(255,255,230,0.16)', flower: 'rgba(255,255,255,0.26)', fog: null },
    kelp:       { sky1: '#11665a', sky2: '#3fa38a', sand1: '#c9c08a', sand2: '#b5ab74', ray: 'rgba(200,255,200,0.12)', flower: 'rgba(190,255,210,0.18)', fog: 'rgba(10,60,40,0.12)' },
    glove:      { sky1: '#c2569b', sky2: '#f29ac8', sand1: '#f5dcc0', sand2: '#e9c7a6', ray: 'rgba(255,230,250,0.16)', flower: 'rgba(255,255,255,0.24)', fog: null },
    chumbucket: { sky1: '#283845', sky2: '#4f6878', sand1: '#8f9aa0', sand2: '#7c878d', ray: 'rgba(255,120,120,0.08)', flower: 'rgba(200,220,230,0.12)', fog: 'rgba(30,20,20,0.18)' },
    trench:     { sky1: '#060d24', sky2: '#122a52', sand1: '#2c3d57', sand2: '#23324a', ray: 'rgba(120,180,255,0.07)', flower: 'rgba(140,200,255,0.10)', fog: 'rgba(2,6,20,0.32)' },
    volcano:    { sky1: '#4a1a1a', sky2: '#8a3a22', sand1: '#6b4a3a', sand2: '#5a3d30', ray: 'rgba(255,140,60,0.12)', flower: 'rgba(255,180,120,0.14)', fog: 'rgba(60,10,0,0.18)' },
    finale:     { sky1: '#3a0f3f', sky2: '#7a2a6e', sand1: '#8a6a8a', sand2: '#755a77', ray: 'rgba(255,90,90,0.12)', flower: 'rgba(255,170,220,0.16)', fog: 'rgba(40,0,30,0.20)' }
  };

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

  function drawFlowerCloud(ctx, x, y, r, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    for (var i = 0; i < 5; i++) {
      var a = (i * Math.PI * 2) / 5;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, r * 0.42, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.restore();
  }

  function drawScene(ctx, W, H, grid, sceneKey, t, reefs) {
    var sc = SCENES[sceneKey] || SCENES.krusty;

    // Ocean backdrop gradient
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, sc.sky1);
    g.addColorStop(0.32, sc.sky2);
    g.addColorStop(1, sc.sky1);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Shimmering sunbeams from surface
    ctx.save();
    ctx.fillStyle = sc.ray;
    for (var i = 0; i < 6; i++) {
      var bx = 90 + i * 200 + Math.sin(t * 0.5 + i) * 28;
      ctx.beginPath();
      ctx.moveTo(bx, 0);
      ctx.lineTo(bx + 70, 0);
      ctx.lineTo(bx - 40, H);
      ctx.lineTo(bx - 130, H);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Iconic Bikini Bottom sky flower-clouds
    drawFlowerCloud(ctx, 210 + Math.sin(t * 0.15) * 14, 108, 30, sc.flower);
    drawFlowerCloud(ctx, 520 + Math.cos(t * 0.12) * 18, 96, 24, sc.flower);
    drawFlowerCloud(ctx, 840 + Math.sin(t * 0.18 + 2) * 16, 114, 34, sc.flower);
    drawFlowerCloud(ctx, 1030 + Math.cos(t * 0.14 + 1) * 12, 92, 22, sc.flower);

    // Distant reef hills
    ctx.fillStyle = (sceneKey === 'abyss' || sceneKey === 'trench') ? 'rgba(10,25,52,0.55)' :
                    (sceneKey === 'dutchman' || sceneKey === 'kelp') ? 'rgba(14,50,40,0.55)' : 'rgba(20,90,115,0.22)';
    ctx.beginPath();
    ctx.moveTo(0, grid.y + 8);
    ctx.quadraticCurveTo(180, grid.y - 46, 360, grid.y + 4);
    ctx.quadraticCurveTo(600, grid.y - 54, 820, grid.y + 2);
    ctx.quadraticCurveTo(980, grid.y - 36, W, grid.y + 8);
    ctx.lineTo(W, H);
    ctx.lineTo(0, H);
    ctx.closePath();
    ctx.fill();

    // Left home-zone sandbank + Pineapple House silhouette
    ctx.fillStyle = sc.sand2;
    ctx.fillRect(0, grid.y - 12, W, H - grid.y + 12);

    // Pineapple House accent on far left
    ctx.save();
    var px = 42, py = grid.y + 115;
    // Pineapple leaves
    ctx.fillStyle = '#38a14c';
    for (var lf = -2; lf <= 2; lf++) {
      ctx.beginPath();
      ctx.ellipse(px + lf * 10, py - 68, 9, 26, lf * 0.28, 0, Math.PI * 2);
      ctx.fill();
    }
    // Pineapple body
    ctx.fillStyle = '#f29f29';
    ctx.beginPath();
    ctx.ellipse(px, py, 44, 62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(166,85,12,0.45)';
    ctx.lineWidth = 2;
    for (var d = -2; d <= 2; d++) {
      ctx.beginPath();
      ctx.moveTo(px - 36, py + d * 20 - 15);
      ctx.lineTo(px + 36, py + d * 20 + 25);
      ctx.stroke();
    }
    // Porthole window
    ctx.fillStyle = '#6ec6e6';
    ctx.strokeStyle = '#536f85';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(px + 12, py - 10, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Seafloor 5x9 checkerboard grid
    for (var r = 0; r < grid.rows; r++) {
      for (var c = 0; c < grid.cols; c++) {
        var tx = grid.x + c * grid.cw;
        var ty = grid.y + r * grid.ch;
        ctx.fillStyle = (r + c) % 2 === 0 ? sc.sand1 : sc.sand2;
        ctx.fillRect(tx, ty, grid.cw, grid.ch);
        // Subtle sand ripple dots
        ctx.fillStyle = 'rgba(255,255,255,0.10)';
        ctx.beginPath();
        ctx.arc(tx + 18, ty + 20, 2.2, 0, Math.PI * 2);
        ctx.arc(tx + grid.cw - 22, ty + grid.ch - 18, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      // Subtle lane divider
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(grid.x, grid.y + r * grid.ch);
      ctx.lineTo(grid.x + grid.cols * grid.cw, grid.y + r * grid.ch);
      ctx.stroke();
    }

    // Grid outer border
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2;
    ctx.strokeRect(grid.x, grid.y, grid.cols * grid.cw, grid.rows * grid.ch);

    // Swaying decorative kelp on far right edge
    ctx.save();
    for (var k = 0; k < 5; k++) {
      var kx = grid.x + grid.cols * grid.cw + 22 + (k % 2) * 18;
      var ky = grid.y + k * grid.ch + grid.ch * 0.8;
      ctx.strokeStyle = sceneKey === 'abyss' ? '#1c6b63' : '#2ea86b';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(kx, ky);
      ctx.quadraticCurveTo(kx + Math.sin(t * 2 + k) * 10, ky - 26, kx + Math.cos(t * 1.7 + k) * 8, ky - 54);
      ctx.stroke();
    }
    ctx.restore();

    // Reef obstacles (for levels 4 & 5)
    if (reefs && reefs.length) {
      for (var ri = 0; ri < reefs.length; ri++) {
        var rf = reefs[ri];
        var rx = grid.x + rf.col * grid.cw + grid.cw / 2;
        var ry = grid.y + rf.row * grid.ch + grid.ch / 2;
        drawReef(ctx, rx, ry);
      }
    }

    // Ambient rising bubbles
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1.2;
    for (var b = 0; b < 14; b++) {
      var bx2 = (b * 91 + Math.sin(t + b) * 18) % W;
      var by2 = H - ((t * (26 + (b % 4) * 9) + b * 67) % H);
      var br = 3 + (b % 4) * 2;
      ctx.beginPath();
      ctx.arc(bx2, by2, br, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // Optional night/haunted overlay tint
    if (sc.fog) {
      ctx.fillStyle = sc.fog;
      ctx.fillRect(0, 0, W, H);
    }
  }

  function drawReef(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y + 10);
    // Coral rock obstacle
    ctx.fillStyle = '#3b4a5e';
    ctx.beginPath();
    ctx.ellipse(0, 6, 30, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#536782';
    ctx.beginPath();
    ctx.ellipse(-8, -4, 18, 16, -0.2, 0, Math.PI * 2);
    ctx.ellipse(10, -2, 16, 14, 0.2, 0, Math.PI * 2);
    ctx.fill();
    // Barnacles
    ctx.fillStyle = '#a89ac4';
    ctx.beginPath();
    ctx.arc(-12, -8, 6, 0, Math.PI * 2);
    ctx.arc(10, -10, 5, 0, Math.PI * 2);
    ctx.arc(2, 2, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawBoatmobile(ctx, x, y, active, t) {
    ctx.save();
    ctx.translate(x, y + (active ? Math.sin(t * 28) * 2 : Math.sin(t * 3) * 1));
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 18, 30, 8, 0, 0, Math.PI * 2);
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
    ctx.arc(-14, 16, 7, 0, Math.PI * 2);
    ctx.arc(14, 16, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#cfd8dc';
    ctx.beginPath();
    ctx.arc(-14, 16, 3, 0, Math.PI * 2);
    ctx.arc(14, 16, 3, 0, Math.PI * 2);
    ctx.fill();
    // Exhaust bubbles when active
    if (active) {
      ctx.fillStyle = 'rgba(200,245,255,0.85)';
      ctx.beginPath();
      ctx.arc(-34 - (t * 40) % 12, 8, 5, 0, Math.PI * 2);
      ctx.arc(-44 - (t * 40) % 10, 4, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawDefender(ctx, id, x, y, s, t, st) {
    st = st || {};
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);

    // Hit flash
    if (st.flash > 0) {
      ctx.filter = 'brightness(1.45)';
    }

    var bob = Math.sin(t * 4 + (st.seed || 0)) * 2.2;
    var kick = st.recoil ? -st.recoil * 6 : 0;

    // Ground shadow
    if (id !== 'gary') {
      ctx.fillStyle = 'rgba(0,0,0,0.20)';
      ctx.beginPath();
      ctx.ellipse(0, 28, 24, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.translate(kick, bob);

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
      ctx.ellipse(-9, 26, 7, 4, 0, 0, Math.PI * 2);
      ctx.ellipse(9, 26, 7, 4, 0, 0, Math.PI * 2);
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
      ctx.arc(-14, -18, 3.2, 0, Math.PI * 2);
      ctx.arc(15, -17, 2.6, 0, Math.PI * 2);
      ctx.arc(-15, -2, 2.4, 0, Math.PI * 2);
      ctx.arc(14, 0, 3.0, 0, Math.PI * 2);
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
      ctx.arc(-7, -10, 7.2, 0, Math.PI * 2);
      ctx.arc(8, -10, 7.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isIce ? '#00b4ff' : '#26a0f2';
      ctx.beginPath();
      ctx.arc(-6, -10, 3.8, 0, Math.PI * 2);
      ctx.arc(9, -10, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111';
      ctx.beginPath();
      ctx.arc(-5.5, -10, 2, 0, Math.PI * 2);
      ctx.arc(9.5, -10, 2, 0, Math.PI * 2);
      ctx.fill();

      // Nose & smile + two buck teeth
      ctx.fillStyle = isIce ? '#9be5ff' : '#ffea42';
      ctx.strokeStyle = isIce ? '#2b8db5' : '#b8860b';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(2, -4, 4.5, 2.6, 0, 0, Math.PI * 2);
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
        // Winter earmuffs & scarf
        ctx.strokeStyle = '#1b5d99';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(0, -18, 23, Math.PI * 1.05, Math.PI * 1.95);
        ctx.stroke();
        ctx.fillStyle = '#dff6ff';
        ctx.beginPath();
        ctx.ellipse(-24, -12, 5, 8, 0, 0, Math.PI * 2);
        ctx.ellipse(24, -12, 5, 8, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (isChef) {
        // Krusty Krab Chef Hat
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#4c6d85';
        ctx.lineWidth = 2;
        rr(ctx, -16, -40, 32, 16, 4);
        ctx.fill();
        ctx.stroke();
        // Blue anchor emblem
        ctx.strokeStyle = '#1d6fd6';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, -37); ctx.lineTo(0, -27);
        ctx.moveTo(-5, -31); ctx.quadraticCurveTo(0, -25, 5, -31);
        ctx.stroke();
        // Golden spatula in hand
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
      // Mr. Krabs — Resource Producer
      // Glow when about to produce
      if (st.glow > 0) {
        ctx.fillStyle = 'rgba(255,220,80,0.35)';
        ctx.beginPath();
        ctx.arc(0, -4, 34, 0, Math.PI * 2);
        ctx.fill();
      }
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
      ctx.ellipse(0, -4, 22, 18, 0, 0, Math.PI * 2);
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
      ctx.ellipse(-8, -28, 5, 7, 0, 0, Math.PI * 2);
      ctx.ellipse(8, -28, 5, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111';
      ctx.beginPath();
      ctx.arc(-8, -28, 2.3, 0, Math.PI * 2);
      ctx.arc(8, -28, 2.3, 0, Math.PI * 2);
      ctx.fill();
      // Raised snapping pincers
      var snap = Math.sin(t * 7) * 0.16;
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
      ctx.arc(0, 0, 10, Math.PI * 1.1, Math.PI * 0.6 + Math.PI * 2);
      ctx.lineTo(0, 0); ctx.closePath(); ctx.fill();
      ctx.restore();
      // Grin
      ctx.strokeStyle = '#5c0e0e';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -5, 10, 0.2, Math.PI - 0.2);
      ctx.stroke();
    } else if (id === 'patrick') {
      // Patrick Star — Tank Wall
      var hpRatio = st.hpRatio != null ? st.hpRatio : 1;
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
      ctx.arc(-10, 16, 3.5, 0, Math.PI * 2);
      ctx.arc(9, 17, 3.8, 0, Math.PI * 2);
      ctx.fill();
      // Thick eyebrows
      ctx.strokeStyle = '#333';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-11, -18); ctx.lineTo(-3, -16);
      ctx.moveTo(11, -18); ctx.lineTo(3, -16);
      ctx.stroke();
      // Eyes based on HP
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.ellipse(-5, -10, 5, 6.5, 0, 0, Math.PI * 2);
      ctx.ellipse(5, -10, 5, 6.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111';
      if (hpRatio > 0.35) {
        ctx.beginPath();
        ctx.arc(-4.5, -10, 2.2, 0, Math.PI * 2);
        ctx.arc(5.5, -10, 2.2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Dizzy X eyes when low HP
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
      if (hpRatio > 0.65) {
        ctx.arc(0, -2, 8, 0.15, Math.PI - 0.15);
      } else {
        ctx.arc(0, 4, 6, Math.PI + 0.3, -0.3);
      }
      ctx.stroke();
    } else if (id === 'sandy') {
      // Sandy Cheeks — 3-Lane Karate Acorn Shooter
      // Fluffy tail
      ctx.fillStyle = '#a46a3c';
      ctx.beginPath();
      ctx.ellipse(-20, 6, 12, 7, -0.5, 0, Math.PI * 2);
      ctx.fill();
      // White diving suit
      ctx.fillStyle = '#f5f8fa';
      ctx.strokeStyle = '#8fa6b8';
      ctx.lineWidth = 2;
      rr(ctx, -14, -2, 28, 25, 8);
      ctx.fill();
      ctx.stroke();
      // Suit stripes
      ctx.fillStyle = '#ff6b9d';
      ctx.fillRect(-13, 6, 26, 4);
      // Squirrel head inside glass dome
      ctx.fillStyle = '#b57b4c';
      ctx.beginPath();
      ctx.arc(0, -14, 12, 0, Math.PI * 2);
      ctx.fill();
      // Ears
      ctx.beginPath();
      ctx.arc(-8, -23, 4.5, 0, Math.PI * 2);
      ctx.arc(8, -23, 4.5, 0, Math.PI * 2);
      ctx.fill();
      // Eyes & buck teeth
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(-4, -15, 3.2, 0, Math.PI * 2);
      ctx.arc(4, -15, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111';
      ctx.beginPath();
      ctx.arc(-3.5, -15, 1.6, 0, Math.PI * 2);
      ctx.arc(4.5, -15, 1.6, 0, Math.PI * 2);
      ctx.fill();
      // Glass air helmet
      ctx.fillStyle = 'rgba(180,238,255,0.28)';
      ctx.strokeStyle = '#9ee2ff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, -14, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Pink flower on helmet
      ctx.fillStyle = '#ff5ca8';
      ctx.beginPath();
      ctx.arc(14, -26, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffe066';
      ctx.beginPath();
      ctx.arc(14, -26, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === 'squidward') {
      // Squidward — Piercing Clarinet Sonic Wave
      // Tentacle legs
      ctx.strokeStyle = '#6db5aa';
      ctx.lineWidth = 4.5;
      for (var tl = -1; tl <= 1; tl++) {
        ctx.beginPath();
        ctx.moveTo(tl * 7, 14);
        ctx.quadraticCurveTo(tl * 11, 22, tl * 9, 27);
        ctx.stroke();
      }
      // Brown shirt
      ctx.fillStyle = '#9c6639';
      rr(ctx, -12, 0, 24, 16, 5);
      ctx.fill();
      // Bulbous teal head
      ctx.fillStyle = '#7ec4b8';
      ctx.strokeStyle = '#4e8a80';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, -17, 16, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Half-lidded unimpressed eyes
      ctx.fillStyle = '#fff59d';
      ctx.beginPath();
      ctx.ellipse(-5, -14, 4.5, 5, 0, 0, Math.PI * 2);
      ctx.ellipse(5, -14, 4.5, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8b1e1e';
      ctx.fillRect(-6, -15, 2.5, 3);
      ctx.fillRect(4, -15, 2.5, 3);
      ctx.fillStyle = '#7ec4b8';
      ctx.fillRect(-10, -20, 20, 5);
      // Big drooping nose
      ctx.fillStyle = '#7ec4b8';
      ctx.beginPath();
      ctx.ellipse(1, -6, 5, 9, 0.1, 0, Math.PI * 2);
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
      ctx.arc(28, 7, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === 'gary') {
      // Gary — Ground Slime Trap
      // Slime spike trail
      ctx.fillStyle = 'rgba(80,235,195,0.55)';
      ctx.beginPath();
      ctx.ellipse(0, 18, 34, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#b9f6ca';
      for (var sp = -24; sp <= 24; sp += 12) {
        ctx.beginPath();
        ctx.moveTo(sp - 4, 20); ctx.lineTo(sp, 10); ctx.lineTo(sp + 4, 20);
        ctx.closePath();
        ctx.fill();
      }
      // Snail body
      ctx.fillStyle = '#6ec6f5';
      ctx.beginPath();
      ctx.ellipse(4, 13, 20, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      // Pink spiral shell
      ctx.fillStyle = '#f48fb1';
      ctx.strokeStyle = '#ad1457';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(-5, 2, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#7e57c2';
      ctx.beginPath();
      ctx.arc(-10, -2, 3, 0, Math.PI * 2);
      ctx.arc(-1, -5, 2.5, 0, Math.PI * 2);
      ctx.arc(-4, 5, 3, 0, Math.PI * 2);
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
      ctx.arc(18, -7, 4.2, 0, Math.PI * 2);
      ctx.arc(25, -5, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e53935';
      ctx.beginPath();
      ctx.arc(19, -7, 2, 0, Math.PI * 2);
      ctx.arc(26, -5, 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === 'rockmine') {
      // Patrick's Rock Mine
      var armed = st.armed !== false;
      ctx.fillStyle = '#6d4c41';
      ctx.strokeStyle = '#3e2723';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, armed ? 16 : 22, armed ? 22 : 16, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (armed) {
        // Blinking warning antenna
        ctx.strokeStyle = '#cfd8dc';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(0, -6); ctx.lineTo(0, -18);
        ctx.stroke();
        ctx.fillStyle = Math.sin(t * 10) > 0 ? '#ff3d00' : '#ffea00';
        ctx.beginPath();
        ctx.arc(0, -20, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (id === 'jellybomb') {
      // Shock Jellyfish — Instant 3x3 electric blast
      var pulse = 1 + Math.sin(t * 16) * 0.12;
      ctx.scale(pulse, pulse);
      // Electric aura
      ctx.strokeStyle = 'rgba(130,230,255,0.85)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, -4, 28, 0, Math.PI * 2);
      ctx.stroke();
      // Tentacles
      ctx.strokeStyle = '#e040fb';
      ctx.lineWidth = 3;
      for (var jt = -2; jt <= 2; jt++) {
        ctx.beginPath();
        ctx.moveTo(jt * 6, 4);
        ctx.quadraticCurveTo(jt * 8 + Math.sin(t * 12 + jt) * 5, 16, jt * 6, 26);
        ctx.stroke();
      }
      // Bell dome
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
      ctx.arc(-7, -5, 4, 0, Math.PI * 2);
      ctx.arc(6, -7, 3.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (id === 'larry') {
      // Larry the Lobster — Heavy Melee Puncher
      // Buff torso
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
      // Blue swim trunks
      ctx.fillStyle = '#1e88e5';
      ctx.fillRect(-13, 12, 26, 10);
      // Head + sunglasses
      ctx.fillStyle = '#e53935';
      ctx.beginPath();
      ctx.arc(0, -21, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111';
      ctx.fillRect(-9, -24, 8, 5);
      ctx.fillRect(1, -24, 8, 5);
      // Huge flexing claws
      var punchOff = st.punch ? st.punch * 18 : 0;
      ctx.fillStyle = '#c62828';
      ctx.beginPath();
      ctx.ellipse(-22, -4, 9, 12, -0.3, 0, Math.PI * 2);
      ctx.ellipse(22 + punchOff, -4, 11, 13, 0.3, 0, Math.PI * 2);
      ctx.fill();
      // White bandage tape
      ctx.fillStyle = '#fff';
      ctx.fillRect(15 + punchOff, -8, 12, 4);
    } else if (id === 'grill') {
      // Krusty Grill — Ignites passing bubbles/patties
      // Metal stove base
      ctx.fillStyle = '#78909c';
      ctx.strokeStyle = '#37474f';
      ctx.lineWidth = 2.2;
      rr(ctx, -22, -2, 44, 26, 5);
      ctx.fill();
      ctx.stroke();
      // Knobs
      ctx.fillStyle = '#263238';
      ctx.beginPath();
      ctx.arc(-11, 10, 4, 0, Math.PI * 2);
      ctx.arc(0, 10, 4, 0, Math.PI * 2);
      ctx.arc(11, 10, 4, 0, Math.PI * 2);
      ctx.fill();
      // Sizzling flames on top
      var fl = Math.sin(t * 14) * 3;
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

    ctx.restore();
  }

  function drawZombie(ctx, type, x, y, s, t, z) {
    z = z || {};
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);

    if (z.flash > 0) {
      ctx.filter = 'brightness(1.5)';
    } else if (z.slow > 0) {
      ctx.filter = 'hue-rotate(155deg) saturate(1.3)';
    }

    var shamble = Math.sin(t * (z.rage ? 12 : 5.5) + (z.seed || 0));
    var bob = Math.abs(shamble) * 3;

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    ctx.beginPath();
    ctx.ellipse(0, 29, 22, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(0, -bob);

    if (type === 'mech') {
      // Giant Plankton Mech Boss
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
      // Glass dome cockpit with Plankton inside!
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
      ctx.ellipse(0, -30, 5, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffeb3b';
      ctx.beginPath();
      ctx.arc(-1, -32, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d50000';
      ctx.beginPath();
      ctx.arc(-1, -32, 1.5, 0, Math.PI * 2);
      ctx.fill();
      // Giant robotic claws
      ctx.fillStyle = '#37474f';
      ctx.beginPath();
      ctx.arc(-30, -4, 11, 0, Math.PI * 2);
      ctx.arc(28, -6, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    // Standard humanoid sea-zombie base
    // Legs
    ctx.strokeStyle = '#385c4f';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-6, 12); ctx.lineTo(-9 - shamble * 5, 27);
    ctx.moveTo(6, 12); ctx.lineTo(9 + shamble * 5, 27);
    ctx.stroke();

    // Surfboard for Surfer Zombie (before vault)
    if (type === 'surfer' && !z.vaulted) {
      ctx.fillStyle = '#ffca28';
      ctx.strokeStyle = '#e65100';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 27, 28, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Torso (tattered sailor/pirate shirt)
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
    ctx.ellipse(0, -19, 13, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glowing zombie eyes
    ctx.fillStyle = z.rage ? '#ff1744' : '#ffeb3b';
    ctx.beginPath();
    ctx.arc(-5, -20, 3.6, 0, Math.PI * 2);
    ctx.arc(3, -20, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.arc(-6, -20, 1.5, 0, Math.PI * 2);
    ctx.arc(2, -20, 1.4, 0, Math.PI * 2);
    ctx.fill();

    // Mouth
    ctx.fillStyle = '#3e1f1f';
    ctx.fillRect(-7, -13, 10, 4);

    // Armor pieces (only draw while armor > 0)
    var hasArmor = z.armor == null ? true : z.armor > 0;
    if (hasArmor) {
      if (type === 'conch') {
        // Pink-orange spiral conch helmet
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
        // Metallic Chum Bucket on head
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
        // Pirate football helmet
        ctx.fillStyle = '#c62828';
        ctx.strokeStyle = '#ffd54f';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(0, -22, 16, Math.PI * 0.9, Math.PI * 2.1);
        ctx.fill();
        ctx.stroke();
        // Face guard
        ctx.strokeStyle = '#cfd8dc';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-15, -18); ctx.lineTo(-4, -15);
        ctx.moveTo(-15, -13); ctx.lineTo(-4, -12);
        ctx.stroke();
      } else if (type === 'paperfish') {
        // Soggy newspaper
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
        // Heavy bolted metal Chum Bucket door shield
        ctx.fillStyle = '#78909c';
        ctx.strokeStyle = '#263238';
        ctx.lineWidth = 2.4;
        rr(ctx, -28, -22, 14, 42, 3);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#cfd8dc';
        ctx.beginPath();
        ctx.arc(-21, -14, 2, 0, Math.PI * 2);
        ctx.arc(-21, 12, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  function drawProjectile(ctx, p, t) {
    ctx.save();
    ctx.translate(p.x, p.y);
    if (p.kind === 'bubble') {
      ctx.fillStyle = 'rgba(130,235,255,0.68)';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.arc(-3, -3, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'ice') {
      ctx.fillStyle = 'rgba(90,210,255,0.88)';
      ctx.strokeStyle = '#e1f5fe';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(-4, -1, 8, 2);
      ctx.fillRect(-1, -4, 2, 8);
    } else if (p.kind === 'patty') {
      // Golden Krabby Patty shot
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
    } else if (p.kind === 'fire') {
      // Ignited blazing patty/bubble from Krusty Grill!
      ctx.fillStyle = 'rgba(255,100,0,0.4)';
      ctx.beginPath();
      ctx.arc(-5, 0, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ff5722';
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffeb3b';
      ctx.beginPath();
      ctx.arc(2, 0, 6, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'acorn') {
      ctx.rotate(t * 14);
      ctx.fillStyle = '#8d5524';
      ctx.beginPath();
      ctx.ellipse(0, 2, 7, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5d3a1a';
      ctx.beginPath();
      ctx.arc(0, -3, 7.5, Math.PI, 0);
      ctx.fill();
    } else if (p.kind === 'sonic') {
      // Squidward piercing clarinet sonic wave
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
    ctx.restore();
  }

  function drawEnergy(ctx, e, t) {
    ctx.save();
    ctx.translate(e.x, e.y + Math.sin(t * 5 + e.id) * 3);
    var pulse = 1 + Math.sin(t * 7 + e.id) * 0.06;
    ctx.scale(pulse, pulse);
    if (e.life < 2.2) {
      ctx.globalAlpha = 0.45 + 0.55 * Math.abs(Math.sin(t * 12));
    }
    // Outer glowing bubble
    var grad = ctx.createRadialGradient(-5, -6, 3, 0, 0, 23);
    grad.addColorStop(0, 'rgba(255,255,220,0.95)');
    grad.addColorStop(0.65, 'rgba(255,213,79,0.55)');
    grad.addColorStop(1, 'rgba(255,179,0,0.18)');
    ctx.fillStyle = grad;
    ctx.strokeStyle = '#fff59d';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Mini Krabby Patty inside!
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
    if (e.val && e.val > 25) {
      ctx.fillStyle = '#0a2540';
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(-14, 11, 28, 13, 6) : ctx.fillRect(-14, 11, 28, 13);
      ctx.fill();
      ctx.fillStyle = '#ffeb3b';
      ctx.font = '800 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('+' + e.val, 0, 21);
    }
    ctx.restore();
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
