interface TutorialHandProps {
  /** Screen-space pixel position of the fingertip target */
  x: number;
  y: number;
  accentColor: string;
  reducedMotion?: boolean;
  /** Point downward onto bottom dock controls, or upward-left onto board tiles */
  pointDirection?: 'up' | 'down';
}

export function TutorialHand({
  x,
  y,
  accentColor,
  reducedMotion = false,
  pointDirection = 'up',
}: TutorialHandProps) {
  const isDown = pointDirection === 'down';

  return (
    <div
      data-testid="tutorial-hand"
      aria-hidden="true"
      className="pointer-events-none fixed z-25"
      style={{
        left: `${Math.round(x)}px`,
        top: `${Math.round(y)}px`,
      }}
    >
      {/* Expanding tap ripple centered right on the target point */}
      <span
        className={`absolute block -translate-x-1/2 -translate-y-1/2 rounded-full border-2 ${reducedMotion ? '' : 'animate-ping'}`}
        style={{
          width: 34,
          height: 34,
          borderColor: accentColor,
          opacity: reducedMotion ? 0.85 : 0.72,
        }}
      />
      <span
        className="absolute block -translate-x-1/2 -translate-y-1/2 rounded-full border-2"
        style={{
          width: 18,
          height: 18,
          borderColor: '#FFFDF0',
          opacity: 0.9,
        }}
      />

      {/* Crisp pointing hand SVG aligned so the index fingertip meets (x, y) */}
      <div
        className={`absolute ${reducedMotion ? '' : 'animate-bounce'}`}
        style={{
          left: isDown ? -16 : -14,
          top: isDown ? -52 : 6,
          animationDuration: '1.1s',
          filter: 'drop-shadow(0 4px 10px rgba(0,0,0,0.58))',
        }}
      >
        <svg
          width="42"
          height="46"
          viewBox="0 0 42 46"
          fill="none"
          style={{
            transform: isDown ? 'rotate(180deg)' : 'none',
          }}
        >
          {/* Pointing index finger + tucked fingers + warm palm */}
          <path
            d="M15 4C15 1.8 19.6 1.8 19.6 4V19.5C20.6 18.2 22.8 18.1 24 19.6C25.2 18.5 27.6 18.6 28.6 20.5C29.9 19.8 32.2 20.5 32.6 22.8V30.4C32.6 36.8 27.8 40.5 21.8 40.5H19.8C13.6 40.5 9.8 36.1 8.1 30.2L5.5 23.1C4.8 20.8 6.8 18.8 9.1 19.6L15 24.4V4Z"
            fill="#FFF7E6"
            stroke="#1A1108"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          {/* Knuckle creases for clean hand readability */}
          <path
            d="M19.6 19.5V26.5M24.2 20V26.5M28.6 21V26.5"
            stroke="#C7A57B"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          {/* Festive accent cuff */}
          <rect
            x="13"
            y="38"
            width="15"
            height="5.5"
            rx="2.5"
            fill={accentColor}
            stroke="#1A1108"
            strokeWidth="1.8"
          />
        </svg>
      </div>
    </div>
  );
}
