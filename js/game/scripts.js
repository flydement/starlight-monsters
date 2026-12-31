// 剧情与事件脚本
import { GYMS, BADGES, RIVAL_PICK, LOOKS } from '../data/maps.js';
import { SPECIES } from '../data/species.js';
import { ITEMS } from '../data/items.js';
import { createMon, monName, healMon } from './monster.js';
import { S, addMon, save } from './state.js';
import { UI } from '../ui/ui.js';
import { Sound } from '../ui/sound.js';

const rivalStarter = () => RIVAL_PICK[S.state.flags.starter] || 4;

export const SCRIPTS = {
  async needStarter(G) {
    await G.say('等一下！外面的草丛里有野生幻兽，没有幻兽陪伴可太危险了！', '研究助手');
    await G.say('星野博士在镇子南边的研究所等你，快去吧！', '研究助手');
    await G.walkPlayer(0, 1);
  },

  async mom(G) {
    const st = G.state, f = st.flags;
    if (!f.starter) {
      await G.say(`早上好，${st.name}！今天可是个特别的日子哦。`, '妈妈');
      await G.say('星野博士说有礼物要送给你和阿杰，研究所就在镇子南边，快去看看吧！', '妈妈');
      return;
    }
    if (!f.momGift) {
      f.momGift = 1;
      await G.say(`哎呀，这就是你的第一只幻兽吗？真可爱！`, '妈妈');
      await G.say('出门在外要照顾好自己和幻兽。这些伤药你带着吧！', '妈妈');
      await G.give('potion', 5);
    }
    await G.say('累了吧？好好休息一下。', '妈妈');
    G.heal(); G.setHeal();
    await G.say('你的幻兽们都恢复了精神！');
  },

  async labRival(G) {
    await G.say(`哟，${G.state.name}！你可算来了，博士一直在等你呢。`, '阿杰');
    await G.say('我早就决定好了，我要成为超越冠军凯恩的训练家！', '阿杰');
  },

  async prof(G, npc) {
    const st = G.state, f = st.flags;
    if (!f.starter) {
      await G.say(`啊，${st.name}，你来了！我是研究幻兽的星野博士。`, '星野博士');
      await G.say('幻兽是与我们共同生活在银月地区的神奇生物。\n\n有的生活在草原，有的栖息在火山，还有的翱翔在天际。', '星野博士');
      await G.say('今天，我要送给你们两人各一只幻兽作为冒险的伙伴！\n\n桌子上的这三只，你先选吧。', '星野博士');
      const sp = await UI.chooseStarter();
      const mon = createMon(sp, 5, { shiny: false });
      addMon(mon);
      f.starter = sp;
      Sound.play('item');
      await G.say(`${st.name} 获得了 ${SPECIES[sp].name}！`);
      const rs = rivalStarter();
      await G.say(`那我就选 ${SPECIES[rs].name}！嘿嘿，它的属性正好克制你的幻兽哦！`, '阿杰');
      await G.say(`${st.name}，既然我们都有了幻兽，就来对战一场吧！`, '阿杰');
      const rival = G.world.npcs.find(n => n.def.id === 'labrival');
      const res = await G.battleTrainer(rival, { name: '宿敌 阿杰', team: [[rs, 4]], rival: true, noWhiteout: true, lose: '可恶！下次一定赢你！' });
      if (res !== 'win') await G.say('哈哈，我赢了！不过你的幻兽也很有潜力嘛。', '阿杰');
      G.heal();
      await G.say('精彩的对战！你们的幻兽已经开始信任你们了。我帮它们恢复一下体力。', '星野博士');
      await G.say('还有这个——「星辉手环」。\n\n在道馆、能量光柱和冠军之塔的星辉能量场中，它能让幻兽「星辉化」，变得巨大无比！\n\n每场战斗只能使用一次，持续3回合。', '星野博士');
      f.band = 1; Sound.play('badge');
      await G.say(`${st.name} 获得了 星辉手环！`);
      await G.say('这些幻兽球也给你。把野生幻兽削弱后丢出，就能捕捉它们！\n\n收集各种幻兽，完成图鉴吧！', '星野博士');
      await G.give('ball', 10);
      await G.say('你的旅程从北边的1号道路开始。先去微风镇挑战道馆吧！', '星野博士');
      await G.say(`我先走一步啦！${st.name}，冠军之塔见！`, '阿杰');
      G.reload();
      save();
      return;
    }
    if (f.champion && !f.masterball) {
      f.masterball = 1;
      await G.say(`${st.name}，恭喜你成为银月地区的新冠军！`, '星野博士');
      await G.say('这是我研究多年的成果——大师球。它能百分之百捕捉野生幻兽。\n\n听说东边的银月遗迹里沉睡着传说中的幻兽……也许它会用得上。', '星野博士');
      await G.give('masterball', 1);
      return;
    }
    const b = st.badges.length;
    const caught = Object.keys(st.caught).length;
    await G.say(`你已经捕获了 ${caught} 种幻兽了！图鉴一共有 ${Object.keys(SPECIES).length} 种，继续加油！`, '星野博士');
    const hint = [
      '北边的微风镇有一座草属性道馆，馆主绿野正等着你。',
      '旷野区北边就是潮汐市，那里的馆主海澜使用水属性幻兽。',
      '从潮汐市往西走2号道路，就能到达熔岩市。',
      '熔岩市北边的霜岭山道通往龙脊城，那是最后一座道馆。',
      '集齐四枚徽章后，去龙脊城的冠军之塔挑战冠军吧！',
    ][Math.min(b, 4)];
    await G.say(hint, '星野博士');
  },

  async rival2(G) {
    const st = G.state;
    const npc = G.world.npcs.find(n => n.def.id === 'wild_rival');
    if (npc) npc.dir = 2;
    await G.say(`${st.name}！我等你好久了。旷野区的幻兽可真强啊！`, '阿杰');
    await G.say('不过我也变强了，来测试一下我们的成果吧！', '阿杰');
    const rs = rivalStarter();
    const res = await G.battleTrainer(npc, { name: '宿敌 阿杰', team: [[10, 15], [18, 15], [rs + 1, 17]], rival: true, lose: '又输了……你到底是怎么变得这么强的？' });
    if (res === 'win') {
      st.flags.rival2 = 1;
      await G.say('潮汐市就在北边，我要去抓更多幻兽了！下次见！', '阿杰');
      G.reload();
    }
  },

  async rival3(G, npc) {
    const st = G.state;
    if (st.defeated[npc.def.id]) { await G.say('去吧，冠军就在上面。……一定要赢啊！', '阿杰'); return; }
    await G.say(`${st.name}……我就知道你会来到这里。`, '阿杰');
    await G.say('从晨曦镇出发的那天起，我一直把你当作最大的对手。\n\n在你挑战冠军之前，让我用全力和你决一胜负！', '阿杰');
    const rs = rivalStarter();
    const res = await G.battleTrainer(npc, { name: '宿敌 阿杰', team: [[12, 42], [19, 42], [24, 42], [rs + 2, 45]], rival: true, rival3: true, lose: '……哈哈，我彻底输了。你是真正的强者！' });
    if (res === 'win') {
      await G.say('去吧，冠军凯恩就在塔顶。替我打败他！', '阿杰');
    }
  },

  async champion(G, npc) {
    const st = G.state;
    if (st.flags.champion) { await G.say(`冠军${st.name}，银月地区就交给你了。有空再来切磋吧！`, '凯恩'); return; }
    await G.say('欢迎来到冠军之塔的顶端。我是银月地区的冠军，凯恩。', '冠军 凯恩');
    await G.say(`我看过你一路走来的对战，${st.name}。你和幻兽之间的羁绊，闪耀如星辰。\n\n来吧，让我们展开一场最精彩的冠军之战！`, '冠军 凯恩');
    const res = await G.battleTrainer(npc, { name: '冠军 凯恩', team: [[12, 44], [34, 44], [54, 45], [26, 44], [24, 45], [39, 47]], champion: true, lose: '……太精彩了。新的冠军诞生了！' });
    if (res !== 'win') return;
    st.flags.champion = 1;
    Sound.play('badge');
    await G.say(`恭喜你，${st.name}！从今天起，你就是银月地区的冠军！`, '冠军 凯恩');
    await G.say('—— 荣誉殿堂 ——\n\n' + st.party.map(m => `${monName(m)}  Lv.${m.lvl}`).join('\n'));
    st.party.forEach(healMon);
    await G.say('（你的幻兽们已经恢复了体力）');
    await G.say('对了，龙脊城东边的银月遗迹，封印似乎因为你的星辉而解开了。\n\n传说中的幻兽……或许正在等待着你。', '冠军 凯恩');
    await G.say('★ 恭喜通关！★\n\n后续内容：银月遗迹的传说幻兽、完成图鉴、每日能量光柱挑战。回晨曦镇找星野博士还有惊喜哦！');
    save();
  },

  async leader(G, npc, idx) {
    const st = G.state, gym = GYMS[idx];
    if (st.badges.includes(idx)) {
      await G.say(['继续前进吧，你的道路还很长。', '大海会一直为你加油的！', '你的心中燃烧着火焰，去点燃更多的战斗吧！', '冠军之塔就在城北。去吧，星辉的训练家。'][idx], gym.leader);
      return;
    }
    const res = await G.battleTrainer(npc, { name: gym.leader, team: gym.team, leader: true, intro: gym.intro, lose: gym.lose });
    if (res !== 'win') return;
    st.badges.push(idx);
    Sound.play('badge');
    await G.say(`${st.name} 获得了 ${BADGES[idx].name}！`);
    for (const [id, n] of gym.reward) await G.give(id, n);
    const after = [
      '有了新芽徽章，你就可以进入东边的旷野区了。商店也会上架新的商品哦。',
      '有了浪花徽章，就可以通过西边的2号道路前往熔岩市了。',
      '有了炽焰徽章，熔岩市北边的霜岭山道就为你敞开了。',
      '四枚徽章集齐了！冠军之塔正在等待你的挑战。',
    ][idx];
    await G.say(after, gym.leader);
    save();
  },

  async nurse(G, npc) {
    const a = await G.ask('欢迎来到幻兽中心！要让你的幻兽休息一下吗？', ['好的', '不用了'], npc?.def.name);
    if (a !== 0) { await G.say('期待你再次光临！', npc?.def.name); return; }
    await G.say('好的，请把幻兽交给我。', npc?.def.name);
    G.heal(); G.setHeal();
    await G.wait(600);
    await G.say('让你久等了！你的幻兽都恢复了精神。期待你再次光临！', npc?.def.name);
  },

  async shop(G, npc) { await G.say('欢迎光临！需要点什么吗？', npc?.def.name || '店员'); await UI.shop(); },
  async pc(G) { await G.say(`${G.state.name} 打开了幻兽寄放系统。`); await UI.pc(); },

  async giftCandy(G, npc) {
    const f = G.state.flags, k = 'gift_' + npc.def.id;
    if (f[k]) { await G.say('好好培养你的幻兽哦。', npc.def.name); return; }
    for (const l of npc.def.talk) await G.say(l, npc.def.name);
    f[k] = 1; await G.give('candyS', 3);
  },
  async giftItem(G, npc, arg) {
    const f = G.state.flags, k = 'gift_' + npc.def.id;
    if (f[k]) { await G.say(npc.def.talk[0], npc.def.name); return; }
    for (const l of npc.def.talk) await G.say(l, npc.def.name);
    f[k] = 1; await G.give(arg[0], arg[1]);
  },

  async ruinsGuard(G) {
    if (G.state.flags.champion) await G.say('东边银月遗迹的封印已经解开了……\n\n去吧，传说正在等待你。', '神秘老人');
    else await G.say('东边是银月遗迹，被古老的力量封印着。\n\n只有成为冠军的人，才能打开那扇门。', '神秘老人');
  },

  async legend(G, npc, sp) {
    const st = G.state;
    await G.say(`${SPECIES[sp].name} 静静地注视着你……`);
    const a = await G.ask('要靠近它吗？', ['靠近', '离开']);
    if (a !== 0) return;
    Sound.cry(sp);
    await G.say('吼——！！');
    const mon = createMon(sp, 50, { shiny: Math.random() < 1 / 100 });
    const res = await G.battle({ kind: 'legend', enemies: [mon], canStarburst: true, bg: 'ruins' });
    if (res === 'caught') { st.flags['legend' + sp] = 1; G.reload(); }
    else if (res === 'win') await G.say(`${SPECIES[sp].name} 化作光芒消失了……但它似乎还会再次出现。`);
  },

  async den(G, _, den) {
    const st = G.state;
    if (st.dens[den.id] === G.today()) { await G.say('能量光柱已经消散了。明天再来看看吧。'); return; }
    await G.say('能量光柱中传来强大的气息……');
    if (!st.party.some(m => m.hp > 0)) { await G.say('你的幻兽都没有力气了，先去恢复一下吧。'); return; }
    const a = await G.ask('要挑战星辉化的幻兽吗？', ['挑战！', '算了']);
    if (a !== 0) return;
    const b = Math.min(st.badges.length, 4);
    const lvl = [14, 22, 30, 38, 46][b] + (st.flags.champion ? 8 : 0) + Math.floor(Math.random() * 3);
    const sp = den.table[Math.floor(Math.random() * den.table.length)];
    const mon = createMon(sp, lvl, { shiny: Math.random() < 1 / 60 });
    const res = await G.battle({ kind: 'raid', enemies: [mon], canStarburst: true });
    if (res === 'caught' || res === 'win') {
      st.dens[den.id] = G.today();
      await G.say('能量光柱消散了，地上留下了一些东西！');
      const big = b >= 3;
      await G.give(big ? 'candyM' : 'candyS', big ? 2 : 3);
      if (Math.random() < 0.5) await G.give('wishshard', 1);
      if (b >= 4 && Math.random() < 0.4) await G.give('candyL', 1);
      if (Math.random() < 0.3) await G.give('rarecandy', 1);
      save();
    } else if (res === 'raidfail') {
      await G.say('能量太强了……再锻炼一下幻兽，重新挑战吧！');
    }
  },
};
