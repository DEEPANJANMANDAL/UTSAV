import { useId } from 'react';
import type { WorldTheme } from '../styles/theme';

interface GuideCharacterProps {
  theme: WorldTheme;
  reducedMotion?: boolean;
}

/**
 * Animated festival lantern guide spirit ("Jyoti") centered in the lobby.
 * Pure inline SVG with warm lantern gradients, gentle float, blinking eyes,
 * a glowing miniature diya spark, and orbiting festival motes.
 */
export function GuideCharacter({
  theme,
  reducedMotion = false,
}: GuideCharacterProps) {
  const uid = useId().replace(/:/g, '');
  const robeGradId = `jyoti-robe-${uid}`;
  const coreGradId = `jyoti-core-${uid}`;
  const flameGradId = `jyoti-flame-${uid}`;

  return (
    <div
      data-testid="guide-character"
      className="relative flex flex-col items-center justify-center select-none"
      aria-label="Festival lantern guide"
    >
      {/* Multi-layered soft radial aura behind the guide */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-48 w-48 rounded-full sm:h-56 sm:w-56"
        style={{
          background: `radial-gradient(circle, ${theme.accentSoft} 0%, rgba(255,190,90,0.08) 42%, rgba(0,0,0,0) 72%)`,
        }}
      />

      <div className={`relative ${reducedMotion ? '' : 'utsav-float'}`}>
        <svg
          width="168"
          height="168"
          viewBox="0 0 180 180"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-[146px] w-[146px] [@media(max-height:660px)]:h-[118px] [@media(max-height:660px)]:w-[118px] sm:h-[172px] sm:w-[172px]"
        >
          <defs>
            <linearGradient id={robeGradId} x1="90" y1="44" x2="90" y2="142" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor={theme.accent} stopOpacity="0.96" />
              <stop offset="52%" stopColor={theme.secondaryAccent} stopOpacity="0.92" />
              <stop offset="100%" stopColor="#6D2428" stopOpacity="0.98" />
            </linearGradient>
            <radialGradient id={coreGradId} cx="50%" cy="42%" r="58%">
              <stop offset="0%" stopColor="#FFFDF5" />
              <stop offset="68%" stopColor={theme.beamCore} />
              <stop offset="100%" stopColor={theme.accent} stopOpacity="0.9" />
            </radialGradient>
            <linearGradient id={flameGradId} x1="90" y1="20" x2="90" y2="56" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFDF2" />
              <stop offset="55%" stopColor={theme.accent} />
              <stop offset="100%" stopColor={theme.secondaryAccent} />
            </linearGradient>
          </defs>

          {/* Orbiting festival halo ring & motes */}
          <g
            className={reducedMotion ? '' : 'utsav-orbit'}
            style={{ transformOrigin: '90px 88px' }}
          >
            <circle
              cx="90"
              cy="88"
              r="68"
              stroke={theme.accent}
              strokeOpacity="0.3"
              strokeWidth="1.2"
              strokeDasharray="4 9"
            />
            <circle cx="90" cy="20" r="3.6" fill={theme.beamCore} />
            <circle cx="149" cy="122" r="3" fill={theme.accent} />
            <circle cx="31" cy="122" r="2.6" fill={theme.secondaryAccent} />
          </g>

          {/* Outer warm ring */}
          <circle
            cx="90"
            cy="88"
            r="52"
            stroke={theme.accent}
            strokeOpacity="0.22"
            strokeWidth="1.1"
          />

          {/* Crown flame crest hovering above Jyoti */}
          <g
            className={reducedMotion ? '' : 'utsav-spark'}
            style={{ transformOrigin: '90px 38px' }}
          >
            <path
              d="M90 19C90 19 102 33 102 42C102 48.6 96.6 54 90 54C83.4 54 78 48.6 78 42C78 33 90 19 90 19Z"
              fill={`url(#${flameGradId})`}
              stroke="#FFF9E6"
              strokeOpacity="0.65"
              strokeWidth="1.2"
            />
            <path
              d="M90 30C90 30 96 38 96 43C96 46.3 93.3 49 90 49C86.7 49 84 46.3 84 43C84 38 90 30 90 30Z"
              fill="#FFFDF5"
              opacity="0.92"
            />
          </g>

          {/* Delicate brass crown arc */}
          <path
            d="M68 50C74 44 82 41 90 41C98 41 106 44 112 50"
            stroke={theme.beamCore}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle cx="68" cy="50" r="2.2" fill={theme.beamCore} />
          <circle cx="112" cy="50" r="2.2" fill={theme.beamCore} />

          {/* Flowing golden-crimson lantern mantle */}
          <path
            d="M54 84C54 61 68 46 90 46C112 46 126 61 126 84C126 108 134 126 140 135C125 142 108 146 90 146C72 146 55 142 40 135C46 126 54 108 54 84Z"
            fill={`url(#${robeGradId})`}
            stroke={theme.beamCore}
            strokeOpacity="0.72"
            strokeWidth="2"
            strokeLinejoin="round"
          />

          {/* Subtle lantern rib folds on mantle */}
          <path
            d="M66 108C63 121 59 131 55 138M114 108C117 121 121 131 125 138M90 112V144"
            stroke="#FFF4D6"
            strokeOpacity="0.22"
            strokeWidth="1.2"
            strokeLinecap="round"
          />

          {/* Luminous rounded lantern face */}
          <ellipse
            cx="90"
            cy="83"
            rx="27"
            ry="24"
            fill={`url(#${coreGradId})`}
            stroke={theme.beamCore}
            strokeWidth="1.8"
          />

          {/* Gentle blinking eyes */}
          <g
            className={reducedMotion ? '' : 'utsav-blink'}
            style={{ transformOrigin: '90px 80px' }}
          >
            <ellipse cx="79.5" cy="80" rx="3.4" ry="4.5" fill="#2A1713" />
            <ellipse cx="100.5" cy="80" rx="3.4" ry="4.5" fill="#2A1713" />
            <circle cx="80.8" cy="78.2" r="1.3" fill="#FFFFFF" />
            <circle cx="101.8" cy="78.2" r="1.3" fill="#FFFFFF" />
          </g>

          {/* Warm rosy cheeks & calm welcoming smile */}
          <ellipse cx="71" cy="88" rx="4.6" ry="2.5" fill="#E87A5D" opacity="0.38" />
          <ellipse cx="109" cy="88" rx="4.6" ry="2.5" fill="#E87A5D" opacity="0.38" />
          <path
            d="M83.2 90.2C85.8 93.4 94.2 93.4 96.8 90.2"
            stroke="#4A251B"
            strokeWidth="2.1"
            strokeLinecap="round"
          />

          {/* Ornate brass collar garland */}
          <path
            d="M57 107C67 115 78 118 90 118C102 118 113 115 123 107"
            stroke={theme.beamCore}
            strokeOpacity="0.9"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle cx="67" cy="113" r="2.2" fill={theme.beamCore} />
          <circle cx="113" cy="113" r="2.2" fill={theme.beamCore} />

          {/* Miniature clay diya cradled at center */}
          <path
            d="M73 128H107C105 135 98 139 90 139C82 139 75 135 73 128Z"
            fill="#8E4226"
            stroke={theme.beamCore}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <g
            className={reducedMotion ? '' : 'utsav-spark'}
            style={{ transformOrigin: '90px 124px' }}
          >
            <ellipse cx="90" cy="122" rx="8" ry="8" fill={theme.accent} fillOpacity="0.35" />
            <path
              d="M90 114C90 114 95 120 95 124C95 126.8 92.8 128.5 90 128.5C87.2 128.5 85 126.8 85 124C85 120 90 114 90 114Z"
              fill="#FFF9E0"
            />
          </g>

          {/* Grounded shadow ellipse */}
          <ellipse
            cx="90"
            cy="160"
            rx="29"
            ry="5.5"
            fill="#000000"
            opacity="0.34"
          />
        </svg>
      </div>
    </div>
  );
}
