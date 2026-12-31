import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react';
import { drawNesGirlFrame, GirlFrameName, SPRITE_H, SPRITE_W } from '../celticGirlSprite';
import {
  ChieftainPortrait,
  PictishSymbolIcon,
  PictishSymbolId,
  VoyagerBadgeIcon,
} from '../ScotlandPixelArt';
import {
  playRetroBeacon,
  playRetroBump,
  playRetroHurt,
  playRetroStageClear,
  playRetroStart,
  playRetroTorc,
} from '../../utils/retroAudio';

interface ScottishShoreRpgProps {
  muted: boolean;
  alreadyEarned: boolean;
  onHeartsChange: (hearts: number) => void;
  onEarnVoyagerBadge: () => void;
  onEnterCelticDash: () => void;
  onReturnToMap: () => void;
}

const W = 480;
const H = 270;

type FacingDir = 'up' | 'down' | 'left' | 'right';

interface ShoreDialogue {
  speaker: string;
  isChieftain: boolean;
  lines: string[];
}

const CHIEFTAIN_DIALOGUE: ShoreDialogue = {
  speaker: 'PICTISH CHIEFTAIN CONALL',
  isChieftain: true,
  lines: [
    'FÁILTE TO DÁL RIATA! IRISH CELTS FROM ANTRIM — CALLED THE SCOTTI — SAILED ACROSS IN LEATHER CURRACHS AND GAVE SCOTLAND ITS NAME AND GAELIC LANGUAGE!',
    'BOTH OUR PEOPLES WORE GOLDEN TORCS AND SPOKE CELTIC TONGUES. IN IRELAND YOU BUILT THATCHED ROUNDHOUSES — HERE WE BUILD TALL, HOLLOW STONE TOWERS CALLED BROCHS TO SURVIVE FIERCE NORTHERN WINDS!',
    'READ OUR PICTISH STANDING STONE, THEN WALK TO THE PEACE STONE ALTAR TO CARVE ALL 3 SYMBOLS AND OPEN THE PORTAL TO THE GRAND FINALE!',
  ],
};

const STONE_DIALOGUE: ShoreDialogue = {
  speaker: 'CARVED PICTISH STANDING STONE',
  isChieftain: false,
  lines: [
    "OUR TWO SHORES ARE LINKED BY ANCIENT VOLCANIC ROCK! THE GIANT'S CAUSEWAY IN ANTRIM DIPS BENEATH THE SEA AND RISES AGAIN AS FINGAL'S CAVE IN SCOTLAND!",
    'CARVE THE 3 ANCIENT SYMBOLS ON THE PEACE STONE ALTAR: THE LEAPING SALMON, THE CRESCENT & V-ROD, AND THE DOUBLE DISC OF TWO UNITED KINGDOMS!',
  ],
};

const STONE_CLUES: Array<{
  answer: PictishSymbolId;
  label: string;
  clue: string;
}> = [
  {
    answer: 'salmon',
    label: 'SALMON',
    clue: 'CLUE 1/3: "I LEAP UP ICY HIGHLAND RIVERS!"',
  },
  {
    answer: 'crescent',
    label: 'CRESCENT & V-ROD',
    clue: 'CLUE 2/3: "A CURVED MOON CROSSED BY A V-ARROW!"',
  },
  {
    answer: 'doubledisc',
    label: 'DOUBLE DISC',
    clue: 'CLUE 3/3: "TWO LINKED CIRCLES LIKE TWIN KINGDOMS!"',
  },
];

const SYMBOL_CHOICES: Array<{ id: PictishSymbolId; name: string }> = [
  { id: 'salmon', name: 'SALMON' },
  { id: 'crescent', name: 'CRESCENT & V-ROD' },
  { id: 'doubledisc', name: 'DOUBLE DISC' },
  { id: 'serpent', name: 'SEA SERPENT' },
];

const CHIEFTAIN_POS = { x: 118, y: 120, w: 22, h: 24 };
const STONE_POS = { x: 344, y: 120, w: 20, h: 26 };
const ALTAR_POS = { x: 240, y: 158 };
const PORTAL_POS = { x: 240, y: 102 };

const WALLS = [
  { x: 0, y: 0, w: 480, h: 86 }, // Rocky headland & Broch tower backdrop
  { x: 0, y: 86, w: 44, h: 184 }, // West cliff
  { x: 436, y: 86, w: 44, h: 184 }, // East cliff
  { x: 44, y: 234, w: 392, h: 36 }, // Southern shoreline & moored currach
  { x: 220, y: 146, w: 40, h: 24 }, // Peace Stone Altar plinth
];

const px = (n: number) => Math.round(n);

function overlaps(
  ax: number,
  ay: number,
  aw: number,
  ah: number,
  bx: number,
  by: number,
  bw: number,
  bh: number
) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

export function ScottishShoreRpg({
  muted,
  alreadyEarned,
  onHeartsChange,
  onEarnVoyagerBadge,
  onEnterCelticDash,
  onReturnToMap,
}: ScottishShoreRpgProps) {
  const [dialogue, setDialogue] = useState<{ data: ShoreDialogue; page: number } | null>(null);
  const [altarOpen, setAltarOpen] = useState(false);
  const [carved, setCarved] = useState<PictishSymbolId[]>([]);
  const [stoneMsg, setStoneMsg] = useState<string | null>(null);
  const [wrongShakeId, setWrongShakeId] = useState<PictishSymbolId | null>(null);
  const [portalOpen, setPortalOpen] = useState(false);
  const [badgePopup, setBadgePopup] = useState(false);
  const [actionLabel, setActionLabel] = useState('TALK');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const mutedRef = useRef(muted);
  const heartsRef = useRef(3);
  const portalOpenRef = useRef(false);
  const modalPausedRef = useRef(false);

  // Player state ref
  const simRef = useRef({
    time: 0,
    x: 232,
    y: 204,
    w: 16,
    h: 18,
    facing: 'up' as FacingDir,
    moving: false,
    prompt: null as { x: number; y: number; text: string } | null,
    enteredPortal: false,
  });

  // Multi-touch pointer sets + keyboard
  const upPtrs = useRef<Set<number>>(new Set());
  const downPtrs = useRef<Set<number>>(new Set());
  const leftPtrs = useRef<Set<number>>(new Set());
  const rightPtrs = useRef<Set<number>>(new Set());
  const keysRef = useRef({ up: false, down: false, left: false, right: false });
  const [padActive, setPadActive] = useState({ up: false, down: false, left: false, right: false, a: false });

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    portalOpenRef.current = portalOpen;
  }, [portalOpen]);

  useEffect(() => {
    modalPausedRef.current = dialogue !== null || altarOpen || badgePopup;
  }, [dialogue, altarOpen, badgePopup]);

  useEffect(() => {
    heartsRef.current = 3;
    onHeartsChange(3);
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, [onHeartsChange]);

  const handleAction = useCallback(() => {
    if (altarOpen || badgePopup) return;
    if (dialogue) {
      playRetroBump(mutedRef.current);
      setDialogue((cur) => {
        if (!cur) return null;
        if (cur.page < cur.data.lines.length - 1) return { ...cur, page: cur.page + 1 };
        return null;
      });
      return;
    }

    const s = simRef.current;
    const pcx = s.x + s.w / 2;
    const pcy = s.y + s.h / 2;

    // 1. Portal to Celtic Dash Finale!
    if (portalOpenRef.current && Math.hypot(pcx - PORTAL_POS.x, pcy - PORTAL_POS.y) <= 34) {
      playRetroStart(mutedRef.current);
      onEnterCelticDash();
      return;
    }

    // 2. Pictish Chieftain NPC
    if (Math.hypot(pcx - (CHIEFTAIN_POS.x + 11), pcy - (CHIEFTAIN_POS.y + 12)) <= 40) {
      playRetroStart(mutedRef.current);
      setDialogue({ data: CHIEFTAIN_DIALOGUE, page: 0 });
      return;
    }

    // 3. Carved Pictish Standing Stone
    if (Math.hypot(pcx - (STONE_POS.x + 10), pcy - (STONE_POS.y + 13)) <= 40) {
      playRetroStart(mutedRef.current);
      setDialogue({ data: STONE_DIALOGUE, page: 0 });
      return;
    }

    // 4. Peace Stone Altar
    if (!portalOpenRef.current && Math.hypot(pcx - ALTAR_POS.x, pcy - ALTAR_POS.y) <= 44) {
      playRetroStart(mutedRef.current);
      setStoneMsg(null);
      setAltarOpen(true);
    }
  }, [altarOpen, badgePopup, dialogue, onEnterCelticDash]);

  // Keyboard movement + Space/Enter/Z action
  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', ' '].includes(e.key)) {
        e.preventDefault();
      }
      if (e.code === 'ArrowUp' || e.code === 'KeyW') keysRef.current.up = true;
      if (e.code === 'ArrowDown' || e.code === 'KeyS') keysRef.current.down = true;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keysRef.current.left = true;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') keysRef.current.right = true;
      if ((e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyZ' || e.code === 'KeyE') && !e.repeat) {
        handleAction();
      }
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowUp' || e.code === 'KeyW') keysRef.current.up = false;
      if (e.code === 'ArrowDown' || e.code === 'KeyS') keysRef.current.down = false;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') keysRef.current.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') keysRef.current.right = false;
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, [handleAction]);

  // 60fps Top-Down Scottish Shore RPG Loop (always cancels rAF on unmount)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let lastNow = performance.now();
    let lastSync = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;
      const s = simRef.current;
      s.time += dt;

      if (!modalPausedRef.current) {
        const u = keysRef.current.up || upPtrs.current.size > 0;
        const d = keysRef.current.down || downPtrs.current.size > 0;
        const l = keysRef.current.left || leftPtrs.current.size > 0;
        const r = keysRef.current.right || rightPtrs.current.size > 0;

        let vx = 0;
        let vy = 0;
        if (l && !r) vx = -1;
        else if (r && !l) vx = 1;
        if (u && !d) vy = -1;
        else if (d && !u) vy = 1;

        if (vx !== 0 || vy !== 0) {
          const mag = Math.hypot(vx, vy);
          const speed = 104;
          s.moving = true;
          if (Math.abs(vx) >= Math.abs(vy)) s.facing = vx < 0 ? 'left' : 'right';
          else s.facing = vy < 0 ? 'up' : 'down';

          const dx = (vx / mag) * speed * dt;
          const dy = (vy / mag) * speed * dt;
          s.x += dx;
          for (const w of WALLS) {
            if (overlaps(s.x, s.y, s.w, s.h, w.x, w.y, w.w, w.h)) {
              if (dx > 0) s.x = w.x - s.w;
              else if (dx < 0) s.x = w.x + w.w;
            }
          }
          s.y += dy;
          for (const w of WALLS) {
            if (overlaps(s.x, s.y, s.w, s.h, w.x, w.y, w.w, w.h)) {
              if (dy > 0) s.y = w.y - s.h;
              else if (dy < 0) s.y = w.y + w.h;
            }
          }
        } else {
          s.moving = false;
        }

        const pcx = s.x + s.w / 2;
        const pcy = s.y + s.h / 2;

        // Auto-enter glowing portal if hero steps right into its center!
        if (portalOpenRef.current && !s.enteredPortal && Math.hypot(pcx - PORTAL_POS.x, pcy - PORTAL_POS.y) <= 18) {
          s.enteredPortal = true;
          playRetroStart(mutedRef.current);
          onEnterCelticDash();
          return;
        }

        let nextPrompt: { x: number; y: number; text: string } | null = null;
        let nextLbl = 'CHECK';
        if (portalOpenRef.current && Math.hypot(pcx - PORTAL_POS.x, pcy - PORTAL_POS.y) <= 34) {
          nextPrompt = { x: PORTAL_POS.x, y: PORTAL_POS.y - 16, text: 'A: CELTIC DASH!' };
          nextLbl = 'FINALE!';
        } else if (Math.hypot(pcx - (CHIEFTAIN_POS.x + 11), pcy - (CHIEFTAIN_POS.y + 12)) <= 40) {
          nextPrompt = { x: CHIEFTAIN_POS.x + 11, y: CHIEFTAIN_POS.y - 2, text: 'A: TALK' };
          nextLbl = 'TALK';
        } else if (Math.hypot(pcx - (STONE_POS.x + 10), pcy - (STONE_POS.y + 13)) <= 40) {
          nextPrompt = { x: STONE_POS.x + 10, y: STONE_POS.y - 2, text: 'A: READ' };
          nextLbl = 'READ';
        } else if (!portalOpenRef.current && Math.hypot(pcx - ALTAR_POS.x, pcy - ALTAR_POS.y) <= 44) {
          nextPrompt = { x: ALTAR_POS.x, y: ALTAR_POS.y - 18, text: 'A: CARVE STONE' };
          nextLbl = 'CARVE';
        }
        s.prompt = nextPrompt;
        if (now - lastSync > 120) {
          lastSync = now;
          setActionLabel(nextLbl);
        }
      }

      // ================= RENDER RETRO NES SCOTTISH SHORE =================
      ctx.imageSmoothingEnabled = false;

      // Crisp banded Highland dusk-blue sky & sea horizon
      ctx.fillStyle = '#18345c';
      ctx.fillRect(0, 0, W, 24);
      ctx.fillStyle = '#2d5c8c';
      ctx.fillRect(0, 24, W, 22);
      ctx.fillStyle = '#155682';
      ctx.fillRect(0, 46, W, 38);

      // Animated pixel sea ripples on northern sea
      const waveOff = Math.floor(s.time * 20) % 28;
      ctx.fillStyle = '#5ec4e8';
      for (let wx = -28; wx < W + 28; wx += 28) {
        ctx.fillRect(wx + waveOff, 54, 10, 2);
        ctx.fillRect(wx - waveOff + 14, 68, 10, 2);
      }

      // Distant basalt arch of Fingal's Cave on far-right headland
      ctx.fillStyle = '#3b434a';
      ctx.fillRect(388, 34, 72, 30);
      ctx.fillStyle = '#59636b';
      ctx.fillRect(394, 38, 60, 24);
      ctx.fillStyle = '#0c1c29';
      ctx.fillRect(410, 46, 20, 16);

      // Rocky Scottish Highland Headland & Grassy Coast
      ctx.fillStyle = '#474f57';
      ctx.fillRect(28, 76, 424, 170);
      ctx.fillStyle = '#3d7d44';
      ctx.fillRect(42, 86, 396, 150);
      ctx.fillStyle = '#4d9652';
      ctx.fillRect(54, 94, 372, 134);

      // Granite flagstones leading from moored currach -> Peace Stone Altar -> Broch Tower
      ctx.fillStyle = '#8b959e';
      ctx.fillRect(222, 102, 36, 128);
      ctx.fillStyle = '#a8b2ba';
      for (let py = 108; py < 224; py += 16) {
        ctx.fillRect(226, py, 28, 10);
      }

      // Tall, circular hollow Scottish Stone BROCH TOWER centered in the northern backdrop!
      const bx = 240;
      ctx.fillStyle = '#1d2226';
      ctx.fillRect(bx - 42, 20, 84, 68);
      ctx.fillRect(bx - 36, 10, 72, 14);
      ctx.fillStyle = '#6f777d';
      ctx.fillRect(bx - 38, 22, 76, 64);
      ctx.fillRect(bx - 32, 12, 64, 12);
      // Horizontal dry-stone masonry courses & hollow parapet shadow
      ctx.fillStyle = '#9aa3ab';
      for (let row = 16; row < 82; row += 10) {
        ctx.fillRect(bx - 34, row, 68, 4);
      }
      ctx.fillStyle = '#2d3238';
      ctx.fillRect(bx - 22, 12, 44, 5); // Hollow open top rim
      // Warm glowing Broch doorway
      ctx.fillStyle = '#1a1410';
      ctx.fillRect(bx - 10, 62, 20, 24);
      const tf = Math.floor(s.time * 8) % 2;
      ctx.fillStyle = '#f8a028';
      ctx.fillRect(bx - 6, 68 - tf, 12, 18 + tf);
      ctx.fillStyle = '#ffe87c';
      ctx.fillRect(bx - 3, 73, 6, 11);

      // Southern North Channel shoreline + landed leather currach boat
      ctx.fillStyle = '#155682';
      ctx.fillRect(0, 240, W, 30);
      ctx.fillStyle = '#70d2f5';
      ctx.fillRect(0, 238, W, 3);
      // Moored currach at bottom center
      ctx.fillStyle = '#12100e';
      ctx.fillRect(216, 242, 48, 12);
      ctx.fillStyle = '#8c4c20';
      ctx.fillRect(219, 244, 42, 8);
      ctx.fillStyle = '#008c32';
      ctx.fillRect(238, 232, 12, 10);

      // Glowing Portal to Stage 3 (Celtic Dash!) once Peace Stone is carved!
      if (portalOpenRef.current) {
        const pulse = Math.floor(s.time * 10) % 2 === 0 ? 18 : 21;
        ctx.fillStyle = 'rgba(248, 204, 40, 0.36)';
        ctx.fillRect(PORTAL_POS.x - pulse, PORTAL_POS.y - pulse, pulse * 2, pulse * 2);
        ctx.fillStyle = '#007c2c';
        ctx.fillRect(PORTAL_POS.x - 13, PORTAL_POS.y - 13, 26, 26);
        ctx.fillStyle = '#7dff8e';
        ctx.fillRect(PORTAL_POS.x - 9, PORTAL_POS.y - 9, 18, 18);
        ctx.fillStyle = '#fff9cc';
        ctx.fillRect(PORTAL_POS.x - 4, PORTAL_POS.y - 4, 8, 8);
      }

      // Peace Stone Altar in center courtyard
      ctx.fillStyle = '#1c2024';
      ctx.fillRect(ALTAR_POS.x - 20, ALTAR_POS.y - 12, 40, 24);
      ctx.fillStyle = '#7c858c';
      ctx.fillRect(ALTAR_POS.x - 18, ALTAR_POS.y - 10, 36, 20);
      ctx.fillStyle = portalOpenRef.current ? '#f8cc28' : '#b8c4cc';
      ctx.fillRect(ALTAR_POS.x - 14, ALTAR_POS.y - 6, 8, 12);
      ctx.fillRect(ALTAR_POS.x - 4, ALTAR_POS.y - 6, 8, 12);
      ctx.fillRect(ALTAR_POS.x + 6, ALTAR_POS.y - 6, 8, 12);

      // Pictish Chieftain NPC (Chief Conall)
      const bob = Math.floor(s.time * 2.5) % 2;
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(CHIEFTAIN_POS.x + 2, CHIEFTAIN_POS.y + 20, 18, 4);
      ctx.fillStyle = '#12100e';
      ctx.fillRect(CHIEFTAIN_POS.x + 4, CHIEFTAIN_POS.y + 2 + bob, 14, 19);
      ctx.fillStyle = '#1d4f8c';
      ctx.fillRect(CHIEFTAIN_POS.x + 5, CHIEFTAIN_POS.y + 10 + bob, 12, 10);
      ctx.fillStyle = '#f8cc28';
      ctx.fillRect(CHIEFTAIN_POS.x + 7, CHIEFTAIN_POS.y + 10 + bob, 8, 2); // Gold torc!
      ctx.fillStyle = '#fcd8a8';
      ctx.fillRect(CHIEFTAIN_POS.x + 7, CHIEFTAIN_POS.y + 4 + bob, 8, 6);
      ctx.fillStyle = '#b84c1e';
      ctx.fillRect(CHIEFTAIN_POS.x + 6, CHIEFTAIN_POS.y + 2 + bob, 10, 3);
      ctx.fillRect(CHIEFTAIN_POS.x + 8, CHIEFTAIN_POS.y + 9 + bob, 6, 3); // Red Highland beard
      ctx.fillStyle = '#12100e';
      ctx.fillRect(CHIEFTAIN_POS.x + 8, CHIEFTAIN_POS.y + 6 + bob, 2, 2);
      ctx.fillRect(CHIEFTAIN_POS.x + 12, CHIEFTAIN_POS.y + 6 + bob, 2, 2);

      // Carved Pictish Standing Stone (East)
      ctx.fillStyle = '#181c20';
      ctx.fillRect(STONE_POS.x, STONE_POS.y, STONE_POS.w, STONE_POS.h);
      ctx.fillStyle = '#858e96';
      ctx.fillRect(STONE_POS.x + 2, STONE_POS.y + 2, STONE_POS.w - 4, STONE_POS.h - 4);
      const gleam = Math.sin(s.time * 4) > 0 ? '#80e5ff' : '#f8cc28';
      ctx.fillStyle = gleam;
      ctx.fillRect(STONE_POS.x + 6, STONE_POS.y + 6, 8, 2);
      ctx.fillRect(STONE_POS.x + 5, STONE_POS.y + 11, 10, 2);
      ctx.fillRect(STONE_POS.x + 6, STONE_POS.y + 16, 8, 3);

      // Draw Hero Celtic Girl sprite
      const centerX = s.x + s.w / 2;
      const footY = s.y + s.h;
      ctx.fillStyle = 'rgba(0,0,0,0.38)';
      ctx.fillRect(px(centerX - 7), px(footY - 2), 14, 4);
      let frame: GirlFrameName = 'idle0';
      if (s.moving) {
        const idx = Math.floor(s.time * 11) % 3;
        frame = idx === 0 ? 'run0' : idx === 1 ? 'run1' : 'run2';
      } else {
        frame = Math.floor(s.time * 2.8) % 2 === 0 ? 'idle0' : 'idle1';
      }
      drawNesGirlFrame(
        ctx,
        frame,
        px(centerX - SPRITE_W / 2),
        px(footY - SPRITE_H),
        1,
        s.facing === 'left' ? -1 : 1
      );

      // Floating "A" prompt
      if (s.prompt) {
        const pb = Math.floor(Math.sin(s.time * 7) * 2);
        const pw = Math.max(52, s.prompt.text.length * 6 + 10);
        const pbx = px(Math.max(8, Math.min(W - pw - 8, s.prompt.x - pw / 2)));
        const pby = px(Math.max(6, s.prompt.y - 16 + pb));
        ctx.fillStyle = '#000000';
        ctx.fillRect(pbx, pby, pw, 14);
        ctx.strokeStyle = '#f8cc28';
        ctx.lineWidth = 1;
        ctx.strokeRect(pbx + 0.5, pby + 0.5, pw - 1, 13);
        ctx.fillStyle = '#fff5b8';
        ctx.font = 'bold 8px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(s.prompt.text, pbx + pw / 2, pby + 7.5);
      }

      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [onEnterCelticDash]);

  const activeClue = STONE_CLUES[carved.length];

  const handleSymbolTap = (id: PictishSymbolId) => {
    if (!activeClue) return;
    if (id === activeClue.answer) {
      playRetroTorc(muted);
      const next = [...carved, id];
      setCarved(next);
      setStoneMsg(`CARVED: ${activeClue.label}!`);
      if (next.length === STONE_CLUES.length) {
        if (timerRef.current !== null) window.clearTimeout(timerRef.current);
        timerRef.current = window.setTimeout(() => {
          playRetroStageClear(muted);
          playRetroBeacon(muted);
          onEarnVoyagerBadge();
          setAltarOpen(false);
          setPortalOpen(true);
          setBadgePopup(true);
        }, 560);
      }
    } else {
      // Wrong guesses cost 1 heart to prevent random clicking!
      playRetroHurt(muted);
      heartsRef.current -= 1;
      onHeartsChange(Math.max(0, heartsRef.current));
      setWrongShakeId(null);
      requestAnimationFrame(() => {
        setWrongShakeId(id);
        window.setTimeout(() => setWrongShakeId((cur) => (cur === id ? null : cur)), 460);
      });
      if (heartsRef.current <= 0) {
        setStoneMsg('OUT OF HEARTS! PEACE STONE RESET — TRY AGAIN!');
        if (timerRef.current !== null) window.clearTimeout(timerRef.current);
        timerRef.current = window.setTimeout(() => {
          heartsRef.current = 3;
          onHeartsChange(3);
          setCarved([]);
          setStoneMsg(null);
        }, 800);
      } else {
        setStoneMsg('WRONG SYMBOL! -1 HEART — CHECK THE CLUE!');
      }
    }
  };

  const bindDpad = (
    setRef: React.MutableRefObject<Set<number>>,
    dir: 'up' | 'down' | 'left' | 'right'
  ) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture?.(e.pointerId);
      setRef.current.add(e.pointerId);
      setPadActive((prev) => ({ ...prev, [dir]: true }));
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      setRef.current.delete(e.pointerId);
      if (setRef.current.size === 0) setPadActive((prev) => ({ ...prev, [dir]: false }));
    },
    onPointerCancel: (e: React.PointerEvent<HTMLButtonElement>) => {
      setRef.current.delete(e.pointerId);
      if (setRef.current.size === 0) setPadActive((prev) => ({ ...prev, [dir]: false }));
    },
    onLostPointerCapture: (e: React.PointerEvent<HTMLButtonElement>) => {
      setRef.current.delete(e.pointerId);
      if (setRef.current.size === 0) setPadActive((prev) => ({ ...prev, [dir]: false }));
    },
  });

  return (
    <div className="relative flex-1 min-h-0 flex flex-col bg-[#081626] overflow-hidden">
      {/* Objective Hint Bar */}
      <div className="px-3 py-1 bg-[#0e1f38] border-b border-[#46638c] text-center text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.04em] text-[#b8e0ff] shrink-0">
        {portalOpen
          ? 'PORTAL OPEN! STEP INTO THE GLOWING PORTAL BEFORE THE BROCH TO START CELTIC DASH!'
          : 'TALK TO CHIEF CONALL, READ THE PICTISH STONE & WALK TO THE PEACE STONE ALTAR!'}
      </div>

      {/* Pixelated Top-Down Scottish Shore RPG Canvas */}
      <div className="relative flex-1 min-h-0 w-full flex items-center justify-center bg-[#06111f] overflow-hidden">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          style={{ imageRendering: 'pixelated' }}
          className="block w-full h-full max-h-[calc(90vh-92px)] aspect-[16/9] object-contain"
        />

        {/* Touch-first Surface Pro D-Pad + A Button */}
        {!altarOpen && !badgePopup && (
          <>
            <div
              className="absolute left-3 bottom-3 z-20 grid grid-cols-3 grid-rows-3 gap-1 w-[132px] h-[132px] sm:w-[146px] sm:h-[146px]"
              style={{ touchAction: 'none' }}
            >
              <div />
              <button
                type="button"
                aria-label="Move Up"
                style={{ touchAction: 'none' }}
                {...bindDpad(upPtrs, 'up')}
                className={`border-2 flex items-center justify-center ${
                  padActive.up ? 'bg-[#f8cc28] border-white text-black' : 'bg-[#000000]/65 border-[#fcfcfc]/85 text-white'
                }`}
              >
                <ArrowUp className="w-6 h-6" strokeWidth={3} />
              </button>
              <div />
              <button
                type="button"
                aria-label="Move Left"
                style={{ touchAction: 'none' }}
                {...bindDpad(leftPtrs, 'left')}
                className={`border-2 flex items-center justify-center ${
                  padActive.left ? 'bg-[#f8cc28] border-white text-black' : 'bg-[#000000]/65 border-[#fcfcfc]/85 text-white'
                }`}
              >
                <ArrowLeft className="w-6 h-6" strokeWidth={3} />
              </button>
              <div className="bg-[#000000]/40 border border-[#fcfcfc]/30" aria-hidden="true" />
              <button
                type="button"
                aria-label="Move Right"
                style={{ touchAction: 'none' }}
                {...bindDpad(rightPtrs, 'right')}
                className={`border-2 flex items-center justify-center ${
                  padActive.right ? 'bg-[#f8cc28] border-white text-black' : 'bg-[#000000]/65 border-[#fcfcfc]/85 text-white'
                }`}
              >
                <ArrowRight className="w-6 h-6" strokeWidth={3} />
              </button>
              <div />
              <button
                type="button"
                aria-label="Move Down"
                style={{ touchAction: 'none' }}
                {...bindDpad(downPtrs, 'down')}
                className={`border-2 flex items-center justify-center ${
                  padActive.down ? 'bg-[#f8cc28] border-white text-black' : 'bg-[#000000]/65 border-[#fcfcfc]/85 text-white'
                }`}
              >
                <ArrowDown className="w-6 h-6" strokeWidth={3} />
              </button>
              <div />
            </div>

            <div className="absolute right-3 bottom-3 sm:right-5 sm:bottom-4 z-20" style={{ touchAction: 'none' }}>
              <button
                type="button"
                aria-label="Interact (A)"
                style={{ touchAction: 'none' }}
                onPointerDown={(e) => {
                  e.preventDefault();
                  setPadActive((p) => ({ ...p, a: true }));
                  handleAction();
                }}
                onPointerUp={(e) => {
                  e.preventDefault();
                  setPadActive((p) => ({ ...p, a: false }));
                }}
                onPointerCancel={() => setPadActive((p) => ({ ...p, a: false }))}
                onPointerLeave={() => setPadActive((p) => ({ ...p, a: false }))}
                className={`w-[74px] h-[74px] sm:w-[84px] sm:h-[84px] border-3 flex flex-col items-center justify-center shadow-lg cursor-pointer ${
                  padActive.a ? 'bg-[#f8cc28] border-white text-black scale-95' : 'bg-[#007c2c]/85 border-[#f8cc28] text-white'
                }`}
              >
                <span className="text-2xl font-bold leading-none">A</span>
                <span className="text-[9px] font-bold uppercase mt-0.5">
                  {dialogue ? 'NEXT' : actionLabel}
                </span>
              </button>
            </div>
          </>
        )}

        {/* NES Double-Bordered NPC / Pictish Stone Dialogue Box */}
        {dialogue && (
          <div className="absolute inset-x-3 sm:inset-x-6 bottom-3 z-30 flex justify-center">
            <div
              onClick={handleAction}
              className="w-full max-w-[600px] bg-[#000000] px-4 py-3 flex items-start gap-3 text-left cursor-pointer"
              style={{
                border: '2px solid #fcfcfc',
                outline: '2px solid #fcfcfc',
                outlineOffset: '-6px',
                boxShadow: '6px 6px 0 rgba(0,0,0,0.85)',
              }}
            >
              {dialogue.data.isChieftain && (
                <div className="shrink-0 border-2 border-[#f8cc28] bg-[#183452]">
                  <ChieftainPortrait className="w-14 h-14 block" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.06em] text-[#f8cc28]">
                  {dialogue.data.speaker} ({dialogue.page + 1}/{dialogue.data.lines.length})
                </p>
                <p className="mt-1 text-xs sm:text-[13px] font-bold uppercase leading-relaxed text-[#fcfcfc]">
                  {dialogue.data.lines[dialogue.page]}
                </p>
                <div className="mt-1.5 flex justify-end">
                  <span className="text-[10px] font-bold uppercase text-[#7dff8e]">
                    {dialogue.page < dialogue.data.lines.length - 1 ? 'PRESS A / TAP ▶' : 'CLOSE ▶'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Peace Stone Altar 3-Clue Symbol Match Overlay (wrong guess = -1 heart) */}
        {altarOpen && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/78 p-3">
            <div
              className="w-full max-w-[560px] bg-[#071124] px-4 py-3.5 text-center"
              style={{
                border: '3px solid #fcfcfc',
                outline: '2px solid #f8cc28',
                outlineOffset: '-6px',
                boxShadow: '6px 6px 0 #000000',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-[0.06em] text-[#f8cc28]">
                  CARVE THE PICTISH PEACE STONE
                </span>
                <button
                  type="button"
                  onClick={() => setAltarOpen(false)}
                  className="px-2 py-0.5 border border-[#707c94] text-[10px] font-bold uppercase text-[#cfd8e8] hover:border-white cursor-pointer"
                >
                  STEP BACK
                </button>
              </div>

              {/* 3 Peace Stone Slots */}
              <div className="mt-2.5 flex items-center justify-center gap-3">
                {STONE_CLUES.map((slot, idx) => {
                  const done = carved.includes(slot.answer);
                  const current = idx === carved.length;
                  return (
                    <div
                      key={slot.answer}
                      className={`w-12 h-12 border-2 flex items-center justify-center ${
                        done
                          ? 'bg-[#1c2f24] border-[#f8cc28]'
                          : current
                          ? 'bg-[#132238] border-[#7dff8e]'
                          : 'bg-[#1c222b] border-[#707c94]'
                      }`}
                    >
                      {done ? (
                        <PictishSymbolIcon symbol={slot.answer} color="#f8cc28" className="w-9 h-9" />
                      ) : (
                        <span className="text-sm font-bold text-[#7dff8e]">?</span>
                      )}
                    </div>
                  );
                })}
              </div>

              <p className="mt-2.5 text-xs sm:text-[13px] font-bold uppercase text-[#ffe37d]">
                {activeClue ? activeClue.clue : 'ALL 3 SYMBOLS CARVED!'}
              </p>

              {stoneMsg && (
                <p
                  className={`mt-1 text-[11px] font-bold uppercase ${
                    stoneMsg.startsWith('CARVED') ? 'text-[#7dff8e]' : 'text-[#ff8c82]'
                  }`}
                >
                  {stoneMsg}
                </p>
              )}

              {/* 4 Tactile Symbol Choices */}
              <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2">
                {SYMBOL_CHOICES.map((sym) => {
                  const used = carved.includes(sym.id);
                  const shaking = wrongShakeId === sym.id;
                  return (
                    <button
                      key={sym.id}
                      type="button"
                      disabled={used || !activeClue}
                      onClick={() => handleSymbolTap(sym.id)}
                      className={`min-h-[72px] px-2 py-1.5 border-2 flex flex-col items-center justify-center gap-1 cursor-pointer ${
                        used
                          ? 'bg-[#162129] border-[#4b5b66] opacity-50 cursor-default'
                          : 'bg-[#142238] hover:bg-[#007c2c] border-[#fcfcfc]'
                      } ${shaking ? 'animate-shake border-[#ff6b5e]' : ''}`}
                    >
                      <PictishSymbolIcon
                        symbol={sym.id}
                        color={used ? '#7dff8e' : '#fff4c2'}
                        className="w-8 h-8"
                      />
                      <span className="text-[9px] sm:text-[10px] font-bold uppercase text-[#fcfcfc] leading-tight">
                        {sym.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Voyager of Dál Riata Badge + Glowing Portal Unlocked Screen */}
        {badgePopup && (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/78 p-3">
            <div
              className="w-full max-w-[460px] bg-[#000000] px-5 py-5 flex flex-col items-center gap-2.5 text-center animate-pop-in"
              style={{
                border: '3px solid #fcfcfc',
                outline: '2px solid #f8cc28',
                outlineOffset: '-7px',
                boxShadow: '8px 8px 0 #000000',
              }}
            >
              <VoyagerBadgeIcon className="w-16 h-16" />
              <h3 className="text-base sm:text-lg font-bold uppercase tracking-[0.06em] text-[#f8cc28]">
                VOYAGER OF DÁL RIATA!
              </h3>
              <p className="text-xs font-bold uppercase leading-relaxed text-[#fcfcfc]">
                {alreadyEarned
                  ? 'THE PICTISH PEACE STONE SHINES BRIGHT! A GLOWING PORTAL TO CELTIC DASH HAS OPENED BEFORE THE BROCH!'
                  : 'BADGE EARNED! YOU UNITED ANTRIM & SCOTLAND — A GLOWING PORTAL TO THE GRAND FINALE HAS OPENED!'}
              </p>

              <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playRetroStart(muted);
                    onEnterCelticDash();
                  }}
                  className="min-h-[46px] px-5 bg-[#007c2c] hover:bg-[#009c38] border-2 border-[#f8cc28] text-[#fcfcfc] text-xs sm:text-sm font-bold uppercase tracking-[0.06em] cursor-pointer"
                >
                  ▶ ENTER CELTIC DASH!
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playRetroBump(muted);
                    setBadgePopup(false);
                  }}
                  className="min-h-[46px] px-4 bg-[#182238] hover:bg-[#243454] border-2 border-[#fcfcfc] text-[#fcfcfc] text-xs font-bold uppercase cursor-pointer"
                >
                  WALK TO PORTAL
                </button>
                <button
                  type="button"
                  onClick={onReturnToMap}
                  className="min-h-[46px] px-4 bg-[#261a14] hover:bg-[#3d291f] border-2 border-[#c2ab7f] text-[#ffe899] text-xs font-bold uppercase cursor-pointer"
                >
                  MAP
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
