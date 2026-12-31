// Zero-dependency 100% offline Web Audio API Chiptune & Dreamy Ambient Sequencer
// Features warm filtered square leads, triangle bass, soft noise drums,
// lush detuned sine+triangle ambient pads (lowpass 800-1150Hz), and a DelayNode shimmer harp bus.
// Safe for locked-down school tablets: initializes/resumes on first user gesture and never throws.

export type MusicTrackId =
  | 'title_overworld'
  | 'dreamy_ambient'
  | 'cozy_fireside'
  | 'upbeat_puzzle'
  | 'action_rock'
  | 'boss'
  | 'victory';

type LeadVoiceKind = 'square' | 'shimmer_harp' | 'folk_pluck' | 'rock_lead';

interface TrackData {
  bpm: number;
  stepsPerBeat: number; // 2 = eighth notes, 3 = triplet/jig
  leadVoice: LeadVoiceKind;
  lead: Array<number | null>; // MIDI note numbers (null = rest)
  harmony?: Array<number | null>; // Optional quiet second voice
  padChords?: Array<number[] | null>; // Optional slow-blooming Major 7th / add9 ambient pad chords
  padSteps?: number; // Duration in steps for each ambient pad chord
  padCutoffHz?: number; // Warm low-pass cutoff (800Hz–1200Hz)
  padGain?: number;
  bass: Array<number | null>; // Triangle bass MIDI notes
  perc: Array<'' | 'K' | 'S' | 'H'>; // K = soft kick, S = soft snare, H = soft hi-hat (empty for dreamy/fireside)
  leadGain: number;
  bassGain: number;
  percGain: number;
}

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// MIDI reference:
// C3=48 D3=50 E3=52 F3=53 G3=55 A3=57 B3=59
// C4=60 D4=62 E4=64 F4=65 F#4=66 G4=67 A4=69 B4=71
// C5=72 C#5=73 D5=74 E5=76 F5=77 F#5=78 G5=79 A5=81 B5=83
// C6=84 D6=86 E6=88 F6=89 G6=91

const TRACKS: Record<MusicTrackId, TrackData> = {
  // 1. TITLE & OVERWORLD MAP: Upbeat heroic Celtic jig in D Dorian (untouched)
  title_overworld: {
    bpm: 118,
    stepsPerBeat: 3,
    leadVoice: 'square',
    leadGain: 0.044,
    bassGain: 0.068,
    percGain: 0.032,
    lead: [
      74, 77, 79, 81, 79, 77,
      76, 72, 74, 76, 79, 76,
      74, 77, 79, 81, 83, 81,
      79, 77, 76, 74, null, 69,
      81, 84, 86, 81, 79, 77,
      79, 83, 81, 79, 76, 72,
      74, 76, 77, 79, 81, 79,
      77, 76, 74, 74, null, null,
    ],
    harmony: [
      69, null, 74, 74, null, 72,
      72, null, 67, 72, null, 72,
      69, null, 74, 74, null, 76,
      72, null, 69, 69, null, null,
      74, null, 77, 74, null, 72,
      71, null, 74, 71, null, 67,
      69, null, 72, 74, null, 72,
      72, null, 69, 69, null, null,
    ],
    bass: [
      50, null, 57, 50, null, 57,
      48, null, 55, 48, null, 55,
      50, null, 57, 55, null, 50,
      57, null, 52, 50, null, 45,
      50, null, 57, 53, null, 50,
      55, null, 59, 48, null, 55,
      50, null, 53, 55, null, 57,
      48, null, 55, 50, null, 57,
    ],
    perc: [
      'K', '', 'H', 'S', '', 'H',
      'K', '', 'H', 'S', '', 'H',
      'K', '', 'H', 'S', 'H', 'H',
      'K', '', 'H', 'S', '', '',
      'K', '', 'H', 'S', '', 'H',
      'K', '', 'H', 'S', '', 'H',
      'K', '', 'H', 'S', '', 'H',
      'K', 'H', 'S', 'K', '', '',
    ],
  },

  // 2. DREAMY & RELAXED ANCIENT AMBIENCE (Newgrange, Druid's Gate, Hill of Tara)
  // Lush SNES-inspired floating Major-7th & add9 warm pads + echoing crystalline harp/bells, ZERO drums
  dreamy_ambient: {
    bpm: 66,
    stepsPerBeat: 2,
    leadVoice: 'shimmer_harp',
    leadGain: 0.036,
    bassGain: 0.044,
    percGain: 0,
    padSteps: 8,
    padCutoffHz: 940,
    padGain: 0.038,
    // 64 steps = 8 floating slow bars of Cmaj9 -> Fmaj7 -> Am9 -> Gadd9 -> Fmaj9 -> Em7 -> Dm9 -> Gadd9
    padChords: [
      // Bar 1: Cmaj9 (C4, E4, G4, B4, D5)
      [60, 64, 67, 71], null, null, null, null, null, null, null,
      // Bar 2: Fmaj7(add9) (F3, C4, E4, G4)
      [53, 60, 64, 67], null, null, null, null, null, null, null,
      // Bar 3: Am9 (A3, E4, G4, B4)
      [57, 64, 67, 71], null, null, null, null, null, null, null,
      // Bar 4: G6/add9 (G3, D4, E4, A4)
      [55, 62, 64, 69], null, null, null, null, null, null, null,
      // Bar 5: Fmaj9 (F3, A3, E4, G4)
      [53, 57, 64, 67], null, null, null, null, null, null, null,
      // Bar 6: Em7 (E3, B3, D4, G4)
      [52, 59, 62, 67], null, null, null, null, null, null, null,
      // Bar 7: Dm9 (D3, A3, C4, E4)
      [50, 57, 60, 64], null, null, null, null, null, null, null,
      // Bar 8: G(add9) (G3, B3, D4, A4)
      [55, 59, 62, 69], null, null, null, null, null, null, null,
    ],
    // Crystalline Fairy-Fountain / Aquatic-Ambience high-register drifting harp & bell notes
    lead: [
      // Bar 1 (Cmaj9 shimmer)
      76, null, 79, null, 83, null, 86, null,
      // Bar 2 (Fmaj7 float)
      84, null, 79, null, 76, null, null, 79,
      // Bar 3 (Am9 gentle drift)
      83, null, 79, null, 76, null, 74, null,
      // Bar 4 (Gadd9 open horizon)
      76, null, 79, null, 81, null, null, null,
      // Bar 5 (Fmaj9 high bell cascade)
      88, null, 86, null, 84, null, 79, null,
      // Bar 6 (Em7 glassy ripple)
      83, null, 79, null, 76, null, 74, null,
      // Bar 7 (Dm9 soft longing)
      76, null, 79, null, 81, null, 76, null,
      // Bar 8 (Gadd9 peaceful sigh)
      74, null, 79, null, 83, null, null, null,
    ],
    // Ultra-soft deep triangle root swells once per bar
    bass: [
      48, null, null, null, null, null, null, null,
      41, null, null, null, null, null, null, null,
      45, null, null, null, null, null, null, null,
      43, null, null, null, null, null, null, null,
      41, null, null, null, null, null, null, null,
      40, null, null, null, null, null, null, null,
      50, null, null, null, null, null, null, null,
      43, null, null, null, null, null, null, null,
    ],
    // Zero drums on the dreamy ambient track!
    perc: Array(64).fill('') as Array<'' | 'K' | 'S' | 'H'>,
  },

  // 3. COZY RELAXED FIRESIDE (Location 1 — The Roundhouse)
  // Gentle acoustic-style triangle folk plucks over a warm low-pass hearth pad, zero harsh drums
  cozy_fireside: {
    bpm: 84,
    stepsPerBeat: 2,
    leadVoice: 'folk_pluck',
    leadGain: 0.048,
    bassGain: 0.052,
    percGain: 0,
    padSteps: 8,
    padCutoffHz: 820,
    padGain: 0.032,
    // Warm G major / add9 hearthside progression (Gadd9 -> Em7 -> Cadd9 -> D6/G)
    padChords: [
      [55, 59, 62, 69], null, null, null, null, null, null, null,
      [52, 59, 62, 67], null, null, null, null, null, null, null,
      [48, 55, 62, 64], null, null, null, null, null, null, null,
      [50, 57, 62, 66], null, null, null, null, null, null, null,
      [55, 59, 62, 69], null, null, null, null, null, null, null,
      [48, 55, 62, 64], null, null, null, null, null, null, null,
      [57, 60, 64, 67], null, null, null, null, null, null, null,
      [50, 57, 62, 67], null, null, null, null, null, null, null,
    ],
    // Unhurried Celtic folk finger-picking melody on warm acoustic triangle
    lead: [
      // Bar 1 (Gadd9)
      67, 71, 74, 71, 76, null, 74, 71,
      // Bar 2 (Em7)
      71, 74, 79, 76, 74, null, 71, null,
      // Bar 3 (Cadd9)
      72, 74, 76, 79, 76, null, 74, 72,
      // Bar 4 (D)
      74, 71, 69, null, 71, 74, 69, null,
      // Bar 5 (Gadd9 cozy lift)
      67, 71, 74, 79, 81, null, 79, 74,
      // Bar 6 (Cadd9 warm glow)
      76, 79, 76, 74, 72, null, 74, 76,
      // Bar 7 (Am7 gentle sway)
      74, 72, 71, 69, 71, null, 74, null,
      // Bar 8 (Dsus -> G home)
      71, 69, 67, null, 74, null, 67, null,
    ],
    bass: [
      43, null, null, null, 50, null, null, null,
      40, null, null, null, 47, null, null, null,
      48, null, null, null, 55, null, null, null,
      50, null, null, null, 45, null, null, null,
      43, null, null, null, 50, null, null, null,
      48, null, null, null, 55, null, null, null,
      45, null, null, null, 52, null, null, null,
      50, null, null, null, 43, null, null, null,
    ],
    perc: Array(64).fill('') as Array<'' | 'K' | 'S' | 'H'>,
  },

  // 4. FUN & UPBEAT PUZZLE GROOVE (Navan Fort & Rock of Cashel)
  // Cheerful bouncy Celtic puzzle melody in G major with crisp walking bass & light rhythm
  upbeat_puzzle: {
    bpm: 114,
    stepsPerBeat: 2,
    leadVoice: 'square',
    leadGain: 0.04,
    bassGain: 0.064,
    percGain: 0.026,
    lead: [
      // Playful bouncy G major hook
      79, null, 76, 79, 83, null, 81, 79,
      76, 74, 76, 79, 74, null, null, null,
      // Bright C -> D skip
      76, null, 79, 81, 83, null, 79, 76,
      78, 81, 86, 81, 79, null, null, null,
      // Cheeky high motif
      83, 86, 83, 81, 79, null, 76, 79,
      81, 83, 81, 79, 76, null, 74, null,
      // Crisp cheerful resolution
      76, 79, 81, 83, 86, null, 81, 78,
      79, null, 74, 79, 79, null, null, null,
    ],
    harmony: [
      74, null, 71, 74, 79, null, 76, 74,
      72, 71, 72, 74, 71, null, null, null,
      72, null, 74, 76, 79, null, 74, 72,
      74, 78, 81, 78, 74, null, null, null,
      79, 81, 79, 76, 74, null, 72, 74,
      76, 79, 76, 74, 72, null, 71, null,
      72, 74, 76, 79, 81, null, 78, 74,
      74, null, 71, 74, 74, null, null, null,
    ],
    bass: [
      43, null, 50, null, 47, null, 50, null,
      48, null, 52, null, 50, null, 47, null,
      48, null, 55, null, 48, null, 52, null,
      50, null, 57, null, 43, null, 50, null,
      43, null, 50, null, 48, null, 55, null,
      45, null, 52, null, 50, null, 54, null,
      48, null, 55, null, 50, null, 57, null,
      43, null, 50, null, 43, null, null, null,
    ],
    perc: [
      'K', '', 'H', '', 'S', '', 'H', '',
      'K', '', 'H', 'K', 'S', '', 'H', '',
      'K', '', 'H', '', 'S', '', 'H', '',
      'K', '', 'H', '', 'S', '', 'H', 'H',
      'K', '', 'H', '', 'S', '', 'H', '',
      'K', '', 'H', 'K', 'S', '', 'H', '',
      'K', '', 'H', '', 'S', '', 'H', '',
      'K', 'H', 'S', '', 'K', '', '', '',
    ],
  },

  // 5. ACTION ROCK ADVENTURE (Dún Aonghasa, Hill of Uisneach, Grianán of Aileach, Croagh Patrick)
  // Energetic Celtic action-rock groove in E minor with punchy lead & driving rhythm
  action_rock: {
    bpm: 136,
    stepsPerBeat: 2,
    leadVoice: 'rock_lead',
    leadGain: 0.044,
    bassGain: 0.07,
    percGain: 0.034,
    lead: [
      // Driving E-minor Celtic rock riff
      76, 76, 79, 76, 83, 81, 79, 76,
      74, 76, 79, 81, 79, null, 76, null,
      // Heroic C -> D power climb
      79, 79, 83, 81, 79, 76, 74, 76,
      78, 81, 83, 86, 83, null, 79, null,
      // High soaring cliffside phrase
      88, 88, 86, 83, 81, 79, 83, 81,
      79, 76, 79, 83, 81, null, 79, 76,
      // Tight rock cadence
      74, 76, 79, 81, 83, 81, 79, 78,
      76, null, 79, null, 83, null, null, null,
    ],
    harmony: [
      71, null, 76, null, 79, 78, 76, 71,
      69, 71, 74, 76, 74, null, 71, null,
      72, null, 76, 76, 74, 72, 69, 71,
      74, 76, 78, 81, 78, null, 74, null,
      83, null, 81, 79, 76, 74, 79, 76,
      74, 71, 74, 79, 76, null, 74, 71,
      69, 71, 74, 76, 78, 76, 74, 74,
      71, null, 74, null, 76, null, null, null,
    ],
    bass: [
      40, 52, 40, 52, 40, 52, 40, 47,
      40, 52, 43, 55, 43, 55, 45, 57,
      48, 60, 48, 60, 48, 60, 48, 55,
      50, 62, 50, 62, 50, 62, 47, 59,
      40, 52, 40, 52, 43, 55, 43, 55,
      48, 60, 48, 60, 45, 57, 45, 57,
      50, 62, 50, 62, 47, 59, 47, 59,
      40, 52, 40, 47, 40, null, 47, null,
    ],
    perc: [
      'K', 'H', 'S', 'H', 'K', 'H', 'S', 'H',
      'K', 'K', 'S', 'H', 'K', 'H', 'S', 'H',
      'K', 'H', 'S', 'H', 'K', 'H', 'S', 'H',
      'K', 'K', 'S', 'H', 'S', 'H', 'S', 'H',
      'K', 'H', 'S', 'H', 'K', 'H', 'S', 'H',
      'K', 'K', 'S', 'H', 'K', 'H', 'S', 'H',
      'K', 'H', 'S', 'H', 'K', 'H', 'S', 'S',
      'K', 'H', 'S', 'K', 'K', '', 'S', '',
    ],
  },

  // 6. HEAVY METAL BOSS SHRED (Giant's Causeway, Rathcroghan, Arch-Druid — intact)
  boss: {
    bpm: 152,
    stepsPerBeat: 2,
    leadVoice: 'rock_lead',
    leadGain: 0.046,
    bassGain: 0.072,
    percGain: 0.038,
    lead: [
      74, 74, 77, 74, 81, 79, 77, 76,
      74, null, 74, 77, 79, 81, 82, 81,
      77, 77, 81, 77, 84, 82, 81, 79,
      76, 79, 81, 84, 86, null, 81, null,
      86, 86, 84, 82, 81, 79, 77, 76,
      74, 77, 81, 86, 84, 81, 79, 77,
      76, 79, 81, 79, 77, 76, 74, 73,
      74, null, 81, null, 86, null, null, null,
    ],
    harmony: [
      69, null, 74, null, 77, 76, 74, 72,
      69, null, 69, 74, 76, 77, 79, 77,
      74, null, 77, null, 79, 77, 76, 74,
      72, 76, 79, 79, 81, null, 76, null,
      81, null, 79, 77, 77, 76, 74, 72,
      69, 74, 77, 81, 79, 77, 76, 74,
      73, null, 76, null, 73, null, 69, 69,
      69, null, 74, null, 81, null, null, null,
    ],
    bass: [
      50, 62, 50, 62, 50, 62, 50, 57,
      50, 62, 50, 62, 48, 60, 48, 55,
      46, 58, 46, 58, 48, 60, 48, 60,
      48, 60, 50, 62, 45, 57, 45, 57,
      50, 62, 50, 62, 48, 60, 48, 60,
      46, 58, 46, 58, 43, 55, 43, 55,
      45, 57, 45, 57, 45, 57, 49, 57,
      50, 62, 50, 57, 50, null, 45, null,
    ],
    perc: [
      'K', 'H', 'S', 'H', 'K', 'H', 'S', 'H',
      'K', 'H', 'S', 'H', 'K', 'K', 'S', 'H',
      'K', 'H', 'S', 'H', 'K', 'H', 'S', 'H',
      'K', 'H', 'S', 'K', 'S', 'H', 'S', 'S',
      'K', 'H', 'S', 'H', 'K', 'H', 'S', 'H',
      'K', 'H', 'S', 'H', 'K', 'K', 'S', 'H',
      'K', 'H', 'S', 'H', 'K', 'H', 'S', 'S',
      'K', 'H', 'S', 'K', 'K', 'H', 'S', '',
    ],
  },

  // 7. VICTORY / CONGRATULATIONS: Triumphant celebratory D-major fanfare loop (untouched)
  victory: {
    bpm: 124,
    stepsPerBeat: 2,
    leadVoice: 'square',
    leadGain: 0.044,
    bassGain: 0.066,
    percGain: 0.032,
    lead: [
      74, null, 74, 78, 81, null, 86, null,
      83, 81, 79, 78, 76, null, 79, null,
      78, 81, 86, 86, 85, 81, 83, 86,
      81, null, 78, 79, 81, null, null, null,
      86, 83, 81, 78, 79, 83, 81, 78,
      76, 79, 78, 74, 76, null, 81, null,
      86, null, 83, 81, 79, 78, 76, 78,
      74, null, 78, 81, 86, null, null, null,
    ],
    harmony: [
      69, null, 69, 74, 78, null, 81, null,
      79, 78, 74, 74, 73, null, 76, null,
      74, 78, 81, 81, 81, 76, 79, 83,
      78, null, 74, 76, 78, null, null, null,
      81, 79, 78, 74, 74, 79, 78, 74,
      73, 76, 74, 69, 73, null, 76, null,
      81, null, 79, 78, 74, 74, 73, 74,
      69, null, 74, 78, 81, null, null, null,
    ],
    bass: [
      50, null, 57, null, 50, null, 57, null,
      55, null, 59, null, 57, null, 52, null,
      50, null, 57, null, 57, null, 55, null,
      50, null, 54, null, 57, null, 52, null,
      50, null, 57, null, 55, null, 59, null,
      57, null, 50, null, 57, null, 52, null,
      55, null, 59, null, 57, null, 52, null,
      50, null, 54, null, 50, null, 57, null,
    ],
    perc: [
      'K', '', 'S', 'H', 'K', '', 'S', 'H',
      'K', 'H', 'S', 'H', 'K', '', 'S', 'H',
      'K', '', 'S', 'H', 'K', 'H', 'S', 'H',
      'K', '', 'S', 'H', 'K', 'H', 'S', '',
      'K', '', 'S', 'H', 'K', '', 'S', 'H',
      'K', 'H', 'S', 'H', 'K', '', 'S', 'H',
      'K', '', 'S', 'H', 'K', 'H', 'S', 'H',
      'K', 'H', 'S', 'K', 'K', '', 'S', '',
    ],
  },
};

class ChiptuneSequencer {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private trackBus: GainNode | null = null;
  private shimmerSend: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private currentTrack: MusicTrackId | null = null;
  private muted = false;
  private unlocked = false;

  private stepIndex = 0;
  private nextNoteTime = 0;
  private timerId: number | null = null;

  private readonly lookaheadMs = 25;
  private readonly scheduleAheadSec = 0.14;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.muted ? 0 : 0.72, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      this.buildTrackBus(this.ctx);
      this.noiseBuffer = this.buildNoiseBuffer(this.ctx);
    }
    return this.ctx;
  }

  /** Creates a fresh per-track mix bus + lush SNES-style DelayNode shimmer echo return */
  private buildTrackBus(ctx: AudioContext): void {
    if (!this.masterGain) return;

    // Gracefully fade out previous track bus (including long ambient tails & delay echoes)
    if (this.trackBus) {
      const oldBus = this.trackBus;
      const now = ctx.currentTime;
      try {
        oldBus.gain.cancelScheduledValues(now);
        oldBus.gain.setValueAtTime(oldBus.gain.value, now);
        oldBus.gain.linearRampToValueAtTime(0.0001, now + 0.18);
        window.setTimeout(() => {
          try {
            oldBus.disconnect();
          } catch {
            // Ignore disconnect errors
          }
        }, 240);
      } catch {
        // Ignore ramp errors
      }
    }

    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.0001, ctx.currentTime);
    bus.gain.linearRampToValueAtTime(1.0, ctx.currentTime + 0.12);
    bus.connect(this.masterGain);

    // Subtle SNES ambient shimmer echo: DelayNode -> warm lowpass -> soft feedback loop -> trackBus
    const send = ctx.createGain();
    send.gain.setValueAtTime(1.0, ctx.currentTime);

    const delay = ctx.createDelay(1.0);
    delay.delayTime.setValueAtTime(0.36, ctx.currentTime);

    const echoFilter = ctx.createBiquadFilter();
    echoFilter.type = 'lowpass';
    echoFilter.frequency.setValueAtTime(1550, ctx.currentTime);

    const feedback = ctx.createGain();
    feedback.gain.setValueAtTime(0.36, ctx.currentTime);

    const wetReturn = ctx.createGain();
    wetReturn.gain.setValueAtTime(0.38, ctx.currentTime);

    send.connect(delay);
    delay.connect(echoFilter);
    echoFilter.connect(feedback);
    feedback.connect(delay);
    echoFilter.connect(wetReturn);
    wetReturn.connect(bus);

    this.trackBus = bus;
    this.shimmerSend = send;
  }

  private buildNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * 0.16);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.unlocked = true;
    if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(() => {
          if (this.currentTrack && !this.muted && this.timerId === null) {
            this.startLoop();
          }
        })
        .catch(() => {});
    } else if (this.currentTrack && !this.muted && this.timerId === null) {
      this.startLoop();
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.72, now, 0.025);
    }
    if (muted) {
      this.stopLoop();
    } else if (this.unlocked && this.currentTrack && this.timerId === null) {
      const ctx = this.ensureContext();
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      this.startLoop();
    }
  }

  public setTrack(track: MusicTrackId | null): void {
    if (track === this.currentTrack) {
      if (track && !this.muted && this.unlocked && this.timerId === null) {
        this.startLoop();
      }
      return;
    }
    this.currentTrack = track;
    this.stepIndex = 0;
    this.stopLoop();

    if (this.ctx) {
      // Smoothly cross-fade out old pads/delay tails when changing rooms
      this.buildTrackBus(this.ctx);
    }

    if (track && !this.muted && this.unlocked) {
      this.startLoop();
    }
  }

  public stop(): void {
    this.currentTrack = null;
    this.stopLoop();
    if (this.ctx) {
      this.buildTrackBus(this.ctx);
    }
  }

  private startLoop(): void {
    if (this.timerId !== null || !this.currentTrack || this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    this.nextNoteTime = ctx.currentTime + 0.06;
    this.timerId = window.setInterval(() => this.scheduler(), this.lookaheadMs);
  }

  private stopLoop(): void {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private scheduler(): void {
    if (!this.ctx || !this.currentTrack || this.muted) return;
    if (this.ctx.state !== 'running') return;

    const track = TRACKS[this.currentTrack];
    const stepDuration = 60 / track.bpm / track.stepsPerBeat;

    // If tab was backgrounded, jump forward instead of bursting old notes
    if (this.nextNoteTime < this.ctx.currentTime - 0.25) {
      this.nextNoteTime = this.ctx.currentTime + 0.05;
    }

    while (this.nextNoteTime < this.ctx.currentTime + this.scheduleAheadSec) {
      this.scheduleStep(track, this.stepIndex, this.nextNoteTime, stepDuration);
      this.nextNoteTime += stepDuration;
      this.stepIndex = (this.stepIndex + 1) % track.lead.length;
    }
  }

  private scheduleStep(track: TrackData, idx: number, time: number, stepDur: number): void {
    if (!this.ctx || !this.trackBus) return;

    // 1. Lush warm ambient pad chords (Major 7th / add9) with slow attack & long floating release
    const padChord = track.padChords?.[idx];
    if (padChord && padChord.length > 0) {
      const holdDur = stepDur * (track.padSteps ?? 8);
      this.playAmbientPad(
        padChord,
        time,
        holdDur,
        track.padCutoffHz ?? 960,
        track.padGain ?? 0.036
      );
    }

    // 2. Lead voice (Square, Shimmer Harp/Bell, Cozy Folk Pluck, or Action/Metal Lead)
    const leadMidi = track.lead[idx];
    if (leadMidi !== null && leadMidi !== undefined) {
      const freq = midiToFreq(leadMidi);
      if (track.leadVoice === 'shimmer_harp') {
        this.playShimmerHarp(freq, time, stepDur * 2.8, track.leadGain);
      } else if (track.leadVoice === 'folk_pluck') {
        this.playFolkPluck(freq, time, stepDur * 1.9, track.leadGain);
      } else if (track.leadVoice === 'rock_lead') {
        this.playRockLead(freq, time, stepDur * 0.88, track.leadGain);
      } else {
        this.playWarmSquare(freq, time, stepDur * 0.86, track.leadGain);
      }
    }

    // 3. Optional harmony voice
    const harmMidi = track.harmony?.[idx];
    if (harmMidi !== null && harmMidi !== undefined) {
      this.playWarmSquare(midiToFreq(harmMidi), time, stepDur * 0.78, track.leadGain * 0.42);
    }

    // 4. Warm triangle bass (longer gentle sustain on dreamy/fireside tracks)
    const bassMidi = track.bass[idx];
    if (bassMidi !== null && bassMidi !== undefined) {
      const isCalm = track.leadVoice === 'shimmer_harp' || track.leadVoice === 'folk_pluck';
      const bassDur = isCalm ? stepDur * 4.5 : stepDur * 1.18;
      this.playTriangleBass(midiToFreq(bassMidi), time, bassDur, track.bassGain, isCalm);
    }

    // 5. Soft noise percussion (skipped completely on dreamy & fireside tracks)
    const percHit = track.perc[idx];
    if (percHit && track.percGain > 0) {
      if (percHit === 'K') {
        this.playSoftKick(time, track.percGain * 1.35);
      } else if (percHit === 'S') {
        this.playNoiseDrum(time, 0.065, 1650, 'bandpass', track.percGain * 0.95);
      } else if (percHit === 'H') {
        this.playNoiseDrum(time, 0.032, 5600, 'highpass', track.percGain * 0.45);
      }
    }
  }

  /**
   * Lush SNES-style warm ambient pad:
   * Gently detuned sine (-5 cents) + triangle (+6 cents) through a warm 800-1200Hz low-pass filter,
   * with slow blooming attack and long floating release envelope.
   */
  private playAmbientPad(
    midiNotes: number[],
    time: number,
    holdDuration: number,
    cutoffHz: number,
    totalVolume: number
  ): void {
    if (!this.ctx || !this.trackBus) return;
    const perNoteGain = totalVolume / Math.max(1, midiNotes.length);
    const attack = Math.min(0.75, holdDuration * 0.28);
    const release = Math.min(1.65, holdDuration * 0.45);
    const stopTime = time + holdDuration + release + 0.05;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoffHz, time);
    filter.Q.value = 0.7;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(perNoteGain, time + attack);
    env.gain.setValueAtTime(perNoteGain * 0.92, time + holdDuration);
    env.gain.exponentialRampToValueAtTime(0.0001, time + holdDuration + release);

    filter.connect(env);
    env.connect(this.trackBus);

    // Subtle shimmer bleed on the pad for atmospheric underwater/sanctuary warmth
    if (this.shimmerSend) {
      const padSend = this.ctx.createGain();
      padSend.gain.setValueAtTime(0.22, time);
      env.connect(padSend);
      padSend.connect(this.shimmerSend);
    }

    for (const midi of midiNotes) {
      const freq = midiToFreq(midi);

      const oscSine = this.ctx.createOscillator();
      oscSine.type = 'sine';
      oscSine.frequency.setValueAtTime(freq, time);
      oscSine.detune.setValueAtTime(-5, time);

      const oscTri = this.ctx.createOscillator();
      oscTri.type = 'triangle';
      oscTri.frequency.setValueAtTime(freq, time);
      oscTri.detune.setValueAtTime(6, time);

      const triTrim = this.ctx.createGain();
      triTrim.gain.setValueAtTime(0.42, time);

      oscSine.connect(filter);
      oscTri.connect(triTrim);
      triTrim.connect(filter);

      oscSine.start(time);
      oscTri.start(time);
      oscSine.stop(stopTime);
      oscTri.stop(stopTime);
    }
  }

  /**
   * Crystalline echoing SNES bell/harp voice (Aquatic Ambience / Fairy Fountain feel):
   * Pure sine + soft octave triangle shimmer feeding the DelayNode echo bus.
   */
  private playShimmerHarp(freq: number, time: number, duration: number, volume: number): void {
    if (!this.ctx || !this.trackBus) return;

    const oscFund = this.ctx.createOscillator();
    oscFund.type = 'sine';
    oscFund.frequency.setValueAtTime(freq, time);

    const oscBell = this.ctx.createOscillator();
    oscBell.type = 'triangle';
    oscBell.frequency.setValueAtTime(freq * 2, time);

    const bellTrim = this.ctx.createGain();
    bellTrim.gain.setValueAtTime(0.18, time);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, time);
    filter.frequency.exponentialRampToValueAtTime(1050, time + duration);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.018);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, volume * 0.28), time + duration * 0.45);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    oscFund.connect(filter);
    oscBell.connect(bellTrim);
    bellTrim.connect(filter);
    filter.connect(gain);
    gain.connect(this.trackBus);

    // Send generously into the DelayNode shimmer echo so notes float & drift
    if (this.shimmerSend) {
      const sendGain = this.ctx.createGain();
      sendGain.gain.setValueAtTime(0.72, time);
      gain.connect(sendGain);
      sendGain.connect(this.shimmerSend);
    }

    oscFund.start(time);
    oscBell.start(time);
    oscFund.stop(time + duration + 0.03);
    oscBell.stop(time + duration + 0.03);
  }

  /**
   * Warm acoustic-style Celtic triangle folk pluck for the Roundhouse fireside track.
   */
  private playFolkPluck(freq: number, time: number, duration: number, volume: number): void {
    if (!this.ctx || !this.trackBus) return;

    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1750, time);
    filter.frequency.exponentialRampToValueAtTime(680, time + duration);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, volume * 0.3), time + duration * 0.4);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.trackBus);

    // Gentle fireside wooden room ambience
    if (this.shimmerSend) {
      const sendGain = this.ctx.createGain();
      sendGain.gain.setValueAtTime(0.26, time);
      gain.connect(sendGain);
      sendGain.connect(this.shimmerSend);
    }

    osc.start(time);
    osc.stop(time + duration + 0.02);
  }

  /** Punchy bright retro rock/metal lead for Action Rock & Boss Shred tracks */
  private playRockLead(freq: number, time: number, duration: number, volume: number): void {
    if (!this.ctx || !this.trackBus) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2800, time);
    filter.Q.value = 1.4;

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(volume * 0.85, time + 0.008);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, volume * 0.5), time + duration * 0.7);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.trackBus);

    osc.start(time);
    osc.stop(time + duration + 0.02);
  }

  private playWarmSquare(freq: number, time: number, duration: number, volume: number): void {
    if (!this.ctx || !this.trackBus) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, time);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(3200, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, volume * 0.55), time + duration * 0.65);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.trackBus);

    osc.start(time);
    osc.stop(time + duration + 0.02);
  }

  private playTriangleBass(
    freq: number,
    time: number,
    duration: number,
    volume: number,
    softAttack = false
  ): void {
    if (!this.ctx || !this.trackBus) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    const attack = softAttack ? 0.14 : 0.012;
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(volume, time + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(gain);
    gain.connect(this.trackBus);

    osc.start(time);
    osc.stop(time + duration + 0.02);
  }

  private playSoftKick(time: number, volume: number): void {
    if (!this.ctx || !this.trackBus) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(135, time);
    osc.frequency.exponentialRampToValueAtTime(44, time + 0.075);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.085);

    osc.connect(gain);
    gain.connect(this.trackBus);

    osc.start(time);
    osc.stop(time + 0.1);
  }

  private playNoiseDrum(
    time: number,
    duration: number,
    cutoffHz: number,
    filterType: BiquadFilterType,
    volume: number
  ): void {
    if (!this.ctx || !this.trackBus || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(cutoffHz, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.trackBus);

    src.start(time);
    src.stop(time + duration + 0.02);
  }
}

const sequencer = new ChiptuneSequencer();

export function setMusicTrack(track: MusicTrackId | null): void {
  sequencer.setTrack(track);
}

export function setMusicMuted(muted: boolean): void {
  sequencer.setMuted(muted);
}

export function unlockMusicAudio(): void {
  sequencer.unlock();
}

export function stopMusic(): void {
  sequencer.stop();
}
