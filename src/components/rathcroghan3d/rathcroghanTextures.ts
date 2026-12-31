import * as THREE from 'three';

export interface MaterialTexturePair {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  emissiveMap?: THREE.CanvasTexture;
}

export interface RathcroghanTextureLibrary {
  limestone: MaterialTexturePair;
  cavernFloor: MaterialTexturePair;
  pillarStone: MaterialTexturePair;
  mossGrass: MaterialTexturePair;
  tablet: MaterialTexturePair;
  runeFloor: THREE.CanvasTexture;
  guardianShielded: THREE.CanvasTexture;
  guardianVulnerable: THREE.CanvasTexture;
  guardianTelegraph: THREE.CanvasTexture;
  wispBlue: THREE.CanvasTexture;
  wispAmber: THREE.CanvasTexture;
  smokePuff: THREE.CanvasTexture;
  orbGlow: THREE.CanvasTexture;
  dispose: () => void;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finishTex(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  maxAniso: number,
  repeatX = 1,
  repeatY = 1,
  pixelated = false
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = repeatX > 1 || repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.wrapT = repeatX > 1 || repeatY > 1 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  if (repeatX !== 1 || repeatY !== 1) tex.repeat.set(repeatX, repeatY);
  if (pixelated) {
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
  } else {
    tex.anisotropy = Math.min(8, maxAniso);
  }
  tex.needsUpdate = true;
  return tex;
}

/** 1. Jagged dark limestone cave wall with mineral streaks and damp emerald moss patches */
function buildLimestoneWall(maxAniso: number): MaterialTexturePair {
  const size = 256;
  const [c, ctx] = makeCanvas(size, size);
  const [b, bctx] = makeCanvas(size, size);
  const rand = mulberry32(9011);

  ctx.fillStyle = '#302c3d';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#686868';
  bctx.fillRect(0, 0, size, size);

  // Horizontal sedimentary rock strata
  for (let y = 0; y < size; y += 6) {
    const shade = 38 + Math.floor(rand() * 26);
    const blueBoost = Math.floor(rand() * 14);
    ctx.fillStyle = `rgb(${shade},${shade - 2},${shade + 10 + blueBoost})`;
    ctx.fillRect(0, y, size, 4 + Math.floor(rand() * 5));
    const bh = 70 + Math.floor(rand() * 90);
    bctx.fillStyle = `rgb(${bh},${bh},${bh})`;
    bctx.fillRect(0, y, size, 5);
  }

  // Faceted fractured rock chunks
  for (let i = 0; i < 150; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rw = 10 + rand() * 34;
    const rh = 8 + rand() * 24;
    const v = 34 + Math.floor(rand() * 44);
    ctx.fillStyle = `rgba(${v},${v - 2},${v + 12},0.72)`;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + rw * 0.85, y - rh * 0.15);
    ctx.lineTo(x + rw, y + rh * 0.7);
    ctx.lineTo(x + rw * 0.2, y + rh);
    ctx.closePath();
    ctx.fill();

    const bv = 115 + Math.floor(rand() * 120);
    bctx.fillStyle = `rgba(${bv},${bv},${bv},0.65)`;
    bctx.fillRect(x, y, rw * 0.85, rh * 0.85);
  }

  // Dark deep fissures
  ctx.strokeStyle = '#120e1a';
  ctx.lineWidth = 2;
  bctx.strokeStyle = '#121212';
  bctx.lineWidth = 3;
  for (let i = 0; i < 24; i++) {
    let x = rand() * size;
    let y = rand() * size;
    ctx.beginPath();
    bctx.beginPath();
    ctx.moveTo(x, y);
    bctx.moveTo(x, y);
    for (let s = 0; s < 5; s++) {
      x += (rand() - 0.5) * 30;
      y += 8 + rand() * 18;
      ctx.lineTo(x, y);
      bctx.lineTo(x, y);
    }
    ctx.stroke();
    bctx.stroke();
  }

  // Damp moss & pale mineral calcite streaks
  for (let i = 0; i < 38; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 5 + rand() * 16;
    ctx.fillStyle = rand() > 0.35 ? 'rgba(42, 86, 56, 0.42)' : 'rgba(130, 124, 158, 0.22)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  return {
    map: finishTex(c, true, maxAniso, 3, 2),
    bumpMap: finishTex(b, false, maxAniso, 3, 2),
  };
}

/** 2. Uneven damp cavern stone floor with pebbles & subtle puddles */
function buildCavernFloor(maxAniso: number): MaterialTexturePair {
  const size = 256;
  const [c, ctx] = makeCanvas(size, size);
  const [b, bctx] = makeCanvas(size, size);
  const rand = mulberry32(9022);

  ctx.fillStyle = '#241f30';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#707070';
  bctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 240; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 4 + rand() * 18;
    const v = 26 + Math.floor(rand() * 34);
    ctx.fillStyle = `rgba(${v + 4},${v},${v + 14},0.65)`;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.6 + rand() * 0.5), rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();

    const bv = 60 + Math.floor(rand() * 140);
    bctx.fillStyle = `rgba(${bv},${bv},${bv},0.55)`;
    bctx.beginPath();
    bctx.arc(x, y, r * 0.8, 0, Math.PI * 2);
    bctx.fill();
  }

  // Scattered limestone pebbles & mossy crevices
  for (let i = 0; i < 120; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 2 + rand() * 5;
    ctx.fillStyle = rand() > 0.25 ? '#4c465c' : '#2d583d';
    ctx.fillRect(x, y, r, r * 0.8);
    bctx.fillStyle = '#dcdcdc';
    bctx.fillRect(x, y, r, r * 0.8);
  }

  return {
    map: finishTex(c, true, maxAniso, 6, 6),
    bumpMap: finishTex(b, false, maxAniso, 6, 6),
  };
}

/** 3. Mossy carved stone pillar texture with faint ancient Celtic spiral bands */
function buildPillarStone(maxAniso: number): MaterialTexturePair {
  const size = 256;
  const [c, ctx] = makeCanvas(size, size);
  const [b, bctx] = makeCanvas(size, size);
  const rand = mulberry32(9033);

  ctx.fillStyle = '#403b52';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#787878';
  bctx.fillRect(0, 0, size, size);

  // Stacked cyclopean stone blocks
  for (let row = 0; row < 6; row++) {
    const y = Math.floor((row * size) / 6);
    const h = Math.ceil(size / 6);
    const offset = (row % 2) * 44;
    for (let x = -44; x < size; x += 88) {
      const v = 54 + Math.floor(rand() * 26);
      ctx.fillStyle = `rgb(${v},${v - 2},${v + 12})`;
      ctx.fillRect(x + offset + 2, y + 2, 84, h - 4);

      const bv = 135 + Math.floor(rand() * 65);
      bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bctx.fillRect(x + offset + 2, y + 2, 84, h - 4);
    }
    ctx.fillStyle = '#181422';
    ctx.fillRect(0, y, size, 3);
    bctx.fillStyle = '#181818';
    bctx.fillRect(0, y, size, 3);
  }

  // Carved subtle Celtic zigzag band mid-pillar
  ctx.strokeStyle = '#6c6486';
  ctx.lineWidth = 3;
  bctx.strokeStyle = '#242424';
  bctx.lineWidth = 4;
  ctx.beginPath();
  bctx.beginPath();
  for (let x = 0; x <= size; x += 16) {
    const y = 128 + (x % 32 === 0 ? -10 : 10);
    if (x === 0) {
      ctx.moveTo(x, y);
      bctx.moveTo(x, y);
    } else {
      ctx.lineTo(x, y);
      bctx.lineTo(x, y);
    }
  }
  ctx.stroke();
  bctx.stroke();

  // Heavy mossy patches
  for (let i = 0; i < 45; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 6 + rand() * 14;
    ctx.fillStyle = 'rgba(46, 108, 62, 0.52)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  return {
    map: finishTex(c, true, maxAniso, 1, 2),
    bumpMap: finishTex(b, false, maxAniso, 1, 2),
  };
}

/** 4. Twilight Connacht hillside moss & grass for outside rocky cleft */
function buildMossGrass(maxAniso: number): MaterialTexturePair {
  const size = 256;
  const [c, ctx] = makeCanvas(size, size);
  const [b, bctx] = makeCanvas(size, size);
  const rand = mulberry32(9044);

  ctx.fillStyle = '#233b28';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 420; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const g = 52 + Math.floor(rand() * 44);
    ctx.fillStyle = rand() > 0.15 ? `rgb(${Math.floor(g * 0.52)},${g},${Math.floor(g * 0.58)})` : '#474352';
    ctx.fillRect(x, y, 4 + rand() * 6, 4 + rand() * 8);
    const bv = 90 + Math.floor(rand() * 120);
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bctx.fillRect(x, y, 5, 5);
  }

  return {
    map: finishTex(c, true, maxAniso, 4, 4),
    bumpMap: finishTex(b, false, maxAniso, 4, 4),
  };
}

/** 5. Glowing mossy carved Ogham stone tablet */
function buildOghamTablet(maxAniso: number): MaterialTexturePair {
  const w = 160;
  const h = 240;
  const [c, ctx] = makeCanvas(w, h);
  const [b, bctx] = makeCanvas(w, h);
  const [e, ectx] = makeCanvas(w, h);
  const rand = mulberry32(9055);

  ctx.fillStyle = '#3d394b';
  ctx.fillRect(0, 0, w, h);
  bctx.fillStyle = '#909090';
  bctx.fillRect(0, 0, w, h);
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, w, h);

  // Weathered granite grain
  for (let i = 0; i < 220; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const v = 48 + Math.floor(rand() * 42);
    ctx.fillStyle = `rgba(${v},${v},${v + 12},0.55)`;
    ctx.fillRect(x, y, 5, 5);
  }

  // Moss patches around edges
  for (let i = 0; i < 30; i++) {
    const x = rand() > 0.5 ? rand() * 28 : w - rand() * 28;
    const y = rand() * h;
    ctx.fillStyle = 'rgba(46, 114, 62, 0.72)';
    ctx.beginPath();
    ctx.arc(x, y, 5 + rand() * 10, 0, Math.PI * 2);
    ctx.fill();
  }

  // Double carved stone border
  ctx.strokeStyle = '#9680cc';
  ctx.lineWidth = 4;
  ctx.strokeRect(12, 12, w - 24, h - 24);
  ectx.strokeStyle = '#9c68ff';
  ectx.lineWidth = 3;
  ectx.strokeRect(12, 12, w - 24, h - 24);
  bctx.strokeStyle = '#202020';
  bctx.lineWidth = 6;
  bctx.strokeRect(12, 12, w - 24, h - 24);

  // Central Ogham stemline + horizontal & angled glowing notches (read bottom-to-top)
  const cx = w / 2;
  ctx.strokeStyle = '#d6b4ff';
  ctx.lineWidth = 5;
  ectx.strokeStyle = '#c88cff';
  ectx.lineWidth = 5;
  bctx.strokeStyle = '#141414';
  bctx.lineWidth = 7;

  ctx.beginPath();
  ctx.moveTo(cx, 32);
  ctx.lineTo(cx, h - 32);
  ctx.stroke();

  ectx.beginPath();
  ectx.moveTo(cx, 32);
  ectx.lineTo(cx, h - 32);
  ectx.stroke();

  bctx.beginPath();
  bctx.moveTo(cx, 32);
  bctx.lineTo(cx, h - 32);
  bctx.stroke();

  const notches: Array<[number, number, number]> = [
    [52, -26, 0],
    [64, -26, 0],
    [76, -26, 0],
    [98, 0, 28],
    [110, 0, 28],
    [132, -24, 24],
    [146, -24, 24],
    [168, -26, 0],
    [182, 0, 26],
    [196, 0, 26],
  ];
  for (const [y, x1, x2] of notches) {
    ctx.beginPath();
    ctx.moveTo(cx + x1, y);
    ctx.lineTo(cx + x2, y - (x1 !== 0 && x2 !== 0 ? 7 : 0));
    ctx.stroke();

    ectx.beginPath();
    ectx.moveTo(cx + x1, y);
    ectx.lineTo(cx + x2, y - (x1 !== 0 && x2 !== 0 ? 7 : 0));
    ectx.stroke();

    bctx.beginPath();
    bctx.moveTo(cx + x1, y);
    bctx.lineTo(cx + x2, y - (x1 !== 0 && x2 !== 0 ? 7 : 0));
    bctx.stroke();
  }

  return {
    map: finishTex(c, true, maxAniso),
    bumpMap: finishTex(b, false, maxAniso),
    emissiveMap: finishTex(e, false, maxAniso),
  };
}

/** 6. Circular Celtic rune ring texture for floor brazier dais */
function buildRuneFloorTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const [c, ctx] = makeCanvas(size, size);
  ctx.clearRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(cx, cy, 108, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 82, 0, Math.PI * 2);
  ctx.stroke();

  // Radial Ogham rune spokes
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 82, cy + Math.sin(a) * 82);
    ctx.lineTo(cx + Math.cos(a) * 108, cy + Math.sin(a) * 108);
    ctx.stroke();
  }

  return finishTex(c, true, maxAniso);
}

/** 7. Retro Doom-style pixel-art sprite for the towering stone-armoured Otherworld Guardian */
function buildGuardianSprite(
  mode: 'shielded' | 'vulnerable' | 'telegraph'
): THREE.CanvasTexture {
  const w = 64;
  const h = 80;
  const [c, ctx] = makeCanvas(w, h);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, w, h);

  const px = (x: number, y: number, pw: number, ph: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, pw, ph);
  };

  const isVuln = mode === 'vulnerable';
  const isTele = mode === 'telegraph';

  const stoneDark = isVuln ? '#3a2b36' : '#262436';
  const stoneMid = isVuln ? '#665363' : '#4a4663';
  const stoneLight = isVuln ? '#998296' : '#7b749c';
  const stoneHi = '#b6b0d4';
  const moss = '#347d4a';
  const eyeColor = isVuln ? '#ffaa28' : isTele ? '#ff4668' : '#78f0ff';
  const runeGlow = isVuln ? '#ff9624' : isTele ? '#ff5599' : '#b26eff';

  // Ground shadow
  px(14, 73, 36, 5, 'rgba(0,0,0,0.45)');

  // Heavy armoured greaves / boots
  px(18, 56, 11, 18, stoneDark);
  px(19, 57, 9, 15, stoneMid);
  px(20, 58, 3, 12, stoneLight);
  px(35, 56, 11, 18, stoneDark);
  px(36, 57, 9, 15, stoneMid);
  px(37, 58, 3, 12, stoneLight);
  // Knee runes
  px(22, 62, 3, 3, runeGlow);
  px(39, 62, 3, 3, runeGlow);

  // Ancient Celtic cloak hanging behind
  px(14, 28, 36, 30, '#1c1230');
  px(16, 30, 32, 26, '#2b1b4a');

  // Broad stone-armoured torso & chestplate
  px(17, 26, 30, 31, stoneDark);
  px(19, 28, 26, 27, stoneMid);
  px(21, 29, 22, 16, stoneLight);

  // Glowing carved spiral / Samhain rune on chest
  px(29, 32, 6, 10, stoneDark);
  px(30, 33, 4, 8, runeGlow);
  px(26, 36, 12, 3, runeGlow);
  if (isVuln) {
    // Cracks across cracked stone armour when shield is down!
    px(22, 31, 3, 11, '#ff771c');
    px(39, 33, 3, 12, '#ff771c');
    px(27, 45, 10, 2, '#ffcf48');
  }

  // Heavy bronze-and-stone belt
  px(18, 49, 28, 5, '#593c1e');
  px(28, 48, 8, 7, '#d49a35');
  px(30, 50, 4, 3, runeGlow);

  // Towering mossy boulder pauldrons (shoulders)
  px(7, 24, 14, 14, stoneDark);
  px(8, 25, 12, 12, stoneMid);
  px(9, 26, 9, 5, stoneLight);
  px(10, 25, 6, 3, moss);
  px(43, 24, 14, 14, stoneDark);
  px(44, 25, 12, 12, stoneMid);
  px(45, 26, 9, 5, stoneLight);
  px(47, 25, 6, 3, moss);

  // Horned Celtic stone helm & glowing eyes
  px(22, 10, 20, 17, stoneDark);
  px(24, 12, 16, 14, stoneMid);
  px(26, 13, 12, 5, stoneLight);
  // Curved horns on helmet
  px(14, 6, 8, 4, stoneHi);
  px(12, 4, 5, 5, '#d49a35');
  px(19, 10, 4, 5, stoneLight);
  px(42, 6, 8, 4, stoneHi);
  px(47, 4, 5, 5, '#d49a35');
  px(41, 10, 4, 5, stoneLight);

  // Dark visor slit & piercing glowing eyes
  px(25, 18, 14, 5, '#090612');
  px(27, 19, 3, 3, eyeColor);
  px(34, 19, 3, 3, eyeColor);
  px(28, 19, 1, 1, '#ffffff');
  px(35, 19, 1, 1, '#ffffff');

  // Left Arm: Stone Rune Buckler Shield (cracked/dropped when vulnerable)
  if (mode === 'shielded') {
    px(4, 34, 14, 24, '#181428');
    px(5, 35, 12, 22, '#4a436e');
    px(7, 37, 8, 18, '#6f65a3');
    px(9, 41, 4, 10, '#8bf4ff');
    px(7, 44, 8, 4, '#c084ff');
  } else {
    // Arm lowered
    px(8, 37, 9, 16, stoneDark);
    px(9, 38, 7, 13, stoneMid);
  }

  // Right Arm: Runic Spear / Spectral Staff
  if (isTele) {
    // Raised high charging a spectral orb!
    px(46, 14, 9, 20, stoneDark);
    px(47, 15, 7, 17, stoneMid);
    px(52, 4, 4, 42, '#5a3a22');
    // Blazing spectral orb at staff tip
    px(46, 2, 16, 14, '#c842ff');
    px(49, 4, 10, 10, '#6bf4ff');
    px(52, 7, 4, 4, '#ffffff');
  } else {
    px(47, 36, 9, 17, stoneDark);
    px(48, 37, 7, 14, stoneMid);
    // Tall stone spear held at side
    px(54, 12, 4, 58, '#4a3220');
    px(52, 8, 8, 10, stoneLight);
    px(54, 4, 4, 6, stoneHi);
    px(55, 10, 2, 5, runeGlow);
  }

  // Dizzy floating stars when vulnerable (shield shattered!)
  if (isVuln) {
    px(18, 3, 4, 4, '#ffe14d');
    px(30, 1, 4, 4, '#ffffff');
    px(42, 4, 4, 4, '#ffae2b');
  }

  return finishTex(c, true, 1, 1, 1, true);
}

/** 8. Soft pixel-art glowing particle (Samhain wisps, smoke puffs, spectral orb glow) */
function buildPixelGlowSprite(innerHex: string, midHex: string, outerHex: string): THREE.CanvasTexture {
  const size = 24;
  const [c, ctx] = makeCanvas(size, size);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, size, size);

  ctx.fillStyle = outerHex;
  ctx.fillRect(4, 4, 16, 16);
  ctx.fillRect(2, 7, 20, 10);
  ctx.fillRect(7, 2, 10, 20);

  ctx.fillStyle = midHex;
  ctx.fillRect(6, 6, 12, 12);

  ctx.fillStyle = innerHex;
  ctx.fillRect(9, 9, 6, 6);

  return finishTex(c, true, 1, 1, 1, true);
}

export function createRathcroghanTextures(maxAniso: number): RathcroghanTextureLibrary {
  const limestone = buildLimestoneWall(maxAniso);
  const cavernFloor = buildCavernFloor(maxAniso);
  const pillarStone = buildPillarStone(maxAniso);
  const mossGrass = buildMossGrass(maxAniso);
  const tablet = buildOghamTablet(maxAniso);
  const runeFloor = buildRuneFloorTexture(maxAniso);

  const guardianShielded = buildGuardianSprite('shielded');
  const guardianVulnerable = buildGuardianSprite('vulnerable');
  const guardianTelegraph = buildGuardianSprite('telegraph');

  const wispBlue = buildPixelGlowSprite('#ffffff', '#72e8ff', 'rgba(84,180,255,0.45)');
  const wispAmber = buildPixelGlowSprite('#fff8d4', '#ffae38', 'rgba(255,130,32,0.45)');
  const smokePuff = buildPixelGlowSprite('#e8dcff', '#a995c8', 'rgba(116,96,150,0.45)');
  const orbGlow = buildPixelGlowSprite('#ffffff', '#74f2ff', 'rgba(182,78,255,0.58)');

  const all: THREE.Texture[] = [
    limestone.map,
    limestone.bumpMap,
    cavernFloor.map,
    cavernFloor.bumpMap,
    pillarStone.map,
    pillarStone.bumpMap,
    mossGrass.map,
    mossGrass.bumpMap,
    tablet.map,
    tablet.bumpMap,
    ...(tablet.emissiveMap ? [tablet.emissiveMap] : []),
    runeFloor,
    guardianShielded,
    guardianVulnerable,
    guardianTelegraph,
    wispBlue,
    wispAmber,
    smokePuff,
    orbGlow,
  ];

  return {
    limestone,
    cavernFloor,
    pillarStone,
    mossGrass,
    tablet,
    runeFloor,
    guardianShielded,
    guardianVulnerable,
    guardianTelegraph,
    wispBlue,
    wispAmber,
    smokePuff,
    orbGlow,
    dispose: () => {
      for (const tex of all) tex.dispose();
    },
  };
}
