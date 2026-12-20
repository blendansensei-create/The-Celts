import React, { useState } from 'react';
import { Check, Sun, ArrowLeft, ArrowRight } from 'lucide-react';
import { MiniGameType } from '../types/game';
import { playCorrect, playTap, playWrong } from '../utils/audio';

interface MiniGameProps {
  type: MiniGameType;
  muted: boolean;
  onComplete: () => void;
}

/** Utility: brief shake trigger helper */
function useShake() {
  const [shakeKey, setShakeKey] = useState<string | null>(null);
  const triggerShake = (id: string) => {
    setShakeKey(null);
    requestAnimationFrame(() => {
      setShakeKey(id);
      setTimeout(() => setShakeKey((cur) => (cur === id ? null : cur)), 500);
    });
  };
  return { shakeKey, triggerShake };
}

/* -------------------------------------------------------------------------- */
/* 1. THE ROUNDHOUSE: Build the home with the 3 authentic Celtic materials    */
/* -------------------------------------------------------------------------- */
interface BuildPart {
  id: string;
  label: string;
  slot?: 'roof' | 'wall' | 'door';
  wrongHint?: string;
}

const ROUNDHOUSE_PARTS: BuildPart[] = [
  { id: 'straw', label: 'Straw Thatch', slot: 'roof' },
  { id: 'wattle', label: 'Mud & Sticks Wall', slot: 'wall' },
  { id: 'oak', label: 'Oak Wood Door', slot: 'door' },
  {
    id: 'metal',
    label: 'Tin Roof Sheet',
    wrongHint: 'Celts had no factories for tin sheets! Pick something natural from the farm.',
  },
  {
    id: 'plastic_door',
    label: 'Plastic Door',
    wrongHint: 'No plastic in Ancient Éire! Try wood from the forest.',
  },
];

function RoundhouseMiniGame({ muted, onComplete }: { muted: boolean; onComplete: () => void }) {
  const [placed, setPlaced] = useState<Record<'roof' | 'wall' | 'door', boolean>>({
    roof: false,
    wall: false,
    door: false,
  });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [message, setMessage] = useState<string>(
    'Tap a part below, then tap where it goes on the house (or drag it up!).'
  );
  const { shakeKey, triggerShake } = useShake();

  const tryPlace = (partId: string, targetSlot?: 'roof' | 'wall' | 'door') => {
    const part = ROUNDHOUSE_PARTS.find((p) => p.id === partId);
    if (!part) return;
    if (!part.slot) {
      playWrong(muted);
      triggerShake(part.id);
      setMessage(part.wrongHint ?? 'Try a natural Celtic building material!');
      setSelectedId(null);
      return;
    }
    if (placed[part.slot]) return;
    if (targetSlot && targetSlot !== part.slot) {
      playWrong(muted);
      triggerShake(targetSlot);
      setMessage(`Not quite! Where does ${part.label} belong?`);
      return;
    }
    playCorrect(muted);
    const next = { ...placed, [part.slot]: true };
    setPlaced(next);
    setSelectedId(null);
    const count = Object.values(next).filter(Boolean).length;
    if (count === 3) {
      setMessage('Cosy and strong! Your roundhouse is ready!');
      setTimeout(onComplete, 450);
    } else {
      setMessage(`Great fit! ${3 - count} more part${3 - count === 1 ? '' : 's'} to go.`);
    }
  };

  const handleSelectPart = (part: BuildPart) => {
    if (part.slot && placed[part.slot]) return;
    if (!part.slot) {
      tryPlace(part.id);
      return;
    }
    playTap(muted);
    setSelectedId((prev) => (prev === part.id ? null : part.id));
    setMessage(`Now tap the glowing spot on the house for ${part.label}!`);
  };

  return (
    <div className="flex flex-col gap-2.5">
      {/* Interactive Roundhouse stage */}
      <div className="relative mx-auto w-full max-w-[360px] rounded-xl bg-[#d9ebf0] border-2 border-[#c2ab7f] p-2">
        <svg viewBox="0 0 320 155" className="w-full h-[126px] block" aria-label="Roundhouse building frame">
          {/* Sky & green hill */}
          <rect x="0" y="0" width="320" height="155" rx="8" fill="#d9ebf0" />
          <path d="M0 120 Q160 100 320 122 L320 155 L0 155 Z" fill="#6ba052" />
          {/* Smoke once complete */}
          {placed.roof && placed.wall && placed.door && (
            <path d="M160 22 Q168 12 162 4" stroke="#f5f5f5" strokeWidth="5" strokeLinecap="round" fill="none" opacity="0.9" />
          )}
          {/* WALL slot */}
          <g
            onClick={() => selectedId && tryPlace(selectedId, 'wall')}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              tryPlace(e.dataTransfer.getData('text/plain'), 'wall');
            }}
            className={`cursor-pointer ${shakeKey === 'wall' ? 'animate-shake' : ''}`}
          >
            <rect
              x="92"
              y="76"
              width="136"
              height="52"
              rx="4"
              fill={placed.wall ? '#dfc292' : '#fff8e8'}
              stroke={placed.wall ? '#6b4c26' : selectedId === 'wattle' ? '#c98f22' : '#9c8660'}
              strokeWidth={selectedId === 'wattle' ? 4 : 2.5}
              strokeDasharray={placed.wall ? 'none' : '7 5'}
            />
            {placed.wall ? (
              <>
                <line x1="104" y1="86" x2="216" y2="86" stroke="#b6915c" strokeWidth="2.5" />
                <line x1="100" y1="101" x2="220" y2="101" stroke="#b6915c" strokeWidth="2.5" />
                <line x1="104" y1="116" x2="216" y2="116" stroke="#b6915c" strokeWidth="2.5" />
              </>
            ) : (
              <text x="122" y="106" fontSize="13" fontWeight="700" fill="#7c6642">
                Wall
              </text>
            )}
          </g>
          {/* ROOF slot */}
          <g
            onClick={() => selectedId && tryPlace(selectedId, 'roof')}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              tryPlace(e.dataTransfer.getData('text/plain'), 'roof');
            }}
            className={`cursor-pointer ${shakeKey === 'roof' ? 'animate-shake' : ''}`}
          >
            <path
              d="M66 80 L160 22 L254 80 Z"
              fill={placed.roof ? '#c9963c' : '#fff8e8'}
              stroke={placed.roof ? '#6b4717' : selectedId === 'straw' ? '#c98f22' : '#9c8660'}
              strokeWidth={selectedId === 'straw' ? 4 : 2.5}
              strokeDasharray={placed.roof ? 'none' : '7 5'}
              strokeLinejoin="round"
            />
            {placed.roof ? (
              <>
                <path d="M100 72 L160 34 L220 72" stroke="#996d22" strokeWidth="2.5" fill="none" />
                <path d="M126 76 L160 50 L194 76" stroke="#996d22" strokeWidth="2" fill="none" />
              </>
            ) : (
              <text x="142" y="66" fontSize="14" fontWeight="700" fill="#7c6642">
                Roof
              </text>
            )}
          </g>
          {/* DOOR slot */}
          <g
            onClick={() => selectedId && tryPlace(selectedId, 'door')}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              tryPlace(e.dataTransfer.getData('text/plain'), 'door');
            }}
            className={`cursor-pointer ${shakeKey === 'door' ? 'animate-shake' : ''}`}
          >
            <rect
              x="140"
              y="88"
              width="40"
              height="40"
              rx="6"
              fill={placed.door ? '#734520' : '#f7f0dc'}
              stroke={placed.door ? '#3d220d' : selectedId === 'oak' ? '#c98f22' : '#856c46'}
              strokeWidth={selectedId === 'oak' ? 4 : 2.5}
              strokeDasharray={placed.door ? 'none' : '6 4'}
            />
            {placed.door ? (
              <>
                <line x1="153" y1="89" x2="153" y2="127" stroke="#4a2910" strokeWidth="2" />
                <line x1="167" y1="89" x2="167" y2="127" stroke="#4a2910" strokeWidth="2" />
                <circle cx="171" cy="109" r="3" fill="#f4c64f" />
              </>
            ) : (
              <text x="145" y="113" fontSize="12" fontWeight="700" fill="#7c6642">
                Door
              </text>
            )}
          </g>
        </svg>
      </div>

      <p className="text-center text-sm font-semibold text-[#3f2f1e] leading-snug">{message}</p>

      {/* Chunky touch / drag parts tray */}
      <div className="flex flex-wrap justify-center gap-2">
        {ROUNDHOUSE_PARTS.map((part) => {
          const isPlaced = part.slot ? placed[part.slot] : false;
          const isSelected = selectedId === part.id;
          const isShaking = shakeKey === part.id;
          return (
            <button
              key={part.id}
              type="button"
              draggable={!isPlaced}
              onDragStart={(e) => {
                e.dataTransfer.setData('text/plain', part.id);
                setSelectedId(part.id);
              }}
              onClick={() => handleSelectPart(part)}
              disabled={isPlaced}
              className={`btn-chunky flex items-center gap-1.5 min-h-[46px] px-3.5 py-2 rounded-xl border-2 text-sm font-bold whitespace-nowrap cursor-pointer ${
                isPlaced
                  ? 'bg-[#d8ebd6] border-[#2d6a3e] text-[#1e4d2c] opacity-80 cursor-default'
                  : isSelected
                  ? 'bg-[#fff2be] border-[#c98f22] text-[#2c2015] shadow-[0_3px_0_#9b6b12] scale-[1.03]'
                  : 'bg-[#fff9ea] border-[#c2ab7f] text-[#2c2015] shadow-[0_3px_0_#b2996d] hover:bg-[#fff3d2]'
              } ${isShaking ? 'animate-shake border-[#b83b2f] bg-[#fde2df]' : ''}`}
            >
              {isPlaced && <Check className="w-4 h-4 text-[#1e4d2c]" strokeWidth={3} />}
              <span>{part.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. THE DRUID'S GATE: Match nature symbols to carved Ogham standing stones  */
/* -------------------------------------------------------------------------- */
interface OghamPair {
  id: 'oak' | 'sun' | 'moon';
  label: string;
  stoneTitle: string;
  notchHint: string;
}

const OGHAM_PAIRS: OghamPair[] = [
  { id: 'oak', label: 'Oak Leaf', stoneTitle: 'Duir (Oak)', notchHint: '2 right lines' },
  { id: 'sun', label: 'Bright Sun', stoneTitle: 'Grian (Sun)', notchHint: '4 cross lines' },
  { id: 'moon', label: 'Silver Moon', stoneTitle: 'Gealach (Moon)', notchHint: '3 left lines' },
];

function DruidsGateMiniGame({ muted, onComplete }: { muted: boolean; onComplete: () => void }) {
  const [selectedId, setSelectedId] = useState<'oak' | 'sun' | 'moon' | null>(null);
  const [matched, setMatched] = useState<Record<string, boolean>>({});
  const [message, setMessage] = useState('Tap a nature token, then tap the matching stone above (or drag it!).');
  const { shakeKey, triggerShake } = useShake();

  const tryMatch = (tokenId: string, stoneId: 'oak' | 'sun' | 'moon') => {
    if (matched[stoneId]) return;
    if (tokenId !== stoneId) {
      playWrong(muted);
      triggerShake(stoneId);
      setMessage('Oops! That stone holds a different carving. Look at the clue lines!');
      return;
    }
    playCorrect(muted);
    const next = { ...matched, [stoneId]: true };
    setMatched(next);
    setSelectedId(null);
    const count = Object.values(next).filter(Boolean).length;
    if (count === 3) {
      setMessage('You decoded all three Ogham stones!');
      setTimeout(onComplete, 450);
    } else {
      setMessage(`Nice reading! ${3 - count} more stone${3 - count === 1 ? '' : 's'} left.`);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Standing stones */}
      <div className="grid grid-cols-3 gap-2.5 max-w-[440px] mx-auto w-full">
        {OGHAM_PAIRS.map((stone) => {
          const isMatched = Boolean(matched[stone.id]);
          const isShaking = shakeKey === stone.id;
          return (
            <button
              key={stone.id}
              type="button"
              onClick={() => selectedId && tryMatch(selectedId, stone.id)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                tryMatch(e.dataTransfer.getData('text/plain'), stone.id);
              }}
              className={`btn-chunky flex flex-col items-center justify-between rounded-t-3xl rounded-b-xl border-2 p-2.5 min-h-[112px] cursor-pointer ${
                isMatched
                  ? 'bg-[#d9ebd7] border-[#2d6a3e] shadow-[0_3px_0_#1e4d2c]'
                  : selectedId
                  ? 'bg-[#e7eae2] border-[#c98f22] shadow-[0_3px_0_#8c6213]'
                  : 'bg-[#d8ddd6] border-[#6d7670] shadow-[0_3px_0_#535c56]'
              } ${isShaking ? 'animate-shake border-[#b83b2f] bg-[#f7d8d5]' : ''}`}
            >
              {/* Ogham stem glyph */}
              <svg viewBox="0 0 40 44" className="w-10 h-11" aria-hidden="true">
                <line x1="20" y1="4" x2="20" y2="40" stroke={isMatched ? '#1e4d2c' : '#3a423e'} strokeWidth="3.5" strokeLinecap="round" />
                {stone.id === 'oak' && (
                  <>
                    <line x1="20" y1="15" x2="32" y2="15" stroke={isMatched ? '#1e4d2c' : '#3a423e'} strokeWidth="3" strokeLinecap="round" />
                    <line x1="20" y1="27" x2="32" y2="27" stroke={isMatched ? '#1e4d2c' : '#3a423e'} strokeWidth="3" strokeLinecap="round" />
                  </>
                )}
                {stone.id === 'sun' && (
                  <>
                    <line x1="9" y1="11" x2="31" y2="11" stroke={isMatched ? '#1e4d2c' : '#3a423e'} strokeWidth="2.8" strokeLinecap="round" />
                    <line x1="9" y1="19" x2="31" y2="19" stroke={isMatched ? '#1e4d2c' : '#3a423e'} strokeWidth="2.8" strokeLinecap="round" />
                    <line x1="9" y1="27" x2="31" y2="27" stroke={isMatched ? '#1e4d2c' : '#3a423e'} strokeWidth="2.8" strokeLinecap="round" />
                    <line x1="9" y1="35" x2="31" y2="35" stroke={isMatched ? '#1e4d2c' : '#3a423e'} strokeWidth="2.8" strokeLinecap="round" />
                  </>
                )}
                {stone.id === 'moon' && (
                  <>
                    <line x1="8" y1="13" x2="20" y2="13" stroke={isMatched ? '#1e4d2c' : '#3a423e'} strokeWidth="3" strokeLinecap="round" />
                    <line x1="8" y1="22" x2="20" y2="22" stroke={isMatched ? '#1e4d2c' : '#3a423e'} strokeWidth="3" strokeLinecap="round" />
                    <line x1="8" y1="31" x2="20" y2="31" stroke={isMatched ? '#1e4d2c' : '#3a423e'} strokeWidth="3" strokeLinecap="round" />
                  </>
                )}
              </svg>
              <span className="text-xs font-bold text-[#2c2015] leading-tight">{stone.stoneTitle}</span>
              <span className="text-[11px] text-[#4d4233] font-semibold leading-tight">
                {isMatched ? 'Matched!' : stone.notchHint}
              </span>
            </button>
          );
        })}
      </div>

      <p className="text-center text-sm font-semibold text-[#3f2f1e]">{message}</p>

      {/* Nature token tray (shuffled order for playful matching) */}
      <div className="flex flex-wrap justify-center gap-2.5">
        {(['moon', 'oak', 'sun'] as const).map((id) => {
          const item = OGHAM_PAIRS.find((p) => p.id === id)!;
          const isMatched = Boolean(matched[id]);
          const isSelected = selectedId === id;
          return (
            <button
              key={id}
              type="button"
              draggable={!isMatched}
              onDragStart={(e) => {
                e.dataTransfer.setData('text/plain', id);
                setSelectedId(id);
              }}
              onClick={() => {
                if (isMatched) return;
                playTap(muted);
                setSelectedId((cur) => (cur === id ? null : id));
                setMessage(`Now tap the stone for ${item.label}!`);
              }}
              disabled={isMatched}
              className={`btn-chunky flex items-center gap-2 min-h-[48px] px-4 py-2 rounded-xl border-2 text-sm font-bold cursor-pointer ${
                isMatched
                  ? 'bg-[#d8ebd6] border-[#2d6a3e] text-[#1e4d2c] opacity-80 cursor-default'
                  : isSelected
                  ? 'bg-[#fff2be] border-[#c98f22] text-[#2c2015] shadow-[0_3px_0_#9b6b12] scale-[1.03]'
                  : 'bg-[#fff9ea] border-[#c2ab7f] text-[#2c2015] shadow-[0_3px_0_#b2996d]'
              }`}
            >
              {isMatched ? (
                <Check className="w-4 h-4 text-[#1e4d2c]" strokeWidth={3} />
              ) : id === 'oak' ? (
                <span className="w-3.5 h-3.5 rounded-full bg-[#3f8546] inline-block border border-[#1f4d24]" />
              ) : id === 'sun' ? (
                <span className="w-3.5 h-3.5 rounded-full bg-[#f4c64f] inline-block border border-[#96630c]" />
              ) : (
                <span className="w-3.5 h-3.5 rounded-full bg-[#cbd6df] inline-block border border-[#4c6070]" />
              )}
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. THE HILL OF TARA: Pack the 3 royal Celtic items into the King's chest   */
/* -------------------------------------------------------------------------- */
interface TaraItem {
  id: string;
  label: string;
  isRoyal: boolean;
  wrongHint?: string;
}

const TARA_ITEMS: TaraItem[] = [
  { id: 'torc', label: 'Gold Torc', isRoyal: true },
  {
    id: 'sunglasses',
    label: 'Sunglasses',
    isRoyal: false,
    wrongHint: 'Cool glasses, but the High King did not wear modern sunglasses!',
  },
  { id: 'harp', label: 'Wooden Harp', isRoyal: true },
  {
    id: 'skateboard',
    label: 'Skateboard',
    isRoyal: false,
    wrongHint: 'No skateboards on the Hill of Tara! Pick a real Celtic treasure.',
  },
  { id: 'brooch', label: 'Cloak Brooch', isRoyal: true },
];

function HillOfTaraMiniGame({ muted, onComplete }: { muted: boolean; onComplete: () => void }) {
  const [packed, setPacked] = useState<string[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [message, setMessage] = useState('Tap or drag the 3 royal treasures into the King’s chest!');
  const { shakeKey, triggerShake } = useShake();

  const tryPack = (itemId: string) => {
    const item = TARA_ITEMS.find((i) => i.id === itemId);
    if (!item || packed.includes(item.id)) return;
    if (!item.isRoyal) {
      playWrong(muted);
      triggerShake(item.id);
      setMessage(item.wrongHint ?? 'That item does not belong in the Celtic feast chest!');
      setSelectedId(null);
      return;
    }
    playCorrect(muted);
    const next = [...packed, item.id];
    setPacked(next);
    setSelectedId(null);
    if (next.length === 3) {
      setMessage('The High King is ready for the feast!');
      setTimeout(onComplete, 450);
    } else {
      setMessage(`Packed ${item.label}! Find ${3 - next.length} more treasure${3 - next.length === 1 ? '' : 's'}.`);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Treasure chest drop zone */}
      <button
        type="button"
        onClick={() => selectedId && tryPack(selectedId)}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          tryPack(e.dataTransfer.getData('text/plain'));
        }}
        className={`mx-auto w-full max-w-[380px] rounded-xl border-2 p-3 flex flex-col items-center gap-2 transition-colors cursor-pointer ${
          selectedId
            ? 'bg-[#fff2be] border-[#c98f22]'
            : 'bg-[#efe1c2] border-[#8c6429]'
        }`}
      >
        <div className="flex items-center gap-2 text-sm font-bold text-[#4a3112]">
          <span>High King’s Feast Chest</span>
          <span className="tabular-nums text-[#2d6a3e]">({packed.length} / 3)</span>
        </div>
        <div className="grid grid-cols-3 gap-2 w-full">
          {[0, 1, 2].map((slotIdx) => {
            const id = packed[slotIdx];
            const item = TARA_ITEMS.find((t) => t.id === id);
            return (
              <div
                key={slotIdx}
                className={`min-h-[42px] rounded-lg border-2 flex items-center justify-center text-xs font-bold px-2 ${
                  item
                    ? 'bg-[#d9ebd7] border-[#2d6a3e] text-[#1e4d2c]'
                    : 'bg-[#faf4e4] border-dashed border-[#a68c60] text-[#8a7550]'
                }`}
              >
                {item ? item.label : `Slot ${slotIdx + 1}`}
              </div>
            );
          })}
        </div>
      </button>

      <p className="text-center text-sm font-semibold text-[#3f2f1e]">{message}</p>

      {/* Item buttons */}
      <div className="flex flex-wrap justify-center gap-2">
        {TARA_ITEMS.map((item) => {
          const isPacked = packed.includes(item.id);
          const isSelected = selectedId === item.id;
          const isShaking = shakeKey === item.id;
          return (
            <button
              key={item.id}
              type="button"
              draggable={!isPacked}
              onDragStart={(e) => {
                e.dataTransfer.setData('text/plain', item.id);
                setSelectedId(item.id);
              }}
              onClick={() => {
                if (isPacked) return;
                if (!item.isRoyal) {
                  tryPack(item.id);
                  return;
                }
                playTap(muted);
                setSelectedId((cur) => (cur === item.id ? null : item.id));
                tryPack(item.id);
              }}
              disabled={isPacked}
              className={`btn-chunky flex items-center gap-1.5 min-h-[48px] px-4 py-2 rounded-xl border-2 text-sm font-bold cursor-pointer ${
                isPacked
                  ? 'bg-[#d8ebd6] border-[#2d6a3e] text-[#1e4d2c] opacity-80 cursor-default'
                  : isSelected
                  ? 'bg-[#fff2be] border-[#c98f22] text-[#2c2015]'
                  : 'bg-[#fff9ea] border-[#c2ab7f] text-[#2c2015] shadow-[0_3px_0_#b2996d]'
              } ${isShaking ? 'animate-shake border-[#b83b2f] bg-[#fde2df]' : ''}`}
            >
              {isPacked && <Check className="w-4 h-4 text-[#1e4d2c]" strokeWidth={3} />}
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. NEWGRANGE: Align the rising Winter Solstice sunbeam into the roof-box   */
/* -------------------------------------------------------------------------- */
function NewgrangeMiniGame({ muted, onComplete }: { muted: boolean; onComplete: () => void }) {
  const [sunPos, setSunPos] = useState<number>(18); // Target is 58..66 (sweet spot around 62)
  const [lit, setLit] = useState(false);

  const inBeam = sunPos >= 56 && sunPos <= 68;

  const updateSun = (val: number) => {
    const clamped = Math.max(10, Math.min(90, val));
    setSunPos(clamped);
    if (!lit && clamped >= 56 && clamped <= 68) {
      setLit(true);
      playCorrect(muted);
      setTimeout(onComplete, 650);
    } else {
      playTap(muted);
    }
  };

  // Compute beam geometry in SVG viewBox (360 x 150)
  const sunX = 36 + (sunPos / 100) * 288;
  const sunY = 46 - Math.sin(((sunPos - 10) / 80) * Math.PI) * 22;
  const roofBoxX = 180;
  const roofBoxY = 92;

  return (
    <div className="flex flex-col gap-2.5">
      <div className="mx-auto w-full max-w-[390px] rounded-xl overflow-hidden border-2 border-[#b2996d] bg-[#1b3042]">
        <svg viewBox="0 0 360 150" className="w-full h-[132px] block" aria-label="Newgrange winter sunrise">
          {/* Winter dawn sky */}
          <defs>
            <linearGradient id="dawnSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={inBeam ? '#294d66' : '#182a3b'} />
              <stop offset="100%" stopColor={inBeam ? '#e8a85a' : '#3a556e'} />
            </linearGradient>
          </defs>
          <rect x="0" y="0" width="360" height="150" fill="url(#dawnSky)" />
          {/* Rising Sun */}
          <circle cx={sunX} cy={sunY} r={inBeam ? 20 : 16} fill={inBeam ? '#ffe169' : '#f4b942'} />
          <circle cx={sunX} cy={sunY} r={inBeam ? 28 : 22} fill="#ffe169" opacity="0.24" />
          {/* Sunbeam toward mound */}
          <polygon
            points={`${sunX},${sunY} ${inBeam ? roofBoxX - 10 : sunX - 28},${inBeam ? roofBoxY + 46 : 148} ${
              inBeam ? roofBoxX + 10 : sunX + 18
            },${inBeam ? roofBoxY + 46 : 148}`}
            fill="#ffe87d"
            opacity={inBeam ? 0.8 : 0.25}
          />
          {/* Newgrange mound */}
          <path d="M72 138 Q180 42 288 138 Z" fill="#4f8342" stroke="#2c4e24" strokeWidth="2.5" />
          {/* White quartz front wall */}
          <rect x="115" y="106" width="130" height="32" rx="3" fill="#dcd6c7" stroke="#6d6658" strokeWidth="2" />
          {/* Roof-box slit */}
          <rect
            x="166"
            y="89"
            width="28"
            height="12"
            rx="2"
            fill={inBeam ? '#fff099' : '#2f2821'}
            stroke="#594f42"
            strokeWidth="2"
          />
          {/* Passage doorway */}
          <rect x="164" y="110" width="32" height="28" fill={lit ? '#ffea80' : '#211c17'} stroke="#5c5548" strokeWidth="2" />
          {/* Glowing triple spiral when lit! */}
          {lit && (
            <circle cx="180" cy="124" r="7" fill="none" stroke="#b56f0d" strokeWidth="2.4" />
          )}
          <rect x="0" y="138" width="360" height="14" fill="#3a6331" />
        </svg>
      </div>

      <p className="text-center text-sm font-semibold text-[#3f2f1e]">
        {lit
          ? 'The golden sunbeam lit up the spiral stone chamber!'
          : 'Slide the sun right until its golden beam shines straight into the roof-box!'}
      </p>

      {/* Chunky touch slider + arrow step buttons for Surface Pro */}
      <div className="flex items-center gap-2.5 max-w-[390px] w-full mx-auto">
        <button
          type="button"
          onClick={() => updateSun(sunPos - 10)}
          disabled={lit}
          aria-label="Move sun left"
          className="btn-chunky min-h-[48px] min-w-[48px] rounded-xl bg-[#fff9ea] border-2 border-[#c2ab7f] shadow-[0_3px_0_#b2996d] flex items-center justify-center cursor-pointer disabled:opacity-60"
        >
          <ArrowLeft className="w-5 h-5 text-[#2c2015]" strokeWidth={2.5} />
        </button>
        <div className="flex-1 flex items-center gap-2 bg-[#efe2c4] border-2 border-[#c2ab7f] rounded-xl px-3 min-h-[48px]">
          <Sun className="w-5 h-5 text-[#c98f22] shrink-0" />
          <input
            type="range"
            min={10}
            max={90}
            step={2}
            value={sunPos}
            disabled={lit}
            onChange={(e) => updateSun(Number(e.target.value))}
            aria-label="Winter Solstice sun position"
            className="w-full accent-[#c98f22] h-3 cursor-pointer"
          />
        </div>
        <button
          type="button"
          onClick={() => updateSun(sunPos + 10)}
          disabled={lit}
          aria-label="Move sun right"
          className="btn-chunky min-h-[48px] min-w-[48px] rounded-xl bg-[#fff9ea] border-2 border-[#c2ab7f] shadow-[0_3px_0_#b2996d] flex items-center justify-center cursor-pointer disabled:opacity-60"
        >
          <ArrowRight className="w-5 h-5 text-[#2c2015]" strokeWidth={2.5} />
        </button>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. GIANT'S CAUSEWAY: Tap the basalt columns shortest (1) to tallest (4)    */
/* -------------------------------------------------------------------------- */
const BASALT_STONES = [
  { id: 3, heightPx: 74, label: 'Tall', color: '#6b635a' },
  { id: 1, heightPx: 34, label: 'Shortest', color: '#8f867b' },
  { id: 4, heightPx: 94, label: 'Tallest', color: '#565049' },
  { id: 2, heightPx: 54, label: 'Short', color: '#7d746a' },
];

function GiantsCausewayMiniGame({ muted, onComplete }: { muted: boolean; onComplete: () => void }) {
  const [pickedOrder, setPickedOrder] = useState<number[]>([]);
  const [message, setMessage] = useState('Tap the stepping stones in order from shortest to tallest!');
  const { shakeKey, triggerShake } = useShake();

  const expectedNext = pickedOrder.length + 1;

  const handleTapStone = (stoneId: number) => {
    if (pickedOrder.includes(stoneId)) return;
    if (stoneId !== expectedNext) {
      playWrong(muted);
      triggerShake(`stone-${stoneId}`);
      setMessage('Oops! Look for the shorter basalt stone next.');
      return;
    }
    playCorrect(muted);
    const next = [...pickedOrder, stoneId];
    setPickedOrder(next);
    if (next.length === 4) {
      setMessage('Fionn’s stepping stone path is complete!');
      setTimeout(onComplete, 450);
    } else {
      setMessage(`Great step! Now tap stone number ${next.length + 1}.`);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {/* Sea horizon + basalt pillars */}
      <div className="mx-auto w-full max-w-[400px] rounded-xl bg-gradient-to-b from-[#d2e7ed] via-[#cde3e8] to-[#3c8ea6] border-2 border-[#a8b8bc] px-4 pt-4 pb-3">
        <div className="flex items-end justify-center gap-3 min-h-[116px]">
          {BASALT_STONES.map((stone) => {
            const pickedIdx = pickedOrder.indexOf(stone.id);
            const isPicked = pickedIdx !== -1;
            const isShaking = shakeKey === `stone-${stone.id}`;
            return (
              <button
                key={stone.id}
                type="button"
                onClick={() => handleTapStone(stone.id)}
                disabled={isPicked}
                style={{ height: `${stone.heightPx + 18}px` }}
                className={`btn-chunky w-16 sm:w-20 rounded-t-lg border-2 flex flex-col items-center justify-between pt-1.5 pb-1.5 text-white font-bold cursor-pointer ${
                  isPicked
                    ? 'bg-[#2d6a3e] border-[#194024] shadow-[0_3px_0_#132e1a]'
                    : 'border-[#2f2a25] shadow-[0_3px_0_#2b2621] hover:brightness-110'
                } ${isShaking ? 'animate-shake border-[#b83b2f]' : ''}`}
                aria-label={`Basalt column ${stone.label}`}
              >
                <div
                  className="w-full flex-1 flex flex-col items-center justify-between rounded-t-sm px-1"
                  style={!isPicked ? { backgroundColor: stone.color } : undefined}
                >
                  <span className="text-base tabular-nums drop-shadow">
                    {isPicked ? `${pickedIdx + 1}` : '?'}
                  </span>
                  <span className="text-[11px] font-semibold opacity-95">
                    {isPicked ? 'Done' : stone.label}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <p className="text-center text-sm font-semibold text-[#3f2f1e]">{message}</p>
    </div>
  );
}

export function StopMiniGame({ type, muted, onComplete }: MiniGameProps) {
  switch (type) {
    case 'roundhouse':
      return <RoundhouseMiniGame muted={muted} onComplete={onComplete} />;
    case 'druids_gate':
      return <DruidsGateMiniGame muted={muted} onComplete={onComplete} />;
    case 'hill_of_tara':
      return <HillOfTaraMiniGame muted={muted} onComplete={onComplete} />;
    case 'newgrange':
      return <NewgrangeMiniGame muted={muted} onComplete={onComplete} />;
    case 'giants_causeway':
      return <GiantsCausewayMiniGame muted={muted} onComplete={onComplete} />;
  }
}
