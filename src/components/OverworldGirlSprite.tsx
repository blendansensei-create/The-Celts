import React, { useEffect, useRef } from 'react';

// Higher-detail 32x32 pixel-art sprite for the Celtic girl on the Ancient Éire Overworld Map.
// Crisp 1px dark outline, clearer braided ginger hair, emerald beret & cloak, golden brooch,
// cream Celtic tunic, leather belt & boots, plus a gentle 2-frame idle animation.

const MAP_GIRL_PALETTE: Record<string, string> = {
  K: '#14110f', // Crisp thin 1px dark outline
  R: '#d94816', // Rich Celtic auburn-red hair
  O: '#fa8334', // Bright ginger highlight
  D: '#8a230a', // Deep auburn shadow & braid creases
  G: '#0e7a35', // Emerald Irish cloak & beret
  L: '#3ec454', // Bright emerald highlight fold
  E: '#074a20', // Deep forest cloak shade
  S: '#fcdab0', // Warm peach skin
  C: '#f0b886', // Soft skin shadow
  P: '#f48989', // Rosy cheeks
  W: '#ffffff', // Crisp eye glint
  T: '#f4ebd0', // Cream Celtic tunic
  U: '#d6c79c', // Tunic fold shadow
  Y: '#f8cc28', // Golden Celtic brooch, beret button & belt buckle
  A: '#c48e12', // Warm gold shade
  B: '#6e3a16', // Warm leather belt & boots
  M: '#9c5a2a', // Leather boot highlight
};

const W = 32;
const H = 32;

// 32x32 pixel matrix (each row strictly 32 chars, centered horizontally)
const FRAME_IDLE_0: string[] = [
  '_____________KKKK_______________',
  '___________KKYGGYKK_____________',
  '_________KKGGLLLLGGKK___________',
  '________KGGGLLLLLLGGGK__________',
  '_______KGGGGGGGGGGGGGGK_________',
  '_______KGGEEEEEEEEEEGGK_________',
  '______KKRORRROOORRROROKK________',
  '_____KDRROOORRRRRROOORRDK_______',
  '_____KDRROCSSSSSSSSCORRDK_______',
  '____KDRROKSSSSSSSSSSKORRDK______',
  '____KDRRKSKWSSSSSSKWKSRRDK______',
  '____KDRRKSKKSSSSSSKKKSRRDK______',
  '____KDRRKSPSCSSSSCSPSRRDK_______',
  '____KDRRKKSSSSSSSSSSKKRDK_______',
  '_____KDRDKKCCCCCCCCKKDRDK_______',
  '_____KDRKKKGGYYYYGGKKKRDK_______',
  '____KDDKGGGGLAYYAGGGGLKDDK______',
  '____KKKGGLLGGTTTTGGLLGGKKK______',
  '____KGGGLLGGTTUTTTGGLLGGGK______',
  '___KGGGGLGGGTTTTTTGGGLGGGGK_____',
  '___KSSGGLGGGBBYYBBGGGLGGSSK_____',
  '___KKKGGEGGGTTUTTTGGGEGGKKK_____',
  '____KGGEEGGGTTTTTTGGGEEGGK______',
  '____KGGEEGGGTTUUTTGGGEEGGK______',
  '_____KGEGGGGTUUUUTGGGGEGK_______',
  '_____KKGGGGGGYYYYGGGGGGKK_______',
  '______KGGEEGGEEEEGGEEGGK________',
  '______KKKKKBBKKKKBBKKKKK________',
  '________KKBMMK__KMMBKK__________',
  '________KBBMBK__KBMBBK__________',
  '________KKKKKK__KKKKKK__________',
  '________________________________',
];

// Gentle 1px squash-and-breathe idle frame (shifts head/shoulders 1px down with subtle braid sway)
const FRAME_IDLE_1: string[] = [
  '________________________________',
  '_____________KKKK_______________',
  '___________KKYGGYKK_____________',
  '_________KKGGLLLLGGKK___________',
  '________KGGGLLLLLLGGGK__________',
  '_______KGGGGGGGGGGGGGGK_________',
  '_______KGGEEEEEEEEEEGGK_________',
  '______KKRORRROOORRROROKK________',
  '_____KDRROOORRRRRROOORRDK_______',
  '_____KDRROCSSSSSSSSCORRDK_______',
  '____KDRROKSSSSSSSSSSKORRDK______',
  '____KDRRKSKWSSSSSSKWKSRRDK______',
  '____KDRRKSKKSSSSSSKKKSRRDK______',
  '____KDRRKSPSCSSSSCSPSRRDK_______',
  '____KDRRKKSSSSSSSSSSKKRDK_______',
  '_____KDRDKKGGYYYYGGKKDRDK_______',
  '____KDDKGGGGLAYYAGGGGLKDDK______',
  '____KKKGGLLGGTTTTGGLLGGKKK______',
  '___KGGGGLLGGTTUTTTGGLLGGGGK_____',
  '___KSSGGLGGGTTTTTTGGGLGGSSK_____',
  '___KKKGGEGGGBBYYBBGGGEGGKKK_____',
  '____KGGEEGGGTTUTTTGGGEEGGK______',
  '____KGGEEGGGTTTTTTGGGEEGGK______',
  '_____KGEGGGGTUUUUTGGGGEGK_______',
  '_____KGGGGGTTUUUUUTGGGGGK_______',
  '_____KKGGGGGGYYYYGGGGGGKK_______',
  '______KGGEEGGEEEEGGEEGGK________',
  '______KKKKKBBKKKKBBKKKKK________',
  '________KKBMMK__KMMBKK__________',
  '________KBBMBK__KBMBBK__________',
  '________KKKKKK__KKKKKK__________',
  '________________________________',
];

// Joyful mid-hop frame when leaping between map locations
const FRAME_HOP: string[] = [
  '_____________KKKK_______________',
  '___________KKYGGYKK_____________',
  '_________KKGGLLLLGGKK___________',
  '________KGGGLLLLLLGGGK__________',
  '_______KGGGGGGGGGGGGGGK_________',
  '_______KGGEEEEEEEEEEGGK_________',
  '______KKRORRROOORRROROKK________',
  '_____KDRROOORRRRRROOORRDK_______',
  '_____KDRROCSSSSSSSSCORRDK_______',
  '____KDRROKSSSSSSSSSSKORRDK______',
  '____KDRRKSKWSSSSSSKWKSRRDK______',
  '____KDRRKSKKSSSSSSKKKSRRDK______',
  '____KDRRKSPSCSSSSCSPSRRDK_______',
  '____KDRRKKSSSSSSSSSSKKRDK_______',
  '_____KDRDKKCCCCCCCCKKDRDK_______',
  '____KKDRKKKGGYYYYGGKKKRDKK______',
  '___KSSKGGGGGLAYYAGGGGLGKSSK_____',
  '___KKKGGGLLGGTTTTGGLLGGGKKK_____',
  '____KGGGLLGGTTUTTTGGLLGGGK______',
  '____KGGGGLGGTTTTTTGGGLGGGK______',
  '___KGGGGEGGGBBYYBBGGGEGGGGK_____',
  '___KKGGEEGGGTTUTTTGGGEEGGKK_____',
  '____KKGEEGGGTTTTTTGGGEEGKK______',
  '_____KGEGGGGTUUUUTGGGGEGK_______',
  '_____KKGGGGGGYYYYGGGGGGKK_______',
  '______KGGEEGGEEEEGGEEGGK________',
  '_____KKBMMKK______KKMMBKK_______',
  '_____KBBMBK________KBMBBK_______',
  '_____KKKKKK________KKKKKK_______',
  '________________________________',
  '________________________________',
  '________________________________',
];

function drawMatrix(
  ctx: CanvasRenderingContext2D,
  rows: string[],
  facingLeft: boolean
) {
  ctx.clearRect(0, 0, W, H);
  ctx.imageSmoothingEnabled = false;

  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    for (let c = 0; c < row.length; c++) {
      const ch = row[c];
      if (ch === '_') continue;
      const color = MAP_GIRL_PALETTE[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      const col = facingLeft ? W - 1 - c : c;
      ctx.fillRect(col, r, 1, 1);
    }
  }
}

interface OverworldGirlSpriteProps {
  className?: string;
  facingLeft?: boolean;
  isHopping?: boolean;
}

/**
 * Refined, high-detail 32x32 pixel-art Celtic explorer sprite for the Ancient Éire Overworld Map.
 */
export function OverworldGirlSprite({
  className = 'w-9 h-9 sm:w-10 sm:h-10',
  facingLeft = false,
  isHopping = false,
}: OverworldGirlSpriteProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (isHopping) {
      drawMatrix(ctx, FRAME_HOP, facingLeft);
      return;
    }

    let tick = 0;
    drawMatrix(ctx, FRAME_IDLE_0, facingLeft);
    const timer = window.setInterval(() => {
      tick = (tick + 1) % 2;
      drawMatrix(ctx, tick === 0 ? FRAME_IDLE_0 : FRAME_IDLE_1, facingLeft);
    }, 420);

    return () => window.clearInterval(timer);
  }, [facingLeft, isHopping]);

  return (
    <canvas
      ref={canvasRef}
      width={W}
      height={H}
      style={{ imageRendering: 'pixelated' }}
      className={className}
      aria-hidden="true"
    />
  );
}
