import React, { useEffect, useRef } from 'react';

// Authentic limited NES palette for our cute red-haired Celtic girl sprite
export const NES_GIRL_PALETTE: Record<string, string> = {
  K: '#12100e', // Crisp NES dark outline
  R: '#d83808', // Classic NES bright red hair
  O: '#fc7828', // Bouncy ginger highlight
  D: '#8c1c08', // Deep auburn hair shade & braid
  G: '#007c2c', // Emerald green cloak & beret
  L: '#38c044', // Bright Irish green highlight
  E: '#004818', // Deep forest cloak shadow
  S: '#fcd8a8', // Warm peach skin
  P: '#f88888', // Cute rosy pixel cheeks
  W: '#fcfcfc', // Shiny eye sparkle pixel
  T: '#f0e4b8', // Cream Celtic tunic
  Y: '#f8cc28', // Tiny gold brooch, belt buckle & beret button
  B: '#7c4014', // Warm leather boots & belt
  H: '#44c858', // Optional Shamrock power-up sparkle accent
};

export const SPRITE_W = 20;
export const SPRITE_H = 24;

export type GirlFrameName = 'idle0' | 'idle1' | 'run0' | 'run1' | 'run2' | 'jump' | 'skid';

// Hand-crafted 20x24 pixel-art matrices (every string is strictly 20 chars)
// Facing RIGHT by default; mirrored horizontally for LEFT.
const HEAD_TOP = [
  '________KYYK________',
  '______KKGGGGKK______',
  '_____KGGLLLLGGK_____',
  '____KGGGGGGGGGGK____',
  '___KKGEEEEEEEEGKK___',
  '__KKRORRRORRROROKK__',
  '__KRRROORRRROORRRK__',
  '_KDRROSSSSSSSSORRDK_',
  '_KDRRSkWSSSSkWSSRDK_',
  '_KDRRSKKSSSSKKSSRDK_',
  '_KDRRSPSSSSSSSPSRDK_',
  '__KDDRSSSSSSSSSRDK__',
];

// Normalize eye sparkle char lowercase 'k' -> 'K'
const norm = (rows: string[]) => rows.map((r) => r.replace(/k/g, 'K'));

const BASE_HEAD = norm(HEAD_TOP);

// Cute 1px squash-and-bounce head variant for classic 2-frame NES idle bob
const BOUNCE_HEAD = [
  '____________________',
  '________KYYK________',
  '______KKGGGGKK______',
  '_____KGGLLLLGGK_____',
  '____KGGGGGGGGGGK____',
  '___KKGEEEEEEEEGKK___',
  '__KKRORRRORRROROKK__',
  '__KRRROORRRROORRRK__',
  '_KDRROSSSSSSSSORRDK_',
  '_KDRRSKWSSSSKWSSRDK_',
  '_KDRRSKKSSSSKKSSRDK_',
  '_KDRRSPSSSSSSSPSRDK_',
];

const BODY_IDLE0 = [
  '___KKKGGYYYYGGKKK___',
  '__KGGGLGYGGLGGGLGK__',
  '_KGGGLGGTTTTGGLGGK__',
  '_KSSGGLGTTTTGGLSSK__',
  '_KGGGGGTTTTTTGGGGK__',
  '__KEGGGGBYYBGGGEK___',
  '__KEEGGGTTTTGGEEK___',
  '___KEGGGTTTTGGEK____',
  '___KKGGEEGGEEGGKK___',
  '____KBBK____KBBK____',
  '____KBBBK__KBBBK____',
  '____KKKK____KKKK____',
];

const BODY_IDLE1 = [
  '__KDDRSSSSSSSSSRDK__',
  '___KKKGGYYYYGGKKK___',
  '__KGGGLGYGGLGGGLGK__',
  '_KGGGLGGTTTTGGLGGK__',
  '_KSSGGLGTTTTGGLSSK__',
  '_KGGGGGTTTTTTGGGGK__',
  '__KEGGGGBYYBGGGEK___',
  '__KEEGGGTTTTGGEEK___',
  '___KEGGGTTTTGGEK____',
  '____KBBK____KBBK____',
  '____KBBBK__KBBBK____',
  '____KKKK____KKKK____',
];

const BODY_RUN0 = [
  '__KKKKGGYYYYGGKK____',
  '_KGGGGLGYGGLGGGLK___',
  'KGGGLGGGTTTTGGSSK___',
  'KEGGGLGGTTTTGGKKK___',
  '_KEGGGGTTTTTTGGK____',
  '__KEGGGGBYYBGGK_____',
  '___KEGGGTTTTGGK_____',
  '____KGGEEGGEEGK_____',
  '___KBBBK___KBBK_____',
  '__KBBBK_____KBBBK___',
  '__KKKK_______KKKK___',
  '____________________',
];

const BODY_RUN1 = [
  '___KKKGGYYYYGGKKK___',
  '__KGGGLGYGGLGGGLGK__',
  '_KGGGLGGTTTTGGLGGK__',
  '_KSSGGLGTTTTGGLSSK__',
  '__KGGGGTTTTTTGGGK___',
  '__KEGGGGBYYBGGGEK___',
  '___KEGGGTTTTGGEK____',
  '____KGGEEGGEEGK_____',
  '_____KBBK__KBBK_____',
  '____KBBBK__KBBBK____',
  '____KKKK____KKKK____',
  '____________________',
];

const BODY_RUN2 = [
  '__KKKKGGYYYYGGKK____',
  '_KGGGGLGYGGLGGGLK___',
  'KGGGLGGGTTTTGGLGK___',
  'KEGGGLGGTTTTGGLSSK__',
  '_KEGGGGTTTTTTGGKK___',
  '__KEGGGGBYYBGGK_____',
  '___KEGGGTTTTGGK_____',
  '____KGGEEGGEEGK_____',
  '____KBBK__KBBBK_____',
  '___KBBBK___KBBK_____',
  '___KKKK_____KKKK____',
  '____________________',
];

const BODY_JUMP = [
  '__KKKKGGYYYYGGKKSSK_',
  '_KGGGGLGYGGLGGGLSSK_',
  'KGGGLGGGTTTTGGGLKK__',
  'KEGGGLGGTTTTGGLGK___',
  'KKEGGGGTTTTTTGGGK___',
  '__KEGGGGBYYBGGGEK___',
  '___KEGGGTTTTGGEK____',
  '___KGGEEGGGGEEGK____',
  '__KBBBK______KBBK___',
  '__KKKK______KBBBK___',
  '_____________KKKK___',
  '____________________',
];

const BODY_SKID = [
  '___KKKGGYYYYGGKK____',
  '__KGGGLGYGGLGGGLKK__',
  '_KGGGLGGTTTTGGLSSK__',
  '_KEGGLGGTTTTGGLKK___',
  '__KEGGGTTTTTTGGK____',
  '___KGGGGBYYBGGGK____',
  '____KGGGTTTTGGK_____',
  '___KGGEEGGGGEEGK____',
  '__KBBBK____KBBBK____',
  '_KBBBK______KBBBK___',
  '_KKKK________KKKK___',
  '____________________',
];

export const NES_GIRL_FRAMES: Record<GirlFrameName, string[]> = {
  idle0: [...BASE_HEAD, ...BODY_IDLE0],
  idle1: [...BOUNCE_HEAD, ...BODY_IDLE1],
  run0: [...BASE_HEAD, ...BODY_RUN0],
  run1: [...BASE_HEAD, ...BODY_RUN1],
  run2: [...BASE_HEAD, ...BODY_RUN2],
  jump: [...BASE_HEAD, ...BODY_JUMP],
  skid: [...BASE_HEAD, ...BODY_SKID],
};

/**
 * Draw our exact 20x24 cute NES red-haired Celtic girl pixel sprite onto any Canvas 2D context.
 * Coordinates (x, y) represent the top-left corner of the drawn sprite.
 */
export function drawNesGirlFrame(
  ctx: CanvasRenderingContext2D,
  frameName: GirlFrameName,
  x: number,
  y: number,
  pixelScale = 1,
  facing: 1 | -1 = 1
) {
  const rows = NES_GIRL_FRAMES[frameName];
  const s = Math.max(1, pixelScale);
  const drawX = Math.round(x);
  const drawY = Math.round(y);

  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      if (ch === '_') continue;
      const color = NES_GIRL_PALETTE[ch];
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
  frame?: GirlFrameName;
}

/**
 * Reusable crisp pixelated React component displaying the exact same NES Celtic girl
 * on the Title Screen, the Overworld Map, and anywhere else in the game.
 */
export function CelticGirlPixelSprite({
  className = 'w-12 h-14',
  facingLeft = false,
  animateIdle = true,
  frame,
}: CelticGirlPixelSpriteProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const render = (activeFrame: GirlFrameName) => {
      ctx.clearRect(0, 0, SPRITE_W, SPRITE_H);
      ctx.imageSmoothingEnabled = false;
      drawNesGirlFrame(ctx, activeFrame, 0, 0, 1, facingLeft ? -1 : 1);
    };

    if (frame) {
      render(frame);
      return;
    }

    let tick = 0;
    render('idle0');
    if (!animateIdle) return;

    const timer = window.setInterval(() => {
      tick = (tick + 1) % 2;
      render(tick === 0 ? 'idle0' : 'idle1');
    }, 360);

    return () => window.clearInterval(timer);
  }, [facingLeft, animateIdle, frame]);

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
