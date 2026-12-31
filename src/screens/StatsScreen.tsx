import { useMemo, useState } from 'react';
import { Flame } from 'lucide-react';
import {
  MovesComparisonChart,
  SolveTimesChart,
  StarsPerWorldChart,
} from '../components/StatsCharts';
import { TopBar } from '../components/TopBar';
import {
  formatDateKey,
  formatDisplayDate,
  getDailyStreakInfo,
} from '../engine/dailyPuzzle';
import { formatTimer } from '../engine/scoring';
import {
  computeDetailedStats,
  filterCompletedStages,
  type StatsWorldFilter,
} from '../engine/stats';
import type { SavedProgress } from '../engine/types';
import { LEVELS } from '../levels/levels';
import type { WorldId, WorldTheme } from '../styles/theme';

interface StatsScreenProps {
  theme: WorldTheme;
  progress: SavedProgress;
  muted: boolean;
  reducedMotion: boolean;
  onToggleMute: () => void;
  onBack: () => void;
  onPlayWorld?: (worldId: WorldId) => void;
  onStartDaily?: () => void;
}

const WORLD_FILTERS: readonly { id: StatsWorldFilter; label: string }[] = [
  { id: 'all', label: 'All Worlds' },
  { id: 'diwali', label: 'Diwali' },
  { id: 'durga-puja', label: 'Durga Puja' },
  { id: 'christmas', label: 'Christmas' },
];

export function StatsScreen({
  theme,
  progress,
  muted,
  reducedMotion,
  onToggleMute,
  onBack,
  onPlayWorld,
  onStartDaily,
}: StatsScreenProps) {
  const [worldFilter, setWorldFilter] = useState<StatsWorldFilter>('all');
  const [selectedWorldBar, setSelectedWorldBar] = useState<WorldId>('diwali');

  const todayKey = useMemo(() => formatDateKey(), []);
  const todayLabel = useMemo(() => formatDisplayDate(todayKey), [todayKey]);
  const dailyStreak = useMemo(
    () => getDailyStreakInfo(progress, todayKey),
    [progress, todayKey],
  );

  const detailed = useMemo(
    () => computeDetailedStats(progress, LEVELS),
    [progress],
  );

  const filteredStages = useMemo(
    () => filterCompletedStages(detailed.stageMetrics, worldFilter),
    [detailed.stageMetrics, worldFilter],
  );

  const handleSelectWorldFilter = (next: StatsWorldFilter) => {
    setWorldFilter(next);
    if (next !== 'all') {
      setSelectedWorldBar(next);
    }
  };

  return (
    <div
      className="relative z-10 flex h-full w-full flex-col overflow-hidden"
      data-testid="stats-screen"
    >
      <TopBar
        title="Stats"
        subtitle={`${detailed.completedCount}/${detailed.totalLevels} stages · ${detailed.earnedStars}/${detailed.maxStars} stars`}
        theme={theme}
        muted={muted}
        onBack={onBack}
        onToggleMute={onToggleMute}
      />

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-4 overflow-y-auto px-4 pt-3 pb-8 sm:px-6">
        {/* 4 Summary KPI Tiles */}
        <section
          aria-label="Overall summary"
          className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3"
        >
          <div
            className="flex flex-col gap-0.5 rounded-2xl border p-3.5"
            style={{
              backgroundColor: theme.surfaceElevated,
              borderColor: theme.surfaceBorder,
            }}
          >
            <span className="text-xs font-medium" style={{ color: theme.textMuted }}>
              Stages Cleared
            </span>
            <p
              data-testid="stat-stages-cleared"
              className="font-display tabular-nums text-2xl font-semibold"
              style={{ color: theme.textPrimary }}
            >
              {detailed.completedCount}
              <span className="text-xs font-sans font-normal" style={{ color: theme.textMuted }}>
                /{detailed.totalLevels}
              </span>
            </p>
          </div>

          <div
            className="flex flex-col gap-0.5 rounded-2xl border p-3.5"
            style={{
              backgroundColor: theme.surfaceElevated,
              borderColor: theme.surfaceBorder,
            }}
          >
            <span className="text-xs font-medium" style={{ color: theme.textMuted }}>
              Stars Earned
            </span>
            <p
              data-testid="stat-stars-earned"
              className="font-display tabular-nums text-2xl font-semibold"
              style={{ color: theme.accent }}
            >
              {detailed.earnedStars}
              <span className="text-xs font-sans font-normal" style={{ color: theme.textMuted }}>
                /{detailed.maxStars}
              </span>
            </p>
          </div>

          <div
            className="flex flex-col gap-0.5 rounded-2xl border p-3.5"
            style={{
              backgroundColor: theme.surfaceElevated,
              borderColor: theme.surfaceBorder,
            }}
          >
            <span className="text-xs font-medium" style={{ color: theme.textMuted }}>
              Avg Solve Time
            </span>
            <p
              data-testid="stat-avg-time"
              className="font-display tabular-nums text-2xl font-semibold"
              style={{ color: theme.textPrimary }}
            >
              {detailed.avgSolveSeconds !== null
                ? formatTimer(detailed.avgSolveSeconds)
                : '—'}
            </p>
          </div>

          <div
            className="flex flex-col gap-0.5 rounded-2xl border p-3.5"
            style={{
              backgroundColor: theme.surfaceElevated,
              borderColor: theme.surfaceBorder,
            }}
          >
            <span className="text-xs font-medium" style={{ color: theme.textMuted }}>
              Total Moves
            </span>
            <p
              data-testid="stat-total-moves"
              className="font-display tabular-nums text-2xl font-semibold"
              style={{ color: theme.textPrimary }}
            >
              {detailed.totalMoves}
            </p>
          </div>
        </section>

        {/* Daily Challenge Streak Card */}
        <section
          aria-label="Daily puzzle streak"
          data-testid="stats-daily-streak-card"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-3.5 sm:px-4"
          style={{
            backgroundColor: theme.surfaceElevated,
            borderColor: dailyStreak.solvedToday ? theme.accent : theme.surfaceBorder,
          }}
        >
          <div className="flex items-center gap-3">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
              style={{
                backgroundColor: theme.surface,
                borderColor: dailyStreak.currentStreak > 0 ? theme.accent : theme.surfaceBorder,
                color: theme.accent,
              }}
            >
              <Flame className="h-5 w-5 fill-current" />
            </span>
            <div>
              <p className="text-xs font-medium" style={{ color: theme.textMuted }}>
                Daily Challenge · {todayLabel}
              </p>
              <div className="mt-0.5 flex flex-wrap items-baseline gap-x-3 gap-y-0.5 tabular-nums">
                <p
                  data-testid="stats-current-streak"
                  className="font-display text-lg font-semibold"
                  style={{ color: theme.textPrimary }}
                >
                  {dailyStreak.currentStreak}{' '}
                  <span className="font-sans text-xs font-medium" style={{ color: theme.textSecondary }}>
                    {dailyStreak.currentStreak === 1 ? 'day streak' : 'days streak'}
                  </span>
                </p>
                <span
                  data-testid="stats-best-streak"
                  className="text-xs"
                  style={{ color: theme.textMuted }}
                >
                  Best {dailyStreak.bestStreak}d · {dailyStreak.totalDailySolved} solved
                </span>
              </div>
            </div>
          </div>

          {onStartDaily ? (
            <button
              type="button"
              onClick={onStartDaily}
              className="h-10 rounded-xl border px-3.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-transform active:scale-95"
              style={{
                backgroundColor: dailyStreak.solvedToday ? theme.surface : theme.accent,
                borderColor: theme.accent,
                color: dailyStreak.solvedToday ? theme.accent : theme.accentContrast,
              }}
            >
              {dailyStreak.solvedToday ? 'Solved Today' : 'Play Today'}
            </button>
          ) : null}
        </section>

        {/* World Filter Segmented Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            role="tablist"
            aria-label="Filter stage charts by world"
            className="grid w-full grid-cols-4 gap-1 rounded-xl border p-1 sm:w-auto sm:inline-grid"
            style={{
              backgroundColor: theme.surface,
              borderColor: theme.surfaceBorder,
            }}
          >
            {WORLD_FILTERS.map((filter) => {
              const selected = worldFilter === filter.id;
              return (
                <button
                  key={filter.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => handleSelectWorldFilter(filter.id)}
                  className="h-9 rounded-lg px-2.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors"
                  style={{
                    backgroundColor: selected ? theme.accent : 'transparent',
                    color: selected ? theme.accentContrast : theme.textSecondary,
                  }}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>

          {worldFilter !== 'all' && onPlayWorld ? (
            <button
              type="button"
              onClick={() => onPlayWorld(worldFilter)}
              className="h-9 rounded-xl border px-3.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-transform active:scale-95"
              style={{
                backgroundColor: theme.surfaceElevated,
                borderColor: theme.accent,
                color: theme.accent,
              }}
            >
              Play {WORLD_FILTERS.find((f) => f.id === worldFilter)?.label}
            </button>
          ) : null}
        </div>

        {/* Stars per World Chart */}
        <StarsPerWorldChart
          worlds={detailed.worldStars}
          selectedWorldId={selectedWorldBar}
          onSelectWorld={(wId) => setSelectedWorldBar(wId)}
          theme={theme}
          reducedMotion={reducedMotion}
        />

        {/* Two-column desktop layout for Solve Times & Moves vs Par */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <SolveTimesChart
            stages={filteredStages}
            filterKey={worldFilter}
            theme={theme}
            reducedMotion={reducedMotion}
          />
          <MovesComparisonChart
            stages={filteredStages}
            filterKey={worldFilter}
            theme={theme}
            reducedMotion={reducedMotion}
          />
        </div>
      </main>
    </div>
  );
}
