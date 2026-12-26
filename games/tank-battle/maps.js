// Half-tile storage keeps old workshop saves lossless. Tanks navigate on whole tiles.
const BattleMaps = (() => {
  const N = 13,
    H = N * 2,
    base = 12 * N + 6,
    ports = [0, 6, 12],
    starts = [160, 164];
  const glyphs = '.#X~+_';
  // Eleven hand-laid half rows of seven cells. The approach road and rear line
  // stay clear. The right flank gets its own layout on asymmetrical maps.
  const plans = [
    // I — relay line
    '....... .##..#. .#...#. ...+... ##.#.## ...#... .#...+. .#.#.#. ...#.#. .#..... .#.##..',
    '.#...#. .#.#.#. ...#... #.###.# ..+.+.. .+X.X+. ..+.+.. #.#.#.# ...#... .##..#. .......',
    '...#... #.#..## ..#.... .##.#X. ....... .+.#.## .+.#... ....+.. #.#X.#. ..##... .+...#.',
    '.#...#. .#+.+#. .##.##. ...+... .X...X. ##.#.## ...#... .+.#.+. .#...#. .#.#.#. .......',
    '....... .#.#.#. .+.#.+. ##...## ...X... .#.X.## .#..... .+.##.. ...#..# .#...#. ..#....',
    // II — forest and water
    '.++.... .+#.#.. ...+#.. ###.##. ....... ~~~.~~~ .+....+ .+.#X.. ..##... .#...## ...+...',
    '..~..+. #.~.##. ..~..+. .##.#.. ....#.. ++.X.++ ..#.... .#..~.. .+..~.# .##.~.. .......',
    '.+..~.. .##.~.# .+..~.. X.X...X ...+... .~~.~~. ....... ##.+.## ...#... .#+.+#. .#.....',
    '.##.+.. ...+.+. ~~~.~~~ ..#.#.. .+#.#.+ ....... .X.#.X. .++#++. ...#... #.#..## .......',
    '...+... ~.~.#.~ ..#.#.. .#...#. .#.X.#. ~..+..~ .#...#. .+.#.+. ...#... .#.~.#. ..+....',
    // III — furnace district
    '.X...X. .##.##. ...#... X..#..X .#...#. .###.#. ....... #..X..# ..##.#. .#..... .#.X...',
    '.#..X.. .#..#.# ##....# ...X... .X.#.X. .#.#.#. ...#... #.#..## ..X.... .###.#. .......',
    '...##.. .X....X ..#.#.. #.#.### ...+... .XX.XX. ....... .#.#.#. .#.#.#. ...#... .X...#.',
    '.#.#.#. .X...X. ..###.. #...#.# .#.X... .#.#.#. ....... X.##.X. ...#... .#...## .#.#...',
    '..#.#.. .##.##. ....... .X.#.X. .#...#. #..X..# .#...#. .##.##. ....... .X.#.#. ...#...',
    // IV — frozen pass
    '.._._.. .#_._#. .#___#. .._#_.. #._._.# ..___.. .#_._#. .X...X. ...#... .##.##. .......',
    '.___... ._#_.#. ._#_.#. .___... X...X.# .#___.. .#_#_#. .._._#. #.___.. ..#.#.. .......',
    '.~.._.. .~.#_#. ...#_.. ~#.___. ...~.~. .X.~.~. .#..... .#___#. ...#... #.#..## .......',
    '.+..#.. .#.___. ..._#_. #.____. ..X...X .__.#.. ._#.#.# ._..#.. .__..+. .#...#. ...#...',
    '....... .#.X.#. .#___#. ._..._. #_#.#_# ._____. ..X.X.. .#...#. .##.##. ...#... .+...+.',
    // V — summit
    '.X.#... .#.#.#. ...+.X. ~~~.~~~ ...#... .X.#.X. .#...#. .#.#.#. ...#... .##.##. .......',
    '..##.+. .~...#. .~.X.#. ...#... .#...## #..X... .##.#.. ...+..# .~.#.~. .#.#.#. .......',
    '.#...#. .#._.#. ..._... XX._.XX .#._.#. ...#... .++#++. .#...#. .X.#.X. ...#... .##....',
    '..#.#.. .##.##. ...+... .X.#.X. .#.#.#. ...#... #.X.X.# .+...+. .##.##. .#...#. ...X...',
    '....... .X...X. .#.#.#. .#.#.#. ...+... ##.X.## ...+... .#.#.#. .X.#.X. .#...#. .......',
  ];
  const locked = (x, y) =>
    (y < 2 && [0, 1, 12, 13, 24, 25].includes(x)) ||
    (y >= 24 && [8, 9, 16, 17].includes(x)) ||
    (x >= 11 && x <= 14 && y >= 23);
  const core = (x, y) => y >= 24 && (x === 12 || x === 13);
  function protect(m) {
    for (let y = 0; y < H; y++)
      for (let x = 0; x < H; x++)
        if (locked(x, y)) m[x + y * H] = x >= 11 && x <= 14 && y >= 23 && !core(x, y) ? 1 : 0;
    return m;
  }
  function make(i) {
    const rows = plans[i].split(' '),
      right = plans[i % 5 === 2 ? i - 1 : i].split(' ');
    if (
      rows.length !== 11 ||
      rows.some((row) => row.length !== 7 || [...row].some((c) => !glyphs.includes(c)))
    )
      throw Error('Bad map ' + (i + 1));
    const m = new Uint8Array(H * H);
    for (let y = 1; y < 12; y++)
      for (let x = 0; x < N; x++) {
        const k = glyphs.indexOf(x <= 6 ? rows[y - 1][x] : right[y - 1][12 - x]);
        const p = (x + y * H) * 2;
        m[p] = m[p + 1] = m[p + H] = m[p + H + 1] = k;
      }
    return protect(m);
  }
  function tile(m, i) {
    const p = 2 * ((i % N) + Math.floor(i / N) * H);
    let type = 0;
    for (const k of [p, p + 1, p + H, p + H + 1]) {
      const v = m[k];
      if (v === 2 || v === 3) return v;
      if (v === 1 || !type) type = v;
    }
    return type;
  }
  const dirs = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ];
  function neighbor(i, d) {
    let [x, y] = dirs[d];
    x += i % N;
    y += Math.floor(i / N);
    return x < 0 || y < 0 || x >= N || y >= N ? -1 : x + y * N;
  }
  // Weighted distance to a target. One extra cost per layer of breakable cover.
  function field(m, target, canBreak = true) {
    const dist = new Float32Array(N * N).fill(Infinity),
      queue = [target];
    dist[target] = 0;
    for (let j = 0; j < queue.length; j++) {
      const i = queue[j];
      for (let d = 0; d < 4; d++) {
        const id = neighbor(i, d);
        if (id < 0 || dist[id] <= dist[i] + 1) continue;
        const v = tile(m, id);
        if (v === 2 || v === 3 || (!canBreak && v === 1)) continue;
        const cost = dist[i] + (v === 1 ? 3 : 1);
        if (cost < dist[id]) {
          dist[id] = cost;
          queue.push(id);
        }
      }
    }
    return dist;
  }
  function valid(m) {
    if (m.length !== H * H || m.some((v) => !Number.isInteger(v) || v < 0 || v > 5)) return false;
    const dist = field(m, base);
    return [...ports, ...starts].every((i) => Number.isFinite(dist[i]));
  }
  const night = (i) => [3, 8, 13, 18, 23].includes(i);
  return {
    N,
    H,
    base,
    ports,
    starts,
    make,
    protect,
    core,
    locked,
    dirs,
    neighbor,
    field,
    valid,
    tile,
    night,
    count: plans.length,
  };
})();
if (typeof module !== 'undefined') module.exports = BattleMaps;
