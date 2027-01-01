import React, { useEffect, useRef } from 'react';
import { Award, Map as MapIcon, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { RPG_LOCATIONS } from './rpg/rpgData';
import { RelicPixelIcon } from './rpg/RelicArtwork';
import { playRetroStageClear, playRetroStart, playRetroTorc } from '../utils/retroAudio';
import { NowPlayingLabel } from './NowPlayingLabel';
import { PlayerAvatar, getAdventurerDisplayName } from '../data/avatarConfig';
import { OverworldGirlSprite } from './OverworldGirlSprite';

interface GrandCongratsModalProps {
  avatar: PlayerAvatar;
  muted: boolean;
  onToggleMute: () => void;
  onSetSailScotland: () => void;
  onReturnToMap: () => void;
}

interface PixelConfetti {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  phase: number;
  spinSpeed: number;
}

const nesFont = '"Courier New", Consolas, "Lucida Console", monospace';

const CONFETTI_PALETTE = [
  '#f8cc28',
  '#ffe875',
  '#fff7c2',
  '#e0a216',
  '#7dff8e',
  '#7ae8ff',
];

export function GrandCongratsModal({
  avatar,
  muted,
  onToggleMute,
  onSetSailScotland,
  onReturnToMap,
}: GrandCongratsModalProps) {
  const confettiCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const displayName = getAdventurerDisplayName(avatar);

  // Play a celebratory retro victory fanfare once on mount
  useEffect(() => {
    if (muted) return;
    playRetroStageClear(false);
    const chimeTimer = window.setTimeout(() => {
      playRetroTorc(false);
    }, 520);
    return () => {
      window.clearTimeout(chimeTimer);
    };
  }, [muted]);

  // Crisp golden pixel confetti particle canvas (cleanly cancels requestAnimationFrame on unmount)
  useEffect(() => {
    const canvas = confettiCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId: number | null = null;
    let width = 0;
    let height = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = false;
    };
    resize();
    window.addEventListener('resize', resize);

    const particles: PixelConfetti[] = Array.from({ length: 84 }, (_, i) => ({
      x: Math.random() * Math.max(320, width),
      y: -Math.random() * Math.max(320, height),
      vx: (Math.random() - 0.5) * 44,
      vy: 56 + Math.random() * 88,
      size: i % 3 === 0 ? 8 : i % 2 === 0 ? 6 : 5,
      color: CONFETTI_PALETTE[i % CONFETTI_PALETTE.length],
      phase: Math.random() * Math.PI * 2,
      spinSpeed: 3.5 + Math.random() * 5,
    }));

    let lastTime = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      ctx.clearRect(0, 0, width, height);
      for (const p of particles) {
        p.phase += p.spinSpeed * dt;
        p.x += (p.vx + Math.sin(p.phase) * 26) * dt;
        p.y += p.vy * dt;

        if (p.y > height + 16) {
          p.y = -14;
          p.x = Math.random() * width;
        }
        if (p.x < -16) p.x = width + 12;
        if (p.x > width + 16) p.x = -12;

        const scaleY = 0.45 + 0.55 * Math.abs(Math.cos(p.phase));
        const drawW = p.size;
        const drawH = Math.max(2, Math.round(p.size * scaleY));
        const drawX = Math.round(p.x);
        const drawY = Math.round(p.y);

        // Crisp dark outline + bright golden pixel core
        ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
        ctx.fillRect(drawX - 1, drawY - 1, drawW + 2, drawH + 2);
        ctx.fillStyle = p.color;
        ctx.fillRect(drawX, drawY, drawW, drawH);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.removeEventListener('resize', resize);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-[#040916]/90 p-3 sm:p-5 overflow-hidden"
      style={{ fontFamily: nesFont }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="grand-congrats-title"
    >
      {/* Animated Golden Pixel Confetti Layer */}
      <canvas
        ref={confettiCanvasRef}
        className="pointer-events-none fixed inset-0 w-full h-full z-0"
        aria-hidden="true"
      />

      <div
        className="relative z-10 w-full max-w-[780px] max-h-[92vh] flex flex-col bg-[#081024] text-[#fcfcfc] overflow-hidden animate-pop-in"
        style={{
          border: '3px solid #f8cc28',
          outline: '2px solid #fcfcfc',
          outlineOffset: '-7px',
          boxShadow: '0 0 42px rgba(248, 204, 40, 0.45), 10px 10px 0 #000000',
        }}
      >
        {/* Golden Triumph Header */}
        <div className="relative px-4 sm:px-6 pt-5 pb-3.5 bg-gradient-to-b from-[#1a2b4f] to-[#0b152c] border-b-2 border-[#f8cc28] text-center shrink-0">
          <div className="absolute right-3 top-3 flex items-center gap-1.5">
            <NowPlayingLabel muted={muted} />
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute music and sound' : 'Mute music and sound'}
              title={muted ? 'Unmute music and sound' : 'Mute music and sound'}
              className="w-9 h-9 bg-[#14223d] hover:bg-[#233863] border-2 border-[#fcfcfc] flex items-center justify-center text-[#fcfcfc] cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4 text-[#ff8888]" /> : <Volume2 className="w-4 h-4 text-[#7dff8e]" />}
            </button>
          </div>
          <div className="mt-1 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 pr-0 sm:pr-10">
            {/* Custom Pixel-Art Adventurer Portrait Frame (screenshot-ready pupil proof!) */}
            <div
              className="w-20 h-20 sm:w-24 sm:h-24 bg-[#071124] border-3 border-[#f8cc28] flex items-center justify-center shrink-0"
              style={{ boxShadow: '0 0 18px rgba(248, 204, 40, 0.45), 3px 3px 0 #000000' }}
            >
              <OverworldGirlSprite avatar={avatar} className="w-16 h-16 sm:w-20 sm:h-20" />
            </div>

            <div className="text-center sm:text-left min-w-0">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#000000]/80 border-2 border-[#f8cc28] text-[#7dff8e] text-[10px] sm:text-xs font-bold uppercase tracking-[0.1em]">
                <Award className="w-4 h-4 text-[#f8cc28]" />
                <span>12 / 12 ANCIENT RELICS COLLECTED!</span>
                <Sparkles className="w-4 h-4 text-[#f8cc28]" />
              </div>

              <h2
                id="grand-congrats-title"
                className="mt-2 text-lg sm:text-2xl font-bold uppercase tracking-[0.05em] text-[#ffe875] leading-snug"
                style={{ textShadow: '2px 2px 0 #000000' }}
              >
                CONGRATULATIONS, {displayName.toUpperCase()} — MASTER OF ANCIENT ÉIRE!
              </h2>

              <p className="mt-1 text-[11px] sm:text-xs font-bold uppercase tracking-[0.04em] text-[#c4e0ff]">
                YOU HAVE EXPLORED EVERY SACRED SITE AND UNITED ALL TWELVE CELTIC RELICS!
              </p>
            </div>
          </div>
        </div>

        {/* Showcase Grid of All 12 Collected Celtic Relics */}
        <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 py-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 sm:gap-2.5">
            {RPG_LOCATIONS.map((loc) => (
              <div
                key={loc.id}
                className="flex flex-col items-center text-center px-2 py-2.5 bg-[#0e1a36] border-2 border-[#6e5a28] hover:border-[#f8cc28] transition-colors"
                style={{ boxShadow: '3px 3px 0 #000000' }}
              >
                <div
                  className="w-12 h-12 bg-[#040812] border-2 flex items-center justify-center shrink-0"
                  style={{
                    borderColor: loc.relicAccent,
                    boxShadow: `0 0 12px ${loc.relicAccent}55`,
                  }}
                >
                  <RelicPixelIcon locationId={loc.id} className="w-10 h-10" />
                </div>
                <p
                  className="mt-1.5 text-[10px] sm:text-[11px] font-bold uppercase leading-tight"
                  style={{ color: loc.relicAccent }}
                >
                  {loc.relicName}
                </p>
                <p className="mt-0.5 text-[9px] font-bold uppercase text-[#9db6d6] truncate max-w-full">
                  {loc.shortTitle}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Two Clear Action Buttons */}
        <div className="px-4 sm:px-6 py-4 bg-[#050b18] border-t-2 border-[#3a4f78] flex flex-col sm:flex-row items-center justify-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              playRetroStart(muted);
              onSetSailScotland();
            }}
            className="min-h-[50px] w-full sm:w-auto px-5 py-2.5 bg-[#007c2c] hover:bg-[#009c38] border-2 border-[#f8cc28] text-[#ffffff] text-xs sm:text-sm font-bold uppercase tracking-[0.05em] cursor-pointer shadow-[0_4px_0_#003b14]"
          >
            ⛵ Set Sail for Scotland (Bonus Finale)
          </button>

          <button
            type="button"
            onClick={() => {
              playRetroStart(muted);
              onReturnToMap();
            }}
            className="min-h-[50px] w-full sm:w-auto px-5 py-2.5 bg-[#1b2944] hover:bg-[#273c63] border-2 border-[#fcfcfc] text-[#fcfcfc] text-xs sm:text-sm font-bold uppercase tracking-[0.05em] flex items-center justify-center gap-2 cursor-pointer shadow-[0_4px_0_#0a1120]"
          >
            <MapIcon className="w-4 h-4 shrink-0" />
            <span>Return to Map</span>
          </button>
        </div>
      </div>
    </div>
  );
}
