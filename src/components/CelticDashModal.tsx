import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Award,
  Heart,
  Play,
  RotateCcw,
  Shield,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { NowPlayingLabel } from './NowPlayingLabel';
import {
  BlockDef,
  GAME_HEIGHT,
  GAME_WIDTH,
  GROUND_Y,
  LEVEL_WIDTH,
  LevelBlueprint,
  RoulettePrize,
  createLevelBlueprint,
} from './celticDash/levelData';
import {
  drawBlock,
  drawCelticGirl,
  drawDecor,
  drawEnemy,
  drawGoalRouletteBox,
  drawGoldenTorc,
  drawParallaxBackdrop,
  drawPlatform,
  drawRivers,
  drawShamrock,
  drawTorcItem,
} from './celticDash/pixelSprites';
import {
  playRetroBump,
  playRetroHurt,
  playRetroJump,
  playRetroPowerUp,
  playRetroRouletteLock,
  playRetroRouletteTick,
  playRetroSplash,
  playRetroStageClear,
  playRetroStart,
  playRetroStomp,
  playRetroTorc,
} from '../utils/retroAudio';
import { VoyagerBadgeIcon } from './ScotlandPixelArt';
import { assetUrl } from '../utils/assetUrl';
import { PlayerAvatar, getAdventurerDisplayName } from '../data/avatarConfig';
import { OverworldGirlSprite } from './OverworldGirlSprite';

const ST_KIERANS_CREST_SRC = assetUrl('src/assets/images/st_kierans_crest.png');
const nesFont = '"Courier New", Consolas, "Lucida Console", monospace';

interface CelticDashModalProps {
  avatar: PlayerAvatar;
  muted: boolean;
  earnedRelicsCount: number;
  voyagerBadgeEarned: boolean;
  onToggleMute: () => void;
  onClose: () => void;
}

type DashPhase = 'ready' | 'playing' | 'respawning' | 'roulette_won' | 'victory' | 'gameover';

interface PopTorc {
  x: number;
  y: number;
  vy: number;
  life: number;
}

interface PowerUpItem {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  emerging: number;
  active: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
}

interface HudSnapshot {
  hearts: number;
  torcs: number;
  powered: boolean;
  progressPct: number;
}

const ROULETTE_CYCLE: RoulettePrize[] = ['torc', 'shamrock', 'crown'];

const PRIZE_META: Record<RoulettePrize, { label: string; blurb: string; bg: string; border: string }> = {
  torc: {
    label: 'Golden Torc',
    blurb: 'A shining ring fit for a brave Celtic hero!',
    bg: '#fff3c4',
    border: '#c98f22',
  },
  shamrock: {
    label: 'Lucky Shamrock',
    blurb: 'Emerald luck from the green hills of Éire!',
    bg: '#dcf5df',
    border: '#2d6a3e',
  },
  crown: {
    label: "High King's Crown",
    blurb: 'The greatest treasure on the Hill of Tara!',
    bg: '#fde9b8',
    border: '#a66c1d',
  },
};

function PrizeIllustration({ prize }: { prize: RoulettePrize }) {
  if (prize === 'torc') {
    return (
      <svg viewBox="0 0 64 64" className="w-16 h-16" aria-hidden="true">
        <path
          d="M17 18 C8 28, 12 49, 32 51 C52 49, 56 28, 47 18"
          fill="none"
          stroke="#5c3807"
          strokeWidth="12"
          strokeLinecap="round"
        />
        <path
          d="M17 18 C8 28, 12 49, 32 51 C52 49, 56 28, 47 18"
          fill="none"
          stroke="#f5bf2e"
          strokeWidth="7.5"
          strokeLinecap="round"
        />
        <circle cx="19" cy="17" r="5.5" fill="#ffd966" stroke="#5c3807" strokeWidth="2.5" />
        <circle cx="45" cy="17" r="5.5" fill="#ffd966" stroke="#5c3807" strokeWidth="2.5" />
      </svg>
    );
  }
  if (prize === 'shamrock') {
    return (
      <svg viewBox="0 0 64 64" className="w-16 h-16" aria-hidden="true">
        <path d="M32 34 Q30 48 25 56" stroke="#184f26" strokeWidth="5.5" strokeLinecap="round" fill="none" />
        <circle cx="32" cy="20" r="12" fill="#2dc452" stroke="#12421e" strokeWidth="3.5" />
        <circle cx="20" cy="34" r="12" fill="#2dc452" stroke="#12421e" strokeWidth="3.5" />
        <circle cx="44" cy="34" r="12" fill="#2dc452" stroke="#12421e" strokeWidth="3.5" />
        <circle cx="32" cy="30" r="4" fill="#fff2a6" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 64" className="w-16 h-16" aria-hidden="true">
      <path
        d="M10 47 L12 21 L24 32 L32 14 L40 32 L52 21 L54 47 Z"
        fill="#f5bf2e"
        stroke="#5c3807"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <rect x="10" y="42" width="44" height="8" rx="2" fill="#d9961e" stroke="#5c3807" strokeWidth="3" />
      <circle cx="32" cy="40" r="3.8" fill="#22b54b" stroke="#12421e" strokeWidth="1.5" />
      <circle cx="20" cy="40" r="3.2" fill="#d93829" stroke="#5c130d" strokeWidth="1.5" />
      <circle cx="44" cy="40" r="3.2" fill="#2979d9" stroke="#0d2e5c" strokeWidth="1.5" />
      <circle cx="32" cy="12" r="3.5" fill="#fff3ad" stroke="#5c3807" strokeWidth="2" />
    </svg>
  );
}

export function CelticDashModal({
  avatar,
  muted,
  earnedRelicsCount,
  voyagerBadgeEarned,
  onToggleMute,
  onClose,
}: CelticDashModalProps) {
  const displayName = getAdventurerDisplayName(avatar);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const respawnTimerRef = useRef<number | null>(null);
  const mutedRef = useRef(muted);
  const phaseRef = useRef<DashPhase>('ready');

  const [phase, setPhase] = useState<DashPhase>('ready');
  const [respawnReason, setRespawnReason] = useState<'pit' | 'hearts'>('hearts');
  const [hud, setHud] = useState<HudSnapshot>({
    hearts: 3,
    torcs: 0,
    powered: false,
    progressPct: 0,
  });
  const [wonPrize, setWonPrize] = useState<RoulettePrize>('crown');

  // Keep muted ref always fresh inside 60fps loop without restarting rAF
  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    return () => {
      if (respawnTimerRef.current !== null) {
        window.clearTimeout(respawnTimerRef.current);
      }
    };
  }, []);

  // Multi-touch pointer tracking (allows holding Right + tapping Jump simultaneously!)
  const leftPointers = useRef<Set<number>>(new Set());
  const rightPointers = useRef<Set<number>>(new Set());
  const jumpPointers = useRef<Set<number>>(new Set());
  const [touchActive, setTouchActive] = useState({ left: false, right: false, jump: false });

  // Input flags shared with game engine
  const keysRef = useRef({
    left: false,
    right: false,
    jumpHeld: false,
    jumpQueued: false,
  });

  // Mutable simulation state stored in ref for silky zero-allocation 60fps updates
  const simRef = useRef<{
    level: LevelBlueprint;
    time: number;
    camX: number;
    player: {
      x: number;
      y: number;
      w: number;
      h: number;
      vx: number;
      vy: number;
      facing: 1 | -1;
      grounded: boolean;
      coyoteTimer: number;
      jumpBufferTimer: number;
      powered: boolean;
      invulnTimer: number;
      hearts: number;
      torcs: number;
      lastSafeX: number;
      lastSafeY: number;
      anim: 'idle' | 'run' | 'jump' | 'skid';
    };
    popTorcs: PopTorc[];
    powerUps: PowerUpItem[];
    particles: Particle[];
    rouletteIdx: number;
    rouletteTimer: number;
    rouletteLocked: boolean;
    rouletteLockTimer: number;
    wonPrize: RoulettePrize;
    screenShake: number;
    lastHudSync: number;
    confettiTimer: number;
  }>({
    level: createLevelBlueprint(),
    time: 0,
    camX: 0,
    player: {
      x: 42,
      y: GROUND_Y - 26,
      w: 16,
      h: 26,
      vx: 0,
      vy: 0,
      facing: 1,
      grounded: true,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      powered: false,
      invulnTimer: 0,
      hearts: 3,
      torcs: 0,
      lastSafeX: 42,
      lastSafeY: GROUND_Y - 26,
      anim: 'idle',
    },
    popTorcs: [],
    powerUps: [],
    particles: [],
    rouletteIdx: 0,
    rouletteTimer: 0,
    rouletteLocked: false,
    rouletteLockTimer: 0,
    wonPrize: 'crown',
    screenShake: 0,
    lastHudSync: 0,
    confettiTimer: 0,
  });

  const resetSimulation = useCallback((nextPhase: DashPhase) => {
    const level = createLevelBlueprint();
    simRef.current = {
      level,
      time: 0,
      camX: 0,
      player: {
        x: 42,
        y: GROUND_Y - 26,
        w: 16,
        h: 26,
        vx: 0,
        vy: 0,
        facing: 1,
        grounded: true,
        coyoteTimer: 0,
        jumpBufferTimer: 0,
        powered: false,
        invulnTimer: 0,
        hearts: 3,
        torcs: 0,
        lastSafeX: 42,
        lastSafeY: GROUND_Y - 26,
        anim: 'idle',
      },
      popTorcs: [],
      powerUps: [],
      particles: [],
      rouletteIdx: 0,
      rouletteTimer: 0,
      rouletteLocked: false,
      rouletteLockTimer: 0,
      wonPrize: 'crown',
      screenShake: 0,
      lastHudSync: 0,
      confettiTimer: 0,
    };
    phaseRef.current = nextPhase;
    setPhase(nextPhase);
    setHud({ hearts: 3, torcs: 0, powered: false, progressPct: 0 });
  }, []);

  const startPlay = () => {
    playRetroStart(mutedRef.current);
    resetSimulation('playing');
  };

  // Keyboard handlers (Left/Right/A/D + Space/Up/W)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'Space', ' '].includes(e.key)) {
        e.preventDefault();
      }
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        keysRef.current.left = true;
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        keysRef.current.right = true;
      } else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        if (!keysRef.current.jumpHeld) {
          keysRef.current.jumpQueued = true;
        }
        keysRef.current.jumpHeld = true;
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        keysRef.current.left = false;
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        keysRef.current.right = false;
      } else if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        keysRef.current.jumpHeld = false;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  // Main 60fps Canvas loop (guaranteed cleanup of requestAnimationFrame!)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let lastTime = performance.now();

    const spawnBurst = (x: number, y: number, color: string, count: number, speed = 75) => {
      const s = simRef.current;
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const mag = speed * (0.45 + Math.random() * 0.65);
        s.particles.push({
          x,
          y,
          vx: Math.cos(ang) * mag,
          vy: Math.sin(ang) * mag - 28,
          color,
          size: i % 2 === 0 ? 3 : 2,
          life: 0.42 + Math.random() * 0.25,
          maxLife: 0.67,
        });
      }
    };

    const spawnConfetti = (cx: number, cy: number, count: number) => {
      const s = simRef.current;
      const colors = ['#ffd44f', '#34c759', '#ff6b4a', '#ffffff', '#4aa8ff'];
      for (let i = 0; i < count; i++) {
        s.particles.push({
          x: cx + (Math.random() - 0.5) * 140,
          y: cy - Math.random() * 40,
          vx: (Math.random() - 0.5) * 130,
          vy: -130 - Math.random() * 90,
          color: colors[i % colors.length],
          size: 3 + (i % 2),
          life: 1.4 + Math.random() * 0.8,
          maxLife: 2.2,
        });
      }
    };

    const getSolidRects = (level: LevelBlueprint) => {
      return {
        platforms: level.platforms,
        blocks: level.blocks,
      };
    };

    const overlaps = (
      ax: number,
      ay: number,
      aw: number,
      ah: number,
      bx: number,
      by: number,
      bw: number,
      bh: number
    ) => ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;

    const scheduleStartRespawn = (reason: 'pit' | 'hearts') => {
      leftPointers.current.clear();
      rightPointers.current.clear();
      jumpPointers.current.clear();
      setTouchActive({ left: false, right: false, jump: false });
      setRespawnReason(reason);
      phaseRef.current = 'respawning';
      setPhase('respawning');
      if (respawnTimerRef.current !== null) {
        window.clearTimeout(respawnTimerRef.current);
      }
      respawnTimerRef.current = window.setTimeout(() => {
        resetSimulation('playing');
      }, 850);
    };

    const triggerPlayerHurt = (fellInRiver: boolean) => {
      const s = simRef.current;
      const p = s.player;
      if (p.invulnTimer > 0 && !fellInRiver) return;

      if (fellInRiver) {
        playRetroSplash(mutedRef.current);
        spawnBurst(p.x + p.w / 2, GROUND_Y + 12, '#dff7ff', 10, 95);
        p.hearts = Math.max(0, p.hearts - 1);
        p.powered = false;
        p.vx = 0;
        p.vy = 0;
        setHud({
          hearts: p.hearts,
          torcs: p.torcs,
          powered: p.powered,
          progressPct: 0,
        });
        scheduleStartRespawn('pit');
        return;
      }

      // Shamrock shield absorbs the hit gracefully!
      if (p.powered) {
        p.powered = false;
        p.invulnTimer = 1.6;
        p.vy = -150;
        s.screenShake = 0.2;
        playRetroHurt(mutedRef.current);
        spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#7dff8e', 10, 80);
      } else {
        p.hearts -= 1;
        p.invulnTimer = 1.6;
        p.vy = -165;
        s.screenShake = 0.25;
        playRetroHurt(mutedRef.current);
        spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#ffd44f', 8, 70);
        if (p.hearts <= 0) {
          p.hearts = 0;
          setHud({
            hearts: 0,
            torcs: p.torcs,
            powered: false,
            progressPct: Math.min(100, Math.round((p.x / s.level.goalBox.x) * 100)),
          });
          scheduleStartRespawn('hearts');
          return;
        }
      }
      setHud({
        hearts: p.hearts,
        torcs: p.torcs,
        powered: p.powered,
        progressPct: Math.min(100, Math.round((p.x / s.level.goalBox.x) * 100)),
      });
    };

    const stepBlockHit = (b: BlockDef) => {
      const s = simRef.current;
      b.bumpVel = -125;
      playRetroBump(mutedRef.current);

      if (b.kind === 'brick' || b.used) return;

      if (b.kind === 'rune_torc') {
        b.torcsLeft -= 1;
        s.player.torcs += 1;
        playRetroTorc(mutedRef.current);
        s.popTorcs.push({ x: b.x + 8, y: b.y - 4, vy: -195, life: 0.55 });
        spawnBurst(b.x + 8, b.y, '#ffe57a', 5, 65);
        if (b.torcsLeft <= 0) {
          b.used = true;
        }
      } else if (b.kind === 'rune_shamrock') {
        b.used = true;
        playRetroPowerUp(mutedRef.current);
        s.powerUps.push({
          x: b.x + 1,
          y: b.y - 2,
          w: 14,
          h: 14,
          vx: 44,
          vy: 0,
          emerging: 14,
          active: true,
        });
        spawnBurst(b.x + 8, b.y, '#7dff8e', 8, 70);
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const s = simRef.current;
      const p = s.player;
      const level = s.level;
      const activePhase = phaseRef.current;
      s.time += dt;

      if (s.screenShake > 0) {
        s.screenShake = Math.max(0, s.screenShake - dt);
      }

      // Spin the Goal Roulette rapidly until hit!
      if (!s.rouletteLocked) {
        s.rouletteTimer += dt;
        if (s.rouletteTimer >= 0.085) {
          s.rouletteTimer = 0;
          s.rouletteIdx = (s.rouletteIdx + 1) % ROULETTE_CYCLE.length;
          // Subtle roulette tick once the player gets close to the finish meadow
          if (activePhase === 'playing' && Math.abs(p.x - level.goalBox.x) < 280) {
            playRetroRouletteTick(mutedRef.current, s.rouletteIdx);
          }
        }
      }

      // Update bouncing block bump animations
      for (const b of level.blocks) {
        if (b.bumpOffset !== 0 || b.bumpVel !== 0) {
          b.bumpOffset += b.bumpVel * dt;
          b.bumpVel += 950 * dt;
          if (b.bumpOffset >= 0) {
            b.bumpOffset = 0;
            b.bumpVel = 0;
          }
        }
      }

      if (activePhase === 'playing') {
        if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);

        // Combine keyboard + multi-touch inputs
        const moveLeft = keysRef.current.left || leftPointers.current.size > 0;
        const moveRight = keysRef.current.right || rightPointers.current.size > 0;
        const jumpHeld = keysRef.current.jumpHeld || jumpPointers.current.size > 0;

        if (keysRef.current.jumpQueued) {
          p.jumpBufferTimer = 0.125;
          keysRef.current.jumpQueued = false;
        }
        if (p.jumpBufferTimer > 0) p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
        if (p.coyoteTimer > 0) p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);

        const maxSpeed = p.powered ? 156 : 134;
        const accel = p.grounded ? 720 : 520;
        const friction = p.grounded ? 680 : 120;

        let wantDir = 0;
        if (moveLeft && !moveRight) wantDir = -1;
        else if (moveRight && !moveLeft) wantDir = 1;

        if (wantDir !== 0) {
          const turningBack = Math.sign(p.vx) !== 0 && Math.sign(p.vx) !== wantDir;
          p.vx += wantDir * (turningBack ? accel * 1.45 : accel) * dt;
          p.facing = wantDir as 1 | -1;
          if (Math.abs(p.vx) > maxSpeed) p.vx = wantDir * maxSpeed;
        } else {
          if (Math.abs(p.vx) <= friction * dt) p.vx = 0;
          else p.vx -= Math.sign(p.vx) * friction * dt;
        }

        // Forgiving jump with coyote time & jump buffer!
        if (p.jumpBufferTimer > 0 && (p.grounded || p.coyoteTimer > 0)) {
          p.vy = p.powered ? -318 : -302;
          p.grounded = false;
          p.coyoteTimer = 0;
          p.jumpBufferTimer = 0;
          playRetroJump(mutedRef.current, p.powered);
          spawnBurst(p.x + p.w / 2, p.y + p.h, '#fff4d4', 4, 42);
        }

        // Variable jump height (short tap vs full hold)
        if (!jumpHeld && p.vy < -130) {
          p.vy += 420 * dt;
        }

        // Gravity (gentle SMB3 arc)
        const gravity = p.vy < 0 ? 730 : 890;
        p.vy = Math.min(420, p.vy + gravity * dt);

        const { platforms, blocks } = getSolidRects(level);

        // Horizontal movement & collision
        p.x += p.vx * dt;
        if (p.x < 4) {
          p.x = 4;
          p.vx = 0;
        }
        if (p.x + p.w > LEVEL_WIDTH - 4) {
          p.x = LEVEL_WIDTH - 4 - p.w;
          p.vx = 0;
        }

        for (const plat of platforms) {
          if (overlaps(p.x, p.y, p.w, p.h, plat.x, plat.y, plat.w, plat.h)) {
            if (p.vx > 0) p.x = plat.x - p.w;
            else if (p.vx < 0) p.x = plat.x + plat.w;
            p.vx = 0;
          }
        }
        for (const b of blocks) {
          if (overlaps(p.x, p.y, p.w, p.h, b.x, b.y, 16, 16)) {
            if (p.vx > 0) p.x = b.x - p.w;
            else if (p.vx < 0) p.x = b.x + 16;
            p.vx = 0;
          }
        }

        // Vertical movement & collision
        const prevBottom = p.y + p.h;
        const wasGrounded = p.grounded;
        p.y += p.vy * dt;
        p.grounded = false;

        for (const plat of platforms) {
          if (overlaps(p.x, p.y, p.w, p.h, plat.x, plat.y, plat.w, plat.h)) {
            if (p.vy >= 0 && prevBottom <= plat.y + 12) {
              p.y = plat.y - p.h;
              p.vy = 0;
              p.grounded = true;
              // Record safe checkpoint away from ledge lips for gentle river recovery
              if (p.x > plat.x + 6 && p.x + p.w < plat.x + plat.w - 6) {
                p.lastSafeX = p.x;
                p.lastSafeY = plat.y - p.h;
              }
            } else if (p.vy < 0) {
              p.y = plat.y + plat.h;
              p.vy = 0;
            }
          }
        }

        for (const b of blocks) {
          if (overlaps(p.x, p.y, p.w, p.h, b.x, b.y, 16, 16)) {
            if (p.vy >= 0 && prevBottom <= b.y + 10) {
              p.y = b.y - p.h;
              p.vy = 0;
              p.grounded = true;
            } else if (p.vy < 0 && p.y > b.y + 2) {
              p.y = b.y + 16;
              p.vy = 20;
              stepBlockHit(b);
            }
          }
        }

        // Start coyote timer when walking off a ledge
        if (wasGrounded && !p.grounded && p.vy >= 0) {
          p.coyoteTimer = 0.125;
        }

        // Character animation state
        if (!p.grounded) {
          p.anim = 'jump';
        } else if (wantDir !== 0 && Math.sign(p.vx) !== 0 && Math.sign(p.vx) !== wantDir) {
          p.anim = 'skid';
          if (Math.random() < 0.35) {
            spawnBurst(p.x + p.w / 2, p.y + p.h, '#e6d8b5', 1, 24);
          }
        } else if (Math.abs(p.vx) > 10) {
          p.anim = 'run';
        } else {
          p.anim = 'idle';
        }

        // River gap check (forgiving recovery onto safe ledge!)
        if (p.y > GAME_HEIGHT + 18) {
          triggerPlayerHurt(true);
        }

        // Collect floating Golden Torcs
        for (const t of level.torcs) {
          if (t.collected) continue;
          if (overlaps(p.x - 2, p.y - 2, p.w + 4, p.h + 4, t.x - 7, t.y - 7, 14, 14)) {
            t.collected = true;
            p.torcs += 1;
            playRetroTorc(mutedRef.current);
            spawnBurst(t.x, t.y, '#fff3ad', 5, 62);
          }
        }

        // Update gliding Shamrock power-ups
        for (const item of s.powerUps) {
          if (!item.active) continue;
          if (item.emerging > 0) {
            const rise = 40 * dt;
            item.y -= rise;
            item.emerging -= rise;
          } else {
            item.vy = Math.min(300, item.vy + 700 * dt);
            item.x += item.vx * dt;
            for (const plat of platforms) {
              if (overlaps(item.x, item.y, item.w, item.h, plat.x, plat.y, plat.w, plat.h)) {
                item.vx *= -1;
                item.x += item.vx * dt * 2;
              }
            }
            const ib = item.y + item.h;
            item.y += item.vy * dt;
            for (const plat of platforms) {
              if (overlaps(item.x, item.y, item.w, item.h, plat.x, plat.y, plat.w, plat.h)) {
                if (item.vy >= 0 && ib <= plat.y + 10) {
                  item.y = plat.y - item.h;
                  item.vy = 0;
                }
              }
            }
            for (const b of blocks) {
              if (overlaps(item.x, item.y, item.w, item.h, b.x, b.y, 16, 16)) {
                if (item.vy >= 0 && ib <= b.y + 10) {
                  item.y = b.y - item.h;
                  item.vy = 0;
                }
              }
            }
            if (item.y > GAME_HEIGHT + 24) {
              item.active = false;
            }
          }

          if (overlaps(p.x - 2, p.y - 2, p.w + 4, p.h + 4, item.x, item.y, item.w, item.h)) {
            item.active = false;
            p.powered = true;
            p.torcs += 2;
            playRetroPowerUp(mutedRef.current);
            spawnBurst(p.x + p.w / 2, p.y + p.h / 2, '#7dff8e', 14, 92);
          }
        }

        // Update Iron Age enemies (Wild Boars & Rolling Boulders)
        for (const e of level.enemies) {
          if (!e.alive) {
            if (e.squishTimer > 0) e.squishTimer -= dt;
            continue;
          }
          e.x += e.vx * dt;
          if (e.x <= e.minX) {
            e.x = e.minX;
            e.vx = Math.abs(e.vx);
          } else if (e.x + e.w >= e.maxX) {
            e.x = e.maxX - e.w;
            e.vx = -Math.abs(e.vx);
          }
          if (e.kind === 'boulder') {
            e.angle += (e.vx / 12) * dt;
          }

          // Forgiving inner hurtbox so glancing touches feel kind to P4 kids
          if (overlaps(p.x + 2, p.y + 2, p.w - 4, p.h - 2, e.x + 1, e.y + 1, e.w - 2, e.h - 1)) {
            const stomping = p.vy > 0 && prevBottom <= e.y + e.h * 0.65;
            if (stomping) {
              e.alive = false;
              e.squishTimer = 0.45;
              p.vy = jumpHeld ? -265 : -220;
              p.torcs += 1;
              playRetroStomp(mutedRef.current);
              s.popTorcs.push({ x: e.x + e.w / 2, y: e.y - 4, vy: -140, life: 0.45 });
              spawnBurst(e.x + e.w / 2, e.y + e.h / 2, e.kind === 'boulder' ? '#c2c7cc' : '#f2d39c', 9, 85);
            } else {
              triggerPlayerHurt(false);
            }
          }
        }

        // Goal Roulette & Grand Celtic Banner Flagpole collision (generous finish zone!)
        const gb = level.goalBox;
        const hitGoalBox = overlaps(
          p.x - 2,
          p.y - 2,
          p.w + 4,
          p.h + 4,
          gb.x - 4,
          gb.y - 4,
          gb.size + 8,
          gb.size + 8
        );
        const hitFlagpole = overlaps(
          p.x - 2,
          p.y - 2,
          p.w + 4,
          p.h + 4,
          gb.x + gb.size + 14,
          44,
          24,
          GROUND_Y - 44
        );
        if (hitGoalBox || hitFlagpole) {
          s.rouletteLocked = true;
          s.wonPrize = ROULETTE_CYCLE[s.rouletteIdx];
          s.rouletteLockTimer = 1.45;
          s.confettiTimer = 0;
          s.screenShake = 0.16;
          p.vx = 0;
          p.vy = -120;
          playRetroRouletteLock(mutedRef.current);
          playRetroStageClear(mutedRef.current);
          spawnConfetti(gb.x + gb.size / 2, gb.y, 44);
          setWonPrize(s.wonPrize);
          phaseRef.current = 'roulette_won';
          setPhase('roulette_won');
          setHud({
            hearts: p.hearts,
            torcs: p.torcs,
            powered: p.powered,
            progressPct: 100,
          });
        }

        // Smooth scrolling camera with gentle look-ahead
        const targetCamX = Math.max(
          0,
          Math.min(LEVEL_WIDTH - GAME_WIDTH, p.x - GAME_WIDTH * 0.34)
        );
        s.camX += (targetCamX - s.camX) * Math.min(1, dt * 8.5);
      } else if (activePhase === 'roulette_won') {
        s.rouletteLockTimer -= dt;
        s.confettiTimer += dt;
        if (s.confettiTimer > 0.25) {
          s.confettiTimer = 0;
          spawnConfetti(level.goalBox.x + 20, level.goalBox.y - 10, 12);
        }
        // Happy little settle jump onto ground
        const pGroundY = GROUND_Y - p.h;
        if (p.y < pGroundY) {
          p.vy += 650 * dt;
          p.y = Math.min(pGroundY, p.y + p.vy * dt);
          p.anim = 'jump';
        } else {
          p.anim = 'idle';
        }
        if (s.rouletteLockTimer <= 0) {
          phaseRef.current = 'victory';
          setPhase('victory');
        }
      }

      // Popping coin animations & particle updates
      for (let i = s.popTorcs.length - 1; i >= 0; i--) {
        const pt = s.popTorcs[i];
        pt.y += pt.vy * dt;
        pt.vy += 680 * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.popTorcs.splice(i, 1);
      }
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const part = s.particles[i];
        part.x += part.vx * dt;
        part.y += part.vy * dt;
        part.vy += 320 * dt;
        part.life -= dt;
        if (part.life <= 0) s.particles.splice(i, 1);
      }

      // Periodically sync HUD snapshot to React (avoids excessive re-renders)
      if (activePhase === 'playing' && now - s.lastHudSync > 90) {
        s.lastHudSync = now;
        setHud({
          hearts: p.hearts,
          torcs: p.torcs,
          powered: p.powered,
          progressPct: Math.min(100, Math.round((p.x / level.goalBox.x) * 100)),
        });
      }

      // ============================ RENDER FRAME ============================
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      if (s.screenShake > 0) {
        const mag = 2.5 * (s.screenShake / 0.25);
        ctx.translate(
          Math.round((Math.random() - 0.5) * mag * 2),
          Math.round((Math.random() - 0.5) * mag * 2)
        );
      }

      drawParallaxBackdrop(ctx, s.camX, s.time);
      drawRivers(ctx, level.riverGaps, s.camX, s.time);

      for (const d of level.decor) {
        drawDecor(ctx, d, s.camX, s.time);
      }
      for (const plat of level.platforms) {
        drawPlatform(ctx, plat, s.camX);
      }
      for (const b of level.blocks) {
        drawBlock(ctx, b, s.camX, s.time);
      }
      for (const t of level.torcs) {
        drawTorcItem(ctx, t, s.camX, s.time);
      }
      for (const item of s.powerUps) {
        if (!item.active) continue;
        drawShamrock(ctx, item.x - s.camX + item.w / 2, item.y + item.h / 2, 1.0, true, s.time);
      }
      for (const e of level.enemies) {
        drawEnemy(ctx, e, s.camX, s.time);
      }

      // SMB3-style Goal Roulette Box
      drawGoalRouletteBox(
        ctx,
        level.goalBox,
        s.camX,
        s.rouletteLocked ? s.wonPrize : ROULETTE_CYCLE[s.rouletteIdx],
        s.rouletteLocked,
        s.time
      );

      // Popping torc sprites
      for (const pt of s.popTorcs) {
        drawGoldenTorc(ctx, pt.x - s.camX, pt.y, 0.95, s.time * 12);
      }

      // Red-haired Celtic girl hero!
      drawCelticGirl(ctx, s.camX, {
        x: p.x,
        y: p.y,
        w: p.w,
        h: p.h,
        facing: p.facing,
        anim: p.anim,
        powered: p.powered,
        invulnTimer: p.invulnTimer,
        time: s.time,
      });

      // Pixel particles & victory confetti
      for (const part of s.particles) {
        ctx.globalAlpha = Math.max(0, Math.min(1, part.life / part.maxLife));
        ctx.fillStyle = part.color;
        ctx.fillRect(Math.round(part.x - s.camX), Math.round(part.y), part.size, part.size);
      }
      ctx.globalAlpha = 1;

      ctx.restore();

      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, []);

  // Multi-touch safe pointer handlers for Surface Pro tablets
  const bindMovePointer = (
    setRef: React.MutableRefObject<Set<number>>,
    field: 'left' | 'right'
  ) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture?.(e.pointerId);
      setRef.current.add(e.pointerId);
      setTouchActive((prev) => ({ ...prev, [field]: true }));
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      setRef.current.delete(e.pointerId);
      if (setRef.current.size === 0) {
        setTouchActive((prev) => ({ ...prev, [field]: false }));
      }
    },
    onPointerCancel: (e: React.PointerEvent<HTMLButtonElement>) => {
      setRef.current.delete(e.pointerId);
      if (setRef.current.size === 0) {
        setTouchActive((prev) => ({ ...prev, [field]: false }));
      }
    },
    onLostPointerCapture: (e: React.PointerEvent<HTMLButtonElement>) => {
      setRef.current.delete(e.pointerId);
      if (setRef.current.size === 0) {
        setTouchActive((prev) => ({ ...prev, [field]: false }));
      }
    },
  });

  const handleJumpPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    if (jumpPointers.current.size === 0) {
      keysRef.current.jumpQueued = true;
    }
    jumpPointers.current.add(e.pointerId);
    setTouchActive((prev) => ({ ...prev, jump: true }));
  };

  const handleJumpPointerEnd = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    jumpPointers.current.delete(e.pointerId);
    if (jumpPointers.current.size === 0) {
      setTouchActive((prev) => ({ ...prev, jump: false }));
    }
  };

  const prizeMeta = PRIZE_META[wonPrize];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-[#0b1f26]/82 backdrop-blur-[3px] animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="celtic-dash-title"
    >
      <div className="relative w-full max-w-[960px] max-h-[90vh] flex flex-col rounded-2xl bg-[#f5ebd5] border-4 border-[#967032] shadow-[0_24px_60px_rgba(4,12,18,0.72)] overflow-hidden animate-pop-in">
        {/* Compact Retro-Styled Header HUD */}
        <div className="flex items-center justify-between gap-2 px-3 sm:px-5 py-2 bg-[#2c2015] border-b-3 border-[#c98f22] text-[#fff8e6] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <h2
              id="celtic-dash-title"
              className="font-display text-base sm:text-xl font-bold text-[#ffd966] leading-none truncate"
            >
              Celtic Dash
            </h2>
            <span className="hidden sm:inline text-[#a68e62]" aria-hidden="true">
              ·
            </span>
            {/* 3 Hearts Counter */}
            <div className="flex items-center gap-1" aria-label={`${hud.hearts} of 3 hearts`}>
              {[0, 1, 2].map((i) => (
                <Heart
                  key={i}
                  className={`w-4 h-4 sm:w-5 sm:h-5 ${
                    i < hud.hearts
                      ? 'text-[#f0473a] fill-[#f0473a]'
                      : 'text-[#6e5a44] fill-transparent'
                  }`}
                />
              ))}
            </div>
            {hud.powered && (
              <span
                className="inline-flex items-center gap-1 text-xs font-bold text-[#8cff9b] ml-1"
                title="Shamrock Shield Active"
              >
                <Shield className="w-3.5 h-3.5 fill-[#2dc452] text-[#8cff9b]" />
                <span className="hidden md:inline">Shield</span>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Golden Torcs counter */}
            <div className="flex items-center gap-1.5 text-sm sm:text-base font-bold text-[#ffe37d] tabular-nums">
              <span
                className="inline-block w-3.5 h-3.5 rounded-full border-[3px] border-[#ffd44f]"
                aria-hidden="true"
              />
              <span>{hud.torcs}</span>
            </div>

            {/* Subtle course progress bar */}
            <div
              className="hidden md:block w-24 h-2.5 rounded-full bg-[#4a3926] overflow-hidden border border-[#7c5d33]"
              aria-label={`Course progress ${hud.progressPct}%`}
            >
              <div
                className="h-full bg-[#49c16f] transition-[width] duration-150"
                style={{ width: `${hud.progressPct}%` }}
              />
            </div>

            <NowPlayingLabel muted={muted} />
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Turn game sound on' : 'Mute game sound'}
              className="w-9 h-9 rounded-lg bg-[#4a3926] hover:bg-[#5e4931] border border-[#c98f22]/70 flex items-center justify-center text-[#fff5d6] cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4 text-[#ff948a]" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Celtic Dash"
              className="w-9 h-9 rounded-lg bg-[#4a3926] hover:bg-[#6e3a2e] border border-[#c98f22]/70 flex items-center justify-center text-[#fff5d6] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Crisp 16:9 Pixel-Art Canvas Viewport */}
        <div className="relative flex-1 min-h-0 w-full flex items-center justify-center bg-[#18292e] overflow-hidden select-none">
          <canvas
            ref={canvasRef}
            width={GAME_WIDTH}
            height={GAME_HEIGHT}
            style={{ imageRendering: 'pixelated' }}
            className="block w-full h-full max-h-[calc(90vh-60px)] aspect-[16/9] object-contain"
          />

          {/* Surface Pro Multi-Touch Corner Controls (only during active play) */}
          {phase === 'playing' && (
            <>
              {/* Bottom-left: Chunky Left & Right buttons */}
              <div
                className="pointer-events-auto absolute left-3 bottom-3 sm:left-5 sm:bottom-4 z-20 flex items-center gap-2.5 sm:gap-3"
                style={{ touchAction: 'none' }}
              >
                <button
                  type="button"
                  aria-label="Move Left"
                  style={{ touchAction: 'none' }}
                  {...bindMovePointer(leftPointers, 'left')}
                  className={`w-[62px] h-[62px] sm:w-[74px] sm:h-[74px] rounded-2xl border-3 flex items-center justify-center shadow-lg transition-transform ${
                    touchActive.left
                      ? 'bg-[#fff3c4]/90 border-[#f4c64f] text-[#2c2015] scale-95'
                      : 'bg-[#1c2b30]/58 border-[#fff5d6]/70 text-white'
                  }`}
                >
                  <ArrowLeft className="w-8 h-8 sm:w-9 sm:h-9" strokeWidth={3} />
                </button>
                <button
                  type="button"
                  aria-label="Move Right"
                  style={{ touchAction: 'none' }}
                  {...bindMovePointer(rightPointers, 'right')}
                  className={`w-[62px] h-[62px] sm:w-[74px] sm:h-[74px] rounded-2xl border-3 flex items-center justify-center shadow-lg transition-transform ${
                    touchActive.right
                      ? 'bg-[#fff3c4]/90 border-[#f4c64f] text-[#2c2015] scale-95'
                      : 'bg-[#1c2b30]/58 border-[#fff5d6]/70 text-white'
                  }`}
                >
                  <ArrowRight className="w-8 h-8 sm:w-9 sm:h-9" strokeWidth={3} />
                </button>
              </div>

              {/* Bottom-right: Extra-large Jump button */}
              <div
                className="pointer-events-auto absolute right-3 bottom-3 sm:right-5 sm:bottom-4 z-20"
                style={{ touchAction: 'none' }}
              >
                <button
                  type="button"
                  aria-label="Jump"
                  style={{ touchAction: 'none' }}
                  onPointerDown={handleJumpPointerDown}
                  onPointerUp={handleJumpPointerEnd}
                  onPointerCancel={handleJumpPointerEnd}
                  onLostPointerCapture={handleJumpPointerEnd}
                  className={`w-[78px] h-[78px] sm:w-[92px] sm:h-[92px] rounded-full border-4 flex flex-col items-center justify-center shadow-lg transition-transform ${
                    touchActive.jump
                      ? 'bg-[#ffd44f]/95 border-white text-[#2c2015] scale-95'
                      : 'bg-[#2d6a3e]/72 border-[#ffe394]/90 text-white'
                  }`}
                >
                  <ArrowUp className="w-8 h-8 sm:w-9 sm:h-9" strokeWidth={3.2} />
                  <span className="text-[11px] sm:text-xs font-bold leading-none">Jump</span>
                </button>
              </div>
            </>
          )}

          {/* Start Overlay */}
          {phase === 'ready' && (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0d2229]/45 p-4">
              <div className="w-full max-w-[430px] rounded-2xl bg-[#f7eed8]/96 border-4 border-[#c98f22] shadow-2xl px-6 py-5 text-center animate-pop-in">
                <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#2c2015] leading-tight">
                  Celtic Dash!
                </h3>
                <p className="text-sm sm:text-base font-semibold text-[#4d3a27] mt-1.5 leading-snug">
                  Sprint across Ancient Ireland, collect Golden Torcs, hop over wild boars &amp; rolling boulders, and reach the grand Celtic Banner!
                </p>
                <p className="text-xs font-bold text-[#6e542a] mt-2">
                  Touch buttons or Arrow keys + Spacebar to jump
                </p>
                <div className="mt-4 flex justify-center">
                  <button
                    type="button"
                    onClick={startPlay}
                    className="btn-chunky flex items-center justify-center gap-2 min-h-[54px] px-8 rounded-xl bg-[#2d6a3e] border-3 border-[#184023] text-white text-lg font-bold shadow-[0_4px_0_#14351c] cursor-pointer"
                  >
                    <Play className="w-5 h-5 fill-current" />
                    <span>Start Dash</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Clean Start-of-Dash Respawn Flash (Pit or 0 Hearts) */}
          {phase === 'respawning' && (
            <div
              className="absolute inset-0 z-30 flex items-center justify-center bg-black/62 p-4"
              style={{ fontFamily: nesFont }}
            >
              <div
                className="w-full max-w-[390px] bg-[#000000] px-5 py-4 text-center"
                style={{
                  border: '2px solid #fcfcfc',
                  outline: '2px solid #f8cc28',
                  outlineOffset: '-6px',
                }}
              >
                <p className="text-sm sm:text-base font-bold uppercase text-[#f8cc28]">
                  {respawnReason === 'pit' ? 'SPLASH! INTO THE RIVER!' : 'OUT OF HEARTS!'}
                </p>
                <p className="mt-1.5 text-xs font-bold uppercase text-[#fcfcfc]">
                  RESPAWNING CLEANLY AT THE START OF THE DASH...
                </p>
              </div>
            </div>
          )}

          {/* Gentle Try Again Overlay (fallback) */}
          {phase === 'gameover' && (
            <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0d2229]/55 p-4">
              <div className="w-full max-w-[380px] rounded-2xl bg-[#f7eed8] border-4 border-[#c98f22] shadow-2xl px-6 py-5 text-center animate-pop-in">
                <h3 className="font-display text-2xl font-bold text-[#2c2015]">
                  So Close!
                </h3>
                <p className="text-sm sm:text-base font-semibold text-[#4d3a27] mt-1">
                  You gathered <span className="font-bold tabular-nums">{hud.torcs}</span> Golden Torcs. Ready for another sprint?
                </p>
                <div className="mt-4 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={startPlay}
                    className="btn-chunky flex items-center justify-center gap-2 min-h-[52px] px-6 rounded-xl bg-[#2d6a3e] border-2 border-[#184023] text-white text-base font-bold shadow-[0_4px_0_#14351c] cursor-pointer"
                  >
                    <RotateCcw className="w-5 h-5" />
                    <span>Try Again</span>
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="btn-chunky min-h-[52px] px-5 rounded-xl bg-[#fff8e8] border-2 border-[#b89b6a] text-[#2c2015] text-base font-bold cursor-pointer"
                  >
                    Map
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Goal Roulette Locked Banner */}
          {phase === 'roulette_won' && (
            <div
              className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 z-30 bg-[#000000] border-2 border-[#f8cc28] px-5 py-2 text-center"
              style={{ fontFamily: nesFont, boxShadow: '4px 4px 0 #000000' }}
            >
              <p className="text-sm sm:text-lg font-bold uppercase tracking-[0.06em] text-[#ffe37d]">
                CELTIC BANNER REACHED! PRIZE: {prizeMeta.label.toUpperCase()}!
              </p>
            </div>
          )}

          {/* Final Retro NES Completion Screen: ST. KIERAN'S PRIMARY SCHOOL — MASTER OF ANCIENT ÉIRE! */}
          {phase === 'victory' && (
            <div
              className="absolute inset-0 z-30 flex items-center justify-center bg-[#040814]/82 p-2.5 sm:p-4"
              style={{ fontFamily: nesFont }}
            >
              <div
                className="w-full max-w-[600px] max-h-[82vh] bg-[#070f24] text-[#fcfcfc] px-4 py-3.5 sm:px-6 sm:py-4 text-center flex flex-col items-center gap-2.5 overflow-hidden"
                style={{
                  border: '3px solid #fcfcfc',
                  outline: '2px solid #f8cc28',
                  outlineOffset: '-7px',
                  boxShadow: '8px 8px 0 #000000',
                }}
              >
                {/* Cropped St. Kieran's Primary School Crest + Custom Adventurer Avatar */}
                <div className="flex items-center justify-center gap-3">
                  <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#fcfcfc] border-2 border-[#f8cc28] overflow-hidden shrink-0 flex items-center justify-center">
                    <img
                      src={ST_KIERANS_CREST_SRC}
                      alt="St. Kieran's Primary School Crest"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="text-left min-w-0">
                    <p className="text-[10px] sm:text-xs font-bold uppercase tracking-[0.08em] text-[#7dff8e]">
                      ★ GRAND FINALE COMPLETE · {displayName.toUpperCase()} ★
                    </p>
                    <h3 className="text-xs sm:text-[15px] font-bold uppercase tracking-[0.05em] text-[#f8cc28] leading-snug">
                      ST. KIERAN&apos;S PRIMARY SCHOOL — MASTER OF ANCIENT ÉIRE!
                    </h3>
                  </div>
                  <div className="w-12 h-12 sm:w-14 sm:h-14 bg-[#0c1a36] border-2 border-[#f8cc28] shrink-0 flex items-center justify-center">
                    <OverworldGirlSprite avatar={avatar} className="w-11 h-11 sm:w-12 sm:h-12" />
                  </div>
                </div>

                {/* 3-Column Retro NES Trophy & Scoreboard */}
                <div className="w-full grid grid-cols-3 gap-2 pt-0.5">
                  {/* 12/12 RPG Relics */}
                  <div className="bg-[#000000] border-2 border-[#fcfcfc] px-2 py-2 flex flex-col items-center justify-center gap-1">
                    <Award className="w-6 h-6 text-[#f8cc28]" />
                    <span className="text-xs sm:text-sm font-bold text-[#ffe37d] tabular-nums">
                      {earnedRelicsCount}/12 RELICS
                    </span>
                    <span className="text-[9px] font-bold uppercase text-[#9cc9e8]">
                      ANCIENT ÉIRE SITES
                    </span>
                  </div>

                  {/* Voyager of Dál Riata Badge */}
                  <div className="bg-[#000000] border-2 border-[#f8cc28] px-2 py-2 flex flex-col items-center justify-center gap-1">
                    <VoyagerBadgeIcon className="w-7 h-7" />
                    <span className="text-[10px] sm:text-[11px] font-bold uppercase text-[#7dff8e] leading-tight">
                      VOYAGER OF DÁL RIATA
                    </span>
                    <span className="text-[9px] font-bold uppercase text-[#f8cc28]">
                      {voyagerBadgeEarned ? 'BADGE EARNED ★' : 'SCOTLAND READY'}
                    </span>
                  </div>

                  {/* Celtic Dash Torc Score + Roulette Prize */}
                  <div className="bg-[#000000] border-2 border-[#fcfcfc] px-2 py-2 flex flex-col items-center justify-center gap-1">
                    <div className="scale-[0.42] -my-4 h-12 flex items-center justify-center">
                      <PrizeIllustration prize={wonPrize} />
                    </div>
                    <span className="text-xs sm:text-sm font-bold text-[#ffe37d] tabular-nums">
                      {hud.torcs} TORCS
                    </span>
                    <span className="text-[9px] font-bold uppercase text-[#9cc9e8] truncate max-w-full">
                      {prizeMeta.label.toUpperCase()}
                    </span>
                  </div>
                </div>

                {/* Chunky NES Action Buttons */}
                <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={startPlay}
                    className="min-h-[46px] px-5 bg-[#007c2c] hover:bg-[#009c38] border-2 border-[#fcfcfc] text-[#fcfcfc] text-xs sm:text-sm font-bold uppercase tracking-[0.07em] flex items-center gap-2 cursor-pointer"
                    style={{ boxShadow: '3px 3px 0 #000000' }}
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>▶ REPLAY DASH</span>
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    className="min-h-[46px] px-5 bg-[#1b2942] hover:bg-[#273c61] border-2 border-[#fcfcfc] text-[#fcfcfc] text-xs sm:text-sm font-bold uppercase tracking-[0.07em] cursor-pointer"
                    style={{ boxShadow: '3px 3px 0 #000000' }}
                  >
                    RETURN TO MAP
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
