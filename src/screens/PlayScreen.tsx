import { Lightbulb, RotateCcw, Undo2 } from 'lucide-react';
import { StarRatingRow } from '../components/StarRatingRow';
import { TopBar } from '../components/TopBar';
import { formatTimer } from '../engine/scoring';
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
  elapsedSeconds: number;
  litTargets: number;
  totalTargets: number;
  hasGates?: boolean;
  gateOpen?: boolean;
  beatPhase?: number;
  sandhiLitCount?: number;
  canUndo: boolean;
  hintActive: boolean;
  hintAvailable: boolean;
  earnedStars: number;
  bestMoves?: number;
  hasNextLevel: boolean;
  onBack: () => void;
  onToggleMute: () => void;
  onUndo: () => void;
  onHint: () => void;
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
  elapsedSeconds,
  litTargets,
  totalTargets,
  hasGates = false,
  gateOpen = true,
  beatPhase = 0,
  sandhiLitCount = 0,
  canUndo,
  hintActive,
  hintAvailable,
  earnedStars,
  bestMoves,
  hasNextLevel,
  onBack,
  onToggleMute,
  onUndo,
  onHint,
  onRestart,
  onTogglePause,
  onNextLevel,
  onOpenWorlds,
  onGoTitle,
}: PlayScreenProps) {
  const world = getWorldInfo(level.worldId);
  const formattedTime = formatTimer(elapsedSeconds);

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between">
      {/* Top HUD zone: Level Name, Pause, Mute + slim live metrics row */}
      <div className="flex flex-col gap-2">
        <TopBar
          title={level.title}
          subtitle={`${world.name} · Stage ${level.number}`}
          theme={theme}
          muted={muted}
          onBack={onBack}
          backLabel="Back to stages"
          onToggleMute={onToggleMute}
          onPause={onTogglePause}
        />

        <div
          aria-label="Level status"
          className="safe-px flex w-full items-center justify-center gap-3 text-xs font-medium tabular-nums"
          style={{ color: theme.textSecondary }}
        >
          <span>
            Moves{' '}
            <strong
              className="font-semibold"
              style={{ color: theme.textPrimary }}
            >
              {moves}
            </strong>
            <span style={{ color: theme.textMuted }}>/{level.parMoves}</span>
          </span>
          <span aria-hidden="true" style={{ color: theme.textMuted }}>
            ·
          </span>
          <span aria-label={`Timer ${formattedTime}`}>
            Time{' '}
            <strong
              className="font-semibold"
              style={{ color: theme.textPrimary }}
            >
              {formattedTime}
            </strong>
          </span>
          <span aria-hidden="true" style={{ color: theme.textMuted }}>
            ·
          </span>
          <span
            style={{
              color:
                theme.id === 'durga-puja'
                  ? theme.secondaryAccent
                  : theme.accent,
            }}
          >
            {litTargets}/{totalTargets} Lit
          </span>
          {hasGates ? (
            <>
              <span aria-hidden="true" style={{ color: theme.textMuted }}>
                ·
              </span>
              <span
                data-testid="dhak-indicator"
                data-gate-open={gateOpen ? 'true' : 'false'}
                className="inline-flex items-center gap-1.5 font-semibold"
                style={{
                  color: gateOpen
                    ? theme.id === 'durga-puja'
                      ? theme.secondaryAccent
                      : theme.accent
                    : theme.textSecondary,
                }}
              >
                <svg
                  width="16"
                  height="12"
                  viewBox="0 0 16 12"
                  fill="none"
                  aria-hidden="true"
                  className="transition-transform duration-150"
                  style={{
                    transform:
                      gateOpen && beatPhase < 0.22 ? 'scale(1.18)' : 'scale(1)',
                  }}
                >
                  <rect
                    x="3"
                    y="2.5"
                    width="10"
                    height="7"
                    rx="2.5"
                    fill={gateOpen ? theme.accent : 'none'}
                    fillOpacity={gateOpen ? 0.25 : 0}
                    stroke="currentColor"
                    strokeWidth="1.4"
                  />
                  <line
                    x1="5.6"
                    y1="2.8"
                    x2="7.2"
                    y2="9.2"
                    stroke="currentColor"
                    strokeWidth="1"
                  />
                  <line
                    x1="10.4"
                    y1="2.8"
                    x2="8.8"
                    y2="9.2"
                    stroke="currentColor"
                    strokeWidth="1"
                  />
                  <line
                    x1="1.2"
                    y1="4"
                    x2="1.2"
                    y2="8"
                    stroke="currentColor"
                    strokeWidth="1.3"
                    strokeLinecap="round"
                    opacity={gateOpen ? 1 : 0.35}
                  />
                  <line
                    x1="14.8"
                    y1="4"
                    x2="14.8"
                    y2="8"
                    stroke="currentColor"
                    strokeWidth="1.3"
                    strokeLinecap="round"
                    opacity={gateOpen ? 1 : 0.35}
                  />
                </svg>
                <span>{gateOpen ? 'Dhak Open' : 'Dhak Closed'}</span>
              </span>
            </>
          ) : null}
        </div>
      </div>

      {/* Bottom Action Dock: Undo, Hint, Reset */}
      <div className="safe-pb safe-px flex w-full items-center justify-center">
        <div className="pointer-events-auto flex items-center gap-2.5">
          <button
            type="button"
            disabled={!canUndo || paused || completed}
            onClick={(e) => {
              e.currentTarget.blur();
              onUndo();
            }}
            aria-label="Undo last move"
            className="flex h-11 min-w-[88px] items-center justify-center gap-2 rounded-xl border px-4 text-xs font-semibold tracking-wide transition-transform active:scale-95 disabled:cursor-not-allowed disabled:opacity-45"
            style={{
              backgroundColor: theme.surface,
              borderColor: theme.surfaceBorder,
              color: theme.textPrimary,
            }}
          >
            <Undo2 className="h-4 w-4" />
            <span>Undo</span>
          </button>

          <button
            type="button"
            disabled={!hintAvailable || paused || completed}
            onClick={(e) => {
              e.currentTarget.blur();
              onHint();
            }}
            aria-label="Show hint"
            aria-pressed={hintActive}
            className="flex h-11 min-w-[88px] items-center justify-center gap-2 rounded-xl border px-4 text-xs font-semibold tracking-wide transition-transform active:scale-95 disabled:cursor-not-allowed disabled:opacity-45"
            style={{
              backgroundColor: hintActive ? theme.accent : theme.surface,
              borderColor: hintActive
                ? theme.accent
                : theme.surfaceBorderStrong,
              color: hintActive ? theme.accentContrast : theme.accent,
            }}
          >
            <Lightbulb className="h-4 w-4" />
            <span>Hint</span>
          </button>

          <button
            type="button"
            disabled={paused || completed}
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            aria-label="Reset level"
            className="flex h-11 min-w-[88px] items-center justify-center gap-2 rounded-xl border px-4 text-xs font-semibold tracking-wide transition-transform active:scale-95 disabled:cursor-not-allowed disabled:opacity-45"
            style={{
              backgroundColor: theme.surface,
              borderColor: theme.surfaceBorder,
              color: theme.textPrimary,
            }}
          >
            <RotateCcw className="h-4 w-4" />
            <span>Reset</span>
          </button>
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
                {level.title} · {formattedTime}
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
                Reset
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

      {/* Level-Complete Popup with 3-Star Rating */}
      {completed ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Level complete"
          className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center p-5"
          style={{ backgroundColor: 'rgba(6, 4, 8, 0.72)' }}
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
                {level.isSandhiFinale
                  ? 'Sandhi Puja'
                  : level.isTreeStarFinale
                    ? 'Tree Star Lit'
                    : 'Lamp Lit'}
              </h2>
              <p className="mt-1 text-xs" style={{ color: theme.accent }}>
                {level.isSandhiFinale
                  ? `${sandhiLitCount}/108 lamps lit`
                  : level.isTreeStarFinale
                    ? 'The snowy village glows golden'
                    : `${world.name} · ${level.title}`}
              </p>
            </div>

            <div className="flex flex-col items-center gap-2">
              <StarRatingRow
                stars={earnedStars}
                accentColor={theme.accent}
                emptyStrokeColor={theme.surfaceBorderStrong}
                emptyFillColor={theme.surface}
                size={38}
                label={`${earnedStars} of 3 stars`}
              />
              <p
                className="text-xs font-medium tabular-nums"
                style={{ color: theme.textSecondary }}
              >
                {earnedStars} of 3 stars
                {earnedStars === 3
                  ? ' · Perfect path'
                  : ` · Par ${level.parMoves} moves`}
              </p>
            </div>

            <div
              className="grid grid-cols-3 border-y py-3 text-center tabular-nums"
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
                  className="font-display mt-0.5 text-xl font-semibold"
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
                  Time
                </p>
                <p
                  className="font-display mt-0.5 text-xl font-semibold"
                  style={{ color: theme.textPrimary }}
                >
                  {formattedTime}
                </p>
              </div>
              <div>
                <p
                  className="text-[11px] uppercase tracking-wider"
                  style={{ color: theme.textMuted }}
                >
                  Best
                </p>
                <p
                  className="font-display mt-0.5 text-xl font-semibold"
                  style={{ color: theme.accent }}
                >
                  {bestMoves ?? moves}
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
