import { useEffect, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  Download,
  Image as ImageIcon,
  Lock,
  Snowflake,
  Sparkles,
  Star,
  Undo2,
  X,
} from 'lucide-react';
import {
  getAvailableStars,
  getEquippedSkin,
  getToolInventory,
  getUnlockedSkins,
  LANTERN_SKINS,
  TOOLS_CATALOG,
} from '../engine/collectibles';
import type { PlayerStats, VaultBadge } from '../engine/lobby';
import { getArtStyleMeta } from '../engine/postcardArt';
import {
  exportPostcardPng,
  POSTCARD_HEIGHT,
  POSTCARD_WIDTH,
  renderPostcardCanvas,
} from '../engine/postcardRenderer';
import { formatTimer } from '../engine/scoring';
import type {
  LanternSkinId,
  SavedPostcard,
  SavedProgress,
  ToolId,
} from '../engine/types';
import {
  getFestivalFactCards,
  getSavedPostcards,
  getUnlockedCharacters,
} from '../engine/vault';
import { LEVELS } from '../levels/levels';
import { getWorldInfo } from '../levels/worlds';
import { getWorldTheme, type WorldTheme } from '../styles/theme';
import { FestivalCharacter } from './FestivalCharacters';

interface VaultModalProps {
  theme: WorldTheme;
  badges: VaultBadge[];
  progress: SavedProgress;
  onUnlockSkin: (skinId: LanternSkinId) => void;
  onEquipSkin: (skinId: LanternSkinId) => void;
  onCraftTool: (toolId: ToolId) => void;
  onClose: () => void;
}

function LanternPreviewGlyph({
  skinId,
  bodyColor,
  rimColor,
  flameCore,
}: {
  skinId: LanternSkinId;
  bodyColor: string;
  rimColor: string;
  flameCore: string;
}) {
  return (
    <svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true">
      {skinId === 'lotus-copper' ? (
        <>
          <ellipse cx="18" cy="24" rx="11" ry="4" fill={bodyColor} opacity="0.35" />
          <path
            d="M8 22 Q18 30 28 22 Q24 14 18 12 Q12 14 8 22 Z"
            fill={bodyColor}
            stroke={rimColor}
            strokeWidth="1.5"
          />
          <path d="M18 6 Q22 12 18 16 Q14 12 18 6 Z" fill={flameCore} />
        </>
      ) : skinId === 'pandal-crimson' ? (
        <>
          <polygon
            points="18,6 27,13 24,27 12,27 9,13"
            fill={bodyColor}
            stroke={rimColor}
            strokeWidth="1.6"
          />
          <line x1="18" y1="27" x2="18" y2="32" stroke={rimColor} strokeWidth="1.5" />
          <circle cx="18" cy="17" r="4" fill={flameCore} />
        </>
      ) : skinId === 'frost-prism' ? (
        <>
          <polygon
            points="18,4 28,14 25,28 11,28 8,14"
            fill={bodyColor}
            fillOpacity="0.45"
            stroke={rimColor}
            strokeWidth="1.6"
          />
          <polygon points="18,9 23,18 18,24 13,18" fill={flameCore} opacity="0.92" />
        </>
      ) : (
        <>
          <circle
            cx="18"
            cy="20"
            r="9"
            fill={bodyColor}
            stroke={rimColor}
            strokeWidth="1.6"
          />
          <path d="M18 7 Q22 13 18 18 Q14 13 18 7 Z" fill={flameCore} />
        </>
      )}
    </svg>
  );
}

function ToolIcon({ toolId, color }: { toolId: ToolId; color: string }) {
  if (toolId === 'sparkHint') {
    return <Sparkles className="h-4.5 w-4.5" style={{ color }} />;
  }
  if (toolId === 'timeFreeze') {
    return <Snowflake className="h-4.5 w-4.5" style={{ color }} />;
  }
  return <Undo2 className="h-4.5 w-4.5" style={{ color }} />;
}

function PostcardThumbnailCanvas({
  postcard,
}: {
  postcard: SavedPostcard;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const worldName = getWorldInfo(postcard.worldId).name;

  useEffect(() => {
    if (!canvasRef.current) return;
    renderPostcardCanvas(canvasRef.current, {
      worldId: postcard.worldId,
      worldName,
      stageNumber: postcard.stageNumber,
      stageTitle: postcard.stageTitle,
      guideName: postcard.guideName,
      cols: postcard.cols,
      rows: postcard.rows,
      segments: postcard.segments,
      style: postcard.style,
      stars: postcard.stars,
      moves: postcard.moves,
      formattedTime: formatTimer(postcard.elapsedSeconds),
    });
  }, [postcard, worldName]);

  return (
    <canvas
      ref={canvasRef}
      width={POSTCARD_WIDTH}
      height={POSTCARD_HEIGHT}
      className="aspect-[3/4] w-full rounded-lg border border-white/10"
    />
  );
}

type VaultTab =
  | 'characters'
  | 'lanterns'
  | 'postcards'
  | 'badges'
  | 'facts'
  | 'tools';

export function VaultModal({
  theme,
  badges,
  progress,
  onUnlockSkin,
  onEquipSkin,
  onCraftTool,
  onClose,
}: VaultModalProps) {
  const [tab, setTab] = useState<VaultTab>('lanterns');
  const [savedPostcardId, setSavedPostcardId] = useState<string | null>(null);

  const unlockedBadgesCount = badges.filter((b) => b.unlocked).length;
  const availableStars = getAvailableStars(progress);
  const unlockedSkins = getUnlockedSkins(progress);
  const equippedSkin = getEquippedSkin(progress);
  const inventory = getToolInventory(progress);

  const characters = getUnlockedCharacters(progress, LEVELS);
  const unlockedCharCount = characters.filter((c) => c.unlocked).length;
  const savedPostcards = getSavedPostcards(progress);
  const factCards = getFestivalFactCards(progress, LEVELS);
  const unlockedFactsCount = factCards.filter((f) => f.unlocked).length;

  const handleDownloadSavedPostcard = (postcard: SavedPostcard) => {
    const worldName = getWorldInfo(postcard.worldId).name;
    const { blob, dataUrl, filename } = exportPostcardPng(postcard.levelId, {
      worldId: postcard.worldId,
      worldName,
      stageNumber: postcard.stageNumber,
      stageTitle: postcard.stageTitle,
      guideName: postcard.guideName,
      cols: postcard.cols,
      rows: postcard.rows,
      segments: postcard.segments,
      style: postcard.style,
      stars: postcard.stars,
      moves: postcard.moves,
      formattedTime: formatTimer(postcard.elapsedSeconds),
    });

    const objectUrl = blob ? URL.createObjectURL(blob) : null;
    const anchor = document.createElement('a');
    anchor.href = objectUrl ?? dataUrl;
    anchor.download = filename;
    anchor.rel = 'noopener';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    if (objectUrl) {
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
    }
    setSavedPostcardId(postcard.id);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Star vault"
      className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(6, 4, 8, 0.78)' }}
      onClick={onClose}
    >
      <div
        className="flex max-h-[88dvh] w-full max-w-md flex-col gap-3 rounded-2xl border p-4 sm:p-5"
        style={{
          backgroundColor: theme.surfaceElevated,
          borderColor: theme.surfaceBorderStrong,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              className="font-display text-xl font-semibold tracking-wider"
              style={{ color: theme.textPrimary }}
            >
              Vault
            </h2>
            <p
              data-testid="vault-available-stars"
              className="mt-0.5 flex items-center gap-1.5 tabular-nums text-xs font-medium"
              style={{ color: theme.accent }}
            >
              <Star className="h-3.5 w-3.5 fill-current" />
              <span>{availableStars} stars available · Earned by playing</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close vault"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-transform active:scale-95"
            style={{
              backgroundColor: theme.surface,
              borderColor: theme.surfaceBorder,
              color: theme.textSecondary,
            }}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 3x2 Vault Category Grid: Characters, Lanterns, Postcards, Badges, Facts, Tools */}
        <div
          role="tablist"
          aria-label="Vault sections"
          className="grid grid-cols-3 gap-1 rounded-xl border p-1"
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.surfaceBorder,
          }}
        >
          {(
            [
              { id: 'characters', label: `Guides ${unlockedCharCount}/${characters.length}` },
              { id: 'lanterns', label: `Lanterns ${unlockedSkins.length}/${LANTERN_SKINS.length}` },
              { id: 'postcards', label: `Postcards (${savedPostcards.length})` },
              { id: 'badges', label: `Badges ${unlockedBadgesCount}/${badges.length}` },
              { id: 'facts', label: `Facts ${unlockedFactsCount}/${factCards.length}` },
              { id: 'tools', label: 'Tools' },
            ] as const
          ).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className="h-8 rounded-lg px-1.5 text-[11px] font-semibold tracking-tight tabular-nums transition-colors"
                style={{
                  backgroundColor: active ? theme.accent : 'transparent',
                  color: active ? theme.accentContrast : theme.textSecondary,
                }}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Tab: Unlocked Characters */}
        {tab === 'characters' ? (
          <div className="flex flex-col gap-2.5 overflow-y-auto pr-0.5">
            {characters.map((entry) => {
              const cTheme = getWorldTheme(entry.profile.worldId);
              const worldName = getWorldInfo(entry.profile.worldId).name;
              return (
                <div
                  key={entry.profile.id}
                  data-vault-character={entry.profile.id}
                  className="flex items-center gap-3 rounded-xl border p-3"
                  style={{
                    backgroundColor: entry.unlocked
                      ? cTheme.accentSoft
                      : theme.surface,
                    borderColor: entry.unlocked
                      ? cTheme.accent
                      : theme.surfaceBorder,
                    opacity: entry.unlocked ? 1 : 0.78,
                  }}
                >
                  <div className="relative shrink-0">
                    <FestivalCharacter
                      characterId={entry.profile.id}
                      mood={entry.unlocked ? 'happy' : 'idle'}
                      variant="avatar"
                      reducedMotion
                      className={`h-14 w-14 ${entry.unlocked ? '' : 'grayscale opacity-50'}`}
                    />
                    {!entry.unlocked ? (
                      <span
                        className="absolute -right-1 -bottom-1 flex h-6 w-6 items-center justify-center rounded-lg border"
                        style={{
                          backgroundColor: theme.surfaceElevated,
                          borderColor: theme.surfaceBorderStrong,
                          color: theme.textMuted,
                        }}
                      >
                        <Lock className="h-3 w-3" />
                      </span>
                    ) : null}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p
                        className="text-sm font-semibold"
                        style={{ color: theme.textPrimary }}
                      >
                        {entry.profile.name}
                      </p>
                      <span
                        className="text-[10px] font-semibold uppercase tracking-wider"
                        style={{
                          color: entry.unlocked ? cTheme.accent : theme.textMuted,
                        }}
                      >
                        {worldName} · {entry.profile.role}
                      </span>
                    </div>
                    <p
                      className="mt-1 text-xs leading-snug"
                      style={{
                        color: entry.unlocked
                          ? theme.textSecondary
                          : theme.textMuted,
                      }}
                    >
                      {entry.unlocked ? entry.bio : entry.unlockHint}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        ) : null}

        {/* Tab 1: Collectible Lantern Skins */}
        {tab === 'lanterns' ? (
          <div className="flex flex-col gap-2.5 overflow-y-auto pr-0.5">
            {LANTERN_SKINS.map((skin) => {
              const isUnlocked = unlockedSkins.includes(skin.id);
              const isEquipped = equippedSkin === skin.id;
              const canAfford = availableStars >= skin.costStars;

              return (
                <div
                  key={skin.id}
                  data-skin-card={skin.id}
                  className="flex items-center justify-between gap-3 rounded-xl border p-3"
                  style={{
                    backgroundColor: isEquipped ? theme.accentSoft : theme.surface,
                    borderColor: isEquipped ? theme.accent : theme.surfaceBorder,
                  }}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border"
                      style={{
                        backgroundColor: 'rgba(10, 8, 18, 0.55)',
                        borderColor: theme.surfaceBorder,
                      }}
                    >
                      <LanternPreviewGlyph
                        skinId={skin.id}
                        bodyColor={skin.bodyColor}
                        rimColor={skin.rimColor}
                        flameCore={skin.flameCore}
                      />
                    </div>
                    <div className="min-w-0">
                      <p
                        className="text-sm font-semibold"
                        style={{ color: theme.textPrimary }}
                      >
                        {skin.name}
                      </p>
                      <p
                        className="text-[11px] leading-snug"
                        style={{ color: theme.textMuted }}
                      >
                        {skin.tagline}
                      </p>
                    </div>
                  </div>

                  {isEquipped ? (
                    <span
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold"
                      style={{
                        backgroundColor: theme.accent,
                        color: theme.accentContrast,
                      }}
                    >
                      <Check className="h-3.5 w-3.5" />
                      Equipped
                    </span>
                  ) : isUnlocked ? (
                    <button
                      type="button"
                      onClick={() => onEquipSkin(skin.id)}
                      className="h-9 shrink-0 rounded-lg border px-3 text-xs font-semibold transition-transform active:scale-95"
                      style={{
                        backgroundColor: theme.surfaceElevated,
                        borderColor: theme.accent,
                        color: theme.accent,
                      }}
                    >
                      Equip
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onUnlockSkin(skin.id)}
                      className="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg border px-3 text-xs font-semibold tabular-nums transition-transform active:scale-95 disabled:cursor-not-allowed disabled:opacity-45"
                      style={{
                        backgroundColor: canAfford
                          ? theme.accent
                          : theme.surfaceElevated,
                        borderColor: canAfford
                          ? theme.accent
                          : theme.surfaceBorder,
                        color: canAfford
                          ? theme.accentContrast
                          : theme.textMuted,
                      }}
                    >
                      <Star className="h-3 w-3 fill-current" />
                      <span>Unlock · {skin.costStars}</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        ) : null}

        {/* Tab 2: Tools Workshop (Spark Hint, Time Freeze, Extra Undo) */}
        {tab === 'tools' ? (
          <div className="flex flex-col gap-2.5 overflow-y-auto pr-0.5">
            {TOOLS_CATALOG.map((tool) => {
              const count = inventory[tool.id];
              const canAfford = availableStars >= tool.costStars;

              return (
                <div
                  key={tool.id}
                  data-tool-card={tool.id}
                  className="flex items-center justify-between gap-3 rounded-xl border p-3"
                  style={{
                    backgroundColor: theme.surface,
                    borderColor: theme.surfaceBorder,
                  }}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border"
                      style={{
                        backgroundColor: 'rgba(10, 8, 18, 0.55)',
                        borderColor: theme.surfaceBorder,
                      }}
                    >
                      <ToolIcon toolId={tool.id} color={tool.accentHex} />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p
                          className="text-sm font-semibold"
                          style={{ color: theme.textPrimary }}
                        >
                          {tool.name}
                        </p>
                        <span
                          className="tabular-nums rounded px-1.5 py-0.5 text-[10px] font-bold"
                          style={{
                            backgroundColor: 'rgba(255,255,255,0.08)',
                            color: theme.accent,
                          }}
                        >
                          Owned: {count}
                        </span>
                      </div>
                      <p
                        className="mt-0.5 text-[11px] leading-snug"
                        style={{ color: theme.textMuted }}
                      >
                        {tool.description}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => onCraftTool(tool.id)}
                    className="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg border px-3 text-xs font-semibold tabular-nums transition-transform active:scale-95 disabled:cursor-not-allowed disabled:opacity-45"
                    style={{
                      backgroundColor: canAfford
                        ? theme.accent
                        : theme.surfaceElevated,
                      borderColor: canAfford
                        ? theme.accent
                        : theme.surfaceBorder,
                      color: canAfford
                        ? theme.accentContrast
                        : theme.textMuted,
                    }}
                  >
                    <Star className="h-3 w-3 fill-current" />
                    <span>+1 · {tool.costStars}</span>
                  </button>
                </div>
              );
            })}
          </div>
        ) : null}

        {/* Tab: Saved Beam-Art Postcards */}
        {tab === 'postcards' ? (
          <div className="flex flex-1 flex-col overflow-y-auto pr-0.5">
            {savedPostcards.length === 0 ? (
              <div
                data-testid="vault-postcards-empty"
                className="flex flex-col items-center gap-2 rounded-xl border p-6 text-center"
                style={{
                  backgroundColor: theme.surface,
                  borderColor: theme.surfaceBorder,
                }}
              >
                <ImageIcon className="h-7 w-7" style={{ color: theme.accent }} />
                <p
                  className="text-sm font-semibold"
                  style={{ color: theme.textPrimary }}
                >
                  No Postcards Saved Yet
                </p>
                <p className="text-xs leading-relaxed" style={{ color: theme.textMuted }}>
                  Clear any stage to turn your solved light path into Rangoli, Alpona, or Snowflake art.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                {savedPostcards.map((postcard) => {
                  const styleMeta = getArtStyleMeta(postcard.style);
                  const justSaved = savedPostcardId === postcard.id;
                  return (
                    <div
                      key={postcard.id}
                      data-vault-postcard={postcard.id}
                      className="flex flex-col gap-2 rounded-xl border p-2.5"
                      style={{
                        backgroundColor: theme.surface,
                        borderColor: theme.surfaceBorder,
                      }}
                    >
                      <PostcardThumbnailCanvas postcard={postcard} />
                      <div>
                        <p
                          className="truncate text-xs font-semibold"
                          style={{ color: theme.textPrimary }}
                        >
                          {postcard.stageTitle}
                        </p>
                        <p
                          className="text-[11px] tabular-nums"
                          style={{ color: theme.accent }}
                        >
                          {styleMeta.label} · {postcard.stars}★
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDownloadSavedPostcard(postcard)}
                        className="flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border text-[11px] font-semibold transition-transform active:scale-95"
                        style={{
                          backgroundColor: theme.surfaceElevated,
                          borderColor: theme.accent,
                          color: theme.accent,
                        }}
                      >
                        {justSaved ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <Download className="h-3.5 w-3.5" />
                        )}
                        <span>{justSaved ? 'Saved PNG' : 'Download PNG'}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : null}

        {/* Tab: Badges */}
        {tab === 'badges' ? (
          <div className="grid grid-cols-2 gap-2.5 overflow-y-auto pr-0.5">
            {badges.map((badge) => {
              const bTheme = getWorldTheme(badge.accentWorld);
              return (
                <div
                  key={badge.id}
                  data-vault-badge={badge.id}
                  className="flex flex-col gap-1.5 rounded-xl border p-3"
                  style={{
                    backgroundColor: badge.unlocked
                      ? bTheme.accentSoft
                      : theme.surface,
                    borderColor: badge.unlocked
                      ? bTheme.accent
                      : theme.surfaceBorder,
                    opacity: badge.unlocked ? 1 : 0.78,
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className="flex h-7 w-7 items-center justify-center rounded-lg"
                      style={{
                        backgroundColor: badge.unlocked
                          ? bTheme.accent
                          : 'rgba(255,255,255,0.06)',
                        color: badge.unlocked
                          ? bTheme.accentContrast
                          : theme.textMuted,
                      }}
                    >
                      {badge.unlocked ? (
                        <Award className="h-4 w-4" />
                      ) : (
                        <Lock className="h-3.5 w-3.5" />
                      )}
                    </span>
                    <span
                      className="tabular-nums text-[11px] font-semibold"
                      style={{
                        color: badge.unlocked ? bTheme.accent : theme.textMuted,
                      }}
                    >
                      {badge.unlocked ? (
                        <Check className="inline h-3.5 w-3.5" />
                      ) : (
                        badge.progressLabel
                      )}
                    </span>
                  </div>
                  <p
                    className="text-xs font-semibold"
                    style={{ color: theme.textPrimary }}
                  >
                    {badge.title}
                  </p>
                  <p
                    className="text-[11px] leading-snug"
                    style={{ color: theme.textMuted }}
                  >
                    {badge.requirement}
                  </p>
                </div>
              );
            })}
          </div>
        ) : null}

        {/* Tab: Festival Fact Cards */}
        {tab === 'facts' ? (
          <div className="flex flex-col gap-2.5 overflow-y-auto pr-0.5">
            {factCards.map((card) => {
              const fTheme = getWorldTheme(card.worldId);
              const worldName = getWorldInfo(card.worldId).name;
              return (
                <div
                  key={card.id}
                  data-vault-fact={card.id}
                  className="flex flex-col gap-1.5 rounded-xl border p-3.5"
                  style={{
                    backgroundColor: card.unlocked
                      ? fTheme.accentSoft
                      : theme.surface,
                    borderColor: card.unlocked
                      ? fTheme.accent
                      : theme.surfaceBorder,
                    opacity: card.unlocked ? 1 : 0.78,
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider"
                      style={{
                        color: card.unlocked ? fTheme.accent : theme.textMuted,
                      }}
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      {worldName} · {card.traditionTag}
                    </span>
                    {card.unlocked ? (
                      <Check
                        className="h-3.5 w-3.5"
                        style={{ color: fTheme.accent }}
                      />
                    ) : (
                      <Lock
                        className="h-3.5 w-3.5"
                        style={{ color: theme.textMuted }}
                      />
                    )}
                  </div>
                  <p
                    className="font-display text-sm font-semibold tracking-wide"
                    style={{ color: theme.textPrimary }}
                  >
                    {card.title}
                  </p>
                  <p
                    className="text-xs leading-relaxed"
                    style={{
                      color: card.unlocked
                        ? theme.textSecondary
                        : theme.textMuted,
                    }}
                  >
                    {card.unlocked ? card.fact : `Locked · ${card.unlockHint}`}
                  </p>
                </div>
              );
            })}
          </div>
        ) : null}
      </div>
    </div>
  );
}

interface StatsModalProps {
  theme: WorldTheme;
  stats: PlayerStats;
  onClose: () => void;
}

export function StatsModal({ theme, stats, onClose }: StatsModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Player stats"
      className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(6, 4, 8, 0.78)' }}
      onClick={onClose}
    >
      <div
        className="flex w-full max-w-sm flex-col gap-4 rounded-2xl border p-5"
        style={{
          backgroundColor: theme.surfaceElevated,
          borderColor: theme.surfaceBorderStrong,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div>
            <h2
              className="font-display text-xl font-semibold tracking-wider"
              style={{ color: theme.textPrimary }}
            >
              Stats
            </h2>
            <p className="text-xs" style={{ color: theme.accent }}>
              {stats.completionPercent}% journey complete
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close stats"
            className="flex h-10 w-10 items-center justify-center rounded-xl border transition-transform active:scale-95"
            style={{
              backgroundColor: theme.surface,
              borderColor: theme.surfaceBorder,
              color: theme.textSecondary,
            }}
          >
            <X className="h-4 w-4" />
          </button>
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
              Cleared
            </p>
            <p
              className="font-display mt-0.5 text-xl font-semibold"
              style={{ color: theme.textPrimary }}
            >
              {stats.completedCount}
              <span className="text-xs font-normal" style={{ color: theme.textMuted }}>
                /{stats.totalLevels}
              </span>
            </p>
          </div>
          <div>
            <p
              className="text-[11px] uppercase tracking-wider"
              style={{ color: theme.textMuted }}
            >
              Stars
            </p>
            <p
              className="font-display mt-0.5 text-xl font-semibold"
              style={{ color: theme.accent }}
            >
              {stats.earnedStars}
              <span className="text-xs font-normal" style={{ color: theme.textMuted }}>
                /{stats.maxStars}
              </span>
            </p>
          </div>
          <div>
            <p
              className="text-[11px] uppercase tracking-wider"
              style={{ color: theme.textMuted }}
            >
              Perfect
            </p>
            <p
              className="font-display mt-0.5 text-xl font-semibold"
              style={{ color: theme.textPrimary }}
            >
              {stats.perfectCount}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          {stats.worlds.map((ws) => {
            const wInfo = getWorldInfo(ws.id);
            const wTheme = getWorldTheme(ws.id);
            const pct =
              ws.total > 0 ? Math.round((ws.completed / ws.total) * 100) : 0;
            return (
              <div key={ws.id} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span
                    className="font-semibold"
                    style={{ color: theme.textPrimary }}
                  >
                    {wInfo.name}
                  </span>
                  <span
                    className="tabular-nums flex items-center gap-1.5"
                    style={{ color: theme.textSecondary }}
                  >
                    <span>
                      {ws.completed}/{ws.total}
                    </span>
                    <span style={{ color: theme.textMuted }}>·</span>
                    <span
                      className="inline-flex items-center gap-0.5"
                      style={{ color: wTheme.accent }}
                    >
                      <Star className="h-3 w-3 fill-current" />
                      {ws.stars}/{ws.maxStars}
                    </span>
                  </span>
                </div>
                <div
                  className="h-2 w-full overflow-hidden rounded-full"
                  style={{ backgroundColor: 'rgba(255,255,255,0.08)' }}
                >
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: wTheme.accent,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
