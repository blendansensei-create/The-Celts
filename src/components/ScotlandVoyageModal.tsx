import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Heart, Volume2, VolumeX, X } from 'lucide-react';
import { ScottishShoreRpg } from './scotland/ScottishShoreRpg';
import {
  playRetroHurt,
  playRetroStart,
} from '../utils/retroAudio';
import { setMusicLowHealth } from '../utils/chiptuneEngine';
import { NowPlayingLabel } from './NowPlayingLabel';
import {
  PlayerAvatar,
  getCloakColorSpec,
  getHairColorSpec,
  getOutfitTypeSpec,
  getSkinToneSpec,
} from '../data/avatarConfig';
import { AutoReadToggleButton, ReadAloudButton } from './AutoReadToggleButton';
import { speakText, stopSpeech } from '../utils/speechAccessibility';
import { DIALOGUE_BODY_FONT } from '../utils/readableText';

interface ScotlandVoyageModalProps {
  avatar: PlayerAvatar;
  muted: boolean;
  autoRead: boolean;
  alreadyEarned: boolean;
  onToggleMute: () => void;
  onToggleAutoRead: () => void;
  onEarnVoyagerBadge: () => void;
  onLaunchCelticDash: () => void;
  onClose: () => void;
}

type VoyageStage = 'crossing_ready' | 'crossing' | 'crossing_restarting' | 'shore';

const SEA_W = 400;
const SEA_H = 225;
const VOYAGE_SECONDS = 15;
const WATER_TOP = 54;
const WATER_BOTTOM = SEA_H - 18;

interface SeaHazard {
  x: number;
  y: number;
  baseY: number;
  w: number;
  h: number;
  vx: number;
  kind: 'wave' | 'rock' | 'serpent';
  phase: number;
  hit: boolean;
}

const nesFont = '"Courier New", Consolas, "Lucida Console", monospace';

export function ScotlandVoyageModal({
  avatar,
  muted,
  autoRead,
  alreadyEarned,
  onToggleMute,
  onToggleAutoRead,
  onEarnVoyagerBadge,
  onLaunchCelticDash,
  onClose,
}: ScotlandVoyageModalProps) {
  const [stage, setStage] = useState<VoyageStage>('crossing_ready');
  const [crossingAttempt, setCrossingAttempt] = useState(0);
  const [hearts, setHearts] = useState(3);
  const [elapsedSec, setElapsedSec] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const restartTimerRef = useRef<number | null>(null);
  const mutedRef = useRef(muted);
  const avatarRef = useRef(avatar);
  const stageRef = useRef<VoyageStage>('crossing_ready');

  // Multi-touch pointer sets (Surface Pro friendly D-pad)
  const upSet = useRef<Set<number>>(new Set());
  const downSet = useRef<Set<number>>(new Set());
  const leftSet = useRef<Set<number>>(new Set());
  const rightSet = useRef<Set<number>>(new Set());
  const keyState = useRef({ up: false, down: false, left: false, right: false });
  const [btnActive, setBtnActive] = useState({ up: false, down: false, left: false, right: false });

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    avatarRef.current = avatar;
  }, [avatar]);

  useEffect(() => {
    stageRef.current = stage;
  }, [stage]);

  useEffect(() => {
    setMusicLowHealth(hearts === 1);
    return () => setMusicLowHealth(false);
  }, [hearts]);

  useEffect(() => {
    return () => {
      stopSpeech();
      if (restartTimerRef.current !== null) {
        window.clearTimeout(restartTimerRef.current);
      }
    };
  }, []);

  const crossingIntroSpeech =
    'Stage 1: North Channel Crossing. Steer your leather currach from Antrim to Scotland for 15 seconds! Dodge waves, sea rocks, and the playful sea serpent.';

  useEffect(() => {
    if (!autoRead || stage !== 'crossing_ready') return;
    speakText(crossingIntroSpeech);
    return () => stopSpeech();
  }, [autoRead, stage]);

  const clearInputs = () => {
    upSet.current.clear();
    downSet.current.clear();
    leftSet.current.clear();
    rightSet.current.clear();
    setBtnActive({ up: false, down: false, left: false, right: false });
  };

  // Keyboard support for Stage 1 crossing
  useEffect(() => {
    if (stage === 'shore') return;
    const onDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
      }
      if (e.code === 'ArrowUp' || e.code === 'KeyW') keyState.current.up = true;
      if (e.code === 'ArrowDown' || e.code === 'KeyS') keyState.current.down = true;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keyState.current.left = true;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') keyState.current.right = true;
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowUp' || e.code === 'KeyW') keyState.current.up = false;
      if (e.code === 'ArrowDown' || e.code === 'KeyS') keyState.current.down = false;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keyState.current.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') keyState.current.right = false;
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, [stage]);

  // Stage 1: 60fps Canvas North Channel boat crossing (always cancels rAF cleanly!)
  useEffect(() => {
    if (stage !== 'crossing_ready' && stage !== 'crossing' && stage !== 'crossing_restarting') {
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const boat = {
      x: 48,
      y: Math.round((WATER_TOP + WATER_BOTTOM) / 2) - 9,
      w: 28,
      h: 16,
      hearts: 3,
      invuln: 0,
    };

    const hazards: SeaHazard[] = [];
    let spawnTimer = 0.7;
    let time = 0;
    let voyageElapsed = 0;
    let lastHudUpdate = 0;
    let lastNow = performance.now();

    const spawnHazard = () => {
      const roll = Math.random();
      const laneY = WATER_TOP + 12 + Math.random() * (WATER_BOTTOM - WATER_TOP - 32);
      if (roll < 0.4) {
        hazards.push({
          x: SEA_W + 18,
          y: laneY,
          baseY: laneY,
          w: 22,
          h: 12,
          vx: -84 - Math.random() * 22,
          kind: 'wave',
          phase: Math.random() * 6,
          hit: false,
        });
      } else if (roll < 0.76) {
        hazards.push({
          x: SEA_W + 18,
          y: laneY,
          baseY: laneY,
          w: 22,
          h: 18,
          vx: -72 - Math.random() * 18,
          kind: 'rock',
          phase: 0,
          hit: false,
        });
      } else {
        hazards.push({
          x: SEA_W + 24,
          y: laneY,
          baseY: laneY,
          w: 32,
          h: 14,
          vx: -94 - Math.random() * 20,
          kind: 'serpent',
          phase: Math.random() * 6,
          hit: false,
        });
      }
    };

    const drawCurrach = (bx: number, by: number, bobY: number, invuln: number, t: number) => {
      if (invuln > 0 && Math.floor(invuln * 14) % 2 === 0) return;
      const x = Math.round(bx);
      const y = Math.round(by + bobY);

      // Emerald mast sail
      ctx.fillStyle = '#4a2b12';
      ctx.fillRect(x + 12, y - 9, 2, 12);
      ctx.fillStyle = '#008c32';
      ctx.fillRect(x + 14, y - 8, 9, 6);
      ctx.fillStyle = '#38c044';
      ctx.fillRect(x + 15, y - 7, 6, 3);
      ctx.fillStyle = '#f8cc28';
      ctx.fillRect(x + 17, y - 6, 2, 2);

      // Custom Celtic adventurer passenger inside the currach
      const av = avatarRef.current;
      const skin = getSkinToneSpec(av.skinTone);
      const hair = getHairColorSpec(av.hairColor);
      const cloak = getCloakColorSpec(av.cloakColor);
      const outfit = getOutfitTypeSpec(av.outfitType);

      // Dark pixel outline behind passenger
      ctx.fillStyle = '#12100e';
      ctx.fillRect(x + 4, y - 7, 8, 11);
      // Cloak & outfit shoulders
      ctx.fillStyle = cloak.base;
      ctx.fillRect(x + 5, y - 1, 6, 5);
      ctx.fillStyle = outfit.primary;
      ctx.fillRect(x + 7, y, 3, 4);
      ctx.fillStyle = '#f8cc28';
      ctx.fillRect(x + 8, y - 1, 2, 1);
      // Face & eye
      ctx.fillStyle = skin.base;
      ctx.fillRect(x + 7, y - 5, 4, 4);
      ctx.fillStyle = '#12100e';
      ctx.fillRect(x + 9, y - 4, 1, 1);
      // Hair crown & chosen style tail
      ctx.fillStyle = hair.base;
      ctx.fillRect(x + 5, y - 6, 6, 2);
      ctx.fillRect(x + 5, y - 5, 2, av.hairStyle === 'short' ? 2 : 4);
      if (av.hairStyle === 'long') {
        ctx.fillStyle = hair.shadow;
        ctx.fillRect(x + 4, y - 2, 2, 5);
      } else if (av.hairStyle === 'braids') {
        ctx.fillStyle = hair.shadow;
        ctx.fillRect(x + 5, y - 1, 2, 3);
        ctx.fillStyle = '#f8cc28';
        ctx.fillRect(x + 5, y + 1, 2, 1);
      } else if (av.hairStyle === 'medium') {
        ctx.fillStyle = hair.shadow;
        ctx.fillRect(x + 5, y - 2, 2, 2);
      }

      // Leather currach hull
      ctx.fillStyle = '#12100e';
      ctx.fillRect(x, y + 3, 28, 7);
      ctx.fillRect(x + 3, y + 9, 22, 3);
      ctx.fillStyle = '#7c441c';
      ctx.fillRect(x + 2, y + 4, 24, 5);
      ctx.fillRect(x + 5, y + 8, 18, 3);
      ctx.fillStyle = '#a86230';
      ctx.fillRect(x + 3, y + 5, 22, 2);

      // Animated wooden oar dip
      const oarShift = Math.floor(t * 9) % 2 === 0 ? 0 : 2;
      ctx.fillStyle = '#e0b878';
      ctx.fillRect(x + 11, y + 7, 7, 2);
      ctx.fillStyle = '#c4944e';
      ctx.fillRect(x + 9 - oarShift, y + 9, 4, 4);

      // Crisp white pixel wake behind boat
      ctx.fillStyle = '#fcfcfc';
      ctx.fillRect(x - 6, y + 9, 5, 2);
      ctx.fillRect(x - 11 - oarShift, y + 11, 5, 2);
    };

    const drawHazard = (h: SeaHazard, t: number) => {
      const x = Math.round(h.x);
      const y = Math.round(h.y);
      if (h.kind === 'wave') {
        ctx.fillStyle = '#0b3859';
        ctx.fillRect(x + 2, y + 5, 18, 7);
        ctx.fillStyle = '#2d93bd';
        ctx.fillRect(x, y + 3, 22, 6);
        ctx.fillStyle = '#fcfcfc';
        ctx.fillRect(x + 2, y, 12, 3);
        ctx.fillRect(x + 14, y + 2, 6, 3);
      } else if (h.kind === 'rock') {
        ctx.fillStyle = '#1d2024';
        ctx.fillRect(x + 2, y + 6, 18, 12);
        ctx.fillRect(x + 6, y + 2, 10, 6);
        ctx.fillRect(x + 9, y, 4, 3);
        ctx.fillStyle = '#687078';
        ctx.fillRect(x + 4, y + 7, 14, 10);
        ctx.fillRect(x + 7, y + 3, 8, 5);
        ctx.fillStyle = '#9aa4ad';
        ctx.fillRect(x + 5, y + 7, 6, 6);
        ctx.fillRect(x + 8, y + 3, 3, 3);
        // Sea spray rim at rock base
        ctx.fillStyle = '#dff7ff';
        ctx.fillRect(x, y + 16, 22, 2);
      } else {
        // Playful bobbing emerald sea serpent
        const wag = Math.floor(t * 7 + h.phase) % 2 === 0 ? 0 : 2;
        ctx.fillStyle = '#0b3022';
        ctx.fillRect(x + 2, y + 1, 8, 9);
        ctx.fillRect(x + 10, y + 5 - wag, 10, 7);
        ctx.fillRect(x + 20, y + 3 + wag, 10, 7);
        ctx.fillStyle = '#26a662';
        ctx.fillRect(x + 3, y + 2, 6, 7);
        ctx.fillRect(x + 11, y + 6 - wag, 8, 5);
        ctx.fillRect(x + 21, y + 4 + wag, 8, 5);
        // Bright ridge fin & playful eye
        ctx.fillStyle = '#f8cc28';
        ctx.fillRect(x + 14, y + 3 - wag, 3, 3);
        ctx.fillRect(x + 24, y + 1 + wag, 3, 3);
        ctx.fillStyle = '#fcfcfc';
        ctx.fillRect(x + 4, y + 3, 3, 3);
        ctx.fillStyle = '#12100e';
        ctx.fillRect(x + 4, y + 4, 2, 2);
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      time += dt;

      const isPlaying = stageRef.current === 'crossing';

      if (isPlaying) {
        voyageElapsed = Math.min(VOYAGE_SECONDS, voyageElapsed + dt);
        if (boat.invuln > 0) boat.invuln = Math.max(0, boat.invuln - dt);

        // Steer currach with D-pad or Arrow keys / WASD
        const moveUp = keyState.current.up || upSet.current.size > 0;
        const moveDown = keyState.current.down || downSet.current.size > 0;
        const moveLeft = keyState.current.left || leftSet.current.size > 0;
        const moveRight = keyState.current.right || rightSet.current.size > 0;
        const speedY = 128;
        const speedX = 114;

        if (moveUp && !moveDown) boat.y -= speedY * dt;
        if (moveDown && !moveUp) boat.y += speedY * dt;
        if (moveLeft && !moveRight) boat.x -= speedX * dt;
        if (moveRight && !moveLeft) boat.x += speedX * dt;

        boat.y = Math.max(WATER_TOP, Math.min(WATER_BOTTOM - boat.h, boat.y));
        boat.x = Math.max(14, Math.min(SEA_W - 110, boat.x));

        // Spawn steady readable stream until final 1.2s arrival
        if (voyageElapsed < VOYAGE_SECONDS - 1.2) {
          spawnTimer -= dt;
          if (spawnTimer <= 0) {
            spawnHazard();
            spawnTimer = 0.72 + Math.random() * 0.42;
          }
        }

        // Update hazards & forgiving inner hitbox collision
        for (let i = hazards.length - 1; i >= 0; i--) {
          const h = hazards[i];
          h.x += h.vx * dt;
          if (h.kind === 'serpent') {
            h.y = h.baseY + Math.sin(time * 5 + h.phase) * 7;
          }
          if (h.x + h.w < -20) {
            hazards.splice(i, 1);
            continue;
          }

          if (
            !h.hit &&
            boat.invuln <= 0 &&
            boat.x + 4 < h.x + h.w - 3 &&
            boat.x + boat.w - 4 > h.x + 3 &&
            boat.y + 3 < h.y + h.h - 3 &&
            boat.y + boat.h - 2 > h.y + 3
          ) {
            h.hit = true;
            boat.hearts -= 1;
            boat.invuln = 1.5;
            playRetroHurt(mutedRef.current);
            setHearts(boat.hearts);
            if (boat.hearts <= 0) {
              stageRef.current = 'crossing_restarting';
              setStage('crossing_restarting');
              clearInputs();
              if (restartTimerRef.current !== null) {
                window.clearTimeout(restartTimerRef.current);
              }
              restartTimerRef.current = window.setTimeout(() => {
                setHearts(3);
                setElapsedSec(0);
                setCrossingAttempt((n) => n + 1);
                stageRef.current = 'crossing';
                setStage('crossing');
              }, 950);
            }
          }
        }

        // Reached Scottish shore after 15 seconds!
        if (voyageElapsed >= VOYAGE_SECONDS) {
          playRetroStart(mutedRef.current);
          clearInputs();
          setElapsedSec(VOYAGE_SECONDS);
          setHearts(3);
          stageRef.current = 'shore';
          setStage('shore');
          return;
        }

        if (now - lastHudUpdate > 100) {
          lastHudUpdate = now;
          setElapsedSec(voyageElapsed);
        }
      }

      // ================= RENDER RETRO NES NORTH CHANNEL =================
      // Solid banded sky (zero glossy gradients)
      ctx.fillStyle = '#18345c';
      ctx.fillRect(0, 0, SEA_W, 20);
      ctx.fillStyle = '#2d5c8c';
      ctx.fillRect(0, 20, SEA_W, 18);
      ctx.fillStyle = '#5287b5';
      ctx.fillRect(0, 38, SEA_W, 16);

      // Little twinkling sky stars
      ctx.fillStyle = '#fff5b8';
      ctx.fillRect(42, 10, 2, 2);
      ctx.fillRect(160, 8, 2, 2);
      ctx.fillRect(284, 14, 2, 2);
      ctx.fillRect(352, 9, 2, 2);

      // Approaching Scottish coastline & broch silhouette in final 3.5 seconds!
      const landShift = Math.max(0, (VOYAGE_SECONDS - voyageElapsed) * 32);
      if (landShift < 120) {
        const lx = Math.round(SEA_W - 64 + landShift);
        ctx.fillStyle = '#4c5257';
        ctx.fillRect(lx, 36, 90, 20);
        ctx.fillStyle = '#2a753a';
        ctx.fillRect(lx + 4, 34, 86, 6);
        // Distant broch silhouette on cliff
        ctx.fillStyle = '#73797d';
        ctx.fillRect(lx + 24, 12, 22, 24);
        ctx.fillStyle = '#f8a028';
        ctx.fillRect(lx + 33, 24, 4, 6);
      }

      // Flat retro North Channel water bands
      ctx.fillStyle = '#114d75';
      ctx.fillRect(0, WATER_TOP - 4, SEA_W, SEA_H - (WATER_TOP - 4));
      ctx.fillStyle = '#1b6d9e';
      ctx.fillRect(0, WATER_TOP, SEA_W, 20);

      // Scrolling pixel wave dashes
      const dashShift = Math.round(time * 58) % 32;
      ctx.fillStyle = '#5ec4e8';
      for (let row = 0; row < 5; row++) {
        const wy = WATER_TOP + 10 + row * 32;
        for (let wx = -32; wx < SEA_W + 32; wx += 32) {
          ctx.fillRect(wx - dashShift + (row % 2) * 16, wy, 10, 2);
        }
      }

      // Draw hazards & our bobbing currach
      for (const h of hazards) {
        drawHazard(h, time);
      }
      drawCurrach(boat.x, boat.y, Math.sin(time * 6) * 2, boat.invuln, time);

      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [stage, crossingAttempt]);

  // Multi-touch safe pointer binders for the on-screen D-pad
  const bindDir = (
    setRef: React.MutableRefObject<Set<number>>,
    field: 'up' | 'down' | 'left' | 'right'
  ) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture?.(e.pointerId);
      setRef.current.add(e.pointerId);
      setBtnActive((prev) => ({ ...prev, [field]: true }));
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      setRef.current.delete(e.pointerId);
      if (setRef.current.size === 0) setBtnActive((prev) => ({ ...prev, [field]: false }));
    },
    onPointerCancel: (e: React.PointerEvent<HTMLButtonElement>) => {
      setRef.current.delete(e.pointerId);
      if (setRef.current.size === 0) setBtnActive((prev) => ({ ...prev, [field]: false }));
    },
    onLostPointerCapture: (e: React.PointerEvent<HTMLButtonElement>) => {
      setRef.current.delete(e.pointerId);
      if (setRef.current.size === 0) setBtnActive((prev) => ({ ...prev, [field]: false }));
    },
  });

  const handleStartCrossing = () => {
    stopSpeech();
    playRetroStart(muted);
    clearInputs();
    setHearts(3);
    setElapsedSec(0);
    setCrossingAttempt((n) => n + 1);
    setStage('crossing');
  };

  const progressPct = Math.min(100, Math.round((elapsedSec / VOYAGE_SECONDS) * 100));
  const secondsLeft = Math.max(0, Math.ceil(VOYAGE_SECONDS - elapsedSec));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040814]/88 p-2 sm:p-4 overflow-hidden"
      style={{ fontFamily: nesFont }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="scotland-modal-title"
    >
      <div
        className="relative w-full max-w-[840px] max-h-[90vh] flex flex-col bg-[#070f24] text-[#fcfcfc] overflow-hidden select-none"
        style={{
          border: '3px solid #fcfcfc',
          outline: '2px solid #f8cc28',
          outlineOffset: '-7px',
          boxShadow: '8px 8px 0 #000000',
        }}
      >
        {/* Strict NES Header Bar */}
        <div className="flex items-center justify-between gap-2 px-4 py-2 bg-[#000000] border-b-2 border-[#fcfcfc] shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="text-[11px] sm:text-sm font-bold uppercase tracking-[0.06em] text-[#f8cc28] truncate"
              id="scotland-modal-title"
            >
              {stage === 'shore'
                ? 'STAGE 2: SCOTTISH SHORE (DÁL RIATA)'
                : 'STAGE 1: VOYAGE TO SCOTLAND (DÁL RIATA)'}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {/* 3-Heart HUD visible across both Sea Crossing & Scottish Shore RPG */}
            <div className="flex items-center gap-1" aria-label={`${hearts} of 3 hearts`}>
              {[0, 1, 2].map((i) => (
                <Heart
                  key={i}
                  className={`w-4 h-4 ${i < hearts ? 'text-[#f0473a] fill-[#f0473a]' : 'text-[#444] fill-transparent'}`}
                />
              ))}
            </div>

            <NowPlayingLabel muted={muted} />
            <AutoReadToggleButton autoRead={autoRead} onToggle={onToggleAutoRead} compact />
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute sound' : 'Mute sound'}
              className="w-8 h-8 bg-[#182238] hover:bg-[#243454] border-2 border-[#fcfcfc] flex items-center justify-center text-[#fcfcfc] cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4 text-[#ff8888]" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => {
                stopSpeech();
                onClose();
              }}
              aria-label="Close Scotland Voyage"
              className="w-8 h-8 bg-[#4a1814] hover:bg-[#73231d] border-2 border-[#fcfcfc] flex items-center justify-center text-[#fcfcfc] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body (Zero Scrolling inside max-h-[90vh]) */}
        <div className="relative flex-1 min-h-0 flex flex-col justify-between overflow-hidden">
          {/* ==================== STAGE 1: 15-SEC BOAT CROSSING ==================== */}
          {(stage === 'crossing_ready' || stage === 'crossing' || stage === 'crossing_restarting') && (
            <div className="relative flex flex-col items-center justify-center flex-1 min-h-0 bg-[#0b233b]">
              {/* Top Sea Progress Bar */}
              <div className="w-full px-4 py-1.5 bg-[#000000] border-b-2 border-[#5ec4e8] flex items-center gap-3 text-[10px] sm:text-xs font-bold uppercase tracking-[0.06em]">
                <span className="text-[#7dff8e] shrink-0">ANTRIM</span>
                <div className="flex-1 h-3 bg-[#1c2638] border-2 border-[#fcfcfc]">
                  <div
                    className="h-full bg-[#f8cc28]"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <span className="text-[#8cd6ff] shrink-0">SCOTLAND</span>
                <span className="text-[#ffe37d] tabular-nums shrink-0 w-8 text-right">{secondsLeft}S</span>
              </div>

              {/* Crisp Pixelated 60fps Sea Canvas */}
              <div className="relative w-full flex-1 min-h-0 flex items-center justify-center bg-[#081d30] p-1">
                <canvas
                  ref={canvasRef}
                  width={SEA_W}
                  height={SEA_H}
                  style={{ imageRendering: 'pixelated' }}
                  className="block w-full max-h-[calc(90vh-140px)] aspect-[16/9] object-contain border-2 border-[#fcfcfc]"
                />

                {/* Surface Pro Touch-First Bottom-Left On-Screen D-Pad */}
                {stage === 'crossing' && (
                  <div
                    className="absolute left-3 bottom-3 z-20 grid grid-cols-3 grid-rows-3 gap-1 w-[138px] h-[138px] sm:w-[152px] sm:h-[152px]"
                    style={{ touchAction: 'none' }}
                    aria-label="Boat steering D-pad"
                  >
                    <div />
                    <button
                      type="button"
                      aria-label="Steer Up"
                      style={{ touchAction: 'none' }}
                      {...bindDir(upSet, 'up')}
                      className={`border-2 flex items-center justify-center cursor-pointer ${
                        btnActive.up
                          ? 'bg-[#f8cc28] border-white text-black'
                          : 'bg-[#000000]/72 border-[#fcfcfc] text-white'
                      }`}
                    >
                      <ArrowUp className="w-6 h-6" strokeWidth={3} />
                    </button>
                    <div />

                    <button
                      type="button"
                      aria-label="Steer Left"
                      style={{ touchAction: 'none' }}
                      {...bindDir(leftSet, 'left')}
                      className={`border-2 flex items-center justify-center cursor-pointer ${
                        btnActive.left
                          ? 'bg-[#f8cc28] border-white text-black'
                          : 'bg-[#000000]/72 border-[#fcfcfc] text-white'
                      }`}
                    >
                      <ArrowLeft className="w-6 h-6" strokeWidth={3} />
                    </button>
                    <div className="bg-[#000000]/55 border-2 border-[#5a6a7d] flex items-center justify-center">
                      <span className="w-2.5 h-2.5 bg-[#f8cc28]" />
                    </div>
                    <button
                      type="button"
                      aria-label="Steer Right"
                      style={{ touchAction: 'none' }}
                      {...bindDir(rightSet, 'right')}
                      className={`border-2 flex items-center justify-center cursor-pointer ${
                        btnActive.right
                          ? 'bg-[#f8cc28] border-white text-black'
                          : 'bg-[#000000]/72 border-[#fcfcfc] text-white'
                      }`}
                    >
                      <ArrowRight className="w-6 h-6" strokeWidth={3} />
                    </button>

                    <div />
                    <button
                      type="button"
                      aria-label="Steer Down"
                      style={{ touchAction: 'none' }}
                      {...bindDir(downSet, 'down')}
                      className={`border-2 flex items-center justify-center cursor-pointer ${
                        btnActive.down
                          ? 'bg-[#f8cc28] border-white text-black'
                          : 'bg-[#000000]/72 border-[#fcfcfc] text-white'
                      }`}
                    >
                      <ArrowDown className="w-6 h-6" strokeWidth={3} />
                    </button>
                    <div />
                  </div>
                )}

                {/* Ready Overlay */}
                {stage === 'crossing_ready' && (
                  <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/58 p-3">
                    <div
                      className="w-full max-w-[500px] bg-[#000000] px-5 py-4 text-center"
                      style={{
                        border: '2px solid #fcfcfc',
                        outline: '2px solid #fcfcfc',
                        outlineOffset: '-6px',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs sm:text-sm font-bold uppercase text-[#f8cc28]">
                          STAGE 1: NORTH CHANNEL CROSSING
                        </p>
                        <ReadAloudButton text={crossingIntroSpeech} size="sm" />
                      </div>
                      <p
                        className="mt-2.5 text-[18px] font-medium leading-[1.5] text-[#fcfcfc]"
                        style={{ fontFamily: DIALOGUE_BODY_FONT }}
                      >
                        Steer your leather currach from Antrim to Scotland for 15 seconds! Dodge waves, sea rocks, and the playful sea serpent.
                      </p>
                      <p
                        className="mt-1.5 text-sm font-semibold text-[#8cd6ff]"
                        style={{ fontFamily: DIALOGUE_BODY_FONT }}
                      >
                        Use the on-screen D-pad or Arrow keys / WASD.
                      </p>
                      <button
                        type="button"
                        onClick={handleStartCrossing}
                        className="mt-4 min-h-[48px] px-7 bg-[#007c2c] hover:bg-[#009c38] border-2 border-[#fcfcfc] text-[#fcfcfc] text-sm font-bold uppercase tracking-[0.08em] cursor-pointer"
                      >
                        ▶ SET SAIL!
                      </button>
                    </div>
                  </div>
                )}

                {/* Clean Auto-Restart Flash Banner when all 3 hearts are lost */}
                {stage === 'crossing_restarting' && (
                  <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/68 p-3">
                    <div
                      className="w-full max-w-[400px] bg-[#000000] px-5 py-4 text-center"
                      style={{
                        border: '2px solid #fcfcfc',
                        outline: '2px solid #f0473a',
                        outlineOffset: '-6px',
                      }}
                    >
                      <p className="text-base font-bold uppercase text-[#f8cc28]">
                        ROUGH NORTH CHANNEL WAVES!
                      </p>
                      <p className="mt-2 text-xs font-bold uppercase text-[#fcfcfc]">
                        RESTARTING 15-SECOND CROSSING WITH 3 FRESH HEARTS...
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ==================== STAGE 2: TOP-DOWN SCOTTISH SHORE RPG ==================== */}
          {stage === 'shore' && (
            <ScottishShoreRpg
              muted={muted}
              autoRead={autoRead}
              alreadyEarned={alreadyEarned}
              onHeartsChange={setHearts}
              onEarnVoyagerBadge={onEarnVoyagerBadge}
              onEnterCelticDash={() => {
                stopSpeech();
                onLaunchCelticDash();
              }}
              onReturnToMap={() => {
                stopSpeech();
                onClose();
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
