import type { LevelDefinition } from '../engine/types';
import type { WorldId } from '../styles/theme';

export const LEVELS: LevelDefinition[] = [
  // Diwali starter levels
  {
    id: 'diwali-1',
    worldId: 'diwali',
    number: 1,
    title: 'First Flame',
    subtitle: 'Tap the mirror to turn the light toward the diya',
    cols: 5,
    rows: 5,
    unlockedByDefault: true,
    tiles: [
      { col: 0, row: 2, kind: 'emitter', direction: 'right', locked: true },
      { col: 3, row: 2, kind: 'mirror', orientation: '\\' },
      { col: 3, row: 0, kind: 'receiver', locked: true },
    ],
  },
  {
    id: 'diwali-2',
    worldId: 'diwali',
    number: 2,
    title: 'Courtyard Turn',
    subtitle: 'Two mirrors frame the threshold',
    cols: 5,
    rows: 5,
    unlockedByDefault: false,
    tiles: [
      { col: 0, row: 4, kind: 'emitter', direction: 'right', locked: true },
      { col: 2, row: 4, kind: 'mirror', orientation: '\\' },
      { col: 2, row: 1, kind: 'mirror', orientation: '\\' },
      { col: 4, row: 1, kind: 'receiver', locked: true },
    ],
  },
  {
    id: 'diwali-3',
    worldId: 'diwali',
    number: 3,
    title: 'Rangoli Gate',
    subtitle: 'Coming in a future chapter',
    cols: 5,
    rows: 5,
    unlockedByDefault: false,
    tiles: [
      { col: 0, row: 0, kind: 'emitter', direction: 'down', locked: true },
      { col: 0, row: 3, kind: 'mirror', orientation: '/' },
      { col: 4, row: 3, kind: 'mirror', orientation: '\\' },
      { col: 4, row: 0, kind: 'receiver', locked: true },
    ],
  },
  {
    id: 'test-beam-1',
    worldId: 'diwali',
    number: 4,
    title: 'Beam Lab',
    subtitle: 'Test level · Flame, walls, mirrors & 2 targets',
    cols: 6,
    rows: 6,
    unlockedByDefault: true,
    tiles: [
      { col: 0, row: 1, kind: 'emitter', direction: 'right', locked: true },
      { col: 2, row: 0, kind: 'wall', locked: true },
      { col: 3, row: 1, kind: 'wall', locked: true },
      { col: 3, row: 2, kind: 'wall', locked: true },
      { col: 0, row: 4, kind: 'wall', locked: true },
      { col: 5, row: 3, kind: 'wall', locked: true },
      { col: 2, row: 1, kind: 'mirror', orientation: '/' },
      { col: 2, row: 4, kind: 'mirror', orientation: '/' },
      { col: 4, row: 4, kind: 'mirror', orientation: '\\' },
      { col: 2, row: 3, kind: 'receiver', locked: true },
      { col: 4, row: 1, kind: 'receiver', locked: true },
    ],
  },

  // Durga Puja starter levels
  {
    id: 'durga-puja-1',
    worldId: 'durga-puja',
    number: 1,
    title: 'Morning Conch',
    subtitle: 'Align the reflector to awaken the lamp',
    cols: 5,
    rows: 5,
    unlockedByDefault: true,
    tiles: [
      { col: 1, row: 0, kind: 'emitter', direction: 'down', locked: true },
      { col: 1, row: 3, kind: 'mirror', orientation: '/' },
      { col: 4, row: 3, kind: 'receiver', locked: true },
    ],
  },
  {
    id: 'durga-puja-2',
    worldId: 'durga-puja',
    number: 2,
    title: 'Alpona Arc',
    subtitle: 'Coming in a future chapter',
    cols: 5,
    rows: 5,
    unlockedByDefault: false,
    tiles: [
      { col: 4, row: 1, kind: 'emitter', direction: 'left', locked: true },
      { col: 1, row: 1, kind: 'mirror', orientation: '\\' },
      { col: 1, row: 4, kind: 'mirror', orientation: '/' },
      { col: 4, row: 4, kind: 'receiver', locked: true },
    ],
  },
  {
    id: 'durga-puja-3',
    worldId: 'durga-puja',
    number: 3,
    title: 'Pandal Lanterns',
    subtitle: 'Coming in a future chapter',
    cols: 5,
    rows: 5,
    unlockedByDefault: false,
    tiles: [
      { col: 2, row: 4, kind: 'emitter', direction: 'up', locked: true },
      { col: 2, row: 1, kind: 'mirror', orientation: '\\' },
      { col: 0, row: 1, kind: 'receiver', locked: true },
    ],
  },

  // Christmas starter levels
  {
    id: 'christmas-1',
    worldId: 'christmas',
    number: 1,
    title: 'Silent Star',
    subtitle: 'Guide the starlight to the evergreen lantern',
    cols: 5,
    rows: 5,
    unlockedByDefault: true,
    tiles: [
      { col: 4, row: 2, kind: 'emitter', direction: 'left', locked: true },
      { col: 1, row: 2, kind: 'mirror', orientation: '\\' },
      { col: 1, row: 4, kind: 'receiver', locked: true },
    ],
  },
  {
    id: 'christmas-2',
    worldId: 'christmas',
    number: 2,
    title: 'Window Glow',
    subtitle: 'Coming in a future chapter',
    cols: 5,
    rows: 5,
    unlockedByDefault: false,
    tiles: [
      { col: 0, row: 1, kind: 'emitter', direction: 'right', locked: true },
      { col: 3, row: 1, kind: 'mirror', orientation: '/' },
      { col: 3, row: 4, kind: 'mirror', orientation: '/' },
      { col: 0, row: 4, kind: 'receiver', locked: true },
    ],
  },
  {
    id: 'christmas-3',
    worldId: 'christmas',
    number: 3,
    title: 'Pine Hearth',
    subtitle: 'Coming in a future chapter',
    cols: 5,
    rows: 5,
    unlockedByDefault: false,
    tiles: [
      { col: 3, row: 0, kind: 'emitter', direction: 'down', locked: true },
      { col: 3, row: 2, kind: 'mirror', orientation: '\\' },
      { col: 1, row: 2, kind: 'mirror', orientation: '/' },
      { col: 1, row: 4, kind: 'receiver', locked: true },
    ],
  },
];

export function getLevelsForWorld(worldId: WorldId): LevelDefinition[] {
  return LEVELS.filter((level) => level.worldId === worldId).sort(
    (a, b) => a.number - b.number,
  );
}

export function getLevelById(levelId: string): LevelDefinition | undefined {
  return LEVELS.find((level) => level.id === levelId);
}
