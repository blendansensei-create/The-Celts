import React, { useCallback, useEffect, useState } from 'react';
import { Lock, Sparkles, Unlock } from 'lucide-react';
import { RpgDialogue } from './rpg/rpgData';
import { LearningGateUnlockQuestion } from '../data/learningGateData';
import { OGHAM_CIPHER_GLYPHS } from './rpg/cashelOghamData';
import {
  playRetroBeacon,
  playRetroBump,
  playRetroStart,
  playRetroTorc,
} from '../utils/retroAudio';
import { speakText, stopSpeech } from '../utils/speechAccessibility';
import { ReadAloudButton } from './AutoReadToggleButton';
import { DIALOGUE_BODY_FONT, toReadableMixedCase } from '../utils/readableText';

const ANTI_SKIP_MS = 2000;
const nesFont = '"Courier New", Consolas, "Lucida Console", monospace';

interface LearningDialogueBoxProps {
  dialogue: RpgDialogue;
  muted: boolean;
  /** When true, reads every dialogue page and 1-question check aloud automatically on open/page change */
  autoRead?: boolean;
  /** True when this dialogue is the room's mandatory entrance briefing AND the trial is still locked */
  requireUnlockCheck: boolean;
  unlockCheck?: LearningGateUnlockQuestion;
  onUnlockSuccess?: () => void;
  onClose: () => void;
  /** Extra bottom margin class when sitting above touch controls */
  bottomClassName?: string;
}

/**
 * Shared retro 16-bit Dialogue & Stone Tablet Box with:
 * - Clean reveal + 2-second anti-skip reading lock on EVERY page (prevents mashing A/Space)
 * - Crisp mixed-case sans-serif body text (18px-19px, line-height 1.5) for effortless pupil reading
 * - Optional 1-question "Trial Unlock" check on the final page of mandatory entrance briefings
 * - Zero-penalty wrong answer ("Not quite! Have another quick read.") returning to page 1
 */
export const LearningDialogueBox: React.FC<LearningDialogueBoxProps> = ({
  dialogue,
  muted,
  autoRead = false,
  requireUnlockCheck,
  unlockCheck,
  onUnlockSuccess,
  onClose,
  bottomClassName = 'bottom-2',
}) => {
  const [page, setPage] = useState(0);
  const [mode, setMode] = useState<'reading' | 'quiz' | 'unlocked'>('reading');
  const [readReady, setReadReady] = useState(false);
  const [readProgress, setReadProgress] = useState(0);
  const [rereadNotice, setRereadNotice] = useState<string | null>(null);
  const [readCycleKey, setReadCycleKey] = useState(0);

  // Stop speech cleanly whenever this dialogue unmounts
  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, []);

  // Reset state cleanly if a different dialogue opens
  useEffect(() => {
    stopSpeech();
    setPage(0);
    setMode('reading');
    setRereadNotice(null);
    setReadCycleKey((k) => k + 1);
  }, [dialogue]);

  // 2-second anti-skip reading timer on every page
  useEffect(() => {
    if (mode !== 'reading') return;
    setReadReady(false);
    setReadProgress(0);
    const start = performance.now();

    const interval = window.setInterval(() => {
      const elapsed = performance.now() - start;
      const pct = Math.min(100, (elapsed / ANTI_SKIP_MS) * 100);
      setReadProgress(pct);
      if (elapsed >= ANTI_SKIP_MS) {
        setReadReady(true);
        window.clearInterval(interval);
      }
    }, 50);

    return () => window.clearInterval(interval);
  }, [dialogue, page, mode, readCycleKey]);

  const isLastPage = page >= dialogue.lines.length - 1;
  const rawLine = dialogue.lines[Math.min(page, dialogue.lines.length - 1)] ?? '';
  const currentLine = toReadableMixedCase(rawLine);
  const readableSpeaker = toReadableMixedCase(dialogue.speaker);
  const readableQuestion = unlockCheck ? toReadableMixedCase(unlockCheck.question) : '';
  const readableOptions = unlockCheck ? unlockCheck.options.map((o) => toReadableMixedCase(o)) : [];
  const readableSuccessBanner = unlockCheck ? toReadableMixedCase(unlockCheck.successBanner) : '';

  const speechText =
    mode === 'quiz' && unlockCheck
      ? `${readableQuestion} Option 1: ${readableOptions[0]}. Option 2: ${readableOptions[1]}. Option 3: ${readableOptions[2]}.`
      : mode === 'unlocked' && unlockCheck
      ? `Correct! ${readableSuccessBanner}`
      : page === 0
      ? `${rereadNotice ? `${rereadNotice} ` : ''}${readableSpeaker}. ${currentLine}`
      : currentLine;

  // Automatically read aloud when Auto-Read is ON and page/mode changes
  useEffect(() => {
    if (!autoRead) return;
    if (mode === 'reading' || mode === 'quiz') {
      speakText(speechText);
    }
    return () => {
      stopSpeech();
    };
  }, [autoRead, mode, page, readCycleKey, speechText]);

  // Subtle progressive character reveal during the first ~700ms of the reading window
  const revealFraction = readReady ? 1 : Math.min(1, readProgress / 46);
  const visibleChars = Math.max(1, Math.ceil(currentLine.length * revealFraction));
  const displayedLine = revealFraction >= 0.99 ? currentLine : currentLine.slice(0, visibleChars);

  const handleAdvance = useCallback(() => {
    if (mode !== 'reading') return;
    if (!readReady) {
      return;
    }
    stopSpeech();
    setRereadNotice(null);
    if (!isLastPage) {
      playRetroStart(muted);
      setPage((p) => p + 1);
    } else if (requireUnlockCheck && unlockCheck) {
      playRetroStart(muted);
      setMode('quiz');
    } else {
      playRetroStart(muted);
      onClose();
    }
  }, [isLastPage, mode, muted, onClose, readReady, requireUnlockCheck, unlockCheck]);

  const handlePickOption = useCallback(
    (idx: number) => {
      if (mode !== 'quiz' || !unlockCheck) return;
      stopSpeech();
      if (idx === unlockCheck.correctIndex) {
        playRetroBeacon(muted);
        window.setTimeout(() => playRetroTorc(muted), 120);
        setMode('unlocked');
        onUnlockSuccess?.();
        window.setTimeout(() => {
          stopSpeech();
          onClose();
        }, 1050);
      } else {
        // Gentle retry: NO heart lost — returns to page 0 so the pupil re-reads the fact!
        playRetroBump(muted);
        setRereadNotice('Not quite! Have another quick read.');
        setPage(0);
        setMode('reading');
        setReadCycleKey((k) => k + 1);
      }
    },
    [mode, muted, onClose, onUnlockSuccess, unlockCheck]
  );

  // Capture Space / Enter / KeyE / 1-3 while dialogue is open so players can't mash past the reading lock
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (mode === 'reading') {
        if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') {
          e.preventDefault();
          e.stopPropagation();
          handleAdvance();
        }
      } else if (mode === 'quiz') {
        if (e.key === '1' || e.key === '2' || e.key === '3') {
          e.preventDefault();
          e.stopPropagation();
          handlePickOption(Number(e.key) - 1);
        } else if (e.code === 'Space' || e.code === 'Enter') {
          e.preventDefault();
          e.stopPropagation();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [handleAdvance, handlePickOption, mode]);

  const borderColor =
    mode === 'unlocked'
      ? '#7dff8e'
      : mode === 'quiz'
      ? '#f8cc28'
      : dialogue.kind === 'tablet'
      ? '#56d8ff'
      : '#f8cc28';

  return (
    <div
      className={`absolute inset-x-2 sm:inset-x-4 ${bottomClassName} z-30 bg-[#050814]/97 px-4 py-3.5 animate-pop-in`}
      style={{
        border: '3px solid #fcfcfc',
        outline: `2px solid ${borderColor}`,
        outlineOffset: '-6px',
        boxShadow: '0 8px 26px rgba(0,0,0,0.85), 5px 5px 0 #000000',
        fontFamily: nesFont,
      }}
      role="dialog"
      aria-modal="true"
      aria-label={dialogue.speaker}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Short Retro Header Row (pixel monospace strictly for titles & badges) */}
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-1.5 min-w-0">
          {mode === 'quiz' ? (
            <Lock className="w-3.5 h-3.5 text-[#f8cc28] shrink-0" />
          ) : mode === 'unlocked' ? (
            <Unlock className="w-3.5 h-3.5 text-[#7dff8e] shrink-0" />
          ) : null}
          <span
            className="text-xs sm:text-[13px] font-bold uppercase tracking-[0.06em] truncate"
            style={{ color: borderColor }}
          >
            {mode === 'quiz'
              ? 'TRIAL UNLOCK CHECK · ANSWER TO BEGIN'
              : mode === 'unlocked'
              ? 'TRIAL UNSEALED!'
              : `${dialogue.kind === 'tablet' ? '📜 ' : ''}${dialogue.speaker}`}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {mode !== 'unlocked' && <ReadAloudButton text={speechText} />}
          <span className="text-[11px] font-bold uppercase text-[#9fb8d8] shrink-0">
            {mode === 'quiz'
              ? '1 QUESTION'
              : mode === 'unlocked'
              ? 'READY!'
              : `PAGE ${page + 1}/${dialogue.lines.length}`}
          </span>
        </div>
      </div>

      {/* Gentle re-read banner when the pupil picked a wrong unlock option */}
      {mode === 'reading' && rereadNotice && (
        <div
          className="mb-2 px-3 py-1.5 bg-[#3d2608] border-2 border-[#f8cc28] text-[#ffe680] text-[15px] font-semibold leading-snug"
          style={{ fontFamily: DIALOGUE_BODY_FONT }}
        >
          ★ {rereadNotice}
        </div>
      )}

      {/* MODE 1: READING PAGE WITH ANTI-SKIP LOCK */}
      {mode === 'reading' && (
        <>
          <p
            className="text-[18px] sm:text-[19px] font-medium leading-[1.5] text-[#fcfcfc] min-h-[48px] tracking-[0.005em]"
            style={{ fontFamily: DIALOGUE_BODY_FONT }}
          >
            {displayedLine}
          </p>

          {/* Optional carved Ogham Cipher visual strip (used by Rock of Cashel Key Stones) */}
          {dialogue.oghamKeyLetters && dialogue.oghamKeyLetters.length > 0 && (
            <div className="mt-2.5 grid grid-cols-3 gap-2">
              {dialogue.oghamKeyLetters.map((letter) => {
                const glyph = OGHAM_CIPHER_GLYPHS[letter];
                if (!glyph) return null;
                return (
                  <div
                    key={letter}
                    className="flex items-center justify-center gap-2.5 bg-[#101c33] border-2 border-[#7cf0ff] px-2 py-1.5"
                  >
                    <svg
                      viewBox="0 0 36 44"
                      className="w-8 h-10 shrink-0"
                      aria-label={`Ogham notch pattern for ${letter}`}
                    >
                      <line
                        x1="18"
                        y1="3"
                        x2="18"
                        y2="41"
                        stroke="#ffe066"
                        strokeWidth="3"
                        strokeLinecap="round"
                      />
                      {Array.from({ length: glyph.count }).map((_, idx) => {
                        const spacing = glyph.count === 4 ? 7 : 8.5;
                        const startY = 22 - ((glyph.count - 1) * spacing) / 2;
                        const y = startY + idx * spacing;
                        if (glyph.side === 'right') {
                          return (
                            <line
                              key={idx}
                              x1="18"
                              y1={y}
                              x2="31"
                              y2={y}
                              stroke="#7cf0ff"
                              strokeWidth="3"
                              strokeLinecap="round"
                            />
                          );
                        }
                        if (glyph.side === 'left') {
                          return (
                            <line
                              key={idx}
                              x1="5"
                              y1={y}
                              x2="18"
                              y2={y}
                              stroke="#7cf0ff"
                              strokeWidth="3"
                              strokeLinecap="round"
                            />
                          );
                        }
                        if (glyph.side === 'across') {
                          return (
                            <line
                              key={idx}
                              x1="7"
                              y1={y}
                              x2="29"
                              y2={y}
                              stroke="#7cf0ff"
                              strokeWidth="3"
                              strokeLinecap="round"
                            />
                          );
                        }
                        return (
                          <line
                            key={idx}
                            x1="7"
                            y1={y + 4}
                            x2="29"
                            y2={y - 4}
                            stroke="#7cf0ff"
                            strokeWidth="3"
                            strokeLinecap="round"
                          />
                        );
                      })}
                    </svg>
                    <div className="text-left leading-tight">
                      <p className="text-sm sm:text-base font-bold text-[#ffe066]">= {letter}</p>
                      <p
                        className="text-xs font-semibold text-[#b8f0ff]"
                        style={{ fontFamily: DIALOGUE_BODY_FONT }}
                      >
                        {toReadableMixedCase(glyph.clueLabel)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Footer with reading progress bar & anti-skip button */}
          <div className="mt-3 flex items-center justify-between gap-3">
            <div className="flex-1 min-w-0">
              {!readReady ? (
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] sm:text-[11px] font-bold uppercase text-[#ffd97d]">
                    READ CAREFULLY...
                  </span>
                  <div className="h-1.5 w-full max-w-[190px] bg-[#162238] border border-[#3e567d] overflow-hidden">
                    <div
                      className="h-full bg-[#f8cc28] transition-[width] duration-75"
                      style={{ width: `${readProgress}%` }}
                    />
                  </div>
                </div>
              ) : (
                <span className="text-[10px] sm:text-[11px] font-bold uppercase text-[#7dff8e]">
                  {isLastPage && requireUnlockCheck
                    ? 'READY FOR YOUR 1-QUESTION UNLOCK CHECK!'
                    : 'PRESS CONTINUE OR SPACE TO PROCEED'}
                </span>
              )}
            </div>

            <button
              type="button"
              disabled={!readReady}
              onClick={handleAdvance}
              className={`shrink-0 px-4 py-2 border-2 text-xs font-bold uppercase tracking-[0.04em] transition-colors ${
                readReady
                  ? isLastPage && requireUnlockCheck
                    ? 'bg-[#c98f16] hover:bg-[#e3a51d] border-[#fcfcfc] text-[#050814] cursor-pointer'
                    : 'bg-[#007c2c] hover:bg-[#009c38] border-[#fcfcfc] text-[#fcfcfc] cursor-pointer'
                  : 'bg-[#1a2234] border-[#52607a] text-[#8090ad] cursor-not-allowed opacity-80'
              }`}
              style={{ fontFamily: nesFont }}
            >
              {!readReady
                ? 'READING...'
                : !isLastPage
                ? 'NEXT ▶'
                : requireUnlockCheck
                ? 'TRIAL UNLOCK ▶'
                : 'CONTINUE ▶'}
            </button>
          </div>
        </>
      )}

      {/* MODE 2: 1-QUESTION "TRIAL UNLOCK" CHECK (3 MULTIPLE-CHOICE BUTTONS) */}
      {mode === 'quiz' && unlockCheck && (
        <div>
          <p
            className="text-[18px] sm:text-[19px] font-semibold leading-[1.5] text-[#fff6cf] mb-3"
            style={{ fontFamily: DIALOGUE_BODY_FONT }}
          >
            {readableQuestion}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {readableOptions.map((opt, idx) => (
              <button
                key={`${idx}-${opt}`}
                type="button"
                onClick={() => handlePickOption(idx)}
                className="min-h-[46px] px-3 py-2 bg-[#142342] hover:bg-[#1f396b] active:bg-[#2a4d8f] border-2 border-[#7cf0ff] hover:border-[#f8cc28] text-[#fcfcfc] text-[15px] sm:text-[16px] font-semibold text-left sm:text-center leading-[1.4] cursor-pointer transition-colors"
                style={{ fontFamily: DIALOGUE_BODY_FONT }}
              >
                <span className="text-[#f8cc28] font-bold mr-1.5">{idx + 1}.</span>
                {opt}
              </button>
            ))}
          </div>
          <p
            className="mt-2.5 text-sm font-medium text-[#b5cde8]"
            style={{ fontFamily: DIALOGUE_BODY_FONT }}
          >
            No hearts lost for trying — answer correctly to unseal the trial!
          </p>
        </div>
      )}

      {/* MODE 3: BRIEF UNLOCK CELEBRATION */}
      {mode === 'unlocked' && unlockCheck && (
        <div className="flex items-center gap-2.5 py-1.5 text-[#7dff8e]">
          <Sparkles className="w-5 h-5 text-[#f8cc28] shrink-0" />
          <p
            className="text-[18px] sm:text-[19px] font-semibold leading-[1.5]"
            style={{ fontFamily: DIALOGUE_BODY_FONT }}
          >
            Correct! {readableSuccessBanner}
          </p>
        </div>
      )}
    </div>
  );
};
