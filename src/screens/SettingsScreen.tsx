import { TopBar } from '../components/TopBar';
import type { WorldTheme } from '../styles/theme';

interface SettingsScreenProps {
  theme: WorldTheme;
  muted: boolean;
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  reducedMotion: boolean;
  completedCount: number;
  onToggleMute: () => void;
  onChangeMasterVolume: (value: number) => void;
  onChangeMusicVolume: (value: number) => void;
  onChangeSfxVolume: (value: number) => void;
  onTestSfx: () => void;
  onToggleReducedMotion: () => void;
  onReplayTutorial: () => void;
  onResetProgress: () => void;
  onBack: () => void;
}

interface VolumeSliderRowProps {
  id: string;
  label: string;
  value: number;
  disabled: boolean;
  theme: WorldTheme;
  onChange: (value: number) => void;
  onCommit?: () => void;
}

function VolumeSliderRow({
  id,
  label,
  value,
  disabled,
  theme,
  onChange,
  onCommit,
}: VolumeSliderRowProps) {
  const percent = Math.round(value * 100);
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <label
          htmlFor={id}
          className="text-xs font-medium"
          style={{ color: disabled ? theme.textMuted : theme.textPrimary }}
        >
          {label}
        </label>
        <span
          className="tabular-nums text-xs font-semibold"
          style={{ color: disabled ? theme.textMuted : theme.accent }}
        >
          {percent}%
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={0}
        max={1}
        step={0.05}
        value={value}
        aria-label={`${label} volume`}
        onChange={(e) => onChange(Number(e.target.value))}
        onPointerUp={onCommit}
        onKeyUp={onCommit}
        className="h-2 w-full cursor-pointer rounded-full transition-opacity"
        style={{
          accentColor: theme.accent,
          opacity: disabled ? 0.45 : 1,
        }}
      />
    </div>
  );
}

export function SettingsScreen({
  theme,
  muted,
  masterVolume,
  musicVolume,
  sfxVolume,
  reducedMotion,
  completedCount,
  onToggleMute,
  onChangeMasterVolume,
  onChangeMusicVolume,
  onChangeSfxVolume,
  onTestSfx,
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

      <div className="safe-px safe-pb mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-3 overflow-y-auto py-3">
        <div
          className="flex flex-col rounded-2xl border"
          style={{
            backgroundColor: theme.surfaceElevated,
            borderColor: theme.surfaceBorderStrong,
          }}
        >
          <div className="flex items-center justify-between gap-4 px-5 py-3.5">
            <div>
              <h3
                className="text-sm font-semibold"
                style={{ color: theme.textPrimary }}
              >
                Audio
              </h3>
              <p className="mt-0.5 text-xs" style={{ color: theme.textMuted }}>
                World music &amp; chimes for taps, beams, targets and victory
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={!muted}
              aria-label="Toggle audio"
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
            className="flex flex-col gap-3 px-5 py-3.5"
            style={{ borderTop: `1px solid ${theme.surfaceBorder}` }}
          >
            <VolumeSliderRow
              id="volume-master"
              label="Master"
              value={masterVolume}
              disabled={muted}
              theme={theme}
              onChange={onChangeMasterVolume}
            />
            <VolumeSliderRow
              id="volume-music"
              label="Music"
              value={musicVolume}
              disabled={muted}
              theme={theme}
              onChange={onChangeMusicVolume}
            />
            <VolumeSliderRow
              id="volume-sfx"
              label="Sound Effects"
              value={sfxVolume}
              disabled={muted}
              theme={theme}
              onChange={onChangeSfxVolume}
              onCommit={onTestSfx}
            />
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <p className="text-[11px]" style={{ color: theme.textMuted }}>
                Uses <code className="font-mono">public/audio</code> files with synth fallback
              </p>
              <button
                type="button"
                onClick={onTestSfx}
                className="h-8 shrink-0 rounded-lg border px-3 text-xs font-semibold transition-transform active:scale-95"
                style={{
                  backgroundColor: theme.surface,
                  borderColor: theme.surfaceBorderStrong,
                  color: theme.accent,
                }}
              >
                Test
              </button>
            </div>
          </div>

          <div
            className="flex items-center justify-between gap-4 px-5 py-3.5"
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
            className="flex items-center justify-between gap-4 px-5 py-3.5"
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
          className="flex items-center justify-between gap-4 rounded-2xl border px-5 py-3.5"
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
