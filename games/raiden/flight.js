// Original twin-engine fighters and a tiled coastal height field. Bake detail once, scroll at runtime.
const FlightArt = (() => {
  const tau = Math.PI * 2;
  function sprite(w, h) {
    const el = document.createElement('canvas');
    el.width = w;
    el.height = h;
    return el.getContext('2d');
  }
  const paint = (c, col, points) => {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
    c.closePath();
    c.fill();
  };
  function jet(color, dark, trim) {
    const c = sprite(256, 288);
    c.translate(128, 144);
    c.scale(4, 4);
    const metal = c.createLinearGradient(-6, 0, 6, 0);
    ['#334761', '#f7ffff', '#afc0cd', '#50617b'].forEach((s, i) => metal.addColorStop(i / 3, s));
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      paint(c, '#122538', [0, -27, 4, -14, 8, -10, 9, -6, 26, 9, 26, 14, 10, 10, 16, 21, 6, 20, 0, 17]);
      paint(c, dark, [3, -12, 25, 9, 25, 13, 6, 9]);
      paint(c, color, [5, -11, 25, 9, 21, 10, 6, 7]);
      paint(c, trim, [11, -4, 17, 2, 16, 8, 13, 7]);
      paint(c, '#e7f4f6', [6, -10, 25, 9, 23, 9, 6, -8]);
      paint(c, '#253747', [9, 3, 21, 9, 10, 7]);
      paint(c, color, [5, 5, 15, 19, 5, 17]);
      c.fillStyle = '#1a2c3c';
      c.fillRect(4, 9, 5, 10);
      c.fillStyle = '#80868e';
      c.fillRect(4, 15, 5, 2);
      c.fillStyle = '#e9feff';
      c.fillRect(5, 17, 3, 1);
      paint(c, side < 0 ? '#e1f6ff' : '#92aabb', [3, -12, 8, -8, 10, 12, 3, 14]);
      paint(c, '#293b50', [4, -9, 7, -7, 8, -3, 4, -4]);
      paint(c, dark, [5, 4, 11, 10, 12, 19, 6, 13]);
      paint(c, color, [6, 3, 10, 10, 11, 16, 7, 12]);
      c.fillStyle = trim;
      c.fillRect(24, 6, 1.5, 6);
      c.fillStyle = '#faf8d2';
      c.fillRect(24, 5, 1.5, 2);
      c.restore();
    }
    paint(c, metal, [0, -30, 3, -20, 6, 5, 4, 15, 0, 19, -4, 15, -6, 5, -3, -20]);
    paint(c, color, [0, -29, 2.2, -19, 4, 3, 0, 14, -4, 3, -2.2, -19]);
    paint(c, '#132c46', [0, -19, 3, -12, 2, 0, 0, 3, -2, 0, -3, -12]);
    const glass = c.createLinearGradient(0, -18, 1, -1);
    glass.addColorStop(0, '#ffffff');
    glass.addColorStop(0.36, '#49e2fd');
    glass.addColorStop(1, '#154883');
    paint(c, glass, [0, -18, 2.45, -12, 1.55, -3, -1.55, -3, -2.45, -12]);
    paint(c, '#f8faff', [-0.6, -16, -1.9, -11, -0.8, -6]);
    c.fillStyle = '#ffe6aa';
    c.fillRect(-0.7, 5, 1.4, 6);
    return c.canvas;
  }
  const craft = [
    jet('#fb3526', '#9c1a22', '#ffdb68'),
    jet('#168bfa', '#253398', '#9cf6ff'),
    jet('#818e99', '#344863', '#ff5726'),
    jet('#8c67c5', '#482969', '#ffd654'),
  ];
  function makeWhiteMask(src) {
    const c = sprite(src.width, src.height);
    c.drawImage(src, 0, 0);
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = '#fff5e0';
    c.fillRect(0, 0, src.width, src.height);
    return c.canvas;
  }
  const craftFlash = craft.map(makeWhiteMask);
  // 预烘焙尾焰渐变
  const flameNormal = (() => {
    const g = sprite(16, 48).createLinearGradient(0, 0, 0, 48);
    g.addColorStop(0, '#fff'); g.addColorStop(0.23, '#ffd558'); g.addColorStop(1, '#ff391300');
    return g;
  })();
  const flameBoost = (() => {
    const g = sprite(16, 48).createLinearGradient(0, 0, 0, 48);
    g.addColorStop(0, '#fff'); g.addColorStop(0.23, '#34ffff'); g.addColorStop(1, '#18cfff00');
    return g;
  })();
  function fighter(c, x, y, bank, id, scale, time, angle = 0, hit = false, boost = false) {
    c.save();
    c.translate(x, y);
    c.rotate(angle + bank * 0.115);
    c.scale(scale * (1 - Math.abs(bank) * 0.27), scale);
    const len = (boost ? 34 : 17) + Math.sin(time * 58) * 4;
    const fg = boost ? flameBoost : flameNormal;
    for (const i of [-1, 1]) {
      const a = i * 6.5;
      c.save();
      c.translate(a, 17);
      c.scale(1, len / 32);
      paint(c, fg, [-2.5, 0, 2.5, 0, bank * 5, 34]);
      c.restore();
      paint(c, '#ffffffd0', [a - 1.6, 17, a + 1.6, 17, a, 19 + len * 0.54]);
      if (scale >= 1)
        paint(c, '#efffff44', [i * 24, 10, i * 26, 10, i * 25 + bank * 20, 55 + Math.abs(bank) * 29]);
    }
    c.drawImage(craft[id], -32, -36, 64, 72);
    if (hit) {
      c.globalAlpha = 0.72;
      c.drawImage(craftFlash[id], -32, -36, 64, 72);
      c.globalAlpha = 1;
    }
    c.restore();
  }

  function bakeHeavyBody(carrier) {
    const c = sprite(170, 120);
    c.translate(85, 60);
    const trim = carrier ? '#ff9837' : '#d5422b';
    const steel = c.createLinearGradient(-14, 0, 14, 0);
    ['#303b45', '#b9c6c5', '#7b8d92', '#213344'].forEach((v, i) => steel.addColorStop(i / 3, v));
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      paint(c, '#192c38', [4, 18, 63, 1, 73, -11, 70, -17, 6, -15]);
      paint(c, '#768884', [4, 15, 64, -1, 71, -13, 8, -11]);
      paint(c, '#9fb4b5', [7, 14, 65, -3, 66, -6, 10, 8]);
      paint(c, trim, [61, -14, 71, -14, 67, -4, 60, -1]);
      paint(c, '#384a58', [3, -26, 32, -41, 31, -47, 4, -42]);
      paint(c, trim, [5, -27, 25, -37, 30, -45, 8, -37]);
      for (const x of [24, 48]) {
        c.save();
        c.translate(x, 14 - x * 0.22);
        c.fillStyle = steel;
        c.beginPath();
        c.ellipse(0, -6, 7, 17, 0, 0, tau);
        c.fill();
        c.fillStyle = '#263239';
        c.fillRect(-7, 2, 14, 6);
        c.fillStyle = trim;
        c.fillRect(-6, 7, 12, 2);
        c.restore();
      }
      c.restore();
    }
    paint(c, steel, [0, -49, -8, -31, -14, 15, -9, 37, 0, 46, 9, 37, 14, 15, 8, -31]);
    paint(c, '#19354c', [-10, 28, 0, 23, 10, 28, 7, 35, 0, 39, -7, 35]);
    paint(c, '#82def4', [-8, 29, -1, 26, -1, 35, -6, 33]);
    paint(c, '#5894bc', [8, 29, 1, 26, 1, 35, 6, 33]);
    c.fillStyle = trim;
    c.fillRect(-10, -15, 20, 5);
    return c.canvas;
  }
  const heavySpr = [bakeHeavyBody(false), bakeHeavyBody(true)];
  const heavyFlash = heavySpr.map(makeWhiteMask);
  function heavy(c, carrier, time, hit) {
    c.save();
    if (carrier) c.scale(0.54, 0.62);
    const idx = carrier ? 1 : 0;
    c.drawImage(heavySpr[idx], -85, -60);
    if (hit) {
      c.globalAlpha = 0.65;
      c.drawImage(heavyFlash[idx], -85, -60);
      c.globalAlpha = 1;
    }
    const ry = Math.sin(time * 56) * 2;
    c.strokeStyle = '#13202e';
    c.lineWidth = 2;
    c.beginPath();
    for (const side of [-1, 1]) {
      for (const x of [24, 48]) {
        const rx = side * x, cy = 24 - x * 0.22;
        c.moveTo(rx - 13, cy + ry); c.lineTo(rx + 13, cy - ry);
      }
    }
    c.stroke();
    c.fillStyle = carrier ? '#a8ff5f' : '#ff5242';
    c.beginPath();
    c.arc(0, 3, 4 + Math.sin(time * 9), 0, tau);
    c.fill();
    c.restore();
  }
  let sea;
  function coast() {
    // 0.5x 降采样生成后绘制放大，首帧海岸线生成耗时直降 75%
    const w = 240,
      h = 720,
      c = sprite(w, h),
      img = c.createImageData(w, h);
    let seed = 157;
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const fields = [60, 24, 8, 3, 1].map((s) => {
      const nx = w / s,
        ny = h / s,
        values = Float32Array.from({ length: nx * ny }, rand);
      return (x, y) => {
        const fx = x / s,
          fy = y / s,
          i = Math.floor(fx),
          j = Math.floor(fy),
          a = fx - i,
          b = fy - j;
        const row = (k) => values[k * nx + i] * (1 - a) + values[k * nx + ((i + 1) % nx)] * a;
        return row(j) * (1 - b) + row((j + 1) % ny) * b;
      };
    });
    const bands = [
      [0, 8, 45, 76],
      [0.32, 14, 78, 110],
      [0.47, 14, 120, 141],
      [0.515, 73, 181, 176],
      [0.54, 207, 238, 216],
      [0.548, 211, 183, 130],
      [0.57, 132, 141, 81],
      [0.61, 51, 111, 68],
      [0.73, 29, 67, 59],
      [1.5, 46, 58, 50],
    ];
    const prev = new Float32Array(w);
    for (let y = 0; y < h; y++) {
      let left = 0;
      for (let x = 0; x < w; x++) {
        const n =
          fields[0](x, y) * 0.48 +
          fields[1](x, y) * 0.23 +
          fields[2](x, y) * 0.102 +
          fields[3](x, y) * 0.061 +
          fields[4](x, y) * 0.033;
        const level = n + 0.13 * Math.cos((tau * x) / w + Math.sin((tau * y) / h) * 1.6) - 0.043;
        let i = 1;
        while (bands[i][0] < level) i++;
        const u = bands[i - 1],
          v = bands[i],
          a = Math.max(0, (level - u[0]) / (v[0] - u[0]));
        const grain = (rand() - 0.5) * (level > 0.53 ? 33 : 11);
        const light =
          level > 0.55 && y && x ? Math.min(60, Math.max(-60, (level * 2 - prev[x] - left) * 930)) : 0;
        left = prev[x] = level;
        const pixel = (y * w + x) * 4;
        for (let j = 0; j < 3; j++) img.data[pixel + j] = u[j + 1] * (1 - a) + v[j + 1] * a + grain + light;
        img.data[pixel + 3] = 255;
      }
    }
    c.putImageData(img, 0, 0);
    return c.canvas;
  }
  const GLINT_COLS = ['rgba(223,254,255,0.06)', 'rgba(223,254,255,0.12)', 'rgba(223,254,255,0.19)'];
  function ocean(c, offset, time) {
    if (!sea) sea = coast();
    const sh = 1440;
    const top = Math.floor(offset % sh);
    c.drawImage(sea, 0, top - sh, 480, sh);
    c.drawImage(sea, 0, top, 480, sh);
    // 240 条海面波光按 3 档透明度合批填充，避免每帧 240 次字符串拼接与 fillStyle 切换
    for (let b = 0; b < 3; b++) {
      c.fillStyle = GLINT_COLS[b];
      c.beginPath();
      for (let i = b; i < 240; i += 3) {
        const y = (i * 173 + offset) % 720,
          x = (i * 97 + Math.sin(i) * 72 + 480) % 480;
        c.rect(x, y, 2 + (i % 8), 0.9);
      }
      c.fill();
    }
  }
  return { fighter, ocean, heavy, craft };
})();
