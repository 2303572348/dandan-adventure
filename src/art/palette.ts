import { BiomeId } from '../game/types';

export interface BiomePalette {
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  sunColor: string;
  sunHalo: string;
  godRayColor: string;
  cloudLight: string;
  cloudShadow: string;
  farHill: string;
  farHillShade: string;
  midHill: string;
  midHillShade: string;
  nearTree: string;
  nearTreeHighlight: string;
  grassTop: string;
  grassMid: string;
  grassShade: string;
  dirtLight: string;
  dirtMid: string;
  dirtDark: string;
  dirtOutline: string;
  pebble: string;
  brickLight: string;
  brickMid: string;
  brickDark: string;
  waterTop: string;
  waterMid: string;
  waterDeep: string;
  ambientTint: string;
  moteColors: string[];
}

export const BIOME_PALETTES: Record<BiomeId, BiomePalette> = {
  // 1. 晨曦农场: Warm sunlit Stardew spring meadow
  farm: {
    skyTop: '#568fc6',
    skyMid: '#9bcde3',
    skyBottom: '#ffe6b3',
    sunColor: '#fff6c4',
    sunHalo: 'rgba(255, 238, 165, 0.28)',
    godRayColor: 'rgba(255, 245, 194, 0.11)',
    cloudLight: '#fff8e3',
    cloudShadow: '#bdcce4',
    farHill: '#7898bb',
    farHillShade: '#5b709b',
    midHill: '#75a657',
    midHillShade: '#537b52',
    nearTree: '#3e6849',
    nearTreeHighlight: '#78ad54',
    grassTop: '#ace364',
    grassMid: '#74b94a',
    grassShade: '#416f42',
    dirtLight: '#bf8050',
    dirtMid: '#935a40',
    dirtDark: '#694153',
    dirtOutline: '#442b3e',
    pebble: '#e1ac72',
    brickLight: '#c9b59c',
    brickMid: '#928276',
    brickDark: '#61546a',
    waterTop: '#bbf5f4',
    waterMid: '#55b6cf',
    waterDeep: '#315a94',
    ambientTint: 'rgba(255, 232, 160, 0.05)',
    moteColors: ['#fff9d6', '#ffea94', '#ffd6e0'],
  },

  // 2. 盛夏海滩码头: Vibrant tropical cerulean sea & golden sands
  dock: {
    skyTop: '#3086c7',
    skyMid: '#71c9e7',
    skyBottom: '#dbf4e3',
    sunColor: '#fff8bf',
    sunHalo: 'rgba(255, 245, 175, 0.34)',
    godRayColor: 'rgba(255, 250, 210, 0.12)',
    cloudLight: '#fff9de',
    cloudShadow: '#abcedf',
    farHill: '#65aab9',
    farHillShade: '#507e9b',
    midHill: '#45afba',
    midHillShade: '#397596',
    nearTree: '#3f785b',
    nearTreeHighlight: '#80b76a',
    grassTop: '#fff1b7', // Golden sunlit beach sand top!
    grassMid: '#edcf84',
    grassShade: '#bc946c',
    dirtLight: '#e0ba7e',
    dirtMid: '#ba945f',
    dirtDark: '#886951',
    dirtOutline: '#52404a',
    pebble: '#fff0c4',
    brickLight: '#e1ceb9',
    brickMid: '#ae9c90',
    brickDark: '#766783',
    waterTop: '#c6fff4',
    waterMid: '#49c2d4',
    waterDeep: '#23629a',
    ambientTint: 'rgba(130, 230, 255, 0.05)',
    moteColors: ['#ffffff', '#fff2a6', '#b8f7ff'],
  },

  // 3. 萤火蘑菇林: Enchanted twilight blue-violet forest
  forest: {
    skyTop: '#211f3f',
    skyMid: '#344562',
    skyBottom: '#5d8784',
    sunColor: '#dbf6ff',
    sunHalo: 'rgba(155, 230, 245, 0.24)',
    godRayColor: 'rgba(145, 240, 230, 0.08)',
    cloudLight: '#99bdb5',
    cloudShadow: '#465578',
    farHill: '#31465d',
    farHillShade: '#232e49',
    midHill: '#306054',
    midHillShade: '#23434c',
    nearTree: '#203d42',
    nearTreeHighlight: '#477557',
    grassTop: '#99d987',
    grassMid: '#529e6b',
    grassShade: '#2b675e',
    dirtLight: '#896655',
    dirtMid: '#604851',
    dirtDark: '#45334d',
    dirtOutline: '#2c243b',
    pebble: '#ad9180',
    brickLight: '#9cac93',
    brickMid: '#657775',
    brickDark: '#414a62',
    waterTop: '#bcfff0',
    waterMid: '#49aea8',
    waterDeep: '#285777',
    ambientTint: 'rgba(20, 38, 72, 0.14)',
    moteColors: ['#b9ff9e', '#88f5ff', '#ffe985'],
  },

  // 4. 星露晶石矿洞: Deep subterranean glowing crystal cavern
  mine: {
    skyTop: '#151529',
    skyMid: '#282743',
    skyBottom: '#424063',
    sunColor: '#7ef2ff',
    sunHalo: 'rgba(120, 230, 255, 0.14)',
    godRayColor: 'rgba(130, 225, 255, 0.07)',
    cloudLight: '#4d5479',
    cloudShadow: '#292941',
    farHill: '#343651',
    farHillShade: '#1e2038',
    midHill: '#3d405d',
    midHillShade: '#2a2c48',
    nearTree: '#363952',
    nearTreeHighlight: '#5d658b',
    grassTop: '#a0b6d1', // Shimmering mineral crust!
    grassMid: '#637aa0',
    grassShade: '#4b527a',
    dirtLight: '#787183',
    dirtMid: '#51516e',
    dirtDark: '#393650',
    dirtOutline: '#25243b',
    pebble: '#a7ffe7',
    brickLight: '#a29db2',
    brickMid: '#656982',
    brickDark: '#42415e',
    waterTop: '#b9ffeb',
    waterMid: '#4cb0c4',
    waterDeep: '#254e85',
    ambientTint: 'rgba(30, 38, 78, 0.16)',
    moteColors: ['#8cf5ff', '#d48aff', '#ffe678'],
  },

  // 5. 熔岩火山口: Incandescent crimson-obsidian volcanic caldera
  volcano: {
    skyTop: '#2a1427',
    skyMid: '#662836',
    skyBottom: '#df6842',
    sunColor: '#ffbf59',
    sunHalo: 'rgba(255, 130, 48, 0.30)',
    godRayColor: 'rgba(255, 152, 66, 0.10)',
    cloudLight: '#ae6155',
    cloudShadow: '#572a45',
    farHill: '#5e2639',
    farHillShade: '#3b2034',
    midHill: '#7c3739',
    midHillShade: '#512538',
    nearTree: '#462537',
    nearTreeHighlight: '#9a4940',
    grassTop: '#d3835b', // Scorched basalt crust
    grassMid: '#99523e',
    grassShade: '#633349',
    dirtLight: '#805849',
    dirtMid: '#583b49',
    dirtDark: '#3c283e',
    dirtOutline: '#271b30',
    pebble: '#ffab59',
    brickLight: '#a27a6b',
    brickMid: '#674854',
    brickDark: '#443045',
    waterTop: '#fff29b',
    waterMid: '#ff8a3c',
    waterDeep: '#b52e45',
    ambientTint: 'rgba(235, 84, 34, 0.12)',
    moteColors: ['#ffeb78', '#ff7b29', '#ff4733'],
  },

  // 6. 黄昏古遗迹: Majestic plum-gold twilight ancient temple
  ruins: {
    skyTop: '#51345d',
    skyMid: '#bf645d',
    skyBottom: '#ffd07e',
    sunColor: '#ffe799',
    sunHalo: 'rgba(255, 194, 96, 0.34)',
    godRayColor: 'rgba(255, 214, 128, 0.12)',
    cloudLight: '#ffdeb0',
    cloudShadow: '#b87e83',
    farHill: '#805975',
    farHillShade: '#594468',
    midHill: '#80564f',
    midHillShade: '#583a57',
    nearTree: '#584047',
    nearTreeHighlight: '#99744f',
    grassTop: '#ced367',
    grassMid: '#929e52',
    grassShade: '#606e4e',
    dirtLight: '#b28361',
    dirtMid: '#885e55',
    dirtDark: '#614456',
    dirtOutline: '#402d48',
    pebble: '#dabb8c',
    brickLight: '#d7bb9c',
    brickMid: '#a38a7d',
    brickDark: '#6d5571',
    waterTop: '#ffdc9c',
    waterMid: '#c98570',
    waterDeep: '#75466d',
    ambientTint: 'rgba(245, 148, 66, 0.09)',
    moteColors: ['#ffd275', '#f28b50', '#ff6e54'],
  },
};

export const BIOME_ATMOSPHERE = {
  farm: { mist: 'rgba(255,225,175,0.34)', edge: 'rgba(63,41,42,0.17)', dust: '#e0bd8c', accent: '#ffd8e5' },
  dock: { mist: 'rgba(209,253,248,0.39)', edge: 'rgba(17,69,108,0.18)', dust: '#f1d89d', accent: '#f9f3cc' },
  forest: { mist: 'rgba(114,201,180,0.24)', edge: 'rgba(14,20,53,0.25)', dust: '#a4b396', accent: '#a4f6bf' },
  mine: { mist: 'rgba(132,143,224,0.24)', edge: 'rgba(13,12,42,0.25)', dust: '#a6acd0', accent: '#97eaff' },
  volcano: { mist: 'rgba(255,140,73,0.29)', edge: 'rgba(50,12,27,0.21)', dust: '#c69178', accent: '#ffab67' },
  ruins: { mist: 'rgba(255,181,121,0.30)', edge: 'rgba(60,24,52,0.21)', dust: '#d8b08a', accent: '#f7d186' },
} satisfies Record<BiomeId, { mist: string; edge: string; dust: string; accent: string }>;

export const UI_COLORS = {
  woodOutline: '#3f1e0f',
  woodDark: '#6e3819',
  woodMid: '#a96228',
  woodLight: '#df9d4e',
  woodShine: '#f7cf86',
  woodGrain: '#b67943',
  parchmentGlaze: 'rgba(255, 250, 224, 0.44)',
  wellDark: '#553125',
  wellLight: '#a67448',
  parchmentLight: '#fbf0d3',
  parchmentMid: '#f2dcad',
  parchmentDark: '#d8b77b',
  inkDark: '#472515',
  inkWarm: '#7a4424',
  heartRed: '#e54242',
  heartHighlight: '#ff9696',
  heartDark: '#9e2026',
  gold: '#ffd659',
  leafGreen: '#6cb846',
};
