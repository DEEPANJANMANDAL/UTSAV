import { useState } from 'react';
import {
  Award,
  BarChart3,
  Calendar,
  ChevronRight,
  Compass,
  Flame,
  Layers,
  Settings,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { EquipmentGuideModal } from '../components/EquipmentGuideModal';
import { FestivalCharacter } from '../components/FestivalCharacters';
import { VaultModal } from '../components/LobbyModals';
import { WorldGlyph } from '../components/WorldGlyph';
import {
  getCharacterDialogue,
  getCharacterForWorld,
  getCharacterList,
  type CharacterId,
  type CharacterMood,
} from '../engine/characters';
import { getDailyStreakInfo } from '../engine/dailyPuzzle';
import {
  computePlayerStats,
  getVaultBadges,
  type DailyPuzzleInfo,
} from '../engine/lobby';
import {
  countCompletedInWorld,
  sumStarsForWorld,
} from '../engine/navigation';
import type {
  LanternSkinId,
  SavedProgress,
  ToolId,
} from '../engine/types';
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
  onPreviewWorld?: (worldId: WorldId) => void;
  onStartDaily: () => void;
  onOpenStats: () => void;
  onOpenSettings: () => void;
  onOpenTutorial: () => void;
  onOpenLanding?: () => void;
  onToggleMute: () => void;
  onUnlockSkin: (skinId: LanternSkinId) => void;
  onEquipSkin: (skinId: LanternSkinId) => void;
  onCraftTool: (toolId: ToolId) => void;
}

export function TitleScreen({
  theme,
  activeWorldId,
  progress,
  dailyPuzzle,
  muted,
  reducedMotion,
  onSelectWorld,
  onPreviewWorld,
  onStartDaily,
  onOpenStats,
  onOpenSettings,
  onOpenTutorial,
  onOpenLanding,
  onToggleMute,
  onUnlockSkin,
  onEquipSkin,
  onCraftTool,
}: TitleScreenProps) {
  const [vaultOpen, setVaultOpen] = useState(false);
  const [equipmentOpen, setEquipmentOpen] = useState(false);
  const [featuredCharacterId, setFeaturedCharacterId] = useState<CharacterId>(
    () => getCharacterForWorld(activeWorldId).id,
  );
  const [characterMood, setCharacterMood] = useState<CharacterMood>('idle');
  const [dialogueIndex, setDialogueIndex] = useState(0);

  const worlds = getWorldsList();
  const characters = getCharacterList();
  const featuredCharacter =
    characters.find((c) => c.id === featuredCharacterId) ?? characters[0];
  const featuredTheme = getWorldTheme(featuredCharacter.worldId);
  const activeDialogue = getCharacterDialogue(
    featuredCharacter.id,
    characterMood,
    dialogueIndex,
  );
  const stats = computePlayerStats(progress, LEVELS);
  const badges = getVaultBadges(progress, LEVELS);
  const dailyStreak = getDailyStreakInfo(progress, dailyPuzzle.dateKey);
  const dailySolved = dailyStreak.solvedToday;

  const moods: readonly { id: CharacterMood; label: string }[] = [
    { id: 'idle', label: 'Idle' },
    { id: 'happy', label: 'Happy' },
    { id: 'hint', label: 'Hint' },
  ];

  return (
    <main className="relative z-10 flex h-full w-full flex-col justify-between overflow-y-auto safe-pt safe-pb safe-px">
      {/* Compact top lobby header: brand title, total stars & mute toggle */}
      <header className="mx-auto flex w-full max-w-md items-center justify-between gap-2 pt-0.5">
        <div className="min-w-0">
          {onOpenLanding ? (
            <button
              type="button"
              onClick={onOpenLanding}
              aria-label="Open landing page"
              className="font-display block text-left text-2xl font-semibold tracking-[0.12em] leading-none transition-opacity hover:opacity-85 sm:text-3xl"
              style={{ color: theme.textPrimary }}
            >
              Utsav
            </button>
          ) : (
            <h1
              className="font-display text-2xl font-semibold tracking-[0.12em] leading-none sm:text-3xl"
              style={{ color: theme.textPrimary }}
            >
              Utsav
            </h1>
          )}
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
            onClick={() => onOpenStats()}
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

      {/* Center hero: large painted companion portrait (Meera, Arjun, Clara) */}
      <section className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-2 py-1 [@media(max-height:680px)]:gap-1">
        {/* Compact character switcher */}
        <div
          role="tablist"
          aria-label="Festival companions"
          className="flex items-center gap-2"
        >
          {characters.map((char) => {
            const cTheme = getWorldTheme(char.worldId);
            const selected = char.id === featuredCharacter.id;
            return (
              <button
                key={char.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => {
                  setFeaturedCharacterId(char.id);
                  setCharacterMood('idle');
                  setDialogueIndex(0);
                  onPreviewWorld?.(char.worldId);
                }}
                className="relative px-2.5 py-1 text-[11px] font-semibold tracking-wide transition-colors"
                style={{
                  color: selected ? theme.textPrimary : theme.textMuted,
                }}
              >
                {char.name}
                <span
                  aria-hidden="true"
                  className="absolute inset-x-2.5 bottom-0 h-[2px] rounded-full transition-opacity"
                  style={{
                    backgroundColor: cTheme.accent,
                    opacity: selected ? 1 : 0,
                  }}
                />
              </button>
            );
          })}
        </div>

        {/* Large 3:4 painted character portrait — tap to cycle short dialogue */}
        <button
          type="button"
          onClick={() => setDialogueIndex((i) => i + 1)}
          aria-label={`Next line from ${featuredCharacter.name}`}
          className="relative flex flex-col items-center justify-center rounded-2xl focus-visible:outline-offset-4 active:scale-[0.985]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-4 rounded-[32px]"
            style={{
              background: `radial-gradient(ellipse at center, ${featuredTheme.accentSoft} 0%, rgba(0,0,0,0) 70%)`,
            }}
          />
          <FestivalCharacter
            characterId={featuredCharacter.id}
            mood={characterMood}
            variant="portrait"
            reducedMotion={reducedMotion}
            className="aspect-[3/4] h-[clamp(184px,30dvh,330px)] w-auto"
          />
        </button>

        {/* Short dialogue speech bubble */}
        <div
          data-testid="character-dialogue"
          className="relative w-full max-w-[320px] rounded-2xl border px-3.5 py-1.5 text-center [@media(max-height:680px)]:px-3 [@media(max-height:680px)]:py-1"
          style={{
            backgroundColor: theme.surfaceElevated,
            borderColor: featuredTheme.surfaceBorderStrong,
          }}
        >
          <p
            className="text-xs font-medium leading-snug [@media(max-height:680px)]:text-[11px]"
            style={{ color: theme.textPrimary }}
          >
            “{activeDialogue}”
          </p>
          <p
            className="mt-0.5 text-[10px] font-semibold tracking-wider uppercase"
            style={{ color: featuredTheme.accent }}
          >
            {featuredCharacter.name} · {featuredCharacter.role}
          </p>
        </div>

        {/* Compact mood animation switcher: Idle / Happy / Hint */}
        <div
          role="group"
          aria-label="Character mood"
          className="flex items-center gap-1.5"
        >
          {moods.map((m) => {
            const active = characterMood === m.id;
            return (
              <button
                key={m.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setCharacterMood(m.id);
                  setDialogueIndex(0);
                }}
                className="h-7 rounded-lg border px-2.5 text-[10px] font-semibold tracking-wider uppercase transition-colors active:scale-95"
                style={{
                  backgroundColor: active
                    ? featuredTheme.accent
                    : theme.surface,
                  borderColor: active
                    ? featuredTheme.accent
                    : theme.surfaceBorder,
                  color: active
                    ? featuredTheme.accentContrast
                    : theme.textSecondary,
                }}
              >
                {m.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Bottom lobby deck: 3 world cards side-by-side + Daily Puzzle + 4 utility buttons */}
      <section className="mx-auto flex w-full max-w-md flex-col gap-2">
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
                className="relative flex min-h-[100px] flex-col items-center justify-between gap-1.5 overflow-hidden rounded-2xl border px-2 py-2.5 text-center transition-transform active:scale-[0.97] [@media(max-height:680px)]:min-h-[88px] [@media(max-height:680px)]:py-2 sm:min-h-[112px] sm:p-3"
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
                  size={30}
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

        {/* Daily Puzzle prominent action button with streak counter */}
        <button
          type="button"
          data-start="true"
          data-testid="daily-puzzle-button"
          onClick={(e) => {
            e.currentTarget.blur();
            onStartDaily();
          }}
          className="flex h-12 w-full items-center justify-between gap-2.5 rounded-2xl border px-3.5 text-left transition-transform active:scale-[0.985]"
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
              <p className="truncate text-[11px] font-medium opacity-90">
                {dailyPuzzle.displayDate} · {dailyPuzzle.level.title}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span
              data-testid="lobby-daily-streak"
              aria-label={`Daily streak ${dailyStreak.currentStreak} days`}
              className="inline-flex items-center gap-1 text-[11px] font-bold tabular-nums whitespace-nowrap"
            >
              <Flame className="h-3.5 w-3.5 fill-current" />
              <span>{dailyStreak.currentStreak}d</span>
            </span>
            <span
              className="flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold uppercase tracking-wider"
              style={{
                backgroundColor: 'rgba(0,0,0,0.14)',
                color: theme.accentContrast,
              }}
            >
              {dailySolved ? 'Solved' : 'Play'}
              <ChevronRight className="h-3.5 w-3.5" />
            </span>
          </div>
        </button>

        {/* 5-column quick-action row: Vault, Stats, Gear, Tutorial, Settings */}
        <nav
          aria-label="Lobby menu"
          className="grid grid-cols-5 gap-1.5"
        >
          <button
            type="button"
            onClick={() => setVaultOpen(true)}
            className="flex h-12 flex-col items-center justify-center gap-0.5 rounded-xl border text-[10px] font-semibold tracking-wide transition-transform active:scale-95"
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
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenStats();
            }}
            className="flex h-12 flex-col items-center justify-center gap-0.5 rounded-xl border text-[10px] font-semibold tracking-wide transition-transform active:scale-95"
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
            onClick={() => setEquipmentOpen(true)}
            className="flex h-12 flex-col items-center justify-center gap-0.5 rounded-xl border text-[10px] font-semibold tracking-wide transition-transform active:scale-95"
            style={{
              backgroundColor: theme.surfaceElevated,
              borderColor: theme.surfaceBorder,
              color: theme.textPrimary,
            }}
          >
            <Layers className="h-4 w-4" style={{ color: theme.accent }} />
            <span>Gear</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenTutorial();
            }}
            className="flex h-12 flex-col items-center justify-center gap-0.5 rounded-xl border text-[10px] font-semibold tracking-wide transition-transform active:scale-95"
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
            className="flex h-12 flex-col items-center justify-center gap-0.5 rounded-xl border text-[10px] font-semibold tracking-wide transition-transform active:scale-95"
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

      {vaultOpen ? (
        <VaultModal
          theme={theme}
          badges={badges}
          progress={progress}
          onUnlockSkin={onUnlockSkin}
          onEquipSkin={onEquipSkin}
          onCraftTool={onCraftTool}
          onClose={() => setVaultOpen(false)}
        />
      ) : null}

      {equipmentOpen ? (
        <EquipmentGuideModal
          theme={theme}
          onClose={() => setEquipmentOpen(false)}
        />
      ) : null}
    </main>
  );
}
