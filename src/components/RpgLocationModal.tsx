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
  FacingDir,
  MirrorPedestal,
  PressurePlate,
  RpgRenderState,
  WindGust,
  renderRpgFrame,
} from './rpg/rpgRenderer';
import {
  createDruidsGateSeed,
  createExtendedRoomSeed,
  createTaraGauntletSeed,
  getExtendedPrompt,
  handleExtendedPreSwingAction,
  handleExtendedSwingCombat,
  stepExtendedLocation,
  tryPushDruidsGateBlock,
} from './rpg/rpgEngineExt';
import { RelicPixelIcon } from './rpg/RelicArtwork';
import {
  playRetroBeacon,
  playRetroBonk,
  playRetroBossHit,
  playRetroBump,
  playRetroHurt,
  playRetroMirrorTurn,
  playRetroStageClear,
  playRetroStart,
  playRetroSwing,
  playRetroTorc,
  playRetroWind,
  playStoneGrind,
} from '../utils/retroAudio';

interface RpgLocationModalProps {
  initialLocationId: RpgLocationId;
  muted: boolean;
  onToggleMute: () => void;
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

function createRoomState(locationId: RpgLocationId): RpgRenderState {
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
    basePlayer.y = 222;
    // 4 sturdy wooden support pillars arranged around the wooden ringfort boss arena
    standingStones = [
      { x: 122, y: 82, w: 28, h: 28 },
      { x: 330, y: 82, w: 28, h: 28 },
      { x: 122, y: 174, w: 28, h: 28 },
      { x: 330, y: 174, w: 28, h: 28 },
    ];
    walls = [
      { x: 0, y: 0, w: 480, h: 40 }, // Northern palisade wall
      { x: 0, y: 40, w: 48, h: 230 }, // Western palisade wall
      { x: 432, y: 40, w: 48, h: 230 }, // Eastern palisade wall
      { x: 48, y: 246, w: 384, h: 24 }, // Southern palisade wall
      ...standingStones,
    ];
  } else if (locationId === 'dun') {
    // Location 7: Dún Aonghasa Clifftop Ringfort Maze
    basePlayer.x = 76;
    basePlayer.y = 172;
    basePlayer.facing = 'right';
    walls = [
      { x: 0, y: 0, w: 480, h: 32 }, // North rim
      { x: 0, y: 32, w: 42, h: 238 }, // West cliff drop
      { x: 448, y: 32, w: 32, h: 238 }, // East fort rim
      { x: 42, y: 228, w: 406, h: 42 }, // South cliff drop
      // Chevaux-de-frise jagged stone maze walls (generous 38px+ lanes!)
      { x: 136, y: 136, w: 16, h: 92 },
      { x: 136, y: 32, w: 16, h: 64 },
      { x: 228, y: 74, w: 16, h: 112 },
      { x: 244, y: 120, w: 80, h: 16 },
      { x: 344, y: 32, w: 16, h: 116 },
      { x: 316, y: 174, w: 88, h: 16 },
    ];
    plates = [
      { id: 1, x: 74, y: 52, w: 22, h: 22, beaconX: 38, beaconY: 58, lit: false },
      { id: 2, x: 274, y: 54, w: 22, h: 22, beaconX: 284, beaconY: 22, lit: false },
      { id: 3, x: 398, y: 194, w: 22, h: 22, beaconX: 408, beaconY: 232, lit: false },
    ];
    gusts = [
      { x: 162, y: 98, w: 54, h: 26, vx: 38, vy: 0, minX: 154, maxX: 224, pushX: -88, pushY: 0 },
      { x: 260, y: 146, w: 58, h: 24, vx: -42, vy: 0, minX: 248, maxX: 340, pushX: -90, pushY: 0 },
      { x: 368, y: 70, w: 62, h: 28, vx: 36, vy: 0, minX: 362, maxX: 444, pushX: 0, pushY: 88 },
    ];
  } else {
    basePlayer.x = ext.playerX;
    basePlayer.y = ext.playerY;
    walls = ext.walls;
  }

  const state: RpgRenderState = {
    locationId,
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
      hp: 6,
      maxHp: 6,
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
    standingStones,
    hound: {
      x: 240,
      y: 88,
      hp: 6,
      maxHp: 6,
      state: 'idle',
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
    collectibles: ext.collectibles,
    hearthLit: false,
    braziers: ext.braziers,
    nextBrazierIndex: 0,
    carryingFlame: false,
    emberGusts: ext.emberGusts,
    rathcroghanActive: false,
    runeSwitches: ext.runeSwitches,
    guardian: ext.guardian,
    boars: ext.boars,
    rollingRocks: ext.rollingRocks,
    croaghQuizDone: false,
    cashelActive: false,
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
  muted,
  onToggleMute,
  onEarnRelic,
  onSelectNextLocation,
  onClose,
}: RpgLocationModalProps) {
  const [locationId, setLocationId] = useState<RpgLocationId>(initialLocationId);
  const [hearts, setHearts] = useState(3);
  const [activeDialogue, setActiveDialogue] = useState<{ dialogue: RpgDialogue; page: number } | null>(null);
  const [croaghQuizIdx, setCroaghQuizIdx] = useState<number | null>(null);
  const [quizFeedback, setQuizFeedback] = useState<string | null>(null);
  const [noticeText, setNoticeText] = useState<string | null>(null);
  const [relicCardOpen, setRelicCardOpen] = useState(false);
  const [resetBanner, setResetBanner] = useState(false);
  const [actionLabel, setActionLabel] = useState('SWING');
  const [floatingPrompt, setFloatingPrompt] = useState<{ x: number; y: number; text: string } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const resetRoomTimerRef = useRef<number | null>(null);
  const noticeTimerRef = useRef<number | null>(null);
  const stateRef = useRef<RpgRenderState>(createRoomState(initialLocationId));
  const lastPromptKeyRef = useRef<string>('');
  const heartsRef = useRef(3);
  const mutedRef = useRef(muted);
  const dialogueOpenRef = useRef(false);
  const quizOpenRef = useRef(false);
  const relicOpenRef = useRef(false);
  const windSfxCooldownRef = useRef(0);
  const boulderIdRef = useRef(1);
  const extraTimersRef = useRef({ cashelCycleCount: 0, spearId: 1 });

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
    dialogueOpenRef.current = activeDialogue !== null;
  }, [activeDialogue]);

  useEffect(() => {
    quizOpenRef.current = croaghQuizIdx !== null;
  }, [croaghQuizIdx]);

  useEffect(() => {
    relicOpenRef.current = relicCardOpen;
  }, [relicCardOpen]);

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

  const loadLocation = useCallback((nextId: RpgLocationId) => {
    stateRef.current = createRoomState(nextId);
    heartsRef.current = 3;
    extraTimersRef.current = { cashelCycleCount: 0, spearId: 1 };
    setLocationId(nextId);
    setHearts(3);
    setActiveDialogue(null);
    setCroaghQuizIdx(null);
    setQuizFeedback(null);
    setNoticeText(null);
    setRelicCardOpen(false);
    setResetBanner(false);
    lastPromptKeyRef.current = '';
    setFloatingPrompt(null);
  }, []);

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
      if (croaghQuizIdx === null) return;
      const q = CROAGH_QUIZ_QUESTIONS[croaghQuizIdx];
      if (!q) return;

      if (optionIndex === q.correctIndex) {
        setQuizFeedback(null);
        if (croaghQuizIdx < CROAGH_QUIZ_QUESTIONS.length - 1) {
          playRetroTorc(mutedRef.current);
          setCroaghQuizIdx(croaghQuizIdx + 1);
        } else {
          // Answered all 3 correctly! Spawn Lughnasadh Spear Relic
          setCroaghQuizIdx(null);
          const s = stateRef.current;
          s.croaghQuizDone = true;
          if (!s.relicDrop.spawned) {
            s.relicDrop = { x: 240, y: 74, spawned: true, collected: false };
            playRetroStageClear(mutedRef.current);
            spawnSmoke(240, 74, '#ffe066', 22, 90);
          }
        }
      } else {
        setQuizFeedback('WRONG ANSWER! -1 HEART — REMEMBER THE TRAIL TABLETS!');
        damagePlayer(true);
      }
    },
    [croaghQuizIdx, damagePlayer, spawnSmoke]
  );

  const handleActionPress = useCallback(() => {
    // 1. If a Relic Card or Summit Quiz is open, pressing A doesn't interfere with buttons
    if (relicOpenRef.current || quizOpenRef.current) return;

    // 2. If NES dialogue is open, pressing A advances page or closes dialogue
    if (dialogueOpenRef.current) {
      playRetroBump(mutedRef.current);
      setActiveDialogue((cur) => {
        if (!cur) return null;
        if (cur.page < cur.dialogue.lines.length - 1) {
          return { ...cur, page: cur.page + 1 };
        }
        return null;
      });
      return;
    }

    const s = stateRef.current;
    const p = s.player;
    const pcx = p.x + p.w / 2;
    const pcy = p.y + p.h / 2;

    // 3. Check nearby NPCs or carved stone tablets first
    for (const item of LOCATION_INTERACTABLES[s.locationId]) {
      const dist = Math.hypot(pcx - (item.x + item.w / 2), pcy - (item.y + item.h / 2));
      if (dist <= 36) {
        playRetroStart(mutedRef.current);
        if (item.id === 'cp_hermit' && !s.croaghQuizDone) {
          setQuizFeedback(null);
          setCroaghQuizIdx(0);
          return;
        }
        setActiveDialogue({ dialogue: item.dialogue, page: 0 });
        return;
      }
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

    // 4b. Pre-swing puzzle actions for Locations 1-3 & 8-10 (hearth, Ogham stones, Lia Fáil, Catstone, Braziers, Altar)
    const extHooks = {
      muted: mutedRef.current,
      spawnSmoke,
      damagePlayer: () => damagePlayer(false),
      showNotice,
      openCroaghQuiz: () => {
        setQuizFeedback(null);
        setCroaghQuizIdx(0);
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
            if (s.ben.hp === 3) {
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

    // Location 6: Strike STUNNED Spectral Hound of Culann with staff (strictly 1 damage per stun window!)
    if (s.locationId === 'navan' && s.hound.state !== 'defeated') {
      if (!s.navanActive) {
        s.navanActive = true;
        s.hound.state = 'prowl';
        s.hound.stateTimer = 1.4;
        playRetroStart(mutedRef.current);
      }
      const dist = Math.hypot(pcx - s.hound.x, pcy - s.hound.y);
      if (dist <= 56) {
        if (s.hound.state === 'stunned' && !s.hound.hitThisStun) {
          s.hound.hp -= 1;
          s.hound.hitThisStun = true;
          s.hound.flashTimer = 0.55;
          s.screenShake = 0.24;
          playRetroBossHit(mutedRef.current);
          spawnSmoke(s.hound.x, s.hound.y - 4, '#fff5b8', 16, 86);
          if (s.hound.hp <= 0) {
            s.hound.state = 'defeated';
            playRetroStageClear(mutedRef.current);
            spawnSmoke(s.hound.x, s.hound.y, '#7ae8ff', 22, 92);
            spawnSmoke(s.hound.x, s.hound.y, '#c070ff', 22, 86);
            spawnSmoke(s.hound.x, s.hound.y, '#ffffff', 16, 78);
            s.relicDrop = { x: 240, y: 142, spawned: true, collected: false };
            showNotice('SPECTRAL HOUND VANQUISHED! CLAIM THE RED BRANCH SHIELD!');
          } else {
            s.hound.stateTimer = Math.min(s.hound.stateTimer, 0.35);
            if (s.hound.hp === 3) {
              showNotice('PHASE 2! FASTER HOUND & DOUBLE DASH CHARGE!');
            }
          }
          return;
        } else if (s.hound.state !== 'stunned') {
          playRetroBump(mutedRef.current);
          spawnSmoke(s.hound.x, s.hound.y, '#7ae8ff', 8, 56);
          showNotice('INVULNERABLE! BAIT IT TO CRASH INTO A WOODEN PILLAR!');
          return;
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
      if (s.locationId === 'navan' && s.hound.state !== 'defeated') {
        solidObstacles.push({ x: s.hound.x - 15, y: s.hound.y - 11, w: 30, h: 22 });
      }
      if (s.locationId === 'rathcroghan' && s.rathcroghanActive && !s.guardian.defeated) {
        solidObstacles.push({ x: 200, y: 184, w: 80, h: 10 });
      }
      if (s.locationId === 'cashel' && s.cashelActive && s.champion.state !== 'bow') {
        solidObstacles.push({ x: 198, y: 184, w: 84, h: 10 });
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

      // Location 2: Classic Zelda-style push-block intent (walk firmly into a stone for 0.12s to slide it 1 tile)
      if (s.locationId === 'druids_gate') {
        const dg = s.druidsGate;
        if (pushedBlockTarget && pushedBlockDir && !pushedBlockTarget.sliding) {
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

      const paused =
        dialogueOpenRef.current || quizOpenRef.current || relicOpenRef.current || heartsRef.current <= 0;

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

        // 2. Location 5 — Giant's Causeway: Pure 6-HP Multi-Phase Benandonner Boss Arena
        if (s.locationId === 'causeway') {
          const ben = s.ben;
          if (!s.causewayActive && !ben.defeated && p.y < 196) {
            s.causewayActive = true;
            playRetroStart(mutedRef.current);
          }
          if (ben.flashTimer > 0) ben.flashTimer = Math.max(0, ben.flashTimer - dt);
          if (ben.throwAnim > 0) ben.throwAnim = Math.max(0, ben.throwAnim - dt);

          const isPhase2 = ben.hp <= 3;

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
              const walkSpeed = isPhase2 ? 58 : 42;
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
                const speed = isPhase2 ? 142 : 124;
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
                  speed: isPhase2 ? 175 : 125,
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

        // 3. Location 6 — Navan Fort / Emain Macha: 6-HP Pillar-Bait Spectral Hound Boss Arena
        if (s.locationId === 'navan') {
          const h = s.hound;
          if (h.flashTimer > 0) h.flashTimer = Math.max(0, h.flashTimer - dt);

          const isPhase2 = h.hp <= 3;

          const startTelegraph = (duration: number) => {
            h.state = 'telegraph';
            h.stateTimer = duration;
            const cdx = pcx - h.x;
            const cdy = pcy - h.y;
            const clen = Math.max(1, Math.hypot(cdx, cdy));
            h.chargeDx = cdx / clen;
            h.chargeDy = cdy / clen;
            h.facing = h.chargeDx >= 0 ? 1 : -1;
            h.telegraphTargetX = Math.max(58, Math.min(422, h.x + h.chargeDx * 260));
            h.telegraphTargetY = Math.max(48, Math.min(238, h.y + h.chargeDy * 260));
            playRetroBump(mutedRef.current);
          };

          if (!s.navanActive && h.state !== 'defeated' && p.y < 198) {
            s.navanActive = true;
            h.state = 'prowl';
            h.stateTimer = 1.45;
            playRetroStart(mutedRef.current);
          }

          if (s.navanActive && h.state !== 'defeated') {
            h.stateTimer -= dt;
            if (h.state === 'prowl') {
              const dx = pcx - h.x;
              const dy = pcy - h.y;
              const dist = Math.max(1, Math.hypot(dx, dy));
              h.facing = dx >= 0 ? 1 : -1;

              // Prowl briskly around the wooden ringfort while avoiding the 4 support pillars
              let mx = dx / dist;
              let my = dy / dist;
              if (dist < 84) {
                mx = -dy / dist;
                my = dx / dist;
              }
              const prowlSpeed = isPhase2 ? 72 : 52;
              const nextHx = Math.max(66, Math.min(414, h.x + mx * prowlSpeed * dt));
              const nextHy = Math.max(56, Math.min(228, h.y + my * prowlSpeed * dt));

              const hitPilX = s.standingStones.some((st) =>
                overlaps(nextHx - 15, h.y - 11, 30, 22, st.x, st.y, st.w, st.h)
              );
              if (!hitPilX) h.x = nextHx;

              const hitPilY = s.standingStones.some((st) =>
                overlaps(h.x - 15, nextHy - 11, 30, 22, st.x, st.y, st.w, st.h)
              );
              if (!hitPilY) h.y = nextHy;

              if (Math.hypot(pcx - h.x, pcy - h.y) <= 23) {
                damagePlayer();
              }

              if (h.stateTimer <= 0) {
                h.chargesRemaining = isPhase2 ? 1 : 0; // Phase 2 chains a 2nd dash if 1st misses a pillar!
                startTelegraph(0.8); // 0.8s red flash telegraph!
              }
            } else if (h.state === 'telegraph') {
              // Subtle aim-lock during first 0.16s, then locked solid for final 0.64s so dodging feels crisp
              if (h.stateTimer > 0.64) {
                const cdx = pcx - h.x;
                const cdy = pcy - h.y;
                const clen = Math.max(1, Math.hypot(cdx, cdy));
                h.chargeDx = cdx / clen;
                h.chargeDy = cdy / clen;
                h.facing = h.chargeDx >= 0 ? 1 : -1;
                h.telegraphTargetX = Math.max(58, Math.min(422, h.x + h.chargeDx * 260));
                h.telegraphTargetY = Math.max(48, Math.min(238, h.y + h.chargeDy * 260));
              }
              if (Math.hypot(pcx - h.x, pcy - h.y) <= 23) {
                damagePlayer();
              }
              if (h.stateTimer <= 0) {
                h.state = 'charge';
                h.stateTimer = 1.35;
              }
            } else if (h.state === 'charge') {
              const chargeSpeed = isPhase2 ? 315 : 260;
              h.x += h.chargeDx * chargeSpeed * dt;
              h.y += h.chargeDy * chargeSpeed * dt;

              // Spectral afterimage trail particles
              if (Math.random() < 0.45) {
                spawnSmoke(h.x - h.chargeDx * 10, h.y - h.chargeDy * 10, isPhase2 ? '#c070ff' : '#7ae8ff', 1, 24);
              }

              // Direct dash hit on player
              if (Math.hypot(pcx - h.x, pcy - h.y) <= 23) {
                damagePlayer();
              }

              // Check head-first crash into any of the 4 wooden support pillars -> STUNNED 2.5s!
              let hitPillar = false;
              for (const st of s.standingStones) {
                if (overlaps(h.x - 14, h.y - 10, 28, 20, st.x, st.y, st.w, st.h)) {
                  hitPillar = true;
                  break;
                }
              }

              if (hitPillar) {
                h.x -= h.chargeDx * 10;
                h.y -= h.chargeDy * 10;
                h.state = 'stunned';
                h.stateTimer = 2.5;
                h.hitThisStun = false;
                h.chargesRemaining = 0;
                s.screenShake = 0.24;
                playRetroBonk(mutedRef.current);
                spawnSmoke(h.x, h.y - 6, '#ffe047', 12, 68);
                spawnSmoke(h.x, h.y, '#c48f56', 8, 54);
              } else {
                const hitOuterWall = h.x < 64 || h.x > 416 || h.y < 54 || h.y > 230;
                if (hitOuterWall || h.stateTimer <= 0) {
                  h.x = Math.max(66, Math.min(414, h.x));
                  h.y = Math.max(56, Math.min(228, h.y));
                  playRetroBump(mutedRef.current);
                  spawnSmoke(h.x, h.y, '#9aa7b5', 6, 44);
                  // Phase 2 Double-Charge: immediately chain a second dash if the first missed a pillar!
                  if (isPhase2 && h.chargesRemaining > 0) {
                    h.chargesRemaining -= 1;
                    startTelegraph(0.65);
                  } else {
                    h.state = 'prowl';
                    h.stateTimer = isPhase2 ? 1.35 : 1.75;
                  }
                }
              }
            } else if (h.state === 'stunned') {
              if (h.stateTimer <= 0) {
                h.state = 'prowl';
                h.stateTimer = isPhase2 ? 1.35 : 1.75;
                h.hitThisStun = false;
              }
            }
          }
        }

        // 4. Location 7 — Dún Aonghasa: Wind Gusts & 3 Beacon Pressure Plates
        if (s.locationId === 'dun') {
          for (const g of s.gusts) {
            g.x += g.vx * dt;
            if (g.x < g.minX) {
              g.x = g.minX;
              g.vx = Math.abs(g.vx);
            } else if (g.x + g.w > g.maxX) {
              g.x = g.maxX - g.w;
              g.vx = -Math.abs(g.vx);
            }
            if (overlaps(p.x, p.y, p.w, p.h, g.x, g.y, g.w, g.h)) {
              movePlayerWithWalls(g.pushX * dt, g.pushY * dt, dt);
              if (windSfxCooldownRef.current <= 0) {
                playRetroWind(mutedRef.current);
                windSfxCooldownRef.current = 0.45;
              }
            }
          }

          let allLit = true;
          for (const pl of s.plates) {
            if (!pl.lit && overlaps(p.x, p.y, p.w, p.h, pl.x, pl.y, pl.w, pl.h)) {
              pl.lit = true;
              playRetroBeacon(mutedRef.current);
              spawnSmoke(pl.beaconX, pl.beaconY - 6, '#f8cc28', 12, 60);
            }
            if (!pl.lit) allLit = false;
          }

          if (allLit && !s.relicDrop.spawned) {
            s.relicDrop = { x: 240, y: 158, spawned: true, collected: false };
            playRetroStageClear(mutedRef.current);
            spawnSmoke(240, 158, '#7dff8e', 20, 88);
          }
        }

        // 4b. Locations 1-3 & 8-12 simulation update
        if (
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
            },
            extraTimersRef.current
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
        let nextBtnLabel = s.locationId === 'causeway' || s.locationId === 'navan' ? 'SWING' : 'ACTION';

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

        if (!prompt && s.locationId === 'navan' && s.hound.state !== 'defeated') {
          if (
            s.hound.state === 'stunned' &&
            !s.hound.hitThisStun &&
            Math.hypot(pcx - s.hound.x, pcy - s.hound.y) <= 60
          ) {
            prompt = { x: s.hound.x, y: s.hound.y - 22, text: 'A: STRIKE!' };
            nextBtnLabel = 'STRIKE!';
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
        {/* Top Retro NES HUD Bar (3 Hearts, Title, Restart, Audio, Close — zero debug jump bar) */}
        <div className="flex items-center justify-between gap-2 px-3 sm:px-4 py-2 bg-[#000000] border-b-2 border-[#fcfcfc] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            {/* 3-Heart HUD */}
            <div className="flex items-center gap-1 shrink-0" aria-label={`${hearts} of 3 hearts`}>
              {[0, 1, 2].map((i) => (
                <Heart
                  key={i}
                  className={`w-4 h-4 sm:w-5 sm:h-5 ${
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
              onClick={onClose}
              aria-label="Close RPG quest"
              className="w-8 h-8 bg-[#4a1814] hover:bg-[#73231d] border-2 border-[#fcfcfc] flex items-center justify-center text-[#fcfcfc] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Crisp Objective Strip */}
        <div className="px-3 py-1 bg-[#101c36] border-b border-[#3a4f78] text-center text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.04em] text-[#b8dcff] shrink-0">
          {locMeta.objectiveHint}
        </div>

        {/* 16:9 Pixelated Top-Down RPG Canvas Viewport */}
        <div className="relative flex-1 min-h-0 w-full flex items-center justify-center bg-[#080d1a] overflow-hidden">
          <div className="relative aspect-[16/9] w-full max-h-[calc(90vh-92px)] max-w-[calc((90vh-92px)*16/9)]">
            <canvas
              ref={canvasRef}
              width={RPG_W}
              height={RPG_H}
              style={{ imageRendering: 'pixelated' }}
              className="block w-full h-full"
            />

            {/* Razor-sharp, unblurred floating DOM action prompt aligned directly above NPC / tablet / target */}
            {floatingPrompt && !activeDialogue && !relicCardOpen && croaghQuizIdx === null && (
              <div
                className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full px-2 py-0.5 bg-[#000000]/92 border-2 border-[#f8cc28] text-[#fff6c4] text-[10px] sm:text-xs font-bold uppercase tracking-[0.06em] whitespace-nowrap"
                style={{
                  left: `${Math.max(12, Math.min(88, (floatingPrompt.x / RPG_W) * 100))}%`,
                  top: `${Math.max(9, ((floatingPrompt.y - 6) / RPG_H) * 100)}%`,
                  boxShadow: '2px 2px 0 #000000',
                }}
              >
                {floatingPrompt.text}
              </div>
            )}
          </div>

          {/* Surface Pro Touch-First D-Pad (Bottom-Left) */}
          {!relicCardOpen && croaghQuizIdx === null && (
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
          {!relicCardOpen && croaghQuizIdx === null && (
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
          {noticeText && !activeDialogue && croaghQuizIdx === null && !relicCardOpen && (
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
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#f8cc28]">
                    SUMMIT HERMIT TRIAL ({croaghQuizIdx + 1}/3)
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setCroaghQuizIdx(null);
                      setQuizFeedback(null);
                    }}
                    className="px-2 py-0.5 border border-[#707c94] text-[10px] font-bold uppercase text-[#cfd8e8] hover:border-white cursor-pointer"
                  >
                    BACK TO TRAIL
                  </button>
                </div>

                <p className="mt-2 text-xs sm:text-sm font-bold uppercase leading-relaxed text-[#fcfcfc]">
                  {CROAGH_QUIZ_QUESTIONS[croaghQuizIdx].question}
                </p>

                {quizFeedback && (
                  <p className="mt-2 px-2.5 py-1 bg-[#4a1814] border border-[#f0473a] text-[11px] font-bold uppercase text-[#ffd0cc]">
                    {quizFeedback}
                  </p>
                )}

                <div className="mt-3 flex flex-col gap-2">
                  {CROAGH_QUIZ_QUESTIONS[croaghQuizIdx].options.map((opt, idx) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleCroaghQuizAnswer(idx)}
                      className="min-h-[44px] px-3.5 py-2 bg-[#14223d] hover:bg-[#007c2c] border-2 border-[#fcfcfc] text-left text-xs sm:text-sm font-bold uppercase text-[#fcfcfc] cursor-pointer"
                    >
                      ▶ {idx + 1}. {opt}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Classic NES Double-Bordered NPC / Stone Tablet Dialogue Overlay */}
          {activeDialogue && (
            <div className="absolute inset-x-3 sm:inset-x-8 bottom-3 sm:bottom-5 z-30 flex justify-center">
              <div
                onClick={handleActionPress}
                className="w-full max-w-[600px] bg-[#000000] px-4 py-3 sm:px-5 sm:py-4 text-left cursor-pointer"
                style={{
                  border: '2px solid #fcfcfc',
                  outline: '2px solid #fcfcfc',
                  outlineOffset: '-6px',
                  boxShadow: '6px 6px 0 rgba(0,0,0,0.85)',
                }}
              >
                <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#f8cc28]">
                  {activeDialogue.dialogue.speaker} ({activeDialogue.page + 1}/{activeDialogue.dialogue.lines.length})
                </p>
                <p className="mt-1.5 text-xs sm:text-[13px] font-bold uppercase leading-relaxed text-[#fcfcfc]">
                  {activeDialogue.dialogue.lines[activeDialogue.page]}
                </p>
                <div className="mt-2 flex justify-end">
                  <span className="text-[11px] font-bold uppercase text-[#7dff8e]">
                    {activeDialogue.page < activeDialogue.dialogue.lines.length - 1 ? 'PRESS A / TAP ▶' : 'CLOSE ▶'}
                  </span>
                </div>
              </div>
            </div>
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
                        loadLocation(nextLoc.id);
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
