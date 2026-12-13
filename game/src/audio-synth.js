// WebAudio synthesis only: plucks, drums and banner horns, no files.
let ctx = null;
export function beep(kind, muted) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const t = ctx.currentTime;
    const notes = { select: [660], move: [392, 494], hit: [180, 120], kill: [523, 392, 262], heal: [523, 659, 784], bank: [784, 988, 1175], lose: [330, 262, 196], horn: [392, 523, 659] }[kind] || [440];
    notes.forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = kind === 'hit' ? 'square' : 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(0.12, t + i * 0.09);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.09 + 0.22);
      o.connect(g).connect(ctx.destination); o.start(t + i * 0.09); o.stop(t + i * 0.09 + 0.25);
    });
  } catch {}
}
