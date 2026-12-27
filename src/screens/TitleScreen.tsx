import { useState } from 'react';
import {
  Award,
  BarChart3,
  Calendar,
  ChevronRight,
  Compass,
  Settings,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { GuideCharacter } from '../components/GuideCharacter';
import { StatsModal, VaultModal } from '../components/LobbyModals';
import { WorldGlyph } from '../components/WorldGlyph';
import {
  computePlayerStats,
  getVaultBadges,
  type DailyPuzzleInfo,
} from '../engine/lobby';
import {
  countCompletedInWorld,
  sumStarsForWorld,
} from '../engine/navigation';
import type { SavedProgress } from '../engine/types';
import { getLevelsForWorld, LEVELS } from '../levels/levels';
import { getWorldsList } from '../levels/worlds';
import { getWorldTheme, type WorldId, type WorldTheme } from '../styles/theme';

interface TitleScreenProps {
  theme: WorldTheme;
  activeWorldId: WorldId;
  progress: SavedProgress;
  dailyPuzzle: DailyPuzzleInfo;
  muted: boolean;
  reducedMotion: boolean;
  onSelectWorld: (worldId: WorldId) => void;
  onStartDaily: () => void;
  onOpenSettings: () => void;
  onOpenTutorial: () => void;
  onToggleMute: () => void;
}

export function TitleScreen({
  theme,
  activeWorldId,
  progress,
  dailyPuzzle,
  muted,
  reducedMotion,
  onSelectWorld,
  onStartDaily,
  onOpenSettings,
  onOpenTutorial,
  onToggleMute,
}: TitleScreenProps) {
  const [activeModal, setActiveModal] = useState<'vault' | 'stats' | null>(null);

  const worlds = getWorldsList();
  const stats = computePlayerStats(progress, LEVELS);
  const badges = getVaultBadges(progress, LEVELS);
  const dailySolved = progress.completedLevelIds.includes(dailyPuzzle.level.id);

  return (
    <main className="relative z-10 flex h-full w-full flex-col justify-between overflow-hidden safe-pt safe-pb safe-px">
      {/* Compact top lobby header: brand title, total stars & mute toggle */}
      <header className="mx-auto flex w-full max-w-md items-center justify-between gap-2 pt-0.5">
        <div className="min-w-0">
          <h1
            className="font-display text-2xl font-semibold tracking-[0.12em] leading-none sm:text-3xl"
            style={{ color: theme.textPrimary }}
          >
            Utsav
          </h1>
          <p
            className="mt-1 text-[10px] font-semibold tracking-[0.22em] uppercase"
            style={{ color: theme.accent }}
          >
            Path of Light
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveModal('stats')}
            aria-label={`Total stars ${stats.earnedStars} of ${stats.maxStars}`}
            className="tabular-nums flex h-10 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-transform active:scale-95"
            style={{
              backgroundColor: theme.surface,
              borderColor: theme.surfaceBorder,
              color: theme.textPrimary,
            }}
          >
            <Star
              className="h-3.5 w-3.5 fill-current"
              style={{ color: theme.accent }}
            />
            <span>{stats.earnedStars}</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={muted ? 'Unmute sound' : 'Mute sound'}
            aria-pressed={muted}
            className="flex h-10 w-10 items-center justify-center rounded-xl border transition-transform active:scale-95"
            style={{
              backgroundColor: theme.surface,
              borderColor: theme.surfaceBorder,
              color: muted ? theme.textMuted : theme.accent,
            }}
          >
            {muted ? (
              <VolumeX className="h-4 w-4" />
            ) : (
              <Volume2 className="h-4 w-4" />
            )}
          </button>
        </div>
      </header>

      {/* Center hero: animated guide character floating above the festival cards */}
      <section className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-2 py-2">
        <GuideCharacter theme={theme} reducedMotion={reducedMotion} />
        <p
          className="text-center text-xs font-medium tracking-wide"
          style={{ color: theme.textSecondary }}
        >
          Choose a festival to kindle the light
        </p>
      </section>

      {/* Bottom lobby deck: 3 world cards side-by-side + Daily Puzzle + 4 utility buttons */}
      <section className="mx-auto flex w-full max-w-md flex-col gap-2.5">
        {/* Three World Cards strictly side by side on phone & desktop */}
        <div
          aria-label="Festival worlds"
          className="grid grid-cols-3 gap-2 sm:gap-3"
        >
          {worlds.map((world) => {
            const worldTheme = getWorldTheme(world.id);
            const worldLevels = getLevelsForWorld(world.id);
            const completed = countCompletedInWorld(
              worldLevels,
              progress.completedLevelIds,
            );
            const stars = sumStarsForWorld(
              worldLevels,
              progress.bestStarsByLevel,
            );
            const isSelected = world.id === activeWorldId;

            return (
              <button
                key={world.id}
                type="button"
                data-world-card={world.id}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onSelectWorld(world.id);
                }}
                aria-label={`Open ${world.name} world`}
                className="relative flex min-h-[124px] flex-col items-center justify-between gap-2 overflow-hidden rounded-2xl border px-2 py-3 text-center transition-transform active:scale-[0.97] [@media(max-height:660px)]:min-h-[112px] [@media(max-height:660px)]:py-2.5 sm:min-h-[144px] sm:p-3.5"
                style={{
                  backgroundColor: worldTheme.surfaceElevated,
                  backgroundImage: `radial-gradient(circle at 50% 24%, ${worldTheme.accentSoft} 0%, rgba(0,0,0,0) 68%)`,
                  borderColor: isSelected
                    ? worldTheme.accent
                    : worldTheme.surfaceBorderStrong,
                }}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-4 top-0 h-[2px] rounded-full"
                  style={{
                    backgroundColor: worldTheme.accent,
                    opacity: isSelected ? 0.95 : 0.45,
                  }}
                />
                <WorldGlyph
                  worldId={world.id}
                  color={worldTheme.accent}
                  secondaryColor={worldTheme.secondaryAccent}
                  size={36}
                />

                <div className="flex w-full flex-col items-center gap-0.5">
                  <span
                    className="font-display text-[11px] font-semibold leading-tight tracking-wide sm:text-xs"
                    style={{ color: worldTheme.textPrimary }}
                  >
                    {world.name}
                  </span>
                  <span
                    className="tabular-nums mt-0.5 flex items-center justify-center gap-1 text-[10px] font-medium sm:text-[11px]"
                    style={{ color: worldTheme.textSecondary }}
                  >
                    <span>
                      {completed}/{worldLevels.length}
                    </span>
                    <span aria-hidden="true" style={{ color: worldTheme.textMuted }}>
                      ·
                    </span>
                    <span
                      className="inline-flex items-center gap-0.5"
                      style={{ color: worldTheme.accent }}
                    >
                      <Star className="h-2.5 w-2.5 fill-current" />
                      {stars.earned}
                    </span>
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Daily Puzzle prominent action button */}
        <button
          type="button"
          data-start="true"
          onClick={(e) => {
            e.currentTarget.blur();
            onStartDaily();
          }}
          className="flex h-14 w-full items-center justify-between gap-3 rounded-2xl border px-4 text-left transition-transform active:scale-[0.985]"
          style={{
            backgroundColor: theme.accent,
            borderColor: theme.accent,
            color: theme.accentContrast,
          }}
        >
          <div className="flex min-w-0 items-center gap-3">
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
              style={{ backgroundColor: 'rgba(0,0,0,0.14)' }}
            >
              <Calendar className="h-4.5 w-4.5" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold leading-tight tracking-wide">
                Daily Puzzle
              </p>
              <p className="truncate text-[11px] font-medium opacity-85">
                {dailyPuzzle.displayDate} · {dailyPuzzle.level.title}
                {dailySolved ? ' · Solved' : ''}
              </p>
            </div>
          </div>

          <span
            className="flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold uppercase tracking-wider"
            style={{
              backgroundColor: 'rgba(0,0,0,0.14)',
              color: theme.accentContrast,
            }}
          >
            Play
            <ChevronRight className="h-3.5 w-3.5" />
          </span>
        </button>

        {/* 4-column quick-action row: Vault, Stats, Tutorial, Settings */}
        <nav
          aria-label="Lobby menu"
          className="grid grid-cols-4 gap-2"
        >
          <button
            type="button"
            onClick={() => setActiveModal('vault')}
            className="flex h-14 flex-col items-center justify-center gap-1 rounded-xl border text-[11px] font-semibold tracking-wide transition-transform active:scale-95"
            style={{
              backgroundColor: theme.surfaceElevated,
              borderColor: theme.surfaceBorder,
              color: theme.textPrimary,
            }}
          >
            <Award className="h-4 w-4" style={{ color: theme.accent }} />
            <span>Vault</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveModal('stats')}
            className="flex h-14 flex-col items-center justify-center gap-1 rounded-xl border text-[11px] font-semibold tracking-wide transition-transform active:scale-95"
            style={{
              backgroundColor: theme.surfaceElevated,
              borderColor: theme.surfaceBorder,
              color: theme.textPrimary,
            }}
          >
            <BarChart3 className="h-4 w-4" style={{ color: theme.accent }} />
            <span>Stats</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenTutorial();
            }}
            className="flex h-14 flex-col items-center justify-center gap-1 rounded-xl border text-[11px] font-semibold tracking-wide transition-transform active:scale-95"
            style={{
              backgroundColor: theme.surfaceElevated,
              borderColor: theme.surfaceBorder,
              color: theme.textPrimary,
            }}
          >
            <Compass className="h-4 w-4" style={{ color: theme.accent }} />
            <span>Tutorial</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenSettings();
            }}
            className="flex h-14 flex-col items-center justify-center gap-1 rounded-xl border text-[11px] font-semibold tracking-wide transition-transform active:scale-95"
            style={{
              backgroundColor: theme.surfaceElevated,
              borderColor: theme.surfaceBorder,
              color: theme.textPrimary,
            }}
          >
            <Settings className="h-4 w-4" style={{ color: theme.accent }} />
            <span>Settings</span>
          </button>
        </nav>
      </section>

      {activeModal === 'vault' ? (
        <VaultModal
          theme={theme}
          badges={badges}
          onClose={() => setActiveModal(null)}
        />
      ) : null}

      {activeModal === 'stats' ? (
        <StatsModal
          theme={theme}
          stats={stats}
          onClose={() => setActiveModal(null)}
        />
      ) : null}
    </main>
  );
}
