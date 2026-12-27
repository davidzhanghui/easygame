/* 五子棋共享引擎：五元组增量评估 + 连珠禁手 + Zobrist 置换表 + Alpha-Beta 迭代加深 */
(function (root) {
  'use strict';
  const N = 15, EMPTY = 0, BLACK = 1, WHITE = 2;
  const WIN = [];
  const OF = Array.from({ length: N * N }, () => []);
  for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const ex = x + dx * 4, ey = y + dy * 4;
      if (ex < 0 || ex >= N || ey < 0 || ey >= N) continue;
      const cells = []; for (let k = 0; k < 5; k++) cells.push((y + dy * k) * N + x + dx * k);
      const id = WIN.length; WIN.push(cells); cells.forEach(cc => OF[cc].push(id));
    }
  }
  const NW = WIN.length, TUP = [0, 1, 14, 180, 3000, 1e7];
  const DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]];

  // 预计算每个格子的 5x5 邻域（用于增量维护 nearCount）
  const NEAR = Array.from({ length: N * N }, (_, p) => {
    const x0 = p % N, y0 = (p / N) | 0, arr = [];
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      if (!dx && !dy) continue;
      const x = x0 + dx, y = y0 + dy;
      if (x >= 0 && y >= 0 && x < N && y < N) arr.push(y * N + x);
    }
    return Int16Array.from(arr);
  });

  // 确定性 Zobrist 键（双 32 位防碰撞）
  let seed = 0x5f3759df;
  const rand32 = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0);
  const Z1 = new Uint32Array(3 * N * N), Z2 = new Uint32Array(3 * N * N);
  for (let i = 0; i < Z1.length; i++) { Z1[i] = rand32(); Z2[i] = rand32(); }

  // 置换表懒分配（仅首次搜索时分配，主线程零占用）
  const TT_SIZE = 1 << 17, TT_MASK = TT_SIZE - 1;
  let ttKey1 = null, ttKey2 = null, ttDepth = null, ttFlag = null, ttVal = null, ttMove = null;
  function ensureTT() {
    if (ttKey1) return;
    ttKey1 = new Uint32Array(TT_SIZE);
    ttKey2 = new Uint32Array(TT_SIZE);
    ttDepth = new Int8Array(TT_SIZE);
    ttFlag = new Uint8Array(TT_SIZE);
    ttVal = new Float64Array(TT_SIZE);
    ttMove = new Int16Array(TT_SIZE);
  }

  function createPos() {
    const board = new Int8Array(N * N);
    const wb = new Int8Array(NW), ww = new Int8Array(NW);
    const nearCount = new Uint8Array(N * N);
    let evalB = 0, stones = 0, h1 = 0, h2 = 0;

    const wval = w => wb[w] && ww[w] ? 0 : wb[w] ? TUP[wb[w]] : ww[w] ? -TUP[ww[w]] : 0;

    function place(p, col) {
      board[p] = col; stones++;
      const zi = col * N * N + p; h1 = (h1 ^ Z1[zi]) >>> 0; h2 = (h2 ^ Z2[zi]) >>> 0;
      const nb = NEAR[p];
      for (let i = 0; i < nb.length; i++) nearCount[nb[i]]++;
      const of = OF[p];
      for (let i = 0; i < of.length; i++) {
        const w = of[i];
        evalB -= wval(w);
        if (col === BLACK) wb[w]++; else ww[w]++;
        evalB += wval(w);
      }
    }
    function remove(p) {
      const col = board[p];
      const zi = col * N * N + p; h1 = (h1 ^ Z1[zi]) >>> 0; h2 = (h2 ^ Z2[zi]) >>> 0;
      const nb = NEAR[p];
      for (let i = 0; i < nb.length; i++) nearCount[nb[i]]--;
      const of = OF[p];
      for (let i = 0; i < of.length; i++) {
        const w = of[i];
        evalB -= wval(w);
        if (col === BLACK) wb[w]--; else ww[w]--;
        evalB += wval(w);
      }
      board[p] = EMPTY; stones--;
    }
    function reset() {
      board.fill(0); wb.fill(0); ww.fill(0); nearCount.fill(0);
      evalB = 0; stones = 0; h1 = 0; h2 = 0;
    }
    function fiveAt(p) {
      const of = OF[p];
      for (let i = 0; i < of.length; i++) {
        const w = of[i];
        if (wb[w] === 5 || ww[w] === 5) return WIN[w];
      }
      return null;
    }

    const lineBuf = new Int8Array(11);
    function fillLine(p, dx, dy, col) {
      const x0 = p % N, y0 = (p / N) | 0;
      for (let k = -5; k <= 5; k++) {
        const x = x0 + dx * k, y = y0 + dy * k;
        lineBuf[k + 5] = (x < 0 || y < 0 || x >= N || y >= N) ? 2 : (board[y * N + x] === col ? 1 : (board[y * N + x] === EMPTY ? 0 : 2));
      }
    }
    function runLen(s, i) { let a = i, b = i; while (a > 0 && s[a - 1] === 1) a--; while (b < 10 && s[b + 1] === 1) b++; return b - a + 1; }
    function covers(s, j) { let a = j, b = j; while (a > 0 && s[a - 1] === 1) a--; while (b < 10 && s[b + 1] === 1) b++; return a <= 5 && b >= 5; }
    function exactFive(s, j) { if (s[j] !== 0) return false; s[j] = 1; const r = runLen(s, j) === 5 && covers(s, j); s[j] = 0; return r; }
    function fourCount(s) { let n = 0; for (let j = 0; j <= 10; j++) if (exactFive(s, j)) n++; return n; }
    function isOpenThree(s) {
      for (let j = 0; j <= 10; j++) {
        if (s[j] !== 0) continue;
        s[j] = 1;
        let fives = 0; for (let k = 0; k <= 10; k++) if (exactFive(s, k)) fives++;
        const live = fives >= 2 && runLen(s, 5) === 4;
        s[j] = 0;
        if (live) return true;
      }
      return false;
    }
    function forbidden(p) {
      if (board[p] !== EMPTY) return false;
      board[p] = BLACK;
      let fours = 0, threes = 0, five = false, over = false;
      for (let d = 0; d < 4; d++) {
        fillLine(p, DIRS[d][0], DIRS[d][1], BLACK);
        const r = runLen(lineBuf, 5);
        if (r === 5) five = true; else if (r > 5) over = true;
        const f = fourCount(lineBuf);
        if (f) fours += f >= 2 && r === 4 ? 1 : f;
        else if (isOpenThree(lineBuf)) threes++;
      }
      board[p] = EMPTY;
      if (five) return false;
      return over || fours >= 2 || threes >= 2;
    }

    function scorePoint(q) {
      let s = 0;
      const of = OF[q];
      for (let i = 0; i < of.length; i++) {
        const w = of[i], b = wb[w], wh = ww[w];
        if (!wh) s += TUP[b + 1] - TUP[b];
        if (!b) s += TUP[wh + 1] - TUP[wh];
      }
      return s;
    }
    function candidates(col, limit, checkForbid, renju, ttBest) {
      if (!stones) return [7 * N + 7];
      const qs = new Int16Array(N * N);
      const ss = new Float64Array(N * N);
      let cnt = 0;
      for (let q = 0; q < N * N; q++) {
        if (board[q] || !nearCount[q]) continue;
        if (checkForbid && renju && col === BLACK && forbidden(q)) continue;
        let s = scorePoint(q);
        if (q === ttBest) s += 1e9;
        qs[cnt] = q; ss[cnt] = s; cnt++;
      }
      const k = Math.min(limit, cnt);
      const out = new Array(k);
      for (let i = 0; i < k; i++) {
        let bi = i, bs = ss[i];
        for (let j = i + 1; j < cnt; j++) {
          if (ss[j] > bs) { bs = ss[j]; bi = j; }
        }
        out[i] = qs[bi];
        if (bi !== i) {
          const tq = qs[i]; qs[i] = qs[bi]; qs[bi] = tq;
          const ts = ss[i]; ss[i] = ss[bi]; ss[bi] = ts;
        }
      }
      return out;
    }

    function search(col, opt, renju) {
      ensureTT();
      ttFlag.fill(0);
      const deadline = Date.now() + opt.time;
      let stop = false, nodes = 0;
      const opp = col === BLACK ? WHITE : BLACK;

      function ab(side, depth, alpha, beta, last) {
        if (last >= 0 && fiveAt(last)) return -1e9 + (20 - depth);
        if ((++nodes & 511) === 0 && Date.now() > deadline) stop = true;
        if (depth === 0 || stop) return side === BLACK ? evalB : -evalB;
        const origAlpha = alpha;
        const idx = h1 & TT_MASK;
        let ttBest = -1;
        if (ttFlag[idx] && ttKey1[idx] === h1 && ttKey2[idx] === h2) {
          ttBest = ttMove[idx];
          if (ttDepth[idx] >= depth) {
            const v = ttVal[idx], f = ttFlag[idx];
            if (f === 1) return v;
            if (f === 2 && v > alpha) alpha = v;
            else if (f === 3 && v < beta) beta = v;
            if (alpha >= beta) return v;
          }
        }
        const cs = candidates(side, opt.width, false, renju, ttBest);
        if (!cs.length) return 0;
        let best = -Infinity, bestQ = cs[0];
        const nextSide = side === BLACK ? WHITE : BLACK;
        for (let i = 0; i < cs.length; i++) {
          const q = cs[i];
          place(q, side);
          const v = -ab(nextSide, depth - 1, -beta, -alpha, q);
          remove(q);
          if (v > best) { best = v; bestQ = q; }
          if (v > alpha) alpha = v;
          if (alpha >= beta) break;
        }
        if (!stop) {
          ttKey1[idx] = h1; ttKey2[idx] = h2;
          ttDepth[idx] = depth; ttVal[idx] = best; ttMove[idx] = bestQ;
          ttFlag[idx] = best <= origAlpha ? 3 : (best >= beta ? 2 : 1);
        }
        return best;
      }

      const root = candidates(col, opt.width + 4, true, renju, -1);
      if (!root.length) return -1;
      for (let i = 0; i < root.length; i++) {
        const q = root[i]; place(q, col); const f = fiveAt(q); remove(q); if (f) return q;
      }
      const oppCands = candidates(opp, 40, false, renju, -1);
      let block = -1;
      for (let i = 0; i < oppCands.length; i++) {
        const q = oppCands[i]; place(q, opp); const f = fiveAt(q); remove(q);
        if (f) { block = q; break; }
      }
      if (block >= 0 && (!renju || col !== BLACK || !forbidden(block))) return block;

      let bestMove = root[0];
      const scoreMap = new Float64Array(N * N);
      for (let d = 1; d <= opt.depth; d++) {
        let alpha = -Infinity, iterBest = -1;
        for (let i = 0; i < root.length; i++) {
          const q = root[i];
          place(q, col);
          const v = -ab(opp, d - 1, -Infinity, -alpha, q) + (opt.noise ? (Math.random() - 0.5) * opt.noise : 0);
          remove(q);
          if (stop) break;
          scoreMap[q] = v;
          if (v > alpha) { alpha = v; iterBest = q; }
        }
        if (stop && iterBest < 0) break;
        if (iterBest >= 0) bestMove = iterBest;
        if (stop || alpha > 5e8) break;
        root.sort((a, b) => scoreMap[b] - scoreMap[a]);
      }
      return bestMove;
    }

    return {
      board, nearCount,
      get evalB() { return evalB; },
      place, remove, reset, fiveAt, forbidden, search
    };
  }

  root.GM_CORE = { N, EMPTY, BLACK, WHITE, createPos };
})(typeof self !== 'undefined' ? self : window);
