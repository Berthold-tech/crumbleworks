// Synthesised sound: every effect is a small WebAudio oscillator/noise burst,
// so the game ships no audio files at all. Silent until the player first
// interacts (browsers require a gesture), and safe to call before that.
export function createSound() {
  return { ctx: null, enabled: true, lastThud: 0 };
}

/** Create (or resume) the audio context after a user gesture. */
export function unlockSound(sound) {
  try {
    if (!sound.ctx) {
      const Ctor = window.AudioContext ?? window.webkitAudioContext;
      if (!Ctor) return;
      sound.ctx = new Ctor();
    }
    if (sound.ctx.state === 'suspended') void sound.ctx.resume();
  } catch {
    sound.ctx = null;
  }
}

function tone(sound, freq, dur, type, gain, slideTo) {
  if (!sound.ctx || !sound.enabled) return;
  try {
    const ctx = sound.ctx;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), ctx.currentTime + dur);
    amp.gain.setValueAtTime(gain, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  } catch {
    // Audio is decoration; a failure never stops the game.
  }
}

function noiseBurst(sound, dur, gain, lowFreq) {
  if (!sound.ctx || !sound.enabled) return;
  try {
    const ctx = sound.ctx;
    const len = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowFreq ?? 800;
    const amp = ctx.createGain();
    amp.gain.value = gain;
    src.connect(filter).connect(amp).connect(ctx.destination);
    src.start();
  } catch {
    // Audio is decoration; a failure never stops the game.
  }
}

/** A dull knock when two heavy parts meet (throttled so piles stay quiet). */
export function playThud(sound, strength) {
  const now = performance.now();
  if (now - sound.lastThud < 90) return;
  sound.lastThud = now;
  tone(sound, 90 + strength * 40, 0.12, 'sine', 0.12 + strength * 0.1, 55);
}

/** Wood under strain: a short rising creak. */
export function playCreak(sound) {
  tone(sound, 320, 0.18, 'sawtooth', 0.05, 520);
}

/** A joint snapping: a sharp crack. */
export function playSnap(sound) {
  noiseBurst(sound, 0.09, 0.22, 2400);
  tone(sound, 700, 0.08, 'square', 0.06, 180);
}

/** An explosion: low boom plus noise. */
export function playBoom(sound) {
  noiseBurst(sound, 0.5, 0.5, 420);
  tone(sound, 70, 0.5, 'sine', 0.4, 28);
}

/** The delivery fanfare: three rising notes. */
export function playDelivered(sound) {
  tone(sound, 523, 0.14, 'triangle', 0.16);
  setTimeout(() => tone(sound, 659, 0.14, 'triangle', 0.16), 120);
  setTimeout(() => tone(sound, 784, 0.3, 'triangle', 0.18), 240);
}

/** A soft pop when a part is placed. */
export function playPlace(sound) {
  tone(sound, 440, 0.07, 'triangle', 0.08, 330);
}

/** Mute or unmute all synthesised sound. */
export function setSoundEnabled(sound, enabled) {
  sound.enabled = enabled;
}
