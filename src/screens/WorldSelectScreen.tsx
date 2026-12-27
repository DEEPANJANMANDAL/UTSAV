import { TopBar } from '../components/TopBar';
import { WorldGlyph } from '../components/WorldGlyph';
import {
  countCompletedInWorld,
  sumStarsForWorld,
} from '../engine/navigation';
import { getLevelsForWorld } from '../levels/levels';
import { getWorldsList } from '../levels/worlds';
import { getWorldTheme, type WorldId, type WorldTheme } from '../styles/theme';

interface WorldSelectScreenProps {
  activeWorldId: WorldId;
  theme: WorldTheme;
  completedLevelIds: readonly string[];
  bestStarsByLevel: Record<string, number>;
  muted: boolean;
  onSelectWorld: (worldId: WorldId) => void;
  onBack: () => void;
  onToggleMute: () => void;
}

export function WorldSelectScreen({
  activeWorldId,
  theme,
  completedLevelIds,
  bestStarsByLevel,
  muted,
  onSelectWorld,
  onBack,
  onToggleMute,
}: WorldSelectScreenProps) {
  const worlds = getWorldsList();

  return (
    <main className="relative z-10 flex h-full w-full flex-col">
      <TopBar
        title="Worlds"
        subtitle="Choose a festival"
        theme={theme}
        muted={muted}
        onBack={onBack}
        backLabel="Back to title"
        onToggleMute={onToggleMute}
      />

      <div className="safe-px safe-pb mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center overflow-y-auto py-6">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
          {worlds.map((world) => {
            const worldTheme = getWorldTheme(world.id);
            const worldLevels = getLevelsForWorld(world.id);
            const completed = countCompletedInWorld(
              worldLevels,
              completedLevelIds,
            );
            const stars = sumStarsForWorld(worldLevels, bestStarsByLevel);
            const isSelected = world.id === activeWorldId;

            return (
              <button
                key={world.id}
                type="button"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onSelectWorld(world.id);
                }}
                aria-label={`Open ${world.name} world`}
                className="flex flex-col items-start justify-between gap-6 rounded-2xl border p-6 text-left transition-transform active:scale-[0.985]"
                style={{
                  backgroundColor: worldTheme.surfaceElevated,
                  borderColor: isSelected
                    ? worldTheme.accent
                    : worldTheme.surfaceBorderStrong,
                }}
              >
                <div className="flex w-full items-center justify-between">
                  <WorldGlyph
                    worldId={world.id}
                    color={worldTheme.accent}
                    secondaryColor={worldTheme.secondaryAccent}
                    size={44}
                  />
                  {isSelected ? (
                    <span
                      className="text-xs font-semibold tracking-wider"
                      style={{ color: worldTheme.accent }}
                    >
                      Active
                    </span>
                  ) : null}
                </div>

                <div className="flex flex-col gap-1.5">
                  <h3
                    className="font-display text-2xl font-semibold tracking-wide"
                    style={{ color: worldTheme.textPrimary }}
                  >
                    {world.name}
                  </h3>
                  <p
                    className="text-sm font-medium"
                    style={{ color: worldTheme.accent }}
                  >
                    {world.subtitle}
                  </p>
                  <p
                    className="mt-1 text-sm leading-relaxed"
                    style={{ color: worldTheme.textSecondary }}
                  >
                    {world.tagline}
                  </p>
                </div>

                <div
                  className="flex w-full items-center justify-between border-t pt-4 text-xs tabular-nums"
                  style={{
                    borderColor: worldTheme.surfaceBorder,
                    color: worldTheme.textMuted,
                  }}
                >
                  <span>
                    {completed}/{worldLevels.length} stages ·{' '}
                    <span style={{ color: worldTheme.accent }}>
                      {stars.earned}/{stars.max} stars
                    </span>
                  </span>
                  <span style={{ color: worldTheme.textPrimary }}>Enter</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </main>
  );
}
