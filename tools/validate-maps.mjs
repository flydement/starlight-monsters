// 校验地图：传送点合法、所有道具/NPC/告示牌/传送点均可到达
import { buildWorld } from '../js/data/maps.js';
import { SOLID } from '../js/art/tiles.js';
const MAPS = buildWorld();
let errors = 0;
const err = (...a) => { errors++; console.log('✗', ...a); };
for (const m of Object.values(MAPS)) {
  const block = new Set();
  m.npcs.forEach(n => { if (!n.moveOnDefeat) block.add(n.x + ',' + n.y); });
  m.items.forEach(i => block.add(i.x + ',' + i.y));
  m.signs.forEach(i => block.add(i.x + ',' + i.y));
  m.dens.forEach(i => block.add(i.x + ',' + i.y));
  const walk = (x, y) => { const c = m.tileAt(x, y); return c !== null && !SOLID.has(c) && !block.has(x + ',' + y); };
  for (const w of m.warps) {
    const t = MAPS[w.to];
    if (!t) { err(m.id, 'warp to missing', w.to); continue; }
    const c = t.tileAt(w.tx, w.ty);
    if (c === null || SOLID.has(c)) err(m.id, '->', w.to, 'arrival solid', w.tx, w.ty, c);
    if (t.warps.some(x => x.x === w.tx && x.y === w.ty)) err(m.id, '->', w.to, 'arrival is a warp', w.tx, w.ty);
  }
  // BFS 从所有到达点出发
  const starts = Object.values(MAPS).flatMap(o => o.warps.filter(w => w.to === m.id).map(w => [w.tx, w.ty]));
  if (m.id === 'home') starts.push([4, 4]);
  const seen = new Set(); const q = [...starts];
  starts.forEach(([x, y]) => seen.add(x + ',' + y));
  while (q.length) {
    const [x, y] = q.shift();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy, k = nx + ',' + ny;
      if (seen.has(k) || !walk(nx, ny)) continue;
      seen.add(k); q.push([nx, ny]);
    }
  }
  const adj = (x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]].some(([dx, dy]) => seen.has((x + dx) + ',' + (y + dy)));
  m.items.forEach(i => { if (!adj(i.x, i.y)) err(m.id, 'item unreachable', i.item, i.x, i.y); });
  m.npcs.forEach(n => { if (!adj(n.x, n.y)) err(m.id, 'npc unreachable', n.name || n.id, n.x, n.y); });
  m.signs.forEach(n => { if (!adj(n.x, n.y)) err(m.id, 'sign unreachable', n.x, n.y); });
  m.dens.forEach(n => { if (!adj(n.x, n.y)) err(m.id, 'den unreachable', n.x, n.y); });
  m.warps.forEach(w => { if (!seen.has(w.x + ',' + w.y) && !adj(w.x, w.y)) err(m.id, 'warp unreachable', w.x, w.y, '->', w.to); });
  // 训练家视线上的格子必须可走（否则永远不会被触发也可以，只提示）
  console.log('✓', m.id.padEnd(14), `${m.w}x${m.h}`, 'reachable', seen.size, 'npcs', m.npcs.length, 'items', m.items.length);
}
console.log(errors ? `${errors} errors` : 'ALL OK');
process.exit(errors ? 1 : 0);
