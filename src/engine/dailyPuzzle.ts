/**
 * Deterministic, date-seeded daily puzzle generator and streak tracker.
 * Each UTC date key (`YYYY-MM-DD`) produces the same verified-solvable board
 * rotating across Diwali, Durga Puja, and Christmas.
 */
import { WORLD_ORDER, type WorldId } from '../styles/theme';
import {
  rotateDirection,
  tileKey,
  toggleMirrorOrientation,
  traceLightPath,
} from './lightPath';
import { applySolutionToTiles } from './scoring';
import type {
  Direction,
  LevelDefinition,
  LightColor,
  MirrorOrientation,
  SavedProgress,
  TileConfig,
  TileSolutionValue,
} from './types';

export interface DailyPuzzleInfo {
  dateKey: string;
  displayDate: string;
  level: LevelDefinition;
}

export interface DailyStreakInfo {
  currentStreak: number;
  bestStreak: number;
  solvedToday: boolean;
  totalDailySolved: number;
}

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const DAILY_TITLES: Record<WorldId, readonly string[]> = {
  diwali: [
    'Golden Courtyard',
    'Saffron Terrace',
    'Lantern Reflection',
    'Amber Arcade',
    'Evening Diya Path',
    'Sparkler Alcove',
  ],
  'durga-puja': [
    'Pandal Threshold',
    'Dhak Echoes',
    'Alpona Courtyard',
    'Vermilion Sanctum',
    'Conch Pavilion',
    'Sandhi Corridor',
  ],
  christmas: [
    'Crystal Wreath',
    'Frost Lantern',
    'Evergreen Prism',
    'Ruby Garland',
    'Starlight Hearth',
    'Snowfall Spire',
  ],
};

const DAILY_SUBTITLES: Record<WorldId, string> = {
  diwali: 'Today’s unique rooftop reflection puzzle',
  'durga-puja': 'Time the beam through today’s pandal gate',
  christmas: 'Blend festive lantern beams for today’s ornaments',
};

const DAILY_SCENE_THEMES: Record<WorldId, string> = {
  diwali: 'Daily Challenge · Fireworks & Diyas',
  'durga-puja': 'Daily Challenge · Pandal Sanctum',
  christmas: 'Daily Challenge · Snowy Village',
};

const DIR_DELTAS: Record<Direction, { dc: number; dr: number }> = {
  up: { dc: 0, dr: -1 },
  right: { dc: 1, dr: 0 },
  down: { dc: 0, dr: 1 },
  left: { dc: -1, dr: 0 },
};

const PERPENDICULAR_DIRS: Record<Direction, readonly [Direction, Direction]> = {
  up: ['left', 'right'],
  down: ['left', 'right'],
  left: ['up', 'down'],
  right: ['up', 'down'],
};

const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidDateKey(value: unknown): value is string {
  if (typeof value !== 'string' || !DATE_KEY_RE.test(value)) {
    return false;
  }
  const [y, m, d] = value.split('-').map(Number);
  const parsed = new Date(Date.UTC(y, m - 1, d));
  return (
    parsed.getUTCFullYear() === y &&
    parsed.getUTCMonth() === m - 1 &&
    parsed.getUTCDate() === d
  );
}

export function formatDateKey(date: Date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDisplayDate(input: Date | string = new Date()): string {
  if (typeof input === 'string') {
    if (isValidDateKey(input)) {
      const [, m, d] = input.split('-').map(Number);
      return `${SHORT_MONTHS[m - 1]} ${d}`;
    }
    return input;
  }
  return `${SHORT_MONTHS[input.getUTCMonth()]} ${input.getUTCDate()}`;
}

export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const shifted = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return formatDateKey(shifted);
}

function fnv1a32(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function orientationForTurn(
  incoming: Direction,
  outgoing: Direction,
): MirrorOrientation | null {
  if (
    (incoming === 'right' && outgoing === 'up') ||
    (incoming === 'up' && outgoing === 'right') ||
    (incoming === 'left' && outgoing === 'down') ||
    (incoming === 'down' && outgoing === 'left')
  ) {
    return '/';
  }
  if (
    (incoming === 'right' && outgoing === 'down') ||
    (incoming === 'down' && outgoing === 'right') ||
    (incoming === 'left' && outgoing === 'up') ||
    (incoming === 'up' && outgoing === 'left')
  ) {
    return '\\';
  }
  return null;
}

function inBounds(col: number, row: number, cols: number, rows: number): boolean {
  return col >= 0 && col < cols && row >= 0 && row < rows;
}

function buildFallbackDailyLevel(
  dateKey: string,
  worldId: WorldId,
  title: string,
): LevelDefinition {
  const tiles: TileConfig[] = [
    { col: 0, row: 1, kind: 'emitter', direction: 'right', locked: true },
    { col: 5, row: 1, kind: 'mirror', orientation: '/' },
    { col: 5, row: 4, kind: 'mirror', orientation: '/' },
    { col: 2, row: 4, kind: 'arrow', direction: 'left' },
    { col: 2, row: 2, kind: 'mirror', orientation: '\\' },
    { col: 4, row: 2, kind: 'receiver', locked: true },
    { col: 3, row: 1, kind: worldId === 'durga-puja' ? 'gate' : 'wall', locked: true },
    { col: 1, row: 3, kind: 'wall', locked: true },
    { col: 4, row: 3, kind: 'wall', locked: true },
  ];

  // Ensure valid gate/wall placement for fallback:
  // Path: (0,1) right -> (3,1) gate -> (5,1) '\' -> down -> (5,4) '/' -> left -> (2,4) up -> (2,2) '/' -> right -> (4,2)
  const cleanTiles: TileConfig[] = [
    { col: 0, row: 1, kind: 'emitter', direction: 'right', locked: true },
    ...(worldId === 'durga-puja'
      ? [{ col: 3, row: 1, kind: 'gate' as const, locked: true }]
      : []),
    { col: 5, row: 1, kind: 'mirror', orientation: '/' },
    { col: 5, row: 4, kind: 'mirror', orientation: '\\' },
    { col: 2, row: 4, kind: 'arrow', direction: 'left' },
    { col: 2, row: 2, kind: 'mirror', orientation: '\\' },
    ...(worldId === 'christmas'
      ? [{ col: 3, row: 2, kind: 'ornament' as const, color: 'red' as const, locked: true }]
      : []),
    {
      col: 4,
      row: 2,
      kind: 'receiver',
      ...(worldId === 'christmas' ? { color: 'red' as const } : {}),
      locked: true,
    },
    { col: 1, row: 3, kind: 'wall', locked: true },
    { col: 3, row: 3, kind: 'wall', locked: true },
    { col: 6, row: 2, kind: 'wall', locked: true },
  ];

  void tiles;

  return {
    id: `daily-${dateKey}`,
    worldId,
    number: 0,
    title,
    subtitle: DAILY_SUBTITLES[worldId],
    sceneTheme: DAILY_SCENE_THEMES[worldId],
    isDaily: true,
    dailyDateKey: dateKey,
    cols: 7,
    rows: 6,
    parMoves: 4,
    solution: {
      '5,1': '\\',
      '5,4': '/',
      '2,4': 'up',
      '2,2': '/',
    },
    unlockedByDefault: true,
    tiles: cleanTiles,
  };
}

function tryBuildDailyCandidate(
  dateKey: string,
  worldId: WorldId,
  title: string,
  seed: number,
): LevelDefinition | null {
  const rand = mulberry32(seed);
  const sizes: readonly [number, number][] = [
    [7, 6],
    [7, 7],
    [8, 6],
    [8, 7],
  ];
  const [cols, rows] = sizes[Math.floor(rand() * sizes.length)];

  const startConfigs: readonly { col: number; row: number; dir: Direction }[] = [
    { col: 0, row: 1 + Math.floor(rand() * (rows - 2)), dir: 'right' },
    { col: cols - 1, row: 1 + Math.floor(rand() * (rows - 2)), dir: 'left' },
    { col: 1 + Math.floor(rand() * (cols - 2)), row: 0, dir: 'down' },
    { col: 1 + Math.floor(rand() * (cols - 2)), row: rows - 1, dir: 'up' },
  ];
  const start = startConfigs[Math.floor(rand() * startConfigs.length)];

  const occupied = new Set<string>();
  const pathCells = new Set<string>();
  const solvedTiles: TileConfig[] = [];
  const solution: Record<string, TileSolutionValue> = {};

  const markSegment = (
    c0: number,
    r0: number,
    dir: Direction,
    steps: number,
  ): boolean => {
    const { dc, dr } = DIR_DELTAS[dir];
    for (let s = 1; s <= steps; s += 1) {
      const c = c0 + dc * s;
      const r = r0 + dr * s;
      if (!inBounds(c, r, cols, rows)) return false;
      const key = tileKey(c, r);
      if (occupied.has(key) || pathCells.has(key)) return false;
    }
    for (let s = 1; s <= steps; s += 1) {
      pathCells.add(tileKey(c0 + dc * s, r0 + dr * s));
    }
    return true;
  };

  occupied.add(tileKey(start.col, start.row));
  pathCells.add(tileKey(start.col, start.row));
  solvedTiles.push({
    col: start.col,
    row: start.row,
    kind: 'emitter',
    direction: start.dir,
    locked: true,
  });

  let curCol = start.col;
  let curRow = start.row;
  let curDir = start.dir;

  const targetTurns = 4 + Math.floor(rand() * 2); // 4 or 5 reflectors
  const straightRunCells: Array<{ col: number; row: number; dir: Direction }> = [];

  for (let turnIdx = 0; turnIdx < targetTurns; turnIdx += 1) {
    const { dc, dr } = DIR_DELTAS[curDir];
    const possibleSteps: number[] = [];
    for (let s = 2; s <= Math.max(cols, rows) - 2; s += 1) {
      const nc = curCol + dc * s;
      const nr = curRow + dr * s;
      if (!inBounds(nc, nr, cols, rows)) break;
      const key = tileKey(nc, nr);
      if (occupied.has(key) || pathCells.has(key)) break;
      // Leave margin on final destination turns so we can exit perpendicularly
      possibleSteps.push(s);
    }

    if (possibleSteps.length === 0) {
      return null;
    }

    // Prefer medium/longer spans to spread reflectors cleanly across the grid
    const pickedIdx = Math.floor(rand() * possibleSteps.length);
    const steps = possibleSteps[pickedIdx];
    if (!markSegment(curCol, curRow, curDir, steps)) {
      return null;
    }

    for (let s = 1; s < steps; s += 1) {
      straightRunCells.push({
        col: curCol + dc * s,
        row: curRow + dr * s,
        dir: curDir,
      });
    }

    curCol += dc * steps;
    curRow += dr * steps;
    const turnKey = tileKey(curCol, curRow);
    occupied.add(turnKey);

    const perpOptions = [...PERPENDICULAR_DIRS[curDir]];
    if (rand() < 0.5) perpOptions.reverse();

    let nextDir: Direction | null = null;
    for (const candidateDir of perpOptions) {
      const d = DIR_DELTAS[candidateDir];
      if (
        inBounds(curCol + d.dc * 2, curRow + d.dr * 2, cols, rows) &&
        !occupied.has(tileKey(curCol + d.dc, curRow + d.dr)) &&
        !pathCells.has(tileKey(curCol + d.dc, curRow + d.dr)) &&
        !occupied.has(tileKey(curCol + d.dc * 2, curRow + d.dr * 2)) &&
        !pathCells.has(tileKey(curCol + d.dc * 2, curRow + d.dr * 2))
      ) {
        nextDir = candidateDir;
        break;
      }
    }
    if (!nextDir) {
      return null;
    }

    const mirrorOri = orientationForTurn(curDir, nextDir);
    if (!mirrorOri) return null;

    // Include one arrow prism on middle turns for optical variety
    const useArrow = turnIdx === 2 && rand() < 0.65;
    if (useArrow) {
      solvedTiles.push({
        col: curCol,
        row: curRow,
        kind: 'arrow',
        direction: nextDir,
      });
      solution[turnKey] = nextDir;
    } else {
      solvedTiles.push({
        col: curCol,
        row: curRow,
        kind: 'mirror',
        orientation: mirrorOri,
      });
      solution[turnKey] = mirrorOri;
    }

    curDir = nextDir;
  }

  // Final segment to primary receiver
  const finalDelta = DIR_DELTAS[curDir];
  let maxFinalSteps = 0;
  for (let s = 1; s <= Math.max(cols, rows); s += 1) {
    const nc = curCol + finalDelta.dc * s;
    const nr = curRow + finalDelta.dr * s;
    if (!inBounds(nc, nr, cols, rows)) break;
    const key = tileKey(nc, nr);
    if (occupied.has(key) || pathCells.has(key)) break;
    maxFinalSteps = s;
  }
  if (maxFinalSteps < 2) {
    return null;
  }

  const finalSteps = Math.max(2, Math.min(maxFinalSteps, 2 + Math.floor(rand() * (maxFinalSteps - 1))));
  if (!markSegment(curCol, curRow, curDir, finalSteps)) {
    return null;
  }

  const primaryRecvCol = curCol + finalDelta.dc * finalSteps;
  const primaryRecvRow = curRow + finalDelta.dr * finalSteps;
  occupied.add(tileKey(primaryRecvCol, primaryRecvRow));

  const christmasPrimaryColor: LightColor | undefined =
    worldId === 'christmas' ? (rand() < 0.5 ? 'red' : 'green') : undefined;

  // For Christmas, place a matching stained-glass ornament on the step right before the receiver
  if (worldId === 'christmas' && christmasPrimaryColor) {
    const ornCol = curCol + finalDelta.dc * (finalSteps - 1);
    const ornRow = curRow + finalDelta.dr * (finalSteps - 1);
    if (!occupied.has(tileKey(ornCol, ornRow))) {
      occupied.add(tileKey(ornCol, ornRow));
      solvedTiles.push({
        col: ornCol,
        row: ornRow,
        kind: 'ornament',
        color: christmasPrimaryColor,
        locked: true,
      });
    } else {
      return null;
    }
  }

  solvedTiles.push({
    col: primaryRecvCol,
    row: primaryRecvRow,
    kind: 'receiver',
    ...(christmasPrimaryColor ? { color: christmasPrimaryColor } : {}),
    locked: true,
  });

  // For Durga Puja, place 1 dhak gate on a clear straight cell
  if (worldId === 'durga-puja') {
    const gateCandidates = straightRunCells.filter(
      (cell) => !occupied.has(tileKey(cell.col, cell.row)),
    );
    if (gateCandidates.length === 0) return null;
    const gateCell = gateCandidates[Math.floor(rand() * gateCandidates.length)];
    occupied.add(tileKey(gateCell.col, gateCell.row));
    solvedTiles.push({
      col: gateCell.col,
      row: gateCell.row,
      kind: 'gate',
      locked: true,
    });
  }

  // Optionally upgrade one clear straight cell into a Crystal Splitter with a second receiver
  if (rand() < 0.65 && straightRunCells.length > 0) {
    for (const candidate of straightRunCells) {
      const ck = tileKey(candidate.col, candidate.row);
      if (occupied.has(ck)) continue;
      for (const ori of ['/', '\\'] as const) {
        // Compute reflected direction from candidate.dir + ori
        let branchDir: Direction;
        if (ori === '/') {
          branchDir =
            candidate.dir === 'right'
              ? 'up'
              : candidate.dir === 'up'
                ? 'right'
                : candidate.dir === 'left'
                  ? 'down'
                  : 'left';
        } else {
          branchDir =
            candidate.dir === 'right'
              ? 'down'
              : candidate.dir === 'down'
                ? 'right'
                : candidate.dir === 'left'
                  ? 'up'
                  : 'left';
        }
        const bd = DIR_DELTAS[branchDir];
        const bSteps = 2;
        const bc1 = candidate.col + bd.dc;
        const br1 = candidate.row + bd.dr;
        const bc2 = candidate.col + bd.dc * bSteps;
        const br2 = candidate.row + bd.dr * bSteps;
        if (
          inBounds(bc2, br2, cols, rows) &&
          !occupied.has(tileKey(bc1, br1)) &&
          !pathCells.has(tileKey(bc1, br1)) &&
          !occupied.has(tileKey(bc2, br2)) &&
          !pathCells.has(tileKey(bc2, br2))
        ) {
          occupied.add(ck);
          pathCells.add(tileKey(bc1, br1));
          pathCells.add(tileKey(bc2, br2));
          occupied.add(tileKey(bc2, br2));
          solvedTiles.push({
            col: candidate.col,
            row: candidate.row,
            kind: 'splitter',
            orientation: ori,
          });
          solution[ck] = ori;
          if (worldId === 'christmas') {
            const altColor: LightColor = christmasPrimaryColor === 'red' ? 'green' : 'red';
            occupied.add(tileKey(bc1, br1));
            solvedTiles.push({
              col: bc1,
              row: br1,
              kind: 'ornament',
              color: altColor,
              locked: true,
            });
            solvedTiles.push({
              col: bc2,
              row: br2,
              kind: 'receiver',
              color: altColor,
              locked: true,
            });
          } else {
            solvedTiles.push({
              col: bc2,
              row: br2,
              kind: 'receiver',
              locked: true,
            });
          }
          break;
        }
      }
      if (occupied.has(ck)) break;
    }
  }

  // Add stone walls on unvisited non-path cells
  const freeCells: Array<{ col: number; row: number }> = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const key = tileKey(c, r);
      if (!occupied.has(key) && !pathCells.has(key)) {
        freeCells.push({ col: c, row: r });
      }
    }
  }
  const wallCount = Math.min(freeCells.length, 4 + Math.floor(rand() * 3));
  for (let w = 0; w < wallCount; w += 1) {
    const idx = Math.floor(rand() * freeCells.length);
    const chosen = freeCells.splice(idx, 1)[0];
    if (chosen) {
      solvedTiles.push({
        col: chosen.col,
        row: chosen.row,
        kind: 'wall',
        locked: true,
      });
    }
  }

  // Scramble all movable tiles cleanly
  const scrambledTiles = solvedTiles.map((tile) => {
    if (tile.kind === 'mirror' || tile.kind === 'splitter') {
      return {
        ...tile,
        orientation: tile.orientation
          ? toggleMirrorOrientation(tile.orientation)
          : '/',
      };
    }
    if (tile.kind === 'arrow' && tile.direction) {
      const rotSteps = 1 + Math.floor(rand() * 3); // 1..3 clockwise shifts so != solved
      let d = tile.direction;
      for (let k = 0; k < rotSteps; k += 1) {
        d = rotateDirection(d);
      }
      return {
        ...tile,
        direction: d,
      };
    }
    return { ...tile };
  });

  // Verify invariants with the real optical engine
  const initialTrace = traceLightPath(cols, rows, scrambledTiles, 160, {
    gateOpen: true,
  });
  if (initialTrace.allReceiversLit || initialTrace.litReceivers.length > 0) {
    return null;
  }

  const candidateLevel: LevelDefinition = {
    id: `daily-${dateKey}`,
    worldId,
    number: 0,
    title,
    subtitle: DAILY_SUBTITLES[worldId],
    sceneTheme: DAILY_SCENE_THEMES[worldId],
    isDaily: true,
    dailyDateKey: dateKey,
    cols,
    rows,
    parMoves: 0,
    solution,
    unlockedByDefault: true,
    tiles: scrambledTiles,
  };

  const { tiles: appliedSolved, movesRequired } =
    applySolutionToTiles(candidateLevel);
  if (movesRequired < 4) {
    return null;
  }

  const solvedTrace = traceLightPath(cols, rows, appliedSolved, 160, {
    gateOpen: true,
  });
  if (
    !solvedTrace.allReceiversLit ||
    solvedTrace.loopDetected ||
    solvedTrace.wrongColorReceivers.length > 0
  ) {
    return null;
  }

  if (worldId === 'durga-puja') {
    const closedTrace = traceLightPath(cols, rows, appliedSolved, 160, {
      gateOpen: false,
    });
    if (closedTrace.allReceiversLit || !closedTrace.blockedByGate) {
      return null;
    }
  }

  return {
    ...candidateLevel,
    parMoves: movesRequired,
  };
}

/**
 * Generates a deterministic, date-seeded Daily Puzzle that is guaranteed
 * unsolved initially and solvable in exact parMoves with zero loops.
 */
export function generateDailyPuzzle(date: Date = new Date()): DailyPuzzleInfo {
  const dateKey = formatDateKey(date);
  const displayDate = formatDisplayDate(date);
  const baseSeed = fnv1a32(`utsav-daily-v2:${dateKey}`);
  const worldId = WORLD_ORDER[baseSeed % WORLD_ORDER.length];
  const titles = DAILY_TITLES[worldId];
  const title = titles[(baseSeed >>> 4) % titles.length];

  for (let attempt = 0; attempt < 48; attempt += 1) {
    const attemptSeed = (baseSeed + Math.imul(attempt + 1, 2654435761)) >>> 0;
    const candidate = tryBuildDailyCandidate(dateKey, worldId, title, attemptSeed);
    if (candidate) {
      return {
        dateKey,
        displayDate,
        level: candidate,
      };
    }
  }

  return {
    dateKey,
    displayDate,
    level: buildFallbackDailyLevel(dateKey, worldId, title),
  };
}

/**
 * Computes active and best daily solve streaks from saved YYYY-MM-DD completion dates.
 * Current streak stays alive if today OR yesterday is completed, and increments once today is solved.
 */
export function getDailyStreakInfo(
  progress: Pick<SavedProgress, 'dailyCompletedDates'>,
  todayDateKey: string = formatDateKey(new Date()),
): DailyStreakInfo {
  const validDates = Array.from(
    new Set((progress.dailyCompletedDates ?? []).filter(isValidDateKey)),
  ).sort();

  const dateSet = new Set(validDates);
  const solvedToday = dateSet.has(todayDateKey);
  const yesterdayKey = shiftDateKey(todayDateKey, -1);

  let currentStreak = 0;
  let cursor = solvedToday
    ? todayDateKey
    : dateSet.has(yesterdayKey)
      ? yesterdayKey
      : null;

  while (cursor && dateSet.has(cursor)) {
    currentStreak += 1;
    cursor = shiftDateKey(cursor, -1);
  }

  let bestStreak = 0;
  let run = 0;
  let prevDate: string | null = null;
  for (const d of validDates) {
    if (prevDate && shiftDateKey(prevDate, 1) === d) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > bestStreak) {
      bestStreak = run;
    }
    prevDate = d;
  }

  return {
    currentStreak,
    bestStreak: Math.max(bestStreak, currentStreak),
    solvedToday,
    totalDailySolved: validDates.length,
  };
}
