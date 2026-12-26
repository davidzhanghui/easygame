// npm-free simulation tests. Run with node scripts/test-tank-engine.cjs.
const assert = require('node:assert/strict');
const M = require('../games/tank-battle/maps.js'),
  { Match, at } = require('../games/tank-battle/engine.js');
const empty = () => new Uint8Array(26 * 26);
const boot = (settings = {}) => new Match({ map: empty(), ...settings });
function run(g, n, cmds = []) {
  for (let i = 0; i < n; i++) g.tick(cmds);
}
function set(m, x, y, k) {
  const p = 2 * (x + y * 26);
  for (const off of [0, 1, 26, 27]) m[p + off] = k;
}
function basics() {
  const unique = new Set();
  for (let i = 0; i < M.count; i++) {
    const m = M.make(i);
    assert(M.valid(m));
    unique.add(m.join(''));
    for (let y = 0; y < 26; y++)
      for (let x = 0; x < 26; x++)
        if (M.locked(x, y)) assert.equal(m[y * 26 + x], M.protect(empty())[y * 26 + x]);
    for (const k of M.starts.concat(M.ports)) assert(Number.isFinite(M.field(m, M.base)[k]));
  }
  assert.equal(unique.size, 25);
  const blocked = empty();
  for (let i = 0; i < 13; i++) set(blocked, i, 5, 3);
  assert(!M.valid(blocked));
  assert.throws(() => boot({ map: blocked }));
  const g = boot(),
    p = g.players[0];
  set(g.map, 4, 11, 1);
  run(g, 5, [{ d: 0 }]);
  assert(p.y > 11.8);
  g.fire(p);
  run(g, 3);
  assert.equal(M.tile(g.map, 147), 1);
  run(g, 18);
  g.fire(p);
  run(g, 9);
  assert.equal(M.tile(g.map, 147), 0);
  set(g.map, 4, 11, 2);
  run(g, 15);
  g.fire(p);
  run(g, 10);
  assert.equal(M.tile(g.map, 147), 2);
  p.rank = 3;
  run(g, 28, [{ fire: true }]);
  assert.equal(M.tile(g.map, 147), 0);
  set(g.map, 4, 11, 3);
  run(g, 10, [{ d: 0 }]);
  assert(p.y > 11.8);
  set(g.map, 4, 11, 5);
  run(g, 15, [{ d: 0 }]);
  let y = p.y;
  run(g, 5);
  assert(p.y < y);
  const coop = boot({ players: 2 });
  run(coop, 10, [
    { d: 3, fire: true },
    { d: 1, fire: true },
  ]);
  assert(coop.players[0].x < 4 && coop.players[1].x > 8);
  for (const player of coop.players) {
    assert(player.shots > 0);
    player.shield = 0;
  }
  const shell = (owner, x, y, dy) => ({ owner, x, y, dy, dx: 0 });
  const enemy = { kind: 1 };
  coop.impact(shell(coop.players[0], coop.players[1].x, 12, 4));
  assert.equal(coop.players[1].hp, 1);
  coop.impact(shell(coop.players[1], 6, 12, 4));
  assert.equal(coop.base, 3);
  coop.impact(shell(enemy, 6, 12, 4));
  assert.equal(coop.base, 2);
  assert.equal(coop.baseHits, 1);
  coop.impact(shell(enemy, 6, 12, 4));
  assert.equal(coop.base, 2);
  const a = coop.players[0];
  coop.hitPlayer(a);
  assert.equal(a.lives, 2);
  run(coop, 78);
  assert.equal(a.hp, 1);
  assert(a.shield > 0);
  coop.hitPlayer(a);
  assert.equal(a.lives, 2);
  coop.pickup(a, 'star');
  assert.equal(a.rank, 1);
  coop.pickup(a, 'life');
  assert.equal(a.lives, 3);
  coop.pickup(a, 'repair');
  assert.equal(coop.base, 3);
  coop.pickup(a, 'shield');
  assert(coop.players.every((b) => b.shield === 9));
  coop.pickup(a, 'ice');
  assert.equal(coop.freeze, 6);
  const arena = boot();
  arena.bullets.push(shell(arena.players[0], 2, 5.05, -9), shell(enemy, 2, 4.95, 6));
  arena.tick();
  assert.equal(arena.bullets.length, 0);
  assert(arena.events.some((e) => e.type === 'spark'));
  run(arena, 100);
  assert.equal(arena.enemies.length, 1);
  arena.charge = 100;
  arena.strikes.push({ x: 4, y: 12, ttl: 1 });
  arena.bullets.push(shell(enemy, 1, 3, 4));
  arena.tick([{ pulse: true }]);
  assert.equal(arena.charge, 21);
  assert(!arena.strikes.length && !arena.bullets.length);
  assert(arena.freeze > 3);
  run(arena, 440);
  arena.pickup(arena.players[0], 'bomb');
  assert(arena.enemies.every((e) => e.hp <= 0));
  const removed = boot();
  removed.base = 0;
  removed.tick();
  assert.equal(removed.state, 'base');
  const out = boot();
  out.players[0].lives = 1;
  out.players[0].shield = 0;
  out.hitPlayer(out.players[0]);
  out.tick();
  assert.equal(out.state, 'lost');
  const score = boot();
  score.kills = score.total;
  score.tick();
  assert.equal(score.stars, 3);
  for (let ch = 0; ch < 5; ch++) {
    const g = new Match({ level: ch * 5 + 4 });
    assert.equal(g.kind(g.total - 1), 5);
    g.warning({ hp: 1, max: 1 });
    assert.equal(g.strikes.length, [1, 3, 2, 3, 4][ch]);
  }
  console.log(
    'Map reachability, terrain, ballistics, shields, pickups, co-op, respawn, end states, bosses passed',
  );
}
function pilot(g, p) {
  let enemies = g.enemies.filter((e) => e.hp > 0);
  if (p.hp === 0 || !enemies.length) return { d: -1 };
  const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  const path = M.field(g.map, at(p.x, p.y)),
    cell = at(p.x, p.y);
  const score = (e) =>
    path[at(e.x, e.y)] +
    dist(e, { x: 6, y: 12 }) * 0.85 -
    (Math.abs(e.x - p.x) < 0.35 || Math.abs(e.y - p.y) < 0.35 ? 2 : 0);
  const target = enemies.sort((a, b) => score(a) - score(b))[0];
  const cmd = {
    fire: true,
    pulse:
      g.charge >= 100 && g.freeze <= 0 && (enemies.length >= 1 || g.strikes.length || g.deployed === g.total),
    d: -1,
  };
  if (!target) return cmd;
  let dx = target.x - p.x,
    dy = target.y - p.y;
  const route = M.field(g.map, at(target.x, target.y));
  let shot = Math.abs(dx) < 0.36 ? (dy < 0 ? 0 : 2) : Math.abs(dy) < 0.36 ? (dx > 0 ? 1 : 3) : -1;
  if (shot >= 0) {
    for (let n = 1; n < Math.max(Math.abs(dx), Math.abs(dy)) - 0.3; n++) {
      const cell = at(p.x + M.dirs[shot][0] * n, p.y + M.dirs[shot][1] * n);
      if (cell === M.base || M.tile(g.map, cell) === 2) shot = -1;
      if (shot < 0) break;
    }
  }
  let best = Infinity;
  for (let d = 0; d < 4; d++) {
    const k = M.neighbor(cell, d);
    if (k < 0 || k === M.base) continue;
    const ter = M.tile(g.map, k);
    if (ter === 2 || ter === 3) continue;
    let cost = route[k] + (ter === 1 ? 2 : 0) + (d !== p.d ? 0.2 : 0);
    if (cost < best) {
      best = cost;
      cmd.d = d;
    }
  }
  if (shot >= 0) {
    cmd.d = shot === p.d && dist(target, p) < 6 ? -1 : shot;
  }
  if (g.strikes.some((s) => dist(s, p) < 1.3)) cmd.d = p.y > 5 ? 0 : 2;
  return cmd;
}
function campaigns() {
  // No direct changes to health, map, score, positions or timers. This driver
  // only submits direction, fire and pulse commands. Each retry gets a new seed.
  let wins = 0,
    attempts = 0;
  for (const difficulty of [0, 1, 2])
    for (const players of [1, 2]) {
      for (let level = 0; level < 25; level++) {
        let passed = false;
        for (let trial = 0; trial < 40 && !passed; trial++) {
          const m = new Match({ players, level, seed: 213 + trial, difficulty });
          attempts++;
          const waves = new Set();
          for (let i = 0; i < 18000 && m.state === 'play'; i++) {
            const cmds = m.players.map((p) => pilot(m, p));
            m.tick(cmds);
            waves.add(m.wave);
            if (i % 120 === 0) {
              for (const obj of [...m.alive, ...m.enemies]) {
                assert(obj.x >= 0 && obj.x <= 12 && obj.y >= 0 && obj.y <= 12);
                assert(!m.blocked(obj.x, obj.y), 'tank in an obstacle, stage ' + (level + 1));
              }
              assert(m.deployed <= m.total && m.kills <= m.deployed && m.charge <= 100);
            }
          }
          if (m.state === 'win') {
            assert.equal(waves.size, 3);
            assert.equal(m.kills, m.total);
            assert(m.base > 0);
            assert(m.score > 0);
            assert(m.stars >= 1);
            passed = true;
            wins++;
          }
        }
        assert(passed, 'Unable to clear ' + players + 'P level ' + (level + 1) + ' difficulty ' + difficulty);
      }
      console.log(players + 'P cleared all 25 stages at difficulty ' + difficulty);
    }
  console.log(wins + ' clears, ' + attempts + ' runs including retries');
}
function matrix() {
  let runs = 0;
  for (const difficulty of [0, 1, 2])
    for (const players of [1, 2])
      for (let level = 0; level < 25; level++) {
        let m = new Match({ difficulty, players, level, seed: level + 12 });
        for (let i = 0; i < 7200 && m.state === 'play'; i++) m.tick();
        assert.notEqual(m.state, 'play', 'idle stalled: ' + [difficulty, players, level]);
        assert(['lost', 'base'].includes(m.state));
        runs++;
      }
  console.log('All ' + runs + ' idle scenarios ended in defeat');
}
if (require.main === module) {
  basics();
  matrix();
  campaigns();
}
module.exports = pilot;
