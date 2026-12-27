import type { WorldId } from '../styles/theme';

export type CharacterId = 'mira' | 'dhaki-dada' | 'pip';
export type CharacterMood = 'idle' | 'happy' | 'hint';

export interface CharacterProfile {
  id: CharacterId;
  name: string;
  role: string;
  worldId: WorldId;
  dialogue: Record<CharacterMood, readonly string[]>;
}

export const CHARACTER_ORDER: readonly CharacterId[] = [
  'mira',
  'dhaki-dada',
  'pip',
];

export const CHARACTERS: Record<CharacterId, CharacterProfile> = {
  mira: {
    id: 'mira',
    name: 'Meera',
    role: 'Lamp Keeper',
    worldId: 'diwali',
    dialogue: {
      idle: [
        'Every wick waits for a spark.',
        'Turn the brass mirrors with care.',
        'Let us brighten the lanes tonight.',
      ],
      happy: [
        'The whole town glows warmly!',
        'What a radiant path of light.',
        'Every diya shines because of you!',
      ],
      hint: [
        'Try flipping the glowing mirror.',
        'Follow the beam before you turn.',
        'One quiet twist lights the way.',
      ],
    },
  },
  'dhaki-dada': {
    id: 'dhaki-dada',
    name: 'Arjun',
    role: 'Dhaki Drummer',
    worldId: 'durga-puja',
    dialogue: {
      idle: [
        'Hear the dhak echo in the pandal.',
        'Wait for the beat to open gates.',
        'Steady hands, bright lanterns.',
      ],
      happy: [
        'Dhak-dhin! The pandal beams!',
        'Splendid rhythm and clear aim!',
        'One hundred eight lamps await!',
      ],
      hint: [
        'Watch the highlighted mirror next.',
        'Let the drumbeat clear the gate.',
        'Turn once, then listen for the beat.',
      ],
    },
  },
  pip: {
    id: 'pip',
    name: 'Clara',
    role: 'Glass Artisan',
    worldId: 'christmas',
    dialogue: {
      idle: [
        'Each glass lens bends a warm beam.',
        'Red and green make golden yellow.',
        'Match each bauble to its glow.',
      ],
      happy: [
        'Wonderful! Every bauble twinkles!',
        'The village star is shining bright!',
        'Warm light glows across the snow!',
      ],
      hint: [
        'Peek at the sparkling mirror!',
        'Check which colour passes through.',
        'Two beams can blend into yellow.',
      ],
    },
  },
};

export function getCharacterById(id: CharacterId): CharacterProfile {
  return CHARACTERS[id];
}

export function getCharacterForWorld(worldId: WorldId): CharacterProfile {
  switch (worldId) {
    case 'durga-puja':
      return CHARACTERS['dhaki-dada'];
    case 'christmas':
      return CHARACTERS.pip;
    case 'diwali':
    default:
      return CHARACTERS.mira;
  }
}

export function getCharacterList(): CharacterProfile[] {
  return CHARACTER_ORDER.map((id) => CHARACTERS[id]);
}

export function getCharacterDialogue(
  id: CharacterId,
  mood: CharacterMood,
  lineIndex = 0,
): string {
  const lines = CHARACTERS[id].dialogue[mood];
  if (lines.length === 0) return '';
  const safeIndex = ((Math.trunc(lineIndex) % lines.length) + lines.length) % lines.length;
  return lines[safeIndex];
}

export function resolveCharacterMood(state: {
  completed: boolean;
  hintActive: boolean;
}): CharacterMood {
  if (state.completed) return 'happy';
  if (state.hintActive) return 'hint';
  return 'idle';
}
