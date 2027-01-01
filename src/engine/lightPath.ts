/**
 * Pure optical simulation engine for Utsav.
 * Traces beams from every emitter through mirrors, arrow prisms, crystal splitters,
 * twin portals, stained-glass ornaments, and beat-gated pandal doors using a BFS ray queue
 * with `(col, row, dir, color)` cycle detection so loops terminate safely.
 */
import type {
  BeamSegment,
  Direction,
  GridCoord,
  LightColor,
  MirrorOrientation,
  TileConfig,
  TraceOptions,
  TraceResult,
} from './types';

/** Clockwise turn order used when tapping an Arrow Prism tile. */
export const ROTATE_DIRECTIONS: readonly Direction[] = [
  'up',
  'right',
  'down',
  'left',
];

const DIRECTION_DELTAS: Record<Direction, { dc: number; dr: number }> = {
  up: { dc: 0, dr: -1 },
  right: { dc: 1, dr: 0 },
  down: { dc: 0, dr: 1 },
  left: { dc: -1, dr: 0 },
};

export function tileKey(col: number, row: number): string {
  return `${col},${row}`;
}

export function reflectDirection(
  incoming: Direction,
  mirror: MirrorOrientation,
): Direction {
  if (mirror === '/') {
    switch (incoming) {
      case 'right':
        return 'up';
      case 'up':
        return 'right';
      case 'left':
        return 'down';
      case 'down':
        return 'left';
    }
  }
  switch (incoming) {
    case 'right':
      return 'down';
    case 'down':
      return 'right';
    case 'left':
      return 'up';
    case 'up':
      return 'left';
  }
}

export function toggleMirrorOrientation(
  current: MirrorOrientation,
): MirrorOrientation {
  return current === '/' ? '\\' : '/';
}

export function rotateDirection(current: Direction): Direction {
  const idx = ROTATE_DIRECTIONS.indexOf(current);
  return ROTATE_DIRECTIONS[(idx + 1) % ROTATE_DIRECTIONS.length];
}

export function countArrowRotations(from: Direction, to: Direction): number {
  const a = ROTATE_DIRECTIONS.indexOf(from);
  const b = ROTATE_DIRECTIONS.indexOf(to);
  if (a === -1 || b === -1) return 0;
  return (b - a + ROTATE_DIRECTIONS.length) % ROTATE_DIRECTIONS.length;
}

/**
 * Additive festive light mixing: red + green combine into yellow.
 */
export function combineLightColors(
  colors: ReadonlySet<LightColor>,
): LightColor {
  const hasRed = colors.has('red');
  const hasGreen = colors.has('green');
  const hasYellow = colors.has('yellow');
  if (hasYellow || (hasRed && hasGreen)) {
    return 'yellow';
  }
  if (hasRed) {
    return 'red';
  }
  if (hasGreen) {
    return 'green';
  }
  return 'white';
}

export function receiverMatchesColor(
  required: LightColor | undefined,
  colors: ReadonlySet<LightColor>,
): boolean {
  if (colors.size === 0) return false;
  if (!required || required === 'white') {
    return true;
  }
  const hasRed = colors.has('red');
  const hasGreen = colors.has('green');
  const hasYellow = colors.has('yellow');
  if (required === 'red') {
    return hasRed && !hasGreen && !hasYellow;
  }
  if (required === 'green') {
    return hasGreen && !hasRed && !hasYellow;
  }
  return hasYellow || (hasRed && hasGreen);
}

interface RayJob {
  col: number;
  row: number;
  dir: Direction;
  color: LightColor;
  stepsRemaining: number;
}

export function traceLightPath(
  cols: number,
  rows: number,
  tiles: readonly TileConfig[],
  maxSteps = 160,
  options: TraceOptions = {},
): TraceResult {
  const gateOpen = options.gateOpen ?? true;
  const tileMap = new Map<string, TileConfig>();
  const receiverKeys = new Set<string>();
  const receiverMap = new Map<string, TileConfig>();
  const emitters: TileConfig[] = [];
  const portalGroups = new Map<string, TileConfig[]>();

  for (const tile of tiles) {
    const key = tileKey(tile.col, tile.row);
    tileMap.set(key, tile);
    if (tile.kind === 'receiver') {
      receiverKeys.add(key);
      receiverMap.set(key, tile);
    } else if (tile.kind === 'emitter' && tile.direction) {
      emitters.push(tile);
    } else if (tile.kind === 'portal') {
      const pid = tile.portalId ?? 'a';
      const list = portalGroups.get(pid) ?? [];
      list.push(tile);
      portalGroups.set(pid, list);
    }
  }

  const segments: BeamSegment[] = [];
  const tileColors = new Map<string, Set<LightColor>>();
  const visited = new Set<string>();
  let loopDetected = false;
  let blockedByGate = false;

  const recordTileColor = (key: string, color: LightColor) => {
    let set = tileColors.get(key);
    if (!set) {
      set = new Set<LightColor>();
      tileColors.set(key, set);
    }
    set.add(color);
  };

  const findTwinPortal = (portal: TileConfig): TileConfig | null => {
    const pid = portal.portalId ?? 'a';
    const pair = portalGroups.get(pid);
    if (!pair || pair.length < 2) return null;
    for (const candidate of pair) {
      if (candidate.col !== portal.col || candidate.row !== portal.row) {
        return candidate;
      }
    }
    return null;
  };

  const queue: RayJob[] = emitters.map((emitter) => ({
    col: emitter.col,
    row: emitter.row,
    dir: emitter.direction ?? 'right',
    color: emitter.color ?? 'white',
    stepsRemaining: maxSteps,
  }));

  const maxQueueTotalSteps = Math.max(maxSteps * 6, 512);
  let totalStepsExecuted = 0;

  while (queue.length > 0 && totalStepsExecuted < maxQueueTotalSteps) {
    const ray = queue.shift()!;
    let { col, row, dir, color, stepsRemaining } = ray;

    while (stepsRemaining > 0 && totalStepsExecuted < maxQueueTotalSteps) {
      stepsRemaining -= 1;
      totalStepsExecuted += 1;

      const stateKey = `${col},${row},${dir},${color}`;
      if (visited.has(stateKey)) {
        loopDetected = true;
        break;
      }
      visited.add(stateKey);

      const { dc, dr } = DIRECTION_DELTAS[dir];
      const nextCol = col + dc;
      const nextRow = row + dr;

      // Beam leaves the board bounds cleanly
      if (nextCol < 0 || nextCol >= cols || nextRow < 0 || nextRow >= rows) {
        segments.push({
          from: { col, row },
          to: { col: col + dc * 0.5, row: row + dr * 0.5 },
          color,
          exitsBoard: true,
        });
        break;
      }

      const nextKey = tileKey(nextCol, nextRow);
      const nextTile = tileMap.get(nextKey);

      // Walls stop the beam flush at the wall's near edge
      if (nextTile?.kind === 'wall') {
        segments.push({
          from: { col, row },
          to: { col: col + dc * 0.56, row: row + dr * 0.56 },
          color,
          hitWall: true,
        });
        break;
      }

      // Dhak gates block the beam while closed and let it pass when open on the beat
      if (nextTile?.kind === 'gate' && !gateOpen) {
        blockedByGate = true;
        segments.push({
          from: { col, row },
          to: { col: col + dc * 0.58, row: row + dr * 0.58 },
          color,
          hitGate: true,
        });
        break;
      }

      segments.push({
        from: { col, row },
        to: { col: nextCol, row: nextRow },
        color,
      });

      col = nextCol;
      row = nextRow;
      recordTileColor(nextKey, color);

      if (!nextTile) {
        continue;
      }
      // Glass ornaments tint passing beams to their colour and let them proceed straight
      if (nextTile.kind === 'ornament') {
        if (nextTile.color) {
          color = nextTile.color;
        }
        continue;
      }
      // Targets are translucent lamps/baubles: record colour hit and let beam pass through
      if (nextTile.kind === 'receiver') {
        continue;
      }
      if (nextTile.kind === 'mirror' && nextTile.orientation) {
        dir = reflectDirection(dir, nextTile.orientation);
      } else if (nextTile.kind === 'arrow' && nextTile.direction) {
        dir = nextTile.direction;
      } else if (nextTile.kind === 'splitter' && nextTile.orientation) {
        // Crystal splitter transmits straight AND reflects a perpendicular branch
        const reflectedDir = reflectDirection(dir, nextTile.orientation);
        queue.push({
          col,
          row,
          dir: reflectedDir,
          color,
          stepsRemaining,
        });
      } else if (nextTile.kind === 'portal') {
        const twin = findTwinPortal(nextTile);
        if (twin) {
          col = twin.col;
          row = twin.row;
          recordTileColor(tileKey(twin.col, twin.row), color);
        }
      } else if (nextTile.kind === 'emitter') {
        break;
      }
    }
  }

  const litReceivers: string[] = [];
  const wrongColorReceivers: string[] = [];
  const receiverColors: Record<string, LightColor> = {};

  for (const key of receiverKeys) {
    const colors = tileColors.get(key);
    if (!colors || colors.size === 0) continue;
    const combined = combineLightColors(colors);
    receiverColors[key] = combined;
    const receiver = receiverMap.get(key);
    if (receiverMatchesColor(receiver?.color, colors)) {
      litReceivers.push(key);
    } else {
      wrongColorReceivers.push(key);
    }
  }

  const mixedCoords: GridCoord[] = [];
  for (const [key, colors] of tileColors.entries()) {
    if (colors.has('red') && colors.has('green')) {
      const [cStr, rStr] = key.split(',');
      mixedCoords.push({ col: Number(cStr), row: Number(rStr) });
    }
  }

  return {
    segments,
    litReceivers,
    wrongColorReceivers,
    receiverColors,
    mixedCoords,
    totalReceivers: receiverKeys.size,
    allReceiversLit:
      receiverKeys.size > 0 && litReceivers.length === receiverKeys.size,
    loopDetected,
    blockedByGate,
  };
}
