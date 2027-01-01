import { RpgLocationId } from '../components/rpg/rpgData';

export interface LearningGateUnlockQuestion {
  question: string;
  options: [string, string, string];
  correctIndex: 0 | 1 | 2;
  successBanner: string;
}

export interface LearningGateConfig {
  locationId: RpgLocationId;
  /** ID of the mandatory entrance NPC or Stone Tablet that unlocks this room's trial */
  briefingTargetId: string;
  /** Friendly short name of the target NPC/tablet for banners and prompts */
  targetTitle: string;
  /** Short reticle label shown on locked 3D objects while isTrialUnlocked === false */
  lockedReticleHint: string;
  /** Top HUD banner shown during the walkable safe-entry phase */
  stepBanner: string;
  /** Friendly message shown if the pupil walks up to or tries to use locked objects early */
  lockedPrompt: string;
  /** 1-question "Trial Unlock" check shown on the final page of the mandatory briefing */
  unlockCheck: LearningGateUnlockQuestion;
}

export const LEARNING_GATES: Record<RpgLocationId, LearningGateConfig> = {
  roundhouse: {
    locationId: 'roundhouse',
    briefingTargetId: 'door_tablet',
    targetTitle: 'Entrance Tablet',
    lockedReticleHint: 'LOCKED · READ ENTRANCE TABLET FIRST',
    stepBanner: 'STEP 1: WALK TO THE GLOWING ENTRANCE TABLET AND PRESS [A] TO READ',
    lockedPrompt: 'READ THE ENTRANCE TABLET FIRST TO BEGIN THIS TRIAL!',
    unlockCheck: {
      question: 'WHICH TWO METALS DID IRON AGE CELTS MIX IN THE FIRE TO MAKE BRONZE?',
      options: ['COPPER AND TIN', 'GOLD AND SILVER', 'IRON AND COAL'],
      correctIndex: 0,
      successBanner: 'TRIAL UNLOCKED! SPEAK TO THE BLACKSMITH & COOK AND FIND THE 3 TRUE CELTIC ITEMS!',
    },
  },
  druids_gate: {
    locationId: 'druids_gate',
    briefingTargetId: 'dg_tablet',
    targetTitle: 'Entrance Tablet',
    lockedReticleHint: 'LOCKED · READ ENTRANCE TABLET FIRST',
    stepBanner: 'STEP 1: WALK TO THE GLOWING ENTRANCE TABLET AND PRESS [A] TO READ',
    lockedPrompt: 'READ THE ENTRANCE TABLET FIRST TO BEGIN THIS TRIAL!',
    unlockCheck: {
      question: 'WHAT WERE THE LETTERS OF IRELAND’S ANCIENT OGHAM ALPHABET NAMED AFTER?',
      options: ['OCEAN WAVES', 'SACRED TREES', 'ROMAN EMPERORS'],
      correctIndex: 1,
      successBanner: 'TRIAL UNLOCKED! PUSH ALL 3 CARVED STONES ONTO THE FLOOR PLATES!',
    },
  },
  hill_of_tara: {
    locationId: 'hill_of_tara',
    briefingTargetId: 'ht_tablet',
    targetTitle: 'Entrance Tablet',
    lockedReticleHint: 'LOCKED · READ ENTRANCE TABLET FIRST',
    stepBanner: 'STEP 1: WALK TO THE GLOWING ENTRANCE TABLET AND PRESS [A] TO READ',
    lockedPrompt: 'READ THE ENTRANCE TABLET FIRST TO BEGIN THIS TRIAL!',
    unlockCheck: {
      question: 'IN LEGEND, WHAT DID THE LIA FÁIL DO WHEN TOUCHED BY A TRUE HIGH KING?',
      options: ['IT ROARED ALOUD', 'IT TURNED TO ICE', 'IT SANK UNDERGROUND'],
      correctIndex: 0,
      successBanner: 'TRIAL UNLOCKED! ALSO SPEAK TO BARD CORMAC, THEN STEP ON ALL 4 PROVINCE PLATES!',
    },
  },
  newgrange: {
    locationId: 'newgrange',
    briefingTargetId: 'entrance_tablet',
    targetTitle: 'Entrance Tablet',
    lockedReticleHint: 'LOCKED · READ ENTRANCE TABLET FIRST',
    stepBanner: 'STEP 1: WALK TO THE GLOWING ENTRANCE TABLET AND PRESS [A] TO READ',
    lockedPrompt: 'READ THE ENTRANCE TABLET FIRST TO BEGIN THIS TRIAL!',
    unlockCheck: {
      question: 'ON WHICH DATE DOES THE WINTER SOLSTICE SUNBEAM LIGHT UP NEWGRANGE?',
      options: ['17 MARCH', '21 DECEMBER', '31 OCTOBER'],
      correctIndex: 1,
      successBanner: 'TRIAL UNLOCKED! GUIDE THE GOLDEN SOLSTICE BEAM TO THE INNER BASIN!',
    },
  },
  causeway: {
    locationId: 'causeway',
    briefingTargetId: 'gc_tab_1',
    targetTitle: 'Entrance Tablet',
    lockedReticleHint: 'LOCKED · READ ENTRANCE TABLET FIRST',
    stepBanner: 'STEP 1: WALK TO THE GLOWING ENTRANCE TABLET AND PRESS [A] TO READ',
    lockedPrompt: 'READ THE ENTRANCE TABLET FIRST TO BEGIN THIS TRIAL!',
    unlockCheck: {
      question: 'WHAT SHAPE ARE THE FAMOUS VOLCANIC BASALT COLUMNS AT GIANT’S CAUSEWAY?',
      options: ['HEXAGONS (SIX-SIDED)', 'PERFECT CIRCLES', 'THREE-SIDED TRIANGLES'],
      correctIndex: 0,
      successBanner: 'TRIAL UNLOCKED! BENANDONNER AWAKENS — DODGE HIS SLAMS AND STRIKE!',
    },
  },
  navan: {
    locationId: 'navan',
    briefingTargetId: 'nv_storyteller',
    targetTitle: 'Royal Storyteller',
    lockedReticleHint: 'LOCKED · SPEAK TO THE KEEPER FIRST',
    stepBanner: 'STEP 1: WALK TO THE GLOWING ROYAL STORYTELLER AND PRESS [A] TO TALK',
    lockedPrompt: 'SPEAK TO THE ROYAL STORYTELLER FIRST TO BEGIN THIS TRIAL!',
    unlockCheck: {
      question: 'NAVAN FORT (EMAIN MACHA) WAS THE ANCIENT ROYAL CAPITAL OF WHICH PROVINCE?',
      options: ['MUNSTER', 'ULSTER', 'LEINSTER'],
      correctIndex: 1,
      successBanner: 'TRIAL UNLOCKED! STEP UP TO THE MEMORY ALTAR AND MATCH ALL 6 CELTIC PAIRS!',
    },
  },
  dun: {
    locationId: 'dun',
    briefingTargetId: 'dn_watchman',
    targetTitle: 'Cliff Watchman',
    lockedReticleHint: 'LOCKED · SPEAK TO THE KEEPER FIRST',
    stepBanner: 'STEP 1: WALK TO THE GLOWING CLIFF WATCHMAN AND PRESS [A] TO TALK',
    lockedPrompt: 'SPEAK TO THE CLIFF WATCHMAN FIRST TO BEGIN THIS TRIAL!',
    unlockCheck: {
      question: 'HOW DO YOU STAY SAFE WHEN A FIERCE ATLANTIC GALE SWEEPS DÚN AONGHASA?',
      options: [
        'RUN TO THE CLIFF EDGE',
        'SHELTER BEHIND A CURVED STONE WALL',
        'STAND STILL IN THE OPEN',
      ],
      correctIndex: 1,
      successBanner: 'TRIAL UNLOCKED! WATCH FOR GALE WARNINGS AND PULL BOTH CLIFFSIDE LEVERS!',
    },
  },
  uisneach: {
    locationId: 'uisneach',
    briefingTargetId: 'ui_druid',
    targetTitle: 'Druid Keeper',
    lockedReticleHint: 'LOCKED · SPEAK TO THE KEEPER FIRST',
    stepBanner: 'STEP 1: WALK TO THE GLOWING DRUID KEEPER AND PRESS [A] TO TALK',
    lockedPrompt: 'SPEAK TO DRUID AOIFE FIRST TO BEGIN THIS TRIAL!',
    unlockCheck: {
      question: 'WHICH ANCIENT MAY FESTIVAL LIT GREAT BONFIRES ON THE HILL OF UISNEACH?',
      options: ['BEALTAINE (START OF SUMMER)', 'SAMHAIN (HALLOWEEN)', 'WINTER SOLSTICE'],
      correctIndex: 0,
      successBanner: 'TRIAL UNLOCKED! PRESS A AT ANY BRAZIER TO START THE 20s TORCH RELAY!',
    },
  },
  rathcroghan: {
    locationId: 'rathcroghan',
    briefingTargetId: 'samhain',
    targetTitle: 'Entrance Ogham Tablet',
    lockedReticleHint: 'LOCKED · READ ENTRANCE TABLET FIRST',
    stepBanner: 'STEP 1: WALK TO THE GLOWING OGHAM TABLET AND PRESS [A] TO READ',
    lockedPrompt: 'READ THE ENTRANCE OGHAM TABLET FIRST TO BEGIN THIS TRIAL!',
    unlockCheck: {
      question: 'WHICH CELTIC FESTIVAL WAS LINKED TO THE CAVE OF THE CATS AT RATHCROGHAN?',
      options: ['BEALTAINE (MAY)', 'SAMHAIN (HALLOWEEN)', 'LUGHNASADH (AUGUST)'],
      correctIndex: 1,
      successBanner: 'TRIAL UNLOCKED! LIGHT ALL THREE FLOOR RUNE BRAZIERS TO DROP THE SHIELD!',
    },
  },
  grianan: {
    locationId: 'grianan',
    briefingTargetId: 'chieftain',
    targetTitle: 'Northern Chieftain',
    lockedReticleHint: 'LOCKED · SPEAK TO THE KEEPER FIRST',
    stepBanner: 'STEP 1: WALK TO THE GLOWING CHIEFTAIN KEEPER AND PRESS [A] TO TALK',
    lockedPrompt: 'SPEAK TO THE NORTHERN CHIEFTAIN FIRST TO BEGIN THIS TRIAL!',
    unlockCheck: {
      question: 'HOW WERE THE MIGHTY WALLS OF GRIANÁN OF AILEACH BUILT?',
      options: ['DRY-STONE WITHOUT MORTAR', 'BAKED RED CLAY BRICKS', 'TIMBER LOGS AND MUD'],
      correctIndex: 0,
      successBanner: 'TRIAL UNLOCKED! FIND ALL 3 OGHAM KEYSTONES & WATCH FOR WILD BOARS!',
    },
  },
  croagh: {
    locationId: 'croagh',
    briefingTargetId: 'cp_tab_1',
    targetTitle: 'Entrance Trail Tablet',
    lockedReticleHint: 'LOCKED · READ ENTRANCE TABLET FIRST',
    stepBanner: 'STEP 1: WALK TO THE GLOWING TRAIL TABLET I AND PRESS [A] TO READ',
    lockedPrompt: 'READ THE ENTRANCE TRAIL TABLET FIRST TO BEGIN THIS TRIAL!',
    unlockCheck: {
      question: 'WHAT WAS CROAGH PATRICK’S ANCIENT CELTIC NAME BEFORE ST. PATRICK?',
      options: ['CRUACHÁN AIGLE (EAGLE’S PEAK)', 'EMAIN MACHA', 'BRÚ NA BÓINNE'],
      correctIndex: 0,
      successBanner: 'TRIAL UNLOCKED! DODGE ROLLING BOULDERS, READ ALL 3 TABLETS & REACH THE SUMMIT!',
    },
  },
  cashel: {
    locationId: 'cashel',
    briefingTargetId: 'rc_bard',
    targetTitle: 'Munster Bard Keeper',
    lockedReticleHint: 'LOCKED · SPEAK TO THE KEEPER FIRST',
    stepBanner: 'STEP 1: WALK TO THE GLOWING BARD KEEPER AND PRESS [A] TO TALK',
    lockedPrompt: 'SPEAK TO THE MUNSTER BARD FIRST TO BEGIN THIS TRIAL!',
    unlockCheck: {
      question: 'THE ROCK OF CASHEL WAS THE ROYAL STRONGHOLD OF WHICH PROVINCE’S KINGS?',
      options: ['ULSTER', 'CONNACHT', 'MUNSTER'],
      correctIndex: 2,
      successBanner: 'TRIAL UNLOCKED! READ ALL 3 OGHAM KEY STONES & CRACK THE 4-LETTER CODE!',
    },
  },
};

export function getLearningGate(locationId: RpgLocationId): LearningGateConfig {
  return LEARNING_GATES[locationId];
}
