import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Heart, Volume2, VolumeX, X } from 'lucide-react';
import {
  ChieftainPortrait,
  PictishSymbolIcon,
  PictishSymbolId,
  ScottishBrochScene,
  VoyagerBadgeIcon,
} from './ScotlandPixelArt';
import {
  playRetroBump,
  playRetroHurt,
  playRetroStageClear,
  playRetroStart,
  playRetroTorc,
} from '../utils/retroAudio';

interface ScotlandVoyageModalProps {
  muted: boolean;
  alreadyEarned: boolean;
  onToggleMute: () => void;
  onEarnVoyagerBadge: () => void;
  onClose: () => void;
}

type VoyageStage = 'crossing_ready' | 'crossing' | 'crossing_lost' | 'dialogue' | 'stone' | 'reward';

const SEA_W = 400;
const SEA_H = 225;
const VOYAGE_SECONDS = 15;
const WATER_TOP = 54;
const WATER_BOTTOM = SEA_H - 18;

const DIALOGUE_SCREENS: Array<{ speaker: string; title: string; text: string }> = [
  {
    speaker: 'CHIEF CONALL',
    title: 'KINGDOM OF DÁL RIATA',
    text: 'CEAD MILE FAILTE! IRISH CELTS FROM ANTRIM — CALLED THE SCOTTI — SAILED HERE IN LEATHER CURRACHS. THEY BROUGHT DÁL RIATA, GAELIC, AND GAVE SCOTLAND ITS NAME!',
  },
  {
    speaker: 'CHIEF CONALL',
    title: "FINGAL'S CAVE",
    text: "OUR SHORES SHARE THE SAME STONE! THE GIANT'S CAUSEWAY IN ANTRIM DIPS BENEATH THE SEA AND RISES AGAIN AS FINGAL'S CAVE IN SCOTLAND.",
  },
  {
    speaker: 'CHIEF CONALL',
    title: 'ROUNDHOUSES & BROCHS',
    text: 'BOTH PEOPLES WORE GOLD TORCS AND SPOKE CELTIC TONGUES. IN IRELAND YOU BUILT THATCHED ROUNDHOUSES — HERE WE BUILD TALL, HOLLOW STONE BROCHS AGAINST FIERCE NORTHERN WINDS!',
  },
];

const STONE_CLUES: Array<{
  answer: PictishSymbolId;
  label: string;
  clue: string;
}> = [
  {
    answer: 'salmon',
    label: 'SALMON',
    clue: 'CARVE 1/3: "I LEAP UP ICY HIGHLAND RIVERS!"',
  },
  {
    answer: 'crescent',
    label: 'CRESCENT & V-ROD',
    clue: 'CARVE 2/3: "A CURVED MOON CROSSED BY A V-ARROW!"',
  },
  {
    answer: 'doubledisc',
    label: 'DOUBLE DISC',
    clue: 'CARVE 3/3: "TWO LINKED CIRCLES LIKE TWIN SHIELDS!"',
  },
];

const SYMBOL_CHOICES: Array<{ id: PictishSymbolId; name: string }> = [
  { id: 'salmon', name: 'SALMON' },
  { id: 'crescent', name: 'CRESCENT' },
  { id: 'doubledisc', name: 'DOUBLE DISC' },
  { id: 'serpent', name: 'SERPENT' },
];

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
  muted,
  alreadyEarned,
  onToggleMute,
  onEarnVoyagerBadge,
  onClose,
}: ScotlandVoyageModalProps) {
  const [stage, setStage] = useState<VoyageStage>('crossing_ready');
  const [hearts, setHearts] = useState(3);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [dialogueIdx, setDialogueIdx] = useState(0);
  const [carved, setCarved] = useState<PictishSymbolId[]>([]);
  const [wrongShakeId, setWrongShakeId] = useState<PictishSymbolId | null>(null);
  const [stoneMessage, setStoneMessage] = useState<string | null>(null);
  const [blinkOn, setBlinkOn] = useState(true);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const rewardTimerRef = useRef<number | null>(null);
  const mutedRef = useRef(muted);
  const stageRef = useRef<VoyageStage>('crossing_ready');

  // Multi-touch pointer sets (Surface Pro friendly)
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
    stageRef.current = stage;
  }, [stage]);

  useEffect(() => {
    const t = window.setInterval(() => setBlinkOn((b) => !b), 460);
    return () => {
      window.clearInterval(t);
      if (rewardTimerRef.current !== null) {
        window.clearTimeout(rewardTimerRef.current);
      }
    };
  }, []);

  // Keyboard support for Stage 1 crossing
  useEffect(() => {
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
  }, []);

  // Stage 1: 60fps Canvas North Channel boat crossing (always cancels rAF cleanly!)
  useEffect(() => {
    if (stage !== 'crossing_ready' && stage !== 'crossing') {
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
          vx: -86 - Math.random() * 24,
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
          vx: -74 - Math.random() * 18,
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
          vx: -96 - Math.random() * 22,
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

      // Tiny cute red-haired Celtic passenger
      ctx.fillStyle = '#d83808';
      ctx.fillRect(x + 6, y - 4, 5, 4);
      ctx.fillStyle = '#fcd8a8';
      ctx.fillRect(x + 8, y - 2, 3, 2);
      ctx.fillStyle = '#007c2c';
      ctx.fillRect(x + 6, y, 5, 4);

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
        // Playful bobbing emerald sea serpent!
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

        // Steer currach (smooth & forgiving for P6 tablets)
        const moveUp = keyState.current.up || upSet.current.size > 0;
        const moveDown = keyState.current.down || downSet.current.size > 0;
        const moveLeft = keyState.current.left || leftSet.current.size > 0;
        const moveRight = keyState.current.right || rightSet.current.size > 0;
        const speedY = 126;
        const speedX = 112;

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
              stageRef.current = 'crossing_lost';
              setStage('crossing_lost');
            }
          }
        }

        // Reached Scottish shore after 15 seconds!
        if (voyageElapsed >= VOYAGE_SECONDS) {
          playRetroStart(mutedRef.current);
          setElapsedSec(VOYAGE_SECONDS);
          stageRef.current = 'dialogue';
          setStage('dialogue');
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

      // Little twinkling sky stars & chunky clouds
      ctx.fillStyle = '#fff5b8';
      ctx.fillRect(42, 10, 2, 2);
      ctx.fillRect(160, 8, 2, 2);
      ctx.fillRect(284, 14, 2, 2);
      ctx.fillRect(352, 9, 2, 2);

      // Approaching Scottish coastline & broch silhouette in final 3 seconds!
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
  }, [stage]);

  // Multi-touch safe pointer binders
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
    playRetroStart(muted);
    setHearts(3);
    setElapsedSec(0);
    setStage('crossing');
  };

  const handleNextDialogue = () => {
    playRetroBump(muted);
    if (dialogueIdx < DIALOGUE_SCREENS.length - 1) {
      setDialogueIdx((i) => i + 1);
    } else {
      setCarved([]);
      setStoneMessage(null);
      setStage('stone');
    }
  };

  const activeClueIdx = carved.length;
  const activeClue = STONE_CLUES[activeClueIdx];

  const handleSymbolTap = (id: PictishSymbolId) => {
    if (!activeClue) return;
    if (id === activeClue.answer) {
      playRetroTorc(muted);
      const next = [...carved, id];
      setCarved(next);
      setStoneMessage(`CARVED: ${activeClue.label}!`);
      if (next.length === STONE_CLUES.length) {
        if (rewardTimerRef.current !== null) {
          window.clearTimeout(rewardTimerRef.current);
        }
        rewardTimerRef.current = window.setTimeout(() => {
          playRetroStageClear(muted);
          onEarnVoyagerBadge();
          setStage('reward');
        }, 620);
      }
    } else {
      playRetroHurt(muted);
      setWrongShakeId(null);
      requestAnimationFrame(() => {
        setWrongShakeId(id);
        window.setTimeout(() => setWrongShakeId((cur) => (cur === id ? null : cur)), 460);
      });
      setStoneMessage('TRY AGAIN! CHECK THE CLUE.');
    }
  };

  const progressPct = Math.min(100, Math.round((elapsedSec / VOYAGE_SECONDS) * 100));
  const secondsLeft = Math.max(0, Math.ceil(VOYAGE_SECONDS - elapsedSec));
  const currentDialogue = DIALOGUE_SCREENS[dialogueIdx];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040814]/86 p-2 sm:p-4 overflow-hidden"
      style={{ fontFamily: nesFont }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="scotland-modal-title"
    >
      <div
        className="relative w-full max-w-[780px] max-h-[90vh] flex flex-col bg-[#070f24] text-[#fcfcfc] overflow-hidden select-none"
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
            <span className="text-[11px] sm:text-sm font-bold uppercase tracking-[0.06em] text-[#f8cc28] truncate" id="scotland-modal-title">
              DÁL RIATA: VOYAGE TO SCOTLAND
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {(stage === 'crossing' || stage === 'crossing_ready') && (
              <div className="flex items-center gap-1" aria-label={`${hearts} of 3 hearts`}>
                {[0, 1, 2].map((i) => (
                  <Heart
                    key={i}
                    className={`w-4 h-4 ${i < hearts ? 'text-[#f0473a] fill-[#f0473a]' : 'text-[#444] fill-transparent'}`}
                  />
                ))}
              </div>
            )}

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
              onClick={onClose}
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
          {(stage === 'crossing_ready' || stage === 'crossing' || stage === 'crossing_lost') && (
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

                {/* Surface Pro Multi-Touch Controls during active sailing */}
                {stage === 'crossing' && (
                  <>
                    <div
                      className="absolute left-3 bottom-3 z-20 flex flex-col gap-2"
                      style={{ touchAction: 'none' }}
                    >
                      <button
                        type="button"
                        aria-label="Steer Up"
                        style={{ touchAction: 'none' }}
                        {...bindDir(upSet, 'up')}
                        className={`w-[58px] h-[54px] border-2 flex items-center justify-center ${
                          btnActive.up
                            ? 'bg-[#f8cc28] border-white text-black'
                            : 'bg-[#000000]/65 border-[#fcfcfc] text-white'
                        }`}
                      >
                        <ArrowUp className="w-7 h-7" strokeWidth={3} />
                      </button>
                      <button
                        type="button"
                        aria-label="Steer Down"
                        style={{ touchAction: 'none' }}
                        {...bindDir(downSet, 'down')}
                        className={`w-[58px] h-[54px] border-2 flex items-center justify-center ${
                          btnActive.down
                            ? 'bg-[#f8cc28] border-white text-black'
                            : 'bg-[#000000]/65 border-[#fcfcfc] text-white'
                        }`}
                      >
                        <ArrowDown className="w-7 h-7" strokeWidth={3} />
                      </button>
                    </div>

                    <div
                      className="absolute right-3 bottom-3 z-20 flex gap-2"
                      style={{ touchAction: 'none' }}
                    >
                      <button
                        type="button"
                        aria-label="Steer Left"
                        style={{ touchAction: 'none' }}
                        {...bindDir(leftSet, 'left')}
                        className={`w-[56px] h-[54px] border-2 flex items-center justify-center ${
                          btnActive.left
                            ? 'bg-[#f8cc28] border-white text-black'
                            : 'bg-[#000000]/65 border-[#fcfcfc] text-white'
                        }`}
                      >
                        <ArrowLeft className="w-7 h-7" strokeWidth={3} />
                      </button>
                      <button
                        type="button"
                        aria-label="Steer Right"
                        style={{ touchAction: 'none' }}
                        {...bindDir(rightSet, 'right')}
                        className={`w-[56px] h-[54px] border-2 flex items-center justify-center ${
                          btnActive.right
                            ? 'bg-[#f8cc28] border-white text-black'
                            : 'bg-[#000000]/65 border-[#fcfcfc] text-white'
                        }`}
                      >
                        <ArrowRight className="w-7 h-7" strokeWidth={3} />
                      </button>
                    </div>
                  </>
                )}

                {/* Ready Overlay */}
                {stage === 'crossing_ready' && (
                  <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/55 p-3">
                    <div
                      className="w-full max-w-[440px] bg-[#000000] px-5 py-4 text-center"
                      style={{
                        border: '2px solid #fcfcfc',
                        outline: '2px solid #fcfcfc',
                        outlineOffset: '-6px',
                      }}
                    >
                      <p className="text-sm sm:text-base font-bold uppercase text-[#f8cc28]">
                        STAGE 1: NORTH CHANNEL
                      </p>
                      <p className="mt-2 text-xs sm:text-[13px] font-bold uppercase leading-relaxed text-[#fcfcfc]">
                        STEER YOUR CURRACH TO SCOTLAND FOR 15 SECONDS! DODGE WAVES, ROCKS &amp; THE SEA SERPENT.
                      </p>
                      <p className="mt-1.5 text-[10px] font-bold uppercase text-[#8cd6ff]">
                        USE TOUCH BUTTONS OR ARROW KEYS / WASD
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

                {/* Retry Overlay */}
                {stage === 'crossing_lost' && (
                  <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/68 p-3">
                    <div
                      className="w-full max-w-[380px] bg-[#000000] px-5 py-5 text-center"
                      style={{
                        border: '2px solid #fcfcfc',
                        outline: '2px solid #fcfcfc',
                        outlineOffset: '-6px',
                      }}
                    >
                      <p className="text-base font-bold uppercase text-[#f8cc28]">
                        STORM GOT YOU!
                      </p>
                      <p className="mt-2 text-xs font-bold uppercase text-[#fcfcfc]">
                        READY TO CROSS THE CHANNEL AGAIN?
                      </p>
                      <button
                        type="button"
                        onClick={handleStartCrossing}
                        className="mt-4 min-h-[48px] px-7 bg-[#007c2c] hover:bg-[#009c38] border-2 border-[#fcfcfc] text-[#fcfcfc] text-sm font-bold uppercase tracking-[0.08em] cursor-pointer"
                      >
                        ▶ RETRY
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ==================== STAGE 2: NES RPG DIALOGUE ==================== */}
          {stage === 'dialogue' && (
            <div className="flex flex-col justify-between p-3 sm:p-4 gap-3 bg-[#091829]">
              <div className="border-2 border-[#fcfcfc] bg-[#162d54] overflow-hidden shrink-0">
                <ScottishBrochScene className="w-full h-36 sm:h-48 block" />
              </div>

              {/* Classic Black NES RPG Dialogue Box */}
              <div
                className="bg-[#000000] p-3.5 sm:p-4 flex flex-col sm:flex-row items-center sm:items-start gap-3 sm:gap-4"
                style={{
                  border: '2px solid #fcfcfc',
                  outline: '2px solid #fcfcfc',
                  outlineOffset: '-6px',
                }}
              >
                <div className="shrink-0 border-2 border-[#f8cc28] bg-[#183452]">
                  <ChieftainPortrait className="w-16 h-16 sm:w-20 sm:h-20 block" />
                </div>

                <div className="flex-1 min-w-0 text-left flex flex-col justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#f8cc28]">
                      {currentDialogue.speaker} • {currentDialogue.title} ({dialogueIdx + 1}/3)
                    </p>
                    <p className="mt-1.5 text-xs sm:text-[13px] font-bold uppercase leading-relaxed text-[#fcfcfc]">
                      {currentDialogue.text}
                    </p>
                  </div>

                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      onClick={handleNextDialogue}
                      className="min-h-[44px] px-5 bg-[#007c2c] hover:bg-[#009c38] border-2 border-[#fcfcfc] text-[#fcfcfc] text-xs sm:text-sm font-bold uppercase tracking-[0.08em] flex items-center gap-2 cursor-pointer"
                    >
                      <span>{dialogueIdx < 2 ? 'NEXT' : 'CARVE STONE'}</span>
                      <span
                        className="text-[#f8cc28]"
                        style={{ opacity: blinkOn ? 1 : 0.2 }}
                        aria-hidden="true"
                      >
                        ▶
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================== STAGE 3: PICTISH PEACE STONE ==================== */}
          {stage === 'stone' && (
            <div className="flex flex-col items-center gap-3 p-3 sm:p-4 bg-[#0b1b2b]">
              <p className="text-xs sm:text-sm font-bold uppercase tracking-[0.06em] text-[#f8cc28] text-center">
                STAGE 3: CARVE THE PICTISH PEACE STONE
              </p>

              {/* Standing Stone with 3 Carving Slots */}
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 w-full">
                <div className="shrink-0 w-[230px] bg-[#52595e] border-3 border-[#fcfcfc] px-4 py-3 flex flex-col items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#fff4c2]">
                    PEACE STONE
                  </span>
                  <div className="flex items-center justify-center gap-2.5">
                    {STONE_CLUES.map((slot, idx) => {
                      const done = carved.includes(slot.answer);
                      const isCurrent = idx === activeClueIdx;
                      return (
                        <div
                          key={slot.answer}
                          className={`w-14 h-14 border-2 flex items-center justify-center ${
                            done
                              ? 'bg-[#2c3238] border-[#f8cc28]'
                              : isCurrent
                              ? 'bg-[#1c2329] border-[#7dff8e]'
                              : 'bg-[#2a2f33] border-[#8c969e]'
                          }`}
                        >
                          {done ? (
                            <PictishSymbolIcon symbol={slot.answer} color="#f8cc28" className="w-11 h-11" />
                          ) : (
                            <span className="text-base font-bold text-[#7dff8e]">?</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Active Clue Dialogue Box */}
                <div
                  className="w-full max-w-[420px] bg-[#000000] px-4 py-3 text-center sm:text-left"
                  style={{
                    border: '2px solid #fcfcfc',
                    outline: '2px solid #fcfcfc',
                    outlineOffset: '-6px',
                  }}
                >
                  <p className="text-xs sm:text-[13px] font-bold uppercase leading-relaxed text-[#ffe37d]">
                    {activeClue ? activeClue.clue : 'ALL 3 SYMBOLS CARVED!'}
                  </p>
                  {stoneMessage && (
                    <p
                      className={`mt-1.5 text-[11px] font-bold uppercase ${
                        stoneMessage.startsWith('CARVED') ? 'text-[#7dff8e]' : 'text-[#ff9c94]'
                      }`}
                    >
                      {stoneMessage}
                    </p>
                  )}
                </div>
              </div>

              {/* 4 Chunky Tactile Symbol Buttons */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 w-full max-w-[620px] pt-1">
                {SYMBOL_CHOICES.map((sym) => {
                  const alreadyUsed = carved.includes(sym.id);
                  const isShaking = wrongShakeId === sym.id;
                  return (
                    <button
                      key={sym.id}
                      type="button"
                      disabled={alreadyUsed || !activeClue}
                      onClick={() => handleSymbolTap(sym.id)}
                      className={`min-h-[82px] px-2 py-2 border-2 flex flex-col items-center justify-center gap-1 cursor-pointer ${
                        alreadyUsed
                          ? 'bg-[#1a242b] border-[#50606b] opacity-55 cursor-default'
                          : 'bg-[#1f2933] hover:bg-[#2c3a47] active:translate-y-0.5 border-[#fcfcfc]'
                      } ${isShaking ? 'animate-shake border-[#ff6b5e]' : ''}`}
                      style={{ boxShadow: alreadyUsed ? 'none' : '3px 3px 0 #000000' }}
                    >
                      <PictishSymbolIcon
                        symbol={sym.id}
                        color={alreadyUsed ? '#7dff8e' : '#fff4c2'}
                        className="w-10 h-10"
                      />
                      <span className="text-[10px] sm:text-[11px] font-bold uppercase text-[#fcfcfc]">
                        {sym.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ==================== STAGE 3 REWARD SCREEN ==================== */}
          {stage === 'reward' && (
            <div className="flex flex-col items-center justify-center gap-3 p-5 sm:p-6 bg-[#091829] text-center">
              <div
                className="w-full max-w-[490px] bg-[#000000] px-6 py-5 flex flex-col items-center gap-3"
                style={{
                  border: '3px solid #fcfcfc',
                  outline: '2px solid #f8cc28',
                  outlineOffset: '-7px',
                }}
              >
                <VoyagerBadgeIcon className="w-16 h-16" />
                <h3 className="text-lg sm:text-xl font-bold uppercase tracking-[0.06em] text-[#f8cc28]">
                  VOYAGER OF DÁL RIATA!
                </h3>
                <p className="text-xs sm:text-[13px] font-bold uppercase leading-relaxed text-[#fcfcfc]">
                  {alreadyEarned
                    ? 'GREAT RETURN TO SCOTLAND! YOUR PEACE STONE SHINES ACROSS THE NORTH CHANNEL.'
                    : 'YOU CROSSED THE SEA, MET THE SCOTTISH CELTS, AND CARVED THE PEACE STONE! SPECIAL BADGE EARNED!'}
                </p>

                <button
                  type="button"
                  onClick={onClose}
                  className="mt-1 min-h-[48px] px-7 bg-[#007c2c] hover:bg-[#009c38] border-2 border-[#fcfcfc] text-[#fcfcfc] text-sm font-bold uppercase tracking-[0.08em] cursor-pointer"
                  style={{ boxShadow: '3px 3px 0 #1b2836' }}
                >
                  ▶ RETURN TO MAP
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
