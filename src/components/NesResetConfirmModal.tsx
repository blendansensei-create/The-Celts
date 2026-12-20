import React from 'react';

interface NesResetConfirmModalProps {
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * Crisp 8-bit NES confirmation box preventing pupils from accidentally wiping progress.
 * Solid black background, double 2px white border, sharp square corners, zero gradients.
 */
export function NesResetConfirmModal({ onConfirm, onCancel }: NesResetConfirmModalProps) {
  const nesFont = '"Courier New", Consolas, "Lucida Console", monospace';

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/78 p-4"
      style={{ fontFamily: nesFont }}
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="nes-reset-title"
    >
      <div
        className="w-full max-w-[440px] bg-[#000000] px-6 py-6 text-center text-[#fcfcfc]"
        style={{
          border: '3px solid #fcfcfc',
          outline: '2px solid #fcfcfc',
          outlineOffset: '-8px',
          boxShadow: '8px 8px 0 #000000',
        }}
      >
        <h2
          id="nes-reset-title"
          className="text-base sm:text-lg font-bold uppercase tracking-[0.08em] text-[#f8cc28]"
        >
          START A NEW JOURNEY?
        </h2>
        <p className="mt-3 text-xs sm:text-sm font-bold uppercase tracking-[0.05em] leading-relaxed text-[#fcfcfc]">
          ALL STARS &amp; BADGES WILL BE CLEARED.
        </p>

        <div className="mt-6 flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[48px] min-w-[106px] px-5 bg-[#007c2c] hover:bg-[#009c38] active:translate-y-0.5 border-2 border-[#fcfcfc] text-[#fcfcfc] text-sm font-bold uppercase tracking-[0.08em] cursor-pointer"
            style={{ boxShadow: '3px 3px 0 #1f1f1f' }}
          >
            NO
          </button>

          <button
            type="button"
            onClick={onConfirm}
            className="min-h-[48px] min-w-[106px] px-5 bg-[#9c1c14] hover:bg-[#bd261c] active:translate-y-0.5 border-2 border-[#fcfcfc] text-[#fcfcfc] text-sm font-bold uppercase tracking-[0.08em] cursor-pointer"
            style={{ boxShadow: '3px 3px 0 #1f1f1f' }}
          >
            YES
          </button>
        </div>
      </div>
    </div>
  );
}
