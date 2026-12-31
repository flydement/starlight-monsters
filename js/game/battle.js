// 回合制战斗系统（含星辉化、捕捉、经验、学招、进化）
import { SPECIES } from '../data/species.js';
import { MOVES } from '../data/moves.js';
import { ITEMS } from '../data/items.js';
import { TYPES, effectiveness, typeBadge } from '../data/types.js';
import { monsterURL } from '../art/monsterArt.js';
import { charSprite } from '../art/sprites.js';
import { calcStats, maxHp, monName, addExp, movesLearnedAt, evolutionTarget, expProgress, STATUS_NAMES, STATUS_COLORS } from './monster.js';
import { S, useItem, itemCount, markSeen, addMon } from './state.js';
import { UI, pushHandler, canUse, statusTag } from '../ui/ui.js';
import { Sound } from '../ui/sound.js';

const sleep = ms => new Promise(r => setTimeout(r, ms));
const rand = (a, b) => a + Math.random() * (b - a);
const STAGE_NAMES = { atk: '攻击', def: '防御', spa: '特攻', spd: '特防', spe: '速度' };
const MAX_NAMES = {
  normal: '冲击', fire: '烈焰', water: '怒涛', grass: '森灵', electric: '雷霆', ice: '冰河', fighting: '拳斗', poison: '酸雾',
  ground: '地裂', flying: '飓风', psychic: '心灵', bug: '虫群', rock: '岩崩', ghost: '幽冥', dragon: '龙魂', dark: '暗夜', steel: '钢铁', fairy: '星梦',
};

function maxPower(p) { return p <= 40 ? 90 : p <= 50 ? 100 : p <= 60 ? 110 : p <= 70 ? 120 : p <= 100 ? 130 : 140; }
export function maxMove(id) {
  const M = MOVES[id];
  if (M.cat === 't') return { ...M, id, name: '星辉护壁', power: 0, acc: 0, fx: { protect: true }, max: true, type: 'normal' };
  return { ...M, id, name: '星辉·' + MAX_NAMES[M.type], power: maxPower(M.power), acc: 0, fx: { maxBoost: true }, max: true };
}

function side(mon) { return { mon, st: { atk: 0, def: 0, spa: 0, spd: 0, spe: 0 }, burst: 0, protect: false }; }
const stageMult = s => (s >= 0 ? (2 + s) / 2 : 2 / (2 - s));

export async function runBattle(opt) {
  const B = new Battle(opt);
  return B.run();
}

class Battle {
  constructor(o) {
    this.o = o;
    this.kind = o.kind; // wild | trainer | raid | legend
    this.foeTeam = o.enemies;
    this.foeIdx = 0;
    this.canBurst = !!o.canStarburst && !!S.state.flags.band;
    this.usedBurst = false;
    this.foeBurstUsed = false;
    this.turnNo = 0;
    this.runTries = 0;
    this.participants = new Set();
    this.leveled = new Set();
  }

  // ---------- DOM ----------
  build() {
    const bg = this.kind === 'raid' ? 'raid' : (this.o.bg || 'grass');
    const root = document.createElement('div');
    root.id = 'battle';
    root.className = 'bg-' + bg;
    root.innerHTML = `
      <div class="bt-scene">
        <div class="bt-sky"></div><div class="bt-ground"></div>
        <div class="bt-plat foe"></div><div class="bt-plat me"></div>
        <div class="bt-trainer"></div>
        <div class="bt-mon foe"><img></div>
        <div class="bt-mon me"><img></div>
        <div class="bt-fx"></div>
        <div class="bt-hud foe"><div class="hud-top"><b class="nm"></b><span class="st"></span><span class="lv"></span></div><div class="hpbar"><span class="lbl">HP</span><div class="track"><div class="fill"></div></div></div><div class="balls"></div></div>
        <div class="bt-hud me"><div class="hud-top"><b class="nm"></b><span class="st"></span><span class="lv"></span></div><div class="hpbar"><span class="lbl">HP</span><div class="track"><div class="fill"></div></div></div><div class="hpnum"></div><div class="expbar"><div></div></div></div>
        <div class="bt-turns"></div>
      </div>
      <div class="bt-bottom"><div class="bt-msg"></div><div class="bt-menu"></div></div>`;
    document.getElementById('app').appendChild(root);
    this.root = root;
    this.$ = s => root.querySelector(s);
    this.msgEl = this.$('.bt-msg');
    this.menuEl = this.$('.bt-menu');
  }

  setMonImg(who, s) {
    const wrap = this.$(`.bt-mon.${who}`);
    const img = wrap.querySelector('img');
    img.src = monsterURL(s.mon.sp, s.mon.shiny);
    const sc = SPECIES[s.mon.sp].art.s || 1;
    wrap.style.setProperty('--sz', sc);
    wrap.classList.toggle('shiny', !!s.mon.shiny);
  }

  mhp(s) { return Math.floor(maxHp(s.mon) * (s.burst > 0 ? s.hpMul || 1.5 : 1)); }

  hud(who, animate = true) {
    const s = who === 'me' ? this.me : this.foe;
    const h = this.$(`.bt-hud.${who}`);
    h.querySelector('.nm').textContent = monName(s.mon);
    h.querySelector('.lv').textContent = 'Lv.' + s.mon.lvl;
    h.querySelector('.st').innerHTML = statusTag(s.mon.status) + (s.burst > 0 ? '<span class="status-tag burst">星辉</span>' : '');
    const r = Math.max(0, s.mon.hp) / this.mhp(s);
    const f = h.querySelector('.fill');
    f.style.transition = animate ? 'width .6s ease, background .6s' : 'none';
    f.style.width = (r * 100) + '%';
    f.style.background = r > 0.5 ? 'var(--hp-good)' : r > 0.2 ? 'var(--hp-mid)' : 'var(--hp-low)';
    if (who === 'me') {
      h.querySelector('.hpnum').textContent = `${Math.max(0, s.mon.hp)} / ${this.mhp(s)}`;
      h.querySelector('.expbar div').style.width = (expProgress(s.mon) * 100) + '%';
    } else if (this.kind === 'trainer') {
      h.querySelector('.balls').innerHTML = this.foeTeam.map(m => `<i class="${m.hp > 0 ? '' : 'out'}"></i>`).join('');
    }
  }

  async msg(text, wait = null) {
    const el = this.msgEl;
    el.classList.add('show');
    this.menuEl.innerHTML = '';
    el.textContent = '';
    let skip = false;
    const sk = () => { skip = true; };
    el.addEventListener('pointerdown', sk);
    const pop = pushHandler({ A: sk, B: sk });
    const sp = [30, 18, 6][S.state.settings.textSpeed ?? 1];
    for (let i = 0; i < text.length; i++) {
      if (skip) { el.textContent = text; break; }
      el.textContent = text.slice(0, i + 1);
      await sleep(sp);
    }
    skip = false;
    const t = wait ?? Math.min(1400, 500 + text.length * 25);
    const t0 = performance.now();
    while (!skip && performance.now() - t0 < t) await sleep(30);
    pop();
    el.removeEventListener('pointerdown', sk);
  }

  // 通用按钮选择（触屏 + 键盘）
  choose(html, opts = {}) {
    this.menuEl.innerHTML = html;
    const btns = [...this.menuEl.querySelectorAll('button:not([disabled])')];
    let sel = opts.start ?? 0;
    const cols = opts.cols || 2;
    const hi = () => btns.forEach((b, i) => b.classList.toggle('sel', i === sel));
    hi();
    return new Promise(res => {
      let done = false;
      const fin = v => { if (done) return; done = true; pop(); res(v); };
      btns.forEach(b => b.addEventListener('click', e => { e.stopPropagation(); fin(b.dataset.v); }));
      const pop = pushHandler({
        A: () => fin(btns[sel]?.dataset.v),
        B: () => opts.cancel != null && fin(opts.cancel),
        dir: d => { if (d === 1) sel = Math.max(0, sel - 1); if (d === 2) sel = Math.min(btns.length - 1, sel + 1); if (d === 3) sel = Math.max(0, sel - cols); if (d === 0) sel = Math.min(btns.length - 1, sel + cols); hi(); },
      });
    });
  }

  // ---------- 动画 ----------
  anim(who, cls, ms) {
    const el = this.$(`.bt-mon.${who}`);
    el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
    return sleep(ms).then(() => el.classList.remove(cls));
  }
  fx(who, type, big = false) {
    const fxl = this.$('.bt-fx');
    const target = this.$(`.bt-mon.${who}`);
    const r = target.getBoundingClientRect(), pr = this.$('.bt-scene').getBoundingClientRect();
    const cx = r.left - pr.left + r.width / 2, cy = r.top - pr.top + r.height * 0.55;
    const col = TYPES[type]?.color || '#fff';
    const n = big ? 18 : 10;
    for (let i = 0; i < n; i++) {
      const p = document.createElement('i');
      p.className = 'pt';
      const a = Math.random() * Math.PI * 2, d = rand(30, big ? 120 : 80);
      p.style.cssText = `left:${cx}px;top:${cy}px;background:${col};--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d}px;--s:${rand(0.6, 1.5)};animation-delay:${rand(0, 0.12)}s`;
      fxl.appendChild(p);
      setTimeout(() => p.remove(), 900);
    }
    const ring = document.createElement('i');
    ring.className = 'ring'; ring.style.cssText = `left:${cx}px;top:${cy}px;border-color:${col}`;
    fxl.appendChild(ring); setTimeout(() => ring.remove(), 700);
  }

  async sendOut(who, s, text) {
    this.setMonImg(who, s);
    const el = this.$(`.bt-mon.${who}`);
    el.classList.remove('fainted', 'gone', 'burst');
    el.classList.add('gone');
    this.hud(who, false);
    this.$(`.bt-hud.${who}`).classList.add('on');
    if (text) await this.msg(text, 400);
    Sound.play('ball');
    el.classList.remove('gone');
    await this.anim(who, 'appear', 500);
    Sound.cry(s.mon.sp);
    if (s.mon.shiny) { this.fx(who, 'electric', true); await this.msg('闪闪发光！', 500); }
  }

  // ---------- 主流程 ----------
  async run() {
    this.build();
    const st = S.state;
    UI.busy++;
    Sound.music(this.kind === 'trainer' ? (this.o.trainer?.leader || this.o.trainer?.champion || this.o.trainer?.elite ? 'boss' : 'trainer') : this.kind === 'wild' ? 'wild' : 'boss');
    this.root.classList.add('intro');
    await sleep(50);
    const lead = st.party.findIndex(m => m.hp > 0);
    this.me = side(st.party[lead]);
    this.foe = side(this.foeTeam[0]);
    this.foeTeam.forEach(m => markSeen(m.sp));
    this.participants.add(this.me.mon.uid);
    if (this.kind === 'raid') { this.foe.burst = 999; this.foe.hpMul = 3; this.foe.mon.hp = this.mhp(this.foe); this.$('.bt-mon.foe').classList.add('burst', 'raid'); }

    if (this.kind === 'trainer') {
      const T = this.o.trainer;
      const tr = this.$('.bt-trainer');
      if (T.look) { const c = charSprite(T.look, 0, 0); const img = new Image(); img.src = c.toDataURL(); tr.appendChild(img); }
      tr.classList.add('show');
      await sleep(500);
      await this.msg(`${T.name} 向你发起了对战！`);
      tr.classList.remove('show');
      await this.sendOut('foe', this.foe, `${T.name} 派出了 ${monName(this.foe.mon)}！`);
    } else {
      this.setMonImg('foe', this.foe); this.hud('foe', false); this.$('.bt-hud.foe').classList.add('on');
      await this.anim('foe', 'appear', 500);
      Sound.cry(this.foe.mon.sp);
      if (this.kind === 'raid') await this.msg(`能量光柱中出现了星辉化的 ${monName(this.foe.mon)}！`);
      else if (this.kind === 'legend') await this.msg(`传说的幻兽 ${monName(this.foe.mon)} 出现了！`);
      else await this.msg(`野生的 ${monName(this.foe.mon)} 出现了！`);
      if (this.foe.mon.shiny) { this.fx('foe', 'electric', true); await this.msg('它闪闪发光！是异色幻兽！'); }
    }
    await this.sendOut('me', this.me, `去吧！${monName(this.me.mon)}！`);

    let result = null;
    while (!result) result = await this.turn();
    await this.finish(result);
    return { result: this.result };
  }

  async turn() {
    this.turnNo++;
    this.me.protect = false; this.foe.protect = false;
    // 敌方训练家最后一只幻兽星辉化
    if (this.o.enemyBurst && !this.foeBurstUsed && this.foeIdx === this.foeTeam.length - 1 && this.foe.mon.hp > 0) {
      this.foeBurstUsed = true;
      await this.doBurst('foe');
    }
    if (this.kind === 'raid') this.$('.bt-turns').textContent = `能量风暴：剩余 ${11 - this.turnNo} 回合`;
    const act = await this.playerAction();
    if (act.type === 'run') {
      if (this.kind === 'trainer') { await this.msg('不能从训练家对战中逃跑！'); return null; }
      this.runTries++;
      const a = calcStats(this.me.mon).spe, b = calcStats(this.foe.mon).spe;
      const ok = this.kind === 'wild' && (a >= b || Math.random() * 256 < (a * 128) / Math.max(1, b) + 30 * this.runTries) || this.kind !== 'wild';
      if (ok) { Sound.play('run'); await this.msg('顺利逃走了！'); return 'run'; }
      await this.msg('没能逃走！');
    } else if (act.type === 'switch') {
      await this.switchTo(act.idx, false);
    } else if (act.type === 'item') {
      const r = await this.useItemAct(act);
      if (r) return r;
    }
    // 招式阶段
    const foeMove = this.foe.mon.hp > 0 ? this.chooseFoeMove() : null;
    const order = [];
    if (act.type === 'move') order.push({ who: 'me', move: act.move });
    if (foeMove) order.push({ who: 'foe', move: foeMove });
    if (order.length === 2) {
      const pa = order[0].move.fx?.prio || 0, pb = order[1].move.fx?.prio || 0;
      const sa = this.speed(this.me), sb = this.speed(this.foe);
      if (pb > pa || (pb === pa && (sb > sa || (sb === sa && Math.random() < 0.5)))) order.reverse();
      if (order.some(o => o.move.fx?.protect)) order.sort((x, y) => (y.move.fx?.protect ? 1 : 0) - (x.move.fx?.protect ? 1 : 0));
    }
    for (const o of order) {
      const att = o.who === 'me' ? this.me : this.foe, def = o.who === 'me' ? this.foe : this.me;
      if (att.mon.hp <= 0 || def.mon.hp <= 0) continue;
      await this.useMove(o.who, att, def, o.move);
      const r = await this.checkFaints();
      if (r) return r;
      if (r === false) break; // 有一方倒下并替换，本回合结束
    }
    // 回合结束
    for (const who of ['me', 'foe']) {
      const s = who === 'me' ? this.me : this.foe;
      if (s.mon.hp <= 0) continue;
      if (s.mon.status === 'brn' || s.mon.status === 'psn') {
        const d = Math.max(1, Math.floor(this.mhp(s) / (s.mon.status === 'brn' ? 16 : 8)));
        s.mon.hp = Math.max(0, s.mon.hp - d);
        this.anim(who, 'hit', 300);
        this.hud(who);
        await this.msg(`${this.label(who)}受到了${STATUS_NAMES[s.mon.status]}的伤害！`, 600);
        const r = await this.checkFaints();
        if (r) return r;
      }
    }
    for (const who of ['me', 'foe']) {
      const s = who === 'me' ? this.me : this.foe;
      if (s.burst > 0 && s.burst < 900) {
        s.burst--;
        if (s.burst === 0) await this.endBurst(who);
      }
    }
    if (this.kind === 'raid' && this.turnNo >= 10 && this.foe.mon.hp > 0) {
      await this.msg('能量风暴越来越猛烈了……');
      await this.msg('你被吹出了能量光柱！');
      return 'raidfail';
    }
    return null;
  }

  label(who) {
    const s = who === 'me' ? this.me : this.foe;
    if (who === 'me') return monName(s.mon);
    return (this.kind === 'trainer' ? '对手的' : this.kind === 'wild' ? '野生的' : '') + monName(s.mon);
  }

  speed(s) {
    let v = calcStats(s.mon).spe * stageMult(s.st.spe);
    if (s.mon.status === 'par') v *= 0.5;
    return v;
  }

  async playerAction() {
    while (true) {
      this.msgEl.classList.remove('show');
      const canItem = true;
      const v = await this.choose(`<div class="act-grid">
        <button class="act fight" data-v="fight"><span>⚔</span>战斗</button>
        <button class="act bag" data-v="bag" ${canItem ? '' : 'disabled'}><span>🎒</span>背包</button>
        <button class="act mon" data-v="mon"><span>🐾</span>幻兽</button>
        <button class="act run" data-v="run"><span>🏃</span>逃跑</button></div>
        <div class="act-q">要让 ${monName(this.me.mon)} 做什么？</div>`, { cols: 2 });
      if (v === 'fight') {
        const m = await this.moveMenu();
        if (m) return m;
      } else if (v === 'bag') {
        const r = await UI.bag('battle');
        if (r) return { type: 'item', ...r };
      } else if (v === 'mon') {
        const i = await UI.party('select', '要替换哪只幻兽？', m => m.hp > 0 && m !== this.me.mon);
        if (i >= 0) return { type: 'switch', idx: i };
      } else if (v === 'run') return { type: 'run' };
    }
  }

  async moveMenu() {
    let burstOn = false;
    while (true) {
      const s = this.me;
      const showMax = burstOn || s.burst > 0;
      const moves = s.mon.moves.map(m => ({ m, M: showMax ? maxMove(m.id) : MOVES[m.id], base: MOVES[m.id] }));
      const noPP = s.mon.moves.every(m => m.pp <= 0);
      const canB = this.canBurst && !this.usedBurst && s.burst === 0;
      const html = `<div class="move-grid">${moves.map(({ m, M, base }, i) => {
        const eff = M.cat === 't' || M.fx?.protect ? null : effectiveness(M.type, SPECIES[this.foe.mon.sp].types);
        const effT = eff == null ? '' : eff === 0 ? '<i class="eff e0">没有效果</i>' : eff > 1 ? '<i class="eff e2">效果绝佳</i>' : eff < 1 ? '<i class="eff e05">效果不好</i>' : '';
        return `<button class="move ${showMax ? 'maxed' : ''}" data-v="${i}" style="--tc:${TYPES[M.type].color}" ${m.pp <= 0 && !noPP ? 'disabled' : ''}>
          <b>${M.name}</b><span class="mv-sub">${TYPES[M.type].name}·${M.power || '变化'}</span><span class="mv-pp">PP ${m.pp}/${base.pp}</span>${effT}</button>`;
      }).join('')}</div>
      <div class="move-bar"><button class="back" data-v="back">‹ 返回</button>${canB ? `<button class="burst-btn ${burstOn ? 'on' : ''}" data-v="burst">✦ 星辉化 ${burstOn ? 'ON' : ''}</button>` : this.usedBurst && s.burst > 0 ? `<span class="burst-left">星辉化剩余 ${s.burst} 回合</span>` : ''}</div>`;
      const v = await this.choose(html, { cols: 2, cancel: 'back' });
      if (v === 'back') return null;
      if (v === 'burst') { burstOn = !burstOn; continue; }
      if (noPP) return { type: 'move', move: { ...MOVES.struggle, id: 'struggle' } };
      const i = Number(v);
      const mv = s.mon.moves[i];
      if (mv.pp <= 0) continue;
      if (burstOn) { this.usedBurst = true; await this.doBurst('me'); }
      mv.pp--;
      const M = this.me.burst > 0 ? maxMove(mv.id) : { ...MOVES[mv.id], id: mv.id };
      return { type: 'move', move: M };
    }
  }

  async doBurst(who) {
    const s = who === 'me' ? this.me : this.foe;
    if (who === 'me') await this.msg(`${S.state.name} 的星辉手环发出了耀眼的光芒！`, 700);
    else await this.msg(`${this.o.trainer?.name || ''} 让 ${monName(s.mon)} 星辉化了！`, 700);
    const ratio = s.mon.hp / maxHp(s.mon);
    s.burst = 3; s.hpMul = 1.5;
    s.mon.hp = Math.ceil(this.mhp(s) * ratio);
    Sound.play('burst');
    this.root.classList.add('flash');
    this.$(`.bt-mon.${who}`).classList.add('burst');
    this.fx(who, 'psychic', true);
    await sleep(700);
    this.root.classList.remove('flash');
    this.hud(who);
    await this.msg(`${this.label(who)} 星辉化了！`);
  }
  async endBurst(who) {
    const s = who === 'me' ? this.me : this.foe;
    const ratio = s.mon.hp / this.mhp(s);
    s.burst = 0;
    s.mon.hp = Math.max(s.mon.hp > 0 ? 1 : 0, Math.ceil(maxHp(s.mon) * ratio));
    this.$(`.bt-mon.${who}`).classList.remove('burst');
    this.hud(who);
    await this.msg(`${this.label(who)} 恢复了原来的样子。`);
  }

  chooseFoeMove() {
    const s = this.foe, t = this.me;
    const list = s.mon.moves.filter(m => m.pp > 0);
    if (!list.length) return { ...MOVES.struggle, id: 'struggle' };
    const smart = this.kind !== 'wild';
    const scored = list.map(m => {
      const M = s.burst > 0 ? maxMove(m.id) : { ...MOVES[m.id], id: m.id };
      let sc;
      if (M.fx?.protect) sc = 5;
      else if (M.cat === 't') {
        const fx = M.fx;
        if (fx.st) sc = t.mon.status ? 0 : 45;
        else if (fx.heal) sc = s.mon.hp < this.mhp(s) * 0.45 ? 80 : 0;
        else if (fx.self) sc = Object.entries(fx.stat || {}).some(([k]) => s.st[k] < 2) && s.mon.hp > this.mhp(s) * 0.6 ? 35 : 5;
        else sc = Object.entries(fx.stat || {}).some(([k]) => t.st[k] > -2) ? 25 : 3;
      } else {
        const eff = effectiveness(M.type, SPECIES[t.mon.sp].types);
        const stab = SPECIES[s.mon.sp].types.includes(M.type) ? 1.5 : 1;
        sc = M.power * eff * stab * ((M.acc || 100) / 100);
      }
      return { m, M, sc: smart ? sc * rand(0.8, 1.2) : rand(0.5, 1.5) * (M.cat === 't' ? 30 : 60) };
    });
    scored.sort((a, b) => b.sc - a.sc);
    const pick = scored[0];
    pick.m.pp--;
    return pick.M;
  }

  async useMove(who, att, def, M) {
    const tw = who === 'me' ? 'foe' : 'me';
    const mon = att.mon;
    // 状态检查
    if (mon.status === 'slp') {
      mon.slpT = (mon.slpT ?? 2) - 1;
      if (mon.slpT > 0) { await this.msg(`${this.label(who)}正在呼呼大睡。`); return; }
      mon.status = null; this.hud(who); await this.msg(`${this.label(who)}醒过来了！`, 600);
    }
    if (mon.status === 'frz') {
      if (Math.random() < 0.2 || M.type === 'fire') { mon.status = null; this.hud(who); await this.msg(`${this.label(who)}的冰冻解除了！`, 600); }
      else { await this.msg(`${this.label(who)}被冻住了，无法行动！`); return; }
    }
    if (mon.status === 'par' && Math.random() < 0.25) { await this.msg(`${this.label(who)}身体麻痹，无法行动！`); return; }

    await this.msg(`${this.label(who)}使用了 ${M.name}！`, 450);
    if (M.fx?.protect) { att.protect = true; this.fx(who, 'psychic'); await this.msg(`${this.label(who)}展开了星辉护壁！`, 600); return; }
    const selfTarget = M.cat === 't' && M.fx?.self;
    if (!selfTarget && def.protect) { await this.msg(`${this.label(tw)}用星辉护壁挡住了攻击！`); return; }
    if (!selfTarget && M.acc && Math.random() * 100 >= M.acc) { await this.msg('但是没有命中！'); return; }

    if (M.cat === 't') { await this.applyStatus(who, att, def, M); return; }

    // 伤害
    const eff = effectiveness(M.type, SPECIES[def.mon.sp].types);
    if (eff === 0) { await this.msg(`对 ${this.label(tw)} 好像没有效果……`); return; }
    let power = M.power;
    if (M.fx?.hex && def.mon.status) power *= 2;
    const crit = Math.random() < (M.fx?.crit ? 1 / 8 : 1 / 24);
    const phys = M.cat === 'p';
    const as = calcStats(att.mon), ds = calcStats(def.mon);
    const A = (phys ? as.atk : as.spa) * stageMult(crit ? Math.max(0, att.st[phys ? 'atk' : 'spa']) : att.st[phys ? 'atk' : 'spa']);
    const D = (phys ? ds.def : ds.spd) * stageMult(crit ? Math.min(0, def.st[phys ? 'def' : 'spd']) : def.st[phys ? 'def' : 'spd']);
    let dmg = Math.floor(Math.floor((Math.floor(2 * att.mon.lvl / 5 + 2) * power * A / D)) / 50) + 2;
    const stab = SPECIES[att.mon.sp].types.includes(M.type) ? 1.5 : 1;
    dmg = dmg * rand(0.85, 1) * stab * eff * (crit ? 1.5 : 1) * (phys && att.mon.status === 'brn' ? 0.5 : 1);
    if (this.kind === 'raid' && who === 'foe') dmg *= 0.8;
    dmg = Math.max(1, Math.floor(dmg));
    const before = def.mon.hp;
    def.mon.hp = Math.max(0, def.mon.hp - dmg);
    const dealt = before - def.mon.hp;
    Sound.play(eff > 1 ? 'hitSuper' : eff < 1 ? 'hitWeak' : 'hit');
    await this.anim(who, 'lunge-' + who, 260);
    this.fx(tw, M.type, M.max);
    this.anim(tw, 'hit', 500);
    this.hud(tw);
    await sleep(450);
    if (crit) await this.msg('击中了要害！', 550);
    if (eff > 1) await this.msg('效果绝佳！', 550);
    else if (eff < 1) await this.msg('效果不好……', 550);
    // 冰冻被火解除
    if (M.type === 'fire' && def.mon.status === 'frz' && def.mon.hp > 0) { def.mon.status = null; this.hud(tw); }
    if (M.fx?.drain && att.mon.hp > 0) {
      const h = Math.max(1, Math.floor(dealt * M.fx.drain));
      att.mon.hp = Math.min(this.mhp(att), att.mon.hp + h); this.hud(who);
      await this.msg(`${this.label(tw)}的体力被吸取了！`, 550);
    }
    if (M.fx?.recoil) {
      const r = Math.max(1, Math.floor(dealt * M.fx.recoil));
      att.mon.hp = Math.max(0, att.mon.hp - r); this.hud(who); this.anim(who, 'hit', 300);
      await this.msg(`${this.label(who)}受到了反作用力的伤害！`, 550);
    }
    if (M.fx?.maxBoost && att.mon.hp > 0) {
      const k = phys ? 'atk' : 'spa';
      if (att.st[k] < 6) { att.st[k]++; await this.msg(`星辉之力让${this.label(who)}的${STAGE_NAMES[k]}提高了！`, 550); }
    }
    // 追加效果
    if (def.mon.hp > 0 && M.fx) {
      const ch = M.fx.ch ?? 100;
      if (M.fx.st && Math.random() * 100 < ch) await this.inflict(tw, def, M.fx.st, true);
      if (M.fx.stat && Math.random() * 100 < ch) {
        const tgt = M.fx.self ? att : def, tws = M.fx.self ? who : tw;
        if (tgt.mon.hp > 0) await this.changeStats(tws, tgt, M.fx.stat);
      }
    } else if (M.fx?.stat && M.fx.self && att.mon.hp > 0 && Math.random() * 100 < (M.fx.ch ?? 100)) {
      await this.changeStats(who, att, M.fx.stat);
    }
  }

  async applyStatus(who, att, def, M) {
    const fx = M.fx;
    const tw = who === 'me' ? 'foe' : 'me';
    let did = false;
    if (fx.heal) {
      const h = Math.floor(this.mhp(att) * fx.heal);
      if (att.mon.hp >= this.mhp(att)) { await this.msg(`${this.label(who)}的HP已经满了！`); return; }
      att.mon.hp = Math.min(this.mhp(att), att.mon.hp + h); this.hud(who); this.fx(who, 'grass');
      await this.msg(`${this.label(who)}回复了体力！`); did = true;
    }
    if (fx.st) { did = await this.inflict(tw, def, fx.st, false) || did; }
    if (fx.stat) { this.fx(fx.self ? who : tw, M.type); await this.changeStats(fx.self ? who : tw, fx.self ? att : def, fx.stat); did = true; }
    if (!did && !fx.st) await this.msg('但是什么也没有发生。');
  }

  async inflict(who, s, st, secondary) {
    const types = SPECIES[s.mon.sp].types;
    const immune = (st === 'brn' && types.includes('fire')) || (st === 'par' && types.includes('electric')) || (st === 'frz' && types.includes('ice')) || (st === 'psn' && (types.includes('poison') || types.includes('steel')));
    if (s.mon.status || immune) { if (!secondary) await this.msg(`对${this.label(who)}没有效果……`); return false; }
    s.mon.status = st;
    if (st === 'slp') s.mon.slpT = 1 + Math.floor(Math.random() * 3) + 1;
    this.hud(who);
    this.$(`.bt-mon.${who}`).style.setProperty('--stc', STATUS_COLORS[st]);
    await this.anim(who, 'status', 600);
    const t = { brn: '被灼伤了！', psn: '中毒了！', par: '麻痹了！可能会无法行动！', slp: '睡着了！', frz: '被冻住了！' }[st];
    await this.msg(`${this.label(who)}${t}`);
    return true;
  }

  async changeStats(who, s, stat) {
    for (const [k, v] of Object.entries(stat)) {
      const old = s.st[k];
      s.st[k] = Math.max(-6, Math.min(6, old + v));
      if (s.st[k] === old) { await this.msg(`${this.label(who)}的${STAGE_NAMES[k]}已经无法再${v > 0 ? '提高' : '降低'}了！`, 600); continue; }
      Sound.play(v > 0 ? 'up' : 'down');
      await this.anim(who, v > 0 ? 'statup' : 'statdown', 500);
      await this.msg(`${this.label(who)}的${STAGE_NAMES[k]}${Math.abs(v) >= 2 ? '大幅' : ''}${v > 0 ? '提高' : '降低'}了！`, 600);
    }
  }

  // 返回: 'win' | 'lose' | false(有替换，回合中断) | null(无事)
  async checkFaints() {
    let swapped = null;
    if (this.foe.mon.hp <= 0) {
      Sound.play('faint');
      this.$('.bt-mon.foe').classList.add('fainted');
      await sleep(500);
      await this.msg(`${this.label('foe')}倒下了！`);
      if (this.foe.burst > 0) { this.foe.burst = 0; this.$('.bt-mon.foe').classList.remove('burst'); }
      await this.giveExp();
      if (this.kind === 'raid' || this.kind === 'legend') return 'catchable';
      if (this.kind === 'wild') return 'win';
      const next = this.foeTeam.findIndex(m => m.hp > 0);
      if (next < 0) return 'win';
      this.foeIdx = next;
      this.foe = side(this.foeTeam[next]);
      markSeen(this.foe.mon.sp);
      await this.sendOut('foe', this.foe, `${this.o.trainer.name} 派出了 ${monName(this.foe.mon)}！`);
      swapped = false;
    }
    if (this.me.mon.hp <= 0) {
      Sound.play('faint');
      if (this.me.burst > 0) { this.me.burst = 0; this.$('.bt-mon.me').classList.remove('burst'); }
      this.$('.bt-mon.me').classList.add('fainted');
      await sleep(500);
      await this.msg(`${monName(this.me.mon)}倒下了！`);
      if (!S.state.party.some(m => m.hp > 0)) return this.kind === 'raid' ? 'raidfail' : 'lose';
      let i = -1;
      while (i < 0) i = await UI.party('select', '请选择下一只出战的幻兽', m => m.hp > 0);
      await this.switchTo(i, true);
      swapped = false;
    }
    return swapped;
  }

  async switchTo(i, forced) {
    const st = S.state;
    if (!forced) {
      await this.msg(`回来吧，${monName(this.me.mon)}！`, 500);
      if (this.me.burst > 0) { const r = this.me.mon.hp / this.mhp(this.me); this.me.burst = 0; this.me.mon.hp = Math.ceil(maxHp(this.me.mon) * r); this.$('.bt-mon.me').classList.remove('burst'); }
      await this.anim('me', 'recall', 400);
    }
    this.me = side(st.party[i]);
    this.participants.add(this.me.mon.uid);
    await this.sendOut('me', this.me, `去吧！${monName(this.me.mon)}！`);
  }

  async useItemAct(act) {
    const it = ITEMS[act.item];
    if (it.cat === 'ball') {
      if (this.kind === 'trainer') { await this.msg('不能捕捉训练家的幻兽！'); return null; }
      if (this.kind === 'raid') { await this.msg('星辉化的幻兽太强了，先击败它再捕捉吧！'); return null; }
      useItem(act.item);
      const ok = await this.throwBall(act.item);
      if (ok) return 'caught';
      return null;
    }
    const m = S.state.party[act.target];
    useItem(act.item);
    if (it.revive) { m.hp = Math.max(1, Math.floor(maxHp(m) * it.revive)); m.status = null; await this.msg(`${monName(m)} 恢复了精神！`); return null; }
    const isActive = m === this.me.mon;
    const before = m.hp;
    if (it.heal) m.hp = Math.min(isActive ? this.mhp(this.me) : maxHp(m), m.hp + it.heal * (isActive && this.me.burst ? 1.5 : 1));
    if (it.cure) m.status = null;
    if (it.pp) m.moves.forEach(x => { x.pp = Math.min(MOVES[x.id].pp, x.pp + it.pp); });
    if (isActive) { this.hud('me'); this.fx('me', 'grass'); }
    Sound.play('heal');
    await this.msg(`对 ${monName(m)} 使用了 ${it.name}！` + (it.heal ? `回复了 ${m.hp - before} 点HP。` : ''));
    return null;
  }

  async throwBall(ballId, forceRate = null) {
    const it = ITEMS[ballId];
    const fm = this.foe.mon;
    await this.msg(`${S.state.name} 丢出了 ${it.name}！`, 400);
    const ball = document.createElement('div');
    ball.className = 'thrown-ball';
    ball.innerHTML = `<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="15" fill="#fff" stroke="#2a2030" stroke-width="2.5"/><path d="M5,20 A15,15 0 0 1 35,20Z" fill="${it.color}" stroke="#2a2030" stroke-width="2.5"/><circle cx="20" cy="20" r="5" fill="#fff" stroke="#2a2030" stroke-width="2.5"/></svg>`;
    this.$('.bt-scene').appendChild(ball);
    Sound.play('throw');
    await sleep(650);
    this.$('.bt-mon.foe').classList.add('captured');
    Sound.play('ball');
    await sleep(450);
    ball.classList.add('landed');
    const M = this.mhp(this.foe), H = fm.hp;
    let rate = forceRate ?? it.rate;
    if (it.quick) rate = this.turnNo <= 1 ? it.quick : 1;
    const stB = fm.status === 'slp' || fm.status === 'frz' ? 2.5 : fm.status ? 1.5 : 1;
    const a = ((3 * M - 2 * H) * SPECIES[fm.sp].catchRate * rate * stB) / (3 * M);
    const p = a >= 255 ? 1 : Math.pow(a / 255, 0.25);
    let shakes = 0;
    while (shakes < 4 && Math.random() < p) shakes++;
    if (rate >= 255) shakes = 4;
    for (let i = 0; i < Math.min(3, shakes); i++) {
      await sleep(350);
      ball.classList.remove('shake'); void ball.offsetWidth; ball.classList.add('shake');
      Sound.play('shake');
      await sleep(550);
    }
    if (shakes >= 4) {
      await sleep(300);
      ball.classList.add('caught');
      Sound.play('caught');
      this.fx('foe', 'electric', true);
      await this.msg(`太好了！成功捕捉了 ${monName(fm)}！`, 1200);
      ball.remove();
      return true;
    }
    ball.remove();
    this.$('.bt-mon.foe').classList.remove('captured');
    await this.anim('foe', 'appear', 400);
    await this.msg(['哎呀！它从球里出来了！', '可恶！就差一点！', '啊！差一点就抓到了！', '可惜！就差那么一点点！'][Math.min(3, shakes)]);
    return false;
  }

  async giveExp() {
    const st = S.state;
    const f = this.foe.mon, L = f.lvl;
    const bonus = this.kind === 'trainer' ? 1.5 : this.kind === 'raid' ? 2 : 1;
    for (const m of st.party) {
      if (m.hp <= 0 || m.lvl >= 100) continue;
      const part = this.participants.has(m.uid);
      let exp = Math.floor((SPECIES[f.sp].expYield * L / 5) * bonus * Math.pow((2 * L + 10) / (L + m.lvl + 10), 2.5)) + 1;
      if (!part) exp = Math.max(1, Math.floor(exp / 2));
      const isActive = m === this.me.mon;
      const levels = addExp(m, exp);
      if (isActive) { await this.msg(`${monName(m)} 获得了 ${exp} 点经验值！`, 600); this.hud('me'); }
      else if (part) await this.msg(`${monName(m)} 获得了 ${exp} 点经验值！`, 500);
      for (const lv of levels) {
        this.leveled.add(m.uid);
        Sound.play('level');
        if (isActive) { this.hud('me'); this.anim('me', 'statup', 500); }
        await this.msg(`${monName(m)} 升到了 ${lv} 级！`, 800);
        for (const mv of movesLearnedAt(m, lv)) await UI.learnMove(m, mv, t => this.msg(t, 900));
      }
      if (!part && levels.length === 0) { /* 静默 */ }
    }
    if (st.party.length > 1 && st.party.some(m => !this.participants.has(m.uid) && m.hp > 0)) {
      await this.msg('队伍里的其他幻兽也通过经验分享获得了经验值！', 600);
    }
  }

  async finish(result) {
    const st = S.state;
    if (result === 'catchable') {
      const name = monName(this.foe.mon);
      this.foe.mon.hp = 1; this.foe.mon.status = null;
      this.$('.bt-mon.foe').classList.remove('fainted');
      this.foe.mon.hp = 1;
      const balls = Object.keys(st.bag).filter(id => ITEMS[id].cat === 'ball' && st.bag[id] > 0);
      if (!balls.length) { await this.msg(`没有幻兽球了……${name} 离开了。`); result = 'win'; }
      else {
        this.foe.burst = 0;
        await this.anim('foe', 'appear', 400);
        this.hud('foe', false);
        await this.msg(`${name} 虚弱了！现在可以捕捉它！`);
        const v = await this.choose(`<div class="move-grid">${balls.map(id => `<button class="move" data-v="${id}" style="--tc:${ITEMS[id].color}"><b>${ITEMS[id].name}</b><span class="mv-pp">×${st.bag[id]}</span></button>`).join('')}</div><div class="move-bar"><button class="back" data-v="none">不捕捉</button></div>`, { cancel: 'none' });
        if (v && v !== 'none') {
          useItem(v);
          const bonus = this.kind === 'raid' ? 4 : 1.5;
          const ok = await this.throwBall(v, ITEMS[v].rate >= 255 ? 255 : ITEMS[v].rate * bonus);
          result = ok ? 'caught' : 'win';
          if (!ok) await this.msg(`${name} 逃走了……`);
        } else result = 'win';
      }
    }
    if (result === 'caught') {
      const m = this.foe.mon;
      m.status = null;
      if (this.kind !== 'wild') m.hp = maxHp(m);
      m.hp = Math.min(m.hp, maxHp(m));
      const where = addMon(m);
      const isNew = true;
      if (isNew) await this.msg(`${monName(m)} 的资料已登记到图鉴中！`, 800);
      if (where === 'box') await this.msg(`队伍已满，${monName(m)} 被传送到了寄放系统的盒子里。`);
    }
    if (result === 'win' && this.kind === 'trainer') {
      const T = this.o.trainer;
      Sound.music('victory');
      const tr = this.$('.bt-trainer'); tr.classList.add('show');
      await this.msg(`你战胜了 ${T.name}！`);
      if (T.lose) await this.msg(`${T.name}：「${T.lose}」`, 1600);
      const lvl = Math.max(...this.foeTeam.map(m => m.lvl));
      const base = T.champion ? 150 : T.elite ? 110 : T.leader ? 90 : T.rival ? 50 : 26;
      const money = lvl * base;
      st.money += money;
      await this.msg(`获得了 ¥${money} 奖金！`);
    } else if (result === 'win' && this.kind !== 'trainer') {
      Sound.music('victory');
    }
    if (result === 'lose') {
      await this.msg(`${st.name} 没有可以战斗的幻兽了……`);
      if (this.kind === 'trainer' && !this.o.noWhiteout) {
        const loss = Math.min(st.money, Math.floor(st.money / 4));
        st.money -= loss;
        await this.msg(`${st.name} 支付了 ¥${loss} 作为奖金……`);
      }
      await this.msg('眼前变得一片漆黑……');
    }
    // 战斗结束：清除星辉化
    for (const s of [this.me]) { if (s.burst > 0) { const r = s.mon.hp / this.mhp(s); s.burst = 0; s.mon.hp = Math.ceil(maxHp(s.mon) * r); } }
    for (const m of st.party) m.hp = Math.min(m.hp, maxHp(m));
    await UI.fade(true, 300);
    this.root.remove();
    UI.busy--;
    // 进化
    if (result !== 'lose' && result !== 'raidfail') {
      await UI.fade(false, 200);
      for (const m of st.party) {
        if (!this.leveled.has(m.uid) || m.hp <= 0) continue;
        const to = evolutionTarget(m);
        if (to) await UI.evolveScene(m, to);
      }
    }
    this.result = result;
  }
}
