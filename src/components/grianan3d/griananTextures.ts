import * as THREE from 'three';

export interface MaterialTexturePair {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  emissiveMap?: THREE.CanvasTexture;
}

export interface GriananTextureLibrary {
  dryStone: MaterialTexturePair;
  crackedWall: MaterialTexturePair;
  flagstone: MaterialTexturePair;
  hillGrass: MaterialTexturePair;
  stoneGate: MaterialTexturePair;
  tablet: MaterialTexturePair;
  pressurePlate: THREE.CanvasTexture;
  chieftainSprite: THREE.CanvasTexture;
  boarPatrol: THREE.CanvasTexture;
  boarTelegraph: THREE.CanvasTexture;
  boarStunned: THREE.CanvasTexture;
  keystoneSprite: THREE.CanvasTexture;
  dustPuff: THREE.CanvasTexture;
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

/** 1. Interlocking Donegal dry-stone masonry (no mortar, weathered slate-grey slabs + lichen/moss) */
function buildDryStone(maxAniso: number): MaterialTexturePair {
  const size = 256;
  const [c, ctx] = makeCanvas(size, size);
  const [b, bctx] = makeCanvas(size, size);
  const rand = mulberry32(10101);

  ctx.fillStyle = '#25282c';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#181818';
  bctx.fillRect(0, 0, size, size);

  // Tightly fitted flat horizontal dry-stone courses
  let y = 0;
  let row = 0;
  while (y < size) {
    const rowH = 14 + Math.floor(rand() * 12);
    let x = (row % 2) * -18;
    while (x < size) {
      const slabW = 28 + Math.floor(rand() * 34);
      const base = 92 + Math.floor(rand() * 44);
      const warm = Math.floor(rand() * 14) - 5;
      ctx.fillStyle = `rgb(${base + warm},${base + 2},${base - 2})`;
      ctx.fillRect(x + 1, y + 1, slabW - 2, rowH - 2);

      // Subtle top highlight & bottom shadow on each stone slab
      ctx.fillStyle = `rgba(235,240,245,0.16)`;
      ctx.fillRect(x + 2, y + 1, slabW - 4, 2);
      ctx.fillStyle = `rgba(18,20,24,0.32)`;
      ctx.fillRect(x + 1, y + rowH - 3, slabW - 2, 2);

      const bv = 135 + Math.floor(rand() * 105);
      bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bctx.fillRect(x + 2, y + 2, slabW - 4, rowH - 4);

      x += slabW;
    }
    y += rowH;
    row++;
  }

  // Coastal lichen & moss dabs nestled in stone crevices
  for (let i = 0; i < 42; i++) {
    const lx = rand() * size;
    const ly = rand() * size;
    const r = 3 + rand() * 8;
    ctx.fillStyle = rand() > 0.4 ? 'rgba(72, 118, 64, 0.36)' : 'rgba(176, 178, 128, 0.28)';
    ctx.beginPath();
    ctx.arc(lx, ly, r, 0, Math.PI * 2);
    ctx.fill();
  }

  return {
    map: finishTex(c, true, maxAniso, 3, 2),
    bumpMap: finishTex(b, false, maxAniso, 3, 2),
  };
}

/** 2. Visibly Cracked Dry-Stone Wall with glowing amber/gold fissures (shattered by charging boar!) */
function buildCrackedWall(maxAniso: number): MaterialTexturePair {
  const size = 256;
  const [c, ctx] = makeCanvas(size, size);
  const [b, bctx] = makeCanvas(size, size);
  const [e, ectx] = makeCanvas(size, size);
  const rand = mulberry32(10202);

  // Start with weathered dry-stone blocks
  ctx.fillStyle = '#222428';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#1e1e1e';
  bctx.fillRect(0, 0, size, size);
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, size, size);

  let y = 0;
  let row = 0;
  while (y < size) {
    const rowH = 18 + Math.floor(rand() * 10);
    let x = (row % 2) * -16;
    while (x < size) {
      const w = 30 + Math.floor(rand() * 28);
      const v = 86 + Math.floor(rand() * 34);
      ctx.fillStyle = `rgb(${v + 4},${v},${v - 4})`;
      ctx.fillRect(x + 1, y + 1, w - 2, rowH - 2);
      const bv = 130 + Math.floor(rand() * 85);
      bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bctx.fillRect(x + 2, y + 2, w - 4, rowH - 4);
      x += w;
    }
    y += rowH;
    row++;
  }

  // Deep jagged radiating fracture cracks glowing with golden light from Keystone 3 behind!
  const drawCrack = (pts: Array<[number, number]>, width: number) => {
    ctx.strokeStyle = '#140c06';
    ctx.lineWidth = width + 5;
    ctx.beginPath();
    pts.forEach(([px, py], idx) => (idx === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.stroke();

    ctx.strokeStyle = '#ffcb47';
    ctx.lineWidth = width;
    ctx.beginPath();
    pts.forEach(([px, py], idx) => (idx === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.stroke();

    ectx.strokeStyle = '#ffd254';
    ectx.lineWidth = width + 2;
    ectx.beginPath();
    pts.forEach(([px, py], idx) => (idx === 0 ? ectx.moveTo(px, py) : ectx.lineTo(px, py)));
    ectx.stroke();

    bctx.strokeStyle = '#050505';
    bctx.lineWidth = width + 6;
    bctx.beginPath();
    pts.forEach(([px, py], idx) => (idx === 0 ? bctx.moveTo(px, py) : bctx.lineTo(px, py)));
    bctx.stroke();
  };

  drawCrack([[128, 128], [108, 92], [116, 54], [94, 18]], 4);
  drawCrack([[128, 128], [156, 98], [186, 74], [218, 36]], 4);
  drawCrack([[128, 128], [92, 148], [56, 134], [22, 168]], 4);
  drawCrack([[128, 128], [164, 152], [198, 178], [234, 212]], 4);
  drawCrack([[128, 128], [122, 178], [140, 214], [126, 248]], 5);

  return {
    map: finishTex(c, true, maxAniso),
    bumpMap: finishTex(b, false, maxAniso),
    emissiveMap: finishTex(e, false, maxAniso),
  };
}

/** 3. Mossy courtyard flagstones & terrace paving */
function buildFlagstone(maxAniso: number): MaterialTexturePair {
  const size = 256;
  const [c, ctx] = makeCanvas(size, size);
  const [b, bctx] = makeCanvas(size, size);
  const rand = mulberry32(10303);

  ctx.fillStyle = '#3b5732';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#242424';
  bctx.fillRect(0, 0, size, size);

  for (let row = 0; row < 5; row++) {
    const y = row * 52;
    for (let col = 0; col < 5; col++) {
      const x = col * 52 + (row % 2) * 18 - 10;
      const w = 44 + Math.floor(rand() * 5);
      const h = 44 + Math.floor(rand() * 5);
      const v = 110 + Math.floor(rand() * 34);
      ctx.fillStyle = `rgb(${v + 4},${v + 2},${v - 4})`;
      ctx.fillRect(x, y, w, h);

      const bv = 150 + Math.floor(rand() * 75);
      bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bctx.fillRect(x + 2, y + 2, w - 4, h - 4);
    }
  }

  for (let i = 0; i < 65; i++) {
    const mx = rand() * size;
    const my = rand() * size;
    ctx.fillStyle = 'rgba(64, 108, 48, 0.34)';
    ctx.beginPath();
    ctx.arc(mx, my, 4 + rand() * 9, 0, Math.PI * 2);
    ctx.fill();
  }

  return {
    map: finishTex(c, true, maxAniso, 3, 3),
    bumpMap: finishTex(b, false, maxAniso, 3, 3),
  };
}

/** 4. Lush sunlit Donegal hilltop grass */
function buildHillGrass(maxAniso: number): MaterialTexturePair {
  const size = 256;
  const [c, ctx] = makeCanvas(size, size);
  const [b, bctx] = makeCanvas(size, size);
  const rand = mulberry32(10404);

  ctx.fillStyle = '#4c803b';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 620; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const g = 104 + Math.floor(rand() * 56);
    ctx.fillStyle =
      rand() > 0.08
        ? `rgb(${Math.floor(g * 0.56)},${g},${Math.floor(g * 0.38)})`
        : '#d4c36a'; // tiny Donegal buttercups/heather specks
    ctx.fillRect(x, y, 3 + rand() * 5, 4 + rand() * 7);
    const bv = 90 + Math.floor(rand() * 115);
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bctx.fillRect(x, y, 4, 4);
  }

  return {
    map: finishTex(c, true, maxAniso, 8, 8),
    bumpMap: finishTex(b, false, maxAniso, 8, 8),
  };
}

/** 5. Heavy carved sliding Stone Gate blocking Keystone 2 */
function buildStoneGate(maxAniso: number): MaterialTexturePair {
  const size = 256;
  const [c, ctx] = makeCanvas(size, size);
  const [b, bctx] = makeCanvas(size, size);
  const [e, ectx] = makeCanvas(size, size);

  ctx.fillStyle = '#5c5e66';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#909090';
  bctx.fillRect(0, 0, size, size);
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, size, size);

  // Heavy recessed iron-bound stone bars & Celtic lock motif
  ctx.strokeStyle = '#2d3036';
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, size - 24, size - 24);
  bctx.strokeStyle = '#222222';
  bctx.lineWidth = 12;
  bctx.strokeRect(12, 12, size - 24, size - 24);

  for (let x = 48; x < size - 24; x += 40) {
    ctx.fillStyle = '#3c4048';
    ctx.fillRect(x, 18, 12, size - 36);
    bctx.fillStyle = '#e6e6e6';
    bctx.fillRect(x, 18, 12, size - 36);
  }

  // Glowing cyan rune lock in center linking visually to the alcove pressure plate
  ctx.strokeStyle = '#5ce6ff';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(128, 128, 36, 0, Math.PI * 2);
  ctx.stroke();

  ectx.strokeStyle = '#5ce6ff';
  ectx.lineWidth = 8;
  ectx.beginPath();
  ectx.arc(128, 128, 36, 0, Math.PI * 2);
  ectx.stroke();

  return {
    map: finishTex(c, true, maxAniso),
    bumpMap: finishTex(b, false, maxAniso),
    emissiveMap: finishTex(e, false, maxAniso),
  };
}

/** 6. Mossy carved Ogham lore tablet */
function buildTablet(maxAniso: number): MaterialTexturePair {
  const w = 160;
  const h = 240;
  const [c, ctx] = makeCanvas(w, h);
  const [b, bctx] = makeCanvas(w, h);
  const [e, ectx] = makeCanvas(w, h);
  const rand = mulberry32(10505);

  ctx.fillStyle = '#60646b';
  ctx.fillRect(0, 0, w, h);
  bctx.fillStyle = '#909090';
  bctx.fillRect(0, 0, w, h);
  ectx.fillStyle = '#000000';
  ectx.fillRect(0, 0, w, h);

  for (let i = 0; i < 200; i++) {
    const v = 78 + Math.floor(rand() * 42);
    ctx.fillStyle = `rgba(${v},${v + 2},${v + 4},0.55)`;
    ctx.fillRect(rand() * w, rand() * h, 5, 5);
  }

  for (let i = 0; i < 26; i++) {
    ctx.fillStyle = 'rgba(66, 128, 58, 0.72)';
    ctx.beginPath();
    ctx.arc(rand() > 0.5 ? rand() * 24 : w - rand() * 24, rand() * h, 5 + rand() * 9, 0, Math.PI * 2);
    ctx.fill();
  }

  // Carved golden sun & Ogham lines
  ctx.strokeStyle = '#ffdf78';
  ctx.lineWidth = 4;
  ctx.strokeRect(14, 14, w - 28, h - 28);
  ectx.strokeStyle = '#ffc947';
  ectx.lineWidth = 4;
  ectx.strokeRect(14, 14, w - 28, h - 28);

  // Sun wheel at top
  ctx.beginPath();
  ctx.arc(w / 2, 62, 22, 0, Math.PI * 2);
  ctx.stroke();
  ectx.beginPath();
  ectx.arc(w / 2, 62, 22, 0, Math.PI * 2);
  ectx.stroke();

  // Ogham stem below
  ctx.beginPath();
  ctx.moveTo(w / 2, 98);
  ctx.lineTo(w / 2, h - 28);
  ctx.stroke();
  ectx.beginPath();
  ectx.moveTo(w / 2, 98);
  ectx.lineTo(w / 2, h - 28);
  ectx.stroke();

  for (let ny = 114; ny <= 202; ny += 16) {
    const left = ny % 32 === 0 ? -24 : 0;
    const right = ny % 32 === 0 ? 0 : 24;
    ctx.beginPath();
    ctx.moveTo(w / 2 + left, ny);
    ctx.lineTo(w / 2 + right, ny);
    ctx.stroke();
    ectx.beginPath();
    ectx.moveTo(w / 2 + left, ny);
    ectx.lineTo(w / 2 + right, ny);
    ectx.stroke();
  }

  return {
    map: finishTex(c, true, maxAniso),
    bumpMap: finishTex(b, false, maxAniso),
    emissiveMap: finishTex(e, false, maxAniso),
  };
}

/** 7. Glowing floor pressure plate texture */
function buildPressurePlate(maxAniso: number): THREE.CanvasTexture {
  const size = 128;
  const [c, ctx] = makeCanvas(size, size);
  ctx.fillStyle = '#333942';
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = '#62ecff';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, size - 20, size - 20);
  ctx.beginPath();
  ctx.arc(64, 64, 30, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#bdf8ff';
  ctx.beginPath();
  ctx.arc(64, 64, 12, 0, Math.PI * 2);
  ctx.fill();
  return finishTex(c, true, maxAniso);
}

/** 8. Doom-style pixel-art Northern Chieftain NPC sprite */
function buildChieftainSprite(): THREE.CanvasTexture {
  const w = 48;
  const h = 64;
  const [c, ctx] = makeCanvas(w, h);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, w, h);

  const px = (x: number, y: number, pw: number, ph: number, col: string) => {
    ctx.fillStyle = col;
    ctx.fillRect(x, y, pw, ph);
  };

  // Ground shadow
  px(10, 59, 28, 4, 'rgba(0,0,0,0.38)');

  // Boots & Celtic tartan trews
  px(15, 48, 7, 12, '#472a18');
  px(26, 48, 7, 12, '#472a18');
  px(16, 40, 16, 10, '#2a4a6e');
  px(18, 42, 12, 6, '#3a6696');

  // Royal emerald Donegal cloak
  px(10, 21, 28, 25, '#145229');
  px(12, 22, 24, 22, '#1e783c');
  px(14, 23, 20, 18, '#28964c');

  // Cream woollen léine tunic & golden Uí Néill brooch/belt
  px(16, 23, 16, 18, '#e6dcc5');
  px(16, 36, 16, 4, '#5e3819');
  px(22, 35, 4, 6, '#f4c64f');
  // Golden neck torc & sun brooch on shoulder
  px(19, 22, 10, 3, '#f8cc28');
  px(13, 23, 5, 5, '#f8cc28');
  px(14, 24, 3, 3, '#ff8e24');

  // Head, red-brown Celtic beard & bronze circlet crown
  px(18, 8, 12, 13, '#f2c19c');
  px(17, 15, 14, 7, '#8f3f1e'); // proud beard
  px(19, 17, 10, 4, '#b85428');
  px(20, 12, 2, 2, '#1b1d24');
  px(26, 12, 2, 2, '#1b1d24');
  // Hair & golden circlet
  px(16, 6, 16, 5, '#8f3f1e');
  px(17, 7, 14, 3, '#f8cc28');
  px(23, 6, 2, 3, '#ffffff');

  // Tall oak spear held in right hand & round bronze boss shield in left
  px(36, 6, 3, 52, '#5c361a');
  px(35, 2, 5, 8, '#cfd8e3');
  px(36, 1, 3, 3, '#ffffff');
  px(5, 28, 9, 16, '#8c5a2b');
  px(7, 30, 5, 12, '#c98c38');
  px(8, 34, 3, 4, '#ffe566');

  return finishTex(c, true, 1, 1, 1, true);
}

/** 9. Doom-style pixel-art Wild Boar sprite (patrol, telegraphing red charge, or stunned!) */
function buildBoarSprite(mode: 'patrol' | 'telegraph' | 'stunned'): THREE.CanvasTexture {
  const w = 56;
  const h = 44;
  const [c, ctx] = makeCanvas(w, h);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, w, h);

  const px = (x: number, y: number, pw: number, ph: number, col: string) => {
    ctx.fillStyle = col;
    ctx.fillRect(x, y, pw, ph);
  };

  const isTele = mode === 'telegraph';
  const isStun = mode === 'stunned';

  const furDark = isTele ? '#521814' : '#2e221b';
  const furMid = isTele ? '#8a2b20' : '#573f32';
  const furLight = isTele ? '#bd4532' : '#7a5a48';
  const crest = isTele ? '#ff6940' : '#3a2b22';

  // Ground shadow
  px(10, 38, 36, 4, 'rgba(0,0,0,0.42)');

  // Sturdy hooves & legs
  px(13, 31, 6, 8, furDark);
  px(21, 32, 6, 7, furDark);
  px(31, 31, 6, 8, furDark);
  px(38, 32, 6, 7, furDark);

  // Stocky bristled boar body (facing viewer aggressively!)
  px(10, 15, 36, 18, furDark);
  px(12, 16, 32, 15, furMid);
  px(14, 17, 28, 8, furLight);

  // Spiky dorsal bristles along back
  px(15, 11, 26, 5, crest);
  px(18, 9, 4, 4, crest);
  px(25, 8, 6, 5, crest);
  px(34, 9, 4, 4, crest);

  // Pointed ears
  px(13, 12, 6, 6, furDark);
  px(14, 13, 4, 4, '#a66b60');
  px(37, 12, 6, 6, furDark);
  px(38, 13, 4, 4, '#a66b60');

  // Broad snout & nostrils
  px(19, 23, 18, 10, '#9c6e60');
  px(21, 25, 14, 6, '#c48d7e');
  px(23, 27, 3, 3, '#261412');
  px(30, 27, 3, 3, '#261412');

  // Curved white ivory tusks!
  px(15, 25, 5, 6, '#ffffff');
  px(13, 21, 4, 6, '#fff8d4');
  px(36, 25, 5, 6, '#ffffff');
  px(39, 21, 4, 6, '#fff8d4');

  // Fierce eyes (or dizzy X eyes when stunned!)
  if (isStun) {
    px(19, 19, 4, 4, '#ffe14d');
    px(33, 19, 4, 4, '#ffe14d');
    // Dizzy stars overhead!
    px(14, 2, 5, 5, '#ffe14d');
    px(26, 0, 5, 5, '#ffffff');
    px(38, 3, 5, 5, '#ffae2b');
  } else {
    px(19, 19, 4, 4, isTele ? '#ff2a1f' : '#111111');
    px(20, 20, 2, 2, isTele ? '#ffffff' : '#ff6644');
    px(33, 19, 4, 4, isTele ? '#ff2a1f' : '#111111');
    px(34, 20, 2, 2, isTele ? '#ffffff' : '#ff6644');
  }

  // Red telegraph exclamation mark above boar when pawing the ground to charge!
  if (isTele) {
    px(25, 0, 6, 8, '#ff261b');
    px(26, 1, 4, 5, '#ffe46b');
    px(25, 9, 6, 3, '#ff261b');
  }

  return finishTex(c, true, 1, 1, 1, true);
}

/** 10. Glowing Ogham Keystone pixel billboard icon */
function buildKeystoneSprite(): THREE.CanvasTexture {
  const size = 40;
  const [c, ctx] = makeCanvas(size, size);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, size, size);

  const px = (x: number, y: number, w: number, h: number, col: string) => {
    ctx.fillStyle = col;
    ctx.fillRect(x, y, w, h);
  };

  // Golden aura
  px(8, 3, 24, 34, 'rgba(255, 214, 74, 0.32)');
  // Tapered standing keystone
  px(12, 5, 16, 30, '#2a2e38');
  px(13, 6, 14, 28, '#667085');
  px(15, 8, 10, 24, '#8d99b3');
  // Glowing Ogham stem & notches
  px(19, 10, 2, 20, '#ffe86b');
  px(15, 13, 5, 2, '#62f0ff');
  px(20, 17, 5, 2, '#62f0ff');
  px(15, 21, 10, 2, '#ffe86b');
  px(20, 25, 5, 2, '#62f0ff');

  return finishTex(c, true, 1, 1, 1, true);
}

/** 11. Stone dust & golden burst pixel puff */
function buildDustPuff(): THREE.CanvasTexture {
  const size = 20;
  const [c, ctx] = makeCanvas(size, size);
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = 'rgba(186,178,162,0.55)';
  ctx.fillRect(3, 3, 14, 14);
  ctx.fillStyle = '#d9d2c3';
  ctx.fillRect(5, 5, 10, 10);
  ctx.fillStyle = '#fff5d6';
  ctx.fillRect(8, 8, 4, 4);
  return finishTex(c, true, 1, 1, 1, true);
}

export function createGriananTextures(maxAniso: number): GriananTextureLibrary {
  const dryStone = buildDryStone(maxAniso);
  const crackedWall = buildCrackedWall(maxAniso);
  const flagstone = buildFlagstone(maxAniso);
  const hillGrass = buildHillGrass(maxAniso);
  const stoneGate = buildStoneGate(maxAniso);
  const tablet = buildTablet(maxAniso);
  const pressurePlate = buildPressurePlate(maxAniso);

  const chieftainSprite = buildChieftainSprite();
  const boarPatrol = buildBoarSprite('patrol');
  const boarTelegraph = buildBoarSprite('telegraph');
  const boarStunned = buildBoarSprite('stunned');
  const keystoneSprite = buildKeystoneSprite();
  const dustPuff = buildDustPuff();

  const all: THREE.Texture[] = [
    dryStone.map,
    dryStone.bumpMap,
    crackedWall.map,
    crackedWall.bumpMap,
    ...(crackedWall.emissiveMap ? [crackedWall.emissiveMap] : []),
    flagstone.map,
    flagstone.bumpMap,
    hillGrass.map,
    hillGrass.bumpMap,
    stoneGate.map,
    stoneGate.bumpMap,
    ...(stoneGate.emissiveMap ? [stoneGate.emissiveMap] : []),
    tablet.map,
    tablet.bumpMap,
    ...(tablet.emissiveMap ? [tablet.emissiveMap] : []),
    pressurePlate,
    chieftainSprite,
    boarPatrol,
    boarTelegraph,
    boarStunned,
    keystoneSprite,
    dustPuff,
  ];

  return {
    dryStone,
    crackedWall,
    flagstone,
    hillGrass,
    stoneGate,
    tablet,
    pressurePlate,
    chieftainSprite,
    boarPatrol,
    boarTelegraph,
    boarStunned,
    keystoneSprite,
    dustPuff,
    dispose: () => {
      for (const tex of all) tex.dispose();
    },
  };
}
