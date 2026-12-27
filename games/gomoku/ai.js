/* 五子棋 AI Web Worker */
importScripts('ai-core.js');
self.onmessage = function (e) {
  const { id, moves, col, opt, renju } = e.data;
  const pos = self.GM_CORE.createPos();
  for (let i = 0; i < moves.length; i++) {
    pos.place(moves[i], i % 2 === 0 ? self.GM_CORE.BLACK : self.GM_CORE.WHITE);
  }
  const q = pos.search(col, opt, renju);
  self.postMessage({ id, move: q });
};
