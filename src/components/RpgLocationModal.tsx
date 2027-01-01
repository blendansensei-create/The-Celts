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
import { setMusicLowHealth } from '../utils/chiptuneEngine';
import { NowPlayingLabel } from './NowPlayingLabel';
import {
  CROAGH_QUIZ_QUESTIONS,
  LOCATION_INTERACTABLES,
  Rect,
  RPG_H,
  RPG_LOCATIONS,
  RPG_W,
  RpgDialogue,
  RpgLocationId,
  getRpgLocation,
} from './rpg/rpgData';
import {
  DunFortState,
  FacingDir,
  MirrorPedestal,
  PressurePlate,
  RpgRenderState,
  WindGust,
  renderRpgFrame,
} from './rpg/rpgRenderer';
import {
  createCashelBossSeed,
  createDruidsGateSeed,
  createExtendedRoomSeed,
  createTaraGauntletSeed,
  createUisneachRelaySeed,
  getExtendedPrompt,
  handleExtendedPreSwingAction,
  handleExtendedSwingCombat,
  stepExtendedLocation,
  tryPushDruidsGateBlock,
} from './rpg/rpgEngineExt';
import { RelicPixelIcon } from './rpg/RelicArtwork';
import { getRpgBackingScale } from './rpg/crispCanvasText';
import { NavanMemoryModal } from './rpg/NavanMemoryModal';
import { CashelOghamModal } from './rpg/CashelOghamModal';
import { getLearningGate } from '../data/learningGateData';
import { LearningDialogueBox } from './LearningDialogueBox';
import { DifficultyLevel, getDifficultyConfig } from '../data/difficultyConfig';
import { AutoReadToggleButton, ReadAloudButton } from './AutoReadToggleButton';
import { speakText, stopSpeech } from '../utils/speechAccessibility';
import { DIALOGUE_BODY_FONT, toReadableMixedCase } from '../utils/readableText';
import {
  playRetroBeacon,
  playRetroBonk,
  playRetroBossHit,
  playRetroBump,
  playRetroHurt,
  playRetroMirrorTurn,
  playRetroSplash,
  playRetroStageClear,
  playRetroStart,
  playRetroSwing,
  playRetroTorc,
  playRetroWind,
  playStoneGrind,
} from '../utils/retroAudio';

interface RpgLocationModalProps {
  initialLocationId: RpgLocationId;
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

const DIR_ORDER: FacingDir[] = ['up', 'right', 'down', 'left'];

function overlaps(ax: number, ay: number, aw: number, ah: number, bx: number, by: number, bw: number, bh: number) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

/** Liang-Barsky line segment vs AABB intersection test for basalt pillar shockwave cover */
function segmentIntersectsRect(x1: number, y1: number, x2: number, y2: number, r: Rect, pad = 2): boolean {
  const minX = r.x - pad;
  const maxX = r.x + r.w + pad;
  const minY = r.y - pad;
  const maxY = r.y + r.h + pad;
  const dx = x2 - x1;
  const dy = y2 - y1;
  let t0 = 0;
  let t1 = 1;
  const checks: Array<[number, number]> = [
    [-dx, x1 - minX],
    [dx, maxX - x1],
    [-dy, y1 - minY],
    [dy, maxY - y1],
  ];
  for (const [p, q] of checks) {
    if (Math.abs(p) < 1e-6) {
      if (q < 0) return false;
    } else {
      const t = q / p;
      if (p < 0) {
        if (t > t1) return false;
        if (t > t0) t0 = t;
      } else {
        if (t < t0) return false;
        if (t < t1) t1 = t;
      }
    }
  }
  return t0 <= t1;
}

function createRoomState(locationId: RpgLocationId, difficulty: DifficultyLevel): RpgRenderState {
  const diff = getDifficultyConfig(difficulty);
  const basePlayer = {
    x: 232,
    y: 226,
    w: 16,
    h: 18,
    facing: 'up' as FacingDir,
    moving: false,
    invuln: 0,
    swingTimer: 0,
    swingAngle: -Math.PI / 2,
  };

  let walls: Rect[] = [];
  let mirrors: MirrorPedestal[] = [];
  let standingStones: Rect[] = [];
  let basaltPillars: Rect[] = [];
  let plates: PressurePlate[] = [];
  let gusts: WindGust[] = [];
  const ext = createExtendedRoomSeed(locationId);
  const druidsGate = createDruidsGateSeed();
  const taraGauntlet = createTaraGauntletSeed();
  const uisneachRelay = createUisneachRelaySeed(diff.uisneachTimerSecs);
  const cashelBoss = createCashelBossSeed();
  let dunFort: DunFortState = {
    levers: [],
    gateOpen: false,
    gateProgress: 0,
    galePhase: 'calm',
    galeTimer: 5.0,
    sheltered: true,
    shelterWalls: [],
    boars: [],
  };

  if (locationId === 'newgrange') {
    basePlayer.x = 232;
    basePlayer.y = 228;
    // Cruciform passage tomb boundary walls
    walls = [
      { x: 0, y: 0, w: 480, h: 38 }, // North ceiling
      { x: 0, y: 38, w: 196, h: 44 }, // North-west mass
      { x: 284, y: 38, w: 196, h: 44 }, // North-east mass
      { x: 0, y: 82, w: 96, h: 188 }, // West wall
      { x: 384, y: 82, w: 96, h: 188 }, // East wall
      { x: 96, y: 194, w: 92, h: 76 }, // South-west corridor wall
      { x: 292, y: 194, w: 92, h: 76 }, // South-east corridor wall
      { x: 188, y: 258, w: 104, h: 12 }, // South door rim
      { x: 224, y: 52, w: 32, h: 24 }, // Inner solstice altar
    ];
    mirrors = [
      { id: 1, x: 240, y: 170, dir: 'right', targetDir: 'left' },
      { id: 2, x: 136, y: 170, dir: 'down', targetDir: 'up' },
      { id: 3, x: 136, y: 106, dir: 'left', targetDir: 'right' },
    ];
  } else if (locationId === 'causeway') {
    basePlayer.x = 232;
    basePlayer.y = 224;
    basaltPillars = [
      { x: 118, y: 92, w: 28, h: 28 },
      { x: 334, y: 92, w: 28, h: 28 },
      { x: 118, y: 184, w: 28, h: 28 },
      { x: 334, y: 184, w: 28, h: 28 },
    ];
    walls = [
      { x: 0, y: 0, w: 480, h: 44 }, // Northern sea edge
      { x: 0, y: 44, w: 56, h: 226 }, // West sea edge
      { x: 424, y: 44, w: 56, h: 226 }, // East sea edge
      { x: 56, y: 250, w: 368, h: 20 }, // South edge
      ...basaltPillars,
    ];
  } else if (locationId === 'navan') {
    basePlayer.x = 232;
    basePlayer.y = 216;
    // 4 carved oak timber pillars framing the peaceful Emain Macha sanctuary + central Memory Altar
    standingStones = [
      { x: 106, y: 70, w: 28, h: 28 },
      { x: 346, y: 70, w: 28, h: 28 },
      { x: 106, y: 174, w: 28, h: 28 },
      { x: 346, y: 174, w: 28, h: 28 },
    ];
    walls = [
      { x: 0, y: 0, w: 480, h: 40 }, // Northern palisade wall
      { x: 0, y: 40, w: 48, h: 230 }, // Western palisade wall
      { x: 432, y: 40, w: 48, h: 230 }, // Eastern palisade wall
      { x: 48, y: 246, w: 384, h: 24 }, // Southern palisade wall
      { x: 216, y: 112, w: 48, h: 32 }, // Central Memory Altar
      ...standingStones,
    ];
  } else if (locationId === 'dun') {
    // Location 7: Dún Aonghasa — Semi-Circular Cliff Fort, 2 Signal Levers, Locked Stone Gate & Atlantic Gale!
    basePlayer.x = 232;
    basePlayer.y = 192;
    basePlayer.facing = 'up';
    const shelterWalls: Rect[] = [
      // Concentric curved dry-stone walls creating narrow sheltered pockets (44px+ lanes between them)
      { x: 96, y: 112, w: 62, h: 14 },
      { x: 322, y: 112, w: 62, h: 14 },
      { x: 204, y: 126, w: 72, h: 14 },
      { x: 96, y: 170, w: 62, h: 14 },
      { x: 322, y: 170, w: 62, h: 14 },
      { x: 204, y: 170, w: 72, h: 14 },
    ];
    walls = [
      // Semi-circular outer dry-stone fort rim (NO south wall — sheer Atlantic cliff drop at y = 224!)
      { x: 140, y: 20, w: 200, h: 16 },
      { x: 66, y: 28, w: 80, h: 14 },
      { x: 38, y: 38, w: 34, h: 14 },
      { x: 334, y: 28, w: 80, h: 14 },
      { x: 408, y: 38, w: 34, h: 14 },
      { x: 34, y: 50, w: 14, h: 174 },
      { x: 432, y: 50, w: 14, h: 174 },
      // Inner Fort Apex Relic Vault walls (Locked Stone Gate sits in gap x: 222..258, y: 76..88)
      { x: 184, y: 36, w: 14, h: 52 },
      { x: 282, y: 36, w: 14, h: 52 },
      { x: 198, y: 76, w: 24, h: 12 },
      { x: 258, y: 76, w: 24, h: 12 },
      ...shelterWalls,
    ];
    dunFort = {
      levers: [
        { id: 1, x: 68, y: 66, pulled: false, label: 'WEST LEVER' },
        { id: 2, x: 412, y: 66, pulled: false, label: 'EAST LEVER' },
      ],
      gateOpen: false,
      gateProgress: 0,
      galePhase: 'calm',
      galeTimer: 5.0,
      sheltered: true,
      shelterWalls,
      boars: [
        { id: 1, x: 96, y: 86, w: 22, h: 15, vx: 48, minX: 64, maxX: 174, stunTimer: 0 },
        { id: 2, x: 362, y: 86, w: 22, h: 15, vx: -48, minX: 306, maxX: 416, stunTimer: 0 },
      ],
    };
    plates = [];
    gusts = [];
  } else {
    basePlayer.x = ext.playerX;
    basePlayer.y = ext.playerY;
    walls = ext.walls;
  }

  const state: RpgRenderState = {
    locationId,
    briefingUnlocked: false,
    time: 0,
    player: basePlayer,
    walls,
    nearbyPrompt: null,
    relicDrop: { x: 240, y: 120, spawned: false, collected: false },
    particles: [],
    screenShake: 0,
    mirrors,
    beamPath: [],
    altarLit: false,
    druidsGate,
    causewayActive: false,
    basaltPillars,
    ben: {
      x: 240,
      y: 96,
      hp: diff.bossHp,
      maxHp: diff.bossHp,
      state: 'walk',
      stateTimer: 3.1,
      hitThisStun: false,
      boulderTimer: 1.4,
      flashTimer: 0,
      throwAnim: 0,
      facing: 1,
      defeated: false,
    },
    rollingBoulders: [],
    shockwaves: [],
    taraGauntlet,
    navanActive: false,
    navanSolved: false,
    standingStones,
    hound: {
      x: 240,
      y: 88,
      hp: 6,
      maxHp: 6,
      state: 'defeated',
      stateTimer: 1.1,
      chargeDx: 0,
      chargeDy: 1,
      telegraphTargetX: 240,
      telegraphTargetY: 220,
      hitThisStun: false,
      chargesRemaining: 0,
      flashTimer: 0,
      facing: 1,
    },
    sliotar: null,
    plates,
    gusts,
    dunFort,
    collectibles: locationId === 'dun' ? [] : ext.collectibles,
    hearthLit: false,
    braziers: ext.braziers,
    nextBrazierIndex: 0,
    carryingFlame: false,
    emberGusts: ext.emberGusts,
    uisneachRelay,
    rathcroghanActive: false,
    runeSwitches: ext.runeSwitches,
    guardian: ext.guardian,
    boars: ext.boars,
    rollingRocks: ext.rollingRocks,
    croaghQuizDone: false,
    croaghGateProgress: 0,
    cashelActive: false,
    cashelVaultUnlocked: false,
    cashelBoss,
    champion: ext.champion,
    spears: ext.spears,
  };

  if (locationId === 'newgrange') {
    recomputeNewgrangeBeam(state);
  }

  return state;
}

function recomputeNewgrangeBeam(state: RpgRenderState) {
  const m1 = state.mirrors[0];
  const m2 = state.mirrors[1];
  const m3 = state.mirrors[2];
  const path: Array<{ x: number; y: number }> = [
    { x: 240, y: 258 },
    { x: m1.x, y: m1.y },
  ];

  const stub = (from: { x: number; y: number }, dir: FacingDir, len = 44) => ({
    x: from.x + (dir === 'right' ? len : dir === 'left' ? -len : 0),
    y: from.y + (dir === 'down' ? len : dir === 'up' ? -len : 0),
  });

  if (m1.dir === 'left') {
    path.push({ x: m2.x, y: m2.y });
    if (m2.dir === 'up') {
      path.push({ x: m3.x, y: m3.y });
      if (m3.dir === 'right') {
        path.push({ x: 240, y: m3.y });
        path.push({ x: 240, y: 66 });
        state.altarLit = true;
      } else {
        path.push(stub(m3, m3.dir, 36));
        state.altarLit = false;
      }
    } else {
      path.push(stub(m2, m2.dir, 36));
      state.altarLit = false;
    }
  } else {
    path.push(stub(m1, m1.dir, 40));
    state.altarLit = false;
  }

  state.beamPath = path;
}

export function RpgLocationModal({
  initialLocationId,
  difficulty,
  muted,
  onToggleMute,
  autoRead,
  onToggleAutoRead,
  onEarnRelic,
  onSelectNextLocation,
  onClose,
}: RpgLocationModalProps) {
  const diffConfig = getDifficultyConfig(difficulty);
  const [locationId, setLocationId] = useState<RpgLocationId>(initialLocationId);
  const [hearts, setHearts] = useState(() => diffConfig.playerHearts);
  const [briefingUnlocked, setBriefingUnlocked] = useState(false);
  const [activeDialogue, setActiveDialogue] = useState<{ targetId: string; dialogue: RpgDialogue } | null>(null);
  const [croaghQuizIdx, setCroaghQuizIdx] = useState<number | null>(null);
  const [navanMemoryOpen, setNavanMemoryOpen] = useState(false);
  const [cashelVaultOpen, setCashelVaultOpen] = useState(false);
  const [quizFeedback, setQuizFeedback] = useState<string | null>(null);
  const [noticeText, setNoticeText] = useState<string | null>(null);
  const [relicCardOpen, setRelicCardOpen] = useState(false);
  const [resetBanner, setResetBanner] = useState(false);
  const [actionLabel, setActionLabel] = useState('SWING');
  const [floatingPrompt, setFloatingPrompt] = useState<{ x: number; y: number; text: string } | null>(null);
  const [backingScale, setBackingScale] = useState<number>(() => getRpgBackingScale());
  const [canvasBox, setCanvasBox] = useState<{ w: number; h: number } | null>(null);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const resetRoomTimerRef = useRef<number | null>(null);
  const noticeTimerRef = useRef<number | null>(null);
  const stateRef = useRef<RpgRenderState>(createRoomState(initialLocationId, difficulty));
  const lastPromptKeyRef = useRef<string>('');
  const heartsRef = useRef(diffConfig.playerHearts);
  const diffConfigRef = useRef(diffConfig);
  const briefingUnlockedRef = useRef(false);
  const lockedNoticeCooldownRef = useRef(0);
  const mutedRef = useRef(muted);
  const dialogueOpenRef = useRef(false);
  const quizOpenRef = useRef(false);
  const navanMemoryOpenRef = useRef(false);
  const cashelVaultOpenRef = useRef(false);
  const relicOpenRef = useRef(false);
  const windSfxCooldownRef = useRef(0);
  const boulderIdRef = useRef(1);
  const extraTimersRef = useRef({ cashelCycleCount: 0, spearId: 1 });

  useEffect(() => {
    setMusicLowHealth(hearts === 1);
    return () => setMusicLowHealth(false);
  }, [hearts]);

  // Multi-touch pointer sets for Surface Pro D-pad + keyboard
  const upPtrs = useRef<Set<number>>(new Set());
  const downPtrs = useRef<Set<number>>(new Set());
  const leftPtrs = useRef<Set<number>>(new Set());
  const rightPtrs = useRef<Set<number>>(new Set());
  const keysRef = useRef({ up: false, down: false, left: false, right: false });
  const [padActive, setPadActive] = useState({ up: false, down: false, left: false, right: false, a: false });

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    diffConfigRef.current = diffConfig;
  }, [diffConfig]);

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, []);

  // Auto-read Croagh Patrick Summit Hermit quiz questions when Auto-Read is ON
  useEffect(() => {
    if (croaghQuizIdx === null) {
      return;
    }
    const q = CROAGH_QUIZ_QUESTIONS[croaghQuizIdx];
    if (!q || !autoRead) return;
    const text = `Summit Hermit Trial, question ${croaghQuizIdx + 1} of 3. ${q.question} ${q.options
      .map((opt, i) => `Option ${i + 1}: ${opt}.`)
      .join(' ')}`;
    speakText(text);
    return () => {
      stopSpeech();
    };
  }, [croaghQuizIdx, autoRead]);

  useEffect(() => {
    dialogueOpenRef.current = activeDialogue !== null;
  }, [activeDialogue]);

  useEffect(() => {
    quizOpenRef.current = croaghQuizIdx !== null;
  }, [croaghQuizIdx]);

  useEffect(() => {
    navanMemoryOpenRef.current = navanMemoryOpen;
  }, [navanMemoryOpen]);

  useEffect(() => {
    cashelVaultOpenRef.current = cashelVaultOpen;
  }, [cashelVaultOpen]);

  useEffect(() => {
    relicOpenRef.current = relicCardOpen;
  }, [relicCardOpen]);

  // Keep the 2D RPG canvas strictly 16:9 (zero horizontal/vertical stretching!) and Hi-DPI crisp
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const ratio = RPG_W / RPG_H;
      let w = rect.width;
      let h = w / ratio;
      if (h > rect.height) {
        h = rect.height;
        w = h * ratio;
      }
      setCanvasBox({ w: Math.floor(w), h: Math.floor(h) });
      setBackingScale(getRpgBackingScale());
    };
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(el);
    window.addEventListener('resize', measure);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

  const showNotice = useCallback((msg: string) => {
    setNoticeText(msg);
    if (noticeTimerRef.current !== null) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => setNoticeText(null), 2300);
  }, []);

  const spawnSmoke = useCallback((x: number, y: number, color: string, count: number, speed = 58) => {
    const s = stateRef.current;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
      const mag = speed * (0.4 + Math.random() * 0.7);
      s.particles.push({
        x,
        y,
        vx: Math.cos(ang) * mag,
        vy: Math.sin(ang) * mag,
        size: i % 2 === 0 ? 4 : 3,
        color,
        life: 0.4 + Math.random() * 0.28,
        maxLife: 0.68,
      });
    }
  }, []);

  const loadLocation = useCallback(
    (nextId: RpgLocationId) => {
      stopSpeech();
      const maxH = diffConfigRef.current.playerHearts;
      stateRef.current = createRoomState(nextId, difficulty);
      heartsRef.current = maxH;
      briefingUnlockedRef.current = false;
      lockedNoticeCooldownRef.current = 0;
      extraTimersRef.current = { cashelCycleCount: 0, spearId: 1 };
      setLocationId(nextId);
      setHearts(maxH);
      setBriefingUnlocked(false);
      setActiveDialogue(null);
      setCroaghQuizIdx(null);
      setNavanMemoryOpen(false);
      setCashelVaultOpen(false);
      setQuizFeedback(null);
      setNoticeText(null);
      setRelicCardOpen(false);
      setResetBanner(false);
      lastPromptKeyRef.current = '';
      setFloatingPrompt(null);
    },
    [difficulty]
  );

  const handleUnlockBriefing = useCallback(() => {
    const s = stateRef.current;
    if (s.briefingUnlocked) return;
    s.briefingUnlocked = true;
    briefingUnlockedRef.current = true;
    setBriefingUnlocked(true);
    spawnSmoke(s.player.x + s.player.w / 2, s.player.y + s.player.h / 2, '#f8cc28', 18, 86);
    spawnSmoke(240, 130, '#7dff8e', 20, 92);
    const gate = getLearningGate(s.locationId);
    showNotice(gate.unlockCheck.successBanner);
  }, [showNotice, spawnSmoke]);

  const damagePlayer = useCallback(
    (bypassInvuln = false) => {
      const s = stateRef.current;
      if (!bypassInvuln && s.player.invuln > 0) return;
      heartsRef.current -= 1;
      s.player.invuln = 1.5;
      s.screenShake = 0.24;
      playRetroHurt(mutedRef.current);
      spawnSmoke(s.player.x + s.player.w / 2, s.player.y + s.player.h / 2, '#ff8888', 9, 65);
      setHearts(Math.max(0, heartsRef.current));

      if (heartsRef.current <= 0) {
        setCroaghQuizIdx(null);
        setNavanMemoryOpen(false);
        setCashelVaultOpen(false);
        setResetBanner(true);
        if (resetRoomTimerRef.current !== null) {
          window.clearTimeout(resetRoomTimerRef.current);
        }
        resetRoomTimerRef.current = window.setTimeout(() => {
          loadLocation(stateRef.current.locationId);
        }, 720);
      }
    },
    [loadLocation, spawnSmoke]
  );

  const handleCroaghQuizAnswer = useCallback(
    (optionIndex: number) => {
      stopSpeech();
      if (croaghQuizIdx === null) return;
      const q = CROAGH_QUIZ_QUESTIONS[croaghQuizIdx];
      if (!q) return;

      if (optionIndex === q.correctIndex) {
        setQuizFeedback(null);
        if (croaghQuizIdx < CROAGH_QUIZ_QUESTIONS.length - 1) {
          playRetroTorc(mutedRef.current);
          setCroaghQuizIdx(croaghQuizIdx + 1);
        } else {
          // Answered all 3 riddles correctly! Open the Summit Gate & spawn Lughnasadh Spear inside the chapel
          setCroaghQuizIdx(null);
          const s = stateRef.current;
          s.croaghQuizDone = true;
          if (!s.relicDrop.spawned) {
            s.relicDrop = { x: 240, y: 44, spawned: true, collected: false };
            s.screenShake = 0.22;
            playStoneGrind(mutedRef.current);
            playRetroStageClear(mutedRef.current);
            spawnSmoke(240, 68, '#d4b26a', 14, 64);
            spawnSmoke(240, 44, '#ffe066', 22, 90);
            showNotice('SUMMIT GATE OPENED! CLAIM THE LUGHNASADH SPEAR!');
          }
        }
      } else {
        // Wrong answer costs 1 heart and closes the gate/trial so pupils must read the 3 Trail Tablets!
        setCroaghQuizIdx(null);
        setQuizFeedback(null);
        damagePlayer(true);
        showNotice('WRONG ANSWER! -1 HEART — GATE STAYS SEALED! READ ALL 3 TABLETS!');
      }
    },
    [croaghQuizIdx, damagePlayer, showNotice, spawnSmoke]
  );

  const handleActionPress = useCallback(() => {
    // 1. If a Relic Card, Summit Quiz, Memory Game, or Ogham Code-Breaker is open, pressing A doesn't interfere
    if (
      relicOpenRef.current ||
      quizOpenRef.current ||
      navanMemoryOpenRef.current ||
      cashelVaultOpenRef.current
    ) {
      return;
    }

    // 2. While LearningDialogueBox is open, do NOT bypass its 1.5s anti-skip timer via touch A button
    if (dialogueOpenRef.current) {
      return;
    }

    const s = stateRef.current;
    const p = s.player;
    const pcx = p.x + p.w / 2;
    const pcy = p.y + p.h / 2;
    const gate = getLearningGate(s.locationId);

    // 3. Check nearby NPCs or carved stone tablets first (always accessible for reading!)
    for (const item of LOCATION_INTERACTABLES[s.locationId]) {
      const dist = Math.hypot(pcx - (item.x + item.w / 2), pcy - (item.y + item.h / 2));
      if (dist <= 36) {
        if (item.id === 'cp_hermit' && !s.briefingUnlocked) {
          playRetroBump(mutedRef.current);
          showNotice(gate.lockedPrompt);
          return;
        }
        playRetroStart(mutedRef.current);
        if (item.id === 'cp_hermit' && !s.croaghQuizDone) {
          setQuizFeedback(null);
          setCroaghQuizIdx(0);
          return;
        }
        setActiveDialogue({ targetId: item.id, dialogue: item.dialogue });
        return;
      }
    }

    // 3b. Mandatory Learning Gate: keep puzzle objects & combat sealed until entrance briefing is passed!
    if (!s.briefingUnlocked) {
      playRetroBump(mutedRef.current);
      showNotice(gate.lockedPrompt);
      return;
    }

    // 4. Location 4: Rotate nearby stone mirror pedestal!
    if (s.locationId === 'newgrange' && !s.altarLit) {
      for (const m of s.mirrors) {
        if (Math.hypot(pcx - m.x, pcy - m.y) <= 34) {
          const idx = DIR_ORDER.indexOf(m.dir);
          m.dir = DIR_ORDER[(idx + 1) % DIR_ORDER.length];
          playRetroMirrorTurn(mutedRef.current);
          spawnSmoke(m.x, m.y, '#ffe87c', 6, 48);
          recomputeNewgrangeBeam(s);
          if (s.altarLit && !s.relicDrop.spawned) {
            s.relicDrop = { x: 240, y: 102, spawned: true, collected: false };
            playRetroStageClear(mutedRef.current);
            spawnSmoke(240, 66, '#fff5b8', 18, 90);
          }
          return;
        }
      }
    }

    // 4a. Location 7 (Dún Aonghasa): Pull either of the 2 Cliffside Signal Levers!
    if (s.locationId === 'dun' && !s.dunFort.gateOpen) {
      for (const lv of s.dunFort.levers) {
        if (!lv.pulled && Math.hypot(pcx - lv.x, pcy - lv.y) <= 36) {
          lv.pulled = true;
          playStoneGrind(mutedRef.current);
          playRetroBeacon(mutedRef.current);
          spawnSmoke(lv.x, lv.y - 4, '#7dff8e', 12, 62);
          const pulledCount = s.dunFort.levers.filter((item) => item.pulled).length;
          if (pulledCount >= s.dunFort.levers.length) {
            s.dunFort.gateOpen = true;
            s.screenShake = 0.26;
            playRetroStageClear(mutedRef.current);
            spawnSmoke(240, 82, '#c8d6e5', 16, 72);
            spawnSmoke(240, 56, '#7dff8e', 18, 84);
            s.relicDrop = { x: 240, y: 56, spawned: true, collected: false };
            showNotice('BOTH LEVERS PULLED! THE INNER STONE GATE OPENS!');
          } else {
            showNotice(`${lv.label} PULLED (1/2) — PULL THE OPPOSITE CORNER LEVER!`);
          }
          return;
        }
      }
    }

    // 4a-bis. Location 6 (Navan Fort): Open the 12-Card Celtic Matching Game at the central Memory Altar!
    if (s.locationId === 'navan' && !s.navanSolved) {
      if (Math.hypot(pcx - 240, pcy - 128) <= 44) {
        playRetroStart(mutedRef.current);
        setNavanMemoryOpen(true);
        return;
      }
    }

    // 4b. Pre-swing puzzle actions for Locations 1-3 & 8-12 (hearth, Ogham stones, Lia Fáil, Bealtaine Braziers, Altar, Cashel Vault)
    const extHooks = {
      muted: mutedRef.current,
      spawnSmoke,
      damagePlayer: () => damagePlayer(false),
      showNotice,
      openCroaghQuiz: () => {
        setQuizFeedback(null);
        setCroaghQuizIdx(0);
      },
      openCashelVault: () => {
        setCashelVaultOpen(true);
      },
    };
    if (handleExtendedPreSwingAction(s, pcx, pcy, extHooks)) {
      return;
    }

    // 5. Action Combat: Swing Celtic staff / hurley with crisp 8-bit swipe arc!
    const angleByFacing: Record<FacingDir, number> = {
      up: -Math.PI / 2,
      down: Math.PI / 2,
      left: Math.PI,
      right: 0,
    };
    p.swingTimer = 0.22;
    p.swingAngle = angleByFacing[p.facing];
    playRetroSwing(mutedRef.current);

    // Location 5: Strike STUNNED Benandonner with staff (strictly 1 damage per stun window!)
    if (s.locationId === 'causeway' && !s.ben.defeated) {
      if (!s.causewayActive) {
        s.causewayActive = true;
        playRetroStart(mutedRef.current);
      }
      const dist = Math.hypot(pcx - s.ben.x, pcy - s.ben.y);
      if (dist <= 56) {
        if (s.ben.state === 'stunned' && !s.ben.hitThisStun) {
          s.ben.hp -= 1;
          s.ben.hitThisStun = true;
          s.ben.flashTimer = 0.55;
          s.screenShake = 0.24;
          playRetroBossHit(mutedRef.current);
          spawnSmoke(s.ben.x, s.ben.y - 4, '#fff5b8', 16, 86);
          if (s.ben.hp <= 0) {
            s.ben.state = 'defeated';
            s.ben.defeated = true;
            s.rollingBoulders = [];
            s.shockwaves = [];
            playRetroStageClear(mutedRef.current);
            spawnSmoke(s.ben.x, s.ben.y, '#8fa0b3', 24, 96);
            spawnSmoke(s.ben.x, s.ben.y, '#b82828', 16, 82);
            spawnSmoke(s.ben.x, s.ben.y, '#f8cc28', 18, 92);
            s.relicDrop = { x: 240, y: 146, spawned: true, collected: false };
            showNotice('BENANDONNER SHATTERED! CLAIM THE BASALT HAMMER!');
          } else {
            // Shorten remaining stun slightly after landing the 1 allowed hit so he wrenches his club free
            s.ben.stateTimer = Math.min(s.ben.stateTimer, 0.38);
            if (s.ben.hp === Math.ceil(s.ben.maxHp / 2)) {
              showNotice('PHASE 2! DOUBLE BOULDERS & FASTER GROUND SLAMS!');
            }
          }
          return;
        } else if (s.ben.state !== 'stunned') {
          playRetroBump(mutedRef.current);
          spawnSmoke(s.ben.x, s.ben.y, '#a3acb5', 7, 54);
          showNotice('INVULNERABLE! WAIT UNTIL HIS CLUB STICKS AFTER A SLAM!');
          return;
        }
      }
    }


    // Location 7: Bonk patrolling coastal boars to stun them for 3.5s!
    if (s.locationId === 'dun') {
      for (const boar of s.dunFort.boars) {
        const bcx = boar.x + boar.w / 2;
        const bcy = boar.y + boar.h / 2;
        if (Math.hypot(pcx - bcx, pcy - bcy) <= 44) {
          boar.stunTimer = 3.5;
          playRetroBonk(mutedRef.current);
          spawnSmoke(bcx, bcy - 4, '#ffe066', 9, 55);
        }
      }
    }

    // Locations 9, 10, 12 combat swing hits (Otherworld Guardian, Wild Boars, Royal Champion's thrown spears)
    handleExtendedSwingCombat(s, pcx, pcy, extHooks);
  }, [damagePlayer, showNotice, spawnSmoke]);

  // Keyboard bindings (Arrows/WASD + Space/Enter/Z for A)
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', ' '].includes(e.key)) {
        e.preventDefault();
      }
      if (e.code === 'ArrowUp' || e.code === 'KeyW') keysRef.current.up = true;
      if (e.code === 'ArrowDown' || e.code === 'KeyS') keysRef.current.down = true;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keysRef.current.left = true;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') keysRef.current.right = true;
      if ((e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyZ' || e.code === 'KeyE') && !e.repeat) {
        handleActionPress();
      }
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowUp' || e.code === 'KeyW') keysRef.current.up = false;
      if (e.code === 'ArrowDown' || e.code === 'KeyS') keysRef.current.down = false;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keysRef.current.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') keysRef.current.right = false;
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, [handleActionPress]);

  // Main 60fps Top-Down RPG & Boss Combat Loop (always cancels requestAnimationFrame!)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let lastNow = performance.now();
    let lastLabelSync = 0;

    const movePlayerWithWalls = (dx: number, dy: number, dt: number) => {
      const s = stateRef.current;
      const p = s.player;
      const solidObstacles: Rect[] = [
        ...s.walls,
        ...s.mirrors.map((m) => ({ x: m.x - 10, y: m.y - 10, w: 20, h: 20 })),
      ];
      if (s.locationId === 'druids_gate') {
        if (!s.druidsGate.gateOpen) {
          solidObstacles.push({ x: 216, y: 78, w: 48, h: 24 }); // Locked Iron Gate
        }
        for (const b of s.druidsGate.blocks) {
          solidObstacles.push({ x: b.x, y: b.y, w: s.druidsGate.tileSize, h: s.druidsGate.tileSize });
        }
      }
      if (s.locationId === 'hill_of_tara' && !s.taraGauntlet.barrierShattered) {
        solidObstacles.push({ x: 204, y: 92, w: 72, h: 68 }); // Central magical Lia Fáil barrier
      }
      if (s.locationId === 'causeway' && !s.ben.defeated) {
        solidObstacles.push({ x: s.ben.x - 16, y: s.ben.y - 14, w: 32, h: 28 });
      }
      if (s.locationId === 'dun' && !s.dunFort.gateOpen) {
        solidObstacles.push({ x: 222, y: 76, w: 36, h: 12 }); // Locked Stone Gate at inner fort apex
      }
      if (s.locationId === 'rathcroghan' && s.rathcroghanActive && !s.guardian.defeated) {
        solidObstacles.push({ x: 200, y: 184, w: 80, h: 10 });
      }
      if (s.locationId === 'croagh' && !s.croaghQuizDone) {
        solidObstacles.push({ x: 222, y: 64, w: 36, h: 10 }); // Sealed Summit Gate
      }

      let pushedBlockDir: FacingDir | null = null;
      let pushedBlockTarget = null as (typeof s.druidsGate.blocks)[number] | null;

      p.x += dx;
      for (const w of solidObstacles) {
        if (overlaps(p.x, p.y, p.w, p.h, w.x, w.y, w.w, w.h)) {
          if (s.locationId === 'druids_gate' && Math.abs(dx) >= Math.abs(dy)) {
            const hitBlock = s.druidsGate.blocks.find(
              (b) => Math.abs(b.x - w.x) < 1 && Math.abs(b.y - w.y) < 1
            );
            if (hitBlock && Math.abs(p.y + p.h / 2 - (hitBlock.y + s.druidsGate.tileSize / 2)) <= 13) {
              pushedBlockTarget = hitBlock;
              pushedBlockDir = dx > 0 ? 'right' : 'left';
            }
          }
          if (dx > 0) p.x = w.x - p.w;
          else if (dx < 0) p.x = w.x + w.w;
        }
      }
      p.y += dy;
      for (const w of solidObstacles) {
        if (overlaps(p.x, p.y, p.w, p.h, w.x, w.y, w.w, w.h)) {
          if (s.locationId === 'druids_gate' && Math.abs(dy) >= Math.abs(dx)) {
            const hitBlock = s.druidsGate.blocks.find(
              (b) => Math.abs(b.x - w.x) < 1 && Math.abs(b.y - w.y) < 1
            );
            if (hitBlock && Math.abs(p.x + p.w / 2 - (hitBlock.x + s.druidsGate.tileSize / 2)) <= 13) {
              pushedBlockTarget = hitBlock;
              pushedBlockDir = dy > 0 ? 'down' : 'up';
            }
          }
          if (dy > 0) p.y = w.y - p.h;
          else if (dy < 0) p.y = w.y + w.h;
        }
      }

      // Location 2: Classic Zelda-style push-block intent (locked during Briefing Phase!)
      if (s.locationId === 'druids_gate') {
        const dg = s.druidsGate;
        if (pushedBlockTarget && pushedBlockDir && !pushedBlockTarget.sliding) {
          if (!s.briefingUnlocked) {
            if (lockedNoticeCooldownRef.current <= 0) {
              lockedNoticeCooldownRef.current = 1.4;
              playRetroBump(mutedRef.current);
              showNotice(getLearningGate('druids_gate').lockedPrompt);
            }
            dg.pushIntentDir = null;
            dg.pushIntentTimer = 0;
            return;
          }
          if (dg.pushIntentDir === pushedBlockDir) {
            dg.pushIntentTimer += dt;
          } else {
            dg.pushIntentDir = pushedBlockDir;
            dg.pushIntentTimer = dt;
          }
          if (dg.pushIntentTimer >= 0.12) {
            tryPushDruidsGateBlock(s, pushedBlockTarget, pushedBlockDir, {
              muted: mutedRef.current,
              spawnSmoke,
              damagePlayer: () => damagePlayer(false),
              showNotice,
              openCroaghQuiz: () => {
                setQuizFeedback(null);
                setCroaghQuizIdx(0);
              },
              openCashelVault: () => {
                setCashelVaultOpen(true);
              },
            });
          }
        } else {
          dg.pushIntentDir = null;
          dg.pushIntentTimer = 0;
        }
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      const s = stateRef.current;
      const p = s.player;
      s.time += dt;

      if (s.screenShake > 0) s.screenShake = Math.max(0, s.screenShake - dt);
      if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);
      if (p.swingTimer > 0) p.swingTimer = Math.max(0, p.swingTimer - dt);
      if (windSfxCooldownRef.current > 0) windSfxCooldownRef.current = Math.max(0, windSfxCooldownRef.current - dt);
      if (lockedNoticeCooldownRef.current > 0) {
        lockedNoticeCooldownRef.current = Math.max(0, lockedNoticeCooldownRef.current - dt);
      }

      const paused =
        dialogueOpenRef.current ||
        quizOpenRef.current ||
        navanMemoryOpenRef.current ||
        cashelVaultOpenRef.current ||
        relicOpenRef.current ||
        heartsRef.current <= 0;

      if (!paused) {
        // 1. Top-down 4-way movement (D-pad + Keyboard)
        const moveU = keysRef.current.up || upPtrs.current.size > 0;
        const moveD = keysRef.current.down || downPtrs.current.size > 0;
        const moveL = keysRef.current.left || leftPtrs.current.size > 0;
        const moveR = keysRef.current.right || rightPtrs.current.size > 0;

        let vx = 0;
        let vy = 0;
        if (moveL && !moveR) vx = -1;
        else if (moveR && !moveL) vx = 1;
        if (moveU && !moveD) vy = -1;
        else if (moveD && !moveU) vy = 1;

        if (vx !== 0 || vy !== 0) {
          const mag = Math.hypot(vx, vy);
          const speed = 104;
          p.moving = true;
          if (Math.abs(vx) >= Math.abs(vy)) {
            p.facing = vx < 0 ? 'left' : 'right';
          } else {
            p.facing = vy < 0 ? 'up' : 'down';
          }
          movePlayerWithWalls((vx / mag) * speed * dt, (vy / mag) * speed * dt, dt);
        } else {
          p.moving = false;
          if (s.locationId === 'druids_gate') {
            s.druidsGate.pushIntentDir = null;
            s.druidsGate.pushIntentTimer = 0;
          }
        }

        const pcx = p.x + p.w / 2;
        const pcy = p.y + p.h / 2;

        // Safe-Entry State (isTrialUnlocked === false): notify gently if player walks up to a locked task object early
        if (!s.briefingUnlocked && lockedNoticeCooldownRef.current <= 0) {
          let nearLockedTask = false;
          if (s.locationId === 'hill_of_tara') {
            nearLockedTask = s.taraGauntlet.plates.some((pl) =>
              overlaps(p.x + 2, p.y + 2, p.w - 4, p.h - 4, pl.x, pl.y, pl.w, pl.h)
            );
          } else if (s.locationId === 'causeway') {
            nearLockedTask = pcy < 182;
          } else if (s.locationId === 'navan') {
            nearLockedTask = Math.hypot(pcx - 240, pcy - 128) < 34;
          } else if (s.locationId === 'dun') {
            nearLockedTask = s.dunFort.levers.some((lv) => Math.hypot(pcx - lv.x, pcy - lv.y) < 26);
          } else if (s.locationId === 'uisneach') {
            nearLockedTask = s.braziers.some((b) => Math.hypot(pcx - b.x, pcy - b.y) < 26);
          } else if (s.locationId === 'croagh') {
            nearLockedTask = pcy < 86;
          } else if (s.locationId === 'cashel') {
            nearLockedTask = Math.hypot(pcx - 240, pcy - 126) < 34;
          }
          if (nearLockedTask) {
            lockedNoticeCooldownRef.current = 2.0;
            playRetroBump(mutedRef.current);
            showNotice(getLearningGate(s.locationId).lockedPrompt);
          }
        }

        // 2. Location 5 — Giant's Causeway: Pure 6-HP Multi-Phase Benandonner Boss Arena (dormant during Briefing Phase!)
        if (s.locationId === 'causeway' && s.briefingUnlocked) {
          const ben = s.ben;
          if (!s.causewayActive && !ben.defeated && p.y < 196) {
            s.causewayActive = true;
            playRetroStart(mutedRef.current);
          }
          if (ben.flashTimer > 0) ben.flashTimer = Math.max(0, ben.flashTimer - dt);
          if (ben.throwAnim > 0) ben.throwAnim = Math.max(0, ben.throwAnim - dt);

          const hazardSpeedMult = diffConfigRef.current.hazardSpeedMult;
          const isPhase2 = ben.hp <= Math.ceil(ben.maxHp / 2);

          if (s.causewayActive && !ben.defeated) {
            ben.stateTimer -= dt;

            if (ben.state === 'walk') {
              // Benandonner walks around the hexagonal basalt arena avoiding pillars
              const dx = pcx - ben.x;
              const dy = pcy - ben.y;
              const dist = Math.max(1, Math.hypot(dx, dy));
              ben.facing = dx >= 0 ? 1 : -1;

              // Gently advance when far, or strafe laterally at medium range
              let moveX = dx / dist;
              let moveY = dy / dist;
              if (dist < 88) {
                moveX = -dy / dist;
                moveY = dx / dist;
              }
              const walkSpeed = (isPhase2 ? 58 : 42) * hazardSpeedMult;
              const nextBx = Math.max(82, Math.min(398, ben.x + moveX * walkSpeed * dt));
              const nextBy = Math.max(66, Math.min(218, ben.y + moveY * walkSpeed * dt));

              const hitsPillarX = s.basaltPillars.some((pil) =>
                overlaps(nextBx - 17, ben.y - 15, 34, 30, pil.x, pil.y, pil.w, pil.h)
              );
              if (!hitsPillarX) ben.x = nextBx;

              const hitsPillarY = s.basaltPillars.some((pil) =>
                overlaps(ben.x - 17, nextBy - 15, 34, 30, pil.x, pil.y, pil.w, pil.h)
              );
              if (!hitsPillarY) ben.y = nextBy;

              // Contact damage while walking
              if (Math.hypot(pcx - ben.x, pcy - ben.y) <= 26) {
                damagePlayer();
              }

              // Throw rolling basalt boulders (1 in Phase 1, 2 in Phase 2!)
              ben.boulderTimer -= dt;
              if (ben.boulderTimer <= 0) {
                ben.boulderTimer = isPhase2 ? 1.55 : 1.75;
                ben.throwAnim = 0.34;
                const baseAngle = Math.atan2(pcy - ben.y, pcx - ben.x);
                const angles = isPhase2 ? [baseAngle - 0.24, baseAngle + 0.24] : [baseAngle];
                const speed = (isPhase2 ? 142 : 124) * hazardSpeedMult;
                for (const ang of angles) {
                  s.rollingBoulders.push({
                    id: boulderIdRef.current++,
                    x: ben.x + Math.cos(ang) * 18,
                    y: ben.y + Math.sin(ang) * 18,
                    vx: Math.cos(ang) * speed,
                    vy: Math.sin(ang) * speed,
                    r: 8,
                    spin: 0,
                    active: true,
                  });
                }
                playRetroBump(mutedRef.current);
              }

              // Telegraph Ground Slam every few seconds
              if (ben.stateTimer <= 0) {
                ben.state = 'slam_telegraph';
                ben.stateTimer = 1.0; // 1.0s red Ground Slam telegraph!
                playRetroBump(mutedRef.current);
              }
            } else if (ben.state === 'slam_telegraph') {
              // Contact damage if player runs right into him during telegraph
              if (Math.hypot(pcx - ben.x, pcy - ben.y) <= 26) {
                damagePlayer();
              }
              if (ben.stateTimer <= 0) {
                // Execute Ground Slam -> expanding shockwave ring + club gets STUCK (2.5s stun!)
                s.screenShake = 0.28;
                playStoneGrind(mutedRef.current);
                playRetroBump(mutedRef.current);
                spawnSmoke(ben.x, ben.y + 12, '#ff6b57', 14, 78);
                s.shockwaves.push({
                  x: ben.x,
                  y: ben.y + 10,
                  radius: 16,
                  maxRadius: 215,
                  speed: (isPhase2 ? 175 : 125) * hazardSpeedMult,
                  hitPlayer: false,
                  active: true,
                });
                ben.state = 'stunned';
                ben.stateTimer = 2.5;
                ben.hitThisStun = false;
              }
            } else if (ben.state === 'stunned') {
              if (ben.stateTimer <= 0) {
                ben.state = 'walk';
                ben.stateTimer = isPhase2 ? 2.75 : 3.25;
                ben.boulderTimer = 1.05;
                ben.hitThisStun = false;
              }
            }
          }

          // Update rolling basalt boulders (blocked by basalt cover pillars & arena edges)
          for (let i = s.rollingBoulders.length - 1; i >= 0; i--) {
            const b = s.rollingBoulders[i];
            if (!b.active) {
              s.rollingBoulders.splice(i, 1);
              continue;
            }
            b.x += b.vx * dt;
            b.y += b.vy * dt;
            b.spin += 8 * dt;

            let hitSolid = b.x < 60 || b.x > 420 || b.y < 48 || b.y > 246;
            if (!hitSolid) {
              for (const pil of s.basaltPillars) {
                if (overlaps(b.x - b.r, b.y - b.r, b.r * 2, b.r * 2, pil.x, pil.y, pil.w, pil.h)) {
                  hitSolid = true;
                  break;
                }
              }
            }
            if (hitSolid) {
              b.active = false;
              spawnSmoke(b.x, b.y, '#9aa7b5', 7, 48);
              continue;
            }

            if (Math.hypot(pcx - b.x, pcy - b.y) <= b.r + 7) {
              b.active = false;
              spawnSmoke(b.x, b.y, '#ff8888', 8, 56);
              damagePlayer();
            }
          }

          // Update expanding Ground Slam shockwave rings (blocked by hiding behind any basalt pillar!)
          for (let i = s.shockwaves.length - 1; i >= 0; i--) {
            const ring = s.shockwaves[i];
            if (!ring.active) {
              s.shockwaves.splice(i, 1);
              continue;
            }
            ring.radius += ring.speed * dt;
            if (!ring.hitPlayer) {
              const distToPlayer = Math.hypot(pcx - ring.x, pcy - ring.y);
              if (Math.abs(distToPlayer - ring.radius) <= 9) {
                const blockedByPillar = s.basaltPillars.some((pil) =>
                  segmentIntersectsRect(ring.x, ring.y, pcx, pcy, pil, 2)
                );
                if (!blockedByPillar) {
                  ring.hitPlayer = true;
                  damagePlayer();
                }
              }
            }
            if (ring.radius >= ring.maxRadius) {
              ring.active = false;
            }
          }
        }

        // 3. Location 6 — Navan Fort / Emain Macha: Peaceful Celtic Memory Sanctuary (no boss AI)


        // 4. Location 7 — Dún Aonghasa: 5s/1.5s/3s Atlantic Gale Cycle, Wall Shelter, Cliff Drop & Coastal Boars (dormant during Briefing Phase!)
        if (s.locationId === 'dun' && s.briefingUnlocked) {
          const dun = s.dunFort;
          if (dun.gateOpen && dun.gateProgress < 1) {
            dun.gateProgress = Math.min(1, dun.gateProgress + dt * 1.5);
          }

          // Cycle Atlantic Gale: 5.0s calm -> 1.5s telegraph -> 3.0s fierce gale pushing toward sheer south cliff
          dun.galeTimer -= dt;
          if (dun.galeTimer <= 0) {
            if (dun.galePhase === 'calm') {
              dun.galePhase = 'telegraph';
              dun.galeTimer = 1.5;
              playRetroWind(mutedRef.current);
              windSfxCooldownRef.current = 0.65;
            } else if (dun.galePhase === 'telegraph') {
              dun.galePhase = 'gale';
              dun.galeTimer = 3.0;
              playRetroWind(mutedRef.current);
              windSfxCooldownRef.current = 0.55;
            } else {
              dun.galePhase = 'calm';
              dun.galeTimer = 5.0;
            }
          }

          // Check if player is tucked cleanly behind (south leeward side of) any concentric shelter or fort stone wall
          dun.sheltered = s.walls.some(
            (w) =>
              pcx >= w.x - 3 &&
              pcx <= w.x + w.w + 3 &&
              w.y + w.h <= p.y + 4 &&
              p.y - (w.y + w.h) <= 30
          );

          // During the 3s Atlantic Gale, howl and push unsheltered players steadily toward the sheer cliff edge!
          if (dun.galePhase === 'gale') {
            if (windSfxCooldownRef.current <= 0) {
              playRetroWind(mutedRef.current);
              windSfxCooldownRef.current = 0.55;
            }
            if (!dun.sheltered) {
              movePlayerWithWalls(0, 128 * diffConfigRef.current.hazardSpeedMult * dt, dt);
            }
          }

          // Sheer Atlantic cliff drop-off along y = 228: splash, lose 1 heart, respawn at safe entrance!
          if (p.y + p.h > 228) {
            playRetroSplash(mutedRef.current);
            spawnSmoke(p.x + p.w / 2, 234, '#e6faff', 14, 72);
            spawnSmoke(p.x + p.w / 2, 236, '#5cd6ff', 10, 58);
            p.x = 232;
            p.y = 192;
            p.facing = 'up';
            damagePlayer(true);
            showNotice('BLOWN OFF THE CLIFF! HIDE BEHIND A STONE WALL!');
          }

          // Step the 2 patrolling coastal boars guarding the outer wall passages
          for (const boar of dun.boars) {
            if (boar.stunTimer > 0) {
              boar.stunTimer = Math.max(0, boar.stunTimer - dt);
              continue;
            }
            boar.x += boar.vx * diffConfigRef.current.hazardSpeedMult * dt;
            if (boar.x < boar.minX) {
              boar.x = boar.minX;
              boar.vx = Math.abs(boar.vx);
            } else if (boar.x + boar.w > boar.maxX) {
              boar.x = boar.maxX - boar.w;
              boar.vx = -Math.abs(boar.vx);
            }
            if (overlaps(p.x + 2, p.y + 2, p.w - 4, p.h - 4, boar.x, boar.y, boar.w, boar.h)) {
              damagePlayer();
            }
          }
        }

        // 4b. Locations 1-3 & 8-12 simulation update (paused during Briefing Phase so hazards/timers wait!)
        if (
          s.briefingUnlocked &&
          s.locationId !== 'newgrange' &&
          s.locationId !== 'causeway' &&
          s.locationId !== 'navan' &&
          s.locationId !== 'dun'
        ) {
          stepExtendedLocation(
            s,
            dt,
            pcx,
            pcy,
            {
              muted: mutedRef.current,
              spawnSmoke,
              damagePlayer: () => damagePlayer(false),
              showNotice,
              openCroaghQuiz: () => {
                setQuizFeedback(null);
                setCroaghQuizIdx(0);
              },
              openCashelVault: () => {
                setCashelVaultOpen(true);
              },
            },
            extraTimersRef.current,
            diffConfigRef.current.hazardSpeedMult
          );
        }

        // 5. Relic pickup check!
        if (s.relicDrop.spawned && !s.relicDrop.collected) {
          if (Math.hypot(pcx - s.relicDrop.x, pcy - s.relicDrop.y) <= 22) {
            s.relicDrop.collected = true;
            const meta = getRpgLocation(s.locationId);
            playRetroTorc(mutedRef.current);
            onEarnRelic(meta.relicId, meta.relicName);
            setRelicCardOpen(true);
          }
        }

        // 6. Compute contextual "A" prompt
        let prompt: { x: number; y: number; text: string } | null = null;
        let nextBtnLabel = s.locationId === 'causeway' ? 'SWING' : 'ACTION';

        for (const item of LOCATION_INTERACTABLES[s.locationId]) {
          if (Math.hypot(pcx - (item.x + item.w / 2), pcy - (item.y + item.h / 2)) <= 36) {
            prompt = { x: item.x + item.w / 2, y: item.y, text: `A: ${item.label}` };
            nextBtnLabel = item.label;
            break;
          }
        }

        if (!prompt && s.locationId === 'newgrange' && !s.altarLit) {
          for (const m of s.mirrors) {
            if (Math.hypot(pcx - m.x, pcy - m.y) <= 34) {
              prompt = { x: m.x, y: m.y - 10, text: 'A: TURN' };
              nextBtnLabel = 'TURN';
              break;
            }
          }
        }

        if (!prompt && s.locationId === 'causeway' && !s.ben.defeated) {
          if (
            s.ben.state === 'stunned' &&
            !s.ben.hitThisStun &&
            Math.hypot(pcx - s.ben.x, pcy - s.ben.y) <= 60
          ) {
            prompt = { x: s.ben.x, y: s.ben.y - 24, text: 'A: STRIKE!' };
            nextBtnLabel = 'STRIKE!';
          }
        }

        if (!prompt && s.locationId === 'navan' && !s.navanSolved) {
          if (Math.hypot(pcx - 240, pcy - 128) <= 44) {
            prompt = { x: 240, y: 108, text: 'A: MEMORY ALTAR' };
            nextBtnLabel = 'PLAY';
          }
        }

        if (!prompt && s.locationId === 'dun') {
          nextBtnLabel = 'BONK';
          if (!s.dunFort.gateOpen) {
            for (const lv of s.dunFort.levers) {
              if (!lv.pulled && Math.hypot(pcx - lv.x, pcy - lv.y) <= 36) {
                prompt = { x: lv.x, y: lv.y - 16, text: 'A: PULL LEVER' };
                nextBtnLabel = 'PULL';
                break;
              }
            }
          }
        }

        if (
          !prompt &&
          s.locationId !== 'newgrange' &&
          s.locationId !== 'causeway' &&
          s.locationId !== 'navan' &&
          s.locationId !== 'dun'
        ) {
          const extPrompt = getExtendedPrompt(s, pcx, pcy);
          prompt = extPrompt.prompt;
          nextBtnLabel = extPrompt.label;
        }

        if (!prompt && s.relicDrop.spawned && !s.relicDrop.collected) {
          prompt = { x: s.relicDrop.x, y: s.relicDrop.y - 8, text: 'PICK UP RELIC!' };
        }

        s.nearbyPrompt = prompt;
        const promptKey = prompt ? `${Math.round(prompt.x)}|${Math.round(prompt.y)}|${prompt.text}` : '';
        if (promptKey !== lastPromptKeyRef.current) {
          lastPromptKeyRef.current = promptKey;
          setFloatingPrompt(
            prompt ? { x: Math.round(prompt.x), y: Math.round(prompt.y), text: prompt.text } : null
          );
        }
        if (now - lastLabelSync > 120) {
          lastLabelSync = now;
          setActionLabel(nextBtnLabel);
        }
      }

      // Update pixel smoke particles
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }

      renderRpgFrame(ctx, s);
      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (resetRoomTimerRef.current !== null) {
        window.clearTimeout(resetRoomTimerRef.current);
        resetRoomTimerRef.current = null;
      }
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
        noticeTimerRef.current = null;
      }
    };
  }, [damagePlayer, loadLocation, onEarnRelic, showNotice, spawnSmoke]);

  const bindDpad = (
    setRef: React.MutableRefObject<Set<number>>,
    dir: 'up' | 'down' | 'left' | 'right'
  ) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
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

  const locMeta = getRpgLocation(locationId);
  const locIdx = RPG_LOCATIONS.findIndex((l) => l.id === locationId);
  const nextLoc = RPG_LOCATIONS[(locIdx + 1) % RPG_LOCATIONS.length];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040814]/88 p-2 sm:p-4 overflow-hidden"
      style={{ fontFamily: nesFont }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="rpg-modal-title"
    >
      <div
        className="relative w-full max-w-[920px] max-h-[90vh] flex flex-col bg-[#070f24] text-[#fcfcfc] overflow-hidden select-none"
        style={{
          border: '3px solid #fcfcfc',
          outline: '2px solid #f8cc28',
          outlineOffset: '-7px',
          boxShadow: '8px 8px 0 #000000',
        }}
      >
        {/* Top Retro NES HUD Bar (Dynamic Hearts, Title, Restart, Auto-Read, Audio, Close) */}
        <div className="flex items-center justify-between gap-2 px-3 sm:px-4 py-2 bg-[#000000] border-b-2 border-[#fcfcfc] shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            {/* Dynamic Heart HUD */}
            <div
              className="flex items-center gap-0.5 sm:gap-1 shrink-0"
              aria-label={`${hearts} of ${diffConfig.playerHearts} hearts`}
            >
              {Array.from({ length: diffConfig.playerHearts }, (_, i) => (
                <Heart
                  key={i}
                  className={`w-3.5 h-3.5 sm:w-4.5 sm:h-4.5 ${
                    i < hearts ? 'text-[#f0473a] fill-[#f0473a]' : 'text-[#444] fill-transparent'
                  }`}
                />
              ))}
            </div>
            <span className="text-[#5c6470] hidden sm:inline" aria-hidden="true">
              |
            </span>
            <h2
              id="rpg-modal-title"
              className="text-xs sm:text-sm font-bold uppercase tracking-[0.06em] text-[#f8cc28] truncate"
            >
              {locMeta.title}
            </h2>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                playRetroBump(muted);
                loadLocation(locationId);
              }}
              aria-label="Restart room"
              title="Restart room"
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
              aria-label="Close RPG quest"
              className="w-8 h-8 bg-[#4a1814] hover:bg-[#73231d] border-2 border-[#fcfcfc] flex items-center justify-center text-[#fcfcfc] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Crisp Objective Strip (Highlights STEP 1 Briefing Phase until Trial Unlock Check is passed!) */}
        <div
          className={`px-3 py-1 border-b text-center text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.04em] shrink-0 transition-colors ${
            !briefingUnlocked
              ? 'bg-[#2e2006] border-[#f8cc28] text-[#ffe875]'
              : 'bg-[#101c36] border-[#3a4f78] text-[#b8dcff]'
          }`}
        >
          {!briefingUnlocked
            ? `★ ${getLearningGate(locationId).stepBanner}`
            : locMeta.objectiveHint}
        </div>

        {/* 16:9 Hi-DPI Top-Down RPG Canvas Viewport (strict 16:9 fit — zero horizontal squishing!) */}
        <div
          ref={viewportRef}
          className="relative flex-1 min-h-0 w-full flex items-center justify-center bg-[#080d1a] overflow-hidden"
        >
          <div
            className="relative shrink-0"
            style={
              canvasBox
                ? { width: `${canvasBox.w}px`, height: `${canvasBox.h}px` }
                : { aspectRatio: '16 / 9', width: '100%', maxHeight: '100%' }
            }
          >
            <canvas
              ref={canvasRef}
              width={RPG_W * backingScale}
              height={RPG_H * backingScale}
              className="block w-full h-full object-contain"
            />

            {/* Razor-sharp, unblurred floating DOM action prompt aligned directly above NPC / tablet / target */}
            {floatingPrompt &&
              !activeDialogue &&
              !relicCardOpen &&
              croaghQuizIdx === null &&
              !navanMemoryOpen &&
              !cashelVaultOpen && (
                <div
                  className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full px-2.5 py-1 bg-[#070a10]/95 border-2 border-[#f8cc28] text-[#ffffff] text-xs sm:text-[13px] font-extrabold uppercase tracking-[0.04em] whitespace-nowrap"
                  style={{
                    fontFamily: DIALOGUE_BODY_FONT,
                    left: `${Math.max(12, Math.min(88, (floatingPrompt.x / RPG_W) * 100))}%`,
                    top: `${Math.max(9, ((floatingPrompt.y - 6) / RPG_H) * 100)}%`,
                    boxShadow: '2px 2px 0 #000000',
                    textShadow: '1px 1px 0 #000000',
                  }}
                >
                  {floatingPrompt.text}
                </div>
              )}
          </div>

          {/* Surface Pro Touch-First D-Pad (Bottom-Left) */}
          {!relicCardOpen && croaghQuizIdx === null && !navanMemoryOpen && !cashelVaultOpen && (
            <div
              className="absolute left-3 bottom-3 sm:left-4 sm:bottom-4 z-20 grid grid-cols-3 grid-rows-3 gap-1 w-[138px] h-[138px] sm:w-[154px] sm:h-[154px]"
              style={{ touchAction: 'none' }}
            >
              <div />
              <button
                type="button"
                aria-label="Move Up"
                style={{ touchAction: 'none' }}
                {...bindDpad(upPtrs, 'up')}
                className={`border-2 flex items-center justify-center ${
                  padActive.up ? 'bg-[#f8cc28] border-white text-black' : 'bg-[#000000]/62 border-[#fcfcfc]/80 text-white'
                }`}
              >
                <ArrowUp className="w-6 h-6" strokeWidth={3} />
              </button>
              <div />

              <button
                type="button"
                aria-label="Move Left"
                style={{ touchAction: 'none' }}
                {...bindDpad(leftPtrs, 'left')}
                className={`border-2 flex items-center justify-center ${
                  padActive.left ? 'bg-[#f8cc28] border-white text-black' : 'bg-[#000000]/62 border-[#fcfcfc]/80 text-white'
                }`}
              >
                <ArrowLeft className="w-6 h-6" strokeWidth={3} />
              </button>
              <div className="bg-[#000000]/40 border border-[#fcfcfc]/30" aria-hidden="true" />
              <button
                type="button"
                aria-label="Move Right"
                style={{ touchAction: 'none' }}
                {...bindDpad(rightPtrs, 'right')}
                className={`border-2 flex items-center justify-center ${
                  padActive.right ? 'bg-[#f8cc28] border-white text-black' : 'bg-[#000000]/62 border-[#fcfcfc]/80 text-white'
                }`}
              >
                <ArrowRight className="w-6 h-6" strokeWidth={3} />
              </button>

              <div />
              <button
                type="button"
                aria-label="Move Down"
                style={{ touchAction: 'none' }}
                {...bindDpad(downPtrs, 'down')}
                className={`border-2 flex items-center justify-center ${
                  padActive.down ? 'bg-[#f8cc28] border-white text-black' : 'bg-[#000000]/62 border-[#fcfcfc]/80 text-white'
                }`}
              >
                <ArrowDown className="w-6 h-6" strokeWidth={3} />
              </button>
              <div />
            </div>
          )}

          {/* Surface Pro Chunky "A" Action / Staff-Hurley Swing Button (Bottom-Right) */}
          {!relicCardOpen && croaghQuizIdx === null && !navanMemoryOpen && !cashelVaultOpen && (
            <div
              className="absolute right-3 bottom-3 sm:right-5 sm:bottom-5 z-20"
              style={{ touchAction: 'none' }}
            >
              <button
                type="button"
                aria-label="Action and Staff Swing (A)"
                style={{ touchAction: 'none' }}
                onPointerDown={(e) => {
                  e.preventDefault();
                  setPadActive((prev) => ({ ...prev, a: true }));
                  handleActionPress();
                }}
                onPointerUp={(e) => {
                  e.preventDefault();
                  setPadActive((prev) => ({ ...prev, a: false }));
                }}
                onPointerCancel={() => setPadActive((prev) => ({ ...prev, a: false }))}
                onPointerLeave={() => setPadActive((prev) => ({ ...prev, a: false }))}
                className={`w-[78px] h-[78px] sm:w-[88px] sm:h-[88px] border-3 flex flex-col items-center justify-center shadow-lg transition-transform cursor-pointer ${
                  padActive.a
                    ? 'bg-[#f8cc28] border-white text-black scale-95'
                    : 'bg-[#007c2c]/82 border-[#f8cc28] text-white'
                }`}
              >
                <span className="text-2xl sm:text-3xl font-bold leading-none">A</span>
                <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.04em] mt-0.5">
                  {activeDialogue ? 'NEXT' : actionLabel}
                </span>
              </button>
            </div>
          )}

          {/* Short non-blocking combat / puzzle clue toast */}
          {noticeText &&
            !activeDialogue &&
            croaghQuizIdx === null &&
            !navanMemoryOpen &&
            !cashelVaultOpen &&
            !relicCardOpen && (
              <div className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-30 max-w-[90%] bg-[#000000]/92 border-2 border-[#f8cc28] px-3 py-1.5 text-center">
                <p className="text-[10px] sm:text-xs font-bold uppercase tracking-[0.04em] text-[#ffe87c]">
                  {noticeText}
                </p>
              </div>
            )}

          {/* Room Reset Flash Notice if all 3 hearts are lost */}
          {resetBanner && (
            <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center bg-black/55">
              <div
                className="bg-[#000000] px-6 py-4 text-center"
                style={{ border: '2px solid #fcfcfc', outline: '2px solid #f8cc28', outlineOffset: '-6px' }}
              >
                <p className="text-sm sm:text-base font-bold uppercase text-[#f8cc28]">
                  OUT OF HEARTS — TRY AGAIN!
                </p>
              </div>
            </div>
          )}

          {/* Location 11: Croagh Patrick Summit Hermit 3-Question NES Trial */}
          {croaghQuizIdx !== null && CROAGH_QUIZ_QUESTIONS[croaghQuizIdx] && (
            <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/75 p-3">
              <div
                className="w-full max-w-[540px] bg-[#000000] px-4 py-4 sm:px-5 sm:py-5 text-left"
                style={{
                  border: '2px solid #fcfcfc',
                  outline: '2px solid #f8cc28',
                  outlineOffset: '-6px',
                  boxShadow: '6px 6px 0 rgba(0,0,0,0.9)',
                }}
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#f8cc28]">
                    SUMMIT HERMIT TRIAL ({croaghQuizIdx + 1}/3)
                  </p>
                  <div className="flex items-center gap-1.5">
                    <ReadAloudButton
                      size="sm"
                      text={`Summit Hermit Trial, question ${croaghQuizIdx + 1} of 3. ${
                        CROAGH_QUIZ_QUESTIONS[croaghQuizIdx].question
                      } ${CROAGH_QUIZ_QUESTIONS[croaghQuizIdx].options
                        .map((opt, i) => `Option ${i + 1}: ${opt}.`)
                        .join(' ')}`}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        stopSpeech();
                        setCroaghQuizIdx(null);
                        setQuizFeedback(null);
                      }}
                      className="px-2 py-0.5 border border-[#707c94] text-[10px] font-bold uppercase text-[#cfd8e8] hover:border-white cursor-pointer"
                    >
                      BACK TO TRAIL
                    </button>
                  </div>
                </div>

                <p
                  className="mt-2.5 text-[18px] sm:text-[19px] font-semibold leading-[1.5] text-[#fcfcfc]"
                  style={{ fontFamily: DIALOGUE_BODY_FONT }}
                >
                  {toReadableMixedCase(CROAGH_QUIZ_QUESTIONS[croaghQuizIdx].question)}
                </p>

                {quizFeedback && (
                  <p
                    className="mt-2 px-3 py-1.5 bg-[#4a1814] border border-[#f0473a] text-[15px] font-semibold text-[#ffd0cc]"
                    style={{ fontFamily: DIALOGUE_BODY_FONT }}
                  >
                    {toReadableMixedCase(quizFeedback)}
                  </p>
                )}

                <div className="mt-3 flex flex-col gap-2">
                  {CROAGH_QUIZ_QUESTIONS[croaghQuizIdx].options.map((opt, idx) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleCroaghQuizAnswer(idx)}
                      className="min-h-[46px] px-3.5 py-2 bg-[#14223d] hover:bg-[#007c2c] border-2 border-[#fcfcfc] text-left text-[16px] font-semibold leading-[1.4] text-[#fcfcfc] cursor-pointer"
                      style={{ fontFamily: DIALOGUE_BODY_FONT }}
                    >
                      <span className="text-[#f8cc28] font-bold mr-1.5">▶ {idx + 1}.</span>
                      {toReadableMixedCase(opt)}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Location 6: Navan Fort 12-Card Celtic Matching Game */}
          {navanMemoryOpen && (
            <NavanMemoryModal
              muted={muted}
              maxWrongGuesses={diffConfig.navanMaxMistakes}
              onClose={() => setNavanMemoryOpen(false)}
              onSolved={() => {
                setNavanMemoryOpen(false);
                const s = stateRef.current;
                s.navanSolved = true;
                s.relicDrop = { x: 240, y: 128, spawned: true, collected: true };
                spawnSmoke(240, 128, '#f8cc28', 22, 88);
                spawnSmoke(240, 128, '#7dff8e', 16, 72);
                const meta = getRpgLocation('navan');
                onEarnRelic(meta.relicId, meta.relicName);
                setRelicCardOpen(true);
              }}
            />
          )}

          {/* Location 12: Rock of Cashel 4-Letter Ogham Code-Breaker Vault */}
          {cashelVaultOpen && (
            <CashelOghamModal
              muted={muted}
              onClose={() => setCashelVaultOpen(false)}
              onWrongCode={() => {
                damagePlayer(true);
              }}
              onSolved={() => {
                setCashelVaultOpen(false);
                const s = stateRef.current;
                s.cashelVaultUnlocked = true;
                s.relicDrop = { x: 240, y: 126, spawned: true, collected: true };
                s.screenShake = 0.24;
                spawnSmoke(240, 126, '#f8cc28', 26, 94);
                spawnSmoke(240, 126, '#fff5b8', 18, 80);
                const meta = getRpgLocation('cashel');
                onEarnRelic(meta.relicId, meta.relicName);
                setRelicCardOpen(true);
              }}
            />
          )}

          {/* Mandatory Learning Gate Dialogue & Stone Tablet Overlay (1.5s anti-skip + 1-question unlock check) */}
          {activeDialogue && (
            <LearningDialogueBox
              dialogue={activeDialogue.dialogue}
              muted={muted}
              autoRead={autoRead}
              requireUnlockCheck={
                !briefingUnlocked &&
                activeDialogue.targetId === getLearningGate(locationId).briefingTargetId
              }
              unlockCheck={getLearningGate(locationId).unlockCheck}
              onUnlockSuccess={handleUnlockBriefing}
              onClose={() => setActiveDialogue(null)}
              bottomClassName="bottom-3 sm:bottom-5"
            />
          )}

          {/* Glowing RPG Relic Card Celebration Modal */}
          {relicCardOpen && (
            <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/76 p-3">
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
                  <RelicPixelIcon locationId={locMeta.id} className="w-16 h-16" />
                </div>

                <h3
                  className="mt-3 text-lg sm:text-xl font-bold uppercase tracking-[0.06em]"
                  style={{ color: locMeta.relicAccent }}
                >
                  {locMeta.relicName}
                </h3>

                <p
                  className="mt-2 text-[17px] sm:text-[18px] font-medium leading-[1.5] text-[#fcfcfc]"
                  style={{ fontFamily: DIALOGUE_BODY_FONT }}
                >
                  {toReadableMixedCase(locMeta.relicLore)}
                </p>

                <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      playRetroStart(muted);
                      if (onSelectNextLocation) {
                        onSelectNextLocation(nextLoc.id);
                      } else {
                        loadLocation(nextLoc.id);
                      }
                    }}
                    className="min-h-[46px] px-5 bg-[#007c2c] hover:bg-[#009c38] border-2 border-[#fcfcfc] text-[#fcfcfc] text-xs sm:text-sm font-bold uppercase tracking-[0.06em] cursor-pointer"
                  >
                    ▶ NEXT: {nextLoc.shortTitle}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      stopSpeech();
                      onClose();
                    }}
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
