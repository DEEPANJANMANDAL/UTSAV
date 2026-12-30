import type { WorldId } from '../styles/theme';
import { getCharacterList, type CharacterProfile } from './characters';
import { getTotalEarnedStars } from './collectibles';
import type {
  BeamSegment,
  LevelDefinition,
  PostcardArtStyleId,
  SavedPostcard,
  SavedProgress,
} from './types';

export interface VaultCharacterEntry {
  profile: CharacterProfile;
  unlocked: boolean;
  unlockHint: string;
  bio: string;
}

export interface FestivalFactCard {
  id: string;
  worldId: WorldId;
  traditionTag: string;
  title: string;
  fact: string;
  unlocked: boolean;
  unlockHint: string;
}

const CHARACTER_BIOS: Record<CharacterProfile['id'], string> = {
  mira: 'Guards the brass courtyard mirrors and lights earthen clay diyas across Diwali rooftops.',
  'dhaki-dada':
    'Carries the ceremonial dhak drum whose rhythmic beats open Kolkata pandal gates.',
  pip: 'Shapes hand-blown stained glass baubles that split beams into ruby, emerald, and gold.',
};

function hasCompletedStage(
  progress: SavedProgress,
  levelId: string,
): boolean {
  return progress.completedLevelIds.includes(levelId);
}

function hasCompletedAnyInWorld(
  progress: SavedProgress,
  worldId: WorldId,
  allLevels: readonly LevelDefinition[],
): boolean {
  const completedSet = new Set(progress.completedLevelIds);
  return allLevels.some(
    (level) => level.worldId === worldId && completedSet.has(level.id),
  );
}

export function getUnlockedCharacters(
  progress: SavedProgress,
  allLevels: readonly LevelDefinition[],
): VaultCharacterEntry[] {
  const totalStars = getTotalEarnedStars(progress);
  const durgaDone = hasCompletedAnyInWorld(progress, 'durga-puja', allLevels);
  const christmasDone = hasCompletedAnyInWorld(progress, 'christmas', allLevels);

  return getCharacterList().map((profile) => {
    if (profile.id === 'mira') {
      return {
        profile,
        unlocked: true,
        unlockHint: 'Guide of Diwali · Unlocked',
        bio: CHARACTER_BIOS.mira,
      };
    }
    if (profile.id === 'dhaki-dada') {
      return {
        profile,
        unlocked: totalStars >= 3 || durgaDone,
        unlockHint: 'Earn 3 stars or clear a Durga Puja stage',
        bio: CHARACTER_BIOS['dhaki-dada'],
      };
    }
    return {
      profile,
      unlocked: totalStars >= 6 || christmasDone,
      unlockHint: 'Earn 6 stars or clear a Christmas stage',
      bio: CHARACTER_BIOS.pip,
    };
  });
}

export function getFestivalFactCards(
  progress: SavedProgress,
  allLevels: readonly LevelDefinition[],
): FestivalFactCard[] {
  const totalStars = getTotalEarnedStars(progress);
  const durgaAny = hasCompletedAnyInWorld(progress, 'durga-puja', allLevels);
  const christmasAny = hasCompletedAnyInWorld(progress, 'christmas', allLevels);

  return [
    {
      id: 'diwali-diyas',
      worldId: 'diwali',
      traditionTag: 'Diwali Tradition',
      title: 'Clay Diyas & Mustard Oil',
      fact: 'Hand-spun earthen diyas lit with cotton wicks and mustard oil trace rooftops on Amavasya, the darkest new-moon night of Kartik.',
      unlocked: true,
      unlockHint: 'Available from the start',
    },
    {
      id: 'diwali-rangoli',
      worldId: 'diwali',
      traditionTag: 'Threshold Art',
      title: 'Geometric Rangoli',
      fact: 'Drawn at dawn with rice flour, turmeric, and marigold petals, symmetric rangoli lattices celebrate harmony and welcome guests.',
      unlocked: hasCompletedStage(progress, 'diwali-2'),
      unlockHint: 'Clear Diwali Stage 2',
    },
    {
      id: 'diwali-five-nights',
      worldId: 'diwali',
      traditionTag: 'Festival Calendar',
      title: 'Five Nights of Light',
      fact: 'From Dhanteras lamp-lighting to Bhai Dooj, Diwali unfolds across five days of glowing lanterns, sweets, and shared warmth.',
      unlocked: hasCompletedStage(progress, 'diwali-5'),
      unlockHint: 'Clear Diwali Stage 5',
    },
    {
      id: 'durga-dhak',
      worldId: 'durga-puja',
      traditionTag: 'Bengal Percussion',
      title: 'Resonant Beats of the Dhak',
      fact: 'Played with twin thin bamboo sticks called kathis, the barrel-shaped dhak announces pushpanjali and evening aarti across pandals.',
      unlocked: totalStars >= 3 || durgaAny,
      unlockHint: 'Earn 3 stars or clear a Durga Puja stage',
    },
    {
      id: 'durga-alpona',
      worldId: 'durga-puja',
      traditionTag: 'Folk Painting',
      title: 'Sacred Rice-Paste Alpona',
      fact: 'Painted freehand with fingertips dipped in liquid rice paste, alpona motifs weave lotus petals, conch shells, and spirals.',
      unlocked: hasCompletedStage(progress, 'durga-puja-3'),
      unlockHint: 'Clear Durga Puja Stage 3',
    },
    {
      id: 'durga-sandhi',
      worldId: 'durga-puja',
      traditionTag: 'Sandhi Puja',
      title: '108 Earthen Lamps',
      fact: 'At the auspicious juncture between Ashtami and Navami, 108 clay pradeep lamps are lit together in unbroken radiance.',
      unlocked: hasCompletedStage(progress, 'durga-puja-6'),
      unlockHint: 'Clear Durga Puja Stage 6',
    },
    {
      id: 'christmas-glass',
      worldId: 'christmas',
      traditionTag: 'Glass Craft',
      title: 'Mouth-Blown Baubles',
      fact: 'Artisan glassmakers silvered delicate spheres in nineteenth-century winter workshops to reflect candlelight into snowy rooms.',
      unlocked: totalStars >= 6 || christmasAny,
      unlockHint: 'Earn 6 stars or clear a Christmas stage',
    },
    {
      id: 'christmas-star',
      worldId: 'christmas',
      traditionTag: 'Winter Beacon',
      title: 'Crown of the Pine Tree',
      fact: 'A golden star placed atop an evergreen tree echoes medieval winter pageants celebrating light returning at solstice.',
      unlocked: hasCompletedStage(progress, 'christmas-4'),
      unlockHint: 'Clear Christmas Stage 4',
    },
    {
      id: 'christmas-windows',
      worldId: 'christmas',
      traditionTag: 'Alpine Custom',
      title: 'Candles in Frosted Windows',
      fact: 'Tapers placed on snowy window sills send warm amber beams across alpine lanes to guide evening travelers home.',
      unlocked: hasCompletedStage(progress, 'christmas-7'),
      unlockHint: 'Clear Christmas Stage 7',
    },
  ];
}

const VALID_POSTCARD_STYLES: readonly PostcardArtStyleId[] = [
  'rangoli',
  'alpona',
  'snowflake',
];

function sanitizeSegments(raw: unknown): BeamSegment[] {
  if (!Array.isArray(raw)) return [];
  const clean: BeamSegment[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const seg = item as Partial<BeamSegment>;
    if (
      seg.from &&
      typeof seg.from.col === 'number' &&
      typeof seg.from.row === 'number' &&
      seg.to &&
      typeof seg.to.col === 'number' &&
      typeof seg.to.row === 'number'
    ) {
      clean.push({
        from: { col: seg.from.col, row: seg.from.row },
        to: { col: seg.to.col, row: seg.to.row },
        color: seg.color,
      });
    }
  }
  return clean;
}

export function sanitizeSavedPostcards(raw: unknown): SavedPostcard[] {
  if (!Array.isArray(raw)) return [];
  const byId = new Map<string, SavedPostcard>();
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const p = entry as Partial<SavedPostcard>;
    if (
      typeof p.id !== 'string' ||
      typeof p.levelId !== 'string' ||
      typeof p.worldId !== 'string' ||
      typeof p.stageTitle !== 'string' ||
      typeof p.guideName !== 'string' ||
      !VALID_POSTCARD_STYLES.includes(p.style as PostcardArtStyleId)
    ) {
      continue;
    }
    byId.set(p.id, {
      id: p.id,
      levelId: p.levelId,
      worldId: p.worldId,
      stageNumber: typeof p.stageNumber === 'number' ? p.stageNumber : 1,
      stageTitle: p.stageTitle,
      guideName: p.guideName,
      cols: typeof p.cols === 'number' && p.cols > 0 ? p.cols : 5,
      rows: typeof p.rows === 'number' && p.rows > 0 ? p.rows : 5,
      segments: sanitizeSegments(p.segments),
      style: p.style as PostcardArtStyleId,
      stars: typeof p.stars === 'number' ? Math.max(1, Math.min(3, p.stars)) : 1,
      moves: typeof p.moves === 'number' ? Math.max(1, p.moves) : 1,
      elapsedSeconds:
        typeof p.elapsedSeconds === 'number' && p.elapsedSeconds >= 0
          ? p.elapsedSeconds
          : 0,
      savedAt: typeof p.savedAt === 'number' ? p.savedAt : 0,
    });
  }
  return Array.from(byId.values())
    .sort((a, b) => b.savedAt - a.savedAt)
    .slice(0, 36);
}

export function getSavedPostcards(progress: SavedProgress): SavedPostcard[] {
  return sanitizeSavedPostcards(progress.savedPostcards);
}

export function upsertSavedPostcard(
  prev: SavedProgress,
  postcard: Omit<SavedPostcard, 'id' | 'savedAt'> & { savedAt?: number },
): SavedProgress {
  const id = `${postcard.levelId}:${postcard.style}`;
  const existing = getSavedPostcards(prev).filter((item) => item.id !== id);
  const nextEntry: SavedPostcard = {
    ...postcard,
    id,
    savedAt: postcard.savedAt ?? Date.now(),
  };
  return {
    ...prev,
    savedPostcards: [nextEntry, ...existing].slice(0, 36),
  };
}
