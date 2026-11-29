import { BakedSprite, bakeSprite } from './pixelRenderer';

// ============================================================
// 1. 主角：小蛋蛋 (Dandan)
// ============================================================
const DANDAN_PALETTE: Record<string, string> = {
  O: '#503342',
  W: '#fffcf2',
  E: '#f7ebd2',
  S: '#e4c5a7',
  D: '#bd997a',
  K: '#2f1e18',
  P: '#f4998d',
  R: '#de493f',
  r: '#9f3043',
  F: '#c9884c',
  H: '#8b572d',
  G: '#e7be62',
  B: '#c88d4b',
  b: '#9c6630',
  T: '#fff3d1',
  o: '#95664f',
  v: '#fc7665',
  h: '#fff6e1',
};

const DANDAN_IDLE_0 = [
  '.......OOOO.............',
  '.....oOWWhEOo...........',
  '....oWWhEEEESO..........',
  '...oWhhEEEEEESO.........',
  '...oWhEEEEEEEESO........',
  '..oWhEEEEEEEEEESO.......',
  '..OEEEKEEEKEEEESO.......',
  '..OEEEKEEEKEEEESO..OO...',
  '..OEEPEEEEEPEEESO.OBTO..',
  '..OEEEEEEEEEEEESO.OBbO..',
  '..OEEESEEEEEEESSOOBbO...',
  '..OORRvvRRRrrrOOOGGO....',
  '.OvrOOrRvRRrrOOOHOO.....',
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
  '.....oOWWhEOo...........',
  '....oWWhEEEESO..........',
  '...oWhhEEEEEESO.........',
  '...oWhEEEEEEEESO........',
  '..oWhEEEEEEEEEESO.......',
  '..OEEOKEEOKEEEESO...OO..',
  '..OEEPEEEEEPEEESO..OBTO.',
  '..OEEEEEEEEEEEESO..OBbO.',
  '..OEEESEEEEEEESSO.OBbO..',
  '..OORRvvRRRrrrOO.OGGO...',
  '.OvrOOrRvRRrrOOO.OHO....',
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
  '.....oOWWhEOo...........',
  '....oWWhEEEESO..........',
  '...oWhhEEEEEESO.........',
  '...oWhEEEEEEEESO........',
  '..oWhEEEEEEEEEESO.......',
  '..OEEEKEEEKEEEESO..OO...',
  '..OEEEKEEEKEEEESO.OBTO..',
  '..OEEPEEEEEPEEESO.OBbO..',
  '..OEEEEEEEEEEEESOOBbO...',
  '.OORRvvRRRrrrROOOGGO....',
  'OvrOOORRRRRROOO.OHO.....',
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
  '.....oOWWhEOo...........',
  '....oWWhEEEESO..........',
  '...oWhhEEEEEESO.........',
  '...oWhEEEEEEEESO........',
  '..oWhEEEEEEEEEESO.......',
  '..OEEEKEEEKEEEESO...OO..',
  '..OEEEKEEEKEEEESO..OBTO.',
  '..OEEPEEEEEPEEESO..OBbO.',
  '..OORRvvRRRrrrOO..OBbO..',
  '.OvrOOrRvRRrrOOO.OGGO...',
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
  '.....oOWWhEOo...........',
  '....oWWhEEEESO..........',
  '...oWhhEEEEEESO.........',
  '...oWhEEEEEEEESO........',
  '..oWhEEEEEEEEEESO.......',
  '..OEEEKEEEKEEEESO..OO...',
  '..OEEEKEEEKEEEESO.OBTO..',
  '..OEEPEEEEEPEEESO.OBbO..',
  '..OEEEEEEEEEEEESOOBbO...',
  '.OORRvvRRRrrrROOOGGO....',
  'OvrOOORRRRRROOO.OHO.....',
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
  '.....oOWWhEOo...........',
  '....oWWhEEEESO..........',
  '...oWhhEEEEEESO.........',
  '...oWhEEEEEEEESO...OO...',
  '..oWhEEEEEEEEEESO.OBTO..',
  '..OEEEKEEEKEEEESO.OBbO..',
  '..OEEEKEEEKEEEESOOBbO...',
  '..OEEPEEEEEPEEESOGGO....',
  '..OEEEEEEEEEEEESOOHO....',
  '.OORRvvRRRrrrROO..OO....',
  'OvrOOORRRRRROOO.........',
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
  '.....oOWWhEOo...........',
  '....oWWhEEEESO..........',
  '...oWhhEEEEEESO.........',
  '...oWhEEEEEEEESO........',
  '..oWhEEEEEEEEEESO.......',
  '..OEEEKEEEKEEEESO.......',
  '..OEEEKEEEKEEEESO.......',
  '..OEEPEEEEEPEEESO.......',
  '..OEEEEEEEEEEEESO..OOOOO',
  '..OEEESEEEEEEESSOOOGBBTO',
  '..OORRvvRRRrrrOOOHGBBbbO',
  '.OvrOOrRvRRrrOOO.OOGOOOO',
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
  '.....oOWWhEOo...........',
  '....oWWhEEEESO..........',
  '...oWhhEEEEEESO.........',
  '...oWhEEEEEEEESO........',
  '..oWhEEEEEEEEEESO.......',
  '..OEEEKEEEKEEEESO.......',
  '..OEEEKEEEKEEEESO.......',
  '..OEEPEEEEEPEEESO.......',
  '..OEEEEEEEEEEEESO.......',
  '..OEEESEEEEEEESSOOO.....',
  '..OORRvvRRRrrrOOOHGO....',
  '.OvrOOrRvRRrrOOO.OGBBO..',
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
  '.....oOWWhEOoT..........',
  '....oWWhEEEESO..........',
  '...oWhhEEEEEESO.........',
  '...oWhEEEEEEEESO........',
  '..OWEEKEEEKEEEESO.......',
  '..OEEOEEEOEEEEESO.......',
  '..OEEPEEKPEEEEESO.......',
  '..OEEEEOKEEEEEESO.......',
  '..OEEEEEEEEEEEESO.......',
  '..OORRvvRRRrrrOO........',
  '.OvrOOrRvRRrrOOO........',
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
  '.....oOWWhEOo...........',
  '....oWWhEEEESO..........',
  '...oWhhEEEEEESO.........',
  '...oWhEEEEEEEESO........',
  '..oWhEEEEEEEEEESO.......',
  '..OEEOKEEOKEEEESO.......',
  '..OEKOOEKOEEEEESO.......',
  '..OEEPEEKPEEEEESO.......',
  '..OEEPPPEEPPEEESOO......',
  '..OEEESEEEEEEESSOWO.....',
  '..OORRvvRRRrrrOOOWO.....',
  '.OvrOOrRvRRrrOOO.OO.....',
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
  O: '#392a31',
  T: '#50404b',
  M: '#998879',
  L: '#b9a68f',
  S: '#756073',
  W: '#fbf6ec',
  P: '#eb9e9f',
  E: '#97cf58',
  K: '#241b16',
  R: '#db4444',
  Y: '#ffe066',
  o: '#695344',
  F: '#d8c5aa',
  J: '#f4ffd3',
};

const CAT_IDLE_0 = [
  '..............OO...OO...',
  '..OO.........oPFO.oPFO..',
  '.OTMO........oFTOMTFO...',
  '.OMTO.......OMTMMTMMLO..',
  '..OTMO......OMLEKJMFEKO.',
  '..OMTO..OOOOOMLWWPWWLO..',
  '...OMMOOLFTMMLOOWWWOO...',
  '...OOMMTFMTMMTFMORRYO...',
  '....OMMTFMTMMTFMSOWWO...',
  '....OMLMFMMTMMMSOWWO....',
  '.....oSSSSSSSSSSOWO.....',
  '......OOSSOO..OSSO......',
  '......OWWO....OWWO......',
  '......OOOO....OOOO......',
  '........................',
  '........................',
];

const CAT_IDLE_1 = [
  '..............OO...OO...',
  '...OO........oPFO.oPFO..',
  '..OTMO.......oFTOMTFO...',
  '..OMTO......OMTMMTMMLO..',
  '...OTMO.....OMLEKJMFEKO.',
  '...OMTO.OOOOOMLWWPWWLO..',
  '...OMMOOLFTMMLOOWWWOO...',
  '...OOMMTFMTMMTFMORRYO...',
  '....OMMTFMTMMTFMSOWWO...',
  '....OMLMFMMTMMMSOWWO....',
  '.....oSSSSSSSSSSOWO.....',
  '......OOSSOO..OSSO......',
  '......OWWO....OWWO......',
  '......OOOO....OOOO......',
  '........................',
  '........................',
];

const CAT_RUN_0 = [
  '...............OO...OO..',
  '..............oPFO.oPFO.',
  '..............oFTOMTFO..',
  '.OOO.........OMTMMTMMLO.',
  'OTMTOO..OOOO.OMLEKJMFEKO',
  '.OOOMMOOLFTMMOMLWWPWWLO.',
  '...OOMMTMMTMMTMOOWWWOO..',
  '....OMMTFMTMMTFMORRYO...',
  '....OMLMFMMTMMMSOWWO....',
  '.....oSSSSSSSSSSOWO.....',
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
  '.............oPFO.oPFO..',
  '..OOO........oFTOMTFO...',
  '.OTMTOO.OOOOOMTMMTMMLO..',
  '..OOMMOOLFTMMLMLEKJMFEKO',
  '...OOMMTMMTMMTMLWWPWWLO.',
  '....OMMTFMTMMTFMORRYO...',
  '....OMLMFMMTMMMSOWWO....',
  '.....oSSSSSSSSSSOWO.....',
  '.......OSSO..OSSO.......',
  '.......OWWO..OWWO.......',
  '.......OOO....OOO.......',
  '........................',
  '........................',
  '........................',
];

const CAT_JUMP = [
  '...............OO...OO..',
  '..............oPFO.oPFO.',
  '..............oFTOMTFO..',
  '.............OMTMMTMMLO.',
  '.............OMLEKJMFEKO',
  '.OOO....OOOO.OMLWWPWWLO.',
  'OTMTOO.OLFTMMMOOWWWOO...',
  '.OOMMMOMMTMMTMMORRYO....',
  '...OOMMTMMTMMMSOWWO.....',
  '....oSSSSSSSSSSOWO......',
  '...OSSO........OSSO.....',
  '..OWWO..........OWWO....',
  '..OOO............OOO....',
  '........................',
  '........................',
  '........................',
];

const CAT_POUNCE = [
  '...............OO...OO..',
  '..............oPFO.oPFO.',
  '..............oFTOMTFO..',
  '.OO..........OMTMMTMMLO.',
  'OTMO....OOOO.OMKJKEMKEKO',
  'OMTO...OLFTMMOMLWWPWWLO.',
  '.OMMO.OMMTMMTMOOWWWOO...',
  '..OOMMMMTMMTMMMORRYO.OO.',
  '...OMLMFMMTMMMSOWWO.OWWO',
  '....oSSSSSSSSSSOWO..OOO.',
  '...OSSO.......OSSO......',
  '..OWWO........OOO.......',
  '..OOO...................',
  '........................',
  '........................',
  '........................',
];

const CAT_SCARED = [
  '..OO..........OO...OO...',
  '.OTMO........oPFO.oPFO..',
  '.OMTO..OOOO..oFTOMTFO...',
  '.OTMO.OLLTMOOMTMMTMMLO..',
  '..OMMOMMTMMTMMLEKJMFEKO.',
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
  '............oPFO.oPFO...',
  '............oFTOMTFO....',
  '.....OOOOO.OMTMMTMMLO...',
  '...OOLFTMMLOMKKOMKKOO...',
  '..OMMTMMTMMTMLWWPWWLO...',
  '.OOMMTFMTMMTFMORRYOO....',
  'OTMOMLMFMMTMMMSOWWWO....',
  'OMToSSSSSSSSSSSWWWWO....',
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
  '............oPFO.oPFO...',
  '............oFTOMTFO....',
  '.....OOOOO.OMTMMTMMLO...',
  '...OOLFTMMLOMKKOMKKOO...',
  '..OMMTMMTMMTMLWWPWWLO...',
  '..OOMMTMMTMMTMORRYOO....',
  '.OTMOMLMMMMTMMSOWWWO....',
  '.OMToSSSSSSSSSSWWWWO....',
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
  '....OMLMMMTMMMSoPFO.oPFO',
  '....OSSO.OMMMMoFTOMTFO..',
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
  '..........oPFO.oPFO.....',
  '..........oFTOMTFO......',
  '.........OMTMMTMMLO.....',
  '.........OMKKOMKKOO.....',
  '.........OMLWWPWWLO.....',
  '........OOMMORRYOO......',
  '.......OLLTMOWWWO.......',
  '..OO..OMMTMMOWWWO.......',
  '.OTMO.OMMTMMSOWWO.......',
  '.OMTO.OMLMMMSOWO........',
  '..OOMMoSSSSSSOWO........',
  '....OO.OWWOOOWWO........',
  '.......OOOO.OOOO........',
  '........................',
  '........................',
];

const CAT_GROOM_1 = [
  '...........OO...OO......',
  '..........oPFO.oPFO.....',
  '..........oFTOMTFO......',
  '.........OMTMMTMMLO.....',
  '.........OMKKOMKKOOWO...',
  '.........OMLWWPWWOWWO...',
  '........OOMMORRYO.OO....',
  '.......OLLTMOWWWO.......',
  '..OO..OMMTMMOWWWO.......',
  '.OTMO.OMMTMMSOWWO.......',
  '.OMTO.OMLMMMSOWO........',
  '..OOMMoSSSSSSOWO........',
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
  O: '#512b32',
  R: '#e34848',
  r: '#a92b4c',
  W: '#fff8e2',
  S: '#f5e4c2',
  s: '#c6a185',
  G: '#ffd852',
  g: '#c77d32',
  L: '#56b9f5',
  l: '#3262a3',
  C: '#c2fbff',
  c: '#d9f2ff',
  o: '#845044',
  q: '#52243a',
  H: '#ffad8a',
  w: '#eed5c4',
  U: '#96dfff',
  Y: '#fff19b',
};

const MUSHROOM_RED = [
  '....OOOOOO....',
  '..oOHRWWRROO..',
  '.oHRRWWRRRRRO.',
  '.ORRRRRRRWWRO.',
  'oRWWRHRRRWwRrq',
  'ORWWRRRRRRRrrO',
  'qrrrRrrrrRrrrq',
  '.OOOOOOOOOOOO.',
  '....OSSssO....',
  '...OSSSsssq...',
  '...OSSSsssq...',
  '...OSSSsssq...',
  '....OssssO....',
  '.....OOOO.....',
];

const MUSHROOM_GLOW = [
  '.....OOOO.....',
  '...oOULCCOO...',
  '..oLUCCLLLLOO.',
  '.OLLLLLLLLCCLO',
  '.oLCCLULLLLlLq',
  'OLLLLLLLLLlllO',
  'qlllLllllLlllq',
  '.OOOOOOOOOOOO.',
  '....OcccSO....',
  '....OcccSO....',
  '...OccCSssq...',
  '...OccCSssq...',
  '....OssssO....',
  '.....OOOO.....',
];

const MUSHROOM_GOLDEN = [
  '...OOOOOOOO...',
  '.oOYGWWGGGGGO.',
  'oYGGWGGGYGGGgq',
  'oGGYGGGGGGggGq',
  '.OGgggggggggO.',
  '..OOggggggOO..',
  '....OGGGgO....',
  '....OGGGgO....',
  '...OOGGGgOO...',
  '...OGGGGggq...',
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
  O: '#412938',
  W: '#fff9d6',
  B: '#d49552',
  b: '#9c622c',
  G: '#ffd852',
  g: '#b87935',
  R: '#e84848',
  S: '#7ef2ff',
  P: '#b47cff',
  K: '#8499b4',
  k: '#495474',
  N: '#ff7b24',
  E: '#55ad39',
  H: '#efb878',
  V: '#ff8b7d',
};

const ICON_SWORD = [
  '........OOO.',
  '.......OKWO.',
  '......OKWkO.',
  '.....OKSkO..',
  '....OKSkO...',
  '..OOWGgO....',
  '..OGgOO.....',
  '...OBGO.....',
  '..OBO.......',
  '.OBO........',
  '.OO.........',
  '............',
];

const ICON_SLINGSHOT = [
  '.OO.....OO..',
  'OHbO...OHbO.',
  'OVRO...OVRO.',
  '.OHbO.OHbO..',
  '..OHbOBBO...',
  '...OHBbO....',
  '....OHO.....',
  '....OHO.....',
  '....ObO.....',
  '....ObO.....',
  '....OOO.....',
  '............',
];

const ICON_BOOMERANG = [
  '....OOOOOO..',
  '..OOGWWKHgO.',
  '.OHWGGKggO..',
  'OHGKkOOOO...',
  'OGKkO.......',
  'OGKkO.......',
  '.OGKkO......',
  '..OGKkO.....',
  '...OGggO....',
  '....OOO.....',
  '............',
  '............',
];

const ICON_WAND = [
  '.......O.O..',
  '......OSWPO.',
  '.....OSWWSPO',
  '......OSWPO.',
  '.....OkO.O..',
  '....OkO.....',
  '...OkO......',
  '..OkO.......',
  '.OkO........',
  '.OO.........',
  '............',
  '............',
];

const ICON_HAMMER = [
  '..OOOOOOOO..',
  '.OHSKHKkkKO.',
  '.OKKkWSKkKO.',
  '.OkKkkkkkKO.',
  '..OOOOHOOO..',
  '.....OHO....',
  '.....OHO....',
  '.....OHO....',
  '.....ObO....',
  '.....ObO....',
  '.....OOO....',
  '............',
];

const ICON_PUMPKIN = [
  '.....OO.....',
  '....OSEO....',
  '..OONNNNOO..',
  '.ONWWNgNNNO.',
  'ONNWNgNNNgNO',
  'ONNGGONNGGNO',
  'ONgNNgNNNgNO',
  'ONgNGWGGGgNO',
  '.ONNNNNNNNO.',
  '..OONNNNOO..',
  '....OOOO....',
  '............',
];

// ============================================================
// 5. 怪物 + 海滩蟹 + 熔岩史莱姆 + 岩石傀儡小 Boss + 三形态史莱姆王
// ============================================================
const SLIME_GREEN_PALETTE: Record<string, string> = {
  O: '#233b39',
  W: '#ebffd8',
  L: '#9be862',
  M: '#67bd46',
  D: '#36795b',
  K: '#212b1b',
  P: '#f09488',
  o: '#40744e',
  H: '#caff9b',
  m: '#46996a',
  j: '#fcfff0',
};

const SLIME_BLUE_PALETTE: Record<string, string> = {
  O: '#27324f',
  W: '#e0f8ff',
  L: '#7cd4f5',
  M: '#479dd4',
  D: '#32598f',
  K: '#182436',
  P: '#f29eb4',
  o: '#415d85',
  H: '#bceeff',
  m: '#385c9a',
  j: '#f6ffff',
};

const SLIME_LAVA_PALETTE: Record<string, string> = {
  O: '#492032',
  W: '#fff8b0',
  L: '#ffba38',
  M: '#f05a24',
  D: '#a32a38',
  K: '#2b0b0b',
  P: '#ffe46b',
  o: '#7c353a',
  H: '#ffdc80',
  m: '#bd3940',
  j: '#fffbd9',
};

const SLIME_IDLE = [
  '.......OO.........',
  '......OLMO........',
  '.....OOMMOO.......',
  '...oOLHLMMMOO.....',
  '..oLWHLLLLMMMO....',
  '.oLWHLLLLLMMMMO...',
  '.OLLLLLMMMMMMDO...',
  'OLLMKKMMKKMMMDO...',
  'OLLMKKMMKKMMMDO...',
  'OOMPMMMMMMPMMDO...',
  'oMmMMMMMMMMMMDO...',
  'oMmMMMDDDDDDDDO...',
  '.ODDDDDDDDDDDO....',
  '..OOOOOOOOOOO.....',
];

const SLIME_SQUISH = [
  '..................',
  '..................',
  '.......OO.........',
  '.....OOMMOO.......',
  '..OoOLHLMMMOOO....',
  '.oLWHLLLLLMMMMO...',
  'OLLLLLMMMMMMMMDO..',
  'OLLMKKMMKKMMMMDO..',
  'OMMPMMMMMMPMMMDO..',
  'oMmMMMMMMMMMMMDO..',
  'oMmMMMDDDDDDDDDO..',
  'ODDDDDDDDDDDDDDO..',
  '.OOOOOOOOOOOOOO...',
  '..................',
];

const SLIME_JUMP = [
  '.......OO.........',
  '......OLMO........',
  '....OOLLMMOO......',
  '...oLWHLLMMMO.....',
  '..oLWHLLLLMMMO....',
  '..OLLLLLMMMMDO....',
  '..OLLMKKMKKMDO....',
  '..OLLMKKMKKMDO....',
  '..OMMPMMMPMMDO....',
  '..oMmMMMMMMMDO....',
  '...OMMDDDDDDO.....',
  '...ODDDDDDDDO.....',
  '....OOOOOOOO......',
  '..................',
];

const CRAB_PALETTE: Record<string, string> = {
  O: '#431c2c',
  W: '#ffd9cc',
  L: '#ff7059',
  M: '#e04238',
  D: '#9c2b3c',
  E: '#ffffff',
  K: '#1f1010',
  o: '#834146',
  H: '#ffae81',
  m: '#ac3038',
};

const CRAB_0 = [
  '.OO..............OO.',
  'oHLD...OO..OO...oHLD',
  'oHMD..OEKOOEKO..OMHo',
  '.OOMOO..O..O..OOMOO.',
  '...oOLHLLHLLHLLOo...',
  '..oLWHLLLLMMMMMMMO..',
  '.OLWWLLLLLMMmMMMMDo.',
  '.OLLLLMMMMMMmMMMMDo.',
  '..OMMMmMDDDDDDDDDO..',
  '...OODDDDDDDDDDOO...',
  '..OO..OO....OO..OO..',
  '.OO..OO......OO..OO.',
  '....................',
];

const CRAB_1 = [
  '..OO............OO..',
  '.oHLD..OO..OO..oHLD.',
  '.oHMD.OEKOOEKO.OMHo.',
  '..OOMOO.O..O.OOMOO..',
  '...oOLHLLHLLHLLOo...',
  '..oLWHLLLLMMMMMMMO..',
  '.OLWWLLLLLMMmMMMMDo.',
  '.OLLLLMMMMMMmMMMMDo.',
  '..OMMMmMDDDDDDDDDO..',
  '...OODDDDDDDDDDOO...',
  '...OO..OO..OO..OO...',
  '....OO..OO..OO..OO..',
  '....................',
];

const BEETLE_PALETTE: Record<string, string> = {
  O: '#2e1d26',
  W: '#ffe9d1',
  L: '#be7050',
  M: '#8a3936',
  D: '#512641',
  H: '#edc57a',
  K: '#1f1419',
  E: '#ffef78',
  o: '#613e45',
  m: '#6a3045',
};

const BEETLE_WALK_0 = [
  '......OOOOOO........',
  '....oOLHLLMMOo......',
  '...oLWHLLLMMMMO..OO.',
  '..OLWWLLLLLMMMOOOHHO',
  '.oLLHLMmMMMMMDOOHHO.',
  '.OMMMMMMMMMMMDOOO...',
  'oMMMmMDDDDDDMMKWo...',
  'OMDDDDDDDDDDMMMOO...',
  'OODDDDDDDDDDDDOO....',
  '..OO..OO..OO..OO....',
  '.OO..OO..OO..OO.....',
  '....................',
];

const BEETLE_WALK_1 = [
  '......OOOOOO........',
  '....oOLHLLMMOo......',
  '...oLWHLLLMMMMO..OO.',
  '..OLWWLLLLLMMMOOOHHO',
  '.oLLHLMmMMMMMDOOHHO.',
  '.OMMMMMMMMMMMDOOO...',
  'oMMMmMDDDDDDMMKWo...',
  'OMDDDDDDDDDDMMMOO...',
  'OODDDDDDDDDDDDOO....',
  '...OO..OO..OO..OO...',
  '....OO..OO..OO..OO..',
  '....................',
];

const CROW_PALETTE: Record<string, string> = {
  O: '#1a1b28',
  L: '#626784',
  M: '#404150',
  D: '#28293e',
  B: '#f2a63d',
  b: '#c77522',
  W: '#ffffff',
  E: '#ffde59',
  o: '#33344a',
  H: '#8c8fb2',
};

const CROW_UP = [
  '...OOO..............',
  '..oLMOo.....OOOO....',
  '..OMMMOO..oOLLHMO...',
  '...oMLDMOOMMLLMMMO..',
  '....oMMDMMDMMWEMMOO.',
  '.....oMMDMMMMEMMMBBO',
  '......ODDDDDDMMMHBbo',
  '.......OODDDDDDDOOO.',
  '.........OO..OO.....',
  '....................',
];

const CROW_DOWN = [
  '....................',
  '............OOOO....',
  '..........oOLLHMO...',
  '.....OOOOOMMLLMMMO..',
  '...oOLLHMMDMMWEMMOO.',
  '..OLMMMMDDDDMEMMMBBO',
  '..OMMMOODDDDDMMMHBbo',
  '...OOO...OODDDDDOOO.',
  '...........OO..OO...',
  '....................',
];

const SHROOMLING_PALETTE: Record<string, string> = {
  O: '#2e1636',
  C: '#89509b',
  c: '#57336e',
  S: '#b8f55d',
  B: '#d8c7dc',
  b: '#a892b0',
  E: '#ffef6b',
  K: '#26102b',
  o: '#5a2c66',
  H: '#ad62ac',
  W: '#e1ffa7',
  L: '#f3dded',
};

const SHROOMLING_0 = [
  '....OOOOOOOO....',
  '..oOCHWSCCCCOo..',
  '.oCHCWSCCCCCCcO.',
  'OCCCCCCCCHWSCCcO',
  'oCWSCCCCCHSCCCcO',
  'ocCccCccCccCccco',
  '.OOOOOOOOOOOOOO.',
  '...oBLBBBbbBO...',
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
  '..oOCHWSCCCCOo..',
  '.oCHCWSCCCCCCcO.',
  'OCCCCCCCCHWSCCcO',
  'oCWSCCCCCHSCCCcO',
  'ocCccCccCccCccco',
  '.OOOOOOOOOOOOOO.',
  '...oBLBBBbbBO...',
  '..OBBKEBBKEbBO..',
  '..OBBBBBBBbbBO..',
  '...OBBBbbbbbO...',
  '.....Obb.bbO....',
  '.....OO...OO....',
];

// Mine Mid-Boss: 岩石傀儡 (Rock Golem, 28x28)
const GOLEM_PALETTE: Record<string, string> = {
  O: '#1e2236',
  L: '#9ca9bc',
  M: '#636c8f',
  D: '#3f465f',
  C: '#8ef5ff', // Glowing crystal shards!
  c: '#4ab8e0',
  E: '#ffe46b',
  o: '#48516f',
  H: '#dafdff',
  m: '#505678',
};

const GOLEM_IDLE = [
  '........OO......OO..........',
  '.......oHCo....oHCo.........',
  '......oHCCcOOOOHCCco........',
  '.....oOLCcHLLHLLCcLOo.......',
  '....oLHLLLLHmLLLMMMMMo......',
  '...oLHLLLMMmMMMMMMMmMMo.....',
  '..OLLLLMMOOOMMMMOOOMMMDO....',
  '..OLLLLMOEEOMMMOEEOMMMDO....',
  '..OLLLLMMOOOMMMMOOOMMMDO....',
  '.OOLLLMMMMMMMMMMMMMMMMDOO...',
  'OLLLLLMMOOOMMMMMMOOOMMMMDO..',
  'OLLMMMDOMHCMMmMMMHcMODMMMDO.',
  'OMMMMMDOMHCMMmMMMHcMODMMMDO.',
  'OMMMMMDOMMMMMMMMMMMMODMMMDO.',
  'OMMMMMDOMMMmMDMDDDDMODMMMDO.',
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
  o: '#4a9bb1', h: '#e4fffa', v: '#d4f9ff',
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
