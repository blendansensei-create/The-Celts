import * as THREE from 'three';

export interface ProceduralTexturePair {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

export type RoundhouseItemId =
  | 'copper_ore'
  | 'tin_ingot'
  | 'oats_sheaf'
  | 'potatoes'
  | 'gold_coin'
  | 'corn_cob';

export interface RoundhouseTextureLibrary {
  wattleDaub: ProceduralTexturePair;
  thatch: ProceduralTexturePair;
  timber: ProceduralTexturePair;
  earthFloor: ProceduralTexturePair;
  grass: ProceduralTexturePair;
  hearthStone: ProceduralTexturePair;
  shield: ProceduralTexturePair;
  tablet: ProceduralTexturePair & { emissiveMap: THREE.CanvasTexture };
  blacksmithSprite: THREE.CanvasTexture;
  cookSprite: THREE.CanvasTexture;
  itemSprites: Record<RoundhouseItemId, THREE.CanvasTexture>;
  emberParticle: THREE.CanvasTexture;
  smokeParticle: THREE.CanvasTexture;
  dispose: () => void;
}

function createRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeCanvas(w: number, h = w): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finishTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
  wrap = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = wrap ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, Math.max(1, anisotropy));
  tex.needsUpdate = true;
  return tex;
}

function finishPixelSprite(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

/** 1. Wattle-and-Daub Plaster (warm hand-troweled clay plaster with woven hazel reeds showing in worn patches) */
function buildWattleDaubTextures(anisotropy: number): ProceduralTexturePair {
  const size = 512;
  const [cCol, ctxCol] = makeCanvas(size);
  const [cBump, ctxBump] = makeCanvas(size);
  const rng = createRng(19023);

  ctxCol.fillStyle = '#cbb38a';
  ctxCol.fillRect(0, 0, size, size);
  ctxBump.fillStyle = '#a4a4a4';
  ctxBump.fillRect(0, 0, size, size);

  // Hand-troweled lime/clay plaster swirls & warm ochre dappling
  for (let i = 0; i < 260; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 18 + rng() * 54;
    const warm = Math.floor(172 + rng() * 44);
    ctxCol.fillStyle = `rgba(${warm + 18}, ${warm}, ${warm - 36}, 0.22)`;
    ctxCol.beginPath();
    ctxCol.arc(x, y, r, 0, Math.PI * 2);
    ctxCol.fill();

    const bv = Math.floor(120 + rng() * 88);
    ctxBump.fillStyle = `rgba(${bv}, ${bv}, ${bv}, 0.18)`;
    ctxBump.beginPath();
    ctxBump.arc(x, y, r, 0, Math.PI * 2);
    ctxBump.fill();
  }

  // Subtle embedded straw bits inside daub clay
  for (let i = 0; i < 420; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const len = 6 + rng() * 14;
    const ang = rng() * Math.PI;
    ctxCol.strokeStyle = rng() > 0.4 ? 'rgba(138, 112, 62, 0.42)' : 'rgba(222, 200, 144, 0.35)';
    ctxCol.lineWidth = 1.4;
    ctxCol.beginPath();
    ctxCol.moveTo(x, y);
    ctxCol.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctxCol.stroke();
  }

  // Two weathered patches revealing woven hazel wattle sticks underneath!
  const patches = [
    { x: 118, y: 310, rx: 56, ry: 42 },
    { x: 378, y: 170, rx: 48, ry: 36 },
  ];
  for (const p of patches) {
    ctxCol.save();
    ctxCol.beginPath();
    ctxCol.ellipse(p.x, p.y, p.rx, p.ry, 0.12, 0, Math.PI * 2);
    ctxCol.clip();
    ctxCol.fillStyle = '#5c4026';
    ctxCol.fillRect(p.x - p.rx, p.y - p.ry, p.rx * 2, p.ry * 2);
    for (let wy = p.y - p.ry; wy < p.y + p.ry; wy += 9) {
      ctxCol.fillStyle = '#8b633a';
      ctxCol.fillRect(p.x - p.rx, wy, p.rx * 2, 5);
      ctxCol.fillStyle = '#3d2815';
      ctxCol.fillRect(p.x - p.rx, wy + 5, p.rx * 2, 3);
    }
    ctxCol.restore();

    ctxBump.save();
    ctxBump.beginPath();
    ctxBump.ellipse(p.x, p.y, p.rx, p.ry, 0.12, 0, Math.PI * 2);
    ctxBump.clip();
    ctxBump.fillStyle = '#363636';
    ctxBump.fillRect(p.x - p.rx, p.y - p.ry, p.rx * 2, p.ry * 2);
    for (let wy = p.y - p.ry; wy < p.y + p.ry; wy += 9) {
      ctxBump.fillStyle = '#7c7c7c';
      ctxBump.fillRect(p.x - p.rx, wy, p.rx * 2, 5);
    }
    ctxBump.restore();
  }

  // Slight hearth soot darkening near top + earth dampness near bottom
  const topGrad = ctxCol.createLinearGradient(0, 0, 0, 120);
  topGrad.addColorStop(0, 'rgba(38, 28, 18, 0.42)');
  topGrad.addColorStop(1, 'rgba(38, 28, 18, 0)');
  ctxCol.fillStyle = topGrad;
  ctxCol.fillRect(0, 0, size, 120);

  const botGrad = ctxCol.createLinearGradient(0, size - 95, 0, size);
  botGrad.addColorStop(0, 'rgba(64, 52, 34, 0)');
  botGrad.addColorStop(1, 'rgba(56, 44, 28, 0.48)');
  ctxCol.fillStyle = botGrad;
  ctxCol.fillRect(0, size - 95, size, 95);

  return {
    map: finishTexture(cCol, true, anisotropy, 1, 1, true),
    bumpMap: finishTexture(cBump, false, anisotropy, 1, 1, true),
  };
}

/** 2. Conical Thatched Roof (layered bundled golden-brown reeds & straw courses) */
function buildThatchTextures(anisotropy: number): ProceduralTexturePair {
  const size = 512;
  const [cCol, ctxCol] = makeCanvas(size);
  const [cBump, ctxBump] = makeCanvas(size);
  const rng = createRng(41107);

  ctxCol.fillStyle = '#8b6830';
  ctxCol.fillRect(0, 0, size, size);
  ctxBump.fillStyle = '#606060';
  ctxBump.fillRect(0, 0, size, size);

  // Overlapping horizontal thatch courses with dense vertical straw fibers
  const courses = 8;
  const courseH = size / courses;
  for (let c = 0; c < courses; c++) {
    const yTop = c * courseH;
    // Deep shadow beneath each layered bundle ledge
    ctxCol.fillStyle = 'rgba(36, 24, 10, 0.58)';
    ctxCol.fillRect(0, yTop + courseH - 9, size, 9);
    ctxBump.fillStyle = '#1d1d1d';
    ctxBump.fillRect(0, yTop + courseH - 10, size, 10);

    for (let s = 0; s < 580; s++) {
      const x = rng() * size;
      const y = yTop + rng() * (courseH - 4);
      const len = 14 + rng() * (courseH * 0.75);
      const sway = (rng() - 0.5) * 6;
      const tone = Math.floor(132 + rng() * 76);

      ctxCol.strokeStyle = `rgb(${Math.min(245, tone + 28)}, ${Math.min(215, tone - 2)}, ${Math.max(24, tone - 68)})`;
      ctxCol.lineWidth = 1.6 + rng() * 1.8;
      ctxCol.beginPath();
      ctxCol.moveTo(x, y);
      ctxCol.lineTo(x + sway, Math.min(yTop + courseH, y + len));
      ctxCol.stroke();

      const bv = Math.floor(95 + rng() * 145);
      ctxBump.strokeStyle = `rgb(${bv},${bv},${bv})`;
      ctxBump.lineWidth = 1.8;
      ctxBump.beginPath();
      ctxBump.moveTo(x, y);
      ctxBump.lineTo(x + sway, Math.min(yTop + courseH, y + len));
      ctxBump.stroke();
    }
  }

  return {
    map: finishTexture(cCol, true, anisotropy, 6, 3, true),
    bumpMap: finishTexture(cBump, false, anisotropy, 6, 3, true),
  };
}

/** 3. Aged Irish Oak Timber Grain (posts, rafters, benches, doorframes, crates) */
function buildTimberTextures(anisotropy: number): ProceduralTexturePair {
  const size = 512;
  const [cCol, ctxCol] = makeCanvas(size);
  const [cBump, ctxBump] = makeCanvas(size);
  const rng = createRng(60281);

  ctxCol.fillStyle = '#5c3c20';
  ctxCol.fillRect(0, 0, size, size);
  ctxBump.fillStyle = '#808080';
  ctxBump.fillRect(0, 0, size, size);

  // Longitudinal wood grain bands & bark crevices
  for (let x = 0; x < size; x += 3) {
    const wave = Math.sin(x * 0.04) * 14 + Math.cos(x * 0.13) * 6;
    const shade = Math.floor(76 + wave + (rng() - 0.5) * 26);
    ctxCol.fillStyle = `rgb(${shade + 24}, ${Math.max(24, shade - 4)}, ${Math.max(12, shade - 28)})`;
    ctxCol.fillRect(x, 0, 3, size);

    const bv = Math.floor(110 + wave * 2 + (rng() - 0.5) * 55);
    ctxBump.fillStyle = `rgb(${bv},${bv},${bv})`;
    ctxBump.fillRect(x, 0, 3, size);
  }

  // Dark vertical grain splits & subtle wood knots
  for (let i = 0; i < 34; i++) {
    const x = rng() * size;
    ctxCol.strokeStyle = 'rgba(26, 15, 7, 0.55)';
    ctxCol.lineWidth = 1 + rng() * 2;
    ctxCol.beginPath();
    ctxCol.moveTo(x, 0);
    ctxCol.bezierCurveTo(x + (rng() - 0.5) * 18, size * 0.33, x + (rng() - 0.5) * 18, size * 0.66, x, size);
    ctxCol.stroke();

    ctxBump.strokeStyle = '#222222';
    ctxBump.lineWidth = 2.2;
    ctxBump.beginPath();
    ctxBump.moveTo(x, 0);
    ctxBump.lineTo(x + (rng() - 0.5) * 8, size);
    ctxBump.stroke();
  }

  return {
    map: finishTexture(cCol, true, anisotropy, 1, 2, true),
    bumpMap: finishTexture(cBump, false, anisotropy, 1, 2, true),
  };
}

/** 4. Packed Earth Roundhouse Floor */
function buildEarthFloorTextures(anisotropy: number): ProceduralTexturePair {
  const size = 512;
  const [cCol, ctxCol] = makeCanvas(size);
  const [cBump, ctxBump] = makeCanvas(size);
  const rng = createRng(78223);

  ctxCol.fillStyle = '#53412d';
  ctxCol.fillRect(0, 0, size, size);
  ctxBump.fillStyle = '#707070';
  ctxBump.fillRect(0, 0, size, size);

  for (let i = 0; i < 200; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 16 + rng() * 44;
    const d = Math.floor(62 + rng() * 34);
    ctxCol.fillStyle = `rgba(${d + 16}, ${d + 4}, ${d - 12}, 0.25)`;
    ctxCol.beginPath();
    ctxCol.arc(x, y, r, 0, Math.PI * 2);
    ctxCol.fill();
  }

  // Scattered pebbles, straw wisps & packed clay grit
  for (let i = 0; i < 4200; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const sz = 1 + rng() * 2.8;
    const d = Math.floor(54 + rng() * 68);
    ctxCol.fillStyle = `rgba(${d + 16}, ${d + 4}, ${d - 12}, 0.45)`;
    ctxCol.fillRect(x, y, sz, sz);

    const bv = Math.floor(75 + rng() * 130);
    ctxBump.fillStyle = `rgba(${bv},${bv},${bv},0.45)`;
    ctxBump.fillRect(x, y, sz, sz);
  }

  return {
    map: finishTexture(cCol, true, anisotropy, 5, 5, true),
    bumpMap: finishTexture(cBump, false, anisotropy, 5, 5, true),
  };
}

/** 5. Village Meadow Grass Clearing */
function buildGrassTextures(anisotropy: number): ProceduralTexturePair {
  const size = 256;
  const [cCol, ctxCol] = makeCanvas(size);
  const [cBump, ctxBump] = makeCanvas(size);
  const rng = createRng(21997);

  ctxCol.fillStyle = '#3c622b';
  ctxCol.fillRect(0, 0, size, size);
  ctxBump.fillStyle = '#707070';
  ctxBump.fillRect(0, 0, size, size);

  for (let i = 0; i < 2800; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const g = Math.floor(78 + rng() * 68);
    ctxCol.fillStyle = `rgba(${Math.floor(g * 0.56)}, ${g}, ${Math.floor(g * 0.34)}, 0.58)`;
    ctxCol.fillRect(x, y, 2, 5 + rng() * 4);

    const b = Math.floor(85 + rng() * 120);
    ctxBump.fillStyle = `rgba(${b},${b},${b},0.45)`;
    ctxBump.fillRect(x, y, 2, 5);
  }

  return {
    map: finishTexture(cCol, true, anisotropy, 12, 12, true),
    bumpMap: finishTexture(cBump, false, anisotropy, 12, 12, true),
  };
}

/** 6. Hearth River Stone (fire-warmed grey cobbles) */
function buildHearthStoneTextures(anisotropy: number): ProceduralTexturePair {
  const size = 256;
  const [cCol, ctxCol] = makeCanvas(size);
  const [cBump, ctxBump] = makeCanvas(size);
  const rng = createRng(55103);

  ctxCol.fillStyle = '#5a5650';
  ctxCol.fillRect(0, 0, size, size);
  ctxBump.fillStyle = '#888888';
  ctxBump.fillRect(0, 0, size, size);

  for (let i = 0; i < 1800; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const v = Math.floor(55 + rng() * 88);
    ctxCol.fillStyle = `rgba(${v + 4}, ${v}, ${v - 4}, 0.4)`;
    ctxCol.fillRect(x, y, 2 + rng() * 3, 2 + rng() * 3);

    const bv = Math.floor(60 + rng() * 150);
    ctxBump.fillStyle = `rgba(${bv},${bv},${bv},0.45)`;
    ctxBump.fillRect(x, y, 2 + rng() * 3, 2 + rng() * 3);
  }

  return {
    map: finishTexture(cCol, true, anisotropy, 1, 1, true),
    bumpMap: finishTexture(cBump, false, anisotropy, 1, 1, true),
  };
}

/** 7. Painted Celtic Wooden Round Shield */
function buildShieldTextures(anisotropy: number): ProceduralTexturePair {
  const size = 256;
  const [cCol, ctxCol] = makeCanvas(size);
  const [cBump, ctxBump] = makeCanvas(size);

  const cx = 128;
  const cy = 128;
  ctxCol.fillStyle = '#1e5c32';
  ctxCol.fillRect(0, 0, size, size);
  ctxBump.fillStyle = '#909090';
  ctxBump.fillRect(0, 0, size, size);

  // Quad-quarter crimson/emerald Celtic field
  ctxCol.fillStyle = '#9e2b20';
  ctxCol.beginPath();
  ctxCol.moveTo(cx, cy);
  ctxCol.arc(cx, cy, 118, 0, Math.PI / 2);
  ctxCol.closePath();
  ctxCol.fill();
  ctxCol.beginPath();
  ctxCol.moveTo(cx, cy);
  ctxCol.arc(cx, cy, 118, Math.PI, Math.PI * 1.5);
  ctxCol.closePath();
  ctxCol.fill();

  // Golden Celtic knot rings & border
  ctxCol.strokeStyle = '#f2c14e';
  ctxCol.lineWidth = 10;
  ctxCol.beginPath();
  ctxCol.arc(cx, cy, 112, 0, Math.PI * 2);
  ctxCol.stroke();

  ctxCol.lineWidth = 6;
  ctxCol.beginPath();
  ctxCol.arc(cx, cy, 68, 0, Math.PI * 2);
  ctxCol.stroke();

  ctxBump.strokeStyle = '#e5e5e5';
  ctxBump.lineWidth = 12;
  ctxBump.beginPath();
  ctxBump.arc(cx, cy, 112, 0, Math.PI * 2);
  ctxBump.stroke();

  return {
    map: finishTexture(cCol, true, anisotropy, 1, 1, false),
    bumpMap: finishTexture(cBump, false, anisotropy, 1, 1, false),
  };
}

/** 8. Carved Oak/Stone Doorway Lore Tablet */
function buildTabletTextures(anisotropy: number) {
  const size = 512;
  const [cCol, ctxCol] = makeCanvas(size);
  const [cBump, ctxBump] = makeCanvas(size);
  const [cEmit, ctxEmit] = makeCanvas(size);
  const rng = createRng(82411);

  ctxCol.fillStyle = '#574534';
  ctxCol.fillRect(0, 0, size, size);
  ctxBump.fillStyle = '#a0a0a0';
  ctxBump.fillRect(0, 0, size, size);
  ctxEmit.fillStyle = '#000000';
  ctxEmit.fillRect(0, 0, size, size);

  for (let i = 0; i < 2000; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const v = Math.floor(64 + rng() * 38);
    ctxCol.fillStyle = `rgba(${v + 16}, ${v + 6}, ${v - 8}, 0.35)`;
    ctxCol.fillRect(x, y, 2, 5);
  }

  const drawCarving = (ctx: CanvasRenderingContext2D, col: string, lw: number) => {
    ctx.strokeStyle = col;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.strokeRect(46, 46, size - 92, size - 92);

    // Hearth cauldron emblem at top
    ctx.beginPath();
    ctx.arc(256, 154, 46, 0, Math.PI);
    ctx.moveTo(202, 154);
    ctx.lineTo(310, 154);
    ctx.stroke();

    // Stylized Celtic knot & rune rows
    [262, 314, 366, 414].forEach((ry, idx) => {
      ctx.beginPath();
      ctx.moveTo(96, ry);
      ctx.lineTo(416, ry);
      ctx.stroke();
      for (let gx = 114; gx <= 398; gx += 30) {
        ctx.beginPath();
        ctx.moveTo(gx, ry - ((gx + idx) % 2 === 0 ? 14 : 6));
        ctx.lineTo(gx, ry + ((gx + idx) % 3 === 0 ? 14 : 6));
        ctx.stroke();
      }
    });
  };

  drawCarving(ctxCol, '#f5c762', 6);
  drawCarving(ctxBump, '#1b1b1b', 8);
  drawCarving(ctxEmit, '#ffba38', 7);

  return {
    map: finishTexture(cCol, true, anisotropy, 1, 1, false),
    bumpMap: finishTexture(cBump, false, anisotropy, 1, 1, false),
    emissiveMap: finishTexture(cEmit, true, anisotropy, 1, 1, false),
  };
}

/** Crisp pixel-art helper for Doom-style NPCs & collectibles */
function drawPixelGrid(
  ctx: CanvasRenderingContext2D,
  grid: string[],
  palette: Record<string, string>,
  scale: number,
  ox = 0,
  oy = 0
) {
  for (let y = 0; y < grid.length; y++) {
    const row = grid[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      const col = palette[ch];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(ox + x * scale, oy + y * scale, scale, scale);
    }
  }
}

/** Doom-style Pixel-Art Celtic Blacksmith NPC Sprite */
function buildBlacksmithSprite(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 160);
  const grid = [
    '......OOOOOO......',
    '.....OBBBBBBO.....',
    '....OBBBBBBBBO....',
    '....OBSSSSSSBO....',
    '....OOSKSSKSOO....',
    '....OSSSSSSSSO....',
    '....OOBBBBBBOO....',
    '....OOBBWWBBOO....',
    '.....OOBBBBOO.....',
    '....OOTTTTTTOO..HH',
    '...OOTTTLLTTTO.HII',
    '..OOSTTTLLTTTSOHII',
    '..OOSTTTLLTTTSO.HH',
    '..OO.OTTLLTTO.OO..',
    '.....OTLLLLTO.....',
    '.....OTLLLLTO.....',
    '.....OLLLLLLO.....',
    '.....OLLLLLLO.....',
    '.....OOD..DOO.....',
    '.....OOD..DOO.....',
    '....OOKK..KKOO....',
    '....OOOOOOOOOO....',
  ];
  const pal: Record<string, string> = {
    O: '#16110d',
    B: '#593318',
    S: '#f2c197',
    K: '#1f1812',
    W: '#e8d7be',
    T: '#2e5932',
    L: '#7a4522',
    H: '#8f5a2c',
    I: '#98a6b5',
    D: '#382a20',
  };
  drawPixelGrid(ctx, grid, pal, 6, 10, 20);
  return finishPixelSprite(c);
}

/** Doom-style Pixel-Art Hearth Cook NPC Sprite */
function buildCookSprite(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(128, 160);
  const grid = [
    '......OOOOOO......',
    '.....ORRRRRRO.....',
    '....ORRRRRRRRO....',
    '....ORSSSSSSRO....',
    '....ORSKSSKSRO....',
    '....ORSSSSSSRO....',
    '....ORRSMMSRRO....',
    '.....OORRRROO.....',
    '....OOGGGGGGOO....',
    '...OOGGYYYYGGOO.WW',
    '..OOSGGYYYYGGSO.WW',
    '..OOSGGYYYYGGSO.W.',
    '..OO.OGYYYYGO.OOW.',
    '.....OGGGGGGO..W..',
    '....OOGGYYGGOO....',
    '....OOGGYYGGOO....',
    '....OOGGGGGGOO....',
    '....OOGGGGGGOO....',
    '....OOGGGGGGOO....',
    '.....OOB..BOO.....',
    '....OOKK..KKOO....',
    '....OOOOOOOOOO....',
  ];
  const pal: Record<string, string> = {
    O: '#16110d',
    R: '#b8421b',
    S: '#f6c8a0',
    K: '#1d1814',
    M: '#c96859',
    G: '#256c3b',
    Y: '#e8b84b',
    W: '#a66b38',
    B: '#4a301a',
  };
  drawPixelGrid(ctx, grid, pal, 6, 10, 20);
  return finishPixelSprite(c);
}

/** 6 Distinct Pixel-Art Collectible Item Sprites (3 historically accurate + 3 decoys) */
function buildItemSprites(): Record<RoundhouseItemId, THREE.CanvasTexture> {
  const makeIcon = (draw: (ctx: CanvasRenderingContext2D) => void) => {
    const [c, ctx] = makeCanvas(96, 96);
    // Soft warm backing halo so pickups read crisply in firelight
    const g = ctx.createRadialGradient(48, 48, 8, 48, 48, 44);
    g.addColorStop(0, 'rgba(255, 226, 128, 0.34)');
    g.addColorStop(1, 'rgba(255, 226, 128, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 96, 96);
    draw(ctx);
    return finishPixelSprite(c);
  };

  return {
    copper_ore: makeIcon((ctx) => {
      const grid = [
        '....OOOOOO....',
        '..OORRRRRROO..',
        '.ORRRCCCRRRRO.',
        '.ORCCOOCCRRRO.',
        'ORRCGGOOCCRRO.',
        'ORRRGGCCRRRRO.',
        'ORRCCCCRRRRRO.',
        '.ORRRRRCCRRRO.',
        '.OORRRRRRRRO..',
        '...OOOOOOOO...',
      ];
      drawPixelGrid(
        ctx,
        grid,
        { O: '#18100c', R: '#634c42', C: '#d96b27', G: '#3ca370' },
        5,
        13,
        22
      );
    }),
    tin_ingot: makeIcon((ctx) => {
      const grid = [
        '....OOOOOOOO....',
        '...OLLLLLLLLOO..',
        '..OLWWWWWWWWLLO.',
        '.OLWSSSSSSSSWLLO',
        'OLWSSBBBBBBSSWLO',
        'OLSSSSSSSSSSSSLO',
        'ODDDDDDDDDDDDDDO',
        'ODDDDDDDDDDDDDDO',
        '.OOOOOOOOOOOOOO.',
      ];
      drawPixelGrid(
        ctx,
        grid,
        { O: '#121820', L: '#d6e4f0', W: '#ffffff', S: '#9fb4c7', B: '#6c8299', D: '#56697d' },
        5,
        8,
        24
      );
    }),
    oats_sheaf: makeIcon((ctx) => {
      const grid = [
        '..OO..OO..OO..',
        '.OYYOOYYOOYYO.',
        '.OYYYOYYYOYYO.',
        '..OYYYYYYYYO..',
        '...OYYYYYYO...',
        '...ORRRRRRO...',
        '...ORRRRRRO...',
        '..OYYYYYYYYO..',
        '.OYYYOYYYOYYO.',
        '.OYYO.OO.OYYO.',
        '..OO......OO..',
      ];
      drawPixelGrid(
        ctx,
        grid,
        { O: '#261a0c', Y: '#f2c744', R: '#a64324' },
        5,
        13,
        18
      );
    }),
    potatoes: makeIcon((ctx) => {
      const grid = [
        '....OOOOOO....',
        '..OOBBBBBBOO..',
        '.OBBBDDBBBBBO.',
        '.OBBBBBBBDBBO.',
        'OOBBBBBBBBBBOO',
        'OBDBBBBBBBDBBO',
        'OBBBBBDBBBBBBO',
        '.OOBBBBBBBBOO.',
        '...OOOOOOOO...',
      ];
      drawPixelGrid(
        ctx,
        grid,
        { O: '#1e140c', B: '#b88854', D: '#78522d' },
        5,
        13,
        24
      );
    }),
    gold_coin: makeIcon((ctx) => {
      const grid = [
        '....OOOOOO....',
        '..OOYYYYYYOO..',
        '.OYWWYYYYYYYO.',
        '.OYWYYOOOOYYO.',
        'OYWYYOYYYYOYYO',
        'OYYYYOYYYYOYYO',
        'OYYYYYOOOOYYYO',
        '.OYYYYYYDDYYO.',
        '.OOYYYYDDDDYO.',
        '...OOOOOOOO...',
      ];
      drawPixelGrid(
        ctx,
        grid,
        { O: '#291a04', Y: '#ffd53d', W: '#fff7bd', D: '#c48610' },
        5,
        13,
        22
      );
    }),
    corn_cob: makeIcon((ctx) => {
      const grid = [
        '.....OOOO.....',
        '....OYYYYO....',
        '...OYDYYDYO...',
        '...OYYDYYYO...',
        '..GOYDYYDYOG..',
        '.GGOYYDYYYOGG.',
        '.GGGOYYYYOGGG.',
        '..GGGOOOOGGG..',
        '...GGGGGGGG...',
        '....OOOOOO....',
      ];
      drawPixelGrid(
        ctx,
        grid,
        { O: '#1c240c', Y: '#ffe03d', D: '#d99e14', G: '#3ca33e' },
        5,
        13,
        22
      );
    }),
  };
}

function buildPixelParticle(color: string, inner: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(16, 16);
  ctx.fillStyle = color;
  ctx.fillRect(2, 2, 12, 12);
  ctx.fillStyle = inner;
  ctx.fillRect(4, 4, 8, 8);
  return finishPixelSprite(c);
}

export function createRoundhouseTextures(renderer: THREE.WebGLRenderer): RoundhouseTextureLibrary {
  const anisotropy = renderer.capabilities.getMaxAnisotropy();
  const wattleDaub = buildWattleDaubTextures(anisotropy);
  const thatch = buildThatchTextures(anisotropy);
  const timber = buildTimberTextures(anisotropy);
  const earthFloor = buildEarthFloorTextures(anisotropy);
  const grass = buildGrassTextures(anisotropy);
  const hearthStone = buildHearthStoneTextures(anisotropy);
  const shield = buildShieldTextures(anisotropy);
  const tablet = buildTabletTextures(anisotropy);
  const blacksmithSprite = buildBlacksmithSprite();
  const cookSprite = buildCookSprite();
  const itemSprites = buildItemSprites();
  const emberParticle = buildPixelParticle('#ff781c', '#fff3a1');
  const smokeParticle = buildPixelParticle('rgba(165, 160, 152, 0.55)', 'rgba(210, 205, 198, 0.65)');

  const all: THREE.Texture[] = [
    wattleDaub.map,
    wattleDaub.bumpMap,
    thatch.map,
    thatch.bumpMap,
    timber.map,
    timber.bumpMap,
    earthFloor.map,
    earthFloor.bumpMap,
    grass.map,
    grass.bumpMap,
    hearthStone.map,
    hearthStone.bumpMap,
    shield.map,
    shield.bumpMap,
    tablet.map,
    tablet.bumpMap,
    tablet.emissiveMap,
    blacksmithSprite,
    cookSprite,
    ...Object.values(itemSprites),
    emberParticle,
    smokeParticle,
  ];

  return {
    wattleDaub,
    thatch,
    timber,
    earthFloor,
    grass,
    hearthStone,
    shield,
    tablet,
    blacksmithSprite,
    cookSprite,
    itemSprites,
    emberParticle,
    smokeParticle,
    dispose: () => {
      for (const t of all) t.dispose();
    },
  };
}
