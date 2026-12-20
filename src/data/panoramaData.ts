import { StopId } from '../types/game';
import { assetUrl } from '../utils/assetUrl';

export interface PanoramaHotspot {
  id: string;
  x: number; // percentage of image width (0-100)
  y: number; // percentage of image height (0-100)
  title: string;
  fact: string;
}

export interface PanoramaSceneData {
  stopId: StopId;
  imageSrc: string;
  imageAlt: string;
  sceneHint: string;
  /** Starting pan focus (% of primary image width, 50 = center) */
  initialCenterPct: number;
  hotspots: PanoramaHotspot[];
  stepForward: {
    x: number;
    y: number;
    label: string;
  };
}

export const PANORAMA_SCENES: Record<StopId, PanoramaSceneData> = {
  1: {
    stopId: 1,
    imageSrc: assetUrl('src/assets/images/pano_roundhouse_1797723128936.jpg'),
    imageAlt:
      'Watercolor panorama inside an Ancient Celtic roundhouse showing clay pots, a bronze cauldron hanging over a fire pit, a thatched straw roof, a Celtic shield, and a wooden bench.',
    sceneHint: 'Look around inside the roundhouse! Tap all 3 glowing spots.',
    initialCenterPct: 50,
    hotspots: [
      {
        id: 'pots',
        x: 19,
        y: 70,
        title: 'Grain Sacks & Clay Pots',
        fact: 'Celtic farmers grew barley and wheat nearby. They stored grain, flour, and wild honey inside woven sacks and handmade clay pots to last all winter!',
      },
      {
        id: 'cauldron',
        x: 50,
        y: 59,
        title: 'Hanging Bronze Cauldron',
        fact: 'A warm fire burned day and night in the middle of the house. Families cooked tasty oats and stew inside a heavy bronze cauldron hung right over the flames!',
      },
      {
        id: 'shield',
        x: 79,
        y: 61,
        title: 'Painted Celtic Shield',
        fact: 'Beside the oak door sits a swirling painted wooden shield. Celts loved decorating everyday gear with curved spirals, leaf patterns, and bright natural dyes!',
      },
    ],
    stepForward: {
      x: 70,
      y: 52,
      label: 'Step Forward to Challenge',
    },
  },
  2: {
    stopId: 2,
    imageSrc: assetUrl('src/assets/images/pano_druids_gate_1797723131519.jpg'),
    imageAlt:
      'Watercolor panorama of a sunlit misty ancient oak forest with glowing cyan Ogham carvings on a mossy stone archway trilithon.',
    sceneHint: 'Look around the misty oak forest! Tap all 3 glowing spots.',
    initialCenterPct: 50,
    hotspots: [
      {
        id: 'oak',
        x: 19,
        y: 41,
        title: 'Ancient Oak Tree',
        fact: 'Druids treasured quiet oak groves. The Irish word for oak is "duir", and many letters in Ireland’s oldest alphabet were named after trees!',
      },
      {
        id: 'ogham_arch',
        x: 42,
        y: 50,
        title: 'Glowing Ogham Carvings',
        fact: 'Ogham used straight carved lines along stone edges. Readers started at the bottom of a pillar and read every letter straight UP to the top!',
      },
      {
        id: 'marker',
        x: 88,
        y: 67,
        title: 'Standing Ogham Stone',
        fact: 'Druids were the wise teachers, healers, and storytellers of Celtic Ireland. They could remember hundreds of poems and star charts by heart!',
      },
    ],
    stepForward: {
      x: 50,
      y: 61,
      label: 'Step Forward to Challenge',
    },
  },
  3: {
    stopId: 3,
    imageSrc: assetUrl('src/assets/images/pano_hill_tara_1797723133098.jpg'),
    imageAlt:
      'Watercolor panorama on the grassy mounds of the Hill of Tara with a winding stone path up to the Lia Fáil standing stone, green banners, and a stone circle.',
    sceneHint: 'Look across the Hill of Tara! Tap all 3 glowing spots.',
    initialCenterPct: 50,
    hotspots: [
      {
        id: 'mounds',
        x: 27,
        y: 57,
        title: 'Ring-Ditch Mounds',
        fact: 'Ancient builders shaped wide grassy banks and ring-ditches right across Tara. Families and chiefs gathered here for great seasonal feasts!',
      },
      {
        id: 'lia_fail',
        x: 50,
        y: 45,
        title: 'The Lia Fáil (Stone of Destiny)',
        fact: 'Legend says this tall standing stone roared with joy whenever the true High King of Ireland stood beside it beneath the green royal banners!',
      },
      {
        id: 'stone_circle',
        x: 78,
        y: 69,
        title: 'Circle of Standing Stones',
        fact: 'From Tara’s windy hilltop you can see green valleys stretching far away. Chiefs travelled from all across Ireland to meet and make fair laws here!',
      },
    ],
    stepForward: {
      x: 51,
      y: 69,
      label: 'Step Forward to Challenge',
    },
  },
  4: {
    stopId: 4,
    imageSrc: assetUrl('src/assets/images/pano_newgrange_1797723133868.jpg'),
    imageAlt:
      'Watercolor panorama of Newgrange passage tomb with its white quartz wall, carved triple-spiral entrance curbstone, mossy kerbstones, and a golden Winter Solstice sunbeam shining through the roof-box.',
    sceneHint: 'Look around Newgrange at sunrise! Tap all 3 glowing spots.',
    initialCenterPct: 50,
    hotspots: [
      {
        id: 'curbstone',
        x: 24,
        y: 72,
        title: 'Carved Spiral Entrance Stone',
        fact: 'Builders carved swirling triple spirals into this giant stone over 5,000 years ago—even older than the Great Pyramids of Egypt!',
      },
      {
        id: 'roofbox',
        x: 52,
        y: 22,
        title: 'Roof-Box Sunbeam Shaft',
        fact: 'Every year on December 21st (the Winter Solstice), the rising sun shines straight through this special roof-box to light up the dark chamber for 17 minutes!',
      },
      {
        id: 'kerbstones',
        x: 79,
        y: 66,
        title: 'Mossy Standing Kerbstones',
        fact: 'A ring of 97 huge stones holds up Newgrange’s grassy mound and gleaming white quartz wall—and the inside stays dry even in heavy Irish rain!',
      },
    ],
    stepForward: {
      x: 49,
      y: 62,
      label: 'Step Forward to Challenge',
    },
  },
  5: {
    stopId: 5,
    imageSrc: assetUrl('src/assets/images/pano_giants_causeway_1797723134381.jpg'),
    imageAlt:
      'Watercolor panorama of the Giant’s Causeway showing towering grassy sea cliffs, rolling foaming waves, interlocking hexagonal dark grey basalt columns, and misty distant headlands.',
    sceneHint: 'Look out across the Causeway coast! Tap all 3 glowing spots.',
    initialCenterPct: 50,
    hotspots: [
      {
        id: 'cliffs',
        x: 18,
        y: 28,
        title: 'Coastal Cliffs & Waves',
        fact: 'Crashing Atlantic waves roll right up against Ireland’s northern cliffs, carving dramatic headlands and splashing mist high into the salty air!',
      },
      {
        id: 'columns',
        x: 58,
        y: 80,
        title: 'Hexagonal Basalt Columns',
        fact: 'About 40,000 stone columns pack together like honeycomb! Hot melted lava cooled slowly 60 million years ago and cracked into neat 6-sided pillars.',
      },
      {
        id: 'headlands',
        x: 86,
        y: 19,
        title: 'Fionn’s Sea Legend',
        fact: 'An old Irish legend says the giant Fionn mac Cumhaill built this giant stepping-stone bridge across the water toward the misty cliffs of Scotland!',
      },
    ],
    stepForward: {
      x: 47,
      y: 53,
      label: 'Step Forward to Challenge',
    },
  },
};
