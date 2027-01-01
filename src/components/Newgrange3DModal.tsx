import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Award,
  Heart,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { getRpgLocation, RpgDialogue, RpgLocationId } from './rpg/rpgData';
import { RelicPixelIcon } from './rpg/RelicArtwork';
import {
  createNewgrange3DWorld,
  FocusedTarget,
  Newgrange3DWorld,
} from './newgrange3d/newgrangeScene';
import {
  playRetroBump,
  playRetroStageClear,
  playRetroStart,
  playRetroTorc,
  playStoneGrind,
} from '../utils/retroAudio';
import { NowPlayingLabel } from './NowPlayingLabel';
import { getLearningGate } from '../data/learningGateData';
import { LearningDialogueBox } from './LearningDialogueBox';
import { DifficultyLevel, getDifficultyConfig } from '../data/difficultyConfig';
import { AutoReadToggleButton } from './AutoReadToggleButton';
import { stopSpeech } from '../utils/speechAccessibility';

interface Newgrange3DModalProps {
  difficulty: DifficultyLevel;
  muted: boolean;
  onToggleMute: () => void;
  autoRead: boolean;
  onToggleAutoRead: () => void;
  onEarnRelic: (relicId: string, relicName: string) => void;
  onSelectNextLocation?: (nextId: RpgLocationId) => void;
  onClose: () => void;
}

const nesFont = '"Courier New", Consolas, "Lucida Console", monospace';

export function Newgrange3DModal({
  difficulty,
  muted,
  onToggleMute,
  autoRead,
  onToggleAutoRead,
  onEarnRelic,
  onSelectNextLocation,
  onClose,
}: Newgrange3DModalProps) {
  const maxHearts = getDifficultyConfig(difficulty).playerHearts;
  const mountRef = useRef<HTMLDivElement | null>(null);
  const worldRef = useRef<Newgrange3DWorld | null>(null);
  const mutedRef = useRef(muted);
  const noticeTimerRef = useRef<number | null>(null);

  const [focusedTarget, setFocusedTarget] = useState<FocusedTarget | null>(null);
  const [activeDialogue, setActiveDialogue] = useState<{ targetId: string; dialogue: RpgDialogue } | null>(null);
  const [briefingUnlocked, setBriefingUnlocked] = useState(false);
  const [relicCardOpen, setRelicCardOpen] = useState(false);
  const [solsticeSolved, setSolsticeSolved] = useState(false);
  const [noticeText, setNoticeText] = useState<string | null>(null);
  const [padActive, setPadActive] = useState({ up: false, down: false, left: false, right: false, a: false });

  const briefingUnlockedRef = useRef(false);
  const dialogueOpenRef = useRef(false);
  const relicOpenRef = useRef(false);
  const focusedRef = useRef<FocusedTarget | null>(null);

  // Multi-touch pointer sets for Surface Pro D-pad + keyboard + look-drag
  const upPtrs = useRef<Set<number>>(new Set());
  const downPtrs = useRef<Set<number>>(new Set());
  const leftPtrs = useRef<Set<number>>(new Set());
  const rightPtrs = useRef<Set<number>>(new Set());
  const keysRef = useRef({ up: false, down: false, left: false, right: false, strafeL: false, strafeR: false });
  const dragLookRef = useRef<{ active: boolean; pointerId: number | null; lastX: number; lastY: number }>({
    active: false,
    pointerId: null,
    lastX: 0,
    lastY: 0,
  });

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    dialogueOpenRef.current = activeDialogue !== null;
  }, [activeDialogue]);

  useEffect(() => {
    relicOpenRef.current = relicCardOpen;
  }, [relicCardOpen]);

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, []);

  const showNotice = useCallback((msg: string) => {
    setNoticeText(msg);
    if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => setNoticeText(null), 2800);
  }, []);

  const locMeta = getRpgLocation('newgrange');
  const nextLoc = getRpgLocation('causeway');
  const learningGate = getLearningGate('newgrange');

  const handleUnlockBriefing = useCallback(() => {
    briefingUnlockedRef.current = true;
    setBriefingUnlocked(true);
    worldRef.current?.setBriefingUnlocked(true);
    showNotice(learningGate.unlockCheck.successBanner);
  }, [learningGate.unlockCheck.successBanner, showNotice]);

  const handleActionPress = useCallback(() => {
    // Anti-skip: LearningDialogueBox controls reading delay & quiz flow
    if (relicOpenRef.current || dialogueOpenRef.current) return;

    const world = worldRef.current;
    const target = focusedRef.current;
    if (!world || !target) return;

    // 1. Read glowing mossy stone tablet
    if (target.kind === 'tablet' && target.dialogue) {
      playRetroStart(mutedRef.current);
      setActiveDialogue({ targetId: target.id, dialogue: target.dialogue });
      return;
    }

    // Mandatory Learning Gate: keep bronze mirror discs & relic sealed until entrance briefing passes
    if (!briefingUnlockedRef.current) {
      playRetroBump(mutedRef.current);
      showNotice(learningGate.lockedPrompt);
      return;
    }

    // 2. Rotate polished bronze disc pedestal by 45° with stone-grinding SFX
    if (target.kind === 'pedestal' && target.pedestalIndex !== undefined) {
      playStoneGrind(mutedRef.current);
      const { newlySolved, litCount } = world.rotatePedestal(target.pedestalIndex);
      if (newlySolved) {
        setSolsticeSolved(true);
        playRetroStageClear(mutedRef.current);
        showNotice('WINTER SOLSTICE ALIGNED! WALK TO THE NORTH BASIN FOR THE SOLSTICE SUNSTONE!');
      } else if (!world.solved) {
        showNotice(
          litCount > 1
            ? `BRONZE DISC TURNED 45° — ${litCount} PEDESTALS LIT BY THE SUNBEAM!`
            : 'BRONZE DISC TURNED 45° — GUIDE THE GOLDEN BEAM AROUND THE CENTRAL STONE!'
        );
      }
      return;
    }

    // 3. Collect the spinning 3D Solstice Sunstone Relic
    if (target.kind === 'relic') {
      if (world.collectRelic()) {
        playRetroTorc(mutedRef.current);
        onEarnRelic(locMeta.relicId, locMeta.relicName);
        setRelicCardOpen(true);
        focusedRef.current = null;
        setFocusedTarget(null);
      }
    }
  }, [learningGate.lockedPrompt, locMeta.relicId, locMeta.relicName, onEarnRelic, showNotice]);

  // Keyboard bindings (WASD + Arrows to walk/turn, Q/E strafe, Space/Enter/F for A)
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', ' '].includes(e.key)) {
        e.preventDefault();
      }
      if (e.code === 'ArrowUp' || e.code === 'KeyW') keysRef.current.up = true;
      if (e.code === 'ArrowDown' || e.code === 'KeyS') keysRef.current.down = true;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keysRef.current.left = true;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') keysRef.current.right = true;
      if (e.code === 'KeyQ') keysRef.current.strafeL = true;
      if (e.code === 'KeyE') keysRef.current.strafeR = true;
      if ((e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyF') && !e.repeat) {
        if (!dialogueOpenRef.current) {
          handleActionPress();
        }
      }
      if (e.code === 'Escape') {
        if (!dialogueOpenRef.current) {
          onClose();
        }
      }
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowUp' || e.code === 'KeyW') keysRef.current.up = false;
      if (e.code === 'ArrowDown' || e.code === 'KeyS') keysRef.current.down = false;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keysRef.current.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') keysRef.current.right = false;
      if (e.code === 'KeyQ') keysRef.current.strafeL = false;
      if (e.code === 'KeyE') keysRef.current.strafeR = false;
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, [handleActionPress, onClose]);

  // Mount Three.js 3D Newgrange World once, run animation loop, and dispose cleanly on exit!
  useEffect(() => {
    const mountEl = mountRef.current;
    if (!mountEl) return;

    const world = createNewgrange3DWorld(mountEl);
    worldRef.current = world;

    let frameId = 0;
    let disposed = false;
    let lastNow = performance.now();
    let elapsed = 0;
    let lastFocusKey = '';
    let lastFocusSync = 0;

    const onResize = () => {
      if (!mountEl || disposed) return;
      world.resize(mountEl.clientWidth, mountEl.clientHeight);
    };
    window.addEventListener('resize', onResize);

    // Software-WebGL-safe post-draw pacing helper (never starves CPU browsers)
    const afterDraw = (cb: () => void) => {
      const gl = world.renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      elapsed += dt;

      const paused = dialogueOpenRef.current || relicOpenRef.current;
      let isMoving = false;

      if (!paused) {
        const fwd = (keysRef.current.up || upPtrs.current.size > 0 ? 1 : 0) -
          (keysRef.current.down || downPtrs.current.size > 0 ? 1 : 0);
        const turn = (keysRef.current.left || leftPtrs.current.size > 0 ? 1 : 0) -
          (keysRef.current.right || rightPtrs.current.size > 0 ? 1 : 0);
        const strafe = (keysRef.current.strafeR ? 1 : 0) - (keysRef.current.strafeL ? 1 : 0);

        // Smooth turning via Left/Right D-pad or keyboard
        if (turn !== 0) {
          world.player.yaw += turn * 1.95 * dt;
        }

        // Forward/back & optional strafe movement with solid wall collision
        if (fwd !== 0 || strafe !== 0) {
          const speed = 3.15;
          const sinY = Math.sin(world.player.yaw);
          const cosY = Math.cos(world.player.yaw);
          let vx = -sinY * fwd + cosY * strafe;
          let vz = -cosY * fwd - sinY * strafe;
          const len = Math.hypot(vx, vz);
          if (len > 0.001) {
            vx = (vx / len) * speed * dt;
            vz = (vz / len) * speed * dt;
            const resolved = world.resolveCollision(world.player.x + vx, world.player.z + vz);
            if (Math.hypot(resolved.x - world.player.x, resolved.z - world.player.z) > 0.0005) {
              isMoving = true;
            }
            world.player.x = resolved.x;
            world.player.z = resolved.z;
          }
        }

        // Sync focused interactive target (throttled ~12Hz to avoid unnecessary React renders)
        if (now - lastFocusSync > 85) {
          lastFocusSync = now;
          const nextFocus = world.getFocusedTarget();
          const key = nextFocus ? `${nextFocus.id}|${nextFocus.buttonText}` : '';
          if (key !== lastFocusKey) {
            lastFocusKey = key;
            focusedRef.current = nextFocus;
            setFocusedTarget(nextFocus);
          }
        }
      }

      world.update(dt, elapsed, isMoving);

      if (world.isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    if (world.isSoftwareGl) {
      tick();
    } else {
      frameId = window.requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
        noticeTimerRef.current = null;
      }
      world.dispose();
      worldRef.current = null;
    };
  }, []);

  // Touch-drag & mouse-drag anywhere on the 3D viewport to look around smoothly
  const handleViewportPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    if (dialogueOpenRef.current || relicOpenRef.current) return;
    dragLookRef.current = {
      active: true,
      pointerId: e.pointerId,
      lastX: e.clientX,
      lastY: e.clientY,
    };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handleViewportPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const dl = dragLookRef.current;
    const world = worldRef.current;
    if (!dl.active || e.pointerId !== dl.pointerId || !world) return;
    const dx = e.clientX - dl.lastX;
    const dy = e.clientY - dl.lastY;
    dl.lastX = e.clientX;
    dl.lastY = e.clientY;

    // Natural touch/mouse drag look (drag left turns view right, or gentle first-person drag)
    world.player.yaw -= dx * 0.0046;
    world.player.pitch = Math.max(-0.58, Math.min(0.72, world.player.pitch - dy * 0.0038));
  };

  const handleViewportPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const dl = dragLookRef.current;
    if (e.pointerId !== dl.pointerId) return;
    dl.active = false;
    dl.pointerId = null;
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  };

  const bindDpad = (
    setRef: React.MutableRefObject<Set<number>>,
    dir: 'up' | 'down' | 'left' | 'right'
  ) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.stopPropagation();
      e.currentTarget.setPointerCapture?.(e.pointerId);
      setRef.current.add(e.pointerId);
      setPadActive((prev) => ({ ...prev, [dir]: true }));
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      setRef.current.delete(e.pointerId);
      if (setRef.current.size === 0) setPadActive((prev) => ({ ...prev, [dir]: false }));
    },
    onPointerCancel: (e: React.PointerEvent<HTMLButtonElement>) => {
      setRef.current.delete(e.pointerId);
      if (setRef.current.size === 0) setPadActive((prev) => ({ ...prev, [dir]: false }));
    },
    onLostPointerCapture: (e: React.PointerEvent<HTMLButtonElement>) => {
      setRef.current.delete(e.pointerId);
      if (setRef.current.size === 0) setPadActive((prev) => ({ ...prev, [dir]: false }));
    },
  });

  const handleResetRoom = () => {
    stopSpeech();
    playRetroBump(muted);
    worldRef.current?.resetPuzzle();
    briefingUnlockedRef.current = false;
    setBriefingUnlocked(false);
    setSolsticeSolved(false);
    setActiveDialogue(null);
    setRelicCardOpen(false);
    focusedRef.current = null;
    setFocusedTarget(null);
    showNotice('RETURNED OUTSIDE THE WHITE QUARTZ ENTRANCE!');
  };

  const hasInteractiveFocus = Boolean(focusedTarget) && !activeDialogue && !relicCardOpen;
  const focusedIsLocked =
    !briefingUnlocked && Boolean(focusedTarget) && focusedTarget!.kind !== 'tablet';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040814]/90 p-2 sm:p-4 overflow-hidden"
      style={{ fontFamily: nesFont }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="newgrange-3d-title"
    >
      <div
        className="relative w-full max-w-[960px] h-[min(88vh,640px)] max-h-[90vh] flex flex-col bg-[#070f24] text-[#fcfcfc] overflow-hidden select-none"
        style={{
          border: '3px solid #fcfcfc',
          outline: '2px solid #f8cc28',
          outlineOffset: '-7px',
          boxShadow: '8px 8px 0 #000000',
        }}
      >
        {/* Top Retro HUD Bar (Hearts, Location Name, Reset Room, Auto-Read, Mute, Exit to Map) */}
        <div className="flex items-center justify-between gap-2 px-3 sm:px-4 py-2 bg-[#000000] border-b-2 border-[#fcfcfc] shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex items-center gap-0.5 sm:gap-1 shrink-0" aria-label={`${maxHearts} of ${maxHearts} hearts`}>
              {Array.from({ length: maxHearts }, (_, i) => (
                <Heart key={i} className="w-3.5 h-3.5 sm:w-4.5 sm:h-4.5 text-[#f0473a] fill-[#f0473a]" />
              ))}
            </div>
            <span className="text-[#5c6470] hidden sm:inline" aria-hidden="true">
              |
            </span>
            <h2
              id="newgrange-3d-title"
              className="text-xs sm:text-sm font-bold uppercase tracking-[0.06em] text-[#f8cc28] truncate"
            >
              {locMeta.title} · 3D PASSAGE TOMB
            </h2>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleResetRoom}
              aria-label="Reset Newgrange room"
              title="Reset room"
              className="w-8 h-8 bg-[#182238] hover:bg-[#243454] border-2 border-[#fcfcfc] flex items-center justify-center text-[#fcfcfc] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>

            <NowPlayingLabel muted={muted} />
            <AutoReadToggleButton autoRead={autoRead} onToggle={onToggleAutoRead} compact />
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute game sound' : 'Mute game sound'}
              className="w-8 h-8 bg-[#182238] hover:bg-[#243454] border-2 border-[#fcfcfc] flex items-center justify-center text-[#fcfcfc] cursor-pointer"
            >
              {muted ? <VolumeX className="w-3.5 h-3.5 text-[#ff8888]" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              onClick={() => {
                stopSpeech();
                onClose();
              }}
              aria-label="Exit to map"
              title="Exit to map"
              className="w-8 h-8 bg-[#4a1814] hover:bg-[#73231d] border-2 border-[#fcfcfc] flex items-center justify-center text-[#fcfcfc] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Crisp Objective Strip */}
        <div
          className={`px-3 py-1 border-b text-center text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.04em] shrink-0 ${
            !briefingUnlocked
              ? 'bg-[#2b1f06] border-[#f8cc28] text-[#ffe87c]'
              : 'bg-[#101c36] border-[#3a4f78] text-[#b8dcff]'
          }`}
        >
          {!briefingUnlocked
            ? `★ ${learningGate.stepBanner}`
            : solsticeSolved
            ? 'SOLSTICE CHAMBER ILLUMINATED! WALK TO THE NORTH BASIN AND PRESS A TO COLLECT THE SOLSTICE SUNSTONE!'
            : 'WALK THROUGH THE QUARTZ ENTRANCE & PASSAGE · DRAG TO LOOK · TURN THE BRONZE DISCS TO LIGHT THE NORTH BASIN!'}
        </div>

        {/* Dedicated 3D WebGL Viewport Container (Zero backdrop-filter over WebGL!) */}
        <div
          className="relative flex-1 min-h-0 w-full bg-[#0a0d14] overflow-hidden cursor-grab active:cursor-grabbing"
          style={{ touchAction: 'none' }}
          onPointerDown={handleViewportPointerDown}
          onPointerMove={handleViewportPointerMove}
          onPointerUp={handleViewportPointerUp}
          onPointerCancel={handleViewportPointerUp}
        >
          {/* Isolated WebGL canvas mount — sibling HUD updates never disturb renderer */}
          <div ref={mountRef} className="w-full h-full" />

          {/* Crisp Center Reticle Dot + Razor-Sharp Contextual Target Prompt */}
          {!activeDialogue && !relicCardOpen && (
            <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
              <div className="relative flex items-center justify-center">
                {focusedTarget && (
                  <div
                    className={`absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap px-2.5 py-1 bg-[#000000]/90 border-2 text-[10px] sm:text-xs font-bold uppercase tracking-[0.05em] ${
                      focusedIsLocked
                        ? 'border-[#ff9b42] text-[#ffd49e]'
                        : 'border-[#f8cc28] text-[#fff6c4]'
                    }`}
                    style={{ boxShadow: '2px 2px 0 #000000' }}
                  >
                    {focusedIsLocked
                      ? learningGate.lockedReticleHint
                      : `A: ${focusedTarget.buttonText} · ${focusedTarget.label}`}
                  </div>
                )}
                <span
                  aria-hidden="true"
                  className={`block rounded-full transition-all duration-120 ${
                    hasInteractiveFocus
                      ? 'w-3.5 h-3.5 border-2 border-[#f8cc28] bg-[#ffe87c]/45'
                      : 'w-1.5 h-1.5 bg-[#fcfcfc]/85 border border-[#000000]/70'
                  }`}
                />
              </div>
            </div>
          )}

          {/* Non-blocking status toast */}
          {noticeText && !activeDialogue && !relicCardOpen && (
            <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-20 max-w-[92%] bg-[#000000]/92 border-2 border-[#f8cc28] px-3 py-1.5 text-center">
              <p className="text-[10px] sm:text-xs font-bold uppercase tracking-[0.04em] text-[#ffe87c]">
                {noticeText}
              </p>
            </div>
          )}

          {/* Surface Pro Touch-First Translucent D-Pad (Bottom-Left: Up/Down Walk, Left/Right Turn) */}
          {!relicCardOpen && (
            <div
              className="absolute left-3 bottom-3 sm:left-4 sm:bottom-4 z-20 grid grid-cols-3 grid-rows-3 gap-1 w-[140px] h-[140px] sm:w-[156px] sm:h-[156px]"
              style={{ touchAction: 'none' }}
            >
              <div />
              <button
                type="button"
                aria-label="Walk Forward"
                style={{ touchAction: 'none' }}
                {...bindDpad(upPtrs, 'up')}
                className={`border-2 flex items-center justify-center cursor-pointer ${
                  padActive.up ? 'bg-[#f8cc28] border-white text-black' : 'bg-[#000000]/65 border-[#fcfcfc]/80 text-white'
                }`}
              >
                <ArrowUp className="w-6 h-6" strokeWidth={3} />
              </button>
              <div />

              <button
                type="button"
                aria-label="Turn Left"
                style={{ touchAction: 'none' }}
                {...bindDpad(leftPtrs, 'left')}
                className={`border-2 flex items-center justify-center cursor-pointer ${
                  padActive.left ? 'bg-[#f8cc28] border-white text-black' : 'bg-[#000000]/65 border-[#fcfcfc]/80 text-white'
                }`}
              >
                <ArrowLeft className="w-6 h-6" strokeWidth={3} />
              </button>
              <div className="bg-[#000000]/42 border border-[#fcfcfc]/30" aria-hidden="true" />
              <button
                type="button"
                aria-label="Turn Right"
                style={{ touchAction: 'none' }}
                {...bindDpad(rightPtrs, 'right')}
                className={`border-2 flex items-center justify-center cursor-pointer ${
                  padActive.right ? 'bg-[#f8cc28] border-white text-black' : 'bg-[#000000]/65 border-[#fcfcfc]/80 text-white'
                }`}
              >
                <ArrowRight className="w-6 h-6" strokeWidth={3} />
              </button>

              <div />
              <button
                type="button"
                aria-label="Walk Backward"
                style={{ touchAction: 'none' }}
                {...bindDpad(downPtrs, 'down')}
                className={`border-2 flex items-center justify-center cursor-pointer ${
                  padActive.down ? 'bg-[#f8cc28] border-white text-black' : 'bg-[#000000]/65 border-[#fcfcfc]/80 text-white'
                }`}
              >
                <ArrowDown className="w-6 h-6" strokeWidth={3} />
              </button>
              <div />
            </div>
          )}

          {/* Large Contextual Bottom-Right "A / READ / ROTATE / COLLECT" Button */}
          {!relicCardOpen && (
            <div
              className="absolute right-3 bottom-3 sm:right-5 sm:bottom-5 z-20"
              style={{ touchAction: 'none' }}
            >
              <button
                type="button"
                aria-label="Interact (A)"
                style={{ touchAction: 'none' }}
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setPadActive((prev) => ({ ...prev, a: true }));
                  handleActionPress();
                }}
                onPointerUp={(e) => {
                  e.preventDefault();
                  setPadActive((prev) => ({ ...prev, a: false }));
                }}
                onPointerCancel={() => setPadActive((prev) => ({ ...prev, a: false }))}
                onPointerLeave={() => setPadActive((prev) => ({ ...prev, a: false }))}
                className={`w-[84px] h-[84px] sm:w-[92px] sm:h-[92px] border-3 flex flex-col items-center justify-center shadow-lg transition-transform cursor-pointer ${
                  padActive.a
                    ? 'bg-[#f8cc28] border-white text-black scale-95'
                    : activeDialogue
                    ? 'bg-[#007c2c]/90 border-[#f8cc28] text-white'
                    : hasInteractiveFocus
                    ? 'bg-[#008c32]/92 border-[#f8cc28] text-white shadow-[0_0_18px_rgba(248,204,40,0.65)]'
                    : 'bg-[#0c1424]/75 border-[#8a97b0] text-[#b8c4d9]'
                }`}
              >
                <span className="text-2xl sm:text-3xl font-bold leading-none">A</span>
                <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.04em] mt-0.5">
                  {activeDialogue
                    ? 'NEXT'
                    : focusedIsLocked
                    ? 'LOCKED'
                    : focusedTarget
                    ? focusedTarget.buttonText
                    : 'LOOK'}
                </span>
              </button>
            </div>
          )}

          {/* Anti-Skip Learning Gate Stone Tablet & Trial Unlock Box */}
          {activeDialogue && (
            <LearningDialogueBox
              dialogue={activeDialogue.dialogue}
              muted={muted}
              autoRead={autoRead}
              requireUnlockCheck={
                !briefingUnlocked && activeDialogue.targetId === learningGate.briefingTargetId
              }
              unlockCheck={learningGate.unlockCheck}
              onUnlockSuccess={handleUnlockBriefing}
              onClose={() => setActiveDialogue(null)}
              bottomClassName="bottom-3 sm:bottom-5"
            />
          )}

          {/* Glowing RPG Relic Card Celebration Modal */}
          {relicCardOpen && (
            <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/78 p-3">
              <div
                className="w-full max-w-[440px] bg-[#070d24] px-5 py-5 text-center animate-pop-in"
                style={{
                  border: `3px solid ${locMeta.relicAccent}`,
                  outline: '2px solid #fcfcfc',
                  outlineOffset: '-7px',
                  boxShadow: `0 0 28px ${locMeta.relicAccent}66, 8px 8px 0 #000000`,
                }}
              >
                <div className="flex items-center justify-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[#7dff8e]">
                  <Award className="w-4 h-4" />
                  <span>RPG RELIC UNLOCKED!</span>
                </div>

                <div
                  className="mx-auto mt-3 w-20 h-20 bg-[#000000] border-2 flex items-center justify-center"
                  style={{ borderColor: locMeta.relicAccent, boxShadow: `0 0 18px ${locMeta.relicAccent}70` }}
                >
                  <RelicPixelIcon locationId="newgrange" className="w-16 h-16" />
                </div>

                <h3
                  className="mt-3 text-lg sm:text-xl font-bold uppercase tracking-[0.06em]"
                  style={{ color: locMeta.relicAccent }}
                >
                  {locMeta.relicName}
                </h3>

                <p className="mt-2 text-xs sm:text-[13px] font-bold uppercase leading-relaxed text-[#fcfcfc]">
                  {locMeta.relicLore}
                </p>

                <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      playRetroStart(muted);
                      if (onSelectNextLocation) {
                        onSelectNextLocation(nextLoc.id);
                      } else {
                        onClose();
                      }
                    }}
                    className="min-h-[46px] px-5 bg-[#007c2c] hover:bg-[#009c38] border-2 border-[#fcfcfc] text-[#fcfcfc] text-xs sm:text-sm font-bold uppercase tracking-[0.06em] cursor-pointer"
                  >
                    ▶ NEXT: {nextLoc.shortTitle}
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="min-h-[46px] px-5 bg-[#1b2438] hover:bg-[#2a3854] border-2 border-[#fcfcfc] text-[#fcfcfc] text-xs sm:text-sm font-bold uppercase tracking-[0.06em] cursor-pointer"
                  >
                    OVERWORLD MAP
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
