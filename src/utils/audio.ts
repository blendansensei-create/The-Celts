// Zero-dependency Web Audio API gentle Celtic pentatonic chimes
let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playNote(
  freq: number,
  duration: number,
  startOffset = 0,
  volume = 0.08,
  type: OscillatorType = 'triangle'
) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playTap(muted: boolean) {
  if (muted) return;
  playNote(523.25, 0.12, 0, 0.06, 'sine'); // C5
}

export function playHop(muted: boolean, stepIndex = 0) {
  if (muted) return;
  // Soft ascending/playful wooden hop pitch
  const pitches = [392.0, 440.0, 493.88, 523.25];
  const f = pitches[stepIndex % pitches.length];
  playNote(f, 0.09, 0, 0.055, 'triangle');
}

export function playLocked(muted: boolean) {
  if (muted) return;
  playNote(196.0, 0.14, 0, 0.07, 'triangle');
  playNote(164.81, 0.18, 0.08, 0.07, 'triangle');
}

export function playWrong(muted: boolean) {
  if (muted) return;
  playNote(233.08, 0.16, 0, 0.075, 'sawtooth');
  playNote(196.0, 0.22, 0.09, 0.06, 'triangle');
}

export function playCorrect(muted: boolean) {
  if (muted) return;
  // Warm Irish major pentatonic chime (C5 - E5 - G5 - C6)
  playNote(523.25, 0.28, 0, 0.08, 'triangle');
  playNote(659.25, 0.28, 0.09, 0.08, 'triangle');
  playNote(783.99, 0.36, 0.18, 0.09, 'triangle');
  playNote(1046.5, 0.45, 0.27, 0.075, 'sine');
}

export function playUnlock(muted: boolean) {
  if (muted) return;
  playNote(587.33, 0.22, 0, 0.075, 'sine');
  playNote(739.99, 0.24, 0.08, 0.075, 'sine');
  playNote(880.0, 0.38, 0.16, 0.085, 'triangle');
}

export function playVictory(muted: boolean) {
  if (muted) return;
  const harpNotes = [392.0, 493.88, 587.33, 783.99, 659.25, 783.99, 987.77, 1174.66];
  harpNotes.forEach((n, i) => {
    playNote(n, 0.55, i * 0.11, 0.085, i % 2 === 0 ? 'triangle' : 'sine');
  });
}
