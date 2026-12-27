import { Volume2, VolumeX } from 'lucide-react';
import { TitleEmblem } from '../components/TitleEmblem';
import type { WorldTheme } from '../styles/theme';

interface TitleScreenProps {
  theme: WorldTheme;
  muted: boolean;
  onStart: () => void;
  onOpenWorlds: () => void;
  onOpenSettings: () => void;
  onOpenTutorial: () => void;
  onToggleMute: () => void;
}

export function TitleScreen({
  theme,
  muted,
  onStart,
  onOpenWorlds,
  onOpenSettings,
  onOpenTutorial,
  onToggleMute,
}: TitleScreenProps) {
  return (
    <main className="relative z-10 flex h-full w-full flex-col items-center justify-between safe-pt safe-pb safe-px">
      {/* Subtle corner utility control for sound */}
      <div className="flex w-full max-w-5xl items-center justify-end">
        <button
          type="button"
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

      {/* Centered Emblem Lockup & Primary Menu Actions */}
      <div className="flex w-full max-w-sm flex-col items-center gap-10 py-4">
        <TitleEmblem
          accentColor={theme.accent}
          textColor={theme.textPrimary}
          secondaryColor={theme.secondaryAccent}
        />

        <nav
          aria-label="Main menu"
          className="flex w-full flex-col items-stretch gap-3"
        >
          <button
            type="button"
            data-start="true"
            onClick={(e) => {
              e.currentTarget.blur();
              onStart();
            }}
            className="h-13 w-full rounded-xl px-6 text-base font-semibold tracking-wide transition-transform active:scale-[0.98]"
            style={{
              backgroundColor: theme.accent,
              color: theme.accentContrast,
            }}
          >
            Play
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenWorlds();
            }}
            className="h-12 w-full rounded-xl border px-6 text-sm font-semibold tracking-wide transition-transform active:scale-[0.98]"
            style={{
              backgroundColor: theme.surface,
              borderColor: theme.surfaceBorderStrong,
              color: theme.textPrimary,
            }}
          >
            Worlds
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenSettings();
            }}
            className="h-12 w-full rounded-xl border px-6 text-sm font-medium tracking-wide transition-transform active:scale-[0.98]"
            style={{
              backgroundColor: theme.surface,
              borderColor: theme.surfaceBorder,
              color: theme.textSecondary,
            }}
          >
            Settings
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenTutorial();
            }}
            className="mt-1 h-11 w-full rounded-xl text-xs font-semibold tracking-wider uppercase transition-opacity hover:opacity-100 active:scale-[0.98]"
            style={{ color: theme.accent, opacity: 0.88 }}
          >
            How to Play
          </button>
        </nav>
      </div>

      {/* Single flat, borderless bottom hint */}
      <p
        className="text-center text-xs tracking-wide select-none"
        style={{ color: theme.textMuted }}
      >
        Diwali · Durga Puja · Christmas
      </p>
    </main>
  );
}
