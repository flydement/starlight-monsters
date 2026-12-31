// 游戏存档与全局状态
import { createMon } from './monster.js';

const KEY = 'starlight-monsters-save-v1';

export const S = { state: null };

export function newState(name, gender) {
  return {
    v: 1,
    name: name || '小星',
    gender: gender || 'boy',
    map: 'home', x: 4, y: 4, dir: 0,
    party: [], box: [],
    bag: { potion: 3 },
    money: 3000,
    badges: [],
    flags: {},
    seen: {}, caught: {},
    defeated: {},
    taken: {},
    dens: {},
    heal: { map: 'home', x: 4, y: 4 },
    repel: 0,
    steps: 0,
    playTime: 0,
    started: Date.now(),
    settings: { textSpeed: 1, sound: true },
  };
}

export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(S.state)); return true; } catch (e) { console.warn(e); return false; }
}
export function hasSave() { try { return !!localStorage.getItem(KEY); } catch (e) { return false; } }
export function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (!d || !d.party) return false;
    S.state = Object.assign(newState(), d);
    return true;
  } catch (e) { return false; }
}
export function deleteSave() { try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ } }

export function addItem(id, n = 1) { const b = S.state.bag; b[id] = (b[id] || 0) + n; }
export function useItem(id, n = 1) { const b = S.state.bag; if (!b[id] || b[id] < n) return false; b[id] -= n; if (b[id] <= 0) delete b[id]; return true; }
export function itemCount(id) { return S.state.bag[id] || 0; }

export function markSeen(sp) { S.state.seen[sp] = 1; }
export function markCaught(sp) { S.state.seen[sp] = 1; S.state.caught[sp] = 1; }

export function addMon(mon) {
  markCaught(mon.sp);
  if (S.state.party.length < 6) { S.state.party.push(mon); return 'party'; }
  S.state.box.push(mon); return 'box';
}

export function badgeCount() { return S.state.badges.length; }
export function firstAlive() { return S.state.party.find(m => m.hp > 0); }
export function partyAlive() { return S.state.party.some(m => m.hp > 0); }

// 便于测试：快速生成一个状态
export function debugState() {
  const s = newState('测试', 'boy');
  s.party.push(createMon(1, 10));
  return s;
}
