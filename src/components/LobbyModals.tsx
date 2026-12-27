import { Award, Check, Lock, Star, X } from 'lucide-react';
import type { PlayerStats, VaultBadge } from '../engine/lobby';
import { getWorldInfo } from '../levels/worlds';
import { getWorldTheme, type WorldTheme } from '../styles/theme';

interface VaultModalProps {
  theme: WorldTheme;
  badges: VaultBadge[];
  onClose: () => void;
}

export function VaultModal({ theme, badges, onClose }: VaultModalProps) {
  const unlockedCount = badges.filter((b) => b.unlocked).length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Vault keepsakes"
      className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(6, 4, 8, 0.78)' }}
      onClick={onClose}
    >
      <div
        className="flex max-h-[82vh] w-full max-w-sm flex-col gap-4 rounded-2xl border p-5"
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
              Vault
            </h2>
            <p
              className="tabular-nums text-xs"
              style={{ color: theme.accent }}
            >
              {unlockedCount}/{badges.length} keepsakes unlocked
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close vault"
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

        <div className="grid grid-cols-2 gap-2.5 overflow-y-auto pr-0.5">
          {badges.map((badge) => {
            const bTheme = getWorldTheme(badge.accentWorld);
            return (
              <div
                key={badge.id}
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
