/**
 * Clean sans-serif reading font stack for all dialogue paragraphs,
 * stone tablets, historical briefings, and quiz questions.
 * Retro monospace is reserved strictly for short speaker headers, HUD labels, and buttons.
 */
export const DIALOGUE_BODY_FONT =
  "'Segoe UI', 'Inter', system-ui, -apple-system, BlinkMacSystemFont, sans-serif";

/**
 * Historical & Irish/Scottish proper nouns preserved in mixed-case formatting
 * when converting legacy ALL-CAPS dialogue strings to comfortable classroom reading text.
 */
const PROPER_NOUNS: Array<[RegExp, string]> = [
  // Multi-word Irish, Scottish & historical names first (longest matches first)
  [/\bst\.?\s*kieran['’]s primary school\b/gi, "St. Kieran's Primary School"],
  [/\barch-druid of ancient éire\b/gi, 'Arch-Druid of Ancient Éire'],
  [/\bgrianán of aileach\b/gi, 'Grianán of Aileach'],
  [/\bgiant['’]s causeway\b/gi, "Giant's Causeway"],
  [/\bfionn mac cumhaill\b/gi, 'Fionn mac Cumhaill'],
  [/\bred branch knights\b/gi, 'Red Branch Knights'],
  [/\bstone of destiny\b/gi, 'Stone of Destiny'],
  [/\bhill of uisneach\b/gi, 'Hill of Uisneach'],
  [/\bcave of the cats\b/gi, 'Cave of the Cats'],
  [/\bbrú na bóinne\b/gi, 'Brú na Bóinne'],
  [/\brock of cashel\b/gi, 'Rock of Cashel'],
  [/\bwinter solstice\b/gi, 'Winter Solstice'],
  [/\bcroagh patrick\b/gi, 'Croagh Patrick'],
  [/\bcruachán aigle\b/gi, 'Cruachán Aigle'],
  [/\bfingal['’]s cave\b/gi, "Fingal's Cave"],
  [/\bpeace stone altar\b/gi, 'Peace Stone Altar'],
  [/\bnorth channel\b/gi, 'North Channel'],
  [/\batlantic ocean\b/gi, 'Atlantic Ocean'],
  [/\bhill of tara\b/gi, 'Hill of Tara'],
  [/\bdún aonghasa\b/gi, 'Dún Aonghasa'],
  [/\baran islands\b/gi, 'Aran Islands'],
  [/\bdruid['’]s gate\b/gi, "Druid's Gate"],
  [/\bancient éire\b/gi, 'Ancient Éire'],
  [/\bsaint patrick\b/gi, 'Saint Patrick'],
  [/\bst\.\s*patrick\b/gi, 'St. Patrick'],
  [/\bchief conall\b/gi, 'Chief Conall'],
  [/\bqueen medb\b/gi, 'Queen Medb'],
  [/\bqueen maeve\b/gi, 'Queen Maeve'],
  [/\bemain macha\b/gi, 'Emain Macha'],
  [/\bcú chulainn\b/gi, 'Cú Chulainn'],
  [/\bceltic dash\b/gi, 'Celtic Dash'],
  [/\bbronze age\b/gi, 'Bronze Age'],
  [/\bstone age\b/gi, 'Stone Age'],
  [/\bnavan fort\b/gi, 'Navan Fort'],
  [/\bhigh kings\b/gi, 'High Kings'],
  [/\bhigh king\b/gi, 'High King'],
  [/\bdál riata\b/gi, 'Dál Riata'],
  [/\biron age\b/gi, 'Iron Age'],
  [/\bcat stone\b/gi, 'Cat Stone'],
  [/\blia fáil\b/gi, 'Lia Fáil'],
  [/\buí néill\b/gi, 'Uí Néill'],
  [/\binis mór\b/gi, 'Inis Mór'],
  [/\bclew bay\b/gi, 'Clew Bay'],
  [/\barch-druid\b/gi, 'Arch-Druid'],
  [/\bv-rod\b/gi, 'V-Rod'],

  // Single-word proper nouns, places, festivals & character names
  [/\béire\b/gi, 'Éire'],
  [/\bireland['’]s\b/gi, "Ireland's"],
  [/\bireland\b/gi, 'Ireland'],
  [/\birish\b/gi, 'Irish'],
  [/\bscotland['’]s\b/gi, "Scotland's"],
  [/\bscotland\b/gi, 'Scotland'],
  [/\bscottish\b/gi, 'Scottish'],
  [/\bscotti\b/gi, 'Scotti'],
  [/\bpictish\b/gi, 'Pictish'],
  [/\bpicts\b/gi, 'Picts'],
  [/\bceltic\b/gi, 'Celtic'],
  [/\bcelts\b/gi, 'Celts'],
  [/\bcelt\b/gi, 'Celt'],
  [/\bgaelic\b/gi, 'Gaelic'],
  [/\bogham\b/gi, 'Ogham'],
  [/\bfáilte\b/gi, 'Fáilte'],
  [/\bnewgrange\b/gi, 'Newgrange'],
  [/\btara\b/gi, 'Tara'],
  [/\bboyne\b/gi, 'Boyne'],
  [/\bfionn\b/gi, 'Fionn'],
  [/\bbenandonner\b/gi, 'Benandonner'],
  [/\buisneach\b/gi, 'Uisneach'],
  [/\bbealtaine\b/gi, 'Bealtaine'],
  [/\brathcroghan\b/gi, 'Rathcroghan'],
  [/\bcruachan\b/gi, 'Cruachan'],
  [/\bsamhain\b/gi, 'Samhain'],
  [/\bhalloween\b/gi, 'Halloween'],
  [/\boweynagat\b/gi, 'Oweynagat'],
  [/\botherworld\b/gi, 'Otherworld'],
  [/\bgrianán\b/gi, 'Grianán'],
  [/\baileach\b/gi, 'Aileach'],
  [/\bcashel\b/gi, 'Cashel'],
  [/\bpatrick\b/gi, 'Patrick'],
  [/\bconall\b/gi, 'Conall'],
  [/\bmedb\b/gi, 'Medb'],
  [/\bmaeve\b/gi, 'Maeve'],
  [/\bmacha\b/gi, 'Macha'],
  [/\bconchobar\b/gi, 'Conchobar'],
  [/\bcormac\b/gi, 'Cormac'],
  [/\bantrim\b/gi, 'Antrim'],
  [/\barmagh\b/gi, 'Armagh'],
  [/\bdonegal\b/gi, 'Donegal'],
  [/\bmayo\b/gi, 'Mayo'],
  [/\bmeath\b/gi, 'Meath'],
  [/\bgalway\b/gi, 'Galway'],
  [/\broscommon\b/gi, 'Roscommon'],
  [/\bwestmeath\b/gi, 'Westmeath'],
  [/\btipperary\b/gi, 'Tipperary'],
  [/\bulster\b/gi, 'Ulster'],
  [/\bleinster\b/gi, 'Leinster'],
  [/\bconnacht\b/gi, 'Connacht'],
  [/\bmunster\b/gi, 'Munster'],
  [/\batlantic\b/gi, 'Atlantic'],
  [/\bhighland\b/gi, 'Highland'],
  [/\bhighlands\b/gi, 'Highlands'],
  [/\bdecember\b/gi, 'December'],
  [/\boctober\b/gi, 'October'],
  [/\bnovember\b/gi, 'November'],
  [/\bmay\b/gi, 'May'],
  [/\bneolithic\b/gi, 'Neolithic'],
  [/\broman\b/gi, 'Roman'],
  [/\bromans\b/gi, 'Romans'],
  [/\baoife\b/gi, 'Aoife'],
  [/\bniamh\b/gi, 'Niamh'],
  [/\bcathbad\b/gi, 'Cathbad'],
  [/\bfergus\b/gi, 'Fergus'],
  [/\bbran\b/gi, 'Bran'],
  [/\bdomhnall\b/gi, 'Domhnall'],
  [/\bcian\b/gi, 'Cian'],
  [/\borla\b/gi, 'Orla'],
  [/\bciara\b/gi, 'Ciara'],
  [/\btadhg\b/gi, 'Tadhg'],
  [/\beoin\b/gi, 'Eoin'],
  [/\boisín\b/gi, 'Oisín'],
  [/\blugh\b/gi, 'Lugh'],
  [/\bbrigid\b/gi, 'Brigid'],
  [/\bdanu\b/gi, 'Danu'],

  // Abbreviations & control hints
  [/\b(wasd)\b/gi, 'WASD'],
  [/\b(hp)\b/gi, 'HP'],
  [/\b(bc)\b/gi, 'BC'],
  [/\b(bce)\b/gi, 'BCE'],
  [/\b(ad)\b/gi, 'AD'],
  [/\b(3d)\b/gi, '3D'],
];

/**
 * Converts ALL-CAPS retro dialogue strings into comfortable, readable mixed-case
 * sentences while leaving already mixed-case strings untouched.
 */
export function toReadableMixedCase(input: string): string {
  if (!input) return input;

  // Preserve strings that are already written in mixed case
  if (/[a-z]/.test(input)) {
    return input;
  }

  // Convert ALL-CAPS string to lowercase first
  let text = input.toLocaleLowerCase('en-IE');

  // Preserve quoted / coded Ogham words (e.g. "E-I-R-E" or "C-E-L-T" or single letter in quotes)
  text = text.replace(/\b([a-z])(?:\s*[-·]\s*([a-z])){2,5}\b/g, (match) =>
    match.toUpperCase()
  );

  // Capitalize start of text and start of sentences (after . ! ? or opening quote after colon)
  text = text.replace(
    /(^|[.!?]\s+|:\s*["'“‘]?|\n\s*)(["'“‘(\[]?)([a-záéíóú])/g,
    (_m, lead: string, quote: string, ch: string) =>
      `${lead}${quote}${ch.toLocaleUpperCase('en-IE')}`
  );

  // Capitalize standalone pronoun "I" and its contractions
  text = text.replace(/\bi(?=(['’](?:m|ve|ll|d))?\b)/g, 'I');

  // Capitalize single-letter Ogham keys like "letter b", "'b'", "[a]", or "press a"
  text = text.replace(/\b(letter|rune|symbol|press|tap|button)\s+([a-z])\b/gi, (_m, word, ch) => {
    return `${word} ${ch.toUpperCase()}`;
  });
  text = text.replace(/(["'\[])([a-z])(["'\]])/g, (_m, open, ch, close) => {
    return `${open}${ch.toUpperCase()}${close}`;
  });

  // Restore Irish, Scottish, Celtic & historical proper nouns
  for (const [pattern, replacement] of PROPER_NOUNS) {
    text = text.replace(pattern, replacement);
  }

  return text;
}
