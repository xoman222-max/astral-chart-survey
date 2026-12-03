// Astral Chart — procedural sound: no audio files, one WebAudio synth.
// Thrust hum, scan ping, survey chime, coin clink, flare alarm.
export function createAudio() {
  const audio = { ctx: null, muted: false, hum: null };
  function ensure() {
    if (!audio.ctx) {
      try { audio.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
    }
    if (audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume();
    return audio.ctx;
  }
  function tone(freq, dur, type = 'sine', vol = 0.12, slide = 0) {
    if (audio.muted) return;
    const ctx = ensure(); if (!ctx) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), ctx.currentTime + dur);
    g.gain.setValueAtTime(vol, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    o.connect(g).connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + dur);
  }
  audio.blip = () => tone(880, 0.08, 'square', 0.05);
  audio.scan = () => { tone(1200, 0.18, 'sine', 0.1, -500); };
  audio.chime = () => { tone(523, 0.25, 'sine', 0.12); setTimeout(() => tone(784, 0.35, 'sine', 0.12), 120); };
  audio.coin = () => { tone(988, 0.12, 'triangle', 0.1); setTimeout(() => tone(1319, 0.2, 'triangle', 0.1), 90); };
  audio.alarm = () => { tone(220, 0.3, 'sawtooth', 0.08, 110); };
  audio.thud = () => tone(90, 0.2, 'sine', 0.16, -40);
  audio.setHum = (on) => {
    if (audio.muted) on = false;
    const ctx = ensure(); if (!ctx) return;
    if (on && !audio.hum) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.value = 55;
      g.gain.value = 0.03;
      o.connect(g).connect(ctx.destination); o.start();
      audio.hum = { o, g };
    } else if (!on && audio.hum) {
      try { audio.hum.o.stop(); } catch { /* already stopped */ }
      audio.hum = null;
    }
  };
  return audio;
}
