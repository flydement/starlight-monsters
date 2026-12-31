// 角色 / 建筑 / 场景物件 绘制
import { dk, lt } from './color.js';
import { makeCanvas, tileUnit } from './tiles.js';

const cache = new Map();
export function clearSpriteCache() { cache.clear(); }

// look: { skin, hair, style, shirt, pants, hat, hatColor, coat }
export function charSprite(look, dir, frame) {
  const U = tileUnit();
  const key = JSON.stringify(look) + dir + frame + U;
  if (cache.has(key)) return cache.get(key);
  const c = makeCanvas(U, U * 1.5);
  const g = c.getContext('2d');
  const skin = look.skin || '#ffd9b8', hair = look.hair || '#4a3020', shirt = look.shirt || '#e84a5a', pants = look.pants || '#34406a';
  const OL = 'rgba(40,30,40,.85)';
  g.lineWidth = U / 22; g.strokeStyle = OL; g.lineJoin = 'round';
  const rr = (x, y, w, h, r, fill) => { g.fillStyle = fill; g.beginPath(); g.roundRect(x * U, y * U, w * U, h * U, r * U); g.fill(); g.stroke(); };
  // 阴影
  g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(U * 0.5, U * 1.42, U * 0.27, U * 0.07, 0, 0, Math.PI * 2); g.fill();
  const step = frame === 1 ? -1 : frame === 2 ? 1 : 0;
  const side = dir === 1 || dir === 2;
  // 腿
  if (side) {
    rr(0.4 + step * 0.06, 1.1, 0.12, 0.28 - (step ? 0.02 : 0), 0.05, pants);
    rr(0.48 - step * 0.06, 1.1, 0.12, 0.28, 0.05, dk(pants, 0.15));
  } else {
    rr(0.36, 1.1 - (step < 0 ? 0.05 : 0), 0.12, 0.28, 0.05, pants);
    rr(0.52, 1.1 - (step > 0 ? 0.05 : 0), 0.12, 0.28, 0.05, pants);
  }
  // 鞋
  g.fillStyle = look.shoes || '#3a3a48';
  if (!side) { g.fillRect(U * 0.36, U * (1.32 - (step < 0 ? 0.05 : 0)), U * 0.12, U * 0.06); g.fillRect(U * 0.52, U * (1.32 - (step > 0 ? 0.05 : 0)), U * 0.12, U * 0.06); }
  // 手臂
  const sw = step * 0.06;
  if (!side) {
    rr(0.2, 0.86 + sw, 0.12, 0.26, 0.06, look.coat || shirt);
    rr(0.68, 0.86 - sw, 0.12, 0.26, 0.06, look.coat || shirt);
  }
  // 身体
  const bg = g.createLinearGradient(U * 0.3, 0, U * 0.7, 0); bg.addColorStop(0, lt(shirt, 0.15)); bg.addColorStop(1, dk(shirt, 0.12));
  rr(0.29, 0.8, 0.42, 0.38, 0.12, bg);
  if (look.coat) { g.fillStyle = look.coat; g.fillRect(U * 0.3, U * 0.82, U * 0.1, U * 0.34); g.fillRect(U * 0.6, U * 0.82, U * 0.1, U * 0.34); }
  if (dir === 0 && look.badge) { g.fillStyle = look.badge; g.beginPath(); g.arc(U * 0.5, U * 0.95, U * 0.05, 0, Math.PI * 2); g.fill(); }
  if (side) rr(dir === 1 ? 0.42 + sw : 0.46 - sw, 0.86, 0.12, 0.26, 0.06, look.coat || dk(shirt, 0.05));
  // 头
  const hg = g.createRadialGradient(U * 0.42, U * 0.48, U * 0.05, U * 0.5, U * 0.56, U * 0.32);
  hg.addColorStop(0, lt(skin, 0.3)); hg.addColorStop(1, skin);
  g.fillStyle = hg; g.beginPath(); g.arc(U * 0.5, U * 0.56, U * 0.29, 0, Math.PI * 2); g.fill(); g.stroke();
  // 头发
  g.fillStyle = hair;
  const hairPath = () => {
    g.beginPath();
    if (dir === 3) { g.arc(U * 0.5, U * 0.56, U * 0.29, 0, Math.PI * 2); }
    else {
      g.arc(U * 0.5, U * 0.54, U * 0.3, Math.PI * 1.0, Math.PI * 2.0);
      if (dir === 0) { g.lineTo(U * 0.78, U * 0.6); g.quadraticCurveTo(U * 0.6, U * 0.42, U * 0.5, U * 0.46); g.quadraticCurveTo(U * 0.38, U * 0.42, U * 0.22, U * 0.6); }
      else if (dir === 1) { g.lineTo(U * 0.8, U * 0.72); g.lineTo(U * 0.62, U * 0.66); g.quadraticCurveTo(U * 0.45, U * 0.44, U * 0.24, U * 0.52); }
      else { g.quadraticCurveTo(U * 0.55, U * 0.44, U * 0.38, U * 0.66); g.lineTo(U * 0.2, U * 0.72); }
    }
    g.closePath();
  };
  if (look.style === 'long') { g.beginPath(); g.roundRect(U * 0.2, U * 0.5, U * 0.6, U * 0.42, U * 0.12); g.fill(); g.stroke(); }
  if (look.style !== 'bald') { hairPath(); g.fill(); g.stroke(); }
  if (look.style === 'spiky' && dir !== 3) {
    g.beginPath(); g.moveTo(U * 0.28, U * 0.36); g.lineTo(U * 0.34, U * 0.18); g.lineTo(U * 0.44, U * 0.3); g.lineTo(U * 0.52, U * 0.14); g.lineTo(U * 0.6, U * 0.3); g.lineTo(U * 0.7, U * 0.2); g.lineTo(U * 0.74, U * 0.38); g.closePath(); g.fill(); g.stroke();
  }
  if (look.style === 'bun') { g.beginPath(); g.arc(U * 0.5, U * 0.24, U * 0.11, 0, Math.PI * 2); g.fill(); g.stroke(); }
  if (look.style === 'pony' && dir !== 0) { g.beginPath(); g.ellipse(U * (dir === 1 ? 0.8 : dir === 2 ? 0.2 : 0.5), U * 0.66, U * 0.08, U * 0.16, 0, 0, Math.PI * 2); g.fill(); g.stroke(); }
  // 帽子
  if (look.hat) {
    g.fillStyle = look.hat;
    g.beginPath(); g.arc(U * 0.5, U * 0.46, U * 0.3, Math.PI, Math.PI * 2); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = dk(look.hat, 0.2);
    if (dir === 0) { g.beginPath(); g.ellipse(U * 0.5, U * 0.46, U * 0.3, U * 0.06, 0, 0, Math.PI * 2); g.fill(); g.stroke(); }
    else if (dir === 1) { g.beginPath(); g.ellipse(U * 0.26, U * 0.47, U * 0.18, U * 0.05, 0, 0, Math.PI * 2); g.fill(); g.stroke(); }
    else if (dir === 2) { g.beginPath(); g.ellipse(U * 0.74, U * 0.47, U * 0.18, U * 0.05, 0, 0, Math.PI * 2); g.fill(); g.stroke(); }
    g.fillStyle = '#fff'; if (dir !== 3) { g.beginPath(); g.arc(U * (dir === 1 ? 0.42 : dir === 2 ? 0.58 : 0.5), U * 0.34, U * 0.05, 0, Math.PI * 2); g.fill(); }
  }
  // 脸
  if (dir !== 3) {
    g.fillStyle = '#2a2030';
    const ey = U * 0.62;
    const eye = (x) => { g.beginPath(); g.ellipse(U * x, ey, U * 0.035, U * 0.05, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(U * x - U * 0.01, ey - U * 0.02, U * 0.012, 0, Math.PI * 2); g.fill(); g.fillStyle = '#2a2030'; };
    if (dir === 0) { eye(0.4); eye(0.6); }
    else if (dir === 1) eye(0.36);
    else eye(0.64);
    g.fillStyle = 'rgba(255,120,140,.35)';
    if (dir === 0) { g.beginPath(); g.arc(U * 0.33, U * 0.7, U * 0.04, 0, Math.PI * 2); g.arc(U * 0.67, U * 0.7, U * 0.04, 0, Math.PI * 2); g.fill(); }
  }
  cache.set(key, c);
  return c;
}

const ROOF = { house: '#d0604a', center: '#e8485a', shop: '#3d7be0', lab: '#2fa8a0', gym: '#5a5ad0', tower: '#d8a030' };

export function buildingSprite(b) {
  const U = tileUnit();
  const key = 'b' + b.kind + b.w + b.h + (b.color || '') + (b.label || '') + U;
  if (cache.has(key)) return cache.get(key);
  const W = b.w * U, H = (b.h + 0.7) * U, top = 0.7 * U;
  const c = makeCanvas(W, H); const g = c.getContext('2d');
  const roof = b.color || ROOF[b.kind] || '#d0604a';
  const OL = '#3a2a30';
  g.lineJoin = 'round'; g.lineWidth = U / 18; g.strokeStyle = OL;
  // 投影
  g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(U * 0.15, H - U * 0.2, W - U * 0.1, U * 0.2);
  const wallTop = top + b.h * U * (b.kind === 'tower' ? 0.25 : 0.45);
  // 墙
  const wallC = b.kind === 'gym' ? '#eef0ff' : b.kind === 'tower' ? '#fff8e8' : b.kind === 'lab' ? '#f4fbff' : '#fff6e6';
  const wg = g.createLinearGradient(0, wallTop, 0, H); wg.addColorStop(0, wallC); wg.addColorStop(1, dk(wallC, 0.1));
  g.fillStyle = wg; g.beginPath(); g.rect(U * 0.1, wallTop, W - U * 0.2, H - wallTop - U * 0.05); g.fill(); g.stroke();
  // 屋顶
  const rg = g.createLinearGradient(0, 0, 0, wallTop); rg.addColorStop(0, lt(roof, 0.25)); rg.addColorStop(1, dk(roof, 0.15));
  g.fillStyle = rg;
  if (b.kind === 'gym') {
    g.beginPath(); g.moveTo(0, wallTop + U * 0.1); g.quadraticCurveTo(W / 2, -U * 0.2, W, wallTop + U * 0.1); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = U / 14;
    for (let i = 1; i < 5; i++) { g.beginPath(); g.moveTo(W * i / 5, wallTop); g.lineTo(W / 2, top * 0.6); g.stroke(); }
    g.strokeStyle = OL; g.lineWidth = U / 18;
  } else if (b.kind === 'tower') {
    g.beginPath(); g.moveTo(W * 0.1, wallTop); g.lineTo(W * 0.5, 0); g.lineTo(W * 0.9, wallTop); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = '#fff3a0'; g.beginPath(); g.arc(W * 0.5, wallTop * 0.55, U * 0.35, 0, Math.PI * 2); g.fill(); g.stroke();
  } else {
    g.beginPath(); g.moveTo(-U * 0.05, wallTop + U * 0.15); g.lineTo(U * 0.4, top - U * 0.3); g.lineTo(W - U * 0.4, top - U * 0.3); g.lineTo(W + U * 0.05, wallTop + U * 0.15); g.closePath(); g.fill(); g.stroke();
    g.strokeStyle = 'rgba(0,0,0,.15)'; g.lineWidth = U / 24;
    for (let y = top; y < wallTop; y += U * 0.3) { g.beginPath(); g.moveTo(U * 0.2, y); g.lineTo(W - U * 0.2, y); g.stroke(); }
    g.strokeStyle = OL; g.lineWidth = U / 18;
    g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(U * 0.5, top - U * 0.22, W - U, U * 0.08);
  }
  // 窗户
  const winY = wallTop + U * 0.25;
  const wins = b.kind === 'house' ? [0.22, 0.78] : b.kind === 'center' || b.kind === 'shop' ? [0.18, 0.82] : [0.15, 0.32, 0.68, 0.85];
  if (b.h * U + top - winY > U * 0.9) wins.forEach(x => {
    g.fillStyle = '#9fd8ff'; g.fillRect(W * x - U * 0.3, winY, U * 0.6, U * 0.5); g.strokeRect(W * x - U * 0.3, winY, U * 0.6, U * 0.5);
    g.strokeStyle = '#fff'; g.lineWidth = U / 24; g.beginPath(); g.moveTo(W * x, winY); g.lineTo(W * x, winY + U * 0.5); g.stroke();
    g.strokeStyle = OL; g.lineWidth = U / 18;
  });
  // 门
  const dx = (b.door != null ? b.door : Math.floor(b.w / 2)) * U;
  g.fillStyle = b.kind === 'center' || b.kind === 'shop' || b.kind === 'lab' ? '#bfe8ff' : '#8a5a30';
  g.beginPath(); g.roundRect(dx + U * 0.15, H - U * 1.0, U * 0.7, U * 0.95, [U * 0.2, U * 0.2, 0, 0]); g.fill(); g.stroke();
  if (b.kind === 'center' || b.kind === 'shop' || b.kind === 'lab') { g.beginPath(); g.moveTo(dx + U * 0.5, H - U * 1.0); g.lineTo(dx + U * 0.5, H - U * 0.05); g.stroke(); }
  // 招牌
  const label = b.label || { center: '幻兽中心', shop: '友好商店', lab: '星野研究所', gym: '道馆', tower: '冠军之塔' }[b.kind];
  if (label) {
    const sy = b.kind === 'gym' ? top + U * 0.2 : wallTop - U * 0.1;
    const fs = U * 0.36;
    g.font = `bold ${fs}px "PingFang SC","Microsoft YaHei",sans-serif`;
    const tw = g.measureText(label).width + U * 0.5;
    g.fillStyle = b.kind === 'center' ? '#ffffff' : b.kind === 'shop' ? '#ffffff' : b.kind === 'gym' ? '#ffcf3a' : '#ffffff';
    g.beginPath(); g.roundRect(W / 2 - tw / 2, sy, tw, fs * 1.4, U * 0.15); g.fill(); g.stroke();
    g.fillStyle = b.kind === 'center' ? '#e8485a' : b.kind === 'shop' ? '#3d7be0' : '#3a2a50';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(label, W / 2, sy + fs * 0.72);
  }
  if (b.kind === 'center') {
    const cx = W / 2, cy = top - U * 0.05;
    g.fillStyle = '#fff'; g.beginPath(); g.arc(cx, cy, U * 0.32, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = '#e8485a'; g.fillRect(cx - U * 0.06, cy - U * 0.2, U * 0.12, U * 0.4); g.fillRect(cx - U * 0.2, cy - U * 0.06, U * 0.4, U * 0.12);
  }
  if (b.kind === 'gym' && b.emblem) {
    const cx = W / 2, cy = wallTop + U * 0.55;
    g.fillStyle = b.emblem; g.beginPath(); g.arc(cx, cy, U * 0.4, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(cx, cy, U * 0.16, 0, Math.PI * 2); g.fill();
  }
  cache.set(key, c);
  return c;
}

export function objectSprite(kind) {
  const U = tileUnit();
  const key = 'o' + kind + U;
  if (cache.has(key)) return cache.get(key);
  const c = makeCanvas(U, U); const g = c.getContext('2d');
  g.lineWidth = U / 20; g.strokeStyle = '#2a2030';
  if (kind === 'item') {
    g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(U / 2, U * 0.78, U * 0.22, U * 0.06, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#ff4f4f'; g.beginPath(); g.arc(U / 2, U * 0.55, U * 0.22, Math.PI, 0); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(U / 2, U * 0.55, U * 0.22, 0, Math.PI); g.fill();
    g.beginPath(); g.arc(U / 2, U * 0.55, U * 0.22, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(U * 0.28, U * 0.55); g.lineTo(U * 0.72, U * 0.55); g.stroke();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(U / 2, U * 0.55, U * 0.07, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(U * 0.42, U * 0.44, U * 0.05, 0, Math.PI * 2); g.fill();
  } else if (kind === 'sign') {
    g.fillStyle = '#7a4a2a'; g.fillRect(U * 0.45, U * 0.5, U * 0.1, U * 0.42);
    g.fillStyle = '#c88a52'; g.beginPath(); g.roundRect(U * 0.12, U * 0.16, U * 0.76, U * 0.44, U * 0.06); g.fill(); g.stroke();
    g.strokeStyle = '#8a5a30'; g.beginPath(); g.moveTo(U * 0.22, U * 0.3); g.lineTo(U * 0.78, U * 0.3); g.moveTo(U * 0.22, U * 0.44); g.lineTo(U * 0.66, U * 0.44); g.stroke();
  } else if (kind === 'den') {
    g.fillStyle = '#6a5a7a'; g.beginPath(); g.ellipse(U / 2, U * 0.6, U * 0.42, U * 0.24, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = '#3a2a4a'; g.beginPath(); g.ellipse(U / 2, U * 0.6, U * 0.28, U * 0.14, 0, 0, Math.PI * 2); g.fill();
    [[0.15, 0.5], [0.85, 0.5], [0.3, 0.78], [0.7, 0.78]].forEach(([x, y]) => { g.fillStyle = '#9a8ab0'; g.beginPath(); g.arc(U * x, U * y, U * 0.08, 0, Math.PI * 2); g.fill(); g.stroke(); });
  } else if (kind === 'altar') {
    g.fillStyle = '#d6d2ea'; g.beginPath(); g.roundRect(U * 0.1, U * 0.4, U * 0.8, U * 0.5, U * 0.08); g.fill(); g.stroke();
    g.fillStyle = '#7ff6ff'; g.beginPath(); g.moveTo(U / 2, U * 0.05); g.lineTo(U * 0.66, U * 0.3); g.lineTo(U / 2, U * 0.55); g.lineTo(U * 0.34, U * 0.3); g.closePath(); g.fill(); g.stroke();
  }
  cache.set(key, c);
  return c;
}
