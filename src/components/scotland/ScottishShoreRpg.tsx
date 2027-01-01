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
import { speakText, stopSpeech } from '../../utils/speechAccessibility';
import { ReadAloudButton } from '../AutoReadToggleButton';
import { DIALOGUE_BODY_FONT } from '../../utils/readableText';

interface ScottishShoreRpgProps {
  muted: boolean;
  autoRead: boolean;
  alreadyEarned: boolean;
  onHeartsChange: (hearts: number) => void;
  onEarnVoyagerBadge: () => void;
  onEnterCelticDash: () => void;
  onReturnToMap: () => void;
}

const W = 480;
const H = 270;
const nesFont = '"Courier New", Consolas, "Lucida Console", monospace';

type FacingDir = 'up' | 'down' | 'left' | 'right';

interface ShoreDialogue {
  speaker: string;
  isChieftain: boolean;
  lines: string[];
}

const CHIEFTAIN_DIALOGUE: ShoreDialogue = {
  speaker: 'Pictish Chieftain Conall',
  isChieftain: true,
  lines: [
    'Fáilte to Dál Riata! Irish Celts from Antrim — called the Scotti — sailed across in leather currachs and gave Scotland its name and Gaelic language!',
    'Both our peoples wore golden torcs and spoke Celtic tongues. In Ireland you built thatched roundhouses — here we build tall, hollow stone towers called brochs to survive fierce northern winds!',
    'Read our Pictish Standing Stone, then walk to the Peace Stone Altar to carve all 3 symbols and open the portal to the Grand Finale!',
  ],
};

const STONE_DIALOGUE: ShoreDialogue = {
  speaker: 'Carved Pictish Standing Stone',
  isChieftain: false,
  lines: [
    "Our two shores are linked by ancient volcanic rock! The Giant's Causeway in Antrim dips beneath the sea and rises again as Fingal's Cave in Scotland!",
    'Carve the 3 ancient symbols on the Peace Stone Altar: the Leaping Salmon, the Crescent & V-Rod, and the Double Disc of two united kingdoms!',
  ],
};

const STONE_CLUES: Array<{
  answer: PictishSymbolId;
  label: string;
  clue: string;
}> = [
  {
    answer: 'salmon',
    label: 'Salmon',
    clue: 'Clue 1/3: "I leap up icy Highland rivers!"',
  },
  {
    answer: 'crescent',
    label: 'Crescent & V-Rod',
    clue: 'Clue 2/3: "A curved moon crossed by a V-arrow!"',
  },
  {
    answer: 'doubledisc',
    label: 'Double Disc',
    clue: 'Clue 3/3: "Two linked circles like twin kingdoms!"',
  },
];

const SYMBOL_CHOICES: Array<{ id: PictishSymbolId; name: string }> = [
  { id: 'salmon', name: 'Salmon' },
  { id: 'crescent', name: 'Crescent & V-Rod' },
  { id: 'doubledisc', name: 'Double Disc' },
  { id: 'serpent', name: 'Sea Serpent' },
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
  autoRead,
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
  const [floatingPrompt, setFloatingPrompt] = useState<{ x: number; y: number; text: string } | null>(null);
  const [canvasBox, setCanvasBox] = useState<{ w: number; h: number } | null>(null);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const mutedRef = useRef(muted);
  const heartsRef = useRef(3);
  const portalOpenRef = useRef(false);
  const modalPausedRef = useRef(false);
  const lastPromptKeyRef = useRef('');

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

  // Fit an exact 16:9 canvas container so the crisp DOM floating prompt aligns accurately over NPCs
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const ratio = W / H;
      let w = rect.width;
      let h = w / ratio;
      if (h > rect.height) {
        h = rect.height;
        w = h * ratio;
      }
      setCanvasBox({ w: Math.floor(w), h: Math.floor(h) });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, []);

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
      stopSpeech();
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, [onHeartsChange]);

  const activeClue = STONE_CLUES[carved.length];

  const dialogueSpeechText = dialogue
    ? dialogue.page === 0
      ? `${dialogue.data.speaker}. ${dialogue.data.lines[0]}`
      : dialogue.data.lines[dialogue.page]
    : '';

  const altarSpeechText = activeClue
    ? `Carve the Pictish Peace Stone. ${activeClue.clue}`
    : 'All 3 symbols carved!';

  const badgeSpeechText = alreadyEarned
    ? 'Voyager of Dál Riata! The Pictish Peace Stone shines bright! A glowing portal to Celtic Dash has opened before the Broch!'
    : 'Voyager of Dál Riata! Badge earned! You united Antrim and Scotland — a glowing portal to the Grand Finale has opened!';

  // Auto-Read aloud when enabled and dialogue, altar clue, or badge popup opens/updates
  useEffect(() => {
    if (!autoRead) return;
    if (dialogue) {
      speakText(dialogueSpeechText);
      return () => stopSpeech();
    }
    if (altarOpen && activeClue) {
      speakText(altarSpeechText);
      return () => stopSpeech();
    }
    if (badgePopup) {
      speakText(badgeSpeechText);
      return () => stopSpeech();
    }
  }, [activeClue, altarOpen, altarSpeechText, autoRead, badgePopup, badgeSpeechText, dialogue, dialogueSpeechText]);

  const handleAction = useCallback(() => {
    if (altarOpen || badgePopup) return;
    if (dialogue) {
      stopSpeech();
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
        const nextKey = nextPrompt ? `${nextPrompt.x}|${nextPrompt.y}|${nextPrompt.text}` : '';
        if (nextKey !== lastPromptKeyRef.current) {
          lastPromptKeyRef.current = nextKey;
          setFloatingPrompt(nextPrompt);
        }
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

      // Floating contextual "A" prompt is rendered as a razor-sharp DOM plaque above the canvas
      // so "A: TALK", "A: READ", and "A: CARVE STONE" are never blurred by pixel upscaling.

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

  const handleSymbolTap = (id: PictishSymbolId) => {
    if (!activeClue) return;
    stopSpeech();
    if (id === activeClue.answer) {
      playRetroTorc(muted);
      const next = [...carved, id];
      setCarved(next);
      setStoneMsg(`Carved: ${activeClue.label}!`);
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
        setStoneMsg('Out of hearts! Peace Stone reset — try again!');
        if (timerRef.current !== null) window.clearTimeout(timerRef.current);
        timerRef.current = window.setTimeout(() => {
          heartsRef.current = 3;
          onHeartsChange(3);
          setCarved([]);
          setStoneMsg(null);
        }, 800);
      } else {
        setStoneMsg('Wrong symbol! -1 heart — check the clue!');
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

      {/* Pixelated Top-Down Scottish Shore RPG Canvas + Crisp Vector Floating Prompt */}
      <div
        ref={viewportRef}
        className="relative flex-1 min-h-0 w-full flex items-center justify-center bg-[#06111f] overflow-hidden"
      >
        <div
          className="relative shrink-0"
          style={
            canvasBox
              ? { width: `${canvasBox.w}px`, height: `${canvasBox.h}px` }
              : { aspectRatio: '16 / 9', width: '100%', maxHeight: '100%' }
          }
        >
          <canvas
            ref={canvasRef}
            width={W}
            height={H}
            style={{ imageRendering: 'pixelated' }}
            className="block w-full h-full object-contain"
          />

          {/* Razor-sharp, unblurred floating DOM action prompt aligned directly above Chief Conall / Stone / Altar */}
          {floatingPrompt && !dialogue && !altarOpen && !badgePopup && (
            <div
              className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full px-2.5 py-1 bg-[#070a10]/95 border-2 border-[#f8cc28] text-[#ffffff] text-xs sm:text-[13px] font-extrabold uppercase tracking-[0.04em] whitespace-nowrap"
              style={{
                fontFamily: DIALOGUE_BODY_FONT,
                left: `${Math.max(12, Math.min(88, (floatingPrompt.x / W) * 100))}%`,
                top: `${Math.max(10, ((floatingPrompt.y - 4) / H) * 100)}%`,
                boxShadow: '2px 2px 0 #000000',
                textShadow: '1px 1px 0 #000000',
              }}
            >
              {floatingPrompt.text}
            </div>
          )}
        </div>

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

        {/* NES Double-Bordered NPC / Pictish Stone Dialogue Box with Crisp Sans-Serif Reading Text & Read Aloud */}
        {dialogue && (
          <div className="absolute inset-x-3 sm:inset-x-6 bottom-3 z-30 flex justify-center">
            <div
              onClick={handleAction}
              className="w-full max-w-[660px] bg-[#050814]/97 px-4 py-3.5 flex items-start gap-3.5 text-left cursor-pointer"
              style={{
                border: '3px solid #fcfcfc',
                outline: '2px solid #f8cc28',
                outlineOffset: '-6px',
                boxShadow: '0 8px 26px rgba(0,0,0,0.85), 6px 6px 0 rgba(0,0,0,0.85)',
              }}
            >
              {dialogue.data.isChieftain && (
                <div className="shrink-0 border-2 border-[#f8cc28] bg-[#183452]">
                  <ChieftainPortrait className="w-14 h-14 block" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <p
                    className="text-xs sm:text-[13px] font-bold uppercase tracking-[0.06em] text-[#f8cc28]"
                    style={{ fontFamily: nesFont }}
                  >
                    {dialogue.data.speaker} ({dialogue.page + 1}/{dialogue.data.lines.length})
                  </p>
                  <div onClick={(e) => e.stopPropagation()}>
                    <ReadAloudButton text={dialogueSpeechText} size="sm" />
                  </div>
                </div>
                <p
                  className="mt-2 text-[18px] sm:text-[19px] font-medium leading-[1.5] text-[#fcfcfc]"
                  style={{ fontFamily: DIALOGUE_BODY_FONT }}
                >
                  {dialogue.data.lines[dialogue.page]}
                </p>
                <div className="mt-2.5 flex justify-end">
                  <span
                    className="px-3 py-1 bg-[#007c2c] border-2 border-[#fcfcfc] text-[11px] font-bold uppercase text-[#fcfcfc]"
                    style={{ fontFamily: nesFont }}
                  >
                    {dialogue.page < dialogue.data.lines.length - 1 ? 'NEXT ▶' : 'CLOSE ▶'}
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
              className="w-full max-w-[580px] bg-[#071124] px-4 py-4 text-center"
              style={{
                border: '3px solid #fcfcfc',
                outline: '2px solid #f8cc28',
                outlineOffset: '-6px',
                boxShadow: '6px 6px 0 #000000',
              }}
            >
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span
                  className="text-xs font-bold uppercase tracking-[0.06em] text-[#f8cc28]"
                  style={{ fontFamily: nesFont }}
                >
                  CARVE THE PICTISH PEACE STONE
                </span>
                <div className="flex items-center gap-1.5">
                  <ReadAloudButton text={altarSpeechText} size="sm" />
                  <button
                    type="button"
                    onClick={() => {
                      stopSpeech();
                      setAltarOpen(false);
                    }}
                    className="px-2 py-0.5 border border-[#707c94] text-[10px] font-bold uppercase text-[#cfd8e8] hover:border-white cursor-pointer"
                    style={{ fontFamily: nesFont }}
                  >
                    STEP BACK
                  </button>
                </div>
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

              <p
                className="mt-3 text-[18px] font-semibold leading-[1.45] text-[#ffe37d]"
                style={{ fontFamily: DIALOGUE_BODY_FONT }}
              >
                {activeClue ? activeClue.clue : 'All 3 symbols carved!'}
              </p>

              {stoneMsg && (
                <p
                  className={`mt-1.5 text-[15px] font-semibold ${
                    stoneMsg.startsWith('Carved') ? 'text-[#7dff8e]' : 'text-[#ff8c82]'
                  }`}
                  style={{ fontFamily: DIALOGUE_BODY_FONT }}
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
                      className={`min-h-[76px] px-2 py-1.5 border-2 flex flex-col items-center justify-center gap-1 cursor-pointer ${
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
                      <span
                        className="text-xs font-bold text-[#fcfcfc] leading-tight"
                        style={{ fontFamily: DIALOGUE_BODY_FONT }}
                      >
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
              className="w-full max-w-[490px] bg-[#000000] px-5 py-5 flex flex-col items-center gap-2.5 text-center animate-pop-in"
              style={{
                border: '3px solid #fcfcfc',
                outline: '2px solid #f8cc28',
                outlineOffset: '-7px',
                boxShadow: '8px 8px 0 #000000',
              }}
            >
              <div className="w-full flex justify-end">
                <ReadAloudButton text={badgeSpeechText} size="sm" />
              </div>
              <VoyagerBadgeIcon className="w-16 h-16 -mt-3" />
              <h3
                className="text-base sm:text-lg font-bold uppercase tracking-[0.06em] text-[#f8cc28]"
                style={{ fontFamily: nesFont }}
              >
                VOYAGER OF DÁL RIATA!
              </h3>
              <p
                className="text-[17px] sm:text-[18px] font-medium leading-[1.5] text-[#fcfcfc]"
                style={{ fontFamily: DIALOGUE_BODY_FONT }}
              >
                {alreadyEarned
                  ? 'The Pictish Peace Stone shines bright! A glowing portal to Celtic Dash has opened before the Broch!'
                  : 'Badge earned! You united Antrim & Scotland — a glowing portal to the Grand Finale has opened!'}
              </p>

              <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    stopSpeech();
                    playRetroStart(muted);
                    onEnterCelticDash();
                  }}
                  className="min-h-[46px] px-5 bg-[#007c2c] hover:bg-[#009c38] border-2 border-[#f8cc28] text-[#fcfcfc] text-xs sm:text-sm font-bold uppercase tracking-[0.06em] cursor-pointer"
                  style={{ fontFamily: nesFont }}
                >
                  ▶ ENTER CELTIC DASH!
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopSpeech();
                    playRetroBump(muted);
                    setBadgePopup(false);
                  }}
                  className="min-h-[46px] px-4 bg-[#182238] hover:bg-[#243454] border-2 border-[#fcfcfc] text-[#fcfcfc] text-xs font-bold uppercase cursor-pointer"
                  style={{ fontFamily: nesFont }}
                >
                  WALK TO PORTAL
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopSpeech();
                    onReturnToMap();
                  }}
                  className="min-h-[46px] px-4 bg-[#261a14] hover:bg-[#3d291f] border-2 border-[#c2ab7f] text-[#ffe899] text-xs font-bold uppercase cursor-pointer"
                  style={{ fontFamily: nesFont }}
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
