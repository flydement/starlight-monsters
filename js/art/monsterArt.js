// 幻兽矢量立绘生成器：根据图鉴中的形象参数生成精致的 SVG 图像
import { SPECIES } from '../data/species.js';
import { lt, dk, mix, hueShift } from './color.js';

const urlCache = new Map();
const imgCache = new Map();

export function monsterURL(sp, shiny = false) {
  const k = sp + (shiny ? 's' : '');
  if (!urlCache.has(k)) urlCache.set(k, 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(monsterSVG(sp, shiny)));
  return urlCache.get(k);
}
export function monsterImage(sp, shiny = false) {
  const k = sp + (shiny ? 's' : '');
  if (!imgCache.has(k)) { const im = new Image(); im.src = monsterURL(sp, shiny); imgCache.set(k, im); }
  return imgCache.get(k);
}
export function preloadAll() {
  return Promise.all(Object.keys(SPECIES).map(id => new Promise(r => {
    const im = monsterImage(Number(id)); if (im.complete) r(); else { im.onload = r; im.onerror = r; }
  })));
}

const f = n => Math.round(n * 10) / 10;

export function monsterSVG(sp, shiny = false) {
  const S = SPECIES[sp];
  const a = S.art;
  let [c1, c2, c3] = a.c;
  if (shiny) { c1 = hueShift(c1, 150); c3 = hueShift(c3, -110); c2 = mix(c2, c1, 0.08); }
  const OL = dk(c1, 0.58);
  const X = new Set(a.x || []);
  const st = `stroke="${OL}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
  const at = ex => (/(^|\s)stroke=/.test(ex) ? `stroke-width="3" stroke-linejoin="round" stroke-linecap="round" ${ex}` : `${st} ${ex}`);
  const E = (cx, cy, rx, ry, fill, ex = '') => `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx)}" ry="${f(ry)}" fill="${fill}" ${at(ex)}/>`;
  const C = (cx, cy, r, fill, ex = '') => `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="${fill}" ${at(ex)}/>`;
  const P = (d, fill, ex = '') => `<path d="${d}" fill="${fill}" ${at(ex)}/>`;
  const NS = 'stroke="none"';
  const gloss = (cx, cy, rx, ry, rot = -25, op = 0.38) => `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(rx)}" ry="${f(ry)}" fill="#fff" opacity="${op}" transform="rotate(${rot} ${f(cx)} ${f(cy)})"/>`;
  const inner = mix(c2, '#ff9fb2', 0.4);
  const iris = mix(c3, '#3a4aff', 0.45);

  const Lr = { back: [], tail: [], body: [], front: [], ears: [], head: [], face: [], top: [] };
  const ctx = { c1, c2, c3, OL, E, C, P, NS, gloss, X, st };
  const A = TEMPLATES[a.b](ctx, Lr);
  const H = A.head;
  const top = A.top || { x: H.x, y: H.y - H.r };

  // ---------- 耳朵 ----------
  if (a.ears && a.ears !== 'none' && !A.noEars) {
    const angs = A.side ? [-28, 18] : [-36, 36];
    angs.forEach(ang => {
      const rad = ang * Math.PI / 180;
      const ex = H.x + Math.sin(rad) * H.r * 0.8, ey = H.y - Math.cos(rad) * H.r * 0.8;
      const k = H.r / 40;
      const tr = `transform="translate(${f(ex)} ${f(ey)}) rotate(${ang * 0.9}) scale(${f(k)})"`;
      let s = '';
      if (a.ears === 'fox') s = P('M-14,6 Q-10,-30 2,-46 Q14,-26 16,6 Z', 'url(#gB)') + P('M-7,2 Q-4,-22 2,-33 Q9,-18 9,2 Z', inner, NS);
      else if (a.ears === 'cat') s = P('M-15,8 L-5,-28 Q1,-33 7,-27 L16,8 Z', 'url(#gB)') + P('M-8,4 L-2,-18 L5,-18 L9,4 Z', inner, NS);
      else if (a.ears === 'round') s = C(0, -8, 15, 'url(#gB)') + `<circle cx="0" cy="-8" r="8" fill="${inner}"/>`;
      else if (a.ears === 'long') s = E(0, -30, 10, 32, 'url(#gB)') + `<ellipse cx="0" cy="-28" rx="5" ry="23" fill="${inner}"/>`;
      Lr.ears.push(`<g ${tr}>${s}</g>`);
    });
  }

  // ---------- 尾巴 ----------
  if (a.tail && a.tail !== 'none' && A.tail) {
    const T = A.tail;
    const tr = `transform="translate(${T.x} ${T.y}) scale(${T.s || 1})"`;
    const flame = (x, y, s = 1, rot = 0) => `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">` +
      P('M0,20 Q-18,6 -9,-12 Q-4,-22 2,-38 Q9,-20 16,-10 Q22,6 0,20Z', 'url(#gF)', `stroke="${dk('#ff5a1f', 0.35)}"`) +
      `<path d="M0,14 Q-9,4 -4,-6 Q0,-12 2,-20 Q6,-10 9,-4 Q12,6 0,14Z" fill="#fff6b0"/></g>`;
    let s = '';
    switch (a.tail) {
      case 'flame':
        s = `<path d="M0,0 Q22,-4 30,-26" fill="none" stroke="${OL}" stroke-width="15" stroke-linecap="round"/><path d="M0,0 Q22,-4 30,-26" fill="none" stroke="${c1}" stroke-width="9" stroke-linecap="round"/>` + flame(31, -40, 1.05);
        break;
      case 'flame3':
        s = [-35, 0, 35].map((r, i) => `<g transform="rotate(${r})"><path d="M0,0 Q20,-6 28,-30" fill="none" stroke="${OL}" stroke-width="13" stroke-linecap="round"/><path d="M0,0 Q20,-6 28,-30" fill="none" stroke="${c1}" stroke-width="8" stroke-linecap="round"/>${flame(29, -42, 0.95)}</g>`).join('');
        break;
      case 'fluffy':
        s = P('M0,4 Q8,-24 30,-54 Q54,-44 48,-14 Q40,12 0,8 Z', 'url(#gB)') + P('M30,-54 Q54,-44 48,-14 Q40,-30 22,-40 Z', lt(c2, 0.3), NS);
        break;
      case 'leaf':
        s = `<path d="M0,0 Q20,-4 26,-24" fill="none" stroke="${OL}" stroke-width="9" stroke-linecap="round"/><path d="M0,0 Q20,-4 26,-24" fill="none" stroke="${c1}" stroke-width="5" stroke-linecap="round"/>` +
          `<g transform="translate(26 -24) rotate(25)">${P('M0,0 Q-16,-16 0,-40 Q16,-16 0,0Z', 'url(#gA)')}<path d="M0,-4 L0,-34" stroke="${dk(c3, 0.3)}" stroke-width="2"/></g>`;
        break;
      case 'bolt':
        s = P('M0,4 L20,-12 L12,-18 L34,-46 L28,-24 L38,-22 L8,8 Z', 'url(#gB)');
        break;
      case 'thin':
        s = `<path d="M0,0 Q26,6 32,-18 Q36,-34 26,-44" fill="none" stroke="${OL}" stroke-width="8" stroke-linecap="round"/><path d="M0,0 Q26,6 32,-18 Q36,-34 26,-44" fill="none" stroke="${c1}" stroke-width="4.5" stroke-linecap="round"/>`;
        break;
      case 'flat':
        s = E(20, 6, 24, 10, `url(#gB)`, 'transform="rotate(-25 20 6)"') + `<path d="M6,4 L34,-6 M8,10 L36,0" stroke="${dk(c1, 0.25)}" stroke-width="2"/>`;
        break;
      case 'feather':
        s = [[-32, '#gB'], [-6, '#gB'], [20, '#gA']].map(([r, g]) => E(18, 0, 22, 7, `url(${g})`, `transform="rotate(${r})"`)).join('');
        break;
      case 'dragon':
        s = P('M-6,-14 Q30,-8 54,-42 Q60,-32 52,-20 Q38,10 -4,12 Z', 'url(#gB)') +
          [[18, -12], [32, -22], [44, -34]].map(([x, y]) => P(`M${x - 5},${y + 2} L${x + 2},${y - 10} L${x + 6},${y + 1}Z`, 'url(#gA)')).join('');
        break;
      case 'fork':
        s = `<path d="M0,0 Q20,0 24,-28 M0,0 Q30,8 38,-14" fill="none" stroke="${OL}" stroke-width="7" stroke-linecap="round"/><path d="M0,0 Q20,0 24,-28 M0,0 Q30,8 38,-14" fill="none" stroke="${c1}" stroke-width="3.5" stroke-linecap="round"/>` + C(24, -30, 6, 'url(#gA)') + C(39, -16, 6, 'url(#gA)');
        break;
    }
    Lr.tail.push(`<g ${tr}>${s}</g>`);
  }

  // ---------- 附加特征 ----------
  const neck = A.neck || { x: H.x, y: H.y + H.r * 0.85, w: H.r * 1.2 };
  const wingPts = A.wings || [];
  const wingShape = (k, color, flip) => `<g transform="scale(${flip ? -k : k} ${k})">` +
    P('M0,0 Q-24,-52 -72,-62 Q-60,-44 -64,-28 Q-50,-32 -46,-14 Q-32,-22 -26,-2 Z', color) +
    `<path d="M-4,-4 Q-30,-40 -66,-56 M-10,-4 Q-38,-26 -60,-30 M-14,-2 Q-32,-14 -44,-16" fill="none" stroke="${dk(c1, 0.35)}" stroke-width="2" opacity=".6"/></g>`;
  const drawWings = (k, color) => {
    if (A.side) { const w = wingPts[0]; Lr.back.push(`<g transform="translate(${w.x} ${w.y}) rotate(20)">${wingShape(k, color, true)}</g>`); }
    else wingPts.forEach((w, i) => Lr.back.push(`<g transform="translate(${w.x} ${w.y})">${wingShape(k, color, i === 1)}</g>`));
  };
  if (X.has('wings')) drawWings(1.05, 'url(#gB)');
  if (X.has('smallwings')) drawWings(0.5, `url(#gA)`);
  if (X.has('batwings')) drawWings(0.95, dk(c1, 0.12));
  if (X.has('butterfly')) {
    const cx = a.b === 'bug' ? A.wings[0].x : (A.body.x), cy = a.b === 'bug' ? A.wings[0].y : neck.y + 14;
    const lobe = (flip) => `<g transform="translate(${cx} ${cy}) scale(${flip ? -1 : 1} 1)">` +
      P('M0,-6 Q-30,-70 -78,-58 Q-92,-20 -50,0 Q-30,6 0,-6Z', 'url(#gA)') +
      P('M0,2 Q-46,10 -54,40 Q-30,60 -8,30 Z', 'url(#gB)') +
      `<circle cx="-50" cy="-34" r="11" fill="${lt(c3, 0.6)}" opacity=".85"/><circle cx="-50" cy="-34" r="5" fill="${c2}"/><circle cx="-30" cy="28" r="6" fill="${lt(c3, 0.5)}" opacity=".9"/></g>`;
    Lr.back.push(lobe(false) + lobe(true));
  }
  if (X.has('cape')) {
    Lr.back.push(P(`M${neck.x - 30},${neck.y - 6} Q${neck.x - 70},${neck.y + 40} ${neck.x - 56},${neck.y + 74} L${neck.x + 56},${neck.y + 74} Q${neck.x + 70},${neck.y + 40} ${neck.x + 30},${neck.y - 6} Z`, dk(c1, 0.3)));
    Lr.back.push(`<path d="M${neck.x - 50},${neck.y + 68} L${neck.x + 50},${neck.y + 68}" stroke="${c3}" stroke-width="4"/>`);
  }
  if (X.has('mane') || X.has('sunmane')) {
    const n = 12, R1 = H.r * 1.32, R0 = H.r * 0.85;
    let d = '';
    for (let i = 0; i < n * 2; i++) {
      const r = i % 2 === 0 ? R1 : R0, t = (i / (n * 2)) * Math.PI * 2;
      d += (i ? 'L' : 'M') + f(H.x + Math.cos(t) * r) + ',' + f(H.y + Math.sin(t) * r * 0.95);
    }
    const mc = X.has('sunmane') ? 'url(#gF)' : `url(#gM)`;
    if (X.has('sunmane')) {
      let d2 = '';
      for (let i = 0; i < 32; i++) { const r = i % 2 ? H.r * 1.15 : H.r * 1.75, t = (i / 32) * Math.PI * 2 + 0.1; d2 += (i ? 'L' : 'M') + f(H.x + Math.cos(t) * r) + ',' + f(H.y + Math.sin(t) * r); }
      Lr.back.push(`<path d="${d2}Z" fill="url(#gF)" opacity=".9"/>`);
    }
    Lr.ears.unshift(P(d + 'Z', mc));
  }
  if (X.has('halo')) Lr.back.push(`<ellipse cx="${f(top.x)}" cy="${f(top.y - 4)}" rx="${f(H.r * 0.9)}" ry="${f(H.r * 0.28)}" fill="none" stroke="${lt(c3, 0.3)}" stroke-width="5" opacity=".85"/><ellipse cx="${f(top.x)}" cy="${f(top.y - 4)}" rx="${f(H.r * 0.9)}" ry="${f(H.r * 0.28)}" fill="none" stroke="#fff" stroke-width="1.5" opacity=".8"/>`);
  if (X.has('moon')) Lr.back.push(`<path d="M${f(H.x + H.r * 0.2)},${f(H.y - H.r * 2.1)} a${f(H.r * 0.75)},${f(H.r * 0.75)} 0 1 0 ${f(H.r * 0.9)},${f(H.r * 1.0)} a${f(H.r * 0.6)},${f(H.r * 0.6)} 0 1 1 ${f(-H.r * 0.9)},${f(-H.r * 1.0)}Z" fill="${lt(c3, 0.4)}" stroke="${dk(c3, 0.3)}" stroke-width="2.5"/>`);
  if (X.has('sword')) Lr.back.push(`<g transform="translate(150 40) rotate(35)">${P('M-6,0 L0,-8 L6,0 L6,100 L-6,100Z', 'url(#gS)')}${P('M-20,100 L20,100 L20,108 L-20,108Z', '#ffcf3a')}${P('M-5,108 L5,108 L5,130 L-5,130Z', dk(c3, 0.2))}</g>`);

  const B = A.body;
  if (X.has('stripes')) {
    if (A.side) [0.0, 0.35, 0.7].forEach(t => Lr.front.push(`<path d="M${f(B.x - B.rx * 0.3 + t * B.rx)},${f(B.y - B.ry * 0.95)} q6,${f(B.ry * 0.5)} -2,${f(B.ry * 0.7)}" fill="none" stroke="${dk(c1, 0.4)}" stroke-width="5" stroke-linecap="round"/>`));
    else [-1, 0, 1].forEach(t => Lr.top.push(`<path d="M${f(H.x + t * 12)},${f(H.y - H.r * 0.95)} l${t * 2},14" stroke="${dk(c1, 0.4)}" stroke-width="5" stroke-linecap="round"/>`));
  }
  if (X.has('spots')) {
    const sp2 = A.spots || [[B.x - B.rx * 0.4, B.y - B.ry * 0.4, 7], [B.x + B.rx * 0.3, B.y - B.ry * 0.55, 6], [B.x + B.rx * 0.6, B.y, 5]];
    sp2.forEach(([x, y, r]) => Lr.front.push(`<circle cx="${f(x)}" cy="${f(y)}" r="${r}" fill="${a.b === 'mush' ? lt(c3, 0.1) : dk(c3, 0.1)}" opacity=".9"/>`));
  }
  if (X.has('armor')) {
    if (A.side) Lr.front.push(P(`M${B.x - B.rx * 0.6},${B.y - B.ry * 0.7} Q${B.x},${B.y - B.ry * 1.5} ${B.x + B.rx * 0.7},${B.y - B.ry * 0.6} L${B.x + B.rx * 0.5},${B.y - B.ry * 0.1} Q${B.x},${B.y - B.ry * 0.6} ${B.x - B.rx * 0.5},${B.y - B.ry * 0.1}Z`, 'url(#gS)'));
    else Lr.front.push(P(`M${B.x - 26},${B.y - 20} Q${B.x},${B.y - 34} ${B.x + 26},${B.y - 20} L${B.x + 20},${B.y + 10} Q${B.x},${B.y + 20} ${B.x - 20},${B.y + 10}Z`, 'url(#gS)'));
  }
  if (X.has('finTop')) Lr.back.push(P(`M${B.x - 20},${B.y - B.ry + 6} Q${B.x - 4},${B.y - B.ry - 46} ${B.x + 22},${B.y - B.ry - 40} Q${B.x + 10},${B.y - B.ry - 10} ${B.x + 26},${B.y - B.ry + 8}Z`, 'url(#gB)'));
  if (X.has('ember')) Lr.front.push(`<path d="M${B.x - 24},${B.y - 6} l10,8 l-4,10 l12,6 M${B.x + 14},${B.y - 16} l8,10 l-6,8 M${B.x - 4},${B.y + 16} l6,10" fill="none" stroke="#ffb52e" stroke-width="4" stroke-linecap="round" opacity=".95"/><path d="M${B.x - 24},${B.y - 6} l10,8 l-4,10 l12,6 M${B.x + 14},${B.y - 16} l8,10 l-6,8" fill="none" stroke="#fff6b0" stroke-width="1.5" stroke-linecap="round"/>`);
  if (X.has('stitch')) Lr.front.push(`<path d="M${B.x + 10},${B.y - 10} l14,0 M${B.x + 13},${B.y - 15} l0,10 M${B.x + 19},${B.y - 15} l0,10" stroke="${dk(c1, 0.5)}" stroke-width="2.5" stroke-linecap="round"/>`);
  if (X.has('belt') && A.belt) Lr.front.push(`<rect x="${A.belt.x - A.belt.w / 2}" y="${A.belt.y - 5}" width="${A.belt.w}" height="10" rx="4" fill="${c3}" ${st}/>` + `<rect x="${A.belt.x - 8}" y="${A.belt.y - 7}" width="16" height="14" rx="3" fill="#ffe680" ${st}/>`);
  if (X.has('collar')) Lr.front.push(`<path d="M${neck.x - neck.w / 2},${neck.y - 4} Q${neck.x},${neck.y + 10} ${neck.x + neck.w / 2},${neck.y - 4}" fill="none" stroke="${OL}" stroke-width="11" stroke-linecap="round"/><path d="M${neck.x - neck.w / 2},${neck.y - 4} Q${neck.x},${neck.y + 10} ${neck.x + neck.w / 2},${neck.y - 4}" fill="none" stroke="${c3}" stroke-width="6" stroke-linecap="round"/>` + C(neck.x, neck.y + 9, 6, '#ffcf3a'));
  if (X.has('scarf')) Lr.front.push(`<path d="M${neck.x - neck.w / 2},${neck.y - 6} Q${neck.x},${neck.y + 10} ${neck.x + neck.w / 2},${neck.y - 6}" fill="none" stroke="${OL}" stroke-width="14" stroke-linecap="round"/><path d="M${neck.x - neck.w / 2},${neck.y - 6} Q${neck.x},${neck.y + 10} ${neck.x + neck.w / 2},${neck.y - 6}" fill="none" stroke="${c3 === '#ffffff' ? '#ff5a6e' : c3}" stroke-width="9" stroke-linecap="round"/>` + P(`M${neck.x + neck.w / 2 - 6},${neck.y - 2} L${neck.x + neck.w / 2 + 18},${neck.y + 26} L${neck.x + neck.w / 2 + 2},${neck.y + 30} Z`, c3 === '#ffffff' ? '#ff5a6e' : c3));
  if (X.has('bell')) Lr.front.push(C(neck.x, neck.y + 6, 10, 'url(#gG)') + `<path d="M${neck.x - 6},${neck.y + 8} L${neck.x + 6},${neck.y + 8}" stroke="${OL}" stroke-width="2"/><circle cx="${neck.x}" cy="${neck.y + 12}" r="2.2" fill="${OL}"/>`);
  if (X.has('arms') && A.arms) A.arms.forEach(([x, y], i) => Lr.front.push(E(x, y, 11, 15, 'url(#gB)', `transform="rotate(${i ? -30 : 30} ${x} ${y})"`)));
  if (X.has('claws') && A.claws) A.claws.forEach(([x, y]) => Lr.front.push([-5, 0, 5].map(dx => `<path d="M${x + dx - 2},${y} L${x + dx},${y + 7} L${x + dx + 2},${y}Z" fill="#fff" stroke="${OL}" stroke-width="1.5"/>`).join('')));
  if (X.has('flowers')) [[-36, -20], [30, -26], [44, 10], [-44, 16], [0, -40]].forEach(([dx, dy], i) => {
    const x = B.x + dx, y = B.y + dy, col = [c3, '#ffd23f', '#ffffff'][i % 3];
    Lr.front.push([0, 72, 144, 216, 288].map(r => `<ellipse cx="${x}" cy="${y - 5}" rx="3.5" ry="5.5" fill="${col}" stroke="${dk(col, 0.35)}" stroke-width="1" transform="rotate(${r} ${x} ${y})"/>`).join('') + `<circle cx="${x}" cy="${y}" r="3" fill="#ffcf3a"/>`);
  });
  if (X.has('coral')) [[-60, -40], [60, -40]].forEach(([dx, dy]) => Lr.top.push(`<path d="M${100 + dx},${118 + dy} l${dx > 0 ? 8 : -8},-14 m0,0 l${dx > 0 ? 6 : -6},4 m-6,-4 l-2,-10" stroke="${dk(c1, 0.2)}" stroke-width="5" stroke-linecap="round" fill="none"/>`));

  // 头顶特征
  if (X.has('horn')) Lr.top.push(P(`M${top.x - 8},${top.y + 10} Q${top.x - 2},${top.y - 22} ${top.x + 2},${top.y - 30} Q${top.x + 6},${top.y - 14} ${top.x + 9},${top.y + 10}Z`, '#fff4d6'));
  if (X.has('horns2')) [-1, 1].forEach(s => Lr.top.push(P(`M${top.x + s * H.r * 0.35 - 6},${top.y + 12} Q${top.x + s * H.r * 0.5},${top.y - 18} ${top.x + s * H.r * 0.75},${top.y - 26} Q${top.x + s * H.r * 0.6},${top.y - 6} ${top.x + s * H.r * 0.35 + 8},${top.y + 14}Z`, '#fff4d6')));
  if (X.has('drill')) Lr.top.push(P(`M${top.x - 16},${top.y + 8} L${top.x},${top.y - 36} L${top.x + 16},${top.y + 8}Z`, 'url(#gS)') + `<path d="M${top.x - 11},${top.y - 4} L${top.x + 9},${top.y - 10} M${top.x - 6},${top.y - 18} L${top.x + 5},${top.y - 22}" stroke="${dk('#c9d3e0', 0.5)}" stroke-width="2"/>`);
  if (X.has('band')) Lr.top.push(`<path d="M${H.x - H.r * 0.95},${H.y - H.r * 0.42} Q${H.x},${H.y - H.r * 0.62} ${H.x + H.r * 0.95},${H.y - H.r * 0.42}" fill="none" stroke="${OL}" stroke-width="12" stroke-linecap="round"/><path d="M${H.x - H.r * 0.95},${H.y - H.r * 0.42} Q${H.x},${H.y - H.r * 0.62} ${H.x + H.r * 0.95},${H.y - H.r * 0.42}" fill="none" stroke="${c3}" stroke-width="7" stroke-linecap="round"/>` + P(`M${H.x + H.r * 0.9},${H.y - H.r * 0.4} l22,-6 l-4,12 z`, c3));
  if (X.has('crest')) [[-14, -20], [0, -30], [14, -20]].forEach(([dx, r]) => Lr.top.push(E(top.x + dx * 0.6, top.y - 8, 6, 18, `url(#gA)`, `transform="rotate(${dx * 1.6} ${top.x} ${top.y + 4})"`)));
  if (X.has('crown')) {
    if (X.has('frost')) Lr.top.push(P(`M${top.x - 22},${top.y + 4} L${top.x - 18},${top.y - 18} L${top.x - 8},${top.y - 4} L${top.x},${top.y - 30} L${top.x + 8},${top.y - 4} L${top.x + 18},${top.y - 18} L${top.x + 22},${top.y + 4}Z`, 'url(#gI)'));
    else Lr.top.push(P(`M${top.x - 18},${top.y + 4} L${top.x - 20},${top.y - 16} L${top.x - 8},${top.y - 6} L${top.x},${top.y - 22} L${top.x + 8},${top.y - 6} L${top.x + 20},${top.y - 16} L${top.x + 18},${top.y + 4}Z`, 'url(#gG)') + `<circle cx="${top.x}" cy="${top.y - 4}" r="3.5" fill="#ff4f6d"/>`);
  }
  if (X.has('leafHead')) Lr.top.push(`<g transform="translate(${top.x} ${top.y + 4})"><path d="M0,0 L0,-12" stroke="${dk(c3, 0.3)}" stroke-width="3"/>${P('M0,-10 Q-26,-18 -22,-34 Q-6,-30 0,-10Z', 'url(#gA)')}${P('M0,-10 Q24,-14 24,-30 Q6,-30 0,-10Z', 'url(#gA)')}</g>`);
  if (X.has('flameHead')) Lr.top.push(`<g transform="translate(${top.x} ${top.y - 10}) scale(1.05)">` + P('M0,20 Q-18,6 -9,-12 Q-4,-22 2,-38 Q9,-20 16,-10 Q22,6 0,20Z', 'url(#gF)', `stroke="${dk('#ff5a1f', 0.35)}"`) + `<path d="M0,14 Q-9,4 -4,-6 Q0,-12 2,-20 Q6,-10 9,-4 Q12,6 0,14Z" fill="#fff6b0"/></g>`);
  if (X.has('antenna')) [-1, 1].forEach(s => Lr.top.push(`<path d="M${top.x + s * 8},${top.y + 6} Q${top.x + s * 14},${top.y - 22} ${top.x + s * 24},${top.y - 30}" fill="none" stroke="${OL}" stroke-width="3"/>` + C(top.x + s * 24, top.y - 31, 5, 'url(#gA)')));
  if (X.has('fluff')) Lr.top.push(P(`M${top.x - 14},${top.y + 8} Q${top.x - 12},${top.y - 16} ${top.x},${top.y - 10} Q${top.x + 6},${top.y - 26} ${top.x + 14},${top.y + 8}Z`, 'url(#gB)'));
  if (X.has('ribbon')) Lr.top.push(`<g transform="translate(${H.x + H.r * 0.55} ${H.y - H.r * 0.75})">${P('M0,0 L-16,-10 L-16,10Z', '#ff6bb5')}${P('M0,0 L16,-10 L16,10Z', '#ff6bb5')}<circle r="4" fill="#ffd6ec" stroke="${OL}" stroke-width="2"/></g>`);
  if (X.has('gem')) {
    const gx = A.gem ? A.gem.x : H.x + (A.side ? -6 : 0), gy = A.gem ? A.gem.y : H.y - H.r * 0.55;
    Lr.top.push(P(`M${gx},${gy - 9} L${gx + 8},${gy} L${gx},${gy + 9} L${gx - 8},${gy}Z`, 'url(#gA)') + `<path d="M${gx - 3},${gy - 3} L${gx},${gy - 6}" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`);
  }
  if (X.has('spikes')) {
    const pts = A.spikes || [[top.x - 22, top.y + 10], [top.x, top.y - 2], [top.x + 22, top.y + 10]];
    pts.forEach(([x, y]) => Lr.back.push(P(`M${x - 10},${y + 8} L${x},${y - 16} L${x + 10},${y + 8}Z`, a.b === 'rock' ? dk(c1, 0.12) : 'url(#gA)')));
  }
  if (X.has('frost')) [[-1, 0.2], [1, -0.1], [0.6, 0.9]].forEach(([s, t]) => {
    const x = B.x + s * (B.rx || 50) * 1.05, y = B.y + t * (B.ry || 40) * 0.6;
    Lr.top.push(P(`M${x},${y - 12} L${x + 5},${y} L${x},${y + 12} L${x - 5},${y}Z`, 'url(#gI)'));
  });
  if (X.has('bubble')) [[150, 60, 10], [166, 40, 6], [40, 50, 7]].forEach(([x, y, r]) => Lr.top.push(`<circle cx="${x}" cy="${y}" r="${r}" fill="#bfe8ff" fill-opacity=".45" stroke="#7fc8ff" stroke-width="2"/><circle cx="${x - r * 0.35}" cy="${y - r * 0.35}" r="${r * 0.25}" fill="#fff"/>`));
  if (X.has('stars')) [[34, 40, 7], [170, 70, 6], [160, 26, 4], [26, 110, 5]].forEach(([x, y, r]) => Lr.top.push(`<path d="M${x},${y - r * 2} Q${x},${y} ${x + r * 2},${y} Q${x},${y} ${x},${y + r * 2} Q${x},${y} ${x - r * 2},${y} Q${x},${y} ${x},${y - r * 2}Z" fill="${lt(c3, 0.5)}"/>`));
  if (X.has('bolt')) Lr.front.push(P(`M${B.x - 6},${B.y + 4} L${B.x + 6},${B.y + 12} L${B.x},${B.y + 16} L${B.x + 10},${B.y + 28} L${B.x - 6},${B.y + 18} L${B.x},${B.y + 14}Z`, '#ffd23f'));

  // ---------- 面部 ----------
  const eyes = A.eyes || [];
  const clipDefs = [];
  eyes.forEach((e, i) => {
    const r = e.r, sgn = eyes.length === 1 ? 1 : (i === 0 ? 1 : -1);
    const style = a.eye;
    clipDefs.push(`<clipPath id="ce${i}"><ellipse cx="${e.x}" cy="${e.y}" rx="${r * 1.0}" ry="${r * 1.2}"/></clipPath>`);
    let s = '';
    if (style === 'closed') {
      s = `<path d="M${e.x - r},${e.y} Q${e.x},${e.y - r * 0.9} ${e.x + r},${e.y}" fill="none" stroke="${OL}" stroke-width="3.2" stroke-linecap="round"/>`;
    } else if (style === 'calm') {
      s = `<ellipse cx="${e.x}" cy="${e.y}" rx="${r * 0.8}" ry="${r * 0.95}" fill="#241a3a"/><ellipse cx="${e.x}" cy="${e.y + r * 0.35}" rx="${r * 0.5}" ry="${r * 0.45}" fill="${iris}"/>` +
        `<g clip-path="url(#ce${i})"><path d="M${e.x - r * 1.05},${e.y - r * 0.05} Q${e.x},${e.y - r * 0.6} ${e.x + r * 1.05},${e.y - r * 0.05} L${e.x + r * 1.05},${e.y - r * 1.6} L${e.x - r * 1.05},${e.y - r * 1.6}Z" fill="${A.lidColor || c1}"/></g>` +
        `<path d="M${e.x - r * 1.0},${e.y - r * 0.05} Q${e.x},${e.y - r * 0.6} ${e.x + r * 1.0},${e.y - r * 0.05}" fill="none" stroke="${OL}" stroke-width="2.8" stroke-linecap="round"/><circle cx="${e.x + r * 0.25}" cy="${e.y + r * 0.25}" r="${r * 0.2}" fill="#fff"/>`;
    } else {
      s = `<ellipse cx="${e.x}" cy="${e.y}" rx="${r * 0.86}" ry="${r * 1.08}" fill="#241a3a"/>` +
        `<ellipse cx="${e.x}" cy="${e.y + r * 0.32}" rx="${r * 0.6}" ry="${r * 0.55}" fill="${iris}" opacity=".95"/>` +
        `<circle cx="${e.x - r * 0.28}" cy="${e.y - r * 0.4}" r="${r * 0.36}" fill="#fff"/><circle cx="${e.x + r * 0.32}" cy="${e.y + r * 0.38}" r="${r * 0.15}" fill="#fff"/>`;
      if (style === 'sharp' || style === 'fierce') {
        const drop = style === 'fierce' ? 0.75 : 0.35;
        // 斜眼睑
        const x0 = e.x - r * 1.2, x1 = e.x + r * 1.2;
        const yOut = e.y - r * 1.05, yIn = e.y - r * (1.05 - drop * 1.2);
        const yl = sgn > 0 ? yOut : yIn, yr = sgn > 0 ? yIn : yOut;
        s += `<g clip-path="url(#ce${i})"><path d="M${x0},${yl} L${x1},${yr} L${x1},${e.y - r * 1.8} L${x0},${e.y - r * 1.8}Z" fill="${A.lidColor || c1}"/>` +
          `<path d="M${x0},${yl + 0.5} L${x1},${yr + 0.5}" stroke="${OL}" stroke-width="3.4"/></g>`;
      }
    }
    Lr.face.push(s);
  });
  if (A.cheeks && (X.has('cheeks') || X.has('cheeksRed'))) A.cheeks.forEach(c => Lr.face.push(`<ellipse cx="${c.x}" cy="${c.y}" rx="${X.has('cheeksRed') ? 7 : 8}" ry="${X.has('cheeksRed') ? 7 : 5}" fill="${X.has('cheeksRed') ? '#ff4040' : '#ff7a9a'}" opacity="${X.has('cheeksRed') ? 0.85 : 0.45}"/>`));
  if (A.nose) Lr.face.push(`<ellipse cx="${A.nose.x}" cy="${A.nose.y}" rx="${X.has('nose') ? 8 : 4}" ry="${X.has('nose') ? 6 : 3}" fill="${X.has('nose') ? '#ff8fa3' : OL}" ${X.has('nose') ? st : ''}/>`);
  if (X.has('whisker') && A.cheeks) A.cheeks.forEach((c, i) => { const s2 = i ? 1 : -1; Lr.face.push(`<path d="M${c.x},${c.y - 3} l${s2 * 14},-4 M${c.x},${c.y + 2} l${s2 * 14},2" stroke="${OL}" stroke-width="1.6" stroke-linecap="round"/>`); });
  if (X.has('scar') && eyes[0]) { const e = eyes[eyes.length - 1]; Lr.face.push(`<path d="M${e.x - 4},${e.y - e.r * 1.8} L${e.x + 6},${e.y + e.r * 1.4}" stroke="${dk(c1, 0.6)}" stroke-width="3" stroke-linecap="round"/>`); }
  if (A.mouth) {
    const m = A.mouth;
    if (a.eye === 'fierce' || X.has('fangs')) {
      Lr.face.push(`<path d="M${m.x - 9},${m.y - 1} Q${m.x},${m.y + 10} ${m.x + 9},${m.y - 1} Z" fill="#7a1f35" stroke="${OL}" stroke-width="2.5" stroke-linejoin="round"/>` +
        (X.has('fangs') ? `<path d="M${m.x - 7},${m.y} l2.5,5 l2.5,-5Z M${m.x + 2},${m.y} l2.5,5 l2.5,-5Z" fill="#fff"/>` : '') +
        `<path d="M${m.x - 4},${m.y + 5} Q${m.x},${m.y + 2} ${m.x + 4},${m.y + 5}" fill="#ff6b8a"/>`);
    } else if (a.eye === 'sharp') {
      Lr.face.push(`<path d="M${m.x - 7},${m.y} Q${m.x - 3},${m.y + 5} ${m.x},${m.y + 1} Q${m.x + 3},${m.y + 5} ${m.x + 7},${m.y}" fill="none" stroke="${OL}" stroke-width="2.6" stroke-linecap="round"/>`);
    } else {
      Lr.face.push(`<path d="M${m.x - 7},${m.y - 1} Q${m.x},${m.y + 9} ${m.x + 7},${m.y - 1} Z" fill="#a8304a" stroke="${OL}" stroke-width="2.4" stroke-linejoin="round"/><path d="M${m.x - 3.5},${m.y + 4} Q${m.x},${m.y + 1.5} ${m.x + 3.5},${m.y + 4}" fill="#ff8aa5"/>`);
    }
  }

  const defs = `<defs>${clipDefs.join('')}
    <radialGradient id="gB" cx="35%" cy="28%" r="78%"><stop offset="0" stop-color="${lt(c1, 0.5)}"/><stop offset=".55" stop-color="${c1}"/><stop offset="1" stop-color="${dk(c1, 0.22)}"/></radialGradient>
    <radialGradient id="gW" cx="40%" cy="30%" r="80%"><stop offset="0" stop-color="${lt(c2, 0.6)}"/><stop offset=".6" stop-color="${c2}"/><stop offset="1" stop-color="${dk(c2, 0.1)}"/></radialGradient>
    <radialGradient id="gA" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="${lt(c3, 0.55)}"/><stop offset=".55" stop-color="${c3}"/><stop offset="1" stop-color="${dk(c3, 0.25)}"/></radialGradient>
    <radialGradient id="gM" cx="50%" cy="50%" r="60%"><stop offset=".5" stop-color="${mix(c1, c3, 0.55)}"/><stop offset="1" stop-color="${dk(mix(c1, c3, 0.55), 0.2)}"/></radialGradient>
    <linearGradient id="gF" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff4a1a"/><stop offset=".5" stop-color="#ff9a2a"/><stop offset="1" stop-color="#ffe36a"/></linearGradient>
    <linearGradient id="gS" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#c9d3e0"/><stop offset="1" stop-color="#7d8aa0"/></linearGradient>
    <linearGradient id="gG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3a0"/><stop offset=".5" stop-color="#ffcf3a"/><stop offset="1" stop-color="#d0901a"/></linearGradient>
    <linearGradient id="gI" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#bff0ff"/><stop offset="1" stop-color="#6fc0f0"/></linearGradient>
  </defs>`;
  const shadow = `<ellipse cx="100" cy="${A.shadowY || 187}" rx="${(A.shadowR || 56) * 0.88}" ry="8" fill="#000" opacity=".16"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">${defs}${shadow}<g transform="translate(100 188) scale(0.88) translate(-100 -188)">${Lr.back.join('')}${Lr.tail.join('')}${Lr.body.join('')}${Lr.front.join('')}${Lr.ears.join('')}${Lr.head.join('')}${Lr.face.join('')}${Lr.top.join('')}</g></svg>`;
}

// ---------- 体型模板 ----------
const TEMPLATES = {
  quad({ c1, E, C, P, NS, gloss }, L) {
    const far = dk(c1, 0.18);
    L.body.push(E(136, 160, 9, 20, far), E(82, 162, 9, 19, far));
    L.body.push(E(114, 134, 50, 31, 'url(#gB)'));
    L.body.push(E(106, 150, 30, 11, 'url(#gW)', NS));
    L.body.push(gloss(110, 116, 26, 8, -6, 0.3));
    L.body.push(E(150, 164, 10, 20, 'url(#gB)'), E(98, 166, 10, 19, 'url(#gB)'));
    L.body.push(E(150, 182, 11, 5.5, 'url(#gW)'), E(98, 183, 11, 5.5, 'url(#gW)'));
    L.head.push(C(68, 94, 38, 'url(#gB)'));
    L.head.push(E(52, 110, 20, 14, 'url(#gW)'));
    L.head.push(gloss(56, 74, 14, 8, -25, 0.42));
    return {
      head: { x: 68, y: 94, r: 38 }, side: true,
      eyes: [{ x: 50, y: 92, r: 7.5 }, { x: 78, y: 90, r: 8.5 }],
      mouth: { x: 48, y: 116 }, nose: { x: 34, y: 105 },
      cheeks: [{ x: 38, y: 108 }, { x: 90, y: 106 }],
      tail: { x: 158, y: 124 }, neck: { x: 88, y: 122, w: 30 },
      wings: [{ x: 120, y: 112 }], body: { x: 114, y: 134, rx: 50, ry: 31 },
      claws: [[98, 184], [150, 183]],
      spikes: [[100, 104], [120, 101], [140, 106]],
      spots: [[104, 122, 6], [128, 118, 7], [146, 132, 5]],
      gem: { x: 62, y: 70 },
    };
  },
  round({ E, C, c1, NS, gloss }, L) {
    L.body.push(E(74, 178, 16, 9, dk(c1, 0.12)), E(126, 178, 16, 9, dk(c1, 0.12)));
    L.body.push(C(100, 122, 58, 'url(#gB)'));
    L.body.push(E(100, 148, 36, 24, 'url(#gW)', NS));
    L.body.push(E(46, 134, 10, 15, 'url(#gB)', 'transform="rotate(25 46 134)"'), E(154, 134, 10, 15, 'url(#gB)', 'transform="rotate(-25 154 134)"'));
    L.body.push(gloss(76, 86, 18, 10, -32));
    return {
      head: { x: 100, y: 122, r: 58 }, eyes: [{ x: 80, y: 114, r: 10 }, { x: 120, y: 114, r: 10 }],
      mouth: { x: 100, y: 134 }, cheeks: [{ x: 64, y: 130 }, { x: 136, y: 130 }], nose: null,
      tail: { x: 148, y: 156 }, neck: { x: 100, y: 156, w: 56 }, wings: [{ x: 50, y: 112 }, { x: 150, y: 112 }],
      body: { x: 100, y: 128, rx: 58, ry: 55 }, arms: [[44, 140], [156, 140]], claws: [[46, 146], [154, 146]],
    };
  },
  biped({ E, C, c1, NS, gloss }, L) {
    L.body.push(E(80, 174, 15, 11, dk(c1, 0.12)), E(120, 174, 15, 11, dk(c1, 0.12)));
    L.body.push(E(100, 140, 36, 36, 'url(#gB)'));
    L.body.push(E(100, 148, 23, 24, 'url(#gW)', NS));
    L.body.push(E(62, 134, 11, 20, 'url(#gB)', 'transform="rotate(32 62 134)"'), E(138, 134, 11, 20, 'url(#gB)', 'transform="rotate(-32 138 134)"'));
    L.head.push(C(100, 78, 42, 'url(#gB)'));
    L.head.push(E(100, 97, 19, 12, 'url(#gW)'));
    L.head.push(gloss(84, 56, 15, 9, -30));
    return {
      head: { x: 100, y: 78, r: 42 }, eyes: [{ x: 84, y: 79, r: 9 }, { x: 116, y: 79, r: 9 }],
      mouth: { x: 100, y: 100 }, cheeks: [{ x: 70, y: 94 }, { x: 130, y: 94 }], nose: { x: 100, y: 91 },
      tail: { x: 128, y: 162 }, neck: { x: 100, y: 116, w: 44 }, belt: { x: 100, y: 156, w: 64 },
      wings: [{ x: 74, y: 118 }, { x: 126, y: 118 }], body: { x: 100, y: 140, rx: 36, ry: 36 },
      claws: [[54, 150], [146, 150]],
    };
  },
  dragon({ E, C, c1, c2, NS, gloss, OL }, L) {
    L.body.push(E(78, 174, 17, 11, dk(c1, 0.12)), E(122, 174, 17, 11, dk(c1, 0.12)));
    L.body.push(E(100, 138, 40, 40, 'url(#gB)'));
    L.body.push(E(100, 146, 26, 30, 'url(#gW)', NS));
    L.body.push([132, 144, 156].map(y => `<path d="M${100 - 22},${y} Q100,${y + 5} ${100 + 22},${y}" fill="none" stroke="${dk(c2, 0.22)}" stroke-width="2"/>`).join(''));
    L.body.push(E(60, 132, 11, 19, 'url(#gB)', 'transform="rotate(35 60 132)"'), E(140, 132, 11, 19, 'url(#gB)', 'transform="rotate(-35 140 132)"'));
    L.head.push(C(100, 76, 40, 'url(#gB)'));
    L.head.push(E(100, 98, 26, 15, 'url(#gW)'));
    L.head.push(`<circle cx="92" cy="96" r="2" fill="${OL}"/><circle cx="108" cy="96" r="2" fill="${OL}"/>`);
    L.head.push(gloss(84, 54, 15, 9, -30));
    return {
      head: { x: 100, y: 76, r: 40 }, eyes: [{ x: 83, y: 74, r: 9 }, { x: 117, y: 74, r: 9 }],
      mouth: { x: 100, y: 106 }, cheeks: [{ x: 68, y: 92 }, { x: 132, y: 92 }],
      tail: { x: 130, y: 160, s: 1.1 }, neck: { x: 100, y: 112, w: 46 },
      wings: [{ x: 76, y: 112 }, { x: 124, y: 112 }], body: { x: 100, y: 138, rx: 40, ry: 40 },
      spikes: [[78, 44], [100, 34], [122, 44]], gem: { x: 100, y: 52 },
    };
  },
  bird({ E, C, P, c1, c3, NS, gloss }, L) {
    const leg = dk(c3, 0.1);
    L.body.push(`<path d="M86,160 L86,182 M114,160 L114,182 M78,184 L94,184 M106,184 L122,184" stroke="${leg}" stroke-width="5" stroke-linecap="round"/>`);
    L.body.push(E(48, 128, 17, 36, 'url(#gB)', 'transform="rotate(22 48 128)"'), E(152, 128, 17, 36, 'url(#gB)', 'transform="rotate(-22 152 128)"'));
    L.body.push(E(100, 118, 54, 56, 'url(#gB)'));
    L.body.push(E(100, 142, 34, 30, 'url(#gW)', NS));
    L.body.push(gloss(76, 82, 18, 10, -32));
    L.face.push(P('M86,110 L100,104 L114,110 L100,128 Z', 'url(#gA)') + `<path d="M88,112 L112,112" stroke="${dk(c3, 0.4)}" stroke-width="1.6"/>`);
    return {
      head: { x: 100, y: 108, r: 54 }, eyes: [{ x: 80, y: 98, r: 9 }, { x: 120, y: 98, r: 9 }],
      mouth: null, cheeks: [{ x: 66, y: 114 }, { x: 134, y: 114 }],
      tail: { x: 142, y: 152 }, neck: { x: 100, y: 150, w: 50 }, wings: [{ x: 56, y: 110 }, { x: 144, y: 110 }],
      body: { x: 100, y: 118, rx: 54, ry: 56 }, claws: [[86, 186], [114, 186]], top: { x: 100, y: 64 },
    };
  },
  larva({ E, C, c1, c2, NS, gloss }, L) {
    [[154, 164, 17], [130, 158, 21], [104, 150, 25]].forEach(([x, y, r]) => {
      L.body.push(E(x, y + r - 2, 5, 4, dk(c1, 0.3)));
      L.body.push(C(x, y, r, 'url(#gB)'));
      L.body.push(`<ellipse cx="${x}" cy="${y + r * 0.45}" rx="${r * 0.7}" ry="${r * 0.4}" fill="${c2}" opacity=".8"/>`);
    });
    L.head.push(C(68, 118, 34, 'url(#gB)'));
    L.head.push(gloss(58, 100, 11, 7, -30));
    return {
      head: { x: 68, y: 118, r: 34 }, eyes: [{ x: 56, y: 116, r: 8 }, { x: 80, y: 114, r: 8 }],
      mouth: { x: 64, y: 134 }, cheeks: [{ x: 44, y: 128 }, { x: 90, y: 126 }], side: true, noEars: true,
      tail: null, body: { x: 120, y: 156, rx: 40, ry: 22 }, top: { x: 68, y: 86 },
    };
  },
  cocoon({ P, c1, c2, gloss }, L) {
    L.body.push(P('M100,34 C142,48 152,110 142,152 C132,182 68,182 58,152 C48,110 58,48 100,34Z', 'url(#gB)'));
    L.body.push(`<path d="M62,80 Q100,96 140,74 M56,120 Q100,136 146,112 M62,156 Q100,168 140,150" fill="none" stroke="${dk(c1, 0.3)}" stroke-width="3" opacity=".7"/>`);
    L.body.push(gloss(82, 60, 12, 20, -20));
    return { head: { x: 100, y: 105, r: 45 }, eyes: [{ x: 84, y: 102, r: 8 }, { x: 116, y: 102, r: 8 }], mouth: null, body: { x: 100, y: 110, rx: 46, ry: 70 }, noEars: true };
  },
  bug({ E, C, NS, gloss, c1 }, L) {
    L.body.push(E(100, 142, 18, 32, 'url(#gB)'));
    L.body.push(`<path d="M86,132 Q100,138 114,132 M84,146 Q100,152 116,146 M88,160 Q100,166 112,160" fill="none" stroke="${dk(c1, 0.35)}" stroke-width="2"/>`);
    L.head.push(C(100, 96, 27, 'url(#gB)'));
    L.head.push(gloss(90, 84, 9, 6, -30));
    return {
      head: { x: 100, y: 96, r: 27 }, eyes: [{ x: 89, y: 96, r: 7.5 }, { x: 111, y: 96, r: 7.5 }],
      mouth: { x: 100, y: 110 }, cheeks: [{ x: 80, y: 106 }, { x: 120, y: 106 }],
      wings: [{ x: 100, y: 122 }], body: { x: 100, y: 142, rx: 18, ry: 32 }, noEars: true, shadowR: 40,
    };
  },
  jelly({ P, E, c1, c3, OL, gloss, st }, L) {
    [60, 80, 100, 120, 140].forEach((x, i) => {
      const d = `M${x},132 q${i % 2 ? 10 : -10},14 0,26 q${i % 2 ? -10 : 10},12 0,24`;
      L.back.push(`<path d="${d}" fill="none" stroke="${OL}" stroke-width="10" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${i % 2 ? c3 : lt(c1, 0.2)}" stroke-width="5.5" stroke-linecap="round"/>`);
    });
    L.body.push(P('M36,132 Q34,44 100,40 Q166,44 164,132 Q148,142 132,132 Q116,144 100,132 Q84,144 68,132 Q52,142 36,132Z', 'url(#gB)', 'fill-opacity=".95"'));
    L.body.push(`<ellipse cx="100" cy="72" rx="44" ry="22" fill="#fff" opacity=".25"/>`);
    L.body.push(gloss(70, 62, 14, 8, -30, 0.55));
    return {
      head: { x: 100, y: 92, r: 60 }, eyes: [{ x: 80, y: 102, r: 9 }, { x: 120, y: 102, r: 9 }],
      mouth: { x: 100, y: 120 }, cheeks: [{ x: 64, y: 116 }, { x: 136, y: 116 }], noEars: true,
      body: { x: 100, y: 96, rx: 64, ry: 50 }, top: { x: 100, y: 42 }, gem: { x: 100, y: 62 }, shadowR: 44,
    };
  },
  mush({ P, E, c1, c2, c3, NS, gloss }, L) {
    L.body.push(E(80, 178, 14, 8, dk(c2, 0.25)), E(120, 178, 14, 8, dk(c2, 0.25)));
    L.body.push(P('M66,108 Q58,176 100,177 Q142,176 134,108 Z', 'url(#gW)'));
    L.head.push(P('M22,112 Q26,30 100,28 Q174,30 178,112 Q100,130 22,112Z', 'url(#gB)'));
    L.head.push(gloss(66, 56, 20, 10, -24, 0.4));
    return {
      head: { x: 100, y: 82, r: 66 }, eyes: [{ x: 86, y: 140, r: 8 }, { x: 114, y: 140, r: 8 }],
      mouth: { x: 100, y: 156 }, cheeks: [{ x: 74, y: 152 }, { x: 126, y: 152 }], noEars: true,
      body: { x: 100, y: 80, rx: 76, ry: 40 }, top: { x: 100, y: 30 }, arms: [[58, 148], [142, 148]],
      spots: [[62, 72, 10], [104, 52, 12], [142, 78, 9], [86, 96, 7], [128, 104, 6]], lidColor: c2,
    };
  },
  rock({ P, c1, gloss }, L) {
    L.body.push(P('M40,150 L34,104 L58,62 L100,46 L144,60 L168,104 L160,152 L128,178 L72,178 Z', 'url(#gB)'));
    L.body.push(`<path d="M58,62 L100,46 L144,60 L122,80 L78,80 Z" fill="#fff" opacity=".22"/><path d="M40,150 L72,178 L128,178 L160,152 L130,160 L70,160Z" fill="#000" opacity=".12"/>`);
    L.body.push(`<path d="M60,90 l10,14 l-6,10 M140,92 l-8,12 l6,12 M96,160 l6,-10 l8,4" fill="none" stroke="${dk(c1, 0.4)}" stroke-width="2.5" stroke-linecap="round"/>`);
    return {
      head: { x: 100, y: 110, r: 62 }, eyes: [{ x: 80, y: 112, r: 10 }, { x: 120, y: 112, r: 10 }],
      mouth: { x: 100, y: 138 }, cheeks: [{ x: 62, y: 130 }, { x: 138, y: 130 }], noEars: true,
      body: { x: 100, y: 118, rx: 64, ry: 58 }, arms: [[30, 136], [170, 136]], top: { x: 100, y: 48 },
      spikes: [[64, 64], [100, 48], [136, 62]], gem: { x: 100, y: 82 },
    };
  },
  ghost({ P, c1, gloss }, L) {
    L.body.push(P('M46,166 L46,92 Q46,32 100,32 Q154,32 154,92 L154,166 Q141,152 127,166 Q113,152 100,166 Q87,152 73,166 Q59,152 46,166Z', 'url(#gB)'));
    L.body.push(gloss(72, 58, 16, 10, -30, 0.4));
    return {
      head: { x: 100, y: 88, r: 54 }, eyes: [{ x: 81, y: 92, r: 10 }, { x: 119, y: 92, r: 10 }],
      mouth: { x: 100, y: 116 }, cheeks: [{ x: 64, y: 110 }, { x: 136, y: 110 }],
      body: { x: 100, y: 120, rx: 54, ry: 46 }, arms: [[42, 120], [158, 120]], top: { x: 100, y: 34 },
      shadowR: 40, shadowY: 190,
    };
  },
  star({ P, c1, c2, gloss }, L) {
    let d = '';
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 36 : 78, t = -Math.PI / 2 + i * Math.PI / 5;
      d += (i ? 'L' : 'M') + f(100 + Math.cos(t) * r) + ',' + f(120 + Math.sin(t) * r);
    }
    L.body.push(`<path d="${d}Z" fill="url(#gB)" stroke="${dk(c1, 0.55)}" stroke-width="7" stroke-linejoin="round"/>`);
    L.body.push(`<path d="${d}Z" fill="url(#gB)"/>`);
    L.body.push(`<circle cx="100" cy="120" r="30" fill="${c2}" opacity=".7"/>`);
    L.body.push(gloss(84, 74, 6, 14, 15, 0.45));
    return {
      head: { x: 100, y: 120, r: 36 }, eyes: [{ x: 87, y: 114, r: 8 }, { x: 113, y: 114, r: 8 }],
      mouth: { x: 100, y: 130 }, cheeks: [{ x: 76, y: 126 }, { x: 124, y: 126 }], noEars: true,
      body: { x: 100, y: 120, rx: 60, ry: 60 }, top: { x: 100, y: 44 }, gem: { x: 100, y: 98 }, lidColor: c2,
    };
  },
  fish({ P, E, c1, NS, gloss }, L) {
    L.back.push(P('M146,120 L190,84 Q178,120 190,156 Z', 'url(#gA)'));
    L.back.push(P('M78,86 Q104,52 134,88 Z', 'url(#gA)'));
    L.body.push(E(98, 122, 60, 40, 'url(#gB)'));
    L.body.push(`<path d="M44,134 Q90,170 150,132 Q100,150 44,134Z" fill="url(#gW)"/>`);
    L.body.push(`<path d="M86,98 Q78,122 86,146" fill="none" stroke="${dk(c1, 0.35)}" stroke-width="2.5"/>`);
    L.body.push([[108, 110], [122, 122], [108, 132], [130, 106]].map(([x, y]) => `<path d="M${x},${y - 6} Q${x + 6},${y} ${x},${y + 6}" fill="none" stroke="${lt(c1, 0.4)}" stroke-width="2"/>`).join(''));
    L.body.push(P('M100,132 Q124,152 94,160 Z', 'url(#gA)'));
    L.body.push(gloss(78, 100, 18, 7, -14, 0.45));
    return {
      head: { x: 66, y: 116, r: 38 }, side: true, eyes: [{ x: 62, y: 110, r: 11 }],
      mouth: { x: 44, y: 130 }, cheeks: [{ x: 66, y: 132 }], noEars: true, tail: null,
      body: { x: 98, y: 122, rx: 60, ry: 40 }, shadowR: 50, shadowY: 190,
    };
  },
  sheep({ E, C, c1, c2, NS }, L) {
    const leg = dk(c2, 0.55);
    [[72, 172], [92, 176], [110, 176], [130, 172]].forEach(([x, y]) => L.body.push(E(x, y, 7, 10, leg)));
    const puffs = [];
    for (let i = 0; i < 12; i++) { const t = (i / 12) * Math.PI * 2; puffs.push([100 + Math.cos(t) * 50, 128 + Math.sin(t) * 40]); }
    puffs.forEach(([x, y]) => L.body.push(C(x, y, 22, 'url(#gB)')));
    L.body.push(`<ellipse cx="100" cy="128" rx="54" ry="44" fill="${c1}"/>`);
    L.body.push(`<ellipse cx="86" cy="104" rx="22" ry="12" fill="#fff" opacity=".6"/>`);
    L.head.push(E(100, 120, 30, 27, 'url(#gW)'));
    return {
      head: { x: 100, y: 116, r: 32 }, eyes: [{ x: 89, y: 118, r: 7 }, { x: 111, y: 118, r: 7 }],
      mouth: { x: 100, y: 134 }, cheeks: [{ x: 80, y: 130 }, { x: 120, y: 130 }],
      body: { x: 100, y: 128, rx: 60, ry: 50 }, top: { x: 100, y: 76 }, lidColor: c2,
    };
  },
};
