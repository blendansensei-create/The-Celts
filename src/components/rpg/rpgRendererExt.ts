import { RPG_H, RPG_W, RpgInteractable } from './rpgData';
import type { RpgRenderState } from './rpgRenderer';
import {
  drawAnimatedPixelWaves,
  drawCobbleWall,
  drawOvalShadow,
  drawTorchlightPool,
  fillTiledFloor,
} from './pixelTextures';
import { drawCrispLabelBox } from './crispCanvasText';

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
  // Deep cozy iron-age night earth outside the thatched roof
  ctx.fillStyle = '#1c120a';
  ctx.fillRect(0, 0, RPG_W, RPG_H);

  // Thatched straw roof rim + wattle-and-daub timber wall with 6px bottom drop shadow
  ctx.fillStyle = '#c4963c';
  ctx.fillRect(52, 24, 376, 224);
  ctx.fillStyle = '#a37828';
  for (let x = 56; x < 424; x += 10) {
    ctx.fillRect(x, 24, 4, 10);
    ctx.fillRect(x, 238, 4, 10);
  }
  drawCobbleWall(ctx, 62, 34, 356, 204, 'timber', false);
  // Textured warm packed-earth & rush-mat floor
  fillTiledFloor(ctx, 'earthFloor', 70, 42, 340, 188);
  // Inner north wall cast shadow onto floor
  ctx.fillStyle = 'rgba(10, 6, 2, 0.38)';
  ctx.fillRect(70, 42, 340, 6);

  // Timber roof posts around the ring with oval shadows
  const posts = [
    [82, 52],
    [388, 52],
    [82, 208],
    [388, 208],
  ];
  for (const [tx, ty] of posts) {
    drawOvalShadow(ctx, tx + 6, ty + 13, 8, 3);
    drawCobbleWall(ctx, tx, ty, 12, 12, 'timber', false);
  }

  // Central Stone Hearth Pit with warm flickering torchlight pool
  const hx = 240;
  const hy = 122;
  drawTorchlightPool(ctx, hx, hy, s.time, 1, 'warm');
  if (s.hearthLit) {
    drawTorchlightPool(ctx, hx, hy, s.time + 0.5, 2, 'warm');
  }
  drawOvalShadow(ctx, hx, hy + 21, 26, 6);
  drawCobbleWall(ctx, hx - 24, hy - 20, 48, 40, 'mossy', false);
  ctx.fillStyle = '#291c14';
  ctx.fillRect(hx - 14, hy - 10, 28, 20);

  if (s.hearthLit) {
    const f = Math.floor(s.time * 10) % 2;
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

  // Collectible Peat Firewood Bundles with soft oval shadows
  for (const c of s.collectibles) {
    if (c.collected) continue;
    const bob = Math.sin(s.time * 5 + c.x) * 1.5;
    const cx = px(c.x);
    const cy = px(c.y + bob);
    drawOvalShadow(ctx, cx, c.y + 8, 10, 3);
    ctx.fillStyle = '#140c05';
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
  const dg = s.druidsGate;
  const tile = dg.tileSize;
  const pulse = 0.5 + 0.5 * Math.sin(s.time * 5.2);

  // Outer moss-stone sanctuary perimeter walls
  fillTiledFloor(ctx, 'forestGrass', 0, 0, RPG_W, RPG_H);
  drawCobbleWall(ctx, 0, 0, RPG_W, 30, 'tomb', true);
  drawCobbleWall(ctx, 0, 30, 48, 240, 'tomb', false);
  drawCobbleWall(ctx, 432, 30, 48, 240, 'tomb', false);
  drawCobbleWall(ctx, 48, 246, 384, 24, 'tomb', false);

  // Inner carved flagstone floor (relic vault north + puzzle hall south)
  fillTiledFloor(ctx, 'cavernFloor', 48, 30, 384, 48);
  fillTiledFloor(ctx, 'tombFloor', 48, 102, 384, 144);

  // Subtle recessed 24x24 dungeon tile grid lines in the puzzle hall so Sokoban lanes read clearly
  ctx.fillStyle = 'rgba(10, 14, 20, 0.22)';
  for (let col = 2; col <= 18; col++) {
    ctx.fillRect(col * tile, 102, 1, 144);
  }
  for (let row = 4; row <= 10; row++) {
    ctx.fillRect(48, dg.originY + row * tile, 384, 1);
  }

  // Warm torchlight pools framing the iron gate & relic vault
  drawTorchlightPool(ctx, 204, 88, 42, s.time);
  drawTorchlightPool(ctx, 276, 88, 42, s.time + 1.4);
  drawTorchlightPool(ctx, 240, 54, 48, s.time + 0.7);

  // Relic Vault Pedestal at top of room (240, 54) behind the Locked Iron Gate
  const pedX = 240;
  const pedY = 54;
  ctx.fillStyle = '#0e141c';
  ctx.fillRect(pedX - 20, pedY - 14, 40, 28);
  ctx.fillStyle = '#4e5b68';
  ctx.fillRect(pedX - 18, pedY - 12, 36, 24);
  ctx.fillStyle = '#7b8c9c';
  ctx.fillRect(pedX - 16, pedY - 10, 32, 4);
  ctx.fillStyle = dg.gateOpen ? '#7dff8e' : '#f8cc28';
  ctx.fillRect(pedX - 12, pedY - 6, 24, 12);
  ctx.fillStyle = '#182430';
  ctx.fillRect(pedX - 9, pedY - 3, 18, 6);

  // Preview of the Druid's Relic resting on the pedestal before the iron gate opens
  if (!s.relicDrop.spawned && !s.relicDrop.collected) {
    const bob = Math.round(Math.sin(s.time * 4.5) * 1.5);
    ctx.fillStyle = `rgba(125, 255, 142, ${0.18 + pulse * 0.16})`;
    ctx.fillRect(pedX - 14, pedY - 12 + bob, 28, 22);
    ctx.fillStyle = '#121814';
    ctx.fillRect(pedX - 5, pedY - 9 + bob, 10, 16);
    ctx.fillStyle = '#8b5a2b';
    ctx.fillRect(pedX - 2, pedY - 7 + bob, 4, 12);
    ctx.fillStyle = '#7dff8e';
    ctx.fillRect(pedX - 4, pedY - 8 + bob, 8, 4);
    ctx.fillStyle = '#f8cc28';
    ctx.fillRect(pedX - 1, pedY - 2 + bob, 2, 2);
  }

  // Dividing Stone Wall (row 3: y = 78..102) with central Locked Iron Gate gap (x = 216..264)
  drawCobbleWall(ctx, 48, 78, 168, 24, 'mossy', true);
  drawCobbleWall(ctx, 264, 78, 168, 24, 'mossy', true);
  // Wall sconces flanking the iron gate
  for (const sx of [204, 276]) {
    ctx.fillStyle = '#141418';
    ctx.fillRect(sx - 4, 84, 8, 10);
    ctx.fillStyle = '#ff8a2b';
    ctx.fillRect(sx - 2, 85, 4, 5);
    ctx.fillStyle = '#fff5b8';
    ctx.fillRect(sx - 1, 86, 2, 2);
  }

  // Locked Iron Gate doorway floor threshold
  ctx.fillStyle = '#252d38';
  ctx.fillRect(216, 78, 48, 24);
  ctx.fillStyle = dg.gateOpen ? '#4a7a5c' : '#3a424d';
  ctx.fillRect(218, 80, 44, 20);

  // Sliding double Iron Gate bars (slides apart smoothly as gateProgress 0 -> 1)
  const slideOffset = Math.round(dg.gateProgress * 22);
  if (slideOffset < 22) {
    const halfW = 24 - slideOffset;
    // Left gate leaf
    ctx.fillStyle = '#11161e';
    ctx.fillRect(216, 78, halfW, 24);
    ctx.fillStyle = '#5c6a7a';
    ctx.fillRect(216, 80, halfW, 4);
    ctx.fillRect(216, 94, halfW, 4);
    for (let bx = 218; bx < 216 + halfW - 1; bx += 6) {
      ctx.fillStyle = '#8fa0b3';
      ctx.fillRect(bx, 78, 3, 24);
      ctx.fillStyle = '#c8d6e5';
      ctx.fillRect(bx, 78, 1, 24);
    }
    // Right gate leaf
    const rightX = 264 - halfW;
    ctx.fillStyle = '#11161e';
    ctx.fillRect(rightX, 78, halfW, 24);
    ctx.fillStyle = '#5c6a7a';
    ctx.fillRect(rightX, 80, halfW, 4);
    ctx.fillRect(rightX, 94, halfW, 4);
    for (let bx = rightX + 2; bx < 264 - 1; bx += 6) {
      ctx.fillStyle = '#8fa0b3';
      ctx.fillRect(bx, 78, 3, 24);
      ctx.fillStyle = '#c8d6e5';
      ctx.fillRect(bx, 78, 1, 24);
    }
    // Golden lock sigil on center of closed gate
    if (!dg.gateOpen) {
      ctx.fillStyle = '#0e141c';
      ctx.fillRect(234, 83, 12, 14);
      ctx.fillStyle = '#f8cc28';
      ctx.fillRect(236, 85, 8, 10);
      ctx.fillStyle = '#1a1204';
      ctx.fillRect(239, 88, 2, 4);
    }
  }

  // 3 Recessed Floor Pressure Plates
  for (const pl of dg.plates) {
    const x = px(pl.x);
    const y = px(pl.y);
    ctx.fillStyle = '#0d141c';
    ctx.fillRect(x + 1, y + 1, tile - 2, tile - 2);
    ctx.fillStyle = pl.pressed ? '#1e5c36' : '#263242';
    ctx.fillRect(x + 3, y + 3, tile - 6, tile - 6);
    ctx.fillStyle = pl.pressed ? '#7dff8e' : '#f8cc28';
    ctx.fillRect(x + 5, y + 5, tile - 10, 2);
    ctx.fillRect(x + 5, y + tile - 7, tile - 10, 2);
    ctx.fillRect(x + 5, y + 5, 2, tile - 10);
    ctx.fillRect(x + tile - 7, y + 5, 2, tile - 10);
    // Inner glowing rune diamond
    ctx.fillStyle = pl.pressed ? '#d8ffe0' : `rgba(248, 204, 40, ${0.45 + pulse * 0.45})`;
    ctx.fillRect(x + 10, y + 8, 4, 8);
    ctx.fillRect(x + 8, y + 10, 8, 4);
  }

  // Glowing "RESET STONES" Floor Rune near entrance
  const rr = dg.resetRune;
  ctx.fillStyle = `rgba(90, 232, 255, ${0.18 + pulse * 0.2})`;
  ctx.fillRect(rr.x - 3, rr.y - 3, rr.w + 6, rr.h + 6);
  ctx.fillStyle = '#0c1f2e';
  ctx.fillRect(rr.x + 1, rr.y + 1, rr.w - 2, rr.h - 2);
  ctx.fillStyle = '#4ad8ff';
  ctx.fillRect(rr.x + 2, rr.y + 2, rr.w - 4, 2);
  ctx.fillRect(rr.x + 2, rr.y + rr.h - 4, rr.w - 4, 2);
  ctx.fillRect(rr.x + 2, rr.y + 2, 2, rr.h - 4);
  ctx.fillRect(rr.x + rr.w - 4, rr.y + 2, 2, rr.h - 4);
  // Circular reset arrow pixel motif
  ctx.fillStyle = '#d4f8ff';
  ctx.fillRect(rr.x + 8, rr.y + 7, 8, 2);
  ctx.fillRect(rr.x + 14, rr.y + 9, 2, 6);
  ctx.fillRect(rr.x + 8, rr.y + 15, 8, 2);
  ctx.fillRect(rr.x + 8, rr.y + 11, 2, 4);
  drawCrispLabelBox(ctx, rr.x + rr.w / 2, rr.y + rr.h + 7, 'RESET', {
    fontSize: 14,
    textColor: '#ffffff',
    borderColor: '#4ad8ff',
    padX: 8,
    padY: 4,
  });

  // 4 Solid Carved Stone Pillars
  for (const pil of dg.pillars) {
    const x = px(pil.x);
    const y = px(pil.y);
    ctx.fillStyle = 'rgba(6, 10, 14, 0.42)';
    ctx.fillRect(x + 2, y + tile - 2, tile - 2, 5);
    ctx.fillStyle = '#121820';
    ctx.fillRect(x, y - 4, tile, tile + 4);
    ctx.fillStyle = '#53606e';
    ctx.fillRect(x + 2, y - 2, tile - 4, tile);
    ctx.fillStyle = '#7e8f9f';
    ctx.fillRect(x + 2, y - 2, tile - 4, 6);
    ctx.fillStyle = '#a9b8c7';
    ctx.fillRect(x + 4, y, tile - 8, 2);
    // Carved Celtic spiral mark on pillar face
    ctx.fillStyle = '#33404d';
    ctx.fillRect(x + 7, y + 7, 10, 10);
    ctx.fillStyle = '#6c7c8c';
    ctx.fillRect(x + 9, y + 9, 6, 6);
    ctx.fillStyle = '#33404d';
    ctx.fillRect(x + 11, y + 11, 2, 2);
  }

  // 3 Pushable Heavy Carved Standing Stones (Sokoban Blocks)
  for (const b of dg.blocks) {
    const x = px(b.x);
    const y = px(b.y);
    const onPlate = dg.plates.some((pl) => pl.col === b.col && pl.row === b.row && !b.sliding);

    drawOvalShadow(ctx, x + tile / 2, y + tile + 1, 11, 4);
    if (onPlate) {
      ctx.fillStyle = `rgba(125, 255, 142, ${0.26 + pulse * 0.18})`;
      ctx.fillRect(x - 3, y - 7, tile + 6, tile + 9);
    }
    // Tall carved standing stone silhouette with chunky black NES outline
    ctx.fillStyle = '#0f1419';
    ctx.fillRect(x + 1, y - 5, tile - 2, tile + 4);
    ctx.fillStyle = onPlate ? '#6c8f78' : '#7c8b86';
    ctx.fillRect(x + 3, y - 3, tile - 6, tile);
    ctx.fillStyle = onPlate ? '#a7d6b5' : '#b2c0ba';
    ctx.fillRect(x + 3, y - 3, tile - 6, 4);
    ctx.fillStyle = '#4c5956';
    ctx.fillRect(x + 3, y + tile - 6, tile - 6, 3);
    // Glowing Ogham notches carved down center
    ctx.fillStyle = onPlate ? '#7dff8e' : '#f8cc28';
    ctx.fillRect(x + 11, y + 2, 2, 14);
    ctx.fillRect(x + 7, y + 4, 4, 2);
    ctx.fillRect(x + 13, y + 8, 4, 2);
    ctx.fillRect(x + 7, y + 12, 4, 2);
  }

  // Patrolling Stone Sentinel (fires slow directional energy bolts)
  const sent = dg.sentinel;
  const sx = px(sent.x);
  const sy = px(sent.y);
  drawOvalShadow(ctx, sx, sy + 11, 10, 4);
  if (sent.telegraphTimer > 0) {
    ctx.fillStyle = `rgba(255, 86, 178, ${0.28 + pulse * 0.36})`;
    ctx.beginPath();
    ctx.arc(sx, sy, 15, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#121218';
  ctx.fillRect(sx - 10, sy - 11, 20, 22);
  ctx.fillStyle = '#5a6373';
  ctx.fillRect(sx - 8, sy - 9, 16, 18);
  ctx.fillStyle = '#8d99ab';
  ctx.fillRect(sx - 8, sy - 9, 16, 4);
  // Glowing Sentinel eye core
  ctx.fillStyle = '#1a0c24';
  ctx.fillRect(sx - 5, sy - 3, 10, 7);
  ctx.fillStyle = sent.telegraphTimer > 0 ? '#ffffff' : '#ff4d94';
  ctx.fillRect(sx - 3, sy - 1, 6, 4);
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(sx - 1, sy, 2, 2);

  // Sentinel Directional Energy Bolts
  for (const bolt of dg.bolts) {
    if (!bolt.active) continue;
    const bx = px(bolt.x);
    const by = px(bolt.y);
    ctx.fillStyle = 'rgba(255, 77, 148, 0.38)';
    ctx.fillRect(bx - 7, by - 7, 14, 14);
    ctx.fillStyle = '#1a0616';
    ctx.fillRect(bx - 5, by - 5, 10, 10);
    ctx.fillStyle = '#ff4d94';
    ctx.fillRect(bx - 3, by - 3, 6, 6);
    ctx.fillStyle = '#fff5b8';
    ctx.fillRect(bx - 1, by - 1, 2, 2);
  }

  const pressedCount = dg.plates.filter((pl) => pl.pressed).length;
  drawCounterBadge(ctx, dg.gateOpen ? 'GATE OPEN!' : `PLATES ${pressedCount}/3`);
}

/* ========================================================================= */
/* LOCATION 3 — THE HILL OF TARA                                             */
/* ========================================================================= */
function drawTaraRoom(ctx: CanvasRenderingContext2D, s: RpgRenderState) {
  const tg = s.taraGauntlet;
  const pulse = 0.5 + 0.5 * Math.sin(s.time * 5.2);
  const wrongFlash = tg.wrongFlashTimer > 0 && Math.floor(tg.wrongFlashTimer * 18) % 2 === 0;

  // Outer emerald royal hilltop ringfort embankment
  fillTiledFloor(ctx, 'forestGrass', 0, 0, RPG_W, RPG_H);
  drawCobbleWall(ctx, 0, 0, RPG_W, 32, 'mossy', true);
  drawCobbleWall(ctx, 0, 32, 46, 238, 'mossy', false);
  drawCobbleWall(ctx, 434, 32, 46, 238, 'mossy', false);
  drawCobbleWall(ctx, 46, 244, 388, 26, 'mossy', false);

  // Inner grassy hillfort arena
  fillTiledFloor(ctx, 'grass', 46, 32, 388, 212);
  ctx.fillStyle = 'rgba(8, 16, 10, 0.34)';
  ctx.fillRect(46, 32, 388, 6);

  // Ceremonial stone-ringed dirt paths linking the 4 corner provinces & central Lia Fáil
  fillTiledFloor(ctx, 'dirtPath', 226, 46, 28, 186);
  fillTiledFloor(ctx, 'dirtPath', 80, 120, 320, 24);

  // Central stone dais beneath Lia Fáil
  ctx.fillStyle = '#20262b';
  ctx.fillRect(204, 92, 72, 68);
  ctx.fillStyle = '#586470';
  ctx.fillRect(207, 95, 66, 62);
  ctx.fillStyle = '#7b8a99';
  ctx.fillRect(211, 99, 58, 54);
  ctx.fillStyle = tg.barrierShattered ? '#3e6e4e' : '#3a4654';
  ctx.fillRect(215, 103, 50, 46);

  // Lia Fáil (Stone of Destiny) in the center of the hillfort
  const lx = 240;
  const ly = 118;
  drawOvalShadow(ctx, lx, ly + 13, 13, 4);
  if (tg.barrierShattered) {
    ctx.fillStyle = `rgba(248, 204, 40, ${0.26 + pulse * 0.2})`;
    ctx.fillRect(lx - 18, ly - 18, 36, 34);
  }
  ctx.fillStyle = '#181614';
  ctx.fillRect(lx - 10, ly - 15, 20, 28);
  ctx.fillStyle = tg.barrierShattered ? '#ffe680' : '#a8a296';
  ctx.fillRect(lx - 8, ly - 13, 16, 24);
  ctx.fillStyle = tg.barrierShattered ? '#ffffff' : '#dbd5c9';
  ctx.fillRect(lx - 5, ly - 10, 4, 17);
  // Carved royal spiral
  ctx.fillStyle = tg.barrierShattered ? '#c97a0c' : '#6c665d';
  ctx.fillRect(lx, ly - 5, 4, 8);

  // Preview of Golden Torc of Tara resting in front of Lia Fáil before barrier shatters
  if (!s.relicDrop.spawned && !s.relicDrop.collected) {
    const bob = Math.round(Math.sin(s.time * 4.8) * 1.5);
    const rx = 240;
    const ry = 144 + bob;
    ctx.fillStyle = `rgba(248, 204, 40, ${0.22 + pulse * 0.18})`;
    ctx.fillRect(rx - 10, ry - 8, 20, 16);
    ctx.fillStyle = '#2b1b04';
    ctx.fillRect(rx - 7, ry - 6, 14, 11);
    ctx.fillStyle = '#f8cc28';
    ctx.fillRect(rx - 5, ry - 4, 10, 7);
    ctx.fillStyle = '#3a4654';
    ctx.fillRect(rx - 3, ry - 2, 6, 4);
    ctx.fillStyle = '#fff9cc';
    ctx.fillRect(rx - 5, ry + 1, 2, 2);
    ctx.fillRect(rx + 3, ry + 1, 2, 2);
  }

  // Glowing Magical Barrier enclosing the Lia Fáil & Relic until the 4-plate sequence is completed!
  if (!tg.barrierShattered) {
    const bx = 204;
    const by = 92;
    const bw = 72;
    const bh = 68;
    ctx.fillStyle = `rgba(92, 214, 255, ${0.16 + pulse * 0.12})`;
    ctx.fillRect(bx, by, bw, bh);
    // Shimmering vertical magic energy ribs
    ctx.fillStyle = `rgba(255, 232, 124, ${0.32 + pulse * 0.3})`;
    for (let gx = bx + 8; gx < bx + bw - 4; gx += 12) {
      ctx.fillRect(gx, by + 3, 2, bh - 6);
    }
    // Crisp glowing rune perimeter frame
    ctx.strokeStyle = pulse > 0.5 ? '#7cf0ff' : '#f8cc28';
    ctx.lineWidth = 3;
    ctx.strokeRect(bx + 1.5, by + 1.5, bw - 3, bh - 3);
    // Corner barrier pylons
    for (const [pxc, pyc] of [
      [bx, by],
      [bx + bw - 8, by],
      [bx, by + bh - 8],
      [bx + bw - 8, by + bh - 8],
    ]) {
      ctx.fillStyle = '#121822';
      ctx.fillRect(pxc, pyc, 8, 8);
      ctx.fillStyle = '#7cf0ff';
      ctx.fillRect(pxc + 2, pyc + 2, 4, 4);
    }
  }

  // 4 Carved Corner Provincial Rune Plates (Ulster, Leinster, Connacht, Munster)
  for (const pl of tg.plates) {
    const x = px(pl.x);
    const y = px(pl.y);
    if (pl.lit) {
      ctx.fillStyle = `rgba(125, 255, 142, ${0.26 + pulse * 0.18})`;
      ctx.fillRect(x - 4, y - 4, pl.w + 8, pl.h + 8);
    } else if (wrongFlash) {
      ctx.fillStyle = 'rgba(255, 59, 48, 0.55)';
      ctx.fillRect(x - 4, y - 4, pl.w + 8, pl.h + 8);
    }
    ctx.fillStyle = '#10161e';
    ctx.fillRect(x, y, pl.w, pl.h);
    ctx.fillStyle = wrongFlash ? '#a81e18' : pl.lit ? '#236e3f' : '#2e3846';
    ctx.fillRect(x + 2, y + 2, pl.w - 4, pl.h - 4);
    // Provincial crest border & inner carved rune
    ctx.fillStyle = wrongFlash ? '#ff6b57' : pl.lit ? '#7dff8e' : pl.accent;
    ctx.fillRect(x + 4, y + 4, pl.w - 8, 2);
    ctx.fillRect(x + 4, y + pl.h - 6, pl.w - 8, 2);
    ctx.fillRect(x + 4, y + 4, 2, pl.h - 8);
    ctx.fillRect(x + pl.w - 6, y + 4, 2, pl.h - 8);
    // Center Celtic diamond
    ctx.fillStyle = pl.lit ? '#ffffff' : pl.accent;
    ctx.fillRect(x + 12, y + 9, 4, 10);
    ctx.fillRect(x + 9, y + 12, 10, 4);

    // Crisp Hi-DPI province name plaque underneath each plate
    drawCrispLabelBox(ctx, x + pl.w / 2, y + pl.h + 8, pl.name, {
      fontSize: 15,
      textColor: wrongFlash ? '#ffb0b0' : pl.lit ? '#7dff8e' : '#ffe875',
      borderColor: wrongFlash ? '#ff5555' : pl.lit ? '#7dff8e' : pl.accent,
      padX: 8,
      padY: 4,
    });
  }

  // 2 Patrolling Stone Sentinels guarding the four corners
  for (const sent of tg.sentinels) {
    const sx = px(sent.x);
    const sy = px(sent.y);
    drawOvalShadow(ctx, sx, sy + 11, 10, 4);
    if (!tg.barrierShattered && sent.telegraphTimer > 0) {
      ctx.fillStyle = `rgba(255, 86, 178, ${0.28 + pulse * 0.36})`;
      ctx.beginPath();
      ctx.arc(sx, sy, 15, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#121218';
    ctx.fillRect(sx - 10, sy - 11, 20, 22);
    ctx.fillStyle = tg.barrierShattered ? '#4c545e' : '#5e6878';
    ctx.fillRect(sx - 8, sy - 9, 16, 18);
    ctx.fillStyle = '#929eb0';
    ctx.fillRect(sx - 8, sy - 9, 16, 4);
    // Glowing eye core (dims once barrier shatters)
    ctx.fillStyle = '#1a0c24';
    ctx.fillRect(sx - 5, sy - 3, 10, 7);
    if (!tg.barrierShattered) {
      ctx.fillStyle = sent.telegraphTimer > 0 ? '#ffffff' : '#ff4d94';
      ctx.fillRect(sx - 3, sy - 1, 6, 4);
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(sx - 1, sy, 2, 2);
    }
  }

  // Slow, clearly visible directional Sentinel Energy Bolts
  for (const bolt of tg.bolts) {
    if (!bolt.active) continue;
    const bx = px(bolt.x);
    const by = px(bolt.y);
    ctx.fillStyle = 'rgba(255, 77, 148, 0.4)';
    ctx.fillRect(bx - 7, by - 7, 14, 14);
    ctx.fillStyle = '#1a0616';
    ctx.fillRect(bx - 5, by - 5, 10, 10);
    ctx.fillStyle = '#ff4d94';
    ctx.fillRect(bx - 3, by - 3, 6, 6);
    ctx.fillStyle = '#fff5b8';
    ctx.fillRect(bx - 1, by - 1, 2, 2);
  }

  // Brief red error vignette flash when stepping on the wrong plate
  if (wrongFlash) {
    ctx.fillStyle = 'rgba(255, 42, 36, 0.22)';
    ctx.fillRect(46, 32, 388, 212);
  }

  drawCounterBadge(ctx, tg.barrierShattered ? 'BARRIER OPEN!' : `RUNES ${tg.nextIndex}/4`);
}

/* ========================================================================= */
/* LOCATION 8 — HILL OF UISNEACH (20-Second Timed Bealtaine Torch Relay)     */
/* ========================================================================= */
function drawUisneachRoom(ctx: CanvasRenderingContext2D, s: RpgRenderState) {
  const relay = s.uisneachRelay;
  const litCount = s.braziers.filter((b) => b.lit).length;

  // Emerald Midlands hilltop meadow & mossy stone ringfort boundary
  fillTiledFloor(ctx, 'forestGrass', 0, 0, RPG_W, RPG_H);
  drawCobbleWall(ctx, 32, 24, 416, 226, 'mossy', false);
  fillTiledFloor(ctx, 'grass', 42, 34, 396, 206);
  ctx.fillStyle = 'rgba(8, 16, 10, 0.34)';
  ctx.fillRect(42, 34, 396, 6);

  // Ceremonial hilltop gravel pathways linking the central sacred mound to all 4 provincial quadrants
  fillTiledFloor(ctx, 'dirtPath', 86, 58, 308, 18); // North sprint lane (ULSTER <-> LEINSTER)
  fillTiledFloor(ctx, 'dirtPath', 86, 188, 308, 18); // South sprint lane (CONNACHT <-> MUNSTER)
  fillTiledFloor(ctx, 'dirtPath', 86, 58, 20, 148); // West sprint lane (ULSTER <-> CONNACHT)
  fillTiledFloor(ctx, 'dirtPath', 374, 58, 20, 148); // East sprint lane (LEINSTER <-> MUNSTER)
  fillTiledFloor(ctx, 'dirtPath', 228, 144, 24, 86); // Entrance path up to Fire Pit & Cat Stone

  // Sacred stone circle mosaic around the Cat Stone & Central Bealtaine Fire Pit
  ctx.strokeStyle = relay.firePitLit ? 'rgba(255, 204, 72, 0.55)' : 'rgba(210, 204, 178, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(240, 134, 52, 42, 0, 0, Math.PI * 2);
  ctx.stroke();

  // 4 mossy hilltop rock outcrops (providing landmarks & sprint corridors)
  const outcrops = [
    { x: 158, y: 96, w: 20, h: 20 },
    { x: 302, y: 96, w: 20, h: 20 },
    { x: 158, y: 154, w: 20, h: 20 },
    { x: 302, y: 154, w: 20, h: 20 },
  ];
  for (const r of outcrops) {
    drawOvalShadow(ctx, r.x + r.w / 2, r.y + r.h + 2, 11, 4);
    ctx.fillStyle = '#202620';
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.fillStyle = '#6f786d';
    ctx.fillRect(r.x + 2, r.y + 2, r.w - 4, r.h - 4);
    ctx.fillStyle = '#9aa698';
    ctx.fillRect(r.x + 3, r.y + 3, r.w - 8, 6);
    ctx.fillStyle = '#4e7c44';
    ctx.fillRect(r.x + 4, r.y + 2, 7, 3);
    ctx.fillRect(r.x + 12, r.y + 12, 4, 4);
  }

  // Massive Cat Stone (Aill na Míreann) — famous cleft limestone boulder at the ancient centre of Ireland
  const csX = 240;
  const csY = 110;
  drawOvalShadow(ctx, csX, csY + 15, 25, 6);
  ctx.fillStyle = '#1c1e1b';
  ctx.fillRect(csX - 22, csY - 14, 44, 28);
  ctx.fillStyle = '#7d837a';
  ctx.fillRect(csX - 20, csY - 12, 40, 24);
  ctx.fillStyle = '#aeb5aa';
  ctx.fillRect(csX - 18, csY - 10, 32, 10);
  ctx.fillStyle = '#d3d9cf';
  ctx.fillRect(csX - 14, csY - 9, 18, 4);
  // Iconic diagonal fissure & mossy cap on the Cat Stone
  ctx.fillStyle = '#333832';
  ctx.fillRect(csX - 3, csY - 10, 3, 18);
  ctx.fillRect(csX, csY - 2, 3, 10);
  ctx.fillStyle = '#4f8545';
  ctx.fillRect(csX + 6, csY - 12, 11, 4);
  ctx.fillRect(csX - 18, csY + 6, 8, 4);

  // Central Bealtaine Fire Pit right in front of the Cat Stone (unlit -> erupts into blazing bonfire at 4/4!)
  const fpX = 240;
  const fpY = 148;
  const f = Math.floor(s.time * 11) % 2;
  if (relay.firePitLit) {
    drawTorchlightPool(ctx, fpX, fpY - 4, s.time, 4, 'warm');
  }
  drawOvalShadow(ctx, fpX, fpY + 12, 18, 5);
  // Circular fieldstone hearth ring
  ctx.fillStyle = '#221f1c';
  ctx.fillRect(fpX - 16, fpY - 11, 32, 22);
  ctx.fillStyle = '#736c63';
  ctx.fillRect(fpX - 14, fpY - 9, 28, 18);
  ctx.fillStyle = '#2e2118';
  ctx.fillRect(fpX - 10, fpY - 6, 20, 12);
  // Stacked oak logs inside the Bealtaine pit
  ctx.fillStyle = '#6b4226';
  ctx.fillRect(fpX - 8, fpY - 2, 16, 4);
  ctx.fillStyle = '#8b5a34';
  ctx.fillRect(fpX - 5, fpY - 5, 10, 10);

  if (relay.firePitLit) {
    // Roaring golden Bealtaine Bonfire!
    ctx.fillStyle = 'rgba(255, 138, 32, 0.42)';
    ctx.fillRect(fpX - 19, fpY - 24, 38, 34);
    ctx.fillStyle = '#e83b18';
    ctx.fillRect(fpX - 11, fpY - 19 - f * 2, 22, 21 + f * 2);
    ctx.fillStyle = '#ff8c24';
    ctx.fillRect(fpX - 8, fpY - 16 - f, 16, 17 + f);
    ctx.fillStyle = '#f8d838';
    ctx.fillRect(fpX - 5, fpY - 12 - f, 10, 12);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(fpX - 2, fpY - 7, 4, 6);
  } else {
    // Crisp unlit label below the central pit
    drawCrispLabelBox(ctx, fpX, fpY + 19, 'GREAT FIRE PIT', {
      fontSize: 14,
      textColor: '#ffffff',
      borderColor: '#9fb0c2',
      padX: 9,
      padY: 4,
    });
  }

  // 4 Provincial Braziers in the four quadrants (ULSTER, LEINSTER, CONNACHT, MUNSTER)
  for (const b of s.braziers) {
    const bx = px(b.x);
    const by = px(b.y);

    // Golden beacon pulse on unlit braziers during an active relay (or before starting)
    if (!b.lit && !relay.firePitLit) {
      const pulse = 0.16 + 0.12 * Math.sin(s.time * 6 + b.order);
      ctx.fillStyle = relay.relayActive
        ? `rgba(255, 200, 64, ${pulse.toFixed(2)})`
        : `rgba(125, 255, 142, ${(pulse * 0.85).toFixed(2)})`;
      ctx.fillRect(bx - 16, by - 15, 32, 30);
    }

    drawOvalShadow(ctx, bx, by + 10, 12, 4);
    ctx.fillStyle = '#1d1916';
    ctx.fillRect(bx - 11, by - 9, 22, 18);
    ctx.fillStyle = '#6c6359';
    ctx.fillRect(bx - 9, by - 7, 18, 14);
    ctx.fillStyle = '#33271e';
    ctx.fillRect(bx - 6, by - 5, 12, 9);

    if (b.lit) {
      const bf = Math.floor(s.time * 12 + b.order) % 2;
      ctx.fillStyle = 'rgba(255, 142, 34, 0.38)';
      ctx.fillRect(bx - 16, by - 19, 32, 29);
      ctx.fillStyle = '#e84118';
      ctx.fillRect(bx - 6, by - 14 - bf, 12, 13 + bf);
      ctx.fillStyle = '#f8cc28';
      ctx.fillRect(bx - 4, by - 11 - bf, 8, 9);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(bx - 1, by - 7, 2, 4);
    }

    // Crisp Hi-DPI Provincial Name Plaque
    drawCrispLabelBox(ctx, bx, by + 17, b.province, {
      fontSize: 15,
      textColor: b.lit ? '#7dff8e' : '#ffe875',
      borderColor: b.lit ? '#7dff8e' : '#f8cc28',
      padX: 8,
      padY: 4,
    });
  }

  // 3 Drifting Ember Gusts (clear hazards while sprinting between quadrants)
  if (!relay.firePitLit) {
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
  }

  // Crisp Hi-DPI Top-Center 20-Second Bealtaine Torch Relay HUD Banner
  const isUrgent = relay.relayActive && relay.relayTimer <= 5.0;
  const urgentFlash = isUrgent && Math.floor(s.time * 10) % 2 === 0;
  const hudText = relay.firePitLit
    ? 'BEALTAINE FIRE LIT! CLAIM RELIC'
    : relay.relayActive
      ? `RELAY: ${relay.relayTimer.toFixed(1)}s  •  BRAZIERS ${litCount}/4`
      : 'PRESS A AT ANY BRAZIER • 20s RELAY';
  drawCrispLabelBox(ctx, RPG_W / 2, 16, hudText, {
    fontSize: 15,
    minLogicalWidth: 240,
    bgColor: urgentFlash ? 'rgba(110, 16, 16, 0.96)' : 'rgba(7, 10, 16, 0.94)',
    textColor: relay.firePitLit ? '#7dff8e' : isUrgent ? '#ffffff' : '#ffe875',
    borderColor: relay.firePitLit
      ? '#7dff8e'
      : isUrgent
        ? '#ff5a5a'
        : relay.relayActive
          ? '#ffaa33'
          : '#f8cc28',
    progress: relay.relayActive && !relay.firePitLit ? relay.relayTimer / relay.maxTime : undefined,
    progressColor: isUrgent ? 'rgba(255, 68, 68, 0.36)' : 'rgba(255, 168, 44, 0.30)',
    padX: 12,
    padY: 6,
  });
}

/* ========================================================================= */
/* LOCATION 9 — RATHCROGHAN / CAVE OF THE CATS (Otherworld Guardian Boss)    */
/* ========================================================================= */
function drawRathcroghanRoom(ctx: CanvasRenderingContext2D, s: RpgRenderState) {
  // Deep Connacht underground cavern rock
  ctx.fillStyle = '#100a17';
  ctx.fillRect(0, 0, RPG_W, RPG_H);

  // Outer carved cavern wall & cracked slate cavern floor
  drawCobbleWall(ctx, 42, 26, 396, 224, 'cavern', false);
  fillTiledFloor(ctx, 'cavernFloor', 52, 36, 376, 206);
  // Top cavern wall 6px drop shadow
  ctx.fillStyle = 'rgba(4, 2, 8, 0.45)';
  ctx.fillRect(52, 36, 376, 6);

  // Cave entrance wall pillars with 6px bottom drop shadows separating safe tablet alcove from boss arena
  for (const w of s.walls) {
    if (w.y >= 180 && w.h <= 14) {
      drawCobbleWall(ctx, w.x, w.y, w.w, w.h, 'cavern', true);
    }
  }

  // Flickering Samhain torchlight pools!
  const torches = [
    [60, 44],
    [412, 44],
    [60, 174],
    [412, 174],
    [190, 186],
    [284, 186],
  ];
  for (let i = 0; i < torches.length; i++) {
    const [tx, ty] = torches[i];
    drawTorchlightPool(ctx, tx + 3, ty + 4, s.time, i + 1, 'samhain');
  }
  for (const [tx, ty] of torches) {
    const f = Math.floor(s.time * 9 + tx) % 2;
    ctx.fillStyle = '#160d24';
    ctx.fillRect(tx - 1, ty - f - 1, 8, 10 + f);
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

    // Soft oval ground shadow under Otherworld Guardian
    drawOvalShadow(ctx, gx, gy + 17, 19, 5);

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
      drawCrispLabelBox(ctx, gx, gy - 28, 'HIT WITH A!', {
        fontSize: 15,
        textColor: '#ffe875',
        borderColor: '#f8cc28',
        padX: 9,
        padY: 4,
      });
    }
  }
}

/* ========================================================================= */
/* LOCATION 10 — GRIANÁN OF AILEACH (Concentric Stone Fort & Boar Dodge)     */
/* ========================================================================= */
function drawGriananRoom(ctx: CanvasRenderingContext2D, s: RpgRenderState) {
  // Animated 16-bit northern Donegal sea loughs visible around the hilltop!
  drawAnimatedPixelWaves(ctx, 0, 0, RPG_W, RPG_H, s.time);

  // Green Donegal hilltop & textured coastal cashel turf
  fillTiledFloor(ctx, 'forestGrass', 28, 18, 424, 238);
  fillTiledFloor(ctx, 'cliffGrass', 42, 32, 396, 214);

  // Inner concentric stone terrace ring floor
  fillTiledFloor(ctx, 'limestoneFloor', 126, 78, 228, 108);
  fillTiledFloor(ctx, 'grass', 140, 92, 200, 80);

  // Draw all concentric mossy dry-stone walls with 6px bottom drop shadows!
  for (const w of s.walls) {
    drawCobbleWall(ctx, w.x, w.y, w.w, w.h, 'mossy', w.y < 236);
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

    drawOvalShadow(ctx, bx + boar.w / 2, by + boar.h, boar.w / 2 + 1, 3.5);
    // Chunky dark-outlined pixel boar body
    ctx.fillStyle = '#120a05';
    ctx.fillRect(bx - 1, by + 1, boar.w + 2, boar.h);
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
/* LOCATION 11 — CROAGH PATRICK (Boulder Gauntlet & Summit Riddle Gate)      */
/* ========================================================================= */
function drawCroaghRoom(ctx: CanvasRenderingContext2D, s: RpgRenderState) {
  const pulse = 0.5 + 0.5 * Math.sin(s.time * 5.2);

  // Sparkling Clew Bay & emerald drumlin islands across the northern horizon
  drawAnimatedPixelWaves(ctx, 0, 0, RPG_W, 28, s.time);
  ctx.fillStyle = '#f8cc28';
  ctx.fillRect(396, 5, 14, 14);
  ctx.fillStyle = '#fff9cc';
  ctx.fillRect(398, 7, 6, 5);
  ctx.fillStyle = '#387d39';
  ctx.fillRect(58, 15, 36, 7);
  ctx.fillRect(136, 17, 42, 6);
  ctx.fillRect(310, 15, 40, 8);

  // Steep dark mountain cliff bedrock base
  ctx.fillStyle = '#3a342e';
  ctx.fillRect(0, 24, RPG_W, RPG_H - 24);

  // Vertical quartz scree climbing trail (x: 152..328) + safe stone cliff alcoves
  fillTiledFloor(ctx, 'screePath', 98, 64, 284, 186);

  // Safe stone alcoves carved into left & right cliffs (subtle cool slate-moss highlight)
  const alcoves = [
    { x: 98, y: 184, w: 54, h: 36 }, // Bottom-Left (Tablet I)
    { x: 328, y: 162, w: 54, h: 36 }, // Mid-Right (Tablet II)
    { x: 98, y: 108, w: 54, h: 36 }, // Upper-Left (Tablet III)
    { x: 328, y: 104, w: 54, h: 32 }, // Upper-Right rest alcove
  ];
  for (const al of alcoves) {
    fillTiledFloor(ctx, 'limestoneFloor', al.x, al.y, al.w, al.h);
    ctx.fillStyle = 'rgba(125, 255, 142, 0.12)';
    ctx.fillRect(al.x + 1, al.y + 1, al.w - 2, al.h - 2);
    ctx.strokeStyle = 'rgba(196, 212, 198, 0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(al.x + 0.5, al.y + 0.5, al.w - 1, al.h - 1);
  }

  // Safe summit ledge below the Summit Gate (y: 74..100) & safe trailhead at bottom (y: 226..250)
  fillTiledFloor(ctx, 'grass', 152, 74, 176, 26);
  fillTiledFloor(ctx, 'grass', 152, 226, 176, 24);

  // 3 Staggered Vertical Boulder Chute Tracks (x = 186, 240, 294)
  for (const laneX of [186, 240, 294]) {
    ctx.fillStyle = 'rgba(28, 22, 18, 0.24)';
    ctx.fillRect(laneX - 10, 100, 20, 126);
    // Subtle downward chevron hazard marker at top of each boulder lane
    ctx.fillStyle = 'rgba(248, 204, 40, 0.55)';
    ctx.fillRect(laneX - 4, 101, 8, 2);
    ctx.fillRect(laneX - 2, 103, 4, 2);
  }

  // Summit Chapel / Altar Sanctuary at the peak (x: 196..284, y: 26..64)
  fillTiledFloor(ctx, 'limestoneFloor', 196, 26, 88, 38);
  ctx.fillStyle = '#3b4a3e';
  ctx.fillRect(216, 30, 48, 28);
  ctx.fillStyle = '#c8a642';
  ctx.fillRect(220, 32, 40, 24);
  ctx.fillStyle = '#f5de7a';
  ctx.fillRect(224, 35, 32, 18);

  // Draw all cliff walls, alcove jambs & summit chapel walls
  for (const w of s.walls) {
    drawCobbleWall(ctx, w.x, w.y, w.w, w.h, 'scree', w.y < 240);
  }

  // Relic Preview inside the Summit Chapel behind the sealed Summit Gate
  if (!s.relicDrop.spawned && !s.relicDrop.collected) {
    const bob = Math.round(Math.sin(s.time * 4.5) * 1.5);
    ctx.fillStyle = `rgba(255, 224, 102, ${0.24 + pulse * 0.16})`;
    ctx.fillRect(230, 35 + bob, 20, 18);
    ctx.fillStyle = '#30220a';
    ctx.fillRect(238, 37 + bob, 4, 14);
    ctx.fillStyle = '#ffe066';
    ctx.fillRect(236, 36 + bob, 8, 6);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(239, 37 + bob, 2, 3);
  }

  // Sliding Summit Gate at x: 222..258, y: 64..74
  const slide = Math.round(s.croaghGateProgress * 18);
  if (slide < 18) {
    const halfW = 18 - slide;
    ctx.fillStyle = '#181410';
    ctx.fillRect(222, 64, halfW, 10);
    ctx.fillRect(258 - halfW, 64, halfW, 10);
    ctx.fillStyle = '#8b6a3e';
    ctx.fillRect(223, 65, Math.max(0, halfW - 1), 8);
    ctx.fillRect(258 - halfW, 65, Math.max(0, halfW - 1), 8);
    ctx.fillStyle = '#d4b26a';
    ctx.fillRect(223, 65, Math.max(0, halfW - 1), 2);
    ctx.fillRect(258 - halfW, 65, Math.max(0, halfW - 1), 2);
    if (!s.croaghQuizDone) {
      ctx.fillStyle = '#141008';
      ctx.fillRect(236, 65, 8, 8);
      ctx.fillStyle = '#f8cc28';
      ctx.fillRect(238, 67, 4, 4);
    }
  }

  // Rolling boulders tumbling steadily down the 3 vertical lanes!
  for (const rock of s.rollingRocks) {
    if (!rock.active) continue;
    const rx = px(rock.x);
    const ry = px(rock.y);
    const r = rock.r;
    drawOvalShadow(ctx, rx, ry + r, r, 3.5);
    ctx.fillStyle = '#1b1816';
    ctx.fillRect(rx - r, ry - r, r * 2, r * 2);
    ctx.fillStyle = '#7c756c';
    ctx.fillRect(rx - r + 2, ry - r + 2, r * 2 - 4, r * 2 - 4);
    ctx.fillStyle = '#5c564f';
    ctx.fillRect(rx - r + 2, ry + 1, r * 2 - 4, r - 3);
    // Spinning quartz highlight so boulders visibly tumble downward
    const spin = Math.floor(s.time * 12 + rock.id) % 4;
    const ox = spin === 0 || spin === 3 ? -3 : 1;
    const oy = spin < 2 ? -3 : 1;
    ctx.fillStyle = '#ded8cc';
    ctx.fillRect(rx + ox, ry + oy, 3, 3);
  }

  drawCounterBadge(ctx, s.croaghQuizDone ? 'SUMMIT GATE OPEN!' : '3 TABLETS • HERMIT');
}

/* ========================================================================= */
/* LOCATION 12 — ROCK OF CASHEL (Ruined Cathedral Ogham Code-Breaker Vault)  */
/* ========================================================================= */
function drawCashelRoom(ctx: CanvasRenderingContext2D, s: RpgRenderState) {
  const pulse = 0.5 + 0.5 * Math.sin(s.time * 4.8);
  const unlocked = s.cashelVaultUnlocked;

  // Emerald Golden Vale grass surrounding the rocky Cashel limestone outcrop
  fillTiledFloor(ctx, 'grass', 0, 0, RPG_W, RPG_H);

  // Grand ruined limestone cathedral courtyard on the rock outcrop
  drawCobbleWall(ctx, 32, 20, 416, 232, 'limestone', true);
  fillTiledFloor(ctx, 'limestoneFloor', 48, 36, 384, 202);

  // Weathered cathedral stone aisles linking the 3 Carved Ogham Key Stones to the central Relic Vault
  fillTiledFloor(ctx, 'dirtPath', 100, 120, 280, 18); // West <-> East Key Stone aisle
  fillTiledFloor(ctx, 'dirtPath', 230, 68, 20, 154); // North Key Stone <-> Vault <-> South Entrance

  // Carved stone Celtic Cross courtyard inlay surrounding the central Relic Vault
  ctx.strokeStyle = unlocked ? 'rgba(125, 255, 142, 0.52)' : 'rgba(144, 224, 239, 0.38)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(240, 127, 46, 0, Math.PI * 2);
  ctx.stroke();

  // Ruined cathedral walls & gateway battlements
  for (const w of s.walls) {
    if (w.x === 216 && w.y === 112) continue; // Drawn as the detailed Relic Vault below
    drawCobbleWall(ctx, w.x, w.y, w.w, w.h, 'limestone', w.y < 232);
  }

  // Ruined Gothic cathedral window arches & Royal Munster blue-and-gold banners along north wall
  for (const bx of [96, 168, 312, 384]) {
    ctx.fillStyle = '#122c5c';
    ctx.fillRect(bx - 8, 22, 16, 14);
    ctx.fillStyle = '#f8cc28';
    ctx.fillRect(bx - 4, 26, 8, 6);
  }

  // Warm ceremonial cathedral corner braziers
  for (const [tx, ty] of [
    [64, 52],
    [416, 52],
    [64, 186],
    [416, 186],
  ]) {
    drawTorchlightPool(ctx, tx, ty, s.time, tx * 0.02, 'warm');
    const fl = Math.floor(s.time * 10 + tx) % 2;
    ctx.fillStyle = '#1a1e24';
    ctx.fillRect(tx - 5, ty - 5, 10, 10);
    ctx.fillStyle = '#ff7b29';
    ctx.fillRect(tx - 3, ty - 7 - fl, 6, 7 + fl);
    ctx.fillStyle = '#fff5b8';
    ctx.fillRect(tx - 1, ty - 5, 2, 4);
  }

  // Subtle carved stone circles & crisp labels underneath the 3 Ogham Key Stones
  const keyMarkers: Array<{ x: number; y: number; label: string }> = [
    { x: 93, y: 129, label: 'KEY STONE I' },
    { x: 240, y: 61, label: 'KEY STONE II' },
    { x: 387, y: 129, label: 'KEY STONE III' },
  ];
  for (const km of keyMarkers) {
    ctx.fillStyle = `rgba(144, 224, 239, ${(0.16 + pulse * 0.1).toFixed(2)})`;
    ctx.fillRect(km.x - 16, km.y - 16, 32, 32);
    drawCrispLabelBox(ctx, km.x, km.y + 19, km.label, {
      fontSize: 13,
      textColor: '#cbefff',
      borderColor: '#90e0ef',
      padX: 7,
      padY: 3,
    });
  }

  // Central LOCKED RELIC VAULT displaying the 4 carved Ogham symbols on stone (x: 216..264, y: 112..142)
  const vx = 216;
  const vy = 112;
  const vw = 48;
  const vh = 30;
  drawOvalShadow(ctx, 240, vy + vh + 3, 28, 6);

  // Glowing arcane/golden aura around the Relic Vault
  ctx.fillStyle = unlocked
    ? `rgba(125, 255, 142, ${(0.28 + pulse * 0.16).toFixed(2)})`
    : `rgba(144, 224, 239, ${(0.2 + pulse * 0.16).toFixed(2)})`;
  ctx.fillRect(vx - 6, vy - 8, vw + 12, vh + 14);

  // Monumental carved Munster limestone Relic Vault chest/shrine
  ctx.fillStyle = '#121822';
  ctx.fillRect(vx - 2, vy - 4, vw + 4, vh + 6);
  ctx.fillStyle = '#5c6a78';
  ctx.fillRect(vx, vy - 2, vw, vh + 2);
  ctx.fillStyle = '#8d9dab';
  ctx.fillRect(vx + 2, vy - 2, vw - 4, 8);
  // Dark recessed Ogham cipher face plate displaying 4 carved vertical Ogham symbols
  ctx.fillStyle = '#141e2e';
  ctx.fillRect(vx + 4, vy + 7, vw - 8, 17);
  ctx.strokeStyle = unlocked ? '#7dff8e' : '#f8cc28';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(vx + 4.5, vy + 7.5, vw - 9, 16);

  // 4 mini carved Ogham stemlines + notch strokes on the vault door (K · I · N · G)
  const slotXs = [vx + 10, vx + 19, vx + 28, vx + 37];
  for (let i = 0; i < 4; i++) {
    const sx = slotXs[i];
    ctx.fillStyle = '#cfd8e3';
    ctx.fillRect(sx, vy + 10, 1, 11);
    ctx.fillStyle = unlocked ? '#7dff8e' : '#ffe875';
    if (i === 0) {
      // K: 2 right
      ctx.fillRect(sx + 1, vy + 12, 3, 2);
      ctx.fillRect(sx + 1, vy + 16, 3, 2);
    } else if (i === 1) {
      // I: 4 across
      ctx.fillRect(sx - 2, vy + 10, 5, 1);
      ctx.fillRect(sx - 2, vy + 13, 5, 1);
      ctx.fillRect(sx - 2, vy + 16, 5, 1);
      ctx.fillRect(sx - 2, vy + 19, 5, 1);
    } else if (i === 2) {
      // N: 3 left
      ctx.fillRect(sx - 3, vy + 11, 3, 2);
      ctx.fillRect(sx - 3, vy + 14, 3, 2);
      ctx.fillRect(sx - 3, vy + 17, 3, 2);
    } else {
      // G: 2 slant
      ctx.fillRect(sx - 2, vy + 13, 2, 2);
      ctx.fillRect(sx + 1, vy + 11, 2, 2);
      ctx.fillRect(sx - 2, vy + 18, 2, 2);
      ctx.fillRect(sx + 1, vy + 16, 2, 2);
    }
  }

  // Crisp Hi-DPI Vault plaque & Top Banner
  drawCrispLabelBox(ctx, 240, vy + vh + 11, unlocked ? 'VAULT UNLOCKED!' : 'RELIC VAULT', {
    fontSize: 15,
    textColor: unlocked ? '#7dff8e' : '#ffe875',
    borderColor: unlocked ? '#7dff8e' : '#f8cc28',
    padX: 10,
    padY: 4,
  });

  drawCrispLabelBox(
    ctx,
    RPG_W / 2,
    14,
    unlocked ? 'OGHAM CODE CRACKED! CLAIM THE 12TH RELIC' : 'ROCK OF CASHEL · OGHAM CODE-BREAKER',
    {
      fontSize: 15,
      minLogicalWidth: 235,
      textColor: unlocked ? '#7dff8e' : '#90e0ef',
      borderColor: unlocked ? '#7dff8e' : '#90e0ef',
      padX: 12,
      padY: 5,
    }
  );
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

  // Soft oval ground shadow under NPC
  drawOvalShadow(ctx, x + item.w / 2, y + item.h - 1, 8, 3);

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
  drawCrispLabelBox(ctx, 8, 6, text, {
    fontSize: 15,
    align: 'left',
    baseline: 'top',
    textColor: '#ffe875',
    borderColor: '#f8cc28',
    padX: 10,
    padY: 5,
  });
}
