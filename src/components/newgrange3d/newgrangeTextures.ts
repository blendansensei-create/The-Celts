import * as THREE from 'three';

export interface ProceduralTexturePair {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

export interface NewgrangeTextureLibrary {
  quartz: ProceduralTexturePair;
  kerbstone: ProceduralTexturePair;
  megalith: ProceduralTexturePair;
  corbelStone: ProceduralTexturePair;
  earthFloor: ProceduralTexturePair;
  tablet: ProceduralTexturePair & { emissiveMap: THREE.CanvasTexture };
  bronze: ProceduralTexturePair;
  grassMound: ProceduralTexturePair;
  dustMote: THREE.CanvasTexture;
  dispose: () => void;
}

/** Deterministic PRNG so procedural granite grain & moss look rich and consistent every load */
function createRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeCanvas(size = 512): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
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

/** 1. White Wicklow Quartz Cobble Wall (Newgrange's iconic exterior façade) */
function buildQuartzTextures(anisotropy: number): ProceduralTexturePair {
  const size = 512;
  const [cCol, ctxCol] = makeCanvas(size);
  const [cBump, ctxBump] = makeCanvas(size);
  const rng = createRng(104729);

  // Dark recessed mortar bed
  ctxCol.fillStyle = '#534d44';
  ctxCol.fillRect(0, 0, size, size);
  ctxBump.fillStyle = '#202020';
  ctxBump.fillRect(0, 0, size, size);

  // Packed rounded white & cream quartz cobbles with occasional dark granite inclusions
  const rows = 14;
  const rowH = size / rows;
  for (let r = 0; r < rows; r++) {
    const cols = 10 + (r % 2);
    const colW = size / cols;
    const offset = (r % 2) * (colW * 0.5);

    for (let c = -1; c <= cols; c++) {
      const cx = c * colW + offset + (rng() - 0.5) * 8;
      const cy = r * rowH + rowH * 0.5 + (rng() - 0.5) * 6;
      const rx = colW * (0.4 + rng() * 0.12);
      const ry = rowH * (0.38 + rng() * 0.14);
      const rot = (rng() - 0.5) * 0.45;
      const isDarkStone = rng() < 0.085;

      const baseL = isDarkStone ? 92 + rng() * 34 : 212 + rng() * 34;
      const tintR = Math.min(255, Math.round(baseL + (rng() - 0.35) * 14));
      const tintG = Math.min(255, Math.round(baseL - rng() * 6));
      const tintB = Math.min(255, Math.round(baseL - 8 - rng() * 14));

      ctxCol.save();
      ctxCol.translate(cx, cy);
      ctxCol.rotate(rot);
      const grad = ctxCol.createRadialGradient(-rx * 0.25, -ry * 0.25, 2, 0, 0, Math.max(rx, ry));
      grad.addColorStop(0, `rgb(${Math.min(255, tintR + 18)}, ${Math.min(255, tintG + 16)}, ${Math.min(255, tintB + 12)})`);
      grad.addColorStop(0.72, `rgb(${tintR}, ${tintG}, ${tintB})`);
      grad.addColorStop(1, `rgb(${Math.max(40, tintR - 46)}, ${Math.max(38, tintG - 44)}, ${Math.max(36, tintB - 42)})`);
      ctxCol.fillStyle = grad;
      ctxCol.beginPath();
      ctxCol.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctxCol.fill();
      ctxCol.restore();

      ctxBump.save();
      ctxBump.translate(cx, cy);
      ctxBump.rotate(rot);
      const bGrad = ctxBump.createRadialGradient(-rx * 0.18, -ry * 0.18, 2, 0, 0, Math.max(rx, ry));
      bGrad.addColorStop(0, '#f2f2f2');
      bGrad.addColorStop(0.75, '#b6b6b6');
      bGrad.addColorStop(1, '#343434');
      ctxBump.fillStyle = bGrad;
      ctxBump.beginPath();
      ctxBump.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctxBump.fill();
      ctxBump.restore();
    }
  }

  // Subtle green lichen & golden weather streaks in crevices
  for (let i = 0; i < 65; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const rad = 5 + rng() * 16;
    ctxCol.fillStyle = rng() < 0.6 ? 'rgba(72, 92, 54, 0.20)' : 'rgba(154, 134, 86, 0.16)';
    ctxCol.beginPath();
    ctxCol.arc(x, y, rad, 0, Math.PI * 2);
    ctxCol.fill();
  }

  return {
    map: finishTexture(cCol, true, anisotropy, 3, 1.2, true),
    bumpMap: finishTexture(cBump, false, anisotropy, 3, 1.2, true),
  };
}

/** 2. Entrance Kerbstone (K1) with carved Celtic Triple-Spiral / Triskelion motif */
function buildKerbstoneTextures(anisotropy: number): ProceduralTexturePair {
  const size = 512;
  const [cCol, ctxCol] = makeCanvas(size);
  const [cBump, ctxBump] = makeCanvas(size);
  const rng = createRng(52001);

  // Warm weathered granite base
  ctxCol.fillStyle = '#9b968a';
  ctxCol.fillRect(0, 0, size, size);
  ctxBump.fillStyle = '#c4c4c4';
  ctxBump.fillRect(0, 0, size, size);

  // Natural granite grain speckles & strata
  for (let i = 0; i < 3600; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const v = Math.floor(115 + rng() * 82);
    const sz = 1 + rng() * 3.2;
    ctxCol.fillStyle = `rgba(${v}, ${v - 3}, ${v - 10}, 0.34)`;
    ctxCol.fillRect(x, y, sz, sz);
    const bv = Math.floor(150 + (rng() - 0.5) * 60);
    ctxBump.fillStyle = `rgba(${bv}, ${bv}, ${bv}, 0.35)`;
    ctxBump.fillRect(x, y, sz, sz);
  }

  // Natural stone fracture veins
  for (let k = 0; k < 7; k++) {
    ctxCol.strokeStyle = 'rgba(46, 42, 36, 0.45)';
    ctxCol.lineWidth = 1.6;
    ctxBump.strokeStyle = 'rgba(40, 40, 40, 0.7)';
    ctxBump.lineWidth = 2.4;
    let x = rng() * size;
    let y = rng() * size;
    ctxCol.beginPath();
    ctxBump.beginPath();
    ctxCol.moveTo(x, y);
    ctxBump.moveTo(x, y);
    for (let s = 0; s < 8; s++) {
      x += (rng() - 0.5) * 70;
      y += (rng() - 0.3) * 55;
      ctxCol.lineTo(x, y);
      ctxBump.lineTo(x, y);
    }
    ctxCol.stroke();
    ctxBump.stroke();
  }

  // Helper to carve an authentic Neolithic spiral groove into both color & bump maps
  const drawCarvedSpiral = (cx: number, cy: number, maxR: number, turns: number, dir = 1) => {
    const steps = 190;
    const trace = (ctx: CanvasRenderingContext2D) => {
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const angle = t * Math.PI * 2 * turns * dir;
        const r = t * maxR;
        const px = cx + Math.cos(angle) * r;
        const py = cy + Math.sin(angle) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    };

    // Light raised chisel lip
    ctxCol.lineCap = 'round';
    ctxCol.strokeStyle = 'rgba(226, 220, 204, 0.52)';
    ctxCol.lineWidth = 9.5;
    trace(ctxCol);

    // Deep dark carved groove
    ctxCol.strokeStyle = 'rgba(54, 49, 41, 0.88)';
    ctxCol.lineWidth = 5.2;
    trace(ctxCol);

    // Bump map deep trough
    ctxBump.lineCap = 'round';
    ctxBump.strokeStyle = '#efefef';
    ctxBump.lineWidth = 10;
    trace(ctxBump);
    ctxBump.strokeStyle = '#181818';
    ctxBump.lineWidth = 5.8;
    trace(ctxBump);
  };

  // Iconic Newgrange Triple-Spiral (Triskelion) on left-center + companion double spirals & lozenges
  drawCarvedSpiral(172, 224, 54, 3.2, 1);
  drawCarvedSpiral(268, 224, 54, 3.2, -1);
  drawCarvedSpiral(220, 310, 54, 3.2, 1);

  // Connecting S-scrolls & right-side twin spirals like real Kerbstone 1
  drawCarvedSpiral(384, 218, 48, 2.8, -1);
  drawCarvedSpiral(388, 322, 44, 2.6, 1);
  drawCarvedSpiral(78, 266, 40, 2.5, -1);

  // Carved diamond lozenge trim along top and bottom borders
  const drawBorderLozenges = (yPos: number) => {
    for (let x = 28; x < size - 20; x += 56) {
      const drawDiamond = (ctx: CanvasRenderingContext2D) => {
        ctx.beginPath();
        ctx.moveTo(x, yPos - 18);
        ctx.lineTo(x + 22, yPos);
        ctx.lineTo(x, yPos + 18);
        ctx.lineTo(x - 22, yPos);
        ctx.closePath();
        ctx.stroke();
      };
      ctxCol.strokeStyle = 'rgba(62, 56, 46, 0.72)';
      ctxCol.lineWidth = 4;
      drawDiamond(ctxCol);
      ctxBump.strokeStyle = '#242424';
      ctxBump.lineWidth = 5;
      drawDiamond(ctxBump);
    }
  };
  drawBorderLozenges(72);
  drawBorderLozenges(442);

  // Mossy base edge & crevice cushions
  const mossGrad = ctxCol.createLinearGradient(0, size * 0.78, 0, size);
  mossGrad.addColorStop(0, 'rgba(54, 78, 38, 0)');
  mossGrad.addColorStop(1, 'rgba(42, 66, 28, 0.62)');
  ctxCol.fillStyle = mossGrad;
  ctxCol.fillRect(0, size * 0.78, size, size * 0.22);

  return {
    map: finishTexture(cCol, true, anisotropy, 1, 1, false),
    bumpMap: finishTexture(cBump, false, anisotropy, 1, 1, false),
  };
}

/** 3. Megalithic Orthostat Stone (granite grain, deep cracks, damp moss crevices, faint carvings) */
function buildMegalithTextures(anisotropy: number, seed: number, mossIntensity: number): ProceduralTexturePair {
  const size = 512;
  const [cCol, ctxCol] = makeCanvas(size);
  const [cBump, ctxBump] = makeCanvas(size);
  const rng = createRng(seed);

  ctxCol.fillStyle = '#6c6860';
  ctxCol.fillRect(0, 0, size, size);
  ctxBump.fillStyle = '#909090';
  ctxBump.fillRect(0, 0, size, size);

  // Broad rock planes & mottled mineral patches
  for (let i = 0; i < 180; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const w = 24 + rng() * 96;
    const h = 18 + rng() * 76;
    const v = Math.floor(72 + rng() * 68);
    ctxCol.fillStyle = `rgba(${v + 4}, ${v + 1}, ${v - 5}, 0.22)`;
    ctxCol.fillRect(x - w / 2, y - h / 2, w, h);

    const bv = Math.floor(90 + rng() * 110);
    ctxBump.fillStyle = `rgba(${bv}, ${bv}, ${bv}, 0.24)`;
    ctxBump.fillRect(x - w / 2, y - h / 2, w, h);
  }

  // Fine speckled granite crystals
  for (let i = 0; i < 4200; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const bright = rng() > 0.5;
    const sz = 1 + rng() * 2.5;
    ctxCol.fillStyle = bright ? 'rgba(205, 198, 184, 0.16)' : 'rgba(30, 28, 26, 0.24)';
    ctxCol.fillRect(x, y, sz, sz);
    ctxBump.fillStyle = bright ? 'rgba(225, 225, 225, 0.22)' : 'rgba(40, 40, 40, 0.24)';
    ctxBump.fillRect(x, y, sz, sz);
  }

  // Deep fractured rock crevices
  for (let c = 0; c < 14; c++) {
    let x = rng() * size;
    let y = rng() * size;
    const steps = 6 + Math.floor(rng() * 7);
    ctxCol.strokeStyle = 'rgba(24, 22, 19, 0.72)';
    ctxCol.lineWidth = 1.4 + rng() * 2.2;
    ctxBump.strokeStyle = 'rgba(18, 18, 18, 0.9)';
    ctxBump.lineWidth = 2.6 + rng() * 2.4;

    ctxCol.beginPath();
    ctxBump.beginPath();
    ctxCol.moveTo(x, y);
    ctxBump.moveTo(x, y);
    for (let s = 0; s < steps; s++) {
      x += (rng() - 0.5) * 65;
      y += (rng() - 0.45) * 65;
      ctxCol.lineTo(x, y);
      ctxBump.lineTo(x, y);
    }
    ctxCol.stroke();
    ctxBump.stroke();
  }

  // Moss patches creeping into crevices & damp lower edges
  for (let m = 0; m < Math.floor(42 * mossIntensity); m++) {
    const x = rng() * size;
    const y = size * 0.35 + rng() * size * 0.65;
    const r = 8 + rng() * 26;
    const grad = ctxCol.createRadialGradient(x, y, 2, x, y, r);
    grad.addColorStop(0, `rgba(54, 78, 36, ${0.42 * mossIntensity})`);
    grad.addColorStop(1, 'rgba(54, 78, 36, 0)');
    ctxCol.fillStyle = grad;
    ctxCol.beginPath();
    ctxCol.arc(x, y, r, 0, Math.PI * 2);
    ctxCol.fill();
  }

  return {
    map: finishTexture(cCol, true, anisotropy, 1, 1, true),
    bumpMap: finishTexture(cBump, false, anisotropy, 1, 1, true),
  };
}

/** 4. Packed Earth & Worn Flagstone Passage Floor */
function buildEarthFloorTextures(anisotropy: number): ProceduralTexturePair {
  const size = 512;
  const [cCol, ctxCol] = makeCanvas(size);
  const [cBump, ctxBump] = makeCanvas(size);
  const rng = createRng(99317);

  ctxCol.fillStyle = '#473c2e';
  ctxCol.fillRect(0, 0, size, size);
  ctxBump.fillStyle = '#5c5c5c';
  ctxBump.fillRect(0, 0, size, size);

  // Subtle worn flagstones embedded in packed earth
  for (let i = 0; i < 18; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const w = 52 + rng() * 72;
    const h = 42 + rng() * 62;
    const rot = (rng() - 0.5) * 0.4;
    const tone = Math.floor(78 + rng() * 34);

    ctxCol.save();
    ctxCol.translate(x, y);
    ctxCol.rotate(rot);
    ctxCol.fillStyle = `rgba(${tone + 6}, ${tone + 1}, ${tone - 8}, 0.55)`;
    ctxCol.fillRect(-w / 2, -h / 2, w, h);
    ctxCol.strokeStyle = 'rgba(28, 22, 16, 0.65)';
    ctxCol.lineWidth = 3;
    ctxCol.strokeRect(-w / 2, -h / 2, w, h);
    ctxCol.restore();

    ctxBump.save();
    ctxBump.translate(x, y);
    ctxBump.rotate(rot);
    ctxBump.fillStyle = '#b4b4b4';
    ctxBump.fillRect(-w / 2, -h / 2, w, h);
    ctxBump.strokeStyle = '#242424';
    ctxBump.lineWidth = 4;
    ctxBump.strokeRect(-w / 2, -h / 2, w, h);
    ctxBump.restore();
  }

  // Packed dirt grit & small river pebbles
  for (let i = 0; i < 4500; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 1 + rng() * 2.6;
    const d = Math.floor(48 + rng() * 62);
    ctxCol.fillStyle = `rgba(${d + 14}, ${d + 4}, ${d - 10}, 0.45)`;
    ctxCol.fillRect(x, y, r, r);
    const b = Math.floor(75 + rng() * 120);
    ctxBump.fillStyle = `rgba(${b}, ${b}, ${b}, 0.4)`;
    ctxBump.fillRect(x, y, r, r);
  }

  return {
    map: finishTexture(cCol, true, anisotropy, 6, 12, true),
    bumpMap: finishTexture(cBump, false, anisotropy, 6, 12, true),
  };
}

/** 5. Mossy Carved Stone Tablet with Glowing Amber Solstice Runes */
function buildTabletTextures(anisotropy: number) {
  const size = 512;
  const [cCol, ctxCol] = makeCanvas(size);
  const [cBump, ctxBump] = makeCanvas(size);
  const [cEmit, ctxEmit] = makeCanvas(size);
  const rng = createRng(77112);

  ctxCol.fillStyle = '#565c54';
  ctxCol.fillRect(0, 0, size, size);
  ctxBump.fillStyle = '#a8a8a8';
  ctxBump.fillRect(0, 0, size, size);
  ctxEmit.fillStyle = '#000000';
  ctxEmit.fillRect(0, 0, size, size);

  // Slate grain
  for (let i = 0; i < 2400; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const v = Math.floor(66 + rng() * 44);
    ctxCol.fillStyle = `rgba(${v}, ${v + 4}, ${v - 2}, 0.35)`;
    ctxCol.fillRect(x, y, 2, 2);
  }

  // Mossy outer rim
  ctxCol.strokeStyle = 'rgba(54, 96, 42, 0.72)';
  ctxCol.lineWidth = 34;
  ctxCol.strokeRect(18, 18, size - 36, size - 36);

  // Carved inner Celtic border + sun-spiral emblem + stylized rune lines
  const drawGlowingCarving = (ctx: CanvasRenderingContext2D, color: string, lw: number) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.lineCap = 'round';
    ctx.strokeRect(52, 52, size - 104, size - 104);

    // Top Sun & Triple-Spiral emblem
    ctx.beginPath();
    for (let i = 0; i <= 120; i++) {
      const t = i / 120;
      const ang = t * Math.PI * 2 * 2.6;
      const r = t * 54;
      const px = 256 + Math.cos(ang) * r;
      const py = 148 + Math.sin(ang) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Horizontal Ogham/carved inscription strokes
    const rows = [258, 310, 362, 412];
    rows.forEach((ry, idx) => {
      ctx.beginPath();
      ctx.moveTo(96, ry);
      ctx.lineTo(416, ry);
      ctx.stroke();
      for (let gx = 114; gx <= 398; gx += 28) {
        const up = (gx + idx * 17) % 3 !== 0;
        const down = (gx + idx * 11) % 2 === 0;
        ctx.beginPath();
        ctx.moveTo(gx, up ? ry - 14 : ry);
        ctx.lineTo(gx, down ? ry + 14 : ry);
        ctx.stroke();
      }
    });
  };

  drawGlowingCarving(ctxCol, '#f2c86b', 6);
  drawGlowingCarving(ctxBump, '#1b1b1b', 8);
  drawGlowingCarving(ctxEmit, '#ffbf47', 7);

  return {
    map: finishTexture(cCol, true, anisotropy, 1, 1, false),
    bumpMap: finishTexture(cBump, false, anisotropy, 1, 1, false),
    emissiveMap: finishTexture(cEmit, true, anisotropy, 1, 1, false),
  };
}

/** 6. Polished Celtic Bronze Mirror Disc (brushed concentric rings + sun engraving) */
function buildBronzeTextures(anisotropy: number): ProceduralTexturePair {
  const size = 512;
  const [cCol, ctxCol] = makeCanvas(size);
  const [cBump, ctxBump] = makeCanvas(size);

  const cx = size / 2;
  const cy = size / 2;
  const grad = ctxCol.createRadialGradient(cx - 40, cy - 40, 18, cx, cy, size * 0.5);
  grad.addColorStop(0, '#ffe39b');
  grad.addColorStop(0.55, '#d49a3a');
  grad.addColorStop(0.88, '#96631c');
  grad.addColorStop(1, '#5d3b10');
  ctxCol.fillStyle = grad;
  ctxCol.fillRect(0, 0, size, size);

  ctxBump.fillStyle = '#a0a0a0';
  ctxBump.fillRect(0, 0, size, size);

  // Fine lathe-brushed concentric rings
  for (let r = 12; r < size * 0.49; r += 5) {
    ctxCol.strokeStyle = r % 20 === 0 ? 'rgba(255, 240, 190, 0.25)' : 'rgba(92, 54, 14, 0.16)';
    ctxCol.lineWidth = r % 20 === 0 ? 2 : 1;
    ctxCol.beginPath();
    ctxCol.arc(cx, cy, r, 0, Math.PI * 2);
    ctxCol.stroke();

    ctxBump.strokeStyle = r % 20 === 0 ? '#d8d8d8' : '#707070';
    ctxBump.lineWidth = 1.5;
    ctxBump.beginPath();
    ctxBump.arc(cx, cy, r, 0, Math.PI * 2);
    ctxBump.stroke();
  }

  // Sunburst rays around outer bezel
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    ctxCol.strokeStyle = 'rgba(70, 42, 10, 0.42)';
    ctxCol.lineWidth = 3;
    ctxCol.beginPath();
    ctxCol.moveTo(cx + Math.cos(a) * 168, cy + Math.sin(a) * 168);
    ctxCol.lineTo(cx + Math.cos(a) * 234, cy + Math.sin(a) * 234);
    ctxCol.stroke();

    ctxBump.strokeStyle = '#3c3c3c';
    ctxBump.lineWidth = 4;
    ctxBump.beginPath();
    ctxBump.moveTo(cx + Math.cos(a) * 168, cy + Math.sin(a) * 168);
    ctxBump.lineTo(cx + Math.cos(a) * 234, cy + Math.sin(a) * 234);
    ctxBump.stroke();
  }

  return {
    map: finishTexture(cCol, true, anisotropy, 1, 1, false),
    bumpMap: finishTexture(cBump, false, anisotropy, 1, 1, false),
  };
}

/** 7. Lush Irish Grass Mound Turf crowning the top of Newgrange */
function buildGrassTextures(anisotropy: number): ProceduralTexturePair {
  const size = 256;
  const [cCol, ctxCol] = makeCanvas(size);
  const [cBump, ctxBump] = makeCanvas(size);
  const rng = createRng(33021);

  ctxCol.fillStyle = '#324e26';
  ctxCol.fillRect(0, 0, size, size);
  ctxBump.fillStyle = '#707070';
  ctxBump.fillRect(0, 0, size, size);

  for (let i = 0; i < 2400; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const g = Math.floor(66 + rng() * 58);
    ctxCol.fillStyle = `rgba(${Math.floor(g * 0.56)}, ${g}, ${Math.floor(g * 0.36)}, 0.55)`;
    ctxCol.fillRect(x, y, 2, 5 + rng() * 4);

    const b = Math.floor(90 + rng() * 110);
    ctxBump.fillStyle = `rgba(${b}, ${b}, ${b}, 0.45)`;
    ctxBump.fillRect(x, y, 2, 5);
  }

  return {
    map: finishTexture(cCol, true, anisotropy, 6, 6, true),
    bumpMap: finishTexture(cBump, false, anisotropy, 6, 6, true),
  };
}

/** 8. Soft radial glowing dust mote sprite */
function buildDustMoteTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(64);
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, 'rgba(255, 244, 198, 1)');
  g.addColorStop(0.42, 'rgba(255, 214, 128, 0.55)');
  g.addColorStop(1, 'rgba(255, 190, 90, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createNewgrangeTextures(renderer: THREE.WebGLRenderer): NewgrangeTextureLibrary {
  const anisotropy = renderer.capabilities.getMaxAnisotropy();
  const quartz = buildQuartzTextures(anisotropy);
  const kerbstone = buildKerbstoneTextures(anisotropy);
  const megalith = buildMegalithTextures(anisotropy, 44109, 1.0);
  const corbelStone = buildMegalithTextures(anisotropy, 88213, 0.55);
  const earthFloor = buildEarthFloorTextures(anisotropy);
  const tablet = buildTabletTextures(anisotropy);
  const bronze = buildBronzeTextures(anisotropy);
  const grassMound = buildGrassTextures(anisotropy);
  const dustMote = buildDustMoteTexture();

  const allTextures: THREE.Texture[] = [
    quartz.map,
    quartz.bumpMap,
    kerbstone.map,
    kerbstone.bumpMap,
    megalith.map,
    megalith.bumpMap,
    corbelStone.map,
    corbelStone.bumpMap,
    earthFloor.map,
    earthFloor.bumpMap,
    tablet.map,
    tablet.bumpMap,
    tablet.emissiveMap,
    bronze.map,
    bronze.bumpMap,
    grassMound.map,
    grassMound.bumpMap,
    dustMote,
  ];

  return {
    quartz,
    kerbstone,
    megalith,
    corbelStone,
    earthFloor,
    tablet,
    bronze,
    grassMound,
    dustMote,
    dispose: () => {
      for (const t of allTextures) t.dispose();
    },
  };
}
