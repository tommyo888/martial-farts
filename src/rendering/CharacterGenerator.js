// Smart keyword-based character generator — no API needed
// Parses player descriptions and maps keywords to character traits

const SKIN_TONES = {
  white: '#FDEBD0', pasty: '#FAE5D3', pale: '#FDEBD0',
  light: '#F5D6BA', fair: '#F5D6BA', peach: '#F5CBA7',
  tan: '#D4A574', olive: '#C4A882', caramel: '#C68E4E',
  brown: '#8B5E3C', dark: '#5C3A1E', ebony: '#3B2212',
  black: '#3B2212', mocha: '#6F4E37', chocolate: '#5C3A1E',
  default: '#D4A574',
};

const HAIR_COLORS = {
  black: '#1a1a1a', brown: '#4a3020', dark: '#2a1a10',
  red: '#b03020', ginger: '#d45030', orange: '#e67e22',
  blonde: '#f0d060', blond: '#f0d060', yellow: '#f0d060',
  white: '#e0e0e0', gray: '#888888', grey: '#888888',
  blue: '#3498db', green: '#27ae60', pink: '#e91e63',
  purple: '#9b59b6', silver: '#c0c0c0',
  default: '#2a1a10',
};

const HAIR_STYLES = {
  spiky: 'spiky', spike: 'spiky', spiked: 'spiky',
  mohawk: 'mohawk', hawk: 'mohawk',
  curly: 'curly', curls: 'curly', wavy: 'curly',
  afro: 'afro', poofy: 'afro',
  bald: 'bald', shaved: 'bald', buzzed: 'bald', baldy: 'bald',
  flat: 'flat_top', flattop: 'flat_top',
  long: 'long', flowing: 'long', straight: 'long',
  default: 'spiky',
};

const GI_COLORS = {
  red: '#c0392b', crimson: '#c0392b', scarlet: '#e74c3c',
  blue: '#2980b9', navy: '#1a5276', cyan: '#00bcd4',
  green: '#27ae60', lime: '#8BC34A', emerald: '#2ecc71',
  purple: '#8e44ad', violet: '#9b59b6', lavender: '#a569bd',
  orange: '#e67e22', gold: '#f39c12', yellow: '#f1c40f',
  pink: '#e91e63', magenta: '#c2185b', hot: '#e91e63',
  black: '#2c2c2c', dark: '#333333', shadow: '#1a1a2e',
  white: '#ecf0f1', silver: '#bdc3c7', gray: '#7f8c8d',
  teal: '#009688', turquoise: '#1abc9c',
  default: '#e74c3c',
};

const FART_COLORS = {
  green: '#8BC34A', toxic: '#4CAF50', poison: '#66BB6A',
  yellow: '#FDD835', stink: '#FDD835', egg: '#FDD835', rotten: '#CDDC39',
  brown: '#795548', mud: '#795548', dirty: '#8D6E63',
  purple: '#9C27B0', deadly: '#7B1FA2', silent: '#9C27B0',
  blue: '#42A5F5', icy: '#90CAF9', cold: '#64B5F6', freeze: '#42A5F5',
  red: '#EF5350', fire: '#FF5722', hot: '#FF7043', spicy: '#E64A19',
  orange: '#FF9800', warm: '#FFB74D',
  pink: '#EC407A', rainbow: '#E91E63',
  black: '#424242', dark: '#616161', evil: '#212121',
  white: '#E0E0E0', cloud: '#BDBDBD', ghost: '#E0E0E0',
  default: '#8BC34A',
};

const BODY_KEYWORDS = {
  huge: ['huge', 'massive', 'giant', 'enormous', 'buff', 'muscular', 'jacked', 'thick', 'heavy', 'fat', 'chubby', 'chunky', 'sumo', 'bear', 'obese', 'beefy', 'swole'],
  large: ['tall', 'big', 'large', 'strong', 'stocky', 'bulky', 'broad', 'wide', 'sturdy', 'robust'],
  small: ['small', 'tiny', 'little', 'short', 'skinny', 'thin', 'scrawny', 'petite', 'slim', 'young', 'mini', 'puny', 'shrimpy', 'pint-sized'],
  medium: ['medium', 'average', 'normal', 'regular', 'lean', 'fit', 'athletic', 'toned', 'wiry'],
};

const MOUTH_KEYWORDS = {
  grimace: ['angry', 'mad', 'mean', 'tough', 'fierce', 'warrior', 'aggressive'],
  grin: ['happy', 'goofy', 'funny', 'silly', 'cheerful', 'smile', 'grinning', 'joyful'],
  smirk: ['cool', 'confident', 'smug', 'sly', 'sneaky', 'smooth', 'chill'],
  frown: ['sad', 'serious', 'stoic', 'grumpy', 'moody', 'grim', 'dark'],
};

const EYE_KEYWORDS = {
  fierce: ['angry', 'mad', 'mean', 'fierce', 'warrior', 'intense', 'scary'],
  wide: ['surprised', 'big', 'wide', 'goofy', 'crazy', 'wild', 'excited'],
  narrow: ['cool', 'sneaky', 'sly', 'calm', 'serious', 'focused', 'squint'],
  normal: [],
};

const ULTIMATE_NAMES = [
  'TOXIC TORNADO', 'STINK BOMB', 'GAS ATTACK', 'FART FURY',
  'BROWN THUNDER', 'SILENT KILLER', 'CHEEK CLAPPER', 'BUTT BLAST',
  'WIND BREAKER', 'RUMBLE BOMB', 'THUNDER CHEEKS', 'THE BIG ONE',
  'FLATULENCE FURY', 'BOOTY BOMB', 'RECTAL ROCKET', 'TOOT NUKE',
  'GUT BUSTER', 'FART STORM', 'REAR BLAST', 'ATOMIC POOT',
];

// Fallback match — scans words left-to-right, skipping already-claimed word indices
function findMatch(words, map, claimedIndices) {
  for (let i = 0; i < words.length; i++) {
    if (claimedIndices.has(i)) continue;
    if (map[words[i]]) return { value: map[words[i]], index: i };
  }
  return null;
}

// Context-aware match: find a color word near a context word (e.g. "red" near "hair")
// Returns { value, index } so the word can be claimed and not reused
function findMatchNear(words, map, contextWords, claimedIndices) {
  for (let i = 0; i < words.length; i++) {
    if (contextWords.some(cw => words[i].includes(cw))) {
      // Check words near this context word (up to 3 before, 1 after)
      for (let offset = -3; offset <= 1; offset++) {
        const idx = i + offset;
        if (idx >= 0 && idx < words.length && !claimedIndices.has(idx) && map[words[idx]]) {
          return { value: map[words[idx]], index: idx };
        }
      }
    }
  }
  return null;
}

// Helper: try context-aware first, then fallback, claim the matched word index
function matchColor(words, map, contextWords, claimedIndices) {
  const result = findMatchNear(words, map, contextWords, claimedIndices)
    || findMatch(words, map, claimedIndices);
  if (result) {
    claimedIndices.add(result.index);
    return result.value;
  }
  return map.default || null;
}

function findBodyType(text) {
  const lower = text.toLowerCase();
  for (const [type, keywords] of Object.entries(BODY_KEYWORDS)) {
    for (const kw of keywords) {
      if (lower.includes(kw)) return type;
    }
  }
  return 'medium';
}

function findFromKeywords(text, map) {
  const lower = text.toLowerCase();
  for (const [value, keywords] of Object.entries(map)) {
    for (const kw of keywords) {
      if (lower.includes(kw)) return value;
    }
  }
  return Object.keys(map)[0]; // first entry as default
}

function darkenHex(hex, amount = 0.3) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const dr = Math.floor(r * (1 - amount));
  const dg = Math.floor(g * (1 - amount));
  const db = Math.floor(b * (1 - amount));
  return `#${dr.toString(16).padStart(2, '0')}${dg.toString(16).padStart(2, '0')}${db.toString(16).padStart(2, '0')}`;
}

// Simple hash for deterministic randomness from a string
function hashStr(str) {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = ((h << 5) - h + str.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

export function generateCharacterTraits(name, description, fartDescription) {
  const allText = `${name} ${description}`.toLowerCase();
  const words = allText.split(/\s+/);
  const fartText = fartDescription.toLowerCase();
  const fartWords = fartText.split(/\s+/);
  const hash = hashStr(name + description + fartDescription);

  // Track which word indices have been claimed so colors aren't reused across traits
  const claimed = new Set();

  // Parse colors — each match claims its word so "blue hair" won't also set gi to blue
  const skinTone = matchColor(words, SKIN_TONES, ['skin', 'complexion', 'tone', 'kid', 'boy', 'girl', 'guy', 'man', 'woman', 'person', 'dude'], claimed);
  const hairColor = matchColor(words, HAIR_COLORS, ['hair', 'head', 'locks', 'mane', 'curls', 'fro', 'afro'], claimed);
  const giColor = matchColor(words, GI_COLORS, ['gi', 'outfit', 'clothes', 'uniform', 'suit', 'robe', 'shirt', 'wear', 'dressed'], claimed);

  const hairStyle = (findMatchNear(words, HAIR_STYLES, ['hair', 'head', 'haired'], new Set())
    || findMatch(words, HAIR_STYLES, new Set()) || {}).value || HAIR_STYLES.default;
  const bodyType = findBodyType(allText);
  const mouthStyle = findFromKeywords(allText, MOUTH_KEYWORDS);
  const eyeStyle = findFromKeywords(allText, EYE_KEYWORDS);
  const fartCloudColor = (findMatch(fartWords, FART_COLORS, new Set()) || {}).value || FART_COLORS.default;

  // Fart intensity from description keywords
  let fartIntensity = 3;
  if (fartText.match(/massive|huge|nuclear|atomic|explosive|mega|ultra|extreme/)) fartIntensity = 5;
  else if (fartText.match(/big|strong|powerful|loud|thunderous|deadly/)) fartIntensity = 4;
  else if (fartText.match(/small|tiny|little|gentle|quiet|silent|soft/)) fartIntensity = 2;
  else if (fartText.match(/weak|barely|faint|whisper/)) fartIntensity = 1;

  // Fart type — affects sound and visual style
  let fartType = 'classic';
  if (fartText.match(/silent|stealth|sneak|sbd|invisible|ghost/)) fartType = 'silent';
  else if (fartText.match(/wet|sloppy|juicy|drip|splat|squelch|liquid/)) fartType = 'wet';
  else if (fartText.match(/explod|explos|boom|bomb|blast|nuclear|atomic|dynamite|tnt/)) fartType = 'explosive';
  else if (fartText.match(/fire|flame|hot|spicy|burn|lava|inferno/)) fartType = 'fire';
  else if (fartText.match(/ice|icy|cold|freeze|frozen|frost|arctic|blizzard/)) fartType = 'ice';
  else if (fartText.match(/thunder|lightning|electric|shock|zap|volt|storm/)) fartType = 'thunder';
  else if (fartText.match(/toxic|poison|chemical|acid|radioactive|biohazard/)) fartType = 'toxic';
  else if (fartText.match(/sparkl|glitter|rainbow|magic|fairy|unicorn|shimmer/)) fartType = 'sparkle';

  // Pick ultimate name deterministically from hash
  const ultimateName = ULTIMATE_NAMES[hash % ULTIMATE_NAMES.length];

  // Shoe color — dark version of gi or just black
  const shoeColor = darkenHex(giColor, 0.6);

  return {
    bodyType,
    skinTone,
    hairStyle,
    hairColor,
    giColor,
    giAccentColor: darkenHex(giColor),
    beltColor: '#f1c40f',
    shoeColor,
    eyeStyle,
    mouthStyle,
    fartCloudColor,
    fartIntensity,
    fartType,
    ultimateName,
    personality: findFromKeywords(allText, {
      aggressive: ['angry', 'fierce', 'aggressive', 'warrior', 'mean', 'tough'],
      sneaky: ['sneaky', 'sly', 'ninja', 'quiet', 'stealthy', 'shadow'],
      goofy: ['funny', 'goofy', 'silly', 'clown', 'weird', 'crazy', 'wild'],
      stoic: ['calm', 'serious', 'focused', 'zen', 'chill', 'cool'],
    }),
  };
}
