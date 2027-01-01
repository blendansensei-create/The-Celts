import { useEffect, useState } from 'react';
import { setMusicDucked } from './chiptuneEngine';

type SpeechListener = (speaking: boolean) => void;

const CHILD_FRIENDLY_RATE = 0.92;
const PREFERRED_VOICE_PATTERNS = [
  /en[-_]ie/i,
  /moira/i,
  /sean/i,
  /en[-_]gb/i,
  /serena/i,
  /martha/i,
  /libby/i,
  /sonia/i,
  /ryan/i,
  /daniel/i,
  /uk english/i,
  /british/i,
  /irish/i,
];

let speakingState = false;
let activeToken = 0;
let cachedVoice: SpeechSynthesisVoice | null = null;
let voicesInitialized = false;
const listeners = new Set<SpeechListener>();

function notifyListeners(next: boolean): void {
  if (speakingState === next) return;
  speakingState = next;
  setMusicDucked(next);
  listeners.forEach((fn) => fn(next));
}

export function isSpeechSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined'
  );
}

function selectPreferredVoice(): SpeechSynthesisVoice | null {
  if (!isSpeechSupported()) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices || voices.length === 0) return cachedVoice;

  // 1. Prefer clear Irish or UK English voices (en-IE / en-GB)
  const ukOrIrish = voices.filter((v) => /^en[-_](ie|gb)/i.test(v.lang));
  if (ukOrIrish.length > 0) {
    // Prefer local/offline voices first, then recognizable natural voice names
    const scored = ukOrIrish
      .map((v) => {
        let score = v.localService ? 20 : 10;
        if (/^en[-_]ie/i.test(v.lang)) score += 6;
        if (/^en[-_]gb/i.test(v.lang)) score += 5;
        for (let i = 0; i < PREFERRED_VOICE_PATTERNS.length; i++) {
          if (PREFERRED_VOICE_PATTERNS[i].test(v.name) || PREFERRED_VOICE_PATTERNS[i].test(v.lang)) {
            score += Math.max(1, 14 - i);
            break;
          }
        }
        return { voice: v, score };
      })
      .sort((a, b) => b.score - a.score);
    cachedVoice = scored[0].voice;
    return cachedVoice;
  }

  // 2. Fallback to any English voice
  const anyEnglish = voices.find((v) => /^en\b/i.test(v.lang));
  if (anyEnglish) {
    cachedVoice = anyEnglish;
    return cachedVoice;
  }

  cachedVoice = voices[0] ?? null;
  return cachedVoice;
}

function ensureVoicesReady(): void {
  if (voicesInitialized || !isSpeechSupported()) return;
  voicesInitialized = true;
  selectPreferredVoice();
  try {
    window.speechSynthesis.addEventListener('voiceschanged', () => {
      cachedVoice = null;
      selectPreferredVoice();
    });
  } catch {
    window.speechSynthesis.onvoiceschanged = () => {
      cachedVoice = null;
      selectPreferredVoice();
    };
  }
}

/**
 * Converts retro ALL-CAPS display text into natural sentence casing so Web Speech
 * engines read smoothly without spelling out words as acronyms, while preserving
 * key abbreviations like BC, AD, and Irish/English proper terms.
 */
export function prepareTextForSpeech(raw: string): string {
  const cleaned = raw
    .replace(/[★▶📜🔊⏹❖⚡]/g, ' ')
    .replace(/\s*·\s*/g, '. ')
    .replace(/\s*—\s*/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) return '';

  // Check if text is predominantly ALL CAPS (typical of our NES dialogue boxes)
  const letters = cleaned.replace(/[^A-Za-zÀ-ÖØ-öø-ÿ]/g, '');
  const upperLetters = cleaned.replace(/[^A-ZÀ-ÖØ-Þ]/g, '');
  const isAllCaps = letters.length > 6 && upperLetters.length / letters.length > 0.78;

  if (!isAllCaps) {
    return cleaned;
  }

  const lowered = cleaned.toLowerCase();
  // Capitalize start of each sentence & preserve common acronyms
  return lowered
    .replace(/(^|[.!?]\s+)([a-zà-öø-ÿ])/g, (_, prefix: string, ch: string) => prefix + ch.toUpperCase())
    .replace(/\b(bc|ad)\b/gi, (m) => m.toUpperCase())
    .replace(/\b(i)\b/g, 'I')
    .replace(/\béire\b/gi, 'Éire')
    .replace(/\bireland\b/gi, 'Ireland')
    .replace(/\bscotland\b/gi, 'Scotland');
}

export function stopSpeech(): void {
  activeToken += 1;
  if (isSpeechSupported()) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore synthesis cancel errors in locked-down browsers
    }
  }
  notifyListeners(false);
}

export function speakText(rawText: string): boolean {
  if (!isSpeechSupported()) return false;
  ensureVoicesReady();

  const text = prepareTextForSpeech(rawText);
  if (!text) {
    stopSpeech();
    return false;
  }

  // Always cancel any ongoing speech cleanly before starting the new utterance
  activeToken += 1;
  const myToken = activeToken;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore
  }

  const utterance = new window.SpeechSynthesisUtterance(text);
  const voice = selectPreferredVoice();
  if (voice) {
    utterance.voice = voice;
    utterance.lang = voice.lang;
  } else {
    utterance.lang = 'en-GB';
  }
  utterance.rate = CHILD_FRIENDLY_RATE;
  utterance.pitch = 1.0;
  utterance.volume = 1.0;

  utterance.onstart = () => {
    if (activeToken === myToken) {
      notifyListeners(true);
    }
  };
  utterance.onend = () => {
    if (activeToken === myToken) {
      notifyListeners(false);
    }
  };
  utterance.onerror = () => {
    if (activeToken === myToken) {
      notifyListeners(false);
    }
  };

  // Duck music immediately so the very first syllable is crystal clear
  notifyListeners(true);
  try {
    window.speechSynthesis.speak(utterance);
  } catch {
    if (activeToken === myToken) {
      notifyListeners(false);
    }
    return false;
  }

  return true;
}

export function isSpeechActive(): boolean {
  return speakingState;
}

export function subscribeSpeechState(listener: SpeechListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useSpeechStatus(): boolean {
  const [speaking, setSpeaking] = useState<boolean>(() => isSpeechActive());
  useEffect(() => {
    setSpeaking(isSpeechActive());
    return subscribeSpeechState(setSpeaking);
  }, []);
  return speaking;
}
