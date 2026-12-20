import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Check,
  X,
  Info,
  Sparkles,
} from 'lucide-react';
import { PanoramaHotspot, PanoramaSceneData } from '../data/panoramaData';
import { playCorrect, playTap, playUnlock } from '../utils/audio';

interface PanoramaViewerProps {
  scene: PanoramaSceneData;
  muted: boolean;
  onStartChallenge: () => void;
}

/**
 * Smooth, touch-friendly 360° wrap-around illustrated panoramic look-around viewer.
 * Uses a seamless mirrored loop (A | flip(A)) so students can spin left or right
 * forever with zero harsh seam lines, while pinning all 3 discovery hotspots and the
 * pulsing "Step Forward to Challenge" arrow precisely to the primary illustration.
 */
export function PanoramaViewer({
  scene,
  muted,
  onStartChallenge,
}: PanoramaViewerProps) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [viewportWidth, setViewportWidth] = useState<number>(800);
  const [viewportHeight, setViewportHeight] = useState<number>(400);
  const [imageFailed, setImageFailed] = useState(false);

  // Horizontal pan in normalized units [0, 2) where:
  //   0..1  -> primary illustration (A)
  //   1..2  -> seamless mirrored wrap continuation (flip(A))
  // Panning wraps smoothly modulo 2 so dragging left/right never hits a hard wall!
  const [panUnit, setPanUnit] = useState<number>(0.5);
  const panRef = useRef<number>(0.5);
  panRef.current = panUnit;

  const [discoveredIds, setDiscoveredIds] = useState<string[]>([]);
  const [activeHotspot, setActiveHotspot] = useState<PanoramaHotspot | null>(null);

  // Smooth hold-to-pan buttons & keyboard arrows
  const holdDirRef = useRef<-1 | 0 | 1>(0);
  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startX: number;
    lastX: number;
    startPan: number;
    moved: number;
    velocity: number;
  }>({
    active: false,
    pointerId: null,
    startX: 0,
    lastX: 0,
    startPan: 0.5,
    moved: 0,
    velocity: 0,
  });

  // Reset state when switching stops
  useEffect(() => {
    const startCenter = scene.initialCenterPct / 100;
    setPanUnit(startCenter);
    panRef.current = startCenter;
    setDiscoveredIds([]);
    setActiveHotspot(null);
    setImageFailed(false);
    holdDirRef.current = 0;
  }, [scene.stopId, scene.imageSrc, scene.initialCenterPct]);

  // Measure viewport so each 16:9 tile keeps crisp proportions and wide panoramic sweep
  useEffect(() => {
    const measure = () => {
      const el = viewportRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        setViewportWidth(r.width);
        setViewportHeight(r.height);
      }
    };
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  // Smooth RAF loop for hold buttons, momentum coasting, and keyboard arrows
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.06);
      lastTime = now;

      let next = panRef.current;
      let changed = false;

      if (holdDirRef.current !== 0) {
        next += holdDirRef.current * 0.36 * dt;
        dragStateRef.current.velocity = 0;
        changed = true;
      } else if (!dragStateRef.current.active && Math.abs(dragStateRef.current.velocity) > 0.002) {
        next += dragStateRef.current.velocity * dt;
        dragStateRef.current.velocity *= Math.pow(0.06, dt);
        changed = true;
      }

      if (changed) {
        const wrapped = ((next % 2) + 2) % 2;
        panRef.current = wrapped;
        setPanUnit(wrapped);
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // Keyboard Left/Right / A/D panning
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        holdDirRef.current = -1;
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        holdDirRef.current = 1;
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
  }, []);

  // Ensure each panoramic tile is wide enough to give generous drag-to-look travel
  const natural16x9Width = viewportHeight * (16 / 9);
  const tileWidth = Math.max(natural16x9Width * 1.18, viewportWidth * 1.48);

  // Offset so `panUnit` is positioned cleanly at the horizontal center of the viewport
  const centerWorldX = panUnit * tileWidth;
  // Render three seamless loop slots centered around current panUnit:
  // primary A at [-tileWidth, 0, +tileWidth] equivalents so zero blank gap ever shows!
  const getTileLeft = (slotIndex: number) => {
    const base = slotIndex * tileWidth - centerWorldX + viewportWidth / 2;
    return base;
  };

  // Pick tile slots spanning the viewport seamlessly (always renders A and flip(A))
  const slots: Array<{ key: string; index: number; mirrored: boolean }> = [];
  for (let idx = -2; idx <= 3; idx++) {
    const left = getTileLeft(idx);
    if (left + tileWidth >= -40 && left <= viewportWidth + 40) {
      const mirrored = ((idx % 2) + 2) % 2 === 1;
      slots.push({ key: `slot-${idx}`, index: idx, mirrored });
    }
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    // Ignore drags that begin directly on a hotspot button
    if ((e.target as HTMLElement).closest('button')) return;
    dragStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      lastX: e.clientX,
      startPan: panRef.current,
      moved: 0,
      velocity: 0,
    };
    holdDirRef.current = 0;
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const ds = dragStateRef.current;
    if (!ds.active || e.pointerId !== ds.pointerId) return;
    const dx = e.clientX - ds.lastX;
    ds.lastX = e.clientX;
    ds.moved = Math.max(ds.moved, Math.abs(e.clientX - ds.startX));

    // Drag right looks left (natural touch-panning feel)
    const deltaPan = -dx / tileWidth;
    const wrapped = ((panRef.current + deltaPan) % 2 + 2) % 2;
    panRef.current = wrapped;
    ds.velocity = deltaPan * 36;
    setPanUnit(wrapped);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const ds = dragStateRef.current;
    if (e.pointerId !== ds.pointerId) return;
    ds.active = false;
    ds.pointerId = null;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  };

  const handleHotspotTap = (spot: PanoramaHotspot) => {
    if (!discoveredIds.includes(spot.id)) {
      playCorrect(muted);
      setDiscoveredIds((prev) => [...prev, spot.id]);
    } else {
      playTap(muted);
    }
    setActiveHotspot(spot);
  };

  const bindPanButton = (dir: -1 | 1) => ({
    onPointerDown: (e: React.PointerEvent) => {
      e.preventDefault();
      (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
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
    onClick: () => {
      playTap(muted);
    },
  });

  // Compute compass dot progress along [0..100%]
  const normalizedCompassPct = (panUnit / 2) * 100;

  // Determine whether any hotspot is currently on the mirrored side (subtle visual cue)
  const onPrimaryView = panUnit <= 1.15 || panUnit >= 1.85;

  if (imageFailed) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-4 p-6 text-center bg-[#e9dcc0] rounded-xl border-2 border-[#c2ab7f]">
        <p className="font-display text-xl font-bold text-[#2c2015]">Explore This Stop</p>
        <p className="text-sm font-medium text-[#4d3a27] max-w-[40ch]">
          The panoramic illustration could not load right now. Tap below to start the challenge!
        </p>
        <button
          type="button"
          onClick={onStartChallenge}
          className="btn-chunky min-h-[52px] px-7 py-2.5 rounded-xl bg-[#2d6a3e] border-2 border-[#184023] text-white text-lg font-bold shadow-[0_4px_0_#14351c] cursor-pointer"
        >
          Start Challenge
        </button>
      </div>
    );
  }

  return (
    <div className="relative flex-1 min-h-0 w-full flex flex-col gap-2 overflow-hidden">
      {/* Main 360° Seamless Illustrated Pan Viewport */}
      <div
        ref={viewportRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative flex-1 min-h-0 w-full rounded-xl overflow-hidden border-2 border-[#a88d5b] bg-[#2a231c] cursor-grab active:cursor-grabbing select-none"
        style={{ touchAction: 'none' }}
        aria-label={scene.imageAlt}
      >
        {/* Seamless Mirrored Panoramic Tiles */}
        {slots.map((slot) => {
          const left = getTileLeft(slot.index);
          return (
            <div
              key={slot.key}
              className="absolute top-0 h-full will-change-transform"
              style={{
                left: 0,
                width: `${tileWidth}px`,
                transform: `translate3d(${left}px, 0, 0)`,
              }}
            >
              <img
                src={scene.imageSrc}
                alt={slot.index === 0 ? scene.imageAlt : ''}
                draggable={false}
                referrerPolicy="no-referrer"
                onError={() => setImageFailed(true)}
                className="w-full h-full object-cover pointer-events-none select-none block"
                style={{
                  transform: slot.mirrored ? 'scaleX(-1)' : 'none',
                }}
              />

              {/* Pin the 3 clickable discovery hotspots & Step Forward arrow ONLY on primary (un-mirrored) tiles */}
              {!slot.mirrored && (
                <>
                  {scene.hotspots.map((spot) => {
                    const found = discoveredIds.includes(spot.id);
                    const isSelected = activeHotspot?.id === spot.id;
                    return (
                      <button
                        key={spot.id}
                        type="button"
                        onClick={() => handleHotspotTap(spot)}
                        aria-label={`${spot.title}${found ? ' (discovered)' : ' (tap to learn)'}`}
                        style={{
                          left: `${spot.x}%`,
                          top: `${spot.y}%`,
                        }}
                        className="absolute -translate-x-1/2 -translate-y-1/2 z-10 w-12 h-12 sm:w-14 sm:h-14 flex items-center justify-center rounded-full focus:outline-none focus-visible:ring-4 focus-visible:ring-white cursor-pointer group"
                      >
                        {/* Pulsing glowing ring */}
                        {!found && (
                          <span
                            className="pointer-events-none absolute inset-0 rounded-full border-[3px] border-[#fff099] animate-hotspot-ripple"
                            aria-hidden="true"
                          />
                        )}
                        <span
                          className={`relative w-10 h-10 sm:w-11 sm:h-11 rounded-full border-[3px] flex items-center justify-center shadow-[0_4px_14px_rgba(0,0,0,0.45)] transition-transform duration-150 group-hover:scale-110 ${
                            found
                              ? 'bg-[#2d6a3e] border-[#f4c64f] text-white'
                              : isSelected
                              ? 'bg-[#ffe885] border-[#6e460c] text-[#2c2015] scale-110'
                              : 'bg-[#f4c64f] border-[#fff9df] text-[#2c2015]'
                          }`}
                        >
                          {found ? (
                            <Check className="w-5 h-5" strokeWidth={3.2} />
                          ) : (
                            <Sparkles className="w-5 h-5" strokeWidth={2.5} />
                          )}
                        </span>
                      </button>
                    );
                  })}

                  {/* Pulsing "Step Forward to Challenge" Arrow Hotspot inside the scene */}
                  <button
                    type="button"
                    onClick={() => {
                      playUnlock(muted);
                      onStartChallenge();
                    }}
                    aria-label={scene.stepForward.label}
                    style={{
                      left: `${scene.stepForward.x}%`,
                      top: `${scene.stepForward.y}%`,
                    }}
                    className="btn-chunky absolute -translate-x-1/2 -translate-y-1/2 z-10 flex flex-col items-center gap-1 cursor-pointer focus:outline-none focus-visible:ring-4 focus-visible:ring-white"
                  >
                    <span className="px-3 py-1 rounded-full bg-[#2d6a3e]/95 border-2 border-[#f4c64f] text-white text-xs sm:text-sm font-bold shadow-[0_4px_12px_rgba(0,0,0,0.45)] whitespace-nowrap flex items-center gap-1.5">
                      <span>{scene.stepForward.label}</span>
                      <ArrowRight className="w-4 h-4" strokeWidth={2.8} />
                    </span>
                    <span className="w-9 h-9 rounded-full bg-[#f4c64f] border-2 border-[#fff9df] shadow-[0_3px_12px_rgba(0,0,0,0.4)] flex items-center justify-center animate-bounce-pointer">
                      <ArrowRight className="w-5 h-5 text-[#2c2015] rotate-90" strokeWidth={3} />
                    </span>
                  </button>
                </>
              )}
            </div>
          );
        })}

        {/* Top-Left: Quiet Fact Counter & Instruction */}
        <div className="pointer-events-none absolute top-2.5 left-2.5 z-20 flex flex-col gap-1 max-w-[70%]">
          <div className="inline-flex w-fit items-center gap-2 px-3 py-1.5 rounded-xl bg-[#241b12]/88 border border-[#d4b679]/75 text-[#fff6df] text-xs sm:text-sm font-bold tabular-nums shadow">
            <Info className="w-4 h-4 text-[#f4c64f] shrink-0" />
            <span>Facts Found: {discoveredIds.length} / 3</span>
          </div>
          <span className="inline-flex w-fit px-2.5 py-1 rounded-lg bg-[#241b12]/78 text-[#f4e6c7] text-[11px] font-semibold">
            {onPrimaryView ? scene.sceneHint : 'Keep turning to see the glowing spots!'}
          </span>
        </div>

        {/* Tiny 360° Horizon Compass Indicator (top-right) */}
        <div
          className="pointer-events-none absolute top-2.5 right-2.5 z-20 px-2.5 py-1.5 rounded-xl bg-[#241b12]/85 border border-[#d4b679]/65 flex flex-col items-center gap-1"
          aria-hidden="true"
        >
          <span className="text-[10px] font-bold text-[#f4e6c7] tracking-wide">360° View</span>
          <div className="relative w-16 h-1.5 rounded-full bg-[#6d593e] overflow-hidden">
            <span
              className="absolute top-0 bottom-0 w-4 rounded-full bg-[#f4c64f]"
              style={{ left: `${Math.min(75, Math.max(0, normalizedCompassPct - 12))}%` }}
            />
          </div>
        </div>

        {/* P4-Friendly Pop-Up Fact Card (fits cleanly inside panorama without scrolling) */}
        {activeHotspot && (
          <div className="absolute left-1/2 bottom-3 -translate-x-1/2 z-30 w-[min(92%,440px)] rounded-2xl bg-[#f7eed8] border-3 border-[#2d6a3e] shadow-[0_14px_30px_rgba(0,0,0,0.5)] p-3.5 animate-pop-in">
            <div className="flex items-start justify-between gap-2 mb-1">
              <h3 className="font-display text-base sm:text-lg font-bold text-[#1e4d2c] leading-tight">
                {activeHotspot.title}
              </h3>
              <button
                type="button"
                onClick={() => {
                  playTap(muted);
                  setActiveHotspot(null);
                }}
                aria-label="Close fact"
                className="w-8 h-8 rounded-lg bg-[#e6d5b2] border border-[#b89b6a] flex items-center justify-center text-[#2c2015] shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" strokeWidth={2.8} />
              </button>
            </div>
            <p className="text-xs sm:text-sm font-medium text-[#2c2015] leading-snug mb-2">
              {activeHotspot.fact}
            </p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  playTap(muted);
                  setActiveHotspot(null);
                }}
                className="btn-chunky min-h-[38px] px-4 rounded-lg bg-[#2d6a3e] text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" strokeWidth={3} />
                <span>Got It!</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Touch Controls Bar: Chunky Left / Right Pan Arrows + Backup "Start Challenge" Button */}
      <div className="shrink-0 flex items-center justify-between gap-2.5 px-1">
        <button
          type="button"
          {...bindPanButton(-1)}
          aria-label="Look Left"
          className="btn-chunky min-h-[50px] px-4 sm:px-5 rounded-xl bg-[#fff8e8] border-2 border-[#b89b6a] text-[#2c2015] shadow-[0_3px_0_#9b8052] flex items-center gap-1.5 text-sm sm:text-base font-bold cursor-pointer select-none"
          style={{ touchAction: 'none' }}
        >
          <ChevronLeft className="w-5 h-5" strokeWidth={3} />
          <span>Look Left</span>
        </button>

        <button
          type="button"
          onClick={() => {
            playUnlock(muted);
            onStartChallenge();
          }}
          className="btn-chunky flex-1 max-w-[260px] min-h-[50px] px-4 sm:px-6 rounded-xl bg-[#2d6a3e] border-2 border-[#184023] text-white shadow-[0_4px_0_#14351c] flex items-center justify-center gap-2 text-sm sm:text-base font-bold cursor-pointer whitespace-nowrap"
        >
          <span>Start Challenge</span>
          <ArrowRight className="w-5 h-5 shrink-0" strokeWidth={2.8} />
        </button>

        <button
          type="button"
          {...bindPanButton(1)}
          aria-label="Look Right"
          className="btn-chunky min-h-[50px] px-4 sm:px-5 rounded-xl bg-[#fff8e8] border-2 border-[#b89b6a] text-[#2c2015] shadow-[0_3px_0_#9b8052] flex items-center gap-1.5 text-sm sm:text-base font-bold cursor-pointer select-none"
          style={{ touchAction: 'none' }}
        >
          <span>Look Right</span>
          <ChevronRight className="w-5 h-5" strokeWidth={3} />
        </button>
      </div>
    </div>
  );
}
