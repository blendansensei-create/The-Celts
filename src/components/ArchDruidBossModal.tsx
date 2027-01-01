import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Heart, RotateCcw, Shield, Sparkles, Volume2, VolumeX, X, Zap } from 'lucide-react';
import {
  ShuffledArchDruidQuestion,
  buildShuffledArchDruidDeck,
} from '../data/archDruidQuestions';
import {
  playRetroBossHit,
  playRetroHurt,
  playRetroStageClear,
  playRetroStart,
  playRetroTorc,
} from '../utils/retroAudio';
import { setMusicLowHealth } from '../utils/chiptuneEngine';
import { NowPlayingLabel } from './NowPlayingLabel';
import { DifficultyLevel, getDifficultyConfig } from '../data/difficultyConfig';
import { speakText, stopSpeech } from '../utils/speechAccessibility';
import { AutoReadToggleButton, ReadAloudButton } from './AutoReadToggleButton';
import { PlayerAvatar, getAdventurerDisplayName } from '../data/avatarConfig';
import { drawOverworldAvatar } from './OverworldGirlSprite';
import { DIALOGUE_BODY_FONT } from '../utils/readableText';

interface ArchDruidBossModalProps {
  avatar: PlayerAvatar;
  difficulty: DifficultyLevel;
  muted: boolean;
  autoRead: boolean;
  onToggleMute: () => void;
  onToggleAutoRead: () => void;
  onVictory: () => void;
  onClose: () => void;
}

type BattlePhase =
  | 'question'
  | 'player_attack'
  | 'boss_attack'
  | 'learn_fact'
  | 'defeat'
  | 'victory';

interface StageSpark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

interface StageAnimState {
  time: number;
  bossHp: number;
  bossFlash: number;
  bossShake: number;
  stageShake: number;
  lightningTimer: number;
  lightningSeed: number;
  bossBlastTimer: number;
  playerRedFlash: number;
  victoryBurst: number;
  floatingDamage: { text: string; color: string; y: number; life: number } | null;
  sparks: StageSpark[];
}

const MAX_BOSS_HP = 6;
const STAGE_W = 384;
const STAGE_H = 148;
const OPTION_KEYS = ['A', 'B', 'C', 'D'] as const;
const nesFont = '"Courier New", Consolas, "Lucida Console", monospace';

function px(n: number): number {
  return Math.round(n);
}

/** Renders the retro 16-bit midnight stone circle, custom adventurer, animated Arch-Druid sprite, and Celtic lightning FX */
function drawBattleStage(ctx: CanvasRenderingContext2D, st: StageAnimState, avatar: PlayerAvatar) {
  ctx.imageSmoothingEnabled = false;

  const shakeX = st.stageShake > 0 ? Math.round((Math.random() - 0.5) * 8) : 0;
  const shakeY = st.stageShake > 0 ? Math.round((Math.random() - 0.5) * 6) : 0;

  ctx.save();
  ctx.translate(shakeX, shakeY);

  // 1. Deep starry night sky gradient bands (16-bit dithering feel)
  ctx.fillStyle = '#060c1d';
  ctx.fillRect(-8, -8, STAGE_W + 16, 48);
  ctx.fillStyle = '#0b1530';
  ctx.fillRect(-8, 40, STAGE_W + 16, 36);
  ctx.fillStyle = '#122242';
  ctx.fillRect(-8, 76, STAGE_W + 16, 34);

  // Twinkling pixel stars
  const stars = [
    [24, 14], [62, 26], [102, 12], [148, 22], [232, 14], [278, 26], [326, 12], [358, 24],
    [42, 46], [86, 38], [134, 48], [254, 42], [308, 46], [362, 52],
  ];
  stars.forEach(([sx, sy], i) => {
    const twinkle = Math.sin(st.time * 3.2 + i * 1.7) > 0.25;
    ctx.fillStyle = twinkle ? '#fff7c2' : '#7ea8d8';
    ctx.fillRect(sx, sy, twinkle ? 2 : 1, twinkle ? 2 : 1);
  });

  // Glowing golden crescent moon (top-left)
  ctx.fillStyle = '#ffe875';
  ctx.fillRect(46, 16, 12, 12);
  ctx.fillRect(48, 14, 8, 16);
  ctx.fillRect(44, 18, 16, 8);
  ctx.fillStyle = '#060c1d';
  ctx.fillRect(51, 15, 9, 11);

  // Distant Irish hill ridge silhouette
  ctx.fillStyle = '#0a1a29';
  ctx.fillRect(0, 82, STAGE_W, 24);
  ctx.fillStyle = '#0d2233';
  ctx.fillRect(0, 88, 110, 18);
  ctx.fillRect(268, 86, 116, 20);

  // 2. Ancient Standing Stones framing the sacred ritual arena
  const pillars = [
    { x: 26, y: 54, w: 18, h: 48 },
    { x: 74, y: 64, w: 14, h: 36 },
    { x: 296, y: 64, w: 14, h: 36 },
    { x: 340, y: 54, w: 18, h: 48 },
  ];
  for (const pil of pillars) {
    ctx.fillStyle = '#141e2e';
    ctx.fillRect(pil.x - 1, pil.y - 1, pil.w + 2, pil.h + 2);
    ctx.fillStyle = '#3c4c63';
    ctx.fillRect(pil.x, pil.y, pil.w, pil.h);
    ctx.fillStyle = '#5d7391';
    ctx.fillRect(pil.x + 2, pil.y + 2, 4, pil.h - 4);
    // Faint glowing Ogham notches carved on the stones
    const runeGlow = 0.45 + 0.55 * Math.sin(st.time * 3 + pil.x);
    ctx.fillStyle = `rgba(125, 255, 142, ${runeGlow * 0.7})`;
    ctx.fillRect(pil.x + Math.floor(pil.w / 2), pil.y + 8, 1, pil.h - 16);
    ctx.fillRect(pil.x + Math.floor(pil.w / 2) - 3, pil.y + 14, 3, 2);
    ctx.fillRect(pil.x + Math.floor(pil.w / 2) + 1, pil.y + 22, 4, 2);
    ctx.fillRect(pil.x + Math.floor(pil.w / 2) - 3, pil.y + 30, 3, 2);
  }

  // 3. Mossy Sacred Stone Floor & Glowing Celtic Rune Ring
  ctx.fillStyle = '#132a24';
  ctx.fillRect(-8, 98, STAGE_W + 16, STAGE_H - 90);
  ctx.fillStyle = '#1d3c32';
  ctx.fillRect(0, 102, STAGE_W, 4);

  // Outer glowing emerald-gold summoning ring beneath the Arch-Druid (right side of duel)
  const BOSS_BASE_X = 252;
  const ringPulse = 0.5 + 0.5 * Math.sin(st.time * 4.2);
  ctx.strokeStyle = st.bossHp === 0 ? '#ffe875' : `rgba(248, 204, 40, ${0.45 + ringPulse * 0.35})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(BOSS_BASE_X, 118, 68, 15, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = `rgba(95, 212, 110, ${0.35 + ringPulse * 0.35})`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(BOSS_BASE_X, 118, 50, 10, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Ambient floating golden druid wisps
  for (let i = 0; i < 10; i++) {
    const wx = px(50 + ((i * 37 + st.time * 10 * (i % 2 === 0 ? 1 : -0.7)) % 284 + 284) % 284);
    const wy = px(34 + ((i * 19 + Math.sin(st.time * 2.1 + i) * 14) % 72 + 72) % 72);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(248, 204, 40, 0.72)' : 'rgba(125, 255, 142, 0.65)';
    ctx.fillRect(wx, wy, 2, 2);
  }

  // 4. Animated 16-bit Pixel-Art Arch-Druid of Ancient Éire
  const bossDead = st.bossHp <= 0;
  const bob = bossDead ? 4 : Math.round(Math.sin(st.time * 3.4) * 2.5);
  const hitRecoil = st.bossShake > 0 ? Math.round(Math.sin(st.time * 70) * 4) : 0;
  const castLift = st.bossBlastTimer > 0 ? -4 : 0;
  const cx = BOSS_BASE_X + hitRecoil;
  const cy = 78 + bob + castLift;

  const isWhiteFlash = st.bossFlash > 0 && Math.floor(st.bossFlash * 22) % 2 === 0;
  const druidAlpha = bossDead ? Math.max(0.28, 1 - st.victoryBurst * 0.7) : 1;

  ctx.save();
  ctx.globalAlpha = druidAlpha;
  ctx.translate(cx, cy);

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(0, 40 - bob, 26, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Mystical aura behind the Arch-Druid
  const auraColor =
    st.bossBlastTimer > 0
      ? 'rgba(240, 71, 58, 0.32)'
      : bossDead
      ? 'rgba(255, 232, 117, 0.42)'
      : `rgba(95, 212, 110, ${0.14 + ringPulse * 0.12})`;
  ctx.fillStyle = auraColor;
  ctx.beginPath();
  ctx.ellipse(0, 4, 34, 42, 0, 0, Math.PI * 2);
  ctx.fill();

  const c = (normal: string) => (isWhiteFlash ? '#ffffff' : normal);

  // Flowing emerald outer cloak & dark outline
  ctx.fillStyle = c('#08140d');
  ctx.fillRect(-21, -22, 42, 58);
  ctx.fillStyle = c('#134b2b');
  ctx.fillRect(-19, -20, 38, 54);
  ctx.fillStyle = c('#1d6e3e');
  ctx.fillRect(-15, -18, 30, 48);

  // Golden Celtic knotwork trim down the centre & hem of the robes
  ctx.fillStyle = c('#d99b1e');
  ctx.fillRect(-19, 28, 38, 4);
  ctx.fillRect(-4, -8, 8, 38);
  ctx.fillStyle = c('#ffe875');
  ctx.fillRect(-2, -6, 4, 34);
  ctx.fillRect(-17, 29, 34, 2);

  // Shoulder mantle & braided gold Celtic torc
  ctx.fillStyle = c('#0d351e');
  ctx.fillRect(-23, -16, 46, 12);
  ctx.fillStyle = c('#1f7844');
  ctx.fillRect(-21, -14, 42, 8);
  ctx.fillStyle = c('#f8cc28');
  ctx.fillRect(-10, -13, 20, 4);
  ctx.fillStyle = c('#fff7c2');
  ctx.fillRect(-6, -13, 12, 2);

  // Deep hooded cowl
  ctx.fillStyle = c('#08140d');
  ctx.fillRect(-15, -42, 30, 26);
  ctx.fillStyle = c('#165932');
  ctx.fillRect(-13, -40, 26, 22);
  ctx.fillStyle = c('#268a4f');
  ctx.fillRect(-11, -38, 22, 6);
  // Golden oak-leaf brow crown on the hood
  ctx.fillStyle = c('#f8cc28');
  ctx.fillRect(-11, -36, 22, 2);
  ctx.fillRect(-3, -40, 6, 4);

  // Shadowed face + luminous golden druid eyes
  ctx.fillStyle = c('#090d16');
  ctx.fillRect(-9, -32, 18, 13);
  ctx.fillStyle = st.bossBlastTimer > 0 ? '#ff4d4d' : bossDead ? '#7dff8e' : '#ffe875';
  ctx.fillRect(-6, -28, 4, 3);
  ctx.fillRect(2, -28, 4, 3);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-5, -27, 2, 1);
  ctx.fillRect(3, -27, 2, 1);

  // Long flowing silver-white Celtic beard (sways gently)
  const beardSway = Math.round(Math.sin(st.time * 4.5));
  ctx.fillStyle = c('#c8d5e3');
  ctx.fillRect(-8, -21, 16, 12);
  ctx.fillStyle = c('#f0f6fc');
  ctx.fillRect(-6, -20, 12, 14);
  ctx.fillRect(-4 + beardSway, -8, 8, 9);
  ctx.fillRect(-2 + beardSway, 1, 4, 5);

  // Left hand (holding glowing emerald rune tome / gesture)
  ctx.fillStyle = c('#e8c39e');
  ctx.fillRect(-22, -4, 6, 6);

  // Right arm + Tall Sacred Oak Druid Staff with pulsing Sun-Spiral Orb
  const staffRaise = st.bossBlastTimer > 0 ? -10 : 0;
  ctx.fillStyle = c('#e8c39e');
  ctx.fillRect(16, -6 + staffRaise, 6, 6);

  // Oak staff shaft
  ctx.fillStyle = c('#2b180b');
  ctx.fillRect(22, -38 + staffRaise, 6, 74);
  ctx.fillStyle = c('#6b4121');
  ctx.fillRect(23, -37 + staffRaise, 4, 72);
  ctx.fillStyle = c('#9c6639');
  ctx.fillRect(24, -36 + staffRaise, 1, 70);

  // Horned Celtic crescent head of staff
  ctx.fillStyle = c('#d99b1e');
  ctx.fillRect(17, -46 + staffRaise, 16, 4);
  ctx.fillRect(17, -52 + staffRaise, 3, 8);
  ctx.fillRect(30, -52 + staffRaise, 3, 8);

  // Pulsing radiant sun-orb atop the staff
  const orbRadius = 5 + Math.round(Math.sin(st.time * 7) * 1);
  ctx.fillStyle = st.bossBlastTimer > 0 ? '#ff3b30' : '#f8cc28';
  ctx.fillRect(25 - orbRadius, -51 + staffRaise - orbRadius, orbRadius * 2, orbRadius * 2);
  ctx.fillStyle = '#fff9d6';
  ctx.fillRect(23, -53 + staffRaise, 4, 4);

  ctx.restore();

  // 4b. Custom Celtic Adventurer standing bravely on the left side of the stone circle!
  const heroRecoil = st.playerRedFlash > 0 ? Math.round(Math.sin(st.time * 65) * 3) : 0;
  const heroX = 64 + heroRecoil;
  const heroY = 72;
  const heroFrame =
    st.lightningTimer > 0
      ? 'cast'
      : st.bossHp <= 0
      ? 'hop'
      : Math.floor(st.time * 2.5) % 2 === 0
      ? 'idle0'
      : 'idle1';

  // Ground shadow under adventurer
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(heroX + 32, heroY + 60, 18, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  const heroBlinkHide = st.playerRedFlash > 0 && Math.floor(st.playerRedFlash * 20) % 2 === 0;
  if (!heroBlinkHide) {
    drawOverworldAvatar(ctx, avatar, heroX, heroY, 2, heroFrame, false);
  }

  // 5. Golden Celtic Lightning Bolt Attack (Adventurer -> Arch-Druid on Correct Answer!)
  if (st.lightningTimer > 0) {
    const intensity = Math.min(1, st.lightningTimer * 2.4);
    // Subtle golden-white impact flash overlay
    if (st.lightningTimer > 0.34) {
      ctx.fillStyle = 'rgba(255, 248, 200, 0.36)';
      ctx.fillRect(-8, -8, STAGE_W + 16, STAGE_H + 16);
    }

    const startX = heroX + 56;
    const startY = heroY + 24;
    const endX = cx;
    const endY = cy - 6;

    const drawBolt = (offsetX: number, color: string, width: number) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(startX + offsetX, startY);
      const segments = 9;
      for (let i = 1; i < segments; i++) {
        const t = i / segments;
        const bx = startX + (endX - startX) * t;
        const by =
          startY +
          (endY - startY) * t +
          Math.sin(st.lightningSeed * 13 + i * 2.7 + st.time * 45) * (16 * (1 - Math.abs(t - 0.5)));
        ctx.lineTo(px(bx), px(by));
      }
      ctx.lineTo(endX, endY);
      ctx.stroke();
    };

    ctx.save();
    ctx.globalAlpha = intensity;
    drawBolt(0, '#f8cc28', 6);
    drawBolt(2, '#fff9d6', 2.5);
    drawBolt(-3, '#7ae8ff', 1.5);
    // Impact star burst on the Arch-Druid
    ctx.fillStyle = '#fff9d6';
    ctx.fillRect(endX - 10, endY - 10, 20, 20);
    ctx.fillStyle = '#f8cc28';
    ctx.fillRect(endX - 16, endY - 3, 32, 6);
    ctx.fillRect(endX - 3, endY - 16, 6, 32);
    ctx.restore();
  }

  // 6. Arch-Druid Counter-Strike Blast (Arch-Druid -> Adventurer on Wrong Answer!)
  if (st.bossBlastTimer > 0) {
    const progress = 1 - st.bossBlastTimer / 0.55;
    const targetX = heroX + 32;
    const targetY = heroY + 30;
    const bx = px(cx + 25 + (targetX - (cx + 25)) * progress);
    const by = px(cy - 52 + (targetY - (cy - 52)) * progress);
    const r = 10 + Math.round(progress * 14);

    ctx.fillStyle = 'rgba(240, 71, 58, 0.48)';
    ctx.fillRect(bx - r, by - r, r * 2, r * 2);
    ctx.fillStyle = '#ff6b57';
    ctx.fillRect(bx - Math.round(r * 0.65), by - Math.round(r * 0.65), Math.round(r * 1.3), Math.round(r * 1.3));
    ctx.fillStyle = '#ffe875';
    ctx.fillRect(bx - 4, by - 4, 8, 8);
  }

  if (st.playerRedFlash > 0) {
    ctx.fillStyle = `rgba(220, 38, 38, ${Math.min(0.42, st.playerRedFlash * 0.9)})`;
    ctx.fillRect(-8, -8, STAGE_W + 16, STAGE_H + 16);
  }

  // 7. Pixel Spark Particles
  for (const sp of st.sparks) {
    const alpha = Math.max(0, sp.life / sp.maxLife);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#000000';
    ctx.fillRect(px(sp.x) - 1, px(sp.y) - 1, sp.size + 2, sp.size + 2);
    ctx.fillStyle = sp.color;
    ctx.fillRect(px(sp.x), px(sp.y), sp.size, sp.size);
  }
  ctx.globalAlpha = 1;

  // 8. Floating Pixel Damage / Hit Callout
  if (st.floatingDamage && st.floatingDamage.life > 0) {
    ctx.font = 'bold 14px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#000000';
    ctx.fillText(st.floatingDamage.text, STAGE_W / 2 + 1, px(st.floatingDamage.y) + 1);
    ctx.fillStyle = st.floatingDamage.color;
    ctx.fillText(st.floatingDamage.text, STAGE_W / 2, px(st.floatingDamage.y));
  }

  ctx.restore();
}

export function ArchDruidBossModal({
  avatar,
  difficulty,
  muted,
  autoRead,
  onToggleMute,
  onToggleAutoRead,
  onVictory,
  onClose,
}: ArchDruidBossModalProps) {
  const maxPlayerHearts = getDifficultyConfig(difficulty).playerHearts;
  const displayName = getAdventurerDisplayName(avatar);
  const avatarRef = useRef(avatar);
  avatarRef.current = avatar;
  const [deck, setDeck] = useState<ShuffledArchDruidQuestion[]>(() => buildShuffledArchDruidDeck());
  const [questionIdx, setQuestionIdx] = useState(0);
  const [bossHp, setBossHp] = useState(MAX_BOSS_HP);
  const [hearts, setHearts] = useState(maxPlayerHearts);
  const [phase, setPhase] = useState<BattlePhase>('question');
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [battleLog, setBattleLog] = useState(
    'THE ARCH-DRUID SUMMONS THE TRIAL OF WISDOM! ANSWER CORRECTLY TO STRIKE WITH CELTIC LIGHTNING!'
  );

  useEffect(() => {
    setMusicLowHealth(hearts === 1);
    return () => setMusicLowHealth(false);
  }, [hearts]);

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, []);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const timerRef = useRef<number | null>(null);
  const animRef = useRef<StageAnimState>({
    time: 0,
    bossHp: MAX_BOSS_HP,
    bossFlash: 0,
    bossShake: 0,
    stageShake: 0,
    lightningTimer: 0,
    lightningSeed: 1,
    bossBlastTimer: 0,
    playerRedFlash: 0,
    victoryBurst: 0,
    floatingDamage: null,
    sparks: [],
  });

  const currentQuestion = deck[questionIdx % deck.length];
  const questionSpeechText = `${currentQuestion.question} Option A: ${currentQuestion.options[0]}. Option B: ${currentQuestion.options[1]}. Option C: ${currentQuestion.options[2]}. Option D: ${currentQuestion.options[3]}.`;
  const factSpeechText = `Correct answer: ${currentQuestion.options[currentQuestion.correctIndex]}. ${currentQuestion.factExplanation}`;

  useEffect(() => {
    if (!autoRead) return;
    if (phase === 'question') {
      speakText(questionSpeechText);
    } else if (phase === 'learn_fact' || phase === 'defeat') {
      speakText(factSpeechText);
    }
    return () => {
      stopSpeech();
    };
  }, [autoRead, factSpeechText, phase, questionIdx, questionSpeechText]);

  const spawnSparks = useCallback((x: number, y: number, color: string, count: number, speed = 82) => {
    const st = animRef.current;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const mag = speed * (0.45 + Math.random() * 0.7);
      st.sparks.push({
        x,
        y,
        vx: Math.cos(ang) * mag,
        vy: Math.sin(ang) * mag - 15,
        size: i % 2 === 0 ? 4 : 3,
        color,
        life: 0.45 + Math.random() * 0.3,
        maxLife: 0.75,
      });
    }
  }, []);

  // Main 60fps retro battle stage animation loop (cleanly cancels RAF on unmount)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId: number | null = null;
    let lastNow = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      const st = animRef.current;
      st.time += dt;

      if (st.bossFlash > 0) st.bossFlash = Math.max(0, st.bossFlash - dt);
      if (st.bossShake > 0) st.bossShake = Math.max(0, st.bossShake - dt);
      if (st.stageShake > 0) st.stageShake = Math.max(0, st.stageShake - dt);
      if (st.lightningTimer > 0) st.lightningTimer = Math.max(0, st.lightningTimer - dt);
      if (st.bossBlastTimer > 0) st.bossBlastTimer = Math.max(0, st.bossBlastTimer - dt);
      if (st.playerRedFlash > 0) st.playerRedFlash = Math.max(0, st.playerRedFlash - dt);
      if (st.bossHp <= 0 && st.victoryBurst < 1) {
        st.victoryBurst = Math.min(1, st.victoryBurst + dt * 0.75);
      }
      if (st.floatingDamage) {
        st.floatingDamage.y -= 22 * dt;
        st.floatingDamage.life -= dt;
        if (st.floatingDamage.life <= 0) st.floatingDamage = null;
      }

      for (let i = st.sparks.length - 1; i >= 0; i--) {
        const sp = st.sparks[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vy += 110 * dt;
        sp.life -= dt;
        if (sp.life <= 0) st.sparks.splice(i, 1);
      }

      drawBattleStage(ctx, st, avatarRef.current);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const advanceToNextQuestion = useCallback(() => {
    stopSpeech();
    setSelectedIdx(null);
    setQuestionIdx((prev) => {
      const next = prev + 1;
      if (next >= deck.length) {
        setDeck(buildShuffledArchDruidDeck());
        return 0;
      }
      return next;
    });
    setPhase('question');
    setBattleLog('THE ARCH-DRUID RAISES HIS OAK STAFF FOR THE NEXT CHALLENGE!');
  }, [deck.length]);

  const handleRetryBattle = useCallback(() => {
    stopSpeech();
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    playRetroStart(muted);
    setDeck(buildShuffledArchDruidDeck());
    setQuestionIdx(0);
    setBossHp(MAX_BOSS_HP);
    setHearts(maxPlayerHearts);
    setSelectedIdx(null);
    setPhase('question');
    setBattleLog('YOU RETURN TO THE SACRED CIRCLE! STRIKE THE ARCH-DRUID WITH YOUR KNOWLEDGE!');
    animRef.current.bossHp = MAX_BOSS_HP;
    animRef.current.victoryBurst = 0;
    animRef.current.sparks = [];
    animRef.current.floatingDamage = null;
  }, [maxPlayerHearts, muted]);

  const handleSelectOption = useCallback(
    (optIndex: number) => {
      if (phase !== 'question') return;
      stopSpeech();
      setSelectedIdx(optIndex);
      const isCorrect = optIndex === currentQuestion.correctIndex;

      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }

      if (isCorrect) {
        const nextBossHp = Math.max(0, bossHp - 1);
        setBossHp(nextBossHp);
        setPhase('player_attack');

        const st = animRef.current;
        st.bossHp = nextBossHp;
        st.lightningTimer = 0.52;
        st.lightningSeed += 1;
        st.bossFlash = 0.55;
        st.bossShake = 0.45;
        st.stageShake = 0.32;
        st.floatingDamage = {
          text: '-1 BOSS HP!',
          color: '#ffe875',
          y: 44,
          life: 0.95,
        };
        spawnSparks(252, 72, '#ffe875', 20, 96);
        spawnSparks(252, 72, '#7ae8ff', 10, 74);

        if (nextBossHp <= 0) {
          playRetroBossHit(muted);
          setBattleLog('DIRECT CELTIC LIGHTNING STRIKE! THE ARCH-DRUID’S WARD SHATTERS!');
          timerRef.current = window.setTimeout(() => {
            playRetroStageClear(muted);
            spawnSparks(252, 70, '#f8cc28', 28, 110);
            spawnSparks(252, 70, '#7dff8e', 18, 88);
            setPhase('victory');
            setBattleLog(
              'THE ARCH-DRUID BOWS IN HONOUR: "YOU HAVE MASTERED THE HISTORY OF ANCIENT ÉIRE!"'
            );
          }, 820);
        } else {
          playRetroBossHit(muted);
          playRetroTorc(muted);
          setBattleLog(
            `GOLDEN CELTIC LIGHTNING HITS! THE ARCH-DRUID DROPS TO ${nextBossHp} / ${MAX_BOSS_HP} HP!`
          );
          timerRef.current = window.setTimeout(() => {
            advanceToNextQuestion();
          }, 1150);
        }
      } else {
        const nextHearts = Math.max(0, hearts - 1);
        setHearts(nextHearts);
        setPhase('boss_attack');

        const st = animRef.current;
        st.bossBlastTimer = 0.55;
        st.stageShake = 0.32;
        st.playerRedFlash = 0.45;
        st.floatingDamage = {
          text: '-1 HEART!',
          color: '#ff6b57',
          y: 96,
          life: 0.95,
        };
        playRetroHurt(muted);
        spawnSparks(96, 102, '#ff6b57', 16, 86);

        setBattleLog('THE ARCH-DRUID STRIKES BACK! READ THE TRUE HISTORICAL FACT BELOW.');

        timerRef.current = window.setTimeout(() => {
          if (nextHearts <= 0) {
            setPhase('defeat');
          } else {
            setPhase('learn_fact');
          }
        }, 720);
      }
    },
    [advanceToNextQuestion, bossHp, currentQuestion.correctIndex, hearts, muted, phase, spawnSparks]
  );

  // Keyboard shortcuts: 1-4 or A-D to answer, Enter/Space to continue after fact lesson
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (phase === 'question') {
        if (e.key === '1' || e.key.toLowerCase() === 'a') handleSelectOption(0);
        else if (e.key === '2' || e.key.toLowerCase() === 'b') handleSelectOption(1);
        else if (e.key === '3' || e.key.toLowerCase() === 'c') handleSelectOption(2);
        else if (e.key === '4' || e.key.toLowerCase() === 'd') handleSelectOption(3);
      } else if (phase === 'learn_fact' && (e.code === 'Space' || e.code === 'Enter')) {
        e.preventDefault();
        playRetroStart(muted);
        advanceToNextQuestion();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [advanceToNextQuestion, handleSelectOption, muted, phase]);

  return (
    <div
      className="fixed inset-0 z-[65] flex items-center justify-center bg-[#030712]/92 p-2 sm:p-4 overflow-hidden"
      style={{ fontFamily: nesFont }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="arch-druid-boss-title"
    >
      <div
        className="relative w-full max-w-[820px] max-h-[94vh] flex flex-col bg-[#081024] text-[#fcfcfc] overflow-hidden select-none"
        style={{
          border: '3px solid #f8cc28',
          outline: '2px solid #fcfcfc',
          outlineOffset: '-7px',
          boxShadow: '0 0 36px rgba(248, 204, 40, 0.35), 10px 10px 0 #000000',
        }}
      >
        {/* Top Retro 16-bit Battle HUD: Dynamic Player Hearts · Boss 6-HP Bar · Auto-Read · Mute & Close */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-5 py-2.5 bg-[#000000] border-b-2 border-[#f8cc28] shrink-0">
          {/* Dynamic Player Hearts (5 Easy / 3 Medium / 2 Hard) */}
          <div className="flex items-center gap-1.5 shrink-0" aria-label={`${displayName}: ${hearts} of ${maxPlayerHearts} hearts remaining`}>
            <span className="text-[10px] font-bold uppercase text-[#ffe875] hidden sm:inline max-w-[96px] truncate">
              {displayName}
            </span>
            <div className="flex items-center gap-1">
              {Array.from({ length: maxPlayerHearts }).map((_, i) => (
                <Heart
                  key={i}
                  className={`w-4 h-4 sm:w-5 sm:h-5 ${
                    i < hearts ? 'text-[#f0473a] fill-[#f0473a]' : 'text-[#3d4454] fill-transparent'
                  }`}
                />
              ))}
            </div>
            <span className="text-xs font-bold tabular-nums text-[#fcfcfc]">
              {hearts}/{maxPlayerHearts}
            </span>
          </div>

          {/* Boss Title & 6-HP Segmented Health Bar */}
          <div className="flex-1 min-w-[200px] max-w-[380px] mx-auto">
            <div className="flex items-center justify-between gap-2 text-[10px] sm:text-xs font-bold uppercase">
              <h2
                id="arch-druid-boss-title"
                className="text-[#ffe875] tracking-[0.05em] truncate"
              >
                THE ARCH-DRUID OF ANCIENT ÉIRE
              </h2>
              <span className="text-[#7dff8e] tabular-nums shrink-0">
                HP {bossHp}/{MAX_BOSS_HP}
              </span>
            </div>
            <div
              className="mt-1 grid grid-cols-6 gap-1 p-0.5 bg-[#121c33] border-2 border-[#fcfcfc]"
              role="progressbar"
              aria-valuenow={bossHp}
              aria-valuemin={0}
              aria-valuemax={MAX_BOSS_HP}
              aria-label="Arch-Druid Health"
            >
              {Array.from({ length: MAX_BOSS_HP }).map((_, i) => {
                const filled = i < bossHp;
                const low = bossHp <= 2;
                return (
                  <div
                    key={i}
                    className={`h-3 transition-colors duration-200 ${
                      filled
                        ? low
                          ? 'bg-[#f0473a]'
                          : 'bg-[#28c76f]'
                        : 'bg-[#1c263b]'
                    }`}
                  />
                );
              })}
            </div>
          </div>

          {/* Audio Auto-Read, Mute & Return to Map Controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            <NowPlayingLabel muted={muted} />
            <AutoReadToggleButton autoRead={autoRead} onToggle={onToggleAutoRead} compact />
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute music and sound' : 'Mute music and sound'}
              title={muted ? 'Unmute music and sound' : 'Mute music and sound'}
              className="w-9 h-9 bg-[#16223a] hover:bg-[#233457] border-2 border-[#fcfcfc] flex items-center justify-center text-[#fcfcfc] cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4 text-[#ff8888]" /> : <Volume2 className="w-4 h-4 text-[#7dff8e]" />}
            </button>
            <button
              type="button"
              onClick={() => {
                stopSpeech();
                onClose();
              }}
              aria-label="Return to map"
              title="Return to map"
              className="w-9 h-9 bg-[#4a1814] hover:bg-[#73231d] border-2 border-[#fcfcfc] flex items-center justify-center text-[#fcfcfc] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Center 16-bit Pixel-Art Battle Stage */}
        <div className="relative bg-[#060c1d] border-b-2 border-[#3a4f78] shrink-0">
          <canvas
            ref={canvasRef}
            width={STAGE_W}
            height={STAGE_H}
            className="block w-full h-[156px] sm:h-[200px] object-contain mx-auto"
            style={{ imageRendering: 'pixelated' }}
          />
          <div className="px-4 py-1.5 bg-[#040814]/95 border-t border-[#253659] text-center">
            <p className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.04em] text-[#ffe875]">
              {battleLog}
            </p>
          </div>
        </div>

        {/* Bottom 16-bit RPG Command & Historical Challenge Box */}
        <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 py-4 bg-[#0b152c]">
          {phase === 'victory' ? (
            <div className="py-3 text-center flex flex-col items-center gap-3">
              <div className="flex items-center gap-2 text-xs sm:text-sm font-bold uppercase text-[#7dff8e]">
                <Sparkles className="w-4 h-4 text-[#f8cc28]" />
                <span>FINAL KNOWLEDGE BOSS DEFEATED!</span>
                <Sparkles className="w-4 h-4 text-[#f8cc28]" />
              </div>
              <p
                className="max-w-[580px] text-[18px] sm:text-[19px] font-medium leading-[1.5] text-[#fcfcfc]"
                style={{ fontFamily: DIALOGUE_BODY_FONT }}
              >
                The Arch-Druid lowers his oak staff and blesses your 12 Relics. Claim your Master of Ancient Éire celebration!
              </p>
              <button
                type="button"
                onClick={() => {
                  stopSpeech();
                  playRetroStart(muted);
                  onVictory();
                }}
                className="mt-1 min-h-[52px] px-6 py-2.5 bg-[#007c2c] hover:bg-[#009c38] border-2 border-[#f8cc28] text-[#ffffff] text-xs sm:text-sm font-bold uppercase tracking-[0.06em] cursor-pointer shadow-[0_4px_0_#003b14]"
              >
                ★ OPEN 12/12 CONGRATULATIONS SCREEN ▶
              </button>
            </div>
          ) : phase === 'defeat' ? (
            <div className="py-3 text-center flex flex-col items-center gap-3">
              <p className="text-sm sm:text-base font-bold uppercase text-[#ff8888]">
                OUT OF HEARTS! THE ARCH-DRUID PREVAILS FOR NOW
              </p>
              <div className="w-full max-w-[600px] px-4 py-3 bg-[#101e3b] border-2 border-[#6a84b0] text-left">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-bold uppercase text-[#ffe875]">
                    REMEMBER THIS FACT FOR NEXT TIME ({currentQuestion.locationLabel}):
                  </p>
                  <ReadAloudButton text={factSpeechText} />
                </div>
                <p
                  className="mt-1.5 text-[17px] sm:text-[18px] font-medium leading-[1.5] text-[#fcfcfc]"
                  style={{ fontFamily: DIALOGUE_BODY_FONT }}
                >
                  {currentQuestion.factExplanation}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-3 mt-1">
                <button
                  type="button"
                  onClick={handleRetryBattle}
                  className="min-h-[48px] px-5 py-2 bg-[#007c2c] hover:bg-[#009c38] border-2 border-[#f8cc28] text-[#ffffff] text-xs sm:text-sm font-bold uppercase tracking-[0.05em] flex items-center gap-2 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>RETRY ARCH-DRUID BATTLE</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopSpeech();
                    onClose();
                  }}
                  className="min-h-[48px] px-5 py-2 bg-[#1a2742] hover:bg-[#26385e] border-2 border-[#fcfcfc] text-[#fcfcfc] text-xs sm:text-sm font-bold uppercase tracking-[0.05em] cursor-pointer"
                >
                  RETURN TO MAP
                </button>
              </div>
            </div>
          ) : phase === 'learn_fact' ? (
            <div className="flex flex-col gap-3">
              <div className="px-4 py-3.5 bg-[#111f3d] border-2 border-[#f8cc28] text-left">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase text-[#ffe875]">
                    <Shield className="w-4 h-4 shrink-0" />
                    <span>ANCIENT LORE LESSON · {currentQuestion.locationLabel}</span>
                  </div>
                  <ReadAloudButton text={factSpeechText} />
                </div>
                <p
                  className="mt-2 text-[17px] sm:text-[18px] font-bold leading-[1.4] text-[#7dff8e]"
                  style={{ fontFamily: DIALOGUE_BODY_FONT }}
                >
                  Correct answer: {currentQuestion.options[currentQuestion.correctIndex]}
                </p>
                <p
                  className="mt-1.5 text-[17px] sm:text-[18px] font-medium leading-[1.5] text-[#e6f0ff]"
                  style={{ fontFamily: DIALOGUE_BODY_FONT }}
                >
                  {currentQuestion.factExplanation}
                </p>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    playRetroStart(muted);
                    advanceToNextQuestion();
                  }}
                  className="min-h-[48px] px-6 py-2 bg-[#007c2c] hover:bg-[#009c38] border-2 border-[#fcfcfc] text-[#ffffff] text-xs sm:text-sm font-bold uppercase tracking-[0.06em] cursor-pointer"
                >
                  CONTINUE BATTLE ▶
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {/* Quiet unboxed metadata line + explicit Read Aloud button */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold uppercase text-[#9db6d6]">
                <span>
                  FINAL KNOWLEDGE TRIAL · {currentQuestion.locationLabel}
                </span>
                <div className="flex items-center gap-2.5">
                  <ReadAloudButton text={questionSpeechText} />
                  <span className="text-[#ffe875] flex items-center gap-1">
                    <Zap className="w-3.5 h-3.5" />
                    <span>{bossHp} STRIKES LEFT</span>
                  </span>
                </div>
              </div>

              <p
                className="text-[18px] sm:text-[19px] font-semibold leading-[1.5] text-[#ffffff]"
                style={{ fontFamily: DIALOGUE_BODY_FONT }}
              >
                {currentQuestion.question}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {currentQuestion.options.map((opt, idx) => {
                  const isPicked = selectedIdx === idx;
                  const isCorrect = idx === currentQuestion.correctIndex;
                  let btnClass =
                    'bg-[#132242] hover:bg-[#1e3769] border-[#8ea8d4] hover:border-[#f8cc28] text-[#fcfcfc]';

                  if (phase !== 'question') {
                    if (isCorrect) {
                      btnClass = 'bg-[#006b26] border-[#7dff8e] text-[#ffffff]';
                    } else if (isPicked) {
                      btnClass = 'bg-[#6b1a16] border-[#ff6b57] text-[#ffd4d0]';
                    } else {
                      btnClass = 'bg-[#0e172c] border-[#2e3f63] text-[#7e91b5] opacity-75';
                    }
                  }

                  return (
                    <button
                      key={`${currentQuestion.id}-${idx}`}
                      type="button"
                      disabled={phase !== 'question'}
                      onClick={() => handleSelectOption(idx)}
                      className={`min-h-[52px] px-3.5 py-2.5 border-2 text-left text-[15px] sm:text-[16px] font-semibold leading-[1.4] flex items-center gap-2.5 transition-colors ${
                        phase === 'question' ? 'cursor-pointer' : 'cursor-default'
                      } ${btnClass}`}
                      style={{ fontFamily: DIALOGUE_BODY_FONT }}
                    >
                      <span
                        className="w-6 h-6 shrink-0 bg-[#050a16] border border-[#f8cc28] text-[#ffe875] flex items-center justify-center text-xs font-bold"
                        style={{ fontFamily: nesFont }}
                      >
                        {OPTION_KEYS[idx]}
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
