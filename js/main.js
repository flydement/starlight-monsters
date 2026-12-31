// 星辉幻兽：银月地区 —— 入口
import { buildWorld } from './data/maps.js';
import { initInput, Input } from './ui/input.js';
import { UI, uiActive } from './ui/ui.js';
import { Sound } from './ui/sound.js';
import { World } from './game/world.js';
import { S, newState, load, hasSave, save } from './game/state.js';
import { monsterURL, preloadAll } from './art/monsterArt.js';
import { charSprite } from './art/sprites.js';
import { LOOKS } from './data/maps.js';
import { createMon } from './game/monster.js';
import { runBattle } from './game/battle.js';

let world;

async function boot() {
  buildWorld();
  initInput();
  world = new World(document.getElementById('game'));
  window.__world = world; window.__S = S; window.__dbg = { createMon, runBattle, UI };
  await preloadAll();
  document.getElementById('loading').remove();
  document.addEventListener('pointerdown', () => Sound.unlock(), { once: false });
  document.addEventListener('keydown', () => Sound.unlock(), { once: true });
  loop();
  showTitle();
  document.addEventListener('visibilitychange', () => { if (document.hidden && S.state && !document.body.classList.contains('on-title')) save(); });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}

function showTitle() {
  document.body.classList.add('on-title');
  const mons = document.querySelector('.title-mons');
  const picks = [[3, 6, 62, 26], [6, 70, 60, 24], [9, 38, 70, 24], [39, 12, 18, 18], [51, 70, 10, 22], [52, 8, 8, 20], [17, 78, 36, 12], [46, 4, 40, 13]];
  mons.innerHTML = picks.map(([sp, l, t, w], i) => `<img src="${monsterURL(sp)}" style="left:${l}%;top:${t}%;width:${w}vmin;animation-delay:${-i * 0.6}s;${l > 50 ? 'transform:scaleX(-1)' : ''}">`).join('');
  const btns = document.querySelector('.title-btns');
  const can = hasSave() && load();
  btns.innerHTML = (can ? `<button class="primary" data-a="cont">继续冒险<div style="font-size:12px;font-weight:600;opacity:.85">${S.state.name} · 徽章 ${S.state.badges.length} · 图鉴 ${Object.keys(S.state.caught).length}</div></button>` : '') +
    `<button class="${can ? '' : 'primary'}" data-a="new">新的冒险</button>`;
  btns.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    Sound.unlock();
    if (b.dataset.a === 'cont') { document.body.classList.remove('on-title'); startGame(false); }
    if (b.dataset.a === 'new') {
      if (can) { const a = await UI.ask('开始新的冒险会覆盖现有存档，确定吗？', ['确定', '取消']); if (a !== 0) return; }
      document.body.classList.remove('on-title');
      startGame(true);
    }
  };
}

async function startGame(fresh) {
  if (fresh) {
    document.body.classList.add('on-title');
    document.querySelector('.title-btns').innerHTML = '';
    const r = await namePrompt();
    S.state = newState(r.name, r.gender);
    document.body.classList.remove('on-title');
    world.load('home', 4, 4, 0);
    await UI.fade(false, 10);
    await UI.say('这里是银月地区——\n\n一个人类与「幻兽」共同生活的地方。');
    await UI.say('传说中，当幻兽沐浴在神秘的星辉能量下，就会变得巨大无比，这被称为「星辉化」。');
    await UI.say(`${S.state.name}，今天是你踏上旅程的日子。\n\n先和妈妈说说话吧！（靠近后按 A 键对话）`);
    save();
  } else {
    world.load(S.state.map, S.state.x, S.state.y, S.state.dir);
    UI.banner(world.map.name);
  }
}

async function namePrompt() {
  const p = UI.nameInput();
  await new Promise(r => setTimeout(r, 30));
  const pv = (id, look) => { const c = document.getElementById(id); if (!c) return; const g = c.getContext('2d'); g.drawImage(charSprite(look, 0, 0), 0, 0, 64, 96); };
  pv('pv-boy', LOOKS.boy); pv('pv-girl', LOOKS.girl);
  return p;
}

let last = performance.now();
function loop() {
  const now = performance.now();
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const inBattle = !!document.getElementById('battle');
  document.body.classList.toggle('in-battle', inBattle);
  document.body.classList.toggle('ui-open', !!document.querySelector('#overlay .screen, #overlay .mainmenu, #overlay .starter-screen, #overlay .evo-screen, #overlay .modal'));
  if (S.state && world.map && !document.body.classList.contains('on-title')) {
    if (!inBattle) { world.update(dt, now); world.render(now); }
  } else Input.clear();
  requestAnimationFrame(loop);
}

boot();
