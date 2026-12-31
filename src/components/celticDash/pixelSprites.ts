import {
  BlockDef,
  DecorDef,
  EnemyDef,
  GAME_HEIGHT,
  GAME_WIDTH,
  GROUND_Y,
  GoalBoxDef,
  PlatformDef,
  RiverGap,
  RoulettePrize,
  TorcDef,
} from './levelData';
import {
  GirlFrameName,
  SPRITE_H,
  SPRITE_W,
  drawNesGirlFrame,
} from '../celticGirlSprite';

// Integer helper so every pixel stays razor-sharp at 480x270
const px = (n: number) => Math.round(n);

/** Draw bright SMB3-inspired Ancient Ireland sky, clouds, far mountains, & rolling emerald hills */
export function drawParallaxBackdrop(
  ctx: CanvasRenderingContext2D,
  camX: number,
  time: number
) {
  // Bright cheerful Irish morning sky gradient (banded slightly for crisp 16-bit feel)
  const skyBands: Array<[number, number, string]> = [
    [0, 48, '#4ba8df'],
    [48, 44, '#66bcf0'],
    [92, 44, '#88d0f7'],
    [136, 48, '#b0e2fa'],
    [184, 90, '#d8f3ff'],
  ];
  for (const [y, h, color] of skyBands) {
    ctx.fillStyle = color;
    ctx.fillRect(0, y, GAME_WIDTH, h);
  }

  // Warm golden morning sun (subtle rays)
  const sunX = 392;
  const sunY = 46;
  ctx.fillStyle = 'rgba(255, 240, 150, 0.22)';
  ctx.fillRect(sunX - 24, sunY - 24, 48, 48);
  ctx.fillStyle = '#ffe56b';
  ctx.fillRect(sunX - 14, sunY - 14, 28, 28);
  ctx.fillStyle = '#fff5b8';
  ctx.fillRect(sunX - 10, sunY - 10, 20, 20);

  // Fluffy chunky pixel clouds drifting gently
  const cloudDrift = (camX * 0.14 + time * 8) % 560;
  const clouds = [
    { x: 40, y: 30, w: 54 },
    { x: 185, y: 52, w: 68 },
    { x: 325, y: 24, w: 48 },
    { x: 460, y: 58, w: 58 },
  ];
  for (const c of clouds) {
    let cx = px(((c.x - cloudDrift) % 560 + 560) % 560) - 60;
    while (cx < GAME_WIDTH + 60) {
      drawPixelCloud(ctx, cx, c.y, c.w);
      cx += 560;
    }
  }

  // Far misty blue-green Connemara mountains (parallax 0.18)
  const mtnOffset = -px((camX * 0.18) % 240);
  for (let i = -1; i < 4; i++) {
    const mx = mtnOffset + i * 240;
    drawMountainRange(ctx, mx);
  }

  // Mid rolling emerald Irish hills with tiny distant roundhouses & standing stones (parallax 0.35)
  const hillOffset = -px((camX * 0.35) % 320);
  for (let i = -1; i < 3; i++) {
    const hx = hillOffset + i * 320;
    drawMidHills(ctx, hx);
  }

  // Near soft sage hedgerow bank (parallax 0.55)
  const nearOffset = -px((camX * 0.55) % 160);
  ctx.fillStyle = '#3f8a48';
  for (let i = -1; i < 5; i++) {
    const nx = nearOffset + i * 160;
    ctx.fillRect(nx, 202, 162, 68);
    // Scalloped hedge tops
    ctx.fillRect(nx + 6, 196, 26, 8);
    ctx.fillRect(nx + 42, 194, 34, 10);
    ctx.fillRect(nx + 88, 197, 28, 7);
    ctx.fillRect(nx + 124, 195, 24, 9);
    // Top moss highlight
    ctx.fillStyle = '#5eb054';
    ctx.fillRect(nx + 8, 196, 22, 2);
    ctx.fillRect(nx + 44, 194, 30, 2);
    ctx.fillRect(nx + 90, 197, 24, 2);
    ctx.fillRect(nx + 126, 195, 20, 2);
    ctx.fillStyle = '#3f8a48';
  }
}

function drawPixelCloud(ctx: CanvasRenderingContext2D, x: number, y: number, w: number) {
  ctx.fillStyle = '#d3eefb';
  ctx.fillRect(x, y + 6, w, 10);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x + 2, y + 4, w - 4, 10);
  ctx.fillRect(x + 10, y - 2, w - 22, 8);
  ctx.fillRect(x + 18, y - 6, w - 38, 6);
  // Subtle SMB3 outline shadow on underside
  ctx.fillStyle = '#7bb8db';
  ctx.fillRect(x + 2, y + 14, w - 4, 2);
}

function drawMountainRange(ctx: CanvasRenderingContext2D, baseX: number) {
  const peaks = [
    { dx: 0, w: 120, h: 74, c: '#5b8f9c', lit: '#7ab0bd' },
    { dx: 96, w: 150, h: 92, c: '#4d808f', lit: '#6ea4b3' },
  ];
  for (const p of peaks) {
    for (let step = 0; step < p.h; step += 4) {
      const ratio = step / p.h;
      const halfW = px((p.w / 2) * ratio);
      const y = 210 - p.h + step;
      const cx = baseX + p.dx + px(p.w / 2);
      ctx.fillStyle = p.c;
      ctx.fillRect(cx - halfW, y, halfW * 2, 5);
      // Left sunlight facet
      ctx.fillStyle = p.lit;
      ctx.fillRect(cx - halfW, y, Math.max(2, px(halfW * 0.65)), 5);
    }
  }
}

function drawMidHills(ctx: CanvasRenderingContext2D, baseX: number) {
  // Smooth stepped retro hill curves
  const hills = [
    { dx: 0, w: 150, h: 52, c: '#529c4a', top: '#78c45e' },
    { dx: 130, w: 195, h: 66, c: '#458d40', top: '#68b552' },
  ];
  for (const h of hills) {
    for (let row = 0; row < h.h; row += 4) {
      const norm = row / h.h;
      const span = px(h.w * Math.sqrt(norm));
      const rx = baseX + h.dx + px((h.w - span) / 2);
      const ry = 218 - h.h + row;
      ctx.fillStyle = h.c;
      ctx.fillRect(rx, ry, span, 5);
      if (row < 8) {
        ctx.fillStyle = h.top;
        ctx.fillRect(rx + 2, ry, Math.max(0, span - 4), 2);
      }
    }
  }
  // Cute tiny distant Irish sheep specks & stone circle silhouette
  ctx.fillStyle = '#fff9e6';
  ctx.fillRect(baseX + 56, 178, 5, 3);
  ctx.fillRect(baseX + 66, 180, 5, 3);
  ctx.fillRect(baseX + 218, 166, 4, 3);
  // Distant miniature roundhouse on hill crest
  ctx.fillStyle = '#8b6a3c';
  ctx.fillRect(baseX + 236, 151, 14, 7);
  ctx.fillStyle = '#d4a64a';
  ctx.fillRect(baseX + 234, 148, 18, 4);
  ctx.fillRect(baseX + 238, 145, 10, 3);
  ctx.fillRect(baseX + 241, 143, 4, 2);
}

/** Draw sparkling animated river gaps behind foreground ground edges */
export function drawRivers(
  ctx: CanvasRenderingContext2D,
  gaps: RiverGap[],
  camX: number,
  time: number
) {
  const waterY = GROUND_Y + 14;
  for (const gap of gaps) {
    const sx = px(gap.x - camX);
    if (sx + gap.w < -16 || sx > GAME_WIDTH + 16) continue;

    // Deep river body
    ctx.fillStyle = '#1b6d96';
    ctx.fillRect(sx - 6, waterY, gap.w + 12, GAME_HEIGHT - waterY + 12);
    // Mid bright cyan band
    ctx.fillStyle = '#2d93bd';
    ctx.fillRect(sx - 6, waterY, gap.w + 12, 10);

    // Animated white-foam crest waves
    const waveShift = px(time * 24) % 16;
    for (let wx = -16; wx < gap.w + 20; wx += 16) {
      const rx = sx + wx + waveShift;
      if (rx < sx - 8 || rx > sx + gap.w + 6) continue;
      ctx.fillStyle = '#dff7ff';
      ctx.fillRect(rx, waterY - 1, 10, 3);
      ctx.fillStyle = '#9be0fa';
      ctx.fillRect(rx + 4, waterY + 12, 6, 2);
      ctx.fillRect(rx - 2, waterY + 24, 8, 2);
    }
  }
}

/** Draw mossy ground, stone ledges, basalt stepping stones, & moss bridges */
export function drawPlatform(
  ctx: CanvasRenderingContext2D,
  p: PlatformDef,
  camX: number
) {
  const x = px(p.x - camX);
  const y = px(p.y);
  if (x + p.w < -8 || x > GAME_WIDTH + 8) return;

  if (p.style === 'ground') {
    // Rich stone-earth cliff base
    ctx.fillStyle = '#6c492d';
    ctx.fillRect(x, y + 6, p.w, p.h - 6);

    // Carved cobblestone / earth texture pattern
    for (let row = 0; row < Math.ceil((p.h - 10) / 12); row++) {
      const ty = y + 10 + row * 12;
      const offset = row % 2 === 0 ? 0 : 8;
      for (let bx = x + offset; bx < x + p.w - 4; bx += 16) {
        ctx.fillStyle = row % 2 === 0 ? '#7d5636' : '#5f3f26';
        ctx.fillRect(bx, ty, 13, 9);
        ctx.fillStyle = '#926844';
        ctx.fillRect(bx, ty, 11, 2);
      }
    }

    // Side cliff dark pixel outline
    ctx.fillStyle = '#332114';
    ctx.fillRect(x, y + 6, 2, p.h - 6);
    ctx.fillRect(x + p.w - 2, y + 6, 2, p.h - 6);

    // Thick lush emerald moss cap (SMB3 chunky top)
    ctx.fillStyle = '#25612c';
    ctx.fillRect(x - 1, y, p.w + 2, 10);
    ctx.fillStyle = '#409e41';
    ctx.fillRect(x, y + 1, p.w, 6);
    ctx.fillStyle = '#7ad45a';
    ctx.fillRect(x + 2, y + 1, p.w - 4, 2);

    // Hanging scalloped grass tufts
    for (let gx = x + 4; gx < x + p.w - 8; gx += 12) {
      ctx.fillStyle = '#2e7d34';
      ctx.fillRect(gx, y + 8, 6, 4);
      ctx.fillStyle = '#4eb54a';
      ctx.fillRect(gx + 1, y + 7, 4, 3);
    }
    return;
  }

  if (p.style === 'basalt') {
    // Giant's Causeway hexagonal basalt column stepping stone!
    ctx.fillStyle = '#2d2d30';
    ctx.fillRect(x, y, p.w, p.h);

    // Faceted 3-tone vertical basalt ribs
    const leftW = px(p.w * 0.28);
    const midW = px(p.w * 0.42);
    ctx.fillStyle = '#6c7075';
    ctx.fillRect(x + 2, y + 4, leftW, p.h - 4);
    ctx.fillStyle = '#52565c';
    ctx.fillRect(x + 2 + leftW, y + 4, midW, p.h - 4);
    ctx.fillStyle = '#3c3f45';
    ctx.fillRect(x + 2 + leftW + midW, y + 4, Math.max(0, p.w - 4 - leftW - midW), p.h - 4);

    // Crisp hex top cap with tiny moss specks
    ctx.fillStyle = '#8b9096';
    ctx.fillRect(x + 2, y + 1, p.w - 4, 5);
    ctx.fillStyle = '#aab0b8';
    ctx.fillRect(x + 4, y + 1, p.w - 10, 2);
    ctx.fillStyle = '#469e47';
    ctx.fillRect(x + 3, y, 8, 3);
    ctx.fillRect(x + p.w - 10, y + 1, 6, 2);
    return;
  }

  if (p.style === 'moss_bridge') {
    // Timber & mossy ancient rope/stone ledge
    ctx.fillStyle = '#2c1e12';
    ctx.fillRect(x, y, p.w, p.h);
    ctx.fillStyle = '#8b5f35';
    ctx.fillRect(x + 2, y + 3, p.w - 4, p.h - 5);
    ctx.fillStyle = '#b07b47';
    ctx.fillRect(x + 2, y + 3, p.w - 4, 3);
    // Plank notches
    ctx.fillStyle = '#4a3119';
    for (let sx = x + 16; sx < x + p.w - 4; sx += 16) {
      ctx.fillRect(sx, y + 3, 2, p.h - 5);
    }
    // Thin moss lip on top
    ctx.fillStyle = '#4aa844';
    ctx.fillRect(x, y, p.w, 4);
    ctx.fillStyle = '#80d964';
    ctx.fillRect(x + 2, y, p.w - 4, 2);
    return;
  }

  // Carved brick/stone ledge
  ctx.fillStyle = '#2b241d';
  ctx.fillRect(x, y, p.w, p.h);
  ctx.fillStyle = '#8a8274';
  ctx.fillRect(x + 1, y + 2, p.w - 2, p.h - 4);
  for (let bx = x + 2; bx < x + p.w - 4; bx += 16) {
    ctx.fillStyle = '#a39b8c';
    ctx.fillRect(bx, y + 3, 13, 6);
    ctx.fillStyle = '#736c60';
    ctx.fillRect(bx + 1, y + 10, 13, 5);
  }
  ctx.fillStyle = '#439c42';
  ctx.fillRect(x, y, p.w, 4);
  ctx.fillStyle = '#7bd45b';
  ctx.fillRect(x + 2, y, p.w - 4, 2);
}

/** Draw environmental storytelling props (roundhouses, standing stones, oaks, bushes) */
export function drawDecor(
  ctx: CanvasRenderingContext2D,
  d: DecorDef,
  camX: number,
  time: number
) {
  const x = px(d.x - camX);
  const y = px(d.y);
  if (x < -90 || x > GAME_WIDTH + 90) return;

  switch (d.kind) {
    case 'bush':
      ctx.fillStyle = '#1f5928';
      ctx.fillRect(x, y - 10, 32, 10);
      ctx.fillRect(x + 6, y - 16, 20, 8);
      ctx.fillStyle = '#38913d';
      ctx.fillRect(x + 2, y - 9, 28, 7);
      ctx.fillRect(x + 8, y - 14, 16, 6);
      ctx.fillStyle = '#6bd15a';
      ctx.fillRect(x + 10, y - 13, 8, 3);
      ctx.fillRect(x + 4, y - 8, 6, 2);
      break;

    case 'flowers':
      ctx.fillStyle = '#2d7a36';
      ctx.fillRect(x, y - 4, 2, 4);
      ctx.fillRect(x + 8, y - 6, 2, 6);
      ctx.fillRect(x + 16, y - 5, 2, 5);
      ctx.fillStyle = '#fff59e';
      ctx.fillRect(x - 1, y - 6, 4, 3);
      ctx.fillRect(x + 15, y - 7, 4, 3);
      ctx.fillStyle = '#ff9cb5';
      ctx.fillRect(x + 7, y - 8, 4, 3);
      break;

    case 'sign_arrow':
      // Wooden direction sign pointing onward
      ctx.fillStyle = '#5c3c1e';
      ctx.fillRect(x + 6, y - 18, 4, 18);
      ctx.fillStyle = '#b5844a';
      ctx.fillRect(x, y - 20, 16, 9);
      ctx.fillStyle = '#2b1a0c';
      ctx.fillRect(x, y - 20, 16, 1);
      ctx.fillRect(x, y - 12, 16, 1);
      // Small bright arrow
      ctx.fillStyle = '#fff2be';
      ctx.fillRect(x + 3, y - 16, 8, 2);
      ctx.fillRect(x + 9, y - 18, 2, 6);
      ctx.fillRect(x + 11, y - 17, 2, 4);
      break;

    case 'standing_stone':
      // Mossy Ogham standing stone with faintly glowing golden carvings
      ctx.fillStyle = '#3d4240';
      ctx.fillRect(x, y - 34, 14, 34);
      ctx.fillRect(x + 2, y - 38, 10, 4);
      ctx.fillStyle = '#7c8480';
      ctx.fillRect(x + 2, y - 34, 9, 32);
      ctx.fillStyle = '#9aa39e';
      ctx.fillRect(x + 3, y - 36, 6, 3);
      // Ogham ticks
      ctx.fillStyle = Math.sin(time * 3 + d.x) > 0.2 ? '#ffe57a' : '#d4aa42';
      ctx.fillRect(x + 5, y - 28, 4, 2);
      ctx.fillRect(x + 6, y - 24, 5, 2);
      ctx.fillRect(x + 4, y - 20, 4, 2);
      ctx.fillRect(x + 6, y - 15, 3, 2);
      ctx.fillStyle = '#409e41';
      ctx.fillRect(x + 1, y - 38, 8, 3);
      break;

    case 'oak_tree':
      ctx.fillStyle = '#5c3b1e';
      ctx.fillRect(x + 14, y - 32, 10, 32);
      ctx.fillStyle = '#7a522e';
      ctx.fillRect(x + 15, y - 30, 4, 28);
      // Layered pixel oak canopy
      ctx.fillStyle = '#1e5726';
      ctx.fillRect(x, y - 50, 38, 22);
      ctx.fillRect(x + 6, y - 60, 26, 12);
      ctx.fillStyle = '#348c3b';
      ctx.fillRect(x + 2, y - 48, 34, 16);
      ctx.fillRect(x + 8, y - 58, 22, 12);
      ctx.fillStyle = '#62c454';
      ctx.fillRect(x + 10, y - 56, 12, 6);
      ctx.fillRect(x + 4, y - 46, 10, 5);
      break;

    case 'roundhouse':
      // Cozy Celtic thatched hut with warm curling smoke
      ctx.fillStyle = '#d9be90';
      ctx.fillRect(x + 8, y - 24, 48, 24);
      ctx.fillStyle = '#b09161';
      ctx.fillRect(x + 8, y - 24, 48, 3);
      // Wooden doorway
      ctx.fillStyle = '#4a2f16';
      ctx.fillRect(x + 26, y - 16, 12, 16);
      ctx.fillStyle = '#f4c64f';
      ctx.fillRect(x + 34, y - 9, 2, 2);
      // Conical thatched roof
      ctx.fillStyle = '#8a6226';
      ctx.fillRect(x, y - 28, 64, 5);
      ctx.fillStyle = '#c9983a';
      ctx.fillRect(x + 4, y - 34, 56, 7);
      ctx.fillRect(x + 10, y - 40, 44, 6);
      ctx.fillRect(x + 18, y - 45, 28, 5);
      ctx.fillRect(x + 26, y - 49, 12, 4);
      // Highlight streaks
      ctx.fillStyle = '#e5bd60';
      ctx.fillRect(x + 14, y - 38, 12, 2);
      ctx.fillRect(x + 22, y - 43, 10, 2);
      // Little smoke puff
      const smokeShift = px(Math.sin(time * 2.2) * 3);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.fillRect(x + 30 + smokeShift, y - 56, 6, 4);
      ctx.fillRect(x + 34 - smokeShift, y - 62, 5, 4);
      break;
  }
}

/** Draw bumpable carved stone "?" Rune Blocks & solid stone brick blocks */
export function drawBlock(
  ctx: CanvasRenderingContext2D,
  b: BlockDef,
  camX: number,
  time: number
) {
  const x = px(b.x - camX);
  const y = px(b.y + b.bumpOffset);
  if (x < -20 || x > GAME_WIDTH + 20) return;

  if (b.kind === 'brick') {
    ctx.fillStyle = '#2d1c0f';
    ctx.fillRect(x, y, 16, 16);
    ctx.fillStyle = '#a85a32';
    ctx.fillRect(x + 1, y + 1, 14, 14);
    ctx.fillStyle = '#c97647';
    ctx.fillRect(x + 1, y + 1, 14, 2);
    // Mortar lines
    ctx.fillStyle = '#472612';
    ctx.fillRect(x + 1, y + 7, 14, 2);
    ctx.fillRect(x + 7, y + 1, 2, 6);
    ctx.fillRect(x + 3, y + 9, 2, 6);
    ctx.fillRect(x + 11, y + 9, 2, 6);
    return;
  }

  if (b.used) {
    // Used weathered carved stone block
    ctx.fillStyle = '#2e2720';
    ctx.fillRect(x, y, 16, 16);
    ctx.fillStyle = '#786e60';
    ctx.fillRect(x + 1, y + 1, 14, 14);
    ctx.fillStyle = '#918778';
    ctx.fillRect(x + 2, y + 2, 12, 2);
    // Corner rivets
    ctx.fillStyle = '#474037';
    ctx.fillRect(x + 2, y + 2, 2, 2);
    ctx.fillRect(x + 12, y + 2, 2, 2);
    ctx.fillRect(x + 2, y + 12, 2, 2);
    ctx.fillRect(x + 12, y + 12, 2, 2);
    return;
  }

  // Active glowing "?" Rune Block (SMB3 warm gold-amber shimmer)
  const pulse = Math.floor(time * 5) % 4;
  const fillColors = ['#f5b82e', '#ffd44f', '#f5b82e', '#d9961e'];
  ctx.fillStyle = '#3b2408';
  ctx.fillRect(x, y, 16, 16);
  ctx.fillStyle = fillColors[pulse];
  ctx.fillRect(x + 1, y + 1, 14, 14);
  ctx.fillStyle = '#fff0a8';
  ctx.fillRect(x + 2, y + 2, 12, 2);
  ctx.fillRect(x + 2, y + 2, 2, 10);
  // Corner carved stone rivets
  ctx.fillStyle = '#6b420c';
  ctx.fillRect(x + 2, y + 2, 1, 1);
  ctx.fillRect(x + 13, y + 2, 1, 1);
  ctx.fillRect(x + 2, y + 13, 1, 1);
  ctx.fillRect(x + 13, y + 13, 1, 1);

  // Crisp pixel "?" rune with dark drop shadow
  const qColor = b.kind === 'rune_shamrock' && pulse === 1 ? '#1e7834' : '#ffffff';
  const drawQ = (ox: number, oy: number, c: string) => {
    ctx.fillStyle = c;
    ctx.fillRect(x + 5 + ox, y + 3 + oy, 6, 2);
    ctx.fillRect(x + 9 + ox, y + 5 + oy, 2, 2);
    ctx.fillRect(x + 7 + ox, y + 7 + oy, 4, 2);
    ctx.fillRect(x + 7 + ox, y + 9 + oy, 2, 1);
    ctx.fillRect(x + 7 + ox, y + 11 + oy, 2, 2);
  };
  drawQ(1, 1, '#5c3605');
  drawQ(0, 0, qColor);
}

/** Draw a gleaming pixel-art Golden Torc (ancient Irish curved neck ring!) */
export function drawGoldenTorc(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  centerY: number,
  scale = 1,
  spinPhase = 0
) {
  const s = scale;
  const wobble = Math.max(0.45, Math.abs(Math.cos(spinPhase)));
  const w = px(12 * s * wobble);
  const h = px(12 * s);
  const x = px(centerX - w / 2);
  const y = px(centerY - h / 2);

  // Dark outline ring
  ctx.fillStyle = '#5e3904';
  ctx.fillRect(x, y + px(1 * s), w, h - px(2 * s));
  ctx.fillRect(x + px(1 * s), y, Math.max(2, w - px(2 * s)), h);

  // Golden C-shaped torc body
  ctx.fillStyle = '#f5bf2e';
  ctx.fillRect(x + px(1 * s), y + px(2 * s), Math.max(2, w - px(2 * s)), h - px(4 * s));
  ctx.fillRect(x + px(2 * s), y + px(1 * s), Math.max(1, w - px(4 * s)), h - px(2 * s));

  // Hollow inner neck opening
  if (w > 6 * s) {
    ctx.fillStyle = '#73c5f0';
    ctx.fillRect(
      x + px(3 * s),
      y + px(3 * s),
      Math.max(1, w - px(6 * s)),
      h - px(6 * s)
    );
    // Open gap at top of torc with twin flared golden terminals!
    ctx.fillStyle = '#fff3ad';
    ctx.fillRect(x + px(2 * s), y, Math.max(1, px(2 * s)), Math.max(2, px(3 * s)));
    ctx.fillRect(x + w - px(4 * s), y, Math.max(1, px(2 * s)), Math.max(2, px(3 * s)));
  }

  // Bright gleam
  ctx.fillStyle = '#fff9cc';
  ctx.fillRect(x + px(1 * s), y + px(3 * s), Math.max(1, px(2 * s)), Math.max(2, px(3 * s)));
}

/** Draw a floating map torc */
export function drawTorcItem(
  ctx: CanvasRenderingContext2D,
  t: TorcDef,
  camX: number,
  time: number
) {
  if (t.collected) return;
  const x = t.x - camX;
  if (x < -20 || x > GAME_WIDTH + 20) return;
  const bob = Math.sin(time * 4 + t.phase) * 2.2;
  drawGoldenTorc(ctx, x, t.y + bob, 1.0, time * 2.6 + t.phase);
}

/** Draw glowing pixel-art Irish Shamrock power-up */
export function drawShamrock(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale = 1,
  glow = true,
  time = 0
) {
  const s = scale;
  if (glow) {
    const pulse = 0.25 + 0.16 * Math.sin(time * 8);
    ctx.fillStyle = `rgba(126, 255, 138, ${pulse.toFixed(2)})`;
    ctx.fillRect(px(cx - 9 * s), px(cy - 9 * s), px(18 * s), px(18 * s));
  }

  const leaf = (ox: number, oy: number) => {
    const lx = px(cx + ox * s);
    const ly = px(cy + oy * s);
    ctx.fillStyle = '#12421e';
    ctx.fillRect(lx - px(3 * s), ly - px(3 * s), px(6 * s), px(6 * s));
    ctx.fillStyle = '#2dc452';
    ctx.fillRect(lx - px(2 * s), ly - px(2 * s), px(4 * s), px(4 * s));
    ctx.fillStyle = '#9cfca8';
    ctx.fillRect(lx - px(1 * s), ly - px(2 * s), px(2 * s), px(1 * s));
  };

  // Stem
  ctx.fillStyle = '#12421e';
  ctx.fillRect(px(cx - 1 * s), px(cy + 1 * s), px(3 * s), px(6 * s));
  ctx.fillStyle = '#249c41';
  ctx.fillRect(px(cx), px(cy + 1 * s), px(1.5 * s), px(5 * s));

  // Three crisp emerald clover leaves
  leaf(0, -3.5);
  leaf(-3.5, 0.5);
  leaf(3.5, 0.5);

  // Bright gold center speck
  ctx.fillStyle = '#fff59c';
  ctx.fillRect(px(cx - 0.5 * s), px(cy - 0.5 * s), Math.max(1, px(1.8 * s)), Math.max(1, px(1.8 * s)));
}

/** Draw pixel-art High King's Crown (for Goal Roulette & victory) */
export function drawHighKingCrown(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale = 1
) {
  const s = scale;
  const x = px(cx - 8 * s);
  const y = px(cy - 6 * s);
  // Dark outline
  ctx.fillStyle = '#4a2b04';
  ctx.fillRect(x, y + px(4 * s), px(16 * s), px(8 * s));
  ctx.fillRect(x, y + px(1 * s), px(4 * s), px(4 * s));
  ctx.fillRect(x + px(6 * s), y, px(4 * s), px(5 * s));
  ctx.fillRect(x + px(12 * s), y + px(1 * s), px(4 * s), px(4 * s));
  // Rich gold fill
  ctx.fillStyle = '#f5bf2e';
  ctx.fillRect(x + px(1 * s), y + px(5 * s), px(14 * s), px(6 * s));
  ctx.fillRect(x + px(1 * s), y + px(2 * s), px(2 * s), px(4 * s));
  ctx.fillRect(x + px(7 * s), y + px(1 * s), px(2 * s), px(5 * s));
  ctx.fillRect(x + px(13 * s), y + px(2 * s), px(2 * s), px(4 * s));
  // Bright highlight rim
  ctx.fillStyle = '#fff4ad';
  ctx.fillRect(x + px(2 * s), y + px(6 * s), px(12 * s), px(2 * s));
  // Emerald, ruby, & sapphire royal jewels!
  ctx.fillStyle = '#1fb548';
  ctx.fillRect(x + px(7 * s), y + px(7 * s), px(2 * s), px(2 * s));
  ctx.fillStyle = '#d93829';
  ctx.fillRect(x + px(3 * s), y + px(7 * s), px(2 * s), px(2 * s));
  ctx.fillStyle = '#2979d9';
  ctx.fillRect(x + px(11 * s), y + px(7 * s), px(2 * s), px(2 * s));
}

/** Draw Iron Age Wild Boar & Rolling Boulder enemies */
export function drawEnemy(
  ctx: CanvasRenderingContext2D,
  e: EnemyDef,
  camX: number,
  time: number
) {
  if (!e.alive && e.squishTimer <= 0) return;
  const x = px(e.x - camX);
  const y = px(e.y);
  if (x + e.w < -24 || x > GAME_WIDTH + 24) return;

  if (e.kind === 'boar') {
    const facingRight = e.vx > 0;
    ctx.save();
    ctx.translate(x + e.w / 2, y + e.h);
    if (!e.alive) {
      // Cute squished stomp frame!
      ctx.scale(1.25, 0.42);
    } else if (!facingRight) {
      ctx.scale(-1, 1);
    }

    const stride = e.alive ? (Math.floor(time * 8 + e.x) % 2 === 0 ? 0 : 2) : 0;

    // Legs
    ctx.fillStyle = '#2e1c11';
    ctx.fillRect(-8 + stride, -4, 4, 4);
    ctx.fillRect(3 - stride, -4, 4, 4);

    // Chunky chestnut-brown boar body
    ctx.fillStyle = '#2b190f';
    ctx.fillRect(-11, -15, 22, 12);
    ctx.fillRect(-9, -17, 16, 3);
    ctx.fillStyle = '#6e4124';
    ctx.fillRect(-10, -14, 20, 10);
    ctx.fillRect(-8, -16, 14, 3);
    // Warm fur highlight + bristles
    ctx.fillStyle = '#8f5934';
    ctx.fillRect(-7, -14, 12, 4);
    ctx.fillStyle = '#3b2112';
    ctx.fillRect(-9, -18, 3, 3);
    ctx.fillRect(-4, -19, 3, 3);
    ctx.fillRect(1, -18, 3, 2);
    // Snout & curved white tusk
    ctx.fillStyle = '#b57b66';
    ctx.fillRect(9, -11, 4, 5);
    ctx.fillStyle = '#fff9eb';
    ctx.fillRect(10, -8, 3, 2);
    ctx.fillRect(12, -10, 2, 2);
    // Determined little eye
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(5, -13, 3, 3);
    ctx.fillStyle = '#1c120b';
    ctx.fillRect(6, -12, 2, 2);
    // Curly tail
    ctx.fillStyle = '#472816';
    ctx.fillRect(-13, -13, 3, 2);

    ctx.restore();
    return;
  }

  // Rolling mossy Iron Age stone boulder
  ctx.save();
  ctx.translate(x + e.w / 2, y + e.h / 2);
  if (!e.alive) {
    ctx.scale(1.2, 0.35);
  } else {
    ctx.rotate(e.angle);
  }

  // Outer carved circle silhouette
  ctx.fillStyle = '#2c2f33';
  ctx.fillRect(-9, -7, 18, 14);
  ctx.fillRect(-7, -9, 14, 18);
  // Granite body
  ctx.fillStyle = '#73787d';
  ctx.fillRect(-8, -6, 16, 12);
  ctx.fillRect(-6, -8, 12, 16);
  // Highlight edge
  ctx.fillStyle = '#9ea4aa';
  ctx.fillRect(-6, -7, 8, 4);
  ctx.fillRect(-7, -5, 4, 6);
  // Carved Celtic swirl dot pattern so rotation reads clearly
  ctx.fillStyle = '#43484d';
  ctx.fillRect(-2, -2, 4, 4);
  ctx.fillRect(3, -5, 3, 3);
  ctx.fillRect(-5, 3, 3, 3);
  // Moss speck
  ctx.fillStyle = '#469c42';
  ctx.fillRect(-5, -8, 5, 2);

  ctx.restore();
}

export interface PlayerDrawOptions {
  x: number;
  y: number;
  w: number;
  h: number;
  facing: 1 | -1;
  anim: 'idle' | 'run' | 'jump' | 'skid';
  powered: boolean;
  invulnTimer: number;
  time: number;
}

/** Draw our exact shared 20x24 cute NES red-haired Celtic girl sprite inside Celtic Dash! */
export function drawCelticGirl(
  ctx: CanvasRenderingContext2D,
  camX: number,
  p: PlayerDrawOptions
) {
  // Subtle blink during brief post-hit invincibility frames
  if (p.invulnTimer > 0 && Math.floor(p.invulnTimer * 16) % 2 === 0) {
    return;
  }

  const scale = p.powered ? 1.3 : 1.15;
  const drawW = SPRITE_W * scale;
  const drawH = SPRITE_H * scale;
  const centerX = p.x - camX + p.w / 2;
  const footY = p.y + p.h;
  const drawX = px(centerX - drawW / 2);
  const drawY = px(footY - drawH);

  // Soft glowing aura when Shamrock-powered (visual shield cue!)
  if (p.powered) {
    const pulse = 0.22 + 0.14 * Math.sin(p.time * 9);
    ctx.fillStyle = `rgba(116, 255, 134, ${pulse.toFixed(2)})`;
    ctx.fillRect(drawX - 2, drawY - 2, px(drawW) + 4, px(drawH) + 4);
  }

  let frame: GirlFrameName = 'idle0';
  if (p.anim === 'jump') {
    frame = 'jump';
  } else if (p.anim === 'skid') {
    frame = 'skid';
  } else if (p.anim === 'run') {
    const idx = Math.floor(p.time * 12) % 3;
    frame = idx === 0 ? 'run0' : idx === 1 ? 'run1' : 'run2';
  } else {
    frame = Math.floor(p.time * 2.8) % 2 === 0 ? 'idle0' : 'idle1';
  }

  drawNesGirlFrame(ctx, frame, drawX, drawY, scale, p.facing);

  // Tiny Shamrock emblem glint above beret when powered up
  if (p.powered) {
    ctx.fillStyle = '#7dff8e';
    ctx.fillRect(px(centerX + (p.facing === 1 ? 5 : -8)), drawY - 3, 2, 2);
    ctx.fillRect(px(centerX + (p.facing === 1 ? 7 : -10)), drawY - 2, 2, 2);
  }
}

/** Draw the classic SMB3 black-bordered Goal Roulette spinning Celtic symbol box! */
export function drawGoalRouletteBox(
  ctx: CanvasRenderingContext2D,
  box: GoalBoxDef,
  camX: number,
  currentSymbol: RoulettePrize,
  locked: boolean,
  time: number
) {
  const x = px(box.x - camX);
  const y = px(box.y);
  const s = box.size;
  if (x + s < -20 || x > GAME_WIDTH + 40) return;

  // Celebratory carved stone archway frame rising behind the Goal Box
  ctx.fillStyle = '#2f2b25';
  ctx.fillRect(x - 14, y + s - 4, 10, GROUND_Y - (y + s - 4));
  ctx.fillRect(x + s + 4, y + s - 4, 10, GROUND_Y - (y + s - 4));
  ctx.fillStyle = '#7f786c';
  ctx.fillRect(x - 12, y + s - 2, 6, GROUND_Y - (y + s - 2));
  ctx.fillRect(x + s + 6, y + s - 2, 6, GROUND_Y - (y + s - 2));

  // Grand Celtic Banner / Flagpole standing proudly at the finish line!
  const poleX = x + s + 22;
  const poleTop = 44;
  // Carved stone flagpole plinth on the ground
  ctx.fillStyle = '#1f1c18';
  ctx.fillRect(poleX - 7, GROUND_Y - 12, 18, 12);
  ctx.fillStyle = '#7d776a';
  ctx.fillRect(poleX - 5, GROUND_Y - 10, 14, 10);
  ctx.fillStyle = '#b4ad9c';
  ctx.fillRect(poleX - 4, GROUND_Y - 9, 5, 7);
  // Tall wooden & bronze pole shaft
  ctx.fillStyle = '#2b1b0e';
  ctx.fillRect(poleX, poleTop, 4, GROUND_Y - 12 - poleTop);
  ctx.fillStyle = '#c98f22';
  ctx.fillRect(poleX + 1, poleTop, 2, GROUND_Y - 12 - poleTop);
  // Golden sunburst finial orb atop the flagpole
  ctx.fillStyle = '#472a09';
  ctx.fillRect(poleX - 3, poleTop - 7, 10, 8);
  ctx.fillStyle = '#ffd44f';
  ctx.fillRect(poleX - 2, poleTop - 6, 8, 6);
  ctx.fillStyle = '#fff9d6';
  ctx.fillRect(poleX - 1, poleTop - 5, 3, 2);

  // Waving emerald-and-gold Celtic Banner fluttering from the flagpole
  const bannerDrop = locked ? 0 : 0;
  const wave1 = Math.round(Math.sin(time * 7) * 2);
  const wave2 = Math.round(Math.sin(time * 7 - 1.2) * 2.5);
  const byBase = poleTop + 4 + bannerDrop;
  // Banner segment 1 (near pole)
  ctx.fillStyle = '#113a1e';
  ctx.fillRect(poleX + 4, byBase - 1, 14, 24);
  ctx.fillStyle = '#008c32';
  ctx.fillRect(poleX + 4, byBase + 1, 14, 20);
  ctx.fillStyle = '#f8cc28';
  ctx.fillRect(poleX + 4, byBase + 1, 14, 2);
  ctx.fillRect(poleX + 4, byBase + 19, 14, 2);
  // Banner segment 2 (middle wave)
  ctx.fillStyle = '#113a1e';
  ctx.fillRect(poleX + 18, byBase - 1 + wave1, 14, 24);
  ctx.fillStyle = '#00a83e';
  ctx.fillRect(poleX + 18, byBase + 1 + wave1, 14, 20);
  ctx.fillStyle = '#f8cc28';
  ctx.fillRect(poleX + 18, byBase + 1 + wave1, 14, 2);
  ctx.fillRect(poleX + 18, byBase + 19 + wave1, 14, 2);
  // Banner segment 3 (fluttering swallowtail tip)
  ctx.fillStyle = '#113a1e';
  ctx.fillRect(poleX + 32, byBase + 1 + wave2, 10, 20);
  ctx.fillStyle = '#008c32';
  ctx.fillRect(poleX + 32, byBase + 3 + wave2, 8, 16);
  ctx.fillStyle = '#f8cc28';
  ctx.fillRect(poleX + 32, byBase + 3 + wave2, 8, 2);
  ctx.fillRect(poleX + 32, byBase + 17 + wave2, 8, 2);
  // Golden Celtic knot diamond emblem on the banner
  ctx.fillStyle = '#fff5b8';
  ctx.fillRect(poleX + 15, byBase + 8 + Math.round(wave1 * 0.5), 6, 6);
  ctx.fillStyle = '#007c2c';
  ctx.fillRect(poleX + 17, byBase + 10 + Math.round(wave1 * 0.5), 2, 2);

  // Soft pulsing golden aura so pupils immediately spot the finale target
  const glowPad = locked ? 8 : px(3 + Math.sin(time * 7) * 2.5);
  ctx.fillStyle = locked ? 'rgba(255, 224, 102, 0.52)' : 'rgba(255, 224, 102, 0.28)';
  ctx.fillRect(x - glowPad, y - glowPad, s + glowPad * 2, s + glowPad * 2);

  // Classic SMB3 thick black outer border & crisp white square center!
  ctx.fillStyle = '#121212';
  ctx.fillRect(x, y, s, s);
  ctx.fillStyle = locked ? '#fff6cf' : '#ffffff';
  ctx.fillRect(x + 4, y + 4, s - 8, s - 8);

  // Subtle corner pixel rivets inside border
  ctx.fillStyle = locked ? '#f5bf2e' : '#555555';
  ctx.fillRect(x + 2, y + 2, 2, 2);
  ctx.fillRect(x + s - 4, y + 2, 2, 2);
  ctx.fillRect(x + 2, y + s - 4, 2, 2);
  ctx.fillRect(x + s - 4, y + s - 4, 2, 2);

  // Crisp pixel symbol inside
  const cx = x + s / 2;
  const cy = y + s / 2;
  if (currentSymbol === 'torc') {
    drawGoldenTorc(ctx, cx, cy, 1.9, 0);
  } else if (currentSymbol === 'shamrock') {
    drawShamrock(ctx, cx, cy, 1.9, false, time);
  } else {
    drawHighKingCrown(ctx, cx, cy, 1.65);
  }

  // Tiny cheerful bouncing "JUMP!" indicator chevron right beneath before hit
  if (!locked) {
    const by = px(y + s + 10 + Math.sin(time * 7) * 3);
    ctx.fillStyle = '#ffd44f';
    ctx.fillRect(cx - 2, by, 4, 6);
    ctx.fillRect(cx - 4, by + 2, 8, 2);
    ctx.fillRect(cx - 6, by + 4, 12, 2);
  }
}
