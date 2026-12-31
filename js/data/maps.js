// 银月地区 地图数据
// 室外地图用 "画笔" 程序化绘制，室内地图用字符画

export const LOOKS = {
  boy: { hair: '#3a2a20', style: 'short', shirt: '#3d7be0', pants: '#2a3050', hat: '#e8485a' },
  girl: { hair: '#6a3a2a', style: 'long', shirt: '#ff7ab0', pants: '#4a3a6a', hat: '#ffffff' },
  mom: { hair: '#8a4a2a', style: 'bun', shirt: '#ffb86a', pants: '#7a5a4a' },
  prof: { hair: '#d0d0d8', style: 'short', shirt: '#7fb0ff', coat: '#ffffff', pants: '#4a5a7a' },
  rival: { hair: '#7a4a8a', style: 'spiky', shirt: '#2fb8a0', pants: '#2a3a3a' },
  kid: { hair: '#2a2020', style: 'short', shirt: '#ffcf3a', pants: '#3a6ad0', hat: '#4ac46a' },
  lass: { hair: '#e8a040', style: 'pony', shirt: '#ff9ad6', pants: '#ffffff' },
  old: { hair: '#e0e0e0', style: 'bald', shirt: '#8a6a4a', pants: '#5a4a3a' },
  oldlady: { hair: '#d8d8e0', style: 'bun', shirt: '#a070c0', pants: '#5a4a6a' },
  hiker: { hair: '#4a2a1a', style: 'short', shirt: '#c86a3a', pants: '#5a4a2a', hat: '#7a5a3a' },
  bug: { hair: '#3a2a20', style: 'short', shirt: '#9bd65a', pants: '#5a6a3a', hat: '#f0e090' },
  sailor: { hair: '#2a2020', style: 'short', shirt: '#ffffff', pants: '#2a4aa0', hat: '#ffffff' },
  nurse: { hair: '#ff8ab0', style: 'pony', shirt: '#ffffff', pants: '#ffd6e6', hat: '#ffffff' },
  clerk: { hair: '#4a3020', style: 'short', shirt: '#3d7be0', pants: '#2a3050' },
  guard: { hair: '#2a2020', style: 'short', shirt: '#4a5a8a', pants: '#2a3050', hat: '#2a3a6a' },
  ace: { hair: '#d03a3a', style: 'spiky', shirt: '#2a2a3a', pants: '#4a4a5a' },
  acef: { hair: '#3a8ad0', style: 'long', shirt: '#2a2a3a', pants: '#4a4a5a' },
  fighter: { hair: '#2a2020', style: 'bald', shirt: '#ffffff', pants: '#ffffff', skin: '#e8b890' },
  skier: { hair: '#6a4a2a', style: 'short', shirt: '#3dbbe0', pants: '#2a3050', hat: '#ff5a6e' },
  fisher: { hair: '#4a3020', style: 'short', shirt: '#5a8a5a', pants: '#3a4a3a', hat: '#d0b070' },
  leader1: { hair: '#4ac46a', style: 'long', shirt: '#3e9a3a', pants: '#f0f0d0' },
  leader2: { hair: '#3a8ad0', style: 'pony', shirt: '#5ab8f0', pants: '#ffffff' },
  leader3: { hair: '#ff7a2d', style: 'spiky', shirt: '#c83a2a', pants: '#3a2a2a', skin: '#e8b890' },
  leader4: { hair: '#5a3ad0', style: 'long', shirt: '#2a2a5a', coat: '#6a4ad0', pants: '#1a1a3a' },
  elite1: { hair: '#3a2a5a', style: 'long', shirt: '#4a3a6a', coat: '#2a1a3a', pants: '#1a1a2a' },
  elite2: { hair: '#e8f6ff', style: 'long', shirt: '#9fd8ff', pants: '#ffffff' },
  champion: { hair: '#3a2a5a', style: 'spiky', shirt: '#d0303a', coat: '#ffcf3a', pants: '#1a1a2a', hat: '#ffffff' },
  sage: { hair: '#ffffff', style: 'bald', shirt: '#6a6ab0', pants: '#4a4a8a' },
};

export const BADGES = [
  { name: '新芽徽章', color: '#5cc85a', type: 'grass' },
  { name: '浪花徽章', color: '#4a9af0', type: 'water' },
  { name: '炽焰徽章', color: '#f06a30', type: 'fire' },
  { name: '龙鳞徽章', color: '#7a5af0', type: 'dragon' },
];

// 宿敌根据玩家初始幻兽选择克制属性
export const RIVAL_PICK = { 1: 4, 4: 7, 7: 1 };

function seeded(str) {
  let s = 0; for (const c of str) s = (s * 31 + c.charCodeAt(0)) >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

const MAPS = {};
export function getMap(id) { return MAPS[id]; }
export function allMaps() { return MAPS; }

class MapDef {
  constructor(o) { Object.assign(this, o); }
  tileAt(x, y) { if (x < 0 || y < 0 || x >= this.w || y >= this.h) return null; return this.tiles[y][x]; }
  zoneAt(x, y) { return (this.zones || []).find(z => x >= z.rect[0] && y >= z.rect[1] && x < z.rect[0] + z.rect[2] && y < z.rect[1] + z.rect[3]); }
  encAt(x, y) { const z = this.zoneAt(x, y); return z ? z.enc : this.enc; }
}

function outdoor(id, name, w, h, fill, opt = {}) {
  const m = new MapDef({ id, name, w, h, tiles: Array.from({ length: h }, () => Array(w).fill(fill)), base: fill, warps: [], npcs: [], items: [], signs: [], dens: [], buildings: [], triggers: [], zones: [], enc: null, roam: 0, outdoor: true, bg: 'grass', ...opt });
  const r = seeded(id);
  const inb = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
  const api = {
    m, r,
    set(x, y, c) { if (inb(x, y)) m.tiles[y][x] = c; },
    rect(x, y, ww, hh, c) { for (let j = y; j < y + hh; j++) for (let i = x; i < x + ww; i++) api.set(i, j, c); },
    border(c, t = 2) { api.rect(0, 0, w, t, c); api.rect(0, h - t, w, t, c); api.rect(0, 0, t, h, c); api.rect(w - t, 0, t, h, c); },
    blob(cx, cy, rx, ry, c, on = null) {
      for (let j = Math.floor(cy - ry - 1); j <= cy + ry + 1; j++) for (let i = Math.floor(cx - rx - 1); i <= cx + rx + 1; i++) {
        const d = ((i - cx) / rx) ** 2 + ((j - cy) / ry) ** 2;
        if (d < 1 - r() * 0.3 && inb(i, j) && (!on || on.includes(m.tiles[j][i]))) m.tiles[j][i] = c;
      }
    },
    scatter(c, n, [x, y, ww, hh], on = [fill]) {
      for (let k = 0, tries = 0; k < n && tries < n * 30; tries++) {
        const i = x + Math.floor(r() * ww), j = y + Math.floor(r() * hh);
        if (inb(i, j) && on.includes(m.tiles[j][i])) { m.tiles[j][i] = c; k++; }
      }
    },
    building(kind, x, y, bw, bh, o = {}) {
      const b = { kind, x, y, w: bw, h: bh, door: o.door ?? Math.floor(bw / 2), ...o };
      m.buildings.push(b);
      api.rect(x, y, bw, bh, 'x');
      const dx = x + b.door, dy = y + bh - 1;
      m.tiles[dy][dx] = o.doorTile || (fill === 'g' ? 'p' : fill);
      b.doorX = dx; b.doorY = dy;
      return b;
    },
    warp(x, y, to, tx, ty, dir, need) { m.warps.push({ x, y, to, tx, ty, dir, need }); },
    npc(o) { m.npcs.push({ dir: 0, ...o, id: o.id || `${id}_${o.x}_${o.y}` }); },
    trainer(x, y, dir, look, name, team, o = {}) {
      api.npc({ x, y, dir, look: LOOKS[look] || look, name, trainer: { name, team, ...o }, sight: o.sight ?? 3, ...o.npc });
    },
    item(x, y, item, n = 1) { m.items.push({ id: `${id}_${x}_${y}`, x, y, item, n }); },
    sign(x, y, text) { m.signs.push({ x, y, text }); api.set(x, y, m.tiles[y][x]); },
    den(x, y, table) { m.dens.push({ id: `${id}_den_${x}_${y}`, x, y, table }); },
    trigger(o) { m.triggers.push(o); },
  };
  return api;
}

function interior(id, name, rows, o = {}) {
  const h = rows.length, w = rows[0].length;
  const tiles = rows.map(r => r.split(''));
  let mat = null;
  tiles.forEach((row, y) => row.forEach((c, x) => { if (c === 'm') mat = { x, y }; }));
  return new MapDef({ id, name, w, h, tiles, base: 'o', warps: [], npcs: [], items: [], signs: [], dens: [], buildings: [], triggers: [], zones: [], enc: null, outdoor: false, bg: 'indoor', mat, ...o });
}

function add(m) { MAPS[m.id] = m; return m; }

// ---------------- 室内模板 ----------------
function centerRoom(id, townName) {
  const m = interior(id, townName + '·幻兽中心', [
    'WWNWWWWWNWW',
    'qooooooooPq',
    'oookkkkkooo',
    'ooooooooooo',
    'ooooooooooo',
    'vottooottov',
    'ooooooooooo',
    'ooooooooooo',
    'ooooomooooo',
  ], { heal: true });
  m.npcs.push({ id: id + '_nurse', x: 5, y: 1, dir: 0, look: LOOKS.nurse, name: '护理员 小桃', script: 'nurse' });
  m.npcs.push({ id: id + '_pc', x: 9, y: 1, dir: 0, invisible: true, script: 'pc' });
  return m;
}
function shopRoom(id, townName) {
  const m = interior(id, townName + '·友好商店', [
    'WNWWWWWNW',
    'oooooqqqq',
    'KKKoooooo',
    'ooooooooo',
    'oqqoooqqo',
    'ooooooooo',
    'ooooooooo',
    'oooomoooo',
  ]);
  m.npcs.push({ id: id + '_clerk', x: 1, y: 1, dir: 0, look: LOOKS.clerk, name: '店员', script: 'shop' });
  return m;
}
function houseRoom(id, name, npcs = []) {
  const m = interior(id, name, [
    'WNWWWWWNW',
    'qqooooyoo',
    'ooooooooo',
    'oottooooo',
    'ooooooooo',
    'ooooooovo',
    'ooooooooo',
    'oooomoooo',
  ]);
  npcs.forEach(n => m.npcs.push({ dir: 0, ...n, id: n.id || `${id}_${n.x}_${n.y}` }));
  return m;
}
function gymRoom(id, gym) {
  const m = interior(id, gym.town + '道馆', [
    'WWWWWNWNWWWWW',
    'WvAAAAAAAAAvW',
    'WAAAAAAAAAAAW',
    'WAAAAAAAAAAAW',
    'WAAAAAAAAAAAW',
    'WAvAAAAAAAvAW',
    'WAAAAAAAAAAAW',
    'WAAAAAAAAAAAW',
    'WAAAAAAAAAAAW',
    'WAAAAAAAAAAAW',
    'WAAAAAAAAAAAW',
    'WAAAAAAAAAAAW',
    'WAAAAAAAAAAAW',
    'WAvAAAAAAAvAW',
    'WAAAAAAAAAAAW',
    'WAAAAAAAAAAAW',
    'WWWWWWmWWWWWW',
  ], { bg: 'gym', gym: gym.idx });
  m.tiles.forEach((row, y) => row.forEach((c, x) => { if (c === 'A' && x === 6) row[x] = 'R'; }));
  gym.trainers.forEach((t, i) => m.npcs.push({
    id: `${id}_t${i}`, x: t.x, y: t.y, dir: t.dir, look: LOOKS[t.look], name: t.name, sight: 4,
    trainer: { name: t.name, team: t.team, intro: t.intro, lose: t.lose },
  }));
  m.npcs.push({
    id: `${id}_leader`, x: 6, y: 2, dir: 0, look: LOOKS[gym.look], name: gym.leader, sight: 0, script: 'leader', arg: gym.idx,
  });
  m.npcs.push({ id: `${id}_guide`, x: 8, y: 14, dir: 1, look: LOOKS.guard, name: '道馆向导', talk: gym.guide });
  return m;
}

export const GYMS = [
  {
    idx: 0, town: '微风镇', leader: '馆主 绿野', look: 'leader1', type: 'grass',
    team: [[55, 8], [27, 10]], reward: [['superpotion', 2], ['greatball', 5]],
    intro: '欢迎来到微风镇道馆！我是馆主绿野。\n草木虽柔，却能穿透岩石。让我看看你和幻兽之间的羁绊吧！',
    lose: '真是一阵清新的风！这枚新芽徽章属于你了。',
    guide: ['挑战者你好！绿野馆主使用草属性幻兽。', '火、冰、飞行、毒、虫属性的招式对草属性效果绝佳哦！', '馆主会在关键时刻使用「星辉化」，你也可以在道馆战中点击星辉按钮反击！'],
    trainers: [
      { x: 3, y: 11, dir: 2, look: 'lass', name: '园艺师 小禾', team: [[55, 7], [27, 7]], intro: '想见馆主？先过我这关！', lose: '呜，我的花园被吹乱了……' },
      { x: 9, y: 7, dir: 1, look: 'bug', name: '森林少年 阿树', team: [[15, 7], [16, 8]], intro: '森林的力量可不是盖的！', lose: '馆主比我强多了，加油吧！' },
    ],
  },
  {
    idx: 1, town: '潮汐市', leader: '馆主 海澜', look: 'leader2', type: 'water',
    team: [[49, 18], [25, 18], [44, 20]], reward: [['revive', 2], ['quickball', 5]],
    intro: '我是潮汐市道馆馆主海澜！\n大海时而平静，时而汹涌——你能承受多大的浪花呢？',
    lose: '你像海啸一样势不可挡！浪花徽章是你的了。',
    guide: ['海澜馆主使用水属性幻兽。', '电和草属性的招式对水属性效果绝佳！', '小心她的珊瑚星，它的防御很高。'],
    trainers: [
      { x: 3, y: 11, dir: 2, look: 'sailor', name: '水手 阿浪', team: [[49, 16], [25, 16]], intro: '乘风破浪，出发！', lose: '船翻了……' },
      { x: 9, y: 7, dir: 1, look: 'acef', name: '泳者 小渔', team: [[44, 17], [49, 17]], intro: '在水里我可是无敌的！', lose: '看来我还得多练练。' },
    ],
  },
  {
    idx: 2, town: '熔岩市', leader: '馆主 炎烈', look: 'leader3', type: 'fire',
    team: [[47, 25], [57, 25], [48, 28]], reward: [['hyperpotion', 3], ['ultraball', 5]],
    intro: '哈哈哈！我就是熔岩市的炎烈！\n我的心和火山一样炽热！准备好被燃烧了吗？',
    lose: '燃尽了……真是一场痛快的战斗！炽焰徽章拿去吧！',
    guide: ['炎烈馆主使用火属性幻兽。', '水、地面、岩石属性的招式对火属性效果绝佳！', '但要注意，熔岩蜥一族同时拥有地面属性，电属性对它无效。'],
    trainers: [
      { x: 3, y: 11, dir: 2, look: 'hiker', name: '工匠 老铁', team: [[57, 23], [22, 23]], intro: '火候正好，来战！', lose: '我的炉子熄了……' },
      { x: 9, y: 7, dir: 1, look: 'fighter', name: '火舞者 阿焰', team: [[47, 24], [2, 24]], intro: '感受火焰之舞吧！', lose: '舞步乱了……' },
    ],
  },
  {
    idx: 3, town: '龙脊城', leader: '馆主 龙崎', look: 'leader4', type: 'dragon',
    team: [[36, 32], [21, 32], [38, 33], [39, 35]], reward: [['fullrestore', 2], ['ultraball', 5]],
    intro: '我是龙脊城馆主龙崎，守护龙族传承的人。\n在你挑战冠军之前，证明你配得上这份荣耀！',
    lose: '……你的眼中有星辉。龙鳞徽章交给你，去冠军之塔吧。',
    guide: ['龙崎馆主使用龙与钢属性幻兽。', '冰、龙、妖精属性的招式对龙属性效果绝佳！', '钢属性的幻兽对格斗、地面、火属性比较怕。'],
    trainers: [
      { x: 3, y: 11, dir: 2, look: 'ace', name: '屠龙者 阿刃', team: [[37, 30], [35, 30], [38, 31]], intro: '龙之力量，无可匹敌！', lose: '你的实力真强！' },
      { x: 9, y: 7, dir: 1, look: 'acef', name: '精英 星澜', team: [[50, 31], [36, 31]], intro: '来吧，展现你的全部实力。', lose: '馆主就在前面，祝你好运。' },
    ],
  },
];

// ---------------- 室外地图 ----------------
function buildDawn() {
  const b = outdoor('dawn', '晨曦镇', 26, 22, 'g');
  b.border('T', 2);
  b.rect(0, 17, 26, 1, 's'); b.rect(0, 18, 26, 4, 'w');
  b.rect(12, 0, 2, 17, 'p'); b.rect(4, 9, 18, 2, 'p');
  b.building('house', 4, 4, 4, 3, { to: 'home', door: 1, label: '我的家' });
  b.rect(5, 7, 1, 2, 'p');
  b.building('house', 17, 4, 4, 3, { to: 'rivalhome', door: 2, color: '#4a8ad0', label: '阿杰家' });
  b.rect(19, 7, 1, 2, 'p');
  b.building('lab', 4, 12, 7, 4, { to: 'lab', door: 3 });
  b.rect(7, 16, 6, 1, 'p');
  b.rect(15, 12, 8, 1, 'F'); b.rect(16, 13, 6, 3, 'f');
  b.scatter('T', 6, [2, 2, 22, 14]);
  b.scatter('f', 8, [2, 2, 22, 14]);
  b.sign(11, 3, '北：1号道路 → 微风镇\n晨曦镇 —— 朝阳最先照耀的小镇');
  b.npc({ x: 15, y: 8, dir: 0, look: LOOKS.lass, name: '镇民 小雅', talk: ['听说星野博士最近在研究一种叫「星辉化」的神秘现象。', '幻兽在特殊的能量场里会变得巨大无比，好想亲眼看看啊！'] });
  b.npc({ x: 20, y: 17, dir: 0, look: LOOKS.fisher, name: '钓鱼老伯', talk: ['海的那边据说还有别的地区。', '不过银月地区已经足够大了，旷野区、雪山、火山……够你冒险好久啦。'] });
  b.npc({ x: 9, y: 10, dir: 0, look: LOOKS.kid, name: '小男孩', talk: ['走进高高的草丛里，就可能遇到野生幻兽！', '先让幻兽削弱它，再丢幻兽球，就更容易抓到哦。'] });
  b.trigger({ x: 12, y: 3, w: 2, h: 1, script: 'needStarter' });
  b.warp(12, 0, 'route1', 10, 38, 3); b.warp(13, 0, 'route1', 11, 38, 3);
  return add(b.m);
}

function buildRoute1() {
  const b = outdoor('route1', '1号道路', 22, 40, 'g', { roam: 3 });
  b.border('T', 2);
  b.rect(12, 32, 7, 6, 'G'); b.rect(3, 23, 8, 4, 'G'); b.rect(8, 11, 6, 6, 'G'); b.rect(17, 9, 3, 8, 'G'); b.rect(3, 3, 6, 4, 'G');
  b.blob(4, 14, 2.2, 2, 'w');
  b.rect(10, 30, 2, 10, 'p'); b.rect(5, 30, 7, 2, 'p'); b.rect(5, 19, 2, 13, 'p');
  b.rect(5, 19, 12, 2, 'p'); b.rect(15, 7, 2, 14, 'p'); b.rect(10, 7, 7, 2, 'p'); b.rect(10, 0, 2, 9, 'p');
  b.rect(5, 24, 2, 2, 'G');
  b.scatter('T', 10, [2, 2, 18, 36]); b.scatter('f', 10, [2, 2, 18, 36]);
  b.m.enc = [[13, 2, 4, 30], [10, 2, 4, 30], [15, 3, 4, 14], [55, 3, 5, 14], [18, 4, 5, 6], [20, 3, 5, 6]];
  b.trainer(8, 34, 2, 'kid', '短裤小子 阿明', [[13, 4], [10, 4]], { sight: 4, intro: '眼神对上了，就要对战！', lose: '哇，你好厉害！' });
  b.trainer(7, 24, 1, 'bug', '捕虫少年 小虫', [[15, 5], [16, 6]], { sight: 3, intro: '我的虫虫们可强了！', lose: '我的茧丝虫还没进化呢……' });
  b.trainer(17, 12, 1, 'lass', '少女 小铃', [[45, 6], [13, 5]], { sight: 3, intro: '我的幻兽是最可爱的！', lose: '可爱也赢不了吗……' });
  b.item(3, 33, 'potion', 2); b.item(18, 22, 'ball', 3); b.item(3, 8, 'repel', 1);
  b.sign(12, 36, '1号道路\n北：微风镇　南：晨曦镇');
  b.npc({ x: 13, y: 26, dir: 1, look: LOOKS.old, name: '散步的老爷爷', talk: ['年轻人，按住 B 键就可以奔跑哦。', '幻兽体力不足时，记得去幻兽中心休息。'] });
  b.warp(10, 39, 'dawn', 12, 1, 0); b.warp(11, 39, 'dawn', 13, 1, 0);
  b.warp(10, 0, 'breeze', 14, 24, 3); b.warp(11, 0, 'breeze', 15, 24, 3);
  return add(b.m);
}

function buildBreeze() {
  const b = outdoor('breeze', '微风镇', 30, 26, 'g');
  b.border('T', 2);
  b.rect(14, 4, 2, 22, 'p'); b.rect(3, 12, 27, 2, 'p');
  b.building('center', 4, 4, 5, 4, { to: 'breeze_center', door: 2 }); b.rect(6, 8, 1, 4, 'p');
  b.building('shop', 10, 5, 4, 3, { to: 'breeze_shop', door: 1 }); b.rect(11, 8, 1, 4, 'p');
  b.building('gym', 18, 3, 8, 6, { to: 'gym0', door: 4, emblem: '#5cc85a', label: '微风镇道馆' }); b.rect(22, 9, 1, 3, 'p');
  b.building('house', 4, 16, 4, 3, { to: 'breeze_h1', door: 1, color: '#e89a3a' }); b.rect(5, 19, 1, 2, 'p'); b.rect(5, 20, 9, 1, 'p');
  b.building('house', 20, 16, 4, 3, { to: 'breeze_h2', door: 2, color: '#8a6ad0' }); b.rect(22, 19, 1, 2, 'p'); b.rect(16, 20, 7, 1, 'p');
  b.rect(8, 16, 4, 2, 'f'); b.rect(18, 22, 6, 2, 'f');
  b.scatter('T', 8, [2, 2, 26, 22]); b.scatter('f', 8, [2, 2, 26, 22]);
  b.sign(13, 22, '微风镇\n清风吹拂、草木葱茏的小镇');
  b.sign(23, 10, '微风镇道馆　馆主：绿野\n「生机盎然的草之使者」');
  b.npc({ x: 9, y: 15, dir: 0, look: LOOKS.kid, name: '小朋友', talk: ['道馆的馆主绿野姐姐超级温柔！', '不过对战的时候可一点都不手软哦。'] });
  b.npc({ x: 25, y: 15, dir: 1, look: LOOKS.oldlady, name: '老奶奶', talk: ['幻兽中心可以免费恢复幻兽的体力。', '旁边的商店能买到伤药和幻兽球。'] });
  b.npc({ x: 27, y: 11, dir: 0, look: LOOKS.guard, name: '旷野区守卫', talk: ['东边就是广阔的旷野区。', '那里的野生幻兽非常强，获得新芽徽章的训练家才能进入。'] });
  b.warp(14, 25, 'route1', 10, 1, 0); b.warp(15, 25, 'route1', 11, 1, 0);
  const need = { badges: 1, msg: '守卫：抱歉，需要获得微风镇道馆的新芽徽章才能进入旷野区。' };
  b.warp(29, 12, 'wild', 1, 24, 2, need); b.warp(29, 13, 'wild', 1, 25, 2, need);
  add(centerRoom('breeze_center', '微风镇'));
  add(shopRoom('breeze_shop', '微风镇'));
  add(houseRoom('breeze_h1', '民居', [{ x: 3, y: 4, look: LOOKS.girl, name: '训练家 小美', talk: ['属性相克非常重要！', '战斗中招式按钮会显示「效果绝佳」的提示，多留意一下吧。'] }]));
  add(houseRoom('breeze_h2', '民居', [{ x: 5, y: 3, look: LOOKS.old, name: '老爷爷', script: 'giftCandy', talk: ['我年轻时也是训练家。', '这个给你，好好培养幻兽吧！'] }]));
  return add(b.m);
}

function buildWild() {
  const b = outdoor('wild', '旷野区', 56, 50, 'g', { roam: 14 });
  b.border('T', 2);
  b.blob(30, 31, 9, 6, 'w');
  b.rect(20, 31, 21, 1, 'b');
  b.rect(0, 24, 23, 2, 'p'); b.rect(21, 5, 2, 21, 'p'); b.rect(21, 5, 8, 2, 'p'); b.rect(27, 0, 2, 7, 'p');
  b.rect(21, 25, 2, 6, 'p'); b.rect(41, 31, 6, 1, 'p');
  // 森林
  b.scatter('T', 70, [2, 2, 18, 20]);
  b.blob(8, 12, 3, 3, 'G'); b.blob(14, 6, 3, 2, 'G'); b.blob(5, 18, 3, 2, 'G'); b.blob(15, 16, 2.5, 2, 'G');
  // 草原
  b.blob(8, 33, 4, 3, 'G'); b.blob(15, 42, 4, 3, 'G'); b.blob(5, 44, 3, 2, 'G'); b.blob(14, 29, 3, 2, 'G');
  b.scatter('f', 30, [2, 26, 18, 22]);
  // 巨石原野
  b.scatter('r', 28, [29, 2, 25, 20]);
  b.blob(36, 8, 4, 3, 'G'); b.blob(48, 15, 4, 3, 'G'); b.blob(44, 4, 3, 2, 'G'); b.blob(34, 17, 3, 2, 'G');
  // 湖畔
  b.blob(44, 41, 4, 3, 'G'); b.blob(30, 43, 4, 2, 'G'); b.blob(49, 28, 3, 3, 'G');
  b.scatter('T', 12, [23, 36, 31, 12]);
  b.m.zones = [
    { rect: [2, 2, 19, 22], name: '雾隐森林', enc: [[27, 11, 15, 22], [31, 11, 15, 20], [17, 13, 16, 10], [45, 11, 15, 18], [40, 12, 15, 15], [16, 11, 13, 15]] },
    { rect: [2, 26, 19, 22], name: '东风草原', enc: [[55, 8, 12, 20], [13, 8, 12, 15], [11, 12, 14, 15], [18, 9, 12, 15], [20, 9, 12, 15], [40, 9, 12, 10], [16, 10, 12, 10]] },
    { rect: [29, 2, 25, 20], name: '巨石原野', enc: [[22, 14, 18, 22], [33, 14, 18, 20], [35, 14, 18, 18], [42, 14, 18, 16], [47, 15, 18, 10], [57, 15, 18, 10], [37, 16, 18, 4]] },
    { rect: [21, 22, 33, 26], name: '星湖畔', enc: [[49, 12, 17, 22], [25, 12, 17, 18], [44, 14, 17, 14], [14, 14, 17, 14], [29, 13, 16, 16], [18, 13, 17, 10]] },
    { rect: [21, 2, 8, 20], name: '旷野大道', enc: [[13, 10, 14, 30], [11, 12, 15, 30], [55, 10, 14, 20]] },
  ];
  b.den(11, 38, [19, 56, 14, 12]); b.den(6, 8, [28, 17, 46, 41]); b.den(46, 9, [24, 34, 36, 48, 58]); b.den(47, 45, [26, 50, 44, 30]);
  b.item(16, 30, 'greatball', 3); b.item(45, 19, 'superpotion', 2); b.item(52, 47, 'rarecandy', 1); b.item(35, 45, 'ball', 5); b.item(4, 4, 'candyS', 2); b.item(52, 3, 'candyS', 1);
  b.trainer(40, 12, 1, 'hiker', '登山男 大石', [[22, 15], [33, 15]], { sight: 4, intro: '旷野区的风景很美吧！来一场对战吧！', lose: '哈哈，你的幻兽和石头一样坚强！' });
  b.trainer(12, 45, 3, 'acef', '精英训练家 晴', [[18, 14], [40, 14]], { sight: 3, intro: '在旷野区里，强者才能生存！', lose: '你会成为了不起的训练家的。' });
  b.trainer(38, 26, 0, 'fisher', '钓鱼人 阿钓', [[49, 14], [25, 15]], { sight: 3, intro: '鱼没上钩，倒是钓到一个训练家！', lose: '跑掉了……' });
  b.npc({ x: 24, y: 21, dir: 0, look: LOOKS.nurse, name: '旷野护理员', script: 'nurse' });
  b.npc({ x: 26, y: 21, dir: 0, look: LOOKS.clerk, name: '旷野商人', script: 'shop' });
  b.sign(23, 22, '旷野区营地\n可以在这里恢复幻兽和购买道具');
  b.sign(19, 26, '旷野区\n西北：雾隐森林　西南：东风草原\n东北：巨石原野　东南：星湖畔');
  b.npc({ x: 25, y: 27, dir: 1, look: LOOKS.prof, name: '研究员', talk: ['看到那些发光的光柱了吗？那是「能量光柱」。', '里面有星辉化的强大幻兽！击败它就有机会捕捉，还能得到经验糖果。', '光柱每天都会刷新哦。'] });
  b.npc({ id: 'wild_rival', x: 26, y: 3, dir: 2, look: LOOKS.rival, name: '阿杰', script: 'rival2', show: s => !s.flags.rival2 });
  b.trigger({ x: 27, y: 3, w: 2, h: 1, script: 'rival2', cond: s => !s.flags.rival2 });
  b.warp(0, 24, 'breeze', 28, 12, 1); b.warp(0, 25, 'breeze', 28, 13, 1);
  b.warp(27, 0, 'tidal', 15, 26, 3); b.warp(28, 0, 'tidal', 16, 26, 3);
  return add(b.m);
}

function buildTidal() {
  const b = outdoor('tidal', '潮汐市', 32, 28, 'c', { bg: 'water' });
  b.border('T', 2);
  b.rect(25, 0, 7, 28, 'w');
  b.rect(25, 10, 4, 1, 'b'); b.rect(25, 19, 5, 1, 'b');
  b.rect(15, 26, 2, 2, 'c'); b.rect(0, 13, 2, 2, 'c');
  b.building('center', 4, 4, 5, 4, { to: 'tidal_center', door: 2 });
  b.building('shop', 10, 4, 4, 4, { to: 'tidal_shop', door: 1 });
  b.building('gym', 15, 3, 8, 6, { to: 'gym1', door: 4, emblem: '#4a9af0', label: '潮汐市道馆', color: '#3a8ad0' });
  b.building('house', 4, 16, 4, 3, { to: 'tidal_h1', door: 1, color: '#3ab0a0' });
  b.building('house', 11, 16, 4, 3, { to: 'tidal_h2', door: 2, color: '#e86a5a' });
  b.rect(3, 22, 5, 2, 'f'); b.rect(18, 22, 5, 2, 'f');
  b.rect(3, 11, 9, 1, 'h'); b.rect(14, 11, 9, 1, 'h');
  b.sign(14, 24, '潮汐市\n海风与浪花之城');
  b.sign(23, 9, '潮汐市道馆　馆主：海澜\n「掀起巨浪的海洋舞者」');
  b.npc({ x: 28, y: 10, dir: 2, look: LOOKS.fisher, name: '钓鱼人', talk: ['海里有很多水属性幻兽。', '据说霸潮鲨就潜伏在这片海域深处……'] });
  b.npc({ x: 19, y: 15, dir: 0, look: LOOKS.sailor, name: '水手', talk: ['西边的2号道路通往熔岩市。', '路上会经过火山灰地带，带好灼伤的药吧！'] });
  b.npc({ x: 2, y: 12, dir: 2, look: LOOKS.guard, name: '道路守卫', talk: ['前方是2号道路。', '获得浪花徽章的训练家才能通过。'] });
  b.warp(15, 27, 'wild', 27, 1, 0); b.warp(16, 27, 'wild', 28, 1, 0);
  const need = { badges: 2, msg: '守卫：需要潮汐市道馆的浪花徽章才能前往2号道路。' };
  b.warp(0, 13, 'route2', 42, 8, 1, need); b.warp(0, 14, 'route2', 42, 9, 1, need);
  add(centerRoom('tidal_center', '潮汐市')); add(shopRoom('tidal_shop', '潮汐市'));
  add(houseRoom('tidal_h1', '民居', [{ x: 3, y: 4, look: LOOKS.acef, name: '训练家 澜澜', talk: ['先机球在战斗第一回合使用时效果超好！', '遇到想抓的幻兽，第一回合就丢出去试试吧。'] }]));
  add(houseRoom('tidal_h2', '民居', [{ x: 5, y: 3, look: LOOKS.oldlady, name: '老婆婆', talk: ['幻兽升级后有时会想学习新招式。', '招式满了的话，可以选择忘记一个旧招式。'] }]));
  return add(b.m);
}

function buildRoute2() {
  const b = outdoor('route2', '2号道路', 44, 18, 'g', { roam: 4 });
  b.border('T', 2);
  b.rect(0, 0, 18, 18, 'a');
  b.rect(0, 0, 18, 2, 'C'); b.rect(0, 16, 18, 2, 'C'); b.rect(0, 0, 2, 18, 'C');
  b.rect(30, 8, 14, 2, 'p'); b.rect(30, 8, 2, 6, 'p'); b.rect(18, 12, 14, 2, 'p'); b.rect(16, 6, 2, 8, 'j'); b.rect(0, 6, 18, 2, 'j'); b.rect(16, 12, 2, 2, 'j');
  b.blob(36, 4, 3, 2, 'G'); b.blob(24, 7, 4, 2, 'G'); b.blob(38, 14, 3, 1.5, 'G'); b.blob(23, 15, 3, 1, 'G');
  b.blob(8, 11, 4, 2, 'Q'); b.blob(10, 3, 3, 1.5, 'Q'); b.blob(4, 13, 2, 1.5, 'Q');
  b.scatter('r', 10, [2, 2, 14, 14], ['a']); b.scatter('L', 2, [3, 9, 12, 6], ['a']);
  b.scatter('T', 8, [18, 2, 24, 14]);
  b.m.zones = [
    { rect: [18, 0, 26, 18], name: '2号道路·草原', enc: [[33, 18, 22, 20], [40, 18, 22, 20], [42, 18, 22, 20], [11, 19, 23, 15], [20, 18, 22, 15], [14, 19, 23, 10]] },
    { rect: [0, 0, 18, 18], name: '2号道路·火山灰地', enc: [[47, 20, 24, 25], [57, 20, 24, 25], [22, 20, 23, 15], [23, 22, 25, 10], [21, 22, 25, 10]] },
  ];
  b.trainer(34, 6, 0, 'fighter', '格斗家 铁拳', [[33, 19], [33, 20]], { sight: 2, intro: '哈！用拳头说话吧！', lose: '我的修行还不够……' });
  b.trainer(24, 14, 3, 'lass', '超能少女 灵', [[40, 20], [45, 19]], { sight: 1, intro: '我早就预见到你会来。', lose: '这个结局……我没预见到。' });
  b.trainer(10, 9, 3, 'hiker', '火山学者 阿岩', [[47, 21], [57, 21]], { sight: 2, intro: '火山灰对幻兽可是很好的养分！', lose: '学问不等于实力啊……' });
  b.trainer(5, 4, 0, 'hiker', '登山男 阿峰', [[23, 22], [20, 21]], { sight: 2, intro: '这条路我走了一百遍了！', lose: '第一百零一次，输了。' });
  b.item(40, 15, 'superpotion', 2); b.item(6, 13, 'revive', 1); b.item(26, 4, 'greatball', 3); b.item(3, 3, 'candyM', 1);
  b.sign(40, 10, '2号道路\n西：熔岩市　东：潮汐市');
  b.warp(43, 8, 'tidal', 1, 13, 2); b.warp(43, 9, 'tidal', 1, 14, 2);
  b.warp(0, 6, 'lava', 28, 12, 1); b.warp(0, 7, 'lava', 28, 13, 1);
  return add(b.m);
}

function buildLava() {
  const b = outdoor('lava', '熔岩市', 30, 26, 'a', { bg: 'lava' });
  b.border('C', 2);
  b.rect(14, 0, 2, 23, 'j'); b.rect(3, 12, 27, 2, 'j');
  b.blob(5, 22, 2.5, 1.2, 'L'); b.blob(25, 22, 2.5, 1.2, 'L'); b.blob(10, 8, 1.6, 1.2, 'L');
  b.building('house', 4, 4, 4, 3, { to: 'lava_h1', door: 1, color: '#6a4a3a' }); b.rect(5, 7, 1, 5, 'j');
  b.building('gym', 18, 3, 8, 6, { to: 'gym2', door: 4, emblem: '#f06a30', label: '熔岩市道馆', color: '#c8402a' }); b.rect(22, 9, 1, 3, 'j');
  b.building('center', 3, 15, 5, 4, { to: 'lava_center', door: 2 }); b.rect(5, 19, 1, 2, 'j'); b.rect(5, 21, 9, 1, 'j');
  b.building('shop', 9, 15, 4, 4, { to: 'lava_shop', door: 1 }); b.rect(10, 19, 1, 2, 'j');
  b.building('house', 20, 16, 4, 3, { to: 'lava_h2', door: 2, color: '#8a3a2a' }); b.rect(22, 19, 1, 2, 'j'); b.rect(16, 21, 7, 1, 'j');
  b.scatter('r', 8, [2, 2, 26, 22], ['a']);
  b.sign(13, 11, '熔岩市\n火山脚下的工匠之城');
  b.sign(23, 9, '熔岩市道馆　馆主：炎烈\n「永不熄灭的烈焰之心」');
  b.npc({ x: 9, y: 11, dir: 0, look: LOOKS.hiker, name: '铁匠', talk: ['熔炉巨像是我们城市的守护神。', '它的体温能把钢铁熔化！'] });
  b.npc({ x: 17, y: 2, dir: 0, look: LOOKS.guard, name: '山道守卫', talk: ['北边是通往龙脊城的霜岭山道。', '需要炽焰徽章才能通过，山上很冷，注意保暖！'] });
  b.warp(29, 12, 'route2', 1, 6, 2); b.warp(29, 13, 'route2', 1, 7, 2);
  const need = { badges: 3, msg: '守卫：霜岭山道十分危险，需要炽焰徽章才能通过。' };
  b.warp(14, 0, 'route3', 11, 44, 3, need); b.warp(15, 0, 'route3', 12, 44, 3, need);
  add(centerRoom('lava_center', '熔岩市')); add(shopRoom('lava_shop', '熔岩市'));
  add(houseRoom('lava_h1', '工匠之家', [{ x: 3, y: 4, look: LOOKS.fighter, name: '工匠', talk: ['火属性怕水、地面和岩石。', '可是我的煤球兽是火加岩石属性，水和地面招式对它是4倍伤害！'] }]));
  add(houseRoom('lava_h2', '民居', [{ x: 5, y: 3, look: LOOKS.lass, name: '少女', script: 'giftItem', arg: ['fullheal', 3], talk: ['被灼伤的话，万能药可以治好。', '这些送给你吧！'] }]));
  return add(b.m);
}

function buildRoute3() {
  const b = outdoor('route3', '霜岭山道', 24, 46, 'S', { roam: 4, bg: 'snow', snow: true });
  b.border('Y', 2);
  b.rect(11, 38, 2, 8, 'e'); b.rect(4, 38, 9, 2, 'e'); b.rect(4, 26, 2, 14, 'e'); b.rect(4, 26, 15, 2, 'e');
  b.rect(17, 12, 2, 16, 'e'); b.rect(8, 12, 11, 2, 'e'); b.rect(8, 0, 2, 14, 'e');
  b.building('house', 11, 30, 4, 3, { to: 'cabin', door: 1, color: '#8a5a30', label: '山间小屋' }); b.rect(12, 33, 1, 5, 'e');
  b.blob(16, 41, 3, 2, 'H'); b.blob(10, 20, 4, 3, 'H'); b.blob(20, 33, 1.6, 3, 'H'); b.blob(13, 6, 4, 3, 'H'); b.blob(5, 16, 2.5, 3, 'H'); b.blob(8, 31, 2, 2, 'H');
  b.scatter('I', 12, [2, 2, 20, 42], ['S']); b.scatter('Y', 16, [2, 2, 20, 42], ['S']);
  b.m.enc = [[29, 25, 29, 22], [53, 26, 30, 22], [35, 25, 29, 18], [31, 25, 29, 18], [37, 26, 28, 6], [30, 30, 31, 4], [36, 30, 31, 5], [32, 29, 31, 5]];
  b.trainer(8, 36, 0, 'skier', '滑雪者 阿雪', [[29, 26], [53, 27]], { sight: 2, intro: '滑雪的速度感，你懂吗！', lose: '摔了个大跟头……' });
  b.trainer(7, 22, 1, 'acef', '冰雪少女 霜霜', [[35, 27], [31, 27]], { sight: 2, intro: '这里的寒风会让你冻僵哦。', lose: '你的热情把雪都融化了。' });
  b.trainer(14, 24, 0, 'ace', '精英训练家 阿凛', [[53, 28], [29, 28], [42, 27]], { sight: 2, intro: '想去龙脊城？先打败我吧！', lose: '你的实力足以挑战龙崎馆主了。' });
  b.trainer(20, 16, 1, 'hiker', '驯龙者 阿翔', [[37, 27], [38, 30]], { sight: 2, intro: '龙族才是最强的幻兽！', lose: '我的龙……还需要成长。' });
  b.item(20, 40, 'ultraball', 2); b.item(3, 10, 'candyM', 1); b.item(14, 16, 'revive', 1); b.item(20, 4, 'hyperpotion', 2);
  b.sign(13, 43, '霜岭山道\n北：龙脊城　南：熔岩市');
  b.warp(11, 45, 'lava', 14, 1, 0); b.warp(12, 45, 'lava', 15, 1, 0);
  b.warp(8, 0, 'dragon', 15, 26, 3); b.warp(9, 0, 'dragon', 16, 26, 3);
  add(houseRoom('cabin', '山间小屋', [{ x: 3, y: 3, look: LOOKS.nurse, name: '小屋主人', script: 'nurse' }, { x: 6, y: 5, look: LOOKS.old, name: '老猎人', talk: ['再往北走就是龙脊城。', '那里的道馆馆主龙崎，是银月地区最接近冠军的人。'] }]));
  return add(b.m);
}

function buildDragon() {
  const b = outdoor('dragon', '龙脊城', 32, 28, 'z', { bg: 'gym' });
  b.border('C', 2);
  b.rect(15, 26, 2, 2, 'z'); b.rect(30, 20, 2, 2, 'z');
  b.building('tower', 12, 2, 8, 7, { to: 'tower', door: 4, label: '冠军之塔' });
  b.building('center', 3, 11, 5, 4, { to: 'dragon_center', door: 2 });
  b.building('shop', 3, 18, 4, 4, { to: 'dragon_shop', door: 1 });
  b.building('gym', 21, 11, 8, 6, { to: 'gym3', door: 4, emblem: '#7a5af0', label: '龙脊城道馆', color: '#4a3ab0' });
  b.building('house', 21, 21, 4, 3, { to: 'dragon_h1', door: 2, color: '#5a5a8a' });
  b.set(10, 9, 'U'); b.set(21, 9, 'U'); b.set(10, 5, 'U'); b.set(21, 5, 'U');
  b.rect(10, 22, 4, 2, 'f'); b.rect(9, 14, 1, 6, 'h'); b.rect(18, 14, 1, 6, 'h');
  b.sign(14, 24, '龙脊城\n龙族传承之地，冠军之塔所在');
  b.sign(20, 17, '龙脊城道馆　馆主：龙崎\n「守护龙族荣耀的人」');
  b.npc({ x: 13, y: 10, dir: 0, look: LOOKS.guard, name: '冠军之塔守卫', talk: ['集齐四枚徽章的训练家，才有资格进入冠军之塔。', '塔中有两位四天王、你的宿敌，以及冠军凯恩在等待挑战者。'] });
  b.npc({ x: 29, y: 19, dir: 1, look: LOOKS.sage, name: '神秘老人', script: 'ruinsGuard' });
  b.npc({ x: 16, y: 20, dir: 0, look: LOOKS.oldlady, name: '龙族长老', talk: ['传说千年前银月地区陷入永夜。', '是曜日狮与银月狼两位传说幻兽，驱散了黑暗。', '它们沉睡在城东的银月遗迹之中……'] });
  b.warp(15, 27, 'route3', 8, 1, 0); b.warp(16, 27, 'route3', 9, 1, 0);
  const need = { flag: 'champion', msg: '前方是银月遗迹……一股神秘的力量阻止了你前进。\n（成为冠军后才能进入）' };
  b.warp(31, 20, 'ruins', 1, 10, 2, need); b.warp(31, 21, 'ruins', 1, 11, 2, need);
  add(centerRoom('dragon_center', '龙脊城')); add(shopRoom('dragon_shop', '龙脊城'));
  add(houseRoom('dragon_h1', '民居', [{ x: 3, y: 4, look: LOOKS.ace, name: '退役训练家', script: 'giftItem', arg: ['candyL', 1], talk: ['冠军凯恩的王牌是星辉神龙。', '这颗经验糖果L送给你，打败他吧！'] }]));
  return add(b.m);
}

function buildRuins() {
  const b = outdoor('ruins', '银月遗迹', 24, 20, 'u', { bg: 'ruins', outdoor: false });
  b.border('C', 1);
  b.rect(0, 10, 1, 2, 'u');
  [[4, 6], [4, 13], [19, 6], [19, 13], [8, 9], [15, 9], [8, 15], [15, 15]].forEach(([x, y]) => b.set(x, y, 'U'));
  b.rect(11, 2, 2, 17, 'c');
  b.npc({ id: 'legend51', x: 8, y: 3, dir: 0, mon: 51, name: '曜日狮', script: 'legend', arg: 51, show: s => !s.flags.legend51 });
  b.npc({ id: 'legend52', x: 15, y: 3, dir: 0, mon: 52, name: '银月狼', script: 'legend', arg: 52, show: s => !s.flags.legend52 });
  b.sign(3, 10, '银月遗迹\n「当星辉与日月交汇，永夜终将散去」');
  b.warp(0, 10, 'dragon', 30, 20, 1); b.warp(0, 11, 'dragon', 30, 21, 1);
  return add(b.m);
}

function buildInteriors() {
  const home = interior('home', '我的家', [
    'WNWWWWWNW',
    'qqoooooyo',
    'ooooooooo',
    'ooottoooo',
    'ooooooooo',
    'voooooooo',
    'ooooooooo',
    'oooomoooo',
  ]);
  home.npcs.push({ id: 'mom', x: 6, y: 3, dir: 1, look: LOOKS.mom, name: '妈妈', script: 'mom' });
  add(home);
  const rh = interior('rivalhome', '阿杰家', [
    'WNWWWWWNW',
    'qqoooooyo',
    'ooooooooo',
    'ooottoooo',
    'ooooooooo',
    'ooooooovo',
    'ooooooooo',
    'oooomoooo',
  ]);
  rh.npcs.push({ id: 'rivalsis', x: 2, y: 3, dir: 2, look: LOOKS.girl, name: '阿杰的姐姐', talk: ['阿杰那家伙，从小就说要成为冠军。', '他总是嘴上逞强，其实很在意你这个对手哦。'] });
  add(rh);
  const lab = interior('lab', '星野研究所', [
    'WNWWWNWWWNWWW',
    'qqqqoooooqqqq',
    'ooooooooooooo',
    'oooootttooooo',
    'ooooooooooooo',
    'Poooooooooooo',
    'ooooooooooooo',
    'qqoooooooooqq',
    'ooooooooooooo',
    'voooooooooooo',
    'oooooomoooooo',
  ]);
  lab.npcs.push({ id: 'prof', x: 6, y: 2, dir: 0, look: LOOKS.prof, name: '星野博士', script: 'prof' });
  lab.npcs.push({ id: 'labrival', x: 4, y: 5, dir: 3, look: LOOKS.rival, name: '阿杰', script: 'labRival', show: s => !s.flags.starter });
  lab.npcs.push({ id: 'aide', x: 10, y: 6, dir: 1, look: LOOKS.clerk, name: '研究助手', talk: ['博士在研究「星辉化」——幻兽在能量光柱中巨大化的现象。', '道馆和冠军之塔里设有星辉能量场，带着星辉手环就能使用星辉化！'] });
  add(lab);
  GYMS.forEach(g => add(gymRoom('gym' + g.idx, g)));

  const T = interior('tower', '冠军之塔', [
    'WWWWWNWWWWW',
    'WWoooRoooWW',
    'WWoooRoooWW',
    'WWoooRoooWW',
    'WWoooRoooWW',
    'WWoooRoooWW',
    'WWoooRoooWW',
    'WWWWWRWWWWW',
    'WWoooRoooWW',
    'WWoooRoooWW',
    'WWoooRoooWW',
    'WWoooRoooWW',
    'WWoooRoooWW',
    'WWoooRoooWW',
    'WWoooRoooWW',
    'WWWWWRWWWWW',
    'WWoooRoooWW',
    'WWoooRoooWW',
    'WWoooRoooWW',
    'WWoooRoooWW',
    'WWoooRoooWW',
    'WWoooRoooWW',
    'WWoooRoooWW',
    'WWWWWRWWWWW',
    'WWoooRoooWW',
    'WWoooRoooWW',
    'WWoooRoooWW',
    'WWoooRoooWW',
    'WWoooRoooWW',
    'WWoooRoooWW',
    'WWoooRoooWW',
    'WWWWWRWWWWW',
    'WWoooRoooWW',
    'WWoooRoooWW',
    'WWoooRoooWW',
    'WWoooRoooWW',
    'WWoooRoooWW',
    'WWoooRoooWW',
    'WWoooRoooWW',
    'WWWWWmWWWWW',
  ], { bg: 'tower' });
  T.npcs.push({ id: 't_n1', x: 2, y: 34, dir: 2, look: LOOKS.nurse, name: '护理员', script: 'nurse' });
  T.npcs.push({ id: 't_n2', x: 2, y: 26, dir: 2, look: LOOKS.nurse, name: '护理员', script: 'nurse' });
  T.npcs.push({ id: 't_n3', x: 2, y: 18, dir: 2, look: LOOKS.nurse, name: '护理员', script: 'nurse' });
  T.npcs.push({ id: 't_n4', x: 2, y: 10, dir: 2, look: LOOKS.nurse, name: '护理员', script: 'nurse' });
  T.npcs.push({ id: 't_shop', x: 8, y: 34, dir: 1, look: LOOKS.clerk, name: '塔内商人', script: 'shop' });
  T.npcs.push({
    id: 'elite1', x: 5, y: 31, dir: 0, look: LOOKS.elite1, name: '四天王 魅影', sight: 3, moveOnDefeat: [-1, -1],
    trainer: { name: '四天王 魅影', team: [[32, 38], [43, 38], [26, 39], [41, 40]], elite: true, intro: '欢迎来到冠军之塔……我是四天王魅影。\n黑暗中的恐惧，你能承受吗？', lose: '光芒刺眼……你通过了。' },
  });
  T.npcs.push({
    id: 'elite2', x: 5, y: 23, dir: 0, look: LOOKS.elite2, name: '四天王 霜华', sight: 3, moveOnDefeat: [-1, -1],
    trainer: { name: '四天王 霜华', team: [[30, 40], [54, 40], [46, 41], [56, 42]], elite: true, intro: '我是四天王霜华。\n冰雪之美，在于它的纯粹与冷酷。', lose: '你的热情……融化了我的冰霜。' },
  });
  T.npcs.push({ id: 'towerRival', x: 5, y: 15, dir: 0, look: LOOKS.rival, name: '阿杰', sight: 3, moveOnDefeat: [-1, -1], script: 'rival3' });
  T.npcs.push({ id: 'champion', x: 5, y: 3, dir: 0, look: LOOKS.champion, name: '冠军 凯恩', sight: 4, script: 'champion' });
  add(T);
}

export function buildWorld() {
  buildDawn(); buildRoute1(); buildBreeze(); buildWild(); buildTidal(); buildRoute2(); buildLava(); buildRoute3(); buildDragon(); buildRuins();
  buildInteriors();
  // 建筑门与室内连接
  for (const m of Object.values(MAPS)) {
    for (const b of m.buildings) {
      const inner = MAPS[b.to];
      if (!inner) { console.warn('missing interior', b.to); continue; }
      const need = b.kind === 'tower' ? { badges: 4, msg: '守卫：集齐四枚徽章才能进入冠军之塔。' } : undefined;
      m.warps.push({ x: b.doorX, y: b.doorY, to: inner.id, tx: inner.mat.x, ty: inner.mat.y - 1, dir: 3, need });
      inner.warps.push({ x: inner.mat.x, y: inner.mat.y, to: m.id, tx: b.doorX, ty: b.doorY + 1, dir: 0 });
      inner.parent = m.id;
      inner.exitX = b.doorX; inner.exitY = b.doorY + 1;
    }
  }
  return MAPS;
}
