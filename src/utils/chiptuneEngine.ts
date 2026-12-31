// Zero-dependency 100% offline Web Audio API Chiptune / MIDI Sequencer
// Uses warm filtered square-wave leads, triangle-wave basslines, and soft noise percussion.
// Safe for locked-down school tablets: initializes/resumes on first user gesture and never throws.

export type MusicTrackId = 'title_overworld' | 'exploration' | 'boss' | 'victory';

interface TrackData {
  bpm: number;
  stepsPerBeat: number; // 2 = eighth notes, 3 = triplet/jig, 4 = sixteenth notes
  lead: Array<number | null>; // MIDI note numbers (null = rest)
  harmony?: Array<number | null>; // Optional quiet second square/pulse voice
  bass: Array<number | null>; // Triangle bass MIDI notes
  perc: Array<'' | 'K' | 'S' | 'H'>; // K = soft kick, S = soft snare, H = soft hi-hat
  leadGain: number;
  bassGain: number;
  percGain: number;
}

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// MIDI reference:
// D3=50 E3=52 F3=53 G3=55 A3=57 B3=59 C4=60
// D4=62 E4=64 F4=65 F#4=66 G4=67 A4=69 B4=71 C5=72 C#5=73
// D5=74 E5=76 F5=77 F#5=78 G5=79 A5=81 B5=83 C6=84 D6=86

const TRACKS: Record<MusicTrackId, TrackData> = {
  // 1. TITLE & OVERWORLD MAP: Upbeat heroic Celtic jig in D Dorian (6/8 feel = 3 steps per dotted-quarter beat)
  title_overworld: {
    bpm: 118,
    stepsPerBeat: 3,
    leadGain: 0.044,
    bassGain: 0.068,
    percGain: 0.032,
    lead: [
      // Bar 1 (D Dorian heroic lift)
      74, 77, 79, 81, 79, 77,
      // Bar 2 (C major bounce)
      76, 72, 74, 76, 79, 76,
      // Bar 3 (D Dorian climb)
      74, 77, 79, 81, 83, 81,
      // Bar 4 (A minor cadence)
      79, 77, 76, 74, null, 69,
      // Bar 5 (High heroic answer)
      81, 84, 86, 81, 79, 77,
      // Bar 6 (G major / Dorian bright 6th B5)
      79, 83, 81, 79, 76, 72,
      // Bar 7 (Climbing jig run)
      74, 76, 77, 79, 81, 79,
      // Bar 8 (Strong D home resolution)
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

  // 2. EXPLORATION & PUZZLES (2D & 3D rooms): Atmospheric, mysterious A-minor Celtic harp arpeggio
  exploration: {
    bpm: 96,
    stepsPerBeat: 2,
    leadGain: 0.036,
    bassGain: 0.058,
    percGain: 0.018,
    lead: [
      // Am9 mysterious arpeggio
      69, 72, 76, 83, 81, 76, 72, 76,
      // Fmaj7 float
      65, 69, 72, 76, 79, 76, 72, 69,
      // Dm9 ancient stone echo
      62, 65, 69, 76, 74, 69, 65, 69,
      // Em7 misty turnaround
      64, 67, 71, 74, 76, 74, 71, 67,
      // Am lyrical melody over rolling arpeggio
      81, 76, 72, 76, 79, 76, 74, 72,
      // G6 gentle breeze
      71, 67, 74, 79, 76, 74, 71, 67,
      // F -> G lift
      69, 72, 76, 72, 71, 74, 79, 74,
      // Am calm cadence
      76, 72, 69, null, 72, 76, 69, null,
    ],
    bass: [
      45, null, null, null, 52, null, null, null,
      41, null, null, null, 48, null, null, null,
      50, null, null, null, 57, null, null, null,
      40, null, null, null, 47, null, null, null,
      45, null, null, 52, 45, null, null, null,
      43, null, null, 50, 43, null, null, null,
      41, null, 48, null, 43, null, 50, null,
      45, null, null, null, 52, null, 45, null,
    ],
    perc: [
      'K', '', '', '', 'H', '', '', '',
      'K', '', '', '', 'H', '', '', '',
      'K', '', '', '', 'H', '', '', '',
      'K', '', '', '', 'S', '', 'H', '',
      'K', '', '', '', 'H', '', '', '',
      'K', '', '', '', 'H', '', '', '',
      'K', '', 'H', '', 'K', '', 'H', '',
      'K', '', '', '', 'H', '', '', '',
    ],
  },

  // 3. BOSS BATTLES (Giant's Causeway, Rathcroghan, Arch-Druid): Fast driving high-energy retro theme (D minor)
  boss: {
    bpm: 152,
    stepsPerBeat: 2,
    leadGain: 0.046,
    bassGain: 0.072,
    percGain: 0.038,
    lead: [
      // Urgent Dm driving motif
      74, 74, 77, 74, 81, 79, 77, 76,
      74, null, 74, 77, 79, 81, 82, 81,
      // Tense Bb -> C climb
      77, 77, 81, 77, 84, 82, 81, 79,
      76, 79, 81, 84, 86, null, 81, null,
      // Fierce high phrase
      86, 86, 84, 82, 81, 79, 77, 76,
      74, 77, 81, 86, 84, 81, 79, 77,
      // Dramatic A7 turnaround with C#5 tension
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

  // 4. VICTORY / CONGRATULATIONS: Triumphant celebratory D-major fanfare loop
  victory: {
    bpm: 124,
    stepsPerBeat: 2,
    leadGain: 0.044,
    bassGain: 0.066,
    percGain: 0.032,
    lead: [
      // Bright brassy D major fanfare opening
      74, null, 74, 78, 81, null, 86, null,
      83, 81, 79, 78, 76, null, 79, null,
      // Joyful soaring answer
      78, 81, 86, 86, 85, 81, 83, 86,
      81, null, 78, 79, 81, null, null, null,
      // Celebratory Celtic melody
      86, 83, 81, 78, 79, 83, 81, 78,
      76, 79, 78, 74, 76, null, 81, null,
      // Grand resolution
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
  private noiseBuffer: AudioBuffer | null = null;

  private currentTrack: MusicTrackId | null = null;
  private muted = false;
  private unlocked = false;

  private stepIndex = 0;
  private nextNoteTime = 0;
  private timerId: number | null = null;

  private readonly lookaheadMs = 25;
  private readonly scheduleAheadSec = 0.12;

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
      this.noiseBuffer = this.buildNoiseBuffer(this.ctx);
    }
    return this.ctx;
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
      // Ensure running if unmuted & unlocked
      if (track && !this.muted && this.unlocked && this.timerId === null) {
        this.startLoop();
      }
      return;
    }
    this.currentTrack = track;
    this.stepIndex = 0;
    this.stopLoop();

    if (track && !this.muted && this.unlocked) {
      this.startLoop();
    }
  }

  public stop(): void {
    this.currentTrack = null;
    this.stopLoop();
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
    if (!this.ctx || !this.masterGain) return;

    const leadMidi = track.lead[idx];
    if (leadMidi !== null && leadMidi !== undefined) {
      this.playWarmSquare(midiToFreq(leadMidi), time, stepDur * 0.86, track.leadGain);
    }

    const harmMidi = track.harmony?.[idx];
    if (harmMidi !== null && harmMidi !== undefined) {
      this.playWarmSquare(midiToFreq(harmMidi), time, stepDur * 0.78, track.leadGain * 0.42);
    }

    const bassMidi = track.bass[idx];
    if (bassMidi !== null && bassMidi !== undefined) {
      this.playTriangleBass(midiToFreq(bassMidi), time, stepDur * 1.18, track.bassGain);
    }

    const percHit = track.perc[idx];
    if (percHit === 'K') {
      this.playSoftKick(time, track.percGain * 1.35);
    } else if (percHit === 'S') {
      this.playNoiseDrum(time, 0.065, 1650, 'bandpass', track.percGain * 0.95);
    } else if (percHit === 'H') {
      this.playNoiseDrum(time, 0.032, 5600, 'highpass', track.percGain * 0.45);
    }
  }

  private playWarmSquare(freq: number, time: number, duration: number, volume: number): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, time);

    // Gentle low-pass filter keeps the retro square wave crisp yet classroom-pleasant
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(3200, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, volume * 0.55), time + duration * 0.65);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(time);
    osc.stop(time + duration + 0.02);
  }

  private playTriangleBass(freq: number, time: number, duration: number, volume: number): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(time);
    osc.stop(time + duration + 0.02);
  }

  private playSoftKick(time: number, volume: number): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(135, time);
    osc.frequency.exponentialRampToValueAtTime(44, time + 0.075);

    gain.gain.setValueAtTime(0.0001, time);
    gain.gain.linearRampToValueAtTime(volume, time + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.085);

    osc.connect(gain);
    gain.connect(this.masterGain);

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
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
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
    gain.connect(this.masterGain);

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
