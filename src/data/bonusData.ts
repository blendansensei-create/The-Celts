import { MapPoint } from '../types/game';
import { PanoramaSceneData } from './panoramaData';
import { assetUrl } from '../utils/assetUrl';

export type BonusId =
  | 'navan_fort'
  | 'dun_aonghasa'
  | 'hill_uisneach'
  | 'rathcroghan'
  | 'grianan_aileach'
  | 'croagh_patrick'
  | 'rock_cashel';

export interface BonusSiteData {
  id: BonusId;
  title: string;
  shortTitle: string;
  badgeTitle: string;
  eraLabel: string;
  /** Pin center (% coordinates directly on the painted landmark in the Ancient Éire map) */
  mapPin: MapPoint;
  cardIntro: string;
  puzzlePrompt: string;
  puzzleSuccessMessage: string;
  /** Reuse the exact same PanoramaViewer scene format! */
  panorama: Omit<PanoramaSceneData, 'stopId'> & { stopId: 1 };
}

export const BONUS_SITES: BonusSiteData[] = [
  {
    id: 'navan_fort',
    title: 'Navan Fort',
    shortTitle: 'Navan Fort',
    badgeTitle: 'Shield Sleuth',
    eraLabel: 'Bonus Side Quest · Royal Hall of Ulster',
    mapPin: { x: 55.6, y: 32.3 },
    cardIntro:
      'Step inside the giant timber hall of Emain Macha, where the brave Red Branch warriors of Ulster gathered around roaring hearth fires!',
    puzzlePrompt:
      'Read the 3 warrior clues and choose the right colour, animal, and border for Cú Chulainn’s shield.',
    puzzleSuccessMessage: 'You solved the shield clues and earned the Shield Sleuth badge!',
    panorama: {
      stopId: 1,
      imageSrc: assetUrl('src/assets/images/pano_navan_fort_1797723252249.jpg'),
      imageAlt:
        'Watercolor panorama inside the great timber ceremonial hall of Navan Fort with painted round shields, spears, a roaring stone hearth fire, carved throne, and woven Celtic banners.',
      sceneHint: 'Look around the great timber hall! Tap all 3 glowing spots.',
      initialCenterPct: 50,
      hotspots: [
        {
          id: 'navan_shields',
          x: 18,
          y: 49,
          title: 'Shields & Spear Rack',
          fact: 'Ulster’s famous Red Branch warriors hung painted wooden shields and bronze-tipped spears along the tall oak pillars inside Emain Macha.',
        },
        {
          id: 'navan_hearth',
          x: 61,
          y: 74,
          title: 'Roaring Timber Hearth',
          fact: 'Navan Fort’s ceremonial hall was huge—over 40 metres wide—with a warm central fire illuminating feasts, legends, and warrior tales!',
        },
        {
          id: 'navan_banners',
          x: 82,
          y: 44,
          title: 'Celtic Knot Banners',
          fact: 'Celtic weavers crafted glowing green and gold banners filled with twisting knot patterns that showed the honour of the royal seat.',
        },
      ],
      stepForward: {
        x: 49,
        y: 62,
        label: 'Step Forward to Puzzle',
      },
    },
  },
  {
    id: 'dun_aonghasa',
    title: 'Dún Aonghasa',
    shortTitle: 'Dún Aonghasa',
    badgeTitle: 'Fort Builder',
    eraLabel: 'Bonus Side Quest · Atlantic Cliff Fort',
    mapPin: { x: 19.3, y: 52.8 },
    cardIntro:
      'High above the roaring Atlantic Ocean on the Aran Islands stands Dún Aonghasa—a mighty dry-stone fort built without a single drop of cement!',
    puzzlePrompt:
      'A sea storm is blowing in! Fit all 5 irregular stones into the 4×4 wall breach with zero gaps.',
    puzzleSuccessMessage: 'The cliff wall is sealed strong! You earned the Fort Builder badge!',
    panorama: {
      stopId: 1,
      imageSrc: assetUrl('src/assets/images/pano_dun_aonghasa_1797723253258.jpg'),
      imageAlt:
        'Watercolor panorama inside Dún Aonghasa semicircular dry-stone fort perched above sheer Atlantic Ocean cliffs with jagged standing defense stones.',
      sceneHint: 'Look across the windy cliff fort! Tap all 3 glowing spots.',
      initialCenterPct: 50,
      hotspots: [
        {
          id: 'dun_spikes',
          x: 16,
          y: 64,
          title: 'Stone Defense Field',
          fact: 'Outside the walls stand hundreds of sharp limestone pillars called cheval-de-frise, placed close together to stop sneaky attackers!',
        },
        {
          id: 'dun_cliffs',
          x: 46,
          y: 48,
          title: 'Sheer Ocean Cliffs',
          fact: 'The fort ends right on the edge of a dizzying 100-metre drop straight into crashing white Atlantic waves below!',
        },
        {
          id: 'dun_wall',
          x: 84,
          y: 56,
          title: 'Dry-Stone Limestone Wall',
          fact: 'Builders stacked flat grey stones carefully without mortar. Locking every piece tight keeps the wall standing for thousands of years!',
        },
      ],
      stepForward: {
        x: 37,
        y: 55,
        label: 'Step Forward to Puzzle',
      },
    },
  },
  {
    id: 'hill_uisneach',
    title: 'Hill of Uisneach',
    shortTitle: 'Uisneach',
    badgeTitle: 'Fire Keeper',
    eraLabel: 'Bonus Side Quest · Centre of Ireland',
    mapPin: { x: 60.0, y: 59.8 },
    cardIntro:
      'Right at the heart of Ireland rises the Hill of Uisneach. Every May at Beltaine, great signal bonfires blazed here to welcome the warm summer!',
    puzzlePrompt:
      'Tap a hill to toggle its bonfire AND its immediate up, down, left, and right neighbours. Light all 9 fires at once!',
    puzzleSuccessMessage: 'All 9 Beltaine bonfires blaze across Ireland! Badge earned!',
    panorama: {
      stopId: 1,
      imageSrc: assetUrl('src/assets/images/pano_hill_uisneach_1797723253863.jpg'),
      imageAlt:
        'Watercolor twilight panorama atop the Hill of Uisneach showing the great Beltaine bonfire, the Cat Stone glacial boulder, distant hilltop signal fire, and mossy stone circle.',
      sceneHint: 'Look out at twilight across Ireland! Tap all 3 glowing spots.',
      initialCenterPct: 50,
      hotspots: [
        {
          id: 'uis_signal',
          x: 16,
          y: 48,
          title: 'Distant Signal Fire',
          fact: 'From Uisneach’s summit, watchers could spot glowing Beltaine fires lit on distant hills across over half of Ireland!',
        },
        {
          id: 'uis_fire',
          x: 41,
          y: 63,
          title: 'Great Beltaine Bonfire',
          fact: 'People carried glowing sticks from the main Beltaine bonfire all the way home to light fresh hearths for good luck in summer.',
        },
        {
          id: 'uis_stone',
          x: 57,
          y: 45,
          title: 'The Cat Stone',
          fact: 'This giant weathered boulder is known as the Cat Stone because people thought it looked like a curled-up cat watching the fields!',
        },
      ],
      stepForward: {
        x: 72,
        y: 77,
        label: 'Step Forward to Puzzle',
      },
    },
  },
  {
    id: 'rathcroghan',
    title: 'Rathcroghan',
    shortTitle: 'Rathcroghan',
    badgeTitle: 'Cave Decoder',
    eraLabel: 'Bonus Side Quest · Cave of the Cats',
    mapPin: { x: 45.0, y: 54.8 },
    cardIntro:
      'In misty Connacht lie the royal mounds of Rathcroghan—and the ancient stone cleft of Oweynagat, the mysterious Cave of the Cats!',
    puzzlePrompt:
      'Use the visual Ogham notch-key to decode the 4 glowing stone carvings and seal the Samhain cave.',
    puzzleSuccessMessage: 'You decoded C-A-T-S and sealed the cave! Badge earned!',
    panorama: {
      stopId: 1,
      imageSrc: assetUrl('src/assets/images/pano_rathcroghan_1797723254121.jpg'),
      imageAlt:
        'Watercolor dusk panorama of the misty green royal mounds of Rathcroghan with the stone cleft entrance to the Cave of the Cats and a carved upright Ogham pillar.',
      sceneHint: 'Look around the misty royal mounds! Tap all 3 glowing spots.',
      initialCenterPct: 50,
      hotspots: [
        {
          id: 'rath_mounds',
          x: 22,
          y: 39,
          title: 'Royal Connacht Mounds',
          fact: 'Queen Medb of Connacht ruled from Rathcroghan. Over 200 ancient earth mounds, ringforts, and pathways cover the misty green hills!',
        },
        {
          id: 'rath_cave',
          x: 51,
          y: 57,
          title: 'Cave of the Cats (Oweynagat)',
          fact: 'Ancient Irish stories tell that magical creatures crept out of this narrow cave at Samhain—making it the legendary birthplace of Halloween!',
        },
        {
          id: 'rath_ogham',
          x: 61,
          y: 48,
          title: 'Carved Ogham Pillar',
          fact: 'Right beside the cave entrance stands a weathered stone carved with straight Ogham notch marks that acted like a secret doorway label.',
        },
      ],
      stepForward: {
        x: 51,
        y: 68,
        label: 'Step Forward to Puzzle',
      },
    },
  },
  {
    id: 'grianan_aileach',
    title: 'Grianán of Aileach',
    shortTitle: 'Grianán',
    badgeTitle: 'Ringfort Keeper',
    eraLabel: 'Bonus Side Quest · Donegal Hilltop Cashel',
    mapPin: { x: 49.5, y: 25.0 },
    cardIntro:
      'High atop Greenan Mountain stands Grianán of Aileach—a huge circular stone fort looking out over the sparkling sea loughs of Donegal!',
    puzzlePrompt:
      'Tap each concentric stone ring until all 3 wall gates line up straight at the top to open the royal path!',
    puzzleSuccessMessage: 'The royal cashel gate is aligned! Badge earned!',
    panorama: {
      stopId: 1,
      imageSrc: assetUrl('src/assets/images/pano_grianan_aileach_1797723493213.jpg'),
      imageAlt:
        'Watercolor panorama inside the circular dry-stone cashel ringfort of Grianán of Aileach with curved inner terraces, a stone lintel doorway, and sweeping Donegal sea loughs.',
      sceneHint: 'Look around the stone ringfort! Tap all 3 glowing spots.',
      initialCenterPct: 50,
      hotspots: [
        {
          id: 'gr_stairs',
          x: 21,
          y: 48,
          title: 'Terraced Stone Stairways',
          fact: 'Built without mortar, the thick curved walls feature neat stone steps leading up to wide lookout walkways all around the fort!',
        },
        {
          id: 'gr_door',
          x: 48,
          y: 55,
          title: 'Stone Lintel Entrance',
          fact: 'Visitors walked through this narrow roofed doorway into the royal courtyard—easy for guards to protect during ancient storms or raids.',
        },
        {
          id: 'gr_loughs',
          x: 76,
          y: 32,
          title: 'Donegal Loughs View',
          fact: 'From the hilltop ramparts you can spot two gleaming sea loughs—Lough Swilly and Lough Foyle—stretching toward the Atlantic Ocean!',
        },
      ],
      stepForward: {
        x: 49,
        y: 74,
        label: 'Step Forward to Puzzle',
      },
    },
  },
  {
    id: 'croagh_patrick',
    title: 'Croagh Patrick',
    shortTitle: 'Croagh Patrick',
    badgeTitle: 'Harvest Weigher',
    eraLabel: 'Bonus Side Quest · Clew Bay Summit',
    mapPin: { x: 21.0, y: 41.8 },
    cardIntro:
      'Every late summer during Lughnasadh, families climbed high ridges overlooking Clew Bay to share golden harvest grain and celebrate the sunny year!',
    puzzlePrompt:
      'Combine the stone weights (1, 2, 4, and 5) to balance the 7-unit harvest grain basket evenly!',
    puzzleSuccessMessage: 'The harvest scales balance perfectly at 7! Badge earned!',
    panorama: {
      stopId: 1,
      imageSrc: assetUrl('src/assets/images/pano_croagh_patrick_1797723494049.jpg'),
      imageAlt:
        'Golden late-summer watercolor panorama from Croagh Patrick overlooking Clew Bay and its tiny emerald islands with harvest baskets of wheat and a glowing hearth fire.',
      sceneHint: 'Look out over Clew Bay! Tap all 3 glowing spots.',
      initialCenterPct: 50,
      hotspots: [
        {
          id: 'cp_baskets',
          x: 14,
          y: 71,
          title: 'Lughnasadh Harvest Baskets',
          fact: 'Lughnasadh was Ireland’s joyful harvest festival! Families gathered fresh wheat, oats, and sweet wild berries in woven wicker baskets.',
        },
        {
          id: 'cp_bay',
          x: 50,
          y: 42,
          title: 'Clew Bay’s Green Islands',
          fact: 'Local folklore says there is one tiny green island in Clew Bay for every single day of the year—over 365 rounded grassy islands!',
        },
        {
          id: 'cp_fire',
          x: 83,
          y: 72,
          title: 'Summit Hearth & Cairn',
          fact: 'Ancient hikers piled smooth stones into hilltop cairns and warmed up beside crackling fires as the late-summer sun glittered on the bay.',
        },
      ],
      stepForward: {
        x: 35,
        y: 64,
        label: 'Step Forward to Puzzle',
      },
    },
  },
  {
    id: 'rock_cashel',
    title: 'Rock of Cashel',
    shortTitle: 'Rock of Cashel',
    badgeTitle: 'Munster Trader',
    eraLabel: 'Bonus Side Quest · Iron Age Hillfort',
    mapPin: { x: 63.0, y: 69.2 },
    cardIntro:
      'Long before medieval castles stood here, the Rock of Cashel was a proud Iron Age stronghold perched on a dramatic limestone cliff above Munster’s green plains!',
    puzzlePrompt:
      'Use the Celtic trade rules to pick goods worth EXACTLY 7 sheep for the King of Munster’s tribute!',
    puzzleSuccessMessage: 'The King accepts your fair Celtic trade! Badge earned!',
    panorama: {
      stopId: 1,
      imageSrc: assetUrl('src/assets/images/pano_rock_cashel_1797723495469.jpg'),
      imageAlt:
        'Watercolor panorama of the ancient Iron Age timber-and-stone hillfort at the Rock of Cashel featuring wooden palisades, a thatched royal hall, trade carts, a standing stone, and fluttering green and gold banners overlooking green Munster plains.',
      sceneHint: 'Look around the Iron Age hillfort! Tap all 3 glowing spots.',
      initialCenterPct: 50,
      hotspots: [
        {
          id: 'rc_gate',
          x: 16,
          y: 54,
          title: 'Timber Palisade & Trade Carts',
          fact: 'Long ago, sturdy sharpened wooden walls ringed the cliff edge while merchants rolled wooden carts packed with grain, wool, and bronze inside!',
        },
        {
          id: 'rc_hall',
          x: 38,
          y: 35,
          title: 'Chieftain’s Thatched Hall',
          fact: 'The early Kings of Munster ruled from timber halls atop this steep limestone rock, trading cattle, shiny bronze torcs, and woven cloaks.',
        },
        {
          id: 'rc_stone',
          x: 56,
          y: 45,
          title: 'Standing Stone & Royal Banners',
          fact: 'High above the plains, colourful banners fluttered beside ancient standing stones so travellers could spot the royal hillfort from miles away!',
        },
      ],
      stepForward: {
        x: 44,
        y: 62,
        label: 'Step Forward to Puzzle',
      },
    },
  },
];

export function getBonusById(id: BonusId): BonusSiteData {
  return BONUS_SITES.find((b) => b.id === id) ?? BONUS_SITES[0];
}
