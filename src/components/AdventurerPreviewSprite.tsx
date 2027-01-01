import React, { useEffect, useRef } from 'react';
import {
  PlayerAvatar,
  getCloakColorSpec,
  getHairColorSpec,
  getOutfitTypeSpec,
  getSkinToneSpec,
} from '../data/avatarConfig';

const PREVIEW_W = 48;
const PREVIEW_H = 48;

const OUTLINE = '#14110f';
const EYE_DARK = '#1a1410';
const GOLD = '#f2c438';
const GOLD_SHADE = '#b57e12';
const GOLD_BRIGHT = '#fff3a8';
const BOOT_DARK = '#4d270f';
const BOOT_MID = '#6e3a18';
const BOOT_LIGHT = '#915226';

type PreviewPose = 'idle' | 'walk';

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

function applyPixelOutline(grid: (string | null)[][], color: string) {
  const h = grid.length;
  const w = grid[0].length;
  const border: Array<[number, number]> = [];
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) {
      if (grid[r][c] !== null) continue;
      const touches =
        (r > 0 && grid[r - 1][c] !== null) ||
        (r < h - 1 && grid[r + 1][c] !== null) ||
        (c > 0 && grid[r][c - 1] !== null) ||
        (c < w - 1 && grid[r][c + 1] !== null);
      if (touches) border.push([r, c]);
    }
  }
  for (const [r, c] of border) {
    grid[r][c] = color;
  }
}

/**
 * High-detail 48x48 SNES-style RPG character renderer exclusively for the
 * "Create Your Celtic Adventurer" live preview. Uses refined head-to-body
 * proportions (~1:3.5) and subtle 1x2 eyes with zero cartoonish cheek blocks
 * so the Iron Age outfit and cloak take center stage.
 */
function buildPreviewGrid(
  avatar: PlayerAvatar,
  pose: PreviewPose,
  step: number
): (string | null)[][] {
  const grid = createGrid(PREVIEW_W, PREVIEW_H);
  const skin = getSkinToneSpec(avatar.skinTone);
  const hair = getHairColorSpec(avatar.hairColor);
  const outfit = getOutfitTypeSpec(avatar.outfitType);
  const cloak = getCloakColorSpec(avatar.cloakColor);

  // Subtle animation offsets
  const dy =
    pose === 'idle'
      ? step % 2 === 1
        ? 1
        : 0
      : step === 1 || step === 3
      ? 1
      : 0;

  const leftFootLift = pose === 'walk' && step === 0 ? -2 : 0;
  const rightFootLift = pose === 'walk' && step === 2 ? -2 : 0;
  const armSwing = pose === 'walk' ? (step === 0 ? -1 : step === 2 ? 1 : 0) : 0;
  const cloakSway = pose === 'walk' ? (step === 0 ? -1 : step === 2 ? 1 : 0) : 0;

  // ---------------- 1. BACK CLOAK DRAPE ----------------
  rectPx(grid, 14, 21 + dy, 20, 11, cloak.shadow);
  rectPx(grid, 13 + cloakSway, 30 + dy, 22, 9, cloak.shadow);
  rectPx(grid, 15, 22 + dy, 18, 10, cloak.base);
  rectPx(grid, 14 + cloakSway, 31 + dy, 20, 7, cloak.base);
  // Inner deep fold shadow behind legs
  rectPx(grid, 17, 32 + dy, 14, 7, cloak.shadow);

  // ---------------- 2. BACK HAIR (LONG / MEDIUM) ----------------
  if (avatar.hairStyle === 'long') {
    rectPx(grid, 16, 10 + dy, 16, 20, hair.shadow);
    rectPx(grid, 17, 11 + dy, 14, 18, hair.base);
    rectPx(grid, 15 + cloakSway, 24 + dy, 18, 7, hair.shadow);
    rectPx(grid, 16 + cloakSway, 24 + dy, 16, 5, hair.base);
  } else if (avatar.hairStyle === 'medium') {
    rectPx(grid, 17, 11 + dy, 14, 10, hair.shadow);
    rectPx(grid, 18, 12 + dy, 12, 8, hair.base);
  }

  // ---------------- 3. LEATHER BOOTS ----------------
  const lbY = 41 + leftFootLift;
  const rbY = 41 + rightFootLift;
  // Left boot
  rectPx(grid, 19, lbY, 4, 3, BOOT_DARK);
  rectPx(grid, 19, lbY, 3, 2, BOOT_MID);
  setPx(grid, 20, lbY, BOOT_LIGHT);
  rectPx(grid, 18, lbY + 2, 5, 1, BOOT_DARK);
  // Right boot
  rectPx(grid, 25, rbY, 4, 3, BOOT_DARK);
  rectPx(grid, 26, rbY, 3, 2, BOOT_MID);
  setPx(grid, 27, rbY, BOOT_LIGHT);
  rectPx(grid, 25, rbY + 2, 5, 1, BOOT_DARK);

  // ---------------- 4. IRON AGE OUTFIT (MAIN FOCAL AREA) ----------------
  if (avatar.outfitType === 'tunic_trousers') {
    // Classic Celtic braccae trousers (clearly visible beneath tunic)
    rectPx(grid, 19, 32 + dy, 4, 9 + leftFootLift - dy, outfit.pants);
    rectPx(grid, 25, 32 + dy, 4, 9 + rightFootLift - dy, outfit.pants);
    // Subtle woven check texture on trousers
    rectPx(grid, 19, 33 + dy, 1, 7 + leftFootLift - dy, outfit.pantsShade);
    rectPx(grid, 28, 33 + dy, 1, 7 + rightFootLift - dy, outfit.pantsShade);
    setPx(grid, 21, 35 + dy, outfit.pantsShade);
    setPx(grid, 21, 38 + dy, outfit.pantsShade);
    setPx(grid, 26, 35 + dy, outfit.pantsShade);
    setPx(grid, 26, 38 + dy, outfit.pantsShade);

    // Cream belted woollen tunic
    rectPx(grid, 18, 20 + dy, 12, 13, outfit.primary);
    rectPx(grid, 18, 31 + dy, 12, 2, outfit.shade);
    // Soft tunic drapery folds
    rectPx(grid, 20, 29 + dy, 1, 4, outfit.shade);
    rectPx(grid, 27, 29 + dy, 1, 4, outfit.shade);
    rectPx(grid, 23, 22 + dy, 2, 4, outfit.shade);
    // Tunic hem split
    setPx(grid, 23, 32 + dy, outfit.pantsShade);
    setPx(grid, 24, 32 + dy, outfit.pantsShade);

    // Sturdy leather belt + brass Celtic buckle
    rectPx(grid, 18, 27 + dy, 12, 2, outfit.accent);
    rectPx(grid, 22, 27 + dy, 4, 2, GOLD);
    rectPx(grid, 23, 27 + dy, 2, 1, GOLD_BRIGHT);
  } else if (avatar.outfitType === 'celtic_dress') {
    // Full-length woven woollen Celtic gown
    rectPx(grid, 18, 20 + dy, 12, 8, outfit.primary);
    rectPx(grid, 17, 28 + dy, 14, 6, outfit.primary);
    rectPx(grid, 16, 34 + dy, 16, 7 - dy, outfit.primary);
    // Delicate woven pleats
    rectPx(grid, 18, 29 + dy, 1, 10 - dy, outfit.shade);
    rectPx(grid, 22, 29 + dy, 1, 10 - dy, outfit.shade);
    rectPx(grid, 25, 29 + dy, 1, 10 - dy, outfit.shade);
    rectPx(grid, 29, 29 + dy, 1, 10 - dy, outfit.shade);
    // Woven crimson waist sash + gold knot
    rectPx(grid, 18, 27 + dy, 12, 2, outfit.accent);
    rectPx(grid, 23, 27 + dy, 2, 2, GOLD);
    // Decorative Celtic hem trim
    rectPx(grid, 16, 39, 16, 2, outfit.accent);
    for (let hx = 17; hx <= 30; hx += 3) {
      rectPx(grid, hx, 39, 2, 1, GOLD);
    }
  } else if (avatar.outfitType === 'druid_robes') {
    // Ceremonial flowing ivory-sage Druid robes
    rectPx(grid, 18, 20 + dy, 12, 8, outfit.primary);
    rectPx(grid, 17, 28 + dy, 14, 6, outfit.primary);
    rectPx(grid, 16, 34 + dy, 16, 7 - dy, outfit.primary);
    // Soft outer robe shadow folds
    rectPx(grid, 17, 29 + dy, 2, 10 - dy, outfit.shade);
    rectPx(grid, 29, 29 + dy, 2, 10 - dy, outfit.shade);
    // Central vertical gold-embroidered Druid stole panel
    rectPx(grid, 22, 21 + dy, 4, 20 - dy, outfit.accent);
    rectPx(grid, 23, 21 + dy, 2, 20 - dy, outfit.trim);
    for (let gy = 24 + dy; gy <= 37; gy += 4) {
      setPx(grid, 23, gy, GOLD_SHADE);
      setPx(grid, 24, gy + 1, GOLD_SHADE);
    }
    // Golden waist cord & ceremonial hem
    rectPx(grid, 18, 27 + dy, 12, 1, GOLD);
    rectPx(grid, 16, 39, 16, 2, outfit.accent);
    rectPx(grid, 17, 39, 14, 1, outfit.trim);
  } else {
    // Warrior Tunic: rugged charcoal tunic/trousers + studded leather vest cuirass
    rectPx(grid, 19, 32 + dy, 4, 9 + leftFootLift - dy, outfit.pants);
    rectPx(grid, 25, 32 + dy, 4, 9 + rightFootLift - dy, outfit.pants);
    rectPx(grid, 19, 33 + dy, 1, 7 + leftFootLift - dy, outfit.pantsShade);
    rectPx(grid, 28, 33 + dy, 1, 7 + rightFootLift - dy, outfit.pantsShade);
    // Rugged charcoal under-tunic skirt
    rectPx(grid, 18, 29 + dy, 12, 4, outfit.pants);
    rectPx(grid, 18, 32 + dy, 12, 1, outfit.pantsShade);
    // Sculpted brown leather vest cuirass
    rectPx(grid, 18, 20 + dy, 12, 9, outfit.primary);
    rectPx(grid, 19, 21 + dy, 10, 7, outfit.shade);
    rectPx(grid, 20, 21 + dy, 8, 6, outfit.primary);
    // Center leather seam & metallic warrior studs
    rectPx(grid, 23, 21 + dy, 2, 7, outfit.shade);
    setPx(grid, 20, 22 + dy, outfit.accent);
    setPx(grid, 27, 22 + dy, outfit.accent);
    setPx(grid, 20, 24 + dy, outfit.trim);
    setPx(grid, 27, 24 + dy, outfit.trim);
    setPx(grid, 20, 26 + dy, outfit.accent);
    setPx(grid, 27, 26 + dy, outfit.accent);
    // Heavy warrior belt + brass buckle
    rectPx(grid, 18, 28 + dy, 12, 2, BOOT_DARK);
    rectPx(grid, 22, 28 + dy, 4, 2, GOLD);
    rectPx(grid, 23, 28 + dy, 2, 1, GOLD_BRIGHT);
  }

  // ---------------- 5. CLOAK SHOULDERS, ARMS & CELTIC BROOCH ----------------
  // Cloak collar & sculpted shoulder panels framing the torso
  rectPx(grid, 17, 19 + dy, 14, 3, cloak.base);
  rectPx(grid, 15, 20 + dy, 4, 10, cloak.base);
  rectPx(grid, 16, 21 + dy, 2, 7, cloak.highlight);
  rectPx(grid, 29, 20 + dy, 4, 10, cloak.base);
  rectPx(grid, 30, 21 + dy, 2, 7, cloak.highlight);
  // Draped cloak edges alongside arms
  rectPx(grid, 14, 22 + dy, 2, 9, cloak.shadow);
  rectPx(grid, 32, 22 + dy, 2, 9, cloak.shadow);

  // Subtle sleeves & hands at sides (gently swinging on walk)
  const lHandY = 29 + dy + armSwing;
  const rHandY = 29 + dy - armSwing;
  rectPx(grid, 15, lHandY, 2, 3, skin.base);
  setPx(grid, 15, lHandY + 2, skin.shade);
  rectPx(grid, 31, rHandY, 2, 3, skin.base);
  setPx(grid, 32, rHandY + 2, skin.shade);

  // Ornate Celtic brooch clasp at collarbone
  const broochColor = avatar.outfitType === 'celtic_dress' ? '#de8526' : GOLD;
  rectPx(grid, 22, 20 + dy, 4, 2, broochColor);
  rectPx(grid, 23, 20 + dy, 2, 1, GOLD_BRIGHT);
  setPx(grid, 22, 21 + dy, GOLD_SHADE);
  setPx(grid, 25, 21 + dy, GOLD_SHADE);

  // ---------------- 6. REFINED NECK, HEAD & UNDERSTATED SNES FACE ----------------
  // Slender neck
  rectPx(grid, 22, 18 + dy, 4, 2, skin.shade);
  // Subtle ears
  rectPx(grid, 18, 13 + dy, 1, 2, skin.shade);
  rectPx(grid, 29, 13 + dy, 1, 2, skin.shade);

  // Compact, well-proportioned head (10px wide x 8px tall face)
  rectPx(grid, 20, 10 + dy, 8, 8, skin.base);
  rectPx(grid, 19, 11 + dy, 10, 5, skin.base);
  // Gentle jaw & temple contour shading (NO pink blush blocks!)
  rectPx(grid, 21, 17 + dy, 6, 1, skin.shade);
  setPx(grid, 19, 15 + dy, skin.shade);
  setPx(grid, 28, 15 + dy, skin.shade);

  // Subtle classic SNES 1x2px eyes (clean, understated, zero cartoon bloat)
  rectPx(grid, 21, 13 + dy, 1, 2, EYE_DARK);
  rectPx(grid, 26, 13 + dy, 1, 2, EYE_DARK);

  // ---------------- 7. HAIR STYLE (SHORT / MEDIUM / BRAIDS / LONG) ----------------
  // Crisp natural crown & forehead fringe
  rectPx(grid, 19, 7 + dy, 10, 4, hair.base);
  rectPx(grid, 20, 6 + dy, 8, 2, hair.base);
  // Fine sheen highlights
  rectPx(grid, 21, 7 + dy, 2, 1, hair.highlight);
  rectPx(grid, 25, 7 + dy, 2, 1, hair.highlight);
  setPx(grid, 20, 8 + dy, hair.highlight);
  setPx(grid, 27, 8 + dy, hair.highlight);
  // Subtle fringe contour along forehead
  rectPx(grid, 19, 10 + dy, 2, 1, hair.shadow);
  rectPx(grid, 22, 10 + dy, 3, 1, hair.base);
  rectPx(grid, 27, 10 + dy, 2, 1, hair.shadow);
  setPx(grid, 20, 11 + dy, hair.base);
  setPx(grid, 24, 11 + dy, hair.base);
  setPx(grid, 27, 11 + dy, hair.base);

  if (avatar.hairStyle === 'short') {
    // Neat cropped Celtic haircut
    rectPx(grid, 18, 9 + dy, 2, 4, hair.base);
    rectPx(grid, 28, 9 + dy, 2, 4, hair.base);
    setPx(grid, 18, 12 + dy, hair.shadow);
    setPx(grid, 29, 12 + dy, hair.shadow);
    rectPx(grid, 21, 5 + dy, 6, 1, hair.base);
    rectPx(grid, 23, 5 + dy, 2, 1, hair.highlight);
  } else if (avatar.hairStyle === 'medium') {
    // Layered shoulder-length hair framing cheeks cleanly
    rectPx(grid, 17, 9 + dy, 3, 9, hair.base);
    rectPx(grid, 28, 9 + dy, 3, 9, hair.base);
    rectPx(grid, 17, 15 + dy, 2, 4, hair.shadow);
    rectPx(grid, 29, 15 + dy, 2, 4, hair.shadow);
    rectPx(grid, 18, 11 + dy, 1, 3, hair.highlight);
    rectPx(grid, 29, 11 + dy, 1, 3, hair.highlight);
    rectPx(grid, 16, 17 + dy, 2, 2, hair.base);
    rectPx(grid, 30, 17 + dy, 2, 2, hair.base);
  } else if (avatar.hairStyle === 'braids') {
    // Twin slender Celtic braids with golden hair ties
    rectPx(grid, 18, 9 + dy, 2, 6, hair.base);
    rectPx(grid, 28, 9 + dy, 2, 6, hair.base);
    // Left woven plait
    rectPx(grid, 17, 14 + dy, 2, 12, hair.base);
    for (let by = 15 + dy; by <= 23 + dy; by += 2) {
      setPx(grid, 17 + ((by - dy) % 2), by, hair.shadow);
      setPx(grid, 18 - ((by - dy) % 2), by, hair.highlight);
    }
    rectPx(grid, 17, 25 + dy, 2, 1, GOLD);
    rectPx(grid, 17, 26 + dy, 2, 2, hair.shadow);
    // Right woven plait
    rectPx(grid, 29, 14 + dy, 2, 12, hair.base);
    for (let by = 15 + dy; by <= 23 + dy; by += 2) {
      setPx(grid, 30 - ((by - dy) % 2), by, hair.shadow);
      setPx(grid, 29 + ((by - dy) % 2), by, hair.highlight);
    }
    rectPx(grid, 29, 25 + dy, 2, 1, GOLD);
    rectPx(grid, 29, 26 + dy, 2, 2, hair.shadow);
  } else {
    // Long flowing Celtic hair cascading softly past shoulders
    rectPx(grid, 17, 9 + dy, 3, 14, hair.base);
    rectPx(grid, 28, 9 + dy, 3, 14, hair.base);
    rectPx(grid, 18, 11 + dy, 1, 6, hair.highlight);
    rectPx(grid, 29, 11 + dy, 1, 6, hair.highlight);
    rectPx(grid, 16, 19 + dy, 3, 8, hair.base);
    rectPx(grid, 29, 19 + dy, 3, 8, hair.base);
    rectPx(grid, 16, 24 + dy, 2, 4, hair.shadow);
    rectPx(grid, 30, 24 + dy, 2, 4, hair.shadow);
  }

  // Subtle gold Druid circlet when Druid Robes are selected
  if (avatar.outfitType === 'druid_robes') {
    rectPx(grid, 20, 9 + dy, 8, 1, GOLD);
    rectPx(grid, 23, 8 + dy, 2, 2, GOLD_BRIGHT);
  }

  applyPixelOutline(grid, OUTLINE);
  return grid;
}

interface AdventurerPreviewSpriteProps {
  avatar: PlayerAvatar;
  pose: PreviewPose;
  className?: string;
}

export function AdventurerPreviewSprite({
  avatar,
  pose,
  className = 'w-[100px] h-[100px] sm:w-[112px] sm:h-[112px]',
}: AdventurerPreviewSpriteProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const renderStep = (step: number) => {
      const grid = buildPreviewGrid(avatar, pose, step);
      ctx.clearRect(0, 0, PREVIEW_W, PREVIEW_H);
      ctx.imageSmoothingEnabled = false;
      for (let r = 0; r < PREVIEW_H; r++) {
        const row = grid[r];
        for (let c = 0; c < PREVIEW_W; c++) {
          const color = row[c];
          if (!color) continue;
          ctx.fillStyle = color;
          ctx.fillRect(c, r, 1, 1);
        }
      }
    };

    let step = 0;
    renderStep(0);
    const intervalMs = pose === 'walk' ? 175 : 520;
    const maxSteps = pose === 'walk' ? 4 : 2;
    const timer = window.setInterval(() => {
      step = (step + 1) % maxSteps;
      renderStep(step);
    }, intervalMs);

    return () => window.clearInterval(timer);
  }, [
    pose,
    avatar.skinTone,
    avatar.hairColor,
    avatar.hairStyle,
    avatar.outfitType,
    avatar.cloakColor,
  ]);

  return (
    <canvas
      ref={canvasRef}
      width={PREVIEW_W}
      height={PREVIEW_H}
      style={{ imageRendering: 'pixelated' }}
      className={className}
      aria-hidden="true"
    />
  );
}
