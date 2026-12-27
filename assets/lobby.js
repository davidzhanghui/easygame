'use strict';

const paths = {
  game: 'M8 5h8q4 0 5 6l1 6q0 5-4 2l-3-3H9l-3 3q-4 3-4-2l1-6q1-6 5-6ZM6 11h4M8 9v4m7-1h.1m2.5-2h.1',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 7v5l3 2',
  heart: 'M12 21C10 19 2 14 2 8.5A5.5 5.5 0 0 1 12 5.5a5.5 5.5 0 0 1 10 3C22 14 14 19 12 21Z',
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0ZM16 16l5 5',
  play: 'M6 4v16l13-8Z',
  dice: 'M4 6q0-2 2-2h12q2 0 2 2v12q0 2-2 2H6q-2 0-2-2ZM8 8h.4m7.2 0h.4M12 12h.1M8 16h.4m7.2 0h.4',
  monitor: 'M3 4h18v12H3ZM12 16v4m-4 0h8',
  moon: 'M20.5 14A9 9 0 0 1 10 3.5 9 9 0 1 0 20.5 14Z',
  sun: 'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5',
  download: 'M12 3v12m-5-5 5 5 5-5M3 15v5h18v-5',
  close: 'M6 6l12 12M6 18 18 6',
  info: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 11v5m0-9v.3',
};
const icon = name => '<svg aria-hidden="true" viewBox="0 0 24 24" class="symbol icon-' + name + '"><path d="' + paths[name] + '"/></svg>';
document.querySelectorAll('[data-icon]').forEach(el => { el.innerHTML = icon(el.dataset.icon); });
const byId = id => document.getElementById(id);
if (!document.documentElement.dataset.desktop) {
  const source = byId("filmSource");
  source.replaceWith(source.content);
}
const grid = byId('grid'), q = byId('q'), details = byId('details');
const games = new Map(GAMES.map(g => [g.dir, g]));
const featured = ['sky-talon','kart-racer','sky-farm','tetris','raiden','snake','bubble-dragon','tank-battle',
  'super-mario-bros','breakout','galaga','pacman','talking-cat','flappy-bird'];
const library = [...new Set([...featured, ...games.keys()])].filter(dir => games.has(dir));
const storageKey = key => 'easygame.lobby.' + key;
function readList(key) {
  try {
    const ids = JSON.parse(localStorage.getItem(storageKey(key)));
    if (Array.isArray(ids)) {
      const available = [...new Set(ids.filter(id => games.has(id)))];
      if (available.length !== ids.length) saveList(key, available);
      return available;
    }
  } catch (_) {}
  return [];
}
function saveList(key, list) {
  try { localStorage.setItem(storageKey(key), JSON.stringify(list)); } catch (_) {}
}
let favorites = readList('favorites'), recent = readList('recent');
const saved = history.state?.lobby || {};
let shelf = ['favorites','recent'].includes(saved.shelf) ? saved.shelf : 'games';
let activeCat = Object.prototype.hasOwnProperty.call(CATS, saved.cat) ? saved.cat : 'all';
q.value = saved.query || '';
function remember() {
  try { history.replaceState({ ...history.state, lobby: {shelf, cat: activeCat, query: q.value} }, ''); } catch (_) {}
}

function local(g, field) {
  return lang === 'zh' ? g[field] : g[field + ({en:'En', ja:'Ja', ko:'Ko'})[lang]] || g[field + 'En'];
}
const nameOf = g => lang === 'zh' ? g.name : g.enName;
const link = dir => 'games/' + dir + '/index.html?lang=' + lang;
const gameText = new Map(GAMES.map(g => [g.dir, Object.keys(g).filter(key => key !== 'cover').flatMap(key => g[key]).join(' ').toLowerCase()]));
function updateHotLink() {
  const hot = byId('hotLink'), dir = recent[0] || 'raiden';
  hot.href = link(dir);
  hot.dataset.launch = dir;
  hot.querySelector('span').textContent = recent.length ? t('replay') + ' · ' + nameOf(games.get(dir)) : t('hot');
}
function localizeLobby() {
  q.placeholder = t('search');
  q.setAttribute('aria-label', t('search'));
  byId('summary').textContent = t('summary').replace('{n}', games.size);
  byId('closeInfo').setAttribute('aria-label', t('close'));
  updateHotLink();
}
function cover(g) {
  const file = g.cover || 'cover.webp';
  return '<img class="art" src="games/' + g.dir + '/' + file + '" alt="" decoding="async">';
}
function card(g) {
  const title = nameOf(g), fav = favorites.includes(g.dir);
  const label = local(g, 'sub');
  return '<article class="tile" data-id="' + g.dir + '">' +
    '<a class="launch" href="' + link(g.dir) + '" data-launch="' + g.dir + '">' +
      '<div class="cover">' + cover(g) + '<span class="go">' + icon('play') + '</span></div>' +
      '<h3>' + title + '</h3><p><span class="category">' + CATS[g.cat][lang] + ' · </span>' + label + '</p></a>' +
    '<div class="tile-actions"><button class="save" aria-pressed="' + fav + '" aria-label="' + t(fav ? 'unfavorite' : 'favorite') + ' ' + title + '">' + icon('heart') + '</button>' +
    '<button class="infoBtn" aria-label="' + t('details') + ' · ' + title + '">' + icon('info') + '</button></div></article>';
}
function render() {
  const kw = q.value.toLowerCase().trim();
  const dirs = shelf === 'games' ? library : shelf === 'favorites' ? favorites : recent;
  const list = dirs.filter(dir => (activeCat === 'all' || games.get(dir).cat === activeCat) && gameText.get(dir).includes(kw));
  document.querySelectorAll('[data-shelf]').forEach(a => a.setAttribute('aria-current', a.dataset.shelf === shelf ? 'true' : 'false'));
  document.querySelectorAll('[data-cat]').forEach(b => b.setAttribute('aria-pressed', b.dataset.cat === activeCat));
  byId('shelfTitle').textContent = t(shelf === 'games' ? 'nav.games' : shelf);
  byId('countLine').textContent = t('count').replace('{n}', list.length);
  const empty = dirs.length ? 'empty.t' : shelf === 'favorites' ? 'noFav' : 'noRecent';
  grid.innerHTML = list.length ? list.map(dir => card(games.get(dir))).join('') :
    '<div class="empty"><p>' + t(empty) + '</p><button id="reset">' + t('reset') + '</button></div>';
  remember();
}

function switchShelf(next) {
  shelf = next;
  activeCat = 'all';
  q.value = '';
  render();
  byId('filters').scrollLeft = 0;
}
byId('shelves').addEventListener('click', e => {
  const a = e.target.closest('[data-shelf]');
  if (!a) return;
  e.preventDefault();
  switchShelf(a.dataset.shelf);
  byId('games').scrollIntoView();
});
byId('filters').addEventListener('click', e => {
  const b = e.target.closest('[data-cat]');
  if (!b) return;
  activeCat = b.dataset.cat;
  render();
  b.scrollIntoView({block:'nearest',inline:'nearest'});
});
grid.addEventListener('click', e => {
  if (e.target.id === 'reset') {
    switchShelf('games'); q.focus(); return;
  }
  const tile = e.target.closest('article');
  if (!tile) return;
  const dir = tile.dataset.id, g = games.get(dir);
  if (e.target.closest('.save')) {
    const index = [...grid.children].indexOf(tile);
    favorites = favorites.includes(dir) ? favorites.filter(id => id !== dir) : [dir, ...favorites];
    saveList('favorites', favorites);
    render();
    const next = grid.children[Math.min(index, grid.children.length - 1)];
    next.querySelector('button').focus({preventScroll:true});
  } else if (e.target.closest('.infoBtn')) {
    byId('info').innerHTML = cover(g) + '<section><h2 id="gameName">' + nameOf(g) +
      '</h2><p>' + local(g,'desc') + '</p><small>' + [local(g,'flag'), ...local(g,'tags')].filter(Boolean).join(' · ') +
      '</small><a href="' + link(dir) + '" data-launch="' + dir + '">' + t('card.play') + '</a></section>';
    details.showModal();
  }
});
details.addEventListener('click', e => { if (e.target === details) details.close(); });
function record(dir) {
  recent = [dir, ...recent.filter(id => id !== dir)];
  saveList('recent', recent);
}
document.addEventListener('click', e => {
  const a = e.target.closest('[data-launch]');
  if (a) {
    record(a.dataset.launch);
    if (details.open) details.close();
  }
});
byId('random').addEventListener('click', () => {
  const choices = library.filter(dir => dir !== recent[0]);
  const dir = choices[Math.floor(Math.random()*choices.length)];
  record(dir);
  location.assign(link(dir));
});
q.addEventListener('input', render);
document.addEventListener('keydown', e => {
  if (details.open || e.isComposing || e.ctrlKey || e.altKey || e.metaKey) return;
  if (e.key === '/' && document.activeElement !== q) {
    e.preventDefault(); q.focus(); q.select(); byId('games').scrollIntoView();
  } else if (e.key === 'Enter' && document.activeElement === q) {
    grid.querySelector('.launch')?.click();
  }
});
window.addEventListener('pageshow', e => {
  if (e.persisted) { updateHotLink(); if (shelf === 'recent') render(); }
});
const topButton = byId('toTop');
addEventListener('scroll', () => topButton.classList.toggle('show', scrollY > 600));
topButton.addEventListener('click', () => { byId('random').focus({preventScroll:true}); scrollTo(0,0); });
applyLang();
