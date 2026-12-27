export type WorldId = 'diwali' | 'durga-puja' | 'christmas';

export interface WorldTheme {
  id: WorldId;
  name: string;
  subtitle: string;
  seasonNote: string;
  /** CSS variables & UI tokens */
  bgDeep: string;
  bgMid: string;
  bgRadial: string;
  surface: string;
  surfaceElevated: string;
  surfaceBorder: string;
  surfaceBorderStrong: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentSoft: string;
  accentContrast: string;
  secondaryAccent: string;
  beamCore: string;
  beamGlow: string;
  emitterColor: string;
  receiverColor: string;
  receiverLitColor: string;
  gridLine: string;
  tileBg: string;
  tileBorder: string;
  /** Canvas ambient particle tint options */
  particleColors: string[];
  motifStroke: string;
  motifStyle: 'mandala' | 'alpona' | 'snowflake';
  particleStyle: 'embers' | 'petals' | 'snow';
}

export const SHARED_FONTS = {
  display: "'Cinzel', Georgia, serif",
  body: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
} as const;

export const SHARED_RADII = {
  sm: '8px',
  md: '12px',
  lg: '18px',
  xl: '24px',
} as const;

export const WORLD_THEMES: Record<WorldId, WorldTheme> = {
  diwali: {
    id: 'diwali',
    name: 'Diwali',
    subtitle: 'Festival of Lights',
    seasonNote: 'Warm clay lamps & marigold courtyards',
    bgDeep: '#120C10',
    bgMid: '#1F1316',
    bgRadial: '#3B2118',
    surface: 'rgba(28, 19, 21, 0.86)',
    surfaceElevated: 'rgba(38, 25, 27, 0.94)',
    surfaceBorder: 'rgba(244, 185, 86, 0.22)',
    surfaceBorderStrong: 'rgba(244, 185, 86, 0.55)',
    textPrimary: '#FDF4E3',
    textSecondary: '#E7CFA8',
    textMuted: '#B39773',
    accent: '#F5A623',
    accentSoft: 'rgba(245, 166, 35, 0.16)',
    accentContrast: '#1A1108',
    secondaryAccent: '#E06D3B',
    beamCore: '#FFF6D6',
    beamGlow: 'rgba(245, 178, 52, 0.65)',
    emitterColor: '#FFB84D',
    receiverColor: '#8C6239',
    receiverLitColor: '#FFE08A',
    gridLine: 'rgba(245, 190, 96, 0.14)',
    tileBg: 'rgba(32, 20, 22, 0.55)',
    tileBorder: 'rgba(245, 190, 96, 0.24)',
    particleColors: ['#FFD27D', '#F59E0B', '#EA7B3C', '#FFF0C2'],
    motifStroke: 'rgba(245, 185, 84, 0.12)',
    motifStyle: 'mandala',
    particleStyle: 'embers',
  },
  'durga-puja': {
    id: 'durga-puja',
    name: 'Durga Puja',
    subtitle: 'Sharad Radiance',
    seasonNote: 'Alta vermilion, conch light & alpona rings',
    bgDeep: '#150B11',
    bgMid: '#241019',
    bgRadial: '#4A1826',
    surface: 'rgba(32, 16, 23, 0.86)',
    surfaceElevated: 'rgba(46, 22, 31, 0.94)',
    surfaceBorder: 'rgba(242, 211, 153, 0.22)',
    surfaceBorderStrong: 'rgba(229, 78, 86, 0.6)',
    textPrimary: '#FDF6EC',
    textSecondary: '#ECCDC8',
    textMuted: '#B88F8B',
    accent: '#E24A4A',
    accentSoft: 'rgba(226, 74, 74, 0.18)',
    accentContrast: '#FFF8F2',
    secondaryAccent: '#F0C76E',
    beamCore: '#FFF5E0',
    beamGlow: 'rgba(240, 199, 110, 0.68)',
    emitterColor: '#F0C76E',
    receiverColor: '#8B4148',
    receiverLitColor: '#FFDF9E',
    gridLine: 'rgba(245, 224, 192, 0.14)',
    tileBg: 'rgba(34, 15, 22, 0.56)',
    tileBorder: 'rgba(242, 211, 153, 0.24)',
    particleColors: ['#F0C76E', '#F9E6C4', '#E55A52', '#FFD9A0'],
    motifStroke: 'rgba(250, 232, 200, 0.13)',
    motifStyle: 'alpona',
    particleStyle: 'petals',
  },
  christmas: {
    id: 'christmas',
    name: 'Christmas',
    subtitle: 'Winter Starlight',
    seasonNote: 'Evergreen pines, frost glass & lantern snow',
    bgDeep: '#091215',
    bgMid: '#102124',
    bgRadial: '#1C3B3A',
    surface: 'rgba(14, 29, 32, 0.86)',
    surfaceElevated: 'rgba(20, 41, 45, 0.94)',
    surfaceBorder: 'rgba(226, 208, 155, 0.22)',
    surfaceBorderStrong: 'rgba(235, 196, 108, 0.58)',
    textPrimary: '#F4F8F6',
    textSecondary: '#C8DDD8',
    textMuted: '#88A7A2',
    accent: '#E8BE65',
    accentSoft: 'rgba(232, 190, 101, 0.16)',
    accentContrast: '#0F1B1C',
    secondaryAccent: '#C94C4C',
    beamCore: '#FFFBE8',
    beamGlow: 'rgba(235, 198, 108, 0.64)',
    emitterColor: '#F2CC73',
    receiverColor: '#3C6A65',
    receiverLitColor: '#FFF0B8',
    gridLine: 'rgba(208, 232, 226, 0.13)',
    tileBg: 'rgba(14, 30, 33, 0.56)',
    tileBorder: 'rgba(218, 235, 228, 0.2)',
    particleColors: ['#F4F9F8', '#FCE9B6', '#CFE6E0', '#E8BE65'],
    motifStroke: 'rgba(214, 236, 230, 0.11)',
    motifStyle: 'snowflake',
    particleStyle: 'snow',
  },
};

export const WORLD_ORDER: WorldId[] = ['diwali', 'durga-puja', 'christmas'];

export function getWorldTheme(worldId: WorldId): WorldTheme {
  return WORLD_THEMES[worldId] ?? WORLD_THEMES.diwali;
}

export function getWorldCssVars(theme: WorldTheme): Record<string, string> {
  return {
    '--utsav-bg-deep': theme.bgDeep,
    '--utsav-bg-mid': theme.bgMid,
    '--utsav-bg-radial': theme.bgRadial,
    '--utsav-surface': theme.surface,
    '--utsav-surface-elevated': theme.surfaceElevated,
    '--utsav-border': theme.surfaceBorder,
    '--utsav-border-strong': theme.surfaceBorderStrong,
    '--utsav-text-primary': theme.textPrimary,
    '--utsav-text-secondary': theme.textSecondary,
    '--utsav-text-muted': theme.textMuted,
    '--utsav-accent': theme.accent,
    '--utsav-accent-soft': theme.accentSoft,
    '--utsav-accent-contrast': theme.accentContrast,
    '--utsav-secondary': theme.secondaryAccent,
    '--utsav-font-display': SHARED_FONTS.display,
    '--utsav-font-body': SHARED_FONTS.body,
  };
}
