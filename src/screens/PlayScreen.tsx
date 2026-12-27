import { TopBar } from '../components/TopBar';
import type { LevelDefinition } from '../engine/types';
import { getWorldInfo } from '../levels/worlds';
import type { WorldTheme } from '../styles/theme';

interface PlayScreenProps {
  level: LevelDefinition;
  theme: WorldTheme;
  muted: boolean;
  paused: boolean;
  completed: boolean;
  moves: number;
  litTargets: number;
  totalTargets: number;
  hasNextLevel: boolean;
  onBack: () => void;
  onToggleMute: () => void;
  onRestart: () => void;
  onTogglePause: () => void;
  onNextLevel: () => void;
  onOpenWorlds: () => void;
  onGoTitle: () => void;
}

export function PlayScreen({
  level,
  theme,
  muted,
  paused,
  completed,
  moves,
  litTargets,
  totalTargets,
  hasNextLevel,
  onBack,
  onToggleMute,
  onRestart,
  onTogglePause,
  onNextLevel,
  onOpenWorlds,
  onGoTitle,
}: PlayScreenProps) {
  const world = getWorldInfo(level.worldId);

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between">
      <TopBar
        title={`${world.name} · Stage ${level.number}`}
        subtitle={level.title}
        theme={theme}
        muted={muted}
        onBack={onBack}
        backLabel="Back to stages"
        onToggleMute={onToggleMute}
        onRestart={onRestart}
        onPause={onTogglePause}
      />

      {/* Compact bottom guidance strip */}
      <div className="safe-pb safe-px flex w-full items-center justify-center">
        <div
          className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center text-xs font-medium"
          style={{ color: theme.textSecondary }}
        >
          <span>Tap a mirror to rotate</span>
          <span aria-hidden="true" style={{ color: theme.textMuted }}>
            ·
          </span>
          <span className="tabular-nums" style={{ color: theme.accent }}>
            Targets {litTargets}/{totalTargets}
          </span>
          <span aria-hidden="true" style={{ color: theme.textMuted }}>
            ·
          </span>
          <span className="tabular-nums" style={{ color: theme.textPrimary }}>
            Moves {moves}
          </span>
        </div>
      </div>

      {/* Pause modal — solid tinted surface, no backdrop-filter over active canvas */}
      {paused && !completed ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Game paused"
          className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center p-5"
          style={{ backgroundColor: 'rgba(6, 4, 8, 0.72)' }}
        >
          <div
            className="flex w-full max-w-xs flex-col gap-5 rounded-2xl border p-6 text-center"
            style={{
              backgroundColor: theme.surfaceElevated,
              borderColor: theme.surfaceBorderStrong,
            }}
          >
            <div>
              <h2
                className="font-display text-2xl font-semibold tracking-wider"
                style={{ color: theme.textPrimary }}
              >
                Paused
              </h2>
              <p className="mt-1 text-xs" style={{ color: theme.textMuted }}>
                {world.name} · Stage {level.number}
              </p>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={onTogglePause}
                className="h-12 w-full rounded-xl text-sm font-semibold transition-transform active:scale-[0.98]"
                style={{
                  backgroundColor: theme.accent,
                  color: theme.accentContrast,
                }}
              >
                Resume
              </button>
              <button
                type="button"
                onClick={onRestart}
                className="h-11 w-full rounded-xl border text-sm font-medium transition-transform active:scale-[0.98]"
                style={{
                  backgroundColor: theme.surface,
                  borderColor: theme.surfaceBorder,
                  color: theme.textPrimary,
                }}
              >
                Restart
              </button>
              <button
                type="button"
                onClick={onOpenWorlds}
                className="h-11 w-full rounded-xl border text-sm font-medium transition-transform active:scale-[0.98]"
                style={{
                  backgroundColor: theme.surface,
                  borderColor: theme.surfaceBorder,
                  color: theme.textSecondary,
                }}
              >
                Worlds
              </button>
              <button
                type="button"
                onClick={onGoTitle}
                className="h-11 w-full rounded-xl text-sm font-medium transition-transform active:scale-[0.98]"
                style={{ color: theme.textMuted }}
              >
                Title
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Stage Lit modal */}
      {completed ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Stage completed"
          className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center p-5"
          style={{ backgroundColor: 'rgba(6, 4, 8, 0.7)' }}
        >
          <div
            className="flex w-full max-w-xs flex-col gap-5 rounded-2xl border p-6 text-center"
            style={{
              backgroundColor: theme.surfaceElevated,
              borderColor: theme.accent,
            }}
          >
            <div>
              <h2
                className="font-display text-2xl font-semibold tracking-wider"
                style={{ color: theme.textPrimary }}
              >
                Lamp Lit
              </h2>
              <p className="mt-1 text-xs" style={{ color: theme.accent }}>
                {world.name} · {level.title}
              </p>
            </div>

            <div
              className="flex items-center justify-around border-y py-3 text-center"
              style={{ borderColor: theme.surfaceBorder }}
            >
              <div>
                <p
                  className="text-[11px] uppercase tracking-wider"
                  style={{ color: theme.textMuted }}
                >
                  Moves
                </p>
                <p
                  className="font-display tabular-nums mt-0.5 text-2xl font-semibold"
                  style={{ color: theme.textPrimary }}
                >
                  {moves}
                </p>
              </div>
              <div>
                <p
                  className="text-[11px] uppercase tracking-wider"
                  style={{ color: theme.textMuted }}
                >
                  Stage
                </p>
                <p
                  className="font-display tabular-nums mt-0.5 text-2xl font-semibold"
                  style={{ color: theme.textPrimary }}
                >
                  {level.number}
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              {hasNextLevel ? (
                <button
                  type="button"
                  data-start="true"
                  onClick={onNextLevel}
                  className="h-12 w-full rounded-xl text-sm font-semibold transition-transform active:scale-[0.98]"
                  style={{
                    backgroundColor: theme.accent,
                    color: theme.accentContrast,
                  }}
                >
                  Next Stage
                </button>
              ) : (
                <button
                  type="button"
                  data-start="true"
                  onClick={onOpenWorlds}
                  className="h-12 w-full rounded-xl text-sm font-semibold transition-transform active:scale-[0.98]"
                  style={{
                    backgroundColor: theme.accent,
                    color: theme.accentContrast,
                  }}
                >
                  Choose World
                </button>
              )}
              <button
                type="button"
                onClick={onRestart}
                className="h-11 w-full rounded-xl border text-sm font-medium transition-transform active:scale-[0.98]"
                style={{
                  backgroundColor: theme.surface,
                  borderColor: theme.surfaceBorder,
                  color: theme.textPrimary,
                }}
              >
                Replay
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
