import { ALL_LEVELS, getAdventureCheckpoint, getAdventureResumeIndex } from '../game/levels';
import { BOSS_RUSH_WAVES } from '../game/bossRush';
import { CLUE_META } from '../game/story';
import { chimeCount } from '../game/windChimes';
import { TRIALS } from '../game/trialCourses';
import { formatTime, readTrialRecord, trialMedal } from '../game/trialRecords';
import type { GameState } from '../game/types';
import { preloadScene } from '../art/panorama';
import { glyph, type Glyph } from './glyphs';
import type { Preferences } from './preferences';

type Page = 'title' | 'paused' | 'chapters' | 'arena' | 'settings' | 'guide' | 'trials' | 'trial_finish';
type Toggle = Exclude<keyof Preferences, 'music' | 'effects'>;
export interface MenuActions {
  start: (index: number) => void;
  home: () => void;
  resume: () => void;
  title: () => void;
  rush: () => void;
  practice: (index: number) => void;
  trial: (index: number) => void;
  fullscreen: () => void;
  mute: () => void;
  shake: () => boolean;
  toggleShake: () => void;
  touch: () => boolean | null;
  toggleTouch: () => void;
  tick: (confirm: boolean) => void;
  preferencesChanged: () => void;
}

function iconButton(id: string, name: Glyph, label: string) {
  return `<button type="button" data-action="${id}" class="icon-button" aria-label="${label}" title="${label}">${glyph(name)}</button>`;
}
function menuItem(id: string, name: Glyph, label: string, detail = '') {
  return `<button type="button" class="journey-option" data-action="${id}">
      ${glyph(name)}<span>${label}${detail ? `<small>${detail}</small>` : ''}</span>
      <i class="pointer" aria-hidden="true">${glyph('next')}</i></button>`;
}
function option(id: string, label: string, on: boolean) {
  return `<button data-action="${id}" type="button" class="toggle" aria-pressed="${on}"><span>${label}</span><i><b></b></i></button>`;
}
function volume(id: 'music' | 'effects', label: string, value: number) {
  return `<label class="volume"><span>${label}</span><input type="range" min="0" max="100" step="5" aria-label="${label}" data-volume="${id}" value="${value}"><output>${value}</output></label>`;
}

const GUIDE = [
  ['A / D', '左右移动', '方向键也可以移动。'],
  ['空格', '跳跃与接力', '长按跳得更高。在空中再按一次，Jett 会托你一程。'],
  ['J', '攻击', '也可用鼠标左键。木剑第三击会打出剑气。'],
  ['S + J', '空中下劈', '用剑或锤击中敌人和尖刺，借力弹起。'],
  ['Shift', '闪避与反击', '迎着攻击冲刺。出现金光时按攻击，让 Jett 反击。'],
  ['F', '互动与围巾格挡', '平时读信、拿武器或抱猫。首领战里，受击前按下可破星盾，再攻击让 Jett 反击。'],
  ['R', '合体奥义', '和 Jett 并肩作战，等羁绊蓄满再释放。'],
  ['Q', '切换武器', '探索高处与密室，找到第二把武器。'],
  ['S', '落下与钻管道', '在平台上按下可落到下一层。按住能穿过气流，在管口按下可进入密室。'],
  ['E', '吃红菇', '受伤后使用，也可以在篝火边休息。'],
  ['Tab', '线索手账', '查看小井留下的信物、武器和祝福。'],
  ['B', '回到农舍', '用金币强化武器、给 Jett 买小鱼干。'],
];

/** The title and pause menus use native buttons so touch, keyboard and
 * assistive technologies share a single set of hit targets. */
export class GameMenu {
  private page: Page = 'title';
  private lastMode?: GameState['mode'];
  private readonly content: HTMLElement;
  private selected = 0;
  private previousFocus = 'start';
  private readonly root: HTMLElement;
  private state: GameState;
  private actions: MenuActions;
  private prefs: Preferences;

  constructor(root: HTMLElement, state: GameState, prefs: Preferences, actions: MenuActions) {
    this.root = root;
    this.content = root.querySelector<HTMLElement>('#menu-page')!;
    this.state = state;
    this.actions = actions;
    this.prefs = prefs;
    const light = root.querySelector<HTMLElement>('.menu-light')!;
    for (let i = 1; i <= 36; i++) {
      const mote = document.createElement('i');
      mote.style.cssText = `left:${i * 73 % 101}%;top:${16 + i * 109 % 84}%;animation-delay:-${i * 0.79}s;animation-duration:${4 + i % 6}s`;
      light.append(mote);
    }
    root.addEventListener('click', this.onClick);
    // A newly opened result panel can appear underneath a stationary mouse.
    // Keep its default keyboard choice until the pointer actually moves.
    root.addEventListener('pointermove', this.onHover);
    root.addEventListener('focusin', (event) => this.highlight(event.target, false));
    root.addEventListener('input', this.onInput);
    document.addEventListener('fullscreenchange', () => this.syncToggles());
    window.addEventListener('keydown', this.onKey, true);
    this.sync();
  }

  get visible() { return !this.root.hidden; }

  sync() {
    const mode = this.state.mode;
    if (mode === this.lastMode) return;
    this.lastMode = mode;
    const isMenu = mode === 'title' || mode === 'paused' || mode === 'trial_finish';
    this.root.hidden = !isMenu;
    document.body.classList.toggle('on-title', mode === 'title');
    document.body.classList.toggle('on-menu', isMenu);
    if (isMenu) {
      this.selected = this.state.selectedTitleLevel;
      this.render(mode);
      if (mode === 'title') preloadScene(ALL_LEVELS[this.selected].biome);
    } else {
      this.content.replaceChildren();
    }
  }

  private tools() {
    return `<nav class="menu-tools" aria-label="快捷设置">
      ${iconButton('mute', this.prefs.muted ? 'muted' : 'sound', this.prefs.muted ? '开启声音 (M)' : '静音 (M)')}
      ${iconButton('settings', 'gear', '游戏设置')}
      ${document.fullscreenEnabled ? iconButton('full', document.fullscreenElement ? 'shrink' : 'full', document.fullscreenElement ? '退出全屏' : '全屏') : ''}
      </nav>`;
  }

  syncToggles() {
    if (!this.visible) return;
    const mute = this.root.querySelector<HTMLButtonElement>('[data-action=mute]');
    if (mute) {
      mute.innerHTML = glyph(this.prefs.muted ? 'muted' : 'sound');
      mute.title = this.prefs.muted ? '开启声音 (M)' : '静音 (M)';
      mute.setAttribute('aria-label', mute.title);
    }
    const full = this.root.querySelector<HTMLButtonElement>('[data-action=full]');
    if (full) {
      full.innerHTML = glyph(document.fullscreenElement ? 'shrink' : 'full');
      full.title = document.fullscreenElement ? '退出全屏' : '全屏';
      full.setAttribute('aria-label', full.title);
    }
    this.root.querySelector('[data-action="pref:muted"]')?.setAttribute('aria-pressed', String(!this.prefs.muted));
  }

  private mainPage() {
    const s = this.state;
    const cp = getAdventureCheckpoint(s.saveData);
    const level = ALL_LEVELS[this.selected];
    const resume = cp?.levelIndex ?? (s.player.clues.length
      ? getAdventureResumeIndex(s.player.clues, s.saveData.xiaoJingRescued) : null);
    const isResume = resume === level.index;
    const detail = isResume || this.selected !== 0 ? level.shortName + (cp?.levelIndex === level.index ? ' · 篝火' : '') : '';
    return `<div class="title-layout">
      <h1 class="logotype"><img src="./art/title.webp" alt="蛋蛋闯关记" draggable="false"></h1>
      <nav aria-label="主菜单" class="journey-list" data-navigation>
        ${menuItem('start', 'play', isResume ? '继续冒险' : '开始冒险', detail)}
        ${menuItem('chapters', 'map', '选择关卡')}
        ${menuItem('home', 'house', '星露农舍')}
        ${menuItem('arena', 'crown', '守护者挑战')}
        ${menuItem('trials', 'bell', '风铃竞速')}
      </nav>
      </div>
      ${this.tools()}
      <footer class="menu-foot">
        <button type="button" data-action="guide" class="guide-link">${glyph('book')}操作指南</button>
        <div class="key-hints"><kbd>↑</kbd><kbd>↓</kbd> 选择 <kbd>Enter</kbd> 确认</div>
        <span class="version">v${__GAME_VERSION__}</span>
      </footer>`;
  }

  private pausePage() {
    const run = this.state.trial;
    return `<section class="pause-panel">
      <p class="overline">${this.state.level.shortName}</p>
      <h2>游戏暂停</h2>
      <nav class="journey-list" data-navigation aria-label="暂停菜单">
        ${menuItem('resume', 'play', '继续游戏')}
        ${run ? menuItem(`trial:${run.course}`, 'retry', '重新起跑') : menuItem('guide', 'book', '操作指南')}
        ${menuItem('settings', 'gear', '游戏设置')}
        ${run ? menuItem('trials', 'flag', '更换赛道') : menuItem('chapters', 'map', '选择关卡')}
        ${this.state.isHomestead ? '' : menuItem('home', 'house', '回到农舍')}
        ${menuItem('title', 'back', '返回标题')}
      </nav>
    </section>`;
  }

  private trialsPage() {
    const cards = TRIALS.map((r, i) => {
      const record = readTrialRecord(i);
      const medal = record ? trialMedal(i, record.ticks) : '';
      return `<button class="chapter race-card" type="button" data-action="trial:${i}">
        <img src="./art/${r.biome}.webp" alt="" draggable="false">
        <span class="chapter-number">0${i + 1}　${r.difficulty}</span>
        <i class="chapter-bells">${glyph('bell')}${r.bells.length}</i>
        <strong>${r.title}</strong>
        <small>${record ? `${medal}　${formatTime(record.ticks)} 秒` : `金牌目标　${r.medals[0]} 秒`}</small>
      </button>`;
    }).join('');
    return `<div class="chapter-grid" data-navigation>${cards}</div>
      <p class="race-help">${glyph('paw')}依次碰响风铃，补满接力跳和冲刺。落水或掉进岩浆会加 2 秒，回到上一枚风铃。</p>`;
  }

  private trialResult() {
    const run = this.state.trial!;
    const r = TRIALS[run.course];
    const medal = trialMedal(run.course, run.ticks);
    const diff = run.previous ? run.ticks - run.previous.ticks : null;
    const desc = !run.saved && run.improved ? '浏览器未能保存纪录'
      : diff === null ? '第一次完赛' : diff === 0 ? '追平个人纪录'
      : diff < 0 ? `刷新纪录　快了 ${formatTime(-diff)} 秒` : `离最佳还差 ${formatTime(diff)} 秒`;
    const next = run.course + 1;
    return `<section aria-label="竞速成绩" class="race-result">
      <div class="race-ribbon" data-medal="${medal}">${glyph('bell')}</div>
      <p class="overline">${r.title}　·　${medal}</p>
      <h2>${formatTime(run.ticks)}<small> 秒</small></h2>
      <p class="record-note">${desc}</p>
      <p class="race-stats">风铃 ${run.splits.length} / ${r.bells.length}　·　${run.falls ? `失足 ${run.falls} 次　+${run.falls * 2} 秒` : '全程零失足'}</p>
      <div class="medal-row">${r.medals.map((t, i) => `<span class="${run.ticks <= t * 60 ? 'earned' : ''}">${['金','银','铜'][i]}牌 ${t} 秒</span>`).join('')}</div>
      <nav class="journey-list" aria-label="继续竞速" data-navigation>
        ${menuItem(`trial:${run.course}`, 'retry', '再跑一次')}
        ${next < TRIALS.length ? menuItem(`trial:${next}`, 'next', '下一条赛道', TRIALS[next].title) : menuItem('home', 'house', '回到农舍')}
        ${menuItem('trials', 'flag', '选择赛道')}
        ${menuItem('title', 'back', '返回标题')}
      </nav>
    </section>`;
  }

  private selectPage(arena: boolean) {
    const s = this.state;
    const cp = getAdventureCheckpoint(s.saveData);
    const best = s.saveData.stats.bossRushBestTime;
    const tiles = ALL_LEVELS.map((level, i) => {
      const clue = level.clues[0].clueId;
      const found = s.player.clues.includes(clue);
      const fromFire = cp?.levelIndex === i;
      const boss = BOSS_RUSH_WAVES[i];
      const detail = arena ? boss.subtitle
        : fromFire ? '从篝火继续' : found ? `已找到${CLUE_META[clue].shortLabel}` : level.subtitle;
      return `<button type="button" data-action="${arena ? 'practice' : 'level'}:${i}" class="chapter">
        <img src="./art/${level.biome}.webp" alt="" draggable="false">
        <span class="chapter-number">0${i + 1}</span>
        ${!arena ? `<i class="chapter-bells">${found ? glyph('check') : ''}${glyph('bell')}${chimeCount(s.saveData.chimes, level.biome)}/3</i>` : ''}
        <strong>${arena ? boss.title.split(' · ').pop() : level.shortName}</strong>
        <small>${detail}</small>
      </button>`;
    }).join('');
    return `<div data-navigation class="chapter-grid">${tiles}
      ${arena ? `<button class="arena-run" type="button" data-action="rush">${glyph('crown')}六王连战 <small>${best == null ? '一条命，六场战斗，每战后挑选祝福' : `最佳纪录 ${best.toFixed(1)} 秒${s.saveData.stats.bossRushNoHit ? ' · 无伤通关' : ''}`}</small>${glyph('next')}</button>` : ''}
    </div>`;
  }

  private settingsPage() {
    const p = this.prefs;
    return `<div class="settings-list" data-navigation>
      ${volume('music', '音乐音量', p.music)}
      ${volume('effects', '音效音量', p.effects)}
      ${option('pref:muted', '游戏声音', !p.muted)}
      ${option('pref:holdAttack', '长按连续攻击', p.holdAttack)}
      ${option('pref:quickText', '对白直接显示全文', p.quickText)}
      ${option('pref:compactMap', '精简小地图', p.compactMap)}
      ${option('pref:trialGhost', '跟随最佳竞速影子', p.trialGhost)}
      ${option('shake', '镜头震动', this.actions.shake())}
      ${option('pref:reducedMotion', '减少动效与闪光', p.reducedMotion)}
      ${this.actions.touch() !== null ? option('touch', '显示触屏按键', !!this.actions.touch()) : ''}
      </div>`;
  }

  private subPage(page: Exclude<Page, 'title' | 'paused' | 'trial_finish'>) {
    const [title, note] = {
      chapters: ['选择关卡', `小井的信物　${this.state.player.clues.length} / 6`],
      arena: ['守护者挑战', '任选对手练习，练习不影响冒险进度'],
      trials: ['风铃竞速', '个人纪录保存在本机，冒险进度独立保留'],
      settings: ['游戏设置', ''],
      guide: ['操作指南', ''],
    }[page];
    const body = page === 'guide' ? `<div class="guide-grid">${GUIDE.map(([key, name, info]) =>
      `<div><kbd>${key}</kbd><span><strong>${name}</strong><small>${info}</small></span></div>`).join('')}</div>`
      : page === 'settings' ? this.settingsPage() : page === 'trials' ? this.trialsPage() : this.selectPage(page === 'arena');
    return `<section class="sub-panel ${page}-panel" aria-label="${title}">
      <header>${iconButton('back', 'back', '返回')}<h2>${title}</h2><span>${note}</span></header>
      ${body}
    </section>`;
  }

  private render(page: Page, focusId?: string) {
    this.page = page;
    this.root.dataset.page = page;
    this.content.innerHTML = page === 'title' ? this.mainPage()
      : page === 'paused' ? this.pausePage() : page === 'trial_finish' ? this.trialResult() : this.subPage(page);
    const initial = focusId ?? (page === 'chapters' ? `level:${this.selected}`
      : page === 'trials' ? `trial:${this.state.trial?.course ?? 0}` : null);
    const button = (initial && this.content.querySelector<HTMLButtonElement>(`[data-action="${initial}"]`))
      || this.content.querySelector<HTMLElement>('[data-navigation] button, [data-navigation] input')
      || this.content.querySelector<HTMLElement>('button');
    this.highlight(button, false);
    this.content.scrollTop = 0;
  }

  private highlight(target: EventTarget | null, audio: boolean) {
    if (!(target instanceof Element)) return;
    const entry = target.closest<HTMLElement>('[data-navigation] button,[data-navigation] input');
    if (!entry || entry.classList.contains('chosen')) return;
    this.content.querySelector('.chosen')?.classList.remove('chosen');
    entry.classList.add('chosen');
    if (audio) this.actions.tick(false);
  }

  private onHover = (event: PointerEvent) => {
    if (event.pointerType === 'mouse') this.highlight(event.target, true);
  };

  private onInput = (event: Event) => {
    if (!(event.target instanceof HTMLInputElement)) return;
    const el = event.target;
    const key = el.dataset.volume;
    if (key !== 'music' && key !== 'effects') return;
    this.prefs[key] = el.valueAsNumber;
    el.nextElementSibling!.textContent = el.value;
    this.actions.preferencesChanged();
  };

  private onClick = (event: MouseEvent) => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest<HTMLButtonElement>('button[data-action]');
    if (button) this.act(button.dataset.action!, button);
  };

  private act(id: string, button?: HTMLElement) {
    const a = this.actions;
    if (id !== 'mute' && id !== 'pref:muted') a.tick(true);
    switch (id) {
      case 'full': a.fullscreen(); return;
      case 'mute': case 'pref:muted': a.mute(); this.syncToggles(); return;
      case 'touch': a.toggleTouch(); button?.setAttribute('aria-pressed', String(a.touch())); return;
      case 'shake': a.toggleShake(); button?.setAttribute('aria-pressed', String(a.shake())); return;
      case 'back': this.render(this.state.mode === 'paused' ? 'paused'
        : this.state.mode === 'trial_finish' ? 'trial_finish' : 'title', this.previousFocus); return;
      case 'title': a.title(); break;
      case 'start': a.start(this.selected); break;
      case 'home': a.home(); break;
      case 'resume': a.resume(); break;
      case 'rush': a.rush(); break;
      case 'settings': case 'guide': case 'arena': case 'chapters': case 'trials':
        this.previousFocus = id;
        this.render(id);
        return;
      default: {
        const [kind, value] = id.split(':');
        const index = Number(value);
        if (kind === 'level' && ALL_LEVELS[index]) a.start(index);
        if (kind === 'practice' && BOSS_RUSH_WAVES[index]) a.practice(index);
        if (kind === 'trial' && TRIALS[index]) a.trial(index);
        if (kind === 'pref' && ['reducedMotion', 'quickText', 'holdAttack', 'compactMap', 'trialGhost'].includes(value)) {
          const key = value as Toggle;
          this.prefs[key] = !this.prefs[key];
          a.preferencesChanged();
          button?.setAttribute('aria-pressed', String(this.prefs[key]));
        }
      }
    }
    this.sync();
  }

  navigate(code: string) {
    const isRoot = this.page === 'title' || this.page === 'paused';
    if (this.page === 'trial_finish' && code === 'Escape') return this.act('trials');
    if (this.state.trial && (this.page === 'trial_finish' || this.page === 'paused') && code === 'KeyR') {
      return this.act(`trial:${this.state.trial.course}`);
    }
    if (code === 'Escape' || code === 'KeyP') {
      if (!isRoot) this.act('back');
      else if (this.page === 'paused') this.act('resume');
      return;
    }
    if (code === 'KeyM') return this.act('mute');
    if (isRoot && code === 'KeyB') return this.act('home');
    const digit = /^(?:Digit|Numpad)([1-6])$/.exec(code);
    if (digit && (isRoot || this.page === 'chapters' || this.page === 'arena' || this.page === 'trials')) {
      const i = Number(digit[1]) - 1;
      if (this.page === 'title') {
        this.selected = i;
        this.render('chapters', `level:${i}`);
        this.previousFocus = 'chapters';
      } else if (this.page === 'trials' || (this.page === 'paused' && this.state.trial)) this.act(`trial:${i}`);
      else this.act(`${this.page === 'arena' ? 'practice' : 'level'}:${i}`);
      return;
    }
    const entries = Array.from(this.content.querySelectorAll<HTMLElement>('[data-navigation] button,[data-navigation] input'));
    const current = Math.max(0, entries.findIndex((el) => el.classList.contains('chosen')));
    if (['Enter', 'Space', 'NumpadEnter', 'KeyJ'].includes(code)) {
      const choice = entries[current];
      if (choice) choice.click();
      else this.act('back');
      return;
    }
    if (!entries.length) return;
    const vertical = ['ArrowDown', 'ArrowUp', 'KeyS', 'KeyW'].includes(code);
    const delta = ['ArrowDown', 'ArrowRight', 'KeyD', 'KeyS'].includes(code) ? 1 : -1;
    const entry = entries[current];
    if (!vertical && entry instanceof HTMLInputElement) {
      if (delta > 0) entry.stepUp(); else entry.stepDown();
      entry.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }
    const grid = this.content.querySelector<HTMLElement>('.chapter-grid');
    const stride = grid && vertical ? getComputedStyle(grid).gridTemplateColumns.split(' ').length : 1;
    let next = current + stride * delta;
    if (grid && this.page === 'arena' && vertical && delta > 0 && current < 6) next = Math.min(6, next);
    const choice = entries[(next + entries.length) % entries.length];
    this.highlight(choice, true);
    choice.focus({ preventScroll: true });
    choice.scrollIntoView({ block: 'nearest' });
  }

  private onKey = (event: KeyboardEvent) => {
    if (!this.visible || event.ctrlKey || event.altKey || event.metaKey) return;
    // Retain native tab order and keyboard activation for focused utility buttons.
    event.stopImmediatePropagation();
    if (event.code === 'Tab') return;
    if (event.target instanceof HTMLButtonElement && ['Space', 'Enter', 'NumpadEnter'].includes(event.code)
      && !event.target.closest('[data-navigation]')) return;
    if (!/^(?:Arrow(?:Left|Right|Up|Down)|Key[WASDJPBMR]|Digit[1-6]|Numpad[1-6]|NumpadEnter|Space|Escape|Enter)$/.test(event.code)) return;
    if (event.code === 'KeyR' && (!this.state.trial || (this.page !== 'trial_finish' && this.page !== 'paused'))) return;
    event.preventDefault();
    if (!event.repeat || event.code.startsWith('Arrow')) this.navigate(event.code);
  };
}
