import { getAdventureCheckpoint } from './levels';
import {
  AchievementId,
  BgmTrackId,
  GameAudioEvents,
  GameState,
  JettCostume,
  JettUltimateKind,
  SaveData,
  WeaponKind,
  WeaponLevel,
} from './types';

const SAVE_STORAGE_KEY = 'dandan_adventure_save_v5';

export const ALL_WEAPONS: WeaponKind[] = [
  'sword',
  'slingshot',
  'boomerang',
  'wand',
  'hammer',
  'pumpkin',
];

export interface WeaponUpgradeInfo {
  names: [string, string, string];
  costs: [number, number]; // Lv1->2, Lv2->3
  levelDescs: [string, string, string];
}

export const WEAPON_UPGRADES: Record<WeaponKind, WeaponUpgradeInfo> = {
  sword: {
    names: ['小木剑', '精铁长剑', '晨曦烈焰剑'],
    costs: [50, 110],
    levelDescs: [
      '三段连击 + 第三段剑气波',
      '伤害 +1、挥砍加长、强力金光剑气',
      '觉醒：每一段斩击全带炽热烈焰剑气！',
    ],
  },
  slingshot: {
    names: ['弹跳弹弓', '双果弹弓', '三连弹射弓'],
    costs: [55, 115],
    levelDescs: [
      '单发弹跳坚果，命中自动弹射',
      '双发连射坚果弹，弹射范围扩大',
      '觉醒：扇形三连发 + 3 次弹射！',
    ],
  },
  boomerang: {
    names: ['黄金回旋镖', '疾风金镖', '双龙金镖'],
    costs: [60, 120],
    levelDescs: [
      '掷出折返两段切割敌人',
      '伤害 +1、飞行更远更快',
      '觉醒：双龙金镖齐飞，全屏穿梭收割！',
    ],
  },
  wand: {
    names: ['星光魔杖', '双星魔杖', '银河星杖'],
    costs: [65, 130],
    levelDescs: [
      '发射追踪并穿透的星光魔弹',
      '同时释放 2 颗追踪星弹',
      '觉醒：三联银河星弹，追踪穿透 3 目标！',
    ],
  },
  hammer: {
    names: ['震地重锤', '碎岩战锤', '泰坦星锤'],
    costs: [65, 130],
    levelDescs: [
      '重击眩晕 + 前方震地冲击波',
      '伤害 +2、更强震撼波',
      '觉醒：左右双向巨型地震波 + 2.5秒长晕！',
    ],
  },
  pumpkin: {
    names: ['爆裂南瓜炮', '烈焰南瓜炮', '子母南瓜炮'],
    costs: [70, 140],
    levelDescs: [
      '抛物线火海爆破大范围敌人',
      '爆炸半径与伤害大幅提升',
      '觉醒：炸裂后再弹射 3 颗小南瓜二次爆破！',
    ],
  },
};

export interface JettCostumeMeta {
  id: JettCostume;
  name: string;
  cost: number;
  desc: string;
}

export const JETT_COSTUMES: JettCostumeMeta[] = [
  { id: 'none', name: '经典小狸花', cost: 0, desc: '原汁原味毛茸茸小狸花' },
  { id: 'scarf', name: '小红围巾', cost: 35, desc: '迎风飘扬的星露谷红毛线围巾' },
  { id: 'bow', name: '粉红蝴蝶结', cost: 45, desc: '戴在耳尖超萌的缎带蝴蝶结' },
  { id: 'straw_hat', name: '迷你草帽', cost: 55, desc: '和小井同款的田园小草帽' },
  { id: 'eyepatch', name: '海盗眼罩', cost: 75, desc: '霸气侧漏的盛夏码头小猫船长' },
  { id: 'crown', name: '星露金皇冠', cost: 110, desc: '亲密度满级免费赠，猫咪之王！' },
];

export const JETT_ULTIMATES: Record<
  JettUltimateKind,
  { name: string; tag: string; desc: string }
> = {
  whirlwind: {
    name: '狸花风火轮',
    tag: '疾风连斩',
    desc: '蛋蛋托起 Jett 化作无敌青金风火轮高速横扫，多段暴击斩碎全屏敌人！',
  },
  meteor: {
    name: '猫爪流星雨',
    tag: '天降轰炸',
    desc: 'Jett 跃向高空，天空降下 10 道发光巨型猫爪星陨轰炸并眩晕全场！',
  },
};

export const JUKEBOX_TRACKS: Array<{ id: BgmTrackId; name: string; mood: string }> = [
  { id: 'auto', name: '自动随场景切换', mood: '默认模式' },
  { id: 'homestead', name: '星露农舍 · 暖阳小调', mood: '原声吉他与八音盒' },
  { id: 'farm', name: '第一关 · 晨曦农场', mood: '轻快田园木琴' },
  { id: 'dock', name: '第二关 · 盛夏海滩码头', mood: '海风尤克里里' },
  { id: 'forest', name: '第三关 · 萤火蘑菇林', mood: '梦幻荧光华尔兹' },
  { id: 'mine', name: '第四关 · 星露晶石矿洞', mood: '幽邃水晶风铃' },
  { id: 'volcano', name: '第五关 · 熔岩火山口', mood: '燃系火山摇滚' },
  { id: 'ruins', name: '第六关 · 黄昏古遗迹', mood: '古殿史诗旋律' },
  { id: 'boss', name: '王者决战 · Boss 战歌', mood: '热血加速交响' },
];

export interface AchievementMeta {
  id: AchievementId;
  title: string;
  desc: string;
  reward: number;
  check: (save: SaveData) => boolean;
}

export const ACHIEVEMENTS: AchievementMeta[] = [
  {
    id: 'first_clue',
    title: '寻井第一步',
    desc: '找到第 1 件小井的线索信物',
    reward: 25,
    check: (s) => s.clues.length >= 1,
  },
  {
    id: 'all_clues',
    title: '线索大侦探',
    desc: '集齐全部 6 件小井的线索信物',
    reward: 80,
    check: (s) => s.clues.length >= 6,
  },
  {
    id: 'rescue_xiaojing',
    title: '下次不来救你了',
    desc: '击败三形态史莱姆王，成功救出话痨小井',
    reward: 100,
    check: (s) => s.xiaoJingRescued,
  },
  {
    id: 'hug_lover',
    title: '吸猫狂魔',
    desc: '累计按 [F] 拥抱 Jett 达到 10 次',
    reward: 40,
    check: (s) => s.stats.totalHugs >= 10,
  },
  {
    id: 'combo_master',
    title: '连击战神',
    desc: '单次战斗连击达到 COMBO ×15 以上',
    reward: 50,
    check: (s) => s.stats.bestCombo >= 15,
  },
  {
    id: 'weapon_collector',
    title: '六大神器收藏家',
    desc: '解锁全部 6 种特色武器',
    reward: 70,
    check: (s) => s.unlockedWeapons.length >= 6,
  },
  {
    id: 'weapon_max',
    title: '星露传奇铁匠',
    desc: '在农舍铁匠台将任意一把武器强化到 Lv.3 觉醒',
    reward: 60,
    check: (s) => Object.values(s.weaponLevels).some((lv) => lv >= 3),
  },
  {
    id: 'jett_fashion',
    title: '时尚小狸花',
    desc: '给 Jett 购买或解锁至少 2 件像素配饰',
    reward: 40,
    check: (s) => s.unlockedCostumes.filter((c) => c !== 'none').length >= 2,
  },
  {
    id: 'jett_bestie',
    title: '灵魂伴侣喵',
    desc: '喂小鱼干和互动将 Jett 亲密度提升至满级 Lv.5',
    reward: 80,
    check: (s) => getJettAffinityLevel(s.jettAffinityXp) >= 5,
  },
  {
    id: 'ultimate_hero',
    title: '人猫合一！',
    desc: '按 [R] 成功释放 3 次人猫合体奥义',
    reward: 50,
    check: (s) => s.stats.ultimatesUsed >= 3,
  },
  {
    id: 'chatterbox_tamer',
    title: '话痨终结者',
    desc: '在农舍小井杂货摊吐槽小井 3 次',
    reward: 45,
    check: (s) => s.stats.xiaoJingScolds >= 3,
  },
  {
    id: 'rich_farmer',
    title: '星露谷小富翁',
    desc: '击败 25 只怪物或拥有 150 枚以上星露金币',
    reward: 55,
    check: (s) => s.stats.totalKills >= 25 || s.coins >= 150,
  },
];

export const AFFINITY_THRESHOLDS = [0, 30, 75, 135, 210];

export function getJettAffinityLevel(xp: number): number {
  let lv = 1;
  for (let i = 1; i < AFFINITY_THRESHOLDS.length; i++) {
    if (xp >= AFFINITY_THRESHOLDS[i]) lv = i + 1;
  }
  return lv;
}

export function getWeaponDisplayName(kind: WeaponKind, level: WeaponLevel): string {
  return WEAPON_UPGRADES[kind].names[level - 1];
}

export function createDefaultSaveData(): SaveData {
  return {
    version: 5,
    coins: 60, // Cozy starter pouch so players can immediately feed Jett or try the homestead!
    highScore: 0,
    clues: [],
    unlockedWeapons: ['sword'],
    weaponLevels: {
      sword: 1,
      slingshot: 1,
      boomerang: 1,
      wand: 1,
      hammer: 1,
      pumpkin: 1,
    },
    loadout: ['sword', null],
    activeSlot: 0,
    xiaoJingRescued: false,
    jettAffinityXp: 0,
    unlockedCostumes: ['none'],
    equippedCostume: 'none',
    equippedUltimate: 'whirlwind',
    boughtTotem: false,
    boughtBento: false,
    jukeboxTrack: 'auto',
    unlockedAchievements: [],
    stats: {
      totalHugs: 0,
      bestCombo: 0,
      totalKills: 0,
      ultimatesUsed: 0,
      xiaoJingScolds: 0,
      stagesCleared: 0,
      bossesDefeated: 0,
      bossRushBestTime: null,
      bossRushNoHit: false,
    },
  };
}

function getStorage(): Storage | null {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

export function loadSaveData(): SaveData {
  const def = createDefaultSaveData();
  const storage = getStorage();
  if (!storage) return def;
  try {
    const raw = storage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return def;
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const save: SaveData = {
      ...def,
      ...parsed,
      clues: Array.isArray(parsed.clues) ? parsed.clues : def.clues,
      weaponLevels: { ...def.weaponLevels, ...(parsed.weaponLevels ?? {}) },
      stats: { ...def.stats, ...(parsed.stats ?? {}) },
    };
    if (save.campfireCheckpoint !== undefined && !getAdventureCheckpoint(save)) {
      delete save.campfireCheckpoint;
      persistSaveData(save);
    }
    return save;
  } catch {
    return def;
  }
}

export function persistSaveData(save: SaveData): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    storage.setItem(SAVE_STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Ignore quota / privacy mode storage errors cleanly
  }
}

export function syncStateToSave(state: GameState): void {
  const s = state.saveData;
  const p = state.player;
  s.coins = p.coins;
  if (p.score > s.highScore) s.highScore = p.score;
  for (const cid of p.clues) {
    if (!s.clues.includes(cid)) s.clues.push(cid);
  }
  for (const wk of p.unlockedWeapons) {
    if (!s.unlockedWeapons.includes(wk)) s.unlockedWeapons.push(wk);
  }
  s.weaponLevels = { ...p.weaponLevels };
  s.loadout = [p.weapons[0], p.weapons[1]];
  s.activeSlot = p.activeSlot;
  if (p.bestCombo > s.stats.bestCombo) s.stats.bestCombo = p.bestCombo;
  if (state.xiaoJingFreed) s.xiaoJingRescued = true;
  if (getJettAffinityLevel(s.jettAffinityXp) >= 5 && !s.unlockedCostumes.includes('crown')) {
    s.unlockedCostumes.push('crown');
  }
  persistSaveData(s);
}

export function evaluateAchievements(state: GameState, audio: GameAudioEvents): void {
  syncStateToSave(state);
  const s = state.saveData;
  let unlockedAny = false;
  for (const ach of ACHIEVEMENTS) {
    if (s.unlockedAchievements.includes(ach.id)) continue;
    if (ach.check(s)) {
      s.unlockedAchievements.push(ach.id);
      s.coins += ach.reward;
      state.player.coins = s.coins;
      state.achievementToasts.push({
        id: ach.id,
        title: ach.title,
        reward: ach.reward,
        timer: 3.6,
        maxTimer: 3.6,
      });
      unlockedAny = true;
    }
  }
  if (unlockedAny) {
    audio.achievement = true;
    persistSaveData(s);
  }
}
