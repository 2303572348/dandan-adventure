import { addBondEnergy } from './combat';
import { evaluateAchievements } from './saveSystem';
import { TILE_SIZE, type GameState, type GameAudioEvents, type BiomeId } from './types';

type Chime = { x: number; y: number; id: number };
type Route = { name: string; memory: string; bells: Chime[] };

function route(firstId: number, name: string, memory: string, points: [number, number][]): Route {
  return {
    name, memory,
    bells: points.map(([tx, ty], i) => ({ id: firstId + i, x: tx * TILE_SIZE, y: ty * TILE_SIZE })),
  };
}

// IDs are part of a saved collection. Moving a bell must never change its ID.
export const CHIME_ROUTES: Record<BiomeId, Route> = {
  farm: route(0, '窗台上的脚印', '风铃是我挂的。第一天 Jett 爬上窗台，一爪子就把它拍进了汤里。后来一听见铃响，蛋蛋就端碗。', [[13, 10.5], [63, 8], [173, 7.5]]),
  dock: route(3, '海风的味道', '我们三个只买了一条烤鱼。蛋蛋说他不饿，Jett 说它不爱吃鱼。我吃了一口，发现两双眼睛都盯着我。', [[29, 8.8], [95, 7.8], [185, 8]]),
  forest: route(6, '夜路', '我一直以为 Jett 怕黑。后来有一天我躲在门后，才看见它把提灯一路叼到了我的床边。', [[23, 8], [61, 5.5], [149, 8.5]]),
  mine: route(9, '一声回音', '我在矿洞喊了声“开饭啦”，回了八声。蛋蛋举着木剑找了半天，还以为要多摆八副碗筷。', [[24, 8.5], [98, 8], [157, 7.5]]),
  volcano: route(12, '围巾结', '蛋蛋的围巾是我织的。两头一长一短，怎么系都歪。他却说，长的那一截刚好能让 Jett 抓住。', [[22, 8.5], [81, 7.5], [174, 8]]),
  ruins: route(15, '记得留灯', '以前我总嫌回家那段路太安静。现在想想，左边是小皮靴，右边是猫铃铛。其实一路都很热闹。', [[22, 8.2], [60, 7.5], [116, 7.4]]),
};

export function chimeCount(found: readonly number[], biome: BiomeId): number {
  return CHIME_ROUTES[biome].bells.reduce((n, b) => n + Number(found.includes(b.id)), 0);
}

export function updateWindChimes(state: GameState, audio: GameAudioEvents) {
  if (state.isHomestead || state.isBossRush || state.trial || state.mode !== 'playing') return;
  const { player: p, level: { biome }, saveData: { chimes } } = state;
  const route = CHIME_ROUTES[biome];
  for (const bell of route.bells) {
    if (Math.abs(p.x + p.w / 2 - bell.x) > 14 || Math.abs(p.y + p.h / 2 - bell.y) > 17 || chimes.includes(bell.id)) continue;
    chimes.push(bell.id);
    p.coins += 10;
    p.score += 120;
    addBondEnergy(state, 20);
    const n = chimeCount(chimes, biome);
    state.floatingTexts.push({
      x: bell.x, y: bell.y - 7, vy: -18,
      text: n === 3 ? `手账解锁 · ${route.name}` : `风铃 ${n}/3　金币 +10`,
      color: '#ffed91', size: 19, life: 1.5, maxLife: 1.5,
    });
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI / 8;
      state.particles.push({
        x: bell.x, y: bell.y, vx: Math.sin(a) * 75, vy: Math.cos(a) * 72 - 40,
        size: 1 + i % 3, color: i % 2 ? '#ffce4c' : '#fff8bd',
        life: .6, maxLife: .6, gravity: 135, glow: true,
      });
    }
    audio.windChime = true;
    evaluateAchievements(state, audio);
  }
}
