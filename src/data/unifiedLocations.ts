import { RpgLocationId } from '../components/rpg/rpgData';
import { MapPoint } from '../types/game';
import { assetUrl } from '../utils/assetUrl';

export interface UnifiedLocation {
  id: RpgLocationId;
  number: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
  title: string;
  shortTitle: string;
  eraLabel: string;
  lookoutBlurb: string;
  relicId: string;
  relicName: string;
  hasBoss: boolean;
  /** Pin position (% coordinates aligned to the painted landmark on the Ancient Éire map) */
  mapPin: MapPoint;
  /** Where the pixel-art Celtic explorer sprite stands when stationed at this location */
  standAt: MapPoint;
  /** Illustrated Irish scenery artwork for the bounded Widescreen Scenic Lookout */
  sceneImageSrc: string;
  sceneImageAlt: string;
}

export const UNIFIED_LOCATIONS: UnifiedLocation[] = [
  {
    id: 'roundhouse',
    number: 1,
    title: '1. The Roundhouse',
    shortTitle: 'The Roundhouse',
    eraLabel: 'Iron Age Farm · ~2,200 Years Ago',
    lookoutBlurb:
      'Step inside a warm thatched Celtic roundhouse where families gathered around a central peat hearth fire.',
    relicId: 'hearth_cauldron',
    relicName: 'Hearth Cauldron',
    hasBoss: false,
    mapPin: { x: 35.0, y: 78.5 },
    standAt: { x: 43.2, y: 77.2 },
    sceneImageSrc: assetUrl('src/assets/images/pano_roundhouse_1797723128936.jpg'),
    sceneImageAlt:
      'Watercolor interior of an Ancient Celtic roundhouse with clay pots, hanging bronze cauldron over a hearth fire, thatched roof, and painted shield.',
  },
  {
    id: 'druids_gate',
    number: 2,
    title: "2. The Druid's Gate",
    shortTitle: "The Druid's Gate",
    eraLabel: 'Sacred Oak Grove · ~2,000 Years Ago',
    lookoutBlurb:
      'Enter the misty oak grove where wise Celtic Druids carved Ireland’s ancient Ogham tree alphabet into standing stones.',
    relicId: 'ogham_oak_staff',
    relicName: 'Ogham Oak Staff',
    hasBoss: false,
    mapPin: { x: 35.8, y: 46.8 },
    standAt: { x: 35.8, y: 49.4 },
    sceneImageSrc: assetUrl('src/assets/images/pano_druids_gate_1797723131519.jpg'),
    sceneImageAlt:
      'Watercolor view of a sunlit misty ancient oak forest with glowing Ogham carvings on a mossy stone archway.',
  },
  {
    id: 'hill_of_tara',
    number: 3,
    title: '3. The Hill of Tara',
    shortTitle: 'The Hill of Tara',
    eraLabel: 'Seat of the High Kings · ~1,800 Years Ago',
    lookoutBlurb:
      'Look out across the green ringforts of Tara, where Ireland’s High Kings met beside the legendary Lia Fáil standing stone.',
    relicId: 'golden_torc_tara',
    relicName: 'Golden Torc of Tara',
    hasBoss: false,
    mapPin: { x: 64.8, y: 48.2 },
    standAt: { x: 64.8, y: 50.6 },
    sceneImageSrc: assetUrl('src/assets/images/pano_hill_tara_1797723133098.jpg'),
    sceneImageAlt:
      'Watercolor view of the grassy mounds of the Hill of Tara with the Lia Fáil standing stone, green banners, and stone circle.',
  },
  {
    id: 'newgrange',
    number: 4,
    title: '4. Newgrange',
    shortTitle: 'Newgrange',
    eraLabel: 'Passage Tomb · ~5,200 Years Ago',
    lookoutBlurb:
      'Older than the Pyramids! Each Winter Solstice sunrise sends a golden beam through Newgrange’s roof-box into its dark chamber.',
    relicId: 'solstice_sunstone',
    relicName: 'Solstice Sunstone',
    hasBoss: false,
    mapPin: { x: 67.5, y: 36.8 },
    standAt: { x: 67.5, y: 38.8 },
    sceneImageSrc: assetUrl('src/assets/images/pano_newgrange_1797723133868.jpg'),
    sceneImageAlt:
      'Watercolor view of Newgrange passage tomb with its white quartz wall, spiral curbstone, and golden Winter Solstice sunbeam.',
  },
  {
    id: 'causeway',
    number: 5,
    title: "5. Giant's Causeway",
    shortTitle: "Giant's Causeway",
    eraLabel: 'Antrim Coast · Boss Trial',
    lookoutBlurb:
      'Forty thousand six-sided basalt columns stride into the North Channel—where legend says Fionn mac Cumhaill faced Benandonner!',
    relicId: 'basalt_hammer',
    relicName: 'Basalt Hammer',
    hasBoss: true,
    mapPin: { x: 72.5, y: 21.0 },
    standAt: { x: 72.5, y: 23.0 },
    sceneImageSrc: assetUrl('src/assets/images/pano_giants_causeway_1797723134381.jpg'),
    sceneImageAlt:
      'Watercolor view of the Giant’s Causeway with dramatic grassy cliffs, rolling ocean waves, and hexagonal basalt columns.',
  },
  {
    id: 'navan',
    number: 6,
    title: '6. Navan Fort',
    shortTitle: 'Navan Fort',
    eraLabel: 'Emain Macha · Memory Sanctuary',
    lookoutBlurb:
      'Ancient royal capital of Ulster and home of the Red Branch Knights—test your memory at the great timber ringfort’s Memory Altar!',
    relicId: 'red_branch_shield',
    relicName: 'Red Branch Shield',
    hasBoss: false,
    mapPin: { x: 55.6, y: 32.3 },
    standAt: { x: 55.6, y: 34.4 },
    sceneImageSrc: assetUrl('src/assets/images/pano_navan_fort_1797723252249.jpg'),
    sceneImageAlt:
      'Watercolor interior of the great timber ceremonial hall of Navan Fort with painted round shields, spears, hearth fire, and Celtic banners.',
  },
  {
    id: 'dun',
    number: 7,
    title: '7. Dún Aonghasa',
    shortTitle: 'Dún Aonghasa',
    eraLabel: 'Aran Islands · Atlantic Cliff Fort',
    lookoutBlurb:
      'Perched atop a sheer 100-metre Atlantic cliff, this mortar-free stone ringfort guarded the western seas with jagged stone defenses.',
    relicId: 'aran_sea_cloak',
    relicName: 'Aran Sea Cloak',
    hasBoss: false,
    mapPin: { x: 19.3, y: 52.8 },
    standAt: { x: 22.8, y: 53.6 },
    sceneImageSrc: assetUrl('src/assets/images/pano_dun_aonghasa_1797723253258.jpg'),
    sceneImageAlt:
      'Watercolor view of Dún Aonghasa dry-stone fort perched above sheer Atlantic Ocean cliffs with jagged limestone defense stones.',
  },
  {
    id: 'uisneach',
    number: 8,
    title: '8. Hill of Uisneach',
    shortTitle: 'Hill of Uisneach',
    eraLabel: 'Centre of Ireland · Bealtaine Fires',
    lookoutBlurb:
      'At the ancient heart of Ireland stands the Catstone, where the great Bealtaine fires were lit each May across the provinces.',
    relicId: 'bealtaine_torch',
    relicName: 'Bealtaine Torch',
    hasBoss: false,
    mapPin: { x: 60.0, y: 59.8 },
    standAt: { x: 60.0, y: 61.8 },
    sceneImageSrc: assetUrl('src/assets/images/pano_hill_uisneach_1797723253863.jpg'),
    sceneImageAlt:
      'Watercolor twilight view atop the Hill of Uisneach showing the Bealtaine bonfire, Catstone boulder, and distant signal fires.',
  },
  {
    id: 'rathcroghan',
    number: 9,
    title: '9. Rathcroghan',
    shortTitle: 'Rathcroghan',
    eraLabel: 'Cave of the Cats · Boss Trial',
    lookoutBlurb:
      'Beneath the misty Connacht mounds of Queen Medb lies Oweynagat—the Cave of the Cats, legendary Samhain gateway of ancient Ireland.',
    relicId: 'samhain_lantern',
    relicName: 'Samhain Lantern',
    hasBoss: true,
    mapPin: { x: 45.0, y: 54.8 },
    standAt: { x: 45.0, y: 57.0 },
    sceneImageSrc: assetUrl('src/assets/images/pano_rathcroghan_1797723254121.jpg'),
    sceneImageAlt:
      'Watercolor dusk view of the misty green royal mounds of Rathcroghan with the stone cleft entrance to the Cave of the Cats.',
  },
  {
    id: 'grianan',
    number: 10,
    title: '10. Grianán of Aileach',
    shortTitle: 'Grianán of Aileach',
    eraLabel: 'Donegal · Concentric Stone Cashel',
    lookoutBlurb:
      'High above Lough Swilly and Lough Foyle rises this mighty circular dry-stone hilltop fort with terraced stone walkways.',
    relicId: 'aileach_sun_brooch',
    relicName: 'Aileach Sun Brooch',
    hasBoss: false,
    mapPin: { x: 49.5, y: 25.0 },
    standAt: { x: 49.5, y: 27.2 },
    sceneImageSrc: assetUrl('src/assets/images/pano_grianan_aileach_1797723493213.jpg'),
    sceneImageAlt:
      'Watercolor view inside the circular dry-stone cashel of Grianán of Aileach looking out across the Donegal sea loughs.',
  },
  {
    id: 'croagh',
    number: 11,
    title: '11. Croagh Patrick',
    shortTitle: 'Croagh Patrick',
    eraLabel: 'Clew Bay · Lughnasadh Mountain',
    lookoutBlurb:
      'Climb the ancient harvest mountain overlooking Clew Bay and its 365 green islands to face the Summit Hermit’s trial!',
    relicId: 'lughnasadh_spear',
    relicName: 'Lughnasadh Spear',
    hasBoss: false,
    mapPin: { x: 21.0, y: 41.8 },
    standAt: { x: 24.0, y: 42.8 },
    sceneImageSrc: assetUrl('src/assets/images/pano_croagh_patrick_1797723494049.jpg'),
    sceneImageAlt:
      'Golden late-summer watercolor view from Croagh Patrick overlooking Clew Bay, emerald islands, and harvest grain baskets.',
  },
  {
    id: 'cashel',
    number: 12,
    title: '12. Rock of Cashel',
    shortTitle: 'Rock of Cashel',
    eraLabel: 'Munster Stronghold · Ogham Vault',
    lookoutBlurb:
      'High atop a dramatic limestone cliff above Munster’s Golden Vale lies the ruined cathedral courtyard and its Ogham-locked Relic Vault!',
    relicId: 'cashel_high_cross',
    relicName: 'Cashel High Cross',
    hasBoss: false,
    mapPin: { x: 63.0, y: 69.2 },
    standAt: { x: 63.0, y: 71.2 },
    sceneImageSrc: assetUrl('src/assets/images/pano_rock_cashel_1797723495469.jpg'),
    sceneImageAlt:
      'Watercolor view of the ancient hillfort atop the Rock of Cashel with timber palisades, thatched hall, standing stone, and banners.',
  },
];

export function getUnifiedLocation(id: RpgLocationId): UnifiedLocation {
  return UNIFIED_LOCATIONS.find((l) => l.id === id) ?? UNIFIED_LOCATIONS[0];
}
