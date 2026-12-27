// A 416px logical battlefield. All sprites and terrain are drawn on a pixel grid.
const BattleArt = (() => {
  const { H, N, core } = BattleMaps;
  const palette = [
    ['#44443c', '#545448', '#302f2e', '#805040', '#b56342', '#ffb76c', '#62943e'],
    ['#314737', '#415e3d', '#1e332d', '#704432', '#ae6b3e', '#f9b065', '#72af46'],
    ['#554038', '#674f40', '#352927', '#813934', '#c75033', '#ff9956', '#739039'],
    ['#46546a', '#526683', '#303b4d', '#754543', '#ab6557', '#efb083', '#6ea5a1'],
    ['#42394a', '#53465e', '#302738', '#764040', '#b45451', '#fd9c6d', '#6f9843'],
  ];
  const paint = [
    ['#ffd249', '#b27323', '#fff49d'],
    ['#60e9df', '#22948e', '#cafbe0'],
    ['#b5c1c9', '#526479', '#e8f3ed'],
    ['#ff8565', '#a34037', '#ffd798'],
    ['#b69aff', '#724ea0', '#f6d6ff'],
    ['#9396ab', '#4d4a6a', '#ffcc85'],
    ['#ffce8d', '#b15e43', '#ffeeae'],
    ['#fa4a40', '#921e28', '#ffb044'],
  ];
  const dark = '#121b25',
    ivory = '#fff2bb';
  function hash(n) {
    return ((Math.imul(n ^ 317481, 1597334677) >>> 0) % 7919) / 7919;
  }
  function render(canvas) {
    let g = canvas.getContext('2d');
    let treeCv = null, treeKey = '', lampGrad = null;
    g.imageSmoothingEnabled = false;
    function box(x, y, w, h, c) {
      g.fillStyle = c;
      g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    }
    function label(s, x, y, size, color = ivory) {
      g.font = '900 ' + size + 'px monospace';
      g.textAlign = 'center';
      g.fillStyle = '#0a131e';
      g.fillText(s, x + 1, y + 2);
      g.fillStyle = color;
      g.fillText(s, x, y);
    }
    function circle(x, y, r, c, w = 1) {
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.strokeStyle = c;
      g.lineWidth = w;
      g.stroke();
    }
    function corners(x, y, r, c) {
      for (const a of [-1, 1])
        for (const b of [-1, 1]) {
          box(x + a * r, y + b * r, -a * 6, 2 * b, c);
          box(x + a * r, y + b * r, 2 * a, -b * 6, c);
        }
    }
    const ground = document.createElement('canvas');
    ground.width = ground.height = 416;
    let lastChapter = -1;
    function terrain(ch) {
      if (ch === lastChapter) return;
      lastChapter = ch;
      const c = palette[ch],
        ctx = ground.getContext('2d');
      ctx.fillStyle = c[0];
      ctx.fillRect(0, 0, 416, 416);
      for (let i = 0; i < 169; i++) {
        let x = (i % 13) * 32,
          y = Math.floor(i / 13) * 32;
        ctx.fillStyle = '#080f191c';
        ctx.fillRect(x, y, 32, 1);
        ctx.fillRect(x, y, 1, 32);
        for (let j = 0; j < 23; j++) {
          const k = i * 29 + j * 73;
          ctx.fillStyle = j % 3 === 0 ? c[1] : c[2];
          ctx.globalAlpha = 0.55;
          ctx.fillRect(
            x + Math.floor(hash(k) * 31),
            y + Math.floor(hash(k + 8) * 31),
            1 + Math.floor(hash(k + 62) * 4),
            j % 3 ? 1 : 2,
          );
        }
        ctx.globalAlpha = 1;
        if (hash(i) < 0.1) {
          ctx.fillStyle = '#16213233';
          ctx.fillRect(x + 5, y + 3, 4, 24);
          ctx.fillRect(x + 23, y + 3, 4, 24);
        }
      }
    }
    function tile(x, y, k, c, t, i) {
      if (k === 1) {
        box(x, y, 16, 16, '#381f21');
        for (let j = 0; j < 3; j++) {
          let w = j === 1 ? 7 : 15;
          for (let a = 0; a < 15; a += w + 1) {
            box(x + a, y + j * 5, w, 4, c[4]);
            box(x + a, y + j * 5, w, 1, c[5]);
            box(x + a, y + j * 5 + 3, w, 1, c[3]);
            if ((i + j) % 3 === 0) box(x + a + 2, y + j * 5 + 1, 3, 2, c[3]);
          }
        }
      } else if (k === 2) {
        box(x, y, 16, 16, '#1a2431');
        box(x, y, 15, 14, '#d7e6e5');
        box(x + 2, y + 2, 13, 13, '#586775');
        box(x + 2, y + 2, 11, 10, '#8a9eab');
        box(x + 4, y + 4, 7, 6, '#748593');
        box(x + 3, y + 3, 2, 2, '#faffed');
        box(x + 10, y + 10, 2, 2, '#3e546b');
      } else if (k === 3) {
        box(x, y, 16, 16, '#245576');
        box(x, y + 1, 16, 13, '#2979a2');
        for (let j = 0; j < 3; j++) {
          let a = Math.round(Math.sin(i + t * 3 + j * 4) * 3);
          box(x + 4 + a, y + j * 5 + 2, 7, 1, '#78d5de');
          box(x + 2 - a, y + j * 5 + 3, 5, 1, '#184d80');
        }
      } else if (k === 4) {
        box(x, y + 2, 16, 14, '#19352c');
        for (let j = 0; j < 9; j++) {
          let u = x + Math.floor(hash(173 * i + j * 23) * 13),
            v = y + Math.floor(hash(i * 13 + j * 5) * 11);
          box(u - 1, v + 3, 6, 6, '#153727');
          box(u, v + 1, 5, 6, '#3d7539');
          box(u, v, 4, 4, c[6]);
          box(u, v, 3, 1, '#b6d468');
        }
      } else if (k === 5) {
        box(x, y, 16, 16, '#72b6d6');
        box(x, y, 15, 15, '#9edcec');
        for (let a = 0; a < 6; a++) box(x + a * 2, y + 12 - a * 2, 5, 2, '#ccf1f9');
      }
    }
    function tank(o, t) {
      let [main, shadow, light] = paint[o.kind < 0 ? o.id : o.kind + 2];
      const boss = o.kind === 5;
      const x = Math.round(o.x * 32 + 16),
        y = Math.round(o.y * 32 + 16);
      if (o.hit > 0) main = light = '#fff';
      if (o.elite && Math.floor(t * 6) % 2 === 0) main = '#ff4947';
      g.save();
      g.translate(x, y);
      box(-13, -9, 28, 26, '#0a0f1ccc');
      g.rotate((o.d * Math.PI) / 2);
      if (boss) g.scale(1.22, 1.22);
      for (let s of [-1, 1]) {
        let u = s < 0 ? -13 : 6;
        box(u, -13, 7, 27, dark);
        box(u + 1, -12, 5, 25, shadow);
        for (let i = 0; i < 6; i++) {
          let v = -12 + i * 4 + (Math.floor(o.roll * 30) % 4);
          box(u + 1, v, 5, 2, '#26323b');
          box(u + 1, v, 4, 1, '#869598');
        }
        box(u + 1, -12, 5, 3, main);
        box(u + 2, -12, 3, 2, ivory);
        box(u + 1, 10, 5, 2, main);
      }
      box(-8, -12, 16, 25, dark);
      box(-7, -11, 14, 22, shadow);
      box(-7, -11, 14, 17, main);
      box(-6, -11, 12, 2, light);
      box(-5, 8, 10, 2, dark);
      if (o.kind === 3 || boss) {
        box(-10, -7, 20, 16, dark);
        box(-9, -6, 18, 13, shadow);
        box(-9, -6, 18, 2, main);
      }
      const kick = o.recoil > 0 ? 3 : 0;
      for (const off of boss ? [-4, 4] : [0]) {
        box(off - 3, -18 + kick, 6, 14, dark);
        box(off - 2, -18 + kick, 4, 14, shadow);
        box(off - 2, -17 + kick, 2, 13, light);
        box(off - 3, -17 + kick, 6, 3, main);
      }
      box(-7, -6, 14, 13, dark);
      box(-6, -6, 12, 11, shadow);
      box(-6, -6, 11, 9, main);
      box(-5, -6, 9, 2, light);
      box(-6, -5, 2, 6, light);
      box(-3, -3, 6, 6, shadow);
      box(-2, -3, 4, 4, dark);
      if (o.kind === 4) {
        box(-9, -11, 3, 19, main);
        box(6, -11, 3, 19, main);
      }
      if (o.kind < 0) {
        box(-4, 2, 8, 2, light);
        box(-2, -2, 4, 2, '#f9ffe8');
      }
      g.restore();
      if (o.shield > 0) {
        circle(x, y, 16 + Math.sin(t * 12), o.kind < 0 ? '#71f6fa' : '#ff786b', 1.8);
      }
      if (o.kind < 0) {
        corners(x, y, 14, main);
        label('P' + (o.id + 1), x, y > 28 ? y - 17 : y + 25, 10, light);
      } else if (o.max > 1) {
        box(x - 12, y + 12, 24, 4, dark);
        box(x - 11, y + 13, (22 * o.hp) / o.max, 2, boss ? '#ff572e' : '#ffc155');
      }
    }
    function station(hp, max) {
      const x = 192,
        y = 384;
      box(x, y, 32, 32, '#0e1b25');
      box(x + 2, y + 2, 28, 28, hp ? '#2d5961' : '#5a3028');
      corners(x + 15, y + 15, 13, hp ? '#f3c857' : '#ff6056');
      box(x + 14, y + 6, 4, 17, ivory);
      box(x + 10, y + 21, 12, 3, ivory);
      for (let s of [-1, 1]) {
        box(x + 15 + s * 6, y + 9, 2, 7, '#96ffca');
        box(x + 15 + s * 9, y + 7, 2, 11, '#96ffca');
      }
      for (let n = 0; n < max; n++)
        box(x + 4 + (n * 24) / max, y + 26, 24 / max - 1, 3, n < hp ? '#6affaf' : '#a44d35');
    }
    function draw(game, t, fx = [], editor = false) {
      const { map, chapter: ch } = game,
        c = palette[ch];
      terrain(ch);
      g.drawImage(ground, 0, 0);
      for (let i of [...BattleMaps.ports, ...BattleMaps.starts]) {
        const x = (i % 13) * 32 + 16,
          y = Math.floor(i / 13) * 32 + 16;
        corners(x, y, 12, i < 13 ? '#ae5741' : '#b9b162');
        if (editor) label(i < 13 ? '▼' : i === 160 ? '1' : '2', x, y + 4, 13);
      }
      const drawTrees = () => {
        let sig = ch + ':' + map.length;
        for (let i = 0; i < map.length; i++) if (map[i] === 4) sig += ',' + i;
        if (treeCv && treeKey === sig) { g.drawImage(treeCv, 0, 0); return; }
        treeKey = sig;
        if (!treeCv) { treeCv = document.createElement('canvas'); treeCv.width = 416; treeCv.height = 416; }
        const prev = g, tg = treeCv.getContext('2d');
        tg.clearRect(0, 0, 416, 416);
        g = tg;
        for (let i = 0; i < map.length; i++) {
          if (map[i] !== 4) continue;
          tile((i % H) * 16, Math.floor(i / H) * 16, 4, c, 0, i);
        }
        g = prev;
        g.drawImage(treeCv, 0, 0);
      };
      const layer = (trees) => {
        if (trees) { drawTrees(); return; }
        for (let i = 0; i < map.length; i++) {
          let k = map[i];
          if (!k || k === 4) continue;
          const x = (i % H) * 16,
            y = Math.floor(i / H) * 16;
          if (k === 1 || k === 2) box(x + 2, y + 2, 16, 17, '#140f1688');
          tile(x, y, k, c, t, i);
        }
      };
      layer(false);
      station(game.base, game.baseMax);
      if (editor) {
        layer(true);
        for (let i = 0; i < 416; i += 16) {
          box(i, 0, 1, 416, '#fffdcb29');
          box(0, i, 416, 1, '#fffdcb29');
        }
        return;
      }
      if (game.spawn) {
        let p = game.spawn;
        corners(p.x * 32 + 16, p.y * 32 + 16, 6 + Math.floor(p.ttl * 8), '#ff9567');
        label('!', p.x * 32 + 16, p.y * 32 + 21, 16);
      }
      for (const o of [...game.enemies, ...game.players]) if (o.hp > 0) tank(o, t);
      g.globalAlpha = 0.72;
      layer(true);
      g.globalAlpha = 1;
      if (game.night) {
        box(0, 0, 416, 416, '#06153266');
        for (const p of game.alive) {
          g.save();
          g.translate(16 + p.x * 32, 16 + p.y * 32);
          g.rotate((p.d * Math.PI) / 2);
          if (!lampGrad) {
            lampGrad = g.createLinearGradient(0, 0, 0, -170);
            lampGrad.addColorStop(0, '#fff4b95c');
            lampGrad.addColorStop(1, '#fff5bb00');
          }
          g.fillStyle = lampGrad;
          g.beginPath();
          g.moveTo(-9, -9);
          g.lineTo(-56, -170);
          g.lineTo(56, -170);
          g.lineTo(9, -9);
          g.fill();
          g.restore();
        }
      }
      if (game.freeze > 0) box(0, 0, 416, 416, '#5cd9ff29');
      for (const p of game.items) {
        if (p.ttl < 3 && Math.floor(t * 6) % 2) continue;
        const x = p.x * 32 + 16,
          y = p.y * 32 + 16 + Math.sin(t * 5) * 2;
        box(x - 11, y - 11, 22, 22, dark);
        box(x - 9, y - 9, 18, 18, '#127066');
        corners(x, y, 10, '#b7ffc4');
        label(
          { star: '★', life: '1UP', shield: 'S', repair: '+', ice: 'II', bomb: 'B' }[p.key],
          x,
          y + 5,
          p.key === 'life' ? 10 : 15,
        );
      }
      for (const s of game.strikes) {
        const x = s.x * 32 + 16,
          y = s.y * 32 + 16;
        box(x - 16, y - 16, 32, 32, '#ff312955');
        circle(x, y, 15, '#ff3f24', 2);
        circle(x, y, s.ttl * 9, '#ffef89');
        label('!', x, y + 5, 15);
      }
      for (const b of game.bullets) {
        const x = b.x * 32 + 16,
          y = b.y * 32 + 16,
          ally = b.owner.kind < 0;
        box(x - 2 - b.dx * 0.68, y - 2 - b.dy * 0.68, 4, 4, ally ? '#ffd34d99' : '#ff4938bf');
        box(x - 3, y - 3, 6, 6, ally ? '#ffb918' : '#ff4118');
        box(x - 2, y - 2, 4, 4, ally ? '#fffebe' : '#ffb187');
      }
      for (const p of fx) {
        const { age, x, y } = p;
        if (p.text) {
          g.globalAlpha = Math.min(1, (p.life - age) * 4);
          label(p.text, x, y - age * 22, 12, p.color);
        } else if (p.ring) circle(x, y, age * p.ring, p.color, 2);
        else
          box(
            x + age * p.vx,
            y + age * p.vy + age * age * 55,
            Math.max(1, p.size * (1 - age / p.life)),
            Math.max(1, p.size * (1 - age / p.life)),
            p.color,
          );
        g.globalAlpha = 1;
      }
      if (game.baseGrace > 1.26) box(0, 0, 416, 416, '#ff413528');
    }
    return draw;
  }
  return { render };
})();
