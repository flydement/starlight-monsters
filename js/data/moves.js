// 招式表：[名称, 属性, 分类(p物理/s特殊/t变化), 威力, 命中(0=必中), PP, 效果, 说明]
// 效果字段：st 异常状态 / ch 概率 / stat 能力变化 / self 作用于自己 / heal 回复 / drain 吸血 / recoil 反伤 / crit 高暴击 / prio 先制 / hex 对异常加倍
const M = {
  // 一般
  tackle:      ['冲撞', 'normal', 'p', 40, 100, 35, null, '用整个身体撞向对手。'],
  scratch:     ['抓挠', 'normal', 'p', 40, 100, 35, null, '用锋利的爪子抓对手。'],
  quickstrike: ['疾影突袭', 'normal', 'p', 40, 100, 30, { prio: 1 }, '以迅雷不及掩耳之势攻击，必定先制。'],
  growl:       ['撒娇吼', 'normal', 't', 0, 100, 40, { stat: { atk: -1 } }, '可爱地吼叫，降低对手攻击。'],
  tailwhip:    ['摇摆尾巴', 'normal', 't', 0, 100, 30, { stat: { def: -1 } }, '摇动尾巴让对手大意，降低对手防御。'],
  headbutt:    ['头锤', 'normal', 'p', 70, 100, 15, null, '伸出头部猛烈撞击。'],
  bodyslam:    ['重身压制', 'normal', 'p', 85, 100, 15, { st: 'par', ch: 30 }, '用全身压住对手，有时会使其麻痹。'],
  hyperbeam:   ['终极光炮', 'normal', 's', 130, 90, 5, null, '发射毁灭性的光束。'],
  recover:     ['自我修复', 'normal', 't', 0, 0, 10, { heal: 0.5, self: true }, '回复最大HP的一半。'],
  swift:       ['星星飞镖', 'normal', 's', 60, 0, 20, null, '发射星形光芒，攻击必定命中。'],
  slash:       ['劈斩', 'normal', 'p', 70, 100, 20, { crit: 1 }, '用利爪劈砍，容易击中要害。'],
  warcry:      ['战意高扬', 'normal', 't', 0, 0, 20, { stat: { atk: 2 }, self: true }, '激昂斗志，大幅提高攻击。'],
  // 飞行
  peck:        ['啄击', 'flying', 'p', 35, 100, 35, null, '用尖锐的喙啄对手。'],
  gust:        ['起风', 'flying', 's', 40, 100, 35, null, '扇动翅膀掀起狂风。'],
  featherblade:['羽刃', 'flying', 'p', 60, 100, 35, null, '张开锋利如刀的羽翼斩击。'],
  airslash:    ['空气斩', 'flying', 's', 75, 95, 15, null, '用真空之刃劈开空气。'],
  skyburst:    ['苍穹冲击', 'flying', 'p', 120, 100, 15, { recoil: 0.33 }, '自高空俯冲撞击，自己也会受到伤害。'],
  // 火
  ember:       ['火花', 'fire', 's', 40, 100, 25, { st: 'brn', ch: 10 }, '喷出小火焰，有时会造成灼伤。'],
  flamewheel:  ['烈焰旋轮', 'fire', 'p', 60, 100, 25, { st: 'brn', ch: 10 }, '全身裹着火焰滚动冲撞。'],
  flamethrower:['炎流喷射', 'fire', 's', 90, 100, 15, { st: 'brn', ch: 10 }, '喷射烈焰攻击对手。'],
  fireblast:   ['天火爆裂', 'fire', 's', 110, 85, 5, { st: 'brn', ch: 10 }, '大字形火焰燃尽一切。'],
  flarecharge: ['炽焰冲锋', 'fire', 'p', 120, 100, 15, { recoil: 0.33, st: 'brn', ch: 10 }, '燃起火焰猛撞，自己也会受伤。'],
  willowisp:   ['鬼火', 'fire', 't', 0, 85, 15, { st: 'brn', ch: 100 }, '放出幽幽火焰使对手灼伤。'],
  // 水
  watergun:    ['水枪', 'water', 's', 40, 100, 25, null, '向对手喷射水流。'],
  bubblebeam:  ['泡泡光束', 'water', 's', 65, 100, 20, { stat: { spe: -1 }, ch: 10 }, '发射泡泡，有时降低对手速度。'],
  aquajet:     ['水流喷射', 'water', 'p', 40, 100, 20, { prio: 1 }, '以水流推进猛冲，必定先制。'],
  torrentdash: ['激流冲撞', 'water', 'p', 80, 100, 15, null, '以激流之势全力冲撞。'],
  surf:        ['怒涛', 'water', 's', 90, 100, 15, null, '掀起巨浪吞没对手。'],
  hydrocannon: ['海神水炮', 'water', 's', 110, 80, 5, null, '喷出强力的高压水炮。'],
  // 草
  vinewhip:    ['藤鞭', 'grass', 'p', 45, 100, 25, null, '用细长的藤蔓抽打对手。'],
  absorb:      ['汲取', 'grass', 's', 40, 100, 25, { drain: 0.5 }, '吸取对手养分，回复伤害一半的HP。'],
  razorleaf:   ['叶刃风暴', 'grass', 'p', 55, 95, 25, { crit: 1 }, '飞出锋利叶片，容易击中要害。'],
  lifedrain:   ['生命汲取', 'grass', 's', 75, 100, 10, { drain: 0.5 }, '大量吸取对手的生命力。'],
  forestorb:   ['森灵光球', 'grass', 's', 90, 100, 10, { stat: { spd: -1 }, ch: 10 }, '凝聚森林之力发射光球。'],
  leafblade:   ['叶刃', 'grass', 'p', 90, 100, 15, { crit: 1 }, '挥舞叶片如刀斩击。'],
  sleeppowder: ['催眠粉', 'grass', 't', 0, 75, 15, { st: 'slp', ch: 100 }, '撒出催眠粉让对手睡着。'],
  // 电
  thundershock:['电击', 'electric', 's', 40, 100, 30, { st: 'par', ch: 10 }, '放出电流，有时使对手麻痹。'],
  spark:       ['电火花', 'electric', 'p', 65, 100, 20, { st: 'par', ch: 30 }, '带电冲撞对手。'],
  thunderstrike:['万钧雷击', 'electric', 's', 90, 100, 15, { st: 'par', ch: 10 }, '降下强烈电击。'],
  thunderwave: ['电磁波', 'electric', 't', 0, 90, 20, { st: 'par', ch: 100 }, '放出弱电流使对手麻痹。'],
  voltcharge:  ['狂雷冲锋', 'electric', 'p', 90, 100, 15, { recoil: 0.25 }, '缠绕雷电冲撞，自己也会受伤。'],
  // 冰
  powdersnow:  ['细雪', 'ice', 's', 40, 100, 25, { st: 'frz', ch: 10 }, '吹出冰冷细雪。'],
  frostfang:   ['霜牙', 'ice', 'p', 65, 95, 15, { st: 'frz', ch: 10 }, '用冰冻之牙咬住对手。'],
  frostbeam:   ['极寒光束', 'ice', 's', 90, 100, 10, { st: 'frz', ch: 10 }, '发射冰冻光束。'],
  blizzard:    ['暴风雪', 'ice', 's', 110, 70, 5, { st: 'frz', ch: 10 }, '刮起猛烈暴风雪。'],
  // 格斗
  karatechop:  ['空手劈', 'fighting', 'p', 50, 100, 25, { crit: 1 }, '用手刀劈砍，容易击中要害。'],
  sweepkick:   ['扫腿', 'fighting', 'p', 60, 100, 20, null, '低空横扫对手的腿。'],
  brickbreak:  ['劈瓦', 'fighting', 'p', 75, 100, 15, null, '用力劈下手刀。'],
  limitbreak:  ['极限搏击', 'fighting', 'p', 120, 100, 5, { stat: { def: -1, spd: -1 }, self: true, after: true }, '不顾防守全力搏击，会降低自己的防御和特防。'],
  bulkup:      ['锻炼', 'fighting', 't', 0, 0, 20, { stat: { atk: 1, def: 1 }, self: true }, '锻炼肌肉，提高攻击和防御。'],
  // 毒
  poisonsting: ['毒针', 'poison', 'p', 20, 100, 35, { st: 'psn', ch: 30 }, '用毒针刺对手，有时使其中毒。'],
  acid:        ['溶解液', 'poison', 's', 40, 100, 30, { stat: { spd: -1 }, ch: 10 }, '泼洒强酸。'],
  sludgebomb:  ['毒泥炸弹', 'poison', 's', 90, 100, 10, { st: 'psn', ch: 30 }, '投掷毒泥，有时使对手中毒。'],
  poisonjab:   ['毒刺突', 'poison', 'p', 80, 100, 20, { st: 'psn', ch: 30 }, '用带毒的尖刺突刺。'],
  toxic:       ['剧毒', 'poison', 't', 0, 90, 10, { st: 'psn', ch: 100 }, '让对手中毒。'],
  // 地面
  mudshot:     ['泥巴射击', 'ground', 's', 55, 95, 15, { stat: { spe: -1 }, ch: 100 }, '发射泥浆，降低对手速度。'],
  drill:       ['地钻', 'ground', 'p', 80, 100, 10, null, '钻入地下再从下方攻击。'],
  earthquake:  ['大地震动', 'ground', 'p', 100, 100, 10, null, '引发强烈地震。'],
  earthpower:  ['大地之力', 'ground', 's', 90, 100, 10, { stat: { spd: -1 }, ch: 10 }, '从地底喷发力量。'],
  // 超能
  confusion:   ['念力', 'psychic', 's', 50, 100, 25, null, '用微弱念力攻击。'],
  psybeam:     ['幻光束', 'psychic', 's', 65, 100, 20, null, '发射神奇的光线。'],
  psyshock:    ['超感冲击', 'psychic', 's', 90, 100, 10, { stat: { spd: -1 }, ch: 10 }, '以强大念力冲击对手。'],
  zenheadbutt: ['意念头锤', 'psychic', 'p', 80, 90, 15, null, '将意念集中于头部撞击。'],
  calmmind:    ['冥想', 'psychic', 't', 0, 0, 20, { stat: { spa: 1, spd: 1 }, self: true }, '静心冥想，提高特攻和特防。'],
  // 虫
  bugbite:     ['虫咬', 'bug', 'p', 60, 100, 20, null, '用口器咬住对手。'],
  stringshot:  ['吐丝', 'bug', 't', 0, 95, 40, { stat: { spe: -2 } }, '吐丝缠绕，大幅降低对手速度。'],
  bugbuzz:     ['虫鸣', 'bug', 's', 90, 100, 10, { stat: { spd: -1 }, ch: 10 }, '振翅发出音波攻击。'],
  xscissor:    ['十字剪', 'bug', 'p', 80, 100, 15, null, '交叉双臂如剪刀斩击。'],
  // 岩石
  rockthrow:   ['落石', 'rock', 'p', 50, 90, 15, null, '投掷石块攻击对手。'],
  rockslide:   ['岩崩', 'rock', 'p', 75, 90, 10, null, '让巨石崩落砸向对手。'],
  stoneedge:   ['尖岩突击', 'rock', 'p', 100, 80, 5, { crit: 1 }, '用尖锐岩石刺击，容易击中要害。'],
  gemlight:    ['宝石光芒', 'rock', 's', 80, 100, 20, null, '发射宝石般闪耀的光芒。'],
  // 幽灵
  lick:        ['舌舔', 'ghost', 'p', 30, 100, 30, { st: 'par', ch: 30 }, '用长舌舔对手，有时使其麻痹。'],
  shadowball:  ['暗影球', 'ghost', 's', 80, 100, 15, { stat: { spd: -1 }, ch: 20 }, '投掷黑影团块。'],
  shadowclaw:  ['暗影爪', 'ghost', 'p', 70, 100, 15, { crit: 1 }, '以影子之爪撕裂对手。'],
  curse:       ['祸祟', 'ghost', 's', 65, 100, 10, { hex: true }, '对异常状态的对手威力加倍。'],
  // 龙
  dragonbreath:['龙息', 'dragon', 's', 60, 100, 20, { st: 'par', ch: 30 }, '喷出灼热龙息。'],
  dragonclaw:  ['龙爪', 'dragon', 'p', 80, 100, 15, null, '用锐利龙爪撕裂对手。'],
  dragonpulse: ['龙之波动', 'dragon', 's', 85, 100, 10, null, '从口中发出冲击波。'],
  dragonrage:  ['龙怒', 'dragon', 'p', 120, 100, 10, null, '释放龙族的愤怒猛攻。'],
  dragondance: ['龙之舞', 'dragon', 't', 0, 0, 20, { stat: { atk: 1, spe: 1 }, self: true }, '跳起神秘之舞，提高攻击和速度。'],
  // 恶
  bite:        ['咬住', 'dark', 'p', 60, 100, 25, null, '用尖牙狠狠咬住。'],
  crunch:      ['咬碎', 'dark', 'p', 80, 100, 15, { stat: { def: -1 }, ch: 20 }, '用利牙咬碎对手。'],
  darkpulse:   ['恶之波动', 'dark', 's', 80, 100, 15, null, '放出充满恶意的波动。'],
  nastyplot:   ['诡计', 'dark', 't', 0, 0, 20, { stat: { spa: 2 }, self: true }, '谋划坏事，大幅提高特攻。'],
  // 钢
  metalclaw:   ['金属爪', 'steel', 'p', 50, 95, 35, { stat: { atk: 1 }, self: true, ch: 10, after: true }, '用钢铁之爪抓击。'],
  ironhead:    ['铁头', 'steel', 'p', 80, 100, 15, null, '用钢铁般的头部撞击。'],
  steelcannon: ['钢之光炮', 'steel', 's', 80, 100, 10, { stat: { spd: -1 }, ch: 10 }, '集中金属光芒发射。'],
  irondefense: ['铁壁', 'steel', 't', 0, 0, 15, { stat: { def: 2 }, self: true }, '让身体如钢铁般坚硬，大幅提高防御。'],
  // 妖精
  fairywind:   ['妖精之风', 'fairy', 's', 40, 100, 30, null, '刮起妖精之风。'],
  drainkiss:   ['吸取之吻', 'fairy', 's', 50, 100, 10, { drain: 0.75 }, '以吻吸取HP。'],
  moonlight:   ['月华', 'fairy', 's', 95, 100, 15, { stat: { spa: -1 }, ch: 30 }, '借助月亮之力攻击。'],
  playrough:   ['嬉闹', 'fairy', 'p', 90, 90, 10, { stat: { atk: -1 }, ch: 10 }, '与对手打闹般攻击。'],
  charm:       ['撒娇', 'fairy', 't', 0, 100, 20, { stat: { atk: -2 } }, '可爱地撒娇，大幅降低对手攻击。'],
  // 传说专属
  sunblade:    ['曜日圣剑', 'fire', 'p', 130, 100, 5, { crit: 1 }, '以太阳般炽热的圣剑斩击。'],
  moonfang:    ['银月獠牙', 'psychic', 'p', 120, 100, 5, { stat: { def: -1 }, ch: 30 }, '凝聚月光之力的獠牙。'],
  struggle:    ['挣扎', 'normal', 'p', 50, 0, 1, { recoil: 0.25 }, '没有PP时的拼命攻击。'],
};

export const MOVES = {};
for (const [id, a] of Object.entries(M)) {
  MOVES[id] = { id, name: a[0], type: a[1], cat: a[2], power: a[3], acc: a[4], pp: a[5], fx: a[6] || {}, desc: a[7] };
}
