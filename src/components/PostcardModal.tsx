import { useEffect, useRef, useState } from 'react';
import { Check, Download, X } from 'lucide-react';
import {
  ART_STYLE_LIST,
  getArtStyleMeta,
  getDefaultArtStyleForWorld,
  type PostcardArtStyle,
} from '../engine/postcardArt';
import {
  exportPostcardPng,
  POSTCARD_HEIGHT,
  POSTCARD_WIDTH,
  renderPostcardCanvas,
} from '../engine/postcardRenderer';
import { formatTimer } from '../engine/scoring';
import type { BeamSegment, LevelDefinition } from '../engine/types';
import type { WorldTheme } from '../styles/theme';

interface PostcardModalProps {
  open: boolean;
  level: LevelDefinition;
  worldName: string;
  guideName: string;
  theme: WorldTheme;
  beamSegments: readonly BeamSegment[];
  stars: number;
  moves: number;
  elapsedSeconds: number;
  onSaveToVault?: (style: PostcardArtStyle) => void;
  onClose: () => void;
}

export function PostcardModal({
  open,
  level,
  worldName,
  guideName,
  theme,
  beamSegments,
  stars,
  moves,
  elapsedSeconds,
  onSaveToVault,
  onClose,
}: PostcardModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [style, setStyle] = useState<PostcardArtStyle>(() =>
    getDefaultArtStyleForWorld(level.worldId),
  );
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // Sync default art style whenever the stage/world changes or modal reopens
  useEffect(() => {
    if (open) {
      setStyle(getDefaultArtStyleForWorld(level.worldId));
      setSavedNotice(null);
    }
  }, [open, level.id, level.worldId]);

  const formattedTime = formatTimer(elapsedSeconds);

  useEffect(() => {
    if (!open || !canvasRef.current) return;
    renderPostcardCanvas(canvasRef.current, {
      worldId: level.worldId,
      worldName,
      stageNumber: level.number,
      stageTitle: level.title,
      guideName,
      cols: level.cols,
      rows: level.rows,
      segments: beamSegments,
      style,
      stars,
      moves,
      formattedTime,
    });
  }, [
    open,
    level.worldId,
    level.number,
    level.title,
    level.cols,
    level.rows,
    worldName,
    guideName,
    beamSegments,
    style,
    stars,
    moves,
    formattedTime,
  ]);

  if (!open) return null;

  const activeMeta = getArtStyleMeta(style);

  const handleDownload = () => {
    if (saving) return;
    setSaving(true);
    setSavedNotice(null);
    try {
      const { blob, dataUrl, filename } = exportPostcardPng(level.id, {
        worldId: level.worldId,
        worldName,
        stageNumber: level.number,
        stageTitle: level.title,
        guideName,
        cols: level.cols,
        rows: level.rows,
        segments: beamSegments,
        style,
        stars,
        moves,
        formattedTime,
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
      onSaveToVault?.(style);
      setSavedNotice(`Saved ${filename} · In Vault`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Beam art postcard"
      className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(6, 4, 8, 0.84)' }}
    >
      <div
        className="flex max-h-[94dvh] w-full max-w-md flex-col gap-3.5 overflow-y-auto rounded-2xl border p-4 sm:p-5"
        style={{
          backgroundColor: theme.surfaceElevated,
          borderColor: theme.accent,
        }}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              className="font-display text-lg font-semibold tracking-wider sm:text-xl"
              style={{ color: theme.textPrimary }}
            >
              Beam Art Postcard
            </h2>
            <p className="text-xs" style={{ color: theme.textSecondary }}>
              {level.title} · {activeMeta.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close postcard"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-transform active:scale-95"
            style={{
              backgroundColor: theme.surface,
              borderColor: theme.surfaceBorder,
              color: theme.textPrimary,
            }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Art Style Switcher (Rangoli / Alpona / Snowflake) */}
        <div
          role="tablist"
          aria-label="Postcard art style"
          className="grid grid-cols-3 gap-1.5 rounded-xl border p-1"
          style={{
            backgroundColor: theme.surface,
            borderColor: theme.surfaceBorder,
          }}
        >
          {ART_STYLE_LIST.map((option) => {
            const optionMeta = getArtStyleMeta(option);
            const selected = option === style;
            return (
              <button
                key={option}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => {
                  setStyle(option);
                  setSavedNotice(null);
                }}
                className="h-9 rounded-lg text-xs font-semibold tracking-wide transition-colors"
                style={{
                  backgroundColor: selected ? theme.accent : 'transparent',
                  color: selected ? theme.accentContrast : theme.textSecondary,
                }}
              >
                {optionMeta.label}
              </button>
            );
          })}
        </div>

        {/* Live High-Res Postcard Canvas Preview */}
        <div
          className="flex items-center justify-center overflow-hidden rounded-xl border p-2"
          style={{
            backgroundColor: 'rgba(10, 8, 16, 0.72)',
            borderColor: theme.surfaceBorder,
          }}
        >
          <canvas
            ref={canvasRef}
            width={POSTCARD_WIDTH}
            height={POSTCARD_HEIGHT}
            data-testid="postcard-canvas"
            className="aspect-[3/4] max-h-[46dvh] w-auto max-w-full rounded-lg shadow-lg sm:max-h-[52dvh]"
          />
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={handleDownload}
            disabled={saving}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-semibold transition-transform active:scale-[0.98] disabled:opacity-60"
            style={{
              backgroundColor: theme.accent,
              color: theme.accentContrast,
            }}
          >
            {savedNotice ? <Check size={16} /> : <Download size={16} />}
            <span>{saving ? 'Preparing PNG...' : 'Download PNG'}</span>
          </button>

          {savedNotice ? (
            <p
              data-testid="postcard-saved-status"
              className="text-center text-xs font-medium"
              style={{ color: theme.accent }}
            >
              {savedNotice}
            </p>
          ) : null}

          <button
            type="button"
            onClick={onClose}
            className="h-10 w-full rounded-xl border text-sm font-medium transition-transform active:scale-[0.98]"
            style={{
              backgroundColor: theme.surface,
              borderColor: theme.surfaceBorder,
              color: theme.textPrimary,
            }}
          >
            Back to Stage
          </button>
        </div>
      </div>
    </div>
  );
}
