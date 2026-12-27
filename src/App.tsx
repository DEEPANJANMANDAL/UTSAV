import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { audioManager } from './audio/audioManager';
import { GameCanvas } from './components/GameCanvas';
import type { CanvasBoardState } from './engine/canvasRenderer';
import { toggleMirrorOrientation, traceLightPath } from './engine/lightPath';
import { getBackScreen, getBodyGameState } from './engine/navigation';
import { clearProgress, loadProgress, saveProgress } from './engine/storage';
import type {
  GridCoord,
  LevelDefinition,
  SavedProgress,
  ScreenId,
  TileConfig,
} from './engine/types';
import { getLevelById, getLevelsForWorld } from './levels/levels';
import { LevelSelectScreen } from './screens/LevelSelectScreen';
import { PlayScreen } from './screens/PlayScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { TitleScreen } from './screens/TitleScreen';
import { WorldSelectScreen } from './screens/WorldSelectScreen';
import { getWorldCssVars, getWorldTheme, type WorldId } from './styles/theme';

function cloneTiles(tiles: readonly TileConfig[]): TileConfig[] {
  return tiles.map((tile) => ({ ...tile }));
}

function getInitialAutostart(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  } catch {
    return false;
  }
}

function getInitialLevelId(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return new URLSearchParams(window.location.search).get('level');
  } catch {
    return null;
  }
}

export default function App() {
  const initialProgress = useMemo(() => loadProgress(), []);
  const autostart = useMemo(() => getInitialAutostart(), []);
  const requestedLevel = useMemo(() => {
    const id = getInitialLevelId();
    return id ? getLevelById(id) : undefined;
  }, []);

  const initialWorldId = requestedLevel?.worldId ?? initialProgress.lastWorldId;
  const initialLevel =
    requestedLevel ?? getLevelsForWorld(initialWorldId)[0];

  const [progress, setProgress] = useState<SavedProgress>(initialProgress);
  const [worldId, setWorldId] = useState<WorldId>(initialWorldId);
  const [screen, setScreen] = useState<ScreenId>(
    autostart || requestedLevel ? 'play' : 'title',
  );
  const [paused, setPaused] = useState(false);

  const worldLevels = useMemo(() => getLevelsForWorld(worldId), [worldId]);
  const [activeLevel, setActiveLevel] = useState<LevelDefinition>(initialLevel);
  const [boardTiles, setBoardTiles] = useState<TileConfig[]>(() =>
    cloneTiles(initialLevel.tiles),
  );
  const [moves, setMoves] = useState(0);
  const [levelComplete, setLevelComplete] = useState(false);

  const completionHandledRef = useRef(false);

  const theme = useMemo(() => getWorldTheme(worldId), [worldId]);
  const cssVars = useMemo(() => getWorldCssVars(theme), [theme]);

  const trace = useMemo(
    () => traceLightPath(activeLevel.cols, activeLevel.rows, boardTiles),
    [activeLevel.cols, activeLevel.rows, boardTiles],
  );

  const boardState: CanvasBoardState | null = useMemo(() => {
    if (screen !== 'play') return null;
    return {
      cols: activeLevel.cols,
      rows: activeLevel.rows,
      tiles: boardTiles,
      trace,
      completed: levelComplete,
    };
  }, [screen, activeLevel.cols, activeLevel.rows, boardTiles, trace, levelComplete]);

  // Sync audio mute state
  useEffect(() => {
    audioManager.setMuted(progress.muted);
  }, [progress.muted]);

  // Persist progress changes to localStorage
  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  // Mirror game state to document.body.dataset.state
  useEffect(() => {
    document.body.dataset.state = getBodyGameState(
      screen,
      paused,
      levelComplete,
    );
  }, [screen, paused, levelComplete]);

  // Update theme-color meta for mobile browsers
  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', theme.bgDeep);
    }
  }, [theme.bgDeep]);

  const loadLevel = useCallback((level: LevelDefinition) => {
    completionHandledRef.current = false;
    setWorldId(level.worldId);
    setActiveLevel(level);
    setBoardTiles(cloneTiles(level.tiles));
    setMoves(0);
    setLevelComplete(false);
    setPaused(false);
    setScreen('play');
  }, []);

  const handleStart = useCallback(() => {
    audioManager.playWorldChime();
    const levels = getLevelsForWorld(worldId);
    const firstLevel = levels[0];
    if (firstLevel) {
      loadLevel(firstLevel);
    }
  }, [worldId, loadLevel]);

  const handleOpenWorlds = useCallback(() => {
    audioManager.playTap();
    setPaused(false);
    setScreen('worlds');
  }, []);

  const handleOpenSettings = useCallback(() => {
    audioManager.playTap();
    setScreen('settings');
  }, []);

  const handleSelectWorld = useCallback((nextWorldId: WorldId) => {
    audioManager.playWorldChime();
    setWorldId(nextWorldId);
    setProgress((prev) => ({ ...prev, lastWorldId: nextWorldId }));
    const nextLevels = getLevelsForWorld(nextWorldId);
    if (nextLevels[0]) {
      setActiveLevel(nextLevels[0]);
      setBoardTiles(cloneTiles(nextLevels[0].tiles));
    }
    setScreen('levels');
  }, []);

  const handleSelectLevel = useCallback(
    (level: LevelDefinition) => {
      audioManager.playTap();
      loadLevel(level);
    },
    [loadLevel],
  );

  const handleRestartLevel = useCallback(() => {
    audioManager.playTap();
    completionHandledRef.current = false;
    setBoardTiles(cloneTiles(activeLevel.tiles));
    setMoves(0);
    setLevelComplete(false);
    setPaused(false);
  }, [activeLevel]);

  const handleNextLevel = useCallback(() => {
    audioManager.playTap();
    const currentIndex = worldLevels.findIndex((l) => l.id === activeLevel.id);
    const next = worldLevels[currentIndex + 1];
    if (next) {
      loadLevel(next);
    } else {
      setScreen('worlds');
    }
  }, [worldLevels, activeLevel.id, loadLevel]);

  const handleTileTap = useCallback(
    (coord: GridCoord) => {
      if (paused || levelComplete) return;

      setBoardTiles((prev) => {
        const idx = prev.findIndex(
          (t) => t.col === coord.col && t.row === coord.row,
        );
        if (idx === -1) return prev;
        const tile = prev[idx];
        if (tile.kind !== 'mirror' || tile.locked || !tile.orientation) {
          return prev;
        }
        const next = prev.slice();
        next[idx] = {
          ...tile,
          orientation: toggleMirrorOrientation(tile.orientation),
        };
        audioManager.playMirrorTurn();
        setMoves((m) => m + 1);
        return next;
      });
    },
    [paused, levelComplete],
  );

  // Detect starter level completion
  useEffect(() => {
    if (screen !== 'play' || levelComplete || completionHandledRef.current) {
      return;
    }
    if (trace.allReceiversLit && moves > 0) {
      completionHandledRef.current = true;
      audioManager.playLevelLit();
      setLevelComplete(true);
      setProgress((prev) => {
        if (prev.completedLevelIds.includes(activeLevel.id)) {
          return prev;
        }
        return {
          ...prev,
          completedLevelIds: [...prev.completedLevelIds, activeLevel.id],
        };
      });
    }
  }, [screen, levelComplete, trace.allReceiversLit, moves, activeLevel.id]);

  const handleToggleMute = useCallback(() => {
    setProgress((prev) => {
      const nextMuted = !prev.muted;
      audioManager.setMuted(nextMuted);
      if (!nextMuted) {
        audioManager.playTap();
      }
      return { ...prev, muted: nextMuted };
    });
  }, []);

  const handleToggleReducedMotion = useCallback(() => {
    audioManager.playTap();
    setProgress((prev) => ({ ...prev, reducedMotion: !prev.reducedMotion }));
  }, []);

  const handleResetProgress = useCallback(() => {
    audioManager.playTap();
    const fresh = clearProgress();
    setProgress(fresh);
    setWorldId(fresh.lastWorldId);
  }, []);

  const handleBack = useCallback(() => {
    audioManager.playTap();
    setPaused(false);
    setScreen((current) => getBackScreen(current));
  }, []);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();

      if (screen === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        handleStart();
        return;
      }

      if (key === 'm') {
        handleToggleMute();
        return;
      }

      if (screen === 'play') {
        if (e.key === 'Escape' || key === 'p') {
          if (!levelComplete) {
            setPaused((p) => !p);
          }
          return;
        }
        if (key === 'r') {
          handleRestartLevel();
          return;
        }
      } else if (e.key === 'Escape' && screen !== 'title') {
        handleBack();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    screen,
    levelComplete,
    handleStart,
    handleToggleMute,
    handleRestartLevel,
    handleBack,
  ]);

  const hasNextLevel = useMemo(() => {
    const idx = worldLevels.findIndex((l) => l.id === activeLevel.id);
    return idx >= 0 && idx < worldLevels.length - 1;
  }, [worldLevels, activeLevel.id]);

  return (
    <div
      className="relative h-full w-full overflow-hidden select-none"
      style={cssVars as React.CSSProperties}
    >
      {/* Persistent isolated HTML5 2D Canvas */}
      <GameCanvas
        theme={theme}
        showBoard={screen === 'play'}
        board={boardState}
        reducedMotion={progress.reducedMotion}
        interactive={screen === 'play' && !paused && !levelComplete}
        onTileTap={handleTileTap}
      />

      {screen === 'title' ? (
        <TitleScreen
          theme={theme}
          muted={progress.muted}
          onStart={handleStart}
          onOpenWorlds={handleOpenWorlds}
          onOpenSettings={handleOpenSettings}
          onToggleMute={handleToggleMute}
        />
      ) : null}

      {screen === 'worlds' ? (
        <WorldSelectScreen
          activeWorldId={worldId}
          theme={theme}
          completedLevelIds={progress.completedLevelIds}
          muted={progress.muted}
          onSelectWorld={handleSelectWorld}
          onBack={handleBack}
          onToggleMute={handleToggleMute}
        />
      ) : null}

      {screen === 'levels' ? (
        <LevelSelectScreen
          worldId={worldId}
          levels={worldLevels}
          theme={theme}
          completedLevelIds={progress.completedLevelIds}
          muted={progress.muted}
          onSelectLevel={handleSelectLevel}
          onBack={handleBack}
          onToggleMute={handleToggleMute}
        />
      ) : null}

      {screen === 'play' ? (
        <PlayScreen
          level={activeLevel}
          theme={theme}
          muted={progress.muted}
          paused={paused}
          completed={levelComplete}
          moves={moves}
          litTargets={trace.litReceivers.length}
          totalTargets={trace.totalReceivers}
          hasNextLevel={hasNextLevel}
          onBack={handleBack}
          onToggleMute={handleToggleMute}
          onRestart={handleRestartLevel}
          onTogglePause={() => setPaused((p) => !p)}
          onNextLevel={handleNextLevel}
          onOpenWorlds={handleOpenWorlds}
          onGoTitle={() => {
            audioManager.playTap();
            setPaused(false);
            setScreen('title');
          }}
        />
      ) : null}

      {screen === 'settings' ? (
        <SettingsScreen
          theme={theme}
          muted={progress.muted}
          reducedMotion={progress.reducedMotion}
          completedCount={progress.completedLevelIds.length}
          onToggleMute={handleToggleMute}
          onToggleReducedMotion={handleToggleReducedMotion}
          onResetProgress={handleResetProgress}
          onBack={handleBack}
        />
      ) : null}
    </div>
  );
}
