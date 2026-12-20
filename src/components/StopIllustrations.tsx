import React from 'react';
import { StopId } from '../types/game';

/** Adorable Celtic Explorer character sprite for the Super Mario Bros. 3 style overworld map */
export function CelticExplorerSprite({ className = 'w-11 h-11' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 72" className={className} aria-hidden="true">
      {/* Ground oval shadow is rendered separately for hop feel */}
      {/* Wooden walking staff */}
      <line x1="50" y1="18" x2="54" y2="66" stroke="#6c4420" strokeWidth="4" strokeLinecap="round" />
      <circle cx="50" cy="17" r="4.2" fill="#f4c64f" stroke="#6c4420" strokeWidth="1.5" />
      {/* Boots */}
      <ellipse cx="26" cy="64" rx="6" ry="4" fill="#4f2f17" stroke="#231409" strokeWidth="1.5" />
      <ellipse cx="38" cy="64" rx="6" ry="4" fill="#4f2f17" stroke="#231409" strokeWidth="1.5" />
      {/* Emerald Celtic cloak */}
      <path
        d="M17 40 C16 54, 15 61, 32 61 C49 61, 48 54, 47 40 C44 33, 20 33, 17 40 Z"
        fill="#247142"
        stroke="#153f25"
        strokeWidth="2.2"
      />
      {/* Tunic front */}
      <path d="M26 37 L38 37 L40 59 L24 59 Z" fill="#efe0ba" stroke="#6b502e" strokeWidth="1.5" />
      {/* Gold belt */}
      <rect x="23" y="48" width="18" height="4.5" rx="2" fill="#7c4e21" />
      <rect x="29.5" y="47.2" width="5" height="6" rx="1" fill="#f4c64f" stroke="#6c4420" strokeWidth="1" />
      {/* Gold cloak brooch */}
      <circle cx="32" cy="36.5" r="4" fill="#f4c64f" stroke="#7d4f10" strokeWidth="1.4" />
      <circle cx="32" cy="36.5" r="1.4" fill="#fff5cc" />
      {/* Hands */}
      <circle cx="17" cy="46" r="4" fill="#f7cfa8" stroke="#825537" strokeWidth="1.4" />
      <circle cx="50" cy="45" r="4" fill="#f7cfa8" stroke="#825537" strokeWidth="1.4" />
      {/* Head */}
      <circle cx="32" cy="24" r="12.5" fill="#f8d4b0" stroke="#7c4f31" strokeWidth="2" />
      {/* Warm ginger hair & braided side */}
      <path
        d="M19.5 23 C19.5 11, 44.5 11, 44.5 23 C42 18, 36 16, 32 18 C28 16, 22 18, 19.5 23 Z"
        fill="#c35c24"
        stroke="#6d2d0f"
        strokeWidth="1.5"
      />
      <path d="M19.5 23 C16.5 27, 17 34, 19.5 36" stroke="#c35c24" strokeWidth="4" strokeLinecap="round" fill="none" />
      {/* Explorer emerald beret cap */}
      <path
        d="M17 17 C20 7, 45 7, 47 17 C42 13.5, 22 13.5, 17 17 Z"
        fill="#1e6338"
        stroke="#10361e"
        strokeWidth="1.8"
      />
      <circle cx="32" cy="8.5" r="2.2" fill="#f4c64f" stroke="#7d4f10" strokeWidth="1" />
      {/* Happy eyes & smile */}
      <circle cx="27.5" cy="24.5" r="2" fill="#2b1e14" />
      <circle cx="36.5" cy="24.5" r="2" fill="#2b1e14" />
      <circle cx="28.1" cy="23.8" r="0.65" fill="#ffffff" />
      <circle cx="37.1" cy="23.8" r="0.65" fill="#ffffff" />
      <ellipse cx="23.8" cy="27.5" rx="2" ry="1.1" fill="#e89a87" opacity="0.65" />
      <ellipse cx="40.2" cy="27.5" rx="2" ry="1.1" fill="#e89a87" opacity="0.65" />
      <path d="M28.5 29.2 Q32 32.5 35.5 29.2" stroke="#7c4128" strokeWidth="1.8" strokeLinecap="round" fill="none" />
    </svg>
  );
}

/** Small golden chevron arrow for Mario-3 active stop marker */
export function ActivePointerArrow({ className = 'w-6 h-6' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 24" className={className} aria-hidden="true">
      <path
        d="M4 4 L24 4 L14 21 Z"
        fill="#f4c64f"
        stroke="#5c390b"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M9 7 L19 7 L14 15 Z" fill="#fff2b8" />
    </svg>
  );
}

/** Handcrafted storybook SVG vignette badge for each of the 5 stops */
export function StopBadgeIcon({ stopId, className = 'w-10 h-10' }: { stopId: StopId; className?: string }) {
  switch (stopId) {
    case 1:
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="29" fill="#efe2c4" stroke="#8a642c" strokeWidth="3" />
          <path d="M35 12 Q39 9 37 6" stroke="#7e888a" strokeWidth="2.5" strokeLinecap="round" fill="none" />
          <rect x="16" y="34" width="32" height="17" rx="2" fill="#d9be90" stroke="#5d4222" strokeWidth="2.2" />
          <path d="M9 36 L32 15 L55 36 Z" fill="#b98b3f" stroke="#5d4222" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M18 35 L32 22 L46 35" stroke="#8f6828" strokeWidth="1.8" fill="none" />
          <rect x="27" y="40" width="10" height="11" rx="2" fill="#6b4420" stroke="#3f2711" strokeWidth="1.8" />
        </svg>
      );
    case 2:
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="29" fill="#dce7d4" stroke="#2d6a3e" strokeWidth="3" />
          <rect x="16" y="24" width="9" height="27" rx="2" fill="#8b918d" stroke="#3a423e" strokeWidth="2" />
          <rect x="39" y="24" width="9" height="27" rx="2" fill="#8b918d" stroke="#3a423e" strokeWidth="2" />
          <rect x="12" y="16" width="40" height="10" rx="2" fill="#9ea6a1" stroke="#3a423e" strokeWidth="2" />
          <path d="M20.5 32 L20.5 45 M18 35 L23 35 M18 40 L23 40" stroke="#f4c64f" strokeWidth="2" strokeLinecap="round" />
          <path d="M43.5 32 L43.5 45 M41 36 L46 36 M41 42 L46 42" stroke="#f4c64f" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 3:
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="29" fill="#e5ecd4" stroke="#8a642c" strokeWidth="3" />
          <path d="M8 46 Q32 22 56 46 Z" fill="#5e9a46" stroke="#2d5a20" strokeWidth="2.2" />
          <path d="M16 47 C16 32, 48 32, 48 47" stroke="#f4c64f" strokeWidth="5.5" fill="none" strokeLinecap="round" />
          <circle cx="19" cy="46" r="4" fill="#c98f22" stroke="#6c450d" strokeWidth="1.5" />
          <circle cx="45" cy="46" r="4" fill="#c98f22" stroke="#6c450d" strokeWidth="1.5" />
          <path d="M32 14 L35 20 L42 20 L36.5 24 L38.5 30 L32 26 L25.5 30 L27.5 24 L22 20 L29 20 Z" fill="#f4c64f" stroke="#7d4f10" strokeWidth="1.6" />
        </svg>
      );
    case 4:
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="29" fill="#dceaf0" stroke="#1f4f5e" strokeWidth="3" />
          <circle cx="32" cy="18" r="7" fill="#f4c64f" stroke="#b07512" strokeWidth="1.8" />
          <path d="M32 25 L26 42 L38 42 Z" fill="#fde386" opacity="0.85" />
          <path d="M9 47 Q32 24 55 47 Z" fill="#538f47" stroke="#285020" strokeWidth="2.2" />
          <rect x="26" y="38" width="12" height="9" fill="#2c241c" />
          <rect x="22" y="42" width="20" height="5" fill="#d9d5c9" stroke="#5c564a" strokeWidth="1.5" />
        </svg>
      );
    case 5:
      return (
        <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="29" fill="#d8e7eb" stroke="#1f4f5e" strokeWidth="3" />
          <path d="M6 48 Q20 42 32 48 Q44 54 58 46 L58 55 L6 55 Z" fill="#3a8aa3" />
          <rect x="13" y="35" width="9" height="16" fill="#6b635a" stroke="#302b26" strokeWidth="1.8" />
          <rect x="22" y="27" width="10" height="24" fill="#7d746a" stroke="#302b26" strokeWidth="1.8" />
          <rect x="32" y="20" width="10" height="31" fill="#5a524a" stroke="#302b26" strokeWidth="1.8" />
          <rect x="42" y="31" width="9" height="20" fill="#726a60" stroke="#302b26" strokeWidth="1.8" />
          <polygon points="13,35 17.5,32 22,35" fill="#9c9286" stroke="#302b26" strokeWidth="1.4" />
          <polygon points="22,27 27,24 32,27" fill="#b0a699" stroke="#302b26" strokeWidth="1.4" />
          <polygon points="32,20 37,16.5 42,20" fill="#8f867b" stroke="#302b26" strokeWidth="1.4" />
        </svg>
      );
  }
}

/** Decorative golden Celtic star stamp for completed stops & victory modal */
export function CelticStar({ filled = true, className = 'w-6 h-6' }: { filled?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path
        d="M16 2.5 L20.1 10.9 L29.4 12.2 L22.7 18.8 L24.3 28 L16 23.6 L7.7 28 L9.3 18.8 L2.6 12.2 L11.9 10.9 Z"
        fill={filled ? '#f4c64f' : '#d6c6a5'}
        stroke={filled ? '#7e5010' : '#9c8a66'}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {filled && (
        <path
          d="M16 6.5 L18.7 12 L24.8 12.9 L20.4 17.2 L21.4 23.2 L16 20.4"
          fill="#fff0a6"
          opacity="0.55"
        />
      )}
    </svg>
  );
}
