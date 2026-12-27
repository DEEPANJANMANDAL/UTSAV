import type { WorldInfo } from '../engine/types';
import { WORLD_ORDER, type WorldId } from '../styles/theme';

export const WORLDS: Record<WorldId, WorldInfo> = {
  diwali: {
    id: 'diwali',
    name: 'Diwali',
    subtitle: 'Festival of Lights',
    tagline: 'Guide warm diya beams across marigold courtyards.',
    totalLevels: 8,
  },
  'durga-puja': {
    id: 'durga-puja',
    name: 'Durga Puja',
    subtitle: 'Sharad Radiance',
    tagline: 'Trace golden light through vermilion and alpona rings.',
    totalLevels: 3,
  },
  christmas: {
    id: 'christmas',
    name: 'Christmas',
    subtitle: 'Winter Starlight',
    tagline: 'Reflect lantern glow across quiet evergreen evenings.',
    totalLevels: 3,
  },
};

export function getWorldsList(): WorldInfo[] {
  return WORLD_ORDER.map((id) => WORLDS[id]);
}

export function getWorldInfo(id: WorldId): WorldInfo {
  return WORLDS[id] ?? WORLDS.diwali;
}
