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
  oghamKeyLetters?: readonly string[];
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
    subtitle: 'STONE SANCTUARY · PUSH-BLOCK & IRON GATE',
    objectiveHint: 'PUSH ALL 3 CARVED STONES ONTO THE 3 FLOOR PLATES TO OPEN THE LOCKED IRON GATE!',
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
    subtitle: 'LIA FÁIL BARRIER · SPLIT-CLUE SENTINEL GAUNTLET',
    objectiveHint: 'READ BOTH THE BARD & OGHAM TABLET, DODGE BOLTS & STEP ON ALL 4 PROVINCE PLATES IN ORDER!',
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
    subtitle: 'BOSS ARENA: BENANDONNER THE GIANT (6 HP)',
    objectiveHint: 'DODGE BOULDERS & GROUND SLAMS — STRIKE (A) BENANDONNER WHEN HIS CLUB GETS STUCK!',
    relicId: 'basalt_hammer',
    relicName: 'Basalt Hammer',
    relicLore:
      'Shaped from a six-sided hexagonal basalt pillar of Antrim after defeating giant Benandonner on the Causeway!',
    relicAccent: '#78b4e8',
    hasBoss: true,
    bossName: 'BENANDONNER THE GIANT',
    bossMaxHp: 6,
  },
  {
    id: 'navan',
    locationNumber: 6,
    title: '6. NAVAN FORT',
    shortTitle: 'Navan Fort',
    compactLabel: 'Navan',
    subtitle: 'EMAIN MACHA · CELTIC MEMORY SANCTUARY',
    objectiveHint: 'TALK TO THE ROYAL STORYTELLER & PRESS A AT THE CENTRAL MEMORY ALTAR TO MATCH ALL 6 CELTIC PAIRS!',
    relicId: 'red_branch_shield',
    relicName: 'Red Branch Shield',
    relicLore:
      'Carried by Ulster’s bravest Red Branch Knights at Emain Macha, the ancient royal capital of Ulster!',
    relicAccent: '#e85d44',
    hasBoss: false,
  },
  {
    id: 'dun',
    locationNumber: 7,
    title: '7. DÚN AONGHASA',
    shortTitle: 'Dún Aonghasa',
    compactLabel: 'Dún',
    subtitle: 'ATLANTIC GALE & CLIFFSIDE LEVER MAZE',
    objectiveHint: 'SHELTER BEHIND CURVED STONE WALLS DURING GALES & PULL BOTH CLIFFSIDE LEVERS (A)!',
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
    subtitle: 'CAT STONE & 20s BEALTAINE TORCH RELAY',
    objectiveHint: 'PRESS A AT ANY BRAZIER TO START THE 20s RELAY & LIGHT ALL 4 PROVINCIAL BRAZIERS!',
    relicId: 'bealtaine_torch',
    relicName: 'Bealtaine Torch',
    relicLore:
      'Kindled beside the great Cat Stone (Aill na Míreann) at Ireland’s ancient centre to celebrate the May festival of Bealtaine!',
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
    objectiveHint: 'LIGHT ALL 3 FLOOR RUNE BRAZIERS TO DROP THE GUARDIAN’S SHIELD, THEN PRESS A TO STRIKE!',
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
    subtitle: 'BOULDER GAUNTLET & SUMMIT RIDDLE GATE',
    objectiveHint: 'DODGE 3 BOULDER LANES USING CLIFF ALCOVES, READ ALL 3 TABLETS & PASS THE HERMIT’S RIDDLES!',
    relicId: 'lughnasadh_spear',
    relicName: 'Lughnasadh Spear',
    relicLore:
      'A golden harvest emblem of the Celtic god Lugh, honouring the ancient pilgrimage up Cruachán Aigle into early Christian Ireland!',
    relicAccent: '#ffe066',
    hasBoss: false,
  },
  {
    id: 'cashel',
    locationNumber: 12,
    title: '12. ROCK OF CASHEL',
    shortTitle: 'Rock of Cashel',
    compactLabel: 'Cashel',
    subtitle: 'RUINED CATHEDRAL · OGHAM CODE-BREAKER VAULT',
    objectiveHint: 'READ ALL 3 CARVED OGHAM KEY STONES & PRESS A AT THE CENTRAL RELIC VAULT TO CRACK THE 4-LETTER CODE!',
    relicId: 'cashel_high_cross',
    relicName: 'Cashel High Cross',
    relicLore:
      'A finely carved stone High Cross from the seat of the Kings of Munster, uniting Ancient Celtic artistry with early Christian Ireland!',
    relicAccent: '#90e0ef',
    hasBoss: false,
  },
];

export const TOTAL_RPG_RELICS = RPG_LOCATIONS.length; // 12

export function getRpgLocation(id: RpgLocationId): RpgLocationMeta {
  return RPG_LOCATIONS.find((loc) => loc.id === id) ?? RPG_LOCATIONS[0];
}

export const CROAGH_QUIZ_QUESTIONS: RpgQuizQuestion[] = [
  {
    question: 'TABLET I: WHAT WAS CROAGH PATRICK’S ANCIENT CELTIC NAME AND HARVEST FESTIVAL?',
    options: ['CRUACHÁN AIGLE & LUGHNASADH', 'EMAIN MACHA & SAMHAIN', 'HILL OF TARA & IMBOLC'],
    correctIndex: 0,
  },
  {
    question: 'TABLET II: HOW DID ANCIENT PILGRIMS TRADITIONALLY CLIMB THE STEEP QUARTZ SCREE?',
    options: ['BY WOODEN CHARIOT', 'BAREFOOT UP THE ROCKY TRAIL', 'BY RIVER CURRAGH BOAT'],
    correctIndex: 1,
  },
  {
    question: 'TABLET III: HOW LONG DID ST. PATRICK FAST ON THE SUMMIT AS IRELAND BECAME CHRISTIAN?',
    options: ['7 DAYS AND 7 NIGHTS', '100 DAYS AND 100 NIGHTS', '40 DAYS AND 40 NIGHTS'],
    correctIndex: 2,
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
      x: 68,
      y: 214,
      w: 20,
      h: 24,
      kind: 'druid',
      label: 'TALK',
      dialogue: {
        speaker: 'ARCHDRUID CATHBAD',
        kind: 'npc',
        lines: [
          'GREETINGS, YOUNG SCHOLAR! DRUIDS WERE THE TEACHERS, HEALERS, AND KEEPERS OF THIS WALLED STONE SANCTUARY.',
          'THE IRON GATE ABOVE SEALS THE OGHAM OAK STAFF! WALK INTO THE 3 HEAVY CARVED STONES TO SLIDE THEM ONTO ALL 3 RECESSED FLOOR PLATES!',
          'IF A STONE GETS STUCK IN A CORNER, STEP ON THE GLOWING CYAN "RESET STONES" RUNE NEAR THE ENTRANCE!',
        ],
      },
    },
    {
      id: 'dg_tablet',
      x: 392,
      y: 214,
      w: 18,
      h: 22,
      kind: 'tablet',
      label: 'READ',
      dialogue: {
        speaker: 'OGHAM SANCTUARY TABLET',
        kind: 'tablet',
        lines: [
          'OGHAM WAS IRELAND’S EARLIEST WRITTEN ALPHABET — CARVED ALONG THE EDGES OF STANDING STONES AND NAMED AFTER SACRED TREES.',
          'WATCH OUT FOR THE PATROLLING STONE SENTINEL AT THE TOP OF THE HALL! USE THE SOLID STONE PILLARS AND CARVED BLOCKS TO BLOCK ITS BOLTS!',
        ],
      },
    },
  ],
  hill_of_tara: [
    {
      id: 'ht_bard',
      x: 162,
      y: 214,
      w: 20,
      h: 24,
      kind: 'bard',
      label: 'TALK',
      dialogue: {
        speaker: 'ROYAL BARD CORMAC',
        kind: 'npc',
        lines: [
          'FÁILTE TO THE HILL OF TARA! A MAGIC BARRIER SEALS THE LIA FÁIL AND THE GOLDEN TORC IN THE CENTRE OF THE FORT!',
          'STEP ON ALL 4 PROVINCIAL RUNE PLATES IN THE CORONATION ORDER: MY SONG HOLDS HALF THE CLUE — MUNSTER IS 1ST, AND CONNACHT IS 3RD!',
          'READ THE CARVED OGHAM TABLET ACROSS THE ENTRANCE FOR THE 2ND AND 4TH PROVINCES, AND DODGE THE TWO STONE SENTINELS!',
        ],
      },
    },
    {
      id: 'ht_tablet',
      x: 300,
      y: 214,
      w: 18,
      h: 22,
      kind: 'tablet',
      label: 'READ',
      dialogue: {
        speaker: 'TARA OGHAM TABLET',
        kind: 'tablet',
        lines: [
          'CARVED IN OGHAM FOR THE HIGH KING’S TRIAL: LEGEND SAYS THE LIA FÁIL ROARED WHEN THE TRUE RULER OF IRELAND TOUCHED IT.',
          'THE STONE RECORDS THE MISSING STEPS OF THE CORONATION ORDER: ULSTER IS 2ND, AND LEINSTER IS 4TH!',
          'BEWARE! STEPPING ON THE WRONG PLATE RESETS ALL 4 RUNES AND COSTS 1 HEART!',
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
      x: 68,
      y: 216,
      w: 18,
      h: 22,
      kind: 'tablet',
      label: 'READ',
      dialogue: {
        speaker: 'CAUSEWAY BATTLE TABLET',
        kind: 'tablet',
        lines: [
          'BENANDONNER THE GIANT GUARDS THE HEXAGONAL BASALT COLUMNS! HIS ARMOUR TURNS ASIDE EVERY BLOW WHILE HE WALKS AND THROWS BOULDERS.',
          'WHEN HE FLASHES RED FOR A GROUND SLAM, DODGE AWAY OR HIDE BEHIND A TALL BASALT PILLAR! THEN RUSH IN AND PRESS A WHILE HIS CLUB IS STUCK!',
        ],
      },
    },
  ],
  navan: [
    {
      id: 'nv_storyteller',
      x: 136,
      y: 204,
      w: 20,
      h: 24,
      kind: 'bard',
      label: 'TALK',
      dialogue: {
        speaker: 'ROYAL STORYTELLER FERGUS',
        kind: 'npc',
        lines: [
          'FÁILTE TO EMAIN MACHA (NAVAN FORT) — THE ANCIENT ROYAL CAPITAL OF ULSTER AND HOME OF THE BRAVE RED BRANCH KNIGHTS!',
          'IN THIS GREAT TIMBER RINGFORT, KINGS, BARDS, AND STORYTELLERS KEPT CELTIC LEGENDS ALIVE BY MEMORY ALONE FOR GENERATIONS!',
          'STEP UP TO THE CENTRAL MEMORY ALTAR AND PRESS A TO MATCH ALL 6 CELTIC ARTEFACT PAIRS WITH FEWER THAN 5 WRONG GUESSES TO EARN THE RED BRANCH SHIELD!',
        ],
      },
    },
  ],
  dun: [
    {
      id: 'dn_watchman',
      x: 206,
      y: 192,
      w: 20,
      h: 24,
      kind: 'watchman',
      label: 'TALK',
      dialogue: {
        speaker: 'CLIFF WATCHMAN BRAN',
        kind: 'npc',
        lines: [
          'CAREFUL ON THE CLIFF EDGE! EVERY 5 SECONDS A FIERCE ATLANTIC GALE SWEEPS SOUTH ACROSS DÚN AONGHASA!',
          'WHEN YOU SEE WHITE WIND STREAKS AND HEAR THE HOWL, TUCK DIRECTLY BEHIND A CURVED STONE WALL FOR SHELTER — OR YOU WILL BE BLOWN OVER THE CLIFF!',
          'DODGE OR BONK (A) THE 2 COASTAL BOARS AND PULL BOTH CLIFFSIDE SIGNAL LEVERS AT THE TOP CORNERS TO OPEN THE INNER STONE GATE!',
        ],
      },
    },
  ],
  uisneach: [
    {
      id: 'ui_druid',
      x: 174,
      y: 212,
      w: 20,
      h: 24,
      kind: 'druid',
      label: 'TALK',
      dialogue: {
        speaker: 'DRUID AOIFE OF UISNEACH',
        kind: 'npc',
        lines: [
          'FÁILTE TO THE HILL OF UISNEACH — THE ANCIENT CENTRE OF IRELAND BESIDE THE MASSIVE CAT STONE (AILL NA MÍREANN)!',
          'EVERY MAY AT BEALTAINE, GREAT BONFIRES WERE LIT HERE TO SIGNAL THE START OF SUMMER ACROSS ALL FOUR PROVINCES!',
          'PRESS A AT ANY OF THE 4 PROVINCIAL BRAZIERS TO BEGIN THE 20-SECOND TORCH RELAY! LIGHT ALL 4 BEFORE TIME RUNS OUT TO IGNITE THE CENTRAL BEALTAINE FIRE PIT!',
        ],
      },
    },
    {
      id: 'ui_tablet',
      x: 288,
      y: 214,
      w: 18,
      h: 22,
      kind: 'tablet',
      label: 'READ',
      dialogue: {
        speaker: 'CAT STONE TABLET',
        kind: 'tablet',
        lines: [
          'AILL NA MÍREANN MEANS "THE STONE OF DIVISIONS" — LEGEND SAYS ULSTER, LEINSTER, MUNSTER, AND CONNACHT MET RIGHT HERE.',
          'DODGE THE DRIFTING EMBER GUSTS AS YOU SPRINT BETWEEN ALL FOUR QUADRANTS DURING THE 20-SECOND RELAY!',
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
      x: 106,
      y: 191,
      w: 18,
      h: 22,
      kind: 'tablet',
      label: 'READ',
      dialogue: {
        speaker: 'CARVED TRAIL TABLET I',
        kind: 'tablet',
        lines: [
          'LONG BEFORE ST. PATRICK, ANCIENT CELTS CALLED THIS MOUNTAIN CRUACHÁN AIGLE (THE EAGLE’S PEAK)!',
          'EVERY SUMMER THEY CLIMBED IT FOR LUGHNASADH — THE GREAT HARVEST FESTIVAL HONOURING THE GOD LUGH!',
        ],
      },
    },
    {
      id: 'cp_tab_2',
      x: 356,
      y: 169,
      w: 18,
      h: 22,
      kind: 'tablet',
      label: 'READ',
      dialogue: {
        speaker: 'CARVED TRAIL TABLET II',
        kind: 'tablet',
        lines: [
          'FOR OVER 5,000 YEARS, PILGRIMS HAVE BRAVED THIS STEEP QUARTZ SCREE TO GIVE THANKS FOR THE HARVEST.',
          'MANY DEVOTED PILGRIMS TRADITIONALLY CLIMBED THE ROCKY TRAIL BAREFOOT TO PROVE THEIR COURAGE AND FAITH!',
        ],
      },
    },
    {
      id: 'cp_tab_3',
      x: 106,
      y: 115,
      w: 18,
      h: 22,
      kind: 'tablet',
      label: 'READ',
      dialogue: {
        speaker: 'CARVED TRAIL TABLET III',
        kind: 'tablet',
        lines: [
          'IN 441 AD, ST. PATRICK FASTED ON THIS WINDY SUMMIT FOR 40 DAYS AND 40 NIGHTS, BRIDGING CELTIC AND EARLY CHRISTIAN IRELAND.',
          'THE OLD LUGHNASADH PILGRIMAGE BECAME REEK SUNDAY — SHOWING HOW ANCIENT CELTIC TRADITIONS LIVED ON IN CHRISTIAN IRELAND!',
        ],
      },
    },
    {
      id: 'cp_hermit',
      x: 174,
      y: 74,
      w: 20,
      h: 24,
      kind: 'hermit',
      label: 'RIDDLE',
      dialogue: {
        speaker: 'MOUNTAIN HERMIT',
        kind: 'npc',
        lines: [
          'THE SUMMIT GATE STANDS OPEN! CLAIM THE LUGHNASADH SPEAR AT THE CHAPEL ALTAR ABOVE!',
        ],
      },
    },
  ],
  cashel: [
    {
      id: 'rc_bard',
      x: 152,
      y: 208,
      w: 20,
      h: 24,
      kind: 'munster_bard',
      label: 'TALK',
      dialogue: {
        speaker: 'MUNSTER BARD CIAN',
        kind: 'npc',
        lines: [
          'FÁILTE TO THE ROCK OF CASHEL — HIGH ABOVE THE GOLDEN VALE, THE ANCIENT ROYAL STRONGHOLD OF THE KINGS OF MUNSTER!',
          'THE 12TH RELIC IS SEALED INSIDE THE CENTRAL RELIC VAULT BEHIND A 4-SYMBOL OGHAM CODE. INSPECT ALL 3 CARVED OGHAM KEY STONES AROUND THE COURTYARD TO LEARN THE CIPHER!',
          'THEN PRESS A AT THE CENTRAL RELIC VAULT TO DIAL THE 4-LETTER WORD! BE CAREFUL — A WRONG CODE COSTS 1 HEART!',
        ],
      },
    },
    {
      id: 'rc_key_1',
      x: 84,
      y: 118,
      w: 18,
      h: 22,
      kind: 'tablet',
      label: 'KEY STONE I',
      dialogue: {
        speaker: 'OGHAM KEY STONE I (WEST)',
        kind: 'tablet',
        oghamKeyLetters: ['K', 'A', 'T'],
        lines: [
          'CARVED OGHAM CIPHER CLUE I: 2 NOTCHES RIGHT = K  ·  1 NOTCH ACROSS = A  ·  3 NOTCHES RIGHT = T',
        ],
      },
    },
    {
      id: 'rc_key_2',
      x: 231,
      y: 50,
      w: 18,
      h: 22,
      kind: 'tablet',
      label: 'KEY STONE II',
      dialogue: {
        speaker: 'OGHAM KEY STONE II (NORTH)',
        kind: 'tablet',
        oghamKeyLetters: ['I', 'N', 'R'],
        lines: [
          'CARVED OGHAM CIPHER CLUE II: 4 NOTCHES ACROSS = I  ·  3 NOTCHES LEFT = N  ·  2 NOTCHES LEFT = R',
        ],
      },
    },
    {
      id: 'rc_key_3',
      x: 378,
      y: 118,
      w: 18,
      h: 22,
      kind: 'tablet',
      label: 'KEY STONE III',
      dialogue: {
        speaker: 'OGHAM KEY STONE III (EAST)',
        kind: 'tablet',
        oghamKeyLetters: ['G', 'S', 'E'],
        lines: [
          'CARVED OGHAM CIPHER CLUE III: 2 SLANTED NOTCHES = G  ·  4 NOTCHES LEFT = S  ·  3 SLANTED NOTCHES = E',
        ],
      },
    },
  ],
};
