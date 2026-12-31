/**
 * Shared single source of truth for Location 12 (Rock of Cashel) Ogham Code-Breaker puzzle.
 * Secret 4-letter word carved onto the central Locked Relic Vault: "KING"
 * (honouring the Rock of Cashel, ancient royal stronghold of the Kings of Munster).
 */

export type OghamNotchSide = 'right' | 'left' | 'across' | 'slant';

export interface OghamGlyphDef {
  letter: string;
  side: OghamNotchSide;
  count: number;
  clueLabel: string;
}

export const CASHEL_SECRET_WORD = ['K', 'I', 'N', 'G'] as const;

export const OGHAM_CIPHER_GLYPHS: Record<string, OghamGlyphDef> = {
  // Key Stone I (West Courtyard): K (target), A, T (decoys)
  K: { letter: 'K', side: 'right', count: 2, clueLabel: '2 NOTCHES RIGHT' },
  A: { letter: 'A', side: 'across', count: 1, clueLabel: '1 NOTCH ACROSS' },
  T: { letter: 'T', side: 'right', count: 3, clueLabel: '3 NOTCHES RIGHT' },

  // Key Stone II (North Courtyard): I, N (targets), R (decoy)
  I: { letter: 'I', side: 'across', count: 4, clueLabel: '4 NOTCHES ACROSS' },
  N: { letter: 'N', side: 'left', count: 3, clueLabel: '3 NOTCHES LEFT' },
  R: { letter: 'R', side: 'left', count: 2, clueLabel: '2 NOTCHES LEFT' },

  // Key Stone III (East Courtyard): G (target), S, E (decoys)
  G: { letter: 'G', side: 'slant', count: 2, clueLabel: '2 SLANTED NOTCHES' },
  S: { letter: 'S', side: 'left', count: 4, clueLabel: '4 NOTCHES LEFT' },
  E: { letter: 'E', side: 'slant', count: 3, clueLabel: '3 SLANTED NOTCHES' },
};

/** Alphabetical dial options (the 9 letters inscribed across the 3 Carved Ogham Key Stones) */
export const CASHEL_DIAL_LETTERS = ['A', 'E', 'G', 'I', 'K', 'N', 'R', 'S', 'T'] as const;

export const CASHEL_KEY_STONES = [
  {
    id: 'rc_key_1',
    title: 'OGHAM KEY STONE I (WEST)',
    letters: ['K', 'A', 'T'] as const,
  },
  {
    id: 'rc_key_2',
    title: 'OGHAM KEY STONE II (NORTH)',
    letters: ['I', 'N', 'R'] as const,
  },
  {
    id: 'rc_key_3',
    title: 'OGHAM KEY STONE III (EAST)',
    letters: ['G', 'S', 'E'] as const,
  },
] as const;
