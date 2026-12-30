import { X } from 'lucide-react';
import {
  PUZZLE_EQUIPMENT,
  type EquipmentGuideEntry,
  type EquipmentId,
} from '../engine/equipment';
import type { WorldTheme } from '../styles/theme';

interface EquipmentGuideModalProps {
  theme: WorldTheme;
  onClose: () => void;
}

function EquipmentGlyph({ id, color }: { id: EquipmentId; color: string }) {
  return (
    <svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true">
      {id === 'mirror' ? (
        <>
          <rect
            x="5"
            y="5"
            width="26"
            height="26"
            rx="6"
            fill="rgba(227, 178, 91, 0.14)"
            stroke={color}
            strokeOpacity="0.45"
          />
          <line
            x1="10"
            y1="26"
            x2="26"
            y2="10"
            stroke={color}
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          <line
            x1="11"
            y1="25"
            x2="25"
            y2="11"
            stroke="#FFFDF0"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </>
      ) : id === 'arrow' ? (
        <>
          <rect
            x="5"
            y="5"
            width="26"
            height="26"
            rx="6"
            fill="rgba(247, 198, 94, 0.14)"
            stroke={color}
            strokeWidth="1.4"
          />
          <path
            d="M11 18 H24 M19 12 L25 18 L19 24"
            fill="none"
            stroke={color}
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      ) : id === 'splitter' ? (
        <>
          <rect
            x="5"
            y="5"
            width="26"
            height="26"
            rx="6"
            fill="rgba(125, 211, 252, 0.14)"
            stroke="#BAE6FD"
            strokeWidth="1.4"
          />
          <line
            x1="10"
            y1="26"
            x2="26"
            y2="10"
            stroke={color}
            strokeWidth="5"
            strokeLinecap="round"
          />
          <polygon points="18,14 22,18 18,22 14,18" fill="#FFFFFF" />
        </>
      ) : id === 'portal' ? (
        <>
          <circle
            cx="18"
            cy="18"
            r="11"
            fill="rgba(59, 28, 92, 0.68)"
            stroke={color}
            strokeWidth="2"
            strokeDasharray="4 3"
          />
          <circle cx="18" cy="18" r="7" fill="none" stroke="#F3E8FF" strokeWidth="1.4" />
          <text
            x="18"
            y="21.5"
            textAnchor="middle"
            fill="#F3E8FF"
            fontSize="10"
            fontWeight="700"
          >
            A
          </text>
        </>
      ) : id === 'gate' ? (
        <>
          <rect
            x="6"
            y="6"
            width="24"
            height="24"
            rx="5"
            fill="rgba(130, 32, 42, 0.36)"
            stroke={color}
            strokeWidth="1.6"
          />
          <line x1="14" y1="8" x2="14" y2="28" stroke={color} strokeWidth="2.2" />
          <line x1="22" y1="8" x2="22" y2="28" stroke={color} strokeWidth="2.2" />
          <line x1="8" y1="18" x2="28" y2="18" stroke="#E3B25B" strokeWidth="2.2" />
        </>
      ) : (
        <>
          <rect x="15" y="5" width="6" height="4" fill="#D4A14B" rx="1" />
          <circle cx="18" cy="20" r="10" fill={color} fillOpacity="0.88" stroke="#DCFCE7" strokeWidth="1.6" />
          <path d="M18 14 L23 20 L18 25 L13 20 Z" fill="none" stroke="#FFFFFF" strokeWidth="1.4" />
        </>
      )}
    </svg>
  );
}

export function EquipmentGuideModal({
  theme,
  onClose,
}: EquipmentGuideModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Equipment guide"
      className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(6, 4, 8, 0.78)' }}
      onClick={onClose}
    >
      <div
        className="flex max-h-[86dvh] w-full max-w-md flex-col gap-3 rounded-2xl border p-4 sm:p-5"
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
              Equipment Guide
            </h2>
            <p className="mt-0.5 text-xs" style={{ color: theme.accent }}>
              Optical gear unlocked across all 18 festival stages
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close equipment guide"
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

        <div className="flex flex-col gap-2.5 overflow-y-auto pr-0.5">
          {PUZZLE_EQUIPMENT.map((item: EquipmentGuideEntry) => (
            <div
              key={item.id}
              data-equipment-card={item.id}
              className="flex items-center gap-3 rounded-xl border p-3"
              style={{
                backgroundColor: theme.surface,
                borderColor: theme.surfaceBorder,
              }}
            >
              <div
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border"
                style={{
                  backgroundColor: 'rgba(10, 8, 18, 0.55)',
                  borderColor: theme.surfaceBorder,
                }}
              >
                <EquipmentGlyph id={item.id} color={item.accentHex} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p
                    className="text-sm font-semibold"
                    style={{ color: theme.textPrimary }}
                  >
                    {item.name}
                  </p>
                  <span
                    className="shrink-0 text-[10px] font-bold uppercase tracking-wider"
                    style={{ color: item.accentHex }}
                  >
                    {item.unlockStageLabel}
                  </span>
                </div>
                <p
                  className="mt-0.5 text-xs leading-snug"
                  style={{ color: theme.textSecondary }}
                >
                  {item.summary}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
