import React, { useEffect, useRef } from 'react';
import {
  PlayerAvatar,
  getActiveAvatar,
  getCloakColorSpec,
  getHairColorSpec,
  getOutfitTypeSpec,
  getSkinToneSpec,
} from '../data/avatarConfig';

export const OVERWORLD_SPRITE_W = 32;
export const OVERWORLD_SPRITE_H = 32;

export type OverworldAvatarFrame = 'idle0' | 'idle1' | 'hop' | 'cast';

const OUTLINE = '#14110f';
const GOLD = '#f8cc28';
const GOLD_SHADE = '#c48e12';
const GOLD_BRIGHT = '#fff5a8';
const BOOT_DARK = '#592e12';
const BOOT_LIGHT = '#8a4c22';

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

/** Adds a crisp 1px dark retro RPG outline around all non-transparent pixels. */
function applyPixelOutline(grid: (string | null)[][], outlineColor: string) {
  const h = grid.length;
  const w = grid[0].length;
  const toOutline: Array<[number, number]> = [];
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      if (grid[r][c] !== null) continue;
      const hasNeighbor =
        (r > 0 && grid[r - 1][c] !== null) ||
        (r < h - 1 && grid[r + 1][c] !== null) ||
        (c > 0 && grid[r][c - 1] !== null) ||
        (c < w - 1 && grid[r][c + 1] !== null);
      if (hasNeighbor) {
        toOutline.push([r, c]);
      }
    }
  }
  for (const [r, c] of toOutline) {
    grid[r][c] = outlineColor;
  }
}

function buildOverworldAvatarGrid(
  avatar: PlayerAvatar,
  frame: OverworldAvatarFrame
): (string | null)[][] {
  const grid = createGrid(OVERWORLD_SPRITE_W, OVERWORLD_SPRITE_H);
  const skin = getSkinToneSpec(avatar.skinTone);
  const hair = getHairColorSpec(avatar.hairColor);
  const outfit = getOutfitTypeSpec(avatar.outfitType);
  const cloak = getCloakColorSpec(avatar.cloakColor);

  const dy = frame === 'idle1' ? 1 : frame === 'hop' ? -1 : 0;
  const isHop = frame === 'hop';
  const isCast = frame === 'cast';

  // ---------------- 1. BACK CLOAK DRAPE ----------------
  rectPx(grid, 8, 17 + dy, 16, 10, cloak.shadow);
  rectPx(grid, 7, 19 + dy, 18, 7, cloak.shadow);
  rectPx(grid, 9, 17 + dy, 14, 9, cloak.base);
  // Subtle cloak rim highlights on outer edges
  rectPx(grid, 7, 20 + dy, 2, 5, cloak.base);
  rectPx(grid, 23, 20 + dy, 2, 5, cloak.base);
  if (isHop || isCast) {
    // Flared cloak corners during jump/cast
    rectPx(grid, 6, 22 + dy, 2, 4, cloak.shadow);
    rectPx(grid, 24, 22 + dy, 2, 4, cloak.shadow);
  }

  // ---------------- 2. BACK HAIR (LONG / MEDIUM) ----------------
  if (avatar.hairStyle === 'long') {
    rectPx(grid, 8, 8 + dy, 16, 15, hair.shadow);
    rectPx(grid, 9, 9 + dy, 14, 13, hair.base);
    // Flowing lower locks peeking behind shoulders
    rectPx(grid, 7, 13 + dy, 3, 11, hair.shadow);
    rectPx(grid, 22, 13 + dy, 3, 11, hair.shadow);
    rectPx(grid, 8, 14 + dy, 2, 9, hair.base);
    rectPx(grid, 22, 14 + dy, 2, 9, hair.base);
    setPx(grid, 8, 18 + dy, hair.highlight);
    setPx(grid, 23, 18 + dy, hair.highlight);
  } else if (avatar.hairStyle === 'medium') {
    rectPx(grid, 8, 8 + dy, 16, 10, hair.shadow);
    rectPx(grid, 9, 9 + dy, 14, 8, hair.base);
  }

  // ---------------- 3. BOOTS & LEGS ----------------
  if (isHop) {
    // Lifted joyful mid-hop boots
    rectPx(grid, 9, 26, 4, 3, BOOT_DARK);
    rectPx(grid, 10, 26, 2, 2, BOOT_LIGHT);
    rectPx(grid, 19, 26, 4, 3, BOOT_DARK);
    rectPx(grid, 20, 26, 2, 2, BOOT_LIGHT);
  } else {
    // Grounded leather boots
    rectPx(grid, 10, 27, 5, 3, BOOT_DARK);
    rectPx(grid, 11, 27, 3, 2, BOOT_LIGHT);
    rectPx(grid, 17, 27, 5, 3, BOOT_DARK);
    rectPx(grid, 18, 27, 3, 2, BOOT_LIGHT);
  }

  // ---------------- 4. OUTFIT TORSO & LOWER GARMENT ----------------
  if (avatar.outfitType === 'tunic_trousers') {
    // Celtic braccae trousers (clearly visible!)
    rectPx(grid, 11, 23 + dy, 4, 5 - dy, outfit.pants);
    rectPx(grid, 17, 23 + dy, 4, 5 - dy, outfit.pants);
    rectPx(grid, 11, 23 + dy, 1, 4 - dy, outfit.pantsShade);
    rectPx(grid, 20, 23 + dy, 1, 4 - dy, outfit.pantsShade);
    // Subtle woven check pattern on trousers
    setPx(grid, 13, 25 + dy, outfit.pantsShade);
    setPx(grid, 18, 25 + dy, outfit.pantsShade);

    // Cream belted Celtic tunic
    rectPx(grid, 10, 16 + dy, 12, 8, outfit.primary);
    rectPx(grid, 10, 22 + dy, 12, 2, outfit.shade);
    rectPx(grid, 15, 18 + dy, 2, 3, outfit.shade);
    // Leather belt + gold buckle
    rectPx(grid, 10, 20 + dy, 12, 2, outfit.accent);
    rectPx(grid, 14, 20 + dy, 4, 2, GOLD);
    setPx(grid, 15, 20 + dy, GOLD_BRIGHT);
  } else if (avatar.outfitType === 'celtic_dress') {
    // Full-length woven woollen Celtic gown
    rectPx(grid, 10, 16 + dy, 12, 6, outfit.primary);
    rectPx(grid, 9, 21 + dy, 14, 7 - dy, outfit.primary);
    // Soft drape folds
    rectPx(grid, 11, 22 + dy, 1, 5 - dy, outfit.shade);
    rectPx(grid, 15, 22 + dy, 2, 5 - dy, outfit.shade);
    rectPx(grid, 20, 22 + dy, 1, 5 - dy, outfit.shade);
    // Woven crimson & gold waist sash + decorative dress hem
    rectPx(grid, 10, 20 + dy, 12, 2, outfit.accent);
    rectPx(grid, 14, 20 + dy, 4, 1, GOLD);
    rectPx(grid, 9, 26, 14, 2, outfit.accent);
    rectPx(grid, 10, 26, 12, 1, GOLD);
  } else if (avatar.outfitType === 'druid_robes') {
    // Flowing ceremonial sage-ivory Druid robes
    rectPx(grid, 10, 16 + dy, 12, 6, outfit.primary);
    rectPx(grid, 9, 21 + dy, 14, 7 - dy, outfit.primary);
    rectPx(grid, 9, 22 + dy, 2, 5 - dy, outfit.shade);
    rectPx(grid, 21, 22 + dy, 2, 5 - dy, outfit.shade);
    // Central vertical ceremonial gold trim panel + gold hem
    rectPx(grid, 14, 17 + dy, 4, 11 - dy, outfit.accent);
    rectPx(grid, 15, 17 + dy, 2, 11 - dy, outfit.trim);
    rectPx(grid, 9, 26, 14, 2, outfit.accent);
    rectPx(grid, 10, 26, 12, 1, outfit.trim);
    // Gold waist cord
    rectPx(grid, 10, 20 + dy, 12, 1, GOLD);
  } else {
    // Warrior Tunic: rugged charcoal under-tunic/trousers + studded leather vest!
    rectPx(grid, 11, 23 + dy, 4, 5 - dy, outfit.pants);
    rectPx(grid, 17, 23 + dy, 4, 5 - dy, outfit.pants);
    rectPx(grid, 11, 24 + dy, 1, 3 - dy, outfit.pantsShade);
    rectPx(grid, 20, 24 + dy, 1, 3 - dy, outfit.pantsShade);
    // Rugged under-tunic skirt
    rectPx(grid, 10, 21 + dy, 12, 3, outfit.pants);
    rectPx(grid, 10, 23 + dy, 12, 1, outfit.pantsShade);
    // Studded leather vest cuirass
    rectPx(grid, 10, 16 + dy, 12, 6, outfit.primary);
    rectPx(grid, 11, 17 + dy, 10, 4, outfit.shade);
    rectPx(grid, 12, 17 + dy, 8, 3, outfit.primary);
    // Metallic bronze/iron warrior studs
    setPx(grid, 12, 18 + dy, outfit.accent);
    setPx(grid, 19, 18 + dy, outfit.accent);
    setPx(grid, 12, 20 + dy, outfit.accent);
    setPx(grid, 19, 20 + dy, outfit.accent);
    setPx(grid, 15, 18 + dy, outfit.trim);
    setPx(grid, 16, 18 + dy, outfit.trim);
    // Heavy warrior belt + buckle
    rectPx(grid, 10, 21 + dy, 12, 2, BOOT_DARK);
    rectPx(grid, 14, 21 + dy, 4, 2, GOLD);
  }

  // ---------------- 5. CLOAK SHOULDERS, ARMS & GOLDEN BROOCH ----------------
  // Left & right cloak shoulder panels framing the torso
  rectPx(grid, 8, 16 + dy, 4, 7, cloak.base);
  rectPx(grid, 9, 17 + dy, 2, 4, cloak.highlight);
  rectPx(grid, 20, 16 + dy, 4, 7, cloak.base);
  rectPx(grid, 21, 17 + dy, 2, 4, cloak.highlight);
  // Cloak collar wrap across top of shoulders
  rectPx(grid, 10, 15 + dy, 12, 3, cloak.base);
  rectPx(grid, 11, 16 + dy, 10, 1, cloak.highlight);

  // Ornate golden/bronze Celtic cloak clasp brooch
  const broochMain = avatar.outfitType === 'celtic_dress' ? '#e08b2c' : GOLD;
  rectPx(grid, 14, 16 + dy, 4, 2, broochMain);
  rectPx(grid, 15, 16 + dy, 2, 1, GOLD_BRIGHT);
  setPx(grid, 14, 17 + dy, GOLD_SHADE);
  setPx(grid, 17, 17 + dy, GOLD_SHADE);

  // Hands / Arms (pose changes for hop or spell-cast!)
  if (isHop) {
    rectPx(grid, 6, 15 + dy, 2, 3, skin.base);
    rectPx(grid, 24, 15 + dy, 2, 3, skin.base);
  } else if (isCast) {
    // Left arm steady, right arm raised forward casting golden Celtic lightning!
    rectPx(grid, 7, 19 + dy, 2, 3, skin.base);
    rectPx(grid, 23, 14 + dy, 3, 3, cloak.base);
    rectPx(grid, 25, 13 + dy, 3, 3, skin.base);
    // Tiny glowing rune spark in raised hand
    rectPx(grid, 27, 11 + dy, 2, 2, GOLD_BRIGHT);
    setPx(grid, 28, 10 + dy, GOLD);
  } else {
    rectPx(grid, 7, 20 + dy, 2, 2, skin.base);
    rectPx(grid, 23, 20 + dy, 2, 2, skin.base);
  }

  // ---------------- 6. HEAD, NECK & FACE ----------------
  // Neck
  rectPx(grid, 14, 14 + dy, 4, 2, skin.shade);
  // Ears
  rectPx(grid, 9, 10 + dy, 2, 3, skin.shade);
  rectPx(grid, 21, 10 + dy, 2, 3, skin.shade);
  // Face oval (10px wide x 8px tall)
  rectPx(grid, 11, 7 + dy, 10, 8, skin.base);
  rectPx(grid, 10, 8 + dy, 12, 6, skin.base);
  // Subtle chin & forehead shading
  rectPx(grid, 12, 14 + dy, 8, 1, skin.shade);
  setPx(grid, 10, 12 + dy, skin.shade);
  setPx(grid, 21, 12 + dy, skin.shade);

  // Expressive retro RPG eyes with crisp white glint
  rectPx(grid, 12, 10 + dy, 2, 2, OUTLINE);
  rectPx(grid, 18, 10 + dy, 2, 2, OUTLINE);
  setPx(grid, 12, 10 + dy, '#ffffff');
  setPx(grid, 18, 10 + dy, '#ffffff');

  // Warm cheeks + tiny friendly smile
  setPx(grid, 11, 12 + dy, skin.cheek);
  setPx(grid, 20, 12 + dy, skin.cheek);
  rectPx(grid, 15, 13 + dy, 2, 1, skin.shade);

  // ---------------- 7. HAIR STYLE (SHORT / MEDIUM / BRAIDS / LONG) ----------------
  // Shared crown & Celtic fringe across all 4 styles
  rectPx(grid, 10, 4 + dy, 12, 4, hair.base);
  rectPx(grid, 11, 3 + dy, 10, 2, hair.base);
  // Hair crown shine highlights
  rectPx(grid, 12, 4 + dy, 3, 1, hair.highlight);
  rectPx(grid, 17, 4 + dy, 3, 1, hair.highlight);
  rectPx(grid, 11, 5 + dy, 2, 1, hair.highlight);
  rectPx(grid, 19, 5 + dy, 2, 1, hair.highlight);
  // Top hairline shadow & fringe wisps over forehead
  rectPx(grid, 10, 7 + dy, 3, 1, hair.shadow);
  rectPx(grid, 14, 7 + dy, 4, 1, hair.base);
  rectPx(grid, 19, 7 + dy, 3, 1, hair.shadow);
  setPx(grid, 11, 8 + dy, hair.base);
  setPx(grid, 15, 8 + dy, hair.base);
  setPx(grid, 20, 8 + dy, hair.base);

  if (avatar.hairStyle === 'short') {
    // Neat cropped Celtic haircut: tidy sideburns stopping above ears & spiky crown tuft
    rectPx(grid, 9, 6 + dy, 2, 4, hair.base);
    rectPx(grid, 21, 6 + dy, 2, 4, hair.base);
    setPx(grid, 9, 9 + dy, hair.shadow);
    setPx(grid, 22, 9 + dy, hair.shadow);
    // Energetic short top tuft
    rectPx(grid, 13, 2 + dy, 5, 1, hair.base);
    setPx(grid, 15, 2 + dy, hair.highlight);
  } else if (avatar.hairStyle === 'medium') {
    // Shoulder-length layered hair framing cheeks & stopping cleanly at shoulders
    rectPx(grid, 8, 6 + dy, 3, 9, hair.base);
    rectPx(grid, 21, 6 + dy, 3, 9, hair.base);
    rectPx(grid, 8, 12 + dy, 2, 4, hair.shadow);
    rectPx(grid, 22, 12 + dy, 2, 4, hair.shadow);
    rectPx(grid, 9, 8 + dy, 1, 4, hair.highlight);
    rectPx(grid, 22, 8 + dy, 1, 4, hair.highlight);
    // Soft flared ends at shoulders
    rectPx(grid, 7, 14 + dy, 3, 2, hair.base);
    rectPx(grid, 22, 14 + dy, 3, 2, hair.base);
  } else if (avatar.hairStyle === 'braids') {
    // Classic Celtic twin braids hanging in front of shoulders with golden hair ties!
    rectPx(grid, 9, 6 + dy, 2, 7, hair.base);
    rectPx(grid, 21, 6 + dy, 2, 7, hair.base);
    // Woven left braid
    rectPx(grid, 8, 12 + dy, 2, 9, hair.base);
    setPx(grid, 8, 13 + dy, hair.shadow);
    setPx(grid, 9, 15 + dy, hair.shadow);
    setPx(grid, 8, 17 + dy, hair.shadow);
    setPx(grid, 9, 14 + dy, hair.highlight);
    setPx(grid, 8, 16 + dy, hair.highlight);
    // Gold braid tie + tip
    rectPx(grid, 8, 19 + dy, 2, 1, GOLD);
    rectPx(grid, 8, 20 + dy, 2, 2, hair.shadow);

    // Woven right braid
    rectPx(grid, 22, 12 + dy, 2, 9, hair.base);
    setPx(grid, 23, 13 + dy, hair.shadow);
    setPx(grid, 22, 15 + dy, hair.shadow);
    setPx(grid, 23, 17 + dy, hair.shadow);
    setPx(grid, 22, 14 + dy, hair.highlight);
    setPx(grid, 23, 16 + dy, hair.highlight);
    // Gold braid tie + tip
    rectPx(grid, 22, 19 + dy, 2, 1, GOLD);
    rectPx(grid, 22, 20 + dy, 2, 2, hair.shadow);
  } else {
    // Long flowing Celtic hair framing the face & cascading down past shoulders
    rectPx(grid, 8, 6 + dy, 3, 11, hair.base);
    rectPx(grid, 21, 6 + dy, 3, 11, hair.base);
    rectPx(grid, 9, 8 + dy, 1, 5, hair.highlight);
    rectPx(grid, 22, 8 + dy, 1, 5, hair.highlight);
    rectPx(grid, 7, 15 + dy, 3, 8, hair.base);
    rectPx(grid, 22, 15 + dy, 3, 8, hair.base);
    rectPx(grid, 7, 20 + dy, 2, 3, hair.shadow);
    rectPx(grid, 23, 20 + dy, 2, 3, hair.shadow);
  }

  // Subtle golden Celtic circlet on Druid Robes for extra historical flair
  if (avatar.outfitType === 'druid_robes') {
    rectPx(grid, 11, 6 + dy, 10, 1, GOLD);
    rectPx(grid, 15, 5 + dy, 2, 2, GOLD_BRIGHT);
  }

  // Apply crisp 1px dark retro outline around the entire sprite silhouette
  applyPixelOutline(grid, OUTLINE);
  return grid;
}

/**
 * Draws the 32x32 custom Celtic Adventurer sprite onto any Canvas 2D context.
 */
export function drawOverworldAvatar(
  ctx: CanvasRenderingContext2D,
  avatar: PlayerAvatar,
  x: number,
  y: number,
  pixelScale = 1,
  frame: OverworldAvatarFrame = 'idle0',
  facingLeft = false
) {
  const grid = buildOverworldAvatarGrid(avatar, frame);
  const s = Math.max(1, pixelScale);
  const drawX = Math.round(x);
  const drawY = Math.round(y);
  ctx.imageSmoothingEnabled = false;

  for (let r = 0; r < OVERWORLD_SPRITE_H; r++) {
    const row = grid[r];
    for (let c = 0; c < OVERWORLD_SPRITE_W; c++) {
      const color = row[c];
      if (!color) continue;
      ctx.fillStyle = color;
      const col = facingLeft ? OVERWORLD_SPRITE_W - 1 - c : c;
      ctx.fillRect(
        Math.round(drawX + col * s),
        Math.round(drawY + r * s),
        Math.ceil(s),
        Math.ceil(s)
      );
    }
  }
}

interface OverworldGirlSpriteProps {
  className?: string;
  facingLeft?: boolean;
  isHopping?: boolean;
  avatar?: PlayerAvatar;
  frame?: OverworldAvatarFrame;
}

/**
 * Refined, high-detail 32x32 pixel-art Celtic adventurer sprite for the Ancient Éire Overworld Map,
 * live Character Customizer preview, and Congratulations showcase.
 */
export function OverworldGirlSprite({
  className = 'w-9 h-9 sm:w-10 sm:h-10',
  facingLeft = false,
  isHopping = false,
  avatar,
  frame,
}: OverworldGirlSpriteProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const resolvedAvatar = avatar ?? getActiveAvatar();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const renderFrame = (f: OverworldAvatarFrame) => {
      ctx.clearRect(0, 0, OVERWORLD_SPRITE_W, OVERWORLD_SPRITE_H);
      drawOverworldAvatar(ctx, resolvedAvatar, 0, 0, 1, f, facingLeft);
    };

    if (frame) {
      renderFrame(frame);
      return;
    }

    if (isHopping) {
      renderFrame('hop');
      return;
    }

    let tick = 0;
    renderFrame('idle0');
    const timer = window.setInterval(() => {
      tick = (tick + 1) % 2;
      renderFrame(tick === 0 ? 'idle0' : 'idle1');
    }, 420);

    return () => window.clearInterval(timer);
  }, [
    facingLeft,
    isHopping,
    frame,
    resolvedAvatar.skinTone,
    resolvedAvatar.hairColor,
    resolvedAvatar.hairStyle,
    resolvedAvatar.outfitType,
    resolvedAvatar.cloakColor,
  ]);

  return (
    <canvas
      ref={canvasRef}
      width={OVERWORLD_SPRITE_W}
      height={OVERWORLD_SPRITE_H}
      style={{ imageRendering: 'pixelated' }}
      className={className}
      aria-hidden="true"
    />
  );
}
