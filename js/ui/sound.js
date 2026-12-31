// WebAudio 合成音效与背景音乐（无外部音频文件）
let ctx = null, master = null, musicGain = null, sfxGain = null;
let current = null, timer = null, enabled = true;

function init() {
  if (ctx) return;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    musicGain = ctx.createGain(); musicGain.gain.value = 0.22; musicGain.connect(master);
    sfxGain = ctx.createGain(); sfxGain.gain.value = 0.5; sfxGain.connect(master);
  } catch (e) { ctx = null; }
}

function tone(freq, t, dur, type = 'square', vol = 0.3, dest = sfxGain, slide = 0) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(dest);
  o.start(t); o.stop(t + dur + 0.02);
}
function noise(t, dur, vol = 0.3) {
  if (!ctx) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const s = ctx.createBufferSource(); s.buffer = buf;
  const g = ctx.createGain(); g.gain.value = vol;
  s.connect(g); g.connect(sfxGain); s.start(t);
}
const N = n => 440 * Math.pow(2, (n - 69) / 12);

// 曲目：[bpm, 旋律, 低音]  旋律用 MIDI 音高，0 为休止
const SONGS = {
  town: [112, [72, 76, 79, 76, 77, 74, 72, 0, 71, 74, 77, 74, 72, 71, 72, 0, 72, 76, 79, 84, 83, 79, 77, 76, 74, 77, 76, 74, 72, 0, 0, 0], [48, 55, 52, 55, 50, 57, 53, 57, 43, 50, 47, 50, 48, 55, 52, 55]],
  route: [132, [67, 72, 74, 76, 74, 72, 74, 67, 69, 72, 74, 76, 79, 76, 74, 0, 76, 79, 81, 79, 76, 74, 72, 74, 76, 74, 72, 69, 72, 0, 0, 0], [48, 48, 55, 55, 53, 53, 50, 55, 48, 48, 55, 55, 53, 55, 48, 48]],
  wild: [150, [64, 67, 71, 72, 71, 67, 64, 66, 67, 71, 74, 76, 74, 71, 72, 0, 76, 74, 72, 71, 72, 71, 69, 67, 69, 71, 72, 74, 76, 0, 79, 0], [40, 47, 40, 47, 43, 50, 43, 50, 45, 52, 45, 52, 47, 54, 47, 54]],
  trainer: [168, [69, 72, 76, 72, 74, 77, 81, 77, 76, 79, 83, 79, 81, 0, 76, 0, 69, 72, 76, 81, 79, 76, 74, 72, 71, 74, 77, 76, 74, 71, 69, 0], [45, 45, 52, 45, 50, 50, 57, 50, 52, 52, 59, 52, 45, 52, 45, 52]],
  boss: [176, [62, 65, 69, 74, 72, 69, 65, 68, 69, 72, 76, 74, 72, 69, 70, 0, 74, 77, 81, 79, 77, 74, 72, 74, 76, 77, 79, 81, 82, 0, 81, 0], [38, 38, 45, 38, 41, 41, 48, 41, 43, 43, 50, 43, 45, 45, 52, 45]],
  snow: [96, [76, 79, 83, 84, 83, 79, 76, 0, 74, 77, 81, 83, 81, 77, 74, 0, 72, 76, 79, 81, 79, 76, 72, 0, 71, 74, 79, 0, 76, 0, 0, 0], [52, 59, 50, 57, 48, 55, 47, 55]],
  victory: [150, [72, 72, 72, 76, 79, 0, 76, 79, 84, 0, 0, 0, 83, 81, 79, 77, 79, 0, 0, 0, 0, 0, 0, 0], [48, 55, 52, 55, 53, 57, 55, 55]],
  ruins: [84, [69, 0, 72, 76, 75, 0, 72, 0, 69, 0, 71, 74, 72, 0, 0, 0, 77, 0, 76, 72, 74, 0, 71, 0, 72, 0, 69, 0, 0, 0, 0, 0], [45, 45, 41, 41, 43, 43, 40, 40]],
};

function startSong(name) {
  if (!ctx) return;
  stopSong();
  const song = SONGS[name]; if (!song) return;
  current = name;
  const [bpm, mel, bass] = song;
  const step = 60 / bpm / 2;
  let i = 0, next = ctx.currentTime + 0.1;
  const loop = name !== 'victory';
  const sched = () => {
    while (next < ctx.currentTime + 0.4) {
      const m = mel[i % mel.length];
      if (m) tone(N(m), next, step * 0.9, 'square', 0.18, musicGain);
      if (i % 2 === 0) { const b = bass[(i / 2) % bass.length]; if (b) tone(N(b), next, step * 1.8, 'triangle', 0.3, musicGain); }
      if (name === 'trainer' || name === 'boss' || name === 'wild') { if (i % 4 === 2) noise(next, 0.04, 0.05); }
      i++; next += step;
      if (!loop && i >= mel.length) { stopSong(); return; }
    }
  };
  sched();
  timer = setInterval(sched, 120);
}
function stopSong() { if (timer) clearInterval(timer); timer = null; current = null; }

export const Sound = {
  unlock() { init(); if (ctx && ctx.state === 'suspended') ctx.resume(); },
  setEnabled(v) { enabled = v; if (master) master.gain.value = v ? 0.5 : 0; },
  music(name) { if (!ctx || current === name) return; startSong(name); },
  stopMusic() { stopSong(); },
  play(name) {
    if (!ctx || !enabled) return;
    const t = ctx.currentTime;
    switch (name) {
      case 'select': tone(N(84), t, 0.05, 'square', 0.15); break;
      case 'bump': tone(N(40), t, 0.08, 'square', 0.15); break;
      case 'hit': noise(t, 0.12, 0.35); tone(N(50), t, 0.1, 'square', 0.2, sfxGain, 0.5); break;
      case 'hitSuper': noise(t, 0.2, 0.45); tone(N(55), t, 0.18, 'sawtooth', 0.25, sfxGain, 0.3); break;
      case 'hitWeak': noise(t, 0.08, 0.2); break;
      case 'faint': tone(N(64), t, 0.5, 'square', 0.2, sfxGain, 0.2); break;
      case 'ball': tone(N(76), t, 0.06, 'square', 0.2); tone(N(88), t + 0.06, 0.08, 'square', 0.2); break;
      case 'throw': tone(N(60), t, 0.3, 'triangle', 0.25, sfxGain, 3); break;
      case 'shake': tone(N(52), t, 0.06, 'square', 0.2); tone(N(47), t + 0.08, 0.06, 'square', 0.2); break;
      case 'caught': [72, 76, 79, 84].forEach((n, i) => tone(N(n), t + i * 0.1, 0.12, 'square', 0.22)); break;
      case 'level': [72, 76, 79, 84, 79, 84].forEach((n, i) => tone(N(n), t + i * 0.07, 0.08, 'square', 0.2)); break;
      case 'heal': [72, 76, 79, 76, 79, 84].forEach((n, i) => tone(N(n), t + i * 0.12, 0.14, 'triangle', 0.3)); break;
      case 'up': [60, 64, 67, 72].forEach((n, i) => tone(N(n), t + i * 0.05, 0.06, 'square', 0.15)); break;
      case 'down': [72, 67, 64, 60].forEach((n, i) => tone(N(n), t + i * 0.05, 0.06, 'square', 0.15)); break;
      case 'burst': for (let i = 0; i < 12; i++) tone(N(60 + i * 2), t + i * 0.04, 0.1, 'sawtooth', 0.15); noise(t + 0.5, 0.4, 0.3); break;
      case 'run': tone(N(70), t, 0.15, 'triangle', 0.2, sfxGain, 2); break;
      case 'item': [79, 84, 88].forEach((n, i) => tone(N(n), t + i * 0.09, 0.12, 'square', 0.2)); break;
      case 'door': noise(t, 0.08, 0.15); tone(N(45), t, 0.12, 'triangle', 0.25); break;
      case 'spot': tone(N(84), t, 0.08, 'square', 0.25); tone(N(91), t + 0.09, 0.15, 'square', 0.25); break;
      case 'grass': noise(t, 0.05, 0.08); break;
      case 'badge': [72, 76, 79, 84, 88, 91, 96].forEach((n, i) => tone(N(n), t + i * 0.1, 0.2, 'square', 0.22)); break;
    }
  },
  cry(sp) {
    if (!ctx || !enabled) return;
    const t = ctx.currentTime;
    const base = 50 + (sp * 37) % 30;
    tone(N(base + 12), t, 0.12, 'sawtooth', 0.15, sfxGain, 1.3);
    tone(N(base + 7), t + 0.1, 0.2, 'square', 0.12, sfxGain, 0.7);
  },
};
