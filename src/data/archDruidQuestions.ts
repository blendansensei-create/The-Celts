// Historical knowledge question pool for the Final Knowledge Boss:
// "The Arch-Druid of Ancient Éire" — drawn directly from facts read across all 12 locations.

export interface ArchDruidQuestion {
  id: string;
  locationLabel: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  factExplanation: string;
}

export const ARCH_DRUID_QUESTIONS: ArchDruidQuestion[] = [
  {
    id: 'newgrange_solstice',
    locationLabel: 'Newgrange',
    question:
      'On which special day of the year does the rising sun shine straight through Newgrange’s roof-box into the inner chamber?',
    options: [
      'The Winter Solstice on 21 December',
      'The Summer Solstice on 21 June',
      'Bealtaine Morning on 1 May',
      'St. Patrick’s Day on 17 March',
    ],
    correctIndex: 0,
    factExplanation:
      'Over 5,000 years ago, builders aligned Newgrange with the Winter Solstice on 21 December so dawn sunlight fills the chamber for 17 minutes.',
  },
  {
    id: 'bronze_alloy',
    locationLabel: 'Celtic Craftsmanship',
    question:
      'Which two metals did ancient Irish metalworkers melt and mix together to make strong Bronze tools and cauldrons?',
    options: [
      'Gold and Silver',
      'Copper and Tin',
      'Iron and Quartz',
      'Lead and Granite',
    ],
    correctIndex: 1,
    factExplanation:
      'Bronze Age craftspeople discovered that mixing melted Copper and Tin creates Bronze — much harder and stronger than copper alone!',
  },
  {
    id: 'celtic_diet_oats',
    locationLabel: 'The Roundhouse',
    question:
      'Inside an Iron Age Celtic roundhouse cauldron, families cooked stews with oats and barley. Which everyday modern food did the Ancient Celts NOT have?',
    options: [
      'Oats for porridge',
      'Barley bread',
      'Potatoes',
      'Wild berries and honey',
    ],
    correctIndex: 2,
    factExplanation:
      'Ancient Celts ate oats, barley, dairy, and stew — potatoes came from South America and did not arrive in Ireland until over 1,000 years later!',
  },
  {
    id: 'queen_medb_rathcroghan',
    locationLabel: 'Rathcroghan',
    question:
      'Rathcroghan in Connacht was the famous royal stronghold of which legendary Irish warrior queen?',
    options: [
      'Queen Macha of Ulster',
      'Queen Medb (Maeve)',
      'Queen Boudica',
      'Queen Brigid',
    ],
    correctIndex: 1,
    factExplanation:
      'Rathcroghan was the royal seat of Queen Medb of Connacht, famous from the epic tale of the Cattle Raid of Cooley (Táin Bó Cúailnge).',
  },
  {
    id: 'samhain_cave_of_cats',
    locationLabel: 'Cave of the Cats',
    question:
      'Ancient Celts believed Oweynagat (the Cave of the Cats) was a gateway to the Otherworld during which festival — the ancient origin of Halloween?',
    options: [
      'Bealtaine',
      'Lughnasadh',
      'Imbolc',
      'Samhain',
    ],
    correctIndex: 3,
    factExplanation:
      'Samhain marked the end of the harvest and the dark half of the year — Celts believed the Cave of the Cats opened to the Otherworld on Samhain night!',
  },
  {
    id: 'grianan_ui_neill',
    locationLabel: 'Grianán of Aileach',
    question:
      'Which royal dynasty ruled from Grianán of Aileach, the mighty circular dry-stone hilltop fort in Donegal?',
    options: [
      'The Northern Uí Néill',
      'The Kings of Munster',
      'The Vikings of Dublin',
      'The Norman Earls',
    ],
    correctIndex: 0,
    factExplanation:
      'Grianán of Aileach was a dry-stone hilltop cashel with walls over 4 metres thick, serving as the royal stronghold of the Northern Uí Néill.',
  },
  {
    id: 'uisneach_bealtaine',
    locationLabel: 'Hill of Uisneach',
    question:
      'Beside the Cat Stone at Ireland’s ancient centre (Hill of Uisneach), great bonfires were lit every May for which festival?',
    options: [
      'Samhain',
      'Bealtaine',
      'Winter Solstice',
      'Lughnasadh',
    ],
    correctIndex: 1,
    factExplanation:
      'Every May, Bealtaine fires were kindled on the Hill of Uisneach beside the Cat Stone (Aill na Míreann) to welcome summer across Ireland.',
  },
  {
    id: 'navan_emain_macha',
    locationLabel: 'Navan Fort',
    question:
      'Navan Fort (Emain Macha) was the ancient royal capital of Ulster and the legendary home of which band of warriors?',
    options: [
      'The Red Branch Knights',
      'The Stone Sentinels',
      'The Sea Voyagers of Aran',
      'The Golden Smiths of Tara',
    ],
    correctIndex: 0,
    factExplanation:
      'Emain Macha (Navan Fort) was the ancient capital of Ulster and the famed gathering hall of the brave Red Branch Knights.',
  },
  {
    id: 'tara_lia_fail',
    locationLabel: 'Hill of Tara',
    question:
      'According to ancient legend, what happened when the true High King of Ireland touched the Lia Fáil (Stone of Destiny) on the Hill of Tara?',
    options: [
      'It turned into solid gold',
      'It let out a mighty roar',
      'It floated into the clouds',
      'It split cleanly in two',
    ],
    correctIndex: 1,
    factExplanation:
      'Legend tells that the Lia Fáil (Stone of Destiny) at Tara roared aloud with joy whenever the rightful High King of Ireland stood beside it!',
  },
  {
    id: 'ogham_script',
    locationLabel: "Druid's Gate & Cashel",
    question:
      'How was Ogham — Ireland’s earliest written alphabet — carved and read on ancient standing stones?',
    options: [
      'Painted in red ink from right to left',
      'Carved as notch strokes along stone edges, read from bottom to top',
      'Pressed into clay tablets using bronze stamps',
      'Woven into sheep wool cloaks',
    ],
    correctIndex: 1,
    factExplanation:
      'Ogham used grouped notches carved along the vertical edge of standing stones, named after sacred trees and read from the bottom to the top!',
  },
  {
    id: 'croagh_patrick_lughnasadh',
    locationLabel: 'Croagh Patrick',
    question:
      'Before St. Patrick fasted there for 40 days, ancient Celts called Croagh Patrick "Cruachán Aigle" and climbed it for which harvest festival?',
    options: [
      'Lughnasadh',
      'Imbolc',
      'Samhain',
      'Midwinter',
    ],
    correctIndex: 0,
    factExplanation:
      'Ancient Celts climbed Cruachán Aigle every summer to celebrate Lughnasadh, the great harvest festival honouring the god Lugh.',
  },
  {
    id: 'roundhouse_thatch',
    locationLabel: 'The Roundhouse',
    question:
      'How did smoke from the central hearth fire escape a Celtic roundhouse?',
    options: [
      'Through a tall brick chimney',
      'Through an iron stove pipe',
      'It drifted up through the thatched roof, keeping insects away',
      'Celts never lit fires indoors',
    ],
    correctIndex: 2,
    factExplanation:
      'Celtic roundhouses had no chimneys! Smoke rose gently through the conical straw thatch, keeping the roof dry and driving out insects.',
  },
];

export interface ShuffledArchDruidQuestion {
  id: string;
  locationLabel: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  factExplanation: string;
}

/** Returns a freshly shuffled deck of questions with shuffled answer positions */
export function buildShuffledArchDruidDeck(): ShuffledArchDruidQuestion[] {
  const copy = [...ARCH_DRUID_QUESTIONS];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }

  return copy.map((q) => {
    const indexed = q.options.map((text, idx) => ({
      text,
      isCorrect: idx === q.correctIndex,
    }));
    for (let i = indexed.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indexed[i], indexed[j]] = [indexed[j], indexed[i]];
    }
    return {
      id: q.id,
      locationLabel: q.locationLabel,
      question: q.question,
      options: [
        indexed[0].text,
        indexed[1].text,
        indexed[2].text,
        indexed[3].text,
      ],
      correctIndex: indexed.findIndex((item) => item.isCorrect),
      factExplanation: q.factExplanation,
    };
  });
}
