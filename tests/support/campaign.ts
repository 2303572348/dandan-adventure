import { createTitleState, extractProgress, startBossRush, startSelectedTitleLevel, stepGame } from '../../src/game/gameEngine';
import { createDefaultSaveData } from '../../src/game/saveSystem';
import { type BlessingId, type GameState, type InputSnapshot, TileType } from '../../src/game/types';

// Route landmarks in tile coordinates, not teleports. The pilot can read the
// world, but only the normal input and physics code can move either character.
const jumps = [
  [23, 41, 56, 66.6, 83, 104, 125, 143, 150.5, 171, 187, 196.7],
  [21, 47, 55.7, 100.9, 124, 149.2, 182, 193.3],
  [22.2, 31, 43, 62.6, 89, 119, 125, 147, 183, 193],
  [23.2, 37, 49, 65, 99, 123, 129.4, 155],
  [21.2, 42, 53.9, 95.6, 111, 119, 125, 141.7, 180, 191.8],
  [21.2, 31, 43, 63, 89, 115, 121, 139, 157],
];
const priority: BlessingId[] = [
  'jett_frenzy', 'crit_master', 'giant_blade', 'iron_shell', 'bond_surge',
  'pogo_lightning', 'shield_dash', 'star_echo', 'vamp_strawhat', 'harvest_basket',
];
export const idle: InputSnapshot = {
  left: false, right: false, jumpPressed: false, jumpHeld: false, downHeld: false, downPressed: false,
  attackPressed: false, dashPressed: false, eatPressed: false, interactPressed: false, switchWeaponPressed: false,
  selectSlot: null, selectLevelIndex: null, journalPressed: false, ultimatePressed: false, homesteadPressed: false,
  restartPressed: false, pausePressed: false, confirmPressed: false,
};

function controls(s: GameState, stuck: number): Partial<InputSnapshot> {
  const p = s.player;
  const x = (p.x + p.w / 2) / 16;
  const y = (p.y + p.h) / 16;
  const level = s.isBossRush ? s.bossRushWave : s.levelIndex;
  if (s.dialogueQueue.length) return { skipDialogue: true };
  if (s.blessingChoices.length) {
    const id = priority.find(i => s.blessingChoices.includes(i));
    return { selectLevelIndex: id ? s.blessingChoices.indexOf(id) : 0 };
  }
  if (s.mode === 'victory') return { homesteadPressed: true };
  if (s.mode === 'stage_clear') return { confirmPressed: s.stageClearTimer > .8 };
  if (s.mode === 'gameover') return { confirmPressed: true };
  if (s.bossIntroTimer > 0) return {};

  const b = s.enemies.find(enemy => enemy.alive && enemy.kind === s.level.stageBossKind);
  const a: Partial<InputSnapshot> = {
    right: true, attackPressed: p.attackCooldown <= .02 && p.dashTimer <= 0,
    eatPressed: p.hp <= p.maxHp - 2 && p.pouch.length > 0,
  };
  if (p.weapons[p.activeSlot] !== 'sword') a.selectSlot = 0;
  if (!b) {
    const goal = level === 5 ? s.xiaoJingPos!.x + 10 : s.cluesOnMap[0].x + 7;
    const dx = goal - x * 16;
    const descend = Math.abs(dx) < 24 && p.onGround && y < 15;
    return {
      right: dx > 3, left: dx < -3, downHeld: descend, downPressed: descend,
      interactPressed: level === 5 && Math.abs(dx) < 28 && p.onGround && y > 15,
    };
  }
  if (!s.bossTriggered) {
    const edge = jumps[level].some(n => x >= n && x < n + 1.55);
    const pit = (tile: TileType) => tile === TileType.Water || tile === TileType.Lava;
    const overGap = pit(s.tiles[17][Math.floor(x)]);
    const nearGap = overGap || pit(s.tiles[17][Math.floor(x + 2)]);
    if ((p.onGround || p.coyoteTimer > 0) && (edge || stuck > 10 || overGap)) {
      a.jumpPressed = a.jumpHeld = true;
    } else if (!p.onGround) {
      a.jumpHeld = true;
      if (p.vy >= 30 && p.canJettJump && p.coyoteTimer <= 0 && (nearGap || y > 16.2)) a.jumpPressed = true;
      if (!p.canJettJump && p.vy > 95 && p.canAirDash && p.dashCooldown <= 0 && nearGap) a.dashPressed = true;
    }
    if (level === 5 && !s.sealUnlocked) {
      if (!p.clues.includes('lucky_bell') && x > 165.5) {
        a.right = false;
        a.left = true;
        if (p.onGround && y > 13.2) a.jumpPressed = a.jumpHeld = true;
      }
      if (x > 186 && p.clues.length === 6) a.interactPressed = true;
    }
    if (Math.abs(x - s.level.bossArenaStartTileX!) < 1.5 && p.hp < p.maxHp && p.onGround) {
      a.right = a.attackPressed = false;
    }
    return a;
  }
  const dx = b.x + b.w / 2 - (p.x + 7);
  const dy = b.y + b.h / 2 - (p.y + 9);
  const d = Math.abs(dx);
  const reach = b.w / 2 + 14;
  a.right = dx > reach || dx > 0 && p.facing !== 1;
  a.left = dx < -reach || dx < 0 && p.facing !== -1;
  const dodge = (level === 0 && b.state === 'charge' && d < 74) ||
    (level === 1 && b.state !== 'staggered' && Math.sign(dx) !== b.facing && d < reach + 8);
  if (dodge && p.dashCooldown <= 0) {
    a.dashPressed = true;
    a.left = dx < 0;
    a.right = !a.left;
  }
  if (p.onGround) {
    if (level === 0 && b.state === 'telegraph' && b.scarecrowAttack?.kind === 'toss' && b.stateTimer < .26) a.jumpPressed = true;
    if ((level === 2 || level === 5) && dy < -19 && d < 105) a.jumpPressed = true;
    if (level === 3 && b.state === 'jump' && b.vy > 0) a.jumpPressed = true;
    if (level === 4 && b.state === 'recover' && d < 80) a.jumpPressed = true;
  } else if (level === 4 && dy > 15) {
    a.downHeld = true;
    a.right = dx > 4;
    a.left = dx < -4;
  }
  if (p.bondEnergy >= 100 && d < 54 && (level !== 0 || b.state === 'recover')) a.ultimatePressed = true;
  if (p.ultimateActiveTimer > 0) {
    a.right = dx >= 0;
    a.left = dx < 0;
  }
  if (s.isBossRush) {
    // Time a scarf catch from the incoming attack. Do not use contact with
    // an idle guardian as a substitute for answering its actual attack.
    const approaching = s.projectiles.some(q => {
      if (!q.fromEnemy || q.life <= 0) return false;
      for (let t = 0; t < .15; t += 1 / 30) {
        if (Math.abs(q.x - p.x - p.w/2 + (q.vx - p.vx) * t) < q.radius + 4 &&
            Math.abs(q.y - p.y - p.h/2 + (q.vy - p.vy) * t) < q.radius + 8) return true;
      }
      return false;
    });
    const melee = (b.state === 'charge' && d <= reach + 24 && Math.abs(dy) < 35) ||
      (b.state === 'jump' && b.vy > 0 && d < reach + 6 && Math.abs(dy) < 40);
    if (p.guardCooldown <= 0 && p.invulnTimer <= 0 && p.ultimateActiveTimer <= 0 && (approaching || melee)) {
      a.interactPressed = true;
      a.dashPressed = a.ultimatePressed = a.jumpPressed = a.attackPressed = false;
    }
    if (p.guardTimer > 0 || (b.state === 'charge' && p.guardCooldown <= 0)) a.dashPressed = false;
    if (p.onGround && y < 15.5 && dy > 30) {
      a.downHeld = true;
      a.jumpPressed = a.attackPressed = false;
    }
  }
  a.jumpHeld = a.jumpPressed || (!p.onGround && p.vy < 0);
  return a;
}

export function frameRandom(seed: number, frame: number) {
  let n = Math.imul(seed + 1, 1103515245) ^ Math.imul(frame, 2654435761);
  return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
}

type Change = { frame: number; down: string[]; up: string[]; tap: string[]; scene?: string };

/** Record transitions of real keys, plus landmarks for checking the replay.
 * No position, inventory, door, enemy or other game data enters the recording. */
export function campaign(seed: number, rush = false) {
  const title = createTitleState(createDefaultSaveData());
  const state = rush ? startBossRush(extractProgress(title)) : startSelectedTitleLevel(title);
  const realRandom = Math.random;
  const tape: Change[] = [];
  const chapters: string[] = [];
  const phases = new Set<number>();
  const visited = new Set<string>();
  let held: string[] = [];
  let stuck = 0, deaths = 0, frame = 0, parries = 0, counters = 0;
  const stages = new Set<number>();
  try {
    for (; frame < 60 * 420; frame++) {
      Math.random = frameRandom(seed, frame);
      const p = state.player;
      const start = p.x;
      const intent = controls(state, stuck);
      const a = { ...idle, ...intent };
      // Cannot hold a jump that was never pressed. A quick release and
      // re-press between ticks is a legal second jump.
      a.jumpHeld = a.jumpPressed || (a.jumpHeld && held.includes('KeyK'));
      a.downPressed = a.downHeld && !held.includes('KeyS');
      const keys: string[] = [];
      const tap: string[] = [];
      if (a.left) keys.push('KeyA');
      if (a.right) keys.push('KeyD');
      if (a.downHeld) keys.push('KeyS');
      if (a.jumpHeld) keys.push('KeyK');
      if (a.attackPressed) tap.push('KeyJ');
      if (a.dashPressed) tap.push('KeyL');
      if (a.eatPressed) tap.push('KeyE');
      if (a.interactPressed) tap.push('KeyF');
      if (a.ultimatePressed) tap.push('KeyR');
      if (a.homesteadPressed) tap.push('KeyB');
      if (a.confirmPressed) tap.push('Enter');
      if (a.skipDialogue) tap.push('Escape');
      if (a.selectLevelIndex !== null || a.selectSlot !== null) tap.push('Digit' + ((a.selectLevelIndex ?? a.selectSlot!) + 1));
      const up = held.filter(k => !keys.includes(k) || (a.jumpPressed && k === 'KeyK'));
      const down = keys.filter(k => !held.includes(k) || up.includes(k));
      held = keys;
      const prevWave = state.bossRushWave;
      const event = stepGame(state, a, 1 / 60);
      if (event.scarfParry) parries++;
      if (event.teamStrike) counters++;
      if (rush) stages.add(state.bossRushWave);
      if (event.gameover && ++deaths > 4) break;
      if (event.stageClear) chapters.push(state.level.biome);
      const boss = state.enemies.find(e => e.alive && e.kind === 'boss_slime');
      if (boss && state.bossTriggered) phases.add(boss.phase);
      const milestone = state.isHomestead ? 'home' : state.mode === 'victory' ? 'victory'
        : rush && event.scarfParry ? 'parry' : rush && event.teamStrike ? 'jett'
        : rush && event.wardBreak ? 'break' : rush && a.interactPressed ? 'guard'
        : rush && state.blessingChoices.length ? 'blessing'
        : rush && state.projectiles.some(q => q.fromEnemy) ? 'danger'
        : event.bossIntro ? 'arrival' : state.blessingChoices.length ? 'blessing'
        : event.stageClear ? 'clear' : event.rescueXiaoJing ? 'reunion'
        : event.clueFound ? 'clue' : event.jettJump ? 'lift'
        : state.bossTriggered && state.bossIntroTimer === 0 ? `duel-${boss?.phase ?? 1}` : '';
      const name = `${rush ? `wave${prevWave+1}` : state.level.biome}-${milestone}`;
      const scene = milestone && !visited.has(name) ? name : undefined;
      if (scene) visited.add(scene);
      if (up.length || down.length || tap.length || scene) tape.push({ frame, up, down, tap, scene });
      if (state.isHomestead || (rush && state.mode === 'victory')) break;
      stuck = Math.abs(p.x - start) < .1 && p.onGround ? stuck + 1 : 0;
    }
  } finally {
    Math.random = realRandom;
  }
  if (rush ? state.mode !== 'victory' : !state.isHomestead || !state.xiaoJingFreed) {
    const boss = state.enemies.find(e => e.kind === state.level.stageBossKind);
    throw new Error(`Run ${seed} stopped at ${boss?.kind} ${boss?.hp}, ${state.level.biome} / ${state.mode}, x=${state.player.x.toFixed(0)}, y=${state.player.y.toFixed(0)}, ${deaths} retries`);
  }
  return { tape, frame, chapters, phases: [...phases], deaths, save: state.saveData, stages: [...stages], parries, counters };
}
