import type { WorldId } from '../styles/theme';

export type ScreenId =
  | 'landing'
  | 'title'
  | 'worlds'
  | 'levels'
  | 'play'
  | 'stats'
  | 'settings';

export type BodyGameState = 'title' | 'playing' | 'paused' | 'gameover';

export type Direction = 'up' | 'right' | 'down' | 'left';

export type LightColor = 'white' | 'red' | 'green' | 'yellow';

export type TileKind =
  | 'empty'
  | 'emitter'
  | 'receiver'
  | 'mirror'
  | 'wall'
  | 'gate'
  | 'ornament'
  | 'arrow'
  | 'splitter'
  | 'portal';

export type MirrorOrientation = '/' | '\\';

export type TileSolutionValue = MirrorOrientation | Direction;

export interface GridCoord {
  col: number;
  row: number;
}

export interface TileConfig {
  col: number;
  row: number;
  kind: TileKind;
  direction?: Direction;
  orientation?: MirrorOrientation;
  color?: LightColor;
  portalId?: string;
  isTreeStar?: boolean;
  locked?: boolean;
}

export interface LevelDefinition {
  id: string;
  worldId: WorldId;
  number: number;
  title: string;
  subtitle: string;
  sceneTheme?: string;
  isDaily?: boolean;
  dailyDateKey?: string;
  cols: number;
  rows: number;
  parMoves: number;
  solution?: Record<string, TileSolutionValue>;
  isSandhiFinale?: boolean;
  isTreeStarFinale?: boolean;
  unlockedByDefault: boolean;
  tiles: TileConfig[];
}

export interface WorldInfo {
  id: WorldId;
  name: string;
  subtitle: string;
  tagline: string;
  totalLevels: number;
}

export type LanternSkinId =
  | 'classic-brass'
  | 'lotus-copper'
  | 'pandal-crimson'
  | 'frost-prism';

export type ToolId = 'sparkHint' | 'timeFreeze' | 'extraUndo';

export type ToolInventory = Record<ToolId, number>;

export type PostcardArtStyleId = 'rangoli' | 'alpona' | 'snowflake';

export interface SavedPostcard {
  id: string;
  levelId: string;
  worldId: WorldId;
  stageNumber: number;
  stageTitle: string;
  guideName: string;
  cols: number;
  rows: number;
  segments: BeamSegment[];
  style: PostcardArtStyleId;
  stars: number;
  moves: number;
  elapsedSeconds: number;
  savedAt: number;
}

export interface DailyBestRecord {
  stars: number;
  moves: number;
  elapsedSeconds: number;
}

export interface SavedProgress {
  muted: boolean;
  musicEnabled?: boolean;
  effectsEnabled?: boolean;
  vibrationEnabled?: boolean;
  colorBlindSymbols?: boolean;
  masterVolume?: number;
  musicVolume?: number;
  sfxVolume?: number;
  reducedMotion: boolean;
  tutorialSeen?: boolean;
  lastWorldId: WorldId;
  completedLevelIds: string[];
  unlockedLevelIds: string[];
  bestStarsByLevel: Record<string, number>;
  bestMovesByLevel: Record<string, number>;
  bestTimeSecondsByLevel?: Record<string, number>;
  dailyCompletedDates?: string[];
  dailyBestByDate?: Record<string, DailyBestRecord>;
  spentStars?: number;
  unlockedLanternSkins?: LanternSkinId[];
  equippedLanternSkin?: LanternSkinId;
  toolInventory?: ToolInventory;
  savedPostcards?: SavedPostcard[];
}

export interface BeamSegment {
  from: GridCoord;
  to: GridCoord;
  color?: LightColor;
  exitsBoard?: boolean;
  hitWall?: boolean;
  hitGate?: boolean;
}

export interface TraceOptions {
  gateOpen?: boolean;
}

export interface TraceResult {
  segments: BeamSegment[];
  litReceivers: string[];
  wrongColorReceivers: string[];
  receiverColors: Record<string, LightColor>;
  mixedCoords: GridCoord[];
  totalReceivers: number;
  allReceiversLit: boolean;
  loopDetected: boolean;
  blockedByGate: boolean;
}
