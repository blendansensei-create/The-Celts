// Zero-dependency Web Audio API retro NES / 16-bit style sound synthesizer
// Shared safe singleton pattern so locked-down school tablets never hit audio limits.

let retroCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!retroCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    retroCtx = new Ctx();
  }
  if (retroCtx.state === 'suspended') {
    retroCtx.resume().catch(() => {});
  }
  return retroCtx;
}

function tone(
  freqStart: number,
  freqEnd: number,
  duration: number,
  startOffset = 0,
  volume = 0.08,
  type: OscillatorType = 'square'
) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, now);
  if (freqEnd !== freqStart) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
  }

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

/** Cheerful SMB-style rising jump "boing" */
export function playRetroJump(muted: boolean, boosted = false) {
  if (muted) return;
  const base = boosted ? 210 : 185;
  const top = boosted ? 620 : 540;
  tone(base, top, 0.14, 0, 0.055, 'square');
  tone(base * 1.2, top * 0.9, 0.12, 0.02, 0.035, 'triangle');
}

/** Crisp hollow stone block bump */
export function playRetroBump(muted: boolean) {
  if (muted) return;
  tone(165, 82, 0.09, 0, 0.085, 'square');
  tone(120, 60, 0.11, 0, 0.07, 'triangle');
}

/** Sparkling Golden Torc (coin) chime */
export function playRetroTorc(muted: boolean) {
  if (muted) return;
  // Classic bright two-note coin interval (B5 -> E6)
  tone(987.77, 987.77, 0.08, 0, 0.06, 'square');
  tone(1318.51, 1318.51, 0.24, 0.065, 0.06, 'square');
  tone(1318.51, 1318.51, 0.2, 0.065, 0.03, 'triangle');
}

/** Happy rising Shamrock power-up jingle */
export function playRetroPowerUp(muted: boolean) {
  if (muted) return;
  const notes = [392.0, 493.88, 587.33, 659.25, 783.99, 987.77, 1174.66];
  notes.forEach((f, idx) => {
    tone(f, f * 1.01, 0.11, idx * 0.055, 0.055, 'square');
    tone(f / 2, f / 2, 0.11, idx * 0.055, 0.035, 'triangle');
  });
}

/** Punchy enemy stomp pop */
export function playRetroStomp(muted: boolean) {
  if (muted) return;
  tone(320, 90, 0.08, 0, 0.075, 'sawtooth');
  tone(520, 760, 0.09, 0.05, 0.06, 'square');
}

/** Gentle hurt / shield break sound */
export function playRetroHurt(muted: boolean) {
  if (muted) return;
  tone(340, 140, 0.15, 0, 0.065, 'sawtooth');
  tone(240, 95, 0.2, 0.08, 0.06, 'square');
}

/** River splash */
export function playRetroSplash(muted: boolean) {
  if (muted) return;
  tone(280, 110, 0.18, 0, 0.065, 'triangle');
  tone(420, 160, 0.16, 0.05, 0.045, 'sawtooth');
}

/** Subtle tick as the Goal Roulette cycles symbols */
export function playRetroRouletteTick(muted: boolean, idx: number) {
  if (muted) return;
  const pitches = [523.25, 659.25, 783.99];
  tone(pitches[idx % pitches.length], pitches[idx % pitches.length], 0.045, 0, 0.025, 'triangle');
}

/** Bright lock-in chime when hitting the Goal Roulette box */
export function playRetroRouletteLock(muted: boolean) {
  if (muted) return;
  tone(659.25, 659.25, 0.08, 0, 0.065, 'square');
  tone(987.77, 987.77, 0.09, 0.07, 0.065, 'square');
  tone(1318.51, 1318.51, 0.22, 0.14, 0.07, 'square');
}

/** Celebratory NES Irish-flavored stage-clear fanfare */
export function playRetroStageClear(muted: boolean) {
  if (muted) return;
  const melody: Array<[number, number, number]> = [
    // [freq, startOffset, duration]
    [523.25, 0.0, 0.11], // C5
    [659.25, 0.1, 0.11], // E5
    [783.99, 0.2, 0.11], // G5
    [1046.5, 0.3, 0.22], // C6
    [880.0, 0.52, 0.11], // A5
    [783.99, 0.62, 0.11], // G5
    [659.25, 0.72, 0.11], // E5
    [783.99, 0.82, 0.16], // G5
    [1046.5, 0.98, 0.42], // C6
    [1318.51, 1.12, 0.48], // E6 sparkle harmony
  ];
  melody.forEach(([f, t, d]) => {
    tone(f, f, d, t, 0.058, 'square');
    tone(f / 2, f / 2, d, t, 0.032, 'triangle');
  });
}

/** Quick extra-gentle bounce off an enemy */
export function playRetroStart(muted: boolean) {
  if (muted) return;
  tone(440, 440, 0.07, 0, 0.045, 'square');
  tone(554.37, 554.37, 0.07, 0.07, 0.045, 'square');
  tone(659.25, 659.25, 0.15, 0.14, 0.05, 'square');
}

/** Crisp 8-bit Celtic staff / hurley swipe arc sound */
export function playRetroSwing(muted: boolean) {
  if (muted) return;
  tone(580, 170, 0.09, 0, 0.055, 'triangle');
  tone(420, 130, 0.07, 0.015, 0.04, 'square');
}

/** Punchy retro boss hit crack */
export function playRetroBossHit(muted: boolean) {
  if (muted) return;
  tone(220, 90, 0.09, 0, 0.08, 'sawtooth');
  tone(523.25, 783.99, 0.14, 0.05, 0.065, 'square');
}

/** Cartoonish 8-bit dizzy bonk when hound hits a standing stone */
export function playRetroBonk(muted: boolean) {
  if (muted) return;
  tone(150, 72, 0.12, 0, 0.09, 'square');
  tone(620, 440, 0.11, 0.08, 0.045, 'triangle');
  tone(540, 700, 0.12, 0.16, 0.045, 'triangle');
}

/** Shimmering stone mirror pedestal rotation chime */
export function playRetroMirrorTurn(muted: boolean) {
  if (muted) return;
  tone(523.25, 659.25, 0.08, 0, 0.05, 'triangle');
  tone(783.99, 880.0, 0.1, 0.05, 0.045, 'sine');
}

/** Igniting a coastal warning beacon on Dún Aonghasa */
export function playRetroBeacon(muted: boolean) {
  if (muted) return;
  tone(330, 493.88, 0.1, 0, 0.055, 'square');
  tone(659.25, 987.77, 0.18, 0.08, 0.06, 'triangle');
}

/** Soft whoosh when pushed by a coastal wind gust */
export function playRetroWind(muted: boolean) {
  if (muted) return;
  tone(260, 150, 0.14, 0, 0.04, 'triangle');
}

/** Heavy stone-on-stone grinding rumble + bronze resonance when rotating a 3D Newgrange pedestal */
export function playStoneGrind(muted: boolean) {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  const duration = 0.34;

  // Filtered noise burst for granular stone friction
  const sampleCount = Math.floor(ctx.sampleRate * duration);
  const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < sampleCount; i++) {
    const t = i / sampleCount;
    const grit = Math.sin(i * 0.045) * 0.35 + (Math.random() * 2 - 1) * 0.65;
    data[i] = grit * Math.sin(t * Math.PI);
  }

  const noise = ctx.createBufferSource();
  noise.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(240, now);
  filter.frequency.linearRampToValueAtTime(420, now + duration * 0.6);
  filter.frequency.linearRampToValueAtTime(190, now + duration);
  filter.Q.value = 1.8;

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.14, now + 0.04);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

  noise.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  noise.start(now);
  noise.stop(now + duration + 0.02);

  // Deep resonant stone thud + faint bronze disc chime
  tone(92, 66, 0.24, 0, 0.065, 'triangle');
  tone(640, 720, 0.14, 0.12, 0.026, 'sine');
}


