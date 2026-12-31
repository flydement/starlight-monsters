import { SPECIES } from '../data/species.js';
import { MOVES } from '../data/moves.js';

export const STAT_KEYS = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];
export const STAT_NAMES = { hp: 'HP', atk: '攻击', def: '防御', spa: '特攻', spd: '特防', spe: '速度' };
export const STATUS_NAMES = { brn: '灼伤', psn: '中毒', par: '麻痹', slp: '睡眠', frz: '冰冻' };
export const STATUS_COLORS = { brn: '#f06a30', psn: '#a040a0', par: '#e8c020', slp: '#8a8aa0', frz: '#5ac8e8' };
export const MAX_LEVEL = 100;

let uidCounter = Date.now() % 100000;

export function expForLevel(l) { return l <= 1 ? 0 : Math.floor(l * l * l); }

export function createMon(sp, lvl, opts = {}) {
  const S = SPECIES[sp];
  const ivs = opts.ivs || STAT_KEYS.map(() => Math.floor(Math.random() * 32));
  const mon = {
    uid: ++uidCounter + '-' + Math.floor(Math.random() * 1e6),
    sp, lvl, exp: expForLevel(lvl), ivs,
    moves: [], status: null, hp: 1,
    shiny: opts.shiny ?? Math.random() < 1 / 400,
    nick: null,
  };
  const learned = S.learnset.filter(([l]) => l <= lvl).map(([, m]) => m);
  const uniq = [...new Set(learned)];
  mon.moves = uniq.slice(-4).map(id => ({ id, pp: MOVES[id].pp }));
  mon.hp = calcStats(mon).hp;
  return mon;
}

export function calcStats(mon) {
  const b = SPECIES[mon.sp].base;
  const L = mon.lvl;
  const out = {};
  STAT_KEYS.forEach((k, i) => {
    const core = Math.floor(((2 * b[i] + mon.ivs[i]) * L) / 100);
    out[k] = k === 'hp' ? core + L + 10 : core + 5;
  });
  return out;
}

export function maxHp(mon) { return calcStats(mon).hp; }
export function monName(mon) { return mon.nick || SPECIES[mon.sp].name; }
export function species(mon) { return SPECIES[mon.sp]; }

export function healMon(mon) {
  mon.hp = maxHp(mon);
  mon.status = null;
  mon.moves.forEach(m => { m.pp = MOVES[m.id].pp; });
}

// 加经验值，返回升级到的各等级
export function addExp(mon, amount) {
  const levels = [];
  if (mon.lvl >= MAX_LEVEL) return levels;
  mon.exp += amount;
  while (mon.lvl < MAX_LEVEL && mon.exp >= expForLevel(mon.lvl + 1)) {
    const oldMax = maxHp(mon);
    mon.lvl++;
    const newMax = maxHp(mon);
    if (mon.hp > 0) mon.hp += newMax - oldMax;
    levels.push(mon.lvl);
  }
  if (mon.lvl >= MAX_LEVEL) mon.exp = expForLevel(MAX_LEVEL);
  return levels;
}

export function movesLearnedAt(mon, lvl) {
  return SPECIES[mon.sp].learnset.filter(([l]) => l === lvl).map(([, m]) => m)
    .filter(m => !mon.moves.some(x => x.id === m));
}

export function evolutionTarget(mon) {
  const e = SPECIES[mon.sp].evo;
  return e && mon.lvl >= e[0] ? e[1] : null;
}

export function evolve(mon, to) {
  const oldMax = maxHp(mon);
  mon.sp = to;
  const newMax = maxHp(mon);
  if (mon.hp > 0) mon.hp = Math.min(newMax, mon.hp + (newMax - oldMax));
}

export function expProgress(mon) {
  if (mon.lvl >= MAX_LEVEL) return 1;
  const a = expForLevel(mon.lvl), b = expForLevel(mon.lvl + 1);
  return Math.max(0, Math.min(1, (mon.exp - a) / (b - a)));
}
