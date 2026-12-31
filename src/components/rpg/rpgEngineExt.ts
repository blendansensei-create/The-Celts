import { LOCATION_INTERACTABLES, Rect, RPG_H, RPG_W, RpgLocationId } from './rpgData';
import type {
  CollectibleItem,
  CompassBrazier,
  DruidsGatePuzzle,
  EmberGust,
  FacingDir,
  OtherworldGuardian,
  RollingRock,
  RoyalChampion,
  RpgRenderState,
  RuneSwitch,
  SokobanBlock,
  TaraGauntlet,
  ThrownSpear,
  WildBoar,
} from './rpgRenderer';
import {
  playRetroBeacon,
  playRetroBonk,
  playRetroBossHit,
  playRetroBump,
  playRetroStageClear,
  playRetroStart,
  playRetroTorc,
  playStoneGrind,
} from '../../utils/retroAudio';

function overlaps(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number
) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

export interface ExtendedRoomSeed {
  playerX: number;
  playerY: number;
  walls: Rect[];
  collectibles: CollectibleItem[];
  braziers: CompassBrazier[];
  emberGusts: EmberGust[];
  runeSwitches: RuneSwitch[];
  guardian: OtherworldGuardian;
  boars: WildBoar[];
  rollingRocks: RollingRock[];
  champion: RoyalChampion;
  spears: ThrownSpear[];
}

export const DRUIDS_GATE_TILE = 24;
export const DRUIDS_GATE_ORIGIN_Y = 6;

export function createDruidsGateSeed(): DruidsGatePuzzle {
  const tile = DRUIDS_GATE_TILE;
  const originY = DRUIDS_GATE_ORIGIN_Y;
  const cellX = (col: number) => col * tile;
  const cellY = (row: number) => originY + row * tile;

  const pillars = [
    { col: 6, row: 5, x: cellX(6), y: cellY(5) },
    { col: 13, row: 5, x: cellX(13), y: cellY(5) },
    { col: 8, row: 7, x: cellX(8), y: cellY(7) },
    { col: 11, row: 7, x: cellX(11), y: cellY(7) },
  ];

  const plates = [
    { col: 4, row: 5, x: cellX(4), y: cellY(5), pressed: false },
    { col: 9, row: 5, x: cellX(9), y: cellY(5), pressed: false },
    { col: 15, row: 5, x: cellX(15), y: cellY(5), pressed: false },
  ];

  const blockStarts: Array<[number, number]> = [
    [5, 7],
    [10, 7],
    [14, 7],
  ];

  const blocks: SokobanBlock[] = blockStarts.map(([col, row], idx) => ({
    id: idx + 1,
    col,
    row,
    startCol: col,
    startRow: row,
    x: cellX(col),
    y: cellY(row),
    targetX: cellX(col),
    targetY: cellY(row),
    sliding: false,
  }));

  return {
    tileSize: tile,
    originY,
    blocks,
    plates,
    pillars,
    resetRune: { x: cellX(6), y: cellY(8), w: tile, h: tile, cooldown: 0 },
    gateOpen: false,
    gateProgress: 0,
    pushIntentDir: null,
    pushIntentTimer: 0,
    sentinel: {
      x: 240,
      y: 114,
      vx: 54,
      minX: 78,
      maxX: 402,
      fireCooldown: 1.85,
      telegraphTimer: 0,
    },
    bolts: [],
  };
}

export function resetDruidsGateBlocks(s: RpgRenderState, hooks: ExtendedActionHooks): boolean {
  const dg = s.druidsGate;
  if (dg.gateOpen) return false;
  if (dg.resetRune.cooldown > 0) return false;

  const tile = dg.tileSize;
  const originY = dg.originY;
  for (const b of dg.blocks) {
    hooks.spawnSmoke(b.x + tile / 2, b.y + tile / 2, '#4ad8ff', 6, 48);
    b.col = b.startCol;
    b.row = b.startRow;
    b.x = b.startCol * tile;
    b.y = originY + b.startRow * tile;
    b.targetX = b.x;
    b.targetY = b.y;
    b.sliding = false;
    hooks.spawnSmoke(b.x + tile / 2, b.y + tile / 2, '#d4f8ff', 7, 52);
  }
  for (const pl of dg.plates) {
    pl.pressed = false;
  }
  dg.resetRune.cooldown = 0.9;
  playStoneGrind(hooks.muted);
  hooks.showNotice('STANDING STONES RESET TO STARTING POSITIONS!');
  return true;
}

export function tryPushDruidsGateBlock(
  s: RpgRenderState,
  block: SokobanBlock,
  dir: FacingDir,
  hooks: ExtendedActionHooks
): boolean {
  const dg = s.druidsGate;
  if (block.sliding) return false;

  const dc = dir === 'left' ? -1 : dir === 'right' ? 1 : 0;
  const dr = dir === 'up' ? -1 : dir === 'down' ? 1 : 0;
  const nextCol = block.col + dc;
  const nextRow = block.row + dr;

  // Keep stones inside the puzzle hall (cols 2..17, rows 4..8) so row 9 entrance stays unobstructed
  if (nextCol < 2 || nextCol > 17 || nextRow < 4 || nextRow > 8) {
    return false;
  }

  // Disallow pushing onto Reset Stones rune cell (6, 8)
  if (nextCol === 6 && nextRow === 8) {
    return false;
  }

  // Disallow pushing into pillars or other standing stones
  if (dg.pillars.some((pil) => pil.col === nextCol && pil.row === nextRow)) {
    return false;
  }
  if (dg.blocks.some((other) => other.id !== block.id && other.col === nextCol && other.row === nextRow)) {
    return false;
  }

  const tile = dg.tileSize;
  const targetX = nextCol * tile;
  const targetY = dg.originY + nextRow * tile;

  // Keep Archdruid & Ogham Tablet corners clear
  for (const item of LOCATION_INTERACTABLES.druids_gate) {
    if (overlaps(targetX, targetY, tile, tile, item.x - 4, item.y - 4, item.w + 8, item.h + 8)) {
      return false;
    }
  }

  block.col = nextCol;
  block.row = nextRow;
  block.targetX = targetX;
  block.targetY = targetY;
  block.sliding = true;
  dg.pushIntentTimer = 0;
  playStoneGrind(hooks.muted);
  hooks.spawnSmoke(block.x + tile / 2, block.y + tile - 2, '#c4cfc8', 6, 38);
  return true;
}

/**
 * Location 3 (Hill of Tara): Split-clue 4-province sequence & 2 patrolling Stone Sentinels.
 * Coronation order deduced from Royal Bard (1st Munster, 3rd Connacht) + Ogham Tablet (2nd Ulster, 4th Leinster):
 *   0: MUNSTER -> 1: ULSTER -> 2: CONNACHT -> 3: LEINSTER
 */
export function createTaraGauntletSeed(): TaraGauntlet {
  return {
    plates: [
      { id: 'ulster', name: 'ULSTER', order: 1, x: 64, y: 46, w: 28, h: 28, accent: '#f8cc28', lit: false },
      { id: 'leinster', name: 'LEINSTER', order: 3, x: 388, y: 46, w: 28, h: 28, accent: '#5fd46e', lit: false },
      { id: 'connacht', name: 'CONNACHT', order: 2, x: 64, y: 192, w: 28, h: 28, accent: '#6ec6ff', lit: false },
      { id: 'munster', name: 'MUNSTER', order: 0, x: 388, y: 192, w: 28, h: 28, accent: '#ff7a59', lit: false },
    ],
    nextIndex: 0,
    lastSteppedPlateId: null,
    wrongFlashTimer: 0,
    barrierShattered: false,
    sentinels: [
      {
        x: 138,
        y: 72,
        vx: 56,
        minX: 110,
        maxX: 370,
        fireCooldown: 1.6,
        telegraphTimer: 0,
      },
      {
        x: 342,
        y: 180,
        vx: -56,
        minX: 110,
        maxX: 370,
        fireCooldown: 2.4,
        telegraphTimer: 0,
      },
    ],
    bolts: [],
  };
}

export function createExtendedRoomSeed(locationId: RpgLocationId): ExtendedRoomSeed {
  let playerX = 232;
  let playerY = 216;
  let walls: Rect[] = [];
  let collectibles: CollectibleItem[] = [];
  let braziers: CompassBrazier[] = [];
  let emberGusts: EmberGust[] = [];
  let runeSwitches: RuneSwitch[] = [];
  let boars: WildBoar[] = [];
  let rollingRocks: RollingRock[] = [];
  const spears: ThrownSpear[] = [];

  const guardian: OtherworldGuardian = {
    x: 240,
    y: 94,
    hp: 3,
    maxHp: 3,
    shieldDownTimer: 0,
    flashTimer: 0,
    defeated: false,
    facing: 1,
  };

  const champion: RoyalChampion = {
    x: 240,
    y: 68,
    hp: 4,
    maxHp: 4,
    state: 'idle',
    stateTimer: 0.7,
    moveDir: 1,
    dashX: 240,
    dashStartY: 68,
    dashTargetY: 162,
    flashTimer: 0,
  };

  if (locationId === 'roundhouse') {
    playerX = 232;
    playerY = 198;
    walls = [
      { x: 0, y: 0, w: 480, h: 42 },
      { x: 0, y: 42, w: 70, h: 228 },
      { x: 410, y: 42, w: 70, h: 228 },
      { x: 70, y: 230, w: 340, h: 40 },
      { x: 220, y: 106, w: 40, h: 32 }, // Central hearth pit
    ];
    collectibles = [
      { id: 'peat1', x: 112, y: 74, label: 'PEAT', collected: false },
      { id: 'peat2', x: 366, y: 74, label: 'PEAT', collected: false },
      { id: 'peat3', x: 366, y: 146, label: 'PEAT', collected: false },
    ];
  } else if (locationId === 'druids_gate') {
    const dg = createDruidsGateSeed();
    playerX = 232;
    playerY = 220;
    walls = [
      { x: 0, y: 0, w: 480, h: 30 }, // North vault wall
      { x: 0, y: 30, w: 48, h: 240 }, // West sanctuary wall
      { x: 432, y: 30, w: 48, h: 240 }, // East sanctuary wall
      { x: 48, y: 246, w: 384, h: 24 }, // South sanctuary wall
      // Dividing stone wall at row 3 with Locked Iron Gate gap at x: 216..264
      { x: 48, y: 78, w: 168, h: 24 },
      { x: 264, y: 78, w: 168, h: 24 },
      // 4 Solid Stone Pillars
      ...dg.pillars.map((pil) => ({ x: pil.x, y: pil.y, w: dg.tileSize, h: dg.tileSize })),
    ];
    // ZERO floating collectibles in Location 2 — must solve the Sokoban push-block dungeon!
    collectibles = [];
  } else if (locationId === 'hill_of_tara') {
    playerX = 232;
    playerY = 218;
    walls = [
      { x: 0, y: 0, w: 480, h: 32 }, // North embankment
      { x: 0, y: 32, w: 46, h: 238 }, // West embankment
      { x: 434, y: 32, w: 46, h: 238 }, // East embankment
      { x: 46, y: 244, w: 388, h: 26 }, // South embankment
      { x: 230, y: 106, w: 20, h: 22 }, // Central Lia Fáil stone
    ];
    // ZERO floating collectibles in Location 3 — must solve the split-clue 4-province sequence!
    collectibles = [];
  } else if (locationId === 'uisneach') {
    playerX = 232;
    playerY = 174;
    walls = [
      { x: 0, y: 0, w: 480, h: 32 },
      { x: 0, y: 32, w: 42, h: 238 },
      { x: 438, y: 32, w: 42, h: 238 },
      { x: 42, y: 242, w: 396, h: 28 },
      { x: 222, y: 118, w: 36, h: 28 }, // Central Catstone
    ];
    braziers = [
      { id: 'N', order: 0, province: 'ULSTER', x: 240, y: 54, lit: false },
      { id: 'E', order: 1, province: 'LEINSTER', x: 396, y: 132, lit: false },
      { id: 'S', order: 2, province: 'MUNSTER', x: 240, y: 214, lit: false },
      { id: 'W', order: 3, province: 'CONNACHT', x: 84, y: 132, lit: false },
    ];
    emberGusts = [
      { x: 158, y: 84, r: 9, vx: 42, vy: 26, minX: 112, maxX: 368, minY: 66, maxY: 112 },
      { x: 322, y: 162, r: 9, vx: -44, vy: -22, minX: 116, maxX: 364, minY: 148, maxY: 194 },
      { x: 144, y: 132, r: 8, vx: 0, vy: 46, minX: 132, maxX: 170, minY: 74, maxY: 186 },
    ];
  } else if (locationId === 'rathcroghan') {
    playerX = 232;
    playerY = 216;
    walls = [
      { x: 0, y: 0, w: 480, h: 36 },
      { x: 0, y: 36, w: 52, h: 234 },
      { x: 428, y: 36, w: 52, h: 234 },
      { x: 52, y: 242, w: 376, h: 28 },
      // Cavern doorway separating entrance tablet from boss chamber
      { x: 52, y: 184, w: 148, h: 10 },
      { x: 280, y: 184, w: 148, h: 10 },
    ];
    runeSwitches = [
      { id: 1, x: 88, y: 74, w: 26, h: 26, lit: false },
      { id: 2, x: 366, y: 74, w: 26, h: 26, lit: false },
    ];
  } else if (locationId === 'grianan') {
    playerX = 232;
    playerY = 220;
    walls = [
      { x: 0, y: 0, w: 480, h: 30 },
      { x: 0, y: 30, w: 40, h: 240 },
      { x: 440, y: 30, w: 40, h: 240 },
      { x: 40, y: 248, w: 400, h: 22 },
      // Concentric inner stone ring with 4 generous doorways (N, S, W, E)
      { x: 126, y: 78, w: 88, h: 12 }, // Inner North-West
      { x: 266, y: 78, w: 88, h: 12 }, // Inner North-East
      { x: 126, y: 174, w: 88, h: 12 }, // Inner South-West
      { x: 266, y: 174, w: 88, h: 12 }, // Inner South-East
      { x: 126, y: 90, w: 12, h: 28 }, // Inner West upper
      { x: 126, y: 150, w: 12, h: 24 }, // Inner West lower
      { x: 342, y: 90, w: 12, h: 28 }, // Inner East upper
      { x: 342, y: 150, w: 12, h: 24 }, // Inner East lower
      { x: 226, y: 120, w: 28, h: 24 }, // Central Summit Altar
    ];
    collectibles = [
      { id: 'key1', x: 74, y: 54, label: 'OGHAM', collected: false },
      { id: 'key2', x: 406, y: 54, label: 'OGHAM', collected: false },
      { id: 'key3', x: 162, y: 132, label: 'OGHAM', collected: false },
    ];
    boars = [
      { id: 1, x: 112, y: 44, w: 22, h: 15, vx: 58, minX: 62, maxX: 404, stunTimer: 0 },
      { id: 2, x: 332, y: 194, w: 22, h: 15, vx: -56, minX: 64, maxX: 404, stunTimer: 0 },
    ];
  } else if (locationId === 'croagh') {
    playerX = 232;
    playerY = 216;
    walls = [
      { x: 0, y: 0, w: 480, h: 34 },
      { x: 0, y: 34, w: 42, h: 236 },
      { x: 438, y: 34, w: 42, h: 236 },
      { x: 42, y: 246, w: 396, h: 24 },
      // Switchback rocky mountain cliffs (wide 56px ramps on East then West!)
      { x: 42, y: 168, w: 338, h: 14 }, // Lower cliff wall (ramp up on right x: 380..438)
      { x: 100, y: 94, w: 338, h: 14 }, // Upper cliff wall (ramp up on left x: 42..100)
    ];
    rollingRocks = [
      { id: 1, x: 164, y: 102, vy: 56, r: 8, active: true },
      { id: 2, x: 240, y: 156, vy: 62, r: 8, active: true },
      { id: 3, x: 316, y: 204, vy: 54, r: 8, active: true },
    ];
  } else if (locationId === 'cashel') {
    playerX = 232;
    playerY = 214;
    walls = [
      { x: 0, y: 0, w: 480, h: 36 },
      { x: 0, y: 36, w: 48, h: 234 },
      { x: 432, y: 36, w: 48, h: 234 },
      { x: 48, y: 240, w: 384, h: 30 },
      // Courtyard limestone gateway columns
      { x: 48, y: 184, w: 150, h: 10 },
      { x: 282, y: 184, w: 150, h: 10 },
    ];
  }

  return {
    playerX,
    playerY,
    walls,
    collectibles,
    braziers,
    emberGusts,
    runeSwitches,
    guardian,
    boars,
    rollingRocks,
    champion,
    spears,
  };
}

export interface ExtendedActionHooks {
  muted: boolean;
  spawnSmoke: (x: number, y: number, color: string, count: number, speed?: number) => void;
  damagePlayer: () => void;
  showNotice: (msg: string) => void;
  openCroaghQuiz: () => void;
}

/** Handles location-specific A-button actions for Locations 1-3 & 8-12. Returns true if consumed before generic swing. */
export function handleExtendedPreSwingAction(
  s: RpgRenderState,
  pcx: number,
  pcy: number,
  hooks: ExtendedActionHooks
): boolean {
  // Location 1: Light central hearth once 3 peat logs are collected
  if (s.locationId === 'roundhouse' && !s.hearthLit) {
    if (Math.hypot(pcx - 240, pcy - 122) <= 44) {
      if (s.collectibles.every((c) => c.collected)) {
        s.hearthLit = true;
        playRetroStageClear(hooks.muted);
        hooks.spawnSmoke(240, 122, '#ff8a2b', 18, 86);
        s.relicDrop = { x: 240, y: 162, spawned: true, collected: false };
      } else {
        playRetroBump(hooks.muted);
        hooks.showNotice('GATHER ALL 3 PEAT LOGS FIRST!');
      }
      return true;
    }
  }

  // Location 2: Reset Stones rune activation or direct stone push via A
  if (s.locationId === 'druids_gate') {
    const dg = s.druidsGate;
    const rr = dg.resetRune;
    if (!dg.gateOpen && Math.hypot(pcx - (rr.x + rr.w / 2), pcy - (rr.y + rr.h / 2)) <= 26) {
      if (resetDruidsGateBlocks(s, hooks)) {
        return true;
      }
    }
    // Also allow pressing A while facing directly against a standing stone to push it 1 tile
    const dir = s.player.facing;
    const reachX = pcx + (dir === 'left' ? -16 : dir === 'right' ? 16 : 0);
    const reachY = pcy + (dir === 'up' ? -16 : dir === 'down' ? 16 : 0);
    for (const b of dg.blocks) {
      if (
        reachX >= b.x - 4 &&
        reachX <= b.x + dg.tileSize + 4 &&
        reachY >= b.y - 4 &&
        reachY <= b.y + dg.tileSize + 4
      ) {
        if (tryPushDruidsGateBlock(s, b, dir, hooks)) {
          return true;
        }
        playRetroBump(hooks.muted);
        return true;
      }
    }
  }

  // Location 8: Hill of Uisneach — Catstone flame pickup & 4 Compass Braziers (N -> E -> S -> W)
  if (s.locationId === 'uisneach' && !s.relicDrop.spawned) {
    if (Math.hypot(pcx - 240, pcy - 132) <= 42) {
      s.carryingFlame = true;
      playRetroBeacon(hooks.muted);
      hooks.spawnSmoke(240, 120, '#ff8a2b', 12, 64);
      const nextB = s.braziers.find((b) => b.order === s.nextBrazierIndex);
      if (nextB) {
        hooks.showNotice(`FLAME LIT! LIGHT ${nextB.id} (${nextB.province}) NEXT!`);
      }
      return true;
    }

    for (const b of s.braziers) {
      if (!b.lit && Math.hypot(pcx - b.x, pcy - b.y) <= 34) {
        if (!s.carryingFlame) {
          playRetroBump(hooks.muted);
          hooks.showNotice('PRESS A AT THE CENTRAL CATSTONE FOR FLAME!');
          return true;
        }
        if (b.order === s.nextBrazierIndex) {
          b.lit = true;
          s.nextBrazierIndex += 1;
          playRetroBeacon(hooks.muted);
          hooks.spawnSmoke(b.x, b.y - 6, '#f8cc28', 14, 72);
          if (s.nextBrazierIndex >= 4) {
            s.carryingFlame = false;
            s.relicDrop = { x: 240, y: 168, spawned: true, collected: false };
            playRetroStageClear(hooks.muted);
            hooks.spawnSmoke(240, 168, '#ff8a2b', 22, 95);
          } else {
            const nextB = s.braziers.find((item) => item.order === s.nextBrazierIndex);
            if (nextB) {
              hooks.showNotice(`GREAT! NEXT BRAZIER: ${nextB.id} (${nextB.province})!`);
            }
          }
        } else {
          s.carryingFlame = false;
          hooks.damagePlayer();
          hooks.showNotice('WRONG ORDER! LIGHT N → E → S → W!');
        }
        return true;
      }
    }
  }

  // Location 10: Place 3 Ogham Keystones on Grianán Summit Altar
  if (s.locationId === 'grianan' && !s.relicDrop.spawned) {
    if (Math.hypot(pcx - 240, pcy - 132) <= 38) {
      if (s.collectibles.every((c) => c.collected)) {
        playRetroStageClear(hooks.muted);
        hooks.spawnSmoke(240, 132, '#f8cc28', 22, 90);
        s.relicDrop = { x: 240, y: 162, spawned: true, collected: false };
      } else {
        playRetroBump(hooks.muted);
        hooks.showNotice('FIND ALL 3 OGHAM KEYSTONES FIRST!');
      }
      return true;
    }
  }

  return false;
}

/** Handles staff/hurley combat hits for Locations 9, 10, and 12 when player swings A. */
export function handleExtendedSwingCombat(
  s: RpgRenderState,
  pcx: number,
  pcy: number,
  hooks: ExtendedActionHooks
) {
  // Location 9: Strike Otherworld Guardian (blocked unless both floor runes dropped shield!)
  if (s.locationId === 'rathcroghan' && s.rathcroghanActive && !s.guardian.defeated) {
    const g = s.guardian;
    if (Math.hypot(pcx - g.x, pcy - g.y) <= 48) {
      if (g.shieldDownTimer <= 0) {
        playRetroBump(hooks.muted);
        hooks.spawnSmoke(g.x, g.y, '#80e5ff', 8, 60);
        hooks.showNotice('SHIELD BLOCKED! STEP ON BOTH FLOOR RUNES!');
      } else {
        g.hp -= 1;
        g.flashTimer = 0.65;
        g.shieldDownTimer = 0;
        s.screenShake = 0.22;
        for (const r of s.runeSwitches) r.lit = false;
        playRetroBossHit(hooks.muted);
        hooks.spawnSmoke(g.x, g.y, '#ffe066', 16, 84);
        if (g.hp <= 0) {
          g.defeated = true;
          playRetroStageClear(hooks.muted);
          hooks.spawnSmoke(g.x, g.y, '#b478ff', 24, 96);
          s.relicDrop = { x: 240, y: 118, spawned: true, collected: false };
        }
      }
    }
  }

  // Location 10: Bonk patrolling Wild Boars to stun them!
  if (s.locationId === 'grianan') {
    for (const boar of s.boars) {
      const bcx = boar.x + boar.w / 2;
      const bcy = boar.y + boar.h / 2;
      if (Math.hypot(pcx - bcx, pcy - bcy) <= 44) {
        boar.stunTimer = 4.0;
        playRetroBonk(hooks.muted);
        hooks.spawnSmoke(bcx, bcy - 4, '#ffe066', 9, 55);
      }
    }
  }

  // Location 12: Bat glowing thrown spears back at the Royal Celtic Champion!
  if (s.locationId === 'cashel' && s.cashelActive && s.champion.state !== 'bow') {
    for (const sp of s.spears) {
      if (!sp.active || sp.reflected) continue;
      if (Math.hypot(pcx - sp.x, pcy - sp.y) <= 52) {
        sp.reflected = true;
        const dx = s.champion.x - sp.x;
        const dy = s.champion.y - sp.y;
        const len = Math.max(1, Math.hypot(dx, dy));
        sp.vx = (dx / len) * 285;
        sp.vy = (dy / len) * 285;
        playRetroTorc(hooks.muted);
        hooks.spawnSmoke(sp.x, sp.y, '#7dff8e', 10, 72);
        break;
      }
    }
  }
}

/** Per-frame update loop for Locations 1-3 & 8-12 */
export function stepExtendedLocation(
  s: RpgRenderState,
  dt: number,
  pcx: number,
  pcy: number,
  hooks: ExtendedActionHooks,
  extraTimers: { cashelCycleCount: number; spearId: number }
) {
  const p = s.player;

  // Auto-pickup collectibles for Locations 1 and 10 (NEVER Locations 2 or 3!)
  if (s.locationId === 'roundhouse' || s.locationId === 'grianan') {
    for (const c of s.collectibles) {
      if (!c.collected && Math.hypot(pcx - c.x, pcy - c.y) <= 22) {
        c.collected = true;
        playRetroTorc(hooks.muted);
        hooks.spawnSmoke(c.x, c.y, '#f8cc28', 10, 56);
      }
    }
  }

  // Location 2 — The Druid's Gate: Sokoban Push-Blocks, Locked Iron Gate & Stone Sentinel
  if (s.locationId === 'druids_gate') {
    const dg = s.druidsGate;
    const tile = dg.tileSize;
    if (dg.resetRune.cooldown > 0) {
      dg.resetRune.cooldown = Math.max(0, dg.resetRune.cooldown - dt);
    }

    // Smoothly slide pushed standing stones to their target grid tile
    const slideSpeed = 112;
    let anySliding = false;
    for (const b of dg.blocks) {
      if (!b.sliding) continue;
      anySliding = true;
      const dx = b.targetX - b.x;
      const dy = b.targetY - b.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= slideSpeed * dt) {
        b.x = b.targetX;
        b.y = b.targetY;
        b.sliding = false;
        const onPlate = dg.plates.some((pl) => pl.col === b.col && pl.row === b.row);
        if (onPlate) {
          playRetroBeacon(hooks.muted);
          hooks.spawnSmoke(b.x + tile / 2, b.y + tile / 2, '#7dff8e', 12, 62);
        }
      } else {
        b.x += (dx / dist) * slideSpeed * dt;
        b.y += (dy / dist) * slideSpeed * dt;
      }
    }

    // Update pressure plate states
    let pressedCount = 0;
    for (const pl of dg.plates) {
      const covered = dg.blocks.some((b) => !b.sliding && b.col === pl.col && b.row === pl.row);
      pl.pressed = covered;
      if (covered) pressedCount += 1;
    }

    // Unlock the Locked Iron Gate ONLY when all 3 standing stones sit on all 3 pressure plates!
    if (!dg.gateOpen && !anySliding && pressedCount === dg.plates.length) {
      dg.gateOpen = true;
      dg.bolts = [];
      s.screenShake = 0.28;
      playStoneGrind(hooks.muted);
      playRetroStageClear(hooks.muted);
      hooks.spawnSmoke(240, 90, '#c8d6e5', 18, 72);
      hooks.spawnSmoke(240, 54, '#7dff8e', 20, 88);
      s.relicDrop = { x: 240, y: 54, spawned: true, collected: false };
      hooks.showNotice('THE IRON GATE SLIDES OPEN! CLAIM THE RELIC!');
    }

    if (dg.gateOpen && dg.gateProgress < 1) {
      dg.gateProgress = Math.min(1, dg.gateProgress + dt * 1.45);
    }

    // Patrolling Stone Sentinel (stops firing once gate opens so player can safely claim Relic)
    const sent = dg.sentinel;
    if (!dg.gateOpen) {
      if (sent.telegraphTimer > 0) {
        sent.telegraphTimer -= dt;
        if (sent.telegraphTimer <= 0) {
          // Fire slow directional energy bolt along the cardinal axis toward the player
          const dx = pcx - sent.x;
          const dy = pcy - sent.y;
          let bvx = 0;
          let bvy = 108;
          if (Math.abs(dx) > Math.abs(dy) && pcy < 136) {
            bvx = dx >= 0 ? 108 : -108;
            bvy = 0;
          } else {
            bvx = 0;
            bvy = dy >= 0 ? 108 : -108;
          }
          dg.bolts.push({
            x: sent.x,
            y: sent.y + (bvy > 0 ? 10 : 0),
            vx: bvx,
            vy: bvy,
            active: true,
          });
          playRetroBump(hooks.muted);
        }
      } else {
        const nextX = sent.x + sent.vx * dt;
        const blockedByStone = dg.blocks.some((b) =>
          overlaps(nextX - 10, sent.y - 10, 20, 20, b.x, b.y, tile, tile)
        );
        if (blockedByStone) {
          sent.vx = -sent.vx;
        } else {
          sent.x = nextX;
          if (sent.x < sent.minX) {
            sent.x = sent.minX;
            sent.vx = Math.abs(sent.vx);
          } else if (sent.x > sent.maxX) {
            sent.x = sent.maxX;
            sent.vx = -Math.abs(sent.vx);
          }
        }

        sent.fireCooldown -= dt;
        if (sent.fireCooldown <= 0) {
          sent.fireCooldown = 2.35;
          sent.telegraphTimer = 0.65;
        }
      }

      // Direct contact with Stone Sentinel hurts player
      if (Math.hypot(pcx - sent.x, pcy - sent.y) <= 17) {
        hooks.damagePlayer();
      }
    }

    // Update Sentinel directional energy bolts (blocked by walls, pillars, and carved standing stones)
    for (let i = dg.bolts.length - 1; i >= 0; i--) {
      const bolt = dg.bolts[i];
      if (!bolt.active) {
        dg.bolts.splice(i, 1);
        continue;
      }
      bolt.x += bolt.vx * dt;
      bolt.y += bolt.vy * dt;

      let hitSolid = bolt.x < 52 || bolt.x > 428 || bolt.y < 104 || bolt.y > 242;
      if (!hitSolid) {
        for (const pil of dg.pillars) {
          if (overlaps(bolt.x - 4, bolt.y - 4, 8, 8, pil.x, pil.y, tile, tile)) {
            hitSolid = true;
            break;
          }
        }
      }
      if (!hitSolid) {
        for (const b of dg.blocks) {
          if (overlaps(bolt.x - 4, bolt.y - 4, 8, 8, b.x, b.y, tile, tile)) {
            hitSolid = true;
            break;
          }
        }
      }
      if (hitSolid) {
        bolt.active = false;
        hooks.spawnSmoke(bolt.x, bolt.y, '#ff85b3', 5, 42);
        continue;
      }

      if (Math.hypot(pcx - bolt.x, pcy - bolt.y) <= 12) {
        bolt.active = false;
        hooks.spawnSmoke(bolt.x, bolt.y, '#ff4d94', 8, 56);
        hooks.damagePlayer();
      }
    }
  }

  // Location 3 — The Hill of Tara: Split-Clue 4-Province Rune Sequence & 2 Patrolling Sentinels
  if (s.locationId === 'hill_of_tara') {
    const tg = s.taraGauntlet;
    if (tg.wrongFlashTimer > 0) {
      tg.wrongFlashTimer = Math.max(0, tg.wrongFlashTimer - dt);
    }

    if (!tg.barrierShattered) {
      // Check stepping onto any of the 4 corner Provincial Rune Plates
      let currentOverlapId: string | null = null;
      for (const pl of tg.plates) {
        if (overlaps(p.x + 1, p.y + 1, p.w - 2, p.h - 2, pl.x, pl.y, pl.w, pl.h)) {
          currentOverlapId = pl.id;
          if (!pl.lit && tg.lastSteppedPlateId !== pl.id) {
            if (pl.order === tg.nextIndex) {
              pl.lit = true;
              tg.nextIndex += 1;
              playRetroBeacon(hooks.muted);
              hooks.spawnSmoke(pl.x + pl.w / 2, pl.y + pl.h / 2, '#7dff8e', 12, 62);
              if (tg.nextIndex >= tg.plates.length) {
                tg.barrierShattered = true;
                tg.bolts = [];
                s.screenShake = 0.28;
                playRetroStageClear(hooks.muted);
                hooks.spawnSmoke(240, 126, '#7cf0ff', 22, 92);
                hooks.spawnSmoke(240, 126, '#f8cc28', 20, 86);
                s.relicDrop = { x: 240, y: 144, spawned: true, collected: false };
                hooks.showNotice('BARRIER SHATTERED! CLAIM THE GOLDEN TORC AT THE LIA FÁIL!');
              } else {
                hooks.showNotice(`RUNE ${tg.nextIndex}/4 LIT: ${pl.name}!`);
              }
            } else {
              // Wrong plate -> flash red, reset all 4 plates, and cost 1 heart!
              tg.wrongFlashTimer = 0.65;
              tg.nextIndex = 0;
              for (const item of tg.plates) item.lit = false;
              hooks.spawnSmoke(pl.x + pl.w / 2, pl.y + pl.h / 2, '#ff4d4d', 14, 72);
              hooks.damagePlayer();
              hooks.showNotice('WRONG ORDER! PLATES RESET — READ BOTH THE BARD & TABLET!');
            }
          }
          break;
        }
      }
      tg.lastSteppedPlateId = currentOverlapId;

      // Step the 2 patrolling Stone Sentinels
      for (const sent of tg.sentinels) {
        if (sent.telegraphTimer > 0) {
          sent.telegraphTimer -= dt;
          if (sent.telegraphTimer <= 0) {
            // Fire slow, clearly visible directional energy bolt toward player along cardinal axis
            const dx = pcx - sent.x;
            const dy = pcy - sent.y;
            let bvx = 0;
            let bvy = 0;
            if (Math.abs(dx) > Math.abs(dy)) {
              bvx = dx >= 0 ? 104 : -104;
            } else {
              bvy = dy >= 0 ? 104 : -104;
            }
            tg.bolts.push({
              x: sent.x + (bvx !== 0 ? Math.sign(bvx) * 10 : 0),
              y: sent.y + (bvy !== 0 ? Math.sign(bvy) * 10 : 0),
              vx: bvx,
              vy: bvy,
              active: true,
            });
            playRetroBump(hooks.muted);
          }
        } else {
          sent.x += sent.vx * dt;
          if (sent.x < sent.minX) {
            sent.x = sent.minX;
            sent.vx = Math.abs(sent.vx);
          } else if (sent.x > sent.maxX) {
            sent.x = sent.maxX;
            sent.vx = -Math.abs(sent.vx);
          }
          sent.fireCooldown -= dt;
          if (sent.fireCooldown <= 0) {
            sent.fireCooldown = 2.35;
            sent.telegraphTimer = 0.65;
          }
        }

        if (Math.hypot(pcx - sent.x, pcy - sent.y) <= 17) {
          hooks.damagePlayer();
        }
      }
    }

    // Update Tara Sentinel energy bolts (blocked by outer walls & central magical barrier)
    for (let i = tg.bolts.length - 1; i >= 0; i--) {
      const bolt = tg.bolts[i];
      if (!bolt.active) {
        tg.bolts.splice(i, 1);
        continue;
      }
      bolt.x += bolt.vx * dt;
      bolt.y += bolt.vy * dt;

      const hitEdge = bolt.x < 48 || bolt.x > 432 || bolt.y < 34 || bolt.y > 242;
      const hitCenter =
        !tg.barrierShattered && overlaps(bolt.x - 4, bolt.y - 4, 8, 8, 204, 92, 72, 68);
      if (hitEdge || hitCenter) {
        bolt.active = false;
        hooks.spawnSmoke(bolt.x, bolt.y, '#ff85b3', 5, 42);
        continue;
      }

      if (Math.hypot(pcx - bolt.x, pcy - bolt.y) <= 12) {
        bolt.active = false;
        hooks.spawnSmoke(bolt.x, bolt.y, '#ff4d94', 8, 56);
        hooks.damagePlayer();
      }
    }
  }

  // Location 8 — Hill of Uisneach: Drifting ember gusts
  if (s.locationId === 'uisneach' && !s.relicDrop.spawned) {
    for (const eg of s.emberGusts) {
      eg.x += eg.vx * dt;
      eg.y += eg.vy * dt;
      if (eg.x < eg.minX || eg.x > eg.maxX) {
        eg.vx = -eg.vx;
        eg.x = Math.max(eg.minX, Math.min(eg.maxX, eg.x));
      }
      if (eg.y < eg.minY || eg.y > eg.maxY) {
        eg.vy = -eg.vy;
        eg.y = Math.max(eg.minY, Math.min(eg.maxY, eg.y));
      }
      if (Math.hypot(pcx - eg.x, pcy - eg.y) <= eg.r + 9) {
        s.carryingFlame = false;
        hooks.damagePlayer();
      }
    }
  }

  // Location 9 — Rathcroghan: Floor rune switches & Otherworld Guardian boss
  if (s.locationId === 'rathcroghan') {
    const g = s.guardian;
    if (g.flashTimer > 0) g.flashTimer = Math.max(0, g.flashTimer - dt);

    if (!s.rathcroghanActive && !g.defeated && p.y < 172) {
      s.rathcroghanActive = true;
      playRetroStart(hooks.muted);
    }

    if (s.rathcroghanActive && !g.defeated) {
      // Check stepping on the 2 floor rune switches
      if (g.shieldDownTimer <= 0) {
        for (const r of s.runeSwitches) {
          if (!r.lit && overlaps(p.x, p.y, p.w, p.h, r.x, r.y, r.w, r.h)) {
            r.lit = true;
            playRetroBeacon(hooks.muted);
            hooks.spawnSmoke(r.x + r.w / 2, r.y + r.h / 2, '#f8cc28', 10, 58);
          }
        }
        if (s.runeSwitches.every((r) => r.lit)) {
          g.shieldDownTimer = 5.5;
          playRetroTorc(hooks.muted);
          hooks.spawnSmoke(g.x, g.y, '#80e5ff', 16, 80);
          hooks.showNotice('SHIELD DROPPED! STRIKE GUARDIAN WITH A!');
        }
      } else {
        g.shieldDownTimer = Math.max(0, g.shieldDownTimer - dt);
        if (g.shieldDownTimer <= 0) {
          for (const r of s.runeSwitches) r.lit = false;
        }
      }

      // Patrol steadily toward player
      const dx = pcx - g.x;
      const dy = pcy - g.y;
      const len = Math.max(1, Math.hypot(dx, dy));
      const speed = g.shieldDownTimer > 0 ? 26 : 38;
      g.facing = dx >= 0 ? 1 : -1;
      g.x = Math.max(76, Math.min(404, g.x + (dx / len) * speed * dt));
      g.y = Math.max(58, Math.min(162, g.y + (dy / len) * speed * dt));

      if (Math.hypot(pcx - g.x, pcy - g.y) <= 21) {
        hooks.damagePlayer();
      }
    }
  }

  // Location 10 — Grianán of Aileach: 2 patrolling wild boars
  if (s.locationId === 'grianan') {
    for (const boar of s.boars) {
      if (boar.stunTimer > 0) {
        boar.stunTimer = Math.max(0, boar.stunTimer - dt);
        continue;
      }
      boar.x += boar.vx * dt;
      if (boar.x < boar.minX) {
        boar.x = boar.minX;
        boar.vx = Math.abs(boar.vx);
      } else if (boar.x + boar.w > boar.maxX) {
        boar.x = boar.maxX - boar.w;
        boar.vx = -Math.abs(boar.vx);
      }
      if (overlaps(p.x + 2, p.y + 2, p.w - 4, p.h - 4, boar.x, boar.y, boar.w, boar.h)) {
        hooks.damagePlayer();
      }
    }
  }

  // Location 11 — Croagh Patrick: Slow-rolling boulders down the mountain chutes
  if (s.locationId === 'croagh') {
    for (const rock of s.rollingRocks) {
      rock.y += rock.vy * dt;
      if (rock.y > RPG_H - 18) {
        rock.y = 96;
      }
      if (Math.hypot(pcx - rock.x, pcy - rock.y) <= rock.r + 8) {
        hooks.damagePlayer();
      }
    }
  }

  // Location 12 — Rock of Cashel: Final Boss Trial (Royal Celtic Champion, 4 HP)
  if (s.locationId === 'cashel') {
    const ch = s.champion;
    if (ch.flashTimer > 0) ch.flashTimer = Math.max(0, ch.flashTimer - dt);

    if (!s.cashelActive && ch.state !== 'bow' && p.y < 172) {
      s.cashelActive = true;
      ch.state = 'move';
      ch.stateTimer = 1.05;
      playRetroStart(hooks.muted);
    }

    if (s.cashelActive && ch.state !== 'bow') {
      ch.stateTimer -= dt;
      if (ch.state === 'move') {
        ch.x += ch.moveDir * 68 * dt;
        if (ch.x < 92) {
          ch.x = 92;
          ch.moveDir = 1;
        } else if (ch.x > 388) {
          ch.x = 388;
          ch.moveDir = -1;
        }
        // Smoothly return to northern crest if below
        if (ch.y > 68) {
          ch.y = Math.max(68, ch.y - 90 * dt);
        }

        if (ch.stateTimer <= 0) {
          extraTimers.cashelCycleCount += 1;
          if (extraTimers.cashelCycleCount % 2 === 1) {
            // Throw glowing golden sparring spear toward player!
            ch.state = 'throw';
            ch.stateTimer = 0.55;
            const dx = pcx - ch.x;
            const dy = pcy - ch.y;
            const len = Math.max(1, Math.hypot(dx, dy));
            s.spears.push({
              id: extraTimers.spearId++,
              x: ch.x,
              y: ch.y + 12,
              vx: (dx / len) * 142,
              vy: (dy / len) * 142,
              reflected: false,
              active: true,
            });
            playRetroBump(hooks.muted);
          } else {
            // Telegraphed vertical dash down the courtyard!
            ch.state = 'dash_telegraph';
            ch.stateTimer = 0.72;
            ch.dashX = Math.max(90, Math.min(390, pcx));
            ch.x = ch.dashX;
            ch.dashStartY = ch.y;
            ch.dashTargetY = 162;
            playRetroBump(hooks.muted);
          }
        }
      } else if (ch.state === 'throw') {
        if (ch.stateTimer <= 0) {
          ch.state = 'move';
          ch.stateTimer = 1.15;
        }
      } else if (ch.state === 'dash_telegraph') {
        if (ch.stateTimer <= 0) {
          ch.state = 'dash';
          ch.stateTimer = 0.85;
        }
      } else if (ch.state === 'dash') {
        ch.y += 225 * dt;
        if (Math.hypot(pcx - ch.x, pcy - ch.y) <= 21) {
          hooks.damagePlayer();
        }
        if (ch.y >= ch.dashTargetY || ch.stateTimer <= 0) {
          ch.state = 'move';
          ch.stateTimer = 1.1;
          hooks.spawnSmoke(ch.x, ch.y + 10, '#e0e7ed', 7, 50);
        }
      }
    }

    // Update thrown sparring spears
    for (let i = s.spears.length - 1; i >= 0; i--) {
      const sp = s.spears[i];
      if (!sp.active) {
        s.spears.splice(i, 1);
        continue;
      }
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;

      if (sp.reflected) {
        if (Math.hypot(sp.x - ch.x, sp.y - ch.y) <= 26 && ch.state !== 'bow') {
          sp.active = false;
          ch.hp -= 1;
          ch.flashTimer = 0.65;
          s.screenShake = 0.22;
          playRetroBossHit(hooks.muted);
          hooks.spawnSmoke(ch.x, ch.y, '#ffe066', 16, 84);
          if (ch.hp <= 0) {
            ch.state = 'bow';
            s.spears = [];
            playRetroStageClear(hooks.muted);
            hooks.spawnSmoke(ch.x, ch.y, '#90e0ef', 24, 96);
            s.relicDrop = { x: 240, y: 126, spawned: true, collected: false };
          }
        }
      } else {
        if (Math.hypot(sp.x - pcx, sp.y - pcy) <= 15) {
          sp.active = false;
          hooks.damagePlayer();
        }
      }

      if (sp.x < 10 || sp.x > RPG_W - 10 || sp.y < 10 || sp.y > RPG_H - 10) {
        sp.active = false;
      }
    }
  }
}

/** Computes contextual prompt for Locations 1-3 & 8-12 */
export function getExtendedPrompt(
  s: RpgRenderState,
  pcx: number,
  pcy: number
): { prompt: { x: number; y: number; text: string } | null; label: string } {
  if (s.locationId === 'roundhouse' && !s.hearthLit && Math.hypot(pcx - 240, pcy - 122) <= 44) {
    return { prompt: { x: 240, y: 102, text: 'A: LIGHT HEARTH' }, label: 'LIGHT' };
  }
  if (s.locationId === 'druids_gate') {
    const dg = s.druidsGate;
    const rr = dg.resetRune;
    if (!dg.gateOpen && Math.hypot(pcx - (rr.x + rr.w / 2), pcy - (rr.y + rr.h / 2)) <= 26) {
      return {
        prompt: { x: rr.x + rr.w / 2, y: rr.y - 4, text: 'A: RESET STONES' },
        label: 'RESET',
      };
    }
    return { prompt: null, label: 'PUSH' };
  }
  if (s.locationId === 'hill_of_tara') {
    return { prompt: null, label: 'ACTION' };
  }
  if (s.locationId === 'uisneach' && !s.relicDrop.spawned) {
    if (Math.hypot(pcx - 240, pcy - 132) <= 42) {
      return { prompt: { x: 240, y: 108, text: 'A: TAKE FLAME' }, label: 'FLAME' };
    }
    for (const b of s.braziers) {
      if (!b.lit && Math.hypot(pcx - b.x, pcy - b.y) <= 34) {
        return { prompt: { x: b.x, y: b.y - 12, text: `A: LIGHT ${b.id}` }, label: 'LIGHT' };
      }
    }
  }
  if (s.locationId === 'rathcroghan' && s.rathcroghanActive && !s.guardian.defeated) {
    if (s.guardian.shieldDownTimer > 0 && Math.hypot(pcx - s.guardian.x, pcy - s.guardian.y) <= 52) {
      return { prompt: { x: s.guardian.x, y: s.guardian.y - 20, text: 'A: STRIKE!' }, label: 'STRIKE!' };
    }
    return { prompt: null, label: 'SWING' };
  }
  if (s.locationId === 'grianan' && !s.relicDrop.spawned) {
    if (Math.hypot(pcx - 240, pcy - 132) <= 38) {
      return { prompt: { x: 240, y: 112, text: 'A: SUMMIT ALTAR' }, label: 'PLACE' };
    }
    return { prompt: null, label: 'BONK' };
  }
  if (s.locationId === 'cashel' && s.cashelActive && s.champion.state !== 'bow') {
    for (const sp of s.spears) {
      if (sp.active && !sp.reflected && Math.hypot(pcx - sp.x, pcy - sp.y) <= 56) {
        return { prompt: { x: sp.x, y: sp.y - 12, text: 'A: BAT SPEAR!' }, label: 'BAT!' };
      }
    }
    return { prompt: null, label: 'SWING' };
  }
  return { prompt: null, label: 'ACTION' };
}
