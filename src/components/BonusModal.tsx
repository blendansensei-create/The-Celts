import React, { useEffect, useState } from 'react';
import { X, Award, ArrowRight, Check } from 'lucide-react';
import { BonusSiteData } from '../data/bonusData';
import { PanoramaViewer } from './PanoramaViewer';
import { BonusPuzzle } from './BonusPuzzles';
import { playTap, playUnlock } from '../utils/audio';

type BonusStep = 'panorama' | 'puzzle';

interface BonusModalProps {
  site: BonusSiteData;
  hasBadge: boolean;
  muted: boolean;
  onClose: () => void;
  onEarnBadge: () => void;
  onLaunchRpgQuest?: () => void;
  rpgQuestLabel?: string;
}

export function BonusModal({
  site,
  hasBadge,
  muted,
  onClose,
  onEarnBadge,
  onLaunchRpgQuest,
  rpgQuestLabel,
}: BonusModalProps) {
  const [step, setStep] = useState<BonusStep>('panorama');
  const [puzzleDone, setPuzzleDone] = useState(false);

  useEffect(() => {
    setStep('panorama');
    setPuzzleDone(false);
  }, [site.id]);

  const isPanorama = step === 'panorama';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-[#0e2228]/78 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bonus-modal-title"
    >
      <div
        className={`relative w-full ${
          isPanorama ? 'max-w-[880px] h-[min(88vh,620px)]' : 'max-w-[640px]'
        } max-h-[90vh] flex flex-col rounded-2xl bg-[#f7eed8] border-4 border-[#b57c24] shadow-[0_20px_50px_rgba(12,26,31,0.55)] overflow-hidden animate-pop-in transition-[max-width] duration-200`}
      >
        {/* Header */}
        <header className="flex items-center justify-between gap-3 px-4 py-2.5 bg-[#efe0be] border-b-2 border-[#d1b072] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-full bg-[#b57c24] border-2 border-[#fff3cb] text-white flex items-center justify-center shrink-0 shadow">
              <Award className="w-5 h-5" strokeWidth={2.5} />
            </span>
            <div className="min-w-0">
              <h2
                id="bonus-modal-title"
                className="font-display text-lg sm:text-2xl font-bold text-[#2c2015] leading-tight truncate"
              >
                {site.title}
              </h2>
              <p className="text-xs font-semibold text-[#6e4c19] truncate">
                {site.eraLabel}
                {hasBadge ? ' · Badge Earned' : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              playTap(muted);
              onClose();
            }}
            aria-label="Close bonus location"
            className="btn-chunky w-10 h-10 shrink-0 rounded-xl bg-[#fff8e8] border-2 border-[#c2ab7f] shadow-[0_2px_0_#b2996d] flex items-center justify-center text-[#2c2015] cursor-pointer"
          >
            <X className="w-5 h-5" strokeWidth={2.6} />
          </button>
        </header>

        {/* Compact Step Bar */}
        <div className="flex items-center justify-between gap-2 px-4 py-1.5 bg-[#f2e5c9] border-b border-[#d9c192] shrink-0">
          <div className="flex items-center gap-2 sm:gap-3 text-xs sm:text-sm font-bold text-[#4d3a27]">
            <button
              type="button"
              onClick={() => {
                playTap(muted);
                setStep('panorama');
              }}
              className={`cursor-pointer whitespace-nowrap ${
                step === 'panorama' ? 'text-[#875810] underline underline-offset-4' : 'text-[#6e5a41]'
              }`}
            >
              1. Look Around 360°
            </button>
            <span aria-hidden="true" className="text-[#a38b61]">·</span>
            <button
              type="button"
              onClick={() => {
                playTap(muted);
                setStep('puzzle');
              }}
              className={`flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                step === 'puzzle' ? 'text-[#875810] underline underline-offset-4' : 'text-[#6e5a41]'
              }`}
            >
              <span>2. Logic Puzzle</span>
              {(puzzleDone || hasBadge) && <Check className="w-4 h-4 text-[#2d6a3e]" strokeWidth={3} />}
            </button>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {onLaunchRpgQuest && (
              <button
                type="button"
                onClick={() => {
                  playTap(muted);
                  onLaunchRpgQuest();
                }}
                className="px-2.5 py-1 bg-[#070f24] hover:bg-[#10244a] border-2 border-[#f8cc28] text-[#f8cc28] text-[10px] sm:text-xs font-bold uppercase tracking-[0.04em] whitespace-nowrap cursor-pointer"
                style={{ fontFamily: '"Courier New", Consolas, monospace' }}
              >
                ▶ {rpgQuestLabel ?? 'RPG QUEST'}
              </button>
            )}
            <span className="text-xs font-bold text-[#875810] whitespace-nowrap">
              {site.badgeTitle}
            </span>
          </div>
        </div>

        {/* Body */}
        <div
          className={`flex-1 min-h-0 flex flex-col ${
            isPanorama
              ? 'overflow-hidden p-2 sm:p-3'
              : 'overflow-y-auto safe-scroll px-4 sm:px-5 py-3.5 gap-3 justify-between'
          }`}
        >
          {isPanorama ? (
            <PanoramaViewer
              scene={site.panorama}
              muted={muted}
              onStartChallenge={() => setStep('puzzle')}
            />
          ) : (
            <>
              <div className="space-y-1">
                <p className="text-sm sm:text-[15px] font-medium text-[#2c2015] leading-snug">
                  {site.cardIntro}
                </p>
                <p className="text-xs sm:text-[13px] font-bold text-[#875810]">
                  {site.puzzlePrompt}
                </p>
              </div>

              <div className="py-1">
                <BonusPuzzle
                  id={site.id}
                  muted={muted}
                  onComplete={() => setPuzzleDone(true)}
                />
              </div>

              <div className="min-h-[54px] flex items-center justify-center shrink-0">
                {puzzleDone ? (
                  <div className="flex flex-col sm:flex-row items-center justify-center gap-3 animate-pop-in w-full">
                    <span className="text-sm font-bold text-[#1e4d2c] text-center">
                      {site.puzzleSuccessMessage}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        playUnlock(muted);
                        onEarnBadge();
                      }}
                      className="btn-chunky flex items-center justify-center gap-2 min-h-[50px] px-6 py-2 rounded-xl bg-[#b57c24] border-2 border-[#6e460c] text-white text-base font-bold shadow-[0_4px_0_#593707] cursor-pointer whitespace-nowrap"
                    >
                      <Award className="w-5 h-5" />
                      <span>Collect Badge &amp; Return</span>
                      <ArrowRight className="w-5 h-5" strokeWidth={2.8} />
                    </button>
                  </div>
                ) : (
                  <p className="text-xs font-semibold text-[#7a6340]">
                    Solve the puzzle above to claim your {site.badgeTitle} badge!
                  </p>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
