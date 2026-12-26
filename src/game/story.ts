import { ClueId, DialogueLine, WeaponKind } from './types';

export const ALL_CLUE_IDS: ClueId[] = [
  'straw_hat',
  'shell_whistle',
  'star_lantern',
  'crystal_notes',
  'fire_apron',
  'lucky_bell',
];

export const WEAPON_CATALOG: Record<
  WeaponKind,
  { name: string; tag: string; desc: string }
> = {
  sword: {
    name: '小木剑',
    tag: '近战连击',
    desc: '三段连击+金光终结斩，弹反弹幕，空中S+J下劈弹跳',
  },
  slingshot: {
    name: '弹跳弹弓',
    tag: '远程弹射',
    desc: '发射高速坚果弹，命中敌人后自动弹射打击附近怪',
  },
  boomerang: {
    name: '黄金回旋镖',
    tag: '双段穿透',
    desc: '掷出后旋转折返，往返两段大范围切割成群怪物',
  },
  wand: {
    name: '星光魔杖',
    tag: '追踪穿透',
    desc: '释放追踪并穿透敌人的闪耀星光魔弹',
  },
  hammer: {
    name: '震地重锤',
    tag: '重击眩晕',
    desc: '高伤重击带地面冲击波，击晕怪物并引发高额暴击',
  },
  pumpkin: {
    name: '爆裂南瓜炮',
    tag: '范围爆破',
    desc: '发射抛物线火焰南瓜弹，落地炸开大范围炽热火海',
  },
};

export const CLUE_META: Record<
  ClueId,
  { name: string; shortLabel: string; location: string; noteText: string }
> = {
  straw_hat: {
    name: '小井的草帽',
    shortLabel: '草帽',
    location: '第1关 · 晨曦农场',
    noteText:
      '“蛋蛋、Jett！我被戴金冠的大史莱姆卷去盛夏码头啦！对了院子向日葵别忘浇水，灶台蘑菇汤我调的小火应该没糊吧……”',
  },
  shell_whistle: {
    name: '小井的贝壳口哨',
    shortLabel: '贝壳哨',
    location: '第2关 · 盛夏海滩码头',
    noteText:
      '“码头海风超舒服，就是大螃蟹老夹我裤脚！刚才海鸥还想抢我烤鱼，我顺手数了三十只螃蟹才想起来留字条：它们往蘑菇林走了！”',
  },
  star_lantern: {
    name: '小井的星露提灯',
    shortLabel: '提灯',
    location: '第3关 · 萤火蘑菇林',
    noteText:
      '“蘑菇林的萤火虫好亮啊，我边被扛着走边数了四十二只！前面好像是晶石矿洞，记得踩大弹跳菇和上升气流找宝箱哦！”',
  },
  crystal_notes: {
    name: '小井的水晶笔记',
    shortLabel: '水晶笔记',
    location: '第4关 · 星露晶石矿洞',
    noteText:
      '“矿洞里的红蓝水晶闪瞎眼啦！里面有个超大岩石傀儡守着一把超帅的重锤，打败它肯定能掉好东西！我被带去熔岩火山了，好热啊！”',
  },
  fire_apron: {
    name: '小井的防火围裙',
    shortLabel: '防火围裙',
    location: '第5关 · 熔岩火山口',
    noteText:
      '“火山这里热得直接就能炖奶油蘑菇汤了！小心会伸缩的尖刺管道，对了它们最终老巢就在下一关黄昏古遗迹的封印石殿里！”',
  },
  lucky_bell: {
    name: '小井的幸运铃铛',
    shortLabel: '铃铛',
    location: '第6关 · 黄昏古遗迹',
    noteText:
      '“这是我最后一件信物！集齐 6 件去石碑按 [F] 就能开门！史莱姆王有三个进化形态，等救我出来我给你们详细复盘三小时！”',
  },
};

export const FARM_LETTER: DialogueLine = {
  speaker: 'letter',
  name: '给蛋蛋的一封信',
  text:
    '蛋蛋，今天轮到你当主角啦。往东走之前，记得低头看看，Jett 已经在门口等你了。\n' +
    '路上可以慢慢逛。累了就找个篝火坐一会儿，回来还有一锅蘑菇汤等着我们。',
};

export const HOME_LETTER: DialogueLine = {
  speaker: 'letter',
  name: '小井的便条',
  text: '我把蘑菇汤留在炉子上了。你们出门以后，屋子里真静。我本来想写句谢谢，写着写着就写了七页。\nJett 把另外六页叼走了。就这样吧，早点回来。',
};

export const LEVEL_INTRO_DIALOGUE: Record<number, DialogueLine[]> = {
  0: [
    {
      speaker: 'dandan',
      name: '小蛋蛋',
      text: 'Jett，汤开了三次，小井还没来喊我们吃饭。门口这串黏糊糊的脚印……',
    },
    {
      speaker: 'jett',
      name: '小狸花 Jett',
      text: '是史莱姆！草帽上的麦秆一路掉到了东边。系好围巾，咱们去接他回家。',
    },
  ],
  1: [
    {
      speaker: 'dandan',
      name: '小蛋蛋',
      text: '听，是小井的贝壳哨！他每次来码头，都吹这个叫渔船靠岸。',
    },
    {
      speaker: 'jett',
      name: '小狸花 Jett',
      text: '哨声从灯塔那边传来。找找木板上的机关，先把吊桥放下。',
    },
  ],
  2: [
    {
      speaker: 'dandan',
      name: '小蛋蛋',
      text: '一只、两只、三只……糟糕，跟小井待久了，我也开始数萤火虫了。',
    },
    {
      speaker: 'jett',
      name: '小狸花 Jett',
      text: '第四只在你头顶。抓紧我，咱们顺着风去树冠上找他的提灯。',
    },
  ],
  3: [
    {
      speaker: 'dandan',
      name: '小蛋蛋',
      text: '听见了吗？咚、咚、咚。小井一个人走不出这么重的脚步。',
    },
    {
      speaker: 'jett',
      name: '小狸花 Jett',
      text: '有个石头大家伙。看地上的裂晶，想办法让它一拳砸上去。',
    },
  ],
  4: [
    {
      speaker: 'dandan',
      name: '小蛋蛋',
      text: '我的靴底烫得要冒烟了。Jett，你的爪子还好吗？',
    },
    {
      speaker: 'jett',
      name: '小狸花 Jett',
      text: '我跳到你肩上就好啦。看准喷气口，热风会送咱们过去！',
    },
  ],
  5: [
    {
      speaker: 'dandan',
      name: '小蛋蛋',
      text: '石殿里有人在说话。隔着这么厚的墙，我都听见他在讲蘑菇汤的火候了。',
    },
    {
      speaker: 'jett',
      name: '小狸花 Jett',
      text: '是他。还差最后一枚幸运铃铛，带上六件信物，去石碑前解开封印吧。',
    },
  ],
};

export const CLUE_DIALOGUE: Record<ClueId, DialogueLine[]> = {
  straw_hat: [
    {
      speaker: 'dandan',
      name: '小蛋蛋',
      text: '找到了【小井的草帽】！帽檐里塞着一张密密麻麻的字条——',
    },
    {
      speaker: 'xiaojing',
      name: '小井的字条',
      text: '“蛋蛋！我被卷去盛夏海滩码头啦！对了向日葵记得浇水、灶台蘑菇汤看下火、Jett早上还没吃小鱼干……”',
    },
    {
      speaker: 'jett',
      name: '小狸花 Jett',
      text: '喵呜！线索 +1！走，咱们去盛夏海滩码头追击！',
    },
  ],
  shell_whistle: [
    {
      speaker: 'dandan',
      name: '小蛋蛋',
      text: '吹一吹【小井的贝壳口哨】！里面卷着一张被海风吹皱的纸条！',
    },
    {
      speaker: 'xiaojing',
      name: '小井的字条',
      text: '“码头螃蟹超凶但好好笑，我数了三十只！大史莱姆把我扛进萤火蘑菇林了，记得带好双武器切换着打！”',
    },
  ],
  star_lantern: [
    {
      speaker: 'dandan',
      name: '小蛋蛋',
      text: '拿到了【小井的星露提灯】！微光照亮了里面的留言！',
    },
    {
      speaker: 'xiaojing',
      name: '小井的字条',
      text: '“萤火虫我都数了四十二只！它们往晶石矿洞深处走了，矿洞里藏着岩石傀儡和超厉害的武器，小心点呀！”',
    },
  ],
  crystal_notes: [
    {
      speaker: 'dandan',
      name: '小蛋蛋',
      text: '捡到【小井的水晶笔记】！封面贴满闪亮矿石贴纸！',
    },
    {
      speaker: 'xiaojing',
      name: '小井的字条',
      text: '“记录：左边红水晶最亮！不好它们突然把我带去熔岩火山口了，那里的尖刺管一伸一缩超刺激的！”',
    },
  ],
  fire_apron: [
    {
      speaker: 'dandan',
      name: '小蛋蛋',
      text: '是【小井的防火围裙】！居然还带着淡淡的蘑菇汤香味！',
    },
    {
      speaker: 'xiaojing',
      name: '小井的字条',
      text: '“火山热得都能直接煮汤啦！最后一站就是黄昏古遗迹的封印石殿，集齐 6 件信物去石碑按 [F] 就能救我出来！”',
    },
  ],
  lucky_bell: [
    {
      speaker: 'dandan',
      name: '小蛋蛋',
      text: '叮铃铃——这是最后一件信物【小井的幸运铃铛】！',
    },
    {
      speaker: 'jett',
      name: '小狸花 Jett',
      text: '听，里面也响了一声。把六件信物放在石碑上试试！',
    },
  ],
};

export function getSealMissingDialogue(currentCount: number): DialogueLine[] {
  return [
    {
      speaker: 'pedestal',
      name: '古老封印石碑',
      text: `石碑微弱闪烁：“欲解开王座封印，必须集齐全部 6 件小井的线索信物（当前 ${currentCount}/6）。”`,
    },
    {
      speaker: 'jett',
      name: '小狸花 Jett',
      text: '打开手账看看，还差哪一件？从暂停菜单可以去别的地方，已经找到的信物我会保管好。',
    },
  ];
}

export const SEAL_UNLOCK_DIALOGUE: DialogueLine[] = [
  {
    speaker: 'pedestal',
    name: '古老封印石碑',
    text: '草帽、贝壳哨、提灯、水晶笔记、防火围裙与幸运铃铛齐齐悬浮，六道耀眼星光汇入石碑——王座大门轰然洞开！',
  },
  {
    speaker: 'xiaojing',
    name: '小井',
    text: '蛋蛋！Jett！你们终于集齐 6 件信物来啦！快小心，史莱姆王吸收了六地魔力有三重进化形态，第一形态爱砸地、第二形态长紫晶尖刺、第三形态还会飞——',
  },
  {
    speaker: 'boss',
    name: '巨型史莱姆王 · 一形态',
    text: '咕噜噜！太吵了！既然闯过了农场、码头、蘑菇林、矿洞与火山，就接下本王第一形态的怒火吧！',
  },
];

export const BOSS_PHASE2_DIALOGUE: DialogueLine[] = [
  {
    speaker: 'boss',
    name: '紫晶荆棘史莱姆王 · 二形态',
    text: '外壳碎裂之时，便是【第二形态 · 紫晶荆棘】觉醒之刻！尝尝紫晶孢子雨！',
  },
  {
    speaker: 'jett',
    name: '小狸花 Jett',
    text: '喵呜！切远程武器拉扯，或者用 Shift 冲刺 + 三段连击教它做史莱姆！',
  },
];

export const BOSS_PHASE3_DIALOGUE: DialogueLine[] = [
  {
    speaker: 'boss',
    name: '浮空星冠暗影领主 · 终极形态',
    text: '不可原谅！！见证【第三形态 · 浮空星冠暗影领主】的终极星尘裁决！',
  },
  {
    speaker: 'dandan',
    name: '小蛋蛋',
    text: '最后形态了！快吃场地刷新的蓝菇移速和金菇攻速，Jett 我们全力一击救小井！',
  },
];

export const VICTORY_REUNION_DIALOGUE: DialogueLine[] = [
  {
    speaker: 'xiaojing',
    name: '小井',
    text: '哎呀太好了泡泡碎啦！蛋蛋我跟你说刚才那个史莱姆王咕噜咕噜吵死了，我早上炖的蘑菇汤不知道糊没糊，而且 Jett 你毛怎么炸得像蒲公英，还有我沿路留的六张字条你们都有认真看吧……',
  },
  {
    speaker: 'dandan',
    name: '小蛋蛋',
    text: '你不要一直说，一直说。',
  },
  {
    speaker: 'xiaojing',
    name: '小井',
    text: '诶我还没说完呢！刚才在泡泡里我还数了它王冠上有五颗宝石，左边三颗右边两颗，还有码头大螃蟹其实长得很可爱，回去咱们顺便把向日葵浇浇水再熬三大锅奶油蘑菇汤，我跟你讲火候一定要——',
  },
  {
    speaker: 'dandan',
    name: '小蛋蛋',
    text: '下次不来救你了。',
  },
  {
    speaker: 'jett',
    name: '小狸花 Jett',
    text: '喵哈哈哈～（一边蹭小井一边贴贴蛋蛋）不管啦，能平安团聚回家喝蘑菇汤就是最棒的冒险！',
  },
];

export const HOMECOMING_DIALOGUE: DialogueLine[] = [
  {
    speaker: 'xiaojing',
    name: '小井',
    text: '汤好啦。先喝一口，等你喝完我再讲那只大螃蟹的事。',
  },
  {
    speaker: 'dandan',
    name: '小蛋蛋',
    text: '那我喝慢一点。今天我们就在家里待一会儿吧。',
  },
  {
    speaker: 'jett',
    name: '小狸花 Jett',
    text: '喵。（已经在锅旁边把两只爪子揣好了。）',
  },
];
