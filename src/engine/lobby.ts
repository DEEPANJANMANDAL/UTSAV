import {
  countCompletedInWorld,
  sumStarsForWorld,
} from './navigation';
import type { LevelDefinition, SavedProgress } from './types';
import { WORLD_ORDER, type WorldId } from '../styles/theme';

export interface DailyPuzzleInfo {
  dateKey: string;
  displayDate: string;
  level: LevelDefinition;
}

export interface WorldStatBreakdown {
  id: WorldId;
  completed: number;
  total: number;
  stars: number;
  maxStars: number;
}

export interface PlayerStats {
  completedCount: number;
  totalLevels: number;
  earnedStars: number;
  maxStars: number;
  perfectCount: number;
  completionPercent: number;
  worlds: WorldStatBreakdown[];
}

export interface VaultBadge {
  id: string;
  title: string;
  requirement: string;
  unlocked: boolean;
  progressLabel: string;
  accentWorld: WorldId;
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

export function formatDateKey(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDailyPuzzle(
  allLevels: readonly LevelDefinition[],
  date: Date = new Date(),
): DailyPuzzleInfo {
  const dateKey = formatDateKey(date);
  const displayDate = `${SHORT_MONTHS[date.getUTCMonth()]} ${date.getUTCDate()}`;

  // Deterministic hash from UTC YYYY-MM-DD
  let hash = 2166136261;
  for (let i = 0; i < dateKey.length; i += 1) {
    hash ^= dateKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const index = Math.abs(hash) % Math.max(1, allLevels.length);
  return {
    dateKey,
    displayDate,
    level: allLevels[index],
  };
}

export function computePlayerStats(
  progress: SavedProgress,
  allLevels: readonly LevelDefinition[],
): PlayerStats {
  const totalLevels = allLevels.length;
  const completedSet = new Set(progress.completedLevelIds);
  let completedCount = 0;
  let earnedStars = 0;
  let perfectCount = 0;

  for (const level of allLevels) {
    if (completedSet.has(level.id)) {
      completedCount += 1;
    }
    const s = Math.max(0, Math.min(3, progress.bestStarsByLevel[level.id] ?? 0));
    earnedStars += s;
    if (s === 3) {
      perfectCount += 1;
    }
  }

  const maxStars = totalLevels * 3;
  const completionPercent =
    totalLevels > 0 ? Math.round((completedCount / totalLevels) * 100) : 0;

  const worlds: WorldStatBreakdown[] = WORLD_ORDER.map((id) => {
    const worldLevels = allLevels.filter((l) => l.worldId === id);
    const stars = sumStarsForWorld(worldLevels, progress.bestStarsByLevel);
    return {
      id,
      completed: countCompletedInWorld(worldLevels, progress.completedLevelIds),
      total: worldLevels.length,
      stars: stars.earned,
      maxStars: stars.max,
    };
  });

  return {
    completedCount,
    totalLevels,
    earnedStars,
    maxStars,
    perfectCount,
    completionPercent,
    worlds,
  };
}

export function getVaultBadges(
  progress: SavedProgress,
  allLevels: readonly LevelDefinition[],
): VaultBadge[] {
  const stats = computePlayerStats(progress, allLevels);
  const byWorld = (id: WorldId) =>
    stats.worlds.find((w) => w.id === id) ?? {
      completed: 0,
      total: 8,
      stars: 0,
      maxStars: 24,
    };

  const diwali = byWorld('diwali');
  const durga = byWorld('durga-puja');
  const christmas = byWorld('christmas');

  return [
    {
      id: 'first-spark',
      title: 'First Spark',
      requirement: 'Clear any 1 stage',
      unlocked: stats.completedCount >= 1,
      progressLabel: `${Math.min(stats.completedCount, 1)}/1`,
      accentWorld: 'diwali',
    },
    {
      id: 'diya-keeper',
      title: 'Diya Keeper',
      requirement: 'Complete all Diwali stages',
      unlocked: diwali.total > 0 && diwali.completed >= diwali.total,
      progressLabel: `${diwali.completed}/${diwali.total}`,
      accentWorld: 'diwali',
    },
    {
      id: 'dhak-dancer',
      title: 'Pandal Flame',
      requirement: 'Complete all Durga Puja stages',
      unlocked: durga.total > 0 && durga.completed >= durga.total,
      progressLabel: `${durga.completed}/${durga.total}`,
      accentWorld: 'durga-puja',
    },
    {
      id: 'starlight-weaver',
      title: 'Tree Star',
      requirement: 'Complete all Christmas stages',
      unlocked: christmas.total > 0 && christmas.completed >= christmas.total,
      progressLabel: `${christmas.completed}/${christmas.total}`,
      accentWorld: 'christmas',
    },
    {
      id: 'perfect-five',
      title: 'True Alignment',
      requirement: 'Earn 3 stars on 5 stages',
      unlocked: stats.perfectCount >= 5,
      progressLabel: `${Math.min(stats.perfectCount, 5)}/5`,
      accentWorld: 'diwali',
    },
    {
      id: 'constellation',
      title: 'Path of Light',
      requirement: 'Gather 30 stars overall',
      unlocked: stats.earnedStars >= 30,
      progressLabel: `${Math.min(stats.earnedStars, 30)}/30`,
      accentWorld: 'christmas',
    },
  ];
}
