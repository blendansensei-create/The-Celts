import { RPG_W } from './rpgData';

export interface CrispLabelOptions {
  /** Font size in 960x540 (2x) reference pixels — defaults to 15px for crisp readability on Surface Pros */
  fontSize?: number;
  /** Text fill colour (pure white or bright gold recommended) */
  textColor?: string;
  /** 2px crisp border colour */
  borderColor?: string;
  /** Solid dark background colour */
  bgColor?: string;
  /** Horizontal alignment anchor relative to logicalX ('center' | 'left') */
  align?: 'center' | 'left';
  /** Vertical alignment anchor relative to logicalY ('middle' | 'top') */
  baseline?: 'middle' | 'top';
  /** Minimum logical width in 480x270 units (optional) */
  minLogicalWidth?: number;
  /** Optional progress bar fill (0..1) rendered behind the label text */
  progress?: number;
  /** Colour for progress bar fill */
  progressColor?: string;
  /** Extra horizontal padding in 960x540 reference pixels */
  padX?: number;
  /** Extra vertical padding in 960x540 reference pixels */
  padY?: number;
}

/**
 * Computes the backing-store pixel multiplier for the 2D RPG canvas.
 * Guarantees at least 960x540 (2x) on standard displays and 1440x810 (3x) on Hi-DPI / Surface Pro screens.
 */
export function getRpgBackingScale(): number {
  const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 2;
  return dpr > 1.25 ? 3 : 2;
}

/**
 * Draws a razor-sharp, full-resolution label plaque onto a scaled 480x270 pixel-art canvas.
 * Resets the canvas transform temporarily so fonts render natively at 960x540 or 1440x810
 * without nearest-neighbor pixel blur or horizontal squishing, while preserving screen-shake offset.
 */
export function drawCrispLabelBox(
  ctx: CanvasRenderingContext2D,
  logicalX: number,
  logicalY: number,
  text: string,
  opts: CrispLabelOptions = {}
) {
  const {
    fontSize = 15,
    textColor = '#ffffff',
    borderColor = '#f8cc28',
    bgColor = 'rgba(7, 10, 16, 0.94)',
    align = 'center',
    baseline = 'middle',
    minLogicalWidth = 0,
    progress,
    progressColor = 'rgba(255, 168, 44, 0.30)',
    padX = 11,
    padY = 6,
  } = opts;

  const tr = ctx.getTransform();
  const sx = tr.a || ctx.canvas.width / RPG_W;
  const sy = tr.d || sx;
  const tx = tr.e || 0;
  const ty = tr.f || 0;

  // Scale reference sizes (defined at 960x540 where sx === 2) cleanly to actual backing resolution
  const uiScale = sx / 2;
  const fontPx = Math.max(12, Math.round(fontSize * uiScale));
  const pxPadX = Math.round(padX * uiScale);
  const pxPadY = Math.round(padY * uiScale);
  const borderW = Math.max(2, Math.round(2 * uiScale));
  const shadowOff = Math.max(1, Math.round(1.25 * uiScale));

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = true;

  ctx.font = `700 ${fontPx}px "Segoe UI", "Inter", system-ui, sans-serif`;
  const textW = Math.ceil(ctx.measureText(text).width);
  const minW = Math.round(minLogicalWidth * sx);
  const boxW = Math.max(minW, textW + pxPadX * 2);
  const boxH = fontPx + pxPadY * 2;

  const anchorX = Math.round(logicalX * sx + tx);
  const anchorY = Math.round(logicalY * sy + ty);

  let boxX = align === 'left' ? anchorX : Math.round(anchorX - boxW / 2);
  let boxY = baseline === 'top' ? anchorY : Math.round(anchorY - boxH / 2);

  // Keep label boxes cleanly inside canvas bounds so edge plaques never clip off-screen
  const edgePad = Math.round(4 * uiScale);
  boxX = Math.max(edgePad, Math.min(ctx.canvas.width - boxW - edgePad, boxX));
  boxY = Math.max(edgePad, Math.min(ctx.canvas.height - boxH - edgePad, boxY));

  // Subtle dark outer drop shadow for the plaque itself
  ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
  ctx.fillRect(boxX + shadowOff * 2, boxY + shadowOff * 2, boxW, boxH);

  // Solid dark background
  ctx.fillStyle = bgColor;
  ctx.fillRect(boxX, boxY, boxW, boxH);

  // Optional progress bar fill (e.g., 20-second Bealtaine Relay countdown)
  if (typeof progress === 'number') {
    const pct = Math.max(0, Math.min(1, progress));
    ctx.fillStyle = progressColor;
    ctx.fillRect(
      boxX + borderW,
      boxY + borderW,
      Math.round((boxW - borderW * 2) * pct),
      boxH - borderW * 2
    );
  }

  // Crisp 2px border
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = borderW;
  ctx.strokeRect(
    boxX + borderW / 2,
    boxY + borderW / 2,
    boxW - borderW,
    boxH - borderW
  );

  // Pure white / bright gold text with subtle 1px dark drop shadow
  const textCx = Math.round(boxX + boxW / 2);
  const textCy = Math.round(boxY + boxH / 2 + 0.5 * uiScale);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#000000';
  ctx.fillText(text, textCx + shadowOff, textCy + shadowOff);

  ctx.fillStyle = textColor;
  ctx.fillText(text, textCx, textCy);

  ctx.restore();
}

/**
 * Draws the retro red Boss HP Bar at full native backing resolution so boss titles
 * (e.g., BENANDONNER, SPECTRAL HOUND, THE CASHEL GUARDIAN) are razor-sharp on Surface Pros.
 */
export function drawCrispBossHpBar(
  ctx: CanvasRenderingContext2D,
  name: string,
  hp: number,
  maxHp: number
) {
  const tr = ctx.getTransform();
  const sx = tr.a || ctx.canvas.width / RPG_W;
  const sy = tr.d || sx;
  const tx = tr.e || 0;
  const ty = tr.f || 0;

  const uiScale = sx / 2;
  const fontPx = Math.max(14, Math.round(15 * uiScale));
  const borderW = Math.max(2, Math.round(2 * uiScale));
  const shadowOff = Math.max(1, Math.round(1.25 * uiScale));

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingEnabled = true;

  ctx.font = `bold ${fontPx}px "Courier New", Consolas, monospace`;
  const textW = Math.ceil(ctx.measureText(name).width);
  const isLarge = maxHp >= 6;
  const minBarW = Math.round((isLarge ? 236 : 184) * sx);
  const barW = Math.max(minBarW, textW + Math.round(28 * uiScale));
  const segH = Math.round((isLarge ? 16 : 12) * uiScale);
  const padTop = Math.round(7 * uiScale);
  const gapTitleToBar = Math.round(6 * uiScale);
  const padBottom = Math.round(8 * uiScale);
  const barH = padTop + fontPx + gapTitleToBar + segH + padBottom;

  const x = Math.round((RPG_W / 2) * sx + tx - barW / 2);
  const y = Math.round(6 * sy + ty);

  // Outer drop shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
  ctx.fillRect(x + shadowOff * 2, y + shadowOff * 2, barW, barH);

  // Solid black box & crisp 2px white border
  ctx.fillStyle = '#070a10';
  ctx.fillRect(x, y, barW, barH);
  ctx.strokeStyle = '#fcfcfc';
  ctx.lineWidth = borderW;
  ctx.strokeRect(x + borderW / 2, y + borderW / 2, barW - borderW, barH - borderW);

  // Crisp Boss Name with 1px dark drop shadow
  const titleX = Math.round(x + barW / 2);
  const titleY = Math.round(y + padTop + fontPx / 2);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#000000';
  ctx.fillText(name, titleX + shadowOff, titleY + shadowOff);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(name, titleX, titleY);

  // Chunky retro red HP segments
  const padSide = Math.round(14 * uiScale);
  const segGap = Math.round(6 * uiScale);
  const totalInner = barW - padSide * 2;
  const segW = Math.floor((totalInner - segGap * (maxHp - 1)) / maxHp);
  const segY = Math.round(y + padTop + fontPx + gapTitleToBar);
  const hiH = Math.max(2, Math.round(3 * uiScale));

  for (let i = 0; i < maxHp; i++) {
    const segX = x + padSide + i * (segW + segGap);
    ctx.fillStyle = i < hp ? '#e83428' : '#3a1b1b';
    ctx.fillRect(segX, segY, segW, segH);
    if (i < hp) {
      ctx.fillStyle = '#ff9885';
      ctx.fillRect(segX, segY, segW, hiH);
    }
  }

  ctx.restore();
}
