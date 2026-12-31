// 地图图块绘制（Canvas 程序化绘制，按尺寸缓存）
import { lt, dk } from './color.js';

export const SOLID = new Set(['T', 'w', 'F', 'r', 'x', 'L', 'W', 'k', 'P', 'q', 't', 'v', 'y', 'C', 'I', 'Y', 'U', 'h', 'N', 'K']);
export const GRASS = new Set(['G', 'H', 'Q']);
export const TALL = new Set(['T', 'Y']); // 需要上方延伸绘制的树木

const cache = new Map();
let U = 32;
export function setTileSize(u) { if (u !== U) { U = u; cache.clear(); } }

export function hash(x, y, s = 0) {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
function rng(seed) { let s = seed * 9301 + 49297; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }

function mk(w = U, h = U) { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; }

const GRASS_A = '#86d45f', GRASS_B = '#73c450';

function grassBase(g, v, a = GRASS_A, b = GRASS_B) {
  const grd = g.createLinearGradient(0, 0, U, U);
  grd.addColorStop(0, a); grd.addColorStop(1, b);
  g.fillStyle = grd; g.fillRect(0, 0, U, U);
  const r = rng(v * 7 + 3);
  for (let i = 0; i < 7; i++) {
    const x = r() * U, y = r() * U;
    g.strokeStyle = dk(b, 0.18); g.lineWidth = U / 28;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x - U * 0.03, y - U * 0.09); g.moveTo(x, y); g.lineTo(x + U * 0.04, y - U * 0.08); g.stroke();
  }
  for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(r() * U, r() * U, U / 22, U / 22); }
}

function tallGrass(g, v, base = '#4fae3e', hi = '#8ee06a', bg = [GRASS_A, GRASS_B], frame = 0) {
  grassBase(g, v, bg[0], bg[1]);
  const rows = 3;
  for (let row = 0; row < rows; row++) {
    for (let i = 0; i < 4; i++) {
      const cx = (i + 0.5 + (row % 2) * 0.5) * U / 4 - U * 0.06, by = U * (0.42 + row * 0.24);
      const sway = (frame ? 1 : -1) * U * 0.015;
      g.fillStyle = dk(base, 0.15 - row * 0.05);
      g.beginPath();
      g.moveTo(cx - U * 0.11, by);
      g.quadraticCurveTo(cx - U * 0.09, by - U * 0.2, cx - U * 0.05 + sway, by - U * 0.32);
      g.quadraticCurveTo(cx - U * 0.03, by - U * 0.14, cx, by - U * 0.12);
      g.quadraticCurveTo(cx + U * 0.03, by - U * 0.26, cx + U * 0.07 + sway, by - U * 0.36);
      g.quadraticCurveTo(cx + U * 0.07, by - U * 0.16, cx + U * 0.12, by);
      g.closePath(); g.fill();
      g.strokeStyle = hi; g.lineWidth = U / 40;
      g.beginPath(); g.moveTo(cx + U * 0.02, by - U * 0.04); g.quadraticCurveTo(cx + U * 0.04, by - U * 0.18, cx + U * 0.065 + sway, by - U * 0.3); g.stroke();
    }
  }
}

function tree(g, v, snow = false) {
  // 画布高度 1.5U，树冠延伸到上方
  const W = U, H = U * 1.5, oy = U * 0.5;
  g.fillStyle = 'rgba(0,0,0,.2)';
  g.beginPath(); g.ellipse(W / 2, oy + U * 0.88, U * 0.4, U * 0.12, 0, 0, Math.PI * 2); g.fill();
  const tr = g.createLinearGradient(W * 0.4, 0, W * 0.6, 0); tr.addColorStop(0, '#7a4a2a'); tr.addColorStop(1, '#5a3418');
  g.fillStyle = tr; g.fillRect(W * 0.41, oy + U * 0.45, W * 0.18, U * 0.42);
  const leaf = v > 0.5 ? ['#3f9a46', '#2f7a3a', '#6cc45e'] : ['#4aa64a', '#327f38', '#7fd468'];
  const blobs = [[0.5, 0.1, 0.36], [0.27, 0.36, 0.28], [0.73, 0.36, 0.28], [0.5, 0.42, 0.3]];
  // 阴影层
  g.fillStyle = leaf[1];
  blobs.forEach(([x, y, r]) => { g.beginPath(); g.arc(W * x, oy + U * y + U * 0.04, U * r, 0, Math.PI * 2); g.fill(); });
  blobs.forEach(([x, y, r]) => {
    const gr = g.createRadialGradient(W * x - U * r * 0.4, oy + U * y - U * r * 0.5, U * r * 0.1, W * x, oy + U * y, U * r);
    gr.addColorStop(0, leaf[2]); gr.addColorStop(1, leaf[0]);
    g.fillStyle = gr; g.beginPath(); g.arc(W * x, oy + U * y, U * r * 0.94, 0, Math.PI * 2); g.fill();
  });
  g.fillStyle = 'rgba(255,255,255,.25)';
  g.beginPath(); g.ellipse(W * 0.4, oy - U * 0.05, U * 0.1, U * 0.05, -0.5, 0, Math.PI * 2); g.fill();
  if (snow) {
    g.fillStyle = '#f4fbff';
    g.beginPath(); g.ellipse(W * 0.5, oy - U * 0.12, U * 0.26, U * 0.1, 0, Math.PI, 0); g.fill();
  }
}

function pine(g, v) {
  const W = U, oy = U * 0.5;
  g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(W / 2, oy + U * 0.88, U * 0.36, U * 0.1, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#5a3418'; g.fillRect(W * 0.44, oy + U * 0.62, W * 0.12, U * 0.26);
  const layers = [[0.66, 0.44], [0.34, 0.36], [0.04, 0.26]];
  layers.forEach(([y, r], i) => {
    g.fillStyle = i % 2 ? '#2b6e4a' : '#2f7a52';
    g.beginPath(); g.moveTo(W / 2, oy + U * (y - 0.42)); g.lineTo(W / 2 + U * r, oy + U * (y + 0.06)); g.lineTo(W / 2 - U * r, oy + U * (y + 0.06)); g.closePath(); g.fill();
    g.fillStyle = '#f4fbff';
    g.beginPath(); g.moveTo(W / 2, oy + U * (y - 0.42)); g.lineTo(W / 2 + U * r * 0.55, oy + U * (y - 0.18)); g.lineTo(W / 2, oy + U * (y - 0.24)); g.lineTo(W / 2 - U * r * 0.55, oy + U * (y - 0.18)); g.closePath(); g.fill();
  });
}

function water(g, mask, frame, lava = false) {
  const grd = g.createLinearGradient(0, 0, 0, U);
  if (lava) { grd.addColorStop(0, '#ff8a2a'); grd.addColorStop(1, '#e8501a'); }
  else { grd.addColorStop(0, '#5ab8f0'); grd.addColorStop(1, '#3e98e0'); }
  g.fillStyle = grd; g.fillRect(0, 0, U, U);
  g.strokeStyle = lava ? 'rgba(255,240,140,.7)' : 'rgba(255,255,255,.55)'; g.lineWidth = U / 22; g.lineCap = 'round';
  const off = (frame / 4) * U;
  for (let i = 0; i < 2; i++) {
    const y = U * (0.3 + i * 0.42), x = ((off + i * U * 0.5) % U);
    g.beginPath(); g.moveTo(x - U * 0.15, y); g.quadraticCurveTo(x, y - U * 0.08, x + U * 0.15, y); g.stroke();
  }
  if (lava) {
    g.fillStyle = 'rgba(80,30,20,.45)';
    const r = rng(frame + 11); for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(r() * U, r() * U, U * 0.12, U * 0.06, 0, 0, Math.PI * 2); g.fill(); }
  }
  // 岸边
  const edge = lava ? '#3a2a2a' : '#e8f6ff', e2 = lava ? '#6a4a3a' : '#9fd8f8';
  const t = U * 0.12;
  g.fillStyle = e2;
  if (mask & 1) g.fillRect(0, 0, U, t * 1.6);
  if (mask & 2) g.fillRect(U - t * 1.6, 0, t * 1.6, U);
  if (mask & 4) g.fillRect(0, U - t * 1.6, U, t * 1.6);
  if (mask & 8) g.fillRect(0, 0, t * 1.6, U);
  g.fillStyle = edge;
  if (mask & 1) g.fillRect(0, 0, U, t * 0.7);
  if (mask & 2) g.fillRect(U - t * 0.7, 0, t * 0.7, U);
  if (mask & 4) g.fillRect(0, U - t * 0.7, U, t * 0.7);
  if (mask & 8) g.fillRect(0, 0, t * 0.7, U);
}

function pathTile(g, v, mask, colA = '#e8cf98', colB = '#d9bb80', bg = 'grass') {
  if (bg === 'grass') grassBase(g, v); else if (bg === 'snow') snowBase(g, v); else ashBase(g, v);
  const r = U * 0.22;
  g.fillStyle = colA;
  // 圆角：与非道路相邻的边缩进
  const n = !(mask & 1), e = !(mask & 2), s = !(mask & 4), w = !(mask & 8);
  const inset = U * 0.08;
  const x0 = w ? inset : 0, y0 = n ? inset : 0, x1 = e ? U - inset : U, y1 = s ? U - inset : U;
  g.beginPath();
  g.moveTo(x0 + (n && w ? r : 0), y0);
  g.lineTo(x1 - (n && e ? r : 0), y0); if (n && e) g.quadraticCurveTo(x1, y0, x1, y0 + r);
  g.lineTo(x1, y1 - (s && e ? r : 0)); if (s && e) g.quadraticCurveTo(x1, y1, x1 - r, y1);
  g.lineTo(x0 + (s && w ? r : 0), y1); if (s && w) g.quadraticCurveTo(x0, y1, x0, y1 - r);
  g.lineTo(x0, y0 + (n && w ? r : 0)); if (n && w) g.quadraticCurveTo(x0, y0, x0 + r, y0);
  g.closePath(); g.fill();
  const q = rng(v * 13 + 1);
  g.fillStyle = colB;
  for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(U * (0.15 + q() * 0.7), U * (0.15 + q() * 0.7), U * 0.03, 0, Math.PI * 2); g.fill(); }
}

function snowBase(g, v) {
  const grd = g.createLinearGradient(0, 0, U, U); grd.addColorStop(0, '#f4fbff'); grd.addColorStop(1, '#dcecf8');
  g.fillStyle = grd; g.fillRect(0, 0, U, U);
  const r = rng(v * 5 + 9); g.fillStyle = '#c4dcef';
  for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(r() * U, r() * U, U * 0.08, U * 0.03, 0, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = '#fff'; for (let i = 0; i < 3; i++) g.fillRect(r() * U, r() * U, U / 20, U / 20);
}
function ashBase(g, v) {
  const grd = g.createLinearGradient(0, 0, U, U); grd.addColorStop(0, '#8a7468'); grd.addColorStop(1, '#76625a');
  g.fillStyle = grd; g.fillRect(0, 0, U, U);
  const r = rng(v * 3 + 5); g.fillStyle = '#5e4c46';
  for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(r() * U, r() * U, U * 0.025, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = 'rgba(255,140,60,.35)'; if (v > 0.7) { g.beginPath(); g.arc(U * 0.6, U * 0.4, U * 0.04, 0, Math.PI * 2); g.fill(); }
}
function sandBase(g, v) {
  const grd = g.createLinearGradient(0, 0, U, U); grd.addColorStop(0, '#f6e4b0'); grd.addColorStop(1, '#ecd498');
  g.fillStyle = grd; g.fillRect(0, 0, U, U);
  const r = rng(v * 11 + 2); g.fillStyle = '#d8bc7a';
  for (let i = 0; i < 6; i++) g.fillRect(r() * U, r() * U, U / 24, U / 24);
}
function pave(g, v, a = '#d9d4cc', b = '#c4beb4') {
  g.fillStyle = a; g.fillRect(0, 0, U, U);
  g.strokeStyle = b; g.lineWidth = U / 24;
  g.strokeRect(U * 0.02, U * 0.02, U * 0.46, U * 0.46); g.strokeRect(U * 0.52, U * 0.02, U * 0.46, U * 0.46);
  g.strokeRect(U * 0.02, U * 0.52, U * 0.46, U * 0.46); g.strokeRect(U * 0.52, U * 0.52, U * 0.46, U * 0.46);
  g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(U * 0.06, U * 0.06, U * 0.2, U * 0.05);
}
function floor(g, v) {
  g.fillStyle = '#e6c393'; g.fillRect(0, 0, U, U);
  g.strokeStyle = '#c9a272'; g.lineWidth = U / 30;
  for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(0, i * U / 4); g.lineTo(U, i * U / 4); g.stroke(); }
  g.beginPath(); g.moveTo(U * (v > 0.5 ? 0.3 : 0.7), 0); g.lineTo(U * (v > 0.5 ? 0.3 : 0.7), U / 4); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.15)'; g.fillRect(0, U * 0.52, U, U * 0.05);
}

function draw(ch, v, mask, frame) {
  const tall = TALL.has(ch);
  const c = mk(U, tall ? U * 1.5 : U);
  const g = c.getContext('2d');
  switch (ch) {
    case 'g': case 'x': grassBase(g, v); break;
    case 'G': tallGrass(g, v, '#4fae3e', '#8ee06a', [GRASS_A, GRASS_B], frame); break;
    case 'H': snowBase(g, v); tallGrass_snow(g, v, frame); break;
    case 'Q': ashBase(g, v); tallGrass_ash(g, v, frame); break;
    case 'T': tree(g, v); break;
    case 'Y': pine(g, v); break;
    case 'w': water(g, mask, frame); break;
    case 'L': water(g, mask, frame, true); break;
    case 'p': pathTile(g, v, mask); break;
    case 'e': pathTile(g, v, mask, '#cfd9e4', '#b8c6d6', 'snow'); break;
    case 'j': pathTile(g, v, mask, '#5e4c46', '#4a3a36', 'ash'); break;
    case 'f': {
      grassBase(g, v);
      const cols = v > 0.66 ? ['#ff6b8a', '#fff'] : v > 0.33 ? ['#ffd23f', '#fff'] : ['#ff9ad6', '#fff6b0'];
      [[0.25, 0.3], [0.7, 0.25], [0.45, 0.7], [0.8, 0.72]].forEach(([x, y], i) => {
        const sw = frame ? U * 0.02 : -U * 0.02;
        g.strokeStyle = '#3e9a3a'; g.lineWidth = U / 30; g.beginPath(); g.moveTo(U * x, U * y + U * 0.12); g.lineTo(U * x + sw, U * y); g.stroke();
        g.fillStyle = cols[i % 2 ? 1 : 0];
        for (let k = 0; k < 5; k++) { const a = k / 5 * Math.PI * 2; g.beginPath(); g.arc(U * x + sw + Math.cos(a) * U * 0.05, U * y + Math.sin(a) * U * 0.05, U * 0.045, 0, Math.PI * 2); g.fill(); }
        g.fillStyle = '#ffb02e'; g.beginPath(); g.arc(U * x + sw, U * y, U * 0.035, 0, Math.PI * 2); g.fill();
      });
      break;
    }
    case 'F': {
      grassBase(g, v);
      g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(0, U * 0.78, U, U * 0.08);
      g.fillStyle = '#fff4e0'; g.strokeStyle = '#a8865a'; g.lineWidth = U / 28;
      [[0.04, 0.3, 0.92, 0.12], [0.04, 0.56, 0.92, 0.12]].forEach(([x, y, w, h]) => { g.fillRect(U * x, U * y, U * w, U * h); g.strokeRect(U * x, U * y, U * w, U * h); });
      [0.12, 0.72].forEach(x => { g.fillRect(U * x, U * 0.18, U * 0.16, U * 0.64); g.strokeRect(U * x, U * 0.18, U * 0.16, U * 0.64); });
      break;
    }
    case 'h': {
      grassBase(g, v);
      const gr = g.createLinearGradient(0, 0, 0, U); gr.addColorStop(0, '#5cbf5a'); gr.addColorStop(1, '#2f7a3a');
      g.fillStyle = gr; g.beginPath(); g.roundRect(U * 0.02, U * 0.1, U * 0.96, U * 0.84, U * 0.2); g.fill();
      g.fillStyle = 'rgba(255,255,255,.2)'; g.beginPath(); g.ellipse(U * 0.35, U * 0.28, U * 0.2, U * 0.07, 0, 0, Math.PI * 2); g.fill();
      break;
    }
    case 'r': case 'I': {
      if (ch === 'I') snowBase(g, v); else grassBase(g, v);
      g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(U / 2, U * 0.82, U * 0.4, U * 0.12, 0, 0, Math.PI * 2); g.fill();
      const gr = g.createRadialGradient(U * 0.38, U * 0.35, U * 0.05, U * 0.5, U * 0.55, U * 0.5);
      if (ch === 'I') { gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#7fc8f0'); } else { gr.addColorStop(0, '#d8d2c8'); gr.addColorStop(1, '#8a8478'); }
      g.fillStyle = gr;
      g.beginPath(); g.moveTo(U * 0.12, U * 0.8); g.lineTo(U * 0.08, U * 0.5); g.lineTo(U * 0.3, U * 0.18); g.lineTo(U * 0.66, U * 0.14); g.lineTo(U * 0.9, U * 0.42); g.lineTo(U * 0.9, U * 0.78); g.closePath(); g.fill();
      g.strokeStyle = ch === 'I' ? '#4a90c0' : '#5e584e'; g.lineWidth = U / 22; g.stroke();
      break;
    }
    case 's': sandBase(g, v); break;
    case 'S': snowBase(g, v); break;
    case 'a': ashBase(g, v); break;
    case 'b': {
      water(g, 0, frame);
      g.fillStyle = '#b07a48'; g.fillRect(0, 0, U, U);
      g.strokeStyle = '#7a5028'; g.lineWidth = U / 24;
      for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * U / 4, 0); g.lineTo(i * U / 4, U); g.stroke(); }
      g.fillStyle = '#8a5a30'; g.fillRect(0, 0, U, U * 0.08); g.fillRect(0, U * 0.92, U, U * 0.08);
      break;
    }
    case 'c': pave(g, v); break;
    case 'z': pave(g, v, '#bcd0e0', '#a2b8cc'); break;
    case 'o': floor(g, v); break;
    case 'A': {
      g.fillStyle = '#7fc06a'; g.fillRect(0, 0, U, U);
      g.fillStyle = 'rgba(255,255,255,.08)'; if ((mask & 16)) g.fillRect(0, 0, U, U);
      break;
    }
    case 'R': {
      floor(g, v); g.fillStyle = '#c8303a'; g.fillRect(U * 0.08, 0, U * 0.84, U);
      g.fillStyle = '#ffcf3a'; g.fillRect(U * 0.12, 0, U * 0.04, U); g.fillRect(U * 0.84, 0, U * 0.04, U);
      break;
    }
    case 'm': {
      floor(g, v); g.fillStyle = '#4a7fd0'; g.beginPath(); g.roundRect(U * 0.08, U * 0.2, U * 0.84, U * 0.6, U * 0.1); g.fill();
      g.strokeStyle = '#fff'; g.lineWidth = U / 24; g.strokeRect(U * 0.16, U * 0.3, U * 0.68, U * 0.4);
      break;
    }
    case 'W': {
      const gr = g.createLinearGradient(0, 0, 0, U); gr.addColorStop(0, '#f6efe2'); gr.addColorStop(1, '#e2d6c0');
      g.fillStyle = gr; g.fillRect(0, 0, U, U);
      g.fillStyle = '#b89a72'; g.fillRect(0, U * 0.84, U, U * 0.16);
      g.fillStyle = '#d6c6a8'; g.fillRect(0, U * 0.4, U, U * 0.04);
      break;
    }
    case 'N': { // 窗户墙
      draw_into(g, 'W', v);
      g.fillStyle = '#9fd8ff'; g.fillRect(U * 0.2, U * 0.12, U * 0.6, U * 0.5);
      g.strokeStyle = '#fff'; g.lineWidth = U / 16; g.strokeRect(U * 0.2, U * 0.12, U * 0.6, U * 0.5);
      g.beginPath(); g.moveTo(U * 0.5, U * 0.12); g.lineTo(U * 0.5, U * 0.62); g.stroke();
      break;
    }
    case 'k': {
      floor(g, v);
      const gr = g.createLinearGradient(0, 0, 0, U); gr.addColorStop(0, '#ff8a8a'); gr.addColorStop(1, '#d04a5a');
      g.fillStyle = gr; g.fillRect(0, U * 0.25, U, U * 0.7);
      g.fillStyle = '#fff6f0'; g.fillRect(0, U * 0.15, U, U * 0.16);
      break;
    }
    case 'K': { // 商店柜台
      floor(g, v);
      const gr = g.createLinearGradient(0, 0, 0, U); gr.addColorStop(0, '#7fb0ff'); gr.addColorStop(1, '#3d6bd0');
      g.fillStyle = gr; g.fillRect(0, U * 0.25, U, U * 0.7);
      g.fillStyle = '#f0f6ff'; g.fillRect(0, U * 0.15, U, U * 0.16);
      break;
    }
    case 'P': {
      floor(g, v);
      g.fillStyle = '#5a6a80'; g.beginPath(); g.roundRect(U * 0.15, U * 0.1, U * 0.7, U * 0.82, U * 0.08); g.fill();
      const gr = g.createLinearGradient(0, U * 0.2, 0, U * 0.55); gr.addColorStop(0, '#9ff6ff'); gr.addColorStop(1, '#3dbbe0');
      g.fillStyle = gr; g.fillRect(U * 0.23, U * 0.18, U * 0.54, U * 0.36);
      g.fillStyle = '#ffcf3a'; g.fillRect(U * 0.3, U * 0.66, U * 0.4, U * 0.08);
      break;
    }
    case 'q': {
      draw_into(g, 'W', v);
      g.fillStyle = '#8a5a30'; g.fillRect(U * 0.04, U * 0.04, U * 0.92, U * 0.92);
      const cols = ['#e84a5a', '#3d8bff', '#ffcf3a', '#4ac46a', '#a060e0'];
      for (let row = 0; row < 3; row++) {
        g.fillStyle = '#5a3418'; g.fillRect(U * 0.08, U * (0.08 + row * 0.3), U * 0.84, U * 0.26);
        for (let i = 0; i < 6; i++) { g.fillStyle = cols[(i + row + Math.floor(v * 5)) % 5]; g.fillRect(U * (0.1 + i * 0.135), U * (0.11 + row * 0.3), U * 0.11, U * 0.22); }
      }
      break;
    }
    case 't': {
      floor(g, v);
      g.fillStyle = 'rgba(0,0,0,.15)'; g.fillRect(U * 0.1, U * 0.75, U * 0.8, U * 0.12);
      g.fillStyle = '#a8703e'; g.beginPath(); g.roundRect(U * 0.06, U * 0.2, U * 0.88, U * 0.56, U * 0.08); g.fill();
      g.fillStyle = '#c88a52'; g.beginPath(); g.roundRect(U * 0.06, U * 0.2, U * 0.88, U * 0.4, U * 0.08); g.fill();
      break;
    }
    case 'v': {
      floor(g, v);
      g.fillStyle = '#c86a3a'; g.beginPath(); g.moveTo(U * 0.28, U * 0.55); g.lineTo(U * 0.72, U * 0.55); g.lineTo(U * 0.64, U * 0.92); g.lineTo(U * 0.36, U * 0.92); g.closePath(); g.fill();
      g.fillStyle = '#3f9a46'; [[0.5, 0.3, 0.2], [0.34, 0.42, 0.15], [0.66, 0.42, 0.15]].forEach(([x, y, r]) => { g.beginPath(); g.arc(U * x, U * y, U * r, 0, Math.PI * 2); g.fill(); });
      break;
    }
    case 'y': {
      floor(g, v);
      g.fillStyle = '#7a4a2a'; g.fillRect(U * 0.08, U * 0.05, U * 0.84, U * 0.9);
      g.fillStyle = '#fff'; g.fillRect(U * 0.14, U * 0.1, U * 0.72, U * 0.3);
      g.fillStyle = '#5a9aff'; g.fillRect(U * 0.14, U * 0.4, U * 0.72, U * 0.5);
      break;
    }
    case 'C': {
      const gr = g.createLinearGradient(0, 0, 0, U); gr.addColorStop(0, '#b89a7a'); gr.addColorStop(1, '#8a6a4e');
      g.fillStyle = gr; g.fillRect(0, 0, U, U);
      g.strokeStyle = '#6e5038'; g.lineWidth = U / 20;
      g.beginPath(); g.moveTo(0, U * 0.35); g.lineTo(U * 0.4, U * 0.3); g.lineTo(U, U * 0.38); g.moveTo(0, U * 0.72); g.lineTo(U * 0.6, U * 0.68); g.lineTo(U, U * 0.74); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.15)'; g.fillRect(0, 0, U, U * 0.1);
      break;
    }
    case 'u': pave(g, v, '#9a96b8', '#7e7aa0'); break;
    case 'U': {
      pave(g, v, '#9a96b8', '#7e7aa0');
      const gr = g.createLinearGradient(U * 0.2, 0, U * 0.8, 0); gr.addColorStop(0, '#e8e6f6'); gr.addColorStop(1, '#a8a4c8');
      g.fillStyle = gr; g.fillRect(U * 0.22, U * 0.05, U * 0.56, U * 0.85);
      g.fillStyle = '#d6d2ea'; g.fillRect(U * 0.14, U * 0.02, U * 0.72, U * 0.12); g.fillRect(U * 0.14, U * 0.82, U * 0.72, U * 0.12);
      break;
    }
    default: grassBase(g, v);
  }
  return c;
}
function draw_into(g, ch, v) { g.drawImage(draw(ch, v, 0, 0), 0, 0); }
function tallGrass_snow(g, v, frame) {
  const c = mk(); const gg = c.getContext('2d');
  tallGrass(gg, v, '#7fb8c8', '#e8faff', ['#f4fbff', '#dcecf8'], frame);
  g.drawImage(c, 0, 0);
}
function tallGrass_ash(g, v, frame) {
  const c = mk(); const gg = c.getContext('2d');
  tallGrass(gg, v, '#a8603a', '#ffb070', ['#8a7468', '#76625a'], frame);
  g.drawImage(c, 0, 0);
}

const ANIM = new Set(['w', 'L', 'b']);
const SWAY = new Set(['G', 'H', 'Q', 'f']);
const MASKED = new Set(['w', 'L', 'p', 'e', 'j']);

export function tileCanvas(ch, x, y, map, t) {
  const v = Math.floor(hash(x, y) * 4) / 4;
  let mask = 0;
  if (MASKED.has(ch)) {
    const same = (xx, yy) => {
      const c = map.tileAt(xx, yy);
      if (ch === 'w' || ch === 'L') return c === ch || c === 'b' || c === null;
      return c === ch || c === null || c === 'b' || c === 'x';
    };
    if (ch === 'w' || ch === 'L') mask = (same(x, y - 1) ? 0 : 1) | (same(x + 1, y) ? 0 : 2) | (same(x, y + 1) ? 0 : 4) | (same(x - 1, y) ? 0 : 8);
    else mask = (same(x, y - 1) ? 1 : 0) | (same(x + 1, y) ? 2 : 0) | (same(x, y + 1) ? 4 : 0) | (same(x - 1, y) ? 8 : 0);
  }
  if (ch === 'A') mask = ((x + y) % 2) ? 16 : 0;
  const frame = ANIM.has(ch) ? Math.floor(t / 250) % 4 : SWAY.has(ch) ? Math.floor((t / 600) + hash(x, y, 2) * 2) % 2 : 0;
  const key = ch + v + ':' + mask + ':' + frame;
  let c = cache.get(key);
  if (!c) { c = draw(ch, v, mask, frame); cache.set(key, c); }
  return c;
}

// 草丛前景（遮住角色腿部）
export function grassFront(ch) {
  const key = 'front' + ch;
  if (cache.has(key)) return cache.get(key);
  const c = mk(U, U * 0.5); const g = c.getContext('2d');
  const base = ch === 'H' ? '#7fb8c8' : ch === 'Q' ? '#a8603a' : '#4fae3e';
  const hi = ch === 'H' ? '#e8faff' : ch === 'Q' ? '#ffb070' : '#8ee06a';
  for (let i = 0; i < 5; i++) {
    const cx = (i + 0.5) * U / 5, by = U * 0.5;
    g.fillStyle = dk(base, 0.05);
    g.beginPath(); g.moveTo(cx - U * 0.1, by); g.quadraticCurveTo(cx - U * 0.06, by - U * 0.22, cx - U * 0.02, by - U * 0.3); g.quadraticCurveTo(cx + U * 0.02, by - U * 0.14, cx + U * 0.1, by); g.closePath(); g.fill();
    g.strokeStyle = hi; g.lineWidth = U / 40; g.beginPath(); g.moveTo(cx, by - U * 0.04); g.lineTo(cx - U * 0.015, by - U * 0.24); g.stroke();
  }
  cache.set(key, c); return c;
}

export function tileUnit() { return U; }
export { mk as makeCanvas, lt as lighten };
