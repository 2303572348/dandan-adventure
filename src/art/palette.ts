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
    skyTop: '#4e96d4',
    skyMid: '#8ecdf2',
    skyBottom: '#fae5bc',
    sunColor: '#fff6c4',
    sunHalo: 'rgba(255, 238, 165, 0.28)',
    godRayColor: 'rgba(255, 245, 194, 0.11)',
    cloudLight: '#fffbf2',
    cloudShadow: '#d4e2f0',
    farHill: '#7498bf',
    farHillShade: '#587aa1',
    midHill: '#6ea856',
    midHillShade: '#528541',
    nearTree: '#407539',
    nearTreeHighlight: '#67a84c',
    grassTop: '#9be05a',
    grassMid: '#68b544',
    grassShade: '#428032',
    dirtLight: '#b57645',
    dirtMid: '#8f5530',
    dirtDark: '#693b21',
    dirtOutline: '#462516',
    pebble: '#cca06e',
    brickLight: '#b8a895',
    brickMid: '#8f7f6f',
    brickDark: '#64564b',
    waterTop: '#aaf0ff',
    waterMid: '#52b8de',
    waterDeep: '#3082ad',
    ambientTint: 'rgba(255, 232, 160, 0.05)',
    moteColors: ['#fff9d6', '#ffea94', '#ffd6e0'],
  },

  // 2. 盛夏海滩码头: Vibrant tropical cerulean sea & golden sands
  dock: {
    skyTop: '#2382cf',
    skyMid: '#5dc2eb',
    skyBottom: '#c9f2f7',
    sunColor: '#fff8bf',
    sunHalo: 'rgba(255, 245, 175, 0.34)',
    godRayColor: 'rgba(255, 250, 210, 0.12)',
    cloudLight: '#ffffff',
    cloudShadow: '#bfe2f2',
    farHill: '#4ea8b8',
    farHillShade: '#398699',
    midHill: '#39a3bd',
    midHillShade: '#267f9c',
    nearTree: '#3d8c52',
    nearTreeHighlight: '#6cc464',
    grassTop: '#faebad', // Golden sunlit beach sand top!
    grassMid: '#ebd086',
    grassShade: '#cfa95f',
    dirtLight: '#d9b571',
    dirtMid: '#ba9150',
    dirtDark: '#8f6935',
    dirtOutline: '#593b1a',
    pebble: '#f5e4bc',
    brickLight: '#d9ccb8',
    brickMid: '#ad9d87',
    brickDark: '#7a6c5a',
    waterTop: '#d4fbff',
    waterMid: '#37b8de',
    waterDeep: '#1975a3',
    ambientTint: 'rgba(130, 230, 255, 0.05)',
    moteColors: ['#ffffff', '#fff2a6', '#b8f7ff'],
  },

  // 3. 萤火蘑菇林: Enchanted twilight blue-violet forest
  forest: {
    skyTop: '#16223d',
    skyMid: '#264461',
    skyBottom: '#4e8085',
    sunColor: '#dbf6ff',
    sunHalo: 'rgba(155, 230, 245, 0.24)',
    godRayColor: 'rgba(145, 240, 230, 0.08)',
    cloudLight: '#769eb5',
    cloudShadow: '#426178',
    farHill: '#213c52',
    farHillShade: '#172c3d',
    midHill: '#234d4d',
    midHillShade: '#19383b',
    nearTree: '#1b4238',
    nearTreeHighlight: '#336b55',
    grassTop: '#71d18b',
    grassMid: '#469e6b',
    grassShade: '#2a6b50',
    dirtLight: '#755448',
    dirtMid: '#593d35',
    dirtDark: '#3f2924',
    dirtOutline: '#261817',
    pebble: '#8d7367',
    brickLight: '#7e918e',
    brickMid: '#5b6d6c',
    brickDark: '#3f4d4f',
    waterTop: '#a3faed',
    waterMid: '#44b5b3',
    waterDeep: '#247580',
    ambientTint: 'rgba(20, 38, 72, 0.14)',
    moteColors: ['#b9ff9e', '#88f5ff', '#ffe985'],
  },

  // 4. 星露晶石矿洞: Deep subterranean glowing crystal cavern
  mine: {
    skyTop: '#111424',
    skyMid: '#1d223b',
    skyBottom: '#2d3354',
    sunColor: '#7ef2ff',
    sunHalo: 'rgba(120, 230, 255, 0.14)',
    godRayColor: 'rgba(130, 225, 255, 0.07)',
    cloudLight: '#363f66',
    cloudShadow: '#232945',
    farHill: '#222845',
    farHillShade: '#171b30',
    midHill: '#2b3252',
    midHillShade: '#1e233b',
    nearTree: '#343b5c',
    nearTreeHighlight: '#4e5882',
    grassTop: '#7ea2d4', // Shimmering mineral crust!
    grassMid: '#556f9e',
    grassShade: '#3a4d73',
    dirtLight: '#666b85',
    dirtMid: '#4b4f69',
    dirtDark: '#33364d',
    dirtOutline: '#1c1d2e',
    pebble: '#8ef5ff',
    brickLight: '#7c87a8',
    brickMid: '#555e7d',
    brickDark: '#393f59',
    waterTop: '#9ff5ff',
    waterMid: '#3a9bc2',
    waterDeep: '#205e82',
    ambientTint: 'rgba(30, 38, 78, 0.16)',
    moteColors: ['#8cf5ff', '#d48aff', '#ffe678'],
  },

  // 5. 熔岩火山口: Incandescent crimson-obsidian volcanic caldera
  volcano: {
    skyTop: '#240d14',
    skyMid: '#631d1d',
    skyBottom: '#d95826',
    sunColor: '#ffbf59',
    sunHalo: 'rgba(255, 130, 48, 0.30)',
    godRayColor: 'rgba(255, 152, 66, 0.10)',
    cloudLight: '#8c3b32',
    cloudShadow: '#4a1b1d',
    farHill: '#4a1c21',
    farHillShade: '#301116',
    midHill: '#5e2422',
    midHillShade: '#3d1517',
    nearTree: '#3d1a1c',
    nearTreeHighlight: '#7a3128',
    grassTop: '#b06448', // Scorched basalt crust
    grassMid: '#7d3f33',
    grassShade: '#522524',
    dirtLight: '#634644',
    dirtMid: '#473032',
    dirtDark: '#2e1d21',
    dirtOutline: '#1a0e12',
    pebble: '#ff8e38',
    brickLight: '#7a5d5b',
    brickMid: '#523b3d',
    brickDark: '#332226',
    waterTop: '#fff085',
    waterMid: '#ff7b24',
    waterDeep: '#c92a1d',
    ambientTint: 'rgba(235, 84, 34, 0.12)',
    moteColors: ['#ffeb78', '#ff7b29', '#ff4733'],
  },

  // 6. 黄昏古遗迹: Majestic plum-gold twilight ancient temple
  ruins: {
    skyTop: '#452854',
    skyMid: '#bd594e',
    skyBottom: '#f7bc65',
    sunColor: '#ffe799',
    sunHalo: 'rgba(255, 194, 96, 0.34)',
    godRayColor: 'rgba(255, 214, 128, 0.12)',
    cloudLight: '#ffdfb3',
    cloudShadow: '#c77a66',
    farHill: '#69435c',
    farHillShade: '#4f3047',
    midHill: '#7a504c',
    midHillShade: '#593838',
    nearTree: '#594233',
    nearTreeHighlight: '#8c6642',
    grassTop: '#b9cc58',
    grassMid: '#869e43',
    grassShade: '#5a7031',
    dirtLight: '#9e7255',
    dirtMid: '#7d553f',
    dirtDark: '#5b3b2c',
    dirtOutline: '#3a2219',
    pebble: '#bda083',
    brickLight: '#c7b397',
    brickMid: '#9c856d',
    brickDark: '#6e594a',
    waterTop: '#f5cc90',
    waterMid: '#c48367',
    waterDeep: '#844e4a',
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
