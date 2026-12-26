import type { InputSnapshot } from '../../src/game/types';

// Each cell is eight normal 60 Hz updates. Right, jump, hold jump,
// dash, stand still, or drop through a ledge. No state or save manipulation.
export const trialTapes = [
  'jdrdrssjhdrjdrdrrrrdrjhrrdrjrdrdrssrjdrdrrr',
  'rjdrrdrjrrrjdrdrrrjrdrjdrrrdrjrrjdrdrrrjrdrdrsssjdrdrrrrjd',
  'jdrrdrjrjhdrrrdrrkdrrdrrrjhdrjhrdrdrrrjrdrrrdrrdrrjhrdrjdrrr',
  'drrrrdrjhrrdrdrrrjhdrdrrjrrdrrdrrrjhrdrdrrjrjdrdrrrrrdrdrrrjrdrdrrrrjd',
  'drjrrdrjhhrdrdrrrrjdrdrrrrjdrkrrrdrrrdrjhhrdrdrrrjhdrdrjrrrdrdrrrrjdrdrjhhrdrdrrrrjdr',
  'drjrrdrjrjrrdrdrrrjhdrdrjhhrdrdrrrrjdrdrrrjrjdrdrrrrjdrdrjhrrdrdrrrjhdrdrrrrrdrdrjrrrdrdrrrrjdr',
];

export const raceIdle: InputSnapshot = {
  left: false, right: false, jumpPressed: false, jumpHeld: false, downHeld: false, downPressed: false,
  attackPressed: false, dashPressed: false, eatPressed: false, interactPressed: false, switchWeaponPressed: false,
  selectSlot: null, selectLevelIndex: null, journalPressed: false, ultimatePressed: false, homesteadPressed: false,
  restartPressed: false, pausePressed: false, confirmPressed: false,
};

export function raceInput(cell: string, frame: number): InputSnapshot {
  return {
    ...raceIdle, right: cell !== 's', jumpHeld: cell === 'h' || cell === 'j',
    jumpPressed: frame === 0 && cell === 'j', dashPressed: frame === 0 && cell === 'd',
    downHeld: frame === 0 && cell === 'k', downPressed: frame === 0 && cell === 'k',
  };
}
