import React from 'react';
import {
  isSpeechSupported,
  speakText,
  stopSpeech,
  useSpeechStatus,
} from '../utils/speechAccessibility';

interface AutoReadToggleButtonProps {
  autoRead: boolean;
  onToggle: () => void;
  /** 'retro' matches dark NES modal HUDs; 'parchment' matches the Overworld sidebar */
  variant?: 'retro' | 'parchment';
  compact?: boolean;
}

/**
 * Classroom Accessibility Auto-Read toggle button (placed on Title Screen & Top HUD next to Mute).
 */
export function AutoReadToggleButton({
  autoRead,
  onToggle,
  variant = 'retro',
  compact = false,
}: AutoReadToggleButtonProps) {
  const supported = isSpeechSupported();

  const handleClick = () => {
    if (autoRead) {
      stopSpeech();
    }
    onToggle();
  };

  if (variant === 'parchment') {
    return (
      <button
        type="button"
        onClick={handleClick}
        disabled={!supported}
        aria-pressed={autoRead}
        title={
          supported
            ? 'Automatically read historical briefings, NPC dialogue, and quiz questions aloud'
            : 'Read Aloud is not supported in this browser'
        }
        className={`btn-chunky flex items-center justify-center gap-1.5 min-h-[36px] ${
          compact ? 'px-2 text-[10px]' : 'px-2.5 text-xs'
        } rounded-xl border-2 font-bold cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${
          autoRead
            ? 'bg-[#215931] border-[#13381d] text-[#fff8dc]'
            : 'bg-[#fff8e8] border-[#c2ab7f] text-[#2c2015] hover:bg-[#fff1cf]'
        }`}
      >
        <span aria-hidden="true">🔊</span>
        <span className="whitespace-nowrap">Auto-Read: {autoRead ? 'ON' : 'OFF'}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={!supported}
      aria-pressed={autoRead}
      aria-label={`Auto-Read Aloud is ${autoRead ? 'ON' : 'OFF'}`}
      title={
        supported
          ? 'Auto-Read: automatically reads briefings, NPC lines, and quiz questions aloud'
          : 'Read Aloud is not supported in this browser'
      }
      className={`h-8 px-2 border-2 flex items-center gap-1 text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.04em] cursor-pointer transition-colors shrink-0 disabled:opacity-50 disabled:cursor-not-allowed ${
        autoRead
          ? 'bg-[#0b5e2a] hover:bg-[#0e7a37] border-[#7dff8e] text-[#ffffff]'
          : 'bg-[#182238] hover:bg-[#243454] border-[#fcfcfc] text-[#dbe8ff]'
      }`}
    >
      <span aria-hidden="true">🔊</span>
      <span className={compact ? 'hidden sm:inline' : ''}>
        AUTO-READ: {autoRead ? 'ON' : 'OFF'}
      </span>
      {compact && <span className="sm:hidden">{autoRead ? 'ON' : 'OFF'}</span>}
    </button>
  );
}

interface ReadAloudButtonProps {
  text: string;
  /** Optional parchment theme for Scenic Lookout; defaults to retro dark NES dialogue button */
  variant?: 'retro' | 'parchment';
  size?: 'sm' | 'md';
}

/**
 * Explicit "🔊 Read Aloud" / "⏹ Stop" button placed inside every dialogue box,
 * Stone Tablet, Mandatory Entry Briefing, 1-Question Entry Check, and Boss Question.
 */
export function ReadAloudButton({
  text,
  variant = 'retro',
  size = 'sm',
}: ReadAloudButtonProps) {
  const speaking = useSpeechStatus();
  const supported = isSpeechSupported();

  if (!supported) return null;

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    if (speaking) {
      stopSpeech();
    } else {
      speakText(text);
    }
  };

  if (variant === 'parchment') {
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-label={speaking ? 'Stop reading aloud' : 'Read text aloud'}
        className={`btn-chunky inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border-2 text-xs font-bold cursor-pointer transition-colors shrink-0 ${
          speaking
            ? 'bg-[#9c2b22] border-[#59140e] text-white'
            : 'bg-[#fff8e8] hover:bg-[#fff0c4] border-[#967032] text-[#2c2015]'
        }`}
      >
        <span aria-hidden="true">{speaking ? '⏹' : '🔊'}</span>
        <span>{speaking ? 'Stop' : 'Read Aloud'}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={speaking ? 'Stop reading aloud' : 'Read text aloud'}
      className={`inline-flex items-center gap-1.5 border-2 font-bold uppercase tracking-[0.04em] cursor-pointer transition-colors shrink-0 ${
        size === 'md' ? 'px-3 py-1.5 text-[11px] sm:text-xs' : 'px-2.5 py-1 text-[10px] sm:text-[11px]'
      } ${
        speaking
          ? 'bg-[#7d1d18] hover:bg-[#9c251f] border-[#ff9999] text-[#ffffff]'
          : 'bg-[#122a4d] hover:bg-[#1c3f73] border-[#7cf0ff] text-[#e6f9ff]'
      }`}
    >
      <span aria-hidden="true">{speaking ? '⏹' : '🔊'}</span>
      <span>{speaking ? 'Stop' : 'Read Aloud'}</span>
    </button>
  );
}
