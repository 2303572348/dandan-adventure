import type { EnemyState, GameState } from './types';

export interface GuardianCue {
  tone: 'danger' | 'open' | 'calm' | 'guard';
  name: string;
  hint: string;
}

/** A projectile can outlast its caster's wind-up. Report that threat ahead
 * of the recovery window, especially when the player is above a hot vent. */
export function guardianCue(s: GameState, b: EnemyState, touch: boolean): GuardianCue {
  const danger = (name: string, hint: string): GuardianCue => ({ tone: 'danger', name, hint });
  const opening = (name: string, hint = '趁现在追击'): GuardianCue => ({ tone: 'open', name, hint });
  const alert = b.state === 'telegraph';
  const incoming = (kind: string) => s.projectiles.some(q => q.life > 0 && q.fromEnemy && q.kind === kind);
  const parry = touch ? '跳过或格挡' : '跳过或按 F 格挡';
  if (b.state === 'charge') return danger('冲锋', parry);
  switch (b.kind) {
    case 'boss_scarecrow':
      if (alert) return b.scarecrowAttack?.kind === 'toss'
        ? danger('南瓜雨', '离开地上的落点') : danger('镰刀冲锋', parry);
      if (incoming('enemy_pumpkin')) return danger('南瓜雨', '离开落点再反击');
      if (b.state === 'recover') return opening('护甲打开');
      break;
    case 'boss_crab':
      if (alert && b.captainAttack?.kind === 'charge') return danger('巨钳冲锋', parry);
      if (alert || b.state === 'jump') return danger('砸浪', '离开落点');
      if (b.state === 'staggered') return opening('钳盾散开');
      if (b.state === 'wave_windup' || incoming('sea_wave')) {
        return danger('浪潮', touch ? '迎着浪点连击或格挡' : '迎着浪挥剑或格挡');
      }
      break;
    case 'boss_mushroom':
      if (alert || incoming('spore_current')) {
        return b.queenSweep?.lane === 'floor' ? danger('地面孢子', '跳上高台或格挡') : danger('高处孢子', '落回地面');
      }
      if (b.state === 'recover') return opening('女王现身');
      break;
    case 'rock_golem':
      if ((alert && b.golemAttack?.kind === 'boulder') || incoming('boulder')) return danger('滚石', parry);
      if (alert || b.state === 'jump') return danger('重落', b.golemAttack?.kind === 'slam' && b.golemAttack.onSeam
        ? '晶缝要碎，快离开' : '离开落点');
      if (incoming('stalactite')) return danger('落晶', '避开两侧的晶锥');
      if (b.state === 'staggered') return opening('晶核暴露');
      if (b.state === 'recover') return opening('短暂破绽');
      break;
    case 'boss_lava_lizard':
      if (alert && b.lavaAttack?.kind === 'rush') return danger('熔岩冲撞', parry);
      if (alert || incoming('magma_ball')) return danger('火雨', '躲开火球再下劈');
      if (b.state === 'staggered') return opening('背甲裂开');
      if (b.state === 'recover') return opening('背甲打开', touch ? '从上方点下劈' : '从上方按 S + J');
      break;
    case 'boss_slime':
      if (alert && b.finalAttack?.kind === 'charge') return danger('绿冠冲撞', parry);
      if (alert && b.finalAttack?.kind === 'stars') return danger('星芒', '从空隙躲开或格挡');
      if (alert || b.state === 'jump') return danger(b.finalAttack?.kind === 'dive' ? '俯冲' : '重砸', '离开地上的落点');
      if (incoming('slime_wave')) return danger('冲击波', parry);
      if (b.state === 'recover') return opening('落地破绽');
      break;
  }
  if (b.ward) return { tone: 'guard', name: `星盾 ×${b.ward}`, hint: touch ? '出招时格挡破盾' : '出招时按 F 破盾' };
  if (b.kind === 'boss_crab') return { tone: 'calm', name: '巨钳护身', hint: '绕到背后进攻' };
  if (b.kind === 'boss_scarecrow') return { tone: 'calm', name: '护甲合拢', hint: '等它出招后反击' };
  return { tone: 'calm', name: '围巾格挡', hint: touch ? '接住攻击再点连击' : '按 F 接招，再按 J' };
}
