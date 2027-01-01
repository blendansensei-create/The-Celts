import React, { useEffect, useRef, useState } from 'react';
import {
  Volume2,
  VolumeX,
  Check,
  RotateCcw,
  BookOpen,
  Compass,
  Gamepad2,
  Shield,
  Swords,
  Ship,
  UserRoundPen,
} from 'lucide-react';
import { MAP_IMAGE_SRC } from './data/stopsData';
import {
  UNIFIED_LOCATIONS,
  UnifiedLocation,
  getUnifiedLocation,
} from './data/unifiedLocations';
import { MapPoint } from './types/game';
import { ActivePointerArrow } from './components/StopIllustrations';
import { OverworldGirlSprite } from './components/OverworldGirlSprite';
import { NesTitleScreen } from './components/NesTitleScreen';
import { NesResetConfirmModal } from './components/NesResetConfirmModal';
import { ScenicLookoutModal } from './components/ScenicLookoutModal';
import { CelticDashModal } from './components/CelticDashModal';
import { ScotlandVoyageModal } from './components/ScotlandVoyageModal';
import { RpgLocationModal } from './components/RpgLocationModal';
import { Newgrange3DModal } from './components/Newgrange3DModal';
import { Roundhouse3DModal } from './components/Roundhouse3DModal';
import { Rathcroghan3DModal } from './components/Rathcroghan3DModal';
import { Grianan3DModal } from './components/Grianan3DModal';
import { RpgLocationId, TOTAL_RPG_RELICS } from './components/rpg/rpgData';
import { RelicPixelIcon } from './components/rpg/RelicArtwork';
import { CurrachMapSprite, VoyagerBadgeIcon } from './components/ScotlandPixelArt';
import { TeacherOfflineModal } from './components/TeacherOfflineModal';
import { GrandCongratsModal } from './components/GrandCongratsModal';
import { ArchDruidBossModal } from './components/ArchDruidBossModal';
import { playHop, playTap, playUnlock } from './utils/audio';
import {
  MUSIC_TRACK_LABELS,
  MusicTrackId,
  setMusicMuted,
  setMusicTrack,
  stopMusic,
  unlockMusicAudio,
} from './utils/chiptuneEngine';
import {
  DIFFICULTY_CONFIGS,
  DIFFICULTY_ORDER,
  DifficultyLevel,
  getDifficultyConfig,
  isDifficultyLevel,
} from './data/difficultyConfig';
import { stopSpeech } from './utils/speechAccessibility';
import { AutoReadToggleButton } from './components/AutoReadToggleButton';
import {
  DEFAULT_AVATAR,
  PlayerAvatar,
  getAdventurerDisplayName,
  setActiveAvatar,
} from './data/avatarConfig';
import { CharacterCreatorModal } from './components/CharacterCreatorModal';
import { AdventurerSetupModal } from './components/AdventurerSetupModal';

const STORAGE_KEY = 'ancient_eire_p4_progress_v1';

interface UnifiedProgress {
  selectedLocationId: RpgLocationId;
  earnedRelics: string[];
  soundMuted: boolean;
  scotlandCompleted: boolean;
  archDruidDefeated: boolean;
  difficulty: DifficultyLevel;
  autoRead: boolean;
}

const VALID_LOCATION_IDS = new Set<RpgLocationId>(UNIFIED_LOCATIONS.map((l) => l.id));

const DEFAULT_PROGRESS: UnifiedProgress = {
  selectedLocationId: 'roundhouse',
  earnedRelics: [],
  soundMuted: false,
  scotlandCompleted: false,
  archDruidDefeated: false,
  difficulty: 'medium',
  autoRead: false,
};

function loadProgress(): UnifiedProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<UnifiedProgress>;
    const validRelics = Array.isArray(parsed.earnedRelics)
      ? parsed.earnedRelics.filter((id): id is string => typeof id === 'string')
      : [];
    const selected =
      parsed.selectedLocationId && VALID_LOCATION_IDS.has(parsed.selectedLocationId)
        ? parsed.selectedLocationId
        : 'roundhouse';
    return {
      selectedLocationId: selected,
      earnedRelics: validRelics,
      soundMuted: Boolean(parsed.soundMuted),
      scotlandCompleted: Boolean(parsed.scotlandCompleted),
      archDruidDefeated: Boolean(parsed.archDruidDefeated),
      difficulty: isDifficultyLevel(parsed.difficulty) ? parsed.difficulty : 'medium',
      autoRead: Boolean(parsed.autoRead),
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export default function App() {
  const [progress, setProgress] = useState<UnifiedProgress>(() => loadProgress());
  const [activeLookoutId, setActiveLookoutId] = useState<RpgLocationId | null>(null);
  const [activeRpgLocation, setActiveRpgLocation] = useState<RpgLocationId | null>(null);
  const [showTitle, setShowTitle] = useState(true);
  const [showSetup, setShowSetup] = useState(false);
  const [showCreator, setShowCreator] = useState(false);
  const [isEditingAvatar, setIsEditingAvatar] = useState(false);
  const [avatar, setAvatar] = useState<PlayerAvatar>(() => ({ ...DEFAULT_AVATAR }));
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [showCelticDash, setShowCelticDash] = useState(false);
  const [showScotland, setShowScotland] = useState(false);
  const [showTeacher, setShowTeacher] = useState(false);
  const [showTestFinaleMenu, setShowTestFinaleMenu] = useState(false);
  const [showArchDruid, setShowArchDruid] = useState(false);
  const [showGrandCongrats, setShowGrandCongrats] = useState(false);
  const relicTapCountRef = useRef(0);
  const relicTapTimerRef = useRef<number | null>(null);
  const prevRelicCountRef = useRef<number>(progress.earnedRelics.length);

  // Pixel-art Celtic explorer sprite position & hop animation on the Ancient Éire overworld
  const [travelerPos, setTravelerPos] = useState<MapPoint>(() => {
    const initial = loadProgress();
    return getUnifiedLocation(initial.selectedLocationId).standAt;
  });
  const [isWalking, setIsWalking] = useState(false);
  const [hopTick, setHopTick] = useState(0);
  const [dustPos, setDustPos] = useState<MapPoint | null>(null);
  const [facingLeft, setFacingLeft] = useState(false);
  const walkTimerRef = useRef<number | null>(null);

  const [toastText, setToastText] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Save to localStorage whenever progress changes
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota errors in locked-down browsers
    }
  }, [progress]);

  // Sync temporary session-only avatar into shared canvas sprite renderer (never persisted to storage)
  useEffect(() => {
    setActiveAvatar(avatar);
  }, [avatar]);

  const handleUpdateAvatar = (next: PlayerAvatar) => {
    setActiveAvatar(next);
    setAvatar(next);
  };

  // Unlock and launch The Arch-Druid of Ancient Éire the moment all 12/12 Relics are collected
  useEffect(() => {
    const prev = prevRelicCountRef.current;
    const cur = progress.earnedRelics.length;
    prevRelicCountRef.current = cur;
    if (prev < TOTAL_RPG_RELICS && cur >= TOTAL_RPG_RELICS) {
      setActiveRpgLocation(null);
      setActiveLookoutId(null);
      setShowArchDruid(true);
    }
  }, [progress.earnedRelics.length]);

  // Safely initialize/resume Web Audio Chiptune engine on first user click, touch, or keypress
  useEffect(() => {
    const handleFirstGesture = () => {
      unlockMusicAudio();
    };
    window.addEventListener('pointerdown', handleFirstGesture, { once: true, passive: true });
    window.addEventListener('keydown', handleFirstGesture, { once: true, passive: true });
    return () => {
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
      stopMusic();
    };
  }, []);

  // Sync the classroom Mute / Unmute button with the Chiptune music engine
  useEffect(() => {
    setMusicMuted(progress.soundMuted);
  }, [progress.soundMuted]);

  // Determine which offline multi-style Web Audio chiptune track matches the active screen
  const activeMusicTrack: MusicTrackId = showGrandCongrats
    ? 'victory'
    : showCelticDash
    ? 'celtic_dash'
    : showScotland
    ? 'sea_shanty'
    : showArchDruid || activeRpgLocation === 'causeway'
    ? 'heavy_metal'
    : activeRpgLocation === 'druids_gate' ||
      activeRpgLocation === 'hill_of_tara' ||
      activeRpgLocation === 'rathcroghan'
    ? 'horror'
    : activeRpgLocation === 'roundhouse'
    ? 'cozy_fireside'
    : activeRpgLocation === 'newgrange'
    ? 'dreamy_ambient'
    : activeRpgLocation === 'navan' || activeRpgLocation === 'cashel'
    ? 'upbeat_puzzle'
    : activeRpgLocation === 'dun' ||
      activeRpgLocation === 'uisneach' ||
      activeRpgLocation === 'grianan' ||
      activeRpgLocation === 'croagh'
    ? 'action_rock'
    : 'title_overworld';

  const nowPlayingLabel = MUSIC_TRACK_LABELS[activeMusicTrack];

  // Automatically switch between looping multi-style offline tracks with zero overlap
  useEffect(() => {
    setMusicTrack(activeMusicTrack);
  }, [activeMusicTrack]);

  // Clean up timers on unmount
  useEffect(() => {
    return () => {
      if (walkTimerRef.current !== null) window.clearTimeout(walkTimerRef.current);
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      if (relicTapTimerRef.current !== null) window.clearTimeout(relicTapTimerRef.current);
    };
  }, []);

  const handleRelicCounterTap = () => {
    relicTapCountRef.current += 1;
    if (relicTapTimerRef.current !== null) {
      window.clearTimeout(relicTapTimerRef.current);
    }
    if (relicTapCountRef.current >= 5) {
      relicTapCountRef.current = 0;
      relicTapTimerRef.current = null;
      playTap(progress.soundMuted);
      setShowTestFinaleMenu(true);
      return;
    }
    relicTapTimerRef.current = window.setTimeout(() => {
      relicTapCountRef.current = 0;
      relicTapTimerRef.current = null;
    }, 1800);
  };

  const showToast = (msg: string) => {
    setToastText(msg);
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastText(null), 2600);
  };

  /** Smoothly hops the pixel-art explorer sprite to any of the 12 Celtic sites */
  const moveSpriteToLocation = (
    targetLoc: UnifiedLocation,
    openLookoutOnArrive: boolean
  ) => {
    if (walkTimerRef.current !== null) {
      window.clearTimeout(walkTimerRef.current);
      walkTimerRef.current = null;
    }

    const from = travelerPos;
    const to = targetLoc.standAt;
    const dist = Math.hypot(to.x - from.x, to.y - from.y);

    setProgress((p) => ({ ...p, selectedLocationId: targetLoc.id }));

    if (dist < 1.2) {
      setTravelerPos(to);
      setIsWalking(false);
      if (openLookoutOnArrive) {
        playTap(progress.soundMuted);
        setActiveLookoutId(targetLoc.id);
      }
      return;
    }

    setFacingLeft(to.x < from.x - 0.5);
    setDustPos(from);
    setIsWalking(true);
    setHopTick((t) => t + 1);
    setTravelerPos(to);
    playHop(progress.soundMuted, 1);

    walkTimerRef.current = window.setTimeout(() => {
      setIsWalking(false);
      setDustPos(null);
      setFacingLeft(false);
      walkTimerRef.current = null;
      if (openLookoutOnArrive) {
        playUnlock(progress.soundMuted);
        setActiveLookoutId(targetLoc.id);
      }
    }, 300);
  };

  const handleSidebarLocationClick = (loc: UnifiedLocation) => {
    if (loc.id === progress.selectedLocationId) {
      // Clicking the already-selected site opens its Scenic Lookout directly
      playTap(progress.soundMuted);
      setActiveLookoutId(loc.id);
      return;
    }
    moveSpriteToLocation(loc, false);
  };

  const handleMapPinClick = (loc: UnifiedLocation) => {
    moveSpriteToLocation(loc, true);
  };

  const handleEarnRelic = (relicId: string, relicName: string) => {
    setProgress((p) => {
      if (p.earnedRelics.includes(relicId)) return p;
      const nextRelics = [...p.earnedRelics, relicId];
      if (nextRelics.length >= TOTAL_RPG_RELICS) {
        showToast('All 12 Relics collected! Face The Arch-Druid of Ancient Éire!');
      } else {
        showToast(`${relicName} Relic collected! (${nextRelics.length}/${TOTAL_RPG_RELICS})`);
      }
      return { ...p, earnedRelics: nextRelics };
    });
  };

  const handleChangeDifficulty = (nextDifficulty: DifficultyLevel) => {
    playTap(progress.soundMuted);
    setProgress((p) => ({ ...p, difficulty: nextDifficulty }));
    const cfg = getDifficultyConfig(nextDifficulty);
    showToast(`Difficulty: ${cfg.fullLabel} (${cfg.playerHearts} Hearts)`);
  };

  const toggleAutoRead = () => {
    playTap(progress.soundMuted);
    setProgress((p) => {
      const next = !p.autoRead;
      if (!next) stopSpeech();
      return { ...p, autoRead: next };
    });
  };

  const handleResetProgress = () => {
    stopSpeech();
    if (walkTimerRef.current !== null) {
      window.clearTimeout(walkTimerRef.current);
      walkTimerRef.current = null;
    }
    setIsWalking(false);
    setDustPos(null);
    setActiveLookoutId(null);
    setActiveRpgLocation(null);
    setShowCelticDash(false);
    setShowScotland(false);
    setShowArchDruid(false);
    setShowGrandCongrats(false);
    setShowSetup(false);
    setShowCreator(false);
    setShowResetConfirm(false);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors in locked-down browsers
    }
    const reset: UnifiedProgress = {
      selectedLocationId: 'roundhouse',
      earnedRelics: [],
      soundMuted: progress.soundMuted,
      scotlandCompleted: false,
      archDruidDefeated: false,
      difficulty: progress.difficulty,
      autoRead: progress.autoRead,
    };
    setProgress(reset);
    setTravelerPos(getUnifiedLocation('roundhouse').standAt);
    showToast('Ready for a fresh Celtic adventure!');
  };

  const toggleSound = () => {
    unlockMusicAudio();
    setProgress((p) => {
      const nextMuted = !p.soundMuted;
      if (!nextMuted) playTap(false);
      return { ...p, soundMuted: nextMuted };
    });
  };

  const selectedLocation = getUnifiedLocation(progress.selectedLocationId);
  const activeLookoutLocation = activeLookoutId ? getUnifiedLocation(activeLookoutId) : null;
  const earnedRelics = progress.earnedRelics;
  const allRelicsFound = earnedRelics.length >= TOTAL_RPG_RELICS;
  const scotlandUnlocked = allRelicsFound;
  const scotlandCompleted = progress.scotlandCompleted;
  const hasSavedProgress = earnedRelics.length > 0 || scotlandCompleted;

  return (
    <main className="tabletop-backdrop h-screen w-screen overflow-hidden flex flex-col lg:flex-row items-center justify-center gap-2.5 lg:gap-5 p-2 sm:p-3 lg:p-4">
      {/* ================================================================= */}
      {/* LEFT / MAIN ZONE: FIXED 3:4 ILLUSTRATED ANCIENT ÉIRE OVERWORLD    */}
      {/* ================================================================= */}
      <div className="relative flex items-center justify-center min-h-0 flex-1 lg:flex-none w-full lg:w-auto h-full max-h-full">
        <div
          className="relative aspect-[3/4] h-full max-h-[calc(100vh-196px)] lg:max-h-[calc(100vh-28px)] max-w-full rounded-xl overflow-hidden shadow-[0_18px_46px_rgba(6,18,22,0.65)] ring-2 ring-[#b59150]/70 bg-[#e6d5b2]"
          aria-label="Interactive map of Ancient Éire with all 12 Celtic locations"
        >
          {/* Illustrated Overworld Map */}
          <img
            src={MAP_IMAGE_SRC}
            alt="Illustrated map of Ancient Éire showing all twelve historic Celtic locations"
            draggable={false}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover select-none pointer-events-none block"
          />

          {/* Subtle dust puff under hopping explorer boots */}
          {dustPos && (
            <div
              key={`dust-${hopTick}`}
              className="pointer-events-none absolute w-7 h-4 rounded-full bg-[#fff5d6]/80 animate-dust-puff"
              style={{ left: `${dustPos.x}%`, top: `${dustPos.y + 1.5}%` }}
            />
          )}

          {/* All 12 Unified Celtic Location Pins */}
          {UNIFIED_LOCATIONS.map((loc) => {
            const collected = earnedRelics.includes(loc.relicId);
            const isSelected = loc.id === progress.selectedLocationId;

            return (
              <button
                key={loc.id}
                type="button"
                onClick={() => handleMapPinClick(loc)}
                aria-label={`${loc.title}${collected ? ' — Relic collected' : ' — Open quest'}`}
                title={`${loc.title} · ${collected ? `${loc.relicName} Collected` : `Relic: ${loc.relicName}`}`}
                style={{
                  left: `${loc.mapPin.x}%`,
                  top: `${loc.mapPin.y}%`,
                }}
                className={`group absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center transition-transform duration-150 focus:outline-none focus-visible:ring-4 focus-visible:ring-white cursor-pointer hover:scale-115 ${
                  isSelected ? 'z-20' : 'z-10'
                }`}
              >
                {/* Pulsing golden halo & Mario-3 pointer arrow for the selected site */}
                {isSelected && (
                  <>
                    <span
                      className="pointer-events-none absolute inset-[-5px] rounded-full border-[3px] border-[#ffe37d] animate-hotspot-ripple"
                      aria-hidden="true"
                    />
                    <span
                      className="pointer-events-none absolute inset-[-3px] rounded-full border-2 border-[#f4c64f] bg-[#ffe88c]/20 shadow-[0_0_16px_rgba(244,198,79,0.9)]"
                      aria-hidden="true"
                    />
                    <span
                      className="pointer-events-none absolute left-1/2 -top-6 animate-bounce-pointer drop-shadow-[0_3px_4px_rgba(0,0,0,0.45)]"
                      aria-hidden="true"
                    >
                      <ActivePointerArrow className="w-5 h-4 sm:w-6 sm:h-5" />
                    </span>
                  </>
                )}

                {/* Warm gold / emerald medallion body */}
                <span
                  className={`relative w-7 h-7 sm:w-8 sm:h-8 rounded-full border-2 flex items-center justify-center text-[11px] sm:text-xs font-bold tabular-nums shadow-[0_3px_8px_rgba(18,12,4,0.58)] ${
                    collected
                      ? 'bg-[#256036] border-[#f6cf59] text-[#fff8dc] shadow-[0_0_12px_rgba(73,193,111,0.75)]'
                      : isSelected
                      ? 'bg-[#c98f22] border-[#fff7d1] text-white'
                      : 'bg-[#f6ead0]/95 border-[#8f6728] text-[#2c2015] group-hover:bg-[#fff5d8]'
                  }`}
                >
                  {collected ? (
                    <Check className="w-4 h-4" strokeWidth={3.2} />
                  ) : (
                    <span>{loc.number}</span>
                  )}
                </span>

                {/* Tiny glowing gold dot on collected pins to signify Relic earned */}
                {collected && (
                  <span
                    className="pointer-events-none absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-[#f8cc28] border border-[#2c2015] shadow-sm"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}

          {/* Secret Voyage to Scotland (Dál Riata) bobbing pixel-art currach once all 12/12 Relics are collected */}
          {scotlandUnlocked && (
            <button
              type="button"
              onClick={() => {
                playTap(progress.soundMuted);
                setShowScotland(true);
              }}
              aria-label="Sail to Scotland — Dál Riata secret adventure"
              title="Sail to Scotland (Dál Riata)"
              style={{ left: '81.8%', top: '16.0%' }}
              className="group absolute -translate-x-1/2 -translate-y-1/2 z-20 cursor-pointer focus:outline-none focus-visible:ring-4 focus-visible:ring-white"
            >
              <span
                className="pointer-events-none absolute left-1/2 -top-3.5 whitespace-nowrap px-1.5 py-0.5 bg-[#000000] border-2 border-[#f8cc28] text-[#f8cc28] text-[8px] sm:text-[9px] font-bold uppercase tracking-[0.04em] animate-hotspot-glow"
                style={{ fontFamily: '"Courier New", Consolas, monospace' }}
              >
                {scotlandCompleted ? 'SCOTLAND ★' : 'SAIL TO SCOTLAND!'}
              </span>
              <span className="block animate-traveler-bob transition-transform group-hover:scale-115 drop-shadow-[0_2px_0_rgba(0,0,0,0.65)]">
                <CurrachMapSprite className="w-10 h-8 sm:w-12 sm:h-9" />
              </span>
            </button>
          )}

          {/* Refined 32x32 Pixel-Art Celtic Explorer Sprite (compact so pins stay uncovered) */}
          <div
            className="pointer-events-none absolute z-20 transition-[left,top] duration-[280ms] ease-out"
            style={{
              left: `${travelerPos.x}%`,
              top: `${travelerPos.y}%`,
              transform: 'translate(-50%, -84%)',
            }}
            aria-hidden="true"
          >
            <div className="absolute left-1/2 bottom-[1px] -translate-x-1/2 w-5 h-2 rounded-full bg-[#1a140c]/45 blur-[0.5px]" />
            <div
              key={isWalking ? `hop-${hopTick}` : 'idle'}
              className={isWalking ? 'animate-traveler-hop' : 'animate-traveler-bob'}
            >
              <OverworldGirlSprite
                className="w-9 h-9 sm:w-10 sm:h-10 drop-shadow-[0_2px_2px_rgba(0,0,0,0.45)]"
                facingLeft={facingLeft}
                isHopping={isWalking}
                avatar={avatar}
              />
            </div>
          </div>

          {/* Retro NES 12/12 Relics Celebration / Final Arch-Druid Banner on the overworld map */}
          {allRelicsFound && (
            <div
              role="status"
              aria-live="polite"
              className="absolute top-2.5 inset-x-2.5 z-30 flex items-center justify-between gap-2 bg-[#000000]/94 px-3 py-2 animate-pop-in"
              style={{
                border: '2px solid #fcfcfc',
                outline: '2px solid #f8cc28',
                outlineOffset: '-5px',
                boxShadow: '4px 4px 0 rgba(0,0,0,0.85)',
                fontFamily: '"Courier New", Consolas, monospace',
              }}
            >
              <p className="text-[10px] sm:text-[11px] font-bold uppercase leading-snug tracking-[0.04em] text-[#f8cc28]">
                {progress.archDruidDefeated
                  ? 'ALL 12 RELICS FOUND! SAIL TO SCOTLAND TO UNLOCK CELTIC DASH!'
                  : 'ALL 12 RELICS FOUND! FACE THE ARCH-DRUID OF ANCIENT ÉIRE!'}
              </p>
              <button
                type="button"
                onClick={() => {
                  playTap(progress.soundMuted);
                  if (progress.archDruidDefeated) {
                    setShowScotland(true);
                  } else {
                    setShowArchDruid(true);
                  }
                }}
                className="shrink-0 px-2.5 py-1 bg-[#007c2c] hover:bg-[#009c38] border-2 border-[#fcfcfc] text-[#fcfcfc] text-[10px] font-bold uppercase cursor-pointer"
              >
                {progress.archDruidDefeated ? 'SAIL ▶' : 'BOSS ▶'}
              </button>
            </div>
          )}

          {/* Friendly non-blocking toast notification inside bottom edge of map frame */}
          {toastText && (
            <div
              role="status"
              aria-live="polite"
              className="pointer-events-none absolute left-1/2 bottom-3 -translate-x-1/2 z-30 max-w-[90%] px-4 py-2 rounded-xl bg-[#2c2015]/92 border-2 border-[#f4c64f] text-[#fff8e6] text-xs sm:text-sm font-bold text-center shadow-lg animate-pop-in"
            >
              {toastText}
            </div>
          )}
        </div>
      </div>

      {/* ================================================================= */}
      {/* RIGHT / BOTTOM ZONE: ONE UNIFIED 12-LOCATION WARM PARCHMENT LIST  */}
      {/* ================================================================= */}
      <aside className="w-full lg:w-[348px] xl:w-[372px] lg:h-[calc(100vh-28px)] max-h-[184px] lg:max-h-[calc(100vh-28px)] shrink-0 rounded-2xl bg-[#f5ebd5] border-3 border-[#967032] shadow-[0_14px_34px_rgba(6,18,22,0.48)] p-2.5 lg:p-4 flex flex-col gap-2 lg:gap-3 overflow-hidden">
        {/* Top Header + Single Clean "X / 12 Relics" Counter */}
        <div className="shrink-0 flex items-center justify-between gap-2 lg:flex-col lg:items-start lg:gap-1 border-b border-[#d5c095] pb-1.5 lg:pb-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <Compass className="w-5 h-5 text-[#2d6a3e] shrink-0" />
            <h1 className="font-display text-lg sm:text-xl lg:text-2xl font-bold text-[#2c2015] leading-tight truncate">
              The Celtic Journey
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end lg:justify-start">
            <div
              onClick={handleRelicCounterTap}
              className="flex items-center gap-1.5 text-sm font-bold text-[#5c431b] tabular-nums select-none"
            >
              <Shield className="w-4 h-4 text-[#b57c24]" strokeWidth={2.6} />
              <span>
                {earnedRelics.length} / {TOTAL_RPG_RELICS} Relics
              </span>
            </div>

            {scotlandCompleted && (
              <>
                <span aria-hidden="true" className="text-[#b89b6a] hidden sm:inline">
                  ·
                </span>
                <div
                  className="hidden sm:flex items-center gap-1.5 text-xs font-bold text-[#0d4a7a]"
                  title="Special Bonus Badge: Voyager of Dál Riata"
                >
                  <VoyagerBadgeIcon className="w-4 h-4 shrink-0" />
                  <span>Voyager of Dál Riata</span>
                </div>
              </>
            )}

            {/* Mobile / compact utility buttons (Edit Look + Auto-Read + Sound + Reset + Teachers) */}
            <button
              type="button"
              onClick={() => {
                playTap(progress.soundMuted);
                setIsEditingAvatar(true);
                setShowCreator(true);
              }}
              aria-label="Edit adventurer look"
              title={`Edit Look (${getAdventurerDisplayName(avatar)})`}
              className="lg:hidden btn-chunky h-9 px-2 rounded-lg bg-[#fff8e8] border-2 border-[#c2ab7f] flex items-center justify-center gap-1 text-[10px] font-bold text-[#2c2015] cursor-pointer"
            >
              <UserRoundPen className="w-3.5 h-3.5 text-[#7a4b14]" />
              <span>Look</span>
            </button>
            <div className="lg:hidden">
              <AutoReadToggleButton
                autoRead={progress.autoRead}
                onToggle={toggleAutoRead}
                variant="parchment"
                compact
              />
            </div>
            <button
              type="button"
              onClick={toggleSound}
              aria-label={progress.soundMuted ? 'Turn sound on' : 'Turn sound off'}
              className="lg:hidden btn-chunky w-9 h-9 rounded-lg bg-[#fff8e8] border-2 border-[#c2ab7f] flex items-center justify-center cursor-pointer"
            >
              {progress.soundMuted ? (
                <VolumeX className="w-4 h-4 text-[#9c3b2c]" />
              ) : (
                <Volume2 className="w-4 h-4 text-[#2d6a3e]" />
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                playTap(progress.soundMuted);
                setShowResetConfirm(true);
              }}
              aria-label="Reset progress"
              className="lg:hidden btn-chunky h-9 px-2 rounded-lg bg-[#fff8e8] border-2 border-[#c2ab7f] flex items-center justify-center text-[10px] font-bold uppercase text-[#8f291d] cursor-pointer"
              style={{ fontFamily: '"Courier New", Consolas, monospace' }}
            >
              RESET
            </button>
            <button
              type="button"
              onClick={() => {
                playTap(progress.soundMuted);
                setShowTeacher(true);
              }}
              aria-label="Teachers and offline notes"
              className="lg:hidden btn-chunky w-9 h-9 rounded-lg bg-[#fff8e8] border-2 border-[#c2ab7f] flex items-center justify-center text-[#1f4f5e] cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
            </button>
          </div>

          {/* Compact Overworld Difficulty Switcher (adjust mid-game without losing relics!) */}
          <div
            className="hidden lg:grid grid-cols-3 gap-1 w-full pt-1.5"
            role="radiogroup"
            aria-label="Difficulty level"
          >
            {DIFFICULTY_ORDER.map((level) => {
              const cfg = DIFFICULTY_CONFIGS[level];
              const active = progress.difficulty === level;
              const activeStyle =
                level === 'easy'
                  ? 'bg-[#215931] border-[#13381d] text-[#fff8dc]'
                  : level === 'medium'
                  ? 'bg-[#b57c24] border-[#6e470c] text-[#ffffff]'
                  : 'bg-[#8f291d] border-[#54140d] text-[#ffffff]';
              return (
                <button
                  key={level}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  title={cfg.summary}
                  onClick={() => handleChangeDifficulty(level)}
                  className={`min-h-[30px] px-1.5 py-0.5 rounded-lg border-2 text-[11px] font-bold cursor-pointer transition-colors ${
                    active
                      ? activeStyle
                      : 'bg-[#fff8e8] hover:bg-[#fff0cc] border-[#c9b286] text-[#4a371d]'
                  }`}
                >
                  {cfg.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* ONE Unified Scrollable List of All 12 Celtic Locations (Warm Parchment / Gold Theme) */}
        <div
          className="flex-1 min-h-0 flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-x-hidden lg:overflow-y-auto safe-scroll pb-0.5 lg:pr-1"
          aria-label="All 12 Ancient Celtic locations"
        >
          {UNIFIED_LOCATIONS.map((loc) => {
            const collected = earnedRelics.includes(loc.relicId);
            const isSelected = loc.id === progress.selectedLocationId;

            return (
              <button
                key={loc.id}
                type="button"
                onClick={() => handleSidebarLocationClick(loc)}
                aria-current={isSelected ? 'location' : undefined}
                className={`btn-chunky shrink-0 lg:shrink lg:w-full flex items-center gap-2.5 min-h-[44px] lg:min-h-[48px] px-2.5 lg:px-3 py-1.5 rounded-xl border-2 text-left transition-colors cursor-pointer ${
                  isSelected
                    ? collected
                      ? 'bg-[#cde6cd] border-[#2d6a3e] ring-2 ring-[#f4c64f] text-[#173d22] shadow-[0_3px_0_#1e4d2c]'
                      : 'bg-[#fff0b8] border-[#c98f22] text-[#2c2015] shadow-[0_3px_0_#9b6b12]'
                    : collected
                    ? 'bg-[#e3f0e0] border-[#669b6c] text-[#1b4627] hover:bg-[#d7ead3]'
                    : 'bg-[#fff9ea] border-[#c9b286] text-[#2c2015] hover:bg-[#fff3d6]'
                }`}
              >
                {/* Number / Checkmark Medallion */}
                <span
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold tabular-nums shrink-0 ${
                    collected
                      ? 'bg-[#2d6a3e] text-[#fff8dc] ring-2 ring-[#f4c64f]/80'
                      : isSelected
                      ? 'bg-[#c98f22] text-white'
                      : 'bg-[#d9c49a] text-[#3d2f1c]'
                  }`}
                >
                  {collected ? <Check className="w-4 h-4" strokeWidth={3.2} /> : loc.number}
                </span>

                {/* Location Name + Relic Subtitle */}
                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm font-bold leading-tight truncate">
                    {loc.title}
                  </p>
                  <p
                    className={`hidden lg:block text-[11px] font-semibold truncate mt-0.5 ${
                      collected ? 'text-[#215931]' : 'text-[#73592f]'
                    }`}
                  >
                    {collected ? `Relic: ${loc.relicName}` : loc.eraLabel}
                  </p>
                </div>

                {/* Right Status Emblem: Glowing Relic Icon when collected, Boss sword or open marker when not */}
                {collected ? (
                  <span
                    className="w-7 h-7 rounded-lg bg-[#1d2a1f] border border-[#f4c64f] shadow-[0_0_8px_rgba(244,198,79,0.55)] flex items-center justify-center shrink-0"
                    title={`${loc.relicName} collected`}
                  >
                    <RelicPixelIcon locationId={loc.id} className="w-5 h-5" />
                  </span>
                ) : loc.hasBoss ? (
                  <Swords
                    className="w-4 h-4 text-[#9c3b2c] shrink-0"
                    strokeWidth={2.4}
                    aria-label="Boss quest"
                  />
                ) : (
                  <span
                    className="w-2.5 h-2.5 rounded-full border-2 border-[#b59457] bg-[#f5ebd5] shrink-0"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Pinned Bottom Action Area: Dynamic "▶ Visit [Location Name]" Button */}
        <div className="shrink-0 flex flex-col gap-2 pt-1.5 border-t border-[#d5c095]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                playTap(progress.soundMuted);
                setActiveLookoutId(selectedLocation.id);
              }}
              className="btn-chunky flex-1 min-h-[46px] lg:min-h-[52px] px-4 py-2 rounded-xl bg-[#2d6a3e] hover:bg-[#245832] border-2 border-[#163d21] text-white shadow-[0_4px_0_#14351c] text-sm sm:text-base font-bold flex items-center justify-center gap-2 cursor-pointer truncate"
            >
              <span className="truncate">▶ Visit {selectedLocation.shortTitle}</span>
            </button>

            {allRelicsFound && (
              <button
                type="button"
                onClick={() => {
                  playTap(progress.soundMuted);
                  if (!progress.archDruidDefeated) {
                    setShowArchDruid(true);
                  } else if (scotlandCompleted) {
                    setShowCelticDash(true);
                  } else {
                    setShowScotland(true);
                  }
                }}
                title={
                  !progress.archDruidDefeated
                    ? 'Challenge The Arch-Druid of Ancient Éire'
                    : scotlandCompleted
                    ? 'Play Celtic Dash Grand Finale'
                    : 'Sail to Scotland (Dál Riata)'
                }
                className="btn-chunky shrink-0 min-h-[46px] lg:min-h-[52px] px-3.5 rounded-xl bg-[#d4961a] hover:bg-[#c28714] border-2 border-[#734a08] text-[#1f1609] shadow-[0_4px_0_#734a08] text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {!progress.archDruidDefeated ? (
                  <>
                    <Swords className="w-4 h-4 shrink-0" />
                    <span className="hidden sm:inline">Boss</span>
                  </>
                ) : scotlandCompleted ? (
                  <>
                    <Gamepad2 className="w-4 h-4 shrink-0" />
                    <span className="hidden sm:inline">Dash</span>
                  </>
                ) : (
                  <>
                    <Ship className="w-4 h-4 shrink-0" />
                    <span className="hidden sm:inline">Sail</span>
                  </>
                )}
              </button>
            )}
          </div>

          {/* Compact Mobile Difficulty Switcher (only shown on smaller screens) */}
          <div
            className="flex lg:hidden items-center justify-between gap-1.5"
            role="radiogroup"
            aria-label="Difficulty level"
          >
            {DIFFICULTY_ORDER.map((level) => {
              const cfg = DIFFICULTY_CONFIGS[level];
              const active = progress.difficulty === level;
              const activeStyle =
                level === 'easy'
                  ? 'bg-[#215931] border-[#13381d] text-[#fff8dc]'
                  : level === 'medium'
                  ? 'bg-[#b57c24] border-[#6e470c] text-[#ffffff]'
                  : 'bg-[#8f291d] border-[#54140d] text-[#ffffff]';
              return (
                <button
                  key={level}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  title={cfg.summary}
                  onClick={() => handleChangeDifficulty(level)}
                  className={`flex-1 min-h-[28px] px-2 py-0.5 rounded-lg border-2 text-[10px] font-bold cursor-pointer transition-colors ${
                    active
                      ? activeStyle
                      : 'bg-[#fff8e8] border-[#c9b286] text-[#4a371d]'
                  }`}
                >
                  {cfg.label}
                </button>
              );
            })}
          </div>

          {/* Desktop Bottom Utility Row: Edit Look · Auto-Read · Sound · Info · RESET + subtle Now Playing line */}
          <div className="hidden lg:flex flex-col gap-1.5 pt-1 border-t border-[#dfd0ad]">
            <div className="flex items-center justify-between gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  playTap(progress.soundMuted);
                  setIsEditingAvatar(true);
                  setShowCreator(true);
                }}
                title={`Customize ${getAdventurerDisplayName(avatar)} without losing relics`}
                className="btn-chunky flex items-center gap-1 min-h-[36px] px-2.5 rounded-xl bg-[#fff8e8] hover:bg-[#fff0cc] border-2 border-[#b58a3c] text-xs font-bold text-[#2c2015] cursor-pointer"
              >
                <UserRoundPen className="w-3.5 h-3.5 text-[#7a4b14]" />
                <span>Edit Look</span>
              </button>

              <AutoReadToggleButton
                autoRead={progress.autoRead}
                onToggle={toggleAutoRead}
                variant="parchment"
                compact
              />

              <button
                type="button"
                onClick={toggleSound}
                className="btn-chunky flex items-center gap-1 min-h-[36px] px-2.5 rounded-xl bg-[#fff8e8] border-2 border-[#c2ab7f] text-xs font-bold text-[#2c2015] cursor-pointer"
              >
                {progress.soundMuted ? (
                  <>
                    <VolumeX className="w-4 h-4 text-[#9c3b2c]" />
                    <span>Muted</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-4 h-4 text-[#2d6a3e]" />
                    <span>Sound</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  playTap(progress.soundMuted);
                  setShowTeacher(true);
                }}
                className="btn-chunky flex items-center gap-1 min-h-[36px] px-2.5 rounded-xl bg-[#fff8e8] border-2 border-[#c2ab7f] text-xs font-bold text-[#2c2015] cursor-pointer"
              >
                <BookOpen className="w-4 h-4 text-[#1f4f5e]" />
                <span>Info</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  playTap(progress.soundMuted);
                  setShowResetConfirm(true);
                }}
                aria-label="Reset progress"
                title="Reset progress"
                className="btn-chunky flex items-center justify-center gap-1 min-h-[36px] px-2 rounded-xl bg-[#fff8e8] border-2 border-[#c2ab7f] text-[10px] font-bold uppercase text-[#8f291d] cursor-pointer"
                style={{ fontFamily: '"Courier New", Consolas, monospace' }}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>RESET</span>
              </button>
            </div>
            <p
              className="text-[11px] font-bold text-[#5c431b] truncate px-0.5"
              title={`Now Playing: ${nowPlayingLabel}`}
            >
              ♪ Now Playing: {progress.soundMuted ? `${nowPlayingLabel} (Muted)` : nowPlayingLabel}
            </p>
          </div>
        </div>
      </aside>

      {/* ================================================================= */}
      {/* UNIFIED 2-STEP LOCATION FLOW: SCENIC LOOKOUT -> PIXEL-ART RPG     */}
      {/* ================================================================= */}
      {activeLookoutLocation && (
        <ScenicLookoutModal
          location={activeLookoutLocation}
          relicCollected={earnedRelics.includes(activeLookoutLocation.relicId)}
          muted={progress.soundMuted}
          autoRead={progress.autoRead}
          onEnterQuest={() => {
            stopSpeech();
            const targetId = activeLookoutLocation.id;
            setActiveLookoutId(null);
            setActiveRpgLocation(targetId);
          }}
          onClose={() => {
            stopSpeech();
            setActiveLookoutId(null);
          }}
        />
      )}

      {activeRpgLocation === 'roundhouse' && (
        <Roundhouse3DModal
          difficulty={progress.difficulty}
          muted={progress.soundMuted}
          autoRead={progress.autoRead}
          onToggleMute={toggleSound}
          onToggleAutoRead={toggleAutoRead}
          onEarnRelic={handleEarnRelic}
          onSelectNextLocation={(nextId) => {
            stopSpeech();
            const nextLoc = getUnifiedLocation(nextId);
            setActiveRpgLocation(null);
            setProgress((p) => ({ ...p, selectedLocationId: nextLoc.id }));
            setTravelerPos(nextLoc.standAt);
            setActiveLookoutId(nextLoc.id);
          }}
          onClose={() => {
            stopSpeech();
            setActiveRpgLocation(null);
          }}
        />
      )}

      {activeRpgLocation === 'newgrange' && (
        <Newgrange3DModal
          difficulty={progress.difficulty}
          muted={progress.soundMuted}
          autoRead={progress.autoRead}
          onToggleMute={toggleSound}
          onToggleAutoRead={toggleAutoRead}
          onEarnRelic={handleEarnRelic}
          onSelectNextLocation={(nextId) => {
            stopSpeech();
            const nextLoc = getUnifiedLocation(nextId);
            setActiveRpgLocation(null);
            setProgress((p) => ({ ...p, selectedLocationId: nextLoc.id }));
            setTravelerPos(nextLoc.standAt);
            setActiveLookoutId(nextLoc.id);
          }}
          onClose={() => {
            stopSpeech();
            setActiveRpgLocation(null);
          }}
        />
      )}

      {activeRpgLocation === 'rathcroghan' && (
        <Rathcroghan3DModal
          difficulty={progress.difficulty}
          muted={progress.soundMuted}
          autoRead={progress.autoRead}
          onToggleMute={toggleSound}
          onToggleAutoRead={toggleAutoRead}
          onEarnRelic={handleEarnRelic}
          onSelectNextLocation={(nextId) => {
            stopSpeech();
            const nextLoc = getUnifiedLocation(nextId);
            setActiveRpgLocation(null);
            setProgress((p) => ({ ...p, selectedLocationId: nextLoc.id }));
            setTravelerPos(nextLoc.standAt);
            setActiveLookoutId(nextLoc.id);
          }}
          onClose={() => {
            stopSpeech();
            setActiveRpgLocation(null);
          }}
        />
      )}

      {activeRpgLocation === 'grianan' && (
        <Grianan3DModal
          difficulty={progress.difficulty}
          muted={progress.soundMuted}
          autoRead={progress.autoRead}
          onToggleMute={toggleSound}
          onToggleAutoRead={toggleAutoRead}
          onEarnRelic={handleEarnRelic}
          onSelectNextLocation={(nextId) => {
            stopSpeech();
            const nextLoc = getUnifiedLocation(nextId);
            setActiveRpgLocation(null);
            setProgress((p) => ({ ...p, selectedLocationId: nextLoc.id }));
            setTravelerPos(nextLoc.standAt);
            setActiveLookoutId(nextLoc.id);
          }}
          onClose={() => {
            stopSpeech();
            setActiveRpgLocation(null);
          }}
        />
      )}

      {activeRpgLocation &&
        activeRpgLocation !== 'newgrange' &&
        activeRpgLocation !== 'roundhouse' &&
        activeRpgLocation !== 'rathcroghan' &&
        activeRpgLocation !== 'grianan' && (
        <RpgLocationModal
          initialLocationId={activeRpgLocation}
          difficulty={progress.difficulty}
          muted={progress.soundMuted}
          autoRead={progress.autoRead}
          onToggleMute={toggleSound}
          onToggleAutoRead={toggleAutoRead}
          onEarnRelic={handleEarnRelic}
          onSelectNextLocation={(nextId) => {
            stopSpeech();
            const nextLoc = getUnifiedLocation(nextId);
            setActiveRpgLocation(null);
            setProgress((p) => ({ ...p, selectedLocationId: nextLoc.id }));
            setTravelerPos(nextLoc.standAt);
            setActiveLookoutId(nextLoc.id);
          }}
          onClose={() => {
            stopSpeech();
            setActiveRpgLocation(null);
          }}
        />
      )}

      {showCelticDash && (
        <CelticDashModal
          avatar={avatar}
          muted={progress.soundMuted}
          earnedRelicsCount={earnedRelics.length}
          voyagerBadgeEarned={scotlandCompleted}
          onToggleMute={toggleSound}
          onClose={() => setShowCelticDash(false)}
        />
      )}

      {showTeacher && (
        <TeacherOfflineModal
          completedCount={earnedRelics.length}
          muted={progress.soundMuted}
          onClose={() => setShowTeacher(false)}
          onResetProgress={handleResetProgress}
        />
      )}

      {/* Screen 1: Welcome Screen (clean & uncluttered) */}
      {showTitle && (
        <NesTitleScreen
          hasSavedProgress={hasSavedProgress}
          relicsCount={earnedRelics.length}
          scotlandCompleted={scotlandCompleted}
          autoRead={progress.autoRead}
          onToggleAutoRead={toggleAutoRead}
          onStartOrContinue={() => {
            playTap(progress.soundMuted);
            setShowTitle(false);
            setShowSetup(true);
          }}
          onRequestReset={() => {
            playTap(progress.soundMuted);
            setShowResetConfirm(true);
          }}
        />
      )}

      {/* Screen 2: Adventurer Setup (Required Pupil Name, Teacher, Difficulty, Auto-Read) */}
      {showSetup && (
        <AdventurerSetupModal
          avatar={avatar}
          onChangeAvatar={handleUpdateAvatar}
          difficulty={progress.difficulty}
          onChangeDifficulty={handleChangeDifficulty}
          autoRead={progress.autoRead}
          onToggleAutoRead={toggleAutoRead}
          muted={progress.soundMuted}
          onBack={() => {
            setShowSetup(false);
            setShowTitle(true);
          }}
          onNext={() => {
            setShowSetup(false);
            setIsEditingAvatar(false);
            setShowCreator(true);
          }}
        />
      )}

      {/* Screen 3: Choose Your Look (Dedicated Zero-Scroll Avatar Customizer) */}
      {showCreator && (
        <CharacterCreatorModal
          avatar={avatar}
          onChangeAvatar={handleUpdateAvatar}
          muted={progress.soundMuted}
          isEditingMidGame={isEditingAvatar}
          onBack={() => {
            setShowCreator(false);
            if (!isEditingAvatar) {
              setShowSetup(true);
            }
          }}
          onConfirm={() => {
            setShowCreator(false);
            if (isEditingAvatar) {
              showToast(`Look updated for ${getAdventurerDisplayName(avatar)}!`);
            } else {
              showToast(`Welcome, ${getAdventurerDisplayName(avatar)}! Choose a site to begin.`);
            }
          }}
        />
      )}

      {/* Retro NES Reset Confirmation Dialog */}
      {showResetConfirm && (
        <NesResetConfirmModal
          onCancel={() => {
            playTap(progress.soundMuted);
            setShowResetConfirm(false);
          }}
          onConfirm={() => {
            playTap(progress.soundMuted);
            handleResetProgress();
          }}
        />
      )}

      {showScotland && (
        <ScotlandVoyageModal
          avatar={avatar}
          muted={progress.soundMuted}
          autoRead={progress.autoRead}
          alreadyEarned={scotlandCompleted}
          onToggleMute={toggleSound}
          onToggleAutoRead={toggleAutoRead}
          onEarnVoyagerBadge={() => {
            setProgress((p) => ({ ...p, scotlandCompleted: true }));
            showToast('Voyager of Dál Riata bonus badge earned!');
          }}
          onLaunchCelticDash={() => {
            stopSpeech();
            setShowScotland(false);
            setShowCelticDash(true);
          }}
          onClose={() => {
            stopSpeech();
            setShowScotland(false);
          }}
        />
      )}

      {showArchDruid && (
        <ArchDruidBossModal
          avatar={avatar}
          difficulty={progress.difficulty}
          muted={progress.soundMuted}
          autoRead={progress.autoRead}
          onToggleMute={toggleSound}
          onToggleAutoRead={toggleAutoRead}
          onVictory={() => {
            stopSpeech();
            setProgress((p) => ({ ...p, archDruidDefeated: true }));
            setShowArchDruid(false);
            setShowGrandCongrats(true);
          }}
          onClose={() => {
            stopSpeech();
            setShowArchDruid(false);
          }}
        />
      )}

      {showGrandCongrats && (
        <GrandCongratsModal
          avatar={avatar}
          difficulty={progress.difficulty}
          muted={progress.soundMuted}
          onToggleMute={toggleSound}
          onSetSailScotland={() => {
            setShowGrandCongrats(false);
            setShowScotland(true);
          }}
          onReturnToMap={() => setShowGrandCongrats(false)}
        />
      )}

      {/* Secret Teacher Test Finale Menu (opened by tapping "X / 12 Relics" 5 times quickly) */}
      {showTestFinaleMenu && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#040814]/85 p-4"
          style={{ fontFamily: '"Courier New", Consolas, "Lucida Console", monospace' }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="test-finale-menu-title"
          onClick={() => setShowTestFinaleMenu(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[380px] bg-[#070f24] text-[#fcfcfc] px-5 py-5 text-center"
            style={{
              border: '3px solid #fcfcfc',
              outline: '2px solid #f8cc28',
              outlineOffset: '-7px',
              boxShadow: '8px 8px 0 #000000',
            }}
          >
            <p
              id="test-finale-menu-title"
              className="text-sm font-bold uppercase tracking-[0.08em] text-[#f8cc28]"
            >
              TEACHER TEST FINALE MENU
            </p>
            <p className="mt-1.5 text-[11px] font-bold uppercase leading-relaxed text-[#b8dcff]">
              JUMP STRAIGHT TO THE BONUS ADVENTURE OR GRAND FINALE:
            </p>

            <div className="mt-4 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  playTap(progress.soundMuted);
                  setShowTestFinaleMenu(false);
                  setShowArchDruid(true);
                }}
                className="min-h-[44px] w-full px-4 bg-[#4a185e] hover:bg-[#652280] border-2 border-[#f8cc28] text-[#ffe875] text-xs font-bold uppercase tracking-[0.06em] cursor-pointer"
              >
                ⚡ FINAL BOSS: THE ARCH-DRUID
              </button>
              <button
                type="button"
                onClick={() => {
                  playTap(progress.soundMuted);
                  setShowTestFinaleMenu(false);
                  setShowGrandCongrats(true);
                }}
                className="min-h-[44px] w-full px-4 bg-[#8a5d0c] hover:bg-[#a87210] border-2 border-[#f8cc28] text-[#fcfcfc] text-xs font-bold uppercase tracking-[0.06em] cursor-pointer"
              >
                ★ 12/12 CONGRATULATIONS SCREEN
              </button>
              <button
                type="button"
                onClick={() => {
                  playTap(progress.soundMuted);
                  setShowTestFinaleMenu(false);
                  setShowScotland(true);
                }}
                className="min-h-[44px] w-full px-4 bg-[#0d4a7a] hover:bg-[#1465a6] border-2 border-[#fcfcfc] text-[#fcfcfc] text-xs font-bold uppercase tracking-[0.06em] cursor-pointer"
              >
                ▶ VOYAGE TO SCOTLAND (DÁL RIATA)
              </button>
              <button
                type="button"
                onClick={() => {
                  playTap(progress.soundMuted);
                  setShowTestFinaleMenu(false);
                  setShowCelticDash(true);
                }}
                className="min-h-[44px] w-full px-4 bg-[#007c2c] hover:bg-[#009c38] border-2 border-[#fcfcfc] text-[#fcfcfc] text-xs font-bold uppercase tracking-[0.06em] cursor-pointer"
              >
                ▶ CELTIC DASH GRAND FINALE
              </button>
              <button
                type="button"
                onClick={() => {
                  playTap(progress.soundMuted);
                  setShowTestFinaleMenu(false);
                }}
                className="min-h-[40px] w-full px-4 bg-[#1b2438] hover:bg-[#2a3854] border-2 border-[#fcfcfc] text-[#fcfcfc] text-xs font-bold uppercase tracking-[0.06em] cursor-pointer"
              >
                CLOSE
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Discreet bottom-right teacher button for Scotland voyage */}
      <div className="fixed bottom-1.5 right-2 z-20 flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => {
            playTap(progress.soundMuted);
            setShowScotland(true);
          }}
          title="Teacher testing: launch Voyage to Scotland (Dál Riata)"
          className="px-2 py-0.5 rounded-md bg-[#122b33]/55 hover:bg-[#122b33]/85 text-[#d7e5e8]/75 hover:text-white text-[10px] font-semibold tracking-wide transition-colors cursor-pointer"
        >
          Test Scotland
        </button>
      </div>
    </main>
  );
}
