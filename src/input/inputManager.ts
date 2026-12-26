import { HD_HEIGHT, HD_WIDTH, InputSnapshot } from '../game/types';

export interface CanvasClick {
  x: number;
  y: number;
  pointerType: string;
}

export type VirtualAction =
  | 'skipDialogue'
  | 'left'
  | 'right'
  | 'down'
  | 'jump'
  | 'attack'
  | 'dash'
  | 'eat'
  | 'interact'
  | 'switchWeapon'
  | 'ultimate'
  | 'journal'
  | 'homestead'
  | 'pause'
  | 'confirm';

export class InputManager {
  private held = new Set<string>();
  private justPressed = new Set<string>();
  private virtualHeld = new Set<VirtualAction>();
  private virtualJustPressed = new Set<VirtualAction>();
  private mouseAttackQueued = false;
  private mouseHeld = false;
  private mouseDashQueued = false;
  private mouseConfirmQueued = false;
  private lastClick: CanvasClick | null = null;
  private muteToggleQueued = false;
  private canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    canvas.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointerup', this.releaseMouse);
    window.addEventListener('pointercancel', this.releaseMouse);
    canvas.addEventListener('contextmenu', this.onContextMenu);
  }

  public setVirtualHeld(action: VirtualAction, isDown: boolean): void {
    if (isDown) {
      if (!this.virtualHeld.has(action)) {
        this.virtualJustPressed.add(action);
      }
      this.virtualHeld.add(action);
    } else {
      this.virtualHeld.delete(action);
    }
  }

  public triggerVirtualTap(action: VirtualAction): void {
    this.virtualJustPressed.add(action);
  }

  public clearVirtualInputs(includePending = false): void {
    this.virtualHeld.clear();
    if (includePending) this.virtualJustPressed.clear();
  }

  public clearInputs(): void {
    this.held.clear();
    this.justPressed.clear();
    this.clearVirtualInputs(true);
    this.mouseAttackQueued = false;
    this.mouseHeld = false;
    this.mouseDashQueued = false;
    this.mouseConfirmQueued = false;
    this.lastClick = null;
    this.muteToggleQueued = false;
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    const code = e.code;
    if (e.target instanceof HTMLButtonElement &&
        (code === 'Enter' || code === 'NumpadEnter' || code === 'Space')) {
      this.held.delete(code);
      this.justPressed.delete(code);
      return;
    }
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'Tab'].includes(code)) {
      e.preventDefault();
    }
    if (e.repeat) return;
    if (!this.held.has(code)) {
      this.justPressed.add(code);
      if (code === 'KeyM') this.muteToggleQueued = true;
    }
    this.held.add(code);
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.held.delete(e.code);
  };

  private onContextMenu = (e: MouseEvent): void => {
    e.preventDefault();
  };

  private releaseMouse = (e: PointerEvent): void => {
    if (e.pointerType !== 'touch' && (e.buttons & 1) === 0) this.mouseHeld = false;
  };

  private onPointerDown = (e: PointerEvent): void => {
    const rect = this.canvas.getBoundingClientRect();
    const vx = ((e.clientX - rect.left) / rect.width) * HD_WIDTH;
    const vy = ((e.clientY - rect.top) / rect.height) * HD_HEIGHT;

    if (e.button === 0 || e.pointerType === 'touch') {
      this.lastClick = { x: vx, y: vy, pointerType: e.pointerType };
      this.mouseConfirmQueued = true;
      // On desktop mouse, clicking the canvas attacks; on touchscreen, the dedicated Attack button handles attacks!
      if (e.pointerType !== 'touch') {
        this.mouseAttackQueued = true;
        this.mouseHeld = true;
      }
    } else if (e.button === 2) {
      this.mouseDashQueued = true;
    }
  };

  public consumeMuteToggle(): boolean {
    const val = this.muteToggleQueued;
    this.muteToggleQueued = false;
    return val;
  }

  public consumeClick(): CanvasClick | null {
    const c = this.lastClick;
    this.lastClick = null;
    return c;
  }

  public poll(): InputSnapshot {
    const isHeld = (...codes: string[]) => codes.some((c) => this.held.has(c));
    const wasPressed = (...codes: string[]) => codes.some((c) => this.justPressed.has(c));
    const vHeld = (a: VirtualAction) => this.virtualHeld.has(a);
    const vPressed = (a: VirtualAction) => this.virtualJustPressed.has(a);

    let selectSlot: 0 | 1 | null = null;
    let selectLevelIndex: number | null = null;
    if (wasPressed('Digit1', 'Numpad1')) {
      selectSlot = 0;
      selectLevelIndex = 0;
    } else if (wasPressed('Digit2', 'Numpad2')) {
      selectSlot = 1;
      selectLevelIndex = 1;
    } else if (wasPressed('Digit3', 'Numpad3')) {
      selectLevelIndex = 2;
    } else if (wasPressed('Digit4', 'Numpad4')) {
      selectLevelIndex = 3;
    } else if (wasPressed('Digit5', 'Numpad5')) {
      selectLevelIndex = 4;
    } else if (wasPressed('Digit6', 'Numpad6')) {
      selectLevelIndex = 5;
    }

    const snapshot: InputSnapshot = {
      skipDialogue: vPressed('skipDialogue') || wasPressed('Escape'),
      left: isHeld('KeyA', 'ArrowLeft') || vHeld('left'),
      right: isHeld('KeyD', 'ArrowRight') || vHeld('right'),
      downHeld: isHeld('KeyS', 'ArrowDown') || vHeld('down'),
      downPressed: wasPressed('KeyS', 'ArrowDown') || vPressed('down'),
      jumpHeld: isHeld('Space', 'KeyW', 'ArrowUp', 'KeyK') || vHeld('jump'),
      jumpPressed: wasPressed('Space', 'KeyW', 'ArrowUp', 'KeyK') || vPressed('jump'),
      attackPressed:
        wasPressed('KeyJ', 'KeyZ', 'KeyX') || this.mouseAttackQueued || vPressed('attack'),
      attackHeld: isHeld('KeyJ', 'KeyZ', 'KeyX') || this.mouseHeld || vHeld('attack'),
      dashPressed:
        wasPressed('ShiftLeft', 'ShiftRight', 'KeyL') || this.mouseDashQueued || vPressed('dash'),
      eatPressed: wasPressed('KeyE', 'KeyH') || vPressed('eat'),
      interactPressed: wasPressed('KeyF') || vPressed('interact'),
      switchWeaponPressed: wasPressed('KeyQ') || vPressed('switchWeapon'),
      selectSlot,
      selectLevelIndex,
      journalPressed: wasPressed('Tab') || vPressed('journal'),
      ultimatePressed: wasPressed('KeyR') || vPressed('ultimate'),
      homesteadPressed: wasPressed('KeyB') || vPressed('homestead'),
      restartPressed: wasPressed('KeyR') || vPressed('ultimate'),
      pausePressed: wasPressed('KeyP', 'Escape') || vPressed('pause'),
      confirmPressed:
        wasPressed('Enter', 'NumpadEnter', 'Space') || this.mouseConfirmQueued || vPressed('confirm'),
    };

    this.justPressed.clear();
    this.virtualJustPressed.clear();
    this.mouseAttackQueued = false;
    this.mouseDashQueued = false;
    this.mouseConfirmQueued = false;
    return snapshot;
  }

  public dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointerup', this.releaseMouse);
    window.removeEventListener('pointercancel', this.releaseMouse);
    this.canvas.removeEventListener('contextmenu', this.onContextMenu);
  }
}
