// Core logical coordinates, physics tuning, multiplier ladder, and maritime gouache palettes.

export const STAGE = {
  width: 1280,
  height: 720,
  hudHeight: 74,
  controlBarHeight: 38,
  parapetY: 642,
  playMinY: 94,
  playMaxY: 604,
  playMarginX: 34,
};

export const FIXED_DT = 1 / 60;
export const MAX_FRAME_DT = 0.2;

export const KITE_TUNING = {
  keyboardSpeed: 540,
  mouseFollowRate: 30,
  hurtRadius: 11,
  grazeRadius: 58,
  maxLives: 3,
  invulnSeconds: 1.55,
  maxTension: 100,
  snapCost: 32,
  minSnapTension: 22,
  tensionRegenPerSec: 23,
  grazeTensionBonus: 26,
  snapActiveSeconds: 0.24,
  snapCooldownSeconds: 0.22,
  baseShearWidth: 24,
  galeEdgeShearWidth: 46,
  reelFollowRate: 5.5,
  twinReelHalfSpan: 158,
  ribbonMagnetRadius: 205,
};

export const GRAZE_LADDER = [
  { multiplier: 1, minPips: 0, label: 'CALM' },
  { multiplier: 2, minPips: 2, label: 'BRISK' },
  { multiplier: 3, minPips: 4, label: 'GUST' },
  { multiplier: 4, minPips: 7, label: 'SQUALL' },
  { multiplier: 6, minPips: 10, label: 'GALE' },
  { multiplier: 8, minPips: 14, label: 'TEMPEST' },
];

export const MULTIPLIER_DECAY_SECONDS = 4.8;
export const GRAZE_BASE_POINTS = 50;
export const RIBBON_BASE_POINTS = 40;
export const DART_CUT_POINTS = 75;

export const STORAGE_BEST_KEY = 'glass-string.saltport.best.v1';

export const UI_FONT = '"Trebuchet MS", "Segoe UI", system-ui, -apple-system, sans-serif';
export const MONO_FONT = '"SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace';

// Three atmospheric coastal gouache palettes that shift cleanly across the 12-wave arc
// while keeping maximum figure-ground contrast for vermilion threats and cobalt-gold player gear.
export const ACT_PALETTES = [
  {
    name: 'MORNING BREEZE',
    skyTop: '#d7e6ec',
    skyMid: '#efe6cf',
    skyLow: '#f6d8a6',
    sunColor: '#fff5cf',
    sunHalo: 'rgba(255, 232, 165, 0.42)',
    cloudFill: '#fdf8eb',
    cloudShade: '#d9cfb8',
    seaFar: '#7fa1b2',
    seaNear: '#587c91',
    harbourBack: '#8f7261',
    harbourFront: '#b86344',
    roofAccent: '#8e3d29',
    lighthouseBody: '#faf4e6',
    lighthouseStripe: '#c83e2b',
    parapetStone: '#4b4647',
    parapetTrim: '#c9a66b',
    ink: '#1a1414',
    isNight: false,
  },
  {
    name: 'COPPER SQUALL',
    skyTop: '#5e738c',
    skyMid: '#cc8f68',
    skyLow: '#f0bc7e',
    sunColor: '#ffe09c',
    sunHalo: 'rgba(245, 166, 91, 0.45)',
    cloudFill: '#f3d8bc',
    cloudShade: '#b57b5b',
    seaFar: '#4f657a',
    seaNear: '#35495c',
    harbourBack: '#5c4948',
    harbourFront: '#8c4534',
    roofAccent: '#632920',
    lighthouseBody: '#f5e7d0',
    lighthouseStripe: '#bf3424',
    parapetStone: '#3b3539',
    parapetTrim: '#d19b58',
    ink: '#171112',
    isNight: false,
  },
  {
    name: 'LIGHTHOUSE GALE',
    skyTop: '#1c2a3d',
    skyMid: '#2f455e',
    skyLow: '#51677a',
    sunColor: '#f7e5b7',
    sunHalo: 'rgba(247, 214, 124, 0.25)',
    cloudFill: '#455c75',
    cloudShade: '#263649',
    seaFar: '#24364a',
    seaNear: '#162433',
    harbourBack: '#262e3b',
    harbourFront: '#47363a',
    roofAccent: '#332227',
    lighthouseBody: '#e8dec8',
    lighthouseStripe: '#c73828',
    parapetStone: '#2c2b33',
    parapetTrim: '#d9aa59',
    ink: '#100d10',
    isNight: true,
  },
];

// High-contrast dark indigo Storm Dusk & Twilight Squall woodblock palettes:
// deep coastal dusk skies with glowing golden windows, luminous moon halo, and razor-bright foreground sprites.
export const STORM_DUSK_PALETTE = {
  name: 'STORM DUSK',
  skyTop: '#091124',
  skyMid: '#132340',
  skyLow: '#253959',
  sunColor: '#fff2c2',
  sunHalo: 'rgba(255, 224, 134, 0.34)',
  cloudFill: '#1d2f4a',
  cloudShade: '#0f1b2e',
  seaFar: '#12243a',
  seaNear: '#091524',
  harbourBack: '#141d2e',
  harbourFront: '#382936',
  roofAccent: '#221723',
  lighthouseBody: '#ebe4d4',
  lighthouseStripe: '#d43628',
  parapetStone: '#1e212c',
  parapetTrim: '#f0bc50',
  ink: '#080b12',
  isNight: true,
  isDusk: true,
};

export const TWILIGHT_SQUALL_PALETTE = {
  name: 'TWILIGHT SQUALL',
  skyTop: '#10142a',
  skyMid: '#202140',
  skyLow: '#423149',
  sunColor: '#ffe4a8',
  sunHalo: 'rgba(255, 198, 112, 0.32)',
  cloudFill: '#2a2847',
  cloudShade: '#17172e',
  seaFar: '#1a2038',
  seaNear: '#0e1324',
  harbourBack: '#1a1b2d',
  harbourFront: '#3f2834',
  roofAccent: '#261520',
  lighthouseBody: '#ede4d2',
  lighthouseStripe: '#d43628',
  parapetStone: '#211f2c',
  parapetTrim: '#f2be52',
  ink: '#090a12',
  isNight: true,
  isDusk: true,
};

export const COLORS = {
  ink: '#191314',
  parchment: '#faf2df',
  parchmentDark: '#eadbb9',
  hudNavy: '#1f2b38',
  hudBrass: '#d9a441',
  playerBody: '#15728c',
  playerWing: '#2ca3bd',
  playerCore: '#ffd84d',
  playerTail: '#f7f1de',
  stringIdle: '#fff8e3',
  stringSnap: '#ffd038',
  stringCore: '#ffffff',
  threatRed: '#e02d20',
  threatBright: '#ff5238',
  threatDark: '#2a2226',
  telegraph: '#e8261a',
  gold: '#f5b800',
  emerald: '#1b9e66',
  azure: '#2d8be0',
  violet: '#8c52d6',
  surgeCyan: '#4cd6ff',
  surgeGold: '#ffe46b',
  white: '#ffffff',
};
