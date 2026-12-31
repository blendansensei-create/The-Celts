import { Rect, RPG_H, RPG_W, RpgLocationId } from './rpgData';
import type {
  CollectibleItem,
  CompassBrazier,
  EmberGust,
  OtherworldGuardian,
  RollingRock,
  RoyalChampion,
  RpgRenderState,
  RuneSwitch,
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
    playerX = 232;
    playerY = 212;
    walls = [
      { x: 0, y: 0, w: 480, h: 36 },
      { x: 0, y: 36, w: 50, h: 234 },
      { x: 430, y: 36, w: 50, h: 234 },
      { x: 50, y: 236, w: 380, h: 34 },
    ];
    collectibles = [
      { id: 'ogham1', x: 118, y: 98, label: 'BIRCH', collected: false },
      { id: 'ogham2', x: 240, y: 72, label: 'OAK', collected: false },
      { id: 'ogham3', x: 362, y: 98, label: 'HAZEL', collected: false },
    ];
  } else if (locationId === 'hill_of_tara') {
    playerX = 232;
    playerY = 212;
    walls = [
      { x: 0, y: 0, w: 480, h: 38 },
      { x: 0, y: 38, w: 52, h: 232 },
      { x: 428, y: 38, w: 52, h: 232 },
      { x: 52, y: 234, w: 376, h: 36 },
      { x: 229, y: 50, w: 22, h: 32 }, // Lia Fáil stone
    ];
    collectibles = [
      { id: 'tara1', x: 108, y: 96, label: 'HARP', collected: false },
      { id: 'tara2', x: 372, y: 96, label: 'CUP', collected: false },
      { id: 'tara3', x: 240, y: 148, label: 'CLASP', collected: false },
    ];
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

  // Location 2: Awaken each Ogham standing stone with A
  if (s.locationId === 'druids_gate') {
    for (const c of s.collectibles) {
      if (!c.collected && Math.hypot(pcx - c.x, pcy - c.y) <= 36) {
        c.collected = true;
        playRetroBeacon(hooks.muted);
        hooks.spawnSmoke(c.x, c.y, '#7dff8e', 12, 62);
        if (s.collectibles.every((it) => it.collected) && !s.relicDrop.spawned) {
          playRetroStageClear(hooks.muted);
          s.relicDrop = { x: 240, y: 146, spawned: true, collected: false };
          hooks.spawnSmoke(240, 146, '#7dff8e', 18, 84);
        }
        return true;
      }
    }
  }

  // Location 3: Offer 3 royal gifts at the Lia Fáil
  if (s.locationId === 'hill_of_tara' && !s.hearthLit) {
    if (Math.hypot(pcx - 240, pcy - 68) <= 44) {
      if (s.collectibles.every((c) => c.collected)) {
        s.hearthLit = true;
        playRetroStageClear(hooks.muted);
        hooks.spawnSmoke(240, 68, '#f8cc28', 20, 90);
        s.relicDrop = { x: 240, y: 112, spawned: true, collected: false };
      } else {
        playRetroBump(hooks.muted);
        hooks.showNotice('COLLECT ALL 3 ROYAL TREASURES FIRST!');
      }
      return true;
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

  // Auto-pickup collectibles for Locations 1, 3, and 10
  if (s.locationId === 'roundhouse' || s.locationId === 'hill_of_tara' || s.locationId === 'grianan') {
    for (const c of s.collectibles) {
      if (!c.collected && Math.hypot(pcx - c.x, pcy - c.y) <= 22) {
        c.collected = true;
        playRetroTorc(hooks.muted);
        hooks.spawnSmoke(c.x, c.y, '#f8cc28', 10, 56);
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
    for (const c of s.collectibles) {
      if (!c.collected && Math.hypot(pcx - c.x, pcy - c.y) <= 36) {
        return { prompt: { x: c.x, y: c.y - 14, text: `A: ${c.label}` }, label: 'READ' };
      }
    }
  }
  if (s.locationId === 'hill_of_tara' && !s.hearthLit && Math.hypot(pcx - 240, pcy - 68) <= 44) {
    return { prompt: { x: 240, y: 48, text: 'A: LIA FÁIL' }, label: 'OFFER' };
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
