import type { GridCoord, LevelDefinition } from './types';

export type TutorialStep = 'rotate' | 'light' | 'undo' | 'hint' | 'complete';

export type TutorialEvent =
  | { type: 'mirror-rotated'; coord: GridCoord }
  | { type: 'target-lit' }
  | { type: 'undo-used' }
  | { type: 'hint-used' }
  | { type: 'replay' };

export const TUTORIAL_STEP_ORDER: readonly TutorialStep[] = [
  'rotate',
  'light',
  'undo',
  'hint',
];

export interface TutorialStepMeta {
  step: Exclude<TutorialStep, 'complete'>;
  number: number;
  total: number;
  label: string;
  target: 'mirror-a' | 'mirror-b' | 'undo' | 'hint';
  coord?: GridCoord;
}

export const TUTORIAL_MIRROR_A: GridCoord = { col: 2, row: 1 };
export const TUTORIAL_MIRROR_B: GridCoord = { col: 2, row: 3 };

export const TUTORIAL_STEPS: Record<
  Exclude<TutorialStep, 'complete'>,
  TutorialStepMeta
> = {
  rotate: {
    step: 'rotate',
    number: 1,
    total: 4,
    label: 'Tap the mirror to turn the beam',
    target: 'mirror-a',
    coord: TUTORIAL_MIRROR_A,
  },
  light: {
    step: 'light',
    number: 2,
    total: 4,
    label: 'Rotate the lower mirror to light the diya',
    target: 'mirror-b',
    coord: TUTORIAL_MIRROR_B,
  },
  undo: {
    step: 'undo',
    number: 3,
    total: 4,
    label: 'Tap Undo to step back one move',
    target: 'undo',
  },
  hint: {
    step: 'hint',
    number: 4,
    total: 4,
    label: 'Tap Hint to highlight the next mirror',
    target: 'hint',
  },
};

export const TUTORIAL_LEVEL: LevelDefinition = {
  id: 'tutorial-demo',
  worldId: 'diwali',
  number: 0,
  title: 'How to Play',
  subtitle: 'Follow the hand to guide the flame',
  cols: 5,
  rows: 4,
  parMoves: 2,
  solution: { '2,1': '\\', '2,3': '\\' },
  unlockedByDefault: true,
  tiles: [
    { col: 0, row: 1, kind: 'emitter', direction: 'right', locked: true },
    { col: 2, row: 1, kind: 'mirror', orientation: '/' },
    { col: 2, row: 3, kind: 'mirror', orientation: '/' },
    { col: 4, row: 3, kind: 'receiver', locked: true },
  ],
};

export function coordsMatch(a: GridCoord, b: GridCoord): boolean {
  return a.col === b.col && a.row === b.row;
}

export function advanceTutorial(
  current: TutorialStep,
  event: TutorialEvent,
): TutorialStep {
  if (event.type === 'replay') {
    return 'rotate';
  }
  if (current === 'rotate') {
    if (
      event.type === 'mirror-rotated' &&
      coordsMatch(event.coord, TUTORIAL_MIRROR_A)
    ) {
      return 'light';
    }
    return current;
  }
  if (current === 'light') {
    if (event.type === 'target-lit') {
      return 'undo';
    }
    return current;
  }
  if (current === 'undo') {
    if (event.type === 'undo-used') {
      return 'hint';
    }
    return current;
  }
  if (current === 'hint') {
    if (event.type === 'hint-used') {
      return 'complete';
    }
    return current;
  }
  return current;
}

export function isTutorialTileAllowed(
  step: TutorialStep,
  coord: GridCoord,
): boolean {
  if (step === 'rotate') return coordsMatch(coord, TUTORIAL_MIRROR_A);
  if (step === 'light') return coordsMatch(coord, TUTORIAL_MIRROR_B);
  return false;
}
