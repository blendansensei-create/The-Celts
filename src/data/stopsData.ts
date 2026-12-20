import { StopData } from '../types/game';
import { assetUrl } from '../utils/assetUrl';

export const MAP_IMAGE_SRC = assetUrl('assets/aistudio/1797722029470_c21d8d47.jpg');

export const STOPS: StopData[] = [
  {
    id: 1,
    title: '1. The Roundhouse',
    shortTitle: 'Roundhouse',
    badgeTitle: 'Home Builder',
    eraLabel: 'Iron Age Farm · ~2,200 Years Ago',
    hotspot: { x: 35.0, y: 78.5 },
    ringWidthPct: 22,
    ringHeightPct: 12,
    standAt: { x: 43.2, y: 77.2 },
    intro:
      'Long ago in Ireland, Celtic families lived together in cosy round houses made from wood, mud, and straw. A crackling fire burned in the middle to keep everyone warm!',
    funFact:
      'There were no chimneys! Smoke floated slowly up through the tall straw roof and kept the wooden beams dry.',
    activityPrompt:
      'Tap or drag the 3 right building parts onto the roundhouse frame.',
    miniGame: 'roundhouse',
    quizQuestion: 'What kept the Celtic roundhouse roof snug and dry?',
    quizSuccessMessage: 'Brilliant! Thick straw thatch shed the Irish rain!',
    quizOptions: [
      {
        id: 'straw',
        label: 'A thick straw thatch roof',
        isCorrect: true,
        hint: 'Yes! Bundled straw kept out wind and rain.',
      },
      {
        id: 'glass',
        label: 'Big sheets of clear glass',
        isCorrect: false,
        hint: 'Not quite! Celts did not build roofs from glass. Think about plants from the farm.',
      },
      {
        id: 'plastic',
        label: 'Blue plastic tarps',
        isCorrect: false,
        hint: 'Plastic was not invented yet! Try something natural from the fields.',
      },
    ],
    pathFromPrev: [],
  },
  {
    id: 2,
    title: "2. The Druid's Gate",
    shortTitle: "Druid's Gate",
    badgeTitle: 'Ogham Reader',
    eraLabel: 'Sacred Forest · ~2,000 Years Ago',
    hotspot: { x: 35.8, y: 46.8 },
    ringWidthPct: 19,
    ringHeightPct: 11,
    standAt: { x: 35.8, y: 49.4 },
    intro:
      'Druids were the wise teachers, healers, and storytellers of Ancient Ireland. They studied the stars, oak trees, and carved a secret line alphabet called Ogham onto standing stones.',
    funFact:
      'Ogham is read from the bottom of a stone UP to the top! Many of its letters are named after Irish trees like oak, birch, and hazel.',
    activityPrompt:
      'Tap or drag each Celtic nature token onto its matching carved Ogham stone.',
    miniGame: 'druids_gate',
    quizQuestion: 'Who were the wise teachers and storytellers of Celtic Ireland?',
    quizSuccessMessage: 'Well done! Druids remembered stories and studied nature!',
    quizOptions: [
      {
        id: 'druids',
        label: 'The Druids',
        isCorrect: true,
        hint: 'Spot on! Druids were teachers, judges, and healers.',
      },
      {
        id: 'pilots',
        label: 'Aeroplane pilots',
        isCorrect: false,
        hint: 'Aeroplanes came thousands of years later! Look at the name of this forest gate.',
      },
      {
        id: 'robots',
        label: 'Clockwork robots',
        isCorrect: false,
        hint: 'No robots in Ancient Éire! Try the wise people who gathered under oak trees.',
      },
    ],
    // Traces the painted dotted stone path north from Roundhouse past the sheep to Druid's Gate
    pathFromPrev: [
      { x: 43.2, y: 77.2 },
      { x: 46.0, y: 74.6 },
      { x: 44.5, y: 72.0 },
      { x: 41.2, y: 70.0 },
      { x: 37.6, y: 68.8 },
      { x: 34.8, y: 67.2 },
      { x: 35.4, y: 64.5 },
      { x: 36.8, y: 61.5 },
      { x: 37.8, y: 58.6 },
      { x: 38.2, y: 55.6 },
      { x: 37.2, y: 52.8 },
      { x: 35.8, y: 49.4 },
    ],
  },
  {
    id: 3,
    title: '3. The Hill of Tara',
    shortTitle: 'Hill of Tara',
    badgeTitle: 'Royal Helper',
    eraLabel: 'Seat of Kings · ~1,800 Years Ago',
    hotspot: { x: 64.8, y: 48.2 },
    ringWidthPct: 21,
    ringHeightPct: 11,
    standAt: { x: 64.8, y: 50.6 },
    intro:
      'The green Hill of Tara was the famous meeting place of Ireland’s High Kings! Chiefs travelled from all across the island for great feasts, harp music, and important decisions.',
    funFact:
      'Celtic kings and queens loved shiny gold jewellery called a torc—a twisted necklace worn around the neck on special days!',
    activityPrompt:
      'Tap or drag the 3 royal Celtic treasures into the High King’s feast chest.',
    miniGame: 'hill_of_tara',
    quizQuestion: 'What shiny twisted necklace did Celtic royalty wear?',
    quizSuccessMessage: 'Wonderful! A golden torc showed great honour and skill!',
    quizOptions: [
      {
        id: 'torc',
        label: 'A golden torc',
        isCorrect: true,
        hint: 'Yes! Master goldsmiths twisted gold into beautiful torcs.',
      },
      {
        id: 'scarf',
        label: 'A zippered rain jacket',
        isCorrect: false,
        hint: 'Zippers did not exist yet! Think of something twisted from gold.',
      },
      {
        id: 'watch',
        label: 'A digital wristwatch',
        isCorrect: false,
        hint: 'No batteries in Ancient Ireland! Try the famous shiny necklace.',
      },
    ],
    // Curves past Rathcroghan and across the river stepping stone to Hill of Tara
    pathFromPrev: [
      { x: 35.8, y: 49.4 },
      { x: 36.8, y: 51.8 },
      { x: 39.8, y: 52.8 },
      { x: 43.8, y: 53.0 },
      { x: 47.8, y: 53.0 },
      { x: 51.2, y: 52.8 },
      { x: 53.8, y: 51.2 },
      { x: 56.8, y: 50.6 },
      { x: 60.8, y: 50.6 },
      { x: 64.8, y: 50.6 },
    ],
  },
  {
    id: 4,
    title: '4. Newgrange',
    shortTitle: 'Newgrange',
    badgeTitle: 'Sun Watcher',
    eraLabel: 'Ancient Tomb · ~5,200 Years Ago',
    hotspot: { x: 67.5, y: 36.8 },
    ringWidthPct: 22,
    ringHeightPct: 10.5,
    standAt: { x: 67.5, y: 38.8 },
    intro:
      'Newgrange is older than the Great Pyramids of Egypt! Its builders carefully placed a special stone roof-box above the doorway to catch the rising sun on the shortest day of winter.',
    funFact:
      'On 21st December each year, a single golden sunbeam shines straight inside the dark stone chamber for 17 magical minutes!',
    activityPrompt:
      'Move the Winter Solstice sun until its beam lights up the spiral stone inside Newgrange!',
    miniGame: 'newgrange',
    quizQuestion: 'When does the famous sunbeam shine straight into Newgrange?',
    quizSuccessMessage: 'Amazing! Every Winter Solstice sunrise lights the tomb!',
    quizOptions: [
      {
        id: 'solstice',
        label: 'Sunrise on the Winter Solstice',
        isCorrect: true,
        hint: 'That’s right! December 21st sunrise sends golden light inside.',
      },
      {
        id: 'midnight',
        label: 'Midnight during a snowstorm',
        isCorrect: false,
        hint: 'The sun isn’t shining at midnight! Think about sunrise in winter.',
      },
      {
        id: 'tuesday',
        label: 'Every Tuesday afternoon',
        isCorrect: false,
        hint: 'Only once a year! It happens on the shortest day of winter.',
      },
    ],
    // Follows the dotted stone curve east of Tara up to Newgrange
    pathFromPrev: [
      { x: 64.8, y: 50.6 },
      { x: 68.5, y: 51.6 },
      { x: 72.8, y: 51.4 },
      { x: 76.2, y: 49.0 },
      { x: 77.0, y: 46.0 },
      { x: 74.6, y: 43.2 },
      { x: 71.2, y: 41.2 },
      { x: 67.5, y: 38.8 },
    ],
  },
  {
    id: 5,
    title: "5. Giant's Causeway",
    shortTitle: 'Causeway',
    badgeTitle: 'Causeway Hero',
    eraLabel: 'Legend & Coast · ~60 Million Years Ago',
    hotspot: { x: 72.5, y: 21.0 },
    ringWidthPct: 21,
    ringHeightPct: 10.5,
    standAt: { x: 72.5, y: 23.0 },
    intro:
      'At the northern edge of Ireland stand about 40,000 interlocking stone columns shaped like hexagons! Irish legend says the giant Fionn mac Cumhaill built them to stride across the sea to Scotland.',
    funFact:
      'Scientists know the real magic too—hot melted rock (lava) cooled and cracked into neat six-sided stone pillars long before people arrived!',
    activityPrompt:
      'Tap or drag the basalt stepping stones in order from shortest (1) to tallest (4)!',
    miniGame: 'giants_causeway',
    quizQuestion: 'What shape are most of the stone pillars at the Giant’s Causeway?',
    quizSuccessMessage: 'You did it! Most pillars are neat six-sided hexagons!',
    quizOptions: [
      {
        id: 'hexagons',
        label: 'Six-sided hexagons',
        isCorrect: true,
        hint: 'Hooray! They fit together just like honeycomb!',
      },
      {
        id: 'stars',
        label: 'Fluffy triangle clouds',
        isCorrect: false,
        hint: 'Look closely at the flat tops of the stepping stones. Count the sides—there are 6!',
      },
      {
        id: 'balls',
        label: 'Round bouncy balls',
        isCorrect: false,
        hint: 'Round balls would roll away! These flat columns have 6 straight sides.',
      },
    ],
    // Curves past Lough Neagh north to Giant's Causeway
    pathFromPrev: [
      { x: 67.5, y: 38.8 },
      { x: 72.2, y: 38.4 },
      { x: 76.6, y: 37.2 },
      { x: 79.0, y: 34.4 },
      { x: 79.2, y: 31.2 },
      { x: 77.2, y: 28.8 },
      { x: 74.6, y: 26.8 },
      { x: 72.8, y: 24.8 },
      { x: 72.5, y: 23.0 },
    ],
  },
];

export function getStopById(id: number): StopData {
  return STOPS.find((s) => s.id === id) ?? STOPS[0];
}
