import { WORLD_ORDER, getWorldTheme, type WorldId } from '../styles/theme';
import { getWorldInfo } from '../levels/worlds';
import { computePlayerStats } from './lobby';
import type { LevelDefinition, SavedProgress } from './types';

export type StatsWorldFilter = 'all' | WorldId;

export interface WorldStarChartDatum {
  worldId: WorldId;
  name: string;
  accent: string;
  earnedStars: number;
  maxStars: number;
  starPercent: number;
  completedCount: number;
  totalLevels: number;
  perfectCount: number;
  avgTimeSeconds: number | null;
  avgMoves: number | null;
}

export interface StageStatDatum {
  levelId: string;
  worldId: WorldId;
  worldName: string;
  accent: string;
  stageNumber: number;
  shortLabel: string;
  stageTitle: string;
  stars: number;
  parMoves: number;
  bestMoves: number | null;
  bestTimeSeconds: number | null;
  completed: boolean;
  optimalMoves: boolean;
}

export interface DetailedPlayerStats {
  completedCount: number;
  totalLevels: number;
  earnedStars: number;
  maxStars: number;
  perfectCount: number;
  completionPercent: number;
  totalMoves: number;
  totalTimeSeconds: number;
  avgSolveSeconds: number | null;
  fastestSolve: StageStatDatum | null;
  optimalRatioPercent: number | null;
  worldStars: WorldStarChartDatum[];
  stageMetrics: StageStatDatum[];
}

const WORLD_PREFIX: Record<WorldId, string> = {
  diwali: 'D',
  'durga-puja': 'DP',
  christmas: 'C',
};

function resolveBestTimeSeconds(
  progress: SavedProgress,
  levelId: string,
  postcardTimesByLevel: Map<string, number>,
): number | null {
  const direct = progress.bestTimeSecondsByLevel?.[levelId];
  if (typeof direct === 'number' && Number.isFinite(direct) && direct >= 0) {
    return direct;
  }
  const postcardTime = postcardTimesByLevel.get(levelId);
  if (
    typeof postcardTime === 'number' &&
    Number.isFinite(postcardTime) &&
    postcardTime >= 0
  ) {
    return postcardTime;
  }
  return null;
}

export function computeDetailedStats(
  progress: SavedProgress,
  allLevels: readonly LevelDefinition[],
): DetailedPlayerStats {
  const summary = computePlayerStats(progress, allLevels);
  const completedSet = new Set(progress.completedLevelIds);

  // Backward-compatible solve time lookup from saved postcards if bestTimeSecondsByLevel wasn't recorded yet
  const postcardTimesByLevel = new Map<string, number>();
  for (const card of progress.savedPostcards ?? []) {
    if (
      typeof card.elapsedSeconds === 'number' &&
      Number.isFinite(card.elapsedSeconds) &&
      card.elapsedSeconds >= 0
    ) {
      const existing = postcardTimesByLevel.get(card.levelId);
      if (existing === undefined || card.elapsedSeconds < existing) {
        postcardTimesByLevel.set(card.levelId, card.elapsedSeconds);
      }
    }
  }

  const stageMetrics: StageStatDatum[] = [];
  let totalMoves = 0;
  let movesStageCount = 0;
  let optimalMovesCount = 0;
  let totalTimeSeconds = 0;
  let timedStageCount = 0;
  let fastestSolve: StageStatDatum | null = null;

  for (const level of allLevels) {
    const theme = getWorldTheme(level.worldId);
    const worldName = getWorldInfo(level.worldId).name;
    const stars = Math.max(0, Math.min(3, progress.bestStarsByLevel[level.id] ?? 0));
    const rawMoves = progress.bestMovesByLevel[level.id];
    const bestMoves =
      typeof rawMoves === 'number' && Number.isFinite(rawMoves) && rawMoves > 0
        ? rawMoves
        : null;
    const bestTimeSeconds = resolveBestTimeSeconds(
      progress,
      level.id,
      postcardTimesByLevel,
    );
    const completed = completedSet.has(level.id);
    const optimalMoves = bestMoves !== null && bestMoves <= level.parMoves;

    const item: StageStatDatum = {
      levelId: level.id,
      worldId: level.worldId,
      worldName,
      accent: theme.accent,
      stageNumber: level.number,
      shortLabel: `${WORLD_PREFIX[level.worldId]}${level.number}`,
      stageTitle: level.title,
      stars,
      parMoves: level.parMoves,
      bestMoves,
      bestTimeSeconds,
      completed,
      optimalMoves,
    };

    stageMetrics.push(item);

    if (completed && bestMoves !== null) {
      totalMoves += bestMoves;
      movesStageCount += 1;
      if (optimalMoves) {
        optimalMovesCount += 1;
      }
    }
    if (completed && bestTimeSeconds !== null) {
      totalTimeSeconds += bestTimeSeconds;
      timedStageCount += 1;
      if (
        fastestSolve === null ||
        (fastestSolve.bestTimeSeconds !== null &&
          bestTimeSeconds < fastestSolve.bestTimeSeconds)
      ) {
        fastestSolve = item;
      }
    }
  }

  const worldStars: WorldStarChartDatum[] = WORLD_ORDER.map((worldId) => {
    const worldSummary = summary.worlds.find((w) => w.id === worldId);
    const worldItems = stageMetrics.filter((s) => s.worldId === worldId);
    const completedItems = worldItems.filter((s) => s.completed);
    const timed = completedItems.filter((s) => s.bestTimeSeconds !== null);
    const moved = completedItems.filter((s) => s.bestMoves !== null);
    const earned = worldSummary?.stars ?? 0;
    const maxStars = worldSummary?.maxStars ?? worldItems.length * 3;
    const perfectCount = worldItems.filter((s) => s.stars === 3).length;

    const avgTimeSeconds =
      timed.length > 0
        ? Math.round(
            timed.reduce((sum, s) => sum + (s.bestTimeSeconds ?? 0), 0) /
              timed.length,
          )
        : null;
    const avgMoves =
      moved.length > 0
        ? Number(
            (
              moved.reduce((sum, s) => sum + (s.bestMoves ?? 0), 0) /
              moved.length
            ).toFixed(1),
          )
        : null;

    return {
      worldId,
      name: getWorldInfo(worldId).name,
      accent: getWorldTheme(worldId).accent,
      earnedStars: earned,
      maxStars,
      starPercent: maxStars > 0 ? Math.round((earned / maxStars) * 100) : 0,
      completedCount: worldSummary?.completed ?? completedItems.length,
      totalLevels: worldSummary?.total ?? worldItems.length,
      perfectCount,
      avgTimeSeconds,
      avgMoves,
    };
  });

  return {
    completedCount: summary.completedCount,
    totalLevels: summary.totalLevels,
    earnedStars: summary.earnedStars,
    maxStars: summary.maxStars,
    perfectCount: summary.perfectCount,
    completionPercent: summary.completionPercent,
    totalMoves,
    totalTimeSeconds,
    avgSolveSeconds:
      timedStageCount > 0 ? Math.round(totalTimeSeconds / timedStageCount) : null,
    fastestSolve,
    optimalRatioPercent:
      movesStageCount > 0
        ? Math.round((optimalMovesCount / movesStageCount) * 100)
        : null,
    worldStars,
    stageMetrics,
  };
}

export function filterCompletedStages(
  stageMetrics: readonly StageStatDatum[],
  filter: StatsWorldFilter,
): StageStatDatum[] {
  return stageMetrics.filter(
    (s) => s.completed && (filter === 'all' || s.worldId === filter),
  );
}
