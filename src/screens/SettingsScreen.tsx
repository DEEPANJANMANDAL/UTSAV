import { TopBar } from '../components/TopBar';
import type { WorldTheme } from '../styles/theme';

interface SettingsScreenProps {
  theme: WorldTheme;
  muted: boolean;
  reducedMotion: boolean;
  completedCount: number;
  onToggleMute: () => void;
  onToggleReducedMotion: () => void;
  onReplayTutorial: () => void;
  onResetProgress: () => void;
  onBack: () => void;
}

export function SettingsScreen({
  theme,
  muted,
  reducedMotion,
  completedCount,
  onToggleMute,
  onToggleReducedMotion,
  onReplayTutorial,
  onResetProgress,
  onBack,
}: SettingsScreenProps) {
  return (
    <main className="relative z-10 flex h-full w-full flex-col">
      <TopBar
        title="Settings"
        subtitle="Preferences & saved progress"
        theme={theme}
        muted={muted}
        onBack={onBack}
        backLabel="Back to title"
        onToggleMute={onToggleMute}
      />

      <div className="safe-px safe-pb mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-4 py-6">
        <div
          className="flex flex-col rounded-2xl border"
          style={{
            backgroundColor: theme.surfaceElevated,
            borderColor: theme.surfaceBorderStrong,
          }}
        >
          <div className="flex items-center justify-between gap-4 px-5 py-4">
            <div>
              <h3
                className="text-sm font-semibold"
                style={{ color: theme.textPrimary }}
              >
                Sound Effects
              </h3>
              <p className="mt-0.5 text-xs" style={{ color: theme.textMuted }}>
                Soft chimes for taps, mirrors, and lit lamps
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={!muted}
              aria-label="Toggle sound effects"
              onClick={onToggleMute}
              className="h-10 min-w-[76px] shrink-0 rounded-xl border px-3 text-xs font-semibold transition-transform active:scale-95"
              style={{
                backgroundColor: muted ? theme.surface : theme.accent,
                borderColor: muted ? theme.surfaceBorder : theme.accent,
                color: muted ? theme.textMuted : theme.accentContrast,
              }}
            >
              {muted ? 'Off' : 'On'}
            </button>
          </div>

          <div
            className="flex items-center justify-between gap-4 px-5 py-4"
            style={{ borderTop: `1px solid ${theme.surfaceBorder}` }}
          >
            <div>
              <h3
                className="text-sm font-semibold"
                style={{ color: theme.textPrimary }}
              >
                Reduced Motion
              </h3>
              <p className="mt-0.5 text-xs" style={{ color: theme.textMuted }}>
                Keep drifting lights and rotating motifs still
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={reducedMotion}
              aria-label="Toggle reduced motion"
              onClick={onToggleReducedMotion}
              className="h-10 min-w-[76px] shrink-0 rounded-xl border px-3 text-xs font-semibold transition-transform active:scale-95"
              style={{
                backgroundColor: reducedMotion ? theme.accent : theme.surface,
                borderColor: reducedMotion
                  ? theme.accent
                  : theme.surfaceBorder,
                color: reducedMotion ? theme.accentContrast : theme.textMuted,
              }}
            >
              {reducedMotion ? 'On' : 'Off'}
            </button>
          </div>

          <div
            className="flex items-center justify-between gap-4 px-5 py-4"
            style={{ borderTop: `1px solid ${theme.surfaceBorder}` }}
          >
            <div>
              <h3
                className="text-sm font-semibold"
                style={{ color: theme.textPrimary }}
              >
                Tutorial Demo
              </h3>
              <p className="mt-0.5 text-xs" style={{ color: theme.textMuted }}>
                Replay the interactive guide for mirrors, Undo &amp; Hint
              </p>
            </div>
            <button
              type="button"
              onClick={onReplayTutorial}
              className="h-10 min-w-[76px] shrink-0 rounded-xl border px-3 text-xs font-semibold transition-transform active:scale-95"
              style={{
                backgroundColor: theme.surface,
                borderColor: theme.surfaceBorderStrong,
                color: theme.accent,
              }}
            >
              Replay
            </button>
          </div>
        </div>

        <div
          className="flex items-center justify-between gap-4 rounded-2xl border px-5 py-4"
          style={{
            backgroundColor: theme.surfaceElevated,
            borderColor: theme.surfaceBorder,
          }}
        >
          <div>
            <h3
              className="text-sm font-semibold"
              style={{ color: theme.textPrimary }}
            >
              Saved Progress
            </h3>
            <p
              className="tabular-nums mt-0.5 text-xs"
              style={{ color: theme.textMuted }}
            >
              {completedCount} stage{completedCount === 1 ? '' : 's'} completed
            </p>
          </div>
          <button
            type="button"
            onClick={onResetProgress}
            className="h-10 shrink-0 rounded-xl border px-4 text-xs font-semibold transition-transform active:scale-95"
            style={{
              backgroundColor: theme.surface,
              borderColor: theme.surfaceBorderStrong,
              color: theme.textPrimary,
            }}
          >
            Reset
          </button>
        </div>
      </div>
    </main>
  );
}
