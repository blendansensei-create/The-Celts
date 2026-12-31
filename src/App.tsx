import React, { useEffect, useRef, useState } from 'react';
import {
  Volume2,
  VolumeX,
  Lock,
  Check,
  RotateCcw,
  BookOpen,
  Compass,
  Play,
  Award,
  Gamepad2,
  Shield,
  Swords,
} from 'lucide-react';
import { MAP_IMAGE_SRC, STOPS, getStopById } from './data/stopsData';
import { BONUS_SITES, BonusId, getBonusById } from './data/bonusData';
import { MapPoint, SavedProgress, StopId } from './types/game';
import {
  ActivePointerArrow,
  CelticStar,
  StopBadgeIcon,
} from './components/StopIllustrations';
import { CelticGirlPixelSprite } from './components/celticGirlSprite';
import { NesTitleScreen } from './components/NesTitleScreen';
import { NesResetConfirmModal } from './components/NesResetConfirmModal';
import { StopModal } from './components/StopModal';
import { BonusModal } from './components/BonusModal';
import { VictoryModal } from './components/VictoryModal';
import { CelticDashModal } from './components/CelticDashModal';
import { ScotlandVoyageModal } from './components/ScotlandVoyageModal';
import { RpgLocationModal } from './components/RpgLocationModal';
import { RPG_LOCATIONS, RpgLocationId, TOTAL_RPG_RELICS } from './components/rpg/rpgData';
import { CurrachMapSprite, VoyagerBadgeIcon } from './components/ScotlandPixelArt';
import { TeacherOfflineModal } from './components/TeacherOfflineModal';
import {
  playHop,
  playLocked,
  playTap,
  playUnlock,
  playVictory,
} from './utils/audio';

const STORAGE_KEY = 'ancient_eire_p4_progress_v1';

const STOP_TO_RPG: Record<StopId, { id: RpgLocationId; label: string }> = {
  1: { id: 'roundhouse', label: '1. HEARTH RPG' },
  2: { id: 'druids_gate', label: '2. OGHAM RPG' },
  3: { id: 'hill_of_tara', label: '3. TARA RPG' },
  4: { id: 'newgrange', label: '4. LIGHT PUZZLE' },
  5: { id: 'causeway', label: '5. BOSS BATTLE' },
};

const BONUS_TO_RPG: Record<BonusId, { id: RpgLocationId; label: string }> = {
  navan_fort: { id: 'navan', label: '6. HOUND BOSS' },
  dun_aonghasa: { id: 'dun', label: '7. CLIFF MAZE' },
  hill_uisneach: { id: 'uisneach', label: '8. FIRE PUZZLE' },
  rathcroghan: { id: 'rathcroghan', label: '9. CAVE BOSS' },
  grianan_aileach: { id: 'grianan', label: '10. FORT BOARS' },
  croagh_patrick: { id: 'croagh', label: '11. PEAK CLIMB' },
  rock_cashel: { id: 'cashel', label: '12. KING BOSS' },
};

const DEFAULT_PROGRESS: SavedProgress = {
  currentStopId: 1,
  completedStops: [],
  travelerStopId: 1,
  soundMuted: false,
  earnedBadges: [],
  earnedRelics: [],
  scotlandCompleted: false,
};

function loadProgress(): SavedProgress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<SavedProgress>;
    const validCompleted = Array.isArray(parsed.completedStops)
      ? (parsed.completedStops.filter((n) => n >= 1 && n <= 5) as StopId[])
      : [];
    const validBadges = Array.isArray(parsed.earnedBadges)
      ? parsed.earnedBadges.filter((id) => typeof id === 'string')
      : [];
    const validRelics = Array.isArray(parsed.earnedRelics)
      ? parsed.earnedRelics.filter((id) => typeof id === 'string')
      : [];
    const cur =
      parsed.currentStopId && parsed.currentStopId >= 1 && parsed.currentStopId <= 5
        ? (parsed.currentStopId as StopId)
        : 1;
    const trav =
      parsed.travelerStopId && parsed.travelerStopId >= 1 && parsed.travelerStopId <= 5
        ? (parsed.travelerStopId as StopId)
        : cur;
    return {
      currentStopId: cur,
      completedStops: validCompleted,
      travelerStopId: trav,
      soundMuted: Boolean(parsed.soundMuted),
      earnedBadges: validBadges,
      earnedRelics: validRelics,
      scotlandCompleted: Boolean(parsed.scotlandCompleted),
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export default function App() {
  const [progress, setProgress] = useState<SavedProgress>(() => loadProgress());
  const [activeModalStopId, setActiveModalStopId] = useState<StopId | null>(null);
  const [activeBonusId, setActiveBonusId] = useState<BonusId | null>(null);
  const [activeRpgLocation, setActiveRpgLocation] = useState<RpgLocationId | null>(null);
  const [showTitle, setShowTitle] = useState(true);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [showVictory, setShowVictory] = useState(false);
  const [showCelticDash, setShowCelticDash] = useState(false);
  const [showScotland, setShowScotland] = useState(false);
  const [showTeacher, setShowTeacher] = useState(false);

  // Super Mario Bros. 3 traveler animation state
  const [travelerPos, setTravelerPos] = useState<MapPoint>(() => {
    const initial = loadProgress();
    return getStopById(initial.travelerStopId).standAt;
  });
  const [isWalking, setIsWalking] = useState(false);
  const [hopTick, setHopTick] = useState(0);
  const [dustPos, setDustPos] = useState<MapPoint | null>(null);
  const [facingLeft, setFacingLeft] = useState(false);
  const walkTimerRef = useRef<number | null>(null);

  // Locked hotspot gentle shake & friendly message
  const [lockedShakeId, setLockedShakeId] = useState<StopId | null>(null);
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

  // Clean up timers on unmount
  useEffect(() => {
    return () => {
      if (walkTimerRef.current) window.clearTimeout(walkTimerRef.current);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = (msg: string) => {
    setToastText(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastText(null), 2600);
  };

  const isStopUnlocked = (id: StopId) => {
    return id <= progress.currentStopId || progress.completedStops.includes(id);
  };

  const walkAlongPath = (waypoints: MapPoint[], destinationStopId: StopId, onArrive?: () => void) => {
    if (waypoints.length <= 1) {
      setTravelerPos(getStopById(destinationStopId).standAt);
      setProgress((p) => ({ ...p, travelerStopId: destinationStopId }));
      onArrive?.();
      return;
    }

    if (walkTimerRef.current) window.clearTimeout(walkTimerRef.current);
    setIsWalking(true);

    let step = 1;
    const stepNext = () => {
      const prev = waypoints[step - 1];
      const next = waypoints[step];
      setFacingLeft(next.x < prev.x - 0.5);
      setDustPos(prev);
      setTravelerPos(next);
      setHopTick((t) => t + 1);
      playHop(progress.soundMuted, step);

      step += 1;
      if (step < waypoints.length) {
        walkTimerRef.current = window.setTimeout(stepNext, 290);
      } else {
        walkTimerRef.current = window.setTimeout(() => {
          setIsWalking(false);
          setDustPos(null);
          setFacingLeft(false);
          setProgress((p) => ({ ...p, travelerStopId: destinationStopId }));
          playUnlock(progress.soundMuted);
          onArrive?.();
        }, 320);
      }
    };

    walkTimerRef.current = window.setTimeout(stepNext, 120);
  };

  const handleStopTap = (stopId: StopId) => {
    if (isWalking) return;
    if (!isStopUnlocked(stopId)) {
      playLocked(progress.soundMuted);
      setLockedShakeId(null);
      requestAnimationFrame(() => {
        setLockedShakeId(stopId);
        setTimeout(() => setLockedShakeId((cur) => (cur === stopId ? null : cur)), 500);
      });
      const needed = getStopById(progress.currentStopId);
      showToast(`Visit ${needed.shortTitle} first to unlock this stop!`);
      return;
    }

    playTap(progress.soundMuted);
    setProgress((p) => ({ ...p, travelerStopId: stopId }));
    setTravelerPos(getStopById(stopId).standAt);
    setActiveModalStopId(stopId);
  };

  const handleFinishStop = (finishedId: StopId) => {
    const alreadyDone = progress.completedStops.includes(finishedId);
    const nextCompleted: StopId[] = alreadyDone
      ? progress.completedStops
      : ([...progress.completedStops, finishedId] as StopId[]);

    setActiveModalStopId(null);

    if (finishedId < 5) {
      const nextStopId = (finishedId + 1) as StopId;
      const shouldUnlockNext = nextStopId > progress.currentStopId;
      setProgress((p) => ({
        ...p,
        completedStops: nextCompleted,
        currentStopId: shouldUnlockNext ? nextStopId : p.currentStopId,
      }));
      const nextStop = getStopById(nextStopId);
      walkAlongPath(nextStop.pathFromPrev, nextStopId, () => {
        showToast(`${nextStop.title} is now unlocked! Tap it to explore.`);
      });
    } else {
      // Completed final stop 5!
      setProgress((p) => ({
        ...p,
        completedStops: nextCompleted,
        currentStopId: 5,
        travelerStopId: 5,
      }));
      playVictory(progress.soundMuted);
      setTimeout(() => setShowVictory(true), 320);
    }
  };

  const handleResetProgress = () => {
    if (walkTimerRef.current) window.clearTimeout(walkTimerRef.current);
    setIsWalking(false);
    setDustPos(null);
    setActiveModalStopId(null);
    setActiveBonusId(null);
    setActiveRpgLocation(null);
    setShowVictory(false);
    setShowCelticDash(false);
    setShowScotland(false);
    setShowResetConfirm(false);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors in locked-down browsers
    }
    const reset: SavedProgress = {
      currentStopId: 1,
      completedStops: [],
      travelerStopId: 1,
      soundMuted: progress.soundMuted,
      earnedBadges: [],
      earnedRelics: [],
      scotlandCompleted: false,
    };
    setProgress(reset);
    setTravelerPos(getStopById(1).standAt);
    showToast('Ready for a fresh Celtic adventure!');
  };

  const handleEarnBadge = (bonusId: BonusId) => {
    const existing = progress.earnedBadges ?? [];
    const nextBadges = existing.includes(bonusId) ? existing : [...existing, bonusId];
    setProgress((p) => ({ ...p, earnedBadges: nextBadges }));
    setActiveBonusId(null);
    showToast(`${getBonusById(bonusId).badgeTitle} Explorer Badge earned!`);
  };

  const handleEarnRelic = (relicId: string, relicName: string) => {
    setProgress((p) => {
      const existing = p.earnedRelics ?? [];
      if (existing.includes(relicId)) return p;
      return { ...p, earnedRelics: [...existing, relicId] };
    });
    showToast(`${relicName} RPG Relic unlocked!`);
  };

  const currentFocusStop = getStopById(progress.currentStopId);
  const completedCount = progress.completedStops.length;
  const earnedBadges = progress.earnedBadges ?? [];
  const earnedRelics = progress.earnedRelics ?? [];
  const allRelicsFound = earnedRelics.length >= TOTAL_RPG_RELICS;
  const scotlandUnlocked = progress.completedStops.includes(5) || allRelicsFound;
  const scotlandCompleted = Boolean(progress.scotlandCompleted);
  const allComplete = completedCount === 5;
  const hasSavedProgress =
    completedCount > 0 ||
    earnedBadges.length > 0 ||
    earnedRelics.length > 0 ||
    progress.currentStopId > 1 ||
    scotlandCompleted;
  const activeModalStop = activeModalStopId ? getStopById(activeModalStopId) : null;
  const activeBonusSite = activeBonusId ? getBonusById(activeBonusId) : null;

  return (
    <main className="tabletop-backdrop h-screen w-screen overflow-hidden flex flex-col lg:flex-row items-center justify-center gap-3 lg:gap-5 p-2 sm:p-3 lg:p-4">
      {/* ================================================================= */}
      {/* LEFT / MAIN ZONE: FIXED 3:4 ILLUSTRATED ANCIENT ÉIRE OVERWORLD    */}
      {/* ================================================================= */}
      <div className="relative flex items-center justify-center min-h-0 flex-1 lg:flex-none w-full lg:w-auto h-full max-h-full">
        <div
          className="relative aspect-[3/4] h-full max-h-[calc(100vh-176px)] lg:max-h-[calc(100vh-28px)] max-w-full rounded-xl overflow-hidden shadow-[0_18px_46px_rgba(6,18,22,0.65)] ring-2 ring-[#b59150]/70 bg-[#e6d5b2]"
          aria-label="Interactive map of Ancient Éire"
        >
          {/* Background Illustrated Map (zero new paths or labels drawn on top!) */}
          <img
            src={MAP_IMAGE_SRC}
            alt="Illustrated map of Ancient Éire showing five numbered stops along a dotted stone path"
            draggable={false}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover select-none pointer-events-none block"
          />

          {/* Subtle dust puff under hopping boots */}
          {dustPos && (
            <div
              key={`dust-${hopTick}`}
              className="pointer-events-none absolute w-7 h-4 rounded-full bg-[#fff5d6]/80 animate-dust-puff"
              style={{ left: `${dustPos.x}%`, top: `${dustPos.y + 1.5}%` }}
            />
          )}

          {/* 5 Interactive Glowing Hotspots precisely aligned to the painted landmarks */}
          {STOPS.map((stop) => {
            const completed = progress.completedStops.includes(stop.id);
            const unlocked = isStopUnlocked(stop.id);
            const isNextActive = unlocked && !completed && stop.id === progress.currentStopId;
            const isShaking = lockedShakeId === stop.id;

            return (
              <button
                key={stop.id}
                type="button"
                onClick={() => handleStopTap(stop.id)}
                aria-label={`${stop.title}${
                  completed ? ' (completed, tap to revisit)' : unlocked ? ' (ready to explore)' : ' (locked)'
                }`}
                style={{
                  left: `${stop.hotspot.x}%`,
                  top: `${stop.hotspot.y}%`,
                  width: `${stop.ringWidthPct}%`,
                  height: `${stop.ringHeightPct}%`,
                }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full focus:outline-none focus-visible:ring-4 focus-visible:ring-white transition-transform duration-150 ${
                  isWalking ? 'cursor-wait' : 'cursor-pointer hover:scale-[1.04]'
                } ${isShaking ? 'animate-shake' : ''}`}
              >
                {/* Pulsing golden ripple halo for the next unlocked stop */}
                {isNextActive && (
                  <>
                    <span
                      className="pointer-events-none absolute left-1/2 top-1/2 w-full h-full rounded-full border-[3px] border-[#ffe37d] animate-hotspot-ripple"
                      aria-hidden="true"
                    />
                    <span
                      className="pointer-events-none absolute left-1/2 top-1/2 w-full h-full rounded-full border-[3px] border-[#f4c64f] bg-[#ffe88c]/18 shadow-[0_0_22px_rgba(244,198,79,0.85)] animate-hotspot-glow"
                      aria-hidden="true"
                    />
                    {/* Mario-3 style floating golden arrow pointing down at the active stop */}
                    <span
                      className="pointer-events-none absolute left-1/2 -top-5 sm:-top-6 animate-bounce-pointer drop-shadow-[0_3px_4px_rgba(0,0,0,0.45)]"
                      aria-hidden="true"
                    >
                      <ActivePointerArrow className="w-6 h-5 sm:w-7 sm:h-6" />
                    </span>
                  </>
                )}

                {/* Completed emerald-gold ring & subtle checkmark seal in upper-right corner */}
                {completed && (
                  <>
                    <span
                      className="pointer-events-none absolute inset-0 rounded-full border-[3px] border-[#49c16f]/90 bg-[#3ab562]/12 shadow-[0_0_16px_rgba(73,193,111,0.55)]"
                      aria-hidden="true"
                    />
                    <span
                      className="pointer-events-none absolute -top-1 -right-1 w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-[#2d6a3e] border-2 border-[#f4c64f] flex items-center justify-center text-white shadow-md"
                      aria-hidden="true"
                    >
                      <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={3.2} />
                    </span>
                  </>
                )}

                {/* Locked bronze ring & subtle padlock badge in upper-right corner */}
                {!unlocked && (
                  <>
                    <span
                      className="pointer-events-none absolute inset-0 rounded-full border-2 border-dashed border-[#dfd0b1]/80 bg-[#1e2e30]/20"
                      aria-hidden="true"
                    />
                    <span
                      className="pointer-events-none absolute -top-1 -right-1 w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-[#4a3926]/95 border-2 border-[#c9b081] flex items-center justify-center text-[#f5ebd5] shadow-md"
                      aria-hidden="true"
                    >
                      <Lock className="w-3 h-3 sm:w-3.5 sm:h-3.5" strokeWidth={2.6} />
                    </span>
                  </>
                )}
              </button>
            );
          })}

          {/* 4 Smaller Bronze/Gold Bonus Explorer Side-Quest Pins (main sprite stays on main trail) */}
          {BONUS_SITES.map((site) => {
            const earned = earnedBadges.includes(site.id);
            return (
              <button
                key={site.id}
                type="button"
                onClick={() => {
                  if (isWalking) return;
                  playTap(progress.soundMuted);
                  setActiveBonusId(site.id);
                }}
                aria-label={`Bonus Explorer: ${site.title}${earned ? ' (badge earned)' : ''}`}
                title={`Bonus: ${site.title}`}
                style={{
                  left: `${site.mapPin.x}%`,
                  top: `${site.mapPin.y}%`,
                }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 z-10 w-8 h-8 sm:w-9 sm:h-9 rounded-full border-2 flex items-center justify-center shadow-[0_3px_10px_rgba(20,12,4,0.55)] transition-transform duration-150 focus:outline-none focus-visible:ring-4 focus-visible:ring-white ${
                  isWalking ? 'cursor-wait' : 'cursor-pointer hover:scale-115'
                } ${
                  earned
                    ? 'bg-[#2d6a3e] border-[#f4c64f] text-[#fff6ce]'
                    : 'bg-[#a66c1d] border-[#ffe394] text-[#fff8e0]'
                }`}
              >
                {earned ? (
                  <Check className="w-4 h-4" strokeWidth={3.2} />
                ) : (
                  <Award className="w-4 h-4" strokeWidth={2.5} />
                )}
              </button>
            );
          })}

          {/* Secret Voyage to Scotland (Dál Riata) bobbing pixel-art currach once Stop 5 is completed */}
          {scotlandUnlocked && (
            <button
              type="button"
              onClick={() => {
                if (isWalking) return;
                playTap(progress.soundMuted);
                setShowScotland(true);
              }}
              aria-label="Sail to Scotland — Dál Riata bonus adventure"
              title="Sail to Scotland (Dál Riata)"
              style={{ left: '81.8%', top: '16.0%' }}
              className="group absolute -translate-x-1/2 -translate-y-1/2 z-20 cursor-pointer focus:outline-none focus-visible:ring-4 focus-visible:ring-white"
            >
              {/* Pulsing NES tooltip above the boat */}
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

          {/* Super Mario Bros. 3–Style Hopping Celtic Explorer Sprite */}
          <div
            className="pointer-events-none absolute z-20 transition-[left,top] duration-[280ms] ease-out"
            style={{
              left: `${travelerPos.x}%`,
              top: `${travelerPos.y}%`,
              transform: 'translate(-50%, -86%)',
            }}
            aria-hidden="true"
          >
            {/* Soft ground shadow */}
            <div className="absolute left-1/2 bottom-[2px] -translate-x-1/2 w-7 h-2.5 rounded-full bg-[#1a140c]/45" />
            <div
              key={isWalking ? `hop-${hopTick}` : 'idle'}
              className={isWalking ? 'animate-traveler-hop' : 'animate-traveler-bob'}
            >
              <div
                style={{
                  transform: facingLeft ? 'scaleX(-1)' : 'scaleX(1)',
                  transition: 'transform 120ms ease',
                }}
              >
                <CelticGirlPixelSprite
                  className="w-11 h-[52px] sm:w-[52px] sm:h-[62px] drop-shadow-[0_3px_0_rgba(0,0,0,0.45)]"
                  animateIdle={!isWalking}
                  frame={isWalking ? 'jump' : undefined}
                />
              </div>
            </div>
          </div>

          {/* Retro NES 12/12 Relics Celebration Banner on the overworld map */}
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
                ALL 12 RELICS FOUND! THE SEA VOYAGE TO SCOTLAND IS READY TO UNLOCK!
              </p>
              <button
                type="button"
                onClick={() => {
                  playTap(progress.soundMuted);
                  setShowScotland(true);
                }}
                className="shrink-0 px-2.5 py-1 bg-[#007c2c] hover:bg-[#009c38] border-2 border-[#fcfcfc] text-[#fcfcfc] text-[10px] font-bold uppercase cursor-pointer"
              >
                SAIL ▶
              </button>
            </div>
          )}

          {/* Non-blocking friendly toast notification inside bottom edge of map frame */}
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
      {/* RIGHT / BOTTOM ZONE: SUPER MARIO BROS. 3 STYLE JOURNEY HUD PANEL  */}
      {/* ================================================================= */}
      <aside className="w-full lg:w-[320px] xl:w-[350px] shrink-0 rounded-2xl bg-[#f5ebd5] border-3 border-[#967032] shadow-[0_14px_34px_rgba(6,18,22,0.48)] p-2.5 lg:p-4 flex flex-col gap-2 lg:gap-3">
        {/* Title & Star Counter (Single clean row on mobile/tablet, stacked on desktop) */}
        <div className="flex items-center justify-between gap-2 lg:flex-col lg:items-start lg:gap-1 border-b border-[#d5c095] pb-2 lg:pb-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <Compass className="w-5 h-5 text-[#2d6a3e] shrink-0" />
            <h1 className="font-display text-lg sm:text-xl lg:text-2xl font-bold text-[#2c2015] leading-tight truncate">
              The Celtic Journey
            </h1>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 whitespace-nowrap shrink-0 flex-wrap justify-end lg:justify-start">
            <div className="flex items-center gap-1 text-xs sm:text-sm font-bold text-[#5c431b] tabular-nums">
              <CelticStar filled={completedCount > 0} className="w-4 h-4 sm:w-5 sm:h-5" />
              <span>{completedCount}/5 Stars</span>
            </div>
            <span aria-hidden="true" className="text-[#b89b6a]">·</span>
            <div className="flex items-center gap-1 text-xs sm:text-sm font-bold text-[#875810] tabular-nums">
              <Award className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#b57c24]" strokeWidth={2.5} />
              <span>{earnedBadges.length}/7 Badges</span>
            </div>
            <span aria-hidden="true" className="text-[#b89b6a]">·</span>
            <div className="flex items-center gap-1 text-xs sm:text-sm font-bold text-[#1d4b63] tabular-nums">
              <Shield className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#256484]" strokeWidth={2.5} />
              <span>{earnedRelics.length}/{TOTAL_RPG_RELICS} Relics</span>
            </div>
            {scotlandCompleted && (
              <>
                <span aria-hidden="true" className="text-[#b89b6a] hidden sm:inline">·</span>
                <div
                  className="flex items-center gap-1.5 text-[11px] sm:text-xs font-bold text-[#0d4a7a]"
                  title="Special Bonus Badge: Voyager of Dál Riata"
                >
                  <VoyagerBadgeIcon className="w-4 h-4 shrink-0" />
                  <span>Voyager of Dál Riata</span>
                </div>
              </>
            )}
            <button
              type="button"
              onClick={() =>
                setProgress((p) => {
                  const nextMuted = !p.soundMuted;
                  if (!nextMuted) playTap(false);
                  return { ...p, soundMuted: nextMuted };
                })
              }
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
              title="Reset progress"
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
              aria-label="Teachers and reset"
              className="lg:hidden btn-chunky w-9 h-9 rounded-lg bg-[#fff8e8] border-2 border-[#c2ab7f] flex items-center justify-center text-[#1f4f5e] cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Separate Super Mario Bros. 3–Style 5-Stop Level Strip */}
        <div className="flex lg:flex-col items-center lg:items-stretch justify-between gap-1.5">
          {STOPS.map((stop, idx) => {
            const completed = progress.completedStops.includes(stop.id);
            const unlocked = isStopUnlocked(stop.id);
            const isActive = stop.id === progress.currentStopId && !allComplete;

            return (
              <React.Fragment key={stop.id}>
                <button
                  type="button"
                  onClick={() => handleStopTap(stop.id)}
                  className={`btn-chunky flex-1 lg:flex-none flex items-center justify-center lg:justify-start gap-2.5 min-h-[42px] lg:min-h-[44px] px-2 lg:px-3 rounded-xl border-2 text-left transition-colors cursor-pointer ${
                    completed
                      ? 'bg-[#d8ebd6] border-[#2d6a3e] text-[#1a4726] shadow-[0_3px_0_#1e4d2c]'
                      : isActive
                      ? 'bg-[#fff2be] border-[#c98f22] text-[#2c2015] shadow-[0_3px_0_#9b6b12]'
                      : unlocked
                      ? 'bg-[#fff9ea] border-[#c2ab7f] text-[#2c2015] shadow-[0_3px_0_#a68e62]'
                      : 'bg-[#e6d7b8] border-[#c4b08b] text-[#756245] opacity-80'
                  } ${lockedShakeId === stop.id ? 'animate-shake' : ''}`}
                  aria-label={`${stop.title} ${completed ? 'completed' : unlocked ? 'open' : 'locked'}`}
                >
                  {/* Numbered medallion */}
                  <span
                    className={`w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center text-xs sm:text-sm font-bold tabular-nums shrink-0 ${
                      completed
                        ? 'bg-[#2d6a3e] text-white'
                        : isActive
                        ? 'bg-[#c98f22] text-white'
                        : 'bg-[#cbb68c] text-[#3d2f1c]'
                    }`}
                  >
                    {completed ? <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4" strokeWidth={3} /> : stop.id}
                  </span>
                  <span className="hidden lg:inline text-sm font-bold truncate flex-1">
                    {stop.shortTitle}
                  </span>
                  {!unlocked && (
                    <Lock className="hidden lg:inline w-3.5 h-3.5 text-[#756245] shrink-0" />
                  )}
                  {completed && (
                    <CelticStar filled className="hidden lg:inline w-5 h-5 shrink-0" />
                  )}
                </button>
                {/* Connecting mini stone pip on compact horizontal strip */}
                {idx < STOPS.length - 1 && (
                  <span
                    aria-hidden="true"
                    className={`lg:hidden w-2 h-1 rounded-full shrink-0 ${
                      progress.completedStops.includes(stop.id) ? 'bg-[#2d6a3e]' : 'bg-[#cbb68c]'
                    }`}
                  />
                )}
              </React.Fragment>
            );
          })}
        </div>

        {/* Retro RPG & Boss Combat Quests — All 12 Locations (direct touch-friendly launch) */}
        <div className="pt-1 border-t border-[#d5c095]">
          <div className="flex items-center justify-between gap-2 mb-1">
            <span
              className="flex items-center gap-1.5 text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.06em] text-[#2c2015]"
              style={{ fontFamily: '"Courier New", Consolas, monospace' }}
            >
              <Swords className="w-3.5 h-3.5 text-[#9c3b2c]" />
              <span>RPG Quests · Loc 1–12</span>
            </span>
            <span
              className="text-[10px] font-bold text-[#6e542a] tabular-nums"
              style={{ fontFamily: '"Courier New", Consolas, monospace' }}
            >
              {earnedRelics.length}/{TOTAL_RPG_RELICS} RELICS
            </span>
          </div>
          <div className="grid grid-cols-6 lg:grid-cols-4 gap-1">
            {RPG_LOCATIONS.map((loc) => {
              const relicOwned = earnedRelics.includes(loc.relicId);
              return (
                <button
                  key={loc.id}
                  type="button"
                  onClick={() => {
                    if (isWalking) return;
                    playTap(progress.soundMuted);
                    setActiveRpgLocation(loc.id);
                  }}
                  title={`${loc.title} — ${loc.subtitle} (${loc.relicName})`}
                  className={`min-h-[30px] lg:min-h-[32px] px-1 py-0.5 border-2 flex items-center justify-between gap-0.5 text-left transition-colors cursor-pointer ${
                    relicOwned
                      ? 'bg-[#113122] border-[#4cb852] text-[#b4f2b8] hover:bg-[#17422e]'
                      : 'bg-[#121a28] border-[#c98f22] text-[#ffe899] hover:bg-[#1c283d]'
                  }`}
                  style={{ fontFamily: '"Courier New", Consolas, monospace' }}
                >
                  <span className="text-[9px] lg:text-[10px] font-bold leading-none truncate">
                    {loc.locationNumber}.{loc.compactLabel}
                  </span>
                  <span className="text-[9px] font-bold shrink-0">
                    {relicOwned ? '★' : loc.hasBoss ? '⚔' : ''}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Compact tablet/mobile launch button once Celtic Dash is unlocked */}
        {allComplete && (
          <button
            type="button"
            onClick={() => {
              playTap(progress.soundMuted);
              setShowCelticDash(true);
            }}
            className="lg:hidden btn-chunky w-full min-h-[44px] px-4 py-2 rounded-xl bg-[#d4961a] border-2 border-[#734a08] text-[#1f1609] text-sm font-bold shadow-[0_3px_0_#734a08] flex items-center justify-center gap-2 cursor-pointer"
          >
            <Gamepad2 className="w-4 h-4" />
            <span>Play Celtic Dash!</span>
          </button>
        )}

        {/* Desktop Current Stop Quick-Launch Card */}
        <div className="hidden lg:flex flex-col gap-2.5 pt-1 border-t border-[#d5c095]">
          <div className="flex items-center gap-2.5">
            <StopBadgeIcon stopId={currentFocusStop.id} className="w-11 h-11 shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#6e542a]">
                {allComplete ? 'Journey Complete' : 'Next Stop'}
              </p>
              <p className="font-display text-base font-bold text-[#2c2015] leading-tight truncate">
                {allComplete ? 'All 5 Stars Earned!' : currentFocusStop.title}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              playTap(progress.soundMuted);
              if (allComplete) {
                setShowCelticDash(true);
              } else {
                handleStopTap(currentFocusStop.id);
              }
            }}
            disabled={isWalking}
            className={`btn-chunky w-full min-h-[52px] px-5 py-2.5 rounded-xl border-2 text-base font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-70 ${
              allComplete
                ? 'bg-[#d4961a] border-[#734a08] text-[#1f1609] shadow-[0_4px_0_#734a08]'
                : 'bg-[#2d6a3e] border-[#184023] text-white shadow-[0_4px_0_#14351c]'
            }`}
          >
            {allComplete ? (
              <>
                <Gamepad2 className="w-5 h-5" />
                <span>Play Celtic Dash!</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />
                <span>Open Stop {currentFocusStop.id}</span>
              </>
            )}
          </button>

          {allComplete && (
            <button
              type="button"
              onClick={() => {
                playTap(progress.soundMuted);
                setShowVictory(true);
              }}
              className="btn-chunky w-full min-h-[42px] px-4 py-1.5 rounded-xl bg-[#fff8e8] border-2 border-[#c2ab7f] text-xs font-bold text-[#2c2015] cursor-pointer"
            >
              View Trophy Card
            </button>
          )}
        </div>

        {/* Bottom Utility Row: Sound & Teachers / Reset */}
        <div className="hidden lg:flex items-center justify-between gap-2 pt-1 border-t border-[#d5c095]">
          <button
            type="button"
            onClick={() =>
              setProgress((p) => {
                const nextMuted = !p.soundMuted;
                if (!nextMuted) playTap(false);
                return { ...p, soundMuted: nextMuted };
              })
            }
            className="btn-chunky flex items-center gap-1.5 min-h-[42px] px-3 rounded-xl bg-[#fff8e8] border-2 border-[#c2ab7f] text-xs font-bold text-[#2c2015] cursor-pointer"
          >
            {progress.soundMuted ? (
              <>
                <VolumeX className="w-4 h-4 text-[#9c3b2c]" />
                <span>Sound Off</span>
              </>
            ) : (
              <>
                <Volume2 className="w-4 h-4 text-[#2d6a3e]" />
                <span>Sound On</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              playTap(progress.soundMuted);
              setShowTeacher(true);
            }}
            className="btn-chunky flex items-center gap-1.5 min-h-[42px] px-3 rounded-xl bg-[#fff8e8] border-2 border-[#c2ab7f] text-xs font-bold text-[#2c2015] cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-[#1f4f5e]" />
            <span>Teachers</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playTap(progress.soundMuted);
              setShowResetConfirm(true);
            }}
            aria-label="Reset progress"
            title="Reset progress"
            className="btn-chunky flex items-center justify-center gap-1 min-h-[42px] px-2.5 rounded-xl bg-[#fff8e8] border-2 border-[#c2ab7f] text-[11px] font-bold uppercase text-[#8f291d] cursor-pointer"
            style={{ fontFamily: '"Courier New", Consolas, monospace' }}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>RESET</span>
          </button>
        </div>
      </aside>

      {/* Modals (all strictly max-h-[90vh] with zero off-screen scrolling traps) */}
      {activeModalStop && (
        <StopModal
          stop={activeModalStop}
          isAlreadyCompleted={progress.completedStops.includes(activeModalStop.id)}
          muted={progress.soundMuted}
          onClose={() => setActiveModalStopId(null)}
          onFinishStop={() => handleFinishStop(activeModalStop.id)}
          rpgQuestLabel={STOP_TO_RPG[activeModalStop.id].label}
          onLaunchRpgQuest={() => {
            const target = STOP_TO_RPG[activeModalStop.id].id;
            setActiveModalStopId(null);
            setActiveRpgLocation(target);
          }}
        />
      )}

      {activeBonusSite && (
        <BonusModal
          site={activeBonusSite}
          hasBadge={earnedBadges.includes(activeBonusSite.id)}
          muted={progress.soundMuted}
          onClose={() => setActiveBonusId(null)}
          onEarnBadge={() => handleEarnBadge(activeBonusSite.id)}
          rpgQuestLabel={BONUS_TO_RPG[activeBonusSite.id].label}
          onLaunchRpgQuest={() => {
            const target = BONUS_TO_RPG[activeBonusSite.id].id;
            setActiveBonusId(null);
            setActiveRpgLocation(target);
          }}
        />
      )}

      {activeRpgLocation && (
        <RpgLocationModal
          initialLocationId={activeRpgLocation}
          earnedRelics={earnedRelics}
          muted={progress.soundMuted}
          onToggleMute={() =>
            setProgress((p) => {
              const nextMuted = !p.soundMuted;
              if (!nextMuted) playTap(false);
              return { ...p, soundMuted: nextMuted };
            })
          }
          onEarnRelic={handleEarnRelic}
          onClose={() => setActiveRpgLocation(null)}
        />
      )}

      {showVictory && (
        <VictoryModal
          muted={progress.soundMuted}
          onExploreMap={() => setShowVictory(false)}
          onPlayAgain={handleResetProgress}
          onPlayFinale={() => {
            setShowVictory(false);
            setShowCelticDash(true);
          }}
        />
      )}

      {showCelticDash && (
        <CelticDashModal
          muted={progress.soundMuted}
          explorerBadgesCount={earnedBadges.length}
          earnedRelicsCount={earnedRelics.length}
          voyagerBadgeEarned={scotlandCompleted}
          onToggleMute={() =>
            setProgress((p) => {
              const nextMuted = !p.soundMuted;
              if (!nextMuted) playTap(false);
              return { ...p, soundMuted: nextMuted };
            })
          }
          onClose={() => setShowCelticDash(false)}
        />
      )}

      {showTeacher && (
        <TeacherOfflineModal
          completedCount={completedCount}
          muted={progress.soundMuted}
          onClose={() => setShowTeacher(false)}
          onResetProgress={handleResetProgress}
        />
      )}

      {/* Retro NES Title / Intro Screen (strict 8-bit aesthetic) */}
      {showTitle && (
        <NesTitleScreen
          hasSavedProgress={hasSavedProgress}
          completedCount={completedCount}
          badgesCount={earnedBadges.length}
          onStartOrContinue={() => {
            playTap(progress.soundMuted);
            setShowTitle(false);
          }}
          onRequestReset={() => {
            playTap(progress.soundMuted);
            setShowResetConfirm(true);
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
          muted={progress.soundMuted}
          alreadyEarned={scotlandCompleted}
          onToggleMute={() =>
            setProgress((p) => {
              const nextMuted = !p.soundMuted;
              if (!nextMuted) playTap(false);
              return { ...p, soundMuted: nextMuted };
            })
          }
          onEarnVoyagerBadge={() => {
            setProgress((p) => ({ ...p, scotlandCompleted: true }));
            showToast('Voyager of Dál Riata bonus badge earned!');
          }}
          onLaunchCelticDash={() => {
            setShowScotland(false);
            setShowCelticDash(true);
          }}
          onClose={() => setShowScotland(false)}
        />
      )}

      {/* Discreet corner buttons for teacher testing */}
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
        <button
          type="button"
          onClick={() => {
            playTap(progress.soundMuted);
            setShowCelticDash(true);
          }}
          title="Teacher testing: launch Celtic Dash finale"
          className="px-2 py-0.5 rounded-md bg-[#122b33]/55 hover:bg-[#122b33]/85 text-[#d7e5e8]/75 hover:text-white text-[10px] font-semibold tracking-wide transition-colors cursor-pointer"
        >
          Test Finale
        </button>
      </div>
    </main>
  );
}
