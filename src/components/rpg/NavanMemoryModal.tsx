import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw, Sparkles, X } from 'lucide-react';
import {
  playRetroBump,
  playRetroHurt,
  playRetroStageClear,
  playRetroStart,
  playRetroTorc,
} from '../../utils/retroAudio';

interface NavanMemoryModalProps {
  muted: boolean;
  maxWrongGuesses?: number;
  onSolved: () => void;
  onClose: () => void;
}

type CelticSymbolId =
  | 'gold_torc'
  | 'triple_spiral'
  | 'roundhouse'
  | 'bronze_cauldron'
  | 'ogham_stone'
  | 'celtic_harp';

interface CelticSymbolDef {
  id: CelticSymbolId;
  name: string;
  accent: string;
}

interface MemoryCard {
  uid: number;
  symbolId: CelticSymbolId;
  flipped: boolean;
  matched: boolean;
}

const DEFAULT_MAX_WRONG_GUESSES = 5;

const CELTIC_SYMBOLS: CelticSymbolDef[] = [
  { id: 'gold_torc', name: 'GOLD TORC', accent: '#f8cc28' },
  { id: 'triple_spiral', name: 'TRIPLE SPIRAL', accent: '#7ae8ff' },
  { id: 'roundhouse', name: 'ROUNDHOUSE', accent: '#e89d4a' },
  { id: 'bronze_cauldron', name: 'CAULDRON', accent: '#ff7d3b' },
  { id: 'ogham_stone', name: 'OGHAM STONE', accent: '#7dff8e' },
  { id: 'celtic_harp', name: 'CELTIC HARP', accent: '#d896ff' },
];

const SYMBOL_MAP: Record<CelticSymbolId, CelticSymbolDef> = {
  gold_torc: CELTIC_SYMBOLS[0],
  triple_spiral: CELTIC_SYMBOLS[1],
  roundhouse: CELTIC_SYMBOLS[2],
  bronze_cauldron: CELTIC_SYMBOLS[3],
  ogham_stone: CELTIC_SYMBOLS[4],
  celtic_harp: CELTIC_SYMBOLS[5],
};

function createShuffledDeck(seedOffset = 0): MemoryCard[] {
  const raw: CelticSymbolId[] = [];
  for (const sym of CELTIC_SYMBOLS) {
    raw.push(sym.id, sym.id);
  }
  // Fisher-Yates shuffle
  for (let i = raw.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = raw[i];
    raw[i] = raw[j];
    raw[j] = tmp;
  }
  return raw.map((symbolId, idx) => ({
    uid: seedOffset * 100 + idx,
    symbolId,
    flipped: false,
    matched: false,
  }));
}

function CelticCardIcon({ symbolId }: { symbolId: CelticSymbolId }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="w-10 h-10 sm:w-12 sm:h-12"
      style={{ shapeRendering: 'crispEdges' }}
      aria-hidden="true"
    >
      {symbolId === 'gold_torc' && (
        <>
          <rect x="5" y="4" width="14" height="15" fill="#4f2f04" />
          <rect x="4" y="6" width="16" height="11" fill="#4f2f04" />
          <rect x="6" y="5" width="12" height="13" fill="#f8cc28" />
          <rect x="5" y="7" width="14" height="9" fill="#f8cc28" />
          <rect x="8" y="7" width="8" height="9" fill="#0d1326" />
          <rect x="9" y="14" width="6" height="6" fill="#0d1326" />
          <rect x="7" y="16" width="3" height="4" fill="#fff5b8" />
          <rect x="14" y="16" width="3" height="4" fill="#fff5b8" />
          <rect x="7" y="5" width="5" height="2" fill="#fff9d6" />
        </>
      )}

      {symbolId === 'triple_spiral' && (
        <>
          {/* Triskelion / Newgrange Triple Spiral */}
          <rect x="9" y="3" width="6" height="6" fill="#7ae8ff" />
          <rect x="10" y="4" width="4" height="4" fill="#0d1326" />
          <rect x="11" y="5" width="2" height="2" fill="#fff5b8" />
          <rect x="11" y="9" width="2" height="3" fill="#7ae8ff" />

          <rect x="4" y="13" width="6" height="6" fill="#7ae8ff" />
          <rect x="5" y="14" width="4" height="4" fill="#0d1326" />
          <rect x="6" y="15" width="2" height="2" fill="#fff5b8" />
          <rect x="9" y="12" width="3" height="2" fill="#7ae8ff" />

          <rect x="14" y="13" width="6" height="6" fill="#7ae8ff" />
          <rect x="15" y="14" width="4" height="4" fill="#0d1326" />
          <rect x="16" y="15" width="2" height="2" fill="#fff5b8" />
          <rect x="12" y="12" width="3" height="2" fill="#7ae8ff" />

          <rect x="10" y="10" width="4" height="4" fill="#f8cc28" />
        </>
      )}

      {symbolId === 'roundhouse' && (
        <>
          {/* Conical thatched roof + wattle-and-daub wall + timber doorway */}
          <rect x="11" y="3" width="2" height="2" fill="#d9a14a" />
          <rect x="9" y="5" width="6" height="2" fill="#e8b85c" />
          <rect x="7" y="7" width="10" height="2" fill="#d9a14a" />
          <rect x="5" y="9" width="14" height="2" fill="#c48a34" />
          <rect x="3" y="11" width="18" height="2" fill="#a87024" />
          <rect x="5" y="13" width="14" height="8" fill="#e3d5b8" />
          <rect x="5" y="13" width="2" height="8" fill="#8f5d2c" />
          <rect x="17" y="13" width="2" height="8" fill="#8f5d2c" />
          <rect x="10" y="15" width="4" height="6" fill="#4f2d14" />
          <rect x="11" y="16" width="2" height="5" fill="#2b1608" />
        </>
      )}

      {symbolId === 'bronze_cauldron' && (
        <>
          <rect x="7" y="4" width="10" height="2" fill="#f8cc28" />
          <rect x="6" y="6" width="2" height="4" fill="#d99a1e" />
          <rect x="16" y="6" width="2" height="4" fill="#d99a1e" />
          <rect x="5" y="9" width="14" height="9" fill="#26160c" />
          <rect x="6" y="10" width="12" height="7" fill="#9c5524" />
          <rect x="7" y="11" width="4" height="4" fill="#e0843c" />
          <rect x="6" y="9" width="12" height="2" fill="#f8cc28" />
          <rect x="8" y="18" width="8" height="3" fill="#ff6b2b" />
          <rect x="10" y="17" width="4" height="3" fill="#ffe066" />
        </>
      )}

      {symbolId === 'ogham_stone' && (
        <>
          <rect x="7" y="3" width="10" height="18" fill="#3a454d" />
          <rect x="8" y="4" width="8" height="16" fill="#8f9ca6" />
          <rect x="8" y="4" width="8" height="3" fill="#49a853" />
          <rect x="11" y="6" width="2" height="13" fill="#182026" />
          <rect x="13" y="8" width="3" height="2" fill="#7dff8e" />
          <rect x="13" y="11" width="3" height="2" fill="#7dff8e" />
          <rect x="8" y="14" width="3" height="2" fill="#7dff8e" />
          <rect x="8" y="17" width="3" height="2" fill="#7dff8e" />
        </>
      )}

      {symbolId === 'celtic_harp' && (
        <>
          {/* Classic curved golden Irish harp */}
          <rect x="5" y="4" width="3" height="16" fill="#f8cc28" />
          <rect x="6" y="4" width="11" height="3" fill="#f8cc28" />
          <rect x="15" y="6" width="3" height="6" fill="#e0a61c" />
          <rect x="13" y="11" width="3" height="4" fill="#e0a61c" />
          <rect x="10" y="14" width="4" height="3" fill="#e0a61c" />
          <rect x="5" y="17" width="7" height="3" fill="#f8cc28" />
          {/* Harp strings */}
          <rect x="9" y="7" width="1" height="10" fill="#fff5cc" />
          <rect x="11" y="7" width="1" height="8" fill="#fff5cc" />
          <rect x="13" y="7" width="1" height="5" fill="#fff5cc" />
        </>
      )}
    </svg>
  );
}

export function NavanMemoryModal({
  muted,
  maxWrongGuesses = DEFAULT_MAX_WRONG_GUESSES,
  onSolved,
  onClose,
}: NavanMemoryModalProps) {
  const [shuffleCount, setShuffleCount] = useState(0);
  const [cards, setCards] = useState<MemoryCard[]>(() => createShuffledDeck(0));
  const [selectedIndices, setSelectedIndices] = useState<number[]>([]);
  const [wrongGuesses, setWrongGuesses] = useState(0);
  const [mismatchIndices, setMismatchIndices] = useState<number[]>([]);
  const [locked, setLocked] = useState(false);
  const [banner, setBanner] = useState<string | null>(null);
  const [won, setWon] = useState(false);

  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, []);

  const reshuffleGame = useCallback((reasonBanner: string | null) => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setShuffleCount((c) => {
      const next = c + 1;
      setCards(createShuffledDeck(next));
      return next;
    });
    setSelectedIndices([]);
    setMismatchIndices([]);
    setWrongGuesses(0);
    setLocked(false);
    setWon(false);
    setBanner(reasonBanner);
  }, []);

  const handleCardTap = (idx: number) => {
    if (locked || won) return;
    const card = cards[idx];
    if (!card || card.flipped || card.matched) return;
    if (selectedIndices.includes(idx)) return;

    setBanner(null);
    playRetroStart(muted);

    const nextCards = cards.map((c, i) => (i === idx ? { ...c, flipped: true } : c));
    const nextSelected = [...selectedIndices, idx];
    setCards(nextCards);
    setSelectedIndices(nextSelected);

    if (nextSelected.length === 2) {
      const [firstIdx, secondIdx] = nextSelected;
      const firstCard = nextCards[firstIdx];
      const secondCard = nextCards[secondIdx];

      if (firstCard.symbolId === secondCard.symbolId) {
        // Pair matched!
        playRetroTorc(muted);
        const matchedCards = nextCards.map((c, i) =>
          i === firstIdx || i === secondIdx ? { ...c, matched: true, flipped: true } : c
        );
        setCards(matchedCards);
        setSelectedIndices([]);
        setMismatchIndices([]);

        if (matchedCards.every((c) => c.matched)) {
          setWon(true);
          setLocked(true);
          playRetroStageClear(muted);
          setBanner('ALL 6 CELTIC PAIRS MATCHED! THE RED BRANCH SHIELD AWAKENS!');
          timerRef.current = window.setTimeout(() => {
            onSolved();
          }, 950);
        }
      } else {
        // Wrong guess!
        const nextWrong = wrongGuesses + 1;
        setWrongGuesses(nextWrong);
        setMismatchIndices([firstIdx, secondIdx]);
        setLocked(true);

        if (nextWrong >= maxWrongGuesses) {
          playRetroHurt(muted);
          setBanner(`${maxWrongGuesses} WRONG GUESSES REACHED! RESHUFFLING THE MEMORY ALTAR...`);
          timerRef.current = window.setTimeout(() => {
            reshuffleGame(`CARDS RESHUFFLED — TRY AGAIN! (${maxWrongGuesses} GUESSES RESTORED)`);
          }, 1050);
        } else {
          playRetroBump(muted);
          timerRef.current = window.setTimeout(() => {
            setCards((cur) =>
              cur.map((c, i) =>
                i === firstIdx || i === secondIdx ? { ...c, flipped: false } : c
              )
            );
            setSelectedIndices([]);
            setMismatchIndices([]);
            setLocked(false);
          }, 760);
        }
      }
    }
  };

  const pairsMatched = cards.filter((c) => c.matched).length / 2;
  const guessesLeft = Math.max(0, maxWrongGuesses - wrongGuesses);

  return (
    <div
      className="absolute inset-0 z-40 flex items-center justify-center bg-[#040814]/88 p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="navan-memory-title"
    >
      <div
        className="w-full max-w-[660px] max-h-full flex flex-col bg-[#080f24] text-[#fcfcfc] overflow-hidden"
        style={{
          border: '3px solid #fcfcfc',
          outline: '2px solid #f8cc28',
          outlineOffset: '-7px',
          boxShadow: '8px 8px 0 #000000',
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 px-4 py-2.5 bg-[#000000] border-b-2 border-[#fcfcfc] shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-4 h-4 text-[#f8cc28] shrink-0" />
            <h3
              id="navan-memory-title"
              className="text-xs sm:text-sm font-bold uppercase tracking-[0.06em] text-[#f8cc28] truncate"
            >
              EMAIN MACHA · CELTIC MEMORY ALTAR
            </h3>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                playRetroBump(muted);
                reshuffleGame('CARDS RESHUFFLED!');
              }}
              aria-label="Reshuffle cards"
              title="Reshuffle cards"
              className="w-8 h-8 bg-[#182238] hover:bg-[#243454] border-2 border-[#fcfcfc] flex items-center justify-center text-[#fcfcfc] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                playRetroBump(muted);
                onClose();
              }}
              aria-label="Close Memory Altar"
              className="w-8 h-8 bg-[#4a1814] hover:bg-[#73231d] border-2 border-[#fcfcfc] flex items-center justify-center text-[#fcfcfc] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Status Bar: Pairs Matched & Mistakes Limit (5 Wrong Guesses) */}
        <div className="px-4 py-2 bg-[#101c38] border-b border-[#3a4f78] flex flex-wrap items-center justify-between gap-2 text-[11px] sm:text-xs font-bold uppercase tracking-[0.05em] shrink-0">
          <span className="text-[#7dff8e]">PAIRS MATCHED: {pairsMatched} / 6</span>
          <div className="flex items-center gap-2">
            <span className={guessesLeft <= 1 ? 'text-[#ff7a7a]' : 'text-[#ffe875]'}>
              WRONG GUESSES LEFT: {guessesLeft} / {maxWrongGuesses}
            </span>
            <div className="flex items-center gap-1" aria-hidden="true">
              {Array.from({ length: maxWrongGuesses }, (_, i) => (
                <span
                  key={i}
                  className={`inline-block w-2.5 h-2.5 border ${
                    i < guessesLeft
                      ? 'bg-[#f8cc28] border-[#ffffff]'
                      : 'bg-[#3d1515] border-[#8f3838]'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Optional feedback banner */}
        {banner && (
          <div
            className={`px-3 py-1.5 text-center text-[11px] sm:text-xs font-bold uppercase tracking-[0.04em] border-b ${
              won
                ? 'bg-[#0e3b1f] border-[#7dff8e] text-[#7dff8e]'
                : 'bg-[#451715] border-[#ff6b57] text-[#ffe082]'
            }`}
          >
            {banner}
          </div>
        )}

        {/* 12-Card Touch-Friendly 4x3 Grid */}
        <div className="p-3 sm:p-4 flex-1 overflow-y-auto">
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 sm:gap-3">
            {cards.map((card, idx) => {
              const revealed = card.flipped || card.matched;
              const isMismatch = mismatchIndices.includes(idx);
              const sym = SYMBOL_MAP[card.symbolId];

              return (
                <button
                  key={`${shuffleCount}-${card.uid}`}
                  type="button"
                  onClick={() => handleCardTap(idx)}
                  disabled={locked || revealed}
                  aria-label={revealed ? sym.name : `Hidden Celtic card ${idx + 1}`}
                  className={`min-h-[82px] sm:min-h-[96px] p-1.5 flex flex-col items-center justify-center gap-1 border-2 transition-transform cursor-pointer select-none ${
                    card.matched
                      ? 'bg-[#0f3622] border-[#7dff8e] text-[#ffffff]'
                      : isMismatch
                      ? 'bg-[#541717] border-[#ff5252] text-[#ffffff]'
                      : revealed
                      ? 'bg-[#16274d] border-[#f8cc28] text-[#ffffff]'
                      : 'bg-[#1b294a] hover:bg-[#243763] active:scale-95 border-[#8ca4d4] text-[#f8cc28]'
                  }`}
                  style={{
                    boxShadow: card.matched
                      ? '0 0 10px rgba(125,255,142,0.35)'
                      : '3px 3px 0 #000000',
                  }}
                >
                  {revealed ? (
                    <>
                      <CelticCardIcon symbolId={card.symbolId} />
                      <span
                        className="text-[9px] sm:text-[10px] font-bold uppercase tracking-[0.04em] leading-tight text-center"
                        style={{ color: card.matched ? '#7dff8e' : sym.accent }}
                      >
                        {sym.name}
                      </span>
                    </>
                  ) : (
                    <>
                      {/* Ornate Celtic knot card back */}
                      <div className="w-9 h-9 sm:w-10 sm:h-10 border-2 border-[#f8cc28]/75 bg-[#0f1933] flex items-center justify-center">
                        <span className="text-lg sm:text-xl font-bold text-[#f8cc28]">❖</span>
                      </div>
                      <span className="text-[9px] font-bold uppercase tracking-[0.08em] text-[#a9c0eb]">
                        EMAIN
                      </span>
                    </>
                  )}
                </button>
              );
            })}
          </div>

          <p className="mt-3 text-center text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.04em] text-[#b8dcff]">
            TAP TWO CARDS TO MATCH ALL 6 CELTIC ARTEFACTS · {maxWrongGuesses} WRONG GUESSES RESHUFFLES THE DECK!
          </p>
        </div>
      </div>
    </div>
  );
}
