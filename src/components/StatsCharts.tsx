import { useEffect, useState } from 'react';
import { Check, Clock, Footprints, Star } from 'lucide-react';
import { formatTimer } from '../engine/scoring';
import type { StageStatDatum, WorldStarChartDatum } from '../engine/stats';
import type { WorldId, WorldTheme } from '../styles/theme';

function useChartReveal(resetKey: string, reducedMotion: boolean): boolean {
  const [revealed, setRevealed] = useState(reducedMotion);

  useEffect(() => {
    if (reducedMotion) {
      setRevealed(true);
      return;
    }
    setRevealed(false);
    let innerFrame = 0;
    const outerFrame = window.requestAnimationFrame(() => {
      innerFrame = window.requestAnimationFrame(() => {
        setRevealed(true);
      });
    });
    return () => {
      window.cancelAnimationFrame(outerFrame);
      if (innerFrame) {
        window.cancelAnimationFrame(innerFrame);
      }
    };
  }, [resetKey, reducedMotion]);

  return revealed;
}

interface StarsPerWorldChartProps {
  worlds: readonly WorldStarChartDatum[];
  selectedWorldId: WorldId | null;
  onSelectWorld: (worldId: WorldId) => void;
  theme: WorldTheme;
  reducedMotion: boolean;
}

export function StarsPerWorldChart({
  worlds,
  selectedWorldId,
  onSelectWorld,
  theme,
  reducedMotion,
}: StarsPerWorldChartProps) {
  const revealed = useChartReveal('stars-world', reducedMotion);
  const activeWorld =
    worlds.find((w) => w.worldId === selectedWorldId) ?? worlds[0];
  const maxStarsAxis = Math.max(24, ...worlds.map((w) => w.maxStars));
  const yTicks =
    maxStarsAxis % 3 === 0
      ? [0, 1 / 3, 2 / 3, 1]
      : [0, 0.25, 0.5, 0.75, 1];

  const chartWidth = 420;
  const chartHeight = 196;
  const plotTop = 24;
  const plotBottom = 152;
  const plotHeight = plotBottom - plotTop;
  const colWidth = 64;
  const centers = [88, 210, 332];

  return (
    <section
      aria-label="Stars per world chart"
      data-testid="chart-stars-per-world"
      className="flex flex-col gap-3 rounded-2xl border p-4 sm:p-5"
      style={{
        backgroundColor: theme.surfaceElevated,
        borderColor: theme.surfaceBorder,
      }}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3
            className="font-display text-base font-semibold tracking-wider sm:text-lg"
            style={{ color: theme.textPrimary }}
          >
            Stars per World
          </h3>
          <p className="text-xs" style={{ color: theme.textMuted }}>
            {activeWorld.name} · {activeWorld.earnedStars} of{' '}
            {activeWorld.maxStars} stars ({activeWorld.starPercent}%)
          </p>
        </div>
        <div
          className="tabular-nums flex items-center gap-2 text-xs font-medium"
          style={{ color: theme.textSecondary }}
        >
          <span>
            {activeWorld.completedCount}/{activeWorld.totalLevels} stages
          </span>
          <span aria-hidden="true" style={{ color: theme.textMuted }}>
            ·
          </span>
          <span style={{ color: activeWorld.accent }}>
            {activeWorld.perfectCount} three-star
          </span>
        </div>
      </div>

      <div className="w-full">
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          className="h-auto w-full overflow-visible"
          role="img"
          aria-label="Bar chart of stars earned in Diwali, Durga Puja, and Christmas"
        >
          {yTicks.map((tick) => {
            const y = plotBottom - tick * plotHeight;
            const starLabel = Math.round(tick * maxStarsAxis);
            return (
              <g key={tick}>
                <line
                  x1={38}
                  y1={y}
                  x2={chartWidth - 16}
                  y2={y}
                  stroke={
                    tick === 0
                      ? 'rgba(255,255,255,0.22)'
                      : 'rgba(255,255,255,0.08)'
                  }
                  strokeDasharray={tick === 0 ? undefined : '3 4'}
                />
                <text
                  x={30}
                  y={y + 3.5}
                  textAnchor="end"
                  fontSize="10"
                  fill={theme.textMuted}
                  className="tabular-nums"
                >
                  {starLabel}
                </text>
              </g>
            );
          })}

          {worlds.map((world, idx) => {
            const cx = centers[idx] ?? 88 + idx * 120;
            const x = cx - colWidth / 2;
            const ratio =
              world.maxStars > 0 ? world.earnedStars / world.maxStars : 0;
            const rawBarH = Math.round(ratio * plotHeight);
            const barH = world.earnedStars > 0 ? Math.max(8, rawBarH) : 0;
            const barY = plotBottom - barH;
            const isSelected = activeWorld.worldId === world.worldId;

            return (
              <g
                key={world.worldId}
                onMouseEnter={() => onSelectWorld(world.worldId)}
                onClick={() => onSelectWorld(world.worldId)}
                style={{ cursor: 'pointer' }}
              >
                {/* Max capacity track */}
                <rect
                  x={x}
                  y={plotTop}
                  width={colWidth}
                  height={plotHeight}
                  rx={10}
                  fill="rgba(255,255,255,0.04)"
                  stroke={
                    isSelected ? world.accent : 'rgba(255,255,255,0.1)'
                  }
                  strokeWidth={isSelected ? 1.5 : 1}
                />

                {/* Animated earned stars column */}
                <g
                  style={{
                    transformOrigin: `${cx}px ${plotBottom}px`,
                    transform: revealed ? 'scaleY(1)' : 'scaleY(0)',
                    transition: reducedMotion
                      ? 'none'
                      : `transform 580ms cubic-bezier(0.16, 1, 0.3, 1) ${idx * 90}ms`,
                  }}
                >
                  {barH > 0 ? (
                    <>
                      <rect
                        x={x + 2}
                        y={barY}
                        width={colWidth - 4}
                        height={barH}
                        rx={8}
                        fill={world.accent}
                        fillOpacity={isSelected ? 0.92 : 0.78}
                      />
                      <rect
                        x={x + 6}
                        y={barY + 3}
                        width={colWidth - 12}
                        height={Math.min(4, barH)}
                        rx={2}
                        fill="#FFFFFF"
                        fillOpacity={0.35}
                      />
                    </>
                  ) : null}
                </g>

                {/* Value readout above track / bar */}
                <text
                  x={cx}
                  y={Math.max(14, (barH > 0 ? barY : plotBottom) - 7)}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="700"
                  fill={world.earnedStars > 0 ? world.accent : theme.textMuted}
                  className="tabular-nums"
                  style={{
                    opacity: revealed ? 1 : 0,
                    transition: reducedMotion
                      ? 'none'
                      : `opacity 320ms ease ${220 + idx * 90}ms`,
                  }}
                >
                  {world.earnedStars}/{world.maxStars}
                </text>

                {/* World axis label */}
                <text
                  x={cx}
                  y={plotBottom + 19}
                  textAnchor="middle"
                  fontSize="11.5"
                  fontWeight={isSelected ? '700' : '600'}
                  fill={isSelected ? theme.textPrimary : theme.textSecondary}
                >
                  {world.name}
                </text>
                <text
                  x={cx}
                  y={plotBottom + 34}
                  textAnchor="middle"
                  fontSize="10"
                  fill={theme.textMuted}
                  className="tabular-nums"
                >
                  {world.starPercent}%
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Accessible interactive selector buttons below chart */}
      <div className="grid grid-cols-3 gap-2">
        {worlds.map((world) => {
          const isSelected = activeWorld.worldId === world.worldId;
          return (
            <button
              key={world.worldId}
              type="button"
              onClick={() => onSelectWorld(world.worldId)}
              aria-pressed={isSelected}
              className="flex flex-col items-start rounded-xl border px-2.5 py-2 text-left transition-colors"
              style={{
                backgroundColor: isSelected ? theme.surface : 'transparent',
                borderColor: isSelected ? world.accent : theme.surfaceBorder,
              }}
            >
              <span
                className="flex items-center gap-1 text-[11px] font-semibold"
                style={{ color: theme.textPrimary }}
              >
                <Star
                  className="h-3 w-3 shrink-0 fill-current"
                  style={{ color: world.accent }}
                />
                <span className="truncate">{world.name}</span>
              </span>
              <span
                className="tabular-nums mt-0.5 text-[11px]"
                style={{ color: theme.textMuted }}
              >
                {world.avgTimeSeconds !== null
                  ? `Avg ${formatTimer(world.avgTimeSeconds)}`
                  : 'No clears yet'}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

interface SolveTimesChartProps {
  stages: readonly StageStatDatum[];
  filterKey: string;
  theme: WorldTheme;
  reducedMotion: boolean;
}

export function SolveTimesChart({
  stages,
  filterKey,
  theme,
  reducedMotion,
}: SolveTimesChartProps) {
  const timedStages = stages.filter((s) => s.bestTimeSeconds !== null);
  const revealed = useChartReveal(`times-${filterKey}-${timedStages.length}`, reducedMotion);
  const [selectedLevelId, setSelectedLevelId] = useState<string | null>(null);

  useEffect(() => {
    setSelectedLevelId(
      timedStages.length > 0 ? timedStages[timedStages.length - 1].levelId : null,
    );
  }, [filterKey, timedStages.length]);

  const activeStage =
    timedStages.find((s) => s.levelId === selectedLevelId) ??
    timedStages[timedStages.length - 1] ??
    null;

  const chartWidth = 420;
  const chartHeight = 192;
  const padLeft = 42;
  const padRight = 18;
  const plotTop = 22;
  const plotBottom = 152;
  const plotWidth = chartWidth - padLeft - padRight;
  const plotHeight = plotBottom - plotTop;

  const maxTime = Math.max(
    10,
    ...timedStages.map((s) => s.bestTimeSeconds ?? 0),
  );
  const avgTime =
    timedStages.length > 0
      ? Math.round(
          timedStages.reduce((sum, s) => sum + (s.bestTimeSeconds ?? 0), 0) /
            timedStages.length,
        )
      : 0;

  const points = timedStages.map((stage, idx) => {
    const x =
      timedStages.length === 1
        ? padLeft + plotWidth / 2
        : padLeft + (idx / (timedStages.length - 1)) * plotWidth;
    const val = stage.bestTimeSeconds ?? 0;
    const ratio = maxTime > 0 ? val / maxTime : 0;
    const y = Math.min(plotBottom - 4, plotBottom - ratio * plotHeight);
    return { stage, x, y, val };
  });

  const polylinePath =
    points.length > 1
      ? points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')
      : '';
  const areaPath =
    points.length > 1
      ? `${polylinePath} L ${points[points.length - 1].x.toFixed(1)} ${plotBottom} L ${points[0].x.toFixed(1)} ${plotBottom} Z`
      : '';
  const avgY = plotBottom - (avgTime / maxTime) * plotHeight;
  const approxPathLen = 1200;

  return (
    <section
      aria-label="Solve times chart"
      data-testid="chart-solve-times"
      className="flex flex-col gap-3 rounded-2xl border p-4 sm:p-5"
      style={{
        backgroundColor: theme.surfaceElevated,
        borderColor: theme.surfaceBorder,
      }}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3
            className="font-display text-base font-semibold tracking-wider sm:text-lg"
            style={{ color: theme.textPrimary }}
          >
            Solve Times
          </h3>
          <p className="text-xs" style={{ color: theme.textMuted }}>
            {activeStage
              ? `${activeStage.stageTitle} · ${activeStage.worldName} · ${formatTimer(activeStage.bestTimeSeconds ?? 0)}`
              : 'Best recorded clear duration per stage'}
          </p>
        </div>
        {timedStages.length > 0 ? (
          <div
            className="tabular-nums flex items-center gap-1.5 text-xs font-medium"
            style={{ color: theme.accent }}
          >
            <Clock className="h-3.5 w-3.5" />
            <span>Avg {formatTimer(avgTime)}</span>
          </div>
        ) : null}
      </div>

      {timedStages.length === 0 ? (
        <div
          data-testid="chart-solve-times-empty"
          className="flex flex-col items-center justify-center gap-1.5 rounded-xl border py-8 px-4 text-center"
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.surfaceBorder,
          }}
        >
          <Clock className="h-5 w-5" style={{ color: theme.accent }} />
          <p
            className="text-xs font-semibold"
            style={{ color: theme.textPrimary }}
          >
            No solve times recorded yet
          </p>
          <p className="text-xs" style={{ color: theme.textMuted }}>
            Clear any stage in this world to chart your fastest solve times.
          </p>
        </div>
      ) : (
        <>
          <div className="w-full">
            <svg
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              className="h-auto w-full overflow-visible"
              role="img"
              aria-label="Chart of best solve times per cleared stage"
            >
              <defs>
                <linearGradient id="utsavTimeFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={theme.accent} stopOpacity="0.34" />
                  <stop offset="100%" stopColor={theme.accent} stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {[0, 0.5, 1].map((tick) => {
                const y = plotBottom - tick * plotHeight;
                const secs = Math.round(tick * maxTime);
                return (
                  <g key={tick}>
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={chartWidth - padRight}
                      y2={y}
                      stroke={
                        tick === 0
                          ? 'rgba(255,255,255,0.22)'
                          : 'rgba(255,255,255,0.08)'
                      }
                      strokeDasharray={tick === 0 ? undefined : '3 4'}
                    />
                    <text
                      x={padLeft - 6}
                      y={y + 3.5}
                      textAnchor="end"
                      fontSize="10"
                      fill={theme.textMuted}
                      className="tabular-nums"
                    >
                      {formatTimer(secs)}
                    </text>
                  </g>
                );
              })}

              {/* Average reference line */}
              <line
                x1={padLeft}
                y1={avgY}
                x2={chartWidth - padRight}
                y2={avgY}
                stroke={theme.accent}
                strokeOpacity={0.5}
                strokeDasharray="5 4"
              />
              <text
                x={chartWidth - padRight}
                y={Math.max(13, avgY - 5)}
                textAnchor="end"
                fontSize="9.5"
                fontWeight="600"
                fill={theme.accent}
                className="tabular-nums"
              >
                Avg {formatTimer(avgTime)}
              </text>

              {/* Area fill + animated spline path when >= 2 stages */}
              {points.length > 1 ? (
                <>
                  <path
                    d={areaPath}
                    fill="url(#utsavTimeFill)"
                    style={{
                      opacity: revealed ? 1 : 0,
                      transition: reducedMotion ? 'none' : 'opacity 550ms ease 180ms',
                    }}
                  />
                  <path
                    d={polylinePath}
                    fill="none"
                    stroke={theme.accent}
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray={approxPathLen}
                    strokeDashoffset={revealed ? 0 : approxPathLen}
                    style={{
                      transition: reducedMotion
                        ? 'none'
                        : 'stroke-dashoffset 720ms cubic-bezier(0.16, 1, 0.3, 1)',
                    }}
                  />
                </>
              ) : (
                /* Single stage stem bar */
                <line
                  x1={points[0].x}
                  y1={plotBottom}
                  x2={points[0].x}
                  y2={points[0].y}
                  stroke={points[0].stage.accent}
                  strokeWidth={6}
                  strokeLinecap="round"
                  style={{
                    transformOrigin: `${points[0].x}px ${plotBottom}px`,
                    transform: revealed ? 'scaleY(1)' : 'scaleY(0)',
                    transition: reducedMotion
                      ? 'none'
                      : 'transform 520ms cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                />
              )}

              {/* Stage point nodes & axis labels */}
              {points.map((pt, idx) => {
                const isSelected = activeStage?.levelId === pt.stage.levelId;
                const showLabel =
                  points.length <= 10 ||
                  idx === 0 ||
                  idx === points.length - 1 ||
                  idx % Math.ceil(points.length / 8) === 0 ||
                  isSelected;

                return (
                  <g
                    key={pt.stage.levelId}
                    onMouseEnter={() => setSelectedLevelId(pt.stage.levelId)}
                    onClick={() => setSelectedLevelId(pt.stage.levelId)}
                    style={{ cursor: 'pointer' }}
                  >
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isSelected ? 10 : 7}
                      fill={pt.stage.accent}
                      fillOpacity={isSelected ? 0.24 : 0.12}
                    />
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isSelected ? 5 : 3.8}
                      fill={pt.stage.accent}
                      stroke={theme.surfaceElevated}
                      strokeWidth={1.6}
                      style={{
                        opacity: revealed ? 1 : 0,
                        transition: reducedMotion
                          ? 'none'
                          : `opacity 300ms ease ${140 + idx * 35}ms`,
                      }}
                    />
                    {showLabel ? (
                      <text
                        x={pt.x}
                        y={plotBottom + 18}
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight={isSelected ? '700' : '500'}
                        fill={isSelected ? theme.textPrimary : theme.textMuted}
                      >
                        {pt.stage.shortLabel}
                      </text>
                    ) : null}
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {timedStages.slice(-6).map((stage) => {
              const selected = activeStage?.levelId === stage.levelId;
              return (
                <button
                  key={stage.levelId}
                  type="button"
                  onClick={() => setSelectedLevelId(stage.levelId)}
                  className="tabular-nums rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0"
                  style={{
                    backgroundColor: selected ? theme.surface : 'transparent',
                    borderColor: selected ? stage.accent : theme.surfaceBorder,
                    color: selected ? theme.textPrimary : theme.textSecondary,
                  }}
                >
                  {stage.shortLabel} · {formatTimer(stage.bestTimeSeconds ?? 0)}
                </button>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}

interface MovesComparisonChartProps {
  stages: readonly StageStatDatum[];
  filterKey: string;
  theme: WorldTheme;
  reducedMotion: boolean;
}

export function MovesComparisonChart({
  stages,
  filterKey,
  theme,
  reducedMotion,
}: MovesComparisonChartProps) {
  const completedStages = stages.filter(
    (s) => s.completed && s.bestMoves !== null,
  );
  const revealed = useChartReveal(`moves-${filterKey}-${completedStages.length}`, reducedMotion);
  const [selectedLevelId, setSelectedLevelId] = useState<string | null>(null);

  useEffect(() => {
    setSelectedLevelId(
      completedStages.length > 0
        ? completedStages[completedStages.length - 1].levelId
        : null,
    );
  }, [filterKey, completedStages.length]);

  const activeStage =
    completedStages.find((s) => s.levelId === selectedLevelId) ??
    completedStages[completedStages.length - 1] ??
    null;

  // Show up to 10 most recent cleared stages inside the bar chart so bars stay wide and readable
  const visibleStages = completedStages.slice(-10);
  const maxMoves = Math.max(
    4,
    ...visibleStages.flatMap((s) => [s.bestMoves ?? 0, s.parMoves]),
  );

  const chartWidth = 420;
  const chartHeight = 192;
  const padLeft = 36;
  const padRight = 16;
  const plotTop = 24;
  const plotBottom = 152;
  const plotWidth = chartWidth - padLeft - padRight;
  const plotHeight = plotBottom - plotTop;

  const slotW = plotWidth / Math.max(1, visibleStages.length);
  const barW = Math.min(20, Math.max(9, slotW * 0.28));

  return (
    <section
      aria-label="Moves versus par chart"
      data-testid="chart-moves-comparison"
      className="flex flex-col gap-3 rounded-2xl border p-4 sm:p-5"
      style={{
        backgroundColor: theme.surfaceElevated,
        borderColor: theme.surfaceBorder,
      }}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3
            className="font-display text-base font-semibold tracking-wider sm:text-lg"
            style={{ color: theme.textPrimary }}
          >
            Moves vs. Par
          </h3>
          <p className="text-xs" style={{ color: theme.textMuted }}>
            {activeStage
              ? `${activeStage.stageTitle} · Best ${activeStage.bestMoves} vs Par ${activeStage.parMoves} (${activeStage.optimalMoves ? 'Optimal' : `+${(activeStage.bestMoves ?? 0) - activeStage.parMoves} over par`})`
              : 'Your fewest moves compared against stage par'}
          </p>
        </div>

        <div
          className="flex items-center gap-3 text-[11px] font-medium"
          style={{ color: theme.textSecondary }}
        >
          <span className="inline-flex items-center gap-1">
            <Check className="h-3 w-3" style={{ color: theme.accent }} />
            <span>At Par</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <Footprints className="h-3 w-3" style={{ color: theme.textMuted }} />
            <span>Par Target</span>
          </span>
        </div>
      </div>

      {visibleStages.length === 0 ? (
        <div
          data-testid="chart-moves-empty"
          className="flex flex-col items-center justify-center gap-1.5 rounded-xl border py-8 px-4 text-center"
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.surfaceBorder,
          }}
        >
          <Footprints className="h-5 w-5" style={{ color: theme.accent }} />
          <p
            className="text-xs font-semibold"
            style={{ color: theme.textPrimary }}
          >
            No move records yet
          </p>
          <p className="text-xs" style={{ color: theme.textMuted }}>
            Complete a puzzle to compare your shortest move count against par.
          </p>
        </div>
      ) : (
        <>
          <div className="w-full">
            <svg
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              className="h-auto w-full overflow-visible"
              role="img"
              aria-label="Grouped bar chart comparing player best moves against par moves"
            >
              {[0, 0.5, 1].map((tick) => {
                const y = plotBottom - tick * plotHeight;
                const val = Math.round(tick * maxMoves);
                return (
                  <g key={tick}>
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={chartWidth - padRight}
                      y2={y}
                      stroke={
                        tick === 0
                          ? 'rgba(255,255,255,0.22)'
                          : 'rgba(255,255,255,0.08)'
                      }
                      strokeDasharray={tick === 0 ? undefined : '3 4'}
                    />
                    <text
                      x={padLeft - 6}
                      y={y + 3.5}
                      textAnchor="end"
                      fontSize="10"
                      fill={theme.textMuted}
                      className="tabular-nums"
                    >
                      {val}
                    </text>
                  </g>
                );
              })}

              {visibleStages.map((stage, idx) => {
                const best = stage.bestMoves ?? stage.parMoves;
                const cx = padLeft + slotW * (idx + 0.5);
                const bestH = Math.max(6, Math.round((best / maxMoves) * plotHeight));
                const parH = Math.max(
                  6,
                  Math.round((stage.parMoves / maxMoves) * plotHeight),
                );
                const bestY = plotBottom - bestH;
                const parY = plotBottom - parH;
                const isSelected = activeStage?.levelId === stage.levelId;
                const bestColor = stage.optimalMoves ? stage.accent : '#F87171';

                return (
                  <g
                    key={stage.levelId}
                    onMouseEnter={() => setSelectedLevelId(stage.levelId)}
                    onClick={() => setSelectedLevelId(stage.levelId)}
                    style={{ cursor: 'pointer' }}
                  >
                    {/* Par target reference bar */}
                    <g
                      style={{
                        transformOrigin: `${cx + barW * 0.6}px ${plotBottom}px`,
                        transform: revealed ? 'scaleY(1)' : 'scaleY(0)',
                        transition: reducedMotion
                          ? 'none'
                          : `transform 500ms cubic-bezier(0.16, 1, 0.3, 1) ${idx * 45}ms`,
                      }}
                    >
                      <rect
                        x={cx + 2}
                        y={parY}
                        width={barW}
                        height={parH}
                        rx={4}
                        fill="rgba(255,255,255,0.16)"
                        stroke="rgba(255,255,255,0.34)"
                        strokeWidth={1}
                      />
                    </g>

                    {/* Player best moves bar */}
                    <g
                      style={{
                        transformOrigin: `${cx - barW * 0.6}px ${plotBottom}px`,
                        transform: revealed ? 'scaleY(1)' : 'scaleY(0)',
                        transition: reducedMotion
                          ? 'none'
                          : `transform 560ms cubic-bezier(0.16, 1, 0.3, 1) ${40 + idx * 45}ms`,
                      }}
                    >
                      <rect
                        x={cx - barW - 2}
                        y={bestY}
                        width={barW}
                        height={bestH}
                        rx={4}
                        fill={bestColor}
                        fillOpacity={isSelected ? 1 : 0.85}
                      />
                    </g>

                    {/* Best moves number */}
                    <text
                      x={cx - barW * 0.5 - 2}
                      y={bestY - 5}
                      textAnchor="middle"
                      fontSize="9.5"
                      fontWeight="700"
                      fill={bestColor}
                      className="tabular-nums"
                    >
                      {best}
                    </text>

                    {/* Stage label */}
                    <text
                      x={cx}
                      y={plotBottom + 18}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight={isSelected ? '700' : '500'}
                      fill={isSelected ? theme.textPrimary : theme.textMuted}
                    >
                      {stage.shortLabel}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {visibleStages.map((stage) => {
              const selected = activeStage?.levelId === stage.levelId;
              return (
                <button
                  key={stage.levelId}
                  type="button"
                  onClick={() => setSelectedLevelId(stage.levelId)}
                  className="tabular-nums rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0"
                  style={{
                    backgroundColor: selected ? theme.surface : 'transparent',
                    borderColor: selected ? stage.accent : theme.surfaceBorder,
                    color: selected ? theme.textPrimary : theme.textSecondary,
                  }}
                >
                  {stage.shortLabel} · {stage.bestMoves}/{stage.parMoves}
                </button>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}
