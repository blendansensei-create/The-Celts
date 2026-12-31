import React, { useEffect, useState } from 'react';
import {
  getCurrentMusicLabel,
  MUSIC_TRACK_LABELS,
  subscribeMusicTrack,
} from '../utils/chiptuneEngine';

interface NowPlayingLabelProps {
  muted: boolean;
  className?: string;
}

export const NowPlayingLabel: React.FC<NowPlayingLabelProps> = ({ muted, className = '' }) => {
  const [label, setLabel] = useState<string>(() => getCurrentMusicLabel());

  useEffect(() => {
    setLabel(getCurrentMusicLabel());
    return subscribeMusicTrack((track) => {
      setLabel(track ? MUSIC_TRACK_LABELS[track] : 'Celtic Folk Jig');
    });
  }, []);

  return (
    <span
      className={`hidden sm:inline-block text-[10px] font-bold tracking-[0.03em] truncate max-w-[160px] select-none ${
        muted ? 'text-[#ff9c9c]/85' : 'text-[#ffe699]/90'
      } ${className}`}
      title={`Now Playing: ${label}${muted ? ' (Muted)' : ''}`}
    >
      ♪ {muted ? 'Muted' : label}
    </span>
  );
};
