import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Award,
  Flame,
  Heart,
  RotateCcw,
  Shield,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { getRpgLocation, RpgDialogue, RpgLocationId } from './rpg/rpgData';
import { RelicPixelIcon } from './rpg/RelicArtwork';
import {
  createRathcroghan3DWorld,
  Rathcroghan3DWorld,
  RathcroghanFocusedTarget,
} from './rathcroghan3d/rathcroghanScene';
import {
  playRetroBeacon,
  playRetroBossHit,
  playRetroBump,
  playRetroHurt,
  playRetroStageClear,
  playRetroStart,
  playRetroSwing,
  playRetroTorc,
} from '../utils/retroAudio';
import { setMusicLowHealth } from '../utils/chiptuneEngine';
import { NowPlayingLabel } from './NowPlayingLabel';
import { getLearningGate } from '../data/learningGateData';
import { LearningDialogueBox } from './LearningDialogueBox';
import { DifficultyLevel, getDifficultyConfig } from '../data/difficultyConfig';
import { AutoReadToggleButton } from './AutoReadToggleButton';
import { stopSpeech } from '../utils/speechAccessibility';

interface Rathcroghan3DModalProps {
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

export function Rathcroghan3DModal({
  difficulty,
  muted,
  onToggleMute,
  autoRead,
  onToggleAutoRead,
  onEarnRelic,
  onSelectNextLocation,
  onClose,
}: Rathcroghan3DModalProps) {
  const diffConfig = getDifficultyConfig(difficulty);
  const maxHearts = diffConfig.playerHearts;
  const maxBossHp = diffConfig.bossHp;
  const enragedThreshold = Math.max(1, Math.floor(maxBossHp / 3));

  const mountRef = useRef<HTMLDivElement | null>(null);
  const worldRef = useRef<Rathcroghan3DWorld | null>(null);
  const mutedRef = useRef(muted);
  const noticeTimerRef = useRef<number | null>(null);
  const hurtTimerRef = useRef<number | null>(null);
  const swingTimerRef = useRef<number | null>(null);
  const resetTimerRef = useRef<number | null>(null);

  const [hearts, setHearts] = useState(maxHearts);
  const [invulnActive, setInvulnActive] = useState(false);
  const [hurtFlash, setHurtFlash] = useState(false);
  const [staffSwinging, setStaffSwinging] = useState(false);
  const [bossHp, setBossHp] = useState(maxBossHp);
  const [bossDefeated, setBossDefeated] = useState(false);
  const [inCavern, setInCavern] = useState(false);
  const [braziersLit, setBraziersLit] = useState<[boolean, boolean, boolean]>([false, false, false]);
  const [shieldDownSecs, setShieldDownSecs] = useState(0);

  const [focusedTarget, setFocusedTarget] = useState<RathcroghanFocusedTarget | null>(null);
  const [activeDialogue, setActiveDialogue] = useState<{ targetId: string; dialogue: RpgDialogue } | null>(null);
  const [briefingUnlocked, setBriefingUnlocked] = useState(false);
  const [relicCardOpen, setRelicCardOpen] = useState(false);
  const [noticeText, setNoticeText] = useState<string | null>(null);
  const [padActive, setPadActive] = useState({ up: false, down: false, left: false, right: false, a: false });

  const heartsRef = useRef(maxHearts);
  const invulnUntilRef = useRef(0);
  const briefingUnlockedRef = useRef(false);
  const dialogueOpenRef = useRef(false);
  const relicOpenRef = useRef(false);
  const focusedRef = useRef<RathcroghanFocusedTarget | null>(null);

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
    heartsRef.current = hearts;
    setMusicLowHealth(hearts === 1);
    return () => setMusicLowHealth(false);
  }, [hearts]);

  useEffect(() => {
    dialogueOpenRef.current = activeDialogue !== null;
  }, [activeDialogue]);

  useEffect(() => {
    relicOpenRef.current = relicCardOpen;
  }, [relicCardOpen]);

  const showNotice = useCallback((msg: string, duration = 3000) => {
    setNoticeText(msg);
    if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => setNoticeText(null), duration);
  }, []);

  const locMeta = getRpgLocation('rathcroghan');
  const nextLoc = getRpgLocation('grianan');
  const learningGate = getLearningGate('rathcroghan');

  const handleUnlockBriefing = useCallback(() => {
    briefingUnlockedRef.current = true;
    setBriefingUnlocked(true);
    worldRef.current?.setBriefingUnlocked(true);
    showNotice(learningGate.unlockCheck.successBanner, 3800);
  }, [learningGate.unlockCheck.successBanner, showNotice]);

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, []);

  const performCavernReset = useCallback(
    (bannerMsg: string) => {
      stopSpeech();
      worldRef.current?.resetCavern();
      heartsRef.current = maxHearts;
      invulnUntilRef.current = 0;
      briefingUnlockedRef.current = false;
      setBriefingUnlocked(false);
      setHearts(maxHearts);
      setInvulnActive(false);
      setHurtFlash(false);
      setBossHp(maxBossHp);
      setBossDefeated(false);
      setInCavern(false);
      setBraziersLit([false, false, false]);
      setShieldDownSecs(0);
      setActiveDialogue(null);
      setRelicCardOpen(false);
      focusedRef.current = null;
      setFocusedTarget(null);
      showNotice(bannerMsg, 3400);
    },
    [maxBossHp, maxHearts, showNotice]
  );

  const triggerStaffSwipeVisual = useCallback(() => {
    setStaffSwinging(true);
    if (swingTimerRef.current !== null) window.clearTimeout(swingTimerRef.current);
    swingTimerRef.current = window.setTimeout(() => setStaffSwinging(false), 260);
  }, []);

  const handleActionPress = useCallback(() => {
    // Anti-skip: LearningDialogueBox handles reading delay & Trial Unlock check
    if (relicOpenRef.current || dialogueOpenRef.current) return;

    const world = worldRef.current;
    if (!world) return;
    const target = focusedRef.current;

    // 1. Read glowing mossy Ogham stone tablet
    if (target?.kind === 'tablet' && target.dialogue) {
      playRetroStart(mutedRef.current);
      setActiveDialogue({ targetId: target.id, dialogue: target.dialogue });
      return;
    }

    // Mandatory Learning Gate: keep braziers, boss combat & relic sealed until Oweynagat briefing passes
    if (!briefingUnlockedRef.current) {
      playRetroBump(mutedRef.current);
      showNotice(learningGate.lockedPrompt, 3200);
      return;
    }

    // 2. Light West, North, or East Stone Rune Brazier
    if (target?.kind === 'brazier' && target.brazierIndex !== undefined) {
      const res = world.lightBrazier(target.brazierIndex);
      if (res.newlyLit) {
        setBraziersLit(world.braziersLit);
        if (res.allLit) {
          playRetroStageClear(mutedRef.current);
          setShieldDownSecs(8);
          showNotice('ALL 3 BRAZIERS LIT! SHIELD DOWN — STRIKE NOW! (8 SECONDS)', 3800);
        } else {
          playRetroBeacon(mutedRef.current);
          const remaining = 3 - res.litCount;
          showNotice(
            `${res.litCount} OF 3 RUNE BRAZIERS LIT! LIGHT ${remaining} MORE ${remaining === 1 ? 'BRAZIER' : 'BRAZIERS'} TO SHATTER THE SHIELD!`,
            3200
          );
        }
        focusedRef.current = null;
        setFocusedTarget(null);
      }
      return;
    }

    // 3. Collect spinning 3D Samhain Lantern Relic
    if (target?.kind === 'relic') {
      if (world.collectRelic()) {
        playRetroTorc(mutedRef.current);
        onEarnRelic(locMeta.relicId, 'Samhain Lantern');
        setRelicCardOpen(true);
        focusedRef.current = null;
        setFocusedTarget(null);
      }
      return;
    }

    // 4. Swing Celtic Staff (either focused on Guardian or in the boss cavern!)
    if (target?.kind === 'boss' || (world.playerInCavern && !world.bossDefeated)) {
      triggerStaffSwipeVisual();
      playRetroSwing(mutedRef.current);
      const res = world.attemptStaffStrike();

      if (res.outcome === 'blocked') {
        playRetroBump(mutedRef.current);
        showNotice("THE GUARDIAN'S STONE SHIELD DEFLECTED IT! LIGHT ALL THREE RUNE BRAZIERS FIRST!", 2800);
      } else if (res.outcome === 'hit') {
        playRetroBossHit(mutedRef.current);
        setBossHp(res.remainingHp);
        setShieldDownSecs(0);
        setBraziersLit(world.braziersLit);
        showNotice(
          res.enragedPhase
            ? `DIRECT HIT! ${res.remainingHp} HP LEFT — GUARDIAN SPEEDS UP! LIGHT ALL 3 BRAZIERS FOR THE FINAL BLOW!`
            : `DIRECT HIT! ${res.remainingHp} HP LEFT — SHIELD REFORMED! RE-LIGHT ALL 3 RUNE BRAZIERS!`,
          3400
        );
      } else if (res.outcome === 'defeated') {
        playRetroBossHit(mutedRef.current);
        window.setTimeout(() => playRetroStageClear(mutedRef.current), 180);
        setBossHp(0);
        setBossDefeated(true);
        setShieldDownSecs(0);
        setBraziersLit([true, true, true]);
        showNotice('OTHERWORLD GUARDIAN BANISHED! COLLECT THE SAMHAIN LANTERN IN THE CENTER!', 4500);
      }
    }
  }, [learningGate.lockedPrompt, locMeta.relicId, onEarnRelic, showNotice, triggerStaffSwipeVisual]);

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

  // Mount Three.js 3D Rathcroghan Cavern once, run animation loop, and dispose cleanly on exit!
  useEffect(() => {
    const mountEl = mountRef.current;
    if (!mountEl) return;

    const world = createRathcroghan3DWorld(mountEl, {
      bossMaxHp: maxBossHp,
      hazardSpeedMult: diffConfig.hazardSpeedMult,
    });
    worldRef.current = world;

    let frameId = 0;
    let disposed = false;
    let lastNow = performance.now();
    let elapsed = 0;
    let lastFocusKey = '';
    let lastHudSync = 0;
    let prevInCavern = false;
    let prevShieldSecs = 0;
    let prevInvuln = false;

    const onResize = () => {
      if (!mountEl || disposed) return;
      world.resize(mountEl.clientWidth, mountEl.clientHeight);
    };
    window.addEventListener('resize', onResize);

    // Software-WebGL-safe post-draw pacing helper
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
        const fwd =
          (keysRef.current.up || upPtrs.current.size > 0 ? 1 : 0) -
          (keysRef.current.down || downPtrs.current.size > 0 ? 1 : 0);
        const turn =
          (keysRef.current.left || leftPtrs.current.size > 0 ? 1 : 0) -
          (keysRef.current.right || rightPtrs.current.size > 0 ? 1 : 0);
        const strafe = (keysRef.current.strafeR ? 1 : 0) - (keysRef.current.strafeL ? 1 : 0);

        if (turn !== 0) {
          world.player.yaw += turn * 2.0 * dt;
        }

        if (fwd !== 0 || strafe !== 0) {
          const speed = 3.6;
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
      }

      const playerInvuln = now < invulnUntilRef.current;
      // Keep the Otherworld Guardian & spectral orbs dormant during the calm Briefing Phase!
      const combatPaused = paused || !briefingUnlockedRef.current;
      const events = world.update(dt, elapsed, isMoving, playerInvuln, combatPaused);

      if (events.playerHit && !combatPaused) {
        playRetroHurt(mutedRef.current);
        invulnUntilRef.current = now + 1500;
        setInvulnActive(true);
        setHurtFlash(true);
        if (hurtTimerRef.current !== null) window.clearTimeout(hurtTimerRef.current);
        hurtTimerRef.current = window.setTimeout(() => setHurtFlash(false), 320);

        const nextHearts = Math.max(0, heartsRef.current - 1);
        heartsRef.current = nextHearts;
        setHearts(nextHearts);

        if (nextHearts <= 0) {
          showNotice('OUT OF HEARTS — RESETTING CAVE OF THE CATS!', 1600);
          if (resetTimerRef.current !== null) window.clearTimeout(resetTimerRef.current);
          resetTimerRef.current = window.setTimeout(() => {
            if (!disposed) {
              performCavernReset('CAVERN RESET! USE THE STONE PILLARS FOR COVER & LIGHT ALL 3 BRAZIERS!');
            }
          }, 950);
        } else {
          showNotice('HIT BY SPECTRAL ORB! DUCK BEHIND THE MOSSY STONE PILLARS!', 2200);
        }
      }

      if (events.shieldRestored) {
        playRetroBump(mutedRef.current);
        setBraziersLit([false, false, false]);
        setShieldDownSecs(0);
        showNotice("THE GUARDIAN'S STONE SHIELD REFORMED! LIGHT ALL THREE RUNE BRAZIERS AGAIN!", 2800);
      }

      // Throttled HUD & reticle sync (~12Hz)
      if (now - lastHudSync > 85) {
        lastHudSync = now;

        if (playerInvuln !== prevInvuln) {
          prevInvuln = playerInvuln;
          setInvulnActive(playerInvuln);
        }

        const nowInCavern = world.playerInCavern;
        if (nowInCavern !== prevInCavern) {
          prevInCavern = nowInCavern;
          setInCavern(nowInCavern);
        }

        const curSecs = Math.ceil(world.shieldDownTimeLeft);
        if (curSecs !== prevShieldSecs) {
          prevShieldSecs = curSecs;
          setShieldDownSecs(curSecs);
        }

        if (!paused) {
          const nextFocus = world.getFocusedTarget();
          const key = nextFocus
            ? `${nextFocus.id}|${nextFocus.buttonText}|${nextFocus.label}`
            : '';
          if (key !== lastFocusKey) {
            lastFocusKey = key;
            focusedRef.current = nextFocus;
            setFocusedTarget(nextFocus);
          }
        }
      }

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
      if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
      if (hurtTimerRef.current !== null) window.clearTimeout(hurtTimerRef.current);
      if (swingTimerRef.current !== null) window.clearTimeout(swingTimerRef.current);
      if (resetTimerRef.current !== null) window.clearTimeout(resetTimerRef.current);
      world.dispose();
      worldRef.current = null;
    };
  }, [diffConfig.hazardSpeedMult, maxBossHp, performCavernReset, showNotice]);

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

    world.player.yaw -= dx * 0.0046;
    world.player.pitch = Math.max(-0.56, Math.min(0.68, world.player.pitch - dy * 0.0038));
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

  const handleManualReset = () => {
    playRetroBump(muted);
    performCavernReset(`RETURNED TO THE HILLSIDE CLEFT — ALL ${maxHearts} HEARTS RESTORED!`);
  };

  const hasInteractiveFocus = Boolean(focusedTarget) && !activeDialogue && !relicCardOpen;
  const focusedIsLocked =
    !briefingUnlocked && Boolean(focusedTarget) && focusedTarget!.kind !== 'tablet';
  const actionLabel = activeDialogue
    ? 'NEXT'
    : focusedIsLocked
    ? 'LOCKED'
    : focusedTarget
    ? focusedTarget.buttonText
    : briefingUnlocked && inCavern && !bossDefeated
    ? 'STAFF'
    : 'LOOK';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040814]/90 p-2 sm:p-4 overflow-hidden"
      style={{ fontFamily: nesFont }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="rathcroghan-3d-title"
    >
      <div
        className="relative w-full max-w-[960px] h-[min(88vh,640px)] max-h-[90vh] flex flex-col bg-[#070f24] text-[#fcfcfc] overflow-hidden select-none"
        style={{
          border: '3px solid #fcfcfc',
          outline: '2px solid #b478ff',
          outlineOffset: '-7px',
          boxShadow: '8px 8px 0 #000000',
        }}
      >
        {/* Top Retro HUD Bar (Live Hearts with i-frame blink, Location Name, Reset, Auto-Read, Mute, Exit) */}
        <div className="flex items-center justify-between gap-2 px-3 sm:px-4 py-2 bg-[#000000] border-b-2 border-[#fcfcfc] shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <div
              className={`flex items-center gap-0.5 sm:gap-1 shrink-0 ${invulnActive ? 'animate-pulse opacity-65' : ''}`}
              aria-label={`${hearts} of ${maxHearts} hearts`}
            >
              {Array.from({ length: maxHearts }, (_, i) => (
                <Heart
                  key={i}
                  className={`w-3.5 h-3.5 sm:w-4.5 sm:h-4.5 ${
                    i < hearts
                      ? 'text-[#f0473a] fill-[#f0473a]'
                      : 'text-[#5b2824] fill-[#1a0b0a]'
                  }`}
                />
              ))}
            </div>
            <span className="text-[#5c6470] hidden sm:inline" aria-hidden="true">
              |
            </span>
            <h2
              id="rathcroghan-3d-title"
              className="text-xs sm:text-sm font-bold uppercase tracking-[0.06em] text-[#d6a8ff] truncate"
            >
              {locMeta.title} · 3D CAVE OF THE CATS
            </h2>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleManualReset}
              aria-label="Reset Cave of the Cats"
              title="Reset cavern"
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

        {/* Crisp Objective & Triple Rune Brazier Status Strip */}
        <div
          className={`px-3 py-1 border-b flex flex-wrap items-center justify-between gap-2 text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.04em] shrink-0 ${
            !briefingUnlocked
              ? 'bg-[#2b1f06] border-[#f8cc28] text-[#ffe87c]'
              : 'bg-[#140e29] border-[#4e3882] text-[#dec4ff]'
          }`}
        >
          <span className="truncate">
            {!briefingUnlocked
              ? `★ ${learningGate.stepBanner}`
              : bossDefeated
              ? 'GUARDIAN BANISHED! COLLECT THE SPINNING 3D SAMHAIN LANTERN IN THE CAVERN CENTER!'
              : shieldDownSecs > 0
              ? `SHIELD DOWN (${shieldDownSecs}S) — RUSH IN & PRESS A TO STRIKE WITH YOUR CELTIC STAFF!`
              : 'LIGHT ALL 3 RUNE BRAZIERS TO DROP THE SHIELD, THEN STRIKE THE GUARDIAN!'}
          </span>

          <div className="flex items-center gap-1.5 shrink-0">
            {(['WEST', 'NORTH', 'EAST'] as const).map((side, idx) => {
              const lit = braziersLit[idx];
              return (
                <span
                  key={side}
                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 border text-[9px] sm:text-[10px] ${
                    lit
                      ? 'bg-[#3d2306] border-[#ffbf47] text-[#ffe082]'
                      : 'bg-[#0b1024] border-[#52689c] text-[#8bc9ff]'
                  }`}
                >
                  <Flame className={`w-2.5 h-2.5 ${lit ? 'text-[#ffae2b] fill-[#ffae2b]' : 'text-[#62c8ff]'}`} />
                  <span>{side}</span>
                </span>
              );
            })}
          </div>
        </div>

        {/* Dedicated 3D WebGL Viewport Container (Zero backdrop-filter over WebGL!) */}
        <div
          className="relative flex-1 min-h-0 w-full bg-[#090612] overflow-hidden cursor-grab active:cursor-grabbing"
          style={{ touchAction: 'none' }}
          onPointerDown={handleViewportPointerDown}
          onPointerMove={handleViewportPointerMove}
          onPointerUp={handleViewportPointerUp}
          onPointerCancel={handleViewportPointerUp}
        >
          {/* Isolated WebGL canvas mount */}
          <div ref={mountRef} className="w-full h-full" />

          {/* Top-Center Red Retro Boss HP Bar (visible in cavern while Guardian lives & briefing unlocked) */}
          {briefingUnlocked && inCavern && !bossDefeated && !relicCardOpen && (
            <div className="pointer-events-none absolute top-2.5 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-1">
              <div
                className="bg-[#000000]/92 border-2 border-[#fcfcfc] px-3 py-1.5 flex flex-col items-center gap-1 min-w-[235px] sm:min-w-[270px]"
                style={{ boxShadow: '4px 4px 0 #000000' }}
              >
                <div className="w-full flex items-center justify-between gap-2 text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.06em]">
                  <span className={bossHp <= enragedThreshold ? 'text-[#ff7a96]' : 'text-[#f8cc28]'}>
                    {bossHp <= enragedThreshold
                      ? 'OTHERWORLD GUARDIAN · FINAL PHASE!'
                      : 'OTHERWORLD GUARDIAN'}
                  </span>
                  <span className="text-[#fcfcfc]">
                    {bossHp}/{maxBossHp}
                  </span>
                </div>

                {/* Crisp Red Retro HP Segments (scaled by difficulty: 4 / 6 / 8) */}
                <div
                  className="w-full grid gap-1 h-3"
                  style={{ gridTemplateColumns: `repeat(${maxBossHp}, minmax(0, 1fr))` }}
                >
                  {Array.from({ length: maxBossHp }, (_, i) => (
                    <div
                      key={i}
                      className={`border border-[#fcfcfc]/70 ${
                        i < bossHp ? 'bg-[#e62e2d]' : 'bg-[#2a1114]'
                      }`}
                    />
                  ))}
                </div>

                {/* Shield Status Indicator */}
                {shieldDownSecs > 0 ? (
                  <div className="w-full text-center bg-[#4a2b00] border border-[#f8cc28] px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] text-[#ffe566] animate-pulse">
                    SHIELD DOWN — STRIKE NOW! ({shieldDownSecs}S)
                  </div>
                ) : (
                  <div className="flex items-center gap-1 text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.04em] text-[#a9b8ff]">
                    <Shield className="w-3 h-3 text-[#b478ff]" />
                    <span>STONE SHIELD ACTIVE · LIGHT ALL 3 BRAZIERS</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Brief red damage flash on orb hit */}
          {hurtFlash && (
            <div className="pointer-events-none absolute inset-0 z-10 bg-[#ff2a1f]/38" />
          )}

          {/* Animated 8-Bit Celtic Staff Swipe at Bottom of Screen */}
          {staffSwinging && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex items-end justify-center overflow-hidden h-[200px]">
              <svg
                viewBox="0 0 260 150"
                className="w-[260px] h-[150px] sm:w-[320px] sm:h-[180px]"
                style={{ imageRendering: 'pixelated' }}
              >
                {/* 8-bit golden-cyan energy swipe arc */}
                <path
                  d="M 28 96 Q 130 10 234 78"
                  fill="none"
                  stroke="#ffe46b"
                  strokeWidth="12"
                  strokeLinecap="square"
                />
                <path
                  d="M 42 104 Q 130 26 222 86"
                  fill="none"
                  stroke="#ffffff"
                  strokeWidth="5"
                  strokeLinecap="square"
                />
                {/* Pixel-art Celtic oak staff with bronze spiral tip */}
                <g transform="translate(128, 128) rotate(-32)">
                  <rect x="-8" y="-92" width="16" height="106" fill="#3a200e" />
                  <rect x="-5" y="-90" width="10" height="102" fill="#7c4b25" />
                  <rect x="-3" y="-90" width="4" height="102" fill="#a86d3b" />
                  <rect x="-12" y="-108" width="24" height="18" fill="#c98c28" />
                  <rect x="-8" y="-104" width="16" height="10" fill="#ffe06b" />
                  <rect x="-4" y="-100" width="8" height="4" fill="#ffffff" />
                </g>
              </svg>
            </div>
          )}

          {/* Crisp Center Reticle Dot + Razor-Sharp Contextual Target Prompt */}
          {!activeDialogue && !relicCardOpen && (
            <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
              <div className="relative flex items-center justify-center">
                {focusedTarget && (
                  <div
                    className={`absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap px-2.5 py-1 bg-[#000000]/92 border-2 text-[10px] sm:text-xs font-bold uppercase tracking-[0.05em] ${
                      focusedIsLocked
                        ? 'border-[#ff9b42] text-[#ffd49e]'
                        : focusedTarget.kind === 'boss' && !focusedTarget.bossShielded
                        ? 'border-[#ffae2b] text-[#ffe566]'
                        : 'border-[#c695ff] text-[#f3e6ff]'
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

          {/* Non-blocking status toast (positioned below Boss HP bar when in cavern) */}
          {noticeText && !activeDialogue && !relicCardOpen && (
            <div
              className={`pointer-events-none absolute left-1/2 -translate-x-1/2 z-20 max-w-[92%] bg-[#000000]/92 border-2 border-[#f8cc28] px-3 py-1.5 text-center ${
                inCavern && !bossDefeated ? 'top-[86px] sm:top-[92px]' : 'top-3'
              }`}
            >
              <p className="text-[10px] sm:text-xs font-bold uppercase tracking-[0.04em] text-[#ffe87c]">
                {noticeText}
              </p>
            </div>
          )}

          {/* Surface Pro Touch-First Translucent D-Pad (Bottom-Left) */}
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

          {/* Large Contextual Bottom-Right "A / READ / LIGHT! / STRIKE! / COLLECT" Button */}
          {!relicCardOpen && (
            <div
              className="absolute right-3 bottom-3 sm:right-5 sm:bottom-5 z-20"
              style={{ touchAction: 'none' }}
            >
              <button
                type="button"
                aria-label="Interact or Swing Celtic Staff (A)"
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
                    : focusedTarget?.kind === 'boss' && !focusedTarget.bossShielded
                    ? 'bg-[#c4251c]/95 border-[#ffe066] text-white shadow-[0_0_20px_rgba(255,212,74,0.8)]'
                    : hasInteractiveFocus
                    ? 'bg-[#008c32]/92 border-[#f8cc28] text-white shadow-[0_0_18px_rgba(248,204,40,0.65)]'
                    : inCavern && !bossDefeated
                    ? 'bg-[#3b1c63]/85 border-[#c695ff] text-[#f3e6ff]'
                    : 'bg-[#0c1424]/75 border-[#8a97b0] text-[#b8c4d9]'
                }`}
              >
                <span className="text-2xl sm:text-3xl font-bold leading-none">A</span>
                <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.04em] mt-0.5">
                  {actionLabel}
                </span>
              </button>
            </div>
          )}

          {/* Anti-Skip Learning Gate Ogham Stone Tablet & Trial Unlock Box */}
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
                  <RelicPixelIcon locationId="rathcroghan" className="w-16 h-16" />
                </div>

                <h3
                  className="mt-3 text-lg sm:text-xl font-bold uppercase tracking-[0.06em]"
                  style={{ color: locMeta.relicAccent }}
                >
                  SAMHAIN LANTERN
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
