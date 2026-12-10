/* 海绵宝宝大战僵尸 · 比奇堡保卫战 — 核心游戏引擎 */
(function () {
  'use strict';

  var W = 1120, H = 660;
  var GRID = { x: 166, y: 128, cw: 98, ch: 100, rows: 5, cols: 9 };
  var D = window.SBZ_DATA;
  var ART = window.SBZ_ART;
  var AUD = window.SBZ_AUDIO;
  var $ = KIT.$;
  var T = KIT.T;
  var STORE = KIT.store('sbz');

  var canvas = $('c');
  var frame = $('frame');
  var ctx = (function () {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    var c = canvas.getContext('2d', { alpha: false }) || canvas.getContext('2d');
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    return c;
  })();

  // Persistent settings & progress
  var prog = STORE.get('prog', { unlocked: 1, stars: {}, endlessBest: 0 });
  var prefs = STORE.get('prefs', {
    diff: 'normal',
    deck: D.DEFAULT_DECK.slice(),
    auto: false,
    hp: true,
    hints: true
  });
  if (prefs.hints === undefined) prefs.hints = true;

  // Validate deck
  if (!Array.isArray(prefs.deck) || !prefs.deck.length) prefs.deck = D.DEFAULT_DECK.slice();
  prefs.deck = prefs.deck.filter(function (id) { return !!D.DEF_MAP[id]; }).slice(0, 9);

  // Game runtime state
  var state = 'menu'; // 'menu' | 'deck' | 'play' | 'pause' | 'end'
  var mode = 'adv';   // 'adv' | 'endless'
  var curLevelIdx = 0;
  var pendingStart = null; // { mode, levelIdx }
  var t = 0;
  var speedMult = 1;
  var energy = 150;
  var energyCollected = 0;
  var kills = 0;
  var elapsed = 0;

  var selectedSlot = -1;
  var shovelOn = false;
  var hoverCell = null;
  var pointerPos = null;

  var CAT_COLOR = {
    sun:    '#ffd54f',
    shoot:  '#4fc3f7',
    pierce: '#ce93d8',
    wall:   '#ff8a9e',
    melee:  '#ff7043',
    ground: '#69f0ae',
    trap:   '#ffb74d',
    bomb:   '#f06292',
    buff:   '#ff9100',
    zombie: '#ff5252',
    menu:   '#4dd0e1'
  };

  var defenders = [];
  var zombies = [];
  var projectiles = [];
  var energies = [];
  var boats = [];
  var reefs = [];
  var cooldowns = {};

  // Pre-allocated particle object pool (zero GC, hard cap prevents frame drops in big battles)
  var MAX_PARTICLES = 180;
  var particlePool = new Array(MAX_PARTICLES);
  for (var _pi = 0; _pi < MAX_PARTICLES; _pi++) {
    particlePool[_pi] = { x: 0, y: 0, vx: 0, vy: 0, r: 4, color: '#fff', life: 0, maxLife: 0.7 };
  }
  var particleCount = 0;

  // O(1) grid occupancy & per-row spatial buckets
  var defenderGrid = [[], [], [], [], []];
  var reefGrid = [[], [], [], [], []];
  var zombiesByRow = [[], [], [], [], []];
  var defendersByRow = [[], [], [], [], []];
  var grillsByRow = [[], [], [], [], []];
  var laneMaxZombieX = [-1e9, -1e9, -1e9, -1e9, -1e9];
  var renderDirty = true;

  var waveIdx = 0;
  var totalWaves = 10;
  var waveTimer = 0;
  var spawnQueue = [];
  var skyTimer = 5;
  var banner = null; // { text, timer, color }
  var nextUid = 1;

  // Responsive overlay scale (--sbz-s)
  function syncScale() {
    if (!frame) return;
    var s = frame.clientWidth / W;
    frame.style.setProperty('--sbz-s', String(s));
    renderDirty = true;
  }
  window.addEventListener('resize', syncScale);
  syncScale();

  function saveProg() { STORE.set('prog', prog); }
  function savePrefs() { STORE.set('prefs', prefs); }

  function tileCenter(row, col) {
    return {
      x: GRID.x + col * GRID.cw + GRID.cw / 2,
      y: GRID.y + row * GRID.ch + GRID.ch / 2
    };
  }

  function clearOccupancyGrids() {
    for (var r = 0; r < GRID.rows; r++) {
      defenderGrid[r].length = 0;
      reefGrid[r].length = 0;
    }
  }

  function hasReef(row, col) {
    return !!(reefGrid[row] && reefGrid[row][col]);
  }

  function defenderAt(row, col) {
    return (defenderGrid[row] && defenderGrid[row][col]) || null;
  }

  function rebuildRowBuckets() {
    for (var r = 0; r < GRID.rows; r++) {
      zombiesByRow[r].length = 0;
      defendersByRow[r].length = 0;
      grillsByRow[r].length = 0;
      laneMaxZombieX[r] = -1e9;
    }
    for (var i = 0; i < zombies.length; i++) {
      var z = zombies[i];
      if (z.hp <= 0) continue;
      zombiesByRow[z.row].push(z);
      if (z.x <= W + 10 && z.x > laneMaxZombieX[z.row]) {
        laneMaxZombieX[z.row] = z.x;
      }
    }
    for (var j = 0; j < defenders.length; j++) {
      var d = defenders[j];
      if (d.hp <= 0) continue;
      defendersByRow[d.row].push(d);
      if (d.id === 'grill') grillsByRow[d.row].push(d);
    }
  }

  function showBanner(text, color) {
    banner = { text: text, timer: 2.8, color: color || '#ffeb3b' };
  }

  function spawnParticles(x, y, color, count, speed) {
    var baseSp = speed || 120;
    for (var i = 0; i < count; i++) {
      var slot;
      if (particleCount < MAX_PARTICLES) {
        slot = particlePool[particleCount++];
      } else {
        // Reuse an older slot cleanly without allocating
        slot = particlePool[(nextUid++ * 7) % MAX_PARTICLES];
      }
      var a = Math.random() * Math.PI * 2;
      var sp = (0.35 + Math.random() * 0.85) * baseSp;
      slot.x = x;
      slot.y = y;
      slot.vx = Math.cos(a) * sp;
      slot.vy = Math.sin(a) * sp - 25;
      slot.r = 3 + Math.random() * 4.5;
      slot.color = color;
      slot.life = 0.35 + Math.random() * 0.35;
      slot.maxLife = 0.7;
    }
  }

  function spawnEnergy(x, y, targetY, val) {
    energies.push({
      id: nextUid++,
      x: x, y: y,
      targetY: targetY,
      val: val || 25,
      life: 11,
      collecting: false
    });
  }

  function collectEnergy(e) {
    if (e.collecting) return;
    e.collecting = true;
    AUD.sfx('energy');
  }

  function startMatch(m, lvIdx) {
    AUD.ensure();
    AUD.startBgm();
    mode = m;
    curLevelIdx = lvIdx || 0;
    if (mode === 'endless') {
      GRID.cols = 15; GRID.cw = 60; GRID.x = 160;
    } else {
      GRID.cols = 12; GRID.cw = 75; GRID.x = 160;
    }
    var diff = D.DIFF[prefs.diff] || D.DIFF.normal;
    var lv = D.LEVELS[curLevelIdx] || D.LEVELS[0];

    state = 'play';
    speedMult = 1;
    energy = diff.startEnergy;
    energyCollected = 0;
    kills = 0;
    elapsed = 0;
    selectedSlot = -1;
    shovelOn = false;

    defenders = [];
    zombies = [];
    projectiles = [];
    energies = [];
    particleCount = 0;
    cooldowns = {};
    spawnQueue = [];
    banner = null;
    clearOccupancyGrids();

    // Boats (one per lane)
    boats = [];
    for (var r = 0; r < GRID.rows; r++) {
      boats.push({ row: r, x: 116, active: false, used: false });
    }

    // Reef obstacles for levels 4 & 5
    reefs = [];
    var reefCount = mode === 'adv' ? (lv.reefs || 0) : 0;
    for (var ri = 0; ri < reefCount; ri++) {
      var tries = 0;
      while (tries < 30) {
        tries++;
        var rr = Math.floor(Math.random() * GRID.rows);
        var minC = Math.floor(GRID.cols * 0.5);
        var cc = minC + Math.floor(Math.random() * (GRID.cols - minC));
        if (!hasReef(rr, cc)) {
          reefs.push({ row: rr, col: cc });
          reefGrid[rr][cc] = true;
          break;
        }
      }
    }

    waveIdx = 0;
    totalWaves = mode === 'adv' ? lv.waves : 0;
    waveTimer = 11; // initial prep time
    skyTimer = 2.25;
    renderDirty = true;

    hideAllScreens();
    updateSideMini();
  }

  function queueWave() {
    waveIdx++;
    var entries = [];
    var huge = false;
    var hasMech = false;

    if (mode === 'adv') {
      var lv = D.LEVELS[curLevelIdx];
      var tbl = lv.table[waveIdx - 1] || [];
      entries = tbl;
      huge = lv.huge.indexOf(waveIdx) >= 0;
    } else {
      var gen = D.genEndlessWave(waveIdx);
      entries = gen.list;
      huge = gen.huge;
    }

    var flat = [];
    for (var i = 0; i < entries.length; i++) {
      var type = entries[i][0], cnt = entries[i][1];
      if (type === 'mech') hasMech = true;
      for (var c = 0; c < cnt; c++) flat.push(type);
    }
    // Shuffle
    for (var s = flat.length - 1; s > 0; s--) {
      var j = Math.floor(Math.random() * (s + 1));
      var tmp = flat[s]; flat[s] = flat[j]; flat[j] = tmp;
    }

    var spread = huge ? 6.5 : 9.0;
    for (var k = 0; k < flat.length; k++) {
      spawnQueue.push({
        type: flat[k],
        delay: (k / Math.max(1, flat.length)) * spread + Math.random() * 0.8
      });
    }

    if (hasMech) {
      showBanner(T('bossWave'), '#ff7043');
      AUD.sfx('wave');
    } else if (mode === 'adv' && waveIdx === totalWaves) {
      showBanner(T('finalWave'), '#ff5252');
      AUD.sfx('wave');
    } else if (huge) {
      showBanner(T('hugeWave'), '#ffca28');
      AUD.sfx('wave');
    }

    waveTimer = huge ? 22 : 16.5;
  }

  function spawnZombie(type, row, xOverride) {
    var spec = D.ZOMBIES[type] || D.ZOMBIES.seaweed;
    var diff = D.DIFF[prefs.diff] || D.DIFF.normal;
    var endlessScale = mode === 'endless' ? (1 + Math.max(0, waveIdx - 4) * 0.06) : 1;
    var hp = Math.round(spec.hp * diff.hp * endlessScale);
    var armor = Math.round((spec.armor || 0) * diff.hp * endlessScale);
    var r = row != null ? row : Math.floor(Math.random() * GRID.rows);
    var zObj = {
      id: nextUid++,
      type: type,
      row: r,
      x: xOverride != null ? xOverride : (W + 25 + Math.random() * 35),
      y: GRID.y + r * GRID.ch + GRID.ch / 2,
      hp: hp,
      maxHp: hp,
      armor: armor,
      maxArmor: armor,
      armorType: spec.armorType || null,
      speed: spec.speed * diff.speed,
      run: spec.run ? spec.run * diff.speed : 0,
      rageSpeed: spec.rageSpeed ? spec.rageSpeed * diff.speed : 0,
      scale: spec.scale || 1,
      giant: !!spec.giant,
      throwImp: !!spec.throwImp,
      impThrown: false,
      vault: !!spec.vault,
      vaulted: false,
      vaultTimer: 0,
      rage: false,
      slow: 0,
      flash: 0,
      chompCd: 0,
      seed: Math.random() * 10
    };
    zombies.push(zObj);
    if (zombiesByRow[r]) zombiesByRow[r].push(zObj);
    if (zObj.x <= W + 10 && zObj.x > laneMaxZombieX[r]) laneMaxZombieX[r] = zObj.x;
  }

  function plantDefender(id, row, col) {
    var spec = D.DEF_MAP[id];
    if (!spec) return false;
    if (energy < spec.cost) return false;
    if ((cooldowns[id] || 0) > 0) return false;
    if (hasReef(row, col) || defenderAt(row, col)) return false;

    energy -= spec.cost;
    cooldowns[id] = spec.cd;
    AUD.sfx('plant');

    var pos = tileCenter(row, col);
    spawnParticles(pos.x, pos.y + 10, '#a7f3ff', 10, 90);

    var defObj;
    if (id === 'jellybomb') {
      // Instant 3x3 electric blast after brief 0.35s charge!
      defObj = {
        id: id, row: row, col: col, x: pos.x, y: pos.y,
        hp: spec.hp, maxHp: spec.hp, hpRatio: 1,
        timer: 0.35, seed: Math.random() * 6, flash: 0, recoil: 0
      };
    } else {
      defObj = {
        id: id, row: row, col: col, x: pos.x, y: pos.y,
        hp: spec.hp, maxHp: spec.hp, hpRatio: 1,
        timer: id === 'krabs' ? 7 : (id === 'rockmine' ? 10 : 0.4),
        armed: id !== 'rockmine',
        burst: 0,
        burstTimer: 0,
        glow: 0,
        punch: 0,
        flash: 0,
        recoil: 0,
        seed: Math.random() * 6
      };
    }
    defenders.push(defObj);
    defenderGrid[row][col] = defObj;

    selectedSlot = -1;
    return true;
  }

  function damageZombie(z, dmg, opt) {
    opt = opt || {};
    z.flash = 0.12;
    if (opt.chill) z.slow = Math.max(z.slow, 4.5);

    // Shield/armor absorption unless pierce (Squidward sonic wave) or ground (Gary)
    if (z.armor > 0 && !(opt.pierce && z.armorType === 'door') && !opt.ignoreArmor) {
      z.armor -= dmg;
      if (z.armor < 0) {
        z.hp += z.armor;
        z.armor = 0;
      }
      if (z.armor <= 0 && z.armorType === 'paper' && !z.rage) {
        z.rage = true;
        spawnParticles(z.x - 16, z.y - 10, '#eceff1', 12, 110);
      }
      AUD.sfx(z.armor > 0 && (z.armorType === 'bucket' || z.armorType === 'door' || z.armorType === 'helmet') ? 'armor' : 'hit');
    } else {
      z.hp -= dmg;
      AUD.sfx('hit');
    }

    // Giant Plankton Mech throws Chum Imp below 50% HP
    if (z.throwImp && !z.impThrown && z.hp > 0 && z.hp <= z.maxHp * 0.5 && z.x > GRID.x + 260) {
      z.impThrown = true;
      var dropX = Math.max(GRID.x + 140, z.x - 240);
      spawnZombie('chumimp', z.row, dropX);
      spawnParticles(dropX, z.y, '#80cbc4', 14, 120);
    }
  }

  function hasZombieInLane(row, minX) {
    return laneMaxZombieX[row] >= minX;
  }

  function update(dt) {
    if (state !== 'play') return;
    dt *= speedMult;
    t += dt;
    elapsed += dt;

    if (banner) {
      banner.timer -= dt;
      if (banner.timer <= 0) banner = null;
    }

    // Cooldowns
    for (var cid in cooldowns) {
      if (cooldowns[cid] > 0) cooldowns[cid] = Math.max(0, cooldowns[cid] - dt);
    }

    // Sky Krabby Energy drops
    var lv = D.LEVELS[curLevelIdx] || D.LEVELS[0];
    var diff = D.DIFF[prefs.diff] || D.DIFF.normal;
    var energyVal = mode === 'endless' ? 50 : 25;
    skyTimer -= dt;
    if (skyTimer <= 0) {
      var range = mode === 'adv' ? lv.skyEnergy : [8.5, 13];
      skyTimer = (range[0] + Math.random() * (range[1] - range[0])) * 0.5 / diff.energy;
      for (var sk = 0; sk < 2; sk++) {
        var sx = GRID.x + 50 + Math.random() * (GRID.cols * GRID.cw - 100);
        var ty = GRID.y + 50 + Math.random() * (GRID.rows * GRID.ch - 100);
        spawnEnergy(sx, 78, ty, energyVal);
      }
    }

    // Wave progression
    if (spawnQueue.length > 0) {
      for (var sq = spawnQueue.length - 1; sq >= 0; sq--) {
        spawnQueue[sq].delay -= dt;
        if (spawnQueue[sq].delay <= 0) {
          spawnZombie(spawnQueue[sq].type);
          spawnQueue.splice(sq, 1);
        }
      }
    } else {
      var canNext = mode === 'endless' || waveIdx < totalWaves;
      if (canNext) {
        waveTimer -= dt;
        // Speed up next wave if seafloor is completely clear after wave 1
        if (waveIdx > 0 && zombies.length === 0 && waveTimer > 2.5) {
          waveTimer = 2.5;
        }
        if (waveTimer <= 0) queueWave();
      } else if (zombies.length === 0) {
        // Adventure level victory!
        finishMatch(true);
        return;
      }
    }

    // Build per-row spatial buckets once per tick
    rebuildRowBuckets();

    // Update defenders
    for (var di = defenders.length - 1; di >= 0; di--) {
      var d = defenders[di];
      if (d.flash > 0) d.flash -= dt;
      if (d.recoil > 0) d.recoil = Math.max(0, d.recoil - dt * 5);
      if (d.punch > 0) d.punch = Math.max(0, d.punch - dt * 6);
      if (d.glow > 0) d.glow = Math.max(0, d.glow - dt);

      if (d.hp <= 0) {
        spawnParticles(d.x, d.y, '#ffe082', 12, 100);
        if (defenderGrid[d.row] && defenderGrid[d.row][d.col] === d) {
          defenderGrid[d.row][d.col] = null;
        }
        defenders.splice(di, 1);
        continue;
      }

      if (d.id === 'krabs') {
        d.timer -= dt;
        if (d.timer <= 1.2) d.glow = 1;
        if (d.timer <= 0) {
          d.timer = 20 / diff.energy;
          spawnEnergy(d.x - 16 + (Math.random() * 8 - 4), d.y - 12, d.y + 16, energyVal);
          spawnEnergy(d.x + 16 + (Math.random() * 8 - 4), d.y - 12, d.y + 16, energyVal);
          spawnParticles(d.x, d.y - 16, '#ffd54f', 12, 70);
        }
      } else if (d.id === 'spongebob' || d.id === 'icesponge' || d.id === 'chefsponge') {
        d.timer -= dt;
        if (d.burst > 0) {
          d.burstTimer -= dt;
          if (d.burstTimer <= 0) {
            d.burst--;
            d.recoil = 1;
            projectiles.push({
              kind: 'patty', row: d.row, x: d.x + 26, y: d.y - 6,
              vx: 360, dmg: 24, hitIds: []
            });
            AUD.sfx('bubble');
          }
        }
        if (d.timer <= 0 && hasZombieInLane(d.row, d.x - 10)) {
          d.timer = d.id === 'spongebob' ? 1.38 : 1.45;
          d.recoil = 1;
          var pk = d.id === 'icesponge' ? 'ice' : (d.id === 'chefsponge' ? 'patty' : 'bubble');
          projectiles.push({
            kind: pk, row: d.row, x: d.x + 26, y: d.y - 6,
            vx: 360, dmg: pk === 'ice' ? 22 : 24, chill: pk === 'ice', hitIds: []
          });
          AUD.sfx(pk === 'ice' ? 'ice' : 'bubble');
          if (d.id === 'chefsponge') {
            d.burst = 1;
            d.burstTimer = 0.16;
          }
        }
      } else if (d.id === 'sandy') {
        d.timer -= dt;
        var hasAny = hasZombieInLane(d.row, d.x - 10) ||
                     (d.row > 0 && hasZombieInLane(d.row - 1, d.x - 10)) ||
                     (d.row < GRID.rows - 1 && hasZombieInLane(d.row + 1, d.x - 10));
        if (d.timer <= 0 && hasAny) {
          d.timer = 1.48;
          d.recoil = 1;
          for (var dr = -1; dr <= 1; dr++) {
            var nr = d.row + dr;
            if (nr >= 0 && nr < GRID.rows) {
              projectiles.push({
                kind: 'acorn', row: nr, x: d.x + 24, y: GRID.y + nr * GRID.ch + GRID.ch / 2 - 6,
                vx: 350, dmg: 22, hitIds: []
              });
            }
          }
          AUD.sfx('bubble');
        }
      } else if (d.id === 'squidward') {
        d.timer -= dt;
        if (d.timer <= 0 && hasZombieInLane(d.row, d.x - 10)) {
          d.timer = 1.95;
          d.recoil = 1;
          projectiles.push({
            kind: 'sonic', row: d.row, x: d.x + 30, y: d.y - 4,
            vx: 310, dmg: 30, pierce: true, hitIds: []
          });
          AUD.sfx('clarinet');
        }
      } else if (d.id === 'gary') {
        d.timer -= dt;
        if (d.timer <= 0) {
          d.timer = 0.45;
          var gRow = zombiesByRow[d.row];
          for (var gi = 0; gi < gRow.length; gi++) {
            var gz = gRow[gi];
            if (gz.hp > 0 && Math.abs(gz.x - d.x) < GRID.cw * 0.45) {
              damageZombie(gz, 13, { ignoreArmor: true });
              gz.slow = Math.max(gz.slow, 0.8);
            }
          }
        }
      } else if (d.id === 'rockmine') {
        if (!d.armed) {
          d.timer -= dt;
          if (d.timer <= 0) {
            d.armed = true;
            spawnParticles(d.x, d.y, '#ffea00', 8, 70);
          }
        } else {
          var mRow = zombiesByRow[d.row];
          for (var mi = 0; mi < mRow.length; mi++) {
            var mz = mRow[mi];
            if (mz.hp > 0 && Math.abs(mz.x - d.x) < GRID.cw * 0.42) {
              // Boom!
              AUD.sfx('boom');
              spawnParticles(d.x, d.y, '#ff6d00', 24, 200);
              spawnParticles(d.x, d.y, '#8d6e63', 16, 160);
              for (var mj = 0; mj < mRow.length; mj++) {
                var tz = mRow[mj];
                if (tz.hp > 0 && Math.abs(tz.x - d.x) < 88) {
                  damageZombie(tz, 1800, { ignoreArmor: true });
                }
              }
              d.hp = 0;
              break;
            }
          }
        }
      } else if (d.id === 'jellybomb') {
        d.timer -= dt;
        if (d.timer <= 0) {
          AUD.sfx('zap');
          spawnParticles(d.x, d.y, '#e040fb', 28, 240);
          spawnParticles(d.x, d.y, '#80d8ff', 22, 220);
          for (var ji = 0; ji < zombies.length; ji++) {
            var jz = zombies[ji];
            if (jz.hp <= 0) continue;
            var dx = jz.x - d.x, dy = jz.y - d.y;
            if (dx * dx + dy * dy <= 165 * 165) {
              damageZombie(jz, 1800, { ignoreArmor: true });
            }
          }
          d.hp = 0;
        }
      } else if (d.id === 'larry') {
        d.timer -= dt;
        if (d.timer <= 0) {
          var target = null, bestDist = 115;
          var lRow = zombiesByRow[d.row];
          for (var li = 0; li < lRow.length; li++) {
            var lz = lRow[li];
            if (lz.hp > 0 && lz.x >= d.x - 16 && lz.x - d.x < bestDist) {
              bestDist = lz.x - d.x;
              target = lz;
            }
          }
          if (target) {
            d.timer = 1.1;
            d.punch = 1;
            damageZombie(target, 130);
            if (!target.giant) target.x += 12;
            AUD.sfx('punch');
            spawnParticles(target.x - 10, target.y, '#ff8a65', 8, 110);
          }
        }
      }
    }

    // Update projectiles (only scan same-row grills & zombies)
    for (var pi = projectiles.length - 1; pi >= 0; pi--) {
      var p = projectiles[pi];
      p.x += p.vx * dt;
      if (p.x > W + 40) {
        projectiles.splice(pi, 1);
        continue;
      }

      // Krusty Grill ignition check (same-row grills only)
      if (!p.grilled && (p.kind === 'bubble' || p.kind === 'patty' || p.kind === 'ice')) {
        var rGrills = grillsByRow[p.row];
        for (var gi2 = 0; gi2 < rGrills.length; gi2++) {
          var gr = rGrills[gi2];
          if (gr.hp > 0 && Math.abs(p.x - gr.x) < 20) {
            p.grilled = true;
            if (p.kind === 'ice') {
              p.kind = 'bubble';
              p.chill = false;
            } else {
              p.kind = 'fire';
              p.dmg = Math.round(p.dmg * 2);
              p.splash = true;
              AUD.sfx('fire');
              spawnParticles(p.x, p.y, '#ff9100', 5, 80);
            }
            break;
          }
        }
      }

      // Hit zombies (same row only)
      var hit = false;
      var pRowZ = zombiesByRow[p.row];
      for (var zi = 0; zi < pRowZ.length; zi++) {
        var z = pRowZ[zi];
        if (z.hp <= 0) continue;
        if (p.hitIds.length && p.hitIds.indexOf(z.id) >= 0) continue;
        if (Math.abs(p.x - z.x) < 28 * z.scale) {
          damageZombie(z, p.dmg, { chill: p.chill, pierce: p.pierce });
          p.hitIds.push(z.id);

          if (p.splash) {
            spawnParticles(p.x, p.y, '#ff6d00', 10, 130);
            for (var si = 0; si < pRowZ.length; si++) {
              var sz = pRowZ[si];
              if (sz.id !== z.id && sz.hp > 0 && Math.abs(sz.x - z.x) < 70) {
                damageZombie(sz, Math.round(p.dmg * 0.45));
              }
            }
          } else {
            spawnParticles(p.x, p.y, p.kind === 'ice' ? '#80d8ff' : (p.kind === 'sonic' ? '#ce93d8' : '#b3e5fc'), 4, 80);
          }

          if (!p.pierce) {
            hit = true;
            break;
          }
        }
      }
      if (hit) projectiles.splice(pi, 1);
    }

    // Update zombies
    for (var zj = zombies.length - 1; zj >= 0; zj--) {
      var zb = zombies[zj];
      if (zb.flash > 0) zb.flash -= dt;
      if (zb.slow > 0) zb.slow = Math.max(0, zb.slow - dt);

      if (zb.hp <= 0) {
        kills++;
        spawnParticles(zb.x, zb.y, '#66bb6a', 12, 120);
        zombies.splice(zj, 1);
        continue;
      }

      // Vault animation for Surfer Zombie
      if (zb.vaultTimer > 0) {
        zb.vaultTimer -= dt;
        zb.x -= 155 * dt;
        continue;
      }

      // Find blocking defender in front (same row only)
      var blocker = null;
      var zRowD = defendersByRow[zb.row];
      for (var bi = 0; bi < zRowD.length; bi++) {
        var bd = zRowD[bi];
        if (bd.hp <= 0) continue;
        if (bd.id === 'gary' && !zb.giant) continue; // normal zombies walk over Gary
        if (bd.id === 'jellybomb') continue;
        if (zb.x > bd.x - 10 && zb.x < bd.x + GRID.cw * 0.45) {
          blocker = bd;
          break;
        }
      }

      if (blocker) {
        if (zb.vault && !zb.vaulted) {
          zb.vaulted = true;
          zb.vaultTimer = 0.55;
          spawnParticles(zb.x, zb.y + 18, '#ffca28', 10, 100);
          continue;
        }
        zb.chompCd -= dt;
        if (zb.chompCd <= 0) {
          zb.chompCd = zb.giant ? 1.0 : 0.45;
          if (zb.giant) {
            blocker.hp = 0;
            AUD.sfx('boom');
            spawnParticles(blocker.x, blocker.y, '#ffcc80', 14, 130);
          } else {
            blocker.hp -= 24;
            blocker.flash = 0.1;
            AUD.sfx('chomp');
          }
        }
      } else {
        var spd = (zb.vault && !zb.vaulted && zb.run) ? zb.run : (zb.rage && zb.rageSpeed ? zb.rageSpeed : zb.speed);
        if (zb.slow > 0) spd *= 0.5;
        zb.x -= spd * dt;
      }

      // Boatmobile trigger or Loss check
      var boat = boats[zb.row];
      if (zb.x < 146 && boat && !boat.used && !boat.active) {
        boat.active = true;
        AUD.sfx('boat');
      }
      if (zb.x < 92 && (!boat || boat.used)) {
        finishMatch(false);
        return;
      }
    }

    // Update Boatmobiles (same row zombies only)
    for (var bti = 0; bti < boats.length; bti++) {
      var bt = boats[bti];
      if (!bt.active) continue;
      bt.x += 520 * dt;
      var btRowZ = zombiesByRow[bt.row];
      for (var zbi = 0; zbi < btRowZ.length; zbi++) {
        var bzz = btRowZ[zbi];
        if (bzz.hp > 0 && Math.abs(bzz.x - bt.x) < 42) {
          bzz.hp = 0;
          spawnParticles(bzz.x, bzz.y, '#ffca28', 10, 160);
        }
      }
      if (bt.x > W + 60) {
        bt.active = false;
        bt.used = true;
      }
    }

    // Update Krabby Energies
    for (var ei = energies.length - 1; ei >= 0; ei--) {
      var en = energies[ei];
      if (prefs.auto && !en.collecting && en.y >= en.targetY - 12) {
        collectEnergy(en);
      }
      if (en.collecting) {
        var dx = 56 - en.x, dy = 42 - en.y;
        var dist = Math.hypot(dx, dy);
        if (dist < 22) {
          energy += en.val;
          energyCollected += en.val;
          energies.splice(ei, 1);
          continue;
        }
        en.x += (dx / dist) * 760 * dt;
        en.y += (dy / dist) * 760 * dt;
      } else {
        if (en.y < en.targetY) en.y = Math.min(en.targetY, en.y + 144 * dt);
        en.life -= dt;
        if (en.life <= 0) energies.splice(ei, 1);
      }
    }

    // Update particles (in-place swap-remove, zero GC)
    for (var pti = particleCount - 1; pti >= 0; pti--) {
      var pt = particlePool[pti];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 180 * dt;
      pt.life -= dt;
      if (pt.life <= 0) {
        particleCount--;
        if (pti < particleCount) {
          var last = particlePool[particleCount];
          particlePool[pti] = last;
          particlePool[particleCount] = pt;
        }
      }
    }
  }

  // ---------------- HUD & Rendering ----------------
  var hudCache = null;
  var hudDeckKey = '';
  var HUD_ENERGY_ICON = { x: 58, y: 34, id: 0, life: 10, val: 0 };
  var EMPTY_ST = {};

  function getHudRects() {
    var key = prefs.deck.join(',');
    if (hudCache && hudDeckKey === key) return hudCache;
    var cards = [];
    var x0 = 114, y0 = 8, cw = 76, ch = 72, gap = 6;
    for (var i = 0; i < prefs.deck.length; i++) {
      cards.push({ id: prefs.deck[i], slot: i, x: x0 + i * (cw + gap), y: y0, w: cw, h: ch });
    }
    hudDeckKey = key;
    hudCache = {
      energy: { x: 12, y: 10, w: 92, h: 68 },
      cards: cards,
      shovel: { x: 866, y: 12, w: 66, h: 64 },
      auto:   { x: 938, y: 12, w: 66, h: 30 },
      speed:  { x: 938, y: 46, w: 66, h: 30 },
      hint:   { x: 1010, y: 12, w: 96, h: 30 },
      pause:  { x: 1010, y: 46, w: 96, h: 30 }
    };
    return hudCache;
  }

  function drawHud() {
    // Top bar backing
    ctx.save();
    ctx.fillStyle = 'rgba(11, 45, 72, 0.84)';
    ctx.fillRect(0, 0, W, 88);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(0, 86, W, 2);

    // Energy counter box
    ctx.fillStyle = '#154e75';
    ctx.strokeStyle = '#ffd54f';
    ctx.lineWidth = 2.5;
    roundRect(12, 10, 92, 68, 12);
    ctx.fill();
    ctx.stroke();

    // Mini Krabby Patty icon
    ART.drawEnergy(ctx, HUD_ENERGY_ICON, t * 0.5);
    ctx.fillStyle = '#fff9c4';
    ctx.font = '800 19px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(energy), 58, 71);

    var hud = getHudRects();

    // Defender seed cards
    for (var i = 0; i < hud.cards.length; i++) {
      var c = hud.cards[i];
      var spec = D.DEF_MAP[c.id];
      var cd = cooldowns[c.id] || 0;
      var afford = energy >= spec.cost;
      var sel = selectedSlot === i;
      var hov = pointerPos && hitRect(pointerPos, c);

      ctx.fillStyle = sel ? '#fff3b0' : (afford && cd <= 0 ? (hov ? '#ffffff' : '#e3f7ff') : '#4a6578');
      ctx.strokeStyle = sel ? '#ff9800' : (hov ? '#ffd54f' : (afford && cd <= 0 ? '#4fc3f7' : '#2f4554'));
      ctx.lineWidth = (sel || hov) ? 3 : 2;
      roundRect(c.x, c.y, c.w, c.h, 10);
      ctx.fill();
      ctx.stroke();

      // Portrait (backed by offscreen sprite cache)
      var dimCard = !afford || cd > 0;
      if (dimCard) ctx.globalAlpha = 0.5;
      ART.drawDefender(ctx, c.id, c.x + c.w / 2, c.y + 34, 0.62, 0, EMPTY_ST);
      if (dimCard) ctx.globalAlpha = 1;

      // Slot number
      ctx.fillStyle = 'rgba(12,42,66,0.65)';
      ctx.font = '700 10px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(String(i + 1), c.x + 5, c.y + 13);

      // Cost
      ctx.fillStyle = afford ? '#0e3c5c' : '#ffd54f';
      ctx.font = '800 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(spec.cost), c.x + c.w / 2, c.y + c.h - 5);

      // Cooldown curtain
      if (cd > 0) {
        var frac = Math.min(1, cd / spec.cd);
        ctx.fillStyle = 'rgba(10, 26, 40, 0.58)';
        roundRect(c.x, c.y, c.w, c.h * frac, 10);
        ctx.fill();
      }
    }

    // Shovel button
    var sh = hud.shovel;
    ctx.fillStyle = shovelOn ? '#ff7043' : '#1b5b82';
    ctx.strokeStyle = shovelOn ? '#fff59d' : '#58b8e8';
    ctx.lineWidth = 2;
    roundRect(sh.x, sh.y, sh.w, sh.h, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = '22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⛏️', sh.x + sh.w / 2, sh.y + 34);
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.fillText(T('shovel'), sh.x + sh.w / 2, sh.y + 54);

    // Auto-collect toggle
    var au = hud.auto;
    ctx.fillStyle = prefs.auto ? '#2e7d32' : '#1b5b82';
    ctx.strokeStyle = prefs.auto ? '#a5d6a7' : '#58b8e8';
    roundRect(au.x, au.y, au.w, au.h, 8);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.fillText(prefs.auto ? T('autoOn') : T('autoOff'), au.x + au.w / 2, au.y + 19);

    // Speed toggle
    var sp = hud.speed;
    ctx.fillStyle = speedMult > 1 ? '#f57c00' : '#1b5b82';
    ctx.strokeStyle = speedMult > 1 ? '#ffe082' : '#58b8e8';
    roundRect(sp.x, sp.y, sp.w, sp.h, 8);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = '800 13px system-ui, sans-serif';
    ctx.fillText(speedMult > 1 ? T('speed2') : T('speed1'), sp.x + sp.w / 2, sp.y + 20);

    // Hint toggle button (top-right)
    var hi = hud.hint;
    ctx.fillStyle = prefs.hints ? '#0e7490' : '#334e63';
    ctx.strokeStyle = prefs.hints ? '#67e8f9' : '#64748b';
    roundRect(hi.x, hi.y, hi.w, hi.h, 8);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = prefs.hints ? '#fff' : '#cbd5e1';
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.fillText((prefs.hints ? '💡 ' : '') + (prefs.hints ? T('hintOn') : T('hintOff')), hi.x + hi.w / 2, hi.y + 19);

    // Pause button
    var pa = hud.pause;
    ctx.fillStyle = '#1b5b82';
    ctx.strokeStyle = '#58b8e8';
    roundRect(pa.x, pa.y, pa.w, pa.h, 8);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.fillText('⏸ ' + (AMG.lang === 'zh' ? '暂停' : 'Pause'), pa.x + pa.w / 2, pa.y + 19);

    // Bottom Wave Progress Bar
    var bw = 270, bh = 14, bx = W - bw - 20, by = H - 22;
    ctx.fillStyle = 'rgba(10,34,54,0.75)';
    roundRect(bx - 120, by - 4, bw + 126, bh + 8, 8);
    ctx.fill();
    ctx.fillStyle = '#e1f5fe';
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(T('wave', Math.max(1, waveIdx), totalWaves), bx - 10, by + 11);

    ctx.fillStyle = '#193b52';
    roundRect(bx, by, bw, bh, 7);
    ctx.fill();
    var pct = mode === 'adv' ? (waveIdx / Math.max(1, totalWaves)) : ((waveIdx % 5 || (waveIdx ? 5 : 0)) / 5);
    ctx.fillStyle = '#4dd0e1';
    if (pct > 0) {
      roundRect(bx, by, Math.max(10, bw * Math.min(1, pct)), bh, 7);
      ctx.fill();
    }
    // Huge wave flag markers
    if (mode === 'adv') {
      var lv = D.LEVELS[curLevelIdx];
      for (var fi = 0; fi < lv.huge.length; fi++) {
        var fx = bx + (lv.huge[fi] / lv.waves) * bw;
        ctx.fillStyle = '#ff5252';
        ctx.fillRect(fx - 1, by - 4, 2, bh + 4);
        ctx.beginPath();
        ctx.moveTo(fx, by - 4); ctx.lineTo(fx + 9, by); ctx.lineTo(fx, by + 4);
        ctx.closePath(); ctx.fill();
      }
    }

    // Center Wave Announcement Banner
    if (banner) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, banner.timer * 1.4);
      ctx.fillStyle = 'rgba(10, 30, 50, 0.82)';
      roundRect(W / 2 - 260, 100, 520, 48, 14);
      ctx.fill();
      ctx.strokeStyle = banner.color;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.fillStyle = banner.color;
      ctx.font = '800 22px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(banner.text, W / 2, 132);
      ctx.restore();
    }

    ctx.restore();
  }

  function roundRect(x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function render() {
    var lv = D.LEVELS[curLevelIdx] || D.LEVELS[0];
    var scKey = mode === 'adv' ? lv.scene : 'krusty';
    ART.drawScene(ctx, W, H, GRID, scKey, t, reefs);

    if (state === 'menu' || state === 'deck') {
      // Friendly preview characters in background
      ART.drawDefender(ctx, 'spongebob', 270, 378, 1.0, t, {});
      ART.drawDefender(ctx, 'patrick', 370, 378, 1.0, t, {});
      ART.drawDefender(ctx, 'krabs', 270, 278, 1.0, t, {});
      ART.drawZombie(ctx, 'seaweed', 850, 378, 1.0, t, {});
      ART.drawZombie(ctx, 'chumbuck', 950, 278, 1.0, t, {});
      return;
    }

    var defScale = GRID.cw >= 98 ? 0.95 : (GRID.cw >= 75 ? 0.86 : 0.76);
    var zomScaleMult = GRID.cw >= 98 ? 1.0 : (GRID.cw >= 75 ? 0.9 : 0.82);

    // Hover placement preview
    if (hoverCell && (selectedSlot >= 0 || shovelOn)) {
      var hc = hoverCell;
      var tx = GRID.x + hc.col * GRID.cw;
      var ty = GRID.y + hc.row * GRID.ch;
      var valid = shovelOn ? !!defenderAt(hc.row, hc.col) : (!hasReef(hc.row, hc.col) && !defenderAt(hc.row, hc.col));
      ctx.fillStyle = valid ? 'rgba(130, 255, 190, 0.28)' : 'rgba(255, 80, 80, 0.28)';
      ctx.fillRect(tx + 2, ty + 2, GRID.cw - 4, GRID.ch - 4);
      if (!shovelOn && valid && selectedSlot >= 0) {
        ctx.save();
        ctx.globalAlpha = 0.55;
        ART.drawDefender(ctx, prefs.deck[selectedSlot], tx + GRID.cw / 2, ty + GRID.ch / 2, defScale, t, {});
        ctx.restore();
      }
    }

    // Boatmobiles
    for (var bi = 0; bi < boats.length; bi++) {
      var b = boats[bi];
      if (!b.used) {
        ART.drawBoatmobile(ctx, b.x, GRID.y + b.row * GRID.ch + GRID.ch / 2, b.active, t);
      }
    }

    // Draw row by row using pre-built spatial row buckets
    rebuildRowBuckets();
    for (var r = 0; r < GRID.rows; r++) {
      var rDefs = defendersByRow[r];
      // Ground defenders first (Gary)
      for (var di = 0; di < rDefs.length; di++) {
        var d = rDefs[di];
        if (d.id === 'gary') {
          ART.drawDefender(ctx, d.id, d.x, d.y, defScale, t, d);
        }
      }
      // Normal defenders (reuse defender object directly, zero per-frame allocation)
      for (var di2 = 0; di2 < rDefs.length; di2++) {
        var d2 = rDefs[di2];
        if (d2.id !== 'gary') {
          d2.hpRatio = d2.hp / d2.maxHp;
          ART.drawDefender(ctx, d2.id, d2.x, d2.y, defScale, t, d2);
          if (prefs.hp && d2.hp < d2.maxHp && d2.id !== 'jellybomb') {
            drawHpBar(d2.x, d2.y - 38 * defScale, 42 * defScale, d2.hpRatio, '#66bb6a');
          }
        }
      }
      // Zombies in this row
      var rZoms = zombiesByRow[r];
      for (var zi = 0; zi < rZoms.length; zi++) {
        var z = rZoms[zi];
        var jy = z.vaultTimer > 0 ? -Math.sin((z.vaultTimer / 0.55) * Math.PI) * 52 : 0;
        var zs = z.scale * zomScaleMult;
        ART.drawZombie(ctx, z.type, z.x, z.y + jy, zs, t, z);
        if (prefs.hp && (z.hp < z.maxHp || z.armor < z.maxArmor)) {
          var tot = z.maxHp + z.maxArmor;
          var cur = Math.max(0, z.hp) + Math.max(0, z.armor);
          drawHpBar(z.x, z.y - 44 * zs + jy, 44 * zs, cur / tot, '#ff5252');
        }
      }
    }

    // Projectiles
    for (var pi = 0; pi < projectiles.length; pi++) {
      ART.drawProjectile(ctx, projectiles[pi], t);
    }

    // Particles (no per-particle save/restore)
    if (particleCount > 0) {
      var lastColor = '';
      for (var pti = 0; pti < particleCount; pti++) {
        var pt = particlePool[pti];
        ctx.globalAlpha = pt.life > 0 ? (pt.life / pt.maxLife) : 0;
        if (pt.color !== lastColor) {
          ctx.fillStyle = pt.color;
          lastColor = pt.color;
        }
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // Collectible Krabby Energies
    for (var ei = 0; ei < energies.length; ei++) {
      ART.drawEnergy(ctx, energies[ei], t);
    }

    drawHud();
    drawCanvasTooltip();
  }

  function getCanvasHoverTip() {
    if (!pointerPos || state !== 'play') return null;
    var hud = getHudRects();

    // 1. Energy counter
    if (hitRect(pointerPos, hud.energy)) {
      return {
        ax: hud.energy.x + hud.energy.w / 2, ay: hud.energy.y + hud.energy.h + 10, below: true,
        title: T('tipEnergyTitle'), tag: String(energy), accent: '#ffd54f',
        desc: T('tipEnergyDesc'), meta: ''
      };
    }

    // 2. Top HUD Defender cards
    for (var i = 0; i < hud.cards.length; i++) {
      var c = hud.cards[i];
      if (hitRect(pointerPos, c)) {
        var spec = D.DEF_MAP[c.id];
        var cd = cooldowns[c.id] || 0;
        var meta = cd > 0
          ? T('tipCooling', cd.toFixed(1))
          : (energy < spec.cost ? T('tipNoEnergy', spec.cost - energy) : T('tipReady', i + 1));
        return {
          ax: c.x + c.w / 2, ay: c.y + c.h + 10, below: true,
          title: T('d_' + c.id),
          tag: T('cat_' + spec.cat),
          accent: CAT_COLOR[spec.cat] || '#4fc3f7',
          desc: T('d_' + c.id + '_desc'),
          meta: '🍔 ' + spec.cost + '  ·  ' + meta
        };
      }
    }

    // 3. HUD Menu Buttons
    if (hitRect(pointerPos, hud.shovel)) {
      return {
        ax: hud.shovel.x + hud.shovel.w / 2, ay: hud.shovel.y + hud.shovel.h + 10, below: true,
        title: '⛏️ ' + T('shovel'), tag: T('cat_menu'), accent: '#ff7043',
        desc: T('tipShovelDesc'), meta: ''
      };
    }
    if (hitRect(pointerPos, hud.auto)) {
      return {
        ax: hud.auto.x + hud.auto.w / 2, ay: 94, below: true,
        title: prefs.auto ? T('autoOn') : T('autoOff'), tag: T('cat_menu'), accent: '#66bb6a',
        desc: T('tipAutoDesc'), meta: ''
      };
    }
    if (hitRect(pointerPos, hud.speed)) {
      return {
        ax: hud.speed.x + hud.speed.w / 2, ay: hud.speed.y + hud.speed.h + 10, below: true,
        title: speedMult > 1 ? T('speed2') : T('speed1'), tag: T('cat_menu'), accent: '#ffb74d',
        desc: T('tipSpeedDesc'), meta: ''
      };
    }
    if (hitRect(pointerPos, hud.hint)) {
      return {
        ax: hud.hint.x + hud.hint.w / 2, ay: 94, below: true,
        title: '💡 ' + (prefs.hints ? T('hintOn') : T('hintOff')), tag: T('cat_menu'), accent: '#67e8f9',
        desc: T('tipHintDesc'), meta: ''
      };
    }
    if (hitRect(pointerPos, hud.pause)) {
      return {
        ax: hud.pause.x + hud.pause.w / 2, ay: 94, below: true,
        title: '⏸ ' + (AMG.lang === 'zh' ? '暂停' : 'Pause'), tag: T('cat_menu'), accent: '#4dd0e1',
        desc: T('tipPauseDesc'), meta: ''
      };
    }

    // 4. Hovered Zombie on seafloor
    for (var zi = zombies.length - 1; zi >= 0; zi--) {
      var z = zombies[zi];
      if (z.hp <= 0) continue;
      if (Math.abs(pointerPos.x - z.x) < 30 * z.scale && Math.abs(pointerPos.y - z.y) < 42 * z.scale) {
        var metaZ = T('tipHp', Math.max(0, Math.ceil(z.hp)), z.maxHp);
        if (z.maxArmor > 0) metaZ += '  ·  ' + T('tipArmor', Math.max(0, Math.ceil(z.armor)), z.maxArmor);
        return {
          ax: z.x, ay: z.y - 46 * z.scale, below: false,
          title: T('z_' + z.type), tag: T('cat_zombie'), accent: CAT_COLOR.zombie,
          desc: T('z_' + z.type + '_desc'), meta: metaZ
        };
      }
    }

    // 5. Hovered Deployed Defender on seafloor (when not actively placing another card)
    if (selectedSlot < 0 && !shovelOn && hoverCell) {
      var fd = defenderAt(hoverCell.row, hoverCell.col);
      if (fd) {
        var fspec = D.DEF_MAP[fd.id];
        return {
          ax: fd.x, ay: fd.y - 46, below: false,
          title: T('d_' + fd.id), tag: T('cat_' + fspec.cat), accent: CAT_COLOR[fspec.cat] || '#4fc3f7',
          desc: T('d_' + fd.id + '_desc'),
          meta: T('tipHp', Math.max(0, Math.ceil(fd.hp)), fd.maxHp)
        };
      }
    }

    return null;
  }

  var tipMeasureCache = { key: '', titleW: 0, tagW: 0, descW: 0, metaW: 0 };

  function drawCanvasTooltip() {
    if (!prefs.hints) return;
    var tip = getCanvasHoverTip();
    if (!tip) return;

    ctx.save();
    var mKey = tip.title + '|' + (tip.tag || '') + '|' + tip.desc + '|' + (tip.meta || '');
    var titleW, tagW, descW, metaW;
    if (tipMeasureCache.key === mKey) {
      titleW = tipMeasureCache.titleW;
      tagW = tipMeasureCache.tagW;
      descW = tipMeasureCache.descW;
      metaW = tipMeasureCache.metaW;
    } else {
      ctx.font = '800 15px system-ui, sans-serif';
      titleW = ctx.measureText(tip.title).width;
      ctx.font = '800 11px system-ui, sans-serif';
      tagW = tip.tag ? (ctx.measureText(tip.tag).width + 16) : 0;
      ctx.font = '600 13px system-ui, sans-serif';
      descW = ctx.measureText(tip.desc).width;
      ctx.font = '700 12px system-ui, sans-serif';
      metaW = tip.meta ? ctx.measureText(tip.meta).width : 0;
      tipMeasureCache.key = mKey;
      tipMeasureCache.titleW = titleW;
      tipMeasureCache.tagW = tagW;
      tipMeasureCache.descW = descW;
      tipMeasureCache.metaW = metaW;
    }

    var padX = 14, padY = 10;
    var boxW = Math.max(190, Math.min(340, Math.max(titleW + tagW + 14, descW, metaW) + padX * 2 + 6));
    var boxH = tip.meta ? 74 : 54;

    var bx = Math.max(10, Math.min(W - boxW - 10, tip.ax - boxW / 2));
    var by = tip.below ? tip.ay : (tip.ay - boxH);
    if (by < 92 && !tip.below) by = tip.ay + 66;
    if (by + boxH > H - 8) by = H - boxH - 8;

    // Lightweight soft shadow (replaces expensive per-frame ctx.shadowBlur)
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    roundRect(bx - 2, by + 4, boxW + 4, boxH + 4, 13);
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    roundRect(bx, by + 2, boxW, boxH + 2, 11);
    ctx.fill();

    // Dark high-contrast card
    ctx.fillStyle = 'rgba(10, 25, 42, 0.96)';
    roundRect(bx, by, boxW, boxH, 11);
    ctx.fill();

    ctx.strokeStyle = tip.accent;
    ctx.lineWidth = 1.6;
    roundRect(bx, by, boxW, boxH, 11);
    ctx.stroke();

    // Left colored accent bar
    ctx.fillStyle = tip.accent;
    roundRect(bx, by, 5, boxH, 3);
    ctx.fill();

    // Pointer triangle
    var triX = Math.max(bx + 16, Math.min(bx + boxW - 16, tip.ax));
    ctx.fillStyle = tip.accent;
    ctx.beginPath();
    if (tip.below) {
      ctx.moveTo(triX - 6, by); ctx.lineTo(triX + 6, by); ctx.lineTo(triX, by - 6);
    } else {
      ctx.moveTo(triX - 6, by + boxH); ctx.lineTo(triX + 6, by + boxH); ctx.lineTo(triX, by + boxH + 6);
    }
    ctx.closePath();
    ctx.fill();

    // Title
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.fillText(tip.title, bx + padX + 2, by + padY + 13);

    // Role / Category badge
    if (tip.tag) {
      var pillX = bx + padX + titleW + 10;
      var pillY = by + padY + 1;
      ctx.fillStyle = tip.accent;
      roundRect(pillX, pillY, tagW, 17, 8);
      ctx.fill();
      ctx.fillStyle = '#071929';
      ctx.font = '800 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(tip.tag, pillX + tagW / 2, pillY + 12.5);
    }

    // Description
    ctx.textAlign = 'left';
    ctx.fillStyle = '#dceefb';
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText(tip.desc, bx + padX + 2, by + padY + 35);

    // Meta line (cost / status / HP)
    if (tip.meta) {
      ctx.fillStyle = '#ffe082';
      ctx.font = '700 12px system-ui, sans-serif';
      ctx.fillText(tip.meta, bx + padX + 2, by + padY + 55);
    }

    ctx.restore();
  }

  function drawHpBar(x, y, w, ratio, color) {
    ratio = Math.max(0, Math.min(1, ratio));
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x - w / 2, y, w, 5);
    ctx.fillStyle = color;
    ctx.fillRect(x - w / 2, y, w * ratio, 5);
  }

  // ---------------- Pointer & Keyboard Input ----------------
  function hitRect(pt, r) {
    return pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h;
  }

  function cellAt(pt) {
    var c = Math.floor((pt.x - GRID.x) / GRID.cw);
    var r = Math.floor((pt.y - GRID.y) / GRID.ch);
    if (r >= 0 && r < GRID.rows && c >= 0 && c < GRID.cols) return { row: r, col: c };
    return null;
  }

  canvas.addEventListener('pointermove', function (e) {
    if (state !== 'play') return;
    var pt = KIT.point(canvas, e, W, H);
    pointerPos = pt;
    hoverCell = cellAt(pt);
  });

  canvas.addEventListener('pointerleave', function () {
    pointerPos = null;
    hoverCell = null;
  });

  canvas.addEventListener('pointercancel', function () {
    pointerPos = null;
    hoverCell = null;
  });

  canvas.addEventListener('pointerdown', function (e) {
    if (state !== 'play') return;
    if (e.button === 2) {
      selectedSlot = -1;
      shovelOn = false;
      return;
    }
    AUD.ensure();
    var pt = KIT.point(canvas, e, W, H);

    // 1. Check Krabby Energy clicks first (generous hitbox)
    for (var ei = energies.length - 1; ei >= 0; ei--) {
      var en = energies[ei];
      if (!en.collecting && Math.hypot(pt.x - en.x, pt.y - en.y) <= 34) {
        collectEnergy(en);
        return;
      }
    }

    // 2. Check HUD buttons
    var hud = getHudRects();
    for (var i = 0; i < hud.cards.length; i++) {
      if (hitRect(pt, hud.cards[i])) {
        var spec = D.DEF_MAP[hud.cards[i].id];
        if (energy >= spec.cost && (cooldowns[spec.id] || 0) <= 0) {
          selectedSlot = (selectedSlot === i) ? -1 : i;
          shovelOn = false;
          AUD.sfx('click');
        }
        return;
      }
    }
    if (hitRect(pt, hud.shovel)) {
      shovelOn = !shovelOn;
      selectedSlot = -1;
      AUD.sfx('click');
      return;
    }
    if (hitRect(pt, hud.auto)) {
      prefs.auto = !prefs.auto;
      savePrefs();
      AUD.sfx('click');
      return;
    }
    if (hitRect(pt, hud.speed)) {
      speedMult = speedMult === 1 ? 2 : 1;
      AUD.sfx('click');
      return;
    }
    if (hitRect(pt, hud.hint)) {
      toggleHints();
      return;
    }
    if (hitRect(pt, hud.pause)) {
      pauseGame();
      return;
    }

    // 3. Seafloor Grid click
    var cell = cellAt(pt);
    if (!cell) return;
    if (shovelOn) {
      var existing = defenderAt(cell.row, cell.col);
      if (existing) {
        existing.hp = 0;
        shovelOn = false;
        AUD.sfx('shovel');
      }
    } else if (selectedSlot >= 0) {
      plantDefender(prefs.deck[selectedSlot], cell.row, cell.col);
    }
  });

  canvas.addEventListener('contextmenu', function (e) {
    e.preventDefault();
    selectedSlot = -1;
    shovelOn = false;
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'm' || e.key === 'M') {
      toggleMuteBtn();
      return;
    }
    if (e.key === 'h' || e.key === 'H') {
      toggleHints();
      return;
    }
    if (state === 'play') {
      if (e.key >= '1' && e.key <= '9') {
        var idx = parseInt(e.key, 10) - 1;
        if (idx < prefs.deck.length) {
          var id = prefs.deck[idx];
          if (energy >= D.DEF_MAP[id].cost && (cooldowns[id] || 0) <= 0) {
            selectedSlot = (selectedSlot === idx) ? -1 : idx;
            shovelOn = false;
            AUD.sfx('click');
          }
        }
      } else if (e.key === 's' || e.key === 'S') {
        shovelOn = !shovelOn;
        selectedSlot = -1;
        AUD.sfx('click');
      } else if (e.key === 'a' || e.key === 'A') {
        prefs.auto = !prefs.auto;
        savePrefs();
        AUD.sfx('click');
      } else if (e.key === 'Escape') {
        if (selectedSlot >= 0 || shovelOn) {
          selectedSlot = -1; shovelOn = false;
        } else {
          pauseGame();
        }
      } else if (e.key === 'p' || e.key === 'P') {
        pauseGame();
      }
    } else if (state === 'pause' && (e.key === 'p' || e.key === 'P' || e.key === 'Escape')) {
      resumeGame();
    }
  });

  // Auto-pause on tab hide
  KIT.onHide(function () {
    if (state === 'play') pauseGame();
  });

  // ---------------- Overlays & UI ----------------
  function hideAllScreens() {
    $('ov-ready').classList.add('hidden');
    $('ov-deck').classList.add('hidden');
    $('ov-pause').classList.add('hidden');
    $('ov-end').classList.add('hidden');
    if (domTip) domTip.classList.remove('show');
  }

  function showMenu() {
    state = 'menu';
    renderDirty = true;
    GRID.cols = 12; GRID.cw = 75; GRID.x = 160;
    AUD.stopBgm();
    hideAllScreens();
    $('ov-ready').classList.remove('hidden');
    renderAdvList();
    renderEndlessCard();
    updateDiffUI();
    updateSideMini();
  }

  function pauseGame() {
    if (state !== 'play') return;
    state = 'pause';
    renderDirty = true;
    AUD.pauseBgm();
    pointerPos = null;
    hoverCell = null;
    $('opt-auto').checked = !!prefs.auto;
    $('opt-hp').checked = !!prefs.hp;
    $('opt-hint').checked = !!prefs.hints;
    var vol = Math.round(AUD.getVol() * 100);
    $('opt-vol').value = vol;
    $('opt-vol-val').textContent = String(vol);
    $('ov-pause').classList.remove('hidden');
  }

  function resumeGame() {
    if (state !== 'pause') return;
    state = 'play';
    renderDirty = true;
    AUD.resumeBgm();
    $('ov-pause').classList.add('hidden');
  }

  function finishMatch(win) {
    state = 'end';
    renderDirty = true;
    AUD.stopBgm();
    AUD.sfx(win ? 'win' : 'lose');

    var boatsLeft = 0;
    for (var i = 0; i < boats.length; i++) if (!boats[i].used && !boats[i].active) boatsLeft++;

    var isRecord = false;
    var stars = 0;
    if (mode === 'adv' && win) {
      stars = boatsLeft >= 5 ? 3 : (boatsLeft >= 3 ? 2 : 1);
      var lvId = D.LEVELS[curLevelIdx].id;
      if ((prog.stars[lvId] || 0) < stars) {
        prog.stars[lvId] = stars;
        isRecord = true;
      }
      if (prog.unlocked < Math.min(D.LEVELS.length, lvId + 1)) {
        prog.unlocked = Math.min(D.LEVELS.length, lvId + 1);
      }
      saveProg();
    } else if (mode === 'endless') {
      if (waveIdx > (prog.endlessBest || 0)) {
        prog.endlessBest = waveIdx;
        isRecord = true;
        saveProg();
      }
    }

    $('end-stars').textContent = (mode === 'adv' && win) ? ('★'.repeat(stars) + '☆'.repeat(3 - stars)) : (win ? '🏆' : '🌊');
    $('end-record').classList.toggle('hidden', !isRecord);

    if (mode === 'endless') {
      $('end-title').textContent = T('endlessOver');
      $('end-sub').textContent = T('endlessOverSub', waveIdx);
    } else {
      $('end-title').textContent = win ? T('winTitle') : T('loseTitle');
      $('end-sub').textContent = win ? T('winSub') : T('loseSub');
    }

    var mins = Math.floor(elapsed / 60), secs = Math.floor(elapsed % 60);
    var timeStr = mins + ':' + (secs < 10 ? '0' : '') + secs;
    var statsHtml = '';
    if (mode === 'adv') {
      statsHtml += '<li><span>' + T('statLevel') + '</span><b>' + T(D.LEVELS[curLevelIdx].key) + '</b></li>';
      statsHtml += '<li><span>' + T('statBoats') + '</span><b>' + boatsLeft + ' / 5</b></li>';
    } else {
      statsHtml += '<li><span>' + T('statWave') + '</span><b>' + waveIdx + '</b></li>';
    }
    statsHtml += '<li><span>' + T('statKills') + '</span><b>' + kills + '</b></li>';
    statsHtml += '<li><span>' + T('statEnergy') + '</span><b>' + energyCollected + '</b></li>';
    statsHtml += '<li><span>' + T('statTime') + '</span><b>' + timeStr + '</b></li>';
    $('end-stats').innerHTML = statsHtml;

    var hasNext = mode === 'adv' && win && curLevelIdx < D.LEVELS.length - 1;
    $('end-next').classList.toggle('hidden', !hasNext);
    $('ov-end').classList.remove('hidden');
  }

  // ---------------- DOM Hover Tooltip ----------------
  var domTip = document.createElement('div');
  domTip.id = 'sbz-tip';
  domTip.className = 'sbz-tooltip';
  document.body.appendChild(domTip);

  function showDomTip(data, e) {
    if (!prefs.hints || !data) { hideDomTip(); return; }
    domTip.style.setProperty('--tip-accent', data.accent || '#4fc3f7');
    domTip.innerHTML =
      '<div class="tip-head"><span class="tip-title">' + data.title + '</span>' +
      (data.tag ? '<span class="tip-tag">' + data.tag + '</span>' : '') + '</div>' +
      '<div class="tip-desc">' + data.desc + '</div>' +
      (data.meta ? '<div class="tip-meta">' + data.meta + '</div>' : '');
    domTip.classList.add('show');
    moveDomTip(e);
  }

  function moveDomTip(e) {
    if (!domTip.classList.contains('show')) return;
    var pad = 14;
    var tw = domTip.offsetWidth || 240;
    var th = domTip.offsetHeight || 72;
    var x = e.clientX + 14;
    var y = e.clientY + 16;
    if (x + tw + pad > window.innerWidth) x = e.clientX - tw - 14;
    if (y + th + pad > window.innerHeight) y = e.clientY - th - 14;
    domTip.style.left = Math.max(pad, x) + 'px';
    domTip.style.top = Math.max(pad, y) + 'px';
  }

  function hideDomTip() {
    domTip.classList.remove('show');
  }

  function bindTip(el, getTip) {
    if (!el) return;
    el.addEventListener('mouseenter', function (e) { showDomTip(getTip(), e); });
    el.addEventListener('mousemove', moveDomTip);
    el.addEventListener('mouseleave', hideDomTip);
    el.addEventListener('mousedown', hideDomTip);
  }

  function renderAdvList() {
    var box = $('adv-list');
    box.innerHTML = '';
    for (var i = 0; i < D.LEVELS.length; i++) {
      (function (idx) {
        var lv = D.LEVELS[idx];
        var locked = lv.id > (prog.unlocked || 1);
        var st = prog.stars[lv.id] || 0;
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'adv-card' + (locked ? ' locked' : '');
        btn.disabled = locked;
        btn.innerHTML =
          '<span class="adv-num">' + lv.id + '</span>' +
          '<span class="adv-info"><b>' + T(lv.key) + '</b><small>' + (locked ? T('locked') : T(lv.key + 'Sub')) + '</small></span>' +
          '<span class="adv-stars">' + (locked ? '🔒' : ('★'.repeat(st) + '☆'.repeat(3 - st))) + '</span>';
        btn.onclick = function () {
          hideDomTip();
          AUD.sfx('click');
          startMatch('adv', idx);
        };
        bindTip(btn, function () {
          return {
            title: lv.id + '. ' + T(lv.key),
            tag: T('wave', lv.waves, 0),
            accent: locked ? '#90a4ae' : '#4fc3f7',
            desc: locked ? T('locked') : T(lv.key + 'Sub'),
            meta: locked ? '' : ('★'.repeat(st) + '☆'.repeat(3 - st))
          };
        });
        box.appendChild(btn);
      })(i);
    }
  }

  function renderEndlessCard() {
    $('endless-best').textContent = T('endlessBest', prog.endlessBest || 0);
  }

  function updateDiffUI() {
    var btns = $('diff-seg').querySelectorAll('button');
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle('on', btns[i].dataset.d === prefs.diff);
    }
    var key = prefs.diff === 'casual' ? 'diffDescCasual' : (prefs.diff === 'hard' ? 'diffDescHard' : 'diffDescNormal');
    $('diff-desc').textContent = T(key);
  }

  // Deck builder
  function openDeck(next) {
    pendingStart = next || null;
    state = 'deck';
    renderDirty = true;
    hideAllScreens();
    $('ov-deck').classList.remove('hidden');
    renderDeckGrid();
  }

  function renderDeckGrid() {
    var grid = $('deck-grid');
    grid.innerHTML = '';
    $('deck-count').textContent = T('deckCount', prefs.deck.length, 9);
    $('deck-note').textContent = prefs.deck.indexOf('krabs') < 0 ? T('deckNeedSun') : '';
    $('deck-start').disabled = prefs.deck.length === 0;

    for (var i = 0; i < D.DEFENDERS.length; i++) {
      (function (spec) {
        var idx = prefs.deck.indexOf(spec.id);
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'deck-item' + (idx >= 0 ? ' picked' : '');
        btn.innerHTML =
          (idx >= 0 ? '<span class="pick-idx">' + (idx + 1) + '</span>' : '') +
          '<img src="' + ART.getIcon('def', spec.id) + '" alt="" />' +
          '<b>' + T('d_' + spec.id) + '</b>' +
          '<em class="cost">🍔 ' + spec.cost + '</em>' +
          '<small>' + T('d_' + spec.id + '_desc') + '</small>';
        btn.onclick = function () {
          hideDomTip();
          AUD.sfx('click');
          var cur = prefs.deck.indexOf(spec.id);
          if (cur >= 0) {
            prefs.deck.splice(cur, 1);
          } else if (prefs.deck.length < 9) {
            prefs.deck.push(spec.id);
          }
          savePrefs();
          renderDeckGrid();
          updateSideMini();
        };
        bindTip(btn, function () {
          return {
            title: T('d_' + spec.id),
            tag: T('cat_' + spec.cat),
            accent: CAT_COLOR[spec.cat] || '#4fc3f7',
            desc: T('d_' + spec.id + '_desc'),
            meta: '🍔 ' + spec.cost + '  ·  ' + T('tipHp', spec.hp, spec.hp)
          };
        });
        grid.appendChild(btn);
      })(D.DEFENDERS[i]);
    }
  }

  function updateSideMini() {
    var dm = $('deck-mini');
    dm.innerHTML = '';
    for (var i = 0; i < prefs.deck.length; i++) {
      (function (id) {
        var spec = D.DEF_MAP[id];
        var chip = document.createElement('div');
        chip.className = 'mini-chip';
        chip.innerHTML = '<img src="' + ART.getIcon('def', id) + '" alt="" /><span>' + T('d_' + id) + '</span>';
        bindTip(chip, function () {
          return {
            title: T('d_' + id),
            tag: T('cat_' + spec.cat),
            accent: CAT_COLOR[spec.cat] || '#4fc3f7',
            desc: T('d_' + id + '_desc'),
            meta: '🍔 ' + spec.cost + '  ·  ' + T('tipHp', spec.hp, spec.hp)
          };
        });
        dm.appendChild(chip);
      })(prefs.deck[i]);
    }

    var zm = $('z-mini');
    zm.innerHTML = '';
    var zKeys = Object.keys(D.ZOMBIES);
    for (var j = 0; j < zKeys.length; j++) {
      (function (zk) {
        var zspec = D.ZOMBIES[zk];
        var zc = document.createElement('div');
        zc.className = 'mini-chip';
        zc.innerHTML = '<img src="' + ART.getIcon('zom', zk) + '" alt="" /><span>' + T('z_' + zk) + '</span>';
        bindTip(zc, function () {
          var meta = T('tipHp', zspec.hp, zspec.hp);
          if (zspec.armor) meta += '  ·  ' + T('tipArmor', zspec.armor, zspec.armor);
          return {
            title: T('z_' + zk),
            tag: T('cat_zombie'),
            accent: CAT_COLOR.zombie,
            desc: T('z_' + zk + '_desc'),
            meta: meta
          };
        });
        zm.appendChild(zc);
      })(zKeys[j]);
    }
  }

  function updateHintUI() {
    var btn = $('btn-hint');
    if (btn) {
      btn.textContent = (prefs.hints ? '💡 ' : '') + (prefs.hints ? T('hintOn') : T('hintOff'));
      btn.classList.toggle('on', !!prefs.hints);
    }
    var opt = $('opt-hint');
    if (opt) opt.checked = !!prefs.hints;
    if (!prefs.hints) hideDomTip();
  }

  function toggleHints() {
    prefs.hints = !prefs.hints;
    savePrefs();
    updateHintUI();
    AUD.sfx('click');
  }

  function toggleMuteBtn() {
    var muted = AUD.toggleMute();
    $('btn-mute').textContent = muted ? '🔇' : '🔊';
  }

  // Wire buttons
  $('btn-hint').onclick = toggleHints;
  $('btn-mute').onclick = toggleMuteBtn;
  $('endless').onclick = function () { AUD.sfx('click'); startMatch('endless', 0); };
  $('deck-open').onclick = function () { AUD.sfx('click'); openDeck(null); };
  $('side-deck').onclick = function () {
    if (state === 'menu' || state === 'deck') {
      AUD.sfx('click');
      openDeck(null);
    }
  };
  $('deck-back').onclick = function () { AUD.sfx('click'); showMenu(); };
  $('deck-rec').onclick = function () {
    AUD.sfx('click');
    prefs.deck = D.DEFAULT_DECK.slice();
    savePrefs();
    renderDeckGrid();
    updateSideMini();
  };
  $('deck-start').onclick = function () {
    AUD.sfx('click');
    if (pendingStart) {
      startMatch(pendingStart.mode, pendingStart.levelIdx);
    } else {
      startMatch('adv', Math.min(D.LEVELS.length - 1, (prog.unlocked || 1) - 1));
    }
  };

  $('diff-seg').onclick = function (e) {
    var b = e.target.closest('button[data-d]');
    if (!b) return;
    AUD.sfx('click');
    prefs.diff = b.dataset.d;
    savePrefs();
    updateDiffUI();
  };

  $('opt-auto').onchange = function () { prefs.auto = this.checked; savePrefs(); };
  $('opt-hp').onchange = function () { prefs.hp = this.checked; savePrefs(); };
  $('opt-hint').onchange = function () { prefs.hints = this.checked; savePrefs(); updateHintUI(); };
  $('opt-vol').oninput = function () {
    $('opt-vol-val').textContent = this.value;
    AUD.setVol(parseInt(this.value, 10) / 100);
  };
  $('pause-resume').onclick = function () { AUD.sfx('click'); resumeGame(); };
  $('pause-restart').onclick = function () { AUD.sfx('click'); startMatch(mode, curLevelIdx); };
  $('pause-menu').onclick = function () { AUD.sfx('click'); showMenu(); };

  $('end-next').onclick = function () { AUD.sfx('click'); startMatch('adv', curLevelIdx + 1); };
  $('end-replay').onclick = function () { AUD.sfx('click'); startMatch(mode, curLevelIdx); };
  $('end-menu').onclick = function () { AUD.sfx('click'); showMenu(); };

  // Bind hover tooltips for static menu & control buttons
  bindTip($('btn-hint'), function () {
    return { title: '💡 ' + (prefs.hints ? T('hintOn') : T('hintOff')), tag: T('cat_menu'), accent: '#67e8f9', desc: T('tipHintDesc') };
  });
  $('btn-mute').removeAttribute('title');
  bindTip($('btn-mute'), function () {
    return { title: AUD.isMuted() ? '🔇' : '🔊', tag: T('cat_menu'), accent: '#4dd0e1', desc: T('tipMuteBtn') };
  });
  bindTip($('tab-adv'), function () {
    return { title: T('adventure'), tag: T('cat_menu'), accent: '#4fc3f7', desc: T('tipTabAdv') };
  });
  bindTip($('tab-endless'), function () {
    return { title: T('endless'), tag: T('cat_menu'), accent: '#ce93d8', desc: T('tipTabEndless') };
  });
  bindTip($('endless'), function () {
    return { title: T('endlessTitle'), tag: T('endless'), accent: '#ce93d8', desc: T('endlessDesc'), meta: T('endlessBest', prog.endlessBest || 0) };
  });
  bindTip($('deck-open'), function () {
    return { title: T('deckBtn'), tag: T('cat_menu'), accent: '#ffd54f', desc: T('tipDeckBtn') };
  });
  bindTip($('deck-back'), function () {
    return { title: T('deckBack'), tag: T('cat_menu'), accent: '#90a4ae', desc: T('tipDeckBack') };
  });
  bindTip($('deck-rec'), function () {
    return { title: T('deckRecommended'), tag: T('cat_menu'), accent: '#69f0ae', desc: T('tipDeckRec') };
  });
  bindTip($('deck-start'), function () {
    return { title: T('deckConfirm'), tag: T('cat_menu'), accent: '#ffd54f', desc: T('tipDeckStart') };
  });
  var diffBtns = $('diff-seg').querySelectorAll('button[data-d]');
  for (var dbi = 0; dbi < diffBtns.length; dbi++) {
    (function (btn) {
      var dKey = btn.dataset.d;
      var descKey = dKey === 'casual' ? 'diffDescCasual' : (dKey === 'hard' ? 'diffDescHard' : 'diffDescNormal');
      var acc = dKey === 'casual' ? '#69f0ae' : (dKey === 'hard' ? '#ff5252' : '#4fc3f7');
      bindTip(btn, function () {
        return { title: T('diff' + dKey.charAt(0).toUpperCase() + dKey.slice(1)), tag: T('difficulty'), accent: acc, desc: T(descKey) };
      });
    })(diffBtns[dbi]);
  }

  function refreshLang() {
    if (window.AMG) AMG.apply(window.GAME_STR);
    renderAdvList();
    renderEndlessCard();
    updateDiffUI();
    updateSideMini();
    if (state === 'deck') renderDeckGrid();
    $('btn-mute').textContent = AUD.isMuted() ? '🔇' : '🔊';
    updateHintUI();
    renderDirty = true;
  }

  KIT.boot(refreshLang);
  showMenu();

  // Main loop: caps 120Hz displays to ~60fps during play, ~25fps on menu/deck, 0fps when paused/ended/hidden
  var lastTs = performance.now();
  var lastRenderTs = 0;
  function loop(ts) {
    requestAnimationFrame(loop);
    if (document.hidden) {
      lastTs = ts;
      return;
    }

    if (state === 'pause' || state === 'end') {
      lastTs = ts;
      if (renderDirty) {
        renderDirty = false;
        render();
        lastRenderTs = ts;
      }
      return;
    }

    var minFrameMs = state === 'play' ? 14.5 : 38;
    if (ts - lastRenderTs < minFrameMs) return;

    var dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
    lastTs = ts;
    lastRenderTs = ts;

    if (state === 'menu' || state === 'deck') {
      t += dt;
    } else {
      update(dt);
    }
    render();
    renderDirty = false;
  }
  requestAnimationFrame(loop);
})();
