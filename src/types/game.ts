export type StopId = 1 | 2 | 3 | 4 | 5;

export interface MapPoint {
  x: number; // percentage of image width (0-100)
  y: number; // percentage of image height (0-100)
}

export interface QuizOption {
  id: string;
  label: string;
  isCorrect: boolean;
  hint: string;
}

export type MiniGameType =
  | 'roundhouse'
  | 'druids_gate'
  | 'hill_of_tara'
  | 'newgrange'
  | 'giants_causeway';

export interface StopData {
  id: StopId;
  title: string;
  shortTitle: string;
  badgeTitle: string;
  eraLabel: string;
  /** Center of the glowing clickable hotspot on the illustrated map */
  hotspot: MapPoint;
  /** Size (percentage of map width) for the glowing ring */
  ringWidthPct: number;
  ringHeightPct: number;
  /** Where the traveler sprite stands when stationed at this stop */
  standAt: MapPoint;
  /** Short 1-2 sentence kid-friendly introduction (Primary 4 reading level) */
  intro: string;
  /** Bite-sized fun fact shown inside the activity */
  funFact: string;
  /** Mini-game prompt text */
  activityPrompt: string;
  miniGame: MiniGameType;
  /** Quiz question & options */
  quizQuestion: string;
  quizSuccessMessage: string;
  quizOptions: QuizOption[];
  /** Waypoints along the painted dotted stone path leading FROM previous stop TO this stop */
  pathFromPrev: MapPoint[];
}

export interface SavedProgress {
  currentStopId: StopId;
  completedStops: StopId[];
  travelerStopId: StopId;
  soundMuted: boolean;
  earnedBadges?: string[];
  scotlandCompleted?: boolean;
  earnedRelics?: string[];
}

export type ModalStep = 'explore' | 'activity' | 'quiz';

export interface InfoOrbFact {
  id: string;
  title: string;
  fact: string;
}
