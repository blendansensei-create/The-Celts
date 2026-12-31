import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, KeyRound, Lock, Unlock, X } from 'lucide-react';
import {
  CASHEL_DIAL_LETTERS,
  CASHEL_SECRET_WORD,
  OGHAM_CIPHER_GLYPHS,
  OghamGlyphDef,
} from './cashelOghamData';
import {
  playRetroBump,
  playRetroStageClear,
  playRetroStart,
  playStoneGrind,
} from '../../utils/retroAudio';

interface CashelOghamModalProps {
  muted: boolean;
  onWrongCode: () => void;
  onSolved: () => void;
  onClose: () => void;
}

/** Crisp SVG vertical Ogham stemline + horizontal/diagonal notch strokes */
export function OghamGlyphSvg({
  glyph,
  className = 'w-12 h-16',
  strokeColor = '#ffe875',
}: {
  glyph: OghamGlyphDef;
  className?: string;
  strokeColor?: string;
}) {
  const spacing = 10;
  const totalSpan = (glyph.count - 1) * spacing;
  const startY = 32 - totalSpan / 2;

  return (
    <svg viewBox="0 0 48 64" className={className} aria-label={glyph.clueLabel}>
      {/* Carved limestone tablet background */}
      <rect x="4" y="4" width="40" height="56" rx="2" fill="#1e2633" stroke="#7c8da3" strokeWidth="2" />
      {/* Vertical Ogham stemline */}
      <line x1="24" y1="9" x2="24" y2="55" stroke="#cfd8e3" strokeWidth="3" strokeLinecap="square" />
      {/* Ogham notch strokes */}
      {Array.from({ length: glyph.count }).map((_, i) => {
        const y = startY + i * spacing;
        if (glyph.side === 'right') {
          return (
            <line
              key={i}
              x1="24"
              y1={y}
              x2="38"
              y2={y}
              stroke={strokeColor}
              strokeWidth="3.5"
              strokeLinecap="square"
            />
          );
        }
        if (glyph.side === 'left') {
          return (
            <line
              key={i}
              x1="10"
              y1={y}
              x2="24"
              y2={y}
              stroke={strokeColor}
              strokeWidth="3.5"
              strokeLinecap="square"
            />
          );
        }
        if (glyph.side === 'across') {
          return (
            <line
              key={i}
              x1="11"
              y1={y}
              x2="37"
              y2={y}
              stroke={strokeColor}
              strokeWidth="3.5"
              strokeLinecap="square"
            />
          );
        }
        // 'slant'
        return (
          <line
            key={i}
            x1="12"
            y1={y + 4}
            x2="36"
            y2={y - 4}
            stroke={strokeColor}
            strokeWidth="3.5"
            strokeLinecap="square"
          />
        );
      })}
    </svg>
  );
}

export function CashelOghamModal({
  muted,
  onWrongCode,
  onSolved,
  onClose,
}: CashelOghamModalProps) {
  // Start each dial on 'A' (index 0)
  const [dialIndices, setDialIndices] = useState<[number, number, number, number]>([0, 0, 0, 0]);
  const [wrongFlash, setWrongFlash] = useState(false);
  const [solved, setSolved] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string>(
    'DECODE THE 4 CARVED OGHAM SYMBOLS USING THE 3 COURTYARD KEY STONES!'
  );

  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const stepDial = (slot: 0 | 1 | 2 | 3, delta: 1 | -1) => {
    if (solved) return;
    playRetroStart(muted);
    setWrongFlash(false);
    setDialIndices((prev) => {
      const next = [...prev] as [number, number, number, number];
      const len = CASHEL_DIAL_LETTERS.length;
      next[slot] = (next[slot] + delta + len) % len;
      return next;
    });
  };

  const handleUnlockAttempt = () => {
    if (solved) return;
    const entered = dialIndices.map((idx) => CASHEL_DIAL_LETTERS[idx]);
    const isExact = CASHEL_SECRET_WORD.every((letter, i) => entered[i] === letter);

    if (isExact) {
      setSolved(true);
      setWrongFlash(false);
      setStatusMsg('CODE ACCEPTED: "KING"! THE MUNSTER RELIC VAULT UNLOCKS!');
      playStoneGrind(muted);
      playRetroStageClear(muted);
      timerRef.current = window.setTimeout(() => {
        onSolved();
      }, 950);
    } else {
      setWrongFlash(true);
      setStatusMsg('WRONG CODE! -1 HEART — CHECK THE 3 CARVED OGHAM KEY STONES!');
      playRetroBump(muted);
      onWrongCode();
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        setWrongFlash(false);
      }, 650);
    }
  };

  const vaultGlyphs = CASHEL_SECRET_WORD.map((ch) => OGHAM_CIPHER_GLYPHS[ch]);

  return (
    <div
      className="absolute inset-0 z-40 flex items-center justify-center bg-[#040814]/88 p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cashel-ogham-title"
    >
      <div
        className={`w-full max-w-[600px] max-h-full flex flex-col text-[#fcfcfc] overflow-hidden transition-colors ${
          wrongFlash ? 'bg-[#3d0e12]' : 'bg-[#081024]'
        }`}
        style={{
          border: `3px solid ${solved ? '#7dff8e' : wrongFlash ? '#ff5252' : '#fcfcfc'}`,
          outline: `2px solid ${solved ? '#7dff8e' : wrongFlash ? '#ff5252' : '#90e0ef'}`,
          outlineOffset: '-7px',
          boxShadow: '8px 8px 0 #000000',
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 px-4 py-2.5 bg-[#000000] border-b-2 border-[#fcfcfc] shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            {solved ? (
              <Unlock className="w-4 h-4 text-[#7dff8e] shrink-0" />
            ) : (
              <Lock className="w-4 h-4 text-[#90e0ef] shrink-0" />
            )}
            <h3
              id="cashel-ogham-title"
              className="text-xs sm:text-sm font-bold uppercase tracking-[0.06em] text-[#90e0ef] truncate"
            >
              ROCK OF CASHEL · LOCKED RELIC VAULT
            </h3>
          </div>
          <button
            type="button"
            onClick={() => {
              playRetroBump(muted);
              onClose();
            }}
            aria-label="Close Vault Dial"
            className="w-8 h-8 bg-[#4a1814] hover:bg-[#73231d] border-2 border-[#fcfcfc] flex items-center justify-center text-[#fcfcfc] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Status Banner */}
        <div
          className={`px-3 py-1.5 text-center text-[10px] sm:text-xs font-bold uppercase tracking-[0.04em] border-b ${
            solved
              ? 'bg-[#0e3b1f] border-[#7dff8e] text-[#7dff8e]'
              : wrongFlash
              ? 'bg-[#631515] border-[#ff5252] text-[#ffffff]'
              : 'bg-[#101e3b] border-[#3a4f78] text-[#cbe8ff]'
          }`}
        >
          {statusMsg}
        </div>

        {/* 4 Carved Ogham Stone Symbols + 4 Touch-Friendly Letter Dials */}
        <div className="p-3 sm:p-5 flex-1 overflow-y-auto">
          <div className="grid grid-cols-4 gap-2 sm:gap-3">
            {vaultGlyphs.map((glyph, idx) => {
              const slot = idx as 0 | 1 | 2 | 3;
              const currentLetter = CASHEL_DIAL_LETTERS[dialIndices[slot]];
              return (
                <div
                  key={idx}
                  className="flex flex-col items-center bg-[#0e1933] border-2 border-[#4d6694] p-2 sm:p-2.5"
                >
                  <span className="text-[9px] sm:text-[10px] font-bold uppercase text-[#90e0ef] mb-1">
                    RUNE {idx + 1}
                  </span>

                  {/* Carved Ogham Stone Symbol */}
                  <OghamGlyphSvg
                    glyph={glyph}
                    className="w-11 h-14 sm:w-14 sm:h-18"
                    strokeColor={solved ? '#7dff8e' : '#ffe875'}
                  />

                  {/* Up Button */}
                  <button
                    type="button"
                    onClick={() => stepDial(slot, 1)}
                    disabled={solved}
                    aria-label={`Next letter for Rune ${idx + 1}`}
                    className="mt-2 w-full min-h-[38px] bg-[#1b2d54] hover:bg-[#2a457d] active:bg-[#f8cc28] active:text-black border-2 border-[#fcfcfc] flex items-center justify-center text-[#fcfcfc] cursor-pointer"
                  >
                    <ChevronUp className="w-5 h-5" strokeWidth={3} />
                  </button>

                  {/* Selected Letter Window */}
                  <div
                    className={`my-1 w-full py-1.5 text-center text-xl sm:text-2xl font-bold border-2 ${
                      solved
                        ? 'bg-[#124526] border-[#7dff8e] text-[#7dff8e]'
                        : wrongFlash
                        ? 'bg-[#5c1616] border-[#ff5252] text-[#ffffff]'
                        : 'bg-[#000000] border-[#f8cc28] text-[#ffe875]'
                    }`}
                  >
                    {currentLetter}
                  </div>

                  {/* Down Button */}
                  <button
                    type="button"
                    onClick={() => stepDial(slot, -1)}
                    disabled={solved}
                    aria-label={`Previous letter for Rune ${idx + 1}`}
                    className="w-full min-h-[38px] bg-[#1b2d54] hover:bg-[#2a457d] active:bg-[#f8cc28] active:text-black border-2 border-[#fcfcfc] flex items-center justify-center text-[#fcfcfc] cursor-pointer"
                  >
                    <ChevronDown className="w-5 h-5" strokeWidth={3} />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Action Buttons */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={handleUnlockAttempt}
              disabled={solved}
              className="min-h-[46px] px-6 bg-[#007c2c] hover:bg-[#009c38] disabled:opacity-70 border-2 border-[#fcfcfc] text-[#fcfcfc] text-xs sm:text-sm font-bold uppercase tracking-[0.06em] flex items-center gap-2 cursor-pointer"
            >
              <KeyRound className="w-4 h-4" />
              <span>{solved ? 'VAULT UNLOCKED!' : 'UNLOCK VAULT'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playRetroBump(muted);
                onClose();
              }}
              className="min-h-[46px] px-4 bg-[#1b2438] hover:bg-[#2a3854] border-2 border-[#fcfcfc] text-[#fcfcfc] text-xs sm:text-sm font-bold uppercase tracking-[0.06em] cursor-pointer"
            >
              CHECK KEY STONES
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
