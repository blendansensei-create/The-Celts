export type SkinToneId = 'fair' | 'light' | 'medium' | 'tan' | 'deep';
export type HairColorId = 'red' | 'blonde' | 'brown' | 'black' | 'auburn';
export type HairStyleId = 'short' | 'medium' | 'braids' | 'long';
export type OutfitTypeId =
  | 'tunic_trousers'
  | 'celtic_dress'
  | 'druid_robes'
  | 'warrior_tunic';
export type CloakColorId =
  | 'forest_green'
  | 'royal_blue'
  | 'berry_purple'
  | 'rust_red';

export type TeacherName = 'Mr O’Reilly' | 'Miss Monagh' | '';

export const TEACHER_OPTIONS: Array<{ id: Exclude<TeacherName, ''>; label: string }> = [
  { id: 'Mr O’Reilly', label: 'Mr O’Reilly' },
  { id: 'Miss Monagh', label: 'Miss Monagh' },
];

export interface PlayerAvatar {
  /** Pupil first name kept only in temporary session memory (never saved to accounts/storage). */
  name: string;
  /** Selected St. Kieran's class teacher kept only in temporary session memory. */
  teacher: TeacherName;
  skinTone: SkinToneId;
  hairColor: HairColorId;
  hairStyle: HairStyleId;
  outfitType: OutfitTypeId;
  cloakColor: CloakColorId;
}

export interface SkinToneSpec {
  id: SkinToneId;
  label: string;
  base: string;
  shade: string;
  cheek: string;
}

export interface HairColorSpec {
  id: HairColorId;
  label: string;
  base: string;
  highlight: string;
  shadow: string;
}

export interface HairStyleSpec {
  id: HairStyleId;
  label: string;
}

export interface OutfitTypeSpec {
  id: OutfitTypeId;
  label: string;
  shortDesc: string;
  primary: string;
  shade: string;
  accent: string;
  trim: string;
  pants: string;
  pantsShade: string;
}

export interface CloakColorSpec {
  id: CloakColorId;
  label: string;
  base: string;
  highlight: string;
  shadow: string;
}

export const SKIN_TONES: SkinToneSpec[] = [
  { id: 'fair', label: 'Fair', base: '#fde0c2', shade: '#e8b992', cheek: '#f49595' },
  { id: 'light', label: 'Warm Peach', base: '#f3c194', shade: '#d49968', cheek: '#e8827a' },
  { id: 'medium', label: 'Golden Tan', base: '#d99a64', shade: '#b5733f', cheek: '#c9685d' },
  { id: 'tan', label: 'Warm Brown', base: '#ad6d3e', shade: '#844b24', cheek: '#9c4e42' },
  { id: 'deep', label: 'Deep Brown', base: '#734224', shade: '#4d2914', cheek: '#78382c' },
];

export const HAIR_COLORS: HairColorSpec[] = [
  { id: 'red', label: 'Red / Ginger', base: '#d94816', highlight: '#fa8334', shadow: '#8a230a' },
  { id: 'blonde', label: 'Blonde', base: '#e6b83e', highlight: '#fff099', shadow: '#9e7416' },
  { id: 'brown', label: 'Brown', base: '#6e4425', highlight: '#9e683d', shadow: '#422410' },
  { id: 'black', label: 'Black', base: '#252934', highlight: '#4b5266', shadow: '#111218' },
  { id: 'auburn', label: 'Auburn', base: '#912a18', highlight: '#c9502e', shadow: '#54140a' },
];

export const HAIR_STYLES: HairStyleSpec[] = [
  { id: 'short', label: 'Short' },
  { id: 'medium', label: 'Medium' },
  { id: 'braids', label: 'Braids' },
  { id: 'long', label: 'Long' },
];

export const OUTFIT_TYPES: OutfitTypeSpec[] = [
  {
    id: 'tunic_trousers',
    label: 'Tunic & Trousers',
    shortDesc: 'Classic Celtic braccae & belted woollen tunic',
    primary: '#f2e7cc',
    shade: '#d4c39a',
    accent: '#78421b',
    trim: '#f8cc28',
    pants: '#4d6146',
    pantsShade: '#34422f',
  },
  {
    id: 'celtic_dress',
    label: 'Long Celtic Dress',
    shortDesc: 'Woven woollen gown with bronze brooch',
    primary: '#ead8b7',
    shade: '#c7ae83',
    accent: '#a84232',
    trim: '#f8cc28',
    pants: '#ead8b7',
    pantsShade: '#c7ae83',
  },
  {
    id: 'druid_robes',
    label: 'Druid Robes',
    shortDesc: 'Flowing ceremonial robe with gold trim',
    primary: '#e8eee2',
    shade: '#bfc9b7',
    accent: '#d99e1a',
    trim: '#ffe875',
    pants: '#e8eee2',
    pantsShade: '#bfc9b7',
  },
  {
    id: 'warrior_tunic',
    label: 'Warrior Tunic',
    shortDesc: 'Studded leather vest over a rugged tunic',
    primary: '#7a4522',
    shade: '#542c12',
    accent: '#e8c45a',
    trim: '#b8c4cc',
    pants: '#4f5a63',
    pantsShade: '#343c42',
  },
];

export const CLOAK_COLORS: CloakColorSpec[] = [
  { id: 'forest_green', label: 'Forest Green', base: '#147a37', highlight: '#3ec454', shadow: '#0a4a20' },
  { id: 'royal_blue', label: 'Royal Blue', base: '#1f53ab', highlight: '#528eed', shadow: '#112f69' },
  { id: 'berry_purple', label: 'Berry Purple', base: '#73267d', highlight: '#ad50ba', shadow: '#45124d' },
  { id: 'rust_red', label: 'Rust Red', base: '#ad2e24', highlight: '#e05a4d', shadow: '#691610' },
];

export const DEFAULT_AVATAR: PlayerAvatar = {
  name: '',
  teacher: '',
  skinTone: 'fair',
  hairColor: 'red',
  hairStyle: 'braids',
  outfitType: 'tunic_trousers',
  cloakColor: 'forest_green',
};

export function getSkinToneSpec(id: SkinToneId): SkinToneSpec {
  return SKIN_TONES.find((s) => s.id === id) ?? SKIN_TONES[0];
}

export function getHairColorSpec(id: HairColorId): HairColorSpec {
  return HAIR_COLORS.find((h) => h.id === id) ?? HAIR_COLORS[0];
}

export function getOutfitTypeSpec(id: OutfitTypeId): OutfitTypeSpec {
  return OUTFIT_TYPES.find((o) => o.id === id) ?? OUTFIT_TYPES[0];
}

export function getCloakColorSpec(id: CloakColorId): CloakColorSpec {
  return CLOAK_COLORS.find((c) => c.id === id) ?? CLOAK_COLORS[0];
}

/** Returns trimmed session name or "Explorer" if blank. */
export function getAdventurerDisplayName(avatar: PlayerAvatar): string {
  const cleaned = avatar.name.trim();
  return cleaned.length > 0 ? cleaned : 'Explorer';
}

// Session-only active avatar reference so shared canvas renderers (2D RPG rooms,
// Scottish Shore, Celtic Dash) always draw the player's latest custom look.
let activeSessionAvatar: PlayerAvatar = { ...DEFAULT_AVATAR };

export function setActiveAvatar(avatar: PlayerAvatar): void {
  activeSessionAvatar = { ...avatar };
}

export function getActiveAvatar(): PlayerAvatar {
  return activeSessionAvatar;
}
