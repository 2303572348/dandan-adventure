import {
  ALL_WEAPONS,
  evaluateAchievements,
  getJettAffinityLevel,
  getWeaponDisplayName,
  JETT_COSTUMES,
  JETT_ULTIMATES,
  JUKEBOX_TRACKS,
  persistSaveData,
  WEAPON_UPGRADES,
} from './saveSystem';
import {
  BgmTrackId,
  GameAudioEvents,
  GameState,
  HomesteadStation,
  JettCostume,
  JettUltimateKind,
  LevelDefinition,
  TILE_SIZE,
  TileType,
  WeaponKind,
  WeaponLevel,
} from './types';

export const HOMESTEAD_STATIONS: HomesteadStation[] = [
  {
    kind: 'jett_nest',
    tileX: 11,
    tileY: 15,
    label: 'Jett 猫窝小店',
    subtitle: '喂小鱼干 · 5套像素换装 · 切合体奥义',
  },
  {
    kind: 'blacksmith',
    tileX: 19,
    tileY: 15,
    label: '铁匠武器强化台',
    subtitle: '金币升级 6 把武器 (Lv.1→3 觉醒) · 出战搭配',
  },
  {
    kind: 'xiaojing_stall',
    tileX: 29,
    tileY: 15,
    label: '小井的杂货摊',
    subtitle: '不死图腾 · 蘑菇便当 · 吐槽话痨小井',
  },
  {
    kind: 'jukebox',
    tileX: 38,
    tileY: 15,
    label: '星露音乐点唱机',
    subtitle: '自由点播全部 8 首原创乐曲',
  },
  {
    kind: 'achievements',
    tileX: 46,
    tileY: 15,
    label: '冒险成就奖杯墙',
    subtitle: '查看 12 项星露徽章与奖励',
  },
  {
    kind: 'boss_rush',
    tileX: 54,
    tileY: 15,
    label: '王者连战石碑',
    subtitle: 'Boss Rush 一口气连挑 6 大风貌王者！',
  },
  {
    kind: 'departure',
    tileX: 62,
    tileY: 15,
    label: '冒险出发路牌',
    subtitle: '自由选择第 1 ~ 6 关开启冒险！',
  },
];

export const XIAO_JING_CHATTER_LINES: string[] = [
  '“蛋蛋你看我新摆的摊！刚煮好蘑菇汤，小火炖了四十三分钟零八秒……”',
  '“对了昨天史莱姆王那招三形态变身，我复盘了整整八页笔记要讲给你听！”',
  '“Jett 今天毛发好亮呀！快给它戴个小草帽，跟我凑一对田园搭档！”',
  '“出门记得买个不死图腾备着！虽然我被抓走了，但我摆摊进货渠道超稳的！”',
  '“向日葵浇水了吗？木剑升到三级晨曦烈焰剑了吗？回旋镖升级能丢两把哦！”',
];

export const XIAO_JING_SCOLD_REPLIES: string[] = [
  '小井：“好好好我不说啦……不过出门记得吃蓝蘑菇加速啊哈哈！”',
  '小井：“嘘——闭嘴一秒钟！……好了时间到，刚才说到哪儿了？”',
  '小井：“蛋蛋你别捂我嘴呀！再买个蘑菇便当嘛，我打折还不成嘛！”',
];

export function buildHomesteadLevel(): LevelDefinition {
  const width = 68;
  const height = 22;
  const tiles: TileType[][] = Array.from({ length: height }, () =>
    Array.from({ length: width }, () => TileType.Air)
  );
  for (let y = 16; y < height; y++) {
    for (let x = 0; x < width; x++) {
      tiles[y][x] = TileType.Ground;
    }
  }
  // Cozy wooden porch balcony above farmhouse & treehouse nook
  for (let x = 22; x <= 26; x++) tiles[13][x] = TileType.OneWayWood;

  return {
    index: -1,
    id: 'homestead',
    name: '蛋蛋的星露农舍',
    shortName: '星露农舍',
    subtitle: '强武器 · 扮 Jett · 听音乐 · 出发冒险！',
    biome: 'farm',
    widthTiles: width,
    heightTiles: height,
    tiles,
    spawnTile: { x: 7, y: 14 },
    checkpoints: [{ x: 24, y: 15 }], // Cozy yard campfire!
    goalTileX: 64,
    hasBoss: false,
    enemies: [],
    mushrooms: [],
    chests: [],
    weaponPedestals: [],
    clues: [],
    pipes: [],
    spikePipes: [],
    updrafts: [],
    movingPlatforms: [],
    switches: [],
    breakables: [],
    props: [
      { kind: 'farmhouse', x: 1 * TILE_SIZE, y: 16 * TILE_SIZE, layer: 'back' },
      { kind: 'mailbox', x: 7 * TILE_SIZE, y: 16 * TILE_SIZE, layer: 'back' },
      { kind: 'sunflower', x: 9 * TILE_SIZE, y: 16 * TILE_SIZE, layer: 'back' },
      { kind: 'jett_nest', x: 11 * TILE_SIZE, y: 16 * TILE_SIZE, layer: 'back' },
      { kind: 'windmill', x: 14 * TILE_SIZE, y: 16 * TILE_SIZE, layer: 'back' },
      { kind: 'anvil_station', x: 19 * TILE_SIZE, y: 16 * TILE_SIZE, layer: 'back' },
      { kind: 'tree_oak', x: 22 * TILE_SIZE, y: 16 * TILE_SIZE, layer: 'back' },
      { kind: 'lantern', x: 26 * TILE_SIZE, y: 16 * TILE_SIZE, layer: 'back' },
      { kind: 'xiaojing_stall', x: 29 * TILE_SIZE, y: 16 * TILE_SIZE, layer: 'back' },
      { kind: 'fence', x: 34 * TILE_SIZE, y: 16 * TILE_SIZE, layer: 'back' },
      { kind: 'jukebox', x: 38 * TILE_SIZE, y: 16 * TILE_SIZE, layer: 'back' },
      { kind: 'sunflower', x: 42 * TILE_SIZE, y: 16 * TILE_SIZE, layer: 'back' },
      { kind: 'trophy_board', x: 46 * TILE_SIZE, y: 16 * TILE_SIZE, layer: 'back' },
      { kind: 'tree_oak', x: 50 * TILE_SIZE, y: 16 * TILE_SIZE, layer: 'back' },
      { kind: 'boss_rush_pillar', x: 54 * TILE_SIZE, y: 16 * TILE_SIZE, layer: 'back' },
      { kind: 'lantern', x: 58 * TILE_SIZE, y: 16 * TILE_SIZE, layer: 'back' },
      { kind: 'departure_gate', x: 62 * TILE_SIZE, y: 16 * TILE_SIZE, layer: 'back' },
      { kind: 'flower_red', x: 16 * TILE_SIZE, y: 16 * TILE_SIZE, layer: 'front' },
      { kind: 'flower_blue', x: 43 * TILE_SIZE, y: 16 * TILE_SIZE, layer: 'front' },
    ],
  };
}

export function findNearbyHomesteadStation(state: GameState): HomesteadStation | null {
  if (!state.isHomestead) return null;
  const px = state.player.x + state.player.w * 0.5;
  let best: HomesteadStation | null = null;
  let bestDist = 42;
  for (const st of state.homesteadStations) {
    const sx = st.tileX * TILE_SIZE + 16;
    const d = Math.abs(px - sx);
    if (d < bestDist) {
      bestDist = d;
      best = st;
    }
  }
  return best;
}

export function updateHomesteadAmbient(state: GameState, dt: number): void {
  if (!state.isHomestead) return;
  // Auto-light the cozy yard campfire so Jett can warm up & loaf!
  for (const cp of state.checkpoints) cp.lit = true;

  if (state.saveData.xiaoJingRescued) {
    state.xiaoJingChatterTimer -= dt;
    if (state.xiaoJingChatterTimer <= 0) {
      state.xiaoJingChatterTimer = 5.5;
      const idx = Math.floor(Math.random() * XIAO_JING_CHATTER_LINES.length);
      state.xiaoJingChatterText = XIAO_JING_CHATTER_LINES[idx];
    }
  }
}

export type HomesteadActionResult =
  | { type: 'handled' }
  | { type: 'launch_stage'; stageIndex: number }
  | { type: 'start_boss_rush' };

export function handleHomesteadButton(
  state: GameState,
  buttonId: string,
  audio: GameAudioEvents
): HomesteadActionResult {
  const save = state.saveData;
  const player = state.player;

  if (buttonId === 'close_modal') {
    state.homesteadModal = null;
    return { type: 'handled' };
  }

  // 1. Blacksmith: Upgrade Weapon (Lv1->2->3) & Equip Loadout
  if (buttonId.startsWith('upgrade:')) {
    const wk = buttonId.slice('upgrade:'.length) as WeaponKind;
    if (!ALL_WEAPONS.includes(wk)) return { type: 'handled' };
    if (!save.unlockedWeapons.includes(wk)) return { type: 'handled' };
    const curLv = save.weaponLevels[wk] ?? 1;
    if (curLv >= 3) return { type: 'handled' };
    const cost = WEAPON_UPGRADES[wk].costs[curLv - 1];
    if (save.coins < cost) {
      state.floatingTexts.push({
        x: player.x + 8,
        y: player.y - 12,
        vy: -20,
        text: `金币不足 (需要 ${cost} 金币)`,
        color: '#ff8a8a',
        size: 15,
        life: 0.9,
        maxLife: 0.9,
      });
      return { type: 'handled' };
    }
    save.coins -= cost;
    player.coins = save.coins;
    const nextLv = (curLv + 1) as WeaponLevel;
    save.weaponLevels[wk] = nextLv;
    player.weaponLevels[wk] = nextLv;
    audio.upgradeForge = true;
    state.floatingTexts.push({
      x: player.x + 8,
      y: player.y - 16,
      vy: -24,
      text: `✦ 锻造成功：${getWeaponDisplayName(wk, nextLv)} Lv.${nextLv}! ✦`,
      color: '#ffe56b',
      size: 17,
      life: 1.4,
      maxLife: 1.4,
    });
    evaluateAchievements(state, audio);
    persistSaveData(save);
    return { type: 'handled' };
  }

  if (buttonId.startsWith('equip0:') || buttonId.startsWith('equip1:')) {
    const slot: 0 | 1 = buttonId.startsWith('equip0:') ? 0 : 1;
    const wk = buttonId.slice(7) as WeaponKind;
    if (!save.unlockedWeapons.includes(wk)) return { type: 'handled' };
    if (slot === 0) {
      if (save.loadout[1] === wk) {
        save.loadout[1] = save.loadout[0];
      }
      save.loadout[0] = wk;
    } else {
      if (save.loadout[0] === wk) {
        if (save.loadout[1] !== null) {
          save.loadout[0] = save.loadout[1];
        } else {
          return { type: 'handled' };
        }
      }
      save.loadout[1] = wk;
    }
    player.weapons = [save.loadout[0], save.loadout[1]];
    player.activeSlot = slot;
    save.activeSlot = slot;
    audio.switchWeapon = true;
    persistSaveData(save);
    return { type: 'handled' };
  }

  // 2. Jett Nest: Feed 小鱼干, Buy/Equip 5 Costumes, Switch [R] Ultimate!
  if (buttonId === 'feed_jett') {
    const cost = 25;
    if (save.coins < cost || getJettAffinityLevel(save.jettAffinityXp) >= 5) return { type: 'handled' };
    save.coins -= cost;
    player.coins = save.coins;
    save.jettAffinityXp += 30;
    const newLv = getJettAffinityLevel(save.jettAffinityXp);
    state.cat.affinityLevel = newLv;
    state.cat.mood = 'love';
    state.cat.moodTimer = 2.5;
    audio.jettTreat = true;
    if (newLv >= 5 && !save.unlockedCostumes.includes('crown')) {
      save.unlockedCostumes.push('crown');
    }
    state.floatingTexts.push({
      x: state.cat.x + 8,
      y: state.cat.y - 12,
      vy: -24,
      text: `Jett 吃小鱼干超开心 ♥ 亲密 Lv.${newLv}!`,
      color: '#ff9ec4',
      size: 16,
      life: 1.3,
      maxLife: 1.3,
    });
    evaluateAchievements(state, audio);
    persistSaveData(save);
    return { type: 'handled' };
  }

  if (buttonId.startsWith('costume:')) {
    const cid = buttonId.slice('costume:'.length) as JettCostume;
    const meta = JETT_COSTUMES.find((c) => c.id === cid);
    if (!meta) return { type: 'handled' };
    if (save.unlockedCostumes.includes(cid)) {
      save.equippedCostume = cid;
      state.cat.costume = cid;
      audio.switchWeapon = true;
      persistSaveData(save);
      return { type: 'handled' };
    }
    if (save.coins < meta.cost) return { type: 'handled' };
    save.coins -= meta.cost;
    player.coins = save.coins;
    save.unlockedCostumes.push(cid);
    save.equippedCostume = cid;
    state.cat.costume = cid;
    audio.coinSpend = true;
    evaluateAchievements(state, audio);
    persistSaveData(save);
    return { type: 'handled' };
  }

  if (buttonId.startsWith('ultimate:')) {
    const uid = buttonId.slice('ultimate:'.length) as JettUltimateKind;
    if (!Object.hasOwn(JETT_ULTIMATES, uid)) return { type: 'handled' };
    save.equippedUltimate = uid;
    player.ultimateKind = uid;
    audio.switchWeapon = true;
    persistSaveData(save);
    return { type: 'handled' };
  }

  // 3. Xiao Jing's Stall: Buy Totem, Buy Bento, Scold Chatterbox!
  if (buttonId === 'buy_totem') {
    if (!save.xiaoJingRescued || save.boughtTotem || player.hasTotem || save.coins < 90) return { type: 'handled' };
    save.coins -= 90;
    player.coins = save.coins;
    save.boughtTotem = true;
    player.hasTotem = true;
    audio.totemPickup = true;
    persistSaveData(save);
    return { type: 'handled' };
  }

  if (buttonId === 'buy_bento') {
    if (!save.xiaoJingRescued || save.boughtBento || save.coins < 55) return { type: 'handled' };
    save.coins -= 55;
    player.coins = save.coins;
    save.boughtBento = true;
    audio.coinSpend = true;
    persistSaveData(save);
    return { type: 'handled' };
  }

  if (buttonId === 'scold_xiaojing') {
    if (!save.xiaoJingRescued) return { type: 'handled' };
    save.stats.xiaoJingScolds += 1;
    const reply =
      XIAO_JING_SCOLD_REPLIES[save.stats.xiaoJingScolds % XIAO_JING_SCOLD_REPLIES.length];
    state.xiaoJingChatterText = reply;
    state.xiaoJingChatterTimer = 5.0;
    audio.xiaoJingScold = true;
    state.floatingTexts.push({
      x: player.x + 8,
      y: player.y - 16,
      vy: -22,
      text: '蛋蛋：“你不要一直说，一直说！”',
      color: '#ffe59c',
      size: 16,
      life: 1.4,
      maxLife: 1.4,
    });
    evaluateAchievements(state, audio);
    persistSaveData(save);
    return { type: 'handled' };
  }

  // 4. Jukebox BGM selection
  if (buttonId.startsWith('bgm:')) {
    const track = buttonId.slice('bgm:'.length) as BgmTrackId;
    if (!JUKEBOX_TRACKS.some(entry => entry.id === track)) return { type: 'handled' };
    save.jukeboxTrack = track;
    audio.switchWeapon = true;
    persistSaveData(save);
    return { type: 'handled' };
  }

  // 5. Boss Rush & Departure
  if (buttonId === 'start_boss_rush') {
    state.homesteadModal = null;
    return { type: 'start_boss_rush' };
  }

  if (buttonId.startsWith('launch_stage:')) {
    const raw = buttonId.slice('launch_stage:'.length);
    if (/^[0-5]$/.test(raw)) {
      state.homesteadModal = null;
      return { type: 'launch_stage', stageIndex: Number(raw) };
    }
  }

  return { type: 'handled' };
}
