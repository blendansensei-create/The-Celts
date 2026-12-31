import React, { useState, useEffect } from 'react';
import { X, ArrowRight, Check, CheckCircle2 } from 'lucide-react';
import { ModalStep, StopData } from '../types/game';
import { StopBadgeIcon, CelticStar } from './StopIllustrations';
import { StopMiniGame } from './MiniGames';
import { PanoramaViewer } from './PanoramaViewer';
import { PANORAMA_SCENES } from '../data/panoramaData';
import { playCorrect, playTap, playWrong } from '../utils/audio';

interface StopModalProps {
  stop: StopData;
  isAlreadyCompleted: boolean;
  muted: boolean;
  onClose: () => void;
  onFinishStop: () => void;
  onLaunchRpgQuest?: () => void;
  rpgQuestLabel?: string;
}

export function StopModal({
  stop,
  isAlreadyCompleted,
  muted,
  onClose,
  onFinishStop,
  onLaunchRpgQuest,
  rpgQuestLabel,
}: StopModalProps) {
  const [step, setStep] = useState<ModalStep>('explore');
  const [activityDone, setActivityDone] = useState(false);
  const [quizCorrect, setQuizCorrect] = useState(false);
  const [wrongIds, setWrongIds] = useState<string[]>([]);
  const [shakingId, setShakingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Reset modal state when stop changes
  useEffect(() => {
    setStep('explore');
    setActivityDone(false);
    setQuizCorrect(false);
    setWrongIds([]);
    setShakingId(null);
    setFeedback(null);
  }, [stop.id]);

  const handleOptionClick = (optionId: string, isCorrect: boolean, hint: string) => {
    if (quizCorrect) return;
    if (isCorrect) {
      playCorrect(muted);
      setQuizCorrect(true);
      setFeedback(stop.quizSuccessMessage);
      return;
    }
    playWrong(muted);
    setShakingId(null);
    requestAnimationFrame(() => {
      setShakingId(optionId);
      setTimeout(() => setShakingId((cur) => (cur === optionId ? null : cur)), 500);
    });
    if (!wrongIds.includes(optionId)) {
      setWrongIds((prev) => [...prev, optionId]);
    }
    setFeedback(hint);
  };

  const handleActivityComplete = () => {
    setActivityDone(true);
  };

  const isExploring = step === 'explore';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-[#0e2228]/78 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="stop-modal-title"
    >
      {/* Strict max-h-[90vh] zero-scroll-trap modal card */}
      <div
        className={`relative w-full ${
          isExploring ? 'max-w-[880px] h-[min(88vh,620px)]' : 'max-w-[600px]'
        } max-h-[90vh] flex flex-col rounded-2xl bg-[#f7eed8] border-4 border-[#8f6728] shadow-[0_20px_50px_rgba(12,26,31,0.55)] overflow-hidden animate-pop-in transition-[max-width] duration-200`}
      >
        {/* Compact Header */}
        <header className="flex items-center justify-between gap-3 px-4 py-2.5 bg-[#ead9b4] border-b-2 border-[#c9b081] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <StopBadgeIcon stopId={stop.id} className="w-10 h-10 sm:w-11 sm:h-11 shrink-0" />
            <div className="min-w-0">
              <h2
                id="stop-modal-title"
                className="font-display text-lg sm:text-2xl font-bold text-[#2c2015] leading-tight truncate"
              >
                {stop.title}
              </h2>
              <p className="text-xs font-semibold text-[#5e4729] truncate">
                {isExploring ? 'Interactive 360° Illustrated Scene' : stop.eraLabel}
                {isAlreadyCompleted ? ' · Star Earned' : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              playTap(muted);
              onClose();
            }}
            aria-label="Close stop"
            className="btn-chunky w-10 h-10 sm:w-11 sm:h-11 shrink-0 rounded-xl bg-[#fff8e8] border-2 border-[#c2ab7f] shadow-[0_2px_0_#b2996d] flex items-center justify-center text-[#2c2015] cursor-pointer"
          >
            <X className="w-5 h-5" strokeWidth={2.6} />
          </button>
        </header>

        {/* Step Indicator Row */}
        <div className="flex items-center justify-between gap-2 px-4 py-1.5 bg-[#f1e4c6] border-b border-[#d5c095] shrink-0">
          <div className="flex items-center gap-2 sm:gap-3 text-xs sm:text-sm font-bold text-[#4d3a27]">
            <button
              type="button"
              onClick={() => {
                playTap(muted);
                setStep('explore');
              }}
              className={`flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                step === 'explore' ? 'text-[#1e4d2c] underline underline-offset-4' : 'text-[#6e5a41]'
              }`}
            >
              <span>1. Look Around 360°</span>
            </button>
            <span aria-hidden="true" className="text-[#a38b61]">·</span>
            <button
              type="button"
              onClick={() => {
                playTap(muted);
                setStep('activity');
              }}
              className={`flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                step === 'activity' ? 'text-[#1e4d2c] underline underline-offset-4' : 'text-[#6e5a41]'
              }`}
            >
              <span>2. Challenge</span>
              {activityDone && <Check className="w-4 h-4 text-[#2d6a3e]" strokeWidth={3} />}
            </button>
            <span aria-hidden="true" className="text-[#a38b61]">·</span>
            <button
              type="button"
              onClick={() => {
                if (activityDone || isAlreadyCompleted) {
                  playTap(muted);
                  setStep('quiz');
                }
              }}
              disabled={!activityDone && !isAlreadyCompleted}
              className={`flex items-center gap-1 whitespace-nowrap ${
                step === 'quiz'
                  ? 'text-[#1e4d2c] underline underline-offset-4'
                  : activityDone || isAlreadyCompleted
                  ? 'text-[#6e5a41] cursor-pointer'
                  : 'text-[#a38f6e] cursor-not-allowed'
              }`}
            >
              <span>3. Quiz</span>
              {quizCorrect && <Check className="w-4 h-4 text-[#2d6a3e]" strokeWidth={3} />}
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
            <span className="text-xs font-bold text-[#6e542a] tabular-nums whitespace-nowrap">
              Stop {stop.id} of 5
            </span>
          </div>
        </div>

        {/* Body (fits neatly inside max-h-[90vh]; 3D stage has zero scrolling!) */}
        <div
          className={`flex-1 min-h-0 flex flex-col ${
            isExploring
              ? 'overflow-hidden p-2 sm:p-3'
              : 'overflow-y-auto safe-scroll px-4 sm:px-5 py-3.5 justify-between gap-3'
          }`}
        >
          {isExploring ? (
            <PanoramaViewer
              scene={PANORAMA_SCENES[stop.id]}
              muted={muted}
              onStartChallenge={() => setStep('activity')}
            />
          ) : step === 'activity' ? (
            <>
              {/* Story intro */}
              <div className="space-y-1.5">
                <p className="text-[15px] sm:text-base font-medium text-[#2c2015] leading-snug">
                  {stop.intro}
                </p>
                <p className="text-xs sm:text-[13px] font-semibold text-[#1f4f5e] leading-snug">
                  Did you know? {stop.funFact}
                </p>
              </div>

              {/* Hands-on Mini-Game */}
              <div className="pt-1">
                <p className="text-center text-xs font-bold text-[#694d22] mb-2">
                  {stop.activityPrompt}
                </p>
                <StopMiniGame
                  type={stop.miniGame}
                  muted={muted}
                  onComplete={handleActivityComplete}
                />
              </div>

              {/* Next Action when activity finishes */}
              <div className="flex justify-center pt-1 shrink-0 min-h-[54px] items-center">
                {activityDone ? (
                  <button
                    type="button"
                    onClick={() => {
                      playTap(muted);
                      setStep('quiz');
                    }}
                    className="btn-chunky animate-pop-in flex items-center justify-center gap-2 min-h-[52px] px-7 py-2.5 rounded-xl bg-[#2d6a3e] border-2 border-[#1b4627] text-white text-lg font-bold shadow-[0_4px_0_#163a20] cursor-pointer"
                  >
                    <span>Take the Quick Quiz</span>
                    <ArrowRight className="w-5 h-5" strokeWidth={2.8} />
                  </button>
                ) : isAlreadyCompleted ? (
                  <button
                    type="button"
                    onClick={() => {
                      playTap(muted);
                      setStep('quiz');
                    }}
                    className="btn-chunky flex items-center justify-center gap-2 min-h-[46px] px-5 py-2 rounded-xl bg-[#ead9b4] border-2 border-[#b2996d] text-[#2c2015] text-sm font-bold shadow-[0_3px_0_#9b8259] cursor-pointer"
                  >
                    <span>Skip to Quiz</span>
                    <ArrowRight className="w-4 h-4" strokeWidth={2.5} />
                  </button>
                ) : (
                  <p className="text-xs font-semibold text-[#7a6340]">
                    Finish the little puzzle above to unlock the quiz!
                  </p>
                )}
              </div>
            </>
          ) : (
            /* STEP 2: MULTIPLE-CHOICE QUIZ WITH EXACT DYNAMIC BUTTON-SWAPPING */
            <div className="flex flex-col items-center justify-center gap-4 py-2">
              <div className="text-center space-y-1.5 max-w-[46ch]">
                <p className="text-xs font-bold text-[#694d22]">Quick Quiz</p>
                <h3 className="font-display text-xl sm:text-2xl font-bold text-[#2c2015] leading-snug text-balance">
                  {stop.quizQuestion}
                </h3>
              </div>

              {/* Feedback banner */}
              {feedback && (
                <div
                  className={`w-full max-w-[460px] text-center px-4 py-2.5 rounded-xl border-2 text-sm sm:text-base font-bold animate-pop-in ${
                    quizCorrect
                      ? 'bg-[#d8ebd6] border-[#2d6a3e] text-[#1a4726]'
                      : 'bg-[#fde9d8] border-[#c26a2b] text-[#6d3510]'
                  }`}
                >
                  <span className="inline-flex items-center justify-center gap-2">
                    {quizCorrect && <CheckCircle2 className="w-5 h-5 text-[#2d6a3e] shrink-0" />}
                    <span>{feedback}</span>
                  </span>
                </div>
              )}

              {/*
                DYNAMIC BUTTON-SWAPPING SLOT:
                When the student clicks the correct answer, ALL option buttons immediately hide
                and are replaced in the EXACT SAME SPOT with a large, centered "Continue Journey" button!
              */}
              <div className="w-full max-w-[460px] min-h-[188px] flex flex-col justify-center">
                {quizCorrect ? (
                  <div className="flex flex-col items-center justify-center gap-3.5 animate-pop-in">
                    <div className="flex items-center gap-2 text-[#1e4d2c] font-bold text-base">
                      <CelticStar filled className="w-8 h-8 animate-star-pop" />
                      <span>You earned the {stop.badgeTitle} Star!</span>
                      <CelticStar filled className="w-8 h-8 animate-star-pop" />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        playTap(muted);
                        onFinishStop();
                      }}
                      className="btn-chunky flex items-center justify-center gap-2.5 min-h-[60px] w-full max-w-[320px] px-8 py-3 rounded-2xl bg-[#2d6a3e] border-2 border-[#184023] text-white text-xl font-bold shadow-[0_5px_0_#14351c] cursor-pointer"
                    >
                      <span>Continue Journey</span>
                      <ArrowRight className="w-6 h-6" strokeWidth={3} />
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    {stop.quizOptions.map((option) => {
                      const isWrongTried = wrongIds.includes(option.id);
                      const isShaking = shakingId === option.id;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          onClick={() =>
                            handleOptionClick(option.id, option.isCorrect, option.hint)
                          }
                          className={`btn-chunky w-full min-h-[54px] px-5 py-3 rounded-xl border-2 text-left text-base sm:text-lg font-bold flex items-center justify-between gap-3 cursor-pointer ${
                            isWrongTried
                              ? 'bg-[#f4e4dc] border-[#b85a4a] text-[#6d352a] opacity-80'
                              : 'bg-[#fff9ea] border-[#bfa475] text-[#2c2015] shadow-[0_4px_0_#a88e60] hover:bg-[#fff2ce]'
                          } ${isShaking ? 'animate-shake border-[#b83b2f] bg-[#f8d7d3]' : ''}`}
                        >
                          <span>{option.label}</span>
                          {isWrongTried && (
                            <span className="text-xs font-bold text-[#9c3b2c] whitespace-nowrap">
                              Try again
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
