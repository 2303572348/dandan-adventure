import { BlessingId, GameAudioEvents, GameState } from './types';

export interface BlessingMeta {
  id: BlessingId;
  name: string;
  tag: string;
  accent: string;
  desc: string;
}

export const ALL_BLESSINGS: BlessingMeta[] = [
  {
    id: 'dash_fire',
    name: '疾风烈焰',
    tag: '身法',
    accent: '#ff7034',
    desc: '疾风冲刺沿途留下炽热火焰路径，灼烧追击怪物',
  },
  {
    id: 'pogo_lightning',
    name: '雷霆下劈',
    tag: '连招',
    accent: '#5cd9ff',
    desc: '空中 S+J 下劈弹跳命中时召唤落雷额外造成 3 点暴击',
  },
  {
    id: 'giant_blade',
    name: '巨刃狂潮',
    tag: '近战',
    accent: '#ffca3a',
    desc: '连击 ≥ 5 时近战挥砍范围扩大 45%，伤害 +1',
  },
  {
    id: 'jett_frenzy',
    name: '暴走小狸花',
    tag: '羁绊',
    accent: '#8cf7ff',
    desc: 'Jett 自动扑击冷却减半，每次抓挠必定暴击！',
  },
  {
    id: 'harvest_basket',
    name: '丰收背篓',
    tag: '续航',
    accent: '#6ed957',
    desc: '每击败 4 只怪物自动掉落一颗随机增益蘑菇',
  },
  {
    id: 'vamp_strawhat',
    name: '生命草帽',
    tag: '续航',
    accent: '#ff6b8b',
    desc: '三段终结斩或人猫奥义命中回复 1 HP（6秒冷却）',
  },
  {
    id: 'totem_nova',
    name: '图腾圣爆',
    tag: '保命',
    accent: '#ffe14d',
    desc: '不死图腾复活瞬间释放全屏圣光冲击，重创周围所有敌人',
  },
  {
    id: 'bond_surge',
    name: '心有灵犀',
    tag: '羁绊',
    accent: '#ff96c5',
    desc: '人猫羁绊充能 +60%，按 [F] 抱抱 Jett 额外回复 1 HP',
  },
  {
    id: 'swift_breeze',
    name: '星露微风',
    tag: '身法',
    accent: '#7ce8ff',
    desc: '永久移动速度 +18%，疾风冲刺冷却缩短 30%',
  },
  {
    id: 'iron_shell',
    name: '硬壳蛋蛋',
    tag: '防御',
    accent: '#d9a45b',
    desc: '最大生命值 +2（立刻回 2 HP），受击无敌时间延长',
  },
  {
    id: 'gold_magnet',
    name: '招财猫猫',
    tag: '财富',
    accent: '#ffd84d',
    desc: '击败怪物、砸碎木桶与通关获得的星露金币翻倍！',
  },
  {
    id: 'star_echo',
    name: '星辉回响',
    tag: '远程',
    accent: '#c78cff',
    desc: '每次远程武器射击额外附带 1 颗追踪星光小魔弹',
  },
  {
    id: 'crit_master',
    name: '致命韵律',
    tag: '暴击',
    accent: '#ff595e',
    desc: '每第 4 次连击自动触发金光暴击并额外附加 +2 伤害',
  },
  {
    id: 'shield_dash',
    name: '反击罡风',
    tag: '身法',
    accent: '#63e6be',
    desc: '疾风冲刺穿过怪物时直接造成 3 点风刃穿透斩击！',
  },
  {
    id: 'mushroom_feast',
    name: '菌菇盛宴',
    tag: '增益',
    accent: '#f7a531',
    desc: '蓝萤菇与金光菇的加速 / 狂攻增益持续时间延长至 16 秒',
  },
];

export const BLESSING_MAP: Record<BlessingId, BlessingMeta> = ALL_BLESSINGS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<BlessingId, BlessingMeta>
);

export function hasBlessing(state: GameState, id: BlessingId): boolean {
  return state.player.blessings.includes(id);
}

export function rollBlessingChoices(state: GameState, count = 3): BlessingId[] {
  const pool = ALL_BLESSINGS.map((b) => b.id).filter(
    (id) => !state.player.blessings.includes(id)
  );
  if (pool.length === 0) return [];
  const shuffled = [...pool];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.slice(0, Math.min(count, shuffled.length));
}

export function openBlessingDraft(state: GameState): boolean {
  const picks = rollBlessingChoices(state, 3);
  if (picks.length === 0) return false;
  state.blessingChoices = picks;
  return true;
}

export function applyBlessingChoice(
  state: GameState,
  index: number,
  audio: GameAudioEvents
): boolean {
  const picked = state.blessingChoices[index];
  if (!picked) return false;

  if (!state.player.blessings.includes(picked)) {
    state.player.blessings.push(picked);
  }
  state.blessingChoices = [];
  audio.blessingPick = true;

  if (picked === 'iron_shell') {
    state.player.maxHp += 2;
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + 2);
  }

  const meta = BLESSING_MAP[picked];
  state.floatingTexts.push({
    x: state.player.x + state.player.w * 0.5,
    y: state.player.y - 16,
    vy: -24,
    text: `✦ 获得祝福：${meta.name}! ✦`,
    color: meta.accent,
    size: 17,
    life: 1.5,
    maxLife: 1.5,
  });

  for (let i = 0; i < 20; i++) {
    const a = (Math.PI * 2 * i) / 20;
    state.particles.push({
      x: state.player.x + state.player.w * 0.5,
      y: state.player.y + state.player.h * 0.5,
      vx: Math.cos(a) * (45 + Math.random() * 65),
      vy: Math.sin(a) * (45 + Math.random() * 65) - 20,
      size: 3,
      color: i % 2 === 0 ? meta.accent : '#fff7cc',
      life: 0.65,
      maxLife: 0.65,
      gravity: 60,
      glow: true,
    });
  }
  return true;
}
