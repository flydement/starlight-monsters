// 大地图：渲染、移动、碰撞、NPC、训练家视线、遇敌、可见野生幻兽
import { getMap, LOOKS } from '../data/maps.js';
import { SOLID, GRASS, TALL, setTileSize, tileCanvas, grassFront, tileUnit, hash } from '../art/tiles.js';
import { charSprite, buildingSprite, objectSprite, clearSpriteCache } from '../art/sprites.js';
import { monsterImage } from '../art/monsterArt.js';
import { SPECIES } from '../data/species.js';
import { ITEMS } from '../data/items.js';
import { Input } from '../ui/input.js';
import { UI, uiActive } from '../ui/ui.js';
import { Sound } from '../ui/sound.js';
import { S, save, addItem, partyAlive } from './state.js';
import { createMon, healMon } from './monster.js';
import { runBattle } from './battle.js';
import { SCRIPTS } from './scripts.js';

const DX = [0, -1, 1, 0], DY = [1, 0, 0, -1];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const today = () => new Date().toISOString().slice(0, 10);

export class World {
  constructor(canvas) {
    this.cv = canvas;
    this.g = canvas.getContext('2d');
    this.map = null;
    this.p = { x: 0, y: 0, dir: 0, moving: false, t: 0, fx: 0, fy: 0, frame: 0, run: false };
    this.npcs = [];
    this.roamers = [];
    this.busy = false;
    this.turnHold = 0;
    this.particles = [];
    this.lastRoamSpawn = 0;
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const w = window.innerWidth, h = window.innerHeight;
    this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr);
    this.cv.style.width = w + 'px'; this.cv.style.height = h + 'px';
    const ts = Math.max(34, Math.min(64, Math.round(Math.min(w, h) / 10)));
    const U = Math.round(ts * dpr);
    if (U !== tileUnit()) { setTileSize(U); clearSpriteCache(); }
    this.U = U;
  }

  get look() { return S.state.gender === 'girl' ? LOOKS.girl : LOOKS.boy; }

  // ---------- 地图载入 ----------
  load(id, x, y, dir) {
    const m = getMap(id);
    this.map = m;
    const st = S.state;
    st.map = id; st.x = x; st.y = y; if (dir != null) st.dir = dir;
    this.p.x = x; this.p.y = y; this.p.dir = st.dir; this.p.moving = false; this.p.fx = x; this.p.fy = y;
    this.npcs = m.npcs.filter(n => !n.show || n.show(st)).map(n => {
      let nx = n.x, ny = n.y;
      if (n.moveOnDefeat && st.defeated[n.id]) { nx += n.moveOnDefeat[0]; ny += n.moveOnDefeat[1]; }
      return { def: n, x: nx, y: ny, dir: n.dir || 0, fx: nx, fy: ny, bubble: 0 };
    });
    this.roamers = [];
    for (let i = 0; i < (m.roam || 0); i++) this.spawnRoamer(true);
    this.particles = [];
    const music = m.id === 'ruins' ? 'ruins' : m.snow ? 'snow' : m.id === 'wild' ? 'wild' : ['route1', 'route2'].includes(m.id) ? 'route' : m.id === 'tower' ? 'boss' : 'town';
    Sound.music(music);
  }

  async warpTo(id, x, y, dir, silent = false) {
    this.busy = true;
    Sound.play('door');
    await UI.fade(true, 220);
    const prev = this.map?.id;
    this.load(id, x, y, dir);
    this.render(performance.now());
    await UI.fade(false, 220);
    this.busy = false;
    if (!silent && prev !== id && (this.map.outdoor || this.map.id === 'tower' || this.map.id === 'ruins')) UI.banner(this.map.name);
    save();
    this.checkSight();
  }

  // ---------- 查询 ----------
  npcAt(x, y) { return this.npcs.find(n => n.x === x && n.y === y && !n.def.invisible) || this.npcs.find(n => n.x === x && n.y === y); }
  blocked(x, y, self = null) {
    const m = this.map;
    const c = m.tileAt(x, y);
    if (c === null) return true;
    if (SOLID.has(c)) return true;
    if (this.npcs.some(n => n !== self && n.x === x && n.y === y)) return true;
    if ((m.dens || []).some(d => d.x === x && d.y === y)) return true;
    if ((m.signs || []).some(s => s.x === x && s.y === y)) return true;
    if (this.itemAt(x, y)) return true;
    return false;
  }
  itemAt(x, y) { return (this.map.items || []).find(i => i.x === x && i.y === y && !S.state.taken[i.id]); }
  warpAt(x, y) { return (this.map.warps || []).find(w => w.x === x && w.y === y); }
  meetsNeed(need) {
    if (!need) return true;
    if (need.badges && S.state.badges.length < need.badges) return false;
    if (need.flag && !S.state.flags[need.flag]) return false;
    return true;
  }

  // ---------- 可见野生幻兽 ----------
  spawnRoamer(initial = false) {
    const m = this.map;
    for (let tries = 0; tries < 60; tries++) {
      const x = 2 + Math.floor(Math.random() * (m.w - 4)), y = 2 + Math.floor(Math.random() * (m.h - 4));
      const c = m.tileAt(x, y);
      if (!GRASS.has(c) && !(c === m.base && Math.random() < 0.3)) continue;
      if (this.blocked(x, y) || this.roamers.some(r => r.x === x && r.y === y)) continue;
      if (Math.abs(x - this.p.x) + Math.abs(y - this.p.y) < (initial ? 5 : 8)) continue;
      const enc = m.encAt(x, y); if (!enc) return;
      const e = pickEnc(enc);
      this.roamers.push({ sp: e.sp, lvl: e.lvl, x, y, fx: x, fy: y, moving: false, t: 0, face: Math.random() < 0.5 ? -1 : 1, next: performance.now() + 500 + Math.random() * 1500, shiny: Math.random() < 1 / 300, appear: performance.now() });
      return;
    }
  }

  updateRoamers(now, dt) {
    const m = this.map;
    if (!m.roam) return;
    if (this.roamers.length < m.roam && now - this.lastRoamSpawn > 6000) { this.lastRoamSpawn = now; this.spawnRoamer(); }
    for (const r of this.roamers) {
      if (r.moving) {
        r.t += dt * 2.6;
        if (r.t >= 1) { r.moving = false; r.x = r.tx; r.y = r.ty; r.fx = r.x; r.fy = r.y; }
        else { r.fx = r.x + (r.tx - r.x) * r.t; r.fy = r.y + (r.ty - r.y) * r.t; }
        continue;
      }
      if (now < r.next || this.busy || uiActive()) continue;
      r.next = now + 700 + Math.random() * 1800;
      const d = Math.floor(Math.random() * 4);
      const nx = r.x + DX[d], ny = r.y + DY[d];
      if (nx === this.p.x && ny === this.p.y && !this.p.moving) { this.roamBattle(r); return; }
      const c = m.tileAt(nx, ny);
      if (this.blocked(nx, ny) || this.roamers.some(o => o !== r && ((o.x === nx && o.y === ny) || (o.tx === nx && o.ty === ny))) || !(GRASS.has(c) || c === m.base || c === 'p')) continue;
      if (d === 1) r.face = -1; if (d === 2) r.face = 1;
      r.tx = nx; r.ty = ny; r.t = 0; r.moving = true;
    }
  }

  async roamBattle(r) {
    if (this.busy) return;
    this.busy = true;
    this.roamers = this.roamers.filter(o => o !== r);
    const mon = createMon(r.sp, r.lvl, { shiny: r.shiny });
    await this.battle({ kind: 'wild', enemies: [mon], bg: this.map.bg });
    this.busy = false;
  }

  // ---------- 战斗包装 ----------
  async battle(opt) {
    this.busy = true;
    Sound.play('spot');
    const fl = document.getElementById('flash'); fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go');
    await sleep(650);
    const pr = runBattle(opt);
    await sleep(40);
    fl.classList.remove('go');
    const r = await pr;
    const res = r.result;
    if (res === 'lose' && opt.noWhiteout) { S.state.party.forEach(healMon); this.load(this.map.id, this.p.x, this.p.y, this.p.dir); this.render(performance.now()); await UI.fade(false, 250); }
    else if (res === 'lose' || (res === 'raidfail' && !partyAlive())) await this.whiteout();
    else {
      this.load(this.map.id, this.p.x, this.p.y, this.p.dir);
      Sound.music(this.map.id === 'wild' ? 'wild' : this.map.snow ? 'snow' : this.map.outdoor ? 'route' : 'town');
      this.render(performance.now());
      await UI.fade(false, 250);
    }
    this.busy = false;
    save();
    return res;
  }

  async whiteout() {
    const st = S.state;
    st.party.forEach(healMon);
    const h = st.heal;
    this.load(h.map, h.x, h.y, 0);
    this.render(performance.now());
    await UI.fade(false, 400);
    await UI.say('你急忙赶回了能休息的地方，幻兽们都恢复了精神。');
  }

  async battleTrainer(npc, def = null) {
    const T = def || npc.def.trainer;
    const enemies = T.team.map(([sp, lvl]) => createMon(sp, lvl, { shiny: false }));
    const special = T.leader || T.elite || T.champion || T.rival3;
    if (T.intro) await UI.say(T.intro, T.name);
    const res = await this.battle({
      kind: 'trainer', enemies, trainer: { ...T, look: npc?.def.look }, bg: this.map.bg,
      canStarburst: !!special, enemyBurst: !!special, noWhiteout: T.noWhiteout,
    });
    if (res === 'win' && npc) S.state.defeated[npc.def.id] = 1;
    return res;
  }

  // ---------- 主循环 ----------
  update(dt, now) {
    const st = S.state;
    if (!this.map) return;
    st.playTime += dt;
    this.updateRoamers(now, dt);
    const p = this.p;
    if (p.moving) {
      p.t += dt * (p.run ? 8.5 : 4.6);
      if (p.t >= 1) {
        p.moving = false; p.x = p.tx; p.y = p.ty; p.fx = p.x; p.fy = p.y;
        st.x = p.x; st.y = p.y;
        this.onStep();
      } else { p.fx = p.x + (p.tx - p.x) * p.t; p.fy = p.y + (p.ty - p.y) * p.t; }
      p.frame = p.t < 0.5 ? (p.stepAlt ? 1 : 2) : 0;
      if (p.moving) return;
    }
    if (this.busy || uiActive() || UI.busy) { this.turnHold = 0; return; }

    if (Input.take('MENU')) { this.openMenu(); return; }
    if (Input.take('A')) { this.interact(); return; }
    Input.take('B');

    const d = Input.dir;
    if (d < 0) { this.turnHold = 0; p.frame = 0; p.wasMoving = false; return; }
    if (d !== p.dir && !p.wasMoving) {
      p.dir = d; st.dir = d; this.turnHold = 0.09; return;
    }
    p.dir = d; st.dir = d;
    if (this.turnHold > 0) { this.turnHold -= dt; return; }
    this.tryMove(d);
  }

  tryMove(d) {
    const p = this.p, st = S.state;
    const nx = p.x + DX[d], ny = p.y + DY[d];
    const w = this.warpAt(nx, ny);
    if (w && !this.meetsNeed(w.need)) {
      this.busy = true;
      UI.say(w.need.msg || '现在还不能过去。').then(() => { this.busy = false; });
      return;
    }
    const roam = this.roamers.find(r => (r.x === nx && r.y === ny) || (r.moving && r.tx === nx && r.ty === ny));
    if (roam) { this.roamBattle(roam); return; }
    if (this.blocked(nx, ny)) {
      if (!p.bumpT || performance.now() - p.bumpT > 300) { Sound.play('bump'); p.bumpT = performance.now(); }
      p.wasMoving = false; p.frame = 0;
      return;
    }
    p.tx = nx; p.ty = ny; p.t = 0; p.moving = true; p.wasMoving = true; p.stepAlt = !p.stepAlt;
    p.run = Input.run;
  }

  async onStep() {
    const st = S.state, m = this.map, p = this.p;
    st.steps++;
    if (st.repel > 0) { st.repel--; if (st.repel === 0) UI.toast('驱兽喷雾的效果消失了'); }
    const w = this.warpAt(p.x, p.y);
    if (w) { this.p.wasMoving = false; await this.warpTo(w.to, w.tx, w.ty, w.dir); return; }
    for (const t of m.triggers || []) {
      if (p.x >= t.x && p.x < t.x + t.w && p.y >= t.y && p.y < t.y + t.h && (!t.cond || t.cond(st))) {
        const fn = SCRIPTS[t.script];
        if (fn) { this.p.wasMoving = false; this.busy = true; await fn(this.api(), null, t.arg); this.busy = false; return; }
      }
    }
    if (await this.checkSight()) return;
    const c = m.tileAt(p.x, p.y);
    if (GRASS.has(c)) {
      Sound.play('grass');
      this.particles.push({ x: p.x, y: p.y, t: 0, kind: 'leaf' });
      if (st.repel <= 0 && Math.random() < 0.09) {
        const enc = m.encAt(p.x, p.y);
        if (enc) {
          this.p.wasMoving = false;
          const e = pickEnc(enc);
          await this.battle({ kind: 'wild', enemies: [createMon(e.sp, e.lvl)], bg: m.bg });
        }
      }
    }
  }

  // 训练家视线
  async checkSight() {
    const st = S.state, p = this.p;
    for (const n of this.npcs) {
      const isT = n.def.trainer || ['rival3', 'champion'].includes(n.def.script);
      if (!isT || !n.def.sight || st.defeated[n.def.id]) continue;
      for (let k = 1; k <= n.def.sight; k++) {
        const x = n.x + DX[n.dir] * k, y = n.y + DY[n.dir] * k;
        if (x === p.x && y === p.y) {
          this.busy = true;
          this.p.wasMoving = false;
          n.bubble = performance.now();
          Sound.play('spot');
          await sleep(700);
          for (let j = 1; j < k; j++) await this.stepNpc(n, n.dir);
          this.p.dir = [3, 2, 1, 0][n.dir]; st.dir = this.p.dir;
          if (n.def.script) await SCRIPTS[n.def.script](this.api(), n, n.def.arg);
          else await this.trainerTalk(n);
          this.busy = false;
          return true;
        }
        const c = this.map.tileAt(x, y);
        if (c === null || SOLID.has(c) || this.npcAt(x, y)) break;
      }
    }
    return false;
  }

  async trainerTalk(n) {
    await this.battleTrainer(n);
  }

  stepNpc(n, d) {
    return new Promise(res => {
      const sx = n.x, sy = n.y, tx = sx + DX[d], ty = sy + DY[d];
      n.dir = d; let t = 0; n.walking = true;
      const tick = () => {
        t += 0.09;
        if (t >= 1) { n.x = tx; n.y = ty; n.fx = tx; n.fy = ty; n.walking = false; return res(); }
        n.fx = sx + (tx - sx) * t; n.fy = sy + (ty - sy) * t; n.wt = t;
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }
  async stepNpcTo(n, x, y) {
    if (n.x !== x) await this.stepNpc(n, x < n.x ? 1 : 2);
    if (n.y !== y) await this.stepNpc(n, y < n.y ? 3 : 0);
    n.dir = 0;
  }

  async interact() {
    const p = this.p, st = S.state, m = this.map;
    let x = p.x + DX[p.dir], y = p.y + DY[p.dir];
    let c = m.tileAt(x, y);
    if (c === 'k' || c === 'K') { x += DX[p.dir]; y += DY[p.dir]; }
    this.busy = true;
    try {
      const n = this.npcAt(x, y);
      if (n) {
        if (!n.def.invisible && !n.def.mon) n.dir = [3, 2, 1, 0][p.dir];
        if (n.def.script) await SCRIPTS[n.def.script](this.api(), n, n.def.arg);
        else if (n.def.trainer) {
          if (st.defeated[n.def.id]) await UI.say(n.def.trainer.after || n.def.trainer.lose || '你真厉害！', n.def.name);
          else await this.trainerTalk(n);
        } else if (n.def.talk) {
          for (const line of n.def.talk) await UI.say(line, n.def.name);
        }
        n.dir = n.def.dir || 0;
        return;
      }
      const it = this.itemAt(x, y);
      if (it) {
        st.taken[it.id] = 1; addItem(it.item, it.n);
        Sound.play('item');
        await UI.say(`${st.name} 捡到了 ${ITEMS[it.item].name}${it.n > 1 ? ' ×' + it.n : ''}！`);
        return;
      }
      const sg = (m.signs || []).find(s => s.x === x && s.y === y);
      if (sg) { await UI.say(sg.text); return; }
      const den = (m.dens || []).find(d => d.x === x && d.y === y);
      if (den) { await SCRIPTS.den(this.api(), null, den); return; }
      if (c === 'P') { await SCRIPTS.pc(this.api()); return; }
      if (c === 'q') { await UI.say('书架上摆满了关于幻兽的书。'); return; }
      if (c === 'w' && m.outdoor) { await UI.say('清澈的水面下，好像有什么东西在游动……'); return; }
    } finally { this.busy = false; }
  }

  async openMenu() {
    this.busy = true;
    await UI.mainMenu({});
    this.busy = false;
  }

  // 剧本接口
  api() {
    const W = this;
    return {
      world: W, state: S.state,
      say: (t, n) => UI.say(t, n), ask: (t, o, n) => UI.ask(t, o, n),
      wait: sleep,
      battleTrainer: (npc, def) => W.battleTrainer(npc, def),
      battle: opt => W.battle({ bg: W.map.bg, ...opt }),
      heal() { S.state.party.forEach(healMon); Sound.play('heal'); },
      give(id, n = 1) { addItem(id, n); Sound.play('item'); return UI.say(`${S.state.name} 获得了 ${ITEMS[id].name}${n > 1 ? ' ×' + n : ''}！`); },
      warp: (id, x, y, d) => W.warpTo(id, x, y, d),
      stepNpc: (n, d) => W.stepNpc(n, d),
      stepNpcTo: (n, x, y) => W.stepNpcTo(n, x, y),
      removeNpc(n) { W.npcs = W.npcs.filter(o => o !== n); },
      npc: id => W.npcs.find(n => n.def.id === id),
      player: W.p,
      walkPlayer: async (d, k = 1) => { for (let i = 0; i < k; i++) await W.walkPlayer(d); },
      setHeal() { S.state.heal = { map: W.map.id, x: W.p.x, y: W.p.y }; },
      reload() { W.load(W.map.id, W.p.x, W.p.y, W.p.dir); },
      today,
    };
  }

  walkPlayer(d) {
    return new Promise(res => {
      const p = this.p;
      p.dir = d; p.tx = p.x + DX[d]; p.ty = p.y + DY[d];
      if (this.blocked(p.tx, p.ty)) return res();
      let t = 0; p.stepAlt = !p.stepAlt;
      const tick = () => {
        t += 0.08;
        if (t >= 1) { p.x = p.tx; p.y = p.ty; p.fx = p.x; p.fy = p.y; p.frame = 0; S.state.x = p.x; S.state.y = p.y; return res(); }
        p.fx = p.x + (p.tx - p.x) * t; p.fy = p.y + (p.ty - p.y) * t; p.frame = t < 0.5 ? (p.stepAlt ? 1 : 2) : 0;
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }

  // ---------- 渲染 ----------
  render(now) {
    const g = this.g, U = this.U, m = this.map;
    if (!m) return;
    const W = this.cv.width, H = this.cv.height;
    g.imageSmoothingEnabled = true;
    g.fillStyle = m.outdoor ? '#1a2a1a' : '#1a1420';
    g.fillRect(0, 0, W, H);
    // 摄像机
    let camX = (this.p.fx + 0.5) * U - W / 2, camY = (this.p.fy + 0.5) * U - H / 2;
    const mw = m.w * U, mh = m.h * U;
    camX = mw <= W ? (mw - W) / 2 : Math.max(0, Math.min(mw - W, camX));
    camY = mh <= H ? (mh - H) / 2 : Math.max(0, Math.min(mh - H, camY));
    camX = Math.round(camX); camY = Math.round(camY);
    const x0 = Math.max(0, Math.floor(camX / U) - 1), x1 = Math.min(m.w - 1, Math.ceil((camX + W) / U) + 1);
    const y0 = Math.max(0, Math.floor(camY / U) - 1), y1 = Math.min(m.h - 1, Math.ceil((camY + H) / U) + 2);
    // 地面
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      let c = m.tiles[y][x];
      if (TALL.has(c) || c === 'x') c = TALL.has(c) && m.snow ? 'S' : (m.base === 'g' || c === 'T' ? 'g' : m.base);
      g.drawImage(tileCanvas(c, x, y, m, now), x * U - camX, y * U - camY);
    }
    // 排序绘制的物件
    const rows = new Map();
    const push = (row, fn) => { if (!rows.has(row)) rows.set(row, []); rows.get(row).push(fn); };
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const c = m.tiles[y][x];
      if (TALL.has(c)) push(y, () => g.drawImage(tileCanvas(c, x, y, m, now), x * U - camX, y * U - camY - U * 0.5));
    }
    for (const b of m.buildings) {
      if (b.x * U - camX > W || (b.x + b.w) * U - camX < 0 || b.y * U - camY > H + U || (b.y + b.h) * U - camY < -U) continue;
      push(b.y + b.h - 1, () => g.drawImage(buildingSprite(b), b.x * U - camX, (b.y - 0.7) * U - camY));
    }
    for (const it of m.items || []) if (!S.state.taken[it.id]) push(it.y, () => g.drawImage(objectSprite('item'), it.x * U - camX, it.y * U - camY));
    for (const s of m.signs || []) push(s.y, () => g.drawImage(objectSprite('sign'), s.x * U - camX, s.y * U - camY));
    for (const d of m.dens || []) push(d.y, () => this.drawDen(d, camX, camY, now));
    for (const n of this.npcs) {
      if (n.def.invisible) continue;
      push(Math.round(n.fy), () => this.drawNpc(n, camX, camY, now));
    }
    for (const r of this.roamers) push(Math.round(r.fy), () => this.drawRoamer(r, camX, camY, now));
    push(Math.round(this.p.fy), () => this.drawPlayer(camX, camY));
    [...rows.keys()].sort((a, b) => a - b).forEach(k => rows.get(k).forEach(f => f()));

    // 草叶粒子
    this.particles = this.particles.filter(pt => (pt.t += 0.04) < 1);
    for (const pt of this.particles) {
      if (pt.kind === 'leaf') {
        g.fillStyle = `rgba(120,210,90,${1 - pt.t})`;
        for (let i = 0; i < 3; i++) { g.beginPath(); g.arc((pt.x + 0.3 + i * 0.2) * U - camX, (pt.y + 0.7 - pt.t * 0.6 - i * 0.05) * U - camY, U * 0.05, 0, Math.PI * 2); g.fill(); }
      }
    }
    // 天气
    if (m.snow) this.drawSnow(now, W, H);
    if (m.bg === 'lava') this.drawEmbers(now, W, H);
    // 昼夜
    if (m.outdoor) {
      const hr = new Date().getHours() + new Date().getMinutes() / 60;
      let col = null;
      if (hr >= 17 && hr < 19) col = `rgba(255,140,60,${0.12 + (hr - 17) * 0.05})`;
      else if (hr >= 19 || hr < 5) col = 'rgba(20,30,90,0.38)';
      else if (hr >= 5 && hr < 6.5) col = 'rgba(255,170,120,0.15)';
      if (col) { g.fillStyle = col; g.fillRect(0, 0, W, H); }
    }
  }

  drawPlayer(camX, camY) {
    const U = this.U, p = this.p;
    const spr = charSprite(this.look, p.dir, p.moving ? p.frame : 0);
    const bob = p.moving && p.frame ? -U * 0.03 : 0;
    const x = p.fx * U - camX, y = p.fy * U - camY - U * 0.5 + bob;
    this.g.drawImage(spr, x, y);
    this.drawGrassFront(p.fx, p.fy, p.x, p.y, camX, camY);
  }
  drawGrassFront(fx, fy, x, y, camX, camY) {
    const U = this.U;
    const c = this.map.tileAt(Math.round(fx), Math.round(fy));
    if (GRASS.has(c)) this.g.drawImage(grassFront(c), Math.round(fx) * U - camX, (Math.round(fy) + 0.55) * U - camY);
  }
  drawNpc(n, camX, camY, now) {
    const U = this.U, g = this.g;
    const x = n.fx * U - camX, y = n.fy * U - camY;
    if (n.def.mon) {
      const img = monsterImage(n.def.mon);
      const s = U * 2.0, bob = Math.sin(now / 500) * U * 0.05;
      g.save(); g.globalAlpha = 0.5 + 0.2 * Math.sin(now / 300);
      const gr = g.createRadialGradient(x + U / 2, y + U / 2, 0, x + U / 2, y + U / 2, U * 1.3);
      gr.addColorStop(0, n.def.mon === 51 ? 'rgba(255,200,80,.8)' : 'rgba(140,220,255,.8)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(x - U, y - U, U * 3, U * 3); g.restore();
      if (img.complete) g.drawImage(img, x + U / 2 - s / 2, y + U - s + bob, s, s);
      return;
    }
    const frame = n.walking ? (n.wt < 0.5 ? 1 : 2) : 0;
    g.drawImage(charSprite(n.def.look || LOOKS.kid, n.dir, frame), x, y - U * 0.5);
    this.drawGrassFront(n.fx, n.fy, n.x, n.y, camX, camY);
    if (n.bubble && now - n.bubble < 900) {
      g.fillStyle = '#fff'; g.strokeStyle = '#2a2030'; g.lineWidth = U / 20;
      g.beginPath(); g.roundRect(x + U * 0.2, y - U * 1.15, U * 0.6, U * 0.6, U * 0.15); g.fill(); g.stroke();
      g.fillStyle = '#e8304a'; g.font = `bold ${U * 0.5}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('!', x + U * 0.5, y - U * 0.84);
    }
    if (n.def.trainer && !S.state.defeated[n.def.id] && n.def.trainer.team) {
      // 未战斗训练家脚下的小标记
      g.fillStyle = 'rgba(255,80,100,.0)';
    }
  }
  drawRoamer(r, camX, camY, now) {
    const U = this.U, g = this.g;
    const img = monsterImage(r.sp, r.shiny);
    const sc = Math.max(0.75, Math.min(1.25, SPECIES[r.sp].art.s || 1));
    const s = U * 1.25 * sc;
    const appear = Math.min(1, (now - r.appear) / 500);
    const bob = Math.abs(Math.sin((now + r.x * 300) / 260)) * U * (r.moving ? 0.12 : 0.04);
    const x = r.fx * U - camX + U / 2, y = r.fy * U - camY + U * 0.95;
    g.save();
    g.globalAlpha = appear;
    g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(x, y - U * 0.05, s * 0.3, U * 0.1, 0, 0, Math.PI * 2); g.fill();
    g.translate(x, y - bob);
    g.scale(r.face, 1);
    if (img.complete) g.drawImage(img, -s / 2, -s, s, s);
    g.restore();
    if (r.shiny) { g.fillStyle = `rgba(255,255,200,${0.5 + 0.5 * Math.sin(now / 120)})`; g.beginPath(); g.arc(x + s * 0.3, y - s * 0.8, U * 0.06, 0, Math.PI * 2); g.fill(); }
    const c = this.map.tileAt(Math.round(r.fx), Math.round(r.fy));
    if (GRASS.has(c)) g.drawImage(grassFront(c), Math.round(r.fx) * U - camX, (Math.round(r.fy) + 0.55) * U - camY);
  }
  drawDen(d, camX, camY, now) {
    const U = this.U, g = this.g;
    const x = d.x * U - camX, y = d.y * U - camY;
    g.drawImage(objectSprite('den'), x, y);
    if (S.state.dens[d.id] === today()) return;
    const hgt = U * 5;
    const pulse = 0.55 + 0.25 * Math.sin(now / 300 + d.x);
    const gr = g.createLinearGradient(0, y - hgt, 0, y + U * 0.6);
    gr.addColorStop(0, 'rgba(255,80,160,0)'); gr.addColorStop(0.5, `rgba(255,90,170,${pulse * 0.5})`); gr.addColorStop(1, `rgba(255,220,250,${pulse})`);
    g.fillStyle = gr;
    g.fillRect(x + U * 0.25, y - hgt, U * 0.5, hgt + U * 0.6);
    g.fillStyle = `rgba(255,255,255,${pulse * 0.6})`;
    g.fillRect(x + U * 0.44, y - hgt, U * 0.12, hgt + U * 0.6);
    for (let i = 0; i < 4; i++) {
      const t = ((now / 1400) + i / 4 + d.y * 0.1) % 1;
      g.fillStyle = `rgba(255,200,240,${1 - t})`;
      g.beginPath(); g.arc(x + U * (0.3 + 0.4 * hash(i, d.x)), y + U * 0.5 - t * hgt * 0.8, U * 0.05, 0, Math.PI * 2); g.fill();
    }
  }
  drawSnow(now, W, H) {
    const g = this.g, U = this.U;
    g.fillStyle = 'rgba(255,255,255,.85)';
    for (let i = 0; i < 60; i++) {
      const sx = (hash(i, 1) * W + now * 0.02 * (0.5 + hash(i, 2)) + Math.sin(now / 900 + i) * U * 0.4) % W;
      const sy = (hash(i, 3) * H + now * 0.05 * (0.6 + hash(i, 4))) % H;
      g.beginPath(); g.arc(sx, sy, U * 0.03 * (0.6 + hash(i, 5)), 0, Math.PI * 2); g.fill();
    }
  }
  drawEmbers(now, W, H) {
    const g = this.g, U = this.U;
    for (let i = 0; i < 26; i++) {
      const sx = (hash(i, 7) * W + Math.sin(now / 700 + i) * U * 0.5) % W;
      const sy = H - ((hash(i, 8) * H + now * 0.04 * (0.5 + hash(i, 9))) % H);
      g.fillStyle = `rgba(255,${120 + Math.floor(hash(i, 6) * 100)},40,${0.4 + 0.4 * hash(i, 10)})`;
      g.beginPath(); g.arc(sx, sy, U * 0.035, 0, Math.PI * 2); g.fill();
    }
  }
}

export function pickEnc(enc) {
  const total = enc.reduce((s, e) => s + e[3], 0);
  let r = Math.random() * total;
  for (const e of enc) { r -= e[3]; if (r <= 0) return { sp: e[0], lvl: e[1] + Math.floor(Math.random() * (e[2] - e[1] + 1)) }; }
  const e = enc[0]; return { sp: e[0], lvl: e[1] };
}
