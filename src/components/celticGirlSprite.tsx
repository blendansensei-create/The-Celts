import React, { useEffect, useRef } from 'react';
import {
  PlayerAvatar,
  getActiveAvatar,
  getCloakColorSpec,
  getHairColorSpec,
  getOutfitTypeSpec,
  getSkinToneSpec,
} from '../data/avatarConfig';

export const SPRITE_W = 20;
export const SPRITE_H = 24;

export type GirlFrameName = 'idle0' | 'idle1' | 'run0' | 'run1' | 'run2' | 'jump' | 'skid';

const OUTLINE = '#12100e';
const GOLD = '#f8cc28';
const GOLD_BRIGHT = '#fff5a8';
const BOOT_DARK = '#613212';
const BOOT_LIGHT = '#915024';

function createGrid(w: number, h: number): (string | null)[][] {
  return Array.from({ length: h }, () => Array<string | null>(w).fill(null));
}

function setPx(grid: (string | null)[][], x: number, y: number, color: string) {
  if (y < 0 || y >= grid.length || x < 0 || x >= grid[0].length) return;
  grid[y][x] = color;
}

function rectPx(
  grid: (string | null)[][],
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
) {
  for (let r = y; r < y + h; r++) {
    for (let c = x; c < x + w; c++) {
      setPx(grid, c, r, color);
    }
  }
}

function applyOutline(grid: (string | null)[][]) {
  const h = grid.length;
  const w = grid[0].length;
  const edges: Array<[number, number]> = [];
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      if (grid[r][c] !== null) continue;
      const touches =
        (r > 0 && grid[r - 1][c] !== null) ||
        (r < h - 1 && grid[r + 1][c] !== null) ||
        (c > 0 && grid[r][c - 1] !== null) ||
        (c < w - 1 && grid[r][c + 1] !== null);
      if (touches) edges.push([r, c]);
    }
  }
  for (const [r, c] of edges) {
    grid[r][c] = OUTLINE;
  }
}

function buildSpriteGrid(frameName: GirlFrameName, avatar: PlayerAvatar): (string | null)[][] {
  const grid = createGrid(SPRITE_W, SPRITE_H);
  const skin = getSkinToneSpec(avatar.skinTone);
  const hair = getHairColorSpec(avatar.hairColor);
  const outfit = getOutfitTypeSpec(avatar.outfitType);
  const cloak = getCloakColorSpec(avatar.cloakColor);

  const isRun0 = frameName === 'run0';
  const isRun2 = frameName === 'run2';
  const isJump = frameName === 'jump';
  const isSkid = frameName === 'skid';
  const dy = frameName === 'idle1' ? 1 : 0;

  // ---------------- 1. BACK CLOAK BILLOW ----------------
  if (isRun0 || isRun2) {
    rectPx(grid, 3, 12 + dy, 12, 7, cloak.shadow);
    rectPx(grid, 2, 14 + dy, 4, 4, cloak.base);
  } else if (isJump) {
    rectPx(grid, 3, 12, 13, 7, cloak.shadow);
    rectPx(grid, 2, 14, 3, 4, cloak.base);
  } else if (isSkid) {
    rectPx(grid, 4, 12, 11, 7, cloak.shadow);
  } else {
    rectPx(grid, 4, 12 + dy, 12, 8, cloak.shadow);
    rectPx(grid, 5, 13 + dy, 10, 6, cloak.base);
  }

  // ---------------- 2. BACK HAIR (LONG) ----------------
  if (avatar.hairStyle === 'long') {
    const backShift = isRun0 || isRun2 || isJump ? -1 : 0;
    rectPx(grid, 4 + backShift, 6 + dy, 12, 12, hair.shadow);
    rectPx(grid, 5 + backShift, 7 + dy, 10, 10, hair.base);
  }

  // ---------------- 3. BOOTS / RUNNING LEGS ----------------
  if (isRun0) {
    rectPx(grid, 4, 20, 4, 2, BOOT_DARK);
    rectPx(grid, 5, 20, 2, 1, BOOT_LIGHT);
    rectPx(grid, 13, 20, 4, 2, BOOT_DARK);
    rectPx(grid, 14, 20, 2, 1, BOOT_LIGHT);
  } else if (isRun2) {
    rectPx(grid, 6, 20, 3, 2, BOOT_DARK);
    rectPx(grid, 11, 20, 4, 2, BOOT_DARK);
    rectPx(grid, 12, 20, 2, 1, BOOT_LIGHT);
  } else if (isJump) {
    rectPx(grid, 4, 19, 4, 2, BOOT_DARK);
    rectPx(grid, 13, 20, 4, 2, BOOT_DARK);
  } else if (isSkid) {
    rectPx(grid, 3, 20, 4, 2, BOOT_DARK);
    rectPx(grid, 12, 20, 4, 2, BOOT_DARK);
  } else {
    // idle0, idle1, run1
    rectPx(grid, 6, 20, 3, 2, BOOT_DARK);
    rectPx(grid, 7, 20, 1, 1, BOOT_LIGHT);
    rectPx(grid, 11, 20, 3, 2, BOOT_DARK);
    rectPx(grid, 12, 20, 1, 1, BOOT_LIGHT);
  }

  // ---------------- 4. OUTFIT BODY ----------------
  if (avatar.outfitType === 'tunic_trousers') {
    // Visible Celtic trousers above boots
    rectPx(grid, 6, 18 + dy, 3, 2, outfit.pants);
    rectPx(grid, 11, 18 + dy, 3, 2, outfit.pants);
    // Belted woollen tunic
    rectPx(grid, 6, 12 + dy, 8, 6, outfit.primary);
    rectPx(grid, 6, 17 + dy, 8, 1, outfit.shade);
    rectPx(grid, 6, 15 + dy, 8, 2, outfit.accent);
    rectPx(grid, 9, 15 + dy, 2, 2, GOLD);
  } else if (avatar.outfitType === 'celtic_dress') {
    // Full-length woven Celtic gown with decorative hem
    rectPx(grid, 6, 12 + dy, 8, 4, outfit.primary);
    rectPx(grid, 5, 16 + dy, 10, 4, outfit.primary);
    rectPx(grid, 9, 16 + dy, 2, 3, outfit.shade);
    rectPx(grid, 6, 15 + dy, 8, 1, outfit.accent);
    rectPx(grid, 5, 19 + dy, 10, 1, outfit.accent);
    rectPx(grid, 6, 18 + dy, 8, 1, GOLD);
  } else if (avatar.outfitType === 'druid_robes') {
    // Flowing ceremonial Druid robes with central gold stripe & gold hem
    rectPx(grid, 6, 12 + dy, 8, 4, outfit.primary);
    rectPx(grid, 5, 16 + dy, 10, 4, outfit.primary);
    rectPx(grid, 9, 12 + dy, 2, 8, outfit.accent);
    setPx(grid, 9, 13 + dy, outfit.trim);
    setPx(grid, 10, 15 + dy, outfit.trim);
    setPx(grid, 9, 17 + dy, outfit.trim);
    rectPx(grid, 5, 19 + dy, 10, 1, GOLD);
  } else {
    // Warrior Tunic: charcoal trousers + studded leather vest
    rectPx(grid, 6, 18 + dy, 3, 2, outfit.pants);
    rectPx(grid, 11, 18 + dy, 3, 2, outfit.pants);
    rectPx(grid, 6, 16 + dy, 8, 2, outfit.pants);
    rectPx(grid, 6, 12 + dy, 8, 5, outfit.primary);
    rectPx(grid, 7, 13 + dy, 6, 3, outfit.shade);
    setPx(grid, 7, 13 + dy, outfit.accent);
    setPx(grid, 12, 13 + dy, outfit.accent);
    setPx(grid, 7, 15 + dy, outfit.accent);
    setPx(grid, 12, 15 + dy, outfit.accent);
    rectPx(grid, 6, 16 + dy, 8, 1, BOOT_DARK);
    rectPx(grid, 9, 16 + dy, 2, 1, GOLD);
  }

  // ---------------- 5. CLOAK SHOULDERS, ARMS & GOLDEN BROOCH ----------------
  rectPx(grid, 4, 12 + dy, 3, 5, cloak.base);
  setPx(grid, 5, 13 + dy, cloak.highlight);
  rectPx(grid, 13, 12 + dy, 3, 5, cloak.base);
  setPx(grid, 14, 13 + dy, cloak.highlight);
  rectPx(grid, 6, 11 + dy, 8, 2, cloak.base);
  // Cloak brooch
  rectPx(grid, 9, 12 + dy, 2, 1, GOLD);
  setPx(grid, 9, 12 + dy, GOLD_BRIGHT);

  // Animated hands
  if (isJump) {
    rectPx(grid, 15, 10, 2, 2, skin.base);
    rectPx(grid, 3, 14, 2, 2, skin.base);
  } else if (isRun0) {
    rectPx(grid, 15, 13, 2, 2, skin.base);
    rectPx(grid, 3, 15, 2, 2, skin.base);
  } else if (isRun2) {
    rectPx(grid, 14, 15, 2, 2, skin.base);
    rectPx(grid, 4, 13, 2, 2, skin.base);
  } else {
    rectPx(grid, 3, 15 + dy, 2, 2, skin.base);
    rectPx(grid, 15, 15 + dy, 2, 2, skin.base);
  }

  // ---------------- 6. HEAD & FACE ----------------
  rectPx(grid, 6, 5 + dy, 8, 6, skin.base);
  rectPx(grid, 5, 6 + dy, 10, 4, skin.base);
  rectPx(grid, 7, 10 + dy, 6, 1, skin.shade);

  // Crisp NES eyes (facing slightly right, mirrored automatically when facing = -1)
  rectPx(grid, 8, 7 + dy, 2, 2, OUTLINE);
  rectPx(grid, 12, 7 + dy, 2, 2, OUTLINE);
  setPx(grid, 8, 7 + dy, '#ffffff');
  setPx(grid, 12, 7 + dy, '#ffffff');

  // Rosy pixel cheeks
  setPx(grid, 6, 9 + dy, skin.cheek);
  setPx(grid, 13, 9 + dy, skin.cheek);

  // ---------------- 7. HAIR STYLE ----------------
  // Shared hair crown
  rectPx(grid, 6, 2 + dy, 8, 4, hair.base);
  rectPx(grid, 5, 4 + dy, 10, 2, hair.base);
  rectPx(grid, 7, 3 + dy, 2, 1, hair.highlight);
  rectPx(grid, 11, 3 + dy, 2, 1, hair.highlight);
  // Fringe detail
  setPx(grid, 6, 6 + dy, hair.shadow);
  setPx(grid, 10, 6 + dy, hair.base);
  setPx(grid, 13, 6 + dy, hair.shadow);

  if (avatar.hairStyle === 'short') {
    // Cropped neat Celtic hair
    rectPx(grid, 5, 5 + dy, 1, 3, hair.base);
    rectPx(grid, 14, 5 + dy, 1, 2, hair.base);
    rectPx(grid, 8, 1 + dy, 4, 1, hair.base);
    setPx(grid, 9, 1 + dy, hair.highlight);
  } else if (avatar.hairStyle === 'medium') {
    // Shoulder-length layered hair
    rectPx(grid, 4, 5 + dy, 2, 6, hair.base);
    rectPx(grid, 14, 5 + dy, 2, 5, hair.base);
    setPx(grid, 4, 10 + dy, hair.shadow);
    setPx(grid, 15, 9 + dy, hair.shadow);
  } else if (avatar.hairStyle === 'braids') {
    // Twin braids with tiny golden ties!
    rectPx(grid, 4, 5 + dy, 2, 9, hair.base);
    setPx(grid, 4, 7 + dy, hair.shadow);
    setPx(grid, 5, 9 + dy, hair.shadow);
    setPx(grid, 4, 11 + dy, hair.shadow);
    rectPx(grid, 4, 13 + dy, 2, 1, GOLD);
    setPx(grid, 4, 14 + dy, hair.shadow);

    rectPx(grid, 14, 5 + dy, 2, 8, hair.base);
    setPx(grid, 15, 7 + dy, hair.shadow);
    setPx(grid, 14, 9 + dy, hair.shadow);
    rectPx(grid, 14, 12 + dy, 2, 1, GOLD);
    setPx(grid, 15, 13 + dy, hair.shadow);
  } else {
    // Long flowing hair cascading past shoulders
    rectPx(grid, 4, 5 + dy, 2, 11, hair.base);
    rectPx(grid, 14, 5 + dy, 2, 10, hair.base);
    rectPx(grid, 4, 13 + dy, 2, 3, hair.shadow);
    rectPx(grid, 14, 12 + dy, 2, 3, hair.shadow);
    setPx(grid, 5, 7 + dy, hair.highlight);
  }

  // Tiny gold Druid circlet accent when Druid Robes are chosen
  if (avatar.outfitType === 'druid_robes') {
    rectPx(grid, 6, 4 + dy, 8, 1, GOLD);
    setPx(grid, 10, 4 + dy, GOLD_BRIGHT);
  }

  applyOutline(grid);
  return grid;
}

/**
 * Draw our 20x24 custom Celtic Adventurer pixel sprite onto any Canvas 2D context.
 * Automatically renders the active session avatar across all 8 2D RPG locations,
 * Scottish Shore RPG, and Celtic Dash unless an explicit avatar override is provided.
 */
export function drawNesGirlFrame(
  ctx: CanvasRenderingContext2D,
  frameName: GirlFrameName,
  x: number,
  y: number,
  pixelScale = 1,
  facing: 1 | -1 = 1,
  avatar?: PlayerAvatar
) {
  const resolved = avatar ?? getActiveAvatar();
  const grid = buildSpriteGrid(frameName, resolved);
  const s = Math.max(1, pixelScale);
  const drawX = Math.round(x);
  const drawY = Math.round(y);

  for (let r = 0; r < SPRITE_H; r++) {
    const row = grid[r];
    for (let c = 0; c < SPRITE_W; c++) {
      const color = row[c];
      if (!color) continue;
      ctx.fillStyle = color;
      const pxCol = facing === 1 ? c : SPRITE_W - 1 - c;
      ctx.fillRect(
        Math.round(drawX + pxCol * s),
        Math.round(drawY + r * s),
        Math.ceil(s),
        Math.ceil(s)
      );
    }
  }
}

interface CelticGirlPixelSpriteProps {
  className?: string;
  facingLeft?: boolean;
  animateIdle?: boolean;
  animateWalk?: boolean;
  frame?: GirlFrameName;
  avatar?: PlayerAvatar;
}

/**
 * Reusable crisp pixelated React component displaying the player's custom Celtic Adventurer.
 */
export function CelticGirlPixelSprite({
  className = 'w-12 h-14',
  facingLeft = false,
  animateIdle = true,
  animateWalk = false,
  frame,
  avatar,
}: CelticGirlPixelSpriteProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const resolved = avatar ?? getActiveAvatar();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const render = (activeFrame: GirlFrameName) => {
      ctx.clearRect(0, 0, SPRITE_W, SPRITE_H);
      ctx.imageSmoothingEnabled = false;
      drawNesGirlFrame(ctx, activeFrame, 0, 0, 1, facingLeft ? -1 : 1, resolved);
    };

    if (frame) {
      render(frame);
      return;
    }

    if (animateWalk) {
      const walkFrames: GirlFrameName[] = ['run0', 'run1', 'run2', 'run1'];
      let idx = 0;
      render(walkFrames[0]);
      const timer = window.setInterval(() => {
        idx = (idx + 1) % walkFrames.length;
        render(walkFrames[idx]);
      }, 150);
      return () => window.clearInterval(timer);
    }

    let tick = 0;
    render('idle0');
    if (!animateIdle) return;

    const timer = window.setInterval(() => {
      tick = (tick + 1) % 2;
      render(tick === 0 ? 'idle0' : 'idle1');
    }, 360);

    return () => window.clearInterval(timer);
  }, [
    facingLeft,
    animateIdle,
    animateWalk,
    frame,
    resolved.skinTone,
    resolved.hairColor,
    resolved.hairStyle,
    resolved.outfitType,
    resolved.cloakColor,
  ]);

  return (
    <canvas
      ref={canvasRef}
      width={SPRITE_W}
      height={SPRITE_H}
      style={{ imageRendering: 'pixelated' }}
      className={className}
      aria-hidden="true"
    />
  );
}
