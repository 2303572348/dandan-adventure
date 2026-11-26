import { BLESSING_MAP } from '../game/blessings';
import { BOSS_RUSH_WAVES } from '../game/bossRush';
import { ALL_LEVELS } from '../game/levels';
import {
  ACHIEVEMENTS,
  AFFINITY_THRESHOLDS,
  ALL_WEAPONS,
  getJettAffinityLevel,
  getWeaponDisplayName,
  JETT_COSTUMES,
  JETT_ULTIMATES,
  JUKEBOX_TRACKS,
  WEAPON_UPGRADES,
} from '../game/saveSystem';
import { GameState, HD_HEIGHT, HD_WIDTH, Rect } from '../game/types';
import { UI_COLORS } from './palette';
import { drawPixelText, drawStardewPanel } from './pixelRenderer';
import { SpriteAtlas } from './sprites';

export interface UIButton {
  id: string;
  rect: Rect;
}

function drawBtn(
  ctx: CanvasRenderingContext2D,
  buttons: UIButton[],
  id: string,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  bg = '#ebd29d',
  textColor = UI_COLORS.inkDark,
  fontSize = 14
): void {
  drawStardewPanel(ctx, x, y, w, h, bg);
  drawPixelText(ctx, label, x + w / 2, y + Math.round((h - fontSize) / 2) - 1, textColor, fontSize, 'center', '');
  buttons.push({ id, rect: { x, y, w, h } });
}

export function drawUltimateCutinHD(
  ctx: CanvasRenderingContext2D,
  atlas: SpriteAtlas,
  state: GameState
): void {
  if (state.player.ultimateCutinTimer <= 0) return;
  const ratio = state.player.ultimateCutinTimer / 0.45;
  const alpha = Math.min(1, ratio * 2.2);
  const meta = JETT_ULTIMATES[state.player.ultimateKind];

  ctx.save();
  ctx.globalAlpha = alpha;
  // Dramatic diagonal speed-stripe cut-in banner!
  ctx.fillStyle = 'rgba(18, 28, 52, 0.84)';
  ctx.fillRect(0, 232, HD_WIDTH, 186);
  ctx.fillStyle = '#7ef2ff';
  ctx.fillRect(0, 232, HD_WIDTH, 5);
  ctx.fillStyle = '#ffe566';
  ctx.fillRect(0, 413, HD_WIDTH, 5);

  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(atlas.dandan.attack[1].normal, 230, 260, 128, 114);
  ctx.drawImage(atlas.cat.pounce.normal, 910, 272, 134, 96);

  drawPixelText(ctx, '✦ 人 猫 合 体 奥 义 ✦', 640, 264, '#8ef7ff', 24, 'center', '#1b1429');
  drawPixelText(ctx, meta.name, 640, 310, '#ffe86b', 46, 'center', '#4a1b10');
  drawPixelText(ctx, meta.desc, 640, 374, '#fff8dc', 16, 'center', '#1b1429');
  ctx.restore();
}

export function drawBossIntroLetterboxHD(
  ctx: CanvasRenderingContext2D,
  state: GameState
): void {
  if (state.bossIntroTimer <= 0) return;
  const progress = 1 - state.bossIntroTimer / 1.35;
  const barH = progress < 0.15 ? (progress / 0.15) * 78 : progress > 0.82 ? ((1 - progress) / 0.18) * 78 : 78;
  const alpha = progress > 0.82 ? (1 - progress) / 0.18 : Math.min(1, progress * 6);

  ctx.save();
  ctx.fillStyle = '#120a0d';
  ctx.fillRect(0, 0, HD_WIDTH, Math.round(barH));
  ctx.fillRect(0, HD_HEIGHT - Math.round(barH), HD_WIDTH, Math.round(barH));

  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.fillStyle = 'rgba(26, 10, 18, 0.72)';
  ctx.fillRect(0, 276, HD_WIDTH, 136);
  ctx.fillStyle = '#ff5e7e';
  ctx.fillRect(0, 276, HD_WIDTH, 4);
  ctx.fillRect(0, 408, HD_WIDTH, 4);
  drawPixelText(ctx, '⚔ WARNING · 强敌来袭 ⚔', 640, 290, '#ff8599', 18, 'center', '#1c080c');
  drawPixelText(ctx, state.bossIntroTitle, 640, 322, '#ffe873', 36, 'center', '#3b1018');
  drawPixelText(ctx, state.bossIntroSubtitle, 640, 372, '#fff5d6', 17, 'center', '#1c080c');
  ctx.restore();
}

export function drawAchievementToastsHD(
  ctx: CanvasRenderingContext2D,
  state: GameState
): void {
  if (state.achievementToasts.length === 0) return;
  const toast = state.achievementToasts[0];
  const alpha = Math.min(1, toast.timer * 2, (toast.maxTimer - toast.timer) * 4 + 0.15);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  drawStardewPanel(ctx, 430, 136, 420, 66, '#fff4bd');
  drawPixelText(ctx, '🏆 成就解锁！', 640, 146, '#a85410', 15, 'center', '');
  drawPixelText(
    ctx,
    `${toast.title}  (+${toast.reward} 金币)`,
    640,
    170,
    '#2e6e1d',
    18,
    'center',
    ''
  );
  ctx.restore();
}

export function drawBlessingDraftModalHD(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  buttons: UIButton[]
): void {
  if (state.blessingChoices.length === 0) return;
  ctx.fillStyle = 'rgba(16, 12, 24, 0.68)';
  ctx.fillRect(0, 0, HD_WIDTH, HD_HEIGHT);

  drawStardewPanel(ctx, 130, 118, 1020, 484, '#f8e9c6');
  drawPixelText(ctx, '✦ 祝 尼 魔 星 露 祝 福 · 三 选 一 ✦', 640, 144, '#7a2f15', 28, 'center', '');
  drawPixelText(
    ctx,
    '点击卡片或按数字键 [1] / [2] / [3] 选取一项强力流派词条（本轮闯关持续叠加！）',
    640,
    184,
    UI_COLORS.inkWarm,
    15,
    'center',
    ''
  );

  const cardW = 296;
  const cardH = 316;
  const gap = 28;
  const startX = Math.round(640 - (cardW * 3 + gap * 2) / 2);

  state.blessingChoices.forEach((bid, idx) => {
    const meta = BLESSING_MAP[bid];
    const cx = startX + idx * (cardW + gap);
    const cy = 228;
    drawStardewPanel(ctx, cx, cy, cardW, cardH, '#fff7df');

    // Accent header bar
    ctx.fillStyle = meta.accent;
    ctx.fillRect(cx + 10, cy + 10, cardW - 20, 44);
    drawPixelText(ctx, `[${idx + 1}] ${meta.tag}祝福`, cx + cardW / 2, cy + 20, '#29150c', 18, 'center', '#fff8e0');

    // Glowing badge emblem
    ctx.fillStyle = '#472515';
    ctx.beginPath();
    ctx.arc(cx + cardW / 2, cy + 114, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = meta.accent;
    ctx.beginPath();
    ctx.arc(cx + cardW / 2, cy + 114, 28, 0, Math.PI * 2);
    ctx.fill();
    drawPixelText(ctx, '✦', cx + cardW / 2, cy + 96, '#fffdf0', 32, 'center', '#472515');

    drawPixelText(ctx, meta.name, cx + cardW / 2, cy + 162, '#6e2812', 22, 'center', '');

    // Wrap short Chinese lines nicely
    const desc = meta.desc;
    const mid = Math.ceil(desc.length / 2);
    if (desc.length > 14) {
      drawPixelText(ctx, desc.slice(0, mid), cx + cardW / 2, cy + 202, UI_COLORS.inkDark, 15, 'center', '');
      drawPixelText(ctx, desc.slice(mid), cx + cardW / 2, cy + 226, UI_COLORS.inkDark, 15, 'center', '');
    } else {
      drawPixelText(ctx, desc, cx + cardW / 2, cy + 210, UI_COLORS.inkDark, 15, 'center', '');
    }

    drawBtn(
      ctx,
      buttons,
      `blessing:${idx}`,
      cx + 48,
      cy + 260,
      cardW - 96,
      40,
      `选择 [${idx + 1}]`,
      '#ffe58f',
      '#5c2410',
      16
    );
    // Whole card also clickable!
    buttons.push({ id: `blessing:${idx}`, rect: { x: cx, y: cy, w: cardW, h: cardH } });
  });
}

export function drawHomesteadModalHD(
  ctx: CanvasRenderingContext2D,
  atlas: SpriteAtlas,
  state: GameState,
  buttons: UIButton[]
): void {
  const modal = state.homesteadModal;
  if (!modal) return;
  const save = state.saveData;

  ctx.fillStyle = 'rgba(20, 12, 8, 0.62)';
  ctx.fillRect(0, 0, HD_WIDTH, HD_HEIGHT);

  const mx = 110;
  const my = 56;
  const mw = 1060;
  const mh = 608;
  drawStardewPanel(ctx, mx, my, mw, mh, '#f8e9c6');

  // Top-right coin & close button
  drawPixelText(ctx, `💰 金币：${save.coins}`, mx + mw - 140, my + 24, '#a65710', 18, 'right', '');
  drawBtn(ctx, buttons, 'close_modal', mx + mw - 116, my + 16, 94, 36, '✕ 关闭', '#e8a08a', '#4a1810', 14);

  if (modal === 'blacksmith') {
    drawPixelText(ctx, '🔨 蛋 蛋 铁 匠 强 化 台', mx + 28, my + 20, '#7a2f15', 26, 'left', '');
    drawPixelText(
      ctx,
      '升级武器解锁 Lv.3 质变觉醒特效，并自由搭配出门双武器槽 [1] / [2]！',
      mx + 28,
      my + 54,
      UI_COLORS.inkWarm,
      14,
      'left',
      ''
    );

    ALL_WEAPONS.forEach((wk, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const cx = mx + 26 + col * 512;
      const cy = my + 90 + row * 164;
      const unlocked = save.unlockedWeapons.includes(wk);
      const lv = save.weaponLevels[wk] ?? 1;
      const info = WEAPON_UPGRADES[wk];
      const inSlot0 = save.loadout[0] === wk;
      const inSlot1 = save.loadout[1] === wk;

      drawStardewPanel(ctx, cx, cy, 494, 152, unlocked ? '#fff6de' : '#e0caa0');
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(atlas.weapons[wk].normal, cx + 16, cy + 18, 42, 42);

      const stars = '★'.repeat(lv) + '☆'.repeat(3 - lv);
      drawPixelText(
        ctx,
        `${getWeaponDisplayName(wk, lv)}  ${stars}`,
        cx + 68,
        cy + 16,
        unlocked ? '#8a2b10' : '#7a634b',
        18,
        'left',
        ''
      );
      drawPixelText(
        ctx,
        unlocked ? info.levelDescs[lv - 1] : '尚未解锁：前往各关卡管道/宝箱/中Boss探索发现！',
        cx + 68,
        cy + 44,
        UI_COLORS.inkDark,
        13,
        'left',
        ''
      );

      if (unlocked) {
        if (lv < 3) {
          const cost = info.costs[lv - 1];
          const canAfford = save.coins >= cost;
          drawBtn(
            ctx,
            buttons,
            `upgrade:${wk}`,
            cx + 16,
            cy + 98,
            196,
            38,
            `⬆ 强化至 Lv.${lv + 1} (${cost}金)`,
            canAfford ? '#ffe27a' : '#d6c39c',
            canAfford ? '#6e2c0f' : '#7a6854',
            14
          );
          const nextDesc = lv === 1 ? info.levelDescs[1] : info.levelDescs[2];
          drawPixelText(
            ctx,
            `下级预告：${nextDesc}`,
            cx + 18,
            cy + 72,
            '#3b6e24',
            12,
            'left',
            ''
          );
        } else {
          drawPixelText(ctx, '✦ 已满级觉醒 · 传奇神兵 ✦', cx + 18, cy + 106, '#b85b10', 15, 'left', '');
        }

        drawBtn(
          ctx,
          buttons,
          `equip0:${wk}`,
          cx + 236,
          cy + 98,
          116,
          38,
          inSlot0 ? '✓ 主手 [1]' : '装备主手[1]',
          inSlot0 ? '#a8eb86' : '#ebd29d',
          '#294a18',
          13
        );
        drawBtn(
          ctx,
          buttons,
          `equip1:${wk}`,
          cx + 362,
          cy + 98,
          116,
          38,
          inSlot1 ? '✓ 副手 [2]' : '装备副手[2]',
          inSlot1 ? '#8ce8ff' : '#ebd29d',
          '#174a66',
          13
        );
      }
    });
    return;
  }

  if (modal === 'jett_nest') {
    const affLv = getJettAffinityLevel(save.jettAffinityXp);
    const nextXp = AFFINITY_THRESHOLDS[Math.min(affLv, AFFINITY_THRESHOLDS.length - 1)];
    drawPixelText(ctx, '🐱 Jett 的 温 馨 猫 窝 小 店', mx + 28, my + 20, '#7a2f15', 26, 'left', '');
    drawPixelText(
      ctx,
      `当前亲密度：Lv.${affLv}/5 (经验 ${save.jettAffinityXp}${affLv < 5 ? `/${nextXp}` : ' MAX!'}) · 提升亲密度增加 Jett 扑击伤害与羁绊充能！`,
      mx + 28,
      my + 54,
      '#2d6e1d',
      14,
      'left',
      ''
    );

    // Top row: Feed 小鱼干 + Switch Human-Cat Ultimate [R]
    drawStardewPanel(ctx, mx + 26, my + 86, 326, 152, '#fff5db');
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(atlas.cat.loaf[0].normal, mx + 46, my + 108, 72, 48);
    drawPixelText(ctx, '香烤小鱼干', mx + 130, my + 106, '#8a3214', 18, 'left', '');
    drawPixelText(ctx, '亲密经验 +30 ♥', mx + 130, my + 134, UI_COLORS.inkWarm, 14, 'left', '');
    drawBtn(
      ctx,
      buttons,
      'feed_jett',
      mx + 48,
      my + 182,
      280,
      40,
      '🐟 喂小鱼干给 Jett (25 金币)',
      save.coins >= 25 ? '#ffb5cc' : '#d6c39c',
      '#6b1c35',
      15
    );

    // Human-Cat Ultimate selector ([R])
    drawStardewPanel(ctx, mx + 368, my + 86, 666, 152, '#eaf9ff');
    drawPixelText(ctx, '⚡ 选择人猫合体奥义（战斗中羁绊满 100% 按 [R] 发动！）', mx + 388, my + 100, '#194d70', 16, 'left', '');
    (['whirlwind', 'meteor'] as const).forEach((uid, idx) => {
      const um = JETT_ULTIMATES[uid];
      const active = save.equippedUltimate === uid;
      const bx = mx + 386 + idx * 320;
      drawStardewPanel(ctx, bx, my + 130, 306, 94, active ? '#fff2a6' : '#ffffff');
      drawPixelText(ctx, `${um.name} [${um.tag}]`, bx + 14, my + 140, '#8a2f12', 16, 'left', '');
      const descParts = um.desc.split('，');
      drawPixelText(ctx, (descParts[0] ?? um.desc) + (descParts.length > 1 ? '，' : ''), bx + 14, my + 166, UI_COLORS.inkDark, 12, 'left', '');
      if (descParts.length > 1) {
        drawPixelText(ctx, descParts.slice(1).join('，'), bx + 14, my + 186, UI_COLORS.inkDark, 12, 'left', '');
      }
      drawBtn(
        ctx,
        buttons,
        `ultimate:${uid}`,
        bx + 214,
        my + 138,
        80,
        30,
        active ? '✓ 装配' : '切换',
        active ? '#8ce87d' : '#ebd29d',
        '#294a18',
        13
      );
    });

    // Bottom Grid: 6 Pixel Costumes!
    drawPixelText(ctx, '🎀 Jett 像素衣橱（全关卡与过场实机同步佩戴！）', mx + 28, my + 256, '#7a2f15', 18, 'left', '');
    JETT_COSTUMES.forEach((c, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const cx = mx + 26 + col * 342;
      const cy = my + 292 + row * 144;
      const owned = save.unlockedCostumes.includes(c.id);
      const equipped = save.equippedCostume === c.id;
      drawStardewPanel(ctx, cx, cy, 326, 130, equipped ? '#ffeb9e' : '#fff6de');
      drawPixelText(ctx, c.name, cx + 18, cy + 16, '#7a2f15', 18, 'left', '');
      drawPixelText(ctx, c.desc, cx + 18, cy + 46, UI_COLORS.inkWarm, 13, 'left', '');
      const label = equipped ? '✓ 当前穿戴中' : owned ? '点击穿戴' : `购买 (${c.cost} 金币)`;
      drawBtn(
        ctx,
        buttons,
        `costume:${c.id}`,
        cx + 18,
        cy + 78,
        290,
        38,
        label,
        equipped ? '#a8eb86' : owned ? '#ffe58f' : save.coins >= c.cost ? '#ffd280' : '#d6c39c',
        '#4a2210',
        14
      );
    });
    return;
  }

  if (modal === 'xiaojing_stall') {
    drawPixelText(ctx, '🗣️ 小 井 的 碎 碎 念 杂 货 摊', mx + 28, my + 20, '#7a2f15', 26, 'left', '');
    if (!save.xiaoJingRescued) {
      drawStardewPanel(ctx, mx + 120, my + 140, 820, 320, '#fff7df');
      drawPixelText(ctx, '（空荡荡的蓝白条纹摊位，桌上压着一张小井的字条）', 640, my + 190, '#8a4822', 20, 'center', '');
      drawPixelText(
        ctx,
        '“蛋蛋、Jett：等你们在第六关黄昏古遗迹击败三形态史莱姆王救我回来，',
        640,
        my + 250,
        UI_COLORS.inkDark,
        17,
        'center',
        ''
      );
      drawPixelText(
        ctx,
        '我就搬进院子开杂货摊，给你们打折卖黄金不死图腾和蘑菇便当，顺便聊三个小时！”',
        640,
        my + 286,
        UI_COLORS.inkDark,
        17,
        'center',
        ''
      );
      drawPixelText(ctx, '提示：集齐 6 件线索通关第 6 关即可解锁小井入住农舍！', 640, my + 364, '#2d7a22', 16, 'center', '');
      return;
    }

    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(atlas.xiaoJing.wave.normal, mx + 52, my + 90, 96, 96);
    drawStardewPanel(ctx, mx + 164, my + 90, 864, 96, '#fff8e0');
    drawPixelText(
      ctx,
      state.xiaoJingChatterText || '“蛋蛋你终于来逛我摊子啦！快看看今天新进的好货！”',
      mx + 186,
      my + 126,
      '#6e2812',
      17,
      'left',
      ''
    );

    // Item 1: Golden Totem of Undying
    drawStardewPanel(ctx, mx + 44, my + 220, 470, 200, '#fff6de');
    ctx.drawImage(atlas.totem.normal, mx + 68, my + 248, 56, 56);
    drawPixelText(ctx, '黄金不死图腾（下局直接携带！）', mx + 140, my + 250, '#8a4610', 19, 'left', '');
    drawPixelText(ctx, '带着图腾出门闯关或打 Boss 连战，阵亡原地复活！', mx + 140, my + 284, UI_COLORS.inkWarm, 13, 'left', '');
    drawBtn(
      ctx,
      buttons,
      'buy_totem',
      mx + 68,
      my + 350,
      422,
      44,
      save.boughtTotem ? '✓ 已购入，下局出发自动携带！' : '购买黄金不死图腾 (90 金币)',
      save.boughtTotem ? '#a8eb86' : save.coins >= 90 ? '#ffe169' : '#d6c39c',
      '#4a2210',
      16
    );

    // Item 2: Mushroom Bento
    drawStardewPanel(ctx, mx + 546, my + 220, 470, 200, '#fff6de');
    ctx.drawImage(atlas.mushrooms.golden.normal, mx + 570, my + 248, 54, 54);
    drawPixelText(ctx, '小井特制蘑菇便当（开局满 Buff！）', mx + 640, my + 250, '#8a4610', 19, 'left', '');
    drawPixelText(ctx, '下局出发自带 3 颗背篓红菇 + 15秒蓝/金双 Buff！', mx + 640, my + 284, UI_COLORS.inkWarm, 13, 'left', '');
    drawBtn(
      ctx,
      buttons,
      'buy_bento',
      mx + 570,
      my + 350,
      422,
      44,
      save.boughtBento ? '✓ 已购入，下局出发直接享用！' : '购买蘑菇便当 (55 金币)',
      save.boughtBento ? '#a8eb86' : save.coins >= 55 ? '#ffe169' : '#d6c39c',
      '#4a2210',
      16
    );

    // Fun Easter Egg Scold Button!
    drawBtn(
      ctx,
      buttons,
      'scold_xiaojing',
      mx + 260,
      my + 474,
      540,
      54,
      `🙊 蛋蛋吐槽：“你不要一直说，一直说！” (已吐槽 ${save.stats.xiaoJingScolds} 次)`,
      '#ffd1dc',
      '#6b1c2e',
      17
    );
    return;
  }

  if (modal === 'jukebox') {
    drawPixelText(ctx, '📻 星 露 谷 音 乐 点 唱 机', mx + 28, my + 20, '#7a2f15', 26, 'left', '');
    drawPixelText(ctx, '点击任意曲目立刻播放并锁定背景音乐（选「自动」恢复随关卡切换）', mx + 28, my + 54, UI_COLORS.inkWarm, 14, 'left', '');

    JUKEBOX_TRACKS.forEach((tr, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const bx = mx + 36 + col * 504;
      const by = my + 98 + row * 94;
      const active = save.jukeboxTrack === tr.id;
      drawBtn(
        ctx,
        buttons,
        `bgm:${tr.id}`,
        bx,
        by,
        482,
        78,
        `${active ? '▶ 正在播放：' : '♪ '}${tr.name}  [${tr.mood}]`,
        active ? '#ffeb9e' : '#fff6de',
        active ? '#8a2b10' : UI_COLORS.inkDark,
        15
      );
    });
    return;
  }

  if (modal === 'achievements') {
    const count = save.unlockedAchievements.length;
    drawPixelText(ctx, `🏆 冒 险 成 就 奖 杯 墙 (${count}/${ACHIEVEMENTS.length})`, mx + 28, my + 20, '#7a2f15', 26, 'left', '');
    drawPixelText(ctx, '解锁每项成就都会自动发放星露金币奖励并永久本地存档！', mx + 28, my + 54, UI_COLORS.inkWarm, 14, 'left', '');

    ACHIEVEMENTS.forEach((ach, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const ax = mx + 28 + col * 510;
      const ay = my + 88 + row * 82;
      const done = save.unlockedAchievements.includes(ach.id);
      drawStardewPanel(ctx, ax, ay, 492, 74, done ? '#fff3bd' : '#e0caa0');
      drawPixelText(
        ctx,
        `${done ? '🏅 ' : '🔒 '}${ach.title}   (+${ach.reward} 金币)`,
        ax + 16,
        ay + 12,
        done ? '#2d6e1d' : '#705840',
        16,
        'left',
        ''
      );
      drawPixelText(ctx, ach.desc, ax + 16, ay + 40, UI_COLORS.inkDark, 13, 'left', '');
    });
    return;
  }

  if (modal === 'boss_rush') {
    drawPixelText(ctx, '⚔ 王 者 连 战 擂 台 · BOSS RUSH', mx + 28, my + 20, '#8a202e', 28, 'left', '');
    drawPixelText(
      ctx,
      '一口气连续挑战全部 6 大风貌守护王者，每战之间可抽取祝尼魔三选一祝福卡！',
      mx + 28,
      my + 58,
      UI_COLORS.inkDark,
      15,
      'left',
      ''
    );

    BOSS_RUSH_WAVES.forEach((w, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const bx = mx + 36 + col * 504;
      const by = my + 106 + row * 102;
      drawStardewPanel(ctx, bx, by, 484, 88, '#fff5db');
      drawPixelText(ctx, w.title, bx + 18, by + 16, '#8a2b10', 18, 'left', '');
      drawPixelText(ctx, w.subtitle, bx + 18, by + 48, UI_COLORS.inkWarm, 14, 'left', '');
    });

    const bestText =
      save.stats.bossRushBestTime !== null
        ? `最速通关记录：${save.stats.bossRushBestTime.toFixed(1)} 秒  ${save.stats.bossRushNoHit ? '👑 无伤金冠达成！' : ''}`
        : '尚无通关记录 · 首次通关联战奖励 +200 金币！';
    drawPixelText(ctx, bestText, 640, my + 440, '#2d6e1d', 18, 'center', '');

    drawBtn(
      ctx,
      buttons,
      'start_boss_rush',
      mx + 310,
      my + 490,
      440,
      62,
      '⚔ 立刻开启 6 王者连战挑战！',
      '#ffcf6b',
      '#6b1c10',
      21
    );
    return;
  }

  if (modal === 'departure') {
    drawPixelText(ctx, '🚪 冒 险 出 发 路 牌', mx + 28, my + 20, '#7a2f15', 26, 'left', '');
    drawPixelText(
      ctx,
      '选择任意风貌关卡出发（携带强化武器、Jett 换装与小井补给），或前往创意工坊自造关卡！',
      mx + 28,
      my + 54,
      UI_COLORS.inkWarm,
      14,
      'left',
      ''
    );

    ALL_LEVELS.forEach((lvl, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const bx = mx + 34 + col * 338;
      const by = my + 104 + row * 144;
      const clueId = lvl.clues[0]?.clueId;
      const found = clueId ? save.clues.includes(clueId) : false;
      drawStardewPanel(ctx, bx, by, 320, 128, '#fff6de');
      drawPixelText(ctx, `[${idx + 1}] ${lvl.shortName}`, bx + 160, by + 16, '#7a2f15', 19, 'center', '');
      drawPixelText(ctx, lvl.bossTitle ?? lvl.subtitle, bx + 160, by + 44, UI_COLORS.inkWarm, 12, 'center', '');
      drawBtn(
        ctx,
        buttons,
        `launch_stage:${idx}`,
        bx + 30,
        by + 74,
        260,
        38,
        found ? '✓ 重游此关出发 ▶' : '▶ 出发寻线索与战Boss',
        found ? '#c8f2b6' : '#ffe58f',
        '#4a2210',
        14
      );
    });

    drawBtn(
      ctx,
      buttons,
      'open_editor',
      mx + 260,
      my + 432,
      540,
      58,
      '🎨 进入星露像素创意工坊（自制关卡 & 分享码）',
      '#b8f2ff',
      '#174a66',
      18
    );
  }
}
