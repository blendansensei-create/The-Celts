// Zero-dependency 100% offline Multi-Style Web Audio API Chiptune & Ambient Synthesizer
// Voices:
//   - Dreamy Ambient Pad (detuned sine+triangle -> warm 800-1200Hz lowpass) & DelayNode Echo Harp
//   - Cozy Acoustic-Style Triangle Folk Plucks over a warm low hearth pad
//   - Bouncy NES Staccato Square Lead & Playful Triangle Bass
//   - Scary Horror Palette (deep heartbeat sine sub-bass, LFO-vibrato ghost theremin on m2/tritone,
//     creeping music-box chimes with dark echo, and tense dissonant stabs)
//   - 8-Bit Action Rock & Dark 16-Bit Heavy Metal Guitar (dual detuned sawtooth -> WaveShaperNode
//     overdrive/distortion + fast double-kick pitch-drop drums, noise snare & hi-hat)
//   - 8-Bit Sea Shanty & Fast Platformer Sprint
// Supports dynamic +15% low-health tempo boost (1 Heart), clean track-switch node cleanup,
// classroom-friendly level-matched master volume, and one-tap Mute/Unmute.

export type MusicTrackId =
  | 'title_overworld'
  | 'cozy_fireside'
  | 'dreamy_ambient'
  | 'upbeat_puzzle'
  | 'horror'
  | 'action_rock'
  | 'heavy_metal'
  | 'sea_shanty'
  | 'celtic_dash'
  | 'victory';

export const MUSIC_TRACK_LABELS: Record<MusicTrackId, string> = {
  title_overworld: 'Celtic Folk Jig',
  cozy_fireside: 'Cozy Fireside Folk',
  dreamy_ambient: 'Dreamy Ambience',
  upbeat_puzzle: 'Quirky NES Puzzle',
  horror: 'Spooky Horror',
  action_rock: '8-Bit Action Rock',
  heavy_metal: 'Heavy Metal Boss',
  sea_shanty: '8-Bit Sea Shanty',
  celtic_dash: 'Platformer Sprint',
  victory: 'Victory Fanfare',
};

type LeadVoiceKind =
  | 'square'
  | 'bouncy_nes'
  | 'shimmer_harp'
  | 'folk_pluck'
  | 'rock_lead'
  | 'metal_guitar'
  | 'horror_theremin';

interface TrackData {
  bpm: number;
  stepsPerBeat: number; // 2 = eighth notes, 3 = triplet/jig, 4 = sixteenth notes
  leadVoice: LeadVoiceKind;
  trackTrim: number; // Per-track classroom level-matching trim (0.65..1.15)
  lead: Array<number | null>; // MIDI note numbers
  harmony?: Array<number | null>; // Optional second voice (or metal chug / music-box chimes)
  padChords?: Array<number[] | null>; // Ambient pad chords OR horror dissonant stabs
  padSteps?: number;
  padCutoffHz?: number;
  padGain?: number;
  isHorrorStabs?: boolean; // When true, padChords trigger eerie dissonant stabs instead of lush pads
  isMusicBoxHarmony?: boolean; // When true, harmony triggers creeping dark-echo music-box chimes
  isMetalChug?: boolean; // When true, bass triggers heavy distorted palm-muted E-Phrygian power chords
  bass: Array<number | null>; // Triangle bass OR heartbeat sine sub-bass
  isHeartbeatBass?: boolean;
  perc: Array<'' | 'K' | 'S' | 'H' | 'D'>; // K=kick, D=double-kick 16th pair, S=snare, H=hi-hat
  leadGain: number;
  bassGain: number;
  percGain: number;
}

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/** Soft symmetrical overdrive curve for 16-bit heavy metal guitar clarity at classroom volume */
function createOverdriveCurve(amount = 28): Float32Array<ArrayBuffer> {
  const samples = 512;
  const buffer = new ArrayBuffer(samples * 4);
  const curve = new Float32Array(buffer);
  const deg = Math.PI / 180;
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1;
    curve[i] = ((3 + amount) * x * 20 * deg) / (Math.PI + amount * Math.abs(x));
  }
  return curve;
}

const TRACKS: Record<MusicTrackId, TrackData> = {
  // 1. TITLE & OVERWORLD MAP: Heroic, upbeat 6/8 Celtic folk jig in D Dorian
  title_overworld: {
    bpm: 118,
    stepsPerBeat: 3,
    leadVoice: 'square',
    trackTrim: 0.95,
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

  // 2. LOCATION 1 (THE ROUNDHOUSE): Cozy, relaxed fireside folk plucks over a warm low pad
  cozy_fireside: {
    bpm: 84,
    stepsPerBeat: 2,
    leadVoice: 'folk_pluck',
    trackTrim: 1.0,
    leadGain: 0.048,
    bassGain: 0.052,
    percGain: 0,
    padSteps: 8,
    padCutoffHz: 840,
    padGain: 0.032,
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
    lead: [
      67, 71, 74, 71, 76, null, 74, 71,
      71, 74, 79, 76, 74, null, 71, null,
      72, 74, 76, 79, 76, null, 74, 72,
      74, 71, 69, null, 71, 74, 69, null,
      67, 71, 74, 79, 81, null, 79, 74,
      76, 79, 76, 74, 72, null, 74, 76,
      74, 72, 71, 69, 71, null, 74, null,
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
    perc: Array(64).fill('') as Array<'' | 'K' | 'S' | 'H' | 'D'>,
  },

  // 3. LOCATION 4 (NEWGRANGE): Slow, dreamy & relaxed ancient ambience (Maj7/add9 pads + echoing harp)
  dreamy_ambient: {
    bpm: 66,
    stepsPerBeat: 2,
    leadVoice: 'shimmer_harp',
    trackTrim: 1.05,
    leadGain: 0.038,
    bassGain: 0.044,
    percGain: 0,
    padSteps: 8,
    padCutoffHz: 960,
    padGain: 0.038,
    padChords: [
      [60, 64, 67, 71], null, null, null, null, null, null, null,
      [53, 60, 64, 67], null, null, null, null, null, null, null,
      [57, 64, 67, 71], null, null, null, null, null, null, null,
      [55, 62, 64, 69], null, null, null, null, null, null, null,
      [53, 57, 64, 67], null, null, null, null, null, null, null,
      [52, 59, 62, 67], null, null, null, null, null, null, null,
      [50, 57, 60, 64], null, null, null, null, null, null, null,
      [55, 59, 62, 69], null, null, null, null, null, null, null,
    ],
    lead: [
      76, null, 79, null, 83, null, 86, null,
      84, null, 79, null, 76, null, null, 79,
      83, null, 79, null, 76, null, 74, null,
      76, null, 79, null, 81, null, null, null,
      88, null, 86, null, 84, null, 79, null,
      83, null, 79, null, 76, null, 74, null,
      76, null, 79, null, 81, null, 76, null,
      74, null, 79, null, 83, null, null, null,
    ],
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
    perc: Array(64).fill('') as Array<'' | 'K' | 'S' | 'H' | 'D'>,
  },

  // 4. LOCATION 6 (NAVAN FORT) & LOCATION 12 (ROCK OF CASHEL): Fun, quirky, toe-tapping NES puzzle music
  upbeat_puzzle: {
    bpm: 116,
    stepsPerBeat: 2,
    leadVoice: 'bouncy_nes',
    trackTrim: 0.94,
    leadGain: 0.042,
    bassGain: 0.064,
    percGain: 0.025,
    lead: [
      79, null, 76, 79, 83, null, 81, 79,
      76, 74, 76, 79, 74, null, 71, null,
      76, null, 79, 81, 83, null, 79, 76,
      78, 81, 86, 81, 79, null, 74, null,
      83, 86, 83, 81, 79, null, 76, 79,
      81, 83, 81, 79, 76, null, 74, null,
      76, 79, 81, 83, 86, null, 81, 78,
      79, null, 74, 79, 83, null, null, null,
    ],
    harmony: [
      74, null, 71, 74, 79, null, 76, 74,
      72, 71, 72, 74, 71, null, null, null,
      72, null, 74, 76, 79, null, 74, 72,
      74, 78, 81, 78, 74, null, null, null,
      79, 81, 79, 76, 74, null, 72, 74,
      76, 79, 76, 74, 72, null, 71, null,
      72, 74, 76, 79, 81, null, 78, 74,
      74, null, 71, 74, 79, null, null, null,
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

  // 5. LOCATION 2 (DRUID'S GATE), LOCATION 3 (HILL OF TARA), & LOCATION 9 (RATHCROGHAN 3D BOSS):
  // Scary / tense horror palette: muffled heartbeat sub-bass, eerie LFO ghost theremin on m2/tritone,
  // creeping music-box chimes with dark echo, and tense dissonant stabs.
  horror: {
    bpm: 88,
    stepsPerBeat: 2,
    leadVoice: 'horror_theremin',
    trackTrim: 0.96,
    leadGain: 0.036,
    bassGain: 0.095,
    percGain: 0,
    isHeartbeatBass: true,
    isHorrorStabs: true,
    isMusicBoxHarmony: true,
    padGain: 0.038,
    // Eerie detuned ghost theremin creeping across minor-2nd (E5-F5) & tritone (E5-Bb5 / B4-F5)
    lead: [
      // Bar 1: ominous E5 -> F5 minor-2nd creep
      76, null, null, null, 77, null, null, null,
      // Bar 2: tritone drop to Bb4 -> haunting hold
      70, null, null, null, null, null, 71, null,
      // Bar 3: rising chromatic dread E5 -> F5 -> Bb5 tritone peak
      76, null, null, 77, 82, null, null, null,
      // Bar 4: chilling fall back to A4 -> E5
      81, null, null, null, 76, null, null, null,
      // Bar 5: ghostly silence + sudden high tritone whisper
      null, null, null, null, 83, null, 82, null,
      // Bar 6: minor-2nd moan F5 -> E5
      77, null, null, null, 76, null, null, null,
      // Bar 7: dark descent C5 -> B4 -> Bb4
      72, null, 71, null, 70, null, null, null,
      // Bar 8: hollow fade to E4
      64, null, null, null, null, null, null, null,
    ],
    // Creeping music-box chimes echoing softly in the shadows
    harmony: [
      null, null, 88, null, null, null, 89, null,
      null, null, 82, null, null, null, null, 83,
      null, null, 88, null, null, 89, null, null,
      null, 82, null, null, 83, null, null, null,
      88, null, 89, null, null, null, 94, null,
      null, null, 89, null, 88, null, null, null,
      null, 84, null, 83, null, 82, null, null,
      88, null, null, null, null, null, 89, null,
    ],
    // Tense dissonant minor-2nd / tritone stabs on key moments
    padChords: [
      null, null, null, null, null, null, null, null,
      [52, 53, 58], null, null, null, null, null, null, null,
      null, null, null, null, null, null, null, null,
      [52, 58, 64], null, null, null, null, null, null, null,
      null, null, null, null, [53, 59, 65], null, null, null,
      null, null, null, null, null, null, null, null,
      [52, 53, 58], null, null, null, [50, 56, 62], null, null, null,
      null, null, null, null, null, null, null, null,
    ],
    // Deep muffled heartbeat sub-bass: thump-thump ... pause ... thump-thump ... pause ...
    bass: [
      36, null, 36, null, null, null, null, null,
      36, null, 36, null, null, null, null, null,
      36, null, 36, null, null, null, null, null,
      36, null, 36, null, null, null, null, null,
      36, null, 36, null, null, null, null, null,
      36, null, 36, null, null, null, null, null,
      36, null, 36, null, null, null, null, null,
      36, null, 36, null, null, null, null, null,
    ],
    perc: Array(64).fill('') as Array<'' | 'K' | 'S' | 'H' | 'D'>,
  },

  // 6. LOCATION 7 (DÚN AONGHASA), 8 (UISNEACH), 10 (GRIANÁN), 11 (CROAGH PATRICK):
  // Driving, fast-tempo 8-bit retro action rock
  action_rock: {
    bpm: 138,
    stepsPerBeat: 2,
    leadVoice: 'rock_lead',
    trackTrim: 0.9,
    leadGain: 0.044,
    bassGain: 0.07,
    percGain: 0.034,
    lead: [
      76, 76, 79, 76, 83, 81, 79, 76,
      74, 76, 79, 81, 79, null, 76, null,
      79, 79, 83, 81, 79, 76, 74, 76,
      78, 81, 83, 86, 83, null, 79, null,
      88, 88, 86, 83, 81, 79, 83, 81,
      79, 76, 79, 83, 81, null, 79, 76,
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

  // 7. LOCATION 5 (GIANT'S CAUSEWAY) & FINAL BOSS (THE ARCH-DRUID):
  // Dark, ominous 16-bit heavy metal shred in E Phrygian / tritone with WaveShaper overdrive & double-kick drums
  heavy_metal: {
    bpm: 154,
    stepsPerBeat: 2,
    leadVoice: 'metal_guitar',
    trackTrim: 0.76, // Level-matched carefully so distorted guitar matches classroom comfort!
    isMetalChug: true,
    leadGain: 0.044,
    bassGain: 0.056,
    percGain: 0.042,
    // Fierce E Phrygian (E-F-G-A-B-C-D) + ominous Bb tritone shred melody
    lead: [
      // Bar 1: E5 -> F5 Phrygian bite -> tritone Bb5 -> B5
      76, 76, 77, 76, 82, 83, 79, 77,
      // Bar 2: menacing chromatic run
      76, null, 76, 77, 79, 82, 83, 84,
      // Bar 3: relentless shred climb
      88, 88, 89, 88, 84, 83, 82, 79,
      // Bar 4: brutal tritone drop & turnaround
      77, 79, 82, 83, 88, null, 82, null,
      // Bar 5: soaring dark solo phrase
      88, 89, 88, 84, 83, 82, 79, 77,
      // Bar 6: E Phrygian gallop
      76, 79, 83, 88, 84, 83, 79, 77,
      // Bar 7: dark Bb -> A -> G -> F shred descent
      82, 81, 79, 77, 76, 77, 79, 77,
      // Bar 8: slamming E power finish
      76, null, 82, null, 88, null, null, null,
    ],
    // Palm-muted heavy distorted power-chord root chugs (E2=40, F2=41, G2=43, Bb2=46, B2=47, C3=48)
    bass: [
      40, 40, 40, 41, 40, 40, 46, 47,
      40, 40, 40, 41, 43, 46, 47, 48,
      40, 40, 41, 40, 48, 47, 46, 43,
      41, 41, 46, 46, 47, 47, 46, 41,
      40, 40, 40, 48, 47, 46, 43, 41,
      40, 40, 43, 40, 48, 47, 43, 41,
      46, 46, 45, 45, 43, 43, 41, 41,
      40, 40, 46, 46, 40, null, 41, null,
    ],
    // Double-kick ('D') + thunderous snare & hi-hat metal drumming
    perc: [
      'D', 'H', 'S', 'H', 'D', 'H', 'S', 'H',
      'D', 'H', 'S', 'K', 'D', 'K', 'S', 'H',
      'D', 'H', 'S', 'H', 'D', 'H', 'S', 'H',
      'D', 'K', 'S', 'K', 'D', 'S', 'S', 'H',
      'D', 'H', 'S', 'H', 'D', 'H', 'S', 'H',
      'D', 'H', 'S', 'K', 'D', 'K', 'S', 'H',
      'D', 'K', 'S', 'H', 'D', 'K', 'S', 'S',
      'D', 'H', 'S', 'D', 'K', 'H', 'S', '',
    ],
  },

  // 8. SCOTLAND BOAT CROSSING: Upbeat 8-bit Celtic Sea Shanty bounce (6/8 rollicking rhythm in G major)
  sea_shanty: {
    bpm: 122,
    stepsPerBeat: 3,
    leadVoice: 'bouncy_nes',
    trackTrim: 0.94,
    leadGain: 0.044,
    bassGain: 0.068,
    percGain: 0.03,
    lead: [
      // Bar 1-2: "Heave ho!" G major sea shanty hook
      74, 79, 79, 79, 81, 83,
      83, 81, 79, 78, 76, 74,
      // Bar 3-4: C -> D rolling wave answer
      76, 79, 81, 83, 81, 79,
      78, 76, 74, 74, null, 74,
      // Bar 5-6: High sea-spray chorus
      83, 86, 86, 86, 83, 81,
      79, 81, 83, 79, 76, 74,
      // Bar 7-8: Land ahoy! G major home cadence
      76, 79, 81, 83, 81, 78,
      79, null, 74, 79, null, null,
    ],
    harmony: [
      71, 74, 74, 74, 76, 79,
      79, 76, 74, 74, 72, 71,
      72, 74, 76, 79, 76, 74,
      74, 72, 71, 71, null, null,
      79, 81, 81, 81, 79, 76,
      74, 76, 79, 74, 72, 71,
      72, 74, 76, 79, 76, 74,
      74, null, 71, 74, null, null,
    ],
    bass: [
      43, null, 50, 43, null, 50,
      43, null, 50, 50, null, 45,
      48, null, 55, 43, null, 50,
      50, null, 57, 50, null, 45,
      43, null, 50, 43, null, 50,
      48, null, 55, 43, null, 50,
      48, null, 55, 50, null, 57,
      43, null, 50, 43, null, null,
    ],
    perc: [
      'K', '', 'H', 'S', '', 'H',
      'K', '', 'H', 'S', '', 'H',
      'K', '', 'H', 'S', '', 'H',
      'K', 'H', 'S', 'K', '', '',
      'K', '', 'H', 'S', '', 'H',
      'K', '', 'H', 'S', '', 'H',
      'K', '', 'H', 'S', 'H', 'H',
      'K', 'H', 'S', 'K', '', '',
    ],
  },

  // 9. CELTIC DASH: Fast, joyful NES platformer sprint track in C Major
  celtic_dash: {
    bpm: 146,
    stepsPerBeat: 2,
    leadVoice: 'bouncy_nes',
    trackTrim: 0.92,
    leadGain: 0.044,
    bassGain: 0.068,
    percGain: 0.032,
    lead: [
      // Bright Mario-inspired joyful jumping hook
      76, 76, null, 76, null, 72, 76, null,
      79, null, null, null, 67, null, null, null,
      // Playful syncopated sprint
      72, null, 76, 79, 81, null, 79, 76,
      74, 76, 79, 83, 81, null, 79, null,
      // High triumphant platform leap
      84, null, 83, 81, 79, null, 76, 79,
      81, 83, 84, 86, 84, null, 79, null,
      // Fast joyful loop turnaround
      76, 79, 81, 84, 83, 81, 79, 74,
      72, null, 76, 79, 84, null, null, null,
    ],
    harmony: [
      72, 72, null, 72, null, 67, 72, null,
      74, null, null, null, 62, null, null, null,
      67, null, 72, 74, 76, null, 74, 72,
      71, 72, 74, 79, 76, null, 74, null,
      79, null, 79, 76, 74, null, 72, 74,
      76, 79, 79, 83, 79, null, 74, null,
      72, 74, 76, 79, 79, 76, 74, 71,
      67, null, 72, 74, 79, null, null, null,
    ],
    bass: [
      48, null, 55, null, 48, null, 55, null,
      43, null, 50, null, 43, null, 47, null,
      48, null, 55, null, 41, null, 48, null,
      43, null, 50, null, 43, null, 50, null,
      48, null, 55, null, 45, null, 52, null,
      41, null, 48, null, 43, null, 50, null,
      48, null, 55, null, 43, null, 50, null,
      48, null, 55, null, 48, null, 55, null,
    ],
    perc: [
      'K', 'H', 'S', 'H', 'K', 'H', 'S', 'H',
      'K', 'H', 'S', 'K', 'S', 'H', 'S', '',
      'K', 'H', 'S', 'H', 'K', 'H', 'S', 'H',
      'K', 'K', 'S', 'H', 'K', 'H', 'S', 'H',
      'K', 'H', 'S', 'H', 'K', 'H', 'S', 'H',
      'K', 'K', 'S', 'H', 'K', 'H', 'S', 'H',
      'K', 'H', 'S', 'H', 'K', 'H', 'S', 'H',
      'K', 'H', 'S', 'K', 'K', '', 'S', '',
    ],
  },

  // 10. 12/12 CONGRATULATIONS SCREEN: Triumphant brassy chiptune victory fanfare
  victory: {
    bpm: 124,
    stepsPerBeat: 2,
    leadVoice: 'square',
    trackTrim: 0.96,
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
  private distortionCurve: Float32Array<ArrayBuffer> | null = null;
  private activeNodes: Set<AudioScheduledSourceNode> = new Set();

  private currentTrack: MusicTrackId | null = null;
  private muted = false;
  private speechDucked = false;
  private readonly baseMasterGain = 0.72;
  private readonly speechDuckFactor = 0.2;
  private lowHealthBoost = false;
  private unlocked = false;

  private stepIndex = 0;
  private nextNoteTime = 0;
  private timerId: number | null = null;

  private readonly lookaheadMs = 25;
  private readonly scheduleAheadSec = 0.14;

  private getTargetMasterGain(): number {
    if (this.muted) return 0;
    return this.speechDucked ? this.baseMasterGain * this.speechDuckFactor : this.baseMasterGain;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.getTargetMasterGain(), this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      this.distortionCurve = createOverdriveCurve(26);
      this.noiseBuffer = this.buildNoiseBuffer(this.ctx);
      this.buildTrackBus(this.ctx, 1.0);
    }
    return this.ctx;
  }

  /** Tracks every scheduled oscillator/buffer source so track switches stop all old audio cleanly */
  private trackNode(node: AudioScheduledSourceNode): void {
    this.activeNodes.add(node);
    node.onended = () => {
      this.activeNodes.delete(node);
    };
  }

  private silenceActiveNodes(ctx: AudioContext): void {
    const stopAt = ctx.currentTime + 0.11;
    for (const node of Array.from(this.activeNodes)) {
      try {
        node.stop(stopAt);
      } catch {
        // Already stopped or not started
      }
    }
    this.activeNodes.clear();
  }

  /** Creates a fresh level-matched per-track bus + SNES-style DelayNode shimmer echo return */
  private buildTrackBus(ctx: AudioContext, trim: number): void {
    if (!this.masterGain) return;

    // Gracefully fade out & cleanly terminate previous track's nodes so tracks NEVER overlap
    if (this.trackBus) {
      const oldBus = this.trackBus;
      const now = ctx.currentTime;
      this.silenceActiveNodes(ctx);
      try {
        oldBus.gain.cancelScheduledValues(now);
        oldBus.gain.setValueAtTime(Math.max(0.0001, oldBus.gain.value), now);
        oldBus.gain.linearRampToValueAtTime(0.0001, now + 0.1);
        window.setTimeout(() => {
          try {
            oldBus.disconnect();
          } catch {
            // Ignore disconnect errors
          }
        }, 160);
      } catch {
        // Ignore ramp errors
      }
    }

    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.0001, ctx.currentTime);
    bus.gain.linearRampToValueAtTime(trim, ctx.currentTime + 0.09);
    bus.connect(this.masterGain);

    // Subtle SNES ambient / dark-horror echo bus: DelayNode -> warm lowpass -> soft feedback -> trackBus
    const send = ctx.createGain();
    send.gain.setValueAtTime(1.0, ctx.currentTime);

    const delay = ctx.createDelay(1.0);
    delay.delayTime.setValueAtTime(0.36, ctx.currentTime);

    const echoFilter = ctx.createBiquadFilter();
    echoFilter.type = 'lowpass';
    echoFilter.frequency.setValueAtTime(1500, ctx.currentTime);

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
      this.masterGain.gain.setTargetAtTime(this.getTargetMasterGain(), now, 0.02);
    }
    if (muted) {
      this.stopLoop();
      if (this.ctx) this.silenceActiveNodes(this.ctx);
    } else if (this.unlocked && this.currentTrack && this.timerId === null) {
      const ctx = this.ensureContext();
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      this.startLoop();
    }
  }

  /** Smoothly lowers music master gain to ~20% while Read Aloud speech plays, then restores cleanly */
  public setDucked(ducked: boolean): void {
    if (this.speechDucked === ducked) return;
    this.speechDucked = ducked;
    if (this.ctx && this.masterGain && !this.muted) {
      const now = this.ctx.currentTime;
      const target = this.getTargetMasterGain();
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
      this.masterGain.gain.linearRampToValueAtTime(target, now + (ducked ? 0.14 : 0.28));
    }
  }

  /** Subtly speeds up tempo by +15% when the player drops to 1 Heart in a hazard/enemy room */
  public setLowHealth(isLow: boolean): void {
    this.lowHealthBoost = isLow;
  }

  private trackListeners = new Set<(track: MusicTrackId | null) => void>();

  public getTrack(): MusicTrackId | null {
    return this.currentTrack;
  }

  public subscribeTrack(listener: (track: MusicTrackId | null) => void): () => void {
    this.trackListeners.add(listener);
    return () => {
      this.trackListeners.delete(listener);
    };
  }

  private notifyTrackListeners(): void {
    this.trackListeners.forEach((fn) => fn(this.currentTrack));
  }

  public setTrack(track: MusicTrackId | null): void {
    if (track === this.currentTrack) {
      if (track && !this.muted && this.unlocked && this.timerId === null) {
        this.startLoop();
      }
      return;
    }
    this.currentTrack = track;
    this.lowHealthBoost = false;
    this.stepIndex = 0;
    this.stopLoop();
    this.notifyTrackListeners();

    if (this.ctx) {
      const trim = track ? TRACKS[track].trackTrim : 1.0;
      this.buildTrackBus(this.ctx, trim);
    }

    if (track && !this.muted && this.unlocked) {
      this.startLoop();
    }
  }

  public stop(): void {
    this.currentTrack = null;
    this.lowHealthBoost = false;
    this.stopLoop();
    this.notifyTrackListeners();
    if (this.ctx) {
      this.buildTrackBus(this.ctx, 1.0);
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
    const effectiveBpm = this.lowHealthBoost ? track.bpm * 1.15 : track.bpm;
    const stepDuration = 60 / effectiveBpm / track.stepsPerBeat;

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

    // 1. Ambient Pads OR Horror Dissonant Stabs
    const chord = track.padChords?.[idx];
    if (chord && chord.length > 0) {
      if (track.isHorrorStabs) {
        this.playHorrorStab(chord, time, stepDur * 1.8, track.padGain ?? 0.036);
      } else {
        const holdDur = stepDur * (track.padSteps ?? 8);
        this.playAmbientPad(
          chord,
          time,
          holdDur,
          track.padCutoffHz ?? 960,
          track.padGain ?? 0.036
        );
      }
    }

    // 2. Lead Voice
    const leadMidi = track.lead[idx];
    if (leadMidi !== null && leadMidi !== undefined) {
      const freq = midiToFreq(leadMidi);
      if (track.leadVoice === 'shimmer_harp') {
        this.playShimmerHarp(freq, time, stepDur * 2.8, track.leadGain);
      } else if (track.leadVoice === 'folk_pluck') {
        this.playFolkPluck(freq, time, stepDur * 1.9, track.leadGain);
      } else if (track.leadVoice === 'bouncy_nes') {
        this.playWarmSquare(freq, time, stepDur * 0.62, track.leadGain);
      } else if (track.leadVoice === 'rock_lead') {
        this.playRockLead(freq, time, stepDur * 0.88, track.leadGain);
      } else if (track.leadVoice === 'metal_guitar') {
        this.playDistortedMetalGuitar(freq, time, stepDur * 0.9, track.leadGain, false);
      } else if (track.leadVoice === 'horror_theremin') {
        this.playGhostTheremin(freq, time, stepDur * 3.1, track.leadGain);
      } else {
        this.playWarmSquare(freq, time, stepDur * 0.86, track.leadGain);
      }
    }

    // 3. Harmony Voice (Square harmony OR Creeping Music-Box Chimes)
    const harmMidi = track.harmony?.[idx];
    if (harmMidi !== null && harmMidi !== undefined) {
      if (track.isMusicBoxHarmony) {
        this.playMusicBoxChime(midiToFreq(harmMidi), time, stepDur * 2.4, track.leadGain * 0.68);
      } else {
        this.playWarmSquare(midiToFreq(harmMidi), time, stepDur * 0.76, track.leadGain * 0.42);
      }
    }

    // 4. Bass Voice (Heartbeat Sub-Bass, Distorted Metal Chug, or Warm Triangle Bass)
    const bassMidi = track.bass[idx];
    if (bassMidi !== null && bassMidi !== undefined) {
      const freq = midiToFreq(bassMidi);
      if (track.isHeartbeatBass) {
        this.playHeartbeatSub(time, track.bassGain);
      } else if (track.isMetalChug) {
        // Distorted E-Phrygian palm-muted power chord (root + 5th) + tight sub-triangle
        this.playDistortedMetalGuitar(freq * 2, time, stepDur * 0.68, track.bassGain * 0.58, true);
        this.playTriangleBass(freq, time, stepDur * 0.85, track.bassGain * 0.75, false);
      } else {
        const isCalm = track.leadVoice === 'shimmer_harp' || track.leadVoice === 'folk_pluck';
        const bassDur = isCalm ? stepDur * 4.5 : stepDur * 1.12;
        this.playTriangleBass(freq, time, bassDur, track.bassGain, isCalm);
      }
    }

    // 5. Percussion (Soft Kick, Fast Double-Kick Pair, Crisp Noise Snare, Hi-Hat)
    const percHit = track.perc[idx];
    if (percHit && track.percGain > 0) {
      if (percHit === 'K') {
        this.playSoftKick(time, track.percGain * 1.35);
      } else if (percHit === 'D') {
        this.playSoftKick(time, track.percGain * 1.4);
        this.playSoftKick(time + stepDur * 0.5, track.percGain * 1.15);
      } else if (percHit === 'S') {
        this.playNoiseDrum(time, 0.068, 1680, 'bandpass', track.percGain * 0.96);
      } else if (percHit === 'H') {
        this.playNoiseDrum(time, 0.032, 5600, 'highpass', track.percGain * 0.45);
      }
    }
  }

  /** Warm detuned sine + triangle pad through 800-1200Hz low-pass filter with slow attack & floating release */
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
    const stopTime = time + holdDuration + release + 0.04;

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

      this.trackNode(oscSine);
      this.trackNode(oscTri);
      oscSine.start(time);
      oscTri.start(time);
      oscSine.stop(stopTime);
      oscTri.stop(stopTime);
    }
  }

  /** Crystalline SNES echoing harp/bell voice feeding the DelayNode shimmer bus */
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

    if (this.shimmerSend) {
      const sendGain = this.ctx.createGain();
      sendGain.gain.setValueAtTime(0.72, time);
      gain.connect(sendGain);
      sendGain.connect(this.shimmerSend);
    }

    this.trackNode(oscFund);
    this.trackNode(oscBell);
    oscFund.start(time);
    oscBell.start(time);
    oscFund.stop(time + duration + 0.03);
    oscBell.stop(time + duration + 0.03);
  }

  /** Cozy acoustic-style triangle folk pluck for The Roundhouse */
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

    if (this.shimmerSend) {
      const sendGain = this.ctx.createGain();
      sendGain.gain.setValueAtTime(0.26, time);
      gain.connect(sendGain);
      sendGain.connect(this.shimmerSend);
    }

    this.trackNode(osc);
    osc.start(time);
    osc.stop(time + duration + 0.02);
  }

  /** Eerie detuned Ghost Theremin with slow LFO vibrato for spooky/horror rooms */
  private playGhostTheremin(freq: number, time: number, duration: number, volume: number): void {
    if (!this.ctx || !this.trackBus) return;

    const oscA = this.ctx.createOscillator();
    oscA.type = 'sine';
    oscA.frequency.setValueAtTime(freq, time);

    const oscB = this.ctx.createOscillator();
    oscB.type = 'triangle';
    oscB.frequency.setValueAtTime(freq, time);
    oscB.detune.setValueAtTime(11, time);

    // Slow ghostly LFO vibrato (~4.6 Hz) modulating pitch for eerie wavering wail
    const lfo = this.ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(4.6, time);

    const lfoDepth = this.ctx.createGain();
    lfoDepth.gain.setValueAtTime(freq * 0.018, time);
    lfo.connect(lfoDepth);
    lfoDepth.connect(oscA.frequency);
    lfoDepth.connect(oscB.frequency);

    const triTrim = this.ctx.createGain();
    triTrim.gain.setValueAtTime(0.28, time);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(Math.min(1800, freq * 1.4), time);
    filter.Q.value = 1.6;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(volume, time + duration * 0.25);
    gain.gain.setValueAtTime(volume * 0.85, time + duration * 0.72);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    oscA.connect(filter);
    oscB.connect(triTrim);
    triTrim.connect(filter);
    filter.connect(gain);
    gain.connect(this.trackBus);

    if (this.shimmerSend) {
      const sendGain = this.ctx.createGain();
      sendGain.gain.setValueAtTime(0.65, time);
      gain.connect(sendGain);
      sendGain.connect(this.shimmerSend);
    }

    this.trackNode(oscA);
    this.trackNode(oscB);
    this.trackNode(lfo);
    oscA.start(time);
    oscB.start(time);
    lfo.start(time);
    oscA.stop(time + duration + 0.04);
    oscB.stop(time + duration + 0.04);
    lfo.stop(time + duration + 0.04);
  }

  /** Creeping high-register Music-Box chime sent into the dark echo bus */
  private playMusicBoxChime(freq: number, time: number, duration: number, volume: number): void {
    if (!this.ctx || !this.trackBus) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    osc.detune.setValueAtTime(-6, time); // Slightly haunted detune

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(gain);
    gain.connect(this.trackBus);

    if (this.shimmerSend) {
      const sendGain = this.ctx.createGain();
      sendGain.gain.setValueAtTime(0.82, time);
      gain.connect(sendGain);
      sendGain.connect(this.shimmerSend);
    }

    this.trackNode(osc);
    osc.start(time);
    osc.stop(time + duration + 0.03);
  }

  /** Deep muffled heartbeat sub-bass pulse ("thump-thump... pause...") */
  private playHeartbeatSub(time: number, volume: number): void {
    if (!this.ctx || !this.trackBus) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(66, time);
    osc.frequency.exponentialRampToValueAtTime(34, time + 0.2);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(140, time);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.24);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.trackBus);

    this.trackNode(osc);
    osc.start(time);
    osc.stop(time + 0.26);
  }

  /** Tense dissonant minor-second / tritone stab chord */
  private playHorrorStab(midiNotes: number[], time: number, duration: number, volume: number): void {
    if (!this.ctx || !this.trackBus) return;
    const perNote = volume / Math.max(1, midiNotes.length);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, time);
    filter.frequency.exponentialRampToValueAtTime(340, time + duration);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(perNote, time + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    filter.connect(env);
    env.connect(this.trackBus);

    if (this.shimmerSend) {
      const sendGain = this.ctx.createGain();
      sendGain.gain.setValueAtTime(0.45, time);
      env.connect(sendGain);
      sendGain.connect(this.shimmerSend);
    }

    for (const midi of midiNotes) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(midiToFreq(midi), time);
      osc.connect(filter);
      this.trackNode(osc);
      osc.start(time);
      osc.stop(time + duration + 0.03);
    }
  }

  /**
   * Dark 16-bit Heavy Metal Guitar:
   * Dual detuned sawtooth oscillators routed through a WaveShaperNode overdrive/distortion curve
   * and warm cabinet low-pass filter so it shreds hard while staying classroom-safe.
   */
  private playDistortedMetalGuitar(
    freq: number,
    time: number,
    duration: number,
    volume: number,
    powerChord: boolean
  ): void {
    if (!this.ctx || !this.trackBus) return;

    const shaper = this.ctx.createWaveShaper();
    if (this.distortionCurve) {
      shaper.curve = this.distortionCurve;
    }
    shaper.oversample = '2x';

    // Cabinet low-pass filter removes fizzy digital harshness while preserving crunchy midrange
    const cabFilter = this.ctx.createBiquadFilter();
    cabFilter.type = 'lowpass';
    cabFilter.frequency.setValueAtTime(powerChord ? 1650 : 2500, time);
    cabFilter.Q.value = 1.1;

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(volume, time + 0.007);
    env.gain.exponentialRampToValueAtTime(Math.max(0.0001, volume * 0.52), time + duration * 0.72);
    env.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    shaper.connect(cabFilter);
    cabFilter.connect(env);
    env.connect(this.trackBus);

    const osc1 = this.ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq, time);
    osc1.detune.setValueAtTime(-7, time);

    const osc2 = this.ctx.createOscillator();
    osc2.type = 'sawtooth';
    osc2.frequency.setValueAtTime(powerChord ? freq * 1.498 : freq, time); // Perfect 5th for heavy power chords!
    osc2.detune.setValueAtTime(8, time);

    const preDrive = this.ctx.createGain();
    preDrive.gain.setValueAtTime(0.32, time);

    osc1.connect(preDrive);
    osc2.connect(preDrive);
    preDrive.connect(shaper);

    this.trackNode(osc1);
    this.trackNode(osc2);
    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + duration + 0.02);
    osc2.stop(time + duration + 0.02);
  }

  /** Punchy bright retro rock lead for Action Rock stages */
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

    this.trackNode(osc);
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

    this.trackNode(osc);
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

    this.trackNode(osc);
    osc.start(time);
    osc.stop(time + duration + 0.02);
  }

  private playSoftKick(time: number, volume: number): void {
    if (!this.ctx || !this.trackBus) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(145, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.075);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.085);

    osc.connect(gain);
    gain.connect(this.trackBus);

    this.trackNode(osc);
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

    this.trackNode(src);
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

export function setMusicDucked(ducked: boolean): void {
  sequencer.setDucked(ducked);
}

export function setMusicLowHealth(isLow: boolean): void {
  sequencer.setLowHealth(isLow);
}

export function unlockMusicAudio(): void {
  sequencer.unlock();
}

export function stopMusic(): void {
  sequencer.stop();
}

export function getCurrentMusicLabel(): string {
  const id = sequencer.getTrack();
  return id ? MUSIC_TRACK_LABELS[id] : 'Celtic Folk Jig';
}

export function subscribeMusicTrack(listener: (track: MusicTrackId | null) => void): () => void {
  return sequencer.subscribeTrack(listener);
}
