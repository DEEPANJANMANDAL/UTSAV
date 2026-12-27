import arjunPortrait from '../assets/images/arjun_dhaki_drummer_1798373511304.jpg';
import claraPortrait from '../assets/images/clara_glass_artisan_1798373511812.jpg';
import meeraPortrait from '../assets/images/meera_lamp_keeper_1798373510963.jpg';
import {
  getCharacterById,
  type CharacterId,
  type CharacterMood,
} from '../engine/characters';
import { getWorldTheme } from '../styles/theme';

interface FestivalCharacterProps {
  characterId: CharacterId;
  mood?: CharacterMood;
  variant?: 'portrait' | 'avatar';
  reducedMotion?: boolean;
  className?: string;
}

const PORTRAIT_BY_CHARACTER: Record<CharacterId, string> = {
  mira: meeraPortrait,
  'dhaki-dada': arjunPortrait,
  pip: claraPortrait,
};

/**
 * Renders the painted game-art character portrait for:
 * Meera (Lamp Keeper), Arjun (Dhaki Drummer), or Clara (Glass Artisan).
 */
export function FestivalCharacter({
  characterId,
  mood = 'idle',
  variant = 'portrait',
  reducedMotion = false,
  className = '',
}: FestivalCharacterProps) {
  const profile = getCharacterById(characterId);
  const theme = getWorldTheme(profile.worldId);
  const src = PORTRAIT_BY_CHARACTER[characterId];

  const motionClass =
    reducedMotion || variant === 'avatar'
      ? ''
      : mood === 'happy'
        ? 'utsav-char-happy'
        : mood === 'hint'
          ? 'utsav-char-hint'
          : 'utsav-char-idle';

  const isAvatar = variant === 'avatar';

  return (
    <div
      data-testid={`character-${characterId}`}
      data-character={characterId}
      data-mood={mood}
      role="img"
      aria-label={`${profile.name}, ${profile.role} (${mood})`}
      className={`relative overflow-hidden select-none border ${
        isAvatar ? 'rounded-xl' : 'rounded-2xl'
      } ${motionClass} ${className}`}
      style={{
        backgroundColor: theme.bgDeep,
        borderColor:
          mood === 'happy' || mood === 'hint'
            ? theme.accent
            : theme.surfaceBorderStrong,
        boxShadow:
          mood === 'happy'
            ? `0 12px 32px rgba(0,0,0,0.45), 0 0 24px ${theme.accentSoft}`
            : mood === 'hint'
              ? `0 10px 28px rgba(0,0,0,0.42), 0 0 18px ${theme.accentSoft}`
              : '0 10px 26px rgba(0,0,0,0.38)',
      }}
    >
      <img
        src={src}
        alt={`${profile.name}, ${profile.role}`}
        referrerPolicy="no-referrer"
        draggable={false}
        className={`h-full w-full object-cover ${
          isAvatar ? 'object-[50%_18%]' : 'object-top'
        }`}
      />

      {/* Subtle warm rim-light vignette for painted portrait depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: isAvatar
            ? 'linear-gradient(180deg, rgba(0,0,0,0) 60%, rgba(8,6,10,0.28) 100%)'
            : 'linear-gradient(180deg, rgba(0,0,0,0) 66%, rgba(8,6,10,0.48) 100%)',
        }}
      />

      {/* Subtle mood accent indicator dot on portrait */}
      {!isAvatar && (mood === 'happy' || mood === 'hint') ? (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute top-2.5 right-2.5 h-2.5 w-2.5 rounded-full ${
            reducedMotion ? '' : 'utsav-sparkle-pop'
          }`}
          style={{
            backgroundColor: theme.accent,
            boxShadow: `0 0 12px ${theme.accent}`,
          }}
        />
      ) : null}
    </div>
  );
}
