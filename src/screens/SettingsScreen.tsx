import { useEffect, useState } from 'react';
import { TopBar } from '../components/TopBar';
import type { WorldTheme } from '../styles/theme';

interface SettingsScreenProps {
  theme: WorldTheme;
  muted: boolean;
  musicEnabled: boolean;
  effectsEnabled: boolean;
  vibrationEnabled: boolean;
  colorBlindSymbols: boolean;
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  reducedMotion: boolean;
  completedCount: number;
  onToggleMute: () => void;
  onToggleMusicEnabled: () => void;
  onToggleEffectsEnabled: () => void;
  onToggleVibrationEnabled: () => void;
  onToggleColorBlindSymbols: () => void;
  onChangeMasterVolume: (value: number) => void;
  onChangeMusicVolume: (value: number) => void;
  onChangeSfxVolume: (value: number) => void;
  onTestSfx: () => void;
  onToggleReducedMotion: () => void;
  onReplayTutorial: () => void;
  onResetProgress: () => void;
  onBack: () => void;
}

interface SwitchButtonProps {
  checked: boolean;
  label: string;
  theme: WorldTheme;
  onToggle: () => void;
}

function SwitchButton({ checked, label, theme, onToggle }: SwitchButtonProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onToggle}
      className="h-10 min-w-[76px] shrink-0 whitespace-nowrap rounded-xl border px-3 text-xs font-semibold transition-transform active:scale-95"
      style={{
        backgroundColor: checked ? theme.accent : theme.surface,
        borderColor: checked ? theme.accent : theme.surfaceBorder,
        color: checked ? theme.accentContrast : theme.textMuted,
      }}
    >
      {checked ? 'On' : 'Off'}
    </button>
  );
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
        disabled={disabled}
        aria-label={`${label} volume`}
        onChange={(e) => onChange(Number(e.target.value))}
        onPointerUp={onCommit}
        onKeyUp={onCommit}
        className="h-2 w-full cursor-pointer rounded-full transition-opacity disabled:cursor-not-allowed"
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
  musicEnabled,
  effectsEnabled,
  vibrationEnabled,
  colorBlindSymbols,
  masterVolume,
  musicVolume,
  sfxVolume,
  reducedMotion,
  completedCount,
  onToggleMute,
  onToggleMusicEnabled,
  onToggleEffectsEnabled,
  onToggleVibrationEnabled,
  onToggleColorBlindSymbols,
  onChangeMasterVolume,
  onChangeMusicVolume,
  onChangeSfxVolume,
  onTestSfx,
  onToggleReducedMotion,
  onReplayTutorial,
  onResetProgress,
  onBack,
}: SettingsScreenProps) {
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [resetNotice, setResetNotice] = useState(false);

  useEffect(() => {
    if (!confirmResetOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        setConfirmResetOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [confirmResetOpen]);

  const handleConfirmReset = () => {
    onResetProgress();
    setConfirmResetOpen(false);
    setResetNotice(true);
  };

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

      <div className="safe-px safe-pb mx-auto flex w-full max-w-lg flex-1 flex-col gap-3 overflow-y-auto py-3">
        {/* Card 1: Audio & Sound */}
        <section
          aria-label="Audio & Sound"
          className="flex flex-col rounded-2xl border"
          style={{
            backgroundColor: theme.surfaceElevated,
            borderColor: theme.surfaceBorderStrong,
          }}
        >
          <div className="flex items-center justify-between gap-4 px-5 py-3.5">
            <div>
              <h2
                className="text-sm font-semibold"
                style={{ color: theme.textPrimary }}
              >
                Master Audio
              </h2>
              <p className="mt-0.5 text-xs" style={{ color: theme.textMuted }}>
                Silence or enable all festival music and effects together
              </p>
            </div>
            <SwitchButton
              checked={!muted}
              label="Toggle master audio"
              theme={theme}
              onToggle={onToggleMute}
            />
          </div>

          <div
            className="flex flex-col gap-3 px-5 py-3.5"
            style={{ borderTop: `1px solid ${theme.surfaceBorder}` }}
          >
            <VolumeSliderRow
              id="volume-master"
              label="Master Volume"
              value={masterVolume}
              disabled={muted}
              theme={theme}
              onChange={onChangeMasterVolume}
            />

            <div
              className="flex items-center justify-between gap-4 pt-2"
              style={{ borderTop: `1px solid ${theme.surfaceBorder}` }}
            >
              <div>
                <h3
                  className="text-sm font-semibold"
                  style={{ color: theme.textPrimary }}
                >
                  Music
                </h3>
                <p className="mt-0.5 text-xs" style={{ color: theme.textMuted }}>
                  World-specific sitar, dhak &amp; carol soundtracks
                </p>
              </div>
              <SwitchButton
                checked={musicEnabled}
                label="Toggle music"
                theme={theme}
                onToggle={onToggleMusicEnabled}
              />
            </div>

            <VolumeSliderRow
              id="volume-music"
              label="Music Volume"
              value={musicVolume}
              disabled={muted || !musicEnabled}
              theme={theme}
              onChange={onChangeMusicVolume}
            />

            <div
              className="flex items-center justify-between gap-4 pt-2"
              style={{ borderTop: `1px solid ${theme.surfaceBorder}` }}
            >
              <div>
                <h3
                  className="text-sm font-semibold"
                  style={{ color: theme.textPrimary }}
                >
                  Effects
                </h3>
                <p className="mt-0.5 text-xs" style={{ color: theme.textMuted }}>
                  Mirror turns, light beams, target chimes &amp; victory bells
                </p>
              </div>
              <SwitchButton
                checked={effectsEnabled}
                label="Toggle effects"
                theme={theme}
                onToggle={onToggleEffectsEnabled}
              />
            </div>

            <VolumeSliderRow
              id="volume-sfx"
              label="Effects Volume"
              value={sfxVolume}
              disabled={muted || !effectsEnabled}
              theme={theme}
              onChange={onChangeSfxVolume}
              onCommit={onTestSfx}
            />

            <div className="flex items-center justify-between gap-2 pt-0.5">
              <p className="text-[11px]" style={{ color: theme.textMuted }}>
                Preview target &amp; mirror chimes
              </p>
              <button
                type="button"
                disabled={muted || !effectsEnabled}
                onClick={onTestSfx}
                className="h-9 shrink-0 whitespace-nowrap rounded-lg border px-3 text-xs font-semibold transition-transform active:scale-95 disabled:cursor-not-allowed disabled:opacity-45"
                style={{
                  backgroundColor: theme.surface,
                  borderColor: theme.surfaceBorderStrong,
                  color: theme.accent,
                }}
              >
                Test chime
              </button>
            </div>
          </div>
        </section>

        {/* Card 2: Accessibility & Feedback */}
        <section
          aria-label="Accessibility & Feedback"
          className="flex flex-col rounded-2xl border"
          style={{
            backgroundColor: theme.surfaceElevated,
            borderColor: theme.surfaceBorderStrong,
          }}
        >
          <div className="flex items-center justify-between gap-4 px-5 py-3.5">
            <div>
              <h2
                className="text-sm font-semibold"
                style={{ color: theme.textPrimary }}
              >
                Vibration
              </h2>
              <p className="mt-0.5 text-xs" style={{ color: theme.textMuted }}>
                Tactile haptic pulses on mirror turns, lit lamps &amp; stage wins
              </p>
            </div>
            <SwitchButton
              checked={vibrationEnabled}
              label="Toggle vibration"
              theme={theme}
              onToggle={onToggleVibrationEnabled}
            />
          </div>

          <div
            className="flex items-center justify-between gap-4 px-5 py-3.5"
            style={{ borderTop: `1px solid ${theme.surfaceBorder}` }}
          >
            <div>
              <h2
                className="text-sm font-semibold"
                style={{ color: theme.textPrimary }}
              >
                Colour-blind symbols
              </h2>
              <p className="mt-0.5 text-xs" style={{ color: theme.textMuted }}>
                High-contrast diamond, triangle &amp; star markers on beams, baubles &amp; glass
              </p>
            </div>
            <SwitchButton
              checked={colorBlindSymbols}
              label="Toggle colour-blind symbols"
              theme={theme}
              onToggle={onToggleColorBlindSymbols}
            />
          </div>

          <div
            className="flex items-center justify-between gap-4 px-5 py-3.5"
            style={{ borderTop: `1px solid ${theme.surfaceBorder}` }}
          >
            <div>
              <h2
                className="text-sm font-semibold"
                style={{ color: theme.textPrimary }}
              >
                Reduced Motion
              </h2>
              <p className="mt-0.5 text-xs" style={{ color: theme.textMuted }}>
                Keep drifting lights, sparks and rotating motifs still
              </p>
            </div>
            <SwitchButton
              checked={reducedMotion}
              label="Toggle reduced motion"
              theme={theme}
              onToggle={onToggleReducedMotion}
            />
          </div>
        </section>

        {/* Card 3: Tutorial & Saved Progress */}
        <section
          aria-label="Tutorial & Saved Progress"
          className="flex flex-col rounded-2xl border"
          style={{
            backgroundColor: theme.surfaceElevated,
            borderColor: theme.surfaceBorder,
          }}
        >
          <div className="flex items-center justify-between gap-4 px-5 py-3.5">
            <div>
              <h2
                className="text-sm font-semibold"
                style={{ color: theme.textPrimary }}
              >
                Tutorial Demo
              </h2>
              <p className="mt-0.5 text-xs" style={{ color: theme.textMuted }}>
                Replay the interactive guide for mirrors, Undo &amp; Hint
              </p>
            </div>
            <button
              type="button"
              onClick={onReplayTutorial}
              className="h-10 min-w-[76px] shrink-0 whitespace-nowrap rounded-xl border px-3 text-xs font-semibold transition-transform active:scale-95"
              style={{
                backgroundColor: theme.surface,
                borderColor: theme.surfaceBorderStrong,
                color: theme.accent,
              }}
            >
              Replay
            </button>
          </div>

          <div
            className="flex items-center justify-between gap-4 px-5 py-3.5"
            style={{ borderTop: `1px solid ${theme.surfaceBorder}` }}
          >
            <div>
              <h2
                className="text-sm font-semibold"
                style={{ color: theme.textPrimary }}
              >
                Saved Progress
              </h2>
              <p
                className="tabular-nums mt-0.5 text-xs"
                style={{ color: theme.textMuted }}
              >
                {completedCount} stage{completedCount === 1 ? '' : 's'} completed
                {resetNotice ? ' · Progress cleared' : ''}
              </p>
            </div>
            <button
              type="button"
              aria-label="Reset saved progress"
              onClick={() => {
                setResetNotice(false);
                setConfirmResetOpen(true);
              }}
              className="h-10 shrink-0 whitespace-nowrap rounded-xl border px-4 text-xs font-semibold transition-transform active:scale-95"
              style={{
                backgroundColor: theme.surface,
                borderColor: 'rgba(248, 113, 113, 0.55)',
                color: '#FCA5A5',
              }}
            >
              Reset
            </button>
          </div>
        </section>
      </div>

      {confirmResetOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center px-4"
          style={{ backgroundColor: 'rgba(7, 5, 16, 0.78)' }}
          onClick={() => setConfirmResetOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="reset-confirm-title"
            className="w-full max-w-sm rounded-2xl border p-5 shadow-2xl"
            style={{
              backgroundColor: theme.surfaceElevated,
              borderColor: theme.surfaceBorderStrong,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2
              id="reset-confirm-title"
              className="font-display text-lg font-semibold"
              style={{ color: theme.textPrimary }}
            >
              Reset saved progress?
            </h2>
            <p className="mt-2 text-xs leading-relaxed" style={{ color: theme.textMuted }}>
              This clears all completed stages, earned stars, daily streaks, unlocked lantern skins,
              crafted tools and saved postcards. Audio and accessibility settings stay intact.
            </p>
            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                autoFocus
                onClick={() => setConfirmResetOpen(false)}
                className="h-10 whitespace-nowrap rounded-xl border px-4 text-xs font-semibold transition-transform active:scale-95"
                style={{
                  backgroundColor: theme.surface,
                  borderColor: theme.surfaceBorderStrong,
                  color: theme.textPrimary,
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="h-10 whitespace-nowrap rounded-xl border px-4 text-xs font-semibold transition-transform active:scale-95"
                style={{
                  backgroundColor: '#DC2626',
                  borderColor: '#F87171',
                  color: '#FFFFFF',
                }}
              >
                Confirm Reset
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}

