// 离线缓存：首次访问后可离线游玩
const CACHE = 'starlight-v1';
const FILES = ['./', 'index.html', 'css/style.css', 'icon.svg', 'manifest.webmanifest',
  'js/main.js', 'js/data/types.js', 'js/data/moves.js', 'js/data/species.js', 'js/data/items.js', 'js/data/maps.js',
  'js/art/color.js', 'js/art/monsterArt.js', 'js/art/tiles.js', 'js/art/sprites.js',
  'js/game/monster.js', 'js/game/state.js', 'js/game/battle.js', 'js/game/world.js', 'js/game/scripts.js',
  'js/ui/input.js', 'js/ui/ui.js', 'js/ui/sound.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(r => { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request)));
});
