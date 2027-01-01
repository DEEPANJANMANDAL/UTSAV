/**
 * Collectible lantern skins and consumable puzzle tools earned strictly with
 * gameplay stars (no real-money purchases).
 */
import type {
  LanternSkinId,
  SavedProgress,
  ToolId,
  ToolInventory,
} from './types';

export const TIME_FREEZE_DURATION_SECONDS = 15;
export const FREE_UNDOS_PER_STAGE = 1;

export const DEFAULT_TOOL_INVENTORY: ToolInventory = {
  sparkHint: 1,
  timeFreeze: 1,
  extraUndo: 1,
};

export interface LanternSkinDef {
  id: LanternSkinId;
  name: string;
  tagline: string;
  costStars: number;
  bodyColor: string;
  rimColor: string;
  glowColor: string;
  flameCore: string;
}

export interface ToolDef {
  id: ToolId;
  name: string;
  shortLabel: string;
  description: string;
  costStars: number;
  accentHex: string;
}

export const LANTERN_SKINS: readonly LanternSkinDef[] = [
  {
    id: 'classic-brass',
    name: 'Classic Brass',
    tagline: 'Traditional warm brass & terracotta flame',
    costStars: 0,
    bodyColor: '#D99B38',
    rimColor: '#FFF3C4',
    glowColor: 'rgba(245, 166, 35, 0.72)',
    flameCore: '#FFFDF0',
  },
  {
    id: 'lotus-copper',
    name: 'Lotus Copper',
    tagline: 'Sculpted copper petals & rose-amber bloom',
    costStars: 3,
    bodyColor: '#DC7A54',
    rimColor: '#FFD6BA',
    glowColor: 'rgba(244, 124, 96, 0.76)',
    flameCore: '#FFF1E6',
  },
  {
    id: 'pandal-crimson',
    name: 'Crimson Pandal',
    tagline: 'Vermilion filigree frame & festive gold',
    costStars: 6,
    bodyColor: '#C43143',
    rimColor: '#F5C469',
    glowColor: 'rgba(232, 74, 88, 0.75)',
    flameCore: '#FFE8A3',
  },
  {
    id: 'frost-prism',
    name: 'Frost Prism',
    tagline: 'Faceted crystal glass & arctic cyan light',
    costStars: 9,
    bodyColor: '#41A6B8',
    rimColor: '#DCF9FF',
    glowColor: 'rgba(110, 231, 249, 0.78)',
    flameCore: '#F0FDFF',
  },
] as const;

export const TOOLS_CATALOG: readonly ToolDef[] = [
  {
    id: 'sparkHint',
    name: 'Spark Hint',
    shortLabel: 'Spark',
    description: 'Auto-aligns one mirror with a golden spark',
    costStars: 2,
    accentHex: '#F7C65E',
  },
  {
    id: 'timeFreeze',
    name: 'Time Freeze',
    shortLabel: 'Freeze',
    description: 'Pauses the level timer for 15 seconds',
    costStars: 2,
    accentHex: '#7CE0F4',
  },
  {
    id: 'extraUndo',
    name: 'Extra Undo',
    shortLabel: '+Undo',
    description: 'Adds 1 undo charge beyond your free stage Undo',
    costStars: 1,
    accentHex: '#F29D74',
  },
] as const;

export function isValidLanternSkinId(value: unknown): value is LanternSkinId {
  return (
    typeof value === 'string' &&
    LANTERN_SKINS.some((skin) => skin.id === value)
  );
}

export function getLanternSkinDef(skinId: LanternSkinId | undefined): LanternSkinDef {
  return (
    LANTERN_SKINS.find((s) => s.id === skinId) ?? LANTERN_SKINS[0]
  );
}

export function getToolDef(toolId: ToolId): ToolDef {
  return TOOLS_CATALOG.find((t) => t.id === toolId) ?? TOOLS_CATALOG[0];
}

export function getTotalEarnedStars(progress: SavedProgress): number {
  let total = 0;
  for (const val of Object.values(progress.bestStarsByLevel)) {
    if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
      total += Math.min(3, Math.round(val));
    }
  }
  for (const rec of Object.values(progress.dailyBestByDate ?? {})) {
    if (rec && typeof rec.stars === 'number' && Number.isFinite(rec.stars) && rec.stars > 0) {
      total += Math.min(3, Math.round(rec.stars));
    }
  }
  return total;
}

export function getSpentStars(progress: SavedProgress): number {
  const raw = progress.spentStars ?? 0;
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 0;
}

export function getAvailableStars(progress: SavedProgress): number {
  return Math.max(0, getTotalEarnedStars(progress) - getSpentStars(progress));
}

export function getUnlockedSkins(progress: SavedProgress): LanternSkinId[] {
  const set = new Set<LanternSkinId>(['classic-brass']);
  for (const id of progress.unlockedLanternSkins ?? []) {
    if (isValidLanternSkinId(id)) {
      set.add(id);
    }
  }
  return Array.from(set);
}

export function getEquippedSkin(progress: SavedProgress): LanternSkinId {
  const unlocked = getUnlockedSkins(progress);
  const candidate = progress.equippedLanternSkin;
  if (candidate && unlocked.includes(candidate)) {
    return candidate;
  }
  return 'classic-brass';
}

export function getToolInventory(progress: SavedProgress): ToolInventory {
  const raw = progress.toolInventory;
  const sanitize = (v: unknown, fallback: number) =>
    typeof v === 'number' && Number.isFinite(v) && v >= 0
      ? Math.floor(v)
      : fallback;
  return {
    sparkHint: sanitize(raw?.sparkHint, DEFAULT_TOOL_INVENTORY.sparkHint),
    timeFreeze: sanitize(raw?.timeFreeze, DEFAULT_TOOL_INVENTORY.timeFreeze),
    extraUndo: sanitize(raw?.extraUndo, DEFAULT_TOOL_INVENTORY.extraUndo),
  };
}

export interface ShopActionResult {
  ok: boolean;
  progress: SavedProgress;
  reason?: string;
}

export function unlockLanternSkin(
  progress: SavedProgress,
  skinId: LanternSkinId,
): ShopActionResult {
  const skin = getLanternSkinDef(skinId);
  const unlocked = getUnlockedSkins(progress);
  if (unlocked.includes(skin.id)) {
    return {
      ok: true,
      progress: {
        ...progress,
        unlockedLanternSkins: unlocked,
        equippedLanternSkin: skin.id,
      },
    };
  }

  const available = getAvailableStars(progress);
  if (available < skin.costStars) {
    return {
      ok: false,
      progress,
      reason: `Need ${skin.costStars - available} more stars`,
    };
  }

  return {
    ok: true,
    progress: {
      ...progress,
      spentStars: getSpentStars(progress) + skin.costStars,
      unlockedLanternSkins: [...unlocked, skin.id],
      equippedLanternSkin: skin.id,
    },
  };
}

export function equipLanternSkin(
  progress: SavedProgress,
  skinId: LanternSkinId,
): ShopActionResult {
  const unlocked = getUnlockedSkins(progress);
  if (!unlocked.includes(skinId)) {
    return {
      ok: false,
      progress,
      reason: 'Unlock skin with stars first',
    };
  }
  return {
    ok: true,
    progress: {
      ...progress,
      unlockedLanternSkins: unlocked,
      equippedLanternSkin: skinId,
    },
  };
}

export function craftToolWithStars(
  progress: SavedProgress,
  toolId: ToolId,
): ShopActionResult {
  const tool = getToolDef(toolId);
  const available = getAvailableStars(progress);
  if (available < tool.costStars) {
    return {
      ok: false,
      progress,
      reason: `Need ${tool.costStars - available} more stars`,
    };
  }

  const inv = getToolInventory(progress);
  return {
    ok: true,
    progress: {
      ...progress,
      spentStars: getSpentStars(progress) + tool.costStars,
      toolInventory: {
        ...inv,
        [tool.id]: inv[tool.id] + 1,
      },
    },
  };
}

export function consumeTool(
  progress: SavedProgress,
  toolId: ToolId,
): { ok: boolean; progress: SavedProgress } {
  const inv = getToolInventory(progress);
  if (inv[toolId] <= 0) {
    return { ok: false, progress };
  }
  return {
    ok: true,
    progress: {
      ...progress,
      toolInventory: {
        ...inv,
        [toolId]: inv[toolId] - 1,
      },
    },
  };
}
