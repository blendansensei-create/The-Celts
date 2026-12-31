/**
 * Procedural 16-bit pixel-art tile textures, mossy cobblestone walls with 6px drop shadows,
 * warm flickering torchlight pools, animated pixel ocean waves, and soft oval ground shadows
 * for all 12 top-down RPG rooms (pre-cached as CanvasPatterns for silky 60fps rendering).
 */

export type FloorTileKind =
  | 'grass'
  | 'forestGrass'
  | 'cliffGrass'
  | 'earthFloor'
  | 'tombFloor'
  | 'cavernFloor'
  | 'limestoneFloor'
  | 'screePath'
  | 'dirtPath';

export type WallStyle = 'mossy' | 'tomb' | 'cavern' | 'limestone' | 'timber' | 'scree';

const patternCache = new WeakMap<CanvasRenderingContext2D, Partial<Record<FloorTileKind, CanvasPattern | null>>>();

function makeTileCanvas(size: number, draw: (c: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const tile = document.createElement('canvas');
  tile.width = size;
  tile.height = size;
  const c = tile.getContext('2d');
  if (c) {
    c.imageSmoothingEnabled = false;
    draw(c);
  }
  return tile;
}

function buildFloorTile(kind: FloorTileKind): HTMLCanvasElement {
  if (kind === 'grass') {
    return makeTileCanvas(32, (c) => {
      c.fillStyle = '#3b873c';
      c.fillRect(0, 0, 32, 32);
      // Subtle pixel turf variation patches
      c.fillStyle = '#337836';
      c.fillRect(0, 0, 16, 16);
      c.fillRect(16, 16, 16, 16);
      c.fillStyle = '#439642';
      c.fillRect(2, 18, 12, 10);
      c.fillRect(18, 2, 12, 10);
      // Crisp 16-bit grass blade tufts
      c.fillStyle = '#245c27';
      const darkBlades = [
        [4, 6], [5, 5], [14, 12], [22, 7], [23, 6], [8, 24], [26, 22], [19, 28],
      ];
      for (const [bx, by] of darkBlades) c.fillRect(bx, by, 1, 3);
      c.fillStyle = '#5eb854';
      const lightBlades = [
        [5, 6], [6, 5], [15, 11], [23, 7], [24, 6], [9, 23], [27, 21], [20, 27], [11, 4], [3, 19],
      ];
      for (const [bx, by] of lightBlades) c.fillRect(bx, by, 1, 2);
      // Tiny earth pebbles & clover highlights
      c.fillStyle = '#9aa08c';
      c.fillRect(12, 20, 2, 2);
      c.fillStyle = '#6c7364';
      c.fillRect(12, 21, 2, 1);
      c.fillStyle = '#80c965';
      c.fillRect(27, 11, 2, 1);
      c.fillRect(28, 10, 1, 3);
    });
  }

  if (kind === 'forestGrass') {
    return makeTileCanvas(32, (c) => {
      c.fillStyle = '#2a6b34';
      c.fillRect(0, 0, 32, 32);
      c.fillStyle = '#235c2c';
      c.fillRect(0, 14, 16, 18);
      c.fillRect(16, 0, 16, 14);
      // Mossy tufts & blades
      c.fillStyle = '#3c8c42';
      for (const [x, y] of [[3, 5], [11, 18], [21, 9], [27, 24], [7, 28], [18, 22]]) {
        c.fillRect(x, y, 2, 2);
        c.fillRect(x + 1, y - 1, 1, 2);
      }
      c.fillStyle = '#194520';
      for (const [x, y] of [[4, 8], [16, 14], [24, 18], [9, 24]]) {
        c.fillRect(x, y, 2, 1);
      }
      // Tiny fallen golden oak leaf & forest pebble
      c.fillStyle = '#c49a3c';
      c.fillRect(13, 7, 2, 2);
      c.fillStyle = '#788078';
      c.fillRect(25, 4, 2, 2);
    });
  }

  if (kind === 'cliffGrass') {
    return makeTileCanvas(32, (c) => {
      c.fillStyle = '#488240';
      c.fillRect(0, 0, 32, 32);
      c.fillStyle = '#3d7038';
      c.fillRect(0, 0, 16, 16);
      c.fillRect(16, 16, 16, 16);
      // Wind-swept coastal grass streaks
      c.fillStyle = '#65a654';
      for (const [x, y] of [[2, 6], [18, 9], [6, 22], [22, 26], [12, 14]]) {
        c.fillRect(x, y, 4, 1);
        c.fillRect(x + 1, y - 1, 2, 1);
      }
      // Embedded grey Aran limestone pebbles
      c.fillStyle = '#6a7278';
      c.fillRect(20, 4, 4, 3);
      c.fillStyle = '#9aa3ab';
      c.fillRect(20, 4, 3, 1);
      c.fillStyle = '#737c82';
      c.fillRect(5, 16, 3, 2);
      c.fillStyle = '#a4aeb5';
      c.fillRect(5, 16, 2, 1);
    });
  }

  if (kind === 'earthFloor') {
    return makeTileCanvas(32, (c) => {
      // Warm packed clay & woven rush-mat roundhouse floor
      c.fillStyle = '#5e3f24';
      c.fillRect(0, 0, 32, 32);
      c.fillStyle = '#52361e';
      c.fillRect(0, 0, 16, 16);
      c.fillRect(16, 16, 16, 16);
      // Subtle woven straw/rush flecks & hearth earth grain
      c.fillStyle = '#785330';
      for (const [x, y] of [[3, 4], [19, 6], [10, 13], [24, 18], [5, 25], [16, 28]]) {
        c.fillRect(x, y, 5, 2);
      }
      c.fillStyle = '#946b3e';
      c.fillRect(4, 4, 3, 1);
      c.fillRect(20, 6, 3, 1);
      c.fillRect(6, 25, 3, 1);
      // Tiny pebbles
      c.fillStyle = '#3d2614';
      c.fillRect(14, 9, 2, 2);
      c.fillRect(27, 24, 2, 2);
    });
  }

  if (kind === 'tombFloor') {
    return makeTileCanvas(32, (c) => {
      // Cracked ancient stone tomb flagstones (Newgrange)
      c.fillStyle = '#1b191c';
      c.fillRect(0, 0, 32, 32);
      const stones: Array<[number, number, number, number, string]> = [
        [1, 1, 14, 14, '#2c292b'],
        [17, 1, 14, 14, '#332f31'],
        [1, 17, 10, 14, '#302c2e'],
        [13, 17, 18, 14, '#2a272a'],
      ];
      for (const [x, y, w, h, col] of stones) {
        c.fillStyle = col;
        c.fillRect(x, y, w, h);
        // Subtle bevel highlight on top-left stone edge
        c.fillStyle = '#423e40';
        c.fillRect(x, y, w - 1, 1);
        c.fillRect(x, y, 1, h - 1);
        // Subtle inner stone shadow on bottom-right
        c.fillStyle = '#201d20';
        c.fillRect(x, y + h - 1, w, 1);
      }
      // Fine jagged crack lines across flagstones
      c.fillStyle = '#151316';
      c.fillRect(6, 5, 1, 4);
      c.fillRect(7, 8, 3, 1);
      c.fillRect(21, 21, 4, 1);
      c.fillRect(24, 22, 1, 3);
      // Tiny damp moss fleck in mortar joint
      c.fillStyle = '#304a32';
      c.fillRect(15, 15, 3, 2);
    });
  }

  if (kind === 'cavernFloor') {
    return makeTileCanvas(32, (c) => {
      // Cracked Samhain underground slate (Rathcroghan)
      c.fillStyle = '#16111f';
      c.fillRect(0, 0, 32, 32);
      const stones: Array<[number, number, number, number, string]> = [
        [1, 1, 15, 13, '#282036'],
        [18, 1, 13, 15, '#2f2640'],
        [1, 16, 13, 15, '#2b223b'],
        [16, 18, 15, 13, '#241c30'],
      ];
      for (const [x, y, w, h, col] of stones) {
        c.fillStyle = col;
        c.fillRect(x, y, w, h);
        c.fillStyle = '#3c3152';
        c.fillRect(x, y, w - 1, 1);
      }
      // Stone cracks & faint mineral glint
      c.fillStyle = '#120d1a';
      c.fillRect(7, 4, 2, 1);
      c.fillRect(8, 5, 1, 4);
      c.fillRect(22, 22, 3, 1);
      c.fillStyle = '#5c497a';
      c.fillRect(21, 7, 2, 1);
    });
  }

  if (kind === 'limestoneFloor') {
    return makeTileCanvas(32, (c) => {
      // Dressed sunlit Cashel limestone courtyard flagstones
      c.fillStyle = '#8b959e';
      c.fillRect(0, 0, 32, 32);
      const slabs: Array<[number, number, number, number, string]> = [
        [1, 1, 14, 14, '#c7d0d9'],
        [17, 1, 14, 14, '#bac4ce'],
        [1, 17, 18, 14, '#c1cbd4'],
        [21, 17, 10, 14, '#cdd6de'],
      ];
      for (const [x, y, w, h, col] of slabs) {
        c.fillStyle = col;
        c.fillRect(x, y, w, h);
        c.fillStyle = '#e0e7ed';
        c.fillRect(x, y, w - 1, 1);
        c.fillRect(x, y, 1, h - 1);
        c.fillStyle = '#9ea9b3';
        c.fillRect(x, y + h - 1, w, 1);
      }
      // Tiny weathered crack & grass tuft in corner seam
      c.fillStyle = '#7e8891';
      c.fillRect(8, 22, 3, 1);
      c.fillRect(10, 23, 1, 2);
      c.fillStyle = '#4f8c45';
      c.fillRect(15, 15, 2, 2);
    });
  }

  if (kind === 'screePath') {
    return makeTileCanvas(32, (c) => {
      // Croagh Patrick rocky quartz scree footpath
      c.fillStyle = '#7f7669';
      c.fillRect(0, 0, 32, 32);
      c.fillStyle = '#736a5e';
      c.fillRect(0, 0, 16, 16);
      c.fillRect(16, 16, 16, 16);
      // Multi-tone gravel pebbles
      const pebbles: Array<[number, number, number, number, string, string]> = [
        [3, 4, 4, 3, '#9c9385', '#bfb6a6'],
        [19, 7, 5, 3, '#696157', '#8c8376'],
        [10, 16, 4, 3, '#a69d8f', '#d1c9ba'],
        [23, 21, 5, 3, '#635b52', '#8a8073'],
        [5, 26, 3, 2, '#999082', '#bab0a0'],
      ];
      for (const [x, y, w, h, body, hi] of pebbles) {
        c.fillStyle = '#4d463e';
        c.fillRect(x, y + h, w, 1);
        c.fillStyle = body;
        c.fillRect(x, y, w, h);
        c.fillStyle = hi;
        c.fillRect(x, y, w - 1, 1);
      }
    });
  }

  // 'dirtPath'
  return makeTileCanvas(32, (c) => {
    c.fillStyle = '#b89a60';
    c.fillRect(0, 0, 32, 32);
    c.fillStyle = '#a88a50';
    c.fillRect(2, 6, 8, 4);
    c.fillRect(18, 18, 10, 4);
    c.fillStyle = '#cfb378';
    c.fillRect(4, 5, 5, 2);
    c.fillRect(20, 17, 6, 2);
    c.fillStyle = '#876d3b';
    c.fillRect(12, 12, 2, 2);
    c.fillRect(26, 6, 2, 2);
    c.fillRect(7, 25, 2, 2);
  });
}

export function fillTiledFloor(
  ctx: CanvasRenderingContext2D,
  kind: FloorTileKind,
  x: number,
  y: number,
  w: number,
  h: number
) {
  let cache = patternCache.get(ctx);
  if (!cache) {
    cache = {};
    patternCache.set(ctx, cache);
  }
  let pat = cache[kind];
  if (pat === undefined) {
    const tile = buildFloorTile(kind);
    pat = ctx.createPattern(tile, 'repeat');
    cache[kind] = pat;
  }
  if (pat) {
    ctx.fillStyle = pat;
  } else {
    ctx.fillStyle = '#3b873c';
  }
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

/**
 * Renders a 16-bit mossy cobblestone / dressed stone / timber wall block
 * with crisp 1px dark outline, staggered stone courses, organic moss tufts,
 * and a rich 6px bottom drop shadow cast onto the floor below.
 */
export function drawCobbleWall(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  style: WallStyle = 'mossy',
  castShadow = true
) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  const rw = Math.round(w);
  const rh = Math.round(h);
  if (rw <= 0 || rh <= 0) return;

  // 6px bottom drop shadow cast onto floor beneath wall
  if (castShadow && rh >= 8) {
    ctx.fillStyle = 'rgba(6, 10, 14, 0.42)';
    ctx.fillRect(rx + 1, ry + rh, Math.max(0, rw - 2), 4);
    ctx.fillStyle = 'rgba(6, 10, 14, 0.22)';
    ctx.fillRect(rx + 2, ry + rh + 4, Math.max(0, rw - 4), 2);
  }

  const palettes: Record<
    WallStyle,
    { outline: string; mortar: string; stoneA: string; stoneB: string; hi: string; shade: string; moss: string }
  > = {
    mossy: {
      outline: '#161a1c',
      mortar: '#343a3d',
      stoneA: '#7a8388',
      stoneB: '#697278',
      hi: '#adb7bd',
      shade: '#4c5459',
      moss: '#3c9142',
    },
    tomb: {
      outline: '#111014',
      mortar: '#2b2826',
      stoneA: '#615b53',
      stoneB: '#524d46',
      hi: '#8a8378',
      shade: '#3b3732',
      moss: '#346e38',
    },
    cavern: {
      outline: '#0d0914',
      mortar: '#241c33',
      stoneA: '#4d3f63',
      stoneB: '#403354',
      hi: '#6e5c8a',
      shade: '#2f2540',
      moss: '#5c4680',
    },
    limestone: {
      outline: '#1c2329',
      mortar: '#4a545e',
      stoneA: '#97a3ad',
      stoneB: '#85919c',
      hi: '#d4dde6',
      shade: '#636e78',
      moss: '#488c44',
    },
    timber: {
      outline: '#1c1006',
      mortar: '#3d2410',
      stoneA: '#855326',
      stoneB: '#73451d',
      hi: '#b5783d',
      shade: '#543214',
      moss: '#3d7d34',
    },
    scree: {
      outline: '#1a1613',
      mortar: '#38322c',
      stoneA: '#6e6459',
      stoneB: '#5e554c',
      hi: '#9e9386',
      shade: '#474039',
      moss: '#4f7d3d',
    },
  };

  const p = palettes[style];

  // Crisp outer 1px outline & mortar fill
  ctx.fillStyle = p.outline;
  ctx.fillRect(rx, ry, rw, rh);
  if (rw <= 2 || rh <= 2) return;

  ctx.fillStyle = p.mortar;
  ctx.fillRect(rx + 1, ry + 1, rw - 2, rh - 2);

  // Tiled staggered cobblestone / masonry courses
  const rowH = 8;
  const colW = 14;
  let rowIdx = 0;
  for (let py = ry + 1; py < ry + rh - 1; py += rowH) {
    const segH = Math.min(rowH - 1, ry + rh - 1 - py);
    if (segH <= 1) break;
    const offset = rowIdx % 2 === 0 ? 0 : 7;
    for (let px = rx + 1 - offset; px < rx + rw - 1; px += colW) {
      const sx = Math.max(rx + 1, px);
      const ex = Math.min(rx + rw - 1, px + colW - 1);
      const sw = ex - sx;
      if (sw <= 1) continue;
      const hash = ((sx * 7 + py * 13) >>> 0) % 5;
      ctx.fillStyle = hash < 3 ? p.stoneA : p.stoneB;
      ctx.fillRect(sx, py, sw, segH);
      // Top bevel highlight
      ctx.fillStyle = p.hi;
      ctx.fillRect(sx, py, sw, 1);
      // Bottom stone shade
      if (segH >= 4) {
        ctx.fillStyle = p.shade;
        ctx.fillRect(sx, py + segH - 1, sw, 1);
      }
      // Organic pixel moss tufts on top edge stones
      if (rowIdx === 0 && hash === 0 && sw >= 6) {
        ctx.fillStyle = p.moss;
        ctx.fillRect(sx + 1, py, Math.min(5, sw - 2), 2);
        ctx.fillRect(sx + 2, py + 2, 2, 1);
      }
    }
    rowIdx += 1;
  }
}

/**
 * Multi-layer animated 16-bit ocean waves with deep troughs, curling white foam crests,
 * and sunlit cyan sparkles.
 */
export function drawAnimatedPixelWaves(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  time: number
) {
  const rx = Math.round(x);
  const ry = Math.round(y);
  ctx.fillStyle = '#0e4770';
  ctx.fillRect(rx, ry, w, h);

  // Deep horizontal depth bands
  ctx.fillStyle = '#145a8c';
  for (let py = ry; py < ry + h; py += 16) {
    ctx.fillRect(rx, py, w, 8);
  }

  // Scrolling 16-bit cresting waves + white foam curls
  const shift1 = Math.round(time * 20) % 28;
  const shift2 = Math.round(time * 12) % 28;
  for (let row = 0; row * 18 < h + 18; row++) {
    const wy = ry + 6 + row * 18;
    const shift = row % 2 === 0 ? shift1 : 28 - shift2;
    for (let wx = rx - 28; wx < rx + w + 28; wx += 28) {
      const px = wx + shift + (row % 2) * 10;
      // Wave trough shadow
      ctx.fillStyle = '#0b3859';
      ctx.fillRect(px + 2, wy + 4, 12, 2);
      // Mid-teal crest body
      ctx.fillStyle = '#2584ba';
      ctx.fillRect(px, wy + 1, 14, 3);
      ctx.fillRect(px + 3, wy, 8, 2);
      // Crisp white foam cap
      ctx.fillStyle = '#dff7ff';
      ctx.fillRect(px + 3, wy - 1, 6, 2);
      ctx.fillRect(px + 10, wy, 2, 1);
      // Sparkling pixel glint
      if ((row + Math.floor(time * 3 + wx / 28)) % 3 === 0) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(px + 5, wy - 1, 2, 1);
      }
    }
  }
}

/**
 * Flickering stepped pixel warm torchlight pool (golden-amber or violet Samhain glow)
 * to bring cracked tomb & cavern floors alive.
 */
export function drawTorchlightPool(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  time: number,
  seed: number,
  tint: 'warm' | 'samhain' = 'warm'
) {
  const pulse = Math.sin(time * 7.5 + seed * 1.9) * 2.5 + Math.sin(time * 13 + seed) * 1.2;
  const rOuter = Math.round(28 + pulse);
  const rMid = Math.round(18 + pulse * 0.7);
  const rInner = Math.round(9 + pulse * 0.4);
  const x = Math.round(cx);
  const y = Math.round(cy);

  ctx.save();
  if (tint === 'warm') {
    ctx.fillStyle = 'rgba(255, 168, 48, 0.11)';
    ctx.beginPath();
    ctx.ellipse(x, y, rOuter, Math.round(rOuter * 0.8), 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 198, 72, 0.16)';
    ctx.beginPath();
    ctx.ellipse(x, y, rMid, Math.round(rMid * 0.8), 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255, 236, 148, 0.18)';
    ctx.beginPath();
    ctx.ellipse(x, y, rInner, Math.round(rInner * 0.8), 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = 'rgba(176, 114, 255, 0.13)';
    ctx.beginPath();
    ctx.ellipse(x, y, rOuter, Math.round(rOuter * 0.8), 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(218, 162, 255, 0.18)';
    ctx.beginPath();
    ctx.ellipse(x, y, rMid, Math.round(rMid * 0.8), 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Soft, grounded oval pixel shadow placed beneath characters, NPCs, boars, bosses, and tablets.
 */
export function drawOvalShadow(
  ctx: CanvasRenderingContext2D,
  cx: number,
  footY: number,
  rx: number,
  ry: number
) {
  const x = Math.round(cx);
  const y = Math.round(footY);
  const w = Math.max(3, Math.round(rx));
  const h = Math.max(2, Math.round(ry));
  ctx.fillStyle = 'rgba(8, 12, 16, 0.42)';
  ctx.fillRect(x - w + 1, y - h + 1, (w - 1) * 2, (h - 1) * 2);
  ctx.fillRect(x - w, y - Math.max(1, h - 2), w * 2, Math.max(2, (h - 2) * 2));
  ctx.fillStyle = 'rgba(8, 12, 16, 0.22)';
  ctx.fillRect(x - w + 2, y - h, (w - 2) * 2, h * 2);
}
