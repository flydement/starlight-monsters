// 18 种属性及相克表
export const TYPES = {
  normal:   { name: '一般', color: '#A8A878' },
  fire:     { name: '火',   color: '#F08030' },
  water:    { name: '水',   color: '#6890F0' },
  grass:    { name: '草',   color: '#78C850' },
  electric: { name: '电',   color: '#F8D030' },
  ice:      { name: '冰',   color: '#7FD3D8' },
  fighting: { name: '格斗', color: '#C03028' },
  poison:   { name: '毒',   color: '#A040A0' },
  ground:   { name: '地面', color: '#D8B858' },
  flying:   { name: '飞行', color: '#A890F0' },
  psychic:  { name: '超能', color: '#F85888' },
  bug:      { name: '虫',   color: '#A8B820' },
  rock:     { name: '岩石', color: '#B8A038' },
  ghost:    { name: '幽灵', color: '#705898' },
  dragon:   { name: '龙',   color: '#7038F8' },
  dark:     { name: '恶',   color: '#705848' },
  steel:    { name: '钢',   color: '#A8A8C8' },
  fairy:    { name: '妖精', color: '#EE99AC' },
};

// 攻击方 -> { 2: 效果绝佳, 0.5: 效果不好, 0: 无效 }
const CHART = {
  normal:   { 0.5: ['rock', 'steel'], 0: ['ghost'] },
  fire:     { 2: ['grass', 'ice', 'bug', 'steel'], 0.5: ['fire', 'water', 'rock', 'dragon'] },
  water:    { 2: ['fire', 'ground', 'rock'], 0.5: ['water', 'grass', 'dragon'] },
  electric: { 2: ['water', 'flying'], 0.5: ['electric', 'grass', 'dragon'], 0: ['ground'] },
  grass:    { 2: ['water', 'ground', 'rock'], 0.5: ['fire', 'grass', 'poison', 'flying', 'bug', 'dragon', 'steel'] },
  ice:      { 2: ['grass', 'ground', 'flying', 'dragon'], 0.5: ['fire', 'water', 'ice', 'steel'] },
  fighting: { 2: ['normal', 'ice', 'rock', 'dark', 'steel'], 0.5: ['poison', 'flying', 'psychic', 'bug', 'fairy'], 0: ['ghost'] },
  poison:   { 2: ['grass', 'fairy'], 0.5: ['poison', 'ground', 'rock', 'ghost'], 0: ['steel'] },
  ground:   { 2: ['fire', 'electric', 'poison', 'rock', 'steel'], 0.5: ['grass', 'bug'], 0: ['flying'] },
  flying:   { 2: ['grass', 'fighting', 'bug'], 0.5: ['electric', 'rock', 'steel'] },
  psychic:  { 2: ['fighting', 'poison'], 0.5: ['psychic', 'steel'], 0: ['dark'] },
  bug:      { 2: ['grass', 'psychic', 'dark'], 0.5: ['fire', 'fighting', 'poison', 'flying', 'ghost', 'steel', 'fairy'] },
  rock:     { 2: ['fire', 'ice', 'flying', 'bug'], 0.5: ['fighting', 'ground', 'steel'] },
  ghost:    { 2: ['psychic', 'ghost'], 0.5: ['dark'], 0: ['normal'] },
  dragon:   { 2: ['dragon'], 0.5: ['steel'], 0: ['fairy'] },
  dark:     { 2: ['psychic', 'ghost'], 0.5: ['fighting', 'dark', 'fairy'] },
  steel:    { 2: ['ice', 'rock', 'fairy'], 0.5: ['fire', 'water', 'electric', 'steel'] },
  fairy:    { 2: ['fighting', 'dragon', 'dark'], 0.5: ['fire', 'poison', 'steel'] },
};

export function effectiveness(atkType, defTypes) {
  let m = 1;
  const row = CHART[atkType] || {};
  for (const d of defTypes) {
    for (const k of ['2', '0.5', '0']) {
      if (row[k] && row[k].includes(d)) m *= Number(k);
    }
  }
  return m;
}

export function typeBadge(t) {
  const T = TYPES[t];
  return `<span class="type-badge" style="background:${T.color}">${T.name}</span>`;
}
