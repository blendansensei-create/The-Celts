import { Rect, RPG_H, RPG_W, RpgInteractable } from './rpgData';
import type { RpgRenderState } from './rpgRenderer';

export interface CollectibleItem {
  id: string;
  x: number;
  y: number;
  label: string;
  collected: boolean;
}

export interface CompassBrazier {
  id: 'N' | 'E' | 'S' | 'W';
  order: number;
  province: string;
  x: number;
  y: number;
  lit: boolean;
}

export interface EmberGust {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
}

export interface RuneSwitch {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  lit: boolean;
}

export interface OtherworldGuardian {
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  shieldDownTimer: number;
  flashTimer: number;
  defeated: boolean;
  facing: 1 | -1;
}

export interface WildBoar {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  minX: number;
  maxX: number;
  stunTimer: number;
}

export interface RollingRock {
  id: number;
  x: number;
  y: number;
  vy: number;
  r: number;
  active: boolean;
}

export interface ThrownSpear {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  reflected: boolean;
  active: boolean;
}

export interface RoyalChampion {
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  state: 'idle' | 'move' | 'throw' | 'dash_telegraph' | 'dash' | 'bow';
  stateTimer: number;
  moveDir: 1 | -1;
  dashX: number;
  dashStartY: number;
  dashTargetY: number;
  flashTimer: number;
}

const px = (n: number) => Math.round(n);

export function drawExtendedRpgRoom(ctx: CanvasRenderingContext2D, s: RpgRenderState) {
  switch (s.locationId) {
    case 'roundhouse':
      drawRoundhouseRoom(ctx, s);
      break;
    case 'druids_gate':
      drawDruidsGateRoom(ctx, s);
      break;
    case 'hill_of_tara':
      drawTaraRoom(ctx, s);
      break;
    case 'uisneach':
      drawUisneachRoom(ctx, s);
      break;
    case 'rathcroghan':
      drawRathcroghanRoom(ctx, s);
      break;
    case 'grianan':
      drawGriananRoom(ctx, s);
      break;
    case 'croagh':
      drawCroaghRoom(ctx, s);
      break;
    case 'cashel':
      drawCashelRoom(ctx, s);
      break;
    default:
      break;
  }
}

/* ========================================================================= */
/* LOCATION 1 — THE ROUNDHOUSE                                               */
/* ========================================================================= */
function drawRoundhouseRoom(ctx: CanvasRenderingContext2D, s: RpgRenderState) {
  ctx.fillStyle = '#24170c';
  ctx.fillRect(0, 0, RPG_W, RPG_H);

  // Outer thatched roof rim & wattle-and-daub wall
  ctx.fillStyle = '#c4963c';
  ctx.fillRect(52, 24, 376, 224);
  ctx.fillStyle = '#754e27';
  ctx.fillRect(62, 34, 356, 204);
  // Warm packed-earth floor
  ctx.fillStyle = '#5c3c22';
  ctx.fillRect(70, 42, 340, 188);

  // Woven rush floor mats
  ctx.fillStyle = '#734f2c';
  for (let y = 52; y < 216; y += 22) {
    for (let x = 82; x < 390; x += 32) {
      ctx.fillRect(x, y, 22, 12);
    }
  }

  // Timber roof posts around the ring
  const posts = [
    [82, 52],
    [388, 52],
    [82, 208],
    [388, 208],
  ];
  for (const [tx, ty] of posts) {
    ctx.fillStyle = '#29170a';
    ctx.fillRect(tx, ty, 12, 12);
    ctx.fillStyle = '#9c6330';
    ctx.fillRect(tx + 2, ty + 2, 8, 8);
  }

  // Central Stone Hearth Pit
  const hx = 240;
  const hy = 122;
  ctx.fillStyle = '#22201e';
  ctx.fillRect(hx - 24, hy - 20, 48, 40);
  ctx.fillStyle = '#857e75';
  ctx.fillRect(hx - 20, hy - 16, 40, 32);
  ctx.fillStyle = '#291c14';
  ctx.fillRect(hx - 14, hy - 10, 28, 20);

  if (s.hearthLit) {
    const f = Math.floor(s.time * 10) % 2;
    ctx.fillStyle = 'rgba(255, 160, 40, 0.36)';
    ctx.fillRect(hx - 26, hy - 22, 52, 44);
    ctx.fillStyle = '#e8481c';
    ctx.fillRect(hx - 9, hy - 8 - f, 18, 15 + f);
    ctx.fillStyle = '#f8cc28';
    ctx.fillRect(hx - 5, hy - 5 - f, 10, 10);
    ctx.fillStyle = '#fff9cc';
    ctx.fillRect(hx - 2, hy - 2, 4, 5);
  } else {
    ctx.fillStyle = '#5c341d';
    ctx.fillRect(hx - 8, hy - 3, 16, 6);
    ctx.fillStyle = '#ff7b29';
    ctx.fillRect(hx - 2, hy - 1, 4, 2);
  }

  // Collectible Peat Firewood Bundles
  for (const c of s.collectibles) {
    if (c.collected) continue;
    const bob = Math.sin(s.time * 5 + c.x) * 1.5;
    const cx = px(c.x);
    const cy = px(c.y + bob);
    ctx.fillStyle = '#1f1208';
    ctx.fillRect(cx - 10, cy - 7, 20, 14);
    ctx.fillStyle = '#8c4c20';
    ctx.fillRect(cx - 8, cy - 5, 16, 10);
    ctx.fillStyle = '#f8cc28';
    ctx.fillRect(cx - 1, cy - 5, 3, 10);
    ctx.fillStyle = '#d48d4e';
    ctx.fillRect(cx - 6, cy - 3, 4, 3);
    ctx.fillRect(cx + 3, cy + 1, 4, 3);
  }

  drawCounterBadge(ctx, `PEAT ${s.collectibles.filter((c) => c.collected).length}/3`);
}

/* ========================================================================= */
/* LOCATION 2 — THE DRUID'S GATE                                             */
/* ========================================================================= */
function drawDruidsGateRoom(ctx: CanvasRenderingContext2D, s: RpgRenderState) {
  // Deep forest canopy border
  ctx.fillStyle = '#12331b';
  ctx.fillRect(0, 0, RPG_W, RPG_H);
  // Lush mossy oak clearing
  ctx.fillStyle = '#2d7539';
  ctx.fillRect(42, 30, 396, 214);
  ctx.fillStyle = '#3b8c44';
  ctx.fillRect(54, 40, 372, 194);

  // Pixel wildflowers & sacred oak leaves
  for (let i = 0; i < 18; i++) {
    const fx = 64 + ((i * 73) % 348);
    const fy = 48 + ((i * 59) % 176);
    ctx.fillStyle = i % 2 === 0 ? '#a8ff9e' : '#ffe87c';
    ctx.fillRect(fx, fy, 3, 3);
  }

  // Oak tree trunks framing the top & sides
  for (let x = 24; x < RPG_W - 24; x += 48) {
    ctx.fillStyle = '#1d4d25';
    ctx.fillRect(x, 6, 36, 26);
    ctx.fillStyle = '#2d7539';
    ctx.fillRect(x + 4, 10, 28, 16);
  }

  // 3 Tall Ogham Standing Stones
  for (const c of s.collectibles) {
    const sx = px(c.x);
    const sy = px(c.y);
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.fillRect(sx - 12, sy + 12, 24, 6);
    if (c.collected) {
      ctx.fillStyle = 'rgba(95, 212, 110, 0.32)';
      ctx.fillRect(sx - 18, sy - 22, 36, 40);
    }
    ctx.fillStyle = '#1c2420';
    ctx.fillRect(sx - 10, sy - 16, 20, 30);
    ctx.fillStyle = '#7e8c84';
    ctx.fillRect(sx - 8, sy - 14, 16, 26);
    // Carved Ogham stem line & notches
    ctx.fillStyle = c.collected ? '#7dff8e' : '#d9c068';
    ctx.fillRect(sx - 1, sy - 11, 2, 20);
    ctx.fillRect(sx - 5, sy - 8, 4, 2);
    ctx.fillRect(sx + 1, sy - 3, 4, 2);
    ctx.fillRect(sx - 5, sy + 2, 4, 2);
    ctx.fillRect(sx + 1, sy + 6, 4, 2);
    // Label underneath
    ctx.fillStyle = '#000000';
    ctx.fillRect(sx - 18, sy + 15, 36, 10);
    ctx.fillStyle = c.collected ? '#7dff8e' : '#fff5b8';
    ctx.font = 'bold 7px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(c.label, sx, sy + 20);
  }

  drawCounterBadge(ctx, `STONES ${s.collectibles.filter((c) => c.collected).length}/3`);
}

/* ========================================================================= */
/* LOCATION 3 — THE HILL OF TARA                                             */
/* ========================================================================= */
function drawTaraRoom(ctx: CanvasRenderingContext2D, s: RpgRenderState) {
  ctx.fillStyle = '#245227';
  ctx.fillRect(0, 0, RPG_W, RPG_H);
  // Royal hilltop ringfort earthwork
  ctx.fillStyle = '#387d39';
  ctx.fillRect(36, 28, 408, 218);
  ctx.fillStyle = '#53a64b';
  ctx.fillRect(52, 40, 376, 194);

  // Ceremonial dirt path up to Lia Fáil
  ctx.fillStyle = '#c4a86e';
  ctx.fillRect(222, 86, 36, 146);

  // Lia Fáil (Stone of Destiny) standing stone at northern crest
  const lx = 240;
  const ly = 68;
  if (s.hearthLit) {
    ctx.fillStyle = 'rgba(248, 204, 40, 0.36)';
    ctx.fillRect(lx - 24, ly - 24, 48, 46);
  }
  ctx.fillStyle = '#2b241c';
  ctx.fillRect(lx - 11, ly - 18, 22, 32);
  ctx.fillStyle = s.hearthLit ? '#ffe680' : '#a69e90';
  ctx.fillRect(lx - 9, ly - 16, 18, 28);
  ctx.fillStyle = s.hearthLit ? '#ffffff' : '#d6cfc2';
  ctx.fillRect(lx - 6, ly - 12, 4, 20);

  // 3 Royal Treasures around the hilltop
  for (const c of s.collectibles) {
    if (c.collected) continue;
    const bob = Math.sin(s.time * 5 + c.x) * 2;
    const cx = px(c.x);
    const cy = px(c.y + bob);
    ctx.fillStyle = 'rgba(248, 204, 40, 0.35)';
    ctx.fillRect(cx - 12, cy - 12, 24, 24);
    ctx.fillStyle = '#3b2406';
    ctx.fillRect(cx - 8, cy - 8, 16, 16);
    ctx.fillStyle = '#f8cc28';
    ctx.fillRect(cx - 6, cy - 6, 12, 12);
    ctx.fillStyle = '#fff9cc';
    ctx.fillRect(cx - 3, cy - 3, 5, 5);
  }

  drawCounterBadge(ctx, `GIFTS ${s.collectibles.filter((c) => c.collected).length}/3`);
}

/* ========================================================================= */
/* LOCATION 8 — HILL OF UISNEACH (Catstone & Bealtaine Fire Puzzle)          */
/* ========================================================================= */
function drawUisneachRoom(ctx: CanvasRenderingContext2D, s: RpgRenderState) {
  // Emerald hilltop meadow & distant Midlands hills
  ctx.fillStyle = '#1f4722';
  ctx.fillRect(0, 0, RPG_W, RPG_H);
  ctx.fillStyle = '#397d38';
  ctx.fillRect(32, 24, 416, 226);
  ctx.fillStyle = '#4c9944';
  ctx.fillRect(42, 34, 396, 206);

  // Faint four-province cross roads meeting at the Catstone!
  ctx.fillStyle = '#8f7d56';
  ctx.fillRect(230, 48, 20, 174);
  ctx.fillRect(82, 124, 316, 18);

  // Central Catstone (Aill na Míreann) — famous limestone boulder with eternal flame
  const cx = 240;
  const cy = 132;
  const f = Math.floor(s.time * 9) % 2;
  ctx.fillStyle = 'rgba(255, 168, 48, 0.28)';
  ctx.fillRect(cx - 28, cy - 24, 56, 48);
  ctx.fillStyle = '#242220';
  ctx.fillRect(cx - 20, cy - 15, 40, 30);
  ctx.fillStyle = '#8e918a';
  ctx.fillRect(cx - 18, cy - 13, 36, 26);
  ctx.fillStyle = '#bec2ba';
  ctx.fillRect(cx - 14, cy - 11, 24, 10);
  // Eternal golden Bealtaine flame on top of Catstone
  ctx.fillStyle = '#e83e1c';
  ctx.fillRect(cx - 7, cy - 20 - f, 14, 12 + f);
  ctx.fillStyle = '#f8cc28';
  ctx.fillRect(cx - 4, cy - 17 - f, 8, 9);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(cx - 2, cy - 14, 4, 4);

  // 4 Provincial Compass Braziers (N, E, S, W)
  for (const b of s.braziers) {
    const bx = px(b.x);
    const by = px(b.y);
    const isNext = !b.lit && b.order === s.nextBrazierIndex;

    if (isNext && s.carryingFlame) {
      ctx.fillStyle = 'rgba(255, 224, 102, 0.25)';
      ctx.fillRect(bx - 16, by - 16, 32, 32);
    }

    ctx.fillStyle = '#1e1b18';
    ctx.fillRect(bx - 11, by - 9, 22, 18);
    ctx.fillStyle = '#6e655b';
    ctx.fillRect(bx - 9, by - 7, 18, 14);
    ctx.fillStyle = '#332820';
    ctx.fillRect(bx - 6, by - 5, 12, 9);

    if (b.lit) {
      const bf = Math.floor(s.time * 11 + b.order) % 2;
      ctx.fillStyle = 'rgba(255, 140, 36, 0.38)';
      ctx.fillRect(bx - 16, by - 18, 32, 28);
      ctx.fillStyle = '#e84118';
      ctx.fillRect(bx - 6, by - 13 - bf, 12, 12 + bf);
      ctx.fillStyle = '#f8cc28';
      ctx.fillRect(bx - 4, by - 10 - bf, 8, 8);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bx - 1, by - 7, 2, 4);
    }

    // Crisp compass badge (N / E / S / W)
    ctx.fillStyle = '#000000';
    ctx.fillRect(bx - 7, by + 10, 14, 10);
    ctx.fillStyle = b.lit ? '#7dff8e' : '#f8cc28';
    ctx.font = 'bold 8px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(b.id, bx, by + 15.5);
  }

  // Drifting Ember Gusts (hazards to dodge!)
  for (const eg of s.emberGusts) {
    const ex = px(eg.x);
    const ey = px(eg.y);
    const pulse = Math.floor(s.time * 12) % 2;
    ctx.fillStyle = 'rgba(255, 76, 28, 0.32)';
    ctx.fillRect(ex - eg.r - 3, ey - eg.r - 3, (eg.r + 3) * 2, (eg.r + 3) * 2);
    ctx.fillStyle = '#e8341c';
    ctx.fillRect(ex - eg.r, ey - eg.r, eg.r * 2, eg.r * 2);
    ctx.fillStyle = '#ff9829';
    ctx.fillRect(ex - eg.r + 3, ey - eg.r + 3, eg.r * 2 - 6, eg.r * 2 - 6);
    ctx.fillStyle = '#fff5b8';
    ctx.fillRect(ex - 3 + pulse, ey - 3, 5, 5);
  }

  drawCounterBadge(
    ctx,
    s.carryingFlame
      ? `FLAME LIT • ${s.nextBrazierIndex}/4`
      : `FIRES ${s.nextBrazierIndex}/4`
  );
}

/* ========================================================================= */
/* LOCATION 9 — RATHCROGHAN / CAVE OF THE CATS (Otherworld Guardian Boss)    */
/* ========================================================================= */
function drawRathcroghanRoom(ctx: CanvasRenderingContext2D, s: RpgRenderState) {
  // Deep Connacht underground cavern rock
  ctx.fillStyle = '#120c1a';
  ctx.fillRect(0, 0, RPG_W, RPG_H);

  // Outer jagged cavern rim
  ctx.fillStyle = '#332842';
  ctx.fillRect(42, 26, 396, 224);
  // Cavern floor
  ctx.fillStyle = '#241c30';
  ctx.fillRect(52, 36, 376, 206);

  // Subtle cavern flagstones
  ctx.fillStyle = '#2d233d';
  for (let y = 44; y < 236; y += 20) {
    for (let x = 60; x < 416; x += 26) {
      ctx.fillRect(x, y, 22, 16);
    }
  }

  // Cave entrance wall pillars separating safe tablet alcove from boss arena
  for (const w of s.walls) {
    if (w.y >= 180 && w.h <= 14) {
      ctx.fillStyle = '#140f1c';
      ctx.fillRect(w.x, w.y, w.w, w.h);
      ctx.fillStyle = '#534566';
      ctx.fillRect(w.x + 2, w.y + 2, Math.max(0, w.w - 4), Math.max(0, w.h - 4));
    }
  }

  // Flickering Samhain wall torches
  const torches = [
    [60, 44],
    [412, 44],
    [60, 174],
    [412, 174],
    [190, 186],
    [284, 186],
  ];
  for (const [tx, ty] of torches) {
    const f = Math.floor(s.time * 9 + tx) % 2;
    ctx.fillStyle = 'rgba(180, 120, 255, 0.22)';
    ctx.fillRect(tx - 8, ty - 8, 22, 22);
    ctx.fillStyle = '#9a5cff';
    ctx.fillRect(tx, ty - f, 6, 8 + f);
    ctx.fillStyle = '#ffe87c';
    ctx.fillRect(tx + 2, ty + 2, 2, 4);
  }

  // 2 Glowing Floor Rune Switches that drop the Guardian's shield!
  for (const r of s.runeSwitches) {
    ctx.fillStyle = '#110d1a';
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = r.lit ? '#f8cc28' : '#3a9ec9';
    ctx.fillRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4);
    ctx.fillStyle = r.lit ? '#fff9cc' : '#1b2b3d';
    ctx.fillRect(r.x + 6, r.y + 6, r.w - 12, r.h - 12);
    // Glowing inner Celtic rune bar
    ctx.fillStyle = r.lit ? '#ff7b29' : '#80e5ff';
    ctx.fillRect(r.x + 11, r.y + 7, 4, r.h - 14);
    ctx.fillRect(r.x + 7, r.y + 11, r.w - 14, 4);
  }

  // Otherworld Guardian Boss (stone-armoured with removable energy shield)
  const g = s.guardian;
  if (!g.defeated) {
    const gx = px(g.x);
    const gy = px(g.y);
    const flash = g.flashTimer > 0 && Math.floor(g.flashTimer * 20) % 2 === 0;
    const shieldUp = g.shieldDownTimer <= 0;

    // Ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillRect(gx - 18, gy + 14, 36, 8);

    // Shield aura when active
    if (shieldUp) {
      ctx.fillStyle = 'rgba(94, 196, 232, 0.28)';
      ctx.fillRect(gx - 22, gy - 22, 44, 42);
      ctx.strokeStyle = '#80e5ff';
      ctx.lineWidth = 2;
      ctx.strokeRect(gx - 21, gy - 21, 42, 40);
    } else {
      // Vulnerable amber flash!
      if (Math.floor(s.time * 10) % 2 === 0) {
        ctx.strokeStyle = '#f8cc28';
        ctx.lineWidth = 2;
        ctx.strokeRect(gx - 20, gy - 20, 40, 38);
      }
    }

    // Stone-armoured body
    ctx.fillStyle = flash ? '#ffffff' : '#1b1624';
    ctx.fillRect(gx - 15, gy - 17, 30, 32);
    ctx.fillStyle = flash ? '#fff5b8' : shieldUp ? '#6f7987' : '#a86b3a';
    ctx.fillRect(gx - 13, gy - 15, 26, 28);
    // Horned stone helmet
    ctx.fillStyle = flash ? '#ffffff' : '#434b57';
    ctx.fillRect(gx - 11, gy - 17, 22, 10);
    ctx.fillStyle = '#c8d2dc';
    ctx.fillRect(gx - 14, gy - 20, 4, 6);
    ctx.fillRect(gx + 10, gy - 20, 4, 6);
    // Glowing Samhain eyes
    ctx.fillStyle = shieldUp ? '#80e5ff' : '#ffe066';
    ctx.fillRect(gx - 6, gy - 11, 4, 3);
    ctx.fillRect(gx + 2, gy - 11, 4, 3);

    // Massive carved stone tower shield held in front while shieldUp
    if (shieldUp) {
      const sx = gx + (g.facing > 0 ? 8 : -20);
      ctx.fillStyle = '#1b2633';
      ctx.fillRect(sx, gy - 8, 12, 20);
      ctx.fillStyle = '#80e5ff';
      ctx.fillRect(sx + 2, gy - 6, 8, 16);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(sx + 4, gy - 2, 4, 8);
    } else {
      ctx.fillStyle = '#000000';
      ctx.fillRect(gx - 28, gy - 32, 56, 11);
      ctx.fillStyle = '#ffe066';
      ctx.font = 'bold 8px "Courier New", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('HIT WITH A!', gx, gy - 26.5);
    }
  }
}

/* ========================================================================= */
/* LOCATION 10 — GRIANÁN OF AILEACH (Concentric Stone Fort & Boar Dodge)     */
/* ========================================================================= */
function drawGriananRoom(ctx: CanvasRenderingContext2D, s: RpgRenderState) {
  // Sparkling northern Donegal sea loughs visible around the hilltop!
  ctx.fillStyle = '#144c7a';
  ctx.fillRect(0, 0, RPG_W, RPG_H);
  const wShift = Math.floor(s.time * 16) % 24;
  ctx.fillStyle = '#5ec4e8';
  for (let y = 10; y < RPG_H; y += 26) {
    ctx.fillRect(6 + ((y + wShift) % 18), y, 16, 2);
    ctx.fillRect(RPG_W - 34 + ((y + wShift) % 14), y + 8, 16, 2);
  }

  // Green Donegal hilltop & outer dry-stone cashel walls
  ctx.fillStyle = '#2d6e35';
  ctx.fillRect(28, 18, 424, 238);
  ctx.fillStyle = '#4e9146';
  ctx.fillRect(42, 32, 396, 214);

  // Inner concentric stone terrace ring floor tint
  ctx.fillStyle = '#6b7570';
  ctx.fillRect(126, 78, 228, 108);
  ctx.fillStyle = '#599c4c';
  ctx.fillRect(140, 92, 200, 80);

  // Draw all concentric dry-stone walls
  for (const w of s.walls) {
    ctx.fillStyle = '#23282b';
    ctx.fillRect(w.x, w.y, w.w, w.h);
    ctx.fillStyle = '#7e868c';
    ctx.fillRect(w.x + 2, w.y + 2, Math.max(0, w.w - 4), Math.max(0, w.h - 4));
    ctx.fillStyle = '#b4bdc4';
    ctx.fillRect(w.x + 3, w.y + 2, Math.max(0, w.w - 6), 3);
  }

  // Central Summit Altar (place 3 Ogham keystones here!)
  const ax = 240;
  const ay = 132;
  const gotAll = s.collectibles.every((c) => c.collected);
  if (gotAll) {
    ctx.fillStyle = 'rgba(248, 204, 40, 0.32)';
    ctx.fillRect(ax - 22, ay - 20, 44, 40);
  }
  ctx.fillStyle = '#1e2226';
  ctx.fillRect(ax - 15, ay - 13, 30, 26);
  ctx.fillStyle = '#9aa3ab';
  ctx.fillRect(ax - 13, ay - 11, 26, 22);
  ctx.fillStyle = gotAll ? '#f8cc28' : '#4a5259';
  ctx.fillRect(ax - 7, ay - 5, 14, 10);

  // 3 Hidden Ogham Keystones
  for (const c of s.collectibles) {
    if (c.collected) continue;
    const bob = Math.sin(s.time * 5 + c.x) * 2;
    const cx = px(c.x);
    const cy = px(c.y + bob);
    ctx.fillStyle = 'rgba(244, 198, 79, 0.32)';
    ctx.fillRect(cx - 11, cy - 11, 22, 22);
    ctx.fillStyle = '#1c2024';
    ctx.fillRect(cx - 7, cy - 9, 14, 18);
    ctx.fillStyle = '#b8c4cc';
    ctx.fillRect(cx - 5, cy - 7, 10, 14);
    ctx.fillStyle = '#f8cc28';
    ctx.fillRect(cx - 1, cy - 5, 2, 10);
    ctx.fillRect(cx - 4, cy - 2, 3, 2);
    ctx.fillRect(cx + 1, cy + 1, 3, 2);
  }

  // 2 Patrolling Pixel Wild Boars!
  for (const boar of s.boars) {
    const bx = px(boar.x);
    const by = px(boar.y);
    const facing = boar.vx >= 0 ? 1 : -1;
    const step = boar.stunTimer > 0 ? 0 : Math.floor(s.time * 10) % 2;

    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(bx, by + boar.h - 2, boar.w, 4);
    // Chunky dark brown pixel boar body
    ctx.fillStyle = '#1f120a';
    ctx.fillRect(bx, by + 2, boar.w, boar.h - 2);
    ctx.fillStyle = boar.stunTimer > 0 ? '#8c6952' : '#6b3f22';
    ctx.fillRect(bx + 2, by + 4, boar.w - 4, boar.h - 6);
    // Bristle ridge
    ctx.fillStyle = '#3d2212';
    ctx.fillRect(bx + 4, by + 1, boar.w - 8, 3);
    // Little pixel tusks & snout
    const snoutX = facing > 0 ? bx + boar.w - 3 : bx - 2;
    ctx.fillStyle = '#e0a282';
    ctx.fillRect(snoutX, by + 7, 5, 5);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(facing > 0 ? bx + boar.w : bx - 3, by + 10, 3, 2);
    // Eye
    ctx.fillStyle = '#ff3b30';
    ctx.fillRect(facing > 0 ? bx + boar.w - 6 : bx + 4, by + 6, 2, 2);
    // Trotting hooves
    ctx.fillStyle = '#1f120a';
    ctx.fillRect(bx + 3, by + boar.h - 1 + step, 3, 3);
    ctx.fillRect(bx + boar.w - 6, by + boar.h - 1 + (1 - step), 3, 3);

    // Spinning yellow dizzy stars when bonked!
    if (boar.stunTimer > 0) {
      const a = s.time * 8;
      ctx.fillStyle = '#ffe066';
      ctx.fillRect(px(bx + boar.w / 2 + Math.cos(a) * 8) - 2, by - 6, 4, 4);
      ctx.fillRect(px(bx + boar.w / 2 + Math.cos(a + 3.14) * 8) - 2, by - 6, 4, 4);
    }
  }

  drawCounterBadge(ctx, `KEYSTONES ${s.collectibles.filter((c) => c.collected).length}/3`);
}

/* ========================================================================= */
/* LOCATION 11 — CROAGH PATRICK (Lughnasadh Mountain Ascent & Hermit Trial)  */
/* ========================================================================= */
function drawCroaghRoom(ctx: CanvasRenderingContext2D, s: RpgRenderState) {
  // Golden late-summer Clew Bay sky & islands across the top horizon
  ctx.fillStyle = '#2d6fa3';
  ctx.fillRect(0, 0, RPG_W, 34);
  ctx.fillStyle = '#f8cc28';
  ctx.fillRect(408, 6, 16, 16);
  ctx.fillStyle = '#387d39';
  ctx.fillRect(72, 20, 34, 8);
  ctx.fillRect(156, 22, 46, 7);
  ctx.fillRect(320, 19, 38, 9);

  // Steep scree mountain rock slope
  ctx.fillStyle = '#524b44';
  ctx.fillRect(0, 30, RPG_W, RPG_H - 30);
  // Lighter winding switchback rocky footpath
  ctx.fillStyle = '#857b6e';
  ctx.fillRect(42, 34, 396, 212);

  // Subtle scree pebbles on the footpath
  ctx.fillStyle = '#9c9284';
  for (let y = 44; y < 236; y += 22) {
    for (let x = 54; x < 424; x += 36) {
      ctx.fillRect(x, y, 10, 6);
    }
  }

  // Summit golden harvest circle around Hermit
  ctx.fillStyle = '#689e48';
  ctx.fillRect(178, 36, 124, 50);
  ctx.fillStyle = '#d4aa3b';
  ctx.fillRect(214, 42, 52, 38);

  // Steep rocky switchback cliff ledges (walls)
  for (const w of s.walls) {
    ctx.fillStyle = '#29241f';
    ctx.fillRect(w.x, w.y, w.w, w.h);
    ctx.fillStyle = '#63594f';
    ctx.fillRect(w.x + 2, w.y + 2, Math.max(0, w.w - 4), Math.max(0, w.h - 4));
    ctx.fillStyle = '#9c9184';
    ctx.fillRect(w.x + 3, w.y + 2, Math.max(0, w.w - 6), 3);
  }

  // Slow-rolling pixel pebbles / boulders tumbling down the mountain!
  for (const rock of s.rollingRocks) {
    if (!rock.active) continue;
    const rx = px(rock.x);
    const ry = px(rock.y);
    const r = rock.r;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(rx - r, ry + r - 2, r * 2, 4);
    ctx.fillStyle = '#1f1c1a';
    ctx.fillRect(rx - r, ry - r, r * 2, r * 2);
    ctx.fillStyle = '#7c756c';
    ctx.fillRect(rx - r + 2, ry - r + 2, r * 2 - 4, r * 2 - 4);
    // Spinning highlight pixel so it visibly rolls
    const spin = Math.floor(s.time * 10 + rock.id) % 4;
    const ox = spin === 0 || spin === 3 ? -3 : 1;
    const oy = spin < 2 ? -3 : 1;
    ctx.fillStyle = '#c4bdb2';
    ctx.fillRect(rx + ox, ry + oy, 3, 3);
  }

  drawCounterBadge(ctx, s.croaghQuizDone ? 'SUMMIT CLEAR!' : 'CLIMB TO HERMIT');
}

/* ========================================================================= */
/* LOCATION 12 — ROCK OF CASHEL (Final Boss Trial: Champion of Munster)      */
/* ========================================================================= */
function drawCashelRoom(ctx: CanvasRenderingContext2D, s: RpgRenderState) {
  // Golden Vale greenery around the limestone outcrop
  ctx.fillStyle = '#2d6a3e';
  ctx.fillRect(0, 0, RPG_W, RPG_H);

  // Grand limestone fortress walls
  ctx.fillStyle = '#474f57';
  ctx.fillRect(32, 20, 416, 232);
  ctx.fillStyle = '#a3aeb8';
  ctx.fillRect(42, 30, 396, 214);
  // Courtyard flagstone paving
  ctx.fillStyle = '#cfd7de';
  ctx.fillRect(48, 36, 384, 202);

  // Limestone floor grid
  ctx.fillStyle = '#bec8d1';
  for (let y = 42; y < 232; y += 20) {
    for (let x = 54; x < 424; x += 28) {
      ctx.fillRect(x, y, 24, 16);
    }
  }

  // Carved Celtic ring-cross motif in centre of the Royal Courtyard
  ctx.fillStyle = '#9aa8b5';
  ctx.fillRect(232, 86, 16, 60);
  ctx.fillRect(212, 106, 56, 16);
  ctx.strokeStyle = '#9aa8b5';
  ctx.lineWidth = 3;
  ctx.strokeRect(222, 96, 36, 36);

  // Limestone fortress battlements & gateway columns
  for (const w of s.walls) {
    ctx.fillStyle = '#262d33';
    ctx.fillRect(w.x, w.y, w.w, w.h);
    ctx.fillStyle = '#8b96a1';
    ctx.fillRect(w.x + 2, w.y + 2, Math.max(0, w.w - 4), Math.max(0, w.h - 4));
    ctx.fillStyle = '#e0e7ed';
    ctx.fillRect(w.x + 3, w.y + 2, Math.max(0, w.w - 6), 3);
  }

  // Royal Munster banners along north wall
  for (const bx of [96, 172, 308, 384]) {
    ctx.fillStyle = '#122c5c';
    ctx.fillRect(bx - 8, 22, 16, 14);
    ctx.fillStyle = '#f8cc28';
    ctx.fillRect(bx - 4, 26, 8, 6);
  }

  // Dash telegraph red warning lane!
  const ch = s.champion;
  if (ch.state === 'dash_telegraph') {
    const blink = Math.floor(s.time * 18) % 2 === 0;
    ctx.fillStyle = blink ? 'rgba(232, 52, 40, 0.35)' : 'rgba(248, 204, 40, 0.28)';
    ctx.fillRect(px(ch.dashX - 16), px(ch.dashStartY), 32, px(ch.dashTargetY - ch.dashStartY));
    ctx.strokeStyle = '#ff3b30';
    ctx.lineWidth = 2;
    ctx.strokeRect(px(ch.dashX - 16), px(ch.dashStartY), 32, px(ch.dashTargetY - ch.dashStartY));
  }

  // Royal Celtic Champion Boss (4 HP)
  const cx = px(ch.x);
  const cy = px(ch.y);
  const flash = ch.flashTimer > 0 && Math.floor(ch.flashTimer * 20) % 2 === 0;
  const bowOffset = ch.state === 'bow' ? 4 : 0;

  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.fillRect(cx - 14, cy + 14, 28, 6);

  // Royal blue & gold Munster cloak
  ctx.fillStyle = flash ? '#ffffff' : '#121829';
  ctx.fillRect(cx - 13, cy - 14 + bowOffset, 26, 28 - bowOffset);
  ctx.fillStyle = flash ? '#fff5b8' : '#1c4d9c';
  ctx.fillRect(cx - 11, cy - 4 + bowOffset, 22, 16 - bowOffset);
  // Gold breastplate & belt
  ctx.fillStyle = '#f8cc28';
  ctx.fillRect(cx - 6, cy - 2 + bowOffset, 12, 10);
  // Head & royal golden crown/helm
  ctx.fillStyle = '#fcd8a8';
  ctx.fillRect(cx - 6, cy - 12 + bowOffset, 12, 8);
  ctx.fillStyle = '#f8cc28';
  ctx.fillRect(cx - 8, cy - 16 + bowOffset, 16, 5);
  ctx.fillStyle = '#12100e';
  ctx.fillRect(cx - 4, cy - 9 + bowOffset, 2, 2);
  ctx.fillRect(cx + 2, cy - 9 + bowOffset, 2, 2);

  // Sparring spear held at side
  if (ch.state !== 'bow') {
    ctx.fillStyle = '#7a4f24';
    ctx.fillRect(cx + 12, cy - 18, 3, 28);
    ctx.fillStyle = '#ffe066';
    ctx.fillRect(cx + 11, cy - 22, 5, 6);
  } else {
    // Respectful knightly salute banner after winning!
    ctx.fillStyle = '#000000';
    ctx.fillRect(cx - 34, cy - 30, 68, 12);
    ctx.fillStyle = '#f8cc28';
    ctx.font = 'bold 8px "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('WELL FOUGHT!', cx, cy - 24);
  }

  // Glowing thrown sparring spears (bat back with A!)
  for (const sp of s.spears) {
    if (!sp.active) continue;
    const sx = px(sp.x);
    const sy = px(sp.y);
    ctx.fillStyle = sp.reflected ? 'rgba(125, 255, 142, 0.45)' : 'rgba(255, 224, 102, 0.45)';
    ctx.fillRect(sx - 9, sy - 11, 18, 22);
    ctx.fillStyle = '#5c360b';
    ctx.fillRect(sx - 2, sy - 8, 4, 16);
    ctx.fillStyle = sp.reflected ? '#7dff8e' : '#f8cc28';
    ctx.fillRect(sx - 4, sp.reflected ? sy - 11 : sy + 4, 8, 7);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx - 1, sp.reflected ? sy - 9 : sy + 6, 2, 4);
  }
}

/* ========================================================================= */
/* EXTENDED PIXEL-ART NPC SPRITES & CARRIED FLAME                            */
/* ========================================================================= */
export function drawExtendedNpc(
  ctx: CanvasRenderingContext2D,
  item: RpgInteractable,
  time: number
) {
  const x = px(item.x);
  const y = px(item.y);
  const bob = Math.floor(time * 2.5) % 2;

  // Ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.fillRect(x + 2, y + item.h - 3, item.w - 4, 4);

  // Palette per NPC role
  let cloak = '#248c3e';
  let trim = '#f8cc28';
  let hair = '#7a4b21';
  let accessory: 'torch' | 'staff' | 'harp' | 'crown' | 'none' = 'none';

  switch (item.kind) {
    case 'elder':
      cloak = '#8c3b2b';
      trim = '#f2e3bd';
      hair = '#d4d8de';
      break;
    case 'druid':
      cloak = '#e8e4d8';
      trim = '#248c3e';
      hair = '#c7cbd1';
      accessory = 'staff';
      break;
    case 'herald':
      cloak = '#1f4f8c';
      trim = '#f8cc28';
      hair = '#9c5221';
      accessory = 'crown';
      break;
    case 'firekeeper':
      cloak = '#b8321c';
      trim = '#f8cc28';
      hair = '#4a2612';
      accessory = 'torch';
      break;
    case 'chieftain':
      cloak = '#1f6e43';
      trim = '#f4c64f';
      hair = '#b84c1e';
      accessory = 'crown';
      break;
    case 'hermit':
      cloak = '#6e5236';
      trim = '#d4c2a1';
      hair = '#e6e8eb';
      accessory = 'staff';
      break;
    case 'munster_bard':
      cloak = '#1a428a';
      trim = '#f8cc28';
      hair = '#5c3318';
      accessory = 'harp';
      break;
    default:
      break;
  }

  // Body outline & cloak
  ctx.fillStyle = '#12100e';
  ctx.fillRect(x + 4, y + 2 + bob, 12, 18);
  ctx.fillStyle = cloak;
  ctx.fillRect(x + 5, y + 10 + bob, 10, 9);
  ctx.fillStyle = trim;
  ctx.fillRect(x + 8, y + 11 + bob, 4, 8);
  // Face & hair
  ctx.fillStyle = '#fcd8a8';
  ctx.fillRect(x + 6, y + 4 + bob, 8, 6);
  ctx.fillStyle = hair;
  ctx.fillRect(x + 5, y + 2 + bob, 10, 3);
  if (item.kind === 'druid' || item.kind === 'hermit') {
    // Wise pixel beard
    ctx.fillStyle = hair;
    ctx.fillRect(x + 7, y + 9 + bob, 6, 3);
  }
  // Eyes
  ctx.fillStyle = '#12100e';
  ctx.fillRect(x + 7, y + 6 + bob, 2, 2);
  ctx.fillRect(x + 11, y + 6 + bob, 2, 2);

  // Role accessory
  if (accessory === 'torch') {
    const f = Math.floor(time * 10) % 2;
    ctx.fillStyle = '#6b3e1a';
    ctx.fillRect(x + 16, y + 8 + bob, 2, 11);
    ctx.fillStyle = '#ff6b2b';
    ctx.fillRect(x + 15, y + 3 - f + bob, 4, 5 + f);
    ctx.fillStyle = '#ffe066';
    ctx.fillRect(x + 16, y + 4 + bob, 2, 3);
  } else if (accessory === 'staff') {
    ctx.fillStyle = '#6b3e1a';
    ctx.fillRect(x + 16, y + 3 + bob, 2, 17);
    ctx.fillStyle = '#7dff8e';
    ctx.fillRect(x + 15, y + 1 + bob, 4, 3);
  } else if (accessory === 'harp') {
    ctx.fillStyle = '#f8cc28';
    ctx.fillRect(x + 16, y + 9 + bob, 4, 7);
    ctx.fillStyle = '#fff9cc';
    ctx.fillRect(x + 17, y + 10 + bob, 2, 4);
  } else if (accessory === 'crown') {
    ctx.fillStyle = '#f8cc28';
    ctx.fillRect(x + 6, y + 1 + bob, 8, 2);
  }
}

export function drawCarriedFlame(
  ctx: CanvasRenderingContext2D,
  cx: number,
  topY: number,
  time: number
) {
  const f = Math.floor(time * 12) % 2;
  const x = px(cx);
  const y = px(topY);
  ctx.fillStyle = 'rgba(255, 160, 40, 0.4)';
  ctx.fillRect(x - 9, y - 10, 18, 16);
  ctx.fillStyle = '#e83e1c';
  ctx.fillRect(x - 5, y - 6 - f, 10, 9 + f);
  ctx.fillStyle = '#f8cc28';
  ctx.fillRect(x - 3, y - 4 - f, 6, 6);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x - 1, y - 2, 2, 3);
}

function drawCounterBadge(ctx: CanvasRenderingContext2D, text: string) {
  const w = Math.max(76, text.length * 6 + 14);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
  ctx.fillRect(8, 6, w, 16);
  ctx.strokeStyle = '#f8cc28';
  ctx.lineWidth = 1;
  ctx.strokeRect(8.5, 6.5, w - 1, 15);
  ctx.fillStyle = '#fff5b8';
  ctx.font = 'bold 8px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 8 + w / 2, 14.5);
}
