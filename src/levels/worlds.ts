import type { WorldInfo } from '../engine/types';
import { WORLD_ORDER, type WorldId } from '../styles/theme';

export const WORLDS: Record<WorldId, WorldInfo> = {
  diwali: {
    id: 'diwali',
    name: 'Diwali',
    subtitle: 'Festival of Lights',
    tagline: 'Guide warm diya beams across marigold courtyards.',
    totalLevels: 18,
  },
  'durga-puja': {
    id: 'durga-puja',
    name: 'Durga Puja',
    subtitle: 'Sharad Radiance',
    tagline: 'Trace golden light through vermilion and alpona rings.',
    totalLevels: 18,
  },
  christmas: {
    id: 'christmas',
    name: 'Christmas',
    subtitle: 'Winter Starlight',
    tagline: 'Tint glass ornaments, blend red and green light, and crown the tree star.',
    totalLevels: 18,
  },
};

export function getWorldsList(): WorldInfo[] {
  return WORLD_ORDER.map((id) => WORLDS[id]);
}

export function getWorldInfo(id: WorldId): WorldInfo {
  return WORLDS[id] ?? WORLDS.diwali;
}
