// Sound, synthesized live with WebAudio — no audio files ship with the game.
// Everything is a short oscillator blip, so the game stays silent until the
// player first interacts (browsers require a gesture before audio).

export function createAudio() {
  return { ctx: null, muted: false };
}

function ensure(a) {
  if (a.ctx) return a.ctx;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    a.ctx = new Ctx();
  } catch {
    a.ctx = null;
  }
  return a.ctx;
}

function blip(a, freq, dur, type, vol, slideTo) {
  if (a.muted) return;
  const ctx = ensure(a);
  if (!ctx) return;
  if (ctx.state === 'suspended') void ctx.resume();
  const t0 = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

// Two-note gobble: the turkey's signature sound.
export function playGobble(a) {
  blip(a, 320, 0.09, 'square', 0.10, 180);
  setTimeout(() => blip(a, 260, 0.12, 'square', 0.10, 140), 90);
}

export function playJump(a) {
  blip(a, 280, 0.16, 'sine', 0.12, 620);
}

export function playCorn(a) {
  blip(a, 880, 0.07, 'triangle', 0.10);
  setTimeout(() => blip(a, 1320, 0.09, 'triangle', 0.10), 60);
}

export function playThud(a) {
  blip(a, 140, 0.18, 'sawtooth', 0.14, 60);
}

export function playKnife(a) {
  blip(a, 1600, 0.12, 'sawtooth', 0.05, 500);
}

export function playCaught(a) {
  blip(a, 392, 0.16, 'square', 0.10);
  setTimeout(() => blip(a, 311, 0.16, 'square', 0.10), 160);
  setTimeout(() => blip(a, 233, 0.34, 'square', 0.12), 320);
}

export function playEscaped(a) {
  const notes = [523, 659, 784, 1047];
  notes.forEach((n, i) => setTimeout(() => blip(a, n, 0.22, 'triangle', 0.12), i * 130));
}

export function toggleMute(a) {
  a.muted = !a.muted;
  return a.muted;
}
