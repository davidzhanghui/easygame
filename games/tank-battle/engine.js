// Deterministic battlefield. One unit is a tank lane. Rendering and input live outside this module.
const Frontline = (() => {
  const M = typeof module !== 'undefined' ? require('./maps.js') : BattleMaps;
  const { N, H, base, dirs, starts, ports, tile, field, neighbor } = M;
  const step = 1 / 60;
  const at = (x, y) => Math.round(x) + N * Math.round(y);
  const pos = (i) => ({ x: i % N, y: Math.floor(i / N) });
  const near = (a, b, r) => Math.abs(a.x - b.x) < r && Math.abs(a.y - b.y) < r;
  const power = ['star', 'shield', 'repair', 'ice', 'bomb', 'life'];
  // speed, durability, reload time, projectile speed, score
  const specs = [
    [1.34, 1, 2.4, 4.4, 100],
    [2.48, 1, 2.1, 5, 150],
    [1.44, 2, 1.56, 6.6, 225],
    [1.03, 4, 1.97, 5, 300],
    [1.85, 2, 1.85, 5.5, 250],
    [1.22, 12, 1.44, 5, 1200],
  ];
  function tank(cell, kind, id) {
    return {
      ...pos(cell),
      d: kind < 0 ? 0 : 2,
      kind,
      id,
      hp: kind < 0 ? 1 : specs[kind][1],
      reload: 0,
      shield: 0,
      hit: 0,
      recoil: 0,
      roll: 0,
      slide: 0,
      wait: 0,
      goal: -1,
      think: 0,
      rank: 0,
      respawn: 0,
      score: 0,
      kills: 0,
      shots: 0,
    };
  }
  class Match {
    constructor({
      level = 0,
      difficulty = 1,
      players = 1,
      map = null,
      seed = 1234,
      loadouts = [],
      loop = 0,
    } = {}) {
      this.level = level;
      this.chapter = Math.floor(level / 5);
      this.diff = difficulty;
      this.loop = loop;
      this.rng = seed;
      this.map = map ? M.protect(new Uint8Array(map)) : M.make(level);
      if (!M.valid(this.map)) throw Error('Invalid battlefield');
      this.night = !map && M.night(level);
      this.bossRound = !map && level % 5 === 4;
      this.time = 0;
      this.state = 'play';
      this.events = [];
      this.bullets = [];
      this.enemies = [];
      this.items = [];
      this.strikes = [];
      this.spawn = null;
      this.nextSpawn = 0.28;
      this.deployed = 0;
      this.kills = 0;
      this.losses = 0;
      this.baseMax = [4, 3, 2][difficulty];
      this.base = this.baseMax;
      this.baseHits = 0;
      this.baseGrace = 0;
      this.freeze = 0;
      this.combo = 0;
      this.comboTime = 0;
      this.charge = 60;
      this.wave = 0;
      this.players = starts.slice(0, players).map((i, id) => {
        const p = tank(i, -1, id);
        p.shield = 2.65;
        p.lives = [4, 3, 2][difficulty];
        p.rank = Math.max(loadouts[id]?.rank || 0, Math.floor(this.chapter / 2));
        p.mod = loadouts[id]?.mod || 'standard';
        return p;
      });
      this.total = 12 + this.chapter * 2 + (players - 1) * 4 + Math.min(loop, 3) * 2;
      this.speed = [0.84, 1, 1.12][difficulty] + Math.min(loop, 4) * 0.055;
      this.pathTimer = 0;
      this.paths = [];
      this.updatePaths();
    }
    random() {
      this.rng = (Math.imul(this.rng, 1664525) + 1013904223) >>> 0;
      return this.rng / 4294967296;
    }
    emit(type, o, detail) {
      this.events.push({ type, x: o.x, y: o.y, detail });
    }
    updatePaths() {
      this.toBase = field(this.map, base);
      for (const p of this.players) this.paths[p.id] = field(this.map, at(p.x, p.y));
      this.pathTimer = 0.42;
    }
    get score() {
      return this.players.reduce((s, p) => s + p.score, 0);
    }
    get stars() {
      return this.state === 'win' ? 1 + Number(!this.baseHits) + Number(!this.losses) : 0;
    }
    get alive() {
      return this.players.filter((p) => p.hp > 0);
    }
    get waveSize() {
      return Math.ceil(this.total / 3);
    }
    kind(index) {
      if (this.bossRound && index === this.total - 1) return 5;
      const pool = [
        [0, 0, 0, 1, 0, 1],
        [0, 1, 0, 2, 0, 1],
        [0, 2, 1, 3, 0, 2],
        [4, 1, 2, 0, 3, 1],
        [3, 2, 1, 4, 0, 2],
      ][this.chapter];
      return pool[(index + this.level) % pool.length];
    }
    deploy() {
      if (this.spawn) {
        this.spawn.ttl -= step;
        if (this.spawn.ttl > 0) return;
        const info = this.spawn;
        if (this.enemies.some((e) => near(e, info, 0.84)) || this.alive.some((p) => near(p, info, 0.82))) {
          this.spawn = null;
          this.nextSpawn = 0.12;
          return;
        }
        const e = tank(info.cell, info.kind, this.deployed++);
        e.reload = 0.55 + this.random() * 0.65;
        e.shield = 0.25;
        e.special = 3.4;
        e.elite = e.id % 4 === 2;
        e.hunt = e.kind === 1 || e.kind === 4 || this.random() < 0.32;
        if (e.kind === 5) e.hp = 10 + this.chapter * 3 + 4 * (this.players.length - 1);
        e.max = e.hp;
        this.enemies.push(e);
        this.spawn = null;
        this.nextSpawn = Math.max(0.96, 1.93 - 0.024 * this.level - 0.17 * this.diff);
        this.emit('spawn', e, e.kind);
        return;
      }
      if (this.deployed >= this.total) return;
      if (this.deployed >= this.waveSize * (this.wave + 1)) {
        if (this.enemies.length) return;
        this.wave++;
        this.nextSpawn = 1;
        this.emit('wave', pos(6), this.wave + 1);
      }
      this.nextSpawn -= step;
      if (this.nextSpawn > 0 || this.enemies.length >= 3 + this.diff + this.players.length - 1) return;
      const k = this.kind(this.deployed),
        offset = k === 5 ? 1 : Math.floor(this.random() * 3);
      const choices = [0, 1, 2]
        .map((i) => ports[(i + offset) % 3])
        .filter((i) => !this.enemies.some((e) => near(e, pos(i), 0.9)));
      if (!choices.length) return;
      const cell = choices.find((i) => !this.alive.some((p) => near(p, pos(i), 1))) ?? choices[0];
      this.spawn = { ...pos(cell), cell, kind: k, ttl: k === 5 ? 1.38 : 0.74 };
      if (k === 5) this.emit('boss', this.spawn, this.chapter);
    }
    // A player can align to the next turn within a quarter lane, avoiding corner snags.
    blocked(x, y) {
      if (x < 0 || y < 0 || x > 12 || y > 12) return true;
      for (const dx of [-0.377, 0.377])
        for (const dy of [-0.377, 0.377]) {
          const a = Math.floor((x + dx + 0.5) * 2),
            b = Math.floor((y + dy + 0.5) * 2);
          const v = this.map[a + H * b];
          if (M.core(a, b) || v === 1 || v === 2 || v === 3) return true;
        }
      return false;
    }
    drive(p, cmd) {
      if (p.hp <= 0) {
        if (p.lives && (p.respawn -= step) <= 0) {
          for (const e of this.enemies)
            if (near(e, pos(starts[p.id]), 0.88)) this.damage(e, p, e.kind === 5 ? 4 : e.hp, true);
          Object.assign(p, pos(starts[p.id]), { hp: 1, d: 0, shield: 3, slide: 0 });
          this.emit('respawn', p);
        }
        return;
      }
      const ice = tile(this.map, at(p.x, p.y)) === 5;
      let d = cmd.d ?? -1;
      if (d >= 0) {
        p.slide = ice ? 0.26 : 0;
        p.d = d;
      } else if (p.slide > 0 && ice) {
        d = p.d;
        p.slide -= step;
      }
      if (d >= 0) {
        const [a, b] = dirs[d],
          speed = step * (p.mod === 'turbo' ? 4.7 : 3.95);
        let x = p.x,
          y = p.y;
        if (a && Math.abs(y - Math.round(y)) < 0.29) y = Math.round(y);
        if (b && Math.abs(x - Math.round(x)) < 0.29) x = Math.round(x);
        x = Math.max(0, Math.min(12, x + a * speed));
        y = Math.max(0, Math.min(12, y + b * speed));
        if (!this.blocked(x, y) && !this.enemies.some((e) => near(e, { x, y }, 0.77))) {
          p.x = x;
          p.y = y;
          p.roll += speed;
        } else p.slide = 0;
      }
      if (cmd.fire) this.fire(p);
      if (cmd.pulse && this.charge >= 100) {
        this.charge = 0;
        this.freeze = 3.6;
        this.strikes.length = 0;
        this.bullets = this.bullets.filter((b) => b.owner.kind < 0);
        this.emit('pulse', p);
        for (const e of this.enemies) this.damage(e, p, 1, true);
      }
      for (const item of this.items)
        if (item.ttl > 0 && near(p, item, 0.68)) {
          this.pickup(p, item.key);
          item.ttl = 0;
        }
    }
    fire(t, d = t.d, extra = false) {
      const ally = t.kind < 0;
      if (!extra && t.reload > 0) return;
      if (
        !extra &&
        this.bullets.filter((b) => b.owner === t).length >=
          (ally ? 2 + Math.min(2, t.rank) : t.kind === 5 ? 5 : 2)
      )
        return;
      if (!extra) {
        t.reload = ally
          ? (0.31 - 0.045 * Math.min(3, t.rank)) * (t.mod === 'rapid' ? 0.76 : 1)
          : (specs[t.kind][2] * (0.85 + this.random() * 0.38)) / this.speed;
        t.recoil = 0.105;
        t.shots++;
        this.emit('shot', t, ally);
      }
      const [x, y] = dirs[d],
        speed = ally ? 9 + t.rank * 0.85 : specs[t.kind][3] * this.speed;
      this.bullets.push({
        x: t.x + x * 0.38,
        y: t.y + y * 0.38,
        dx: x * speed,
        dy: y * speed,
        owner: t,
        heavy: ally && t.rank >= 3,
        pierce: ally && t.mod === 'pierce' ? 1 : 0,
        dead: false,
      });
    }
    sight(e) {
      const goal = pos(base),
        targets = [...this.alive, goal];
      for (const p of targets) {
        const dx = p.x - e.x,
          dy = p.y - e.y;
        if (p === goal && (dy < 0 || Math.max(Math.abs(dx), Math.abs(dy)) > 5)) continue;
        if (Math.abs(dx) > 0.35 && Math.abs(dy) > 0.35) continue;
        const d = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 3 : 1) : dy < 0 ? 0 : 2;
        const [a, b] = dirs[d];
        let clear = true;
        for (let n = 1; n < Math.max(Math.abs(dx), Math.abs(dy)) - 0.3; n++) {
          const type = tile(this.map, at(e.x + a * n, e.y + b * n));
          if (type === 2) {
            clear = false;
            break;
          }
        }
        if (clear) return d;
      }
      return -1;
    }
    warning(e) {
      const target = this.alive[0] || pos(starts[0]),
        x = Math.round(target.x),
        y = Math.round(target.y);
      const pattern = [
        [[0, 0]],
        [
          [-1, 0],
          [0, 0],
          [1, 0],
        ],
        [
          [0, -1],
          [0, 0],
          [0, 1],
        ],
        [
          [0, 0],
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ],
        [
          [0, 0],
          [-1, 0],
          [1, 0],
          [0, 1],
          [0, -1],
        ],
      ][this.chapter];
      for (const [a, b] of pattern) {
        if (x + a < 0 || x + a > 12 || y + b < 0 || y + b > 12) continue;
        this.strikes.push({ x: x + a, y: y + b, ttl: 1.55 });
      }
      this.emit('alarm', target);
      e.special = e.hp < e.max / 2 ? 3.6 : 5.1;
    }
    bot(e) {
      if (e.kind === 5 && (e.special -= step) <= 0) this.warning(e);
      if (e.goal < 0) {
        if ((e.think -= step) > 0) return;
        const i = at(e.x, e.y),
          target = this.alive.sort((a, b) => this.paths[a.id][i] - this.paths[b.id][i])[0];
        const pursuing = target && (e.hunt || this.paths[target.id][i] < 4);
        const path = pursuing ? this.paths[target.id] : this.toBase;
        let next = -1,
          dir = e.d,
          cost = Infinity;
        for (let d = 0; d < 4; d++) {
          const id = neighbor(i, d);
          if (id < 0) continue;
          const value = path[id] + this.random() * 0.87 + (d === (e.d + 2) % 4 ? 0.53 : 0);
          if (
            value < cost &&
            !this.enemies.some((o) => o !== e && o.hp > 0 && (o.goal === id || near(o, pos(id), 0.8)))
          ) {
            cost = value;
            next = id;
            dir = d;
          }
        }
        const aim = this.sight(e);
        if (e.reload <= 0 && aim >= 0) {
          e.d = aim;
          this.fire(e);
          e.think = 0.18;
          if (e.kind === 5) {
            this.fire(e, (aim + 1) % 4, true);
            this.fire(e, (aim + 3) % 4, true);
          }
          return;
        }
        if (next < 0) {
          e.think = 0.15;
          return;
        }
        e.d = dir;
        if (next === base || tile(this.map, next) === 1) {
          this.fire(e);
          e.think = 0.13;
          return;
        }
        e.goal = next;
        if (e.reload <= 0 && this.random() < 0.28) this.fire(e);
      }
      const goal = pos(e.goal),
        dx = goal.x - e.x,
        dy = goal.y - e.y;
      const dist = Math.hypot(dx, dy),
        ds = Math.min(dist, specs[e.kind][0] * this.speed * step);
      const x = e.x + (dx * ds) / (dist || 1),
        y = e.y + (dy * ds) / (dist || 1);
      const opponent = this.alive.find((p) => near(p, { x, y }, 0.78));
      if (opponent) {
        this.fire(e);
        // Back away from an off-axis collision so neither vehicle stays pinned.
        if ((e.wait += step) > 0.7) {
          const old = pos(e.goal),
            [a, b] = dirs[e.d];
          e.goal = at(old.x - a, old.y - b);
          e.d = (e.d + 2) % 4;
          e.wait = 0;
        }
        return;
      }
      e.wait = 0;
      e.x = x;
      e.y = y;
      e.roll += ds;
      if (dist <= ds + 0.00001) {
        e.x = goal.x;
        e.y = goal.y;
        e.goal = -1;
      }
    }
    damage(e, p, n, ignoreShield = false) {
      if (e.hp <= 0 || (!ignoreShield && e.shield > 0)) return;
      e.hp -= n;
      e.hit = 0.1;
      if (e.hp > 0) {
        this.emit('hit', e);
        return;
      }
      this.kills++;
      p.kills++;
      this.combo = this.comboTime > 0 ? Math.min(5, this.combo + 1) : 1;
      this.comboTime = 3.4;
      const points = specs[e.kind][4] + (this.combo - 1) * 40;
      p.score += points;
      this.charge = Math.min(100, this.charge + 21);
      this.emit('boom', e, points);
      if (e.elite) {
        const key = power[(this.level + Math.floor(e.id / 4)) % power.length];
        this.items.push({ x: e.x, y: e.y, ttl: 13, key });
        this.emit('drop', e, key);
      }
    }
    hitPlayer(p) {
      if (p.shield > 0 || p.hp <= 0) return;
      p.hp = 0;
      p.lives--;
      p.respawn = 1.25;
      this.losses++;
      p.rank = Math.max(0, p.rank - 1);
      this.emit('boom', p, 0);
    }
    pickup(p, key) {
      this.emit('pickup', p, key);
      p.score += 250;
      if (key === 'shield') for (const q of this.alive) q.shield = 9;
      if (key === 'star') p.rank = Math.min(3, p.rank + 1);
      if (key === 'life') p.lives++;
      if (key === 'repair') this.base = Math.min(this.baseMax, this.base + 2);
      if (key === 'ice') this.freeze = 6;
      if (key === 'bomb') for (const e of this.enemies) this.damage(e, p, e.kind === 5 ? 6 : 10, true);
    }
    impact(b) {
      const x = Math.floor((b.x + 0.5) * 2),
        y = Math.floor((b.y + 0.5) * 2),
        ally = b.owner.kind < 0;
      if (x < 0 || y < 0 || x >= H || y >= H) {
        b.dead = true;
        return;
      }
      const id = y * H + x,
        k = this.map[id];
      if (M.core(x, y)) {
        if (!ally && this.baseGrace <= 0) {
          this.base = Math.max(0, this.base - 1);
          this.baseHits++;
          this.baseGrace = 2.2;
          this.emit('base', pos(base), this.base);
        }
        b.dead = true;
        return;
      }
      if (k === 1 || k === 2) {
        const adjacent = id + (b.dx ? (y % 2 ? -H : H) : x % 2 ? -1 : 1);
        if (k === 1 || b.heavy) {
          this.map[id] = 0;
          if (this.map[adjacent] === k) this.map[adjacent] = 0;
          this.pathTimer = 0;
        }
        this.emit('wall', b, k);
        if (k === 1 && b.pierce > 0) b.pierce--;
        else b.dead = true;
        return;
      }
      const victims = ally ? this.enemies : this.players;
      for (const t of victims)
        if (t.hp > 0 && near(t, b, t.kind === 5 ? 0.51 : ally ? 0.46 : 0.39)) {
          if (ally) this.damage(t, b.owner, 1);
          else this.hitPlayer(t);
          b.dead = true;
          return;
        }
    }
    tick(commands = []) {
      this.events.length = 0;
      if (this.state !== 'play') return;
      this.time += step;
      this.baseGrace -= step;
      this.comboTime -= step;
      this.freeze -= step;
      this.charge = Math.min(100, this.charge + step * 2.5);
      if ((this.pathTimer -= step) <= 0) this.updatePaths();
      for (const t of [...this.players, ...this.enemies]) {
        t.shield -= step;
        t.reload -= step;
        t.recoil -= step;
        t.hit -= step;
      }
      for (const p of this.players) this.drive(p, commands[p.id] || {});
      if (this.freeze <= 0) {
        this.deploy();
        for (const e of this.enemies) if (e.hp > 0) this.bot(e);
        this.strikes = this.strikes.filter((s) => {
          if ((s.ttl -= step) > 0) return true;
          this.emit('blast', s);
          for (const p of this.alive) if (near(p, s, 0.72)) this.hitPlayer(p);
          return false;
        });
      }
      // Two substeps prevent fast opposing shells tunneling through each other.
      for (let sub = 0; sub < 2; sub++) {
        for (const b of this.bullets) {
          if (b.dead || (this.freeze > 0 && b.owner.kind >= 0)) continue;
          b.x += (b.dx * step) / 2;
          b.y += (b.dy * step) / 2;
          this.impact(b);
        }
        for (const b of this.bullets)
          if (!b.dead && b.owner.kind < 0) {
            const other = this.bullets.find((o) => !o.dead && o.owner.kind >= 0 && near(o, b, 0.2));
            if (other) {
              other.dead = b.dead = true;
              this.emit('spark', b);
              this.charge = Math.min(100, this.charge + 3);
            }
          }
        this.bullets = this.bullets.filter((b) => !b.dead);
      }
      this.enemies = this.enemies.filter((e) => e.hp > 0);
      this.items = this.items.filter((item) => (item.ttl -= step) > 0);
      if (this.base <= 0) this.state = 'base';
      else if (this.players.every((p) => p.lives === 0)) this.state = 'lost';
      else if (this.kills >= this.total) this.state = 'win';
    }
  }
  return { Match, step, specs, power, at, pos };
})();
if (typeof module !== 'undefined') module.exports = Frontline;
