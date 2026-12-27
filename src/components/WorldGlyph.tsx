import type { WorldId } from '../styles/theme';

interface WorldGlyphProps {
  worldId: WorldId;
  color: string;
  secondaryColor: string;
  size?: number;
}

export function WorldGlyph({
  worldId,
  color,
  secondaryColor,
  size = 40,
}: WorldGlyphProps) {
  if (worldId === 'diwali') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <path
          d="M24 8C24 8 30 16 30 21C30 24.3 27.3 27 24 27C20.7 27 18 24.3 18 21C18 16 24 8 24 8Z"
          fill={color}
          fillOpacity="0.28"
          stroke={color}
          strokeWidth="2"
        />
        <path
          d="M24 14C24 14 27 18.2 27 21C27 22.65 25.65 24 24 24C22.35 24 21 22.65 21 21C21 18.2 24 14 24 14Z"
          fill={color}
        />
        <path
          d="M9 28C12 36.5 17.5 40 24 40C30.5 40 36 36.5 39 28H9Z"
          fill={secondaryColor}
          fillOpacity="0.28"
          stroke={color}
          strokeWidth="2"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (worldId === 'durga-puja') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <circle
          cx="24"
          cy="24"
          r="15"
          stroke={secondaryColor}
          strokeOpacity="0.55"
          strokeWidth="1.5"
        />
        <path
          d="M24 7C29 14 31 20 24 29C17 20 19 14 24 7Z"
          fill={color}
          fillOpacity="0.3"
          stroke={color}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path
          d="M11 22C17 20 22 23 24 31C16 32 12 28 11 22Z"
          fill={secondaryColor}
          fillOpacity="0.28"
          stroke={secondaryColor}
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path
          d="M37 22C31 20 26 23 24 31C32 32 36 28 37 22Z"
          fill={secondaryColor}
          fillOpacity="0.28"
          stroke={secondaryColor}
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path
          d="M16 36H32"
          stroke={secondaryColor}
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M24 6L27.5 20.5L42 24L27.5 27.5L24 42L20.5 27.5L6 24L20.5 20.5L24 6Z"
        fill={color}
        fillOpacity="0.25"
        stroke={color}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M15 15L21 21M33 33L27 27M33 15L27 21M15 33L21 27"
        stroke={secondaryColor}
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <circle cx="24" cy="24" r="3.5" fill={color} />
    </svg>
  );
}
