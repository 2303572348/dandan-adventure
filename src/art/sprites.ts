import { BakedSprite, bakeSprite } from './pixelRenderer';

// ============================================================
// 1. 主角：小蛋蛋 (Dandan)
// ============================================================
const DANDAN_PALETTE: Record<string, string> = {
  O: '#543524',
  W: '#fffcf2',
  E: '#f7ebd2',
  S: '#e2cba2',
  D: '#c7a77b',
  K: '#2f1e18',
  P: '#f4998d',
  R: '#e04f48',
  r: '#ad3232',
  F: '#c9884c',
  H: '#8b572d',
  G: '#e7be62',
  B: '#c88d4b',
  b: '#9c6630',
  T: '#fff3d1',
};

const DANDAN_IDLE_0 = [
  '.......OOOO.............',
  '.....OOWWEEOO...........',
  '....OWWEEEEESO..........',
  '...OWWEEEEEEESO.........',
  '...OWEEEEEEEEESO........',
  '..OWEEEEEEEEEEESO.......',
  '..OEEEKEEEKEEEESO.......',
  '..OEEEKEEEKEEEESO..OO...',
  '..OEEPEEEEEPEEESO.OBTO..',
  '..OEEEEEEEEEEEESO.OBbO..',
  '..OEEESEEEEEEESSOOBbO...',
  '..OORRRRRRRRRROOOGGO....',
  '.ORrOORRRRRRROOOHOO.....',
  '.OO.OSSSSSSSSDO.OO......',
  '....OSSSSSSSDDO.........',
  '.....OODDDDDDO..........',
  '......OO...OO...........',
  '......OFO.OFO...........',
  '......OO...OO...........',
  '........................',
];

const DANDAN_IDLE_1 = [
  '........................',
  '.......OOOO.............',
  '.....OOWWEEOO...........',
  '....OWWEEEEESO..........',
  '...OWWEEEEEEESO.........',
  '...OWEEEEEEEEESO........',
  '..OWEEEEEEEEEEESO.......',
  '..OEEOKEEOKEEEESO...OO..',
  '..OEEPEEEEEPEEESO..OBTO.',
  '..OEEEEEEEEEEEESO..OBbO.',
  '..OEEESEEEEEEESSO.OBbO..',
  '..OORRRRRRRRRROO.OGGO...',
  '.ORrOORRRRRRROOO.OHO....',
  '.OO.OSSSSSSSSDO...OO....',
  '....OSSSSSSSDDO.........',
  '.....OODDDDDDO..........',
  '......OO...OO...........',
  '......OFO.OFO...........',
  '......OO...OO...........',
  '........................',
];

const DANDAN_RUN_0 = [
  '.......OOOO.............',
  '.....OOWWEEOO...........',
  '....OWWEEEEESO..........',
  '...OWWEEEEEEESO.........',
  '...OWEEEEEEEEESO........',
  '..OWEEEEEEEEEEESO.......',
  '..OEEEKEEEKEEEESO..OO...',
  '..OEEEKEEEKEEEESO.OBTO..',
  '..OEEPEEEEEPEEESO.OBbO..',
  '..OEEEEEEEEEEEESOOBbO...',
  '.OORRRRRRRRRRROOOGGO....',
  'ORrOOORRRRRROOO.OHO.....',
  'OO..OSSSSSSSSDO..OO.....',
  '....OSSSSSSSDDO.........',
  '.....OODDDDDDO..........',
  '.....OO.....OO..........',
  '....OFO......OFO........',
  '....OO.......OO.........',
  '........................',
  '........................',
];

const DANDAN_RUN_1 = [
  '........................',
  '.......OOOO.............',
  '.....OOWWEEOO...........',
  '....OWWEEEEESO..........',
  '...OWWEEEEEEESO.........',
  '...OWEEEEEEEEESO........',
  '..OWEEEEEEEEEEESO.......',
  '..OEEEKEEEKEEEESO...OO..',
  '..OEEEKEEEKEEEESO..OBTO.',
  '..OEEPEEEEEPEEESO..OBbO.',
  '..OORRRRRRRRRROO..OBbO..',
  '.ORrOORRRRRRROOO.OGGO...',
  '.OO.OSSSSSSSSDO..OHO....',
  '....OSSSSSSSDDO...OO....',
  '.....OODDDDDDO..........',
  '.......OO.OO............',
  '.......OFOFO............',
  '.......OO.OO............',
  '........................',
  '........................',
];

const DANDAN_RUN_2 = [
  '.......OOOO.............',
  '.....OOWWEEOO...........',
  '....OWWEEEEESO..........',
  '...OWWEEEEEEESO.........',
  '...OWEEEEEEEEESO........',
  '..OWEEEEEEEEEEESO.......',
  '..OEEEKEEEKEEEESO..OO...',
  '..OEEEKEEEKEEEESO.OBTO..',
  '..OEEPEEEEEPEEESO.OBbO..',
  '..OEEEEEEEEEEEESOOBbO...',
  '.OORRRRRRRRRRROOOGGO....',
  'ORrOOORRRRRROOO.OHO.....',
  'OO..OSSSSSSSSDO..OO.....',
  '....OSSSSSSSDDO.........',
  '.....OODDDDDDO..........',
  '......OO...OO...........',
  '.....OFO..OFO...........',
  '.....OO...OO............',
  '........................',
  '........................',
];

const DANDAN_JUMP = [
  '.......OOOO.............',
  '.....OOWWEEOO...........',
  '....OWWEEEEESO..........',
  '...OWWEEEEEEESO.........',
  '...OWEEEEEEEEESO...OO...',
  '..OWEEEEEEEEEEESO.OBTO..',
  '..OEEEKEEEKEEEESO.OBbO..',
  '..OEEEKEEEKEEEESOOBbO...',
  '..OEEPEEEEEPEEESOGGO....',
  '..OEEEEEEEEEEEESOOHO....',
  '.OORRRRRRRRRRROO..OO....',
  'ORrOOORRRRRROOO.........',
  'OO..OSSSSSSSSDO.........',
  '.....OSSSSSDDO..........',
  '......OODDDDO...........',
  '.....OO....OO...........',
  '....OFO....OFO..........',
  '....OO......OO..........',
  '........................',
  '........................',
];

const DANDAN_ATTACK_0 = [
  '.......OOOO.............',
  '.....OOWWEEOO...........',
  '....OWWEEEEESO..........',
  '...OWWEEEEEEESO.........',
  '...OWEEEEEEEEESO........',
  '..OWEEEEEEEEEEESO.......',
  '..OEEEKEEEKEEEESO.......',
  '..OEEEKEEEKEEEESO.......',
  '..OEEPEEEEEPEEESO.......',
  '..OEEEEEEEEEEEESO..OOOOO',
  '..OEEESEEEEEEESSOOOGBBTO',
  '..OORRRRRRRRRROOOHGBBbbO',
  '.ORrOORRRRRRROOO.OOGOOOO',
  '.OO.OSSSSSSSSDO.........',
  '....OSSSSSSSDDO.........',
  '.....OODDDDDDO..........',
  '.....OO.....OO..........',
  '....OFO.....OFO.........',
  '....OO......OO..........',
  '........................',
];

const DANDAN_ATTACK_1 = [
  '.......OOOO.............',
  '.....OOWWEEOO...........',
  '....OWWEEEEESO..........',
  '...OWWEEEEEEESO.........',
  '...OWEEEEEEEEESO........',
  '..OWEEEEEEEEEEESO.......',
  '..OEEEKEEEKEEEESO.......',
  '..OEEEKEEEKEEEESO.......',
  '..OEEPEEEEEPEEESO.......',
  '..OEEEEEEEEEEEESO.......',
  '..OEEESEEEEEEESSOOO.....',
  '..OORRRRRRRRRROOOHGO....',
  '.ORrOORRRRRRROOO.OGBBO..',
  '.OO.OSSSSSSSSDO...OBBTO.',
  '....OSSSSSSSDDO....OBbO.',
  '.....OODDDDDDO......OO..',
  '.....OO.....OO..........',
  '....OFO.....OFO.........',
  '....OO......OO..........',
  '........................',
];

const DANDAN_HURT = [
  '.......OOOO..T..........',
  '.....OOWWEEOOT..........',
  '....OWWEEEEESO..........',
  '...OWWEEEEEEESO.........',
  '...OWEEEEEEEEESO........',
  '..OWEEKEEEKEEEESO.......',
  '..OEEOEEEOEEEEESO.......',
  '..OEEPEEKPEEEEESO.......',
  '..OEEEEOKEEEEEESO.......',
  '..OEEEEEEEEEEEESO.......',
  '..OORRRRRRRRRROO........',
  '.ORrOORRRRRRROOO........',
  '.OO.OSSSSSSSSDO.........',
  '....OSSSSSSSDDO.........',
  '.....OODDDDDDO..........',
  '.....OO....OO...........',
  '....OFO....OFO..........',
  '....OO......OO..........',
  '........................',
  '........................',
];

const DANDAN_EAT_HUG = [
  '.......OOOO.............',
  '.....OOWWEEOO...........',
  '....OWWEEEEESO..........',
  '...OWWEEEEEEESO.........',
  '...OWEEEEEEEEESO........',
  '..OWEEEEEEEEEEESO.......',
  '..OEEOKEEOKEEEESO.......',
  '..OEKOOEKOEEEEESO.......',
  '..OEEPEEKPEEEEESO.......',
  '..OEEPPPEEPPEEESOO......',
  '..OEEESEEEEEEESSOWO.....',
  '..OORRRRRRRRRROOOWO.....',
  '.ORrOORRRRRRROOO.OO.....',
  '.OO.OSSSSSSSSDO.........',
  '....OSSSSSSSDDO.........',
  '.....OODDDDDDO..........',
  '......OO...OO...........',
  '......OFO.OFO...........',
  '......OO...OO...........',
  '........................',
];

// ============================================================
// 2. 小狸花「Jett」
// ============================================================
const CAT_PALETTE: Record<string, string> = {
  O: '#3a2c24',
  T: '#453830',
  M: '#9c8f7d',
  L: '#bdb19f',
  S: '#796d5d',
  W: '#fbf6ec',
  P: '#eb9e9f',
  E: '#97cf58',
  K: '#241b16',
  R: '#db4444',
  Y: '#ffe066',
};

const CAT_IDLE_0 = [
  '..............OO...OO...',
  '..OO.........OPLO.OPLO..',
  '.OTMO........OMTOMTMO...',
  '.OMTO.......OMTMMTMMLO..',
  '..OTMO......OMLEKEMLEKO.',
  '..OMTO..OOOOOMLWWPWWLO..',
  '...OMMOOLLTMMLOOWWWOO...',
  '...OOMMTMMTMMTMMORRYO...',
  '....OMMTMMTMMTMMSOWWO...',
  '....OMLMMMMTMMMSOWWO....',
  '.....OSSSSSSSSSSOWO.....',
  '......OOSSOO..OSSO......',
  '......OWWO....OWWO......',
  '......OOOO....OOOO......',
  '........................',
  '........................',
];

const CAT_IDLE_1 = [
  '..............OO...OO...',
  '...OO........OPLO.OPLO..',
  '..OTMO.......OMTOMTMO...',
  '..OMTO......OMTMMTMMLO..',
  '...OTMO.....OMLEKEMLEKO.',
  '...OMTO.OOOOOMLWWPWWLO..',
  '...OMMOOLLTMMLOOWWWOO...',
  '...OOMMTMMTMMTMMORRYO...',
  '....OMMTMMTMMTMMSOWWO...',
  '....OMLMMMMTMMMSOWWO....',
  '.....OSSSSSSSSSSOWO.....',
  '......OOSSOO..OSSO......',
  '......OWWO....OWWO......',
  '......OOOO....OOOO......',
  '........................',
  '........................',
];

const CAT_RUN_0 = [
  '...............OO...OO..',
  '..............OPLO.OPLO.',
  '..............OMTOMTMO..',
  '.OOO.........OMTMMTMMLO.',
  'OTMTOO..OOOO.OMLEKEMLEKO',
  '.OOOMMOOLLTMMOMLWWPWWLO.',
  '...OOMMTMMTMMTMOOWWWOO..',
  '....OMMTMMTMMTMMORRYO...',
  '....OMLMMMMTMMMSOWWO....',
  '.....OSSSSSSSSSSOWO.....',
  '....OSSO........OSSO....',
  '...OWWO..........OWWO...',
  '...OOO............OOO...',
  '........................',
  '........................',
  '........................',
];

const CAT_RUN_1 = [
  '........................',
  '..............OO...OO...',
  '.............OPLO.OPLO..',
  '..OOO........OMTOMTMO...',
  '.OTMTOO.OOOOOMTMMTMMLO..',
  '..OOMMOOLLTMMLMLEKEMLEKO',
  '...OOMMTMMTMMTMLWWPWWLO.',
  '....OMMTMMTMMTMMORRYO...',
  '....OMLMMMMTMMMSOWWO....',
  '.....OSSSSSSSSSSOWO.....',
  '.......OSSO..OSSO.......',
  '.......OWWO..OWWO.......',
  '.......OOO....OOO.......',
  '........................',
  '........................',
  '........................',
];

const CAT_JUMP = [
  '...............OO...OO..',
  '..............OPLO.OPLO.',
  '..............OMTOMTMO..',
  '.............OMTMMTMMLO.',
  '.............OMLEKEMLEKO',
  '.OOO....OOOO.OMLWWPWWLO.',
  'OTMTOO.OLLTMMMOOWWWOO...',
  '.OOMMMOMMTMMTMMORRYO....',
  '...OOMMTMMTMMMSOWWO.....',
  '....OSSSSSSSSSSOWO......',
  '...OSSO........OSSO.....',
  '..OWWO..........OWWO....',
  '..OOO............OOO....',
  '........................',
  '........................',
  '........................',
];

const CAT_POUNCE = [
  '...............OO...OO..',
  '..............OPLO.OPLO.',
  '..............OMTOMTMO..',
  '.OO..........OMTMMTMMLO.',
  'OTMO....OOOO.OMKEKEMKEKO',
  'OMTO...OLLTMMOMLWWPWWLO.',
  '.OMMO.OMMTMMTMOOWWWOO...',
  '..OOMMMMTMMTMMMORRYO.OO.',
  '...OMLMMMMTMMMSOWWO.OWWO',
  '....OSSSSSSSSSSOWO..OOO.',
  '...OSSO.......OSSO......',
  '..OWWO........OOO.......',
  '..OOO...................',
  '........................',
  '........................',
  '........................',
];

const CAT_SCARED = [
  '..OO..........OO...OO...',
  '.OTMO........OPLO.OPLO..',
  '.OMTO..OOOO..OMTOMTMO...',
  '.OTMO.OLLTMOOMTMMTMMLO..',
  '..OMMOMMTMMTMMLEKEMLEKO.',
  '..OOMMTMMTMMTMLWWPWWLO..',
  '...OMMTMMTMMTMOOWWWOO...',
  '...OSSSSOOSSMMORRYO.....',
  '....OSSO..OSSSOWWO......',
  '....OSSO..OSSOOWO.......',
  '....OWWO..OWWO..........',
  '....OOO...OOO...........',
  '........................',
  '........................',
  '........................',
  '........................',
];

const CAT_LOAF_0 = [
  '........................',
  '........................',
  '........................',
  '.............OO...OO....',
  '............OPLO.OPLO...',
  '............OMTOMTMO....',
  '.....OOOOO.OMTMMTMMLO...',
  '...OOLLTMMLOMKKOMKKOO...',
  '..OMMTMMTMMTMLWWPWWLO...',
  '.OOMMTMMTMMTMMORRYOO....',
  'OTMOMLMMMMTMMMSOWWWO....',
  'OMTOSSSSSSSSSSSWWWWO....',
  '.OO.OOOOOOOOOOOOOOO.....',
  '........................',
  '........................',
  '........................',
];

const CAT_LOAF_1 = [
  '........................',
  '........................',
  '........................',
  '.............OO...OO....',
  '............OPLO.OPLO...',
  '............OMTOMTMO....',
  '.....OOOOO.OMTMMTMMLO...',
  '...OOLLTMMLOMKKOMKKOO...',
  '..OMMTMMTMMTMLWWPWWLO...',
  '..OOMMTMMTMMTMORRYOO....',
  '.OTMOMLMMMMTMMSOWWWO....',
  '.OMTOSSSSSSSSSSWWWWO....',
  '..OO.OOOOOOOOOOOOOO.....',
  '........................',
  '........................',
  '........................',
];

const CAT_STRETCH = [
  '...OO...................',
  '..OTMO..................',
  '..OMTO..................',
  '...OTMO..OOO............',
  '...OMMO.OLLTO...........',
  '....OOMMTMMTMO..........',
  '....OMMTMMTMMMO.OO..OO..',
  '....OMLMMMTMMMSOPLO.OPLO',
  '....OSSO.OMMMMOMTOMTMO..',
  '....OSSO..OSSSSMTMTMLO..',
  '....OWWO...OORRYMWPWLO..',
  '....OOO.....OOWWWWWWWOO.',
  '.............OOOOOOOOOO.',
  '........................',
  '........................',
  '........................',
];

const CAT_GROOM_0 = [
  '...........OO...OO......',
  '..........OPLO.OPLO.....',
  '..........OMTOMTMO......',
  '.........OMTMMTMMLO.....',
  '.........OMKKOMKKOO.....',
  '.........OMLWWPWWLO.....',
  '........OOMMORRYOO......',
  '.......OLLTMOWWWO.......',
  '..OO..OMMTMMOWWWO.......',
  '.OTMO.OMMTMMSOWWO.......',
  '.OMTO.OMLMMMSOWO........',
  '..OOMMOSSSSSSOWO........',
  '....OO.OWWOOOWWO........',
  '.......OOOO.OOOO........',
  '........................',
  '........................',
];

const CAT_GROOM_1 = [
  '...........OO...OO......',
  '..........OPLO.OPLO.....',
  '..........OMTOMTMO......',
  '.........OMTMMTMMLO.....',
  '.........OMKKOMKKOOWO...',
  '.........OMLWWPWWOWWO...',
  '........OOMMORRYO.OO....',
  '.......OLLTMOWWWO.......',
  '..OO..OMMTMMOWWWO.......',
  '.OTMO.OMMTMMSOWWO.......',
  '.OMTO.OMLMMMSOWO........',
  '..OOMMOSSSSSSOWO........',
  '....OO.OWWOOOWWO........',
  '.......OOOO.OOOO........',
  '........................',
  '........................',
];

// ============================================================
// 3. 好朋友：小井 (Xiao Jing — Straw Hat + Overalls)
// ============================================================
const XIAOJING_PALETTE: Record<string, string> = {
  O: '#3f2316',
  H: '#f5cc64',
  h: '#c99336',
  R: '#e04848',
  S: '#ffe0bd',
  s: '#ebb990',
  K: '#2b1b15',
  P: '#f4998d',
  W: '#fff8e6',
  B: '#4c79b8',
  b: '#35568a',
  Y: '#ffd95b',
  F: '#7a4826',
};

const XIAOJING_0 = [
  '......OOOOOOOO......',
  '....OOHHHHHHHHOO....',
  '...OHHHHHHHHHhhO....',
  '..OORRRRRRRRRROO....',
  '.OOHHHHHHHHHHHHHOO..',
  '.OOOOOOOOOOOOOOOOO..',
  '....OKKSSSSSSKKO....',
  '....OKSSKSSKSSKO....',
  '....OSPSsSSsSPSO....',
  '....OSSSSSSSSSSO....',
  '.....OOSSSSSSOO.....',
  '...OOWWBBBBBBWWOO...',
  '..OSOWBYBBBBYBWOSO..',
  '..OO.OBBBBBBBBO.OO..',
  '.....OBBbbbbBBO.....',
  '.....OBBBbBBBBO.....',
  '.....OBBO..OBBO.....',
  '.....OBBO..OBBO.....',
  '.....OFFO..OFFO.....',
  '.....OOOO..OOOO.....',
];

const XIAOJING_WAVE = [
  '......OOOOOOOO......',
  '....OOHHHHHHHHOO....',
  '...OHHHHHHHHHhhO....',
  '..OORRRRRRRRRROO....',
  '.OOHHHHHHHHHHHHHOO..',
  '.OOOOOOOOOOOOOOOOO..',
  '....OKKSSSSSSKKO.OO.',
  '....OKSSKSSKSSKOOSO.',
  '....OSPSsSSsSPSOOWO.',
  '....OSSSSSSSSSSOWO..',
  '.....OOSSSSSSOOOWO..',
  '...OOWWBBBBBBWWOO...',
  '..OSOWBYBBBBYBBO....',
  '..OO.OBBBBBBBBO.....',
  '.....OBBbbbbBBO.....',
  '.....OBBBbBBBBO.....',
  '.....OBBO..OBBO.....',
  '.....OBBO..OBBO.....',
  '.....OFFO..OFFO.....',
  '.....OOOO..OOOO.....',
];

// ============================================================
// 4. 三色蘑菇 + 不死图腾 + 木宝箱 + 6 件小井线索 + 6 把武器图标
// ============================================================
const MUSHROOM_PALETTE: Record<string, string> = {
  O: '#472518',
  R: '#e34848',
  r: '#b82a31',
  W: '#fff8e2',
  S: '#f5e4c2',
  s: '#d4b78b',
  G: '#ffd852',
  g: '#e19529',
  L: '#56b9f5',
  l: '#2b7bc4',
  C: '#c2fbff',
  c: '#d9f2ff',
};

const MUSHROOM_RED = [
  '....OOOOOO....',
  '..OORRWWRROO..',
  '.ORRRWWRRRRRO.',
  '.ORRRRRRRWWRO.',
  'ORWWRRRRRWWRrO',
  'ORWWRRRRRRRrrO',
  'OrrrrrrrrrrrrO',
  '.OOOOOOOOOOOO.',
  '....OSSssO....',
  '...OSSSssSO...',
  '...OSSSssSO...',
  '...OSSSssSO...',
  '....OssssO....',
  '.....OOOO.....',
];

const MUSHROOM_GLOW = [
  '.....OOOO.....',
  '...OOLLCCOO...',
  '..OLLCCLLLLOO.',
  '.OLLLLLLLLCCLO',
  '.OLCCLLLLLllLO',
  'OLLLLLLLLLlllO',
  'OllllllllllllO',
  '.OOOOOOOOOOOO.',
  '....OcccSO....',
  '....OcccSO....',
  '...OcccSsSO...',
  '...OcccSsSO...',
  '....OssssO....',
  '.....OOOO.....',
];

const MUSHROOM_GOLDEN = [
  '...OOOOOOOO...',
  '.OOGGWWGGGGGO.',
  'OGGGWGGGGGGGgO',
  'OGGGGGGGGGggGO',
  '.OGgggggggggO.',
  '..OOggggggOO..',
  '....OGGGgO....',
  '....OGGGgO....',
  '...OOGGGgOO...',
  '...OGGGGggO...',
  '....OGGggO....',
  '....OGgggO....',
  '.....OggO.....',
  '......OO......',
];

const TOTEM_PALETTE: Record<string, string> = {
  O: '#4f2c10',
  W: '#fffbe0',
  G: '#ffd94a',
  g: '#d99524',
  d: '#a66514',
  E: '#57eb76',
  e: '#2ea852',
};

const TOTEM_SPRITE = [
  '.....OOOOOO.....',
  '....OGWWGGGO....',
  '...OGWGGGGggO...',
  '...OGEEGGEEgO...',
  '...OGEeGGeEgO...',
  '.OOOGGGGGGGgOOO.',
  'OGWGGGGGGGGGGggO',
  'OGGGgOGGGGgOGggO',
  '.OOOdOGGGGdOdddO',
  '....OOGGGGdOO...',
  '....OGWGGGgO....',
  '....OGGGGGgO....',
  '.....OGGGgO.....',
  '.....OGGggO.....',
  '......OggO......',
  '.......OO.......',
];

const CHEST_PALETTE: Record<string, string> = {
  O: '#3b1d0d',
  W: '#b56d33',
  w: '#85491e',
  d: '#5c2e12',
  G: '#ffd95b',
  g: '#c98d24',
  L: '#fff6b8',
};

const CHEST_CLOSED = [
  '................',
  '................',
  '..OOOOOOOOOOOO..',
  '.OGGGGGGGGGGGGO.',
  'OGWWWWWWWWWWWWGO',
  'OGwwwwwwwwwwwwGO',
  'OOGGGGOLLOGGGGOO',
  'OGWWWWOGGOWWWWGO',
  'OGwwwwOGGOwwwwGO',
  'OGwwwwOOOOwwwwGO',
  'OGddddddddddddGO',
  'OGwwwwwwwwwwwwGO',
  'OGddddddddddddGO',
  '.OGGGGGGGGGGGGO.',
  '..OOOOOOOOOOOO..',
  '................',
];

const CHEST_OPEN = [
  '..OOOOOOOOOOOO..',
  '.OGGGGGGGGGGGGO.',
  'OGddddddddddddGO',
  'OGwwwwwwwwwwwwGO',
  '.OOOOOOOOOOOOOO.',
  'OLLLLLLLLLLLLLLO',
  'OGWWWWWWWWWWWWGO',
  'OGwwwwOGGOwwwwGO',
  'OGwwwwOOOOwwwwGO',
  'OGddddddddddddGO',
  'OGwwwwwwwwwwwwGO',
  'OGddddddddddddGO',
  '.OGGGGGGGGGGGGO.',
  '..OOOOOOOOOOOO..',
  '................',
  '................',
];

const CLUE_PALETTE: Record<string, string> = {
  O: '#3f2214',
  H: '#f5cc64',
  h: '#c99336',
  R: '#e34848',
  r: '#a82a2a',
  W: '#fffbe6',
  C: '#8bf7ff',
  c: '#4cbce0',
  G: '#ffd852',
  g: '#d49024',
  M: '#5c4b42',
  P: '#ff9ec4',
  B: '#5982c9',
};

const CLUE_STRAW_HAT = [
  '..............',
  '....OOOOOO....',
  '...OHHHHHhO...',
  '..OHHWWWHHhO..',
  '..ORRRRRRRRO..',
  '.OOHHHHHHHHOO.',
  'OHHHHHHHHHHHhO',
  'OOhhhhhhhhhhOO',
  '.OOOOOOOOOOOO.',
  '..............',
  '..............',
  '..............',
];

const CLUE_SHELL_WHISTLE = [
  '..............',
  '....OOOOOO....',
  '..OOPPPWWPOO..',
  '.OPWWPPPPPPPO.',
  '.OPWPPCCPPPPO.',
  '.OPPPCCCCPPPO.',
  '..OPPPCCPPPO..',
  '...OOPPPPOO...',
  '.....OOOO.....',
  '..............',
  '..............',
  '..............',
];

const CLUE_STAR_LANTERN = [
  '.....OOOO.....',
  '....OM..MO....',
  '...OOMMMMOO...',
  '..OGGGGGGGGO..',
  '..OMCCWWCCMO..',
  '..OMCWCCWCMO..',
  '..OMCCWWCCMO..',
  '..OMcCCCCcMO..',
  '..OGGGGGGGGO..',
  '...OMMMMMMO...',
  '....OOOOOO....',
  '..............',
];

const CLUE_CRYSTAL_NOTES = [
  '..............',
  '..OOOOOOOOOO..',
  '.OBWWWWWWWWBO.',
  '.OBWCCWWWWBBO.',
  '.OBWCCWMMWBBO.',
  '.OBWWWWWWWBBO.',
  '.OBWMMMMMWBBO.',
  '.OBWWCCWWWBBO.',
  '.OBBBBBBBBBBO.',
  '..OOOOOOOOOO..',
  '..............',
  '..............',
];

const CLUE_FIRE_APRON = [
  '....OOOOOO....',
  '...OR....RO...',
  '...ORRRRRRO...',
  '..OORRRRRROO..',
  '..ORRRGGGRRO..',
  '..ORRGWWGRRO..',
  '..ORRRGGGRRO..',
  '..ORRRRRRRRO..',
  '..OrrrrrrrrO..',
  '...OOOOOOOO...',
  '..............',
  '..............',
];

const CLUE_LUCKY_BELL = [
  '.....OOOO.....',
  '....ORRRRO....',
  '...ORrOORrO...',
  '....OOGGOO....',
  '...OGWGGGgO...',
  '..OGWWGGGGgO..',
  '..OGGGGGGGgO..',
  '..OGGGOOGGgO..',
  '..OGggOOggGO..',
  '...OggggggO...',
  '....OOOOOO....',
  '..............',
];

// 6 Distinct Weapon Icons (12x12)
const WEAPON_PALETTE: Record<string, string> = {
  O: '#3b1e0e',
  W: '#fff9d6',
  B: '#d49552',
  b: '#9c622c',
  G: '#ffd852',
  g: '#d49024',
  R: '#e84848',
  S: '#7ef2ff',
  P: '#b47cff',
  K: '#7c879e',
  k: '#4f576b',
  N: '#ff7b24',
  E: '#55ad39',
};

const ICON_SWORD = [
  '........OOO.',
  '.......OBWO.',
  '......OBWBO.',
  '.....OBBBO..',
  '....OBBBO...',
  '..OOGGGO....',
  '..OGGOO.....',
  '...OBGO.....',
  '..OBO.......',
  '.OBO........',
  '.OO.........',
  '............',
];

const ICON_SLINGSHOT = [
  '.OO.....OO..',
  'OBBO...OBBO.',
  'ORRO...ORRO.',
  '.OBBO.OBBO..',
  '..OBBOBBO...',
  '...OBBBO....',
  '....OBO.....',
  '....OBO.....',
  '....ObO.....',
  '....ObO.....',
  '....OOO.....',
  '............',
];

const ICON_BOOMERANG = [
  '....OOOOOO..',
  '..OOGWWGGGO.',
  '.OGWGGGGgO..',
  'OGGGgOOOO...',
  'OGGgO.......',
  'OGGgO.......',
  '.OGGgO......',
  '..OGGgO.....',
  '...OGggO....',
  '....OOO.....',
  '............',
  '............',
];

const ICON_WAND = [
  '.......O.O..',
  '......OGWGO.',
  '.....OGWWWGO',
  '......OGWGO.',
  '.....OPO.O..',
  '....OPO.....',
  '...OPO......',
  '..OPO.......',
  '.OPO........',
  '.OO.........',
  '............',
  '............',
];

const ICON_HAMMER = [
  '..OOOOOOOO..',
  '.OKWKKKKkKO.',
  '.OKKKSSKkKO.',
  '.OKkkkkkkKO.',
  '..OOOOBOOO..',
  '.....OBO....',
  '.....OBO....',
  '.....OBO....',
  '.....ObO....',
  '.....ObO....',
  '.....OOO....',
  '............',
];

const ICON_PUMPKIN = [
  '.....OO.....',
  '....OEEO....',
  '..OONNNNOO..',
  '.ONWWNNNNNO.',
  'ONNWNNNNNNNO',
  'ONNGGONNGGNO',
  'ONNNNNNNNNNO',
  'ONNNGGGGGNNO',
  '.ONNNNNNNNO.',
  '..OONNNNOO..',
  '....OOOO....',
  '............',
];

// ============================================================
// 5. 怪物 + 海滩蟹 + 熔岩史莱姆 + 岩石傀儡小 Boss + 三形态史莱姆王
// ============================================================
const SLIME_GREEN_PALETTE: Record<string, string> = {
  O: '#264724',
  W: '#ebffd8',
  L: '#9be862',
  M: '#67bd46',
  D: '#408c32',
  K: '#212b1b',
  P: '#f09488',
};

const SLIME_BLUE_PALETTE: Record<string, string> = {
  O: '#1e3552',
  W: '#e0f8ff',
  L: '#7cd4f5',
  M: '#479dd4',
  D: '#2d6ea3',
  K: '#182436',
  P: '#f29eb4',
};

const SLIME_LAVA_PALETTE: Record<string, string> = {
  O: '#471212',
  W: '#fff8b0',
  L: '#ffba38',
  M: '#f05a24',
  D: '#b8251e',
  K: '#2b0b0b',
  P: '#ffe46b',
};

const SLIME_IDLE = [
  '.......OO.........',
  '......OLMO........',
  '.....OOMMOO.......',
  '...OOLLLLMMOO.....',
  '..OLWWLLLLMMMO....',
  '.OLWWLLLLLMMMMO...',
  '.OLLLLLMMMMMMDO...',
  'OLLMKKMMKKMMMDO...',
  'OLLMKKMMKKMMMDO...',
  'OOMPMMMMMMPMMDO...',
  'OMMMMMMMMMMMMDO...',
  'OMMMMMDDDDDDDDO...',
  '.ODDDDDDDDDDDO....',
  '..OOOOOOOOOOO.....',
];

const SLIME_SQUISH = [
  '..................',
  '..................',
  '.......OO.........',
  '.....OOMMOO.......',
  '..OOOLLLLMMOOO....',
  '.OLWWLLLLLMMMMO...',
  'OLLLLLMMMMMMMMDO..',
  'OLLMKKMMKKMMMMDO..',
  'OMMPMMMMMMPMMMDO..',
  'OMMMMMMMMMMMMMDO..',
  'OMMMMMDDDDDDDDDO..',
  'ODDDDDDDDDDDDDDO..',
  '.OOOOOOOOOOOOOO...',
  '..................',
];

const SLIME_JUMP = [
  '.......OO.........',
  '......OLMO........',
  '....OOLLMMOO......',
  '...OLWWLLMMMO.....',
  '..OLWWLLLLMMMO....',
  '..OLLLLLMMMMDO....',
  '..OLLMKKMKKMDO....',
  '..OLLMKKMKKMDO....',
  '..OMMPMMMPMMDO....',
  '..OMMMMMMMMMDO....',
  '...OMMDDDDDDO.....',
  '...ODDDDDDDDO.....',
  '....OOOOOOOO......',
  '..................',
];

const CRAB_PALETTE: Record<string, string> = {
  O: '#471515',
  W: '#ffd9cc',
  L: '#ff7059',
  M: '#e04238',
  D: '#a62626',
  E: '#ffffff',
  K: '#1f1010',
};

const CRAB_0 = [
  '.OO..............OO.',
  'OLLO...OO..OO...OLLO',
  'OLMO..OEKOOEKO..OMLO',
  '.OOMOO..O..O..OOMOO.',
  '...OOLLLLLLLLLLOO...',
  '..OLWWLLLLMMMMMMMO..',
  '.OLWWLLLLLMMMMMMMDO.',
  '.OLLLLMMMMMMMMMMMDO.',
  '..OMMMMMDDDDDDDDDO..',
  '...OODDDDDDDDDDOO...',
  '..OO..OO....OO..OO..',
  '.OO..OO......OO..OO.',
  '....................',
];

const CRAB_1 = [
  '..OO............OO..',
  '.OLLO..OO..OO..OLLO.',
  '.OLMO.OEKOOEKO.OMLO.',
  '..OOMOO.O..O.OOMOO..',
  '...OOLLLLLLLLLLOO...',
  '..OLWWLLLLMMMMMMMO..',
  '.OLWWLLLLLMMMMMMMDO.',
  '.OLLLLMMMMMMMMMMMDO.',
  '..OMMMMMDDDDDDDDDO..',
  '...OODDDDDDDDDDOO...',
  '...OO..OO..OO..OO...',
  '....OO..OO..OO..OO..',
  '....................',
];

const BEETLE_PALETTE: Record<string, string> = {
  O: '#2e1d26',
  W: '#ffe9d1',
  L: '#b85c48',
  M: '#8a3936',
  D: '#5c2329',
  H: '#e6b865',
  K: '#1f1419',
  E: '#ffef78',
};

const BEETLE_WALK_0 = [
  '......OOOOOO........',
  '....OOLLLLMMOO......',
  '...OLWWLLLLMMMO..OO.',
  '..OLWWLLLLLMMMOOOHHO',
  '.OLLLLMMMMMMMDOOHHO.',
  '.OMMMMMMMMMMMDOOO...',
  'OMMMMMDDDDDDMMKEO...',
  'OMDDDDDDDDDDMMMOO...',
  'OODDDDDDDDDDDDOO....',
  '..OO..OO..OO..OO....',
  '.OO..OO..OO..OO.....',
  '....................',
];

const BEETLE_WALK_1 = [
  '......OOOOOO........',
  '....OOLLLLMMOO......',
  '...OLWWLLLLMMMO..OO.',
  '..OLWWLLLLLMMMOOOHHO',
  '.OLLLLMMMMMMMDOOHHO.',
  '.OMMMMMMMMMMMDOOO...',
  'OMMMMMDDDDDDMMKEO...',
  'OMDDDDDDDDDDMMMOO...',
  'OODDDDDDDDDDDDOO....',
  '...OO..OO..OO..OO...',
  '....OO..OO..OO..OO..',
  '....................',
];

const CROW_PALETTE: Record<string, string> = {
  O: '#1a1b28',
  L: '#5c6185',
  M: '#3b3e59',
  D: '#26283b',
  B: '#f2a63d',
  b: '#c77522',
  W: '#ffffff',
  E: '#ffde59',
};

const CROW_UP = [
  '...OOO..............',
  '..OLMOO.....OOOO....',
  '..OMMMOO..OOLLMMO...',
  '...OMMMMOOMMLLMMMO..',
  '....OMMMMMMMMWEMMOO.',
  '.....OMMMMMMMEMMMBBO',
  '......ODDDDDDMMMBbbO',
  '.......OODDDDDDDOOO.',
  '.........OO..OO.....',
  '....................',
];

const CROW_DOWN = [
  '....................',
  '............OOOO....',
  '..........OOLLMMO...',
  '.....OOOOOMMLLMMMO..',
  '...OOLLMMMMMMWEMMOO.',
  '..OLMMMMDDDDMEMMMBBO',
  '..OMMMOODDDDDMMMBbbO',
  '...OOO...OODDDDDOOO.',
  '...........OO..OO...',
  '....................',
];

const SHROOMLING_PALETTE: Record<string, string> = {
  O: '#2e1636',
  C: '#874596',
  c: '#5c2a6b',
  S: '#b8f55d',
  B: '#d8c7dc',
  b: '#a892b0',
  E: '#ffef6b',
  K: '#26102b',
};

const SHROOMLING_0 = [
  '....OOOOOOOO....',
  '..OOCCSSCCCCOO..',
  '.OCCCSSCCCCCCcO.',
  'OCCCCCCCCCSSCCcO',
  'OCSSCCCCCSSCCCcO',
  'OccccccccccccccO',
  '.OOOOOOOOOOOOOO.',
  '...OBBBBBbbBO...',
  '..OBBKEBBKEbBO..',
  '..OBBBBBBBbbBO..',
  '...OBBBbbbbbO...',
  '....Obb..bbO....',
  '....OO....OO....',
  '................',
];

const SHROOMLING_1 = [
  '................',
  '....OOOOOOOO....',
  '..OOCCSSCCCCOO..',
  '.OCCCSSCCCCCCcO.',
  'OCCCCCCCCCSSCCcO',
  'OCSSCCCCCSSCCCcO',
  'OccccccccccccccO',
  '.OOOOOOOOOOOOOO.',
  '...OBBBBBbbBO...',
  '..OBBKEBBKEbBO..',
  '..OBBBBBBBbbBO..',
  '...OBBBbbbbbO...',
  '.....Obb.bbO....',
  '.....OO...OO....',
];

// Mine Mid-Boss: 岩石傀儡 (Rock Golem, 28x28)
const GOLEM_PALETTE: Record<string, string> = {
  O: '#1e2236',
  L: '#8b95b8',
  M: '#636c8f',
  D: '#424866',
  C: '#8ef5ff', // Glowing crystal shards!
  c: '#4ab8e0',
  E: '#ffe46b',
};

const GOLEM_IDLE = [
  '........OO......OO..........',
  '.......OCCO....OCCO.........',
  '......OCCCCOOOOCCCCO........',
  '.....OOLCCLLLLLLCCLOO.......',
  '....OLLLLLLLLLLLMMMMMO......',
  '...OLLLLLMMMMMMMMMMMMMO.....',
  '..OLLLLMMOOOMMMMOOOMMMDO....',
  '..OLLLLMOEEOMMMOEEOMMMDO....',
  '..OLLLLMMOOOMMMMOOOMMMDO....',
  '.OOLLLMMMMMMMMMMMMMMMMDOO...',
  'OLLLLLMMOOOMMMMMMOOOMMMMDO..',
  'OLLMMMDOMCCMMMMMMCCMODMMMDO.',
  'OMMMMMDOMCCMMMMMMCCMODMMMDO.',
  'OMMMMMDOMMMMMMMMMMMMODMMMDO.',
  'OMMMMMDOMMMMMDDDDDDMODMMMDO.',
  '.OOMMMDOMDDDDDDDDDDMODMMOO..',
  '..OOMMDODDDDDDDDDDDDODMMO...',
  '...OOODODDDDDDDDDDDDODOO....',
  '......ODDDDDOOODDDDDO.......',
  '......ODDDDO...ODDDDO.......',
  '......ODDDDO...ODDDDO.......',
  '.....OODDDDO...ODDDDOO......',
  '.....OOOOOOO...OOOOOOO......',
];

// Boss Phase 1 / 2 / 3
const BOSS1_PALETTE: Record<string, string> = {
  O: '#1e3e22',
  G: '#ffd852',
  g: '#d49024',
  R: '#e83f48',
  B: '#59c7ff',
  W: '#eeffd9',
  L: '#98ec63',
  M: '#5ec444',
  D: '#388c31',
  K: '#182416',
  E: '#fff078',
};

const BOSS2_PALETTE: Record<string, string> = {
  O: '#2b133d',
  G: '#e8a8ff',
  g: '#a34de0',
  R: '#ff4f7b',
  B: '#7af2ff',
  W: '#f7d9ff',
  L: '#c26ef2',
  M: '#8e3bc9',
  D: '#5b1e8c',
  K: '#1d0d29',
  E: '#ffe86b',
  S: '#f5b8ff',
};

const BOSS3_PALETTE: Record<string, string> = {
  O: '#170f2e',
  G: '#ffe46b',
  g: '#e89923',
  R: '#ff527a',
  B: '#7ef4ff',
  W: '#fff8c4',
  L: '#56399e',
  M: '#35206b',
  D: '#1f1242',
  K: '#0e0721',
  E: '#7ef4ff',
  S: '#ff7db0',
};

const BOSS_IDLE = [
  '.............OO....OO....OO.............',
  '............OGGO..OGGO..OGGO............',
  '............OGGGOOGGGGOOGGGO............',
  '............OGRGOGBGGGBOGRGO............',
  '............OGGGGGGGGGGGGGGO............',
  '............OggggggggggggggO............',
  '..........OOOOOOOOOOOOOOOOOOOO..........',
  '.......OOOLLLLLLLLLLLLMMMMMMMMOOO.......',
  '.....OOLLWWWLLLLLLLLLLMMMMMMMMMMMOO.....',
  '....OLLWWWWLLLLLLLLLLLMMMMMMMMMMMMMO....',
  '...OLLWWWLLLLLLLLLLLLLMMMMMMMMMMMMMDO...',
  '..OLLLLLLLLLLLLLLLLLLLMMMMMMMMMMMMMMDO..',
  '.OLLLLLLLLLLLLMMMMMMMMMMMMMMMMMMMMMMMDO.',
  '.OLLLLLLLLLMMMMMOOOMMMMMMMOOOMMMMMMMMDO.',
  'OLLLLLLLLLMMMMMOKKOMMMMMMOKKOMMMMMMMMDO.',
  'OLLLLLLLLLMMMMMOKEOMMMMMMOKEOMMMMMMMMDO.',
  'OLLLLLLLLLMMMMMMOOOMMMMMMMOOOMMMMMMMMDO.',
  'OLLLLLLLLLMMMMMMMMMMMMMMMMMMMMMMMMMMMDO.',
  'OMMMMMMMMMMMMMMMMMOOOMMMMMMMMMMMMMMMMDO.',
  'OMMMMMMMMMMMMMMMMOOKOOMMMMMMMMMMMMMMMDO.',
  'OMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMDO.',
  'OMMMMMMMMMMMMMDDDDDDDDDDDDDDDDDDDDDDDDO.',
  '.OMMMMMMDDDDDDDDDDDDDDDDDDDDDDDDDDDDDO..',
  '..ODDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDO...',
  '...OOODDDDDDDDDDDDDDDDDDDDDDDDDDDOOO....',
  '......OOOOOOOOOOOOOOOOOOOOOOOOOO........',
];

const BOSS_SQUISH = [
  '........................................',
  '........................................',
  '.............OO....OO....OO.............',
  '............OGGO..OGGO..OGGO............',
  '............OGGGOOGGGGOOGGGO............',
  '............OGRGOGBGGGBOGRGO............',
  '............OGGGGGGGGGGGGGGO............',
  '..........OOggggggggggggggggOO..........',
  '......OOOOLLLLLLLLLLLLMMMMMMMMOOOO......',
  '....OOLLWWWLLLLLLLLLLLMMMMMMMMMMMMOO....',
  '..OOLLWWWWLLLLLLLLLLLLMMMMMMMMMMMMMMOO..',
  '.OLLLLWWWLLLLLLLLLLLLLMMMMMMMMMMMMMMMDO.',
  'OLLLLLLLLLLMMMMMOOOMMMMMMMOOOMMMMMMMMMDO',
  'OLLLLLLLLLLMMMMOKKOMMMMMMOKKOMMMMMMMMMDO',
  'OLLLLLLLLLLMMMMOKEOMMMMMMOKEOMMMMMMMMMDO',
  'OLLLLLLLLLLMMMMMOOOMMMMMMMOOOMMMMMMMMMDO',
  'OMMMMMMMMMMMMMMMMMOOOMMMMMMMMMMMMMMMMMDO',
  'OMMMMMMMMMMMMMMMMOOKOOMMMMMMMMMMMMMMMMDO',
  'OMMMMMMMMMMMMMDDDDDDDDDDDDDDDDDDDDDDDDDO',
  'OMMMMMMDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDO',
  '.ODDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDO.',
  '..OOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOO..',
  '........................................',
  '........................................',
  '........................................',
  '........................................',
];

const BOSS_PHASE2_IDLE = [
  '......OO.....OO....OO....OO.....OO......',
  '.....OSSO...OGGO..OGGO..OGGO...OSSO.....',
  '....OSWSSO..OGGGOOGGGGOOGGGO..OSWSSO....',
  '.....OSSO...OGRGOGBGGGBOGRGO...OSSO.....',
  '......OO....OGGGGGGGGGGGGGGO....OO......',
  '..........OOggggggggggggggggOO..........',
  '....OO..OOLLLLLLLLLLLLMMMMMMMMOO..OO....',
  '...OSSOLLWWWLLLLLLLLLLMMMMMMMMMMMOSSO...',
  '..OSWSLLWWWWLLLLLLLLLLMMMMMMMMMMMMSWSO..',
  '...OOSLLWWWLLLLLLLLLLLMMMMMMMMMMMMSSOO..',
  '..OLLLLLLLLLLLLLLLLLLLMMMMMMMMMMMMMMDO..',
  '.OLLLLLLLLLLLLMMMMMMMMMMMMMMMMMMMMMMMDO.',
  '.OLLLLLLLLLMMMMMOOOMMMMMMMOOOMMMMMMMMDO.',
  'OLLLLLLLLLMMMMMOEEOMMMMMMOEEOMMMMMMMMDO.',
  'OLLLLLLLLLMMMMMOKKOMMMMMMOKKOMMMMMMMMDO.',
  'OLLLLLLLLLMMMMMMOOOMMMMMMMOOOMMMMMMMMDO.',
  'OLLLLLLLLLMMMMMMMMMMMMMMMMMMMMMMMMMMMDO.',
  'OMMMMMMMMMMMMMMMOORRRROOMMMMMMMMMMMMMDO.',
  'OMMMMMMMMMMMMMMMOOKKKKOOMMMMMMMMMMMMMDO.',
  'OMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMMDO.',
  'OMMMMMMMMMMMMMDDDDDDDDDDDDDDDDDDDDDDDDO.',
  '.OMMMMMMDDDDDDDDDDDDDDDDDDDDDDDDDDDDDO..',
  '..ODDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDO...',
  '...OOODDDDDDDDDDDDDDDDDDDDDDDDDDDOOO....',
  '......OOOOOOOOOOOOOOOOOOOOOOOOOO........',
  '........................................',
];

const BOSS_PHASE3_FLOAT = [
  '.............OO....OO....OO.............',
  '............OGGO..OGGO..OGGO............',
  '............OGGGOOGGGGOOGGGO............',
  '............OGRGOGBGGGBOGRGO............',
  '............OGGGGGGGGGGGGGGO............',
  '.............OggggggggggggO.............',
  '........................................',
  '......OOOOOLLLLLLLLLLLLMMMMMMMMOOOO.....',
  '....OOLLLLLLWWLLLLLLLLLMMMMMMMMMMMOO....',
  '...OLLLLLLWWWWLLLLLLLLLMMMMMMMMMMMMMO...',
  '..OLLLLLLLLWWLLLLLLLLLLMMMMMMMMMMMMMDO..',
  '.OLLLLLLLLLLLLLLLLMMMMMMMMMMMMMMMMMMMDO.',
  '.OLLLLLLLLLMMMMMOOOMMMMMMMOOOMMMMMMMMDO.',
  'OLLLLLLLLLMMMMMOEEOMMMMMMOEEOMMMMMMMMDO.',
  'OLLLLLLLLLMMMMMOEWOMMMMMMOEWOMMMMMMMMDO.',
  'OLLLLLLLLLMMMMMMOOOMMMMMMMOOOMMMMMMMMDO.',
  'OLLLLLLLLLMMMMMMMMWWWWWMMMMMMMMMMMMMMDO.',
  'OMMMMMMMMMMMMMMMMWGGGGGMMMMMMMMMMMMMMDO.',
  'OMMMMMMMMMMMMMMMMWGGGGGMMMMMMMMMMMMMMDO.',
  'OMMMMMMMMMMMMMDDDDWWWWWDDDDDDDDDDDDDDDO.',
  '.OMMMMMMDDDDDDDDDDDDDDDDDDDDDDDDDDDDDO..',
  '..ODDDDDOOODDDDDDOOODDDDDDOOODDDDDDDO...',
  '...OSSO.....OSSO.....OSSO.....OSSO......',
  '....OO.......OO.......OO.......OO.......',
  '........................................',
  '........................................',
];

const HEART_PALETTE: Record<string, string> = {
  O: '#471b1b',
  W: '#ffe1c0',
  R: '#ef5561',
  D: '#ad242c',
  E: '#694a42',
  e: '#4d332d',
};

const HEART_FULL = [
  '.OOO...OOO.',
  'ORWRO.ORWRO',
  'OWRRRORRRDO',
  'ORRRRRRRRDO',
  'ORRRRRRRRDO',
  '.ORRRRRRDO.',
  '..ORRRRDO..',
  '...ORRDO...',
  '....ODO....',
  '.....O.....',
];

const HEART_HALF = [
  '.OOO...OOO.',
  'ORWRO.OeeeO',
  'OWRRROeeeeO',
  'ORRRRReeeeO',
  'ORRRRReeeeO',
  '.ORRRReeeO.',
  '..ORRRReO..',
  '...ORReO...',
  '....OeO....',
  '.....O.....',
];

const HEART_EMPTY = [
  '.OOO...OOO.',
  'OEEEe.OEEEe',
  'OEeeeOeeeeO',
  'OeeeeeeeeeO',
  'OeeeeeeeeeO',
  '.OeeeeeeeO.',
  '..OeeeeeO..',
  '...OeeeO...',
  '....OeO....',
  '.....O.....',
];

const COIN = [
  '..OOOO..',
  '.OYHHYO.',
  'OYHWYLSO',
  'OYHYYLSO',
  'OYHYYLSO',
  'OYHYYLSO',
  '.OYSSSO.',
  '..OOOO..',
];
const COIN_PALETTE = { O: '#75401c', Y: '#f9cc50', H: '#ffe892', W: '#fff4c9', L: '#eaaa32', S: '#be6d1f' };

const DASH_PALETTE: Record<string, string> = {
  O: '#28738d', W: '#f0fffb', E: '#c8fcf9', S: '#75ddeb', D: '#4db3d1',
  K: '#6ed1e0', P: '#e4ffef', R: '#b0edff', r: '#54b5d2', F: '#a5edee',
  H: '#65bccf', G: '#ffefb5', B: '#a2ebf4', b: '#61c7dd', T: '#f2fff8',
};

// The three bands form a tapered crescent with a bright leading edge.
const SWING_ROWS = [
  '...OOO.................',
  '.....OOHHH.............',
  '.......OOOHHH..........',
  '.........OOOHHHH.......',
  '...........OOOHHHW.....',
  '............OOOHHHW....',
  '.............OOOHHHW...',
  '..............OOOHHHW..',
  '...............OOOHHHW.',
  '...............OOOHHHW.',
  '...............OOHHHWW.',
  '..............OOOHHHW..',
  '..............OOHHHWW..',
  '.............OOHHHWW...',
  '............OOHHHWW....',
  '..........OOHHHWW......',
  '.........OOHHWW........',
  '.......OOHWW...........',
  '.....OOHW..............',
  '...OOO.................',
];

export interface SpriteAtlas {
  dandan: {
    idle: BakedSprite[];
    run: BakedSprite[];
    jump: BakedSprite;
    dash: BakedSprite;
    attack: BakedSprite[];
    hurt: BakedSprite;
    eat: BakedSprite;
  };
  cat: {
    idle: BakedSprite[];
    run: BakedSprite[];
    jump: BakedSprite;
    pounce: BakedSprite;
    scared: BakedSprite;
    loaf: BakedSprite[];
    stretch: BakedSprite;
    groom: BakedSprite[];
  };
  xiaoJing: {
    idle: BakedSprite;
    wave: BakedSprite;
  };
  mushrooms: {
    red: BakedSprite;
    glow: BakedSprite;
    golden: BakedSprite;
  };
  totem: BakedSprite;
  chest: {
    closed: BakedSprite;
    open: BakedSprite;
  };
  clues: {
    straw_hat: BakedSprite;
    shell_whistle: BakedSprite;
    star_lantern: BakedSprite;
    crystal_notes: BakedSprite;
    fire_apron: BakedSprite;
    lucky_bell: BakedSprite;
  };
  weapons: {
    sword: BakedSprite;
    slingshot: BakedSprite;
    boomerang: BakedSprite;
    wand: BakedSprite;
    hammer: BakedSprite;
    pumpkin: BakedSprite;
  };
  enemies: {
    slime_green: { idle: BakedSprite; squish: BakedSprite; jump: BakedSprite };
    slime_blue: { idle: BakedSprite; squish: BakedSprite; jump: BakedSprite };
    lava_slime: { idle: BakedSprite; squish: BakedSprite; jump: BakedSprite };
    crab: BakedSprite[];
    beetle: BakedSprite[];
    crow: BakedSprite[];
    shroomling: BakedSprite[];
    rock_golem: BakedSprite;
    boss1: { idle: BakedSprite; squish: BakedSprite };
    boss2: { idle: BakedSprite; squish: BakedSprite };
    boss3: { float: BakedSprite };
  };
  slash: { sword: BakedSprite; hammer: BakedSprite; finisher: BakedSprite };
  ui: {
    heartFull: BakedSprite;
    heartHalf: BakedSprite;
    heartEmpty: BakedSprite;
    coin: BakedSprite;
  };
}

let cachedAtlas: SpriteAtlas | null = null;

export function getSpriteAtlas(): SpriteAtlas {
  if (cachedAtlas) return cachedAtlas;

  cachedAtlas = {
    dandan: {
      idle: [
        bakeSprite(DANDAN_IDLE_0, DANDAN_PALETTE),
        bakeSprite(DANDAN_IDLE_1, DANDAN_PALETTE),
      ],
      run: [
        bakeSprite(DANDAN_RUN_0, DANDAN_PALETTE),
        bakeSprite(DANDAN_RUN_1, DANDAN_PALETTE),
        bakeSprite(DANDAN_RUN_2, DANDAN_PALETTE),
        bakeSprite(DANDAN_RUN_1, DANDAN_PALETTE),
      ],
      jump: bakeSprite(DANDAN_JUMP, DANDAN_PALETTE),
      dash: bakeSprite(DANDAN_JUMP, DASH_PALETTE),
      attack: [
        bakeSprite(DANDAN_ATTACK_0, DANDAN_PALETTE),
        bakeSprite(DANDAN_ATTACK_1, DANDAN_PALETTE),
      ],
      hurt: bakeSprite(DANDAN_HURT, DANDAN_PALETTE),
      eat: bakeSprite(DANDAN_EAT_HUG, DANDAN_PALETTE),
    },
    cat: {
      idle: [bakeSprite(CAT_IDLE_0, CAT_PALETTE), bakeSprite(CAT_IDLE_1, CAT_PALETTE)],
      run: [bakeSprite(CAT_RUN_0, CAT_PALETTE), bakeSprite(CAT_RUN_1, CAT_PALETTE)],
      jump: bakeSprite(CAT_JUMP, CAT_PALETTE),
      pounce: bakeSprite(CAT_POUNCE, CAT_PALETTE),
      scared: bakeSprite(CAT_SCARED, CAT_PALETTE),
      loaf: [bakeSprite(CAT_LOAF_0, CAT_PALETTE), bakeSprite(CAT_LOAF_1, CAT_PALETTE)],
      stretch: bakeSprite(CAT_STRETCH, CAT_PALETTE),
      groom: [bakeSprite(CAT_GROOM_0, CAT_PALETTE), bakeSprite(CAT_GROOM_1, CAT_PALETTE)],
    },
    xiaoJing: {
      idle: bakeSprite(XIAOJING_0, XIAOJING_PALETTE),
      wave: bakeSprite(XIAOJING_WAVE, XIAOJING_PALETTE),
    },
    mushrooms: {
      red: bakeSprite(MUSHROOM_RED, MUSHROOM_PALETTE),
      glow: bakeSprite(MUSHROOM_GLOW, MUSHROOM_PALETTE),
      golden: bakeSprite(MUSHROOM_GOLDEN, MUSHROOM_PALETTE),
    },
    totem: bakeSprite(TOTEM_SPRITE, TOTEM_PALETTE),
    chest: {
      closed: bakeSprite(CHEST_CLOSED, CHEST_PALETTE),
      open: bakeSprite(CHEST_OPEN, CHEST_PALETTE),
    },
    clues: {
      straw_hat: bakeSprite(CLUE_STRAW_HAT, CLUE_PALETTE),
      shell_whistle: bakeSprite(CLUE_SHELL_WHISTLE, CLUE_PALETTE),
      star_lantern: bakeSprite(CLUE_STAR_LANTERN, CLUE_PALETTE),
      crystal_notes: bakeSprite(CLUE_CRYSTAL_NOTES, CLUE_PALETTE),
      fire_apron: bakeSprite(CLUE_FIRE_APRON, CLUE_PALETTE),
      lucky_bell: bakeSprite(CLUE_LUCKY_BELL, CLUE_PALETTE),
    },
    weapons: {
      sword: bakeSprite(ICON_SWORD, WEAPON_PALETTE),
      slingshot: bakeSprite(ICON_SLINGSHOT, WEAPON_PALETTE),
      boomerang: bakeSprite(ICON_BOOMERANG, WEAPON_PALETTE),
      wand: bakeSprite(ICON_WAND, WEAPON_PALETTE),
      hammer: bakeSprite(ICON_HAMMER, WEAPON_PALETTE),
      pumpkin: bakeSprite(ICON_PUMPKIN, WEAPON_PALETTE),
    },
    enemies: {
      slime_green: {
        idle: bakeSprite(SLIME_IDLE, SLIME_GREEN_PALETTE),
        squish: bakeSprite(SLIME_SQUISH, SLIME_GREEN_PALETTE),
        jump: bakeSprite(SLIME_JUMP, SLIME_GREEN_PALETTE),
      },
      slime_blue: {
        idle: bakeSprite(SLIME_IDLE, SLIME_BLUE_PALETTE),
        squish: bakeSprite(SLIME_SQUISH, SLIME_BLUE_PALETTE),
        jump: bakeSprite(SLIME_JUMP, SLIME_BLUE_PALETTE),
      },
      lava_slime: {
        idle: bakeSprite(SLIME_IDLE, SLIME_LAVA_PALETTE),
        squish: bakeSprite(SLIME_SQUISH, SLIME_LAVA_PALETTE),
        jump: bakeSprite(SLIME_JUMP, SLIME_LAVA_PALETTE),
      },
      crab: [bakeSprite(CRAB_0, CRAB_PALETTE), bakeSprite(CRAB_1, CRAB_PALETTE)],
      beetle: [bakeSprite(BEETLE_WALK_0, BEETLE_PALETTE), bakeSprite(BEETLE_WALK_1, BEETLE_PALETTE)],
      crow: [bakeSprite(CROW_UP, CROW_PALETTE), bakeSprite(CROW_DOWN, CROW_PALETTE)],
      shroomling: [
        bakeSprite(SHROOMLING_0, SHROOMLING_PALETTE),
        bakeSprite(SHROOMLING_1, SHROOMLING_PALETTE),
      ],
      rock_golem: bakeSprite(GOLEM_IDLE, GOLEM_PALETTE),
      boss1: {
        idle: bakeSprite(BOSS_IDLE, BOSS1_PALETTE),
        squish: bakeSprite(BOSS_SQUISH, BOSS1_PALETTE),
      },
      boss2: {
        idle: bakeSprite(BOSS_PHASE2_IDLE, BOSS2_PALETTE),
        squish: bakeSprite(BOSS_SQUISH, BOSS2_PALETTE),
      },
      boss3: {
        float: bakeSprite(BOSS_PHASE3_FLOAT, BOSS3_PALETTE),
      },
    },
    slash: {
      sword: bakeSprite(SWING_ROWS, { O: '#c77356', H: '#ffcb79', W: '#fffce7' }),
      hammer: bakeSprite(SWING_ROWS, { O: '#ad4738', H: '#ff9053', W: '#fff0b0' }),
      finisher: bakeSprite(SWING_ROWS, { O: '#da673d', H: '#ffda55', W: '#ffffff' }),
    },
    ui: {
      heartFull: bakeSprite(HEART_FULL, HEART_PALETTE),
      heartHalf: bakeSprite(HEART_HALF, HEART_PALETTE),
      heartEmpty: bakeSprite(HEART_EMPTY, HEART_PALETTE),
      coin: bakeSprite(COIN, COIN_PALETTE),
    },
  };

  return cachedAtlas;
}
