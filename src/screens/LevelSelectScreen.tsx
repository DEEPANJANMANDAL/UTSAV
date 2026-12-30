import { useState } from 'react';
import { Layers, Lock, Play } from 'lucide-react';
import { EquipmentGuideModal } from '../components/EquipmentGuideModal';
import { StarRatingRow } from '../components/StarRatingRow';
import { TopBar } from '../components/TopBar';
import { WorldGlyph } from '../components/WorldGlyph';
import { isLevelUnlocked, sumStarsForWorld } from '../engine/navigation';
import type { LevelDefinition } from '../engine/types';
import { getWorldInfo } from '../levels/worlds';
import type { WorldId, WorldTheme } from '../styles/theme';

interface LevelSelectScreenProps {
  worldId: WorldId;
  levels: LevelDefinition[];
  theme: WorldTheme;
  completedLevelIds: readonly string[];
  unlockedLevelIds: readonly string[];
  bestStarsByLevel: Record<string, number>;
  muted: boolean;
  onSelectLevel: (level: LevelDefinition) => void;
  onBack: () => void;
  onToggleMute: () => void;
}

export function LevelSelectScreen({
  worldId,
  levels,
  theme,
  completedLevelIds,
  unlockedLevelIds,
  bestStarsByLevel,
  muted,
  onSelectLevel,
  onBack,
  onToggleMute,
}: LevelSelectScreenProps) {
  const [equipmentOpen, setEquipmentOpen] = useState(false);
  const world = getWorldInfo(worldId);
  const starTotals = sumStarsForWorld(levels, bestStarsByLevel);

  return (
    <main className="relative z-10 flex h-full w-full flex-col">
      <TopBar
        title={world.name}
        subtitle={world.subtitle}
        theme={theme}
        muted={muted}
        onBack={onBack}
        backLabel="Back to worlds"
        onToggleMute={onToggleMute}
      />

      <div className="safe-px safe-pb mx-auto flex w-full max-w-2xl flex-1 flex-col justify-start overflow-y-auto py-5">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-4 min-w-0">
            <WorldGlyph
              worldId={worldId}
              color={theme.accent}
              secondaryColor={theme.secondaryAccent}
              size={42}
            />
            <div className="min-w-0">
              <p
                className="text-sm leading-relaxed"
                style={{ color: theme.textSecondary }}
              >
                {world.tagline}
              </p>
              <p
                className="mt-1 text-xs tabular-nums"
                style={{ color: theme.textMuted }}
              >
                {levels.length} stages ·{' '}
                <span style={{ color: theme.accent }}>
                  {starTotals.earned}/{starTotals.max} stars
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setEquipmentOpen(true)}
            className="flex h-10 shrink-0 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold whitespace-nowrap transition-transform active:scale-95"
            style={{
              backgroundColor: theme.surfaceElevated,
              borderColor: theme.accent,
              color: theme.accent,
            }}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>Equipment</span>
          </button>
        </div>

        <div className="flex flex-col gap-3">
          {levels.map((level) => {
            const unlocked = isLevelUnlocked(
              level,
              levels,
              completedLevelIds,
              unlockedLevelIds,
            );
            const completed = completedLevelIds.includes(level.id);
            const stars = bestStarsByLevel[level.id] ?? (completed ? 1 : 0);

            return (
              <button
                key={level.id}
                type="button"
                disabled={!unlocked}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onSelectLevel(level);
                }}
                aria-label={
                  unlocked
                    ? `Start stage ${level.number}: ${level.title}`
                    : `Stage ${level.number}: ${level.title} (locked)`
                }
                className="flex min-h-[76px] w-full items-center justify-between gap-4 rounded-2xl border px-5 py-4 text-left transition-transform active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-55"
                style={{
                  backgroundColor: theme.surfaceElevated,
                  borderColor: completed
                    ? theme.accent
                    : unlocked
                      ? theme.surfaceBorderStrong
                      : theme.surfaceBorder,
                }}
              >
                <div className="flex items-center gap-4 min-w-0">
                  <span
                    className="font-display tabular-nums flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border text-lg font-semibold"
                    style={{
                      backgroundColor: completed
                        ? theme.accent
                        : theme.accentSoft,
                      borderColor: unlocked
                        ? theme.surfaceBorderStrong
                        : theme.surfaceBorder,
                      color: completed ? theme.accentContrast : theme.accent,
                    }}
                  >
                    {level.number}
                  </span>
                  <div className="min-w-0">
                    <h3
                      className="truncate text-base font-semibold"
                      style={{ color: theme.textPrimary }}
                    >
                      {level.title}
                    </h3>
                    <p
                      className="truncate text-xs mt-0.5 tabular-nums"
                      style={{ color: theme.textMuted }}
                    >
                      {completed
                        ? `${stars}/3 stars · Par ${level.parMoves} moves`
                        : unlocked
                          ? level.sceneTheme
                            ? `${level.sceneTheme} · ${level.subtitle}`
                            : level.subtitle
                          : level.sceneTheme
                            ? `${level.sceneTheme} · Clear previous stage`
                            : 'Complete the previous stage to unlock'}
                    </p>
                  </div>
                </div>

                <span
                  className="flex shrink-0 items-center justify-center"
                  style={{
                    color: completed
                      ? theme.accent
                      : unlocked
                        ? theme.textPrimary
                        : theme.textMuted,
                  }}
                >
                  {completed ? (
                    <StarRatingRow
                      stars={stars}
                      accentColor={theme.accent}
                      emptyStrokeColor={theme.surfaceBorderStrong}
                      emptyFillColor={theme.surface}
                      size={18}
                    />
                  ) : unlocked ? (
                    <Play className="h-5 w-5" />
                  ) : (
                    <Lock className="h-4 w-4" />
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {equipmentOpen ? (
        <EquipmentGuideModal
          theme={theme}
          onClose={() => setEquipmentOpen(false)}
        />
      ) : null}
    </main>
  );
}
