// 道具表
// cat: heal 回复 / ball 球 / other 其他
export const ITEMS = {
  potion:      { name: '伤药',       cat: 'heal', price: 200,  heal: 20,  desc: '回复20点HP。', icon: 'potion', color: '#b56bff' },
  superpotion: { name: '好伤药',     cat: 'heal', price: 600,  heal: 60,  desc: '回复60点HP。', icon: 'potion', color: '#ff6b9a', badge: 1 },
  hyperpotion: { name: '厉害伤药',   cat: 'heal', price: 1200, heal: 120, desc: '回复120点HP。', icon: 'potion', color: '#ff9a3d', badge: 3 },
  fullrestore: { name: '全满药',     cat: 'heal', price: 3000, heal: 9999, cure: true, desc: 'HP全满并治愈所有异常状态。', icon: 'potion', color: '#3dd6a0', badge: 4 },
  fullheal:    { name: '万能药',     cat: 'heal', price: 400,  cure: true, desc: '治愈所有异常状态。', icon: 'potion', color: '#ffd23f' },
  revive:      { name: '活力碎片',   cat: 'heal', price: 1500, revive: 0.5, desc: '让濒死的幻兽恢复一半HP。', icon: 'shard', color: '#ffd23f', badge: 2 },
  ether:       { name: 'PP单项饮料', cat: 'heal', price: 1000, pp: 10, desc: '所有招式回复10点PP。', icon: 'potion', color: '#5ac8ff', badge: 2 },
  ball:        { name: '幻兽球',     cat: 'ball', price: 200,  rate: 1,   desc: '用于捕捉野生幻兽的球。', icon: 'ball', color: '#ff4f4f' },
  greatball:   { name: '超级球',     cat: 'ball', price: 600,  rate: 1.5, desc: '比幻兽球更容易捕捉。', icon: 'ball', color: '#3d8bff', badge: 1 },
  quickball:   { name: '先机球',     cat: 'ball', price: 1000, rate: 1, quick: 5, desc: '在战斗第一回合使用时非常容易捕捉。', icon: 'ball', color: '#ffd23f', badge: 2 },
  ultraball:   { name: '高级球',     cat: 'ball', price: 1200, rate: 2,   desc: '性能非常好的球。', icon: 'ball', color: '#2a2a2a', badge: 3 },
  masterball:  { name: '大师球',     cat: 'ball', price: 0,    rate: 255, desc: '必定能捕捉到野生幻兽的究极之球。', icon: 'ball', color: '#a040ff' },
  candyS:      { name: '经验糖果S',  cat: 'other', price: 0, exp: 800,   desc: '给予幻兽800点经验值。', icon: 'candy', color: '#7fd3ff' },
  candyM:      { name: '经验糖果M',  cat: 'other', price: 0, exp: 3000,  desc: '给予幻兽3000点经验值。', icon: 'candy', color: '#7fff9a' },
  candyL:      { name: '经验糖果L',  cat: 'other', price: 0, exp: 10000, desc: '给予幻兽10000点经验值。', icon: 'candy', color: '#ffcf3a' },
  rarecandy:   { name: '神奇糖果',   cat: 'other', price: 0, level: 1,    desc: '让幻兽提升1级。', icon: 'candy', color: '#ff7ac8' },
  repel:       { name: '驱兽喷雾',   cat: 'other', price: 350, repel: 150, desc: '150步内草丛中不会遇到野生幻兽。', icon: 'spray', color: '#9a8cff' },
  wishshard:   { name: '许愿星碎片', cat: 'other', price: 0, sell: 3000, desc: '从能量光柱中获得的碎片，可以卖出高价。', icon: 'shard', color: '#ff6bd5' },
};

export const SHOP_LIST = ['potion', 'superpotion', 'hyperpotion', 'fullrestore', 'fullheal', 'revive', 'ether', 'ball', 'greatball', 'quickball', 'ultraball', 'repel'];
