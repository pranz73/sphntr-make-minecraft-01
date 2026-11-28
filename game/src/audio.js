// Upfall Isle's own tiny sound kit: short tones made with the browser's audio oscillators, so no
// sound file is shipped or fetched. The context opens on the first key or click, as browsers ask.

export function createAudio() {
  let ctx = null;
  let master = null;

  function unlock() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return;
    }
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    try {
      ctx = new AudioContextClass();
      master = ctx.createGain();
      master.gain.value = 0.08;
      master.connect(ctx.destination);
    } catch {
      ctx = null;
    }
  }

  function tone(frequency, duration, type, delay, slideTo) {
    if (!ctx || !master) return;
    const start = ctx.currentTime + (delay ?? 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'triangle';
    osc.frequency.setValueAtTime(frequency, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.9, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  function play(name) {
    if (!ctx) return;
    if (name === 'mine') tone(196, 0.07, 'square', 0, 130);
    else if (name === 'place') tone(320, 0.06, 'triangle', 0, 400);
    else if (name === 'gem') {
      tone(523, 0.1, 'triangle', 0);
      tone(784, 0.12, 'triangle', 0.07);
      tone(1046, 0.16, 'triangle', 0.14);
    } else if (name === 'win') {
      [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.24, 'triangle', i * 0.12));
    } else if (name === 'lose') {
      tone(392, 0.3, 'sawtooth', 0, 196);
      tone(196, 0.5, 'sawtooth', 0.18, 98);
    } else if (name === 'start') {
      tone(392, 0.12, 'triangle', 0);
      tone(523, 0.16, 'triangle', 0.1);
    }
  }

  return { unlock, play };
}
