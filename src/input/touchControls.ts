import { GameState } from '../game/types';
import { InputManager, VirtualAction } from './inputManager';

export class TouchControlsController {
  private overlay: HTMLElement | null;
  private utilityBar: HTMLElement | null;
  private ultBtn: HTMLElement | null;
  private dpadZone: HTMLElement | null;
  private leftBtn: HTMLElement | null;
  private rightBtn: HTMLElement | null;
  private pogoBtn: HTMLElement | null;
  private rotateHint: HTMLElement | null;
  private enabled = false;
  private userOverride: boolean | null = null;
  private dpadPointerId: number | null = null;

  constructor(
    private input: InputManager,
    private onUnlockAudio: () => void,
    private onToggleMute: () => void,
    private onToggleFullscreen: () => void
  ) {
    this.overlay = document.getElementById('touch-gamepad');
    this.utilityBar = document.getElementById('mobile-quickbar');
    this.ultBtn = document.getElementById('btn-touch-ult');
    this.dpadZone = document.getElementById('touch-dpad-zone');
    this.leftBtn = document.getElementById('btn-touch-left');
    this.rightBtn = document.getElementById('btn-touch-right');
    this.pogoBtn = document.getElementById('btn-touch-pogo');
    this.rotateHint = document.getElementById('rotate-hint');

    this.detectInitialMode();
    this.bindControls();
    window.addEventListener('resize', () => this.updateLayoutClasses());
    window.addEventListener('orientationchange', () => this.updateLayoutClasses());

    // Auto-enable touch controls the moment a real finger touches the screen!
    window.addEventListener(
      'touchstart',
      () => {
        this.onUnlockAudio();
        if (this.userOverride === null && !this.enabled) {
          this.setEnabled(true);
        }
      },
      { passive: true }
    );
  }

  private detectInitialMode(): void {
    const params = new URLSearchParams(window.location.search);
    if (params.get('mobile') === '1') {
      this.userOverride = true;
      this.setEnabled(true);
      return;
    }
    const isCoarse =
      window.matchMedia?.('(pointer: coarse)').matches ||
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0;
    const isNarrow = window.innerWidth <= 960;
    this.setEnabled(Boolean(isCoarse || isNarrow));
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public toggleManual(): boolean {
    this.userOverride = !this.enabled;
    this.setEnabled(this.userOverride);
    return this.enabled;
  }

  private setEnabled(val: boolean): void {
    this.enabled = val;
    document.body.classList.toggle('mobile-mode', val);
    this.updateLayoutClasses();
    if (!val) {
      this.input.clearVirtualInputs();
    }
  }

  private updateLayoutClasses(): void {
    const isPortrait = window.innerHeight > window.innerWidth;
    document.body.classList.toggle('mobile-portrait', this.enabled && isPortrait);
    if (this.rotateHint) {
      this.rotateHint.classList.toggle('visible', this.enabled && isPortrait && window.innerWidth < 760);
    }
  }

  private bindHoldButton(id: string, action: VirtualAction): void {
    const el = document.getElementById(id);
    if (!el) return;
    const activePointers = new Set<number>();

    const press = (e: PointerEvent) => {
      e.preventDefault();
      e.stopPropagation();
      this.onUnlockAudio();
      activePointers.add(e.pointerId);
      el.setPointerCapture?.(e.pointerId);
      el.classList.add('pressed');
      this.input.setVirtualHeld(action, true);
    };

    const release = (e: PointerEvent) => {
      if (!activePointers.has(e.pointerId)) return;
      activePointers.delete(e.pointerId);
      if (activePointers.size === 0) {
        el.classList.remove('pressed');
        this.input.setVirtualHeld(action, false);
      }
    };

    el.addEventListener('pointerdown', press);
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
    el.addEventListener('lostpointercapture', release);
  }

  private bindTapButton(id: string, handler: () => void): void {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.onUnlockAudio();
      el.classList.add('pressed');
      handler();
      window.setTimeout(() => el.classList.remove('pressed'), 130);
    });
  }

  private bindControls(): void {
    // 1. Ergonomic Slideable Left/Right D-Pad so thumb sliding switches direction effortlessly!
    if (this.dpadZone) {
      const updateDpadFromX = (clientX: number) => {
        const rect = this.dpadZone!.getBoundingClientRect();
        const midX = rect.left + rect.width * 0.5;
        const goLeft = clientX < midX;
        this.input.setVirtualHeld('left', goLeft);
        this.input.setVirtualHeld('right', !goLeft);
        this.leftBtn?.classList.toggle('pressed', goLeft);
        this.rightBtn?.classList.toggle('pressed', !goLeft);
      };

      this.dpadZone.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.onUnlockAudio();
        this.dpadPointerId = e.pointerId;
        this.dpadZone!.setPointerCapture?.(e.pointerId);
        updateDpadFromX(e.clientX);
      });

      this.dpadZone.addEventListener('pointermove', (e) => {
        if (this.dpadPointerId !== e.pointerId) return;
        e.preventDefault();
        updateDpadFromX(e.clientX);
      });

      const endDpad = (e: PointerEvent) => {
        if (this.dpadPointerId !== e.pointerId) return;
        this.dpadPointerId = null;
        this.input.setVirtualHeld('left', false);
        this.input.setVirtualHeld('right', false);
        this.leftBtn?.classList.remove('pressed');
        this.rightBtn?.classList.remove('pressed');
      };

      this.dpadZone.addEventListener('pointerup', endDpad);
      this.dpadZone.addEventListener('pointercancel', endDpad);
      this.dpadZone.addEventListener('lostpointercapture', endDpad);
    }

    // 2. Down / Pipe button
    this.bindHoldButton('btn-touch-down', 'down');

    // 3. One-Tap Air Down-Slash Pogo combo button (holds Down + fires Attack seamlessly on phones!)
    if (this.pogoBtn) {
      this.pogoBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.onUnlockAudio();
        this.pogoBtn!.classList.add('pressed');
        this.input.setVirtualHeld('down', true);
        this.input.triggerVirtualTap('attack');
        window.setTimeout(() => {
          this.input.setVirtualHeld('down', false);
          this.pogoBtn?.classList.remove('pressed');
        }, 120);
      });
    }

    // 4. Right Action Diamond!
    this.bindHoldButton('btn-touch-attack', 'attack');
    this.bindHoldButton('btn-touch-jump', 'jump');
    this.bindHoldButton('btn-touch-dash', 'dash');
    this.bindHoldButton('btn-touch-interact', 'interact');
    this.bindHoldButton('btn-touch-ult', 'ultimate');

    // 5. Compact Quick Utility Pills!
    this.bindTapButton('btn-mob-swap', () => this.input.triggerVirtualTap('switchWeapon'));
    this.bindTapButton('btn-mob-eat', () => this.input.triggerVirtualTap('eat'));
    this.bindTapButton('btn-mob-journal', () => this.input.triggerVirtualTap('journal'));
    this.bindTapButton('btn-mob-home', () => this.input.triggerVirtualTap('homestead'));
    this.bindTapButton('btn-mob-pause', () => this.input.triggerVirtualTap('pause'));
    this.bindTapButton('btn-mob-mute', () => this.onToggleMute());
    this.bindTapButton('btn-mob-fs', () => this.onToggleFullscreen());

    // Dismiss portrait rotate hint if tapped
    this.rotateHint?.addEventListener('pointerdown', () => {
      this.rotateHint?.classList.add('dismissed');
    });
  }

  public syncWithState(state: GameState): void {
    const showGamepad =
      this.enabled &&
      state.mode === 'playing' &&
      state.homesteadModal === null &&
      state.blessingChoices.length === 0 &&
      !state.journalOpen &&
      state.dialogueQueue.length === 0;

    const showQuickbar =
      this.enabled &&
      (state.mode === 'playing' || state.mode === 'paused') &&
      state.homesteadModal === null &&
      state.blessingChoices.length === 0;

    this.overlay?.classList.toggle('active', showGamepad);
    this.utilityBar?.classList.toggle('active', showQuickbar);

    if (!showGamepad) {
      this.input.clearVirtualInputs();
    }

    // Pulse golden aura on the Ultimate button when Bond Energy reaches 100%!
    if (this.ultBtn) {
      const ready = state.player.bondEnergy >= 100 && !state.isHomestead;
      this.ultBtn.classList.toggle('ult-ready', ready);
    }
  }
}
