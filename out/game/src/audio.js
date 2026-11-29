// Tiny synthesized sounds, no audio files: WebAudio beeps, snaps and
// booms built from oscillators and noise. Silent until the first click.
export function createAudio() {
  let ctx = null;
  let muted = false;
  function ensure() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, gain) {
    const c = ensure();
    if (!c || muted) return;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type || 'sine';
    o.frequency.value = freq;
    g.gain.setValueAtTime(gain || 0.08, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    o.connect(g).connect(c.destination);
    o.start();
    o.stop(c.currentTime + dur);
  }
  function noise(dur, gain) {
    const c = ensure();
    if (!c || muted) return;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    const g = c.createGain();
    src.buffer = buf;
    g.gain.value = gain || 0.15;
    src.connect(g).connect(c.destination);
    src.start();
  }
  return {
    unlock() { ensure(); },
    click() { tone(660, 0.06, 'square', 0.04); },
    snap() { noise(0.12, 0.2); tone(180, 0.1, 'triangle', 0.08); },
    thud(v) { tone(90, 0.12, 'sine', Math.min(0.2, 0.05 + v * 0.01)); },
    boom() { noise(0.5, 0.35); tone(55, 0.5, 'sine', 0.25); },
    win() { tone(523, 0.12, 'sine', 0.1); setTimeout(() => tone(659, 0.12, 'sine', 0.1), 120); setTimeout(() => tone(784, 0.2, 'sine', 0.12), 240); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
  };
}
