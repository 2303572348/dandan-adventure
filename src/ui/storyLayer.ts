import { ALL_BLESSINGS } from '../game/blessings';
import { ALL_LEVELS } from '../game/levels';
import { MUSHROOM_INFO } from '../game/mushroomSystem';
import { ALL_WEAPONS, getWeaponDisplayName } from '../game/saveSystem';
import { CLUE_META, WEAPON_CATALOG } from '../game/story';
import { CHIME_ROUTES, chimeCount } from '../game/windChimes';
import type { DialogueLine, GameState } from '../game/types';
import type { InputManager } from '../input/inputManager';
import { getSpriteAtlas } from '../art/sprites';
import { glyph } from './glyphs';
import './story.css';

/** Dialogue and journal run in the live viewport, preserving the size of the
 * text on narrow phones and keeping the game's rendering scale independent. */
export class StoryLayer {
  private line?: DialogueLine;
  private count = -1;
  private journal = false;
  private tab = 0;
  private index = 0;
  private touch = false;

  constructor(private root: HTMLElement, private state: GameState, private input: InputManager, private tick: (confirm: boolean) => void) {
    root.addEventListener('pointerdown', e => {
      if (e.target instanceof Element && e.target.closest('.talk-panel, .skip-talk')) e.preventDefault();
    });
    root.addEventListener('click', e => {
      if (!(e.target instanceof Element)) return;
      const btn = e.target.closest<HTMLButtonElement>('[data-story]');
      if (btn) this.act(btn.dataset.story!);
    });
    window.addEventListener('keydown', e => {
      if (!this.journal || e.ctrlKey || e.metaKey || e.altKey) return;
      e.stopImmediatePropagation();
      if (e.code === 'Enter' && e.target instanceof HTMLButtonElement && this.root.contains(e.target)) return;
      e.preventDefault();
      if (!e.repeat || e.code.startsWith('Arrow')) this.navigate(e.code);
    }, true);
  }

  navigate(code: string) {
    if (!this.journal) return;
    if (['Escape', 'Tab', 'KeyB', 'KeyP'].includes(code)) this.act('close');
    else if (['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(code)) {
      this.act(`tab:${(this.tab + (code === 'ArrowLeft' || code === 'KeyA' ? 2 : 1)) % 3}`);
    } else if (['ArrowDown', 'ArrowUp', 'KeyW', 'KeyS'].includes(code)) {
      const step = code === 'ArrowUp' || code === 'KeyW' ? -1 : 1;
      if (this.tab === 0) this.act(`page:${(this.index + step + 6) % 6}`);
      else this.root.querySelector('.log-details')?.scrollBy({ top: step * 80 });
    }
  }

  private act(action: string) {
    this.tick(action === 'close' || action === 'skip');
    if (action === 'skip') this.input.triggerVirtualTap('skipDialogue');
    else if (action === 'next') this.input.triggerVirtualTap('confirm');
    else if (action === 'close') this.input.triggerVirtualTap('journal');
    else {
      const [type, n] = action.split(':');
      if (type === 'tab') this.tab = Number(n);
      else this.index = Number(n);
      this.renderJournal();
    }
  }

  sync(touch: boolean) {
    const line = this.state.mode === 'playing' ? this.state.dialogueQueue[0] : undefined;
    if (this.state.journalOpen) {
      if (!this.journal) {
        this.journal = true;
        this.index = this.state.isBossRush ? this.state.bossRushWave : this.state.isHomestead ? 0 : this.state.levelIndex;
        this.tab = this.state.isBossRush ? 1 : 0;
        this.renderJournal();
      }
      return;
    }
    if (this.journal || (this.line && !line)) {
      this.root.hidden = true;
      this.root.replaceChildren();
      this.journal = false;
      this.line = undefined;
    }
    if (!line) return;
    if (line !== this.line || touch !== this.touch) {
      this.line = line;
      this.touch = touch;
      this.count = -1;
      this.root.hidden = false;
      const letter = line.speaker === 'letter';
      const portrait = ['dandan', 'jett', 'xiaojing'].includes(line.speaker);
      this.root.className = letter ? 'letter-scene' : 'talk-scene';
      this.root.innerHTML = `<button type="button" class="skip-talk" data-story="skip">${touch ? '跳过' : 'Esc 跳过'}${glyph('skip')}</button>
        <button type="button" class="talk-panel ${portrait ? 'with-portrait' : ''}" data-story="next" aria-label="继续对白">
        ${portrait ? `<i class="cast ${line.speaker}" aria-hidden="true"></i>` : ''}
        <span class="talk-copy"><strong>${line.name}</strong><span class="words" aria-label="${line.text}"><span></span><i></i></span></span>
        <small>${touch ? '轻触继续' : '空格继续'} ${glyph('next')}</small></button>`;
    }
    const count = Math.floor(this.state.dialogueCharCount);
    if (this.count === count) return;
    this.count = count;
    const words = this.root.querySelector('.words')!;
    words.firstElementChild!.textContent = line.text.slice(0, count);
    words.lastElementChild!.textContent = line.text.slice(count);
    this.root.classList.toggle('spoken', count >= line.text.length);
  }

  private renderJournal() {
    const s = this.state;
    const atlas = getSpriteAtlas();
    const level = ALL_LEVELS[this.index];
    const route = CHIME_ROUTES[level.biome];
    const clue = level.clues[0].clueId;
    const meta = CLUE_META[clue];
    const found = s.player.clues.includes(clue);
    const bells = chimeCount(s.saveData.chimes, level.biome);
    const sections = ['旅途', '装备与补给', '祝福'];
    const destinations = ALL_LEVELS.map((l, i) => {
      const hasClue = s.player.clues.includes(l.clues[0].clueId);
      return `<button type="button" data-story="page:${i}" aria-pressed="${this.index === i}">
        <b>0${i + 1}</b><span>${l.shortName}</span>${hasClue ? glyph('check') : ''}</button>`;
    }).join('');
    const pages = `<div class="log-pages">${destinations}</div>
      <article class="log-details"><div class="log-photo" style="background-image: url('./art/${level.biome}.webp')">
        <h3>${level.shortName}</h3><span>${glyph('bell')}${bells} / 3</span></div>
        <div class="log-entry">
          <h4><canvas data-item="clue"></canvas>${meta.name}</h4>
          <p>${found ? meta.noteText : (this.index === 5 ? '在遗迹的高台上找到铃铛，带着六件信物去开启封印。' : '打败这里的守护者，找回小井留下的信物。')}</p>
          <h4>${glyph('bell')}${bells === 3 ? route.name : '小井的风铃手记'}</h4>
          <p>${bells === 3 ? route.memory : `在${level.shortName}的高处收集三枚风铃，听一段回家的故事。还差 ${3 - bells} 枚。`}</p>
        </div></article>`;
    const equipment = () => {
      const weapons = ALL_WEAPONS.map(w => {
        const owned = s.player.unlockedWeapons.includes(w);
        const name = getWeaponDisplayName(w, s.player.weaponLevels[w]);
        return `<div><canvas data-item="${w}"></canvas><span><b>${name}</b><small>${s.player.weapons.includes(w) ? '已携带' : owned ? '已解锁' : '未获得'}</small><p>${WEAPON_CATALOG[w].desc}</p></span></div>`;
      });
      for (const [k, item] of Object.entries(MUSHROOM_INFO)) {
        weapons.push(`<div><canvas data-item="${k}"></canvas><span><b>${item.name}</b><p>${item.effectDesc}</p></span></div>`);
      }
      weapons.push('<div><canvas data-item="totem"></canvas><span><b>黄金不死图腾</b><p>致命一击时消耗，原地恢复全部生命。</p></span></div>');
      return `<article class="log-details log-items">${weapons.join('')}</article>`;
    };
    const blessings = () => `<article class="log-details log-items">${ALL_BLESSINGS.map(b =>
      `<div class="${s.player.blessings.includes(b.id) ? 'blessed' : ''}"><span><b>${b.name}</b><small>${s.player.blessings.includes(b.id) ? '本次已获得' : b.tag}</small><p>${b.desc}</p></span></div>`).join('')}</article>`;
    this.root.hidden = false;
    this.root.className = 'log-scene';
    this.root.innerHTML = `<section class="log-book" aria-label="冒险手账">
      <header><h2>冒险手账</h2><span>信物 ${s.player.clues.length} / 6　风铃 ${s.saveData.chimes.length} / 18</span>
        <button type="button" class="icon-button" data-story="close" aria-label="关闭手账">${glyph('close')}</button></header>
      <nav>${sections.map((label, i) => `<button type="button" data-story="tab:${i}" aria-pressed="${i === this.tab}">${label}</button>`).join('')}</nav>
      <div class="log-body">${this.tab === 0 ? pages : this.tab === 1 ? equipment() : blessings()}</div>
    </section>`;
    this.root.querySelectorAll<HTMLCanvasElement>('canvas[data-item]').forEach(canvas => {
      const id = canvas.dataset.item!;
      const sprite = id === 'clue' ? atlas.clues[clue] : id === 'totem' ? atlas.totem :
        ALL_WEAPONS.includes(id as keyof typeof atlas.weapons) ? atlas.weapons[id as keyof typeof atlas.weapons] :
          atlas.mushrooms[id as keyof typeof atlas.mushrooms];
      canvas.width = sprite.width;
      canvas.height = sprite.height;
      canvas.getContext('2d')!.drawImage(sprite.normal, 0, 0);
    });
    this.root.querySelector<HTMLElement>('.log-pages [aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
}
