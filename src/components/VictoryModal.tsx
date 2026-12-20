import React from 'react';
import { RotateCcw, Map as MapIcon, Gamepad2 } from 'lucide-react';
import { STOPS } from '../data/stopsData';
import { StopBadgeIcon, CelticStar } from './StopIllustrations';
import { playTap } from '../utils/audio';

interface VictoryModalProps {
  muted: boolean;
  onExploreMap: () => void;
  onPlayAgain: () => void;
  onPlayFinale?: () => void;
}

const CONFETTI_PIECES = [
  { left: '8%', color: '#f4c64f', delay: '0s', size: 10 },
  { left: '18%', color: '#2d6a3e', delay: '0.3s', size: 8 },
  { left: '28%', color: '#d46a3e', delay: '0.15s', size: 10 },
  { left: '38%', color: '#3b8ea5', delay: '0.5s', size: 9 },
  { left: '48%', color: '#f4c64f', delay: '0.2s', size: 11 },
  { left: '58%', color: '#2d6a3e', delay: '0.45s', size: 9 },
  { left: '68%', color: '#f0b429', delay: '0.1s', size: 10 },
  { left: '78%', color: '#3b8ea5', delay: '0.35s', size: 8 },
  { left: '88%', color: '#d46a3e', delay: '0.25s', size: 10 },
  { left: '14%', color: '#f0b429', delay: '0.7s', size: 8 },
  { left: '52%', color: '#2d6a3e', delay: '0.8s', size: 9 },
  { left: '82%', color: '#f4c64f', delay: '0.6s', size: 10 },
];

export function VictoryModal({ muted, onExploreMap, onPlayAgain, onPlayFinale }: VictoryModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#0e2228]/75 backdrop-blur-[2px] animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="victory-title"
    >
      <div className="relative w-full max-w-[580px] max-h-[90vh] flex flex-col rounded-2xl bg-[#f7eed8] border-4 border-[#c98f22] shadow-[0_24px_56px_rgba(10,24,30,0.6)] overflow-hidden animate-pop-in">
        {/* Soft offline CSS confetti */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          {CONFETTI_PIECES.map((c, idx) => (
            <span
              key={idx}
              className="animate-confetti absolute -top-4 rounded-sm"
              style={{
                left: c.left,
                width: `${c.size}px`,
                height: `${c.size}px`,
                backgroundColor: c.color,
                animationDelay: c.delay,
              }}
            />
          ))}
        </div>

        {/* Header */}
        <div className="relative px-5 pt-5 pb-3 text-center bg-[#efe1bf] border-b-2 border-[#d4ba83] shrink-0">
          <div className="flex justify-center gap-1.5 mb-2">
            {STOPS.map((s) => (
              <CelticStar key={s.id} filled className="w-8 h-8 animate-star-pop" />
            ))}
          </div>
          <h2
            id="victory-title"
            className="font-display text-2xl sm:text-3xl font-bold text-[#2c2015] leading-tight text-balance"
          >
            Explorer of Ancient Éire!
          </h2>
          <p className="text-sm sm:text-base font-semibold text-[#4d3a27] mt-1">
            You completed all 5 Celtic stops and earned every golden star!
          </p>
        </div>

        {/* Earned Badges Grid */}
        <div className="relative flex-1 min-h-0 overflow-y-auto safe-scroll px-4 sm:px-6 py-4 flex flex-col items-center gap-4">
          <div className="grid grid-cols-5 gap-2 w-full">
            {STOPS.map((s) => (
              <div
                key={s.id}
                className="flex flex-col items-center text-center gap-1.5"
              >
                <StopBadgeIcon stopId={s.id} className="w-12 h-12 sm:w-14 sm:h-14" />
                <span className="text-[11px] sm:text-xs font-bold text-[#2c2015] leading-tight">
                  {s.badgeTitle}
                </span>
              </div>
            ))}
          </div>

          <p className="text-center text-sm sm:text-[15px] font-medium text-[#3b2d1d] max-w-[44ch] leading-snug">
            From thatched roundhouses and Ogham stones to the Hill of Tara, Newgrange, and the Giant’s Causeway — great journey!
          </p>

          {/* Chunky Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3 w-full pt-1">
            {onPlayFinale && (
              <button
                type="button"
                onClick={() => {
                  playTap(muted);
                  onPlayFinale();
                }}
                className="btn-chunky w-full sm:w-auto flex items-center justify-center gap-2 min-h-[56px] px-7 py-2.5 rounded-xl bg-[#d4961a] border-2 border-[#734a08] text-[#1f1609] text-base sm:text-lg font-bold shadow-[0_4px_0_#734a08] cursor-pointer"
              >
                <Gamepad2 className="w-5 h-5" />
                <span>Play Celtic Dash!</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                playTap(muted);
                onExploreMap();
              }}
              className="btn-chunky flex items-center justify-center gap-2 min-h-[52px] px-5 py-2.5 rounded-xl bg-[#2d6a3e] border-2 border-[#194024] text-white text-base font-bold shadow-[0_4px_0_#14351c] cursor-pointer"
            >
              <MapIcon className="w-5 h-5" />
              <span>Explore Map</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playTap(muted);
                onPlayAgain();
              }}
              className="btn-chunky flex items-center justify-center gap-2 min-h-[52px] px-5 py-2.5 rounded-xl bg-[#fff9ea] border-2 border-[#b89b6a] text-[#2c2015] text-base font-bold shadow-[0_4px_0_#9b8052] cursor-pointer"
            >
              <RotateCcw className="w-5 h-5" />
              <span>Play Again</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
