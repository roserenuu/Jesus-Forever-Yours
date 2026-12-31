// Place sounds made in the browser, so there is nothing to download.
let ctx, out, stopNow, on = false, kind;
const noise = {};
function buf(brown) {
  const k = brown ? 'b' : 'w'; if (noise[k]) return noise[k]; const n = ctx.sampleRate * 5, b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let l = 0; for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; if (brown) { l = (l + .02 * w) / 1.02; d[i] = l * 3.5; } else d[i] = w; } for (let i = 0; i < 4000; i++) { const f = i / 4000; d[i] = d[i] * f + d[n - 4000 + i] * (1 - f); } }
  return noise[k] = b;
}
function scene() { // everything started for one place, so it can fade and stop together
  const g = ctx.createGain(), nodes = [], timers = []; let dead = false; g.gain.value = 0; g.connect(out);
  const s = {
    bed(brown, type, freq, q, vol, sway, rate, fs) {
      const n = ctx.createBufferSource(); n.buffer = buf(brown); n.loop = true; n.loopEnd = 5 - 4000 / ctx.sampleRate; const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const v = ctx.createGain(); v.gain.value = vol; n.connect(f).connect(v).connect(g); n.start(0, Math.random() * 4); nodes.push(n);
      for (const [amt, p, r] of [[sway * vol, v.gain, rate], [fs, f.frequency, rate * .7]]) if (amt) { const o = ctx.createOscillator(), a = ctx.createGain(); o.frequency.value = r; a.gain.value = amt; o.connect(a).connect(p); o.start(); nodes.push(o); }
    },
    burst(brown, type, freq, q, vol, len, at = 0) { const t = ctx.currentTime + at, n = ctx.createBufferSource(), f = ctx.createBiquadFilter(), v = ctx.createGain(), p = ctx.createStereoPanner?.(); n.buffer = buf(brown); f.type = type; f.frequency.value = freq; f.Q.value = q; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(vol, t + len * .08); v.gain.exponentialRampToValueAtTime(.0001, t + len); n.connect(f).connect(v); if (p) { p.pan.value = Math.random() * 1.6 - .8; v.connect(p).connect(g); } else v.connect(g); n.start(t, Math.random() * 3, len + .1); },
    tone(f0, f1, vol, len, at = 0) { const t = ctx.currentTime + at, o = ctx.createOscillator(), v = ctx.createGain(), p = ctx.createStereoPanner?.(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(vol, t + Math.min(.02, len * .2)); v.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(v); if (p) { p.pan.value = Math.random() * 1.6 - .8; v.connect(p).connect(g); } else v.connect(g); o.start(t); o.stop(t + len + .05); },
    every(lo, hi, fn) { const go = () => { if (dead) return; if (ctx.state === 'running' && !document.hidden) fn(); timers.push(setTimeout(go, (lo + Math.random() * (hi - lo)) * 1000)); if (timers.length > 40) timers.splice(0, 20); }; timers.push(setTimeout(go, Math.random() * lo * 1000)); },
  };
  s.up = () => g.gain.setTargetAtTime(1, ctx.currentTime, .6);
  s.end = () => { dead = true; timers.forEach(clearTimeout); g.gain.setTargetAtTime(0, ctx.currentTime, .3); setTimeout(() => { nodes.forEach(n => { try { n.stop(); } catch {} }); g.disconnect(); }, 1800); };
  return s;
}
const R = (a, b) => a + Math.random() * (b - a);
const MAKE = {
  sea: s => { s.bed(1, 'lowpass', 520, .3, .5, .7, .09, 160); s.bed(0, 'highpass', 2400, .3, .022, .9, .09, 0); },
  river: s => { s.bed(0, 'bandpass', 900, .7, .06, .3, .3, 180); s.bed(0, 'bandpass', 2600, .9, .03, .4, .7, 400); s.every(2, 6, () => s.tone(R(500, 900), R(900, 1400), .012, .07)); },
  wind: s => { s.bed(1, 'bandpass', 380, .8, .6, .6, .07, 190); s.bed(0, 'bandpass', 1100, 3, .014, .8, .05, 350); },
  fire: s => { s.bed(1, 'lowpass', 260, .4, .34, .35, .6, 60); s.bed(0, 'bandpass', 700, .5, .012, .5, 1.3, 200); s.every(.03, .3, () => s.burst(0, 'bandpass', R(1400, 5200), 3, R(.03, .16), R(.01, .05))); },
  rain: s => { s.bed(0, 'highpass', 1500, .2, .035, .2, .12, 200); s.bed(1, 'lowpass', 300, .3, .4, .3, .06, 60); s.every(.2, .8, () => s.burst(0, 'bandpass', R(700, 1600), 6, .06, .05)); },
  storm: s => { s.bed(1, 'bandpass', 420, .6, .7, .6, .11, 220); s.bed(0, 'highpass', 1700, .2, .022, .5, .1, 300); s.every(7, 17, () => { s.burst(1, 'lowpass', 130, .4, 1.3, R(2.5, 4.5)); s.burst(1, 'lowpass', 240, .4, .5, 1.2, .15); }); },
  night: s => { s.bed(1, 'lowpass', 240, .3, .16, .4, .05, 40); s.every(.7, 1.5, () => { const f = R(3900, 4400); for (let i = 0; i < 4; i++) s.tone(f, f, .009, .05, i * .07); }); s.every(6, 14, () => s.tone(430, 360, .02, .5)); },
  birds: s => { s.bed(1, 'bandpass', 420, .5, .2, .5, .06, 120); s.every(1, 3.6, () => { const f = R(2200, 4200), n = 1 + Math.random() * 5 | 0; for (let i = 0; i < n; i++) s.tone(f * R(.9, 1.1), f * R(.8, 1.35), .016, R(.05, .13), i * R(.1, .16)); }); },
  cave: s => { s.bed(1, 'lowpass', 150, .5, .42, .3, .05, 30); s.every(1.6, 5, () => { const f = R(900, 1700); for (let i = 0; i < 4; i++) s.tone(f, f * .97, .035 * Math.pow(.42, i), .18, i * .17); }); },
  crowd: s => { s.bed(1, 'bandpass', 330, .5, .22, .4, .06, 60); for (let i = 0; i < 5; i++) s.bed(0, 'bandpass', R(280, 760), 5, .026, .85, R(.5, 1.9), R(20, 90)); s.every(.5, 2, () => s.burst(0, 'bandpass', R(350, 900), 6, .05, R(.1, .3))); },
  still: s => { s.bed(1, 'lowpass', 190, .3, .2, .3, .05, 40); s.every(3, 8, () => s.burst(0, 'bandpass', R(1800, 3200), 4, .014, .03)); },
};
function play() { stopNow?.(); stopNow = null; if (!on || !MAKE[kind]) return; const s = scene(); MAKE[kind](s); s.up(); stopNow = s.end; }
export const sound = {
  get on() { return on; },
  set(v) { on = v; if (v && !ctx) { const C = window.AudioContext || window.webkitAudioContext; if (!C) { on = false; return false; } ctx = new C(); const c = ctx.createDynamicsCompressor(); out = ctx.createGain(); out.gain.value = .8; out.connect(c).connect(ctx.destination); } if (v) ctx.resume(); play(); return on; },
  place(k) { if (k === kind && stopNow) return; kind = k; play(); },
  quiet() { stopNow?.(); stopNow = null; kind = null; },
};
document.addEventListener('visibilitychange', () => { if (ctx && on) document.hidden ? ctx.suspend() : ctx.resume(); });
