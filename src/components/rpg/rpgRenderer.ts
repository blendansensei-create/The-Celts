import { drawNesGirlFrame, GirlFrameName, SPRITE_H, SPRITE_W } from '../celticGirlSprite';
import {
  LOCATION_INTERACTABLES,
  Rect,
  RPG_H,
  RPG_W,
  RpgInteractable,
  RpgLocationId,
  getRpgLocation,
} from './rpgData';
import {
  CollectibleItem,
  CompassBrazier,
  EmberGust,
  OtherworldGuardian,
  RollingRock,
  RoyalChampion,
  RuneSwitch,
  ThrownSpear,
  WildBoar,
  drawCarriedFlame,
  drawExtendedNpc,
  drawExtendedRpgRoom,
} from './rpgRendererExt';
import {
  drawAnimatedPixelWaves,
  drawCobbleWall,
  drawOvalShadow,
  drawTorchlightPool,
  fillTiledFloor,
} from './pixelTextures';
import { drawCrispBossHpBar, drawCrispLabelBox } from './crispCanvasText';

export type {
  CollectibleItem,
  CompassBrazier,
  EmberGust,
  OtherworldGuardian,
  RollingRock,
  RoyalChampion,
  RuneSwitch,
  ThrownSpear,
  WildBoar,
};

export type FacingDir = 'up' | 'down' | 'left' | 'right';

export interface MirrorPedestal {
  id: number;
  x: number;
  y: number;
  dir: FacingDir;
  targetDir: FacingDir;
}

export interface RollingBoulder {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  spin: number;
  active: boolean;
}

export interface ShockwaveRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  speed: number;
  hitPlayer: boolean;
  active: boolean;
}

export interface SokobanBlock {
  id: number;
  col: number;
  row: number;
  startCol: number;
  startRow: number;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  sliding: boolean;
}

export interface SokobanPlate {
  col: number;
  row: number;
  x: number;
  y: number;
  pressed: boolean;
}

export interface SentinelBolt {
  x: number;
  y: number;
  vx: number;
  vy: number;
  active: boolean;
}

export interface DruidsGatePuzzle {
  tileSize: number;
  originY: number;
  blocks: SokobanBlock[];
  plates: SokobanPlate[];
  pillars: Array<{ col: number; row: number; x: number; y: number }>;
  resetRune: { x: number; y: number; w: number; h: number; cooldown: number };
  gateOpen: boolean;
  gateProgress: number;
  pushIntentDir: FacingDir | null;
  pushIntentTimer: number;
  sentinel: {
    x: number;
    y: number;
    vx: number;
    minX: number;
    maxX: number;
    fireCooldown: number;
    telegraphTimer: number;
  };
  bolts: SentinelBolt[];
}

export interface TaraProvincePlate {
  id: 'ulster' | 'leinster' | 'munster' | 'connacht';
  name: string;
  order: number;
  x: number;
  y: number;
  w: number;
  h: number;
  accent: string;
  lit: boolean;
}

export interface TaraSentinel {
  x: number;
  y: number;
  vx: number;
  minX: number;
  maxX: number;
  fireCooldown: number;
  telegraphTimer: number;
}

export interface TaraGauntlet {
  plates: TaraProvincePlate[];
  nextIndex: number;
  lastSteppedPlateId: string | null;
  wrongFlashTimer: number;
  barrierShattered: boolean;
  sentinels: TaraSentinel[];
  bolts: SentinelBolt[];
}

export interface SliotarShot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  active: boolean;
}

export interface WindGust {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  minX: number;
  maxX: number;
  pushX: number;
  pushY: number;
}

export interface DunSignalLever {
  id: number;
  x: number;
  y: number;
  pulled: boolean;
  label: string;
}

export interface DunFortState {
  levers: DunSignalLever[];
  gateOpen: boolean;
  gateProgress: number;
  galePhase: 'calm' | 'telegraph' | 'gale';
  galeTimer: number;
  sheltered: boolean;
  shelterWalls: Rect[];
  boars: WildBoar[];
}

export interface UisneachRelayState {
  relayActive: boolean;
  relayTimer: number;
  maxTime: number;
  firePitLit: boolean;
}

export interface CashelStoneShard {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  active: boolean;
}

export interface CashelCrystalSwitch {
  x: number;
  y: number;
  active: boolean;
}

export interface CashelStoneMinion {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  stunTimer: number;
}

export interface CashelBossState {
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  cornerIndex: number;
  state: 'idle' | 'shielded' | 'stunned' | 'defeated';
  teleportTimer: number;
  fireTimer: number;
  telegraphTimer: number;
  telegraphAngle: number;
  stunTimer: number;
  hitThisStun: boolean;
  flashTimer: number;
  teleportFlash: number;
  crystal: CashelCrystalSwitch;
  shards: CashelStoneShard[];
  minion: CashelStoneMinion;
}

export interface PressurePlate {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  beaconX: number;
  beaconY: number;
  lit: boolean;
}

export interface PixelSmoke {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
}

export interface RpgRenderState {
  locationId: RpgLocationId;
  time: number;
  player: {
    x: number;
    y: number;
    w: number;
    h: number;
    facing: FacingDir;
    moving: boolean;
    invuln: number;
    swingTimer: number;
    swingAngle: number;
  };
  walls: Rect[];
  nearbyPrompt: { x: number; y: number; text: string } | null;
  relicDrop: { x: number; y: number; spawned: boolean; collected: boolean };
  particles: PixelSmoke[];
  screenShake: number;

  // Location 4: Newgrange
  mirrors: MirrorPedestal[];
  beamPath: Array<{ x: number; y: number }>;
  altarLit: boolean;

  // Location 2: The Druid's Gate (Sokoban Push-Block & Locked Iron Gate)
  druidsGate: DruidsGatePuzzle;

  // Location 5: Giant's Causeway (Benandonner 6-HP Multi-Phase Boss Arena)
  causewayActive: boolean;
  basaltPillars: Rect[];
  ben: {
    x: number;
    y: number;
    hp: number;
    maxHp: number;
    state: 'walk' | 'slam_telegraph' | 'stunned' | 'defeated';
    stateTimer: number;
    hitThisStun: boolean;
    boulderTimer: number;
    flashTimer: number;
    throwAnim: number;
    facing: 1 | -1;
    defeated: boolean;
  };
  rollingBoulders: RollingBoulder[];
  shockwaves: ShockwaveRing[];

  // Location 3: Hill of Tara (Split-Clue Provincial Sequence & Sentinel Gauntlet)
  taraGauntlet: TaraGauntlet;

  // Location 6: Navan Fort (Pure 6-HP Pillar-Bait Spectral Hound Boss Arena)
  navanActive: boolean;
  standingStones: Rect[];
  hound: {
    x: number;
    y: number;
    hp: number;
    maxHp: number;
    state: 'idle' | 'prowl' | 'telegraph' | 'charge' | 'stunned' | 'defeated';
    stateTimer: number;
    chargeDx: number;
    chargeDy: number;
    telegraphTargetX: number;
    telegraphTargetY: number;
    hitThisStun: boolean;
    chargesRemaining: number;
    flashTimer: number;
    facing: 1 | -1;
  };
  sliotar: SliotarShot | null;

  // Location 7: Dún Aonghasa (Atlantic Gale & Cliffside Lever Maze)
  plates: PressurePlate[];
  gusts: WindGust[];
  dunFort: DunFortState;

  // Locations 1–3 & 10: Collectibles / Hearth / Altar
  collectibles: CollectibleItem[];
  hearthLit: boolean;

  // Location 8: Hill of Uisneach (Timed 20s Bealtaine Torch Relay)
  braziers: CompassBrazier[];
  nextBrazierIndex: number;
  carryingFlame: boolean;
  emberGusts: EmberGust[];
  uisneachRelay: UisneachRelayState;

  // Location 9: Rathcroghan / Cave of the Cats
  rathcroghanActive: boolean;
  runeSwitches: RuneSwitch[];
  guardian: OtherworldGuardian;

  // Location 10: Grianán of Aileach
  boars: WildBoar[];

  // Location 11: Croagh Patrick (Boulder Gauntlet & Summit Riddle Gate)
  rollingRocks: RollingRock[];
  croaghQuizDone: boolean;
  croaghGateProgress: number;

  // Location 12: Rock of Cashel (The Cashel Guardian 6-HP Multi-Phase Final Boss)
  cashelActive: boolean;
  cashelBoss: CashelBossState;
  champion: RoyalChampion;
  spears: ThrownSpear[];
}

const px = (n: number) => Math.round(n);

export function renderRpgFrame(ctx: CanvasRenderingContext2D, s: RpgRenderState) {
  const scaleX = ctx.canvas.width / RPG_W;
  const scaleY = ctx.canvas.height / RPG_H;
  let shakeX = 0;
  let shakeY = 0;
  if (s.screenShake > 0) {
    const mag = 3 * (s.screenShake / 0.24);
    shakeX = Math.round((Math.random() - 0.5) * mag * 2);
    shakeY = Math.round((Math.random() - 0.5) * mag * 2);
  }

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.setTransform(scaleX, 0, 0, scaleY, shakeX * scaleX, shakeY * scaleY);
  ctx.imageSmoothingEnabled = false;

  if (s.locationId === 'newgrange') {
    drawNewgrangeRoom(ctx, s);
  } else if (s.locationId === 'causeway') {
    drawCausewayRoom(ctx, s);
  } else if (s.locationId === 'navan') {
    drawNavanRoom(ctx, s);
  } else if (s.locationId === 'dun') {
    drawDunRoom(ctx, s);
  } else {
    drawExtendedRpgRoom(ctx, s);
  }

  // Draw interactables (carved mossy stone tablets & pixel-art NPCs)
  for (const item of LOCATION_INTERACTABLES[s.locationId]) {
    if (item.kind === 'tablet') {
      drawStoneTablet(ctx, item, s.time);
    } else {
      drawNpc(ctx, item, s.time);
    }
  }

  // Relic drop when puzzle/boss is completed
  if (s.relicDrop.spawned && !s.relicDrop.collected) {
    drawRelicOrb(ctx, s.relicDrop.x, s.relicDrop.y, s.locationId, s.time);
  }

  // Player sprite + 8-bit staff/hurley swing arc
  drawPlayerAndSwing(ctx, s);

  // Foreground pixel particles & smoke puffs
  for (const pt of s.particles) {
    ctx.globalAlpha = Math.max(0, Math.min(1, pt.life / pt.maxLife));
    ctx.fillStyle = pt.color;
    ctx.fillRect(px(pt.x), px(pt.y), pt.size, pt.size);
  }
  ctx.globalAlpha = 1;

  // Floating contextual "A" prompt is rendered as a razor-sharp DOM plaque in RpgLocationModal
  // (keeps "A: TALK" 100% crisp and unblurred at every DPI!)

  // Crisp Hi-DPI retro red Boss HP bar at top-center during boss fights
  if (s.locationId === 'causeway' && !s.ben.defeated) {
    const label =
      s.ben.hp <= 3
        ? 'BENANDONNER · PHASE 2!'
        : s.ben.state === 'stunned'
        ? 'BENANDONNER (STUNNED — STRIKE!)'
        : 'BENANDONNER THE GIANT';
    drawCrispBossHpBar(ctx, label, s.ben.hp, s.ben.maxHp);
  } else if (s.locationId === 'navan' && s.hound.state !== 'defeated') {
    const label =
      s.hound.state === 'stunned'
        ? 'SPECTRAL HOUND (STUNNED — STRIKE!)'
        : s.hound.hp <= 3
        ? 'SPECTRAL HOUND · PHASE 2!'
        : 'SPECTRAL HOUND OF CULANN';
    drawCrispBossHpBar(ctx, label, s.hound.hp, s.hound.maxHp);
  } else if (s.locationId === 'rathcroghan' && s.rathcroghanActive && !s.guardian.defeated) {
    drawCrispBossHpBar(ctx, 'OTHERWORLD GUARDIAN', s.guardian.hp, s.guardian.maxHp);
  } else if (s.locationId === 'cashel' && s.cashelBoss.state !== 'defeated') {
    const cb = s.cashelBoss;
    const label =
      cb.state === 'stunned'
        ? 'CASHEL GUARDIAN (STUNNED — STRIKE!)'
        : cb.hp <= 3
          ? 'CASHEL GUARDIAN · PHASE 2!'
          : 'THE CASHEL GUARDIAN';
    drawCrispBossHpBar(ctx, label, cb.hp, cb.maxHp);
  }

  // Retro corner minimap (top-right)
  drawMinimap(ctx, s);

  ctx.restore();
}

/* ========================================================================= */
/* LOCATION 4 — NEWGRANGE (Passage Tomb & Winter Solstice Light Puzzle)      */
/* ========================================================================= */
function drawNewgrangeRoom(ctx: CanvasRenderingContext2D, s: RpgRenderState) {
  // Deep ancient earth tomb surround with subtle subterranean rock flecks
  ctx.fillStyle = '#0e0d12';
  ctx.fillRect(0, 0, RPG_W, RPG_H);
  ctx.fillStyle = '#19171e';
  for (let y = 8; y < RPG_H; y += 22) {
    for (let x = 10; x < RPG_W; x += 34) {
      ctx.fillRect(x + ((y / 22) % 2) * 14, y, 6, 3);
    }
  }

  // Cruciform inner chamber floor rects
  const floorRects: Rect[] = [
    { x: 188, y: 180, w: 104, h: 86 }, // South entrance corridor
    { x: 96, y: 82, w: 288, h: 112 }, // Wide cruciform main chamber
    { x: 196, y: 38, w: 88, h: 52 }, // North inner altar alcove
  ];

  // Tiled cracked ancient stone tomb floor!
  for (const r of floorRects) {
    fillTiledFloor(ctx, 'tombFloor', r.x, r.y, r.w, r.h);
  }

  // Mossy carved tomb boundary walls with 6px bottom drop shadows!
  for (const w of s.walls) {
    if (w.x === 224 && w.y === 52) continue; // Inner altar drawn separately below
    drawCobbleWall(ctx, w.x, w.y, w.w, w.h, 'tomb', w.y < 240);
  }

  // Flickering warm golden torchlight pools illuminating the cracked flagstones!
  const torches = [
    [188, 200],
    [288, 200],
    [104, 88],
    [372, 88],
    [200, 48],
    [276, 48],
  ];
  for (let i = 0; i < torches.length; i++) {
    const [tx, ty] = torches[i];
    drawTorchlightPool(ctx, tx + 2, ty + 6, s.time, i + 1, 'warm');
  }
  for (let i = 0; i < torches.length; i++) {
    const [tx, ty] = torches[i];
    const flick = Math.floor(s.time * 9 + i * 2) % 2;
    ctx.fillStyle = '#18100a';
    ctx.fillRect(tx - 1, ty + 1, 6, 10);
    ctx.fillStyle = '#6e4722';
    ctx.fillRect(tx, ty + 2, 4, 8);
    ctx.fillStyle = '#f87818';
    ctx.fillRect(tx - 1, ty - 4 - flick, 6, 6 + flick);
    ctx.fillStyle = '#fff08c';
    ctx.fillRect(tx, ty - 2 - flick, 4, 4);
  }

  // Southern Roof-Box golden dawn emitter
  ctx.fillStyle = '#1c1918';
  ctx.fillRect(224, 256, 32, 14);
  ctx.fillStyle = '#f8cc28';
  ctx.fillRect(232, 258, 16, 10);
  ctx.fillStyle = '#fff8c4';
  ctx.fillRect(236, 258, 8, 10);

  // Inner Cruciform Solstice Altar (north center) with 6px ground shadow
  const ax = 224;
  const ay = 52;
  drawOvalShadow(ctx, ax + 16, ay + 25, 19, 5);
  ctx.fillStyle = s.altarLit ? 'rgba(255, 224, 102, 0.34)' : 'rgba(255, 224, 102, 0.09)';
  ctx.fillRect(ax - 12, ay - 8, 56, 44);
  ctx.fillStyle = '#141214';
  ctx.fillRect(ax, ay, 32, 24);
  ctx.fillStyle = s.altarLit ? '#f8cc28' : '#7a756c';
  ctx.fillRect(ax + 2, ay + 2, 28, 20);
  ctx.fillStyle = s.altarLit ? '#fff9cc' : '#a8a296';
  ctx.fillRect(ax + 3, ay + 2, 26, 2);
  ctx.fillRect(ax + 6, ay + 6, 20, 12);
  // Carved triple-spiral motif on altar
  ctx.fillStyle = s.altarLit ? '#d97a16' : '#4a453e';
  ctx.fillRect(ax + 10, ay + 10, 4, 4);
  ctx.fillRect(ax + 18, ay + 10, 4, 4);
  ctx.fillRect(ax + 14, ay + 8, 4, 4);

  // Live golden Winter Solstice sunbeam!
  if (s.beamPath.length >= 2) {
    const pulse = 0.72 + 0.2 * Math.sin(s.time * 8);
    for (let i = 0; i < s.beamPath.length - 1; i++) {
      const a = s.beamPath[i];
      const b = s.beamPath[i + 1];
      const minX = Math.min(a.x, b.x);
      const minY = Math.min(a.y, b.y);
      const w = Math.abs(b.x - a.x);
      const h = Math.abs(b.y - a.y);
      ctx.fillStyle = `rgba(248, 204, 40, ${(0.34 * pulse).toFixed(2)})`;
      if (w >= h) {
        ctx.fillRect(px(minX), px(minY - 6), px(w), 12);
        ctx.fillStyle = '#f8cc28';
        ctx.fillRect(px(minX), px(minY - 3), px(w), 6);
        ctx.fillStyle = '#fff9cc';
        ctx.fillRect(px(minX), px(minY - 1), px(w), 2);
      } else {
        ctx.fillRect(px(minX - 6), px(minY), 12, px(h));
        ctx.fillStyle = '#f8cc28';
        ctx.fillRect(px(minX - 3), px(minY), 6, px(h));
        ctx.fillStyle = '#fff9cc';
        ctx.fillRect(px(minX - 1), px(minY), 2, px(h));
      }
    }
  }

  // 3 Rotatable Stone Mirror Pedestals
  for (const m of s.mirrors) {
    const aligned = m.dir === m.targetDir;
    const x = px(m.x - 12);
    const y = px(m.y - 12);
    ctx.fillStyle = '#18161a';
    ctx.fillRect(x, y, 24, 24);
    ctx.fillStyle = aligned ? '#8a7a42' : '#6e6a63';
    ctx.fillRect(x + 2, y + 2, 20, 20);
    ctx.fillStyle = aligned ? '#f8cc28' : '#b2bec8';
    ctx.fillRect(x + 5, y + 5, 14, 14);
    ctx.fillStyle = '#202630';
    ctx.fillRect(x + 7, y + 7, 10, 10);

    // Crisp directional crystal arrow showing where this mirror sends the beam!
    ctx.fillStyle = aligned ? '#fff9cc' : '#8cd6ff';
    if (m.dir === 'left') {
      ctx.fillRect(x + 7, y + 11, 10, 2);
      ctx.fillRect(x + 9, y + 9, 2, 6);
      ctx.fillRect(x + 7, y + 10, 2, 4);
    } else if (m.dir === 'right') {
      ctx.fillRect(x + 7, y + 11, 10, 2);
      ctx.fillRect(x + 13, y + 9, 2, 6);
      ctx.fillRect(x + 15, y + 10, 2, 4);
    } else if (m.dir === 'up') {
      ctx.fillRect(x + 11, y + 7, 2, 10);
      ctx.fillRect(x + 9, y + 9, 6, 2);
      ctx.fillRect(x + 10, y + 7, 4, 2);
    } else {
      ctx.fillRect(x + 11, y + 7, 2, 10);
      ctx.fillRect(x + 9, y + 13, 6, 2);
      ctx.fillRect(x + 10, y + 15, 4, 2);
    }
  }
}

/* ========================================================================= */
/* LOCATION 5 — GIANT'S CAUSEWAY (Pure 6-HP Multi-Phase Benandonner Arena)   */
/* ========================================================================= */
function drawCausewayRoom(ctx: CanvasRenderingContext2D, s: RpgRenderState) {
  // Crashing animated 16-bit Atlantic Ocean waves surrounding the basalt causeway
  drawAnimatedPixelWaves(ctx, 0, 0, RPG_W, RPG_H, s.time);

  // Hexagonal grey pixel basalt column arena!
  const arenaX = 56;
  const arenaY = 44;
  const arenaW = 368;
  const arenaH = 206;
  ctx.fillStyle = '#1b1f26';
  ctx.fillRect(arenaX - 5, arenaY - 5, arenaW + 10, arenaH + 10);
  ctx.fillStyle = '#3c434d';
  ctx.fillRect(arenaX - 3, arenaY - 3, arenaW + 6, arenaH + 6);

  const hexW = 24;
  const hexH = 18;
  for (let row = 0; row < Math.ceil(arenaH / hexH); row++) {
    const offset = row % 2 === 0 ? 0 : 12;
    for (let col = -1; col < Math.ceil(arenaW / hexW) + 1; col++) {
      const hx = arenaX + col * hexW + offset;
      const hy = arenaY + row * hexH;
      if (hx + hexW < arenaX || hx > arenaX + arenaW || hy + hexH < arenaY || hy > arenaY + arenaH) {
        continue;
      }
      const shade = (row * 3 + col * 5) % 3;
      ctx.fillStyle = '#262a31';
      ctx.fillRect(hx, hy, hexW, hexH);
      ctx.fillStyle = shade === 0 ? '#717982' : shade === 1 ? '#5f666f' : '#808892';
      ctx.fillRect(hx + 2, hy + 2, hexW - 4, hexH - 4);
      ctx.fillStyle = '#a3acb5';
      ctx.fillRect(hx + 3, hy + 2, hexW - 8, 2);
    }
  }

  // Subtle carved battle crest at center of basalt arena
  ctx.strokeStyle = 'rgba(248, 204, 40, 0.25)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(240, 146, 34, 0, Math.PI * 2);
  ctx.stroke();

  // Red Ground Slam Telegraph Warning Zone on floor!
  if (!s.ben.defeated && s.ben.state === 'slam_telegraph') {
    const blink = Math.floor(s.time * 18) % 2 === 0;
    ctx.save();
    ctx.fillStyle = blink ? 'rgba(240, 42, 32, 0.32)' : 'rgba(240, 42, 32, 0.14)';
    ctx.beginPath();
    ctx.arc(s.ben.x, s.ben.y + 8, 52, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = blink ? '#ff4438' : '#ffe066';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.arc(s.ben.x, s.ben.y + 8, 134, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Expanding Ground Slam Shockwave Rings!
  for (const ring of s.shockwaves) {
    if (!ring.active) continue;
    const alpha = Math.max(0.2, 1 - ring.radius / ring.maxRadius);
    ctx.save();
    ctx.strokeStyle = `rgba(255, 86, 38, ${alpha.toFixed(2)})`;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(px(ring.x), px(ring.y), px(ring.radius), 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `rgba(255, 232, 118, ${alpha.toFixed(2)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px(ring.x), px(ring.y), px(ring.radius), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 4 Tall Hexagonal Basalt Cover Pillars (block rolling boulders & Ground Slam shockwaves!)
  for (const pil of s.basaltPillars) {
    drawOvalShadow(ctx, pil.x + pil.w / 2, pil.y + pil.h + 2, 18, 6);
    // Tall dark basalt column body
    ctx.fillStyle = '#15181d';
    ctx.fillRect(pil.x - 2, pil.y - 12, pil.w + 4, pil.h + 12);
    ctx.fillStyle = '#484f59';
    ctx.fillRect(pil.x, pil.y - 10, pil.w, pil.h + 8);
    // Fluted hexagonal vertical facets
    ctx.fillStyle = '#333840';
    ctx.fillRect(pil.x + 2, pil.y - 2, 6, pil.h - 2);
    ctx.fillRect(pil.x + pil.w - 8, pil.y - 2, 6, pil.h - 2);
    ctx.fillStyle = '#626b78';
    ctx.fillRect(pil.x + 9, pil.y - 2, 10, pil.h - 2);
    // Sunlit flat hexagonal cap on top
    ctx.fillStyle = '#9aa3ad';
    ctx.fillRect(pil.x + 2, pil.y - 10, pil.w - 4, 9);
    ctx.fillStyle = '#cad2db';
    ctx.fillRect(pil.x + 4, pil.y - 9, pil.w - 8, 3);
    // Tiny moss tuft on top corner
    ctx.fillStyle = '#3e8c45';
    ctx.fillRect(pil.x + 4, pil.y - 6, 6, 3);
  }

  // Draw Rolling Basalt Boulders across the floor
  for (const b of s.rollingBoulders) {
    if (!b.active) continue;
    const bx = px(b.x);
    const by = px(b.y);
    drawOvalShadow(ctx, bx, by + b.r - 1, b.r + 2, 4);
    ctx.fillStyle = '#14171c';
    ctx.fillRect(bx - b.r, by - b.r + 2, b.r * 2, b.r * 2 - 4);
    ctx.fillRect(bx - b.r + 2, by - b.r, b.r * 2 - 4, b.r * 2);
    ctx.fillStyle = '#68707a';
    ctx.fillRect(bx - b.r + 2, by - b.r + 2, b.r * 2 - 4, b.r * 2 - 4);
    // Rotating highlight facet showing the boulder rolling!
    const spinOffX = Math.round(Math.cos(b.spin) * 3);
    const spinOffY = Math.round(Math.sin(b.spin) * 3);
    ctx.fillStyle = '#a8b1bc';
    ctx.fillRect(bx - 3 + spinOffX, by - 3 + spinOffY, 5, 4);
    ctx.fillStyle = '#363b42';
    ctx.fillRect(bx - 2 - spinOffX, by - 1 - spinOffY, 4, 4);
  }

  // Draw Benandonner the Giant inside the arena!
  if (!s.ben.defeated) {
    drawBenandonner(ctx, s.ben, s.time);
  }
}

function drawBenandonner(
  ctx: CanvasRenderingContext2D,
  ben: RpgRenderState['ben'],
  time: number
) {
  const x = px(ben.x);
  const y = px(ben.y);
  const hitFlash = ben.flashTimer > 0 && Math.floor(ben.flashTimer * 20) % 2 === 0;
  const redTelegraph = ben.state === 'slam_telegraph' && Math.floor(time * 18) % 2 === 0;
  const yellowStun = ben.state === 'stunned' && Math.floor(time * 14) % 2 === 0;

  const tintMain = hitFlash
    ? '#ffffff'
    : redTelegraph
    ? '#ff3b30'
    : yellowStun
    ? '#ffe047'
    : null;

  ctx.save();
  ctx.translate(x, y);

  const bob = ben.state === 'walk' ? Math.floor(time * 6) % 2 : 0;
  const clubRaised = ben.state === 'slam_telegraph';
  const clubStuck = ben.state === 'stunned';
  const armLift = clubRaised ? -14 : ben.throwAnim > 0 ? -9 : 0;

  // Grounded oval shadow under Benandonner
  drawOvalShadow(ctx, 0, 18, 20, 6);

  // Boots with dark outlines
  ctx.fillStyle = '#12100e';
  ctx.fillRect(-15, 13, 12, 8);
  ctx.fillRect(3, 13, 12, 8);
  ctx.fillStyle = tintMain ?? '#3a2210';
  ctx.fillRect(-14, 14, 10, 6);
  ctx.fillRect(4, 14, 10, 6);

  // Broad tartan tunic torso
  ctx.fillStyle = hitFlash ? '#ffffff' : '#181410';
  ctx.fillRect(-18, -8 + bob, 36, 24);
  ctx.fillStyle = tintMain ?? (ben.hp <= 3 ? '#b02418' : '#8c281c');
  ctx.fillRect(-16, -6 + bob, 32, 20);
  ctx.fillStyle = tintMain ?? '#1d6e35';
  ctx.fillRect(-16, 0 + bob, 32, 4);
  ctx.fillRect(-4, -6 + bob, 8, 20);
  ctx.fillStyle = '#f8cc28';
  ctx.fillRect(-5, 8 + bob, 10, 4);

  // Arms
  ctx.fillStyle = tintMain ?? '#fcd8a8';
  ctx.fillRect(-24, -4 + bob + armLift, 8, 12);
  ctx.fillRect(16, -4 + bob + armLift, 8, 12);

  // Massive Stone-Bound Giant Club!
  if (clubStuck) {
    // Jammed deep into the basalt floor right in front of him with rock cracks!
    ctx.fillStyle = '#14171c';
    ctx.fillRect(13, 2, 14, 22);
    ctx.fillStyle = '#5c381a';
    ctx.fillRect(17, 3, 6, 10);
    ctx.fillStyle = '#7b838c';
    ctx.fillRect(15, 11, 10, 11);
    ctx.fillStyle = '#ffe066';
    ctx.fillRect(11, 19, 18, 3);
  } else if (clubRaised) {
    // Raised high above head flashing red!
    ctx.fillStyle = '#14171c';
    ctx.fillRect(14, -42, 14, 28);
    ctx.fillStyle = '#6e4320';
    ctx.fillRect(18, -24, 6, 10);
    ctx.fillStyle = redTelegraph ? '#ff5442' : '#7b838c';
    ctx.fillRect(16, -40, 10, 18);
  } else {
    // Held menacingly at right side
    ctx.fillStyle = '#14171c';
    ctx.fillRect(20, -14 + bob, 10, 26);
    ctx.fillStyle = '#6e4320';
    ctx.fillRect(23, -2 + bob, 4, 12);
    ctx.fillStyle = '#7b838c';
    ctx.fillRect(21, -12 + bob, 8, 12);
  }

  // Head & huge fiery ginger beard
  ctx.fillStyle = hitFlash ? '#ffffff' : '#181410';
  ctx.fillRect(-12, -24 + bob, 24, 18);
  ctx.fillStyle = tintMain ?? '#fcd8a8';
  ctx.fillRect(-10, -22 + bob, 20, 10);
  // Iron helmet with cartoon horns
  ctx.fillStyle = tintMain ?? '#7b838c';
  ctx.fillRect(-12, -26 + bob, 24, 7);
  ctx.fillStyle = '#fff5d6';
  ctx.fillRect(-17, -28 + bob, 5, 4);
  ctx.fillRect(12, -28 + bob, 5, 4);
  // Fierce retro eyes
  ctx.fillStyle = clubStuck ? '#ffe047' : ben.hp <= 3 ? '#ff3b30' : '#12100e';
  ctx.fillRect(-6, -18 + bob, 3, 3);
  ctx.fillRect(3, -18 + bob, 3, 3);
  // Big ginger beard
  ctx.fillStyle = tintMain ?? '#c94312';
  ctx.fillRect(-12, -13 + bob, 24, 11);
  ctx.fillStyle = tintMain ?? '#f07428';
  ctx.fillRect(-8, -12 + bob, 16, 6);

  // Circling bright yellow dizzy stars above head while club is stuck (STUNNED!)
  if (clubStuck) {
    for (let i = 0; i < 3; i++) {
      const a = time * 6.5 + (i * Math.PI * 2) / 3;
      const sx = px(Math.cos(a) * 16);
      const sy = px(-34 + Math.sin(a) * 5);
      ctx.fillStyle = '#000000';
      ctx.fillRect(sx - 3, sy - 3, 7, 7);
      ctx.fillStyle = i % 2 === 0 ? '#ffe047' : '#ffffff';
      ctx.fillRect(sx - 2, sy - 2, 5, 5);
    }
  }

  ctx.restore();
}

/* ========================================================================= */
/* LOCATION 6 — NAVAN FORT / EMAIN MACHA (6-HP Spectral Hound Pillar Arena)  */
/* ========================================================================= */
function drawNavanRoom(ctx: CanvasRenderingContext2D, s: RpgRenderState) {
  // Outer Ulster woodland surround
  fillTiledFloor(ctx, 'forestGrass', 0, 0, RPG_W, RPG_H);

  // Ancient wooden ringfort packed-earth & ceremonial turf arena floor
  fillTiledFloor(ctx, 'earthFloor', 48, 40, 384, 206);
  // Subtle circular royal ringfort ground inlay
  ctx.save();
  ctx.strokeStyle = 'rgba(248, 204, 40, 0.22)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(240, 142, 146, 82, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(148, 114, 255, 0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(240, 142, 30, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Heavy Iron Age timber palisade walls enclosing the boss arena
  drawCobbleWall(ctx, 36, 22, 408, 20, 'timber', true);
  drawCobbleWall(ctx, 36, 40, 14, 212, 'timber', false);
  drawCobbleWall(ctx, 430, 40, 14, 212, 'timber', false);
  drawCobbleWall(ctx, 36, 244, 408, 18, 'timber', false);

  // Flickering ringfort wall braziers along top palisade
  for (const tx of [96, 192, 288, 384]) {
    drawTorchlightPool(ctx, tx, 44, 34, s.time + tx * 0.03);
    ctx.fillStyle = '#181410';
    ctx.fillRect(tx - 4, 32, 8, 9);
    ctx.fillStyle = '#ff7b29';
    ctx.fillRect(tx - 2, 31, 4, 6);
    ctx.fillStyle = '#fff5b8';
    ctx.fillRect(tx - 1, 32, 2, 3);
  }

  // 4 Sturdy Wooden Support Pillars (bait targets for crashing the Spectral Hound!)
  for (const pil of s.standingStones) {
    const x = px(pil.x);
    const y = px(pil.y);
    const w = pil.w;
    const h = pil.h;
    // Soft grounded shadow
    ctx.fillStyle = 'rgba(8, 6, 4, 0.45)';
    ctx.fillRect(x + 2, y + h - 2, w - 2, 7);
    // Chunky NES dark outline + sturdy carved oak trunk
    ctx.fillStyle = '#170f08';
    ctx.fillRect(x - 1, y - 8, w + 2, h + 8);
    ctx.fillStyle = '#6e4522';
    ctx.fillRect(x + 1, y - 6, w - 2, h + 4);
    // Vertical oak bark highlights
    ctx.fillStyle = '#915c2f';
    ctx.fillRect(x + 4, y - 4, 5, h);
    ctx.fillRect(x + 15, y - 4, 4, h);
    ctx.fillStyle = '#472a12';
    ctx.fillRect(x + 11, y - 4, 2, h);
    ctx.fillRect(x + 21, y - 4, 3, h);
    // Top timber cross-section cap with growth rings
    ctx.fillStyle = '#c48f56';
    ctx.fillRect(x + 2, y - 6, w - 4, 8);
    ctx.fillStyle = '#87572a';
    ctx.fillRect(x + 6, y - 4, w - 12, 4);
    ctx.fillStyle = '#e0b47c';
    ctx.fillRect(x + 10, y - 3, w - 20, 2);
    // Forged iron reinforcement band with rivets
    ctx.fillStyle = '#2d3640';
    ctx.fillRect(x + 1, y + 10, w - 2, 5);
    ctx.fillStyle = '#9aa8b8';
    ctx.fillRect(x + 4, y + 11, 2, 2);
    ctx.fillRect(x + w - 6, y + 11, 2, 2);
  }

  // Telegraphed bright red Dash Charge path (0.8s warning before Hound charges!)
  if (s.hound.state === 'telegraph') {
    const blink = Math.floor(s.time * 18) % 2 === 0;
    ctx.save();
    ctx.strokeStyle = blink ? 'rgba(255, 52, 42, 0.88)' : 'rgba(255, 52, 42, 0.42)';
    ctx.lineWidth = 20;
    ctx.beginPath();
    ctx.moveTo(s.hound.x, s.hound.y);
    ctx.lineTo(s.hound.telegraphTargetX, s.hound.telegraphTargetY);
    ctx.stroke();
    ctx.strokeStyle = blink ? '#fff5b8' : '#ff8c7a';
    ctx.lineWidth = 3;
    ctx.setLineDash([7, 5]);
    ctx.beginPath();
    ctx.moveTo(s.hound.x, s.hound.y);
    ctx.lineTo(s.hound.telegraphTargetX, s.hound.telegraphTargetY);
    ctx.stroke();
    ctx.restore();
  }

  // Draw the Spectral Hound of Culann (disappears once dissolved at 0 HP)
  if (s.hound.state !== 'defeated') {
    drawCulannsHound(ctx, s.hound, s.time);
  }
}

function drawCulannsHound(
  ctx: CanvasRenderingContext2D,
  hound: RpgRenderState['hound'],
  time: number
) {
  const x = px(hound.x);
  const y = px(hound.y);
  const hitFlash = hound.flashTimer > 0 && Math.floor(hound.flashTimer * 20) % 2 === 0;
  const redTelegraph = hound.state === 'telegraph' && Math.floor(time * 18) % 2 === 0;
  const yellowStun = hound.state === 'stunned' && Math.floor(time * 14) % 2 === 0;
  const stunned = hound.state === 'stunned';
  const phase2 = hound.hp <= 3;
  const stride = hound.state === 'charge' ? Math.floor(time * 22) % 2 : Math.floor(time * 7) % 2;

  const tint = hitFlash
    ? '#ffffff'
    : redTelegraph
    ? '#ff3b30'
    : yellowStun
    ? '#ffe047'
    : null;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(hound.facing, 1);

  // Eerie spectral aura beneath the Hound
  const auraColor = stunned
    ? 'rgba(255, 224, 71, 0.32)'
    : redTelegraph
    ? 'rgba(255, 59, 48, 0.42)'
    : phase2
    ? 'rgba(218, 72, 255, 0.34)'
    : 'rgba(110, 220, 255, 0.28)';
  ctx.fillStyle = auraColor;
  ctx.beginPath();
  ctx.ellipse(0, 2, 25, 15, 0, 0, Math.PI * 2);
  ctx.fill();

  drawOvalShadow(ctx, 0, 14, 21, 5);

  // Spectral tail wisps
  const tailWave = Math.round(Math.sin(time * 11) * 3);
  ctx.fillStyle = tint ?? (phase2 ? '#b45cff' : '#5ed4ff');
  ctx.fillRect(-24, -7 + tailWave, 8, 4);
  ctx.fillStyle = tint ?? '#2c234a';
  ctx.fillRect(-20, -5 + tailWave, 5, 3);

  // Legs
  ctx.fillStyle = tint ?? '#191430';
  ctx.fillRect(-15 + stride * 3, 6, 6, 9);
  ctx.fillRect(-5 - stride * 2, 6, 6, 9);
  ctx.fillRect(6 + stride * 2, 6, 6, 9);

  // Spectral Hound torso
  ctx.fillStyle = hitFlash ? '#ffffff' : '#120e24';
  ctx.fillRect(-18, -11, 34, 19);
  ctx.fillStyle = tint ?? (phase2 ? '#3c1e54' : '#25264a');
  ctx.fillRect(-16, -9, 30, 15);
  // Glowing spectral spine mane
  ctx.fillStyle = tint ?? (phase2 ? '#e07aff' : '#7ae8ff');
  ctx.fillRect(-14, -11, 24, 4);
  ctx.fillRect(-10, -5, 16, 2);

  // Head & pointed hound ears
  ctx.fillStyle = hitFlash ? '#ffffff' : '#120e24';
  ctx.fillRect(8, -17, 17, 15);
  ctx.fillRect(10, -22, 4, 6);
  ctx.fillRect(16, -22, 4, 6);
  ctx.fillStyle = tint ?? (phase2 ? '#4d266b' : '#323663');
  ctx.fillRect(10, -15, 13, 11);
  // Snout & spectral fangs
  ctx.fillRect(21, -11, 6, 6);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(23, -5, 2, 2);

  // Eyes: blazing red/cyan while fierce, yellow X-eyes when stunned!
  if (stunned) {
    ctx.fillStyle = '#ffe047';
    ctx.fillRect(15, -13, 4, 4);
    ctx.fillStyle = '#141008';
    ctx.fillRect(16, -12, 2, 2);
  } else {
    ctx.fillStyle = redTelegraph || phase2 ? '#ff3b30' : '#7ae8ff';
    ctx.fillRect(15, -13, 4, 3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(16, -12, 2, 1);
  }

  ctx.restore();

  // Circling bright yellow dizzy stars overhead when stunned by crashing into a pillar!
  if (stunned) {
    for (let i = 0; i < 3; i++) {
      const ang = time * 6.8 + (i * Math.PI * 2) / 3;
      const sx = px(x + Math.cos(ang) * 16);
      const sy = px(y - 26 + Math.sin(ang) * 5);
      ctx.fillStyle = '#000000';
      ctx.fillRect(sx - 3, sy - 3, 7, 7);
      ctx.fillStyle = i % 2 === 0 ? '#ffe047' : '#ffffff';
      ctx.fillRect(sx - 2, sy - 2, 5, 5);
    }
  }
}

/* ========================================================================= */
/* LOCATION 7 — DÚN AONGHASA (Atlantic Gale & Cliffside Lever Maze)          */
/* ========================================================================= */
function drawDunRoom(ctx: CanvasRenderingContext2D, s: RpgRenderState) {
  const dun = s.dunFort;
  const pulse = 0.5 + 0.5 * Math.sin(s.time * 5.4);

  // Crashing animated 16-bit Atlantic Ocean waves surrounding the cliffside & bottom sheer drop
  drawAnimatedPixelWaves(ctx, 0, 0, RPG_W, RPG_H, s.time);

  // Sheer vertical Aran limestone cliff face plunging straight into the Atlantic along y = 224..242
  ctx.fillStyle = '#18242e';
  ctx.fillRect(36, 222, 408, 22);
  ctx.fillStyle = '#5c666e';
  ctx.fillRect(38, 224, 404, 16);
  ctx.fillStyle = '#8b969e';
  for (let cx = 42; cx < 436; cx += 22) {
    ctx.fillRect(cx, 224, 12, 8);
    ctx.fillStyle = '#3b444b';
    ctx.fillRect(cx + 12, 226, 8, 12);
    ctx.fillStyle = '#8b969e';
  }
  // Churning white sea foam crashing right at the cliff base
  const foamShift = Math.round(Math.sin(s.time * 4.5) * 4);
  ctx.fillStyle = 'rgba(235, 250, 255, 0.78)';
  for (let fx = 34; fx < 444; fx += 24) {
    ctx.fillRect(fx + foamShift, 240, 14, 3);
    ctx.fillRect(fx + 6 - foamShift, 244, 10, 2);
  }

  // Semi-circular Aran limestone clifftop plateau
  ctx.save();
  ctx.fillStyle = '#2d353b';
  ctx.beginPath();
  ctx.moveTo(34, 224);
  ctx.lineTo(34, 62);
  ctx.quadraticCurveTo(44, 16, 240, 16);
  ctx.quadraticCurveTo(436, 16, 446, 62);
  ctx.lineTo(446, 224);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Windswept coastal cliff grass inside the semi-circular fort
  fillTiledFloor(ctx, 'cliffGrass', 46, 32, 388, 192);
  // Darkened limestone rim right along the sheer south cliff drop warning edge
  ctx.fillStyle = '#9aa6b0';
  ctx.fillRect(46, 219, 388, 5);
  ctx.fillStyle = '#535e66';
  ctx.fillRect(46, 222, 388, 2);

  // Inner Fort Apex floor (Relic Vault at top center)
  fillTiledFloor(ctx, 'limestoneFloor', 194, 36, 92, 46);

  // Highlight safe wind-shelter pockets directly behind curved walls during gale/telegraph!
  if (dun.galePhase !== 'calm') {
    for (const sw of dun.shelterWalls) {
      ctx.fillStyle =
        dun.galePhase === 'gale'
          ? 'rgba(125, 255, 142, 0.22)'
          : `rgba(125, 255, 142, ${0.1 + pulse * 0.12})`;
      ctx.fillRect(sw.x, sw.y + sw.h, sw.w, 28);
    }
  }

  // Concentric curved dry-stone walls & inner fort apex walls
  for (const w of s.walls) {
    drawCobbleWall(ctx, w.x, w.y, w.w, w.h, 'limestone', true);
  }

  // Relic Preview at Inner Fort Apex (240, 56) behind the Locked Stone Gate
  if (!s.relicDrop.spawned && !s.relicDrop.collected) {
    const bob = Math.round(Math.sin(s.time * 4.5) * 1.5);
    ctx.fillStyle = `rgba(66, 196, 108, ${0.22 + pulse * 0.16})`;
    ctx.fillRect(228, 46 + bob, 24, 20);
    ctx.fillStyle = '#0e1f14';
    ctx.fillRect(233, 49 + bob, 14, 14);
    ctx.fillStyle = '#42c46c';
    ctx.fillRect(235, 51 + bob, 10, 10);
    ctx.fillStyle = '#f8cc28';
    ctx.fillRect(238, 52 + bob, 4, 3);
  }

  // Locked Stone Gate at inner fort apex doorway (x: 222..258, y: 76..88)
  const slide = Math.round(dun.gateProgress * 18);
  if (slide < 18) {
    const halfW = 18 - slide;
    ctx.fillStyle = '#14181e';
    ctx.fillRect(222, 76, halfW, 12);
    ctx.fillRect(258 - halfW, 76, halfW, 12);
    ctx.fillStyle = '#7e8a96';
    ctx.fillRect(223, 77, Math.max(0, halfW - 1), 10);
    ctx.fillRect(258 - halfW, 77, Math.max(0, halfW - 1), 10);
    ctx.fillStyle = '#b4c0cc';
    ctx.fillRect(223, 77, Math.max(0, halfW - 1), 3);
    ctx.fillRect(258 - halfW, 77, Math.max(0, halfW - 1), 3);
    if (!dun.gateOpen) {
      ctx.fillStyle = '#14181e';
      ctx.fillRect(236, 78, 8, 8);
      ctx.fillStyle = '#f8cc28';
      ctx.fillRect(238, 80, 4, 4);
    }
  }

  // 2 Cliffside Signal Levers at opposite outer corners
  for (const lv of dun.levers) {
    const lx = px(lv.x);
    const ly = px(lv.y);
    drawOvalShadow(ctx, lx, ly + 10, 11, 4);
    if (lv.pulled) {
      ctx.fillStyle = `rgba(125, 255, 142, ${0.24 + pulse * 0.16})`;
      ctx.fillRect(lx - 14, ly - 14, 28, 26);
    }
    // Stone lever plinth
    ctx.fillStyle = '#12161c';
    ctx.fillRect(lx - 10, ly - 6, 20, 16);
    ctx.fillStyle = '#6d7882';
    ctx.fillRect(lx - 8, ly - 4, 16, 12);
    ctx.fillStyle = '#9aa6b0';
    ctx.fillRect(lx - 8, ly - 4, 16, 3);
    // Lever arm (tilts left when unpulled, right + glowing green when pulled!)
    ctx.fillStyle = '#12161c';
    if (lv.pulled) {
      ctx.fillRect(lx, ly - 15, 5, 13);
      ctx.fillStyle = '#7dff8e';
      ctx.fillRect(lx + 1, ly - 16, 5, 5);
    } else {
      ctx.fillRect(lx - 5, ly - 15, 5, 13);
      ctx.fillStyle = '#f8cc28';
      ctx.fillRect(lx - 6, ly - 16, 5, 5);
    }
    drawCrispLabelBox(ctx, lx, ly + 17, lv.pulled ? 'PULLED' : 'LEVER', {
      fontSize: 14,
      textColor: lv.pulled ? '#7dff8e' : '#ffe875',
      borderColor: lv.pulled ? '#7dff8e' : '#f8cc28',
      padX: 8,
      padY: 4,
    });
  }

  // 2 Patrolling Coastal Boars guarding the outer wall passages
  for (const boar of dun.boars) {
    const bx = px(boar.x);
    const by = px(boar.y);
    const stunned = boar.stunTimer > 0;
    const bob = stunned ? 0 : Math.floor(s.time * 10) % 2;
    drawOvalShadow(ctx, bx + boar.w / 2, by + boar.h + 1, 10, 4);
    ctx.fillStyle = '#17110d';
    ctx.fillRect(bx - 1, by - 1 + bob, boar.w + 2, boar.h + 2);
    ctx.fillStyle = stunned ? '#8c7e74' : '#5e3b24';
    ctx.fillRect(bx + 1, by + 1 + bob, boar.w - 2, boar.h - 2);
    ctx.fillStyle = stunned ? '#aba096' : '#85583a';
    ctx.fillRect(bx + 3, by + 2 + bob, boar.w - 6, 4);
    // Tusks & snout pointing in travel direction
    const faceR = boar.vx >= 0;
    ctx.fillStyle = '#f2ede4';
    ctx.fillRect(faceR ? bx + boar.w - 2 : bx - 2, by + 7 + bob, 4, 3);
    ctx.fillStyle = stunned ? '#ffe047' : '#ff3b30';
    ctx.fillRect(faceR ? bx + boar.w - 6 : bx + 4, by + 4 + bob, 2, 2);
    if (stunned) {
      for (let i = 0; i < 2; i++) {
        const ang = s.time * 7 + i * Math.PI;
        ctx.fillStyle = '#ffe047';
        ctx.fillRect(px(bx + boar.w / 2 + Math.cos(ang) * 8), px(by - 6 + Math.sin(ang) * 3), 3, 3);
      }
    }
  }

  // Fierce Atlantic Gale Telegraph (1.5s white wind-streak warnings) & Active 3s Gale!
  if (dun.galePhase === 'telegraph' || dun.galePhase === 'gale') {
    const isGale = dun.galePhase === 'gale';
    if (isGale) {
      ctx.fillStyle = 'rgba(186, 240, 255, 0.14)';
      ctx.fillRect(40, 24, 400, 210);
    }
    const streakCount = isGale ? 22 : 10;
    const speed = isGale ? 280 : 120;
    for (let i = 0; i < streakCount; i++) {
      const sx = 50 + ((i * 53 + Math.floor(s.time * 15) * 3) % 380);
      const sy = 26 + (((s.time * speed + i * 37) % 208) + 208) % 208;
      // Stop wind streaks cleanly if they enter a stone shelter wall's leeward pocket!
      const inShelter = dun.shelterWalls.some(
        (sw) => sx >= sw.x && sx <= sw.x + sw.w && sy >= sw.y + sw.h && sy <= sw.y + sw.h + 28
      );
      if (inShelter) continue;
      ctx.fillStyle = isGale ? 'rgba(240, 252, 255, 0.85)' : 'rgba(255, 255, 255, 0.58)';
      ctx.fillRect(px(sx), px(sy), isGale ? 2 : 1, isGale ? 22 : 12);
    }
  }

  // Crisp Hi-DPI Top-center Gale & Lever Status Banner
  const pulledCount = dun.levers.filter((l) => l.pulled).length;
  const galeLabel =
    dun.galePhase === 'gale'
      ? dun.sheltered
        ? `SHELTERED! · LEVERS ${pulledCount}/2`
        : `ATLANTIC GALE! HIDE! · ${pulledCount}/2`
      : dun.galePhase === 'telegraph'
      ? `GALE WARNING! TAKE COVER!`
      : dun.gateOpen
      ? `STONE GATE OPEN! CLAIM RELIC`
      : `LEVERS ${pulledCount}/2 · NEXT GALE ${Math.ceil(dun.galeTimer)}s`;
  drawCrispLabelBox(ctx, RPG_W / 2, 16, galeLabel, {
    fontSize: 15,
    minLogicalWidth: 205,
    textColor:
      dun.galePhase === 'gale'
        ? dun.sheltered
          ? '#7dff8e'
          : '#ffffff'
        : dun.galePhase === 'telegraph'
        ? '#ffe875'
        : '#ffffff',
    borderColor:
      dun.galePhase === 'gale'
        ? '#7ae8ff'
        : dun.galePhase === 'telegraph'
        ? '#ff6b57'
        : '#fcfcfc',
    padX: 12,
    padY: 6,
  });
}

/* ========================================================================= */
/* SHARED PIXEL SPRITES: TABLETS, NPCS, PLAYER + STAFF SWING, HUD, MINIMAP   */
/* ========================================================================= */
function drawStoneTablet(ctx: CanvasRenderingContext2D, item: RpgInteractable, time: number) {
  const x = px(item.x);
  const y = px(item.y);
  // Soft oval shadow beneath carved stone tablet
  drawOvalShadow(ctx, x + item.w / 2, y + item.h + 1, item.w / 2 + 1, 4);
  // Crisp dark outline & mossy stone face
  ctx.fillStyle = '#121518';
  ctx.fillRect(x - 1, y - 1, item.w + 2, item.h + 2);
  ctx.fillStyle = '#6f7775';
  ctx.fillRect(x + 1, y + 1, item.w - 2, item.h - 2);
  ctx.fillStyle = '#a4aba8';
  ctx.fillRect(x + 2, y + 1, item.w - 4, 3);
  ctx.fillStyle = '#4c5352';
  ctx.fillRect(x + 1, y + item.h - 3, item.w - 2, 2);
  // Mossy top tuft
  ctx.fillStyle = '#38913d';
  ctx.fillRect(x + 2, y, 8, 3);
  ctx.fillStyle = '#5ec458';
  ctx.fillRect(x + 3, y, 5, 1);
  // Glowing golden carved Ogham lines
  const gleam = Math.sin(time * 3.5 + x) > 0 ? '#ffe87c' : '#c9982c';
  ctx.fillStyle = gleam;
  ctx.fillRect(x + 5, y + 7, 8, 2);
  ctx.fillRect(x + 4, y + 11, 10, 2);
  ctx.fillRect(x + 6, y + 15, 6, 2);
}

function drawNpc(ctx: CanvasRenderingContext2D, item: RpgInteractable, time: number) {
  if (item.kind !== 'bard' && item.kind !== 'watchman') {
    drawExtendedNpc(ctx, item, time);
    return;
  }

  const x = px(item.x);
  const y = px(item.y);
  const bob = Math.floor(time * 2.5) % 2;

  // Soft oval ground shadow under NPC
  drawOvalShadow(ctx, x + item.w / 2, y + item.h - 1, 8, 3);

  if (item.kind === 'bard') {
    // Pixel-art Bard Fergus with golden Celtic harp
    ctx.fillStyle = '#12100e';
    ctx.fillRect(x + 4, y + 2 + bob, 12, 18);
    // Cloak & cream tunic
    ctx.fillStyle = '#1d6b38';
    ctx.fillRect(x + 5, y + 10 + bob, 10, 9);
    ctx.fillStyle = '#f2e3bd';
    ctx.fillRect(x + 8, y + 11 + bob, 4, 8);
    // Head & silver-brown hair
    ctx.fillStyle = '#fcd8a8';
    ctx.fillRect(x + 6, y + 4 + bob, 8, 6);
    ctx.fillStyle = '#8c5e2a';
    ctx.fillRect(x + 5, y + 2 + bob, 10, 3);
    // Eyes
    ctx.fillStyle = '#12100e';
    ctx.fillRect(x + 7, y + 6 + bob, 2, 2);
    ctx.fillRect(x + 11, y + 6 + bob, 2, 2);
    // Tiny gleaming golden harp held at side!
    ctx.fillStyle = '#f8cc28';
    ctx.fillRect(x + 16, y + 9 + bob, 4, 7);
    ctx.fillStyle = '#fff9cc';
    ctx.fillRect(x + 17, y + 10 + bob, 2, 4);
  } else {
    // Cliff Watchman Bran with sea cloak & bronze helm
    ctx.fillStyle = '#12100e';
    ctx.fillRect(x + 4, y + 2 + bob, 12, 18);
    ctx.fillStyle = '#1d4d6b';
    ctx.fillRect(x + 5, y + 10 + bob, 10, 9);
    ctx.fillStyle = '#f8cc28';
    ctx.fillRect(x + 9, y + 10 + bob, 2, 2);
    ctx.fillStyle = '#fcd8a8';
    ctx.fillRect(x + 6, y + 5 + bob, 8, 5);
    // Bronze lookout cap
    ctx.fillStyle = '#b57c24';
    ctx.fillRect(x + 5, y + 2 + bob, 10, 4);
    ctx.fillStyle = '#12100e';
    ctx.fillRect(x + 7, y + 6 + bob, 2, 2);
    ctx.fillRect(x + 11, y + 6 + bob, 2, 2);
    // Wooden lookout spear
    ctx.fillStyle = '#7a4f24';
    ctx.fillRect(x + 17, y + 1 + bob, 2, 19);
    ctx.fillStyle = '#cbd4dc';
    ctx.fillRect(x + 16, y - 1 + bob, 4, 3);
  }
}

function drawRelicOrb(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  locationId: RpgLocationId,
  time: number
) {
  const bob = Math.sin(time * 5) * 2.5;
  const x = px(cx);
  const y = px(cy + bob);
  const pulse = Math.floor(time * 8) % 2 === 0 ? 12 : 15;

  ctx.fillStyle = 'rgba(255, 228, 108, 0.36)';
  ctx.fillRect(x - pulse, y - pulse, pulse * 2, pulse * 2);

  const mainColor = getRpgLocation(locationId).relicAccent;

  ctx.fillStyle = '#12100e';
  ctx.fillRect(x - 8, y - 8, 16, 16);
  ctx.fillStyle = '#f8cc28';
  ctx.fillRect(x - 7, y - 7, 14, 14);
  ctx.fillStyle = mainColor;
  ctx.fillRect(x - 5, y - 5, 10, 10);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x - 3, y - 3, 4, 4);
}

function drawPlayerAndSwing(ctx: CanvasRenderingContext2D, s: RpgRenderState) {
  const p = s.player;
  if (p.invuln > 0 && Math.floor(p.invuln * 16) % 2 === 0) {
    return;
  }

  const centerX = p.x + p.w / 2;
  const footY = p.y + p.h;
  const scale = 1.0;
  const drawX = px(centerX - (SPRITE_W * scale) / 2);
  const drawY = px(footY - SPRITE_H * scale);

  // Soft oval ground shadow under our Celtic explorer
  drawOvalShadow(ctx, centerX, footY - 1, 8, 3.5);

  let frame: GirlFrameName = 'idle0';
  if (p.moving) {
    const idx = Math.floor(s.time * 11) % 3;
    frame = idx === 0 ? 'run0' : idx === 1 ? 'run1' : 'run2';
  } else {
    frame = Math.floor(s.time * 2.8) % 2 === 0 ? 'idle0' : 'idle1';
  }

  const spriteFace: 1 | -1 = p.facing === 'left' ? -1 : 1;
  drawNesGirlFrame(ctx, frame, drawX, drawY, scale, spriteFace);

  // Glowing carried Bealtaine flame above hero's head at Hill of Uisneach!
  if (s.carryingFlame && s.locationId === 'uisneach') {
    drawCarriedFlame(ctx, centerX, drawY - 4, s.time);
  }

  // Crisp 8-bit Celtic staff / hurley swing arc!
  if (p.swingTimer > 0) {
    const progress = 1 - p.swingTimer / 0.22;
    const baseAng = p.swingAngle;
    const sweepStart = baseAng - 1.1;
    const sweepNow = sweepStart + progress * 2.2;

    // Bright pixel swipe arc trail
    for (let i = 0; i < 6; i++) {
      const a = sweepNow - i * 0.2;
      const rx = px(centerX + Math.cos(a) * 20);
      const ry = px(p.y + p.h / 2 + Math.sin(a) * 20);
      ctx.fillStyle = i < 2 ? '#ffffff' : i < 4 ? '#f8cc28' : '#7dff8e';
      ctx.fillRect(rx - 2, ry - 2, i < 2 ? 5 : 4, i < 2 ? 5 : 4);
    }

    // Pixel wooden Celtic staff / hurley blade!
    for (let d = 6; d <= 22; d += 3) {
      const sx = px(centerX + Math.cos(sweepNow) * d);
      const sy = px(p.y + p.h / 2 + Math.sin(sweepNow) * d);
      ctx.fillStyle = d >= 18 ? '#f8cc28' : '#b87638';
      ctx.fillRect(sx - 2, sy - 2, 4, 4);
    }
  }
}



function drawMinimap(ctx: CanvasRenderingContext2D, s: RpgRenderState) {
  const mw = 64;
  const mh = 38;
  const mx = RPG_W - mw - 8;
  const my = 6;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
  ctx.fillRect(mx, my, mw, mh);
  ctx.strokeStyle = '#fcfcfc';
  ctx.lineWidth = 1;
  ctx.strokeRect(mx + 0.5, my + 0.5, mw - 1, mh - 1);

  const sx = mw / RPG_W;
  const sy = mh / RPG_H;

  // Room tint
  ctx.fillStyle = '#1b3828';
  ctx.fillRect(mx + 3, my + 3, mw - 6, mh - 6);

  // NPCs / Tablets in cyan
  ctx.fillStyle = '#5ec4e8';
  for (const item of LOCATION_INTERACTABLES[s.locationId]) {
    ctx.fillRect(mx + px(item.x * sx), my + px(item.y * sy), 2, 2);
  }

  // Objectives in gold
  ctx.fillStyle = '#f8cc28';
  if (s.locationId === 'druids_gate') {
    for (const pl of s.druidsGate.plates) {
      ctx.fillStyle = pl.pressed ? '#7dff8e' : '#f8cc28';
      ctx.fillRect(mx + px((pl.x + 12) * sx) - 1, my + px((pl.y + 12) * sy) - 1, 3, 3);
    }
    ctx.fillStyle = '#ff4d4d';
    ctx.fillRect(
      mx + px(s.druidsGate.sentinel.x * sx) - 1,
      my + px(s.druidsGate.sentinel.y * sy) - 1,
      3,
      3
    );
  } else if (s.locationId === 'hill_of_tara') {
    for (const pl of s.taraGauntlet.plates) {
      ctx.fillStyle = pl.lit ? '#7dff8e' : '#f8cc28';
      ctx.fillRect(mx + px((pl.x + pl.w / 2) * sx) - 1, my + px((pl.y + pl.h / 2) * sy) - 1, 3, 3);
    }
    ctx.fillStyle = '#ff4d4d';
    for (const sent of s.taraGauntlet.sentinels) {
      ctx.fillRect(mx + px(sent.x * sx) - 1, my + px(sent.y * sy) - 1, 3, 3);
    }
  } else if (s.locationId === 'newgrange') {
    for (const m of s.mirrors) {
      ctx.fillRect(mx + px(m.x * sx), my + px(m.y * sy), 2, 2);
    }
  } else if (s.locationId === 'dun') {
    for (const lv of s.dunFort.levers) {
      ctx.fillStyle = lv.pulled ? '#7dff8e' : '#f8cc28';
      ctx.fillRect(mx + px(lv.x * sx) - 1, my + px(lv.y * sy) - 1, 3, 3);
    }
    ctx.fillStyle = '#ff4d4d';
    for (const boar of s.dunFort.boars) {
      ctx.fillRect(mx + px(boar.x * sx), my + px(boar.y * sy), 2, 2);
    }
  } else if (s.locationId === 'uisneach') {
    for (const b of s.braziers) {
      ctx.fillStyle = b.lit ? '#7dff8e' : '#ff8a2b';
      ctx.fillRect(mx + px(b.x * sx) - 1, my + px(b.y * sy) - 1, 3, 3);
    }
  } else if (s.locationId === 'rathcroghan') {
    for (const r of s.runeSwitches) {
      ctx.fillStyle = r.lit ? '#f8cc28' : '#80e5ff';
      ctx.fillRect(mx + px(r.x * sx), my + px(r.y * sy), 3, 3);
    }
  } else if (s.locationId === 'cashel') {
    if (s.cashelBoss.crystal.active) {
      ctx.fillStyle = '#5ef2ff';
      ctx.fillRect(
        mx + px(s.cashelBoss.crystal.x * sx) - 1,
        my + px(s.cashelBoss.crystal.y * sy) - 1,
        3,
        3
      );
    }
    if (s.cashelBoss.minion.active) {
      ctx.fillStyle = '#ff9829';
      ctx.fillRect(
        mx + px(s.cashelBoss.minion.x * sx) - 1,
        my + px(s.cashelBoss.minion.y * sy) - 1,
        3,
        3
      );
    }
  } else if (s.collectibles.length > 0) {
    for (const c of s.collectibles) {
      if (c.collected) continue;
      ctx.fillStyle = '#f8cc28';
      ctx.fillRect(mx + px(c.x * sx), my + px(c.y * sy), 3, 3);
    }
  }

  // Boss red dot
  if (s.locationId === 'causeway' && !s.ben.defeated) {
    ctx.fillStyle = '#ff3b30';
    ctx.fillRect(mx + px(s.ben.x * sx) - 1, my + px(s.ben.y * sy) - 1, 4, 4);
  } else if (s.locationId === 'navan' && s.hound.state !== 'defeated') {
    ctx.fillStyle = '#ff3b30';
    ctx.fillRect(mx + px(s.hound.x * sx) - 1, my + px(s.hound.y * sy) - 1, 4, 4);
  } else if (s.locationId === 'rathcroghan' && !s.guardian.defeated) {
    ctx.fillStyle = '#ff3b30';
    ctx.fillRect(mx + px(s.guardian.x * sx) - 1, my + px(s.guardian.y * sy) - 1, 4, 4);
  } else if (s.locationId === 'cashel' && s.cashelBoss.state !== 'defeated') {
    ctx.fillStyle = '#ff3b30';
    ctx.fillRect(mx + px(s.cashelBoss.x * sx) - 1, my + px(s.cashelBoss.y * sy) - 1, 4, 4);
  }

  // Player white dot
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(
    mx + px((s.player.x + s.player.w / 2) * sx) - 1,
    my + px((s.player.y + s.player.h / 2) * sy) - 1,
    3,
    3
  );
}
