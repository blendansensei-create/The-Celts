import React, { useState } from 'react';
import { X, RotateCcw, CheckCircle2 } from 'lucide-react';
import { playTap } from '../utils/audio';

interface TeacherOfflineModalProps {
  completedCount: number;
  muted: boolean;
  onClose: () => void;
  onResetProgress: () => void;
}

export function TeacherOfflineModal({
  completedCount,
  muted,
  onClose,
  onResetProgress,
}: TeacherOfflineModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-[#0e2228]/70 backdrop-blur-[2px] animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="teacher-modal-title"
    >
      <div className="w-full max-w-[460px] max-h-[90vh] flex flex-col rounded-2xl bg-[#f7eed8] border-4 border-[#8f6728] shadow-[0_20px_48px_rgba(10,24,30,0.55)] overflow-hidden animate-pop-in">
        <header className="flex items-center justify-between gap-3 px-4 py-3 bg-[#ead9b4] border-b-2 border-[#c9b081] shrink-0">
          <h2 id="teacher-modal-title" className="font-display text-xl font-bold text-[#2c2015]">
            Classroom &amp; Offline Notes
          </h2>
          <button
            type="button"
            onClick={() => {
              playTap(muted);
              onClose();
            }}
            aria-label="Close"
            className="btn-chunky w-10 h-10 rounded-xl bg-[#fff8e8] border-2 border-[#c2ab7f] flex items-center justify-center text-[#2c2015] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </header>

        <div className="p-5 flex flex-col gap-4 overflow-y-auto safe-scroll text-sm text-[#382a1c]">
          <div className="space-y-2 leading-relaxed">
            <p className="font-semibold text-[#1e4d2c] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>100% Offline &amp; Zero External Links</span>
            </p>
            <p>
              All artwork, fonts, sound chimes, and activities run locally with no internet required.
              The production build bundles into one self-contained HTML file ready to open from a local
              folder on Windows Surface Pro tablets.
            </p>
          </div>

          <div className="border-t border-[#d6c297] pt-3 space-y-1.5">
            <p className="font-bold text-[#2c2015]">Progress on This Tablet</p>
            <p className="tabular-nums">
              {completedCount} of 12 Celtic Relics collected. Students can tap any of the 12 sites
              on the Ancient Éire map or in the side list to view the lookout and enter its quest.
            </p>
          </div>

          <div className="border-t border-[#d6c297] pt-3">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => {
                  playTap(muted);
                  setConfirmReset(true);
                }}
                className="btn-chunky w-full min-h-[48px] px-4 py-2 rounded-xl bg-[#fff8e8] border-2 border-[#b85a4a] text-[#8a2e22] font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Reset Journey for Next Student</span>
              </button>
            ) : (
              <div className="flex flex-col gap-2.5 bg-[#fde8e2] border-2 border-[#b85a4a] rounded-xl p-3">
                <p className="font-bold text-[#732319] text-center">
                  Start fresh at The Roundhouse with 0 Relics?
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      playTap(muted);
                      setConfirmReset(false);
                    }}
                    className="btn-chunky min-h-[46px] rounded-xl bg-[#fff8e8] border-2 border-[#c2ab7f] text-[#2c2015] font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playTap(muted);
                      onResetProgress();
                      setConfirmReset(false);
                      onClose();
                    }}
                    className="btn-chunky min-h-[46px] rounded-xl bg-[#b83b2f] border-2 border-[#7d241b] text-white font-bold cursor-pointer"
                  >
                    Reset Now
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
