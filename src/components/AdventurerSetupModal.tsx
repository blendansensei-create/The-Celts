import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Volume2, VolumeX } from 'lucide-react';
import { PlayerAvatar, TEACHER_OPTIONS, TeacherName } from '../data/avatarConfig';
import {
  DIFFICULTY_CONFIGS,
  DIFFICULTY_ORDER,
  DifficultyLevel,
  getDifficultyConfig,
} from '../data/difficultyConfig';
import { playTap } from '../utils/audio';

interface AdventurerSetupModalProps {
  avatar: PlayerAvatar;
  onChangeAvatar: (next: PlayerAvatar) => void;
  difficulty: DifficultyLevel;
  onChangeDifficulty: (level: DifficultyLevel) => void;
  autoRead: boolean;
  onToggleAutoRead: () => void;
  muted: boolean;
  onBack: () => void;
  onNext: () => void;
}

const nesFont = '"Courier New", Consolas, "Lucida Console", monospace';

// Deterministic starry Celtic sky coordinates (matching Welcome Screen palette)
const NIGHT_STARS: Array<{ x: string; y: string; phase: number; bright: boolean }> = [
  { x: '5%', y: '14%', phase: 0, bright: true },
  { x: '13%', y: '28%', phase: 2, bright: false },
  { x: '22%', y: '10%', phase: 1, bright: true },
  { x: '34%', y: '20%', phase: 3, bright: false },
  { x: '48%', y: '9%', phase: 0, bright: false },
  { x: '62%', y: '16%', phase: 2, bright: true },
  { x: '76%', y: '11%', phase: 1, bright: true },
  { x: '88%', y: '24%', phase: 3, bright: false },
  { x: '94%', y: '13%', phase: 0, bright: true },
  { x: '8%', y: '62%', phase: 1, bright: false },
  { x: '93%', y: '58%', phase: 2, bright: true },
  { x: '4%', y: '82%', phase: 3, bright: false },
  { x: '95%', y: '80%', phase: 1, bright: false },
];

// Gentle golden fireflies drifting over the mossy Celtic stones
const FIREFLIES: Array<{ x: string; y: string; dx: number; dy: number; phase: number }> = [
  { x: '9%', y: '46%', dx: 4, dy: -5, phase: 0 },
  { x: '18%', y: '78%', dx: -3, dy: -4, phase: 1 },
  { x: '84%', y: '42%', dx: -4, dy: -6, phase: 2 },
  { x: '90%', y: '72%', dx: 3, dy: -5, phase: 3 },
  { x: '50%', y: '88%', dx: 5, dy: -3, phase: 1 },
];

/** Glowing gold-and-emerald Celtic corner knot matching the Welcome Screen */
function CelticCornerKnot({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      className={`pointer-events-none absolute w-7 h-7 z-20 ${className}`}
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
  );
}

/** Lively 3-frame animated 16-bit pixel-art Celtic campfire */
function AnimatedCampfireSprite({ frame }: { frame: number }) {
  const f = frame % 3;
  return (
    <svg
      viewBox="0 0 20 20"
      className="w-8 h-8 sm:w-9 sm:h-9 shrink-0 drop-shadow-[0_0_6px_rgba(255,176,36,0.55)]"
      style={{ shapeRendering: 'crispEdges' }}
      aria-hidden="true"
    >
      {/* Rising glowing spark */}
      {f === 0 && <rect x="9" y="1" width="2" height="2" fill="#fff29c" />}
      {f === 1 && <rect x="11" y="2" width="2" height="2" fill="#ffbe3b" />}
      {f === 2 && <rect x="7" y="1" width="2" height="2" fill="#ffe066" />}

      {/* Outer crimson-orange flame */}
      <rect x={f === 1 ? 8 : 9} y="3" width="3" height="3" fill="#e85d1a" />
      <rect x="6" y="6" width="8" height="4" fill="#e85d1a" />
      <rect x={f === 2 ? 5 : 6} y="9" width="9" height="4" fill="#d94414" />

      {/* Mid golden flame */}
      <rect x={f === 0 ? 8 : 9} y="5" width="3" height="4" fill="#ff9e1b" />
      <rect x="7" y="8" width="6" height="4" fill="#ffb82e" />

      {/* Bright yellow-white core */}
      <rect x="8" y="9" width="4" height="3" fill="#fff099" />
      <rect x="9" y="10" width="2" height="2" fill="#ffffff" />

      {/* Crossed oak logs */}
      <rect x="4" y="13" width="12" height="2" fill="#7a4822" />
      <rect x="5" y="12" width="3" height="2" fill="#593216" />
      <rect x="12" y="12" width="3" height="2" fill="#593216" />
      <rect x="6" y="14" width="8" height="2" fill="#47260f" />

      {/* Mossy hearth ring stones */}
      <rect x="2" y="15" width="4" height="3" fill="#5b6670" />
      <rect x="3" y="15" width="2" height="1" fill="#44a85a" />
      <rect x="7" y="16" width="6" height="3" fill="#6f7c87" />
      <rect x="8" y="16" width="4" height="1" fill="#8fa0ad" />
      <rect x="14" y="15" width="4" height="3" fill="#5b6670" />
      <rect x="15" y="15" width="2" height="1" fill="#44a85a" />
    </svg>
  );
}

/** 16-bit Pixel-Art Celtic Faction Shield (Emerald for Mr O'Reilly, Royal Blue & Gold for Miss Monagh) */
function ClanShieldSprite({ variant }: { variant: 'emerald' | 'royal' }) {
  const isEmerald = variant === 'emerald';
  const primary = isEmerald ? '#1ea853' : '#2663d9';
  const shade = isEmerald ? '#116934' : '#163c8c';
  const highlight = isEmerald ? '#57e389' : '#66a3ff';
  const trim = '#f5cb3d';
  const trimDark = '#a87b13';

  return (
    <svg
      viewBox="0 0 18 20"
      className="w-9 h-10 sm:w-10 sm:h-11 shrink-0 drop-shadow-[2px_2px_0_rgba(4,8,18,0.85)]"
      style={{ shapeRendering: 'crispEdges' }}
      aria-hidden="true"
    >
      {/* Dark pixel outline */}
      <rect x="2" y="1" width="14" height="2" fill="#070d1a" />
      <rect x="1" y="3" width="16" height="9" fill="#070d1a" />
      <rect x="2" y="12" width="14" height="3" fill="#070d1a" />
      <rect x="4" y="15" width="10" height="2" fill="#070d1a" />
      <rect x="6" y="17" width="6" height="2" fill="#070d1a" />
      <rect x="8" y="19" width="2" height="1" fill="#070d1a" />

      {/* Gold rim */}
      <rect x="3" y="2" width="12" height="1" fill={trim} />
      <rect x="2" y="3" width="14" height="9" fill={trim} />
      <rect x="3" y="12" width="12" height="3" fill={trimDark} />
      <rect x="5" y="15" width="8" height="2" fill={trimDark} />
      <rect x="7" y="17" width="4" height="1" fill={trim} />

      {/* Shield face */}
      <rect x="3" y="3" width="12" height="9" fill={primary} />
      <rect x="4" y="12" width="10" height="2" fill={primary} />
      <rect x="6" y="14" width="6" height="2" fill={shade} />
      <rect x="8" y="16" width="2" height="1" fill={shade} />

      {/* Left highlight & right bevel */}
      <rect x="3" y="3" width="2" height="8" fill={highlight} />
      <rect x="13" y="3" width="2" height="9" fill={shade} />

      {/* Celtic Cross & Gold Boss Emblem */}
      <rect x="8" y="4" width="2" height="10" fill={trim} />
      <rect x="4" y="7" width="10" height="2" fill={trim} />
      <rect x="7" y="6" width="4" height="4" fill={trimDark} />
      <rect x="8" y="7" width="2" height="2" fill="#fff6bd" />
    </svg>
  );
}

/** Crisp 9x8 retro red pixel heart */
function PixelHeart() {
  return (
    <svg
      viewBox="0 0 9 8"
      className="w-3.5 h-3.5 shrink-0"
      style={{ shapeRendering: 'crispEdges' }}
      aria-hidden="true"
    >
      <rect x="1" y="0" width="2" height="1" fill="#5e0914" />
      <rect x="6" y="0" width="2" height="1" fill="#5e0914" />
      <rect x="0" y="1" width="4" height="3" fill="#e6293d" />
      <rect x="5" y="1" width="4" height="3" fill="#e6293d" />
      <rect x="3" y="2" width="3" height="2" fill="#e6293d" />
      <rect x="1" y="4" width="7" height="1" fill="#c9182b" />
      <rect x="2" y="5" width="5" height="1" fill="#c9182b" />
      <rect x="3" y="6" width="3" height="1" fill="#9c1020" />
      <rect x="4" y="7" width="1" height="1" fill="#5e0914" />
      {/* Specular shine pixel */}
      <rect x="1" y="1" width="2" height="1" fill="#ff9ea8" />
    </svg>
  );
}

/** 16-bit Pixel Quest Level Icon (Compass for Easy, Sword & Shield for Medium, Crown & Flame for Hard) */
function QuestLevelIcon({ level }: { level: DifficultyLevel }) {
  if (level === 'easy') {
    // Explorer Compass / Golden Feather Star
    return (
      <svg
        viewBox="0 0 16 16"
        className="w-7 h-7 shrink-0"
        style={{ shapeRendering: 'crispEdges' }}
        aria-hidden="true"
      >
        <rect x="5" y="1" width="6" height="14" fill="#d9ad3c" />
        <rect x="1" y="5" width="14" height="6" fill="#d9ad3c" />
        <rect x="3" y="3" width="10" height="10" fill="#d9ad3c" />
        <rect x="4" y="4" width="8" height="8" fill="#133829" />
        <rect x="5" y="3" width="6" height="10" fill="#133829" />
        <rect x="3" y="5" width="10" height="6" fill="#133829" />
        {/* Compass needle */}
        <rect x="7" y="3" width="2" height="5" fill="#4be37e" />
        <rect x="7" y="8" width="2" height="5" fill="#e64545" />
        <rect x="3" y="7" width="4" height="2" fill="#9ae6b4" />
        <rect x="9" y="7" width="4" height="2" fill="#9ae6b4" />
        <rect x="7" y="7" width="2" height="2" fill="#fff7bd" />
      </svg>
    );
  }

  if (level === 'medium') {
    // Warrior Sword & Shield
    return (
      <svg
        viewBox="0 0 16 16"
        className="w-7 h-7 shrink-0"
        style={{ shapeRendering: 'crispEdges' }}
        aria-hidden="true"
      >
        {/* Steel blade diagonal */}
        <rect x="11" y="1" width="3" height="3" fill="#e6eef8" />
        <rect x="9" y="3" width="3" height="3" fill="#c7d5e8" />
        <rect x="7" y="5" width="3" height="3" fill="#e6eef8" />
        <rect x="5" y="7" width="3" height="3" fill="#a8bbd4" />
        {/* Golden hilt & crossguard */}
        <rect x="3" y="8" width="2" height="2" fill="#f5cb3d" />
        <rect x="6" y="11" width="2" height="2" fill="#f5cb3d" />
        <rect x="4" y="10" width="2" height="2" fill="#f5cb3d" />
        <rect x="2" y="12" width="2" height="2" fill="#8f5b14" />
        <rect x="1" y="13" width="2" height="2" fill="#f5cb3d" />
        {/* Mini bronze-gold buckler */}
        <rect x="9" y="8" width="6" height="6" fill="#d99a1e" />
        <rect x="10" y="9" width="4" height="4" fill="#236b3c" />
        <rect x="11" y="10" width="2" height="2" fill="#fff099" />
      </svg>
    );
  }

  // Chieftain Crown & Flame
  return (
    <svg
      viewBox="0 0 16 16"
      className="w-7 h-7 shrink-0"
      style={{ shapeRendering: 'crispEdges' }}
      aria-hidden="true"
    >
      {/* Flame plume above crown */}
      <rect x="7" y="1" width="2" height="2" fill="#ff5938" />
      <rect x="6" y="3" width="4" height="2" fill="#ff9e22" />
      <rect x="7" y="4" width="2" height="2" fill="#fff099" />
      {/* Gold Chieftain Crown */}
      <rect x="2" y="6" width="2" height="6" fill="#f5cb3d" />
      <rect x="7" y="5" width="2" height="7" fill="#ffe169" />
      <rect x="12" y="6" width="2" height="6" fill="#f5cb3d" />
      <rect x="2" y="8" width="12" height="4" fill="#e6ae1e" />
      <rect x="2" y="12" width="12" height="2" fill="#9c680b" />
      {/* Crimson & emerald jewels */}
      <rect x="4" y="9" width="2" height="2" fill="#ff3b4e" />
      <rect x="7" y="9" width="2" height="2" fill="#ffffff" />
      <rect x="10" y="9" width="2" height="2" fill="#ff3b4e" />
    </svg>
  );
}

/** Small glowing gold pixel quill for the Hero Nameplate */
function PixelQuillIcon() {
  return (
    <svg
      viewBox="0 0 14 14"
      className="w-5 h-5 shrink-0"
      style={{ shapeRendering: 'crispEdges' }}
      aria-hidden="true"
    >
      <rect x="9" y="1" width="4" height="3" fill="#fff2a6" />
      <rect x="7" y="3" width="4" height="3" fill="#f5cb3d" />
      <rect x="5" y="5" width="4" height="3" fill="#e0a419" />
      <rect x="4" y="8" width="3" height="2" fill="#c98812" />
      <rect x="2" y="10" width="2" height="2" fill="#ffe89c" />
      <rect x="1" y="12" width="2" height="1" fill="#ffffff" />
    </svg>
  );
}

/**
 * Screen 2 of the 3-screen pre-game flow ("JOIN THE CLAN!" — Step 1 of 2):
 * Lively 16-bit retro Celtic RPG character registration screen with starry night backdrop,
 * animated campfire, faction shield cards, pixel-heart difficulty cards, and header Voice Guide toggle.
 * Strictly zero-scroll vertical flex layout fitting cleanly inside 16:9 / Surface Pro viewports.
 */
export function AdventurerSetupModal({
  avatar,
  onChangeAvatar,
  difficulty,
  onChangeDifficulty,
  autoRead,
  onToggleAutoRead,
  muted,
  onBack,
  onNext,
}: AdventurerSetupModalProps) {
  const [animTick, setAnimTick] = useState(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      setAnimTick((t) => (t + 1) % 12);
    }, 280);
    return () => window.clearInterval(timer);
  }, []);

  const activeDiff = getDifficultyConfig(difficulty);
  const trimmedName = avatar.name.trim();
  const hasName = trimmedName.length > 0;
  const hasTeacher = avatar.teacher === 'Mr O’Reilly' || avatar.teacher === 'Miss Monagh';
  const canContinue = hasName && hasTeacher;

  const handleSelectTeacher = (teacher: Exclude<TeacherName, ''>) => {
    playTap(muted);
    onChangeAvatar({ ...avatar, teacher });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040714]/94 p-2 sm:p-4 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="join-clan-title"
    >
      {/* 16-bit Celtic Night RPG Cabinet — strict flex-col so header, body, and footer never clip or overlap */}
      <div
        className="relative w-full max-w-[820px] max-h-[94vh] flex flex-col bg-[#081126] text-[#fdf4df] overflow-hidden select-none"
        style={{
          border: '4px solid #e8c14c',
          outline: '4px solid #0f4725',
          outlineOffset: '-8px',
          boxShadow:
            '0 24px 64px rgba(0, 0, 0, 0.85), inset 0 0 0 2px #299e4b, inset 0 0 0 6px #070d26, inset 0 0 0 8px #e8c14c',
        }}
      >
        <CelticCornerKnot className="top-1 left-1" />
        <CelticCornerKnot className="top-1 right-1" />
        <CelticCornerKnot className="bottom-1 left-1" />
        <CelticCornerKnot className="bottom-1 right-1" />

        {/* Ambient Starry Celtic Sky + Drifting Golden Fireflies + Distant Mossy Stones */}
        <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
          {/* Subtle night gradient */}
          <div
            className="absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, #070e26 0%, #0b1836 58%, #10262b 86%, #133024 100%)',
            }}
          />

          {/* Twinkling pixel stars */}
          {NIGHT_STARS.map((s, idx) => {
            const lit = (Math.floor(animTick / 2) + s.phase) % 4 !== 0;
            return (
              <span
                key={idx}
                className="absolute block transition-opacity duration-300"
                style={{
                  left: s.x,
                  top: s.y,
                  width: s.bright ? '3px' : '2px',
                  height: s.bright ? '3px' : '2px',
                  backgroundColor: s.bright ? '#fff5b8' : '#8ea8e6',
                  opacity: lit ? 0.92 : 0.22,
                }}
              />
            );
          })}

          {/* Drifting golden fireflies */}
          {FIREFLIES.map((ff, idx) => {
            const step = (animTick + ff.phase * 3) % 12;
            const wave = Math.sin((step / 12) * Math.PI * 2);
            const tx = Math.round(wave * ff.dx);
            const ty = Math.round(Math.cos((step / 12) * Math.PI * 2) * ff.dy);
            const opacity = 0.45 + 0.5 * Math.abs(wave);
            return (
              <span
                key={idx}
                className="absolute block transition-transform duration-300"
                style={{
                  left: ff.x,
                  top: ff.y,
                  width: '4px',
                  height: '4px',
                  backgroundColor: '#ffe066',
                  boxShadow: '0 0 6px #ffbe2e',
                  transform: `translate(${tx}px, ${ty}px)`,
                  opacity,
                }}
              />
            );
          })}

          {/* Distant mossy Irish hills & standing stones silhouette behind cards */}
          <svg
            viewBox="0 0 800 96"
            preserveAspectRatio="none"
            className="absolute bottom-0 left-0 w-full h-24 opacity-55"
            style={{ shapeRendering: 'crispEdges' }}
          >
            <path
              d="M0 96 V58 H70 V48 H160 V42 H260 V54 H380 V46 H500 V38 H620 V50 H720 V44 H800 V96 Z"
              fill="#0d3320"
            />
            <path
              d="M0 96 V72 H120 V66 H290 V74 H470 V64 H660 V70 H800 V96 Z"
              fill="#144a2c"
            />
            {/* Carved Ogham standing stones */}
            <rect x="44" y="28" width="14" height="36" fill="#324452" />
            <rect x="46" y="30" width="3" height="32" fill="#4f6675" />
            <rect x="738" y="24" width="16" height="40" fill="#324452" />
            <rect x="740" y="26" width="4" height="36" fill="#4f6675" />
          </svg>
        </div>

        {/* Standard Flex Header: Campfire + JOIN THE CLAN! + Voice Guide Toggle + STEP 1 OF 2 */}
        <header className="relative z-10 flex items-center justify-between gap-2 px-11 sm:px-14 py-2.5 bg-[#0c1833]/92 border-b-3 border-[#e8c14c] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <AnimatedCampfireSprite frame={animTick} />
            <h1
              id="join-clan-title"
              className="text-lg sm:text-2xl font-extrabold uppercase tracking-[0.07em] text-[#ffe566] leading-tight truncate"
              style={{ fontFamily: nesFont, textShadow: '2px 2px 0 #050a14, 0 0 12px rgba(255,213,79,0.28)' }}
            >
              Join the Clan!
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Compact Voice Guide (Auto-Read) Toggle tucked cleanly in the header */}
            <button
              type="button"
              onClick={() => {
                playTap(muted);
                onToggleAutoRead();
              }}
              aria-pressed={autoRead}
              title="Automatically read historical briefings, clues, and quiz questions aloud"
              className={`min-h-[34px] px-2.5 sm:px-3 py-1 border-2 text-[11px] font-bold uppercase tracking-[0.04em] flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                autoRead
                  ? 'bg-[#136934] hover:bg-[#198242] border-[#57e389] text-[#ffffff]'
                  : 'bg-[#132240] hover:bg-[#1c3159] border-[#6682b3] text-[#d9e6ff]'
              }`}
              style={{
                fontFamily: nesFont,
                boxShadow: '2px 2px 0 #040814',
              }}
            >
              {autoRead ? (
                <Volume2 className="w-3.5 h-3.5 shrink-0 text-[#ffe566]" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 shrink-0 text-[#9db4de]" />
              )}
              <span className="hidden sm:inline">Voice Guide:</span>
              <span className="sm:hidden">Voice:</span>
              <span className={autoRead ? 'text-[#ffe566]' : 'text-[#b8c9e8]'}>
                {autoRead ? 'ON' : 'OFF'}
              </span>
            </button>

            <span
              className="shrink-0 px-2.5 py-1 bg-[#1b3a28] border-2 border-[#e8c14c] text-[#ffe885] text-[11px] font-bold uppercase tracking-[0.06em] whitespace-nowrap"
              style={{ fontFamily: nesFont, boxShadow: '2px 2px 0 #040814' }}
            >
              Step 1 of 2
            </span>
          </div>
        </header>

        {/* Main Zero-Scroll RPG Body (3 balanced game sections, no white form box) */}
        <div className="relative z-10 flex-1 min-h-0 overflow-hidden px-5 sm:px-9 py-3.5 sm:py-4 flex flex-col justify-center">
          <div className="w-full max-w-[700px] mx-auto flex flex-col gap-3.5">
            {/* 1. HERO NAME — Glowing Dark Gold-Bordered RPG Nameplate */}
            <section aria-labelledby="hero-name-label">
              <div className="flex items-baseline justify-between gap-2 mb-1.5">
                <label
                  id="hero-name-label"
                  htmlFor="setup-pupil-name"
                  className="text-xs sm:text-[13px] font-bold uppercase tracking-[0.06em] text-[#ffe566]"
                  style={{ fontFamily: nesFont, textShadow: '1px 1px 0 #040814' }}
                >
                  What is your Hero Name?
                </label>
                <span
                  className={`text-[11px] font-bold ${
                    hasName ? 'text-[#6bf29b]' : 'text-[#a8bddb]'
                  }`}
                >
                  {hasName ? `✓ Hail, ${trimmedName}!` : 'Carve your name on the clan stone'}
                </span>
              </div>
              <div
                className={`flex items-center gap-2.5 px-3.5 bg-[#0b152b]/95 border-3 transition-colors ${
                  hasName
                    ? 'border-[#e8c14c]'
                    : 'border-[#7d6c3c] focus-within:border-[#ffe066]'
                }`}
                style={{
                  boxShadow: hasName
                    ? '0 0 14px rgba(232, 193, 76, 0.28), inset 0 2px 6px rgba(0, 0, 0, 0.65), 3px 3px 0 #040814'
                    : 'inset 0 2px 6px rgba(0, 0, 0, 0.65), 3px 3px 0 #040814',
                }}
              >
                <PixelQuillIcon />
                <input
                  id="setup-pupil-name"
                  type="text"
                  maxLength={22}
                  value={avatar.name}
                  onChange={(e) => onChangeAvatar({ ...avatar, name: e.target.value })}
                  placeholder="Type your name..."
                  autoComplete="off"
                  spellCheck={false}
                  className="w-full min-h-[44px] py-1.5 bg-transparent focus:outline-none text-base sm:text-lg font-bold tracking-[0.02em] text-[#fff8dc] placeholder:text-[#7c92ba]"
                />
              </div>
            </section>

            {/* 2. CHOOSE YOUR CLAN LEADER — Bold 16-bit Faction Cards with Celtic Shields */}
            <section aria-labelledby="clan-leader-label">
              <div className="flex items-baseline justify-between gap-2 mb-1.5">
                <span
                  id="clan-leader-label"
                  className="text-xs sm:text-[13px] font-bold uppercase tracking-[0.06em] text-[#ffe566]"
                  style={{ fontFamily: nesFont, textShadow: '1px 1px 0 #040814' }}
                >
                  Choose Your Clan Leader
                </span>
                <span className="text-[11px] font-semibold text-[#b8c9e8]">
                  St. Kieran&apos;s Primary School
                </span>
              </div>

              <div
                className="grid grid-cols-2 gap-3"
                role="radiogroup"
                aria-label="Choose your Clan Leader"
              >
                {TEACHER_OPTIONS.map((t, index) => {
                  const active = avatar.teacher === t.id;
                  const isEmerald = index === 0;
                  const activeClasses = isEmerald
                    ? 'bg-[#103d24] border-[#57e389] text-[#ffffff] -translate-y-0.5'
                    : 'bg-[#142d63] border-[#ffd84d] text-[#ffffff] -translate-y-0.5';
                  const activeShadow = isEmerald
                    ? '0 0 18px rgba(87, 227, 137, 0.35), 4px 4px 0 #040814'
                    : '0 0 18px rgba(255, 216, 77, 0.35), 4px 4px 0 #040814';

                  return (
                    <button
                      key={t.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => handleSelectTeacher(t.id)}
                      className={`min-h-[68px] px-3.5 py-2 border-3 cursor-pointer transition-all duration-150 flex items-center justify-between gap-2.5 text-left ${
                        active
                          ? activeClasses
                          : 'bg-[#0f1c36]/92 hover:bg-[#16284a] border-[#3d5680] hover:border-[#8faad6] text-[#e3edff]'
                      }`}
                      style={{
                        boxShadow: active ? activeShadow : '3px 3px 0 #040814',
                      }}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <ClanShieldSprite variant={isEmerald ? 'emerald' : 'royal'} />
                        <div className="min-w-0">
                          <p
                            className="text-sm sm:text-base font-extrabold tracking-[0.03em] truncate"
                            style={{ fontFamily: nesFont }}
                          >
                            {t.label}
                          </p>
                          <p
                            className={`text-[11px] font-semibold truncate ${
                              active
                                ? isEmerald
                                  ? 'text-[#a3f5be]'
                                  : 'text-[#ffe680]'
                                : 'text-[#9bb0d4]'
                            }`}
                          >
                            {isEmerald ? 'Emerald Shield Clan' : 'Royal Gold Clan'}
                          </p>
                        </div>
                      </div>

                      {active && (
                        <span
                          className={`w-6 h-6 shrink-0 flex items-center justify-center border-2 ${
                            isEmerald
                              ? 'bg-[#299e4b] border-[#d2ffdf] text-[#ffffff]'
                              : 'bg-[#e6b31e] border-[#fff7cc] text-[#140e04]'
                          }`}
                          aria-hidden="true"
                        >
                          <Check className="w-4 h-4" strokeWidth={3.2} />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* 3. CHOOSE YOUR QUEST LEVEL — 16-bit Difficulty Cards with Pixel Icons & Mini Pixel Hearts */}
            <section aria-labelledby="quest-level-label">
              <div className="flex items-baseline justify-between gap-2 mb-1.5">
                <span
                  id="quest-level-label"
                  className="text-xs sm:text-[13px] font-bold uppercase tracking-[0.06em] text-[#ffe566]"
                  style={{ fontFamily: nesFont, textShadow: '1px 1px 0 #040814' }}
                >
                  Choose Your Quest Level
                </span>
                <span className="text-[11px] font-semibold text-[#b8c9e8]">
                  Tap a rank to set hearts &amp; challenge
                </span>
              </div>

              <div
                className="grid grid-cols-3 gap-2.5"
                role="radiogroup"
                aria-label="Choose your Quest Level"
              >
                {DIFFICULTY_ORDER.map((level) => {
                  const cfg = DIFFICULTY_CONFIGS[level];
                  const selected = difficulty === level;

                  const selectedStyle =
                    level === 'easy'
                      ? {
                          classes: 'bg-[#103d24] border-[#57e389] text-[#ffffff] -translate-y-0.5',
                          shadow: '0 0 16px rgba(87, 227, 137, 0.34), 4px 4px 0 #040814',
                          subText: 'text-[#a3f5be]',
                        }
                      : level === 'medium'
                      ? {
                          classes: 'bg-[#4f3409] border-[#ffd84d] text-[#ffffff] -translate-y-0.5',
                          shadow: '0 0 16px rgba(255, 216, 77, 0.36), 4px 4px 0 #040814',
                          subText: 'text-[#ffe88a]',
                        }
                      : {
                          classes: 'bg-[#541518] border-[#ff6b5c] text-[#ffffff] -translate-y-0.5',
                          shadow: '0 0 16px rgba(255, 107, 92, 0.36), 4px 4px 0 #040814',
                          subText: 'text-[#ffc0b8]',
                        };

                  return (
                    <button
                      key={level}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => onChangeDifficulty(level)}
                      className={`min-h-[88px] px-2.5 py-2 border-3 flex flex-col items-center justify-center gap-1 cursor-pointer transition-all duration-150 ${
                        selected
                          ? selectedStyle.classes
                          : 'bg-[#0f1c36]/92 hover:bg-[#16284a] border-[#3d5680] hover:border-[#8faad6] text-[#e3edff]'
                      }`}
                      style={{
                        boxShadow: selected ? selectedStyle.shadow : '3px 3px 0 #040814',
                      }}
                    >
                      <QuestLevelIcon level={level} />

                      <div className="text-center leading-tight">
                        <div
                          className="text-xs sm:text-sm font-extrabold uppercase tracking-[0.05em]"
                          style={{ fontFamily: nesFont }}
                        >
                          {selected ? '▶ ' : ''}
                          {cfg.label}
                        </div>
                        <div
                          className={`text-[11px] font-bold ${
                            selected ? selectedStyle.subText : 'text-[#a3b8dc]'
                          }`}
                        >
                          {cfg.title}
                        </div>
                      </div>

                      {/* Mini Red Pixel Hearts Row */}
                      <div
                        className="flex items-center justify-center gap-1 mt-0.5"
                        aria-label={`${cfg.playerHearts} hearts`}
                      >
                        {Array.from({ length: cfg.playerHearts }).map((_, i) => (
                          <PixelHeart key={i} />
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Compact Quest Stats Line */}
              <p className="mt-2 px-3 py-1 bg-[#0a1326]/85 border border-[#30486e] text-[11px] sm:text-xs font-bold text-[#f0dea8] text-center truncate">
                {activeDiff.summary}
              </p>
            </section>
          </div>
        </div>

        {/* Standard Flex Footer Bar (never overlaps content; inset cleanly from bottom corner knots) */}
        <footer className="relative z-10 py-2.5 px-11 sm:px-14 bg-[#0c1833]/95 border-t-3 border-[#e8c14c] flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              playTap(muted);
              onBack();
            }}
            className="min-h-[42px] px-4 sm:px-5 bg-[#1b2c4d] hover:bg-[#263d69] active:translate-y-0.5 border-2 border-[#8faad6] text-[#f0f6ff] text-xs sm:text-sm font-bold uppercase tracking-[0.06em] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            style={{ fontFamily: nesFont, boxShadow: '3px 3px 0 #040814' }}
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>Back</span>
          </button>

          <div className="flex items-center gap-3 min-w-0">
            {!canContinue && (
              <span className="hidden sm:inline text-xs font-bold text-[#ffe57f] truncate">
                {!hasName && !hasTeacher
                  ? 'Enter your hero name & pick a Clan Leader'
                  : !hasName
                  ? 'Enter your hero name to continue'
                  : 'Pick your Clan Leader to continue'}
              </span>
            )}
            <button
              type="button"
              disabled={!canContinue}
              title={
                !canContinue ? 'Enter your hero name and choose your Clan Leader' : undefined
              }
              onClick={() => {
                if (!canContinue) return;
                playTap(muted);
                onNext();
              }}
              className={`min-h-[44px] px-5 sm:px-6 border-3 text-xs sm:text-sm font-extrabold uppercase tracking-[0.06em] flex items-center justify-center gap-2 whitespace-nowrap transition-colors ${
                canContinue
                  ? 'bg-[#16823b] hover:bg-[#1ca14a] active:translate-y-0.5 border-[#ffe566] text-[#ffffff] cursor-pointer'
                  : 'bg-[#1a253b] border-[#485c7d] text-[#8fa2bf] cursor-not-allowed opacity-85'
              }`}
              style={{
                fontFamily: nesFont,
                boxShadow: canContinue
                  ? '0 0 14px rgba(87, 227, 137, 0.3), 4px 4px 0 #040814'
                  : 'none',
              }}
            >
              <span>Next: Choose Avatar</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
