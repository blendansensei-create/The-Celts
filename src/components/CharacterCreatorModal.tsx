import React from 'react';
import { Check, Shuffle, Sparkles } from 'lucide-react';
import {
  CLOAK_COLORS,
  HAIR_COLORS,
  HAIR_STYLES,
  OUTFIT_TYPES,
  PlayerAvatar,
  SKIN_TONES,
  getAdventurerDisplayName,
  getCloakColorSpec,
  getHairColorSpec,
  getOutfitTypeSpec,
  getSkinToneSpec,
} from '../data/avatarConfig';
import {
  DIFFICULTY_CONFIGS,
  DIFFICULTY_ORDER,
  DifficultyLevel,
  getDifficultyConfig,
} from '../data/difficultyConfig';
import { OverworldGirlSprite } from './OverworldGirlSprite';
import { CelticGirlPixelSprite } from './celticGirlSprite';
import { AutoReadToggleButton } from './AutoReadToggleButton';
import { playTap } from '../utils/audio';

interface CharacterCreatorModalProps {
  avatar: PlayerAvatar;
  onChangeAvatar: (next: PlayerAvatar) => void;
  difficulty: DifficultyLevel;
  onChangeDifficulty: (level: DifficultyLevel) => void;
  autoRead: boolean;
  onToggleAutoRead: () => void;
  muted: boolean;
  isEditingMidGame?: boolean;
  onConfirm: () => void;
}

const nesFont = '"Courier New", Consolas, "Lucida Console", monospace';

/** Carved stone-and-gold Celtic knotwork corner ornament */
function CelticCornerKnot({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 20 20"
      className={`pointer-events-none absolute w-7 h-7 sm:w-8 sm:h-8 z-20 ${className}`}
      style={{ shapeRendering: 'crispEdges' }}
      aria-hidden="true"
    >
      <rect x="0" y="0" width="20" height="20" fill="#2c1d11" />
      <rect x="1" y="1" width="18" height="18" fill="#d9ad3c" />
      <rect x="3" y="3" width="14" height="14" fill="#4f483e" />
      <rect x="5" y="5" width="10" height="10" fill="#1b5e30" />
      <rect x="7" y="7" width="6" height="6" fill="#f8cc28" />
      <rect x="9" y="9" width="2" height="2" fill="#2c1d11" />
      <rect x="0" y="8" width="4" height="4" fill="#2b8a47" />
      <rect x="16" y="8" width="4" height="4" fill="#2b8a47" />
      <rect x="8" y="0" width="4" height="4" fill="#2b8a47" />
      <rect x="8" y="16" width="4" height="4" fill="#2b8a47" />
    </svg>
  );
}

export function CharacterCreatorModal({
  avatar,
  onChangeAvatar,
  difficulty,
  onChangeDifficulty,
  autoRead,
  onToggleAutoRead,
  muted,
  isEditingMidGame = false,
  onConfirm,
}: CharacterCreatorModalProps) {
  const displayName = getAdventurerDisplayName(avatar);
  const skinSpec = getSkinToneSpec(avatar.skinTone);
  const hairSpec = getHairColorSpec(avatar.hairColor);
  const outfitSpec = getOutfitTypeSpec(avatar.outfitType);
  const cloakSpec = getCloakColorSpec(avatar.cloakColor);
  const activeDiff = getDifficultyConfig(difficulty);

  const updateField = <K extends keyof PlayerAvatar>(key: K, value: PlayerAvatar[K]) => {
    playTap(muted);
    onChangeAvatar({ ...avatar, [key]: value });
  };

  const handleRandomize = () => {
    playTap(muted);
    const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
    onChangeAvatar({
      ...avatar,
      skinTone: pick(SKIN_TONES).id,
      hairColor: pick(HAIR_COLORS).id,
      hairStyle: pick(HAIR_STYLES).id,
      outfitType: pick(OUTFIT_TYPES).id,
      cloakColor: pick(CLOAK_COLORS).id,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#091217]/92 p-2 sm:p-4 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="creator-modal-title"
    >
      {/* Warm Celtic Stone-and-Wood Retro RPG Cabinet */}
      <div
        className="relative w-full max-w-[1000px] max-h-[95vh] flex flex-col bg-[#2b2016] text-[#fdf4df] overflow-hidden select-none"
        style={{
          border: '4px solid #785028',
          outline: '3px solid #d9ad3c',
          outlineOffset: '-8px',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.8), inset 0 0 0 10px #4c453c',
        }}
      >
        <CelticCornerKnot className="top-1 left-1" />
        <CelticCornerKnot className="top-1 right-1" />
        <CelticCornerKnot className="bottom-1 left-1" />
        <CelticCornerKnot className="bottom-1 right-1" />

        {/* Carved Stone & Timber Header */}
        <div className="relative z-10 flex items-center justify-between gap-3 px-10 sm:px-12 py-2.5 sm:py-3 bg-[#3c2a1b] border-b-3 border-[#d9ad3c] shrink-0">
          <div className="min-w-0">
            <h1
              id="creator-modal-title"
              className="text-base sm:text-xl md:text-2xl font-bold uppercase tracking-[0.06em] text-[#ffe57f] leading-tight truncate"
              style={{ fontFamily: nesFont, textShadow: '2px 2px 0 #1b1108' }}
            >
              {isEditingMidGame ? 'Edit Your Celtic Adventurer' : 'Create Your Celtic Adventurer'}
            </h1>
          </div>

          <button
            type="button"
            onClick={handleRandomize}
            className="shrink-0 min-h-[38px] px-3 py-1.5 bg-[#4f483e] hover:bg-[#665d50] active:translate-y-0.5 border-2 border-[#e8c14c] text-[#fff6dc] text-xs font-bold uppercase tracking-[0.05em] flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            style={{ fontFamily: nesFont, boxShadow: '2px 2px 0 #140d07' }}
          >
            <Shuffle className="w-3.5 h-3.5 text-[#ffe57f]" />
            <span>Random</span>
          </button>
        </div>

        {/* Main Two-Column Body: Live Pixel Preview (Left) + Touch-Friendly Controls (Right) */}
        <div className="relative z-10 flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 py-3 sm:py-4 bg-[#221a12]">
          <div className="grid grid-cols-1 md:grid-cols-[290px_1fr] lg:grid-cols-[320px_1fr] gap-4 items-stretch">
            {/* LEFT COLUMN: Live Pixel-Art Adventurer Pedestal + Story Hook */}
            <div className="flex flex-col gap-3">
              <div
                className="relative flex flex-col items-center justify-between bg-[#14232d] border-3 border-[#7a7062] p-3 overflow-hidden"
                style={{ boxShadow: 'inset 0 0 0 2px #2c241b, 4px 4px 0 #120c07' }}
              >
                {/* Pixel-Art Ancient Éire Hill & Standing Stone Backdrop */}
                <svg
                  viewBox="0 0 240 160"
                  preserveAspectRatio="none"
                  className="pointer-events-none absolute inset-0 w-full h-full z-0"
                  style={{ shapeRendering: 'crispEdges' }}
                  aria-hidden="true"
                >
                  <rect x="0" y="0" width="240" height="44" fill="#101d38" />
                  <rect x="0" y="44" width="240" height="36" fill="#193052" />
                  <rect x="0" y="80" width="240" height="34" fill="#25486e" />
                  {/* Twinkling sky stars & warm crescent moon */}
                  <rect x="26" y="18" width="3" height="3" fill="#fff4bd" />
                  <rect x="64" y="30" width="2" height="2" fill="#9bc2f0" />
                  <rect x="182" y="20" width="3" height="3" fill="#fff4bd" />
                  <rect x="210" y="36" width="2" height="2" fill="#9bc2f0" />
                  <rect x="196" y="14" width="12" height="12" fill="#ffe57f" />
                  <rect x="200" y="13" width="10" height="11" fill="#101d38" />
                  {/* Distant Irish hill & standing stones */}
                  <path
                    d="M0 160 V106 H36 V98 H88 V92 H152 V98 H200 V104 H240 V160 Z"
                    fill="#144d29"
                  />
                  <path
                    d="M0 160 V120 H54 V114 H186 V120 H240 V160 Z"
                    fill="#1f7039"
                  />
                  <rect x="0" y="120" width="54" height="3" fill="#46ba57" />
                  <rect x="54" y="114" width="132" height="3" fill="#46ba57" />
                  <rect x="186" y="120" width="54" height="3" fill="#46ba57" />
                  {/* Carved Ogham standing stones on left & right */}
                  <rect x="24" y="74" width="14" height="36" fill="#5e666b" />
                  <rect x="26" y="76" width="4" height="32" fill="#7d878d" />
                  <rect x="30" y="82" width="2" height="20" fill="#f8cc28" />
                  <rect x="200" y="80" width="12" height="30" fill="#5e666b" />
                  <rect x="202" y="82" width="3" height="26" fill="#7d878d" />
                  {/* Carved mossy stone pedestal under adventurer */}
                  <rect x="58" y="134" width="124" height="16" fill="#47423a" />
                  <rect x="62" y="132" width="116" height="6" fill="#756d60" />
                  <rect x="66" y="132" width="108" height="2" fill="#9c9282" />
                </svg>

                {/* Live Walk Cycle Mini-Preview in Top-Left Corner */}
                <div className="relative z-10 w-full flex items-start justify-between">
                  <div
                    className="flex flex-col items-center bg-[#141a24]/85 border-2 border-[#a88b52] px-2 py-1"
                    title="Live 2D walk preview"
                  >
                    <CelticGirlPixelSprite
                      avatar={avatar}
                      animateWalk
                      className="w-8 h-10"
                    />
                    <span
                      className="text-[9px] font-bold uppercase text-[#f5dfb3] mt-0.5"
                      style={{ fontFamily: nesFont }}
                    >
                      WALK
                    </span>
                  </div>
                  <div
                    className="px-2 py-1 bg-[#141a24]/85 border-2 border-[#a88b52] text-[10px] font-bold uppercase text-[#ffe57f]"
                    style={{ fontFamily: nesFont }}
                  >
                    LIVE PREVIEW
                  </div>
                </div>

                {/* Large Crisp 32x32 Live Adventurer Preview */}
                <div className="relative z-10 flex flex-col items-center justify-center pt-1 pb-2">
                  <div className="animate-traveler-bob">
                    <OverworldGirlSprite
                      avatar={avatar}
                      className="w-36 h-36 sm:w-44 sm:h-44 drop-shadow-[0_6px_0_rgba(0,0,0,0.45)]"
                    />
                  </div>
                  <div className="w-24 h-3 -mt-2 rounded-full bg-[#09120e]/55" aria-hidden="true" />
                </div>

                {/* Adventurer Nameplate */}
                <div
                  className="relative z-10 w-full bg-[#2e2115] border-2 border-[#d9ad3c] px-3 py-1.5 text-center"
                  style={{ fontFamily: nesFont }}
                >
                  <p className="text-sm sm:text-base font-bold uppercase tracking-[0.06em] text-[#ffe57f] truncate">
                    {displayName}
                  </p>
                  <p className="text-[10px] font-bold text-[#e5d2ab] truncate mt-0.5">
                    {outfitSpec.label} · {cloakSpec.label} Cloak
                  </p>
                </div>
              </div>

              {/* Short Two-Sentence Celtic Adventure Intro Hook */}
              <div
                className="bg-[#f3e5c7] border-3 border-[#8f6a33] px-3.5 py-2.5 text-[#2c1e10] flex-1 flex flex-col justify-center"
                style={{ boxShadow: 'inset 0 0 0 2px #d8c295, 3px 3px 0 #120c07' }}
              >
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.05em] text-[#1f5e31] mb-1">
                  <Sparkles className="w-3.5 h-3.5 shrink-0 text-[#b87b14]" />
                  <span style={{ fontFamily: nesFont }}>Your Quest</span>
                </div>
                <p className="text-xs sm:text-[13px] font-bold leading-snug text-[#2e2114]">
                  You are an apprentice of Ancient Éire. Recover the 12 Sacred Relics, learn the wisdom of the Celts, and prove yourself to the Arch-Druid!
                </p>
              </div>
            </div>

            {/* RIGHT COLUMN: Clean Touch-Friendly Customization Controls */}
            <div
              className="bg-[#f4e8cd] border-3 border-[#8f6a33] p-3.5 sm:p-4 text-[#2c1f12] flex flex-col gap-3"
              style={{ boxShadow: 'inset 0 0 0 2px #dfd0ad, 4px 4px 0 #120c07' }}
            >
              {/* 1. First Name (Optional, Session-Only) */}
              <div>
                <div className="flex items-baseline justify-between gap-2 mb-1">
                  <label
                    htmlFor="adventurer-name-input"
                    className="text-xs font-bold uppercase tracking-[0.05em] text-[#3d2b16]"
                    style={{ fontFamily: nesFont }}
                  >
                    First Name (Optional)
                  </label>
                  <span className="text-[11px] font-semibold text-[#6e5633]">
                    Session only · defaults to Explorer
                  </span>
                </div>
                <input
                  id="adventurer-name-input"
                  type="text"
                  maxLength={18}
                  value={avatar.name}
                  onChange={(e) => onChangeAvatar({ ...avatar, name: e.target.value })}
                  placeholder="Explorer"
                  autoComplete="off"
                  spellCheck={false}
                  className="w-full min-h-[42px] px-3 py-1.5 bg-[#fffdf7] border-2 border-[#78592b] focus:border-[#1e6b35] focus:outline-none text-sm sm:text-base font-bold text-[#24180c] placeholder:text-[#9c8767]"
                />
              </div>

              {/* 2. Skin Tone & Hair Colour (Two Compact Swatch Rows) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Skin Tone (5 Natural Swatches) */}
                <div>
                  <div className="flex items-baseline justify-between gap-2 mb-1.5">
                    <span
                      className="text-xs font-bold uppercase tracking-[0.05em] text-[#3d2b16]"
                      style={{ fontFamily: nesFont }}
                    >
                      Skin Tone
                    </span>
                    <span className="text-xs font-bold text-[#5e441e]">{skinSpec.label}</span>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap" role="radiogroup" aria-label="Skin tone">
                    {SKIN_TONES.map((tone) => {
                      const active = avatar.skinTone === tone.id;
                      return (
                        <button
                          key={tone.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          aria-label={tone.label}
                          title={tone.label}
                          onClick={() => updateField('skinTone', tone.id)}
                          className={`w-10 h-10 flex items-center justify-center border-2 cursor-pointer transition-transform active:scale-95 ${
                            active
                              ? 'border-[#14110f] ring-3 ring-[#d99b1e] scale-105'
                              : 'border-[#5c4427] hover:scale-105'
                          }`}
                          style={{
                            backgroundColor: tone.base,
                            boxShadow: active ? '2px 2px 0 #1c130a' : 'none',
                          }}
                        >
                          {active && (
                            <Check
                              className={`w-5 h-5 ${
                                tone.id === 'deep' || tone.id === 'tan'
                                  ? 'text-[#fff7dc]'
                                  : 'text-[#1c130a]'
                              }`}
                              strokeWidth={3.2}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Hair Colour (5 Swatches) */}
                <div>
                  <div className="flex items-baseline justify-between gap-2 mb-1.5">
                    <span
                      className="text-xs font-bold uppercase tracking-[0.05em] text-[#3d2b16]"
                      style={{ fontFamily: nesFont }}
                    >
                      Hair Colour
                    </span>
                    <span className="text-xs font-bold text-[#5e441e]">{hairSpec.label}</span>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap" role="radiogroup" aria-label="Hair colour">
                    {HAIR_COLORS.map((hc) => {
                      const active = avatar.hairColor === hc.id;
                      return (
                        <button
                          key={hc.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          aria-label={hc.label}
                          title={hc.label}
                          onClick={() => updateField('hairColor', hc.id)}
                          className={`w-10 h-10 flex items-center justify-center border-2 cursor-pointer transition-transform active:scale-95 ${
                            active
                              ? 'border-[#14110f] ring-3 ring-[#d99b1e] scale-105'
                              : 'border-[#5c4427] hover:scale-105'
                          }`}
                          style={{
                            backgroundColor: hc.base,
                            boxShadow: active ? '2px 2px 0 #1c130a' : 'none',
                          }}
                        >
                          {active && (
                            <Check
                              className={`w-5 h-5 ${
                                hc.id === 'blonde' ? 'text-[#1c130a]' : 'text-[#fff9e6]'
                              }`}
                              strokeWidth={3.2}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* 3. Hair Length & Style (4 Touch-Friendly Options) */}
              <div>
                <span
                  className="block text-xs font-bold uppercase tracking-[0.05em] text-[#3d2b16] mb-1.5"
                  style={{ fontFamily: nesFont }}
                >
                  Hair Length &amp; Style
                </span>
                <div
                  className="grid grid-cols-4 gap-2"
                  role="radiogroup"
                  aria-label="Hair length and style"
                >
                  {HAIR_STYLES.map((hs) => {
                    const active = avatar.hairStyle === hs.id;
                    return (
                      <button
                        key={hs.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => updateField('hairStyle', hs.id)}
                        className={`min-h-[42px] px-2 py-1.5 border-2 text-xs sm:text-[13px] font-bold cursor-pointer transition-colors whitespace-nowrap ${
                          active
                            ? 'bg-[#215c33] border-[#11331c] text-[#fff8dc] shadow-[2px_2px_0_#11331c]'
                            : 'bg-[#fffaf0] hover:bg-[#fff0cc] border-[#a88b52] text-[#332414]'
                        }`}
                      >
                        {hs.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 4. Clothes / Outfit Type (4 Iron Age Styles) */}
              <div>
                <div className="flex items-baseline justify-between gap-2 mb-1.5">
                  <span
                    className="text-xs font-bold uppercase tracking-[0.05em] text-[#3d2b16]"
                    style={{ fontFamily: nesFont }}
                  >
                    Iron Age Outfit
                  </span>
                  <span className="text-[11px] font-bold text-[#5e441e] truncate">
                    {outfitSpec.shortDesc}
                  </span>
                </div>
                <div
                  className="grid grid-cols-2 gap-2"
                  role="radiogroup"
                  aria-label="Clothes and outfit type"
                >
                  {OUTFIT_TYPES.map((o) => {
                    const active = avatar.outfitType === o.id;
                    return (
                      <button
                        key={o.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => updateField('outfitType', o.id)}
                        className={`min-h-[44px] px-3 py-1.5 border-2 text-left text-xs sm:text-[13px] font-bold cursor-pointer transition-colors flex items-center justify-between gap-2 ${
                          active
                            ? 'bg-[#7d4f16] border-[#3d2407] text-[#fff9e6] shadow-[2px_2px_0_#2b1804]'
                            : 'bg-[#fffaf0] hover:bg-[#fff0cc] border-[#a88b52] text-[#332414]'
                        }`}
                      >
                        <span className="truncate">{o.label}</span>
                        <span
                          className="w-3.5 h-3.5 shrink-0 border border-[#1c130a]"
                          style={{ backgroundColor: o.primary }}
                          aria-hidden="true"
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 5. Cloak Colour (4 Swatches) */}
              <div>
                <div className="flex items-baseline justify-between gap-2 mb-1.5">
                  <span
                    className="text-xs font-bold uppercase tracking-[0.05em] text-[#3d2b16]"
                    style={{ fontFamily: nesFont }}
                  >
                    Cloak Colour
                  </span>
                  <span className="text-xs font-bold text-[#5e441e]">{cloakSpec.label}</span>
                </div>
                <div
                  className="grid grid-cols-2 sm:grid-cols-4 gap-2"
                  role="radiogroup"
                  aria-label="Cloak colour"
                >
                  {CLOAK_COLORS.map((cc) => {
                    const active = avatar.cloakColor === cc.id;
                    return (
                      <button
                        key={cc.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => updateField('cloakColor', cc.id)}
                        className={`min-h-[42px] px-2.5 py-1.5 border-2 flex items-center gap-2 text-xs font-bold cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#2c2116] border-[#d99b1e] text-[#ffe57f] shadow-[2px_2px_0_#140d07]'
                            : 'bg-[#fffaf0] hover:bg-[#fff0cc] border-[#a88b52] text-[#332414]'
                        }`}
                      >
                        <span
                          className="w-5 h-5 shrink-0 border border-[#14110f] flex items-center justify-center"
                          style={{ backgroundColor: cc.base }}
                          aria-hidden="true"
                        >
                          {active && <Check className="w-3.5 h-3.5 text-[#fff9e6]" strokeWidth={3.2} />}
                        </span>
                        <span className="truncate">{cc.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Timber & Stone Action Bar: Difficulty · Auto-Read · Begin Adventure */}
        <div className="relative z-10 px-4 sm:px-6 py-3 bg-[#36271a] border-t-3 border-[#d9ad3c] flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 shrink-0">
          {/* Difficulty Selector + Concise Summary */}
          <div className="flex flex-col gap-1 flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#ffe57f] shrink-0"
                style={{ fontFamily: nesFont }}
              >
                Difficulty:
              </span>
              <div
                className="grid grid-cols-3 gap-1.5 flex-1 min-w-[240px] max-w-[440px]"
                role="radiogroup"
                aria-label="Choose difficulty"
              >
                {DIFFICULTY_ORDER.map((level) => {
                  const cfg = DIFFICULTY_CONFIGS[level];
                  const selected = difficulty === level;
                  const activeColors =
                    level === 'easy'
                      ? 'bg-[#126b32] border-[#8effa3] text-[#ffffff]'
                      : level === 'medium'
                      ? 'bg-[#9c670c] border-[#ffe57f] text-[#ffffff]'
                      : 'bg-[#8a211b] border-[#ff8b85] text-[#ffffff]';
                  return (
                    <button
                      key={level}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => onChangeDifficulty(level)}
                      className={`min-h-[40px] px-2 py-1 border-2 flex flex-col items-center justify-center leading-tight cursor-pointer transition-colors ${
                        selected
                          ? `${activeColors} shadow-[2px_2px_0_#120c07]`
                          : 'bg-[#261c13] hover:bg-[#38291d] border-[#8a7558] text-[#e8d9be]'
                      }`}
                      style={{ fontFamily: nesFont }}
                    >
                      <span className="text-[11px] font-bold uppercase whitespace-nowrap">
                        {cfg.label}
                      </span>
                      <span className="text-[9px] font-bold opacity-90 whitespace-nowrap">
                        {cfg.title}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
            <p className="text-[11px] font-semibold text-[#e5d2ab] truncate">
              {activeDiff.summary}
            </p>
          </div>

          {/* Auto-Read Toggle + Primary Begin Adventure Button */}
          <div className="flex flex-wrap items-center justify-end gap-2.5 shrink-0">
            <div style={{ boxShadow: '2px 2px 0 #120c07' }}>
              <AutoReadToggleButton autoRead={autoRead} onToggle={onToggleAutoRead} />
            </div>

            <button
              type="button"
              onClick={() => {
                playTap(muted);
                onConfirm();
              }}
              className="min-h-[48px] px-6 sm:px-7 bg-[#147a37] hover:bg-[#199443] active:translate-y-0.5 border-3 border-[#ffe57f] text-[#ffffff] text-sm sm:text-base font-bold uppercase tracking-[0.07em] flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              style={{ fontFamily: nesFont, boxShadow: '4px 4px 0 #120c07' }}
            >
              <span>{isEditingMidGame ? '✓ Save Look' : '▶ Begin Adventure'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
