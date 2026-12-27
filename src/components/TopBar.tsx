import { ArrowLeft, Pause, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import type { WorldTheme } from '../styles/theme';

interface TopBarProps {
  title: string;
  subtitle?: string;
  theme: WorldTheme;
  muted: boolean;
  onBack: () => void;
  backLabel?: string;
  onToggleMute: () => void;
  onRestart?: () => void;
  onPause?: () => void;
}

export function TopBar({
  title,
  subtitle,
  theme,
  muted,
  onBack,
  backLabel = 'Back',
  onToggleMute,
  onRestart,
  onPause,
}: TopBarProps) {
  return (
    <div className="safe-pt safe-px flex w-full items-center justify-between gap-3 z-20 pointer-events-auto">
      <button
        type="button"
        onClick={(e) => {
          e.currentTarget.blur();
          onBack();
        }}
        aria-label={backLabel}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-transform active:scale-95"
        style={{
          backgroundColor: theme.surface,
          borderColor: theme.surfaceBorder,
          color: theme.textPrimary,
        }}
      >
        <ArrowLeft className="h-5 w-5" />
      </button>

      <div
        className={`min-w-0 flex-1 ${
          onRestart || onPause ? 'text-left pl-1' : 'text-center'
        }`}
      >
        <h2
          className="font-display truncate text-sm sm:text-lg font-semibold tracking-wider leading-tight"
          style={{ color: theme.textPrimary }}
        >
          {title}
        </h2>
        {subtitle ? (
          <p
            className="truncate text-xs font-medium mt-0.5"
            style={{ color: theme.textMuted }}
          >
            {subtitle}
          </p>
        ) : null}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {onRestart ? (
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            aria-label="Restart level"
            className="flex h-11 w-11 items-center justify-center rounded-xl border transition-transform active:scale-95"
            style={{
              backgroundColor: theme.surface,
              borderColor: theme.surfaceBorder,
              color: theme.textPrimary,
            }}
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        ) : null}

        {onPause ? (
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            aria-label="Pause game"
            className="flex h-11 w-11 items-center justify-center rounded-xl border transition-transform active:scale-95"
            style={{
              backgroundColor: theme.surface,
              borderColor: theme.surfaceBorder,
              color: theme.textPrimary,
            }}
          >
            <Pause className="h-4 w-4" />
          </button>
        ) : null}

        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          aria-label={muted ? 'Unmute sound' : 'Mute sound'}
          aria-pressed={muted}
          className="flex h-11 w-11 items-center justify-center rounded-xl border transition-transform active:scale-95"
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.surfaceBorder,
            color: muted ? theme.textMuted : theme.accent,
          }}
        >
          {muted ? (
            <VolumeX className="h-5 w-5" />
          ) : (
            <Volume2 className="h-5 w-5" />
          )}
        </button>
      </div>
    </div>
  );
}
