// DOM 界面：对话、选项、菜单、队伍、背包、图鉴、商店、电脑、进化等
import { Input } from './input.js';
import { SPECIES, SPECIES_COUNT } from '../data/species.js';
import { MOVES } from '../data/moves.js';
import { ITEMS, SHOP_LIST } from '../data/items.js';
import { TYPES, typeBadge } from '../data/types.js';
import { BADGES } from '../data/maps.js';
import { monsterURL } from '../art/monsterArt.js';
import { S, save, addItem, useItem, deleteSave } from '../game/state.js';
import { calcStats, maxHp, monName, expProgress, STAT_KEYS, STAT_NAMES, STATUS_NAMES, STATUS_COLORS, addExp, movesLearnedAt, evolutionTarget, evolve, expForLevel } from '../game/monster.js';

const $ = (s, el = document) => el.querySelector(s);
const layer = () => document.getElementById('overlay');
const sleep = ms => new Promise(r => setTimeout(r, ms));

function el(html) { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; }

export function itemIcon(id, size = 34) {
  const it = ITEMS[id]; const c = it.color;
  let body = '';
  if (it.icon === 'ball') body = `<circle cx="20" cy="20" r="15" fill="#fff" stroke="#2a2030" stroke-width="2.5"/><path d="M5,20 A15,15 0 0 1 35,20Z" fill="${c}" stroke="#2a2030" stroke-width="2.5"/><circle cx="20" cy="20" r="5" fill="#fff" stroke="#2a2030" stroke-width="2.5"/><circle cx="14" cy="12" r="3" fill="#fff" opacity=".6"/>`;
  else if (it.icon === 'potion') body = `<rect x="15" y="4" width="10" height="7" rx="2" fill="#ddd" stroke="#2a2030" stroke-width="2"/><path d="M13,11 h14 v5 q6,4 6,12 q0,8 -8,8 h-10 q-8,0 -8,-8 q0,-8 6,-12Z" fill="${c}" stroke="#2a2030" stroke-width="2.5"/><path d="M12,22 q2,-4 5,-5" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".7"/>`;
  else if (it.icon === 'candy') body = `<path d="M4,14 l8,6 l-8,6Z M36,14 l-8,6 l8,6Z" fill="${c}" stroke="#2a2030" stroke-width="2"/><circle cx="20" cy="20" r="10" fill="${c}" stroke="#2a2030" stroke-width="2.5"/><circle cx="17" cy="16" r="3" fill="#fff" opacity=".7"/>`;
  else if (it.icon === 'spray') body = `<rect x="12" y="12" width="16" height="24" rx="4" fill="${c}" stroke="#2a2030" stroke-width="2.5"/><rect x="16" y="5" width="8" height="7" fill="#ddd" stroke="#2a2030" stroke-width="2"/>`;
  else body = `<path d="M20,3 L30,16 L20,37 L10,16Z" fill="${c}" stroke="#2a2030" stroke-width="2.5"/><path d="M20,3 L20,37 M10,16 L30,16" stroke="#fff" stroke-width="1.5" opacity=".6"/>`;
  return `<svg width="${size}" height="${size}" viewBox="0 0 40 40">${body}</svg>`;
}

function hpColor(r) { return r > 0.5 ? 'var(--hp-good)' : r > 0.2 ? 'var(--hp-mid)' : 'var(--hp-low)'; }
export function hpBar(mon, wide = false) {
  const r = mon.hp / maxHp(mon);
  return `<div class="hpbar ${wide ? 'wide' : ''}"><span class="lbl">HP</span><div class="track"><div class="fill" style="width:${r * 100}%;background:${hpColor(r)}"></div></div></div>`;
}
export function statusTag(st) { return st ? `<span class="status-tag" style="background:${STATUS_COLORS[st]}">${STATUS_NAMES[st]}</span>` : ''; }

// 输入处理栈：只有最上层的界面响应 A/B/方向键
const HSTACK = [];
let loopOn = false;
export function pushHandler(h) {
  HSTACK.push(h); Input.take('A'); Input.take('B'); Input.take('MENU');
  if (!loopOn) {
    loopOn = true;
    let lastDir = -1;
    const loop = () => {
      const top = HSTACK[HSTACK.length - 1];
      if (top) {
        if (Input.take('A')) top.A?.();
        if (Input.take('B')) top.B?.();
        if (Input.take('MENU')) (top.MENU || top.B)?.();
        if (Input.dir !== lastDir) { lastDir = Input.dir; if (Input.dir >= 0) top.dir?.(Input.dir); }
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
  return () => { const i = HSTACK.indexOf(h); if (i >= 0) HSTACK.splice(i, 1); };
}
export function uiActive() { return HSTACK.length > 0; }

// 等待点击或 A 键
export function waitAdvance(target, allowB = true) {
  return new Promise(res => {
    let done = false;
    const fin = v => { if (done) return; done = true; pop(); target.removeEventListener('pointerup', onTap); res(v); };
    const onTap = e => { e.stopPropagation(); fin('A'); };
    target.addEventListener('pointerup', onTap);
    const pop = pushHandler({ A: () => fin('A'), B: () => allowB && fin('B') });
  });
}

const speedMs = () => [38, 22, 8][S.state?.settings?.textSpeed ?? 1];

export const UI = {
  busy: 0,
  async say(text, name = null) {
    this.busy++;
    const box = el(`<div class="dialog"><div class="dlg-name"></div><div class="dlg-text"></div><div class="dlg-next">▼</div></div>`);
    layer().appendChild(box);
    const pages = String(text).split('\n\n');
    for (const page of pages) {
      const nm = $('.dlg-name', box); nm.textContent = name || ''; nm.style.display = name ? '' : 'none';
      const tx = $('.dlg-text', box); tx.textContent = '';
      const arrow = $('.dlg-next', box); arrow.style.visibility = 'hidden';
      let skip = false;
      const skipper = () => { skip = true; };
      box.addEventListener('pointerdown', skipper);
      const popS = pushHandler({ A: skipper, B: skipper });
      for (let i = 0; i < page.length; i++) {
        if (skip) { tx.textContent = page; break; }
        tx.textContent = page.slice(0, i + 1);
        await sleep(speedMs());
      }
      popS();
      box.removeEventListener('pointerdown', skipper);
      arrow.style.visibility = 'visible';
      await sleep(60);
      await waitAdvance(box);
    }
    box.remove();
    this.busy--;
  },

  async ask(text, options, name = null, cancelIdx = options.length - 1) {
    this.busy++;
    const box = el(`<div class="dialog"><div class="dlg-name"></div><div class="dlg-text"></div></div>`);
    const nm = $('.dlg-name', box); nm.textContent = name || ''; nm.style.display = name ? '' : 'none';
    $('.dlg-text', box).textContent = text;
    const list = el(`<div class="choices">${options.map((o, i) => `<button class="choice" data-i="${i}">${o}</button>`).join('')}</div>`);
    layer().appendChild(box); layer().appendChild(list);
    let sel = 0;
    const btns = [...list.querySelectorAll('.choice')];
    const hi = () => btns.forEach((b, i) => b.classList.toggle('sel', i === sel));
    hi();
    const r = await new Promise(res => {
      let done = false;
      let fin = v => { if (done) return; done = true; res(v); };
      btns.forEach((b, i) => b.addEventListener('click', e => { e.stopPropagation(); fin(i); }));
      const pop = pushHandler({
        A: () => fin(sel), B: () => cancelIdx >= 0 && fin(cancelIdx),
        dir: d => { if (d === 0) { sel = (sel + 1) % btns.length; hi(); } if (d === 3) { sel = (sel + btns.length - 1) % btns.length; hi(); } },
      });
      const f0 = fin; fin = v => { pop(); f0(v); };
    });
    box.remove(); list.remove();
    this.busy--;
    return r;
  },

  toast(text, ms = 1800) {
    const t = el(`<div class="toast">${text}</div>`);
    document.getElementById('app').appendChild(t);
    setTimeout(() => t.classList.add('out'), ms);
    setTimeout(() => t.remove(), ms + 400);
  },

  banner(text) {
    const old = document.querySelector('.loc-banner'); if (old) old.remove();
    const t = el(`<div class="loc-banner"><span>${text}</span></div>`);
    document.getElementById('app').appendChild(t);
    setTimeout(() => t.classList.add('out'), 2200);
    setTimeout(() => t.remove(), 2800);
  },

  async fade(out = true, ms = 280) {
    const f = document.getElementById('fade');
    f.style.transition = `opacity ${ms}ms`;
    f.style.opacity = out ? '1' : '0';
    await sleep(ms + 20);
  },

  // ---------- 通用全屏面板 ----------
  panel(title, cls = '') {
    this.busy++;
    const p = el(`<div class="screen ${cls}"><div class="scr-head"><button class="back">‹ 返回</button><h2>${title}</h2><div class="head-extra"></div></div><div class="scr-body"></div></div>`);
    layer().appendChild(p);
    let closed = false, pop = null;
    const close = () => { if (closed) return; closed = true; pop?.(); p.remove(); this.busy--; };
    const onBack = new Promise(res => {
      $('.back', p).addEventListener('click', () => res('back'));
      pop = pushHandler({ B: () => res('back') });
    });
    return { p, body: $('.scr-body', p), extra: $('.head-extra', p), close, onBack };
  },

  // ---------- 主菜单 ----------
  async mainMenu(api) {
    const items = [
      ['party', '幻兽', '🐾'], ['dex', '图鉴', '📖'], ['bag', '背包', '🎒'], ['card', '训练家卡', '🪪'],
      ['save', '保存', '💾'], ['settings', '设置', '⚙️'],
    ];
    this.busy++;
    const m = el(`<div class="mainmenu"><div class="mm-grid">${items.map(([k, n, ic]) => `<button class="mm-item" data-k="${k}"><span class="ic">${ic}</span><span>${n}</span></button>`).join('')}</div><button class="mm-close">关闭</button></div>`);
    layer().appendChild(m);
    const pick = await new Promise(res => {
      let done = false;
      let fin = v => { if (!done) { done = true; res(v); } };
      m.querySelectorAll('.mm-item').forEach(b => b.addEventListener('click', () => fin(b.dataset.k)));
      $('.mm-close', m).addEventListener('click', () => fin(null));
      m.addEventListener('click', e => { if (e.target === m) fin(null); });
      const pop = pushHandler({ B: () => fin(null), MENU: () => fin(null) });
      const f0 = fin; fin = v => { pop(); f0(v); };
    });
    m.remove(); this.busy--;
    if (!pick) return;
    if (pick === 'party') await this.party('view');
    if (pick === 'dex') await this.dex();
    if (pick === 'bag') await this.bag('world', api);
    if (pick === 'card') await this.card();
    if (pick === 'save') { api.beforeSave?.(); const ok = save(); await this.say(ok ? `${S.state.name} 的冒险记录已保存！` : '保存失败（浏览器可能禁止了本地存储）。'); }
    if (pick === 'settings') await this.settings();
    if (pick !== 'save') return this.mainMenu(api);
  },

  monCard(m, i) {
    const s = SPECIES[m.sp];
    return `<div class="mon-card ${m.hp <= 0 ? 'fainted' : ''}" data-i="${i}">
      <img src="${monsterURL(m.sp, m.shiny)}" class="mc-img">
      <div class="mc-info">
        <div class="mc-top"><b>${monName(m)}</b>${m.shiny ? '<span class="shiny">✦</span>' : ''}<span class="lv">Lv.${m.lvl}</span></div>
        <div class="mc-types">${s.types.map(typeBadge).join('')}${statusTag(m.status)}</div>
        ${hpBar(m)}
        <div class="mc-hp">${Math.max(0, m.hp)} / ${maxHp(m)}</div>
      </div></div>`;
  },

  // mode: view | select | switch
  async party(mode = 'view', title = null, filter = null) {
    const P = this.panel(title || (mode === 'select' ? '选择幻兽' : '我的队伍'), 'party-screen');
    let swapFrom = -1;
    const render = () => {
      P.body.innerHTML = `<div class="mon-list">${S.state.party.map((m, i) => this.monCard(m, i)).join('')}</div>` +
        (swapFrom >= 0 ? `<div class="hint">请选择要交换位置的幻兽</div>` : mode === 'view' ? `<div class="hint">点击幻兽查看详情或调整顺序</div>` : '');
      P.body.querySelectorAll('.mon-card').forEach(c => {
        const i = Number(c.dataset.i);
        if (swapFrom === i) c.classList.add('swapping');
        if (filter && !filter(S.state.party[i])) c.classList.add('disabled');
      });
    };
    render();
    const result = await new Promise(res => {
      P.onBack.then(() => res(-1));
      P.body.addEventListener('click', async e => {
        const c = e.target.closest('.mon-card'); if (!c) return;
        const i = Number(c.dataset.i);
        if (mode !== 'view') { if (filter && !filter(S.state.party[i])) return; return res(i); }
        if (swapFrom >= 0) {
          const pt = S.state.party; [pt[swapFrom], pt[i]] = [pt[i], pt[swapFrom]]; swapFrom = -1; render(); return;
        }
        const a = await this.ask(`要对 ${monName(S.state.party[i])} 做什么？`, ['查看详情', '调换顺序', '取消']);
        if (a === 0) await this.summary(S.state.party[i]);
        if (a === 1) { swapFrom = i; }
        render();
      });
    });
    P.close();
    return result;
  },

  async summary(m) {
    const s = SPECIES[m.sp];
    const st = calcStats(m);
    const P = this.panel(monName(m), 'summary-screen');
    const next = m.lvl >= 100 ? 0 : expForLevel(m.lvl + 1) - m.exp;
    P.body.innerHTML = `
      <div class="sum-top">
        <div class="sum-art" style="--c:${TYPES[s.types[0]].color}"><img src="${monsterURL(m.sp, m.shiny)}"></div>
        <div class="sum-meta">
          <div class="sum-name">${monName(m)} ${m.shiny ? '<span class="shiny">✦异色</span>' : ''}</div>
          <div>No.${String(s.id).padStart(3, '0')}　Lv.${m.lvl}</div>
          <div class="mc-types">${s.types.map(typeBadge).join('')}${statusTag(m.status)}</div>
          ${hpBar(m, true)}<div class="mc-hp">${Math.max(0, m.hp)} / ${st.hp}</div>
          <div class="expbar"><div style="width:${expProgress(m) * 100}%"></div></div>
          <div class="small">距离升级还需 ${next} 经验</div>
        </div>
      </div>
      <div class="sum-stats">${STAT_KEYS.map((k, i) => `<div class="st-row"><span>${STAT_NAMES[k]}</span><div class="st-bar"><div style="width:${Math.min(100, st[k] / (m.lvl * 2.2 + 30) * 100)}%"></div></div><b>${st[k]}</b></div>`).join('')}</div>
      <div class="sum-moves">${m.moves.map(mv => { const M = MOVES[mv.id]; return `<div class="mv-row" style="--tc:${TYPES[M.type].color}"><div class="mv-top"><b>${M.name}</b>${typeBadge(M.type)}<span class="cat cat-${M.cat}">${{ p: '物理', s: '特殊', t: '变化' }[M.cat]}</span><span class="pp">PP ${mv.pp}/${M.pp}</span></div><div class="mv-desc">威力 ${M.power || '—'}　命中 ${M.acc || '—'}　${M.desc}</div></div>`; }).join('')}</div>
      <div class="dex-text">${s.dex}</div>`;
    await P.onBack; P.close();
  },

  // ---------- 背包 ----------
  // mode: world | battle  返回 { item, target } 或 null
  async bag(mode = 'world', api = null) {
    const P = this.panel('背包', 'bag-screen');
    let tab = 'heal';
    const tabs = [['heal', '回复'], ['ball', '幻兽球'], ['other', '其他']];
    P.extra.innerHTML = `<span class="money">¥ ${S.state.money}</span>`;
    const render = () => {
      const ids = Object.keys(S.state.bag).filter(id => ITEMS[id] && ITEMS[id].cat === tab && S.state.bag[id] > 0);
      P.body.innerHTML = `<div class="tabs">${tabs.map(([k, n]) => `<button class="tab ${k === tab ? 'on' : ''}" data-t="${k}">${n}</button>`).join('')}</div>
        <div class="item-list">${ids.length ? ids.map(id => `<div class="item-row" data-id="${id}">${itemIcon(id)}<div class="it-info"><b>${ITEMS[id].name}</b><div class="small">${ITEMS[id].desc}</div></div><span class="cnt">×${S.state.bag[id]}</span></div>`).join('') : '<div class="empty">这里什么都没有</div>'}</div>`;
    };
    render();
    const result = await new Promise(res => {
      P.onBack.then(() => res(null));
      P.body.addEventListener('click', async e => {
        const t = e.target.closest('.tab'); if (t) { tab = t.dataset.t; render(); return; }
        const r = e.target.closest('.item-row'); if (!r) return;
        const id = r.dataset.id, it = ITEMS[id];
        if (mode === 'battle') {
          if (it.cat === 'ball') return res({ item: id });
          if (it.cat === 'heal') {
            const i = await this.party('select', `对谁使用${it.name}？`, m => canUse(id, m));
            if (i >= 0) return res({ item: id, target: i });
            return;
          }
          await this.say('现在不能使用这个道具。'); return;
        }
        if (it.cat === 'ball') { await this.say('幻兽球要在与野生幻兽战斗时使用。'); return; }
        if (id === 'repel') { useItem(id); S.state.repel = it.repel; await this.say(`使用了驱兽喷雾！接下来 ${it.repel} 步内不会遇到野生幻兽。`); render(); return; }
        if (id === 'wishshard') { await this.say('闪闪发光的碎片，可以在商店卖个好价钱。'); return; }
        const i = await this.party('select', `对谁使用${it.name}？`, m => canUse(id, m));
        if (i < 0) return;
        await applyItemWorld(id, S.state.party[i], api);
        P.extra.innerHTML = `<span class="money">¥ ${S.state.money}</span>`;
        render();
      });
    });
    P.close();
    return result;
  },

  async dex() {
    const P = this.panel('幻兽图鉴', 'dex-screen');
    const seen = Object.keys(S.state.seen).length, caught = Object.keys(S.state.caught).length;
    P.extra.innerHTML = `<span class="small">遇见 ${seen}　捕获 ${caught} / ${SPECIES_COUNT}</span>`;
    P.body.innerHTML = `<div class="dex-grid">${Object.values(SPECIES).map(s => {
      const c = S.state.caught[s.id], sn = S.state.seen[s.id];
      return `<div class="dex-cell ${c ? 'caught' : sn ? 'seen' : ''}" data-id="${s.id}"><img src="${monsterURL(s.id)}"><span>${String(s.id).padStart(3, '0')} ${sn ? s.name : '???'}</span>${c ? '<i class="dot"></i>' : ''}</div>`;
    }).join('')}</div>`;
    P.body.addEventListener('click', async e => {
      const c = e.target.closest('.dex-cell'); if (!c) return;
      const s = SPECIES[c.dataset.id];
      if (!S.state.seen[s.id]) return;
      const evo = s.evo ? `Lv.${s.evo[0]} 进化为 ${S.state.seen[s.evo[1]] ? SPECIES[s.evo[1]].name : '???'}` : '最终形态';
      const D = this.panel(s.name, 'dex-detail');
      D.body.innerHTML = `<div class="sum-art big" style="--c:${TYPES[s.types[0]].color}"><img src="${monsterURL(s.id)}"></div>
        <div class="dex-info"><div>No.${String(s.id).padStart(3, '0')}　${s.name}</div><div class="mc-types">${s.types.map(typeBadge).join('')}</div>
        ${S.state.caught[s.id] ? `<div class="dex-text">${s.dex}</div><div class="small">${evo}</div><div class="small">种族值：${s.base.join(' / ')}</div>` : '<div class="dex-text">捕获后可以查看详细资料。</div>'}</div>`;
      await D.onBack; D.close();
    });
    await P.onBack; P.close();
  },

  async card() {
    const st = S.state;
    const P = this.panel('训练家卡', 'card-screen');
    const h = Math.floor(st.playTime / 3600), mi = Math.floor(st.playTime / 60) % 60;
    P.body.innerHTML = `<div class="tcard">
      <div class="tc-head"><div class="tc-name">${st.name}</div><div class="tc-id">ID ${String(st.started).slice(-5)}</div></div>
      <div class="tc-row"><span>持有金钱</span><b>¥ ${st.money}</b></div>
      <div class="tc-row"><span>图鉴</span><b>${Object.keys(st.caught).length} 种</b></div>
      <div class="tc-row"><span>游戏时间</span><b>${h} 小时 ${mi} 分</b></div>
      <div class="tc-row"><span>称号</span><b>${st.flags.champion ? '银月地区冠军' : st.badges.length >= 4 ? '冠军挑战者' : '见习训练家'}</b></div>
      <div class="badges">${BADGES.map((b, i) => `<div class="badge ${st.badges.includes(i) ? 'on' : ''}" style="--bc:${b.color}"><div class="bd-ic"></div><span>${b.name}</span></div>`).join('')}</div>
    </div>`;
    await P.onBack; P.close();
  },

  async settings() {
    const P = this.panel('设置', 'settings-screen');
    const render = () => {
      const sp = S.state.settings.textSpeed;
      P.body.innerHTML = `<div class="set-row"><span>文字速度</span><div class="seg">${['慢', '中', '快'].map((n, i) => `<button data-s="${i}" class="${sp === i ? 'on' : ''}">${n}</button>`).join('')}</div></div>
      <div class="set-row"><span>操作说明</span></div>
      <div class="help">· 左下摇杆移动，推到底或按住 B 奔跑<br>· A：对话 / 调查 / 确认　B：取消<br>· 右上角菜单按钮打开菜单<br>· 键盘：方向键/WASD 移动，Z/回车 确认，X 取消/奔跑，M 菜单</div>
      <div class="set-row"><button class="danger" id="delsave">删除存档并重新开始</button></div>`;
    };
    render();
    P.body.addEventListener('click', async e => {
      const b = e.target.closest('[data-s]'); if (b) { S.state.settings.textSpeed = Number(b.dataset.s); render(); return; }
      if (e.target.id === 'delsave') {
        const a = await this.ask('真的要删除存档吗？此操作无法撤销！', ['删除', '取消']);
        if (a === 0) { deleteSave(); location.reload(); }
      }
    });
    await P.onBack; P.close();
  },

  // ---------- 商店 ----------
  async shop() {
    const P = this.panel('友好商店', 'shop-screen');
    let mode = 'buy';
    const badges = S.state.badges.length;
    const list = SHOP_LIST.filter(id => (ITEMS[id].badge || 0) <= badges);
    const render = () => {
      P.extra.innerHTML = `<span class="money">¥ ${S.state.money}</span>`;
      const ids = mode === 'buy' ? list : Object.keys(S.state.bag).filter(id => sellPrice(id) > 0);
      P.body.innerHTML = `<div class="tabs"><button class="tab ${mode === 'buy' ? 'on' : ''}" data-m="buy">购买</button><button class="tab ${mode === 'sell' ? 'on' : ''}" data-m="sell">出售</button></div>
      <div class="item-list">${ids.length ? ids.map(id => `<div class="item-row" data-id="${id}">${itemIcon(id)}<div class="it-info"><b>${ITEMS[id].name}</b><div class="small">${ITEMS[id].desc}</div></div><span class="price">¥${mode === 'buy' ? ITEMS[id].price : sellPrice(id)}</span>${mode === 'sell' ? `<span class="cnt">×${S.state.bag[id]}</span>` : `<span class="cnt small">持有${S.state.bag[id] || 0}</span>`}</div>`).join('') : '<div class="empty">没有可以出售的道具</div>'}</div>
      ${badges < 4 ? '<div class="hint">获得更多徽章后，商店会上架更多商品</div>' : ''}`;
    };
    render();
    P.body.addEventListener('click', async e => {
      const t = e.target.closest('.tab'); if (t) { mode = t.dataset.m; render(); return; }
      const r = e.target.closest('.item-row'); if (!r) return;
      const id = r.dataset.id;
      const price = mode === 'buy' ? ITEMS[id].price : sellPrice(id);
      const maxN = mode === 'buy' ? Math.min(99, Math.floor(S.state.money / price)) : S.state.bag[id];
      if (maxN <= 0) { await this.say('钱不够哦。', '店员'); return; }
      const n = await this.quantity(ITEMS[id].name, price, maxN, mode);
      if (n <= 0) return;
      if (mode === 'buy') {
        S.state.money -= n * price; addItem(id, n);
        let bonus = '';
        if (ITEMS[id].cat === 'ball' && n >= 10) { addItem('ball', Math.floor(n / 10)); bonus = `\n\n买了很多球，赠送你 ${Math.floor(n / 10)} 个幻兽球！`; }
        await this.say(`购买了 ${ITEMS[id].name} ×${n}！谢谢惠顾！${bonus}`, '店员');
      } else {
        useItem(id, n); S.state.money += n * price;
        await this.say(`卖出了 ${ITEMS[id].name} ×${n}，获得 ¥${n * price}。`, '店员');
      }
      render();
    });
    await P.onBack; P.close();
  },

  async quantity(name, price, maxN, mode) {
    this.busy++;
    let n = 1;
    const q = el(`<div class="modal"><div class="qty"><div class="q-title">${mode === 'buy' ? '购买' : '出售'} ${name}</div>
      <div class="q-row"><button data-d="-10">-10</button><button data-d="-1">−</button><span class="q-n">1</span><button data-d="1">＋</button><button data-d="10">+10</button></div>
      <div class="q-total">合计 ¥<b>${price}</b></div><div class="q-btns"><button class="cancel">取消</button><button class="ok">确定</button></div></div></div>`);
    layer().appendChild(q);
    const upd = () => { $('.q-n', q).textContent = n; $('.q-total b', q).textContent = n * price; };
    const popQ = pushHandler({ B: () => q.querySelector('.cancel').click() });
    const r = await new Promise(res => {
      q.addEventListener('click', e => {
        const d = e.target.dataset.d; if (d) { n = Math.max(1, Math.min(maxN, n + Number(d))); upd(); }
        if (e.target.classList.contains('ok')) res(n);
        if (e.target.classList.contains('cancel')) res(0);
      });
    });
    q.remove(); popQ(); this.busy--;
    return r;
  },

  // ---------- 电脑（寄放系统） ----------
  async pc() {
    const P = this.panel('幻兽寄放系统', 'pc-screen');
    const render = () => {
      const st = S.state;
      P.body.innerHTML = `<div class="pc-cols"><div class="pc-col"><h3>队伍 (${st.party.length}/6)</h3>${st.party.map((m, i) => `<div class="pc-mon" data-from="party" data-i="${i}"><img src="${monsterURL(m.sp, m.shiny)}"><span>${monName(m)}<br><small>Lv.${m.lvl}</small></span></div>`).join('')}</div>
      <div class="pc-col"><h3>盒子 (${st.box.length})</h3><div class="box-grid">${st.box.map((m, i) => `<div class="pc-mon" data-from="box" data-i="${i}"><img src="${monsterURL(m.sp, m.shiny)}"><span>${monName(m)}<br><small>Lv.${m.lvl}</small></span></div>`).join('') || '<div class="empty">盒子是空的</div>'}</div></div></div>
      <div class="hint">点击幻兽可以存入盒子或加入队伍。盒子里的幻兽会自动恢复体力。</div>`;
    };
    render();
    P.body.addEventListener('click', async e => {
      const c = e.target.closest('.pc-mon'); if (!c) return;
      const st = S.state, i = Number(c.dataset.i);
      if (c.dataset.from === 'party') {
        const a = await this.ask(`${monName(st.party[i])}：`, ['存入盒子', '查看详情', '取消']);
        if (a === 0) {
          if (st.party.length <= 1) { await this.say('队伍里至少要留一只幻兽！'); return; }
          const [m] = st.party.splice(i, 1); st.box.push(m);
        }
        if (a === 1) await this.summary(st.party[i]);
      } else {
        const a = await this.ask(`${monName(st.box[i])}：`, ['加入队伍', '查看详情', '放生', '取消']);
        if (a === 0) {
          if (st.party.length >= 6) { await this.say('队伍已满！请先存入一只幻兽。'); return; }
          const [m] = st.box.splice(i, 1);
          m.hp = maxHp(m); m.status = null; m.moves.forEach(x => { x.pp = MOVES[x.id].pp; });
          st.party.push(m);
        }
        if (a === 1) await this.summary(st.box[i]);
        if (a === 2) {
          const b = await this.ask(`真的要放生 ${monName(st.box[i])} 吗？`, ['放生', '取消']);
          if (b === 0) { const [m] = st.box.splice(i, 1); await this.say(`再见了，${monName(m)}……`); }
        }
      }
      render();
    });
    await P.onBack; P.close();
  },

  // ---------- 选择初始幻兽 ----------
  async chooseStarter() {
    this.busy++;
    const ids = [1, 4, 7];
    const lines = { 1: '活泼好动的火属性幻兽，尾巴上的火苗是元气的象征。', 4: '友善聪明的水属性幻兽，非常喜欢和人玩耍。', 7: '机敏优雅的草属性幻兽，擅长借助藤蔓移动。' };
    const m = el(`<div class="starter-screen"><h2>选择你的第一只幻兽</h2><div class="starters">${ids.map(id => {
      const s = SPECIES[id]; return `<div class="starter" data-id="${id}" style="--c:${TYPES[s.types[0]].color}"><div class="st-art"><img src="${monsterURL(id)}"></div><b>${s.name}</b><div>${s.types.map(typeBadge).join('')}</div><p>${lines[id]}</p></div>`;
    }).join('')}</div></div>`);
    layer().appendChild(m);
    const popS = pushHandler({});
    let pick = null;
    while (!pick) {
      const id = await new Promise(res => m.querySelectorAll('.starter').forEach(c => c.onclick = () => res(Number(c.dataset.id))));
      m.querySelectorAll('.starter').forEach(c => c.classList.toggle('sel', Number(c.dataset.id) === id));
      const a = await this.ask(`就决定是 ${SPECIES[id].name} 了吗？`, ['就是它了！', '再想想']);
      if (a === 0) pick = id;
    }
    m.remove(); popS(); this.busy--;
    return pick;
  },

  async nameInput() {
    this.busy++;
    const m = el(`<div class="modal"><div class="name-box"><h3>你好，新的训练家！</h3>
      <div class="gender"><button data-g="boy" class="on"><canvas width="64" height="96" id="pv-boy"></canvas>男孩</button><button data-g="girl"><canvas width="64" height="96" id="pv-girl"></canvas>女孩</button></div>
      <input id="nm" maxlength="8" placeholder="请输入你的名字" value="小星">
      <button class="ok">开始冒险</button></div></div>`);
    layer().appendChild(m);
    const popN = pushHandler({});
    let g = 'boy';
    m.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { g = b.dataset.g; m.querySelectorAll('[data-g]').forEach(x => x.classList.toggle('on', x === b)); });
    const r = await new Promise(res => { $('.ok', m).onclick = () => res({ name: ($('#nm', m).value || '').trim() || (g === 'boy' ? '小星' : '小月'), gender: g }); });
    m.remove(); popN(); this.busy--;
    return r;
  },

  async learnMove(mon, moveId, sayFn = (t) => this.say(t)) {
    const M = MOVES[moveId];
    if (mon.moves.length < 4) { mon.moves.push({ id: moveId, pp: M.pp }); await sayFn(`${monName(mon)} 学会了 ${M.name}！`); return true; }
    await sayFn(`${monName(mon)} 想要学习新招式 ${M.name}，\n但是它已经掌握了4个招式。`);
    const opts = mon.moves.map(m => `忘记 ${MOVES[m.id].name}`).concat([`放弃学习 ${M.name}`]);
    const i = await this.ask(`要忘记哪个招式来学习 ${M.name}（${TYPES[M.type].name}·威力${M.power || '—'}）？`, opts);
    if (i < 4) {
      const old = MOVES[mon.moves[i].id].name;
      mon.moves[i] = { id: moveId, pp: M.pp };
      await sayFn(`1、2……噗！${monName(mon)} 忘记了 ${old}，\n学会了 ${M.name}！`);
      return true;
    }
    await sayFn(`${monName(mon)} 没有学习 ${M.name}。`);
    return false;
  },

  async evolveScene(mon, to) {
    this.busy++;
    const from = mon.sp;
    const v = el(`<div class="evo-screen"><div class="evo-stars"></div><div class="evo-wrap"><img class="evo-a" src="${monsterURL(from, mon.shiny)}"><img class="evo-b" src="${monsterURL(to, mon.shiny)}"></div><div class="evo-msg"></div></div>`);
    layer().appendChild(v);
    const popE = pushHandler({});
    const msg = $('.evo-msg', v);
    msg.textContent = `咦？${monName(mon)} 的样子……`;
    await sleep(1200);
    v.classList.add('go');
    await sleep(3600);
    const oldName = monName(mon);
    evolve(mon, to);
    v.classList.add('done');
    msg.textContent = `恭喜！${oldName} 进化成了 ${SPECIES[to].name}！`;
    S.state.seen[to] = 1; S.state.caught[to] = 1;
    await sleep(600);
    await waitAdvance(v);
    popE(); v.remove(); this.busy--;
  },
};

function sellPrice(id) { const it = ITEMS[id]; return it.sell || Math.floor((it.price || 0) / 2); }

export function canUse(id, m) {
  const it = ITEMS[id];
  if (it.revive) return m.hp <= 0;
  if (m.hp <= 0) return false;
  if (it.heal && m.hp < maxHp(m)) return true;
  if (it.cure && m.status) return true;
  if (it.pp) return m.moves.some(x => x.pp < MOVES[x.id].pp);
  if (it.exp || it.level) return m.lvl < 100;
  return false;
}

// 在大地图上使用道具（含经验糖果升级、学招、进化）
export async function applyItemWorld(id, m, api) {
  const it = ITEMS[id];
  if (!canUse(id, m)) { await UI.say('使用了也没有效果。'); return false; }
  useItem(id);
  if (it.revive) { m.hp = Math.max(1, Math.floor(maxHp(m) * it.revive)); m.status = null; await UI.say(`${monName(m)} 恢复了精神！`); return true; }
  if (it.heal || it.cure) {
    const before = m.hp;
    if (it.heal) m.hp = Math.min(maxHp(m), m.hp + it.heal);
    if (it.cure) m.status = null;
    await UI.say(it.heal ? `${monName(m)} 回复了 ${m.hp - before} 点HP！` : `${monName(m)} 的异常状态治好了！`); return true;
  }
  if (it.pp) { m.moves.forEach(x => { x.pp = Math.min(MOVES[x.id].pp, x.pp + it.pp); }); await UI.say(`${monName(m)} 的招式PP回复了！`); return true; }
  if (it.exp || it.level) {
    const amt = it.level ? expForLevel(m.lvl + 1) - m.exp : it.exp;
    const lv = addExp(m, amt);
    await UI.say(`${monName(m)} 获得了 ${amt} 点经验值！`);
    for (const L of lv) {
      await UI.say(`${monName(m)} 升到了 ${L} 级！`);
      for (const mv of movesLearnedAt(m, L)) await UI.learnMove(m, mv);
    }
    const to = evolutionTarget(m);
    if (to) await UI.evolveScene(m, to);
    return true;
  }
  return false;
}
