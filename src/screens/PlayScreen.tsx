import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Flame,
  Layers,
  Lightbulb,
  RotateCcw,
  Snowflake,
  Sparkles,
  Undo2,
} from 'lucide-react';
import { EquipmentGuideModal } from '../components/EquipmentGuideModal';
import { FestivalCharacter } from '../components/FestivalCharacters';
import { VaultModal } from '../components/LobbyModals';
import { PostcardModal } from '../components/PostcardModal';
import { StarRatingRow } from '../components/StarRatingRow';
import { TopBar } from '../components/TopBar';
import { TutorialHand } from '../components/TutorialHand';
import {
  getCharacterDialogue,
  getCharacterForWorld,
  resolveCharacterMood,
} from '../engine/characters';
import { computeBoardLayout } from '../engine/canvasRenderer';
import {
  formatDateKey,
  formatDisplayDate,
  getDailyStreakInfo,
} from '../engine/dailyPuzzle';
import { PUZZLE_EQUIPMENT } from '../engine/equipment';
import { getVaultBadges } from '../engine/lobby';
import { formatTimer } from '../engine/scoring';
import type { PostcardArtStyle } from '../engine/postcardArt';
import { getStageTutorialConfig } from '../engine/stageTutorial';
import { TUTORIAL_STEPS, type TutorialStep } from '../engine/tutorial';
import type {
  BeamSegment,
  LanternSkinId,
  LevelDefinition,
  SavedProgress,
  ToolId,
  ToolInventory,
} from '../engine/types';
import { LEVELS } from '../levels/levels';
import { getWorldInfo } from '../levels/worlds';
import type { WorldTheme } from '../styles/theme';

interface PlayScreenProps {
  level: LevelDefinition;
  theme: WorldTheme;
  progress: SavedProgress;
  muted: boolean;
  paused: boolean;
  completed: boolean;
  beamSegments?: readonly BeamSegment[];
  moves: number;
  elapsedSeconds: number;
  litTargets: number;
  totalTargets: number;
  hasGates?: boolean;
  gateOpen?: boolean;
  beatPhase?: number;
  sandhiLitCount?: number;
  canUndo: boolean;
  freeUndoRemaining: number;
  toolInventory: ToolInventory;
  freezeSecondsRemaining: number;
  hintActive: boolean;
  hintAvailable: boolean;
  earnedStars: number;
  bestMoves?: number;
  hasNextLevel: boolean;
  tutorialStep?: TutorialStep | null;
  stageDemoActive?: boolean;
  stageDemoAvailable?: boolean;
  stageDemoPlaying?: boolean;
  reducedMotion?: boolean;
  onBack: () => void;
  onToggleMute: () => void;
  onUndo: () => void;
  onHint: () => void;
  onUseSparkHint: () => void;
  onUseTimeFreeze: () => void;
  onUseExtraUndo: () => void;
  onUnlockSkin: (skinId: LanternSkinId) => void;
  onEquipSkin: (skinId: LanternSkinId) => void;
  onCraftTool: (toolId: ToolId) => void;
  onRestart: () => void;
  onTogglePause: () => void;
  onNextLevel: () => void;
  onOpenWorlds: () => void;
  onGoTitle: () => void;
  onSkipTutorial?: () => void;
  onReplayTutorial?: () => void;
  onFinishTutorial?: () => void;
  onWatchStageDemo?: () => void;
  onDismissStageDemo?: () => void;
  onOpenStageDemo?: () => void;
  onSavePostcard?: (style: PostcardArtStyle) => void;
}

export function PlayScreen({
  level,
  theme,
  progress,
  muted,
  paused,
  completed,
  beamSegments = [],
  moves,
  elapsedSeconds,
  litTargets,
  totalTargets,
  hasGates = false,
  gateOpen = true,
  beatPhase = 0,
  sandhiLitCount = 0,
  canUndo,
  freeUndoRemaining,
  toolInventory,
  freezeSecondsRemaining,
  hintActive,
  hintAvailable,
  earnedStars,
  bestMoves,
  hasNextLevel,
  tutorialStep = null,
  stageDemoActive = false,
  stageDemoAvailable = false,
  stageDemoPlaying = false,
  reducedMotion = false,
  onBack,
  onToggleMute,
  onUndo,
  onHint,
  onUseSparkHint,
  onUseTimeFreeze,
  onUseExtraUndo,
  onUnlockSkin,
  onEquipSkin,
  onCraftTool,
  onRestart,
  onTogglePause,
  onNextLevel,
  onOpenWorlds,
  onGoTitle,
  onSkipTutorial,
  onReplayTutorial,
  onFinishTutorial,
  onWatchStageDemo,
  onDismissStageDemo,
  onOpenStageDemo,
  onSavePostcard,
}: PlayScreenProps) {
  const world = getWorldInfo(level.worldId);
  const companion = getCharacterForWorld(level.worldId);
  const companionMood = resolveCharacterMood({ completed, hintActive });
  const companionLine = getCharacterDialogue(companion.id, companionMood, level.number);
  const formattedTime = formatTimer(elapsedSeconds);
  const isTutorial = tutorialStep !== null;
  const activeStepMeta =
    tutorialStep && tutorialStep !== 'complete'
      ? TUTORIAL_STEPS[tutorialStep]
      : null;
  const stageDemoConfig = useMemo(
    () => (!isTutorial ? getStageTutorialConfig(level) : null),
    [isTutorial, level],
  );
  const [postcardOpen, setPostcardOpen] = useState(false);
  const [vaultOpen, setVaultOpen] = useState(false);
  const [equipmentOpen, setEquipmentOpen] = useState(false);
  const vaultBadges = getVaultBadges(progress, LEVELS);
  const isDaily = Boolean(level.isDaily);
  const dailyDateKey = level.dailyDateKey ?? formatDateKey();
  const dailyDisplayDate = formatDisplayDate(dailyDateKey);
  const dailyStreak = getDailyStreakInfo(progress, dailyDateKey);

  useEffect(() => {
    if (!completed) {
      setPostcardOpen(false);
    }
  }, [completed, level.id]);

  useEffect(() => {
    if (!paused) {
      setVaultOpen(false);
    }
  }, [paused]);

  const undoBtnRef = useRef<HTMLButtonElement | null>(null);
  const hintBtnRef = useRef<HTMLButtonElement | null>(null);
  const [handPos, setHandPos] = useState<{
    x: number;
    y: number;
    dir: 'up' | 'down';
  } | null>(null);

  const demoCol =
    stageDemoActive && stageDemoConfig && !completed
      ? stageDemoConfig.targetCoord.col
      : null;
  const demoRow =
    stageDemoActive && stageDemoConfig && !completed
      ? stageDemoConfig.targetCoord.row
      : null;

  useEffect(() => {
    const tutorialCoord = activeStepMeta?.coord ?? null;
    const coordCol = tutorialCoord?.col ?? demoCol;
    const coordRow = tutorialCoord?.row ?? demoRow;

    if ((!activeStepMeta && coordCol === null) || paused) {
      setHandPos((prev) => (prev === null ? prev : null));
      return;
    }

    const updateIfChanged = (next: { x: number; y: number; dir: 'up' | 'down' }) => {
      setHandPos((prev) =>
        prev &&
        Math.abs(prev.x - next.x) < 0.5 &&
        Math.abs(prev.y - next.y) < 0.5 &&
        prev.dir === next.dir
          ? prev
          : next,
      );
    };

    const computePos = () => {
      if (coordCol !== null && coordRow !== null) {
        const layout = computeBoardLayout(
          window.innerWidth,
          window.innerHeight,
          level.cols,
          level.rows,
        );
        updateIfChanged({
          x: layout.originX + (coordCol + 0.5) * layout.tileSize,
          y: layout.originY + (coordRow + 0.5) * layout.tileSize,
          dir: 'up',
        });
        return;
      }
      if (!activeStepMeta) return;
      const targetEl =
        activeStepMeta.target === 'undo'
          ? undoBtnRef.current
          : hintBtnRef.current;
      if (targetEl) {
        const rect = targetEl.getBoundingClientRect();
        updateIfChanged({
          x: rect.left + rect.width / 2,
          y: rect.top + 8,
          dir: 'down',
        });
      }
    };

    computePos();
    const timer = window.setTimeout(computePos, 40);
    window.addEventListener('resize', computePos);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('resize', computePos);
    };
  }, [
    activeStepMeta,
    demoCol,
    demoRow,
    level.cols,
    level.rows,
    paused,
  ]);

  const hasAnyUndoCharge = freeUndoRemaining > 0 || toolInventory.extraUndo > 0;
  const undoDisabled = isTutorial
    ? tutorialStep !== 'undo' || paused
    : !canUndo || !hasAnyUndoCharge || paused || completed;
  const hintDisabled = isTutorial
    ? tutorialStep !== 'hint' || paused
    : !hintAvailable || paused || completed;
  const resetDisabled = isTutorial ? true : paused || completed;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between">
      {/* Top HUD zone: Level Name, Pause, Mute + slim live metrics row */}
      <div className="flex flex-col gap-2">
        <TopBar
          title={isTutorial ? 'How to Play' : level.title}
          subtitle={
            isTutorial
              ? 'Interactive Demo'
              : isDaily
                ? `Daily · ${dailyDisplayDate} · ${world.name}`
                : level.sceneTheme
                  ? `${world.name} · Stage ${level.number} · ${level.sceneTheme}`
                  : `${world.name} · Stage ${level.number}`
          }
          theme={theme}
          muted={muted}
          onBack={onBack}
          backLabel={
            isTutorial
              ? 'Exit tutorial'
              : isDaily
                ? 'Back to lobby'
                : 'Back to stages'
          }
          onToggleMute={onToggleMute}
          onPause={isTutorial ? undefined : onTogglePause}
        />

        {isTutorial && activeStepMeta ? (
          <div
            data-testid="tutorial-banner"
            className="pointer-events-auto safe-px mx-auto flex w-full max-w-md flex-col items-center gap-2 pt-1"
          >
            <p
              className="text-center text-sm font-semibold tracking-wide"
              style={{ color: theme.textPrimary }}
            >
              <span
                className="tabular-nums mr-2"
                style={{ color: theme.accent }}
              >
                {activeStepMeta.number}/{activeStepMeta.total}
              </span>
              {activeStepMeta.label}
            </p>
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={onReplayTutorial}
                className="h-9 px-3 text-xs font-semibold tracking-wider uppercase transition-opacity hover:opacity-100 active:scale-95"
                style={{ color: theme.textSecondary }}
              >
                Replay
              </button>
              <span aria-hidden="true" style={{ color: theme.textMuted }}>
                ·
              </span>
              <button
                type="button"
                onClick={onSkipTutorial}
                className="h-9 px-3 text-xs font-semibold tracking-wider uppercase transition-opacity hover:opacity-100 active:scale-95"
                style={{ color: theme.accent }}
              >
                Skip
              </button>
            </div>
          </div>
        ) : !isTutorial ? (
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
                style={{
                  color:
                    freezeSecondsRemaining > 0 ? '#7CE0F4' : theme.textPrimary,
                }}
              >
                {freezeSecondsRemaining > 0
                  ? `${formattedTime} · Frozen ${freezeSecondsRemaining}s`
                  : formattedTime}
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
            {stageDemoAvailable && !stageDemoActive && !completed && onOpenStageDemo ? (
              <>
                <span aria-hidden="true" style={{ color: theme.textMuted }}>
                  ·
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onOpenStageDemo();
                  }}
                  aria-label="Show stage 1 demo"
                  className="pointer-events-auto font-semibold underline-offset-2 hover:underline"
                  style={{ color: theme.accent }}
                >
                  Demo
                </button>
              </>
            ) : null}
          </div>
        ) : null}

        {/* Stage 1 Demo Guide Banner — shown ONLY on Level 1 of the three festival worlds */}
        {stageDemoActive && stageDemoConfig && !completed && !paused ? (
          <div
            data-testid="stage1-demo-banner"
            className="pointer-events-auto safe-px mx-auto flex w-full max-w-md items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5"
            style={{
              backgroundColor: theme.surfaceElevated,
              borderColor: theme.accent,
            }}
          >
            <div className="min-w-0 flex-1">
              <p
                className="text-xs font-semibold tracking-wide"
                style={{ color: theme.accent }}
              >
                {stageDemoPlaying ? 'Demo Preview · Watch the beam' : stageDemoConfig.headline}
              </p>
              <p
                className="mt-0.5 text-xs leading-snug"
                style={{ color: theme.textPrimary }}
              >
                {stageDemoPlaying
                  ? 'Tap the glowing mirror yourself to solve this stage.'
                  : stageDemoConfig.instruction}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              {onWatchStageDemo ? (
                <button
                  type="button"
                  disabled={stageDemoPlaying}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onWatchStageDemo();
                  }}
                  className="h-9 rounded-xl px-3 text-xs font-semibold whitespace-nowrap shrink-0 transition-transform active:scale-95 disabled:opacity-55"
                  style={{
                    backgroundColor: theme.accent,
                    color: theme.accentContrast,
                  }}
                >
                  {stageDemoPlaying ? 'Showing...' : 'Watch Demo'}
                </button>
              ) : null}
              {onDismissStageDemo ? (
                <button
                  type="button"
                  aria-label="Skip stage demo"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onDismissStageDemo();
                  }}
                  className="h-9 rounded-xl border px-2.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-transform active:scale-95"
                  style={{
                    backgroundColor: theme.surface,
                    borderColor: theme.surfaceBorder,
                    color: theme.textSecondary,
                  }}
                >
                  Skip
                </button>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>

      {/* Animated pointing hand cue for interactive tutorial or Stage 1 demo */}
      {((isTutorial && activeStepMeta) || (stageDemoActive && stageDemoConfig && !completed)) &&
      handPos &&
      !paused ? (
        <TutorialHand
          x={handPos.x}
          y={handPos.y}
          accentColor={theme.accent}
          reducedMotion={reducedMotion}
          pointDirection={handPos.dir}
        />
      ) : null}

      {/* Bottom Action Dock: optional companion hint whisper + Undo, Hint, Reset */}
      <div className="safe-pb safe-px flex w-full flex-col items-center gap-2">
        {!isTutorial && !paused && !completed && hintActive ? (
          <div
            data-testid="companion-hint-whisper"
            className="pointer-events-none flex max-w-xs items-center gap-2 rounded-2xl border px-3 py-1.5"
            style={{
              backgroundColor: theme.surfaceElevated,
              borderColor: theme.accent,
            }}
          >
            <FestivalCharacter
              characterId={companion.id}
              mood="hint"
              variant="avatar"
              reducedMotion={reducedMotion}
              className="h-14 w-14 shrink-0"
            />
            <div className="min-w-0 text-left">
              <p
                className="text-[10px] font-bold uppercase tracking-wider"
                style={{ color: theme.accent }}
              >
                {companion.name}
              </p>
              <p
                className="text-xs font-medium leading-snug"
                style={{ color: theme.textPrimary }}
              >
                {companionLine}
              </p>
            </div>
          </div>
        ) : null}

        {!isTutorial ? (
          <div
            aria-label="Power tools"
            className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 sm:gap-2"
          >
            <button
              type="button"
              disabled={!hintAvailable || toolInventory.sparkHint <= 0 || paused || completed}
              onClick={(e) => {
                e.currentTarget.blur();
                onUseSparkHint();
              }}
              aria-label={`Use Spark Hint (${toolInventory.sparkHint} left)`}
              className="flex h-10 items-center gap-1.5 rounded-xl border px-2.5 sm:px-3 text-[11px] font-semibold tracking-wide whitespace-nowrap shrink-0 tabular-nums transition-transform active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
              style={{
                backgroundColor: theme.surface,
                borderColor: theme.surfaceBorderStrong,
                color: '#F7C65E',
              }}
            >
              <Sparkles className="h-3.5 w-3.5 shrink-0" />
              <span>Spark Hint ({toolInventory.sparkHint})</span>
            </button>

            <button
              type="button"
              disabled={toolInventory.timeFreeze <= 0 || freezeSecondsRemaining > 0 || paused || completed}
              onClick={(e) => {
                e.currentTarget.blur();
                onUseTimeFreeze();
              }}
              aria-label={`Use Time Freeze (${toolInventory.timeFreeze} left)`}
              className="flex h-10 items-center gap-1.5 rounded-xl border px-2.5 sm:px-3 text-[11px] font-semibold tracking-wide whitespace-nowrap shrink-0 tabular-nums transition-transform active:scale-95 disabled:cursor-not-allowed disabled:opacity-45"
              style={{
                backgroundColor:
                  freezeSecondsRemaining > 0 ? 'rgba(124, 224, 244, 0.16)' : theme.surface,
                borderColor:
                  freezeSecondsRemaining > 0 ? '#7CE0F4' : theme.surfaceBorderStrong,
                color: '#7CE0F4',
              }}
            >
              <Snowflake className="h-3.5 w-3.5 shrink-0" />
              <span>
                {freezeSecondsRemaining > 0
                  ? `Frozen ${freezeSecondsRemaining}s`
                  : `Freeze (${toolInventory.timeFreeze})`}
              </span>
            </button>

            <button
              type="button"
              disabled={!canUndo || toolInventory.extraUndo <= 0 || paused || completed}
              onClick={(e) => {
                e.currentTarget.blur();
                onUseExtraUndo();
              }}
              aria-label={`Use Extra Undo (${toolInventory.extraUndo} left)`}
              className="flex h-10 items-center gap-1.5 rounded-xl border px-2.5 sm:px-3 text-[11px] font-semibold tracking-wide whitespace-nowrap shrink-0 tabular-nums transition-transform active:scale-95 disabled:cursor-not-allowed disabled:opacity-40"
              style={{
                backgroundColor: theme.surface,
                borderColor: theme.surfaceBorderStrong,
                color: '#F29D74',
              }}
            >
              <Undo2 className="h-3.5 w-3.5 shrink-0" />
              <span>Extra Undo ({toolInventory.extraUndo})</span>
            </button>
          </div>
        ) : null}

        <div className="pointer-events-auto flex items-center gap-2.5">
          <button
            ref={undoBtnRef}
            type="button"
            disabled={undoDisabled}
            onClick={(e) => {
              e.currentTarget.blur();
              onUndo();
            }}
            aria-label="Undo last move"
            className="flex h-11 min-w-[88px] items-center justify-center gap-2 rounded-xl border px-4 text-xs font-semibold tracking-wide transition-transform active:scale-95 disabled:cursor-not-allowed disabled:opacity-45"
            style={{
              backgroundColor:
                tutorialStep === 'undo' ? theme.accent : theme.surface,
              borderColor:
                tutorialStep === 'undo' ? theme.accent : theme.surfaceBorder,
              color:
                tutorialStep === 'undo'
                  ? theme.accentContrast
                  : theme.textPrimary,
            }}
          >
            <Undo2 className="h-4 w-4" />
            <span>
              {!isTutorial && freeUndoRemaining === 0 && toolInventory.extraUndo > 0
                ? 'Undo (+1)'
                : 'Undo'}
            </span>
          </button>

          <button
            ref={hintBtnRef}
            type="button"
            disabled={hintDisabled}
            onClick={(e) => {
              e.currentTarget.blur();
              onHint();
            }}
            aria-label="Show hint"
            aria-pressed={hintActive}
            className="flex h-11 min-w-[88px] items-center justify-center gap-2 rounded-xl border px-4 text-xs font-semibold tracking-wide transition-transform active:scale-95 disabled:cursor-not-allowed disabled:opacity-45"
            style={{
              backgroundColor:
                hintActive || tutorialStep === 'hint'
                  ? theme.accent
                  : theme.surface,
              borderColor:
                hintActive || tutorialStep === 'hint'
                  ? theme.accent
                  : theme.surfaceBorderStrong,
              color:
                hintActive || tutorialStep === 'hint'
                  ? theme.accentContrast
                  : theme.accent,
            }}
          >
            <Lightbulb className="h-4 w-4" />
            <span>Hint</span>
          </button>

          <button
            type="button"
            disabled={resetDisabled}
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
                onClick={() => setVaultOpen(true)}
                className="h-11 w-full rounded-xl border text-sm font-medium transition-transform active:scale-[0.98]"
                style={{
                  backgroundColor: theme.surface,
                  borderColor: theme.accent,
                  color: theme.accent,
                }}
              >
                Star Vault
              </button>
              <button
                type="button"
                onClick={() => setEquipmentOpen(true)}
                className="h-11 w-full rounded-xl border text-sm font-medium transition-transform active:scale-[0.98]"
                style={{
                  backgroundColor: theme.surface,
                  borderColor: theme.surfaceBorderStrong,
                  color: theme.textPrimary,
                }}
              >
                Equipment Guide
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

      {paused && !completed && vaultOpen ? (
        <VaultModal
          theme={theme}
          badges={vaultBadges}
          progress={progress}
          onUnlockSkin={onUnlockSkin}
          onEquipSkin={onEquipSkin}
          onCraftTool={onCraftTool}
          onClose={() => setVaultOpen(false)}
        />
      ) : null}

      {/* Level-Complete Popup with 3-Star Rating */}
      {completed ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Level complete"
          className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(6, 4, 8, 0.72)' }}
        >
          <div
            className="flex max-h-[92dvh] w-full max-w-xs flex-col gap-4 overflow-y-auto rounded-2xl border p-5 text-center sm:gap-5 sm:p-6"
            style={{
              backgroundColor: theme.surfaceElevated,
              borderColor: theme.accent,
            }}
          >
            <div className="flex flex-col items-center gap-2">
              <FestivalCharacter
                characterId={companion.id}
                mood="happy"
                variant="portrait"
                reducedMotion={reducedMotion}
                className="aspect-[3/4] h-28 w-[84px] sm:h-34 sm:w-[102px]"
              />
              <h2
                className="font-display text-2xl font-semibold tracking-wider"
                style={{ color: theme.textPrimary }}
              >
                {isDaily
                  ? 'Daily Solved'
                  : level.isSandhiFinale
                    ? 'Sandhi Puja'
                    : level.isTreeStarFinale
                      ? 'Tree Star Lit'
                      : 'Lamp Lit'}
              </h2>
              <p className="text-xs" style={{ color: theme.accent }}>
                {isDaily
                  ? `${dailyDisplayDate} · ${world.name} · ${level.title}`
                  : level.isSandhiFinale
                    ? `${sandhiLitCount}/108 lamps lit`
                    : level.isTreeStarFinale
                      ? 'The snowy village glows golden'
                      : `${world.name} · ${level.title}`}
              </p>
              <p
                className="mt-0.5 text-xs italic"
                style={{ color: theme.textSecondary }}
              >
                “{companionLine}” — {companion.name}
              </p>
            </div>

            <div className="flex flex-col items-center gap-1.5">
              <StarRatingRow
                stars={earnedStars}
                accentColor={theme.accent}
                emptyStrokeColor={theme.surfaceBorderStrong}
                emptyFillColor={theme.surface}
                size={34}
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

            {isDaily ? (
              <div
                data-testid="daily-streak-banner"
                className="flex items-center justify-between rounded-xl border px-3 py-2 text-xs tabular-nums"
                style={{
                  backgroundColor: theme.surface,
                  borderColor: theme.accent,
                }}
              >
                <span
                  className="inline-flex items-center gap-1.5 font-semibold"
                  style={{ color: theme.accent }}
                >
                  <Flame className="h-4 w-4 fill-current shrink-0" />
                  <span>{dailyStreak.currentStreak}-Day Streak</span>
                </span>
                <span style={{ color: theme.textSecondary }}>
                  Best {dailyStreak.bestStreak}d
                </span>
              </div>
            ) : null}

            <div
              className="grid grid-cols-3 border-y py-2.5 text-center tabular-nums"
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

            <div className="flex flex-col gap-2">
              {hasNextLevel ? (
                <button
                  type="button"
                  data-start="true"
                  onClick={onNextLevel}
                  className="h-11 w-full rounded-xl text-sm font-semibold transition-transform active:scale-[0.98]"
                  style={{
                    backgroundColor: theme.accent,
                    color: theme.accentContrast,
                  }}
                >
                  Next Stage
                </button>
              ) : isDaily ? (
                <button
                  type="button"
                  data-start="true"
                  onClick={onGoTitle}
                  className="h-11 w-full rounded-xl text-sm font-semibold transition-transform active:scale-[0.98]"
                  style={{
                    backgroundColor: theme.accent,
                    color: theme.accentContrast,
                  }}
                >
                  Back to Lobby
                </button>
              ) : (
                <button
                  type="button"
                  data-start="true"
                  onClick={onOpenWorlds}
                  className="h-11 w-full rounded-xl text-sm font-semibold transition-transform active:scale-[0.98]"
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
                onClick={() => setPostcardOpen(true)}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border text-sm font-medium transition-transform active:scale-[0.98]"
                style={{
                  backgroundColor: theme.surface,
                  borderColor: theme.accent,
                  color: theme.accent,
                }}
              >
                <Sparkles size={15} />
                <span>Beam Art Postcard</span>
              </button>
              <div className={isDaily ? 'flex' : 'grid grid-cols-2 gap-2'}>
                <button
                  type="button"
                  onClick={onRestart}
                  className="h-10 w-full rounded-xl border text-sm font-medium whitespace-nowrap transition-transform active:scale-[0.98]"
                  style={{
                    backgroundColor: theme.surface,
                    borderColor: theme.surfaceBorder,
                    color: theme.textPrimary,
                  }}
                >
                  Replay
                </button>
                {!isDaily ? (
                  <button
                    type="button"
                    onClick={onBack}
                    aria-label="Back to stages"
                    className="flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border text-sm font-medium whitespace-nowrap transition-transform active:scale-[0.98]"
                    style={{
                      backgroundColor: theme.surface,
                      borderColor: theme.surfaceBorderStrong,
                      color: theme.textSecondary,
                    }}
                  >
                    <ArrowLeft className="h-4 w-4 shrink-0" />
                    <span>Stages</span>
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <PostcardModal
        open={completed && postcardOpen}
        level={level}
        worldName={world.name}
        guideName={companion.name}
        theme={theme}
        beamSegments={beamSegments}
        stars={earnedStars}
        moves={moves}
        elapsedSeconds={elapsedSeconds}
        onSaveToVault={onSavePostcard}
        onClose={() => setPostcardOpen(false)}
      />
      {/* Interactive Tutorial Complete modal */}
      {tutorialStep === 'complete' ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Tutorial complete"
          className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center p-5"
          style={{ backgroundColor: 'rgba(6, 4, 8, 0.68)' }}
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
                Ready to Play
              </h2>
              <p className="mt-1 text-xs" style={{ color: theme.accent }}>
                Rotate mirrors · Undo · Hint
              </p>
              <div
                className="mt-3 rounded-xl border p-2.5 text-left"
                style={{
                  backgroundColor: theme.surface,
                  borderColor: theme.surfaceBorder,
                }}
              >
                <p
                  className="text-[10px] font-bold uppercase tracking-wider"
                  style={{ color: theme.accent }}
                >
                  Equipment Ahead
                </p>
                <p
                  className="mt-1 text-[11px] leading-relaxed"
                  style={{ color: theme.textSecondary }}
                >
                  {PUZZLE_EQUIPMENT.map((item) => item.name).join(' · ')}
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                data-start="true"
                onClick={onFinishTutorial}
                className="h-12 w-full rounded-xl text-sm font-semibold transition-transform active:scale-[0.98]"
                style={{
                  backgroundColor: theme.accent,
                  color: theme.accentContrast,
                }}
              >
                Start Playing
              </button>
              <button
                type="button"
                onClick={() => setEquipmentOpen(true)}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border text-sm font-medium transition-transform active:scale-[0.98]"
                style={{
                  backgroundColor: theme.surface,
                  borderColor: theme.accent,
                  color: theme.accent,
                }}
              >
                <Layers className="h-4 w-4" />
                <span>View Equipment Guide</span>
              </button>
              <button
                type="button"
                onClick={onReplayTutorial}
                className="h-11 w-full rounded-xl border text-sm font-medium transition-transform active:scale-[0.98]"
                style={{
                  backgroundColor: theme.surface,
                  borderColor: theme.surfaceBorder,
                  color: theme.textPrimary,
                }}
              >
                Replay Tutorial
              </button>
              <button
                type="button"
                onClick={onBack}
                aria-label="Back to lobby"
                className="flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border text-sm font-medium transition-transform active:scale-[0.98]"
                style={{
                  backgroundColor: theme.surface,
                  borderColor: theme.surfaceBorderStrong,
                  color: theme.textSecondary,
                }}
              >
                <ArrowLeft className="h-4 w-4 shrink-0" />
                <span>Back to Lobby</span>
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {equipmentOpen ? (
        <EquipmentGuideModal
          theme={theme}
          onClose={() => setEquipmentOpen(false)}
        />
      ) : null}
    </div>
  );
}
