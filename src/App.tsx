import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { clampVolume, DEFAULT_VOLUME_SETTINGS } from './audio/audioConfig';
import { audioManager } from './audio/audioManager';
import { GameCanvas } from './components/GameCanvas';
import type { CanvasBoardState } from './engine/canvasRenderer';
import {
  getDhakBeatState,
  levelHasGates,
} from './engine/dhakBeat';
import {
  consumeTool,
  craftToolWithStars,
  equipLanternSkin,
  FREE_UNDOS_PER_STAGE,
  getEquippedSkin,
  getToolInventory,
  TIME_FREEZE_DURATION_SECONDS,
  unlockLanternSkin,
} from './engine/collectibles';
import { getCharacterForWorld } from './engine/characters';
import { getDailyPuzzle } from './engine/lobby';
import {
  tileKey,
  toggleMirrorOrientation,
  traceLightPath,
} from './engine/lightPath';
import { getBackScreen, getBodyGameState } from './engine/navigation';
import {
  getDefaultArtStyleForWorld,
  type PostcardArtStyle,
} from './engine/postcardArt';
import { calculateStarRating, findHintTile } from './engine/scoring';
import {
  clearProgress,
  loadProgress,
  recordLevelCompletion,
  saveProgress,
} from './engine/storage';
import { upsertSavedPostcard } from './engine/vault';
import {
  advanceTutorial,
  isTutorialTileAllowed,
  TUTORIAL_LEVEL,
  type TutorialStep,
} from './engine/tutorial';
import type {
  GridCoord,
  LanternSkinId,
  LevelDefinition,
  SavedProgress,
  ScreenId,
  TileConfig,
  ToolId,
} from './engine/types';
import {
  getLevelById,
  getLevelsForWorld,
  getNextLevelInWorld,
  LEVELS,
} from './levels/levels';
import { LandingScreen } from './screens/LandingScreen';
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

function getInitialTutorial(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return new URLSearchParams(window.location.search).get('tutorial') === '1';
  } catch {
    return false;
  }
}

function getInitialScreenParam(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return new URLSearchParams(window.location.search).get('screen');
  } catch {
    return null;
  }
}

export default function App() {
  const initialProgress = useMemo(() => loadProgress(), []);
  const autostart = useMemo(() => getInitialAutostart(), []);
  const requestedTutorial = useMemo(() => getInitialTutorial(), []);
  const requestedLevel = useMemo(() => {
    const id = getInitialLevelId();
    return id ? getLevelById(id) : undefined;
  }, []);

  const initialWorldId = requestedTutorial
    ? 'diwali'
    : (requestedLevel?.worldId ?? initialProgress.lastWorldId);
  const initialLevel = requestedTutorial
    ? TUTORIAL_LEVEL
    : (requestedLevel ?? getLevelsForWorld(initialWorldId)[0]);

  const requestedScreen = useMemo(() => getInitialScreenParam(), []);
  const [progress, setProgress] = useState<SavedProgress>(initialProgress);
  const [worldId, setWorldId] = useState<WorldId>(initialWorldId);
  const [screen, setScreen] = useState<ScreenId>(() => {
    if (autostart || requestedLevel || requestedTutorial) return 'play';
    if (requestedScreen === 'lobby' || requestedScreen === 'title') return 'title';
    return 'landing';
  });
  const [paused, setPaused] = useState(false);
  const [tutorialStep, setTutorialStep] = useState<TutorialStep | null>(
    requestedTutorial ? 'rotate' : null,
  );

  const worldLevels = useMemo(() => getLevelsForWorld(worldId), [worldId]);
  const [activeLevel, setActiveLevel] = useState<LevelDefinition>(initialLevel);
  const [boardTiles, setBoardTiles] = useState<TileConfig[]>(() =>
    cloneTiles(initialLevel.tiles),
  );
  const [history, setHistory] = useState<TileConfig[][]>([]);
  const [moves, setMoves] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [hintCoord, setHintCoord] = useState<GridCoord | null>(null);
  const [freeUndoRemaining, setFreeUndoRemaining] = useState<number>(
    FREE_UNDOS_PER_STAGE,
  );
  const [freezeSecondsRemaining, setFreezeSecondsRemaining] = useState(0);
  const [sparkUsed, setSparkUsed] = useState(false);
  const [levelComplete, setLevelComplete] = useState(false);
  const [earnedStars, setEarnedStars] = useState(0);
  const [beatTimeSeconds, setBeatTimeSeconds] = useState(0);
  const [sandhiProgress, setSandhiProgress] = useState(0);
  const [treeStarProgress, setTreeStarProgress] = useState(0);

  const completionHandledRef = useRef(false);
  const lastBeatIndexRef = useRef(0);
  const prevLitCountRef = useRef(0);
  const toolInventory = useMemo(() => getToolInventory(progress), [progress]);
  const equippedLanternSkin = useMemo(() => getEquippedSkin(progress), [progress]);

  const masterVolume = progress.masterVolume ?? DEFAULT_VOLUME_SETTINGS.masterVolume;
  const musicVolume = progress.musicVolume ?? DEFAULT_VOLUME_SETTINGS.musicVolume;
  const sfxVolume = progress.sfxVolume ?? DEFAULT_VOLUME_SETTINGS.sfxVolume;

  const theme = useMemo(() => getWorldTheme(worldId), [worldId]);
  const cssVars = useMemo(() => getWorldCssVars(theme), [theme]);

  const hasGates = useMemo(() => levelHasGates(activeLevel), [activeLevel]);
  const beatState = useMemo(
    () => getDhakBeatState(beatTimeSeconds),
    [beatTimeSeconds],
  );
  const effectiveGateOpen = hasGates ? beatState.gateOpen : true;

  const trace = useMemo(
    () =>
      traceLightPath(activeLevel.cols, activeLevel.rows, boardTiles, 128, {
        gateOpen: effectiveGateOpen,
      }),
    [activeLevel.cols, activeLevel.rows, boardTiles, effectiveGateOpen],
  );

  const hintAvailable = useMemo(
    () => findHintTile(activeLevel, boardTiles) !== null,
    [activeLevel, boardTiles],
  );

  const boardState: CanvasBoardState | null = useMemo(() => {
    if (screen !== 'play') return null;
    return {
      cols: activeLevel.cols,
      rows: activeLevel.rows,
      tiles: boardTiles,
      trace,
      completed: levelComplete,
      hintCoord,
      gateOpen: effectiveGateOpen,
      beatPhase: hasGates ? beatState.phase : 0,
      isSandhiFinale: Boolean(activeLevel.isSandhiFinale),
      sandhiProgress,
      isTreeStarFinale: Boolean(activeLevel.isTreeStarFinale),
      treeStarProgress,
      lanternSkin: equippedLanternSkin,
    };
  }, [
    screen,
    activeLevel.cols,
    activeLevel.rows,
    activeLevel.isSandhiFinale,
    activeLevel.isTreeStarFinale,
    boardTiles,
    trace,
    levelComplete,
    hintCoord,
    effectiveGateOpen,
    hasGates,
    beatState.phase,
    sandhiProgress,
    treeStarProgress,
    equippedLanternSkin,
  ]);

  // Sync audio mute & volume settings
  useEffect(() => {
    audioManager.setVolumes({
      muted: progress.muted,
      masterVolume,
      musicVolume,
      sfxVolume,
    });
  }, [progress.muted, masterVolume, musicVolume, sfxVolume]);

  // Switch background music per active world
  useEffect(() => {
    audioManager.setWorldMusic(worldId);
  }, [worldId]);

  // Try starting music on load and keep unlocking on gestures until AudioContext is running
  useEffect(() => {
    const events: (keyof WindowEventMap)[] = [
      'pointerdown',
      'pointerup',
      'touchend',
      'click',
      'keydown',
    ];
    const cleanup = () => {
      for (const evt of events) {
        window.removeEventListener(evt, handleGesture, true);
      }
    };
    const handleGesture = () => {
      audioManager.unlock();
      if (audioManager.isRunning()) {
        cleanup();
      }
    };
    for (const evt of events) {
      window.addEventListener(evt, handleGesture, { capture: true, passive: true });
    }
    return cleanup;
  }, []);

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

  // Level timer: ticks while playing and unpaused, unless paused by Time Freeze
  useEffect(() => {
    if (screen !== 'play' || paused || levelComplete) {
      return;
    }
    const id = window.setInterval(() => {
      setFreezeSecondsRemaining((freeze) => {
        if (freeze > 0) {
          return freeze - 1;
        }
        setElapsedSeconds((sec) => sec + 1);
        return 0;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [screen, paused, levelComplete]);

  // Dhak drum beat clock: ticks smoothly while playing gated levels
  useEffect(() => {
    if (screen !== 'play' || paused || levelComplete || !hasGates) {
      return;
    }
    let lastTs = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min(Math.max((now - lastTs) / 1000, 0), 0.25);
      lastTs = now;
      setBeatTimeSeconds((prev) => {
        const next = prev + dt;
        const nextBeat = getDhakBeatState(next);
        if (nextBeat.beatIndex > lastBeatIndexRef.current) {
          lastBeatIndexRef.current = nextBeat.beatIndex;
          audioManager.playDhakBeat();
        }
        return next;
      });
    }, 90);
    return () => window.clearInterval(id);
  }, [screen, paused, levelComplete, hasGates]);

  // Sandhi Puja 108-lamp chain animation on finale completion
  useEffect(() => {
    if (!activeLevel.isSandhiFinale || !levelComplete) {
      return;
    }
    if (progress.reducedMotion) {
      setSandhiProgress(1);
      return;
    }
    let rafId = 0;
    const startTs = performance.now();
    const durationMs = 2600;
    const step = (now: number) => {
      const t = Math.min(1, (now - startTs) / durationMs);
      setSandhiProgress(t);
      if (t < 1) {
        rafId = window.requestAnimationFrame(step);
      }
    };
    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [activeLevel.isSandhiFinale, levelComplete, progress.reducedMotion]);

  // Christmas Tree Star radiance animation on finale completion
  useEffect(() => {
    if (!activeLevel.isTreeStarFinale || !levelComplete) {
      return;
    }
    if (progress.reducedMotion) {
      setTreeStarProgress(1);
      return;
    }
    let rafId = 0;
    const startTs = performance.now();
    const durationMs = 1900;
    const step = (now: number) => {
      const t = Math.min(1, (now - startTs) / durationMs);
      setTreeStarProgress(t);
      if (t < 1) {
        rafId = window.requestAnimationFrame(step);
      }
    };
    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [activeLevel.isTreeStarFinale, levelComplete, progress.reducedMotion]);

  const loadLevel = useCallback((level: LevelDefinition) => {
    completionHandledRef.current = false;
    lastBeatIndexRef.current = 0;
    prevLitCountRef.current = 0;
    setWorldId(level.worldId);
    setActiveLevel(level);
    setBoardTiles(cloneTiles(level.tiles));
    setHistory([]);
    setMoves(0);
    setElapsedSeconds(0);
    setBeatTimeSeconds(0);
    setSandhiProgress(0);
    setTreeStarProgress(0);
    setHintCoord(null);
    setFreeUndoRemaining(FREE_UNDOS_PER_STAGE);
    setFreezeSecondsRemaining(0);
    setSparkUsed(false);
    setLevelComplete(false);
    setEarnedStars(0);
    setPaused(false);
    setTutorialStep(null);
    setScreen('play');
  }, []);

  const handleStartTutorial = useCallback(() => {
    audioManager.playWorldChime();
    completionHandledRef.current = false;
    lastBeatIndexRef.current = 0;
    prevLitCountRef.current = 0;
    setWorldId('diwali');
    setActiveLevel(TUTORIAL_LEVEL);
    setBoardTiles(cloneTiles(TUTORIAL_LEVEL.tiles));
    setHistory([]);
    setMoves(0);
    setElapsedSeconds(0);
    setBeatTimeSeconds(0);
    setSandhiProgress(0);
    setTreeStarProgress(0);
    setHintCoord(null);
    setFreeUndoRemaining(FREE_UNDOS_PER_STAGE);
    setFreezeSecondsRemaining(0);
    setSparkUsed(false);
    setLevelComplete(false);
    setEarnedStars(0);
    setPaused(false);
    setTutorialStep('rotate');
    setScreen('play');
  }, []);

  const handleReplayTutorial = useCallback(() => {
    audioManager.playTap();
    completionHandledRef.current = false;
    prevLitCountRef.current = 0;
    setWorldId('diwali');
    setActiveLevel(TUTORIAL_LEVEL);
    setBoardTiles(cloneTiles(TUTORIAL_LEVEL.tiles));
    setHistory([]);
    setMoves(0);
    setElapsedSeconds(0);
    setHintCoord(null);
    setFreeUndoRemaining(FREE_UNDOS_PER_STAGE);
    setFreezeSecondsRemaining(0);
    setSparkUsed(false);
    setLevelComplete(false);
    setEarnedStars(0);
    setPaused(false);
    setTutorialStep((prev) => advanceTutorial(prev ?? 'rotate', { type: 'replay' }));
    setScreen('play');
  }, []);

  const handleExitTutorialToPlay = useCallback(() => {
    audioManager.playTap();
    setProgress((prev) => ({ ...prev, tutorialSeen: true }));
    setTutorialStep(null);
    const levels = getLevelsForWorld(worldId);
    const firstLevel = levels[0] ?? getLevelsForWorld('diwali')[0];
    if (firstLevel) {
      loadLevel(firstLevel);
    }
  }, [worldId, loadLevel]);

  const handleStart = useCallback(() => {
    if (!progress.tutorialSeen && progress.completedLevelIds.length === 0) {
      handleStartTutorial();
      return;
    }
    audioManager.playWorldChime();
    const levels = getLevelsForWorld(worldId);
    const firstLevel = levels[0];
    if (firstLevel) {
      loadLevel(firstLevel);
    }
  }, [
    progress.tutorialSeen,
    progress.completedLevelIds.length,
    worldId,
    loadLevel,
    handleStartTutorial,
  ]);

  const handleOpenWorlds = useCallback(() => {
    audioManager.playTap();
    setPaused(false);
    setHintCoord(null);
    setTutorialStep(null);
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
    lastBeatIndexRef.current = 0;
    prevLitCountRef.current = 0;
    setBoardTiles(cloneTiles(activeLevel.tiles));
    setHistory([]);
    setMoves(0);
    setElapsedSeconds(0);
    setBeatTimeSeconds(0);
    setSandhiProgress(0);
    setTreeStarProgress(0);
    setHintCoord(null);
    setFreeUndoRemaining(FREE_UNDOS_PER_STAGE);
    setFreezeSecondsRemaining(0);
    setSparkUsed(false);
    setLevelComplete(false);
    setEarnedStars(0);
    setPaused(false);
  }, [activeLevel]);

  const handleUndo = useCallback(() => {
    if (paused || levelComplete) return;
    if (tutorialStep !== null && tutorialStep !== 'undo') return;
    if (history.length === 0) return;

    if (tutorialStep === null) {
      if (freeUndoRemaining > 0) {
        setFreeUndoRemaining((n) => Math.max(0, n - 1));
      } else if (toolInventory.extraUndo > 0) {
        setProgress((prev) => consumeTool(prev, 'extraUndo').progress);
      } else {
        return;
      }
    }

    const previousBoard = history[history.length - 1];
    setHistory((prevHistory) => prevHistory.slice(0, -1));
    setBoardTiles(cloneTiles(previousBoard));
    setMoves((m) => Math.max(0, m - 1));
    setHintCoord(null);
    audioManager.playTap();
    if (tutorialStep === 'undo') {
      setTutorialStep((curr) =>
        curr ? advanceTutorial(curr, { type: 'undo-used' }) : null,
      );
    }
  }, [
    paused,
    levelComplete,
    tutorialStep,
    history,
    freeUndoRemaining,
    toolInventory.extraUndo,
  ]);

  const handleUseExtraUndo = useCallback(() => {
    if (paused || levelComplete || tutorialStep !== null) return;
    if (history.length === 0 || toolInventory.extraUndo <= 0) return;
    setProgress((prev) => consumeTool(prev, 'extraUndo').progress);
    const previousBoard = history[history.length - 1];
    setHistory((prevHistory) => prevHistory.slice(0, -1));
    setBoardTiles(cloneTiles(previousBoard));
    setMoves((m) => Math.max(0, m - 1));
    setHintCoord(null);
    audioManager.playTap();
  }, [paused, levelComplete, tutorialStep, history, toolInventory.extraUndo]);

  const handleUseSparkHint = useCallback(() => {
    if (paused || levelComplete || tutorialStep !== null) return;
    if (toolInventory.sparkHint <= 0) return;
    const target = findHintTile(activeLevel, boardTiles);
    if (!target || !activeLevel.solution) return;
    const desired = activeLevel.solution[tileKey(target.col, target.row)];
    if (!desired) return;

    setProgress((prev) => consumeTool(prev, 'sparkHint').progress);
    const snapshot = cloneTiles(boardTiles);
    const next = boardTiles.map((tile) =>
      tile.col === target.col && tile.row === target.row
        ? { ...tile, orientation: desired }
        : { ...tile },
    );
    setHistory((h) => [...h, snapshot]);
    setBoardTiles(next);
    setHintCoord(target);
    setSparkUsed(true);
    audioManager.playTarget();
  }, [paused, levelComplete, tutorialStep, toolInventory.sparkHint, activeLevel, boardTiles]);

  const handleUseTimeFreeze = useCallback(() => {
    if (paused || levelComplete || tutorialStep !== null) return;
    if (toolInventory.timeFreeze <= 0 || freezeSecondsRemaining > 0) return;
    setProgress((prev) => consumeTool(prev, 'timeFreeze').progress);
    setFreezeSecondsRemaining(TIME_FREEZE_DURATION_SECONDS);
    audioManager.playWorldChime();
  }, [
    paused,
    levelComplete,
    tutorialStep,
    toolInventory.timeFreeze,
    freezeSecondsRemaining,
  ]);

  const handleUnlockSkin = useCallback((skinId: LanternSkinId) => {
    setProgress((prev) => {
      const res = unlockLanternSkin(prev, skinId);
      if (res.ok) {
        audioManager.playWorldChime();
      }
      return res.progress;
    });
  }, []);

  const handleEquipSkin = useCallback((skinId: LanternSkinId) => {
    setProgress((prev) => {
      const res = equipLanternSkin(prev, skinId);
      if (res.ok) {
        audioManager.playTap();
      }
      return res.progress;
    });
  }, []);

  const handleCraftTool = useCallback((toolId: ToolId) => {
    setProgress((prev) => {
      const res = craftToolWithStars(prev, toolId);
      if (res.ok) {
        audioManager.playTarget();
      }
      return res.progress;
    });
  }, []);

  const handleHint = useCallback(() => {
    if (paused || levelComplete) return;
    if (tutorialStep !== null && tutorialStep !== 'hint') return;
    const target = findHintTile(activeLevel, boardTiles);
    if (!target) {
      setHintCoord(null);
      return;
    }
    audioManager.playTap();
    if (tutorialStep === 'hint') {
      setHintCoord(target);
      setTutorialStep((curr) =>
        curr ? advanceTutorial(curr, { type: 'hint-used' }) : null,
      );
      return;
    }
    setHintCoord((prev) =>
      prev && prev.col === target.col && prev.row === target.row
        ? null
        : target,
    );
  }, [activeLevel, boardTiles, paused, levelComplete, tutorialStep]);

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
      if (tutorialStep !== null && !isTutorialTileAllowed(tutorialStep, coord)) {
        return;
      }

      const idx = boardTiles.findIndex(
        (t) => t.col === coord.col && t.row === coord.row,
      );
      if (idx === -1) return;
      const tile = boardTiles[idx];
      if (tile.kind !== 'mirror' || tile.locked || !tile.orientation) {
        return;
      }

      const snapshot = cloneTiles(boardTiles);
      const next = cloneTiles(boardTiles);
      next[idx] = {
        ...tile,
        orientation: toggleMirrorOrientation(tile.orientation),
      };

      setHistory((h) => [...h, snapshot]);
      setBoardTiles(next);
      setMoves((m) => m + 1);
      setHintCoord((currentHint) =>
        currentHint &&
        currentHint.col === coord.col &&
        currentHint.row === coord.row
          ? null
          : currentHint,
      );
      audioManager.playMirrorTurn();
      const nextTrace = traceLightPath(
        activeLevel.cols,
        activeLevel.rows,
        next,
        128,
        { gateOpen: effectiveGateOpen },
      );
      if (nextTrace.segments.length !== trace.segments.length) {
        audioManager.playBeam();
      }

      if (tutorialStep === 'rotate') {
        setTutorialStep((curr) =>
          curr ? advanceTutorial(curr, { type: 'mirror-rotated', coord }) : null,
        );
      }
    },
    [
      boardTiles,
      paused,
      levelComplete,
      tutorialStep,
      activeLevel.cols,
      activeLevel.rows,
      effectiveGateOpen,
      trace.segments.length,
    ],
  );

  // Advance tutorial when the demo diya lights up (instead of showing win modal)
  useEffect(() => {
    if (tutorialStep === 'light' && trace.allReceiversLit) {
      audioManager.playLevelLit();
      setTutorialStep((curr) =>
        curr ? advanceTutorial(curr, { type: 'target-lit' }) : null,
      );
    }
  }, [tutorialStep, trace.allReceiversLit]);

  // Detect level completion & award 3-star rating
  useEffect(() => {
    if (
      screen !== 'play' ||
      tutorialStep !== null ||
      levelComplete ||
      completionHandledRef.current
    ) {
      return;
    }
    if (trace.allReceiversLit && (moves > 0 || sparkUsed)) {
      completionHandledRef.current = true;
      const stars = calculateStarRating(moves, activeLevel.parMoves);
      if (activeLevel.isTreeStarFinale) {
        audioManager.playTreeStarFinale();
      } else {
        audioManager.playVictory();
      }
      setHintCoord(null);
      setEarnedStars(stars);
      setLevelComplete(true);

      const nextLevel = getNextLevelInWorld(activeLevel);
      const finalMoves = Math.max(1, moves);
      const guideProfile = getCharacterForWorld(activeLevel.worldId);
      const defaultPostcardStyle = getDefaultArtStyleForWorld(activeLevel.worldId);

      setProgress((prev) => {
        const updated = recordLevelCompletion(
          prev,
          activeLevel.id,
          stars,
          finalMoves,
          nextLevel?.id,
        );
        return upsertSavedPostcard(updated, {
          levelId: activeLevel.id,
          worldId: activeLevel.worldId,
          stageNumber: activeLevel.number,
          stageTitle: activeLevel.title,
          guideName: guideProfile.name,
          cols: activeLevel.cols,
          rows: activeLevel.rows,
          segments: trace.segments,
          style: defaultPostcardStyle,
          stars,
          moves: finalMoves,
          elapsedSeconds,
        });
      });
    }
  }, [
    screen,
    tutorialStep,
    levelComplete,
    trace.allReceiversLit,
    trace.segments,
    moves,
    elapsedSeconds,
    sparkUsed,
    activeLevel,
  ]);

  const handleSavePostcard = useCallback(
    (style: PostcardArtStyle) => {
      const guideProfile = getCharacterForWorld(activeLevel.worldId);
      const finalMoves = Math.max(1, moves);
      setProgress((prev) =>
        upsertSavedPostcard(prev, {
          levelId: activeLevel.id,
          worldId: activeLevel.worldId,
          stageNumber: activeLevel.number,
          stageTitle: activeLevel.title,
          guideName: guideProfile.name,
          cols: activeLevel.cols,
          rows: activeLevel.rows,
          segments: trace.segments,
          style,
          stars: earnedStars > 0 ? earnedStars : calculateStarRating(finalMoves, activeLevel.parMoves),
          moves: finalMoves,
          elapsedSeconds,
        }),
      );
    },
    [activeLevel, moves, trace.segments, earnedStars, elapsedSeconds],
  );

  // Play target chime when an additional lamp/bauble lights up mid-level
  useEffect(() => {
    const litCount = trace.litReceivers.length;
    if (
      screen === 'play' &&
      !paused &&
      !levelComplete &&
      tutorialStep === null &&
      litCount > prevLitCountRef.current &&
      !trace.allReceiversLit
    ) {
      audioManager.playTarget();
    }
    prevLitCountRef.current = litCount;
  }, [screen, paused, levelComplete, tutorialStep, trace.litReceivers.length, trace.allReceiversLit]);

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

  const handleSetMasterVolume = useCallback((value: number) => {
    const next = clampVolume(value);
    audioManager.setMasterVolume(next);
    setProgress((prev) => ({ ...prev, masterVolume: next }));
  }, []);

  const handleSetMusicVolume = useCallback((value: number) => {
    const next = clampVolume(value);
    audioManager.setMusicVolume(next);
    setProgress((prev) => ({ ...prev, musicVolume: next }));
  }, []);

  const handleSetSfxVolume = useCallback((value: number) => {
    const next = clampVolume(value);
    audioManager.setSfxVolume(next);
    setProgress((prev) => ({ ...prev, sfxVolume: next }));
  }, []);

  const handleTestSfx = useCallback(() => {
    audioManager.unlock();
    audioManager.playTarget();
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
    setHintCoord(null);
    if (tutorialStep !== null) {
      setTutorialStep(null);
      setScreen('title');
      return;
    }
    setScreen((current) => getBackScreen(current));
  }, [tutorialStep]);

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
        if (key === 'z') {
          e.preventDefault();
          handleUndo();
          return;
        }
        if (key === 'h') {
          handleHint();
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
    handleUndo,
    handleHint,
    handleBack,
  ]);

  const dailyPuzzle = useMemo(() => getDailyPuzzle(LEVELS), []);

  const handleStartDaily = useCallback(() => {
    audioManager.playWorldChime();
    loadLevel(dailyPuzzle.level);
  }, [dailyPuzzle.level, loadLevel]);

  const hasNextLevel = useMemo(() => {
    const idx = worldLevels.findIndex((l) => l.id === activeLevel.id);
    return idx >= 0 && idx < worldLevels.length - 1;
  }, [worldLevels, activeLevel.id]);

  return (
    <div
      className="relative h-full w-full overflow-hidden select-none"
      style={cssVars as React.CSSProperties}
    >
      {screen === 'landing' ? (
        <LandingScreen
          reducedMotion={progress.reducedMotion}
          onPlay={() => {
            audioManager.unlock();
            audioManager.playWorldChime();
            setScreen('title');
          }}
          onPlayWorld={(nextWorldId) => {
            audioManager.unlock();
            handleSelectWorld(nextWorldId);
          }}
        />
      ) : null}

      {/* Persistent isolated HTML5 2D Canvas */}
      {screen !== 'landing' ? (
        <GameCanvas
          theme={theme}
          showBoard={screen === 'play'}
          board={boardState}
          reducedMotion={progress.reducedMotion}
          interactive={screen === 'play' && !paused && !levelComplete}
          onTileTap={handleTileTap}
        />
      ) : null}

      {screen === 'title' ? (
        <TitleScreen
          theme={theme}
          activeWorldId={worldId}
          progress={progress}
          dailyPuzzle={dailyPuzzle}
          muted={progress.muted}
          reducedMotion={progress.reducedMotion}
          onSelectWorld={handleSelectWorld}
          onPreviewWorld={(nextWorld) => setWorldId(nextWorld)}
          onStartDaily={handleStartDaily}
          onOpenSettings={handleOpenSettings}
          onOpenTutorial={handleStartTutorial}
          onOpenLanding={() => {
            audioManager.playTap();
            setScreen('landing');
          }}
          onToggleMute={handleToggleMute}
          onUnlockSkin={handleUnlockSkin}
          onEquipSkin={handleEquipSkin}
          onCraftTool={handleCraftTool}
        />
      ) : null}

      {screen === 'worlds' ? (
        <WorldSelectScreen
          activeWorldId={worldId}
          theme={theme}
          completedLevelIds={progress.completedLevelIds}
          bestStarsByLevel={progress.bestStarsByLevel}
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
          unlockedLevelIds={progress.unlockedLevelIds}
          bestStarsByLevel={progress.bestStarsByLevel}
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
          progress={progress}
          muted={progress.muted}
          paused={paused}
          completed={levelComplete}
          beamSegments={trace.segments}
          moves={moves}
          elapsedSeconds={elapsedSeconds}
          litTargets={trace.litReceivers.length}
          totalTargets={trace.totalReceivers}
          hasGates={hasGates}
          gateOpen={effectiveGateOpen}
          beatPhase={hasGates ? beatState.phase : 0}
          sandhiLitCount={Math.round(sandhiProgress * 108)}
          canUndo={history.length > 0}
          freeUndoRemaining={freeUndoRemaining}
          toolInventory={toolInventory}
          freezeSecondsRemaining={freezeSecondsRemaining}
          hintActive={hintCoord !== null}
          hintAvailable={hintAvailable}
          earnedStars={earnedStars}
          bestMoves={progress.bestMovesByLevel[activeLevel.id]}
          hasNextLevel={hasNextLevel}
          tutorialStep={tutorialStep}
          reducedMotion={progress.reducedMotion}
          onBack={handleBack}
          onToggleMute={handleToggleMute}
          onUndo={handleUndo}
          onHint={handleHint}
          onUseSparkHint={handleUseSparkHint}
          onUseTimeFreeze={handleUseTimeFreeze}
          onUseExtraUndo={handleUseExtraUndo}
          onUnlockSkin={handleUnlockSkin}
          onEquipSkin={handleEquipSkin}
          onCraftTool={handleCraftTool}
          onRestart={handleRestartLevel}
          onTogglePause={() => setPaused((p) => !p)}
          onNextLevel={handleNextLevel}
          onOpenWorlds={handleOpenWorlds}
          onSkipTutorial={handleExitTutorialToPlay}
          onReplayTutorial={handleReplayTutorial}
          onFinishTutorial={handleExitTutorialToPlay}
          onSavePostcard={handleSavePostcard}
          onGoTitle={() => {
            audioManager.playTap();
            setPaused(false);
            setHintCoord(null);
            setTutorialStep(null);
            setScreen('title');
          }}
        />
      ) : null}

      {screen === 'settings' ? (
        <SettingsScreen
          theme={theme}
          muted={progress.muted}
          masterVolume={masterVolume}
          musicVolume={musicVolume}
          sfxVolume={sfxVolume}
          reducedMotion={progress.reducedMotion}
          completedCount={progress.completedLevelIds.length}
          onToggleMute={handleToggleMute}
          onChangeMasterVolume={handleSetMasterVolume}
          onChangeMusicVolume={handleSetMusicVolume}
          onChangeSfxVolume={handleSetSfxVolume}
          onTestSfx={handleTestSfx}
          onToggleReducedMotion={handleToggleReducedMotion}
          onReplayTutorial={handleStartTutorial}
          onResetProgress={handleResetProgress}
          onBack={handleBack}
        />
      ) : null}
    </div>
  );
}
