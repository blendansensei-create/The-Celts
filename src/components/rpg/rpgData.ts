export type RpgLocationId =
  | 'roundhouse'
  | 'druids_gate'
  | 'hill_of_tara'
  | 'newgrange'
  | 'causeway'
  | 'navan'
  | 'dun'
  | 'uisneach'
  | 'rathcroghan'
  | 'grianan'
  | 'croagh'
  | 'cashel';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface RpgDialogue {
  speaker: string;
  kind: 'tablet' | 'npc';
  lines: string[];
}

export type RpgNpcKind =
  | 'tablet'
  | 'bard'
  | 'watchman'
  | 'elder'
  | 'druid'
  | 'herald'
  | 'firekeeper'
  | 'chieftain'
  | 'hermit'
  | 'munster_bard';

export interface RpgInteractable {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: RpgNpcKind;
  label: string;
  dialogue: RpgDialogue;
}

export interface RpgQuizQuestion {
  question: string;
  options: [string, string, string];
  correctIndex: 0 | 1 | 2;
}

export interface RpgLocationMeta {
  id: RpgLocationId;
  locationNumber: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
  title: string;
  shortTitle: string;
  compactLabel: string;
  subtitle: string;
  objectiveHint: string;
  relicId: string;
  relicName: string;
  relicLore: string;
  relicAccent: string;
  hasBoss: boolean;
  bossName?: string;
  bossMaxHp?: number;
}

export const RPG_W = 480;
export const RPG_H = 270;

export const RPG_LOCATIONS: RpgLocationMeta[] = [
  {
    id: 'roundhouse',
    locationNumber: 1,
    title: '1. THE ROUNDHOUSE',
    shortTitle: 'Roundhouse',
    compactLabel: 'Farm',
    subtitle: 'IRON AGE HOMESTEAD & HEARTH FIRE',
    objectiveHint: 'GATHER 3 PEAT LOGS AROUND THE ROUNDHOUSE & PRESS A AT THE CENTRAL HEARTH!',
    relicId: 'hearth_cauldron',
    relicName: 'Hearth Cauldron',
    relicLore:
      'A sturdy bronze cooking cauldron hung over the central hearth fire of a thatched Celtic roundhouse to feed the whole family!',
    relicAccent: '#e88b3a',
    hasBoss: false,
  },
  {
    id: 'druids_gate',
    locationNumber: 2,
    title: "2. THE DRUID'S GATE",
    shortTitle: "Druid's Gate",
    compactLabel: 'Gate',
    subtitle: 'SACRED OAK GROVE & OGHAM STONES',
    objectiveHint: 'TALK TO THE DRUID & PRESS A AT ALL 3 OGHAM TREE STONES TO AWAKEN THE GROVE!',
    relicId: 'ogham_oak_staff',
    relicName: 'Ogham Oak Staff',
    relicLore:
      'Carved from sacred Irish oak with ancient Ogham tree-alphabet notches read from the bottom of the stone to the top!',
    relicAccent: '#5fd46e',
    hasBoss: false,
  },
  {
    id: 'hill_of_tara',
    locationNumber: 3,
    title: '3. THE HILL OF TARA',
    shortTitle: 'Hill of Tara',
    compactLabel: 'Tara',
    subtitle: 'SEAT OF THE HIGH KINGS & LIA FÁIL',
    objectiveHint: 'COLLECT 3 ROYAL TREASURES IN THE RINGFORT & PRESS A AT THE LIA FÁIL STONE!',
    relicId: 'golden_torc_tara',
    relicName: 'Golden Torc of Tara',
    relicLore:
      'A gleaming twisted gold neck-ring worn by the High Kings of Ireland when gathering clans beside the Lia Fáil at Tara!',
    relicAccent: '#f8cc28',
    hasBoss: false,
  },
  {
    id: 'newgrange',
    locationNumber: 4,
    title: '4. NEWGRANGE',
    shortTitle: 'Newgrange',
    compactLabel: 'Tomb',
    subtitle: 'PASSAGE TOMB & SOLSTICE LIGHT PUZZLE',
    objectiveHint: 'READ THE TABLETS & PRESS A TO TURN 3 MIRRORS TOWARD THE ALTAR!',
    relicId: 'solstice_sunstone',
    relicName: 'Solstice Sunstone',
    relicLore:
      'A warm carved quartz charm glowing with the light of the Winter Solstice (21 December) from Newgrange’s inner chamber!',
    relicAccent: '#f8cc28',
    hasBoss: false,
  },
  {
    id: 'causeway',
    locationNumber: 5,
    title: "5. GIANT'S CAUSEWAY",
    shortTitle: "Giant's Causeway",
    compactLabel: 'Giant',
    subtitle: "BOSS: BENANDONNER'S BOULDER BARRAGE",
    objectiveHint: 'STEP NORTH TO BATTLE! DODGE GREY ROCKS & PRESS A TO BAT 3 GOLDEN BOULDERS!',
    relicId: 'basalt_hammer',
    relicName: 'Basalt Hammer',
    relicLore:
      'Shaped from a six-sided hexagonal basalt pillar of Antrim after sending giant Benandonner fleeing back across the sea!',
    relicAccent: '#78b4e8',
    hasBoss: true,
    bossName: 'BENANDONNER',
    bossMaxHp: 3,
  },
  {
    id: 'navan',
    locationNumber: 6,
    title: '6. NAVAN FORT',
    shortTitle: 'Navan Fort',
    compactLabel: 'Navan',
    subtitle: "EMAIN MACHA • BOSS: CULANN'S HOUND",
    objectiveHint: 'DODGE RED CHARGES INTO A STONE TO DIZZY THE HOUND, THEN PRESS A TO BAT THE SLIOTAR!',
    relicId: 'red_branch_shield',
    relicName: 'Red Branch Shield',
    relicLore:
      'Carried by Ulster’s bravest Red Branch Knights in honour of young Setanta, who earned the name Cú Chulainn with his hurley!',
    relicAccent: '#e85d44',
    hasBoss: true,
    bossName: "CULANN'S HOUND",
    bossMaxHp: 3,
  },
  {
    id: 'dun',
    locationNumber: 7,
    title: '7. DÚN AONGHASA',
    shortTitle: 'Dún Aonghasa',
    compactLabel: 'Dún',
    subtitle: 'CLIFFTOP RINGFORT MAZE & WARNING BEACONS',
    objectiveHint: 'DODGE WIND GUSTS IN THE STONE MAZE & STEP ON 3 PLATES TO LIGHT THE BEACONS!',
    relicId: 'aran_sea_cloak',
    relicName: 'Aran Sea Cloak',
    relicLore:
      'A weather-woven emerald wool cloak from the Aran Islands cliff fort, protecting coastal watchmen from wild Atlantic gales!',
    relicAccent: '#42c46c',
    hasBoss: false,
  },
  {
    id: 'uisneach',
    locationNumber: 8,
    title: '8. HILL OF UISNEACH',
    shortTitle: 'Uisneach',
    compactLabel: 'Fire',
    subtitle: 'CATSTONE & BEALTAINE FIRE PUZZLE',
    objectiveHint: 'TAKE FLAME FROM THE CATSTONE & LIGHT BRAZIERS: NORTH → EAST → SOUTH → WEST!',
    relicId: 'bealtaine_torch',
    relicName: 'Bealtaine Torch',
    relicLore:
      'Kindled beside the great Catstone (Aill na Míreann) at Ireland’s ancient centre to celebrate the May festival of Bealtaine!',
    relicAccent: '#ff8a2b',
    hasBoss: false,
  },
  {
    id: 'rathcroghan',
    locationNumber: 9,
    title: '9. RATHCROGHAN',
    shortTitle: 'Rathcroghan',
    compactLabel: 'Cave',
    subtitle: 'CAVE OF THE CATS • BOSS: OTHERWORLD GUARDIAN',
    objectiveHint: 'STEP ON 2 FLOOR RUNES TO DROP THE GUARDIAN’S SHIELD, THEN PRESS A TO STRIKE!',
    relicId: 'samhain_lantern',
    relicName: 'Samhain Lantern',
    relicLore:
      'A glowing carved ember-lantern from Oweynagat in Connacht, lighting the path through Queen Medb’s Samhain Otherworld gateway!',
    relicAccent: '#b478ff',
    hasBoss: true,
    bossName: 'OTHERWORLD GUARDIAN',
    bossMaxHp: 3,
  },
  {
    id: 'grianan',
    locationNumber: 10,
    title: '10. GRIANÁN OF AILEACH',
    shortTitle: 'Grianán',
    compactLabel: 'Fort',
    subtitle: 'CONCENTRIC STONE FORT & BOAR DODGE',
    objectiveHint: 'DODGE OR BONK (A) THE BOARS, FIND 3 OGHAM KEYSTONES & PLACE THEM ON THE ALTAR!',
    relicId: 'aileach_sun_brooch',
    relicName: 'Aileach Sun Brooch',
    relicLore:
      'A gleaming bronze-and-amber ring brooch from Donegal’s mighty terraced stone cashel overlooking Lough Swilly and Lough Foyle!',
    relicAccent: '#f4c64f',
    hasBoss: false,
  },
  {
    id: 'croagh',
    locationNumber: 11,
    title: '11. CROAGH PATRICK',
    shortTitle: 'Croagh Patrick',
    compactLabel: 'Peak',
    subtitle: 'LUGHNASADH MOUNTAIN ASCENT & HERMIT TRIAL',
    objectiveHint: 'DODGE ROLLING BOULDERS, READ BOTH TABLETS & ANSWER THE SUMMIT HERMIT’S 3 QUESTIONS!',
    relicId: 'lughnasadh_spear',
    relicName: 'Lughnasadh Spear',
    relicLore:
      'A golden harvest emblem of the Celtic god Lugh, honouring the ancient Lughnasadh pilgrimage up Cruachán Aigle!',
    relicAccent: '#ffe066',
    hasBoss: false,
  },
  {
    id: 'cashel',
    locationNumber: 12,
    title: '12. ROCK OF CASHEL',
    shortTitle: 'Rock of Cashel',
    compactLabel: 'Cashel',
    subtitle: 'FINAL BOSS TRIAL: CHAMPION OF MUNSTER',
    objectiveHint: 'STEP NORTH TO SPAR! DODGE DASHES & PRESS A TO BAT 4 GLOWING SPEARS BACK!',
    relicId: 'cashel_high_cross',
    relicName: 'Cashel High Cross',
    relicLore:
      'A finely carved stone High Cross from the seat of the Kings of Munster, uniting Ancient Celtic artistry with early Christian Ireland!',
    relicAccent: '#90e0ef',
    hasBoss: true,
    bossName: 'ROYAL CHAMPION',
    bossMaxHp: 4,
  },
];

export const TOTAL_RPG_RELICS = RPG_LOCATIONS.length; // 12

export function getRpgLocation(id: RpgLocationId): RpgLocationMeta {
  return RPG_LOCATIONS.find((loc) => loc.id === id) ?? RPG_LOCATIONS[0];
}

export const CROAGH_QUIZ_QUESTIONS: RpgQuizQuestion[] = [
  {
    question: 'WHICH ANCIENT CELTIC HARVEST FESTIVAL WAS CELEBRATED ON THIS MOUNTAIN?',
    options: ['LUGHNASADH', 'SAMHAIN', 'IMBOLC'],
    correctIndex: 0,
  },
  {
    question: 'WHICH CELTIC GOD OF SKILLS AND LIGHT WAS HONOURED AT LUGHNASADH?',
    options: ['MANANNÁN', 'LUGH', 'DAGDA'],
    correctIndex: 1,
  },
  {
    question: 'WHAT WAS THIS SACRED PEAK CALLED LONG BEFORE ST. PATRICK?',
    options: ['CRUACHÁN AIGLE', 'HILL OF TARA', 'EMAIN MACHA'],
    correctIndex: 0,
  },
];

export const LOCATION_INTERACTABLES: Record<RpgLocationId, RpgInteractable[]> = {
  roundhouse: [
    {
      id: 'rh_elder',
      x: 124,
      y: 190,
      w: 20,
      h: 24,
      kind: 'elder',
      label: 'TALK',
      dialogue: {
        speaker: 'ELDER NIAMH',
        kind: 'npc',
        lines: [
          'FÁILTE! WELCOME TO OUR IRON AGE ROUNDHOUSE. WE BUILD OUR WALLS WITH WATTLE-AND-DAUB AND A THICK STRAW ROOF.',
          'GATHER THE 3 BUNDLES OF PEAT FIREWOOD AROUND THE FLOOR, THEN PRESS A AT THE CENTRAL HEARTH TO LIGHT THE FIRE!',
        ],
      },
    },
    {
      id: 'rh_tablet',
      x: 336,
      y: 190,
      w: 18,
      h: 22,
      kind: 'tablet',
      label: 'READ',
      dialogue: {
        speaker: 'ROUNDHOUSE TABLET',
        kind: 'tablet',
        lines: [
          'CELTIC ROUNDHOUSES HAD NO CHIMNEY! SMOKE FROM THE CENTRAL HEARTH DRIFTED THROUGH THE THATCH AND KEPT BUGS AWAY.',
          'FAMILIES COOKED OATS AND STEW IN A HANGING BRONZE CAULDRON RIGHT ABOVE THE WARM PEAT EMBERS!',
        ],
      },
    },
  ],
  druids_gate: [
    {
      id: 'dg_druid',
      x: 128,
      y: 204,
      w: 20,
      h: 24,
      kind: 'druid',
      label: 'TALK',
      dialogue: {
        speaker: 'ARCHDRUID CATHBAD',
        kind: 'npc',
        lines: [
          'GREETINGS, YOUNG SCHOLAR! DRUIDS WERE THE TEACHERS, HEALERS, AND STORYTELLERS OF ANCIENT ÉIRE.',
          'WALK TO ALL 3 SACRED OGHAM STONES IN THIS OAK GROVE AND PRESS A TO AWAKEN THEIR TREE RUNES!',
        ],
      },
    },
    {
      id: 'dg_tablet',
      x: 334,
      y: 204,
      w: 18,
      h: 22,
      kind: 'tablet',
      label: 'READ',
      dialogue: {
        speaker: 'OGHAM TREE TABLET',
        kind: 'tablet',
        lines: [
          'OGHAM WAS IRELAND’S EARLIEST WRITTEN ALPHABET — MADE OF CARVED NOTCHES ALONG THE EDGE OF STANDING STONES.',
          'IT IS READ FROM THE BOTTOM UP! MANY LETTERS ARE NAMED AFTER SACRED IRISH TREES LIKE BIRCH, OAK, AND HAZEL.',
        ],
      },
    },
  ],
  hill_of_tara: [
    {
      id: 'ht_herald',
      x: 132,
      y: 208,
      w: 20,
      h: 24,
      kind: 'herald',
      label: 'TALK',
      dialogue: {
        speaker: 'ROYAL HERALD CORMAC',
        kind: 'npc',
        lines: [
          'YOU STAND UPON THE GREEN HILL OF TARA, WHERE THE HIGH KINGS OF IRELAND HELD GREAT FEASTS AND COUNCILS!',
          'FIND THE 3 ROYAL TREASURES AROUND THE RINGFORT AND BRING THEM TO THE LIA FÁIL (STONE OF DESTINY) AT THE TOP!',
        ],
      },
    },
    {
      id: 'ht_tablet',
      x: 332,
      y: 208,
      w: 18,
      h: 22,
      kind: 'tablet',
      label: 'READ',
      dialogue: {
        speaker: 'HIGH KING TABLET',
        kind: 'tablet',
        lines: [
          'LEGEND SAYS THE LIA FÁIL ROARED WITH JOY WHEN THE TRUE HIGH KING TOUCHED IT AT THE HILL OF TARA.',
          'CELTIC ROYALTY WORE TWISTED GOLD NECKLACES CALLED TORCS AND LISTENED TO HARP BARDS AT BANQUETS!',
        ],
      },
    },
  ],
  newgrange: [
    {
      id: 'ng_tab_1',
      x: 192,
      y: 214,
      w: 18,
      h: 22,
      kind: 'tablet',
      label: 'READ',
      dialogue: {
        speaker: 'MOSSY STONE TABLET I',
        kind: 'tablet',
        lines: [
          'OVER 5,000 YEARS AGO, ANCIENT BUILDERS ALIGNED NEWGRANGE WITH THE WINTER SOLSTICE ON 21 DECEMBER.',
          'EVEN IN DEEP MIDWINTER, THE RISING SUN SHINES STRAIGHT DOWN THIS DARK STONE CORRIDOR!',
        ],
      },
    },
    {
      id: 'ng_tab_2',
      x: 270,
      y: 214,
      w: 18,
      h: 22,
      kind: 'tablet',
      label: 'READ',
      dialogue: {
        speaker: 'MOSSY STONE TABLET II',
        kind: 'tablet',
        lines: [
          'A NARROW CARVED ROOF-BOX ABOVE THE DOORWAY CATCHES THE GOLDEN DAWN BEAM FOR 17 MINUTES.',
          'WALK TO EACH STONE MIRROR PEDESTAL AND PRESS A TO GUIDE THE SUNBEAM TO THE INNER ALTAR!',
        ],
      },
    },
  ],
  causeway: [
    {
      id: 'gc_tab_1',
      x: 112,
      y: 210,
      w: 18,
      h: 22,
      kind: 'tablet',
      label: 'READ',
      dialogue: {
        speaker: 'CAUSEWAY LEGEND TABLET',
        kind: 'tablet',
        lines: [
          'LEGEND TELLS OF IRISH GIANT FINN MACCOOL AND HIS RIVAL ACROSS THE SEA, THE SCOTTISH GIANT BENANDONNER.',
          'STEP NORTH ONTO THE HEXAGONAL BASALT COLUMNS! DODGE GREY ROCKS AND PRESS A TO BAT GOLDEN BOULDERS BACK!',
        ],
      },
    },
  ],
  navan: [
    {
      id: 'nv_bard',
      x: 152,
      y: 214,
      w: 20,
      h: 24,
      kind: 'bard',
      label: 'TALK',
      dialogue: {
        speaker: 'BARD FERGUS OF ULSTER',
        kind: 'npc',
        lines: [
          'WELCOME TO EMAIN MACHA, ROYAL FORT OF THE RED BRANCH KNIGHTS! HERE YOUNG SETANTA PLAYED HURLING.',
          'WHEN CULANN’S FIERCE HOUND CHARGED, SETANTA USED HIS HURLEY AND SLIOTAR — EARNING THE NAME CÚ CHULAINN!',
          'ENTER THE INNER RING! LET THE SHADOW HOUND BONK INTO A STANDING STONE, THEN PRESS A TO BAT THE SLIOTAR!',
        ],
      },
    },
  ],
  dun: [
    {
      id: 'dn_watchman',
      x: 52,
      y: 196,
      w: 20,
      h: 24,
      kind: 'watchman',
      label: 'TALK',
      dialogue: {
        speaker: 'CLIFF WATCHMAN BRAN',
        kind: 'npc',
        lines: [
          'HOLD ON TO YOUR CLOAK! STRONG ATLANTIC WIND GUSTS SWEEP ACROSS OUR CLIFFTOP FORT ON THE ARAN ISLANDS.',
          'WEAVE THROUGH THE JAGGED STONES AND STEP ON ALL 3 PRESSURE PLATES TO LIGHT OUR COASTAL WARNING BEACONS!',
        ],
      },
    },
    {
      id: 'dn_tablet',
      x: 102,
      y: 202,
      w: 18,
      h: 22,
      kind: 'tablet',
      label: 'READ',
      dialogue: {
        speaker: 'CHEVAUX-DE-FRISE TABLET',
        kind: 'tablet',
        lines: [
          'CELTIC BUILDERS PLANTED HUNDREDS OF JAGGED UPRIGHT LIMESTONE SPIKES CALLED CHEVAUX-DE-FRISE.',
          'TOGETHER WITH DÚN AONGHASA’S SHEER CLIFF WALLS, THEY SLOWED RAIDERS AND LET WATCHMEN SPOT SHIPS MILES AWAY!',
        ],
      },
    },
  ],
  uisneach: [
    {
      id: 'ui_firekeeper',
      x: 158,
      y: 214,
      w: 20,
      h: 24,
      kind: 'firekeeper',
      label: 'TALK',
      dialogue: {
        speaker: 'FIREKEEPER AOIFE',
        kind: 'npc',
        lines: [
          'WELCOME TO THE HILL OF UISNEACH — THE ANCIENT CENTRE OF IRELAND WHERE ALL FOUR PROVINCES MET!',
          'PRESS A AT THE CENTRAL CATSTONE TO CARRY A SACRED BEALTAINE FLAME, THEN LIGHT THE 4 BRAZIERS IN EXACT COMPASS ORDER:',
          '1ST: NORTH (ULSTER), 2ND: EAST (LEINSTER), 3RD: SOUTH (MUNSTER), 4TH: WEST (CONNACHT)! WATCH OUT FOR DRIFTING EMBER GUSTS!',
        ],
      },
    },
    {
      id: 'ui_tablet',
      x: 302,
      y: 214,
      w: 18,
      h: 22,
      kind: 'tablet',
      label: 'READ',
      dialogue: {
        speaker: 'CATSTONE TABLET',
        kind: 'tablet',
        lines: [
          'THIS HUGE LIMESTONE BOULDER IS CALLED THE CATSTONE (AILL NA MÍREANN — THE STONE OF DIVISIONS).',
          'EVERY MAY AT THE FESTIVAL OF BEALTAINE, GREAT BONFIRES WERE LIT HERE TO WELCOME SUMMER ACROSS ALL OF IRELAND!',
        ],
      },
    },
  ],
  rathcroghan: [
    {
      id: 'rc_tablet',
      x: 146,
      y: 214,
      w: 18,
      h: 22,
      kind: 'tablet',
      label: 'READ',
      dialogue: {
        speaker: 'OWEYNAGAT CAVE TABLET',
        kind: 'tablet',
        lines: [
          'RATHCROGHAN IN CONNACHT WAS THE ROYAL SEAT OF QUEEN MEDB, FAMOUS FROM THE CATTLE RAID OF COOLEY (TÁIN BÓ CÚAILNGE).',
          'CELTS BELIEVED THIS DARK CAVE OF THE CATS (OWEYNAGAT) WAS THE GATEWAY TO THE OTHERWORLD AT SAMHAIN (HALLOWEEN)!',
          'COMBAT CLUE: THE OTHERWORLD GUARDIAN’S STONE SHIELD BLOCKS DIRECT HITS! STEP ON BOTH GLOWING FLOOR RUNES TO LOWER IT, THEN PRESS A!',
        ],
      },
    },
  ],
  grianan: [
    {
      id: 'ga_chieftain',
      x: 144,
      y: 220,
      w: 20,
      h: 24,
      kind: 'chieftain',
      label: 'TALK',
      dialogue: {
        speaker: 'NORTHERN CHIEFTAIN DOMHNALL',
        kind: 'npc',
        lines: [
          'STAND PROUD ATOP GRIANÁN OF AILEACH! FROM THESE TERRACED STONE WALLS WE CAN SEE ACROSS DONEGAL’S SEA LOUGHS.',
          'TWO WILD BOARS HAVE WANDERED INTO OUR RINGFORT! DODGE THEM OR BONK THEM WITH A TO STUN THEM, COLLECT 3 OGHAM KEYSTONES, AND PLACE THEM ON THE SUMMIT ALTAR!',
        ],
      },
    },
    {
      id: 'ga_tablet',
      x: 318,
      y: 220,
      w: 18,
      h: 22,
      kind: 'tablet',
      label: 'READ',
      dialogue: {
        speaker: 'STONE CASHEL TABLET',
        kind: 'tablet',
        lines: [
          'GRIANÁN OF AILEACH IS A MIGHTY DRY-STONE HILLTOP CASHEL WITH WALLS OVER 4 METRES THICK AND HIDDEN PASSAGES INSIDE.',
          'ITS CONCENTRIC STONE RINGS AND TERRACED STAIRS LET DEFENDERS GUARD THE ROYAL STRONGHOLD OF THE NORTHERN UÍ NÉILL!',
        ],
      },
    },
  ],
  croagh: [
    {
      id: 'cp_tab_1',
      x: 92,
      y: 196,
      w: 18,
      h: 22,
      kind: 'tablet',
      label: 'READ',
      dialogue: {
        speaker: 'MOUNTAIN TRAIL TABLET I',
        kind: 'tablet',
        lines: [
          'LONG BEFORE ST. PATRICK, ANCIENT CELTS CLIMBED THIS PEAK FOR THE HARVEST FESTIVAL OF LUGHNASADH IN EARLY AUGUST!',
          'LUGHNASADH HONOURED THE CELTIC GOD LUGH — MASTER OF LIGHT, CRAFTS, AND ALL SKILLS!',
        ],
      },
    },
    {
      id: 'cp_tab_2',
      x: 368,
      y: 120,
      w: 18,
      h: 22,
      kind: 'tablet',
      label: 'READ',
      dialogue: {
        speaker: 'MOUNTAIN TRAIL TABLET II',
        kind: 'tablet',
        lines: [
          'ANCIENT IRISH PEOPLE CALLED THIS SACRED MOUNTAIN CRUACHÁN AIGLE — THE EAGLE’S PEAK.',
          'FAMILIES CELEBRATED THE FIRST GRAIN HARVEST WITH STORIES, GAMES, AND CLIMBING TO THE WINDY SUMMIT!',
        ],
      },
    },
    {
      id: 'cp_hermit',
      x: 230,
      y: 44,
      w: 20,
      h: 24,
      kind: 'hermit',
      label: 'QUIZ',
      dialogue: {
        speaker: 'SUMMIT HERMIT',
        kind: 'npc',
        lines: [
          'YOU BRAVED THE ROLLING STONES AND REACHED THE SUMMIT! ANSWER MY 3 QUESTIONS FROM THE TRAIL TABLETS TO EARN THE LUGHNASADH SPEAR!',
        ],
      },
    },
  ],
  cashel: [
    {
      id: 'rc_bard',
      x: 144,
      y: 214,
      w: 20,
      h: 24,
      kind: 'munster_bard',
      label: 'TALK',
      dialogue: {
        speaker: 'MUNSTER BARD CIAN',
        kind: 'npc',
        lines: [
          'HAIL, TRAVELLER! YOU HAVE REACHED THE LIMESTONE ROCK OF CASHEL — ROYAL SEAT OF THE KINGS OF MUNSTER!',
          'STEP NORTH INTO THE COURTYARD FOR THE FRIENDLY TRIAL OF THE HIGH KING! DODGE THE CHAMPION’S DASHES AND PRESS A TO BAT HIS GLOWING SPEARS BACK!',
        ],
      },
    },
    {
      id: 'rc_cashel_tablet',
      x: 318,
      y: 214,
      w: 18,
      h: 22,
      kind: 'tablet',
      label: 'READ',
      dialogue: {
        speaker: 'MUNSTER ROYAL TABLET',
        kind: 'tablet',
        lines: [
          'RISING HIGH ABOVE THE GOLDEN VALE, THE ROCK OF CASHEL WAS THE STRONGHOLD OF THE KINGS OF MUNSTER FOR CENTURIES.',
          'IT STANDS AS A BRIDGE BETWEEN PAGAN CELTIC IRELAND AND EARLY CHRISTIAN IRELAND, FAMOUS FOR ITS CARVED HIGH CROSSES!',
        ],
      },
    },
  ],
};
