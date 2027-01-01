export type DifficultyLevel = 'easy' | 'medium' | 'hard';

export interface DifficultyConfig {
  id: DifficultyLevel;
  label: string;
  title: string;
  fullLabel: string;
  shortBadge: string;
  summary: string;
  playerHearts: number;
  /** Multiplier for enemy patrol, projectile, rolling boulder, and Atlantic gale wind speeds */
  hazardSpeedMult: number;
  /** Countdown seconds on Location 8 (Hill of Uisneach) Bealtaine torch relay */
  uisneachTimerSecs: number;
  /** Allowed wrong guesses on Location 6 (Navan Fort) 12-card matching game */
  navanMaxMistakes: number;
  /** Max HP on action bosses: Giant's Causeway (Benandonner) and Rathcroghan 3D (Otherworld Guardian) */
  bossHp: number;
}

export const DIFFICULTY_ORDER: DifficultyLevel[] = ['easy', 'medium', 'hard'];

export const DIFFICULTY_CONFIGS: Record<DifficultyLevel, DifficultyConfig> = {
  easy: {
    id: 'easy',
    label: 'Easy',
    title: 'Explorer',
    fullLabel: 'Easy — Explorer',
    shortBadge: 'EASY',
    summary: '5 Hearts · Slower hazards · 35s Uisneach · 8 card tries · 4 Boss HP',
    playerHearts: 5,
    hazardSpeedMult: 0.7,
    uisneachTimerSecs: 35,
    navanMaxMistakes: 8,
    bossHp: 4,
  },
  medium: {
    id: 'medium',
    label: 'Medium',
    title: 'Warrior',
    fullLabel: 'Medium — Warrior',
    shortBadge: 'MEDIUM',
    summary: '3 Hearts · Standard speeds · 20s Uisneach · 5 card tries · 6 Boss HP',
    playerHearts: 3,
    hazardSpeedMult: 1.0,
    uisneachTimerSecs: 20,
    navanMaxMistakes: 5,
    bossHp: 6,
  },
  hard: {
    id: 'hard',
    label: 'Hard',
    title: 'Chieftain',
    fullLabel: 'Hard — Chieftain',
    shortBadge: 'HARD',
    summary: '2 Hearts · Faster hazards · 15s Uisneach · 3 card tries · 8 Boss HP',
    playerHearts: 2,
    hazardSpeedMult: 1.25,
    uisneachTimerSecs: 15,
    navanMaxMistakes: 3,
    bossHp: 8,
  },
};

export function isDifficultyLevel(val: unknown): val is DifficultyLevel {
  return val === 'easy' || val === 'medium' || val === 'hard';
}

export function getDifficultyConfig(level: DifficultyLevel): DifficultyConfig {
  return DIFFICULTY_CONFIGS[level] ?? DIFFICULTY_CONFIGS.medium;
}
