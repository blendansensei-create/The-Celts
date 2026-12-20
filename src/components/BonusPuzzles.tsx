import React, { useState } from 'react';
import { Check, Flame, Minus, Plus, RotateCcw, RotateCw, Scale } from 'lucide-react';
import { BonusId } from '../data/bonusData';
import { playCorrect, playTap, playWrong } from '../utils/audio';

interface BonusPuzzleProps {
  id: BonusId;
  muted: boolean;
  onComplete: () => void;
}

function useShake() {
  const [shakeKey, setShakeKey] = useState<string | null>(null);
  const trigger = (key: string) => {
    setShakeKey(null);
    requestAnimationFrame(() => {
      setShakeKey(key);
      setTimeout(() => setShakeKey((cur) => (cur === key ? null : cur)), 500);
    });
  };
  return { shakeKey, trigger };
}

/* -------------------------------------------------------------------------- */
/* 1. NAVAN FORT: Red Branch Shield Deduction                                 */
/* -------------------------------------------------------------------------- */
type ShieldColor = 'red' | 'green' | 'blue';
type ShieldEmblem = 'hound' | 'salmon' | 'stag';
type ShieldBorder = 'iron' | 'gold_knots' | 'wood';

function NavanShieldPuzzle({ muted, onComplete }: { muted: boolean; onComplete: () => void }) {
  const [color, setColor] = useState<ShieldColor>('red');
  const [emblem, setEmblem] = useState<ShieldEmblem>('salmon');
  const [border, setBorder] = useState<ShieldBorder>('iron');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [solved, setSolved] = useState(false);
  const { shakeKey, trigger } = useShake();

  const colorFill: Record<ShieldColor, string> = {
    red: '#b83b2f',
    green: '#2d6a3e',
    blue: '#2c6485',
  };
  const borderStroke: Record<ShieldBorder, string> = {
    iron: '#5f6669',
    gold_knots: '#e5b03a',
    wood: '#784c27',
  };

  const checkShield = () => {
    if (solved) return;
    if (color === 'green' && emblem === 'hound' && border === 'gold_knots') {
      playCorrect(muted);
      setSolved(true);
      setFeedback('Spot on! Green shield, Wolf Hound, and Golden Knots!');
      setTimeout(onComplete, 550);
    } else {
      playWrong(muted);
      trigger('check');
      if (color === 'red') setFeedback('Check Clue 1: The shield is NOT red!');
      else if (color !== 'green' || emblem !== 'hound')
        setFeedback('Check Clue 2: The hound emblem sits on GREEN!');
      else setFeedback('Check Clue 3: The border is shiny GOLDEN KNOTS!');
    }
  };

  return (
    <div className="flex flex-col sm:flex-row items-center gap-4">
      {/* Live SVG Celtic Shield Preview */}
      <div className="flex flex-col items-center gap-2 shrink-0">
        <svg viewBox="0 0 140 140" className="w-32 h-32 sm:w-36 sm:h-36 drop-shadow-md" aria-label="Celtic shield preview">
          <circle cx="70" cy="70" r="62" fill={colorFill[color]} stroke={borderStroke[border]} strokeWidth="10" />
          {border === 'gold_knots' && (
            <circle
              cx="70"
              cy="70"
              r="57"
              fill="none"
              stroke="#fff0a6"
              strokeWidth="2.5"
              strokeDasharray="6 6"
            />
          )}
          <circle cx="70" cy="70" r="46" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="2" />
          {/* Emblem icon in clean bold cream silhouette */}
          {emblem === 'hound' && (
            <g fill="#f7eed8" stroke="#2c2015" strokeWidth="1.5">
              {/* Stylized running Celtic hound */}
              <path d="M40 82 Q52 60 76 62 L92 50 L102 56 L95 66 L104 72 L96 76 L86 70 Q76 80 62 82 L58 96 L50 96 L54 84 L42 94 L35 90 Z" />
              <circle cx="94" cy="57" r="2" fill="#2c2015" />
            </g>
          )}
          {emblem === 'salmon' && (
            <g fill="#f7eed8" stroke="#2c2015" strokeWidth="1.5">
              <path d="M36 72 Q58 50 92 68 L106 58 L103 70 L106 82 L92 74 Q58 92 36 72 Z" />
              <circle cx="49" cy="69" r="2.2" fill="#2c2015" />
            </g>
          )}
          {emblem === 'stag' && (
            <g fill="#f7eed8" stroke="#2c2015" strokeWidth="1.5">
              <path d="M62 94 L62 72 L52 62 L58 54 L66 64 L74 64 L82 54 L88 62 L78 72 L78 94 Z" />
              <path d="M55 56 L46 42 M51 49 L44 50 M85 56 L94 42 M89 49 L96 50" stroke="#f7eed8" strokeWidth="4" strokeLinecap="round" />
            </g>
          )}
          {/* Center brass boss */}
          <circle cx="70" cy="70" r="7" fill="#d9a63a" stroke="#5e3d0c" strokeWidth="2" opacity="0.22" />
        </svg>

        <button
          type="button"
          onClick={checkShield}
          disabled={solved}
          className={`btn-chunky min-h-[46px] px-5 py-2 rounded-xl border-2 text-sm font-bold flex items-center gap-1.5 cursor-pointer ${
            solved
              ? 'bg-[#2d6a3e] border-[#184023] text-white'
              : 'bg-[#f4c64f] border-[#6e460c] text-[#2c2015] shadow-[0_3px_0_#6e460c]'
          } ${shakeKey === 'check' ? 'animate-shake border-[#b83b2f]' : ''}`}
        >
          {solved && <Check className="w-4 h-4" strokeWidth={3} />}
          <span>{solved ? 'Matched!' : 'Check Shield'}</span>
        </button>
      </div>

      {/* 3 Clues + Chunky Toggle Rows */}
      <div className="flex-1 flex flex-col gap-2.5 min-w-0 w-full">
        <div className="rounded-xl bg-[#efe1c2] border border-[#c9b081] px-3 py-2 text-xs sm:text-[13px] font-bold text-[#3b2b18] space-y-0.5">
          <p>1. The shield is not red.</p>
          <p>2. The hound sits on green.</p>
          <p>3. The border is golden knots.</p>
        </div>

        {/* Colour */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs font-bold text-[#5e4729] w-14 shrink-0">Colour:</span>
          {(['red', 'green', 'blue'] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => {
                playTap(muted);
                setColor(c);
                setFeedback(null);
              }}
              className={`btn-chunky min-h-[38px] px-3 rounded-lg border-2 text-xs font-bold capitalize cursor-pointer ${
                color === c
                  ? 'bg-[#2c2015] border-[#2c2015] text-white'
                  : 'bg-[#fff9ea] border-[#c2ab7f] text-[#2c2015]'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        {/* Emblem */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs font-bold text-[#5e4729] w-14 shrink-0">Animal:</span>
          {(
            [
              ['hound', 'Hound'],
              ['salmon', 'Salmon'],
              ['stag', 'Stag'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                playTap(muted);
                setEmblem(id);
                setFeedback(null);
              }}
              className={`btn-chunky min-h-[38px] px-3 rounded-lg border-2 text-xs font-bold cursor-pointer ${
                emblem === id
                  ? 'bg-[#2c2015] border-[#2c2015] text-white'
                  : 'bg-[#fff9ea] border-[#c2ab7f] text-[#2c2015]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Border */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs font-bold text-[#5e4729] w-14 shrink-0">Border:</span>
          {(
            [
              ['iron', 'Iron'],
              ['gold_knots', 'Gold Knots'],
              ['wood', 'Wood'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                playTap(muted);
                setBorder(id);
                setFeedback(null);
              }}
              className={`btn-chunky min-h-[38px] px-3 rounded-lg border-2 text-xs font-bold cursor-pointer ${
                border === id
                  ? 'bg-[#2c2015] border-[#2c2015] text-white'
                  : 'bg-[#fff9ea] border-[#c2ab7f] text-[#2c2015]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {feedback && (
          <p
            className={`text-xs font-bold animate-pop-in ${
              solved ? 'text-[#1e4d2c]' : 'text-[#8c3622]'
            }`}
          >
            {feedback}
          </p>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. DÚN AONGHASA: 4x4 Dry-Stone Wall Packer                                 */
/* -------------------------------------------------------------------------- */
interface StonePiece {
  id: string;
  label: string;
  color: string;
  cells: Array<[number, number]>; // relative [dRow, dCol]
  /** Canonical hint spot shown only when checking exact fit */
  targetOrigin: [number, number];
}

// Verified exact 4x4 partition (3 + 3 + 4 + 3 + 3 = 16 cells, zero overlap, zero gaps!)
const STONE_PIECES: StonePiece[] = [
  {
    id: 'tl',
    label: 'Top-Left L',
    color: '#7c827d',
    cells: [
      [0, 0],
      [0, 1],
      [1, 0],
    ],
    targetOrigin: [0, 0],
  },
  {
    id: 'tr',
    label: 'Top-Right L',
    color: '#6e7570',
    cells: [
      [0, 0],
      [0, 1],
      [1, 1],
    ],
    targetOrigin: [0, 2],
  },
  {
    id: 'sq',
    label: 'Square Slab',
    color: '#8f948c',
    cells: [
      [0, 0],
      [0, 1],
      [1, 0],
      [1, 1],
    ],
    targetOrigin: [1, 1],
  },
  {
    id: 'bl',
    label: 'Bottom-Left L',
    color: '#626863',
    cells: [
      [0, 0],
      [1, 0],
      [1, 1],
    ],
    targetOrigin: [2, 0],
  },
  {
    id: 'br',
    label: 'Bottom-Right L',
    color: '#858074',
    cells: [
      [0, 1],
      [1, 0],
      [1, 1],
    ],
    targetOrigin: [2, 2],
  },
];

function DunAonghasaPacker({ muted, onComplete }: { muted: boolean; onComplete: () => void }) {
  // Maps pieceId -> placed origin [row, col]
  const [placed, setPlaced] = useState<Record<string, [number, number]>>({});
  const [selectedId, setSelectedId] = useState<string | null>('tl');
  const [message, setMessage] = useState('Tap a stone below, then tap the wall to fit it (tap a placed stone to lift it!).');
  const { shakeKey, trigger } = useShake();

  // Build occupied grid lookup
  const gridOwner: Array<Array<string | null>> = Array.from({ length: 4 }, () =>
    Array(4).fill(null)
  );
  for (const p of STONE_PIECES) {
    const origin = placed[p.id];
    if (!origin) continue;
    for (const [dr, dc] of p.cells) {
      gridOwner[origin[0] + dr][origin[1] + dc] = p.id;
    }
  }

  const canFitAt = (piece: StonePiece, row: number, col: number) => {
    for (const [dr, dc] of piece.cells) {
      const r = row + dr;
      const c = col + dc;
      if (r < 0 || r >= 4 || c < 0 || c >= 4) return false;
      if (gridOwner[r][c] && gridOwner[r][c] !== piece.id) return false;
    }
    return true;
  };

  const tryPlaceAt = (pieceId: string, cellRow: number, cellCol: number) => {
    const piece = STONE_PIECES.find((p) => p.id === pieceId);
    if (!piece) return;

    // Try cellRow, cellCol directly OR anchor using any cell of the piece so little fingers hit easily!
    let chosenOrigin: [number, number] | null = null;
    if (canFitAt(piece, cellRow, cellCol)) {
      chosenOrigin = [cellRow, cellCol];
    } else {
      for (const [dr, dc] of piece.cells) {
        if (canFitAt(piece, cellRow - dr, cellCol - dc)) {
          chosenOrigin = [cellRow - dr, cellCol - dc];
          break;
        }
      }
    }

    if (!chosenOrigin) {
      playWrong(muted);
      trigger('wall');
      setMessage('No room there—try placing it where the stone shape fits!');
      return;
    }

    playCorrect(muted);
    const next = { ...placed, [piece.id]: chosenOrigin };
    setPlaced(next);
    const remaining = STONE_PIECES.filter((p) => !next[p.id]);
    if (remaining.length === 0) {
      setSelectedId(null);
      setMessage('Every single gap is sealed before the storm!');
      setTimeout(onComplete, 550);
    } else {
      setSelectedId(remaining[0].id);
      setMessage(`Nice fit! ${remaining.length} stone${remaining.length === 1 ? '' : 's'} left.`);
    }
  };

  const handleCellClick = (r: number, c: number) => {
    const owner = gridOwner[r][c];
    if (owner) {
      // Lift placed stone cleanly back into tray
      playTap(muted);
      setPlaced((prev) => {
        const copy = { ...prev };
        delete copy[owner];
        return copy;
      });
      setSelectedId(owner);
      setMessage('Stone lifted! Tap another spot to fit it.');
      return;
    }
    if (selectedId) {
      tryPlaceAt(selectedId, r, c);
    }
  };

  return (
    <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
      {/* 4x4 Wall Breach Grid */}
      <div
        className={`grid grid-cols-4 gap-1 p-2 rounded-xl bg-[#3c3832] border-3 border-[#6e675d] shadow-inner shrink-0 ${
          shakeKey === 'wall' ? 'animate-shake border-[#b83b2f]' : ''
        }`}
      >
        {[0, 1, 2, 3].map((r) =>
          [0, 1, 2, 3].map((c) => {
            const ownerId = gridOwner[r][c];
            const piece = ownerId ? STONE_PIECES.find((p) => p.id === ownerId) : null;
            return (
              <button
                key={`${r}-${c}`}
                type="button"
                onClick={() => handleCellClick(r, c)}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const pid = e.dataTransfer.getData('text/plain');
                  if (pid) tryPlaceAt(pid, r, c);
                }}
                aria-label={`Wall row ${r + 1} column ${c + 1} ${piece ? 'filled' : 'empty'}`}
                style={{ backgroundColor: piece ? piece.color : '#22201d' }}
                className={`w-11 h-11 sm:w-12 sm:h-12 rounded-md border-2 transition-transform cursor-pointer ${
                  piece
                    ? 'border-[#d6d0c4] shadow-[inset_0_2px_0_rgba(255,255,255,0.3)]'
                    : 'border-dashed border-[#6b655c] hover:border-[#f4c64f]'
                }`}
              />
            );
          })
        )}
      </div>

      {/* Stone Tray & Message */}
      <div className="flex flex-col gap-2.5 flex-1 min-w-0 w-full">
        <p className="text-xs sm:text-sm font-semibold text-[#3f2f1e] leading-snug text-center sm:text-left">
          {message}
        </p>

        <div className="flex flex-wrap justify-center sm:justify-start gap-2">
          {STONE_PIECES.map((p) => {
            const isPlaced = Boolean(placed[p.id]);
            const isSelected = selectedId === p.id;
            return (
              <button
                key={p.id}
                type="button"
                draggable={!isPlaced}
                onDragStart={(e) => {
                  e.dataTransfer.setData('text/plain', p.id);
                  setSelectedId(p.id);
                }}
                onClick={() => {
                  if (isPlaced) return;
                  playTap(muted);
                  setSelectedId(p.id);
                }}
                disabled={isPlaced}
                className={`btn-chunky flex items-center gap-2 p-2 rounded-xl border-2 cursor-pointer ${
                  isPlaced
                    ? 'bg-[#d8ebd6] border-[#2d6a3e] opacity-70 cursor-default'
                    : isSelected
                    ? 'bg-[#fff2be] border-[#c98f22] shadow-[0_3px_0_#9b6b12] scale-[1.03]'
                    : 'bg-[#fff9ea] border-[#c2ab7f] shadow-[0_2px_0_#a68e62]'
                }`}
                aria-label={p.label}
              >
                {/* Mini 2x2 shape preview */}
                <div className="grid grid-cols-2 gap-0.5 w-7 h-7 shrink-0">
                  {[0, 1].map((rr) =>
                    [0, 1].map((cc) => {
                      const active = p.cells.some(([dr, dc]) => dr === rr && dc === cc);
                      return (
                        <span
                          key={`${rr}-${cc}`}
                          style={{ backgroundColor: active ? p.color : 'transparent' }}
                          className={`rounded-[2px] ${active ? 'border border-[#2b2926]' : ''}`}
                        />
                      );
                    })
                  )}
                </div>
                <span className="text-xs font-bold text-[#2c2015] whitespace-nowrap">
                  {isPlaced ? 'Placed' : p.label}
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => {
            playTap(muted);
            setPlaced({});
            setSelectedId('tl');
            setMessage('Wall cleared! Try fitting all 5 stones with zero gaps.');
          }}
          className="btn-chunky self-center sm:self-start min-h-[38px] px-3.5 rounded-lg bg-[#efe1c2] border border-[#b89b6a] text-xs font-bold text-[#2c2015] flex items-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Stones</span>
        </button>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. HILL OF UISNEACH: 3x3 Beltaine Bonfire "Lights Out" Logic Puzzle        */
/* -------------------------------------------------------------------------- */
// Solvable cleanly in 3 taps: top-right (2), center (4), bottom-left (6)!
const INITIAL_FIRES: boolean[] = [
  true, true, false,
  true, false, true,
  false, true, true,
];

function BeltaineBonfirePuzzle({ muted, onComplete }: { muted: boolean; onComplete: () => void }) {
  const [lit, setLit] = useState<boolean[]>([...INITIAL_FIRES]);
  const [taps, setTaps] = useState(0);
  const [solved, setSolved] = useState(false);

  const toggle = (idx: number) => {
    if (solved) return;
    const r = Math.floor(idx / 3);
    const c = idx % 3;
    const next = [...lit];
    const flip = (rr: number, cc: number) => {
      if (rr >= 0 && rr < 3 && cc >= 0 && cc < 3) {
        const i = rr * 3 + cc;
        next[i] = !next[i];
      }
    };
    flip(r, c);
    flip(r - 1, c);
    flip(r + 1, c);
    flip(r, c - 1);
    flip(r, c + 1);

    setLit(next);
    setTaps((t) => t + 1);

    if (next.every(Boolean)) {
      playCorrect(muted);
      setSolved(true);
      setTimeout(onComplete, 600);
    } else {
      playTap(muted);
    }
  };

  const litCount = lit.filter(Boolean).length;

  return (
    <div className="flex flex-col sm:flex-row items-center justify-center gap-5">
      <div className="grid grid-cols-3 gap-2 p-3 rounded-2xl bg-[#25363d] border-3 border-[#58707a] shadow-inner shrink-0">
        {lit.map((isOn, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => toggle(idx)}
            aria-label={`Hill ${idx + 1} bonfire ${isOn ? 'blazing' : 'unlit'}`}
            className={`btn-chunky w-16 h-16 sm:w-[68px] sm:h-[68px] rounded-xl border-2 flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
              isOn
                ? 'bg-[#e89124] border-[#ffe380] text-[#fff8df] shadow-[0_0_16px_rgba(244,198,79,0.65)]'
                : 'bg-[#36494f] border-[#51666d] text-[#9eb2b8]'
            }`}
          >
            <Flame className={`w-7 h-7 ${isOn ? 'fill-[#fff299] text-[#fff299]' : 'text-[#6c8087]'}`} />
            <span className="text-[10px] font-bold">{isOn ? 'Lit' : 'Dark'}</span>
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-2.5 text-center sm:text-left max-w-[270px]">
        <p className="text-sm font-bold text-[#2c2015] tabular-nums">
          Bonfires Blazing: {litCount} / 9
        </p>
        <p className="text-xs sm:text-sm font-medium text-[#4d3a27] leading-snug">
          Tapping a hill switches its fire AND the hills right beside it (up, down, left, right).
        </p>
        {taps >= 4 && !solved && (
          <p className="text-xs font-bold text-[#1f4f5e] bg-[#dfedf2] border border-[#9dc0cc] rounded-lg px-2.5 py-1.5 animate-pop-in">
            Hint: Try tapping the 3 dark corners &amp; middle!
          </p>
        )}
        <button
          type="button"
          onClick={() => {
            playTap(muted);
            setLit([...INITIAL_FIRES]);
            setTaps(0);
          }}
          className="btn-chunky self-center sm:self-start min-h-[40px] px-4 rounded-lg bg-[#efe1c2] border border-[#b89b6a] text-xs font-bold text-[#2c2015] flex items-center gap-1.5 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset Fires</span>
        </button>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. RATHCROGHAN: Visual Ogham Cipher Decoder (Decode C-A-T-S)               */
/* -------------------------------------------------------------------------- */
interface OghamEntry {
  letter: string;
  side: 'left' | 'right' | 'across';
  count: number;
}

const OGHAM_KEY: OghamEntry[] = [
  { letter: 'C', side: 'right', count: 4 },
  { letter: 'A', side: 'across', count: 1 },
  { letter: 'T', side: 'right', count: 3 },
  { letter: 'S', side: 'left', count: 4 },
  { letter: 'B', side: 'right', count: 1 },
  { letter: 'H', side: 'left', count: 1 },
];

const TARGET_WORD = ['C', 'A', 'T', 'S'];

function OghamGlyph({ entry, className = 'w-9 h-12' }: { entry: OghamEntry; className?: string }) {
  const ys =
    entry.count === 1
      ? [24]
      : entry.count === 3
      ? [12, 24, 36]
      : [10, 19, 28, 37];

  return (
    <svg viewBox="0 0 36 48" className={className} aria-hidden="true">
      <line x1="18" y1="4" x2="18" y2="44" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
      {ys.map((y) => {
        const x1 = entry.side === 'right' ? 18 : 6;
        const x2 = entry.side === 'left' ? 18 : 30;
        return (
          <line
            key={y}
            x1={x1}
            y1={y}
            x2={x2}
            y2={y}
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        );
      })}
    </svg>
  );
}

function RathcroghanOghamPuzzle({ muted, onComplete }: { muted: boolean; onComplete: () => void }) {
  const [decoded, setDecoded] = useState<Array<string | null>>([null, null, null, null]);
  const [activeSlot, setActiveSlot] = useState<number>(0);
  const [message, setMessage] = useState('Look at the notch-key and tap the matching letter for slot 1!');
  const { shakeKey, trigger } = useShake();

  const tryLetter = (letter: string) => {
    const slot = activeSlot;
    if (decoded[slot] === TARGET_WORD[slot]) return;
    if (letter !== TARGET_WORD[slot]) {
      playWrong(muted);
      trigger(`slot-${slot}`);
      setMessage(`Not "${letter}"! Count the lines and check left, right, or across.`);
      return;
    }
    playCorrect(muted);
    const next = [...decoded];
    next[slot] = letter;
    setDecoded(next);

    const nextEmpty = next.findIndex((val) => val === null);
    if (nextEmpty === -1) {
      setMessage('C-A-T-S! The Cave of the Cats is sealed for Samhain!');
      setTimeout(onComplete, 600);
    } else {
      setActiveSlot(nextEmpty);
      setMessage(`Yes, "${letter}"! Now decode stone ${nextEmpty + 1}.`);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {/* 4 Mystery Ogham Stones */}
      <div className="flex items-center justify-center gap-2.5 sm:gap-3">
        {TARGET_WORD.map((letter, idx) => {
          const entry = OGHAM_KEY.find((k) => k.letter === letter)!;
          const isSolved = decoded[idx] !== null;
          const isActive = activeSlot === idx && !isSolved;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => {
                if (!isSolved) {
                  playTap(muted);
                  setActiveSlot(idx);
                }
              }}
              className={`btn-chunky flex flex-col items-center gap-1 p-2 rounded-t-2xl rounded-b-xl border-2 min-w-[66px] cursor-pointer ${
                isSolved
                  ? 'bg-[#d8ebd6] border-[#2d6a3e] text-[#1a4726]'
                  : isActive
                  ? 'bg-[#1f3b44] border-[#f4c64f] text-[#9cf5ff] shadow-[0_0_14px_rgba(244,198,79,0.55)]'
                  : 'bg-[#2c3b40] border-[#66787e] text-[#8adce6]'
              } ${shakeKey === `slot-${idx}` ? 'animate-shake border-[#b83b2f]' : ''}`}
            >
              <OghamGlyph entry={entry} className="w-8 h-10" />
              <span
                className={`w-full rounded-md py-0.5 text-center text-sm font-bold ${
                  isSolved
                    ? 'bg-[#2d6a3e] text-white'
                    : isActive
                    ? 'bg-[#f4c64f] text-[#2c2015]'
                    : 'bg-[#45565c] text-[#d6e4e8]'
                }`}
              >
                {decoded[idx] ?? '?'}
              </span>
            </button>
          );
        })}
      </div>

      <p className="text-center text-xs sm:text-sm font-semibold text-[#3f2f1e]">{message}</p>

      {/* Visual Ogham Notch-Key (tap any key card directly to enter that letter!) */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
        {OGHAM_KEY.map((entry) => (
          <button
            key={entry.letter}
            type="button"
            onClick={() => tryLetter(entry.letter)}
            className="btn-chunky flex flex-col items-center gap-0.5 py-1.5 px-2 rounded-xl bg-[#fff9ea] border-2 border-[#bfa475] text-[#2c2015] shadow-[0_3px_0_#a68e62] hover:bg-[#fff2ce] cursor-pointer"
          >
            <OghamGlyph entry={entry} className="w-7 h-9 text-[#1f4f5e]" />
            <span className="text-sm font-bold">{entry.letter}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. GRIANÁN OF AILEACH: 3 Concentric Rotating Ringfort Lock                 */
/* -------------------------------------------------------------------------- */
function GriananRingfortPuzzle({ muted, onComplete }: { muted: boolean; onComplete: () => void }) {
  // Angles in degrees (0 = gate aligned straight UP toward golden path!)
  const [angles, setAngles] = useState<[number, number, number]>([90, 180, 270]);
  const [solved, setSolved] = useState(false);

  const rotateRing = (idx: 0 | 1 | 2) => {
    if (solved) return;
    const next: [number, number, number] = [...angles] as [number, number, number];
    next[idx] = next[idx] + 90;
    setAngles(next);

    const allAligned = next.every((a) => ((a % 360) + 360) % 360 === 0);
    if (allAligned) {
      playCorrect(muted);
      setSolved(true);
      setTimeout(onComplete, 600);
    } else {
      playTap(muted);
    }
  };

  const isAligned = (deg: number) => ((deg % 360) + 360) % 360 === 0;

  return (
    <div className="flex flex-col sm:flex-row items-center justify-center gap-5">
      {/* Interactive SVG 3-ring stone cashel */}
      <svg viewBox="0 0 220 220" className="w-44 h-44 sm:w-48 sm:h-48 shrink-0" aria-label="Rotating ringfort walls">
        <circle cx="110" cy="110" r="102" fill="#5e8c4c" stroke="#3b5e2e" strokeWidth="3" />
        {/* Golden target arrow at top (0°) */}
        <polygon points="110,4 102,16 118,16" fill="#f4c64f" stroke="#5e3d0c" strokeWidth="1.5" />

        {/* Glowing straight pathway once aligned! */}
        {solved && (
          <rect x="101" y="14" width="18" height="96" rx="4" fill="#ffe57f" opacity="0.88" />
        )}

        {/* Outer ring (idx 0) */}
        <g
          onClick={() => rotateRing(0)}
          style={{
            transform: `rotate(${angles[0]}deg)`,
            transformOrigin: '110px 110px',
            transition: 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
          className="cursor-pointer"
        >
          <circle
            cx="110"
            cy="110"
            r="84"
            fill="none"
            stroke={isAligned(angles[0]) ? '#d6c8a5' : '#858a84'}
            strokeWidth="16"
            strokeDasharray="482 46"
            strokeDashoffset="22"
            transform="rotate(-90 110 110)"
          />
        </g>

        {/* Middle ring (idx 1) */}
        <g
          onClick={() => rotateRing(1)}
          style={{
            transform: `rotate(${angles[1]}deg)`,
            transformOrigin: '110px 110px',
            transition: 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
          className="cursor-pointer"
        >
          <circle
            cx="110"
            cy="110"
            r="59"
            fill="none"
            stroke={isAligned(angles[1]) ? '#d6c8a5' : '#6c726d'}
            strokeWidth="15"
            strokeDasharray="330 41"
            strokeDashoffset="19"
            transform="rotate(-90 110 110)"
          />
        </g>

        {/* Inner royal ring (idx 2) */}
        <g
          onClick={() => rotateRing(2)}
          style={{
            transform: `rotate(${angles[2]}deg)`,
            transformOrigin: '110px 110px',
            transition: 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
          className="cursor-pointer"
        >
          <circle
            cx="110"
            cy="110"
            r="35"
            fill="none"
            stroke={isAligned(angles[2]) ? '#e5c15c' : '#585d59'}
            strokeWidth="14"
            strokeDasharray="185 35"
            strokeDashoffset="17"
            transform="rotate(-90 110 110)"
          />
        </g>

        {/* Royal center courtyard */}
        <circle cx="110" cy="110" r="17" fill={solved ? '#f4c64f' : '#efe1c2'} stroke="#5c4623" strokeWidth="2" />
      </svg>

      {/* Chunky Touch Ring Rotate Buttons */}
      <div className="flex flex-col gap-2.5 w-full max-w-[230px]">
        <p className="text-xs sm:text-sm font-semibold text-[#3f2f1e] text-center sm:text-left leading-snug">
          {solved
            ? 'All 3 gates point straight to the golden arrow!'
            : 'Line up all 3 doorway gaps with the golden arrow at the top.'}
        </p>

        {(
          [
            [0, 'Outer Ring'],
            [1, 'Middle Ring'],
            [2, 'Inner Ring'],
          ] as const
        ).map(([idx, label]) => {
          const aligned = isAligned(angles[idx]);
          return (
            <button
              key={idx}
              type="button"
              onClick={() => rotateRing(idx)}
              disabled={solved}
              className={`btn-chunky min-h-[46px] px-4 rounded-xl border-2 font-bold text-sm flex items-center justify-between gap-2 cursor-pointer ${
                aligned
                  ? 'bg-[#d8ebd6] border-[#2d6a3e] text-[#1a4726]'
                  : 'bg-[#fff9ea] border-[#bfa475] text-[#2c2015] shadow-[0_3px_0_#a68e62]'
              }`}
            >
              <span>{label}</span>
              {aligned ? (
                <Check className="w-4 h-4 text-[#2d6a3e]" strokeWidth={3} />
              ) : (
                <RotateCw className="w-4 h-4 text-[#875810]" strokeWidth={2.5} />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. CROAGH PATRICK: Lughnasadh Harvest Scales (Target = 7)                  */
/* -------------------------------------------------------------------------- */
const HARVEST_WEIGHTS = [1, 2, 4, 5];
const TARGET_GRAIN = 7;

function CroaghScalesPuzzle({ muted, onComplete }: { muted: boolean; onComplete: () => void }) {
  const [selected, setSelected] = useState<number[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [solved, setSolved] = useState(false);
  const { shakeKey, trigger } = useShake();

  const total = selected.reduce((sum, w) => sum + w, 0);
  const diff = total - TARGET_GRAIN;
  // Positive tilt = right side heavier (lower), negative = left side heavier
  const tiltDeg = Math.max(-14, Math.min(14, diff * 3.5));

  const toggleWeight = (w: number) => {
    if (solved) return;
    playTap(muted);
    setFeedback(null);
    setSelected((prev) =>
      prev.includes(w) ? prev.filter((item) => item !== w) : [...prev, w]
    );
  };

  const checkBalance = () => {
    if (solved) return;
    if (total === TARGET_GRAIN) {
      playCorrect(muted);
      setSolved(true);
      setFeedback('Perfect balance! 7 units of grain match 7 units of stone!');
      setTimeout(onComplete, 600);
    } else {
      playWrong(muted);
      trigger('check');
      setFeedback(
        total < TARGET_GRAIN
          ? `Too light! You need ${TARGET_GRAIN - total} more.`
          : `Too heavy! Take off ${total - TARGET_GRAIN} to balance.`
      );
    }
  };

  return (
    <div className="flex flex-col items-center gap-3">
      {/* Live tipping wooden balance scale */}
      <svg viewBox="0 0 320 128" className="w-full max-w-[340px] h-[118px]" aria-label="Harvest balance scale">
        {/* Stand */}
        <rect x="150" y="34" width="20" height="82" rx="4" fill="#6b4420" />
        <rect x="112" y="110" width="96" height="14" rx="5" fill="#4f3015" />
        <circle cx="160" cy="36" r="9" fill="#d9a63a" stroke="#5e3d0c" strokeWidth="2" />

        {/* Rotating balance beam */}
        <g
          style={{
            transform: `rotate(${tiltDeg}deg)`,
            transformOrigin: '160px 36px',
            transition: 'transform 260ms cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          <rect x="52" y="31" width="216" height="10" rx="5" fill="#8f5d2a" stroke="#4f3015" strokeWidth="2" />
          {/* Left Grain Basket (7) */}
          <line x1="68" y1="38" x2="68" y2="74" stroke="#5c4623" strokeWidth="2.5" />
          <path d="M36 74 L100 74 L92 102 L44 102 Z" fill="#cfa046" stroke="#6e4b16" strokeWidth="2.5" />
          <text x="68" y="93" textAnchor="middle" fontSize="15" fontWeight="800" fill="#2c2015">
            7
          </text>
          <text x="68" y="69" textAnchor="middle" fontSize="10" fontWeight="700" fill="#4f3818">
            Grain
          </text>

          {/* Right Stone Weight Pan */}
          <line x1="252" y1="38" x2="252" y2="74" stroke="#5c4623" strokeWidth="2.5" />
          <path
            d="M220 74 L284 74 L276 102 L228 102 Z"
            fill={solved ? '#6cc485' : '#8d928c'}
            stroke={solved ? '#1e4d2c' : '#3a403c'}
            strokeWidth="2.5"
          />
          <text x="252" y="93" textAnchor="middle" fontSize="15" fontWeight="800" fill="#ffffff">
            {total}
          </text>
          <text x="252" y="69" textAnchor="middle" fontSize="10" fontWeight="700" fill="#3a403c">
            Stones
          </text>
        </g>
      </svg>

      {/* Stone weight buttons */}
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        {HARVEST_WEIGHTS.map((w) => {
          const isOn = selected.includes(w);
          return (
            <button
              key={w}
              type="button"
              onClick={() => toggleWeight(w)}
              disabled={solved}
              className={`btn-chunky w-16 h-14 rounded-xl border-2 font-bold text-xl tabular-nums flex flex-col items-center justify-center cursor-pointer ${
                isOn
                  ? 'bg-[#2d6a3e] border-[#184023] text-white shadow-[0_3px_0_#132e1a]'
                  : 'bg-[#d8ddd6] border-[#666e69] text-[#2c2015] shadow-[0_3px_0_#4c524e]'
              }`}
            >
              <span>{w}</span>
              <span className="text-[9px] font-bold uppercase tracking-wide opacity-90">
                {isOn ? 'On Pan' : 'Tap'}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-3 flex-wrap justify-center">
        <button
          type="button"
          onClick={checkBalance}
          disabled={solved}
          className={`btn-chunky min-h-[46px] px-6 rounded-xl border-2 text-sm sm:text-base font-bold flex items-center gap-2 cursor-pointer ${
            solved
              ? 'bg-[#2d6a3e] border-[#184023] text-white'
              : 'bg-[#f4c64f] border-[#6e460c] text-[#2c2015] shadow-[0_3px_0_#6e460c]'
          } ${shakeKey === 'check' ? 'animate-shake border-[#b83b2f]' : ''}`}
        >
          <Scale className="w-4 h-4" />
          <span>{solved ? 'Balanced!' : 'Check Balance'}</span>
        </button>

        {!solved && (
          <span className="text-xs sm:text-sm font-bold text-[#4d3a27] tabular-nums">
            Total: {total} / {TARGET_GRAIN}
          </span>
        )}
      </div>

      {feedback && (
        <p className={`text-xs sm:text-sm font-bold animate-pop-in ${solved ? 'text-[#1e4d2c]' : 'text-[#8c3622]'}`}>
          {feedback}
        </p>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 7. ROCK OF CASHEL: Munster King's Celtic Bartering Tribute (Target = 7)    */
/* -------------------------------------------------------------------------- */
const TRADE_GOODS = [
  { id: 'cow', label: 'Cow', value: 3 },
  { id: 'torc', label: 'Bronze Torc', value: 2 },
  { id: 'cloak', label: 'Wool Cloak', value: 1 },
] as const;

const TRIBUTE_GOAL = 7;

function MunsterTradePuzzle({ muted, onComplete }: { muted: boolean; onComplete: () => void }) {
  const [counts, setCounts] = useState<Record<string, number>>({ cow: 0, torc: 0, cloak: 0 });
  const [feedback, setFeedback] = useState<string | null>(null);
  const [solved, setSolved] = useState(false);
  const { shakeKey, trigger } = useShake();

  const offerValue =
    counts.cow * 3 + counts.torc * 2 + counts.cloak * 1;

  const adjust = (id: string, delta: number) => {
    if (solved) return;
    playTap(muted);
    setFeedback(null);
    setCounts((prev) => ({
      ...prev,
      [id]: Math.max(0, Math.min(4, prev[id] + delta)),
    }));
  };

  const payTribute = () => {
    if (solved) return;
    if (offerValue === TRIBUTE_GOAL) {
      playCorrect(muted);
      setSolved(true);
      setFeedback('Fair trade! The King of Munster welcomes your tribute!');
      setTimeout(onComplete, 600);
    } else {
      playWrong(muted);
      trigger('pay');
      setFeedback(
        offerValue < TRIBUTE_GOAL
          ? `Add goods worth ${TRIBUTE_GOAL - offerValue} more sheep!`
          : `That is ${offerValue - TRIBUTE_GOAL} sheep too high—take something back!`
      );
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Simple visual exchange rate bar */}
      <div className="rounded-xl bg-[#efe1c2] border border-[#c9b081] px-3 py-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs sm:text-sm font-bold text-[#3b2b18]">
        <span>1 Cow = 3 sheep</span>
        <span aria-hidden="true" className="text-[#a68c60]">·</span>
        <span>1 Bronze Torc = 2 sheep</span>
        <span aria-hidden="true" className="text-[#a68c60]">·</span>
        <span>1 Wool Cloak = 1 sheep</span>
      </div>

      {/* Counter cards */}
      <div className="grid grid-cols-3 gap-2.5">
        {TRADE_GOODS.map((good) => (
          <div
            key={good.id}
            className="flex flex-col items-center gap-1.5 rounded-xl bg-[#fff9ea] border-2 border-[#bfa475] p-2.5"
          >
            <span className="font-display text-sm sm:text-base font-bold text-[#2c2015] leading-tight text-center">
              {good.label}
            </span>
            <span className="text-[11px] font-bold text-[#875810] tabular-nums">
              {good.value} sheep each
            </span>
            <div className="flex items-center gap-1.5 mt-0.5">
              <button
                type="button"
                onClick={() => adjust(good.id, -1)}
                disabled={solved || counts[good.id] === 0}
                aria-label={`Remove ${good.label}`}
                className="btn-chunky w-9 h-9 rounded-lg bg-[#e6d5b2] border border-[#a88e60] flex items-center justify-center text-[#2c2015] cursor-pointer disabled:opacity-45"
              >
                <Minus className="w-4 h-4" strokeWidth={3} />
              </button>
              <span className="w-6 text-center text-base font-bold text-[#2c2015] tabular-nums">
                {counts[good.id]}
              </span>
              <button
                type="button"
                onClick={() => adjust(good.id, 1)}
                disabled={solved || counts[good.id] === 4}
                aria-label={`Add ${good.label}`}
                className="btn-chunky w-9 h-9 rounded-lg bg-[#2d6a3e] border border-[#184023] flex items-center justify-center text-white cursor-pointer disabled:opacity-45"
              >
                <Plus className="w-4 h-4" strokeWidth={3} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Live tally + Pay Tribute button */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        <span className="text-sm font-bold text-[#3b2b18] tabular-nums">
          Your Offer: {offerValue} / {TRIBUTE_GOAL} sheep
        </span>
        <button
          type="button"
          onClick={payTribute}
          disabled={solved}
          className={`btn-chunky min-h-[46px] px-6 rounded-xl border-2 text-sm sm:text-base font-bold cursor-pointer ${
            solved
              ? 'bg-[#2d6a3e] border-[#184023] text-white'
              : 'bg-[#f4c64f] border-[#6e460c] text-[#2c2015] shadow-[0_3px_0_#6e460c]'
          } ${shakeKey === 'pay' ? 'animate-shake border-[#b83b2f]' : ''}`}
        >
          {solved ? 'Tribute Accepted!' : 'Pay Tribute'}
        </button>
      </div>

      {feedback && (
        <p className={`text-center text-xs sm:text-sm font-bold animate-pop-in ${solved ? 'text-[#1e4d2c]' : 'text-[#8c3622]'}`}>
          {feedback}
        </p>
      )}
    </div>
  );
}

export function BonusPuzzle({ id, muted, onComplete }: BonusPuzzleProps) {
  switch (id) {
    case 'navan_fort':
      return <NavanShieldPuzzle muted={muted} onComplete={onComplete} />;
    case 'dun_aonghasa':
      return <DunAonghasaPacker muted={muted} onComplete={onComplete} />;
    case 'hill_uisneach':
      return <BeltaineBonfirePuzzle muted={muted} onComplete={onComplete} />;
    case 'rathcroghan':
      return <RathcroghanOghamPuzzle muted={muted} onComplete={onComplete} />;
    case 'grianan_aileach':
      return <GriananRingfortPuzzle muted={muted} onComplete={onComplete} />;
    case 'croagh_patrick':
      return <CroaghScalesPuzzle muted={muted} onComplete={onComplete} />;
    case 'rock_cashel':
      return <MunsterTradePuzzle muted={muted} onComplete={onComplete} />;
  }
}
