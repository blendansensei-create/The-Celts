import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Swords,
  X,
} from 'lucide-react';
import { UnifiedLocation } from '../data/unifiedLocations';
import { RelicPixelIcon } from './rpg/RelicArtwork';
import { playTap, playUnlock } from '../utils/audio';
import { speakText, stopSpeech } from '../utils/speechAccessibility';
import { ReadAloudButton } from './AutoReadToggleButton';

interface ScenicLookoutModalProps {
  location: UnifiedLocation;
  relicCollected: boolean;
  muted: boolean;
  autoRead?: boolean;
  onEnterQuest: () => void;
  onClose: () => void;
}

/**
 * Bounded Widescreen Scenic Lookout (zero infinite 360° mirroring, zero vertical seam!).
 * Pupils drag smoothly or hold Left / Right to pan naturally from edge to edge across
 * the painted Irish landscape, then press "▶ Enter Quest" to launch that site's RPG room.
 */
export function ScenicLookoutModal({
  location,
  relicCollected,
  muted,
  autoRead = false,
  onEnterQuest,
  onClose,
}: ScenicLookoutModalProps) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [viewportW, setViewportW] = useState(820);
  const [viewportH, setViewportH] = useState(380);
  const [imageFailed, setImageFailed] = useState(false);

  // Normalized bounded horizontal pan in [0, 1] (0 = natural left edge, 0.5 = center, 1 = natural right edge)
  const [panNorm, setPanNorm] = useState(0.5);
  const panRef = useRef(0.5);
  panRef.current = panNorm;

  const holdDirRef = useRef<-1 | 0 | 1>(0);
  const dragRef = useRef<{
    active: boolean;
    pointerId: number | null;
    lastX: number;
    velocity: number;
  }>({
    active: false,
    pointerId: null,
    lastX: 0,
    velocity: 0,
  });

  // Reset center view whenever location changes & handle Auto-Read + clean stopSpeech
  const lookoutSpeechText = `${location.title}. ${location.lookoutBlurb}`;
  useEffect(() => {
    setPanNorm(0.5);
    panRef.current = 0.5;
    setImageFailed(false);
    holdDirRef.current = 0;
    if (autoRead) {
      speakText(lookoutSpeechText);
    }
    return () => {
      stopSpeech();
    };
  }, [autoRead, location.id, lookoutSpeechText]);

  // Track viewport size for natural bounded widescreen width
  useEffect(() => {
    const measure = () => {
      const el = viewportRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        setViewportW(r.width);
        setViewportH(r.height);
      }
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  // Compute natural single-image width so there is generous smooth side-to-side panning with zero mirroring
  const imageWidth = Math.max(viewportH * (16 / 9) * 1.15, viewportW * 1.45);
  const maxTravel = Math.max(1, imageWidth - viewportW);
  const maxTravelRef = useRef(maxTravel);
  maxTravelRef.current = maxTravel;

  // Smooth RAF loop for button hold panning & natural momentum clamping to [0, 1]
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      let next = panRef.current;
      let changed = false;

      if (holdDirRef.current !== 0) {
        next += holdDirRef.current * 0.52 * dt;
        dragRef.current.velocity = 0;
        changed = true;
      } else if (!dragRef.current.active && Math.abs(dragRef.current.velocity) > 0.002) {
        next += dragRef.current.velocity * dt;
        dragRef.current.velocity *= Math.pow(0.05, dt);
        changed = true;
      }

      if (changed) {
        const clamped = Math.max(0, Math.min(1, next));
        if (clamped === 0 || clamped === 1) {
          dragRef.current.velocity = 0;
        }
        if (clamped !== panRef.current) {
          panRef.current = clamped;
          setPanNorm(clamped);
        }
      }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  // Keyboard Left/Right/A/D panning + Enter/Space to enter quest + Escape to close
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        holdDirRef.current = -1;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        holdDirRef.current = 1;
      } else if (e.key === 'Escape') {
        onClose();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (
        e.key === 'ArrowLeft' ||
        e.key === 'a' ||
        e.key === 'A' ||
        e.key === 'ArrowRight' ||
        e.key === 'd' ||
        e.key === 'D'
      ) {
        holdDirRef.current = 0;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [onClose]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      lastX: e.clientX,
      velocity: 0,
    };
    holdDirRef.current = 0;
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const ds = dragRef.current;
    if (!ds.active || e.pointerId !== ds.pointerId) return;
    const dx = e.clientX - ds.lastX;
    ds.lastX = e.clientX;
    // Dragging right pans smoothly toward the left edge (natural touch scroll feel)
    const deltaNorm = -dx / maxTravelRef.current;
    const clamped = Math.max(0, Math.min(1, panRef.current + deltaNorm));
    panRef.current = clamped;
    ds.velocity = deltaNorm * 30;
    setPanNorm(clamped);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const ds = dragRef.current;
    if (e.pointerId !== ds.pointerId) return;
    ds.active = false;
    ds.pointerId = null;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  };

  const bindPanHold = (dir: -1 | 1) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture?.(e.pointerId);
      holdDirRef.current = dir;
    },
    onPointerUp: () => {
      holdDirRef.current = 0;
    },
    onPointerLeave: () => {
      holdDirRef.current = 0;
    },
    onPointerCancel: () => {
      holdDirRef.current = 0;
    },
    onClick: () => playTap(muted),
  });

  const translateX = -panNorm * maxTravel;
  const atLeftEdge = panNorm <= 0.005;
  const atRightEdge = panNorm >= 0.995;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0d1d22]/80 backdrop-blur-[2px] p-2 sm:p-4 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lookout-modal-title"
    >
      <div className="relative w-full max-w-[920px] max-h-[90vh] h-[min(86vh,620px)] flex flex-col rounded-2xl bg-[#f5ebd5] border-3 border-[#967032] shadow-[0_22px_60px_rgba(0,0,0,0.65)] overflow-hidden animate-pop-in">
        {/* Clean Warm Parchment Header */}
        <header className="shrink-0 flex items-center justify-between gap-3 px-4 sm:px-5 py-2.5 bg-[#efe0bf] border-b-2 border-[#d1b98a]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#241b12] border-2 border-[#b88930] flex items-center justify-center shrink-0">
              <RelicPixelIcon locationId={location.id} className="w-8 h-8" />
            </div>
            <div className="min-w-0">
              <h2
                id="lookout-modal-title"
                className="font-display text-lg sm:text-2xl font-bold text-[#2c2015] leading-tight truncate"
              >
                {location.title}
              </h2>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#6e542a] truncate">
                <span>{location.eraLabel}</span>
                <span aria-hidden="true">·</span>
                <span className={relicCollected ? 'text-[#1e5c31] font-bold' : ''}>
                  {relicCollected
                    ? `Relic Collected: ${location.relicName}`
                    : `Relic: ${location.relicName}`}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <ReadAloudButton text={lookoutSpeechText} variant="parchment" />
            {relicCollected && (
              <span className="hidden sm:inline-flex items-center gap-1 text-xs font-bold text-[#1e5c31]">
                <Check className="w-4 h-4" strokeWidth={3} />
                <span>Collected</span>
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                stopSpeech();
                playTap(muted);
                onClose();
              }}
              aria-label="Return to map"
              className="btn-chunky w-10 h-10 rounded-xl bg-[#fff8e8] border-2 border-[#b89b6a] text-[#2c2015] flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" strokeWidth={2.6} />
            </button>
          </div>
        </header>

        {/* Bounded Widescreen Scenic Lookout Viewport (ZERO mirroring, ZERO vertical seam!) */}
        <div className="relative flex-1 min-h-0 flex flex-col p-3 sm:p-4 gap-3 overflow-hidden">
          <div
            ref={viewportRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="relative flex-1 min-h-0 w-full rounded-xl overflow-hidden border-2 border-[#9e7c3f] bg-[#241d15] cursor-grab active:cursor-grabbing select-none shadow-inner"
            style={{ touchAction: 'none' }}
            aria-label={location.sceneImageAlt}
          >
            {imageFailed ? (
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#2d4a34] to-[#1e2d24] text-[#fff6df]">
                <p className="font-display text-2xl font-bold">{location.title}</p>
                <p className="mt-2 text-sm max-w-[44ch] opacity-90">{location.lookoutBlurb}</p>
              </div>
            ) : (
              <div
                className="absolute top-0 left-0 h-full will-change-transform"
                style={{
                  width: `${imageWidth}px`,
                  transform: `translate3d(${translateX}px, 0, 0)`,
                }}
              >
                <img
                  src={location.sceneImageSrc}
                  alt={location.sceneImageAlt}
                  draggable={false}
                  referrerPolicy="no-referrer"
                  onError={() => setImageFailed(true)}
                  className="w-full h-full object-cover select-none pointer-events-none block"
                />
              </div>
            )}

            {/* Measured bottom contrast scrim with concise location arrival blurb */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/82 via-black/48 to-transparent pt-8 pb-3 px-4 sm:px-5 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div className="max-w-[54ch]">
                <p className="text-xs sm:text-sm font-semibold text-[#fff7e2] leading-snug">
                  {location.lookoutBlurb}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0 text-[11px] font-semibold text-[#f0dfba]">
                <span>Drag or pan to look around</span>
                <div className="w-16 h-1.5 rounded-full bg-white/25 overflow-hidden">
                  <div
                    className="h-full w-6 rounded-full bg-[#f4c64f]"
                    style={{ transform: `translateX(${panNorm * 40}px)` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Clean Bottom Bar: Look Left · ONE Prominent Green "▶ Enter Quest" · Look Right */}
          <div className="shrink-0 flex items-center justify-between gap-2.5">
            <button
              type="button"
              {...bindPanHold(-1)}
              disabled={atLeftEdge}
              aria-label="Pan left"
              className="btn-chunky min-h-[50px] px-3.5 sm:px-5 rounded-xl bg-[#fff8e8] border-2 border-[#b89b6a] text-[#2c2015] shadow-[0_3px_0_#9b8052] flex items-center gap-1.5 text-sm font-bold cursor-pointer select-none disabled:opacity-45 disabled:cursor-default whitespace-nowrap shrink-0"
              style={{ touchAction: 'none' }}
            >
              <ChevronLeft className="w-5 h-5" strokeWidth={3} />
              <span className="hidden sm:inline">Look Left</span>
            </button>

            <button
              type="button"
              onClick={() => {
                stopSpeech();
                playUnlock(muted);
                onEnterQuest();
              }}
              className="btn-chunky flex-1 max-w-[300px] min-h-[52px] px-5 sm:px-7 rounded-xl bg-[#2d6a3e] hover:bg-[#255933] border-2 border-[#163d21] text-white shadow-[0_4px_0_#14351c] flex items-center justify-center gap-2 text-base sm:text-lg font-bold cursor-pointer whitespace-nowrap"
            >
              {location.hasBoss && <Swords className="w-5 h-5 shrink-0" strokeWidth={2.6} />}
              <span>▶ Enter Quest</span>
            </button>

            <button
              type="button"
              {...bindPanHold(1)}
              disabled={atRightEdge}
              aria-label="Pan right"
              className="btn-chunky min-h-[50px] px-3.5 sm:px-5 rounded-xl bg-[#fff8e8] border-2 border-[#b89b6a] text-[#2c2015] shadow-[0_3px_0_#9b8052] flex items-center gap-1.5 text-sm font-bold cursor-pointer select-none disabled:opacity-45 disabled:cursor-default whitespace-nowrap shrink-0"
              style={{ touchAction: 'none' }}
            >
              <span className="hidden sm:inline">Look Right</span>
              <ChevronRight className="w-5 h-5" strokeWidth={3} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
