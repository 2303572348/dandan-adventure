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
  private guardButton: HTMLElement | null;
  private guardMode = false;
  private enabled = false;
  private destroyed = false;
  private userOverride: boolean | null = null;
  private dpadPointerId: number | null = null;
  private readonly cleanup: Array<() => void> = [];
  private readonly releaseControls: Array<() => void> = [];
  private readonly pressTimers = new Set<number>();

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
    this.guardButton = document.getElementById('btn-touch-interact');

    this.detectInitialMode();
    this.bindControls();
    const updateLayout = () => this.updateLayoutClasses();
    this.listen(window, 'resize', updateLayout);
    this.listen(window, 'orientationchange', updateLayout);

    // Auto-enable touch controls the moment a real finger touches the screen!
    this.listen(
      window,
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

  private listen<K extends keyof WindowEventMap>(
    target: EventTarget,
    type: K,
    handler: (event: WindowEventMap[K]) => void,
    options?: AddEventListenerOptions
  ): void {
    const listener = handler as EventListener;
    target.addEventListener(type, listener, options);
    this.cleanup.push(() => target.removeEventListener(type, listener, options));
  }

  public destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;

    this.resetInputs();
    for (const dispose of this.cleanup) dispose();
    this.cleanup.length = 0;

    this.enabled = false;
    this.updateLayoutClasses();
    this.overlay?.classList.remove('active');
    this.utilityBar?.classList.remove('active');
    this.utilityBar?.classList.remove('settings-visible');
    this.ultBtn?.classList.remove('ult-ready');
    this.rotateHint?.classList.remove('dismissed');
  }

  public resetInputs(): void {
    for (const timer of this.pressTimers) window.clearTimeout(timer);
    this.pressTimers.clear();
    for (const release of this.releaseControls) release();
    this.input.clearVirtualInputs(true);
  }

  private detectInitialMode(): void {
    const params = new URLSearchParams(window.location.search);
    if (params.get('mobile') === '1') {
      this.userOverride = true;
      this.setEnabled(true);
      return;
    }
    const isCoarse = window.matchMedia('(pointer: coarse)').matches;
    const smallTouchScreen = window.innerWidth <= 960 && typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
    this.setEnabled(Boolean(isCoarse || smallTouchScreen));
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public toggleManual(): boolean {
    if (this.destroyed) return false;
    this.userOverride = !this.enabled;
    this.setEnabled(this.userOverride);
    return this.enabled;
  }

  private setEnabled(val: boolean): void {
    this.enabled = val;
    this.updateLayoutClasses();
    if (!val) {
      this.input.clearVirtualInputs();
    }
  }

  private updateLayoutClasses(): void {
    const isPortrait = window.innerHeight > window.innerWidth;
    document.body.classList.toggle('mobile-mode', this.enabled);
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

    this.listen(el, 'pointerdown', press);
    this.listen(el, 'pointerup', release);
    this.listen(el, 'pointercancel', release);
    this.listen(el, 'lostpointercapture', release);
    this.releaseControls.push(() => {
      for (const pointerId of activePointers) {
        if (el.hasPointerCapture?.(pointerId)) el.releasePointerCapture(pointerId);
      }
      activePointers.clear();
      el.classList.remove('pressed');
    });
  }

  private flashPressed(el: HTMLElement, duration: number, onRelease?: () => void): void {
    el.classList.add('pressed');
    const timer = window.setTimeout(() => {
      this.pressTimers.delete(timer);
      el.classList.remove('pressed');
      onRelease?.();
    }, duration);
    this.pressTimers.add(timer);
  }

  private bindTapButton(id: string, handler: () => void): void {
    const el = document.getElementById(id);
    if (!el) return;
    this.listen(el, 'pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this.onUnlockAudio();
      this.flashPressed(el, 130);
      handler();
    });
    this.releaseControls.push(() => el.classList.remove('pressed'));
  }

  private bindControls(): void {
    // 1. Ergonomic Slideable Left/Right D-Pad so thumb sliding switches direction effortlessly!
    const dpad = this.dpadZone;
    if (dpad) {
      const updateDpadFromX = (clientX: number) => {
        const rect = dpad.getBoundingClientRect();
        const midX = rect.left + rect.width * 0.5;
        const goLeft = clientX < midX;
        this.input.setVirtualHeld('left', goLeft);
        this.input.setVirtualHeld('right', !goLeft);
        this.leftBtn?.classList.toggle('pressed', goLeft);
        this.rightBtn?.classList.toggle('pressed', !goLeft);
      };

      this.listen(dpad, 'pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.onUnlockAudio();
        const previousPointer = this.dpadPointerId;
        this.dpadPointerId = e.pointerId;
        if (previousPointer !== null && previousPointer !== e.pointerId && dpad.hasPointerCapture?.(previousPointer)) {
          dpad.releasePointerCapture(previousPointer);
        }
        dpad.setPointerCapture?.(e.pointerId);
        updateDpadFromX(e.clientX);
      });

      this.listen(dpad, 'pointermove', (e) => {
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

      this.listen(dpad, 'pointerup', endDpad);
      this.listen(dpad, 'pointercancel', endDpad);
      this.listen(dpad, 'lostpointercapture', endDpad);
      this.releaseControls.push(() => {
        if (this.dpadPointerId !== null && dpad.hasPointerCapture?.(this.dpadPointerId)) {
          dpad.releasePointerCapture(this.dpadPointerId);
        }
        this.dpadPointerId = null;
        this.leftBtn?.classList.remove('pressed');
        this.rightBtn?.classList.remove('pressed');
      });
    }

    // 2. Down / Pipe button
    this.bindHoldButton('btn-touch-down', 'down');

    // 3. One-Tap Air Down-Slash Pogo combo button (holds Down + fires Attack seamlessly on phones!)
    const pogo = this.pogoBtn;
    if (pogo) {
      this.listen(pogo, 'pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.onUnlockAudio();
        this.flashPressed(pogo, 120, () => this.input.setVirtualHeld('down', false));
        this.input.setVirtualHeld('down', true);
        this.input.triggerVirtualTap('attack');
      });
      this.releaseControls.push(() => pogo.classList.remove('pressed'));
    }

    // 4. Right Action Diamond!
    this.bindHoldButton('btn-touch-attack', 'attack');
    this.bindHoldButton('btn-touch-jump', 'jump');
    this.bindHoldButton('btn-touch-dash', 'dash');
    this.bindHoldButton('btn-touch-interact', 'interact');
    this.bindHoldButton('btn-touch-ult', 'ultimate');

    // 5. Compact Quick Utility Pills!
    this.bindTapButton('btn-mob-swap', () => this.input.triggerVirtualTap('switchWeapon'));
    this.bindTapButton('btn-mob-retry', () => this.input.triggerVirtualTap('ultimate'));
    this.bindTapButton('btn-mob-eat', () => this.input.triggerVirtualTap('eat'));
    this.bindTapButton('btn-mob-journal', () => this.input.triggerVirtualTap('journal'));
    this.bindTapButton('btn-mob-home', () => this.input.triggerVirtualTap('homestead'));
    this.bindTapButton('btn-mob-pause', () => this.input.triggerVirtualTap('pause'));
    this.bindTapButton('btn-mob-mute', () => this.onToggleMute());
    this.bindTapButton('btn-mob-fs', () => this.onToggleFullscreen());

    // Dismiss portrait rotate hint if tapped
    const rotateHint = this.rotateHint;
    if (rotateHint) {
      this.listen(rotateHint, 'pointerdown', () => rotateHint.classList.add('dismissed'));
    }
  }

  public syncWithState(state: GameState): void {
    if (this.destroyed) return;
    document.body.classList.toggle('on-trial', !!state.trial);
    if (this.guardButton && this.guardMode !== state.bossTriggered) {
      this.guardMode = state.bossTriggered;
      this.guardButton.innerHTML = this.guardMode ? '◇<span class="sub">格挡</span>' : '♥<span class="sub">互动</span>';
      this.guardButton.classList.toggle('scarf', this.guardMode);
    }
    this.guardButton?.classList.toggle('cooling', this.guardMode && state.player.guardCooldown > 0 && state.player.guardTimer <= 0);
    const showGamepad =
      this.enabled &&
      state.mode === 'playing' &&
      state.homesteadModal === null &&
      state.blessingChoices.length === 0 &&
      !state.journalOpen &&
      state.dialogueQueue.length === 0;

    const showQuickbar =
      this.enabled &&
      !state.journalOpen &&
      (state.mode === 'playing' || state.mode === 'paused') &&
      state.homesteadModal === null &&
      state.blessingChoices.length === 0 &&
      state.dialogueQueue.length === 0;

    this.overlay?.classList.toggle('active', showGamepad);
    if (this.rotateHint) this.rotateHint.hidden = !showGamepad;
    this.utilityBar?.classList.toggle('settings-visible', this.enabled && (state.mode === 'title' || state.mode === 'paused'));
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
