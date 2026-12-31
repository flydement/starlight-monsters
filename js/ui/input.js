// 输入：虚拟摇杆 + A/B 按钮 + 键盘
export const Input = {
  dir: -1,          // 0下 1左 2右 3上 -1无
  run: false,
  _pressed: new Set(),
  press(k) { this._pressed.add(k); },
  take(k) { if (this._pressed.has(k)) { this._pressed.delete(k); return true; } return false; },
  clear() { this._pressed.clear(); },
};

const KEYMAP = {
  ArrowDown: 0, s: 0, S: 0, ArrowLeft: 1, a: 1, A: 1, ArrowRight: 2, d: 2, D: 2, ArrowUp: 3, w: 3, W: 3,
};
const held = [];

export function initInput() {
  window.addEventListener('keydown', e => {
    if (e.target && e.target.tagName === 'INPUT') return;
    if (e.key in KEYMAP) { const d = KEYMAP[e.key]; if (!held.includes(d)) held.push(d); Input.dir = held[held.length - 1]; e.preventDefault(); }
    if (e.key === 'z' || e.key === 'Z' || e.key === 'Enter' || e.key === ' ') { Input.press('A'); e.preventDefault(); }
    if (e.key === 'x' || e.key === 'X' || e.key === 'Escape' || e.key === 'Backspace') { Input.press('B'); Input.run = true; }
    if (e.key === 'Shift') Input.run = true;
    if (e.key === 'm' || e.key === 'M' || e.key === 'Tab') { Input.press('MENU'); e.preventDefault(); }
  });
  window.addEventListener('keyup', e => {
    if (e.key in KEYMAP) { const d = KEYMAP[e.key]; const i = held.indexOf(d); if (i >= 0) held.splice(i, 1); Input.dir = held.length ? held[held.length - 1] : -1; }
    if (e.key === 'x' || e.key === 'X' || e.key === 'Escape' || e.key === 'Shift' || e.key === 'Backspace') Input.run = false;
  });
  window.addEventListener('blur', () => { held.length = 0; Input.dir = -1; Input.run = false; });

  // 虚拟摇杆
  const pad = document.getElementById('joy');
  const knob = document.getElementById('joy-knob');
  let pid = null, cx = 0, cy = 0;
  const R = () => pad.clientWidth / 2;
  const upd = (x, y) => {
    let dx = x - cx, dy = y - cy;
    const d = Math.hypot(dx, dy), r = R() * 0.6;
    if (d > r) { dx = dx / d * r; dy = dy / d * r; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    if (d < 12) { Input.dir = -1; return; }
    Input.dir = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 1 : 2) : (dy < 0 ? 3 : 0);
    Input.run = d > R() * 0.95 || Input.bHeld;
  };
  pad.addEventListener('pointerdown', e => {
    pid = e.pointerId; pad.setPointerCapture(pid);
    const r = pad.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2;
    upd(e.clientX, e.clientY); e.preventDefault();
  });
  pad.addEventListener('pointermove', e => { if (e.pointerId === pid) upd(e.clientX, e.clientY); });
  const end = e => { if (e.pointerId !== pid) return; pid = null; knob.style.transform = ''; Input.dir = -1; Input.run = !!Input.bHeld; };
  pad.addEventListener('pointerup', end); pad.addEventListener('pointercancel', end);

  const btn = (id, key) => {
    const el = document.getElementById(id);
    el.addEventListener('pointerdown', e => {
      e.preventDefault(); el.classList.add('down'); Input.press(key);
      if (key === 'B') { Input.bHeld = true; Input.run = true; }
      if (navigator.vibrate) try { navigator.vibrate(8); } catch (_) { /* ignore */ }
    });
    const up = () => { el.classList.remove('down'); if (key === 'B') { Input.bHeld = false; Input.run = false; } };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('pointerleave', up);
  };
  btn('btn-a', 'A'); btn('btn-b', 'B'); btn('btn-menu', 'MENU');
  document.addEventListener('contextmenu', e => e.preventDefault());
}
