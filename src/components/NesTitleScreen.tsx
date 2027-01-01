import React, { useEffect, useState } from 'react';
import { CelticGirlPixelSprite } from './celticGirlSprite';
import { assetUrl } from '../utils/assetUrl';
import {
  DIFFICULTY_CONFIGS,
  DIFFICULTY_ORDER,
  DifficultyLevel,
  getDifficultyConfig,
} from '../data/difficultyConfig';
import { AutoReadToggleButton } from './AutoReadToggleButton';

const CREST_IMAGE_SRC = assetUrl('src/assets/images/st_kierans_crest.png');

interface NesTitleScreenProps {
  hasSavedProgress: boolean;
  relicsCount: number;
  scotlandCompleted?: boolean;
  difficulty: DifficultyLevel;
  onChangeDifficulty: (level: DifficultyLevel) => void;
  autoRead: boolean;
  onToggleAutoRead: () => void;
  onStartOrContinue: () => void;
  onRequestReset: () => void;
}

// Deterministic pixel star positions across the midnight-blue NES sky
const PIXEL_STARS: Array<{ x: string; y: string; phase: number; bright: boolean }> = [
  { x: '7%', y: '10%', phase: 0, bright: true },
  { x: '15%', y: '24%', phase: 1, bright: false },
  { x: '22%', y: '8%', phase: 2, bright: true },
  { x: '29%', y: '34%', phase: 0, bright: false },
  { x: '11%', y: '44%', phase: 3, bright: true },
  { x: '37%', y: '15%', phase: 1, bright: false },
  { x: '63%', y: '12%', phase: 2, bright: true },
  { x: '71%', y: '27%', phase: 0, bright: false },
  { x: '79%', y: '9%', phase: 3, bright: true },
  { x: '86%', y: '21%', phase: 1, bright: true },
  { x: '92%', y: '36%', phase: 2, bright: false },
  { x: '82%', y: '46%', phase: 0, bright: false },
  { x: '6%', y: '60%', phase: 2, bright: false },
  { x: '94%', y: '56%', phase: 3, bright: true },
  { x: '18%', y: '54%', phase: 1, bright: false },
  { x: '75%', y: '53%', phase: 0, bright: true },
];

export function NesTitleScreen({
  hasSavedProgress,
  relicsCount,
  scotlandCompleted,
  difficulty,
  onChangeDifficulty,
  autoRead,
  onToggleAutoRead,
  onStartOrContinue,
  onRequestReset,
}: NesTitleScreenProps) {
  const [blinkOn, setBlinkOn] = useState(true);
  const [starTick, setStarTick] = useState(0);
  const activeDiff = getDifficultyConfig(difficulty);

  useEffect(() => {
    const cursorTimer = window.setInterval(() => setBlinkOn((v) => !v), 480);
    const starTimer = window.setInterval(() => setStarTick((t) => (t + 1) % 4), 520);
    return () => {
      window.clearInterval(cursorTimer);
      window.clearInterval(starTimer);
    };
  }, []);

  // Offline retro monospace/pixel font stack (zero CDN calls)
  const nesFont = '"Courier New", Consolas, "Lucida Console", monospace';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040714] p-2 sm:p-4 overflow-hidden"
      style={{ fontFamily: nesFont }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="nes-title-heading"
    >
      {/* Main retro NES screen cabinet frame (strictly square corners, zero glossy gradients, fits max-h-[90vh]) */}
      <div className="relative w-full max-w-[820px] max-h-[90vh] h-full sm:h-auto sm:min-h-[540px] bg-[#070d26] border-4 border-[#e8c14c] outline-4 outline-[#0f3d21] -outline-offset-8 flex flex-col items-center justify-between overflow-hidden select-none">
        {/* Pixelated Celtic Knot Border Corners & Repeating Trim */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 border-[6px] border-transparent"
          style={{
            boxShadow: 'inset 0 0 0 2px #299e4b, inset 0 0 0 6px #070d26, inset 0 0 0 8px #e8c14c',
          }}
        />
        {/* 4 Pixelated Celtic Corner Knot Squares */}
        {['top-1 left-1', 'top-1 right-1', 'bottom-1 left-1', 'bottom-1 right-1'].map((pos) => (
          <svg
            key={pos}
            viewBox="0 0 16 16"
            className={`pointer-events-none absolute ${pos} w-7 h-7 z-20`}
            style={{ shapeRendering: 'crispEdges' }}
            aria-hidden="true"
          >
            <rect x="0" y="0" width="16" height="16" fill="#070d26" />
            <rect x="1" y="1" width="14" height="14" fill="#e8c14c" />
            <rect x="3" y="3" width="10" height="10" fill="#0d4a26" />
            <rect x="5" y="5" width="6" height="6" fill="#e8c14c" />
            <rect x="7" y="7" width="2" height="2" fill="#070d26" />
            <rect x="0" y="6" width="3" height="4" fill="#299e4b" />
            <rect x="13" y="6" width="3" height="4" fill="#299e4b" />
            <rect x="6" y="0" width="4" height="3" fill="#299e4b" />
            <rect x="6" y="13" width="4" height="3" fill="#299e4b" />
          </svg>
        ))}

        {/* Twinkling 2px NES Pixel Stars */}
        <div className="pointer-events-none absolute inset-0 z-0" aria-hidden="true">
          {PIXEL_STARS.map((s, i) => {
            const visible = (starTick + s.phase) % 4 !== 0;
            return (
              <span
                key={i}
                className="absolute block"
                style={{
                  left: s.x,
                  top: s.y,
                  width: s.bright ? '3px' : '2px',
                  height: s.bright ? '3px' : '2px',
                  backgroundColor: s.bright ? '#fff7bd' : '#8ea8e6',
                  opacity: visible ? 1 : 0.25,
                }}
              />
            );
          })}
        </div>

        {/* Flat Low-Fi Pixel-Art Silhouette: Green Irish Hills & Tiny Thatched Roundhouse */}
        <svg
          viewBox="0 0 320 62"
          preserveAspectRatio="none"
          className="pointer-events-none absolute bottom-0 left-0 w-full h-[92px] sm:h-[112px] z-0"
          style={{ shapeRendering: 'crispEdges' }}
          aria-hidden="true"
        >
          {/* Back flat dark-emerald hill silhouette */}
          <path
            d="M0 62 V38 H28 V34 H56 V30 H88 V34 H116 V38 H152 V34 H188 V28 H228 V32 H260 V36 H292 V32 H320 V62 Z"
            fill="#0d3d20"
          />
          {/* Front flat green Irish hill silhouette */}
          <path
            d="M0 62 V46 H40 V42 H92 V38 H164 V42 H214 V38 H274 V42 H320 V62 Z"
            fill="#196b34"
          />
          {/* Bright NES grass rim */}
          <rect x="0" y="46" width="40" height="2" fill="#3bb54a" />
          <rect x="40" y="42" width="52" height="2" fill="#3bb54a" />
          <rect x="92" y="38" width="72" height="2" fill="#3bb54a" />
          <rect x="164" y="42" width="50" height="2" fill="#3bb54a" />
          <rect x="214" y="38" width="60" height="2" fill="#3bb54a" />
          <rect x="274" y="42" width="46" height="2" fill="#3bb54a" />

          {/* Tiny flat pixel standing stone on left hill */}
          <rect x="48" y="31" width="6" height="11" fill="#6b7370" />
          <rect x="49" y="33" width="2" height="1" fill="#f8cc28" />
          <rect x="51" y="36" width="2" height="1" fill="#f8cc28" />

          {/* Tiny flat pixel thatched roundhouse on right hill */}
          <rect x="242" y="30" width="22" height="10" fill="#c9ad7c" />
          <rect x="250" y="34" width="6" height="6" fill="#472812" />
          <rect x="238" y="27" width="30" height="3" fill="#b88428" />
          <rect x="242" y="24" width="22" height="3" fill="#d9a844" />
          <rect x="246" y="21" width="14" height="3" fill="#d9a844" />
          <rect x="250" y="18" width="6" height="3" fill="#e8c14c" />
          {/* Little pixel smoke puff */}
          <rect x="254" y="13" width="3" height="2" fill="#d8e2f0" />
          <rect x="258" y="10" width="3" height="2" fill="#a8b8d0" />
        </svg>

        {/* Cute 20x24 NES Red-Haired Celtic Girl standing cleanly to the left of START JOURNEY */}
        <div className="pointer-events-none absolute left-[4%] sm:left-[7%] bottom-[22px] sm:bottom-[30px] z-20 flex flex-col items-center">
          <CelticGirlPixelSprite className="w-12 h-14 sm:w-16 sm:h-20" animateIdle />
        </div>

        {/* Center Content Column (Zero Scrolling inside max-h-[90vh]) */}
        <div className="relative z-20 w-full flex flex-col items-center justify-center gap-2 sm:gap-2.5 px-5 sm:px-10 pt-3.5 sm:pt-5 pb-16 sm:pb-20 text-center">
          {/* Cropped Circular School Crest — zero photo background, zero right-side text */}
          <div className="flex flex-col items-center gap-1.5">
            <img
              src={CREST_IMAGE_SRC}
              alt="St. Kieran's Primary School — Obair agus Onóir circular crest"
              className="w-16 h-16 sm:w-20 sm:h-20 object-contain"
              referrerPolicy="no-referrer"
            />
            <div className="uppercase tracking-[0.09em] leading-snug">
              <p className="text-[11px] sm:text-xs font-bold text-[#f8f8f8]">
                ST. KIERAN&apos;S PRIMARY SCHOOL
              </p>
              <p className="text-[10px] sm:text-[11px] font-bold text-[#7dff8e]">
                PRIMARY 6 • WORLD AROUND US: THE CELTS
              </p>
            </div>
          </div>

          {/* Chunky Retro NES Main Title */}
          <h1
            id="nes-title-heading"
            className="text-xl sm:text-3xl md:text-4xl font-bold uppercase tracking-[0.06em] text-[#f8cc28] leading-tight"
            style={{ textShadow: '3px 3px 0 #7a2800, 0 0 0 #000000' }}
          >
            ANCIENT ÉIRE:
            <br className="sm:hidden" />{' '}
            <span className="text-[#fff5cc]">THE CELTIC JOURNEY</span>
          </h1>

          {/* Classic NES Dialogue Box (solid black, crisp 2px white double border, sharp square corners) */}
          <div
            className="w-full max-w-[610px] bg-[#000000] px-4 py-2 sm:px-5 sm:py-2.5 text-left sm:text-center text-white"
            style={{
              border: '2px solid #fcfcfc',
              outline: '2px solid #fcfcfc',
              outlineOffset: '-6px',
            }}
          >
            <p className="text-[10px] sm:text-[12px] font-bold uppercase tracking-[0.04em] leading-relaxed text-[#fcfcfc] px-1">
              EXPLORE ALL 12 ANCIENT CELTIC SITES ACROSS ÉIRE TO COLLECT ALL 12 RELICS!
              <br />
              UNLOCK THE SECRET VOYAGE TO SCOTLAND AND THE CELTIC DASH FINALE!
            </p>
          </div>

          {/* Classroom Difficulty Selector (Easy — Explorer · Medium — Warrior · Hard — Chieftain) */}
          <div className="w-full max-w-[610px] flex flex-col items-center gap-1.5 pt-0.5">
            <div
              className="grid grid-cols-3 gap-2 w-full"
              role="radiogroup"
              aria-label="Choose game difficulty"
            >
              {DIFFICULTY_ORDER.map((level) => {
                const cfg = DIFFICULTY_CONFIGS[level];
                const selected = difficulty === level;
                const activeColors =
                  level === 'easy'
                    ? 'bg-[#0b5e2a] border-[#7dff8e] text-[#ffffff]'
                    : level === 'medium'
                    ? 'bg-[#8a5d0c] border-[#f8cc28] text-[#ffffff]'
                    : 'bg-[#7d1d18] border-[#ff7a7a] text-[#ffffff]';
                return (
                  <button
                    key={level}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => onChangeDifficulty(level)}
                    className={`min-h-[42px] px-2 py-1.5 border-2 flex flex-col items-center justify-center leading-tight uppercase cursor-pointer transition-colors ${
                      selected
                        ? `${activeColors} shadow-[3px_3px_0_#000000]`
                        : 'bg-[#101a36] hover:bg-[#1a2952] border-[#667ca6] text-[#c7d7f5]'
                    }`}
                  >
                    <span className="text-[11px] sm:text-xs font-bold tracking-[0.06em]">
                      {selected ? '▶ ' : ''}
                      {cfg.label}
                    </span>
                    <span className="text-[9px] sm:text-[10px] font-bold opacity-90">
                      {cfg.title}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.04em] text-[#b8dcff]">
              {activeDiff.summary}
            </p>
          </div>

          {/* Optional compact NES progress line if returning pupil */}
          {hasSavedProgress && (
            <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#ffe37d] tabular-nums">
              SAVED: {relicsCount}/12 RELICS{scotlandCompleted ? ' • VOYAGER OF DÁL RIATA ★' : ''}
            </p>
          )}

          {/* Chunky NES Action Buttons + Auto-Read Accessibility Toggle */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 pt-0.5">
            <button
              type="button"
              onClick={onStartOrContinue}
              className="min-h-[46px] sm:min-h-[50px] px-5 sm:px-7 bg-[#007c2c] hover:bg-[#009c38] active:translate-y-0.5 border-3 border-[#fcfcfc] text-[#fcfcfc] text-sm sm:text-base font-bold uppercase tracking-[0.08em] flex items-center gap-2.5 cursor-pointer"
              style={{ boxShadow: '4px 4px 0 #000000' }}
            >
              <span
                aria-hidden="true"
                className="inline-block w-3 text-[#f8cc28]"
                style={{ opacity: blinkOn ? 1 : 0 }}
              >
                ▶
              </span>
              <span>{hasSavedProgress ? 'CONTINUE JOURNEY' : 'START JOURNEY'}</span>
            </button>

            <div className="flex items-center gap-2">
              <div style={{ boxShadow: '3px 3px 0 #000000' }}>
                <AutoReadToggleButton autoRead={autoRead} onToggle={onToggleAutoRead} />
              </div>

              <button
                type="button"
                onClick={onRequestReset}
                className="min-h-[36px] px-3.5 bg-[#2a1818] hover:bg-[#4a2222] active:translate-y-0.5 border-2 border-[#d8b89a] text-[#fff0e0] text-xs font-bold uppercase tracking-[0.08em] cursor-pointer"
                style={{ boxShadow: '3px 3px 0 #000000' }}
              >
                RESET
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
