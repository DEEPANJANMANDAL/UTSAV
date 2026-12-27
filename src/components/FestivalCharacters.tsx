import { useId } from 'react';
import {
  getCharacterById,
  type CharacterId,
  type CharacterMood,
} from '../engine/characters';

interface FestivalCharacterProps {
  characterId: CharacterId;
  mood?: CharacterMood;
  reducedMotion?: boolean;
  className?: string;
}

function FourPointSpark({
  x,
  y,
  r,
  fill,
  className,
}: {
  x: number;
  y: number;
  r: number;
  fill: string;
  className?: string;
}) {
  const ir = r * 0.32;
  const d = `M${x} ${y - r} L${x + ir} ${y - ir} L${x + r} ${y} L${x + ir} ${y + ir} L${x} ${y + r} L${x - ir} ${y + ir} L${x - r} ${y} L${x - ir} ${y - ir} Z`;
  return (
    <path
      d={d}
      fill={fill}
      className={className}
      style={{ transformOrigin: `${x}px ${y}px` }}
    />
  );
}

function MiraSvg({
  mood,
  reducedMotion,
}: {
  mood: CharacterMood;
  reducedMotion: boolean;
}) {
  const uid = useId().replace(/:/g, '');
  const shawlId = `mira-shawl-${uid}`;
  const dressId = `mira-dress-${uid}`;
  const skinId = `mira-skin-${uid}`;
  const flameId = `mira-flame-${uid}`;

  const motionClass = reducedMotion
    ? ''
    : mood === 'happy'
      ? 'utsav-char-happy'
      : mood === 'hint'
        ? 'utsav-char-hint'
        : 'utsav-char-idle';

  return (
    <svg
      viewBox="0 0 180 180"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={shawlId} x1="90" y1="42" x2="90" y2="146" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFC85C" />
          <stop offset="58%" stopColor="#E68A2E" />
          <stop offset="100%" stopColor="#B84B2A" />
        </linearGradient>
        <linearGradient id={dressId} x1="90" y1="90" x2="90" y2="152" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7C2645" />
          <stop offset="100%" stopColor="#431326" />
        </linearGradient>
        <radialGradient id={skinId} cx="50%" cy="42%" r="58%">
          <stop offset="0%" stopColor="#F5C79B" />
          <stop offset="100%" stopColor="#DC9B6B" />
        </radialGradient>
        <linearGradient id={flameId} x1="90" y1="106" x2="90" y2="132" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFDF2" />
          <stop offset="55%" stopColor="#FFD166" />
          <stop offset="100%" stopColor="#F07B29" />
        </linearGradient>
      </defs>

      {/* Ambient ground shadow */}
      <ellipse cx="90" cy="158" rx="34" ry="6" fill="#000000" opacity="0.34" />

      {/* Hint pulsing lantern cue ring */}
      {mood === 'hint' ? (
        <g className={reducedMotion ? '' : 'utsav-sound-ring'} style={{ transformOrigin: '132px 52px' }}>
          <circle cx="132" cy="52" r="16" stroke="#FFD166" strokeWidth="2" strokeOpacity="0.85" />
        </g>
      ) : null}

      {/* Main animated character body */}
      <g className={motionClass} style={{ transformOrigin: '90px 146px' }}>
        {/* Back marigold halo ring */}
        <circle
          cx="90"
          cy="86"
          r={mood === 'happy' ? '56' : '50'}
          stroke="#F5B14C"
          strokeOpacity={mood === 'happy' ? '0.45' : '0.24'}
          strokeWidth="1.4"
          strokeDasharray="5 8"
        />

        {/* Hair braid hanging to side */}
        <path
          d="M114 78C122 92 122 108 117 122"
          stroke="#26161B"
          strokeWidth="9"
          strokeLinecap="round"
        />
        <circle cx="120" cy="123" r="4" fill="#F6D06F" />

        {/* Draped marigold odhani/shawl */}
        <path
          d="M52 72C52 46 68 34 90 34C112 34 128 46 128 72L136 138C122 146 106 150 90 150C74 150 58 146 44 138L52 72Z"
          fill={`url(#${shawlId})`}
          stroke="#FFE59E"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />

        {/* Deep plum lehenga skirt center panel */}
        <path
          d="M66 96H114L126 146C114 150 102 152 90 152C78 152 66 150 54 146L66 96Z"
          fill={`url(#${dressId})`}
          stroke="#F5B14C"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />

        {/* Decorative gold hem dots */}
        <circle cx="67" cy="142" r="2" fill="#FFD166" />
        <circle cx="79" cy="144.5" r="2" fill="#FFD166" />
        <circle cx="90" cy="145.5" r="2.2" fill="#FFD166" />
        <circle cx="101" cy="144.5" r="2" fill="#FFD166" />
        <circle cx="113" cy="142" r="2" fill="#FFD166" />

        {/* Jasmine buds garland over shawl */}
        <circle cx="63" cy="48" r="2.6" fill="#FFF9ED" />
        <circle cx="69" cy="43" r="2.6" fill="#FFF9ED" />
        <circle cx="76" cy="39.5" r="2.6" fill="#FFF9ED" />

        {/* Back hair cap */}
        <path
          d="M64 72C64 55 75 45 90 45C105 45 116 55 116 72V82H64V72Z"
          fill="#26161B"
        />

        {/* Warm face */}
        <ellipse
          cx="90"
          cy="74"
          rx="23"
          ry="21.5"
          fill={`url(#${skinId})`}
        />

        {/* Parted hairline */}
        <path
          d="M67 69C72 58 82 54 90 54C98 54 108 58 113 69C106 62 98 60 90 61C82 60 74 62 67 69Z"
          fill="#26161B"
        />

        {/* Tiny golden-vermilion bindi */}
        <circle cx="90" cy="64.5" r="2.1" fill="#C94141" stroke="#FFE29B" strokeWidth="0.7" />

        {/* Eyes by mood */}
        {mood === 'happy' ? (
          <g>
            <path d="M75 74C77.5 69.5 82.5 69.5 85 74" stroke="#26161B" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M95 74C97.5 69.5 102.5 69.5 105 74" stroke="#26161B" strokeWidth="2.4" strokeLinecap="round" />
          </g>
        ) : (
          <g className={reducedMotion ? '' : 'utsav-blink'} style={{ transformOrigin: '90px 73px' }}>
            <ellipse cx="80" cy="73.5" rx="3.1" ry="4" fill="#26161B" />
            <ellipse cx="100" cy="73.5" rx="3.1" ry="4" fill="#26161B" />
            <circle cx="81.1" cy="72" r="1.2" fill="#FFFFFF" />
            <circle cx="101.1" cy="72" r="1.2" fill="#FFFFFF" />
          </g>
        )}

        {/* Cheeks & expression */}
        <ellipse cx="72" cy="80.5" rx="4.2" ry="2.2" fill="#D96857" opacity="0.34" />
        <ellipse cx="108" cy="80.5" rx="4.2" ry="2.2" fill="#D96857" opacity="0.34" />
        {mood === 'happy' ? (
          <path d="M83 82.5C86 87.5 94 87.5 97 82.5Z" fill="#7C2645" stroke="#4A1A16" strokeWidth="1.5" strokeLinejoin="round" />
        ) : mood === 'hint' ? (
          <path d="M84.5 82.5C87.2 84.8 92.8 84.8 95.5 81.2" stroke="#4A1A16" strokeWidth="2" strokeLinecap="round" />
        ) : (
          <path d="M84 82C86.5 84.8 93.5 84.8 96 82" stroke="#4A1A16" strokeWidth="2" strokeLinecap="round" />
        )}

        {/* Gold earrings */}
        <circle cx="67" cy="80" r="3" fill="#FFD166" stroke="#B86B22" strokeWidth="1" />
        <circle cx="113" cy="80" r="3" fill="#FFD166" stroke="#B86B22" strokeWidth="1" />

        {/* Arms + Cradled terracotta diya */}
        <g
          className={!reducedMotion && mood === 'hint' ? 'utsav-prop-lift' : ''}
          style={{ transformOrigin: '90px 124px' }}
        >
          {/* Warm diya radiance */}
          <circle
            cx="90"
            cy="117"
            r={mood === 'happy' ? '26' : mood === 'hint' ? '24' : '19'}
            fill="#FFD166"
            fillOpacity={mood === 'idle' ? '0.2' : '0.32'}
          />

          {/* Hands holding diya */}
          <circle cx="72" cy="126" r="6" fill={`url(#${skinId})`} stroke="#C78456" strokeWidth="1" />
          <circle cx="108" cy="126" r="6" fill={`url(#${skinId})`} stroke="#C78456" strokeWidth="1" />

          {/* Clay diya bowl */}
          <path
            d="M72 124H108C105.5 133 98.5 138 90 138C81.5 138 74.5 133 72 124Z"
            fill="#A64B2A"
            stroke="#FFD166"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <ellipse cx="90" cy="124" rx="18" ry="3.6" fill="#6D2F18" stroke="#FFD166" strokeWidth="1.2" />

          {/* Living flame */}
          <g className={reducedMotion ? '' : 'utsav-spark'} style={{ transformOrigin: '90px 119px' }}>
            <path
              d="M90 100C90 100 99 111 99 117.5C99 122 95 125 90 125C85 125 81 122 81 117.5C81 111 90 100 90 100Z"
              fill={`url(#${flameId})`}
            />
            <path
              d="M90 109C90 109 94.5 115 94.5 118.5C94.5 121 92.5 122.8 90 122.8C87.5 122.8 85.5 121 85.5 118.5C85.5 115 90 109 90 109Z"
              fill="#FFFDF5"
            />
          </g>
        </g>

        {/* Mood accents */}
        {mood === 'happy' ? (
          <g>
            <FourPointSpark x={42} y={54} r={8} fill="#FFE082" className={reducedMotion ? '' : 'utsav-sparkle-pop'} />
            <FourPointSpark x={138} y={58} r={9} fill="#FFD166" className={reducedMotion ? '' : 'utsav-sparkle-pop-delay'} />
            <FourPointSpark x={46} y={108} r={6} fill="#FFF4C2" className={reducedMotion ? '' : 'utsav-sparkle-pop-delay'} />
            <FourPointSpark x={135} y={106} r={7} fill="#FFE082" className={reducedMotion ? '' : 'utsav-sparkle-pop'} />
          </g>
        ) : mood === 'hint' ? (
          <g className={reducedMotion ? '' : 'utsav-prop-lift'} style={{ transformOrigin: '132px 52px' }}>
            <circle cx="132" cy="52" r="11" fill="#FFD166" fillOpacity="0.28" stroke="#FFE59E" strokeWidth="1.4" />
            <FourPointSpark x={132} y={52} r={7.5} fill="#FFFDF2" />
          </g>
        ) : null}
      </g>
    </svg>
  );
}

function DhakiDadaSvg({
  mood,
  reducedMotion,
}: {
  mood: CharacterMood;
  reducedMotion: boolean;
}) {
  const uid = useId().replace(/:/g, '');
  const kurtaId = `dhaki-kurta-${uid}`;
  const skinId = `dhaki-skin-${uid}`;
  const drumId = `dhaki-drum-${uid}`;

  const motionClass = reducedMotion
    ? ''
    : mood === 'happy'
      ? 'utsav-char-happy'
      : mood === 'hint'
        ? 'utsav-char-hint'
        : 'utsav-char-idle';

  const drumActive = !reducedMotion && (mood === 'happy' || mood === 'hint');

  return (
    <svg
      viewBox="0 0 180 180"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={kurtaId} x1="90" y1="86" x2="90" y2="152" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFF7EA" />
          <stop offset="100%" stopColor="#E3CFAF" />
        </linearGradient>
        <radialGradient id={skinId} cx="50%" cy="42%" r="58%">
          <stop offset="0%" stopColor="#E7B385" />
          <stop offset="100%" stopColor="#C48252" />
        </radialGradient>
        <linearGradient id={drumId} x1="54" y1="110" x2="126" y2="136" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A63434" />
          <stop offset="50%" stopColor="#D65A38" />
          <stop offset="100%" stopColor="#8F282D" />
        </linearGradient>
      </defs>

      {/* Ambient ground shadow */}
      <ellipse cx="90" cy="158" rx="38" ry="6" fill="#000000" opacity="0.34" />

      {/* Animated sound waves for happy/hint */}
      {mood === 'happy' || mood === 'hint' ? (
        <g>
          <path
            d="M38 112C30 120 30 132 38 140"
            stroke="#F0C76E"
            strokeWidth="2.4"
            strokeLinecap="round"
            className={reducedMotion ? '' : 'utsav-sparkle-pop'}
          />
          <path
            d="M142 112C150 120 150 132 142 140"
            stroke="#F0C76E"
            strokeWidth="2.4"
            strokeLinecap="round"
            className={reducedMotion ? '' : 'utsav-sparkle-pop-delay'}
          />
        </g>
      ) : null}

      <g className={motionClass} style={{ transformOrigin: '90px 146px' }}>
        {/* Back festive halo ring */}
        <circle
          cx="90"
          cy="86"
          r={mood === 'happy' ? '56' : '50'}
          stroke="#E88092"
          strokeOpacity={mood === 'happy' ? '0.42' : '0.24'}
          strokeWidth="1.4"
          strokeDasharray="6 7"
        />

        {/* Hint beat ripple ring above dhak */}
        {mood === 'hint' ? (
          <circle
            cx="90"
            cy="52"
            r="14"
            stroke="#F0C76E"
            strokeWidth="2"
            className={reducedMotion ? '' : 'utsav-sound-ring'}
            style={{ transformOrigin: '90px 52px' }}
          />
        ) : null}

        {/* Kurta shoulders & torso */}
        <path
          d="M54 110C54 95 69 86 90 86C111 86 126 95 126 110L130 148C118 152 104 154 90 154C76 154 62 152 50 148L54 110Z"
          fill={`url(#${kurtaId})`}
          stroke="#F0C76E"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />

        {/* Crimson & gold uttariya scarf over shoulder */}
        <path
          d="M62 92L75 112M118 92L105 112"
          stroke="#B5333E"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <path
          d="M62 92L75 112M118 92L105 112"
          stroke="#F0C76E"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeDasharray="4 4"
        />

        {/* Kind silver-haired elder head */}
        <path
          d="M63 68C63 51 75 40 90 40C105 40 117 51 117 68V76H63V68Z"
          fill="#EAE6E2"
        />
        <ellipse cx="90" cy="70" rx="23" ry="21" fill={`url(#${skinId})`} />

        {/* Silver hair cap & neat sides */}
        <path
          d="M65 65C69 51 79 46 90 46C101 46 111 51 115 65C109 57 100 54 90 54C80 54 71 57 65 65Z"
          fill="#F0ECE6"
        />
        <path d="M67 66C65 70 65 75 68 78" stroke="#F0ECE6" strokeWidth="4" strokeLinecap="round" />
        <path d="M113 66C115 70 115 75 112 78" stroke="#F0ECE6" strokeWidth="4" strokeLinecap="round" />

        {/* Red-gold festive tilak */}
        <path d="M90 58V63" stroke="#C93B3B" strokeWidth="2.4" strokeLinecap="round" />

        {/* Warm eyebrows */}
        <path d="M74.5 64.5C77.5 62.5 82 62.8 84 64.5" stroke="#DFD8D2" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M96 64.5C98 62.8 102.5 62.5 105.5 64.5" stroke="#DFD8D2" strokeWidth="2.2" strokeLinecap="round" />

        {/* Eyes by mood */}
        {mood === 'happy' ? (
          <g>
            <path d="M75 71C77.5 66.8 82.5 66.8 85 71" stroke="#261816" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M95 71C97.5 66.8 102.5 66.8 105 71" stroke="#261816" strokeWidth="2.4" strokeLinecap="round" />
          </g>
        ) : (
          <g className={reducedMotion ? '' : 'utsav-blink'} style={{ transformOrigin: '90px 70px' }}>
            <ellipse cx="80" cy="70.5" rx="3" ry="3.8" fill="#261816" />
            <ellipse cx="100" cy="70.5" rx="3" ry="3.8" fill="#261816" />
            <circle cx="81" cy="69.2" r="1.1" fill="#FFFFFF" />
            <circle cx="101" cy="69.2" r="1.1" fill="#FFFFFF" />
          </g>
        )}

        {/* Friendly silver moustache & smile */}
        <path
          d="M78 79.5C82 77 86.5 77.5 90 80C93.5 77.5 98 77 102 79.5C98 83 93.5 83.2 90 81.2C86.5 83.2 82 83 78 79.5Z"
          fill="#EFECE8"
        />
        <path
          d={mood === 'happy' ? 'M83 84C86.5 88.2 93.5 88.2 97 84' : 'M84.5 84C87.2 86.4 92.8 86.4 95.5 84'}
          stroke="#4A251B"
          strokeWidth="1.9"
          strokeLinecap="round"
        />

        {/* Traditional Dhak drum */}
        <g>
          <rect
            x="52"
            y="111"
            width="76"
            height="30"
            rx="12"
            fill={`url(#${drumId})`}
            stroke="#F0C76E"
            strokeWidth="2"
          />
          {/* Rope lacing */}
          <path
            d="M64 113L72 139M72 113L80 139M84 113L90 139M96 113L90 139M108 113L100 139M116 113L108 139"
            stroke="#FBE7B5"
            strokeWidth="1.4"
            strokeOpacity="0.88"
          />
          {/* Drumhead caps */}
          <ellipse cx="52" cy="126" rx="5.5" ry="14" fill="#FFF2DC" stroke="#F0C76E" strokeWidth="1.6" />
          <ellipse cx="128" cy="126" rx="5.5" ry="14" fill="#FFF2DC" stroke="#F0C76E" strokeWidth="1.6" />
        </g>

        {/* Left & Right bamboo kathi drumsticks */}
        <g
          className={drumActive ? 'utsav-drum-stick-l' : ''}
          style={{ transformOrigin: '60px 106px' }}
        >
          <line x1="48" y1="92" x2="68" y2="116" stroke="#F5D38A" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="62" cy="108" r="5" fill={`url(#${skinId})`} stroke="#A66A40" strokeWidth="1" />
        </g>

        <g
          className={drumActive ? 'utsav-drum-stick-r' : ''}
          style={{ transformOrigin: '120px 106px' }}
        >
          <line x1="132" y1="92" x2="112" y2="116" stroke="#F5D38A" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="118" cy="108" r="5" fill={`url(#${skinId})`} stroke="#A66A40" strokeWidth="1" />
        </g>

        {/* Subtle decorative feather plumes on side of drum for celebration */}
        {mood === 'happy' ? (
          <g>
            <FourPointSpark x={44} y={54} r={7.5} fill="#F0C76E" className={reducedMotion ? '' : 'utsav-sparkle-pop'} />
            <FourPointSpark x={136} y={52} r={8} fill="#FFE8A3" className={reducedMotion ? '' : 'utsav-sparkle-pop-delay'} />
          </g>
        ) : mood === 'hint' ? (
          <g>
            <FourPointSpark x={90} y={28} r={7} fill="#FFF2CC" className={reducedMotion ? '' : 'utsav-sparkle-pop'} />
          </g>
        ) : null}
      </g>
    </svg>
  );
}

function PipSvg({
  mood,
  reducedMotion,
}: {
  mood: CharacterMood;
  reducedMotion: boolean;
}) {
  const uid = useId().replace(/:/g, '');
  const bodyId = `pip-body-${uid}`;
  const hatId = `pip-hat-${uid}`;
  const scarfId = `pip-scarf-${uid}`;

  const motionClass = reducedMotion
    ? ''
    : mood === 'happy'
      ? 'utsav-char-happy'
      : mood === 'hint'
        ? 'utsav-char-hint'
        : 'utsav-char-idle';

  return (
    <svg
      viewBox="0 0 180 180"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={bodyId} cx="42%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="70%" stopColor="#E4F0F7" />
          <stop offset="100%" stopColor="#B8D2E3" />
        </radialGradient>
        <linearGradient id={hatId} x1="90" y1="22" x2="90" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2F7D5B" />
          <stop offset="100%" stopColor="#1B4F3B" />
        </linearGradient>
        <linearGradient id={scarfId} x1="60" y1="92" x2="120" y2="112" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#D64949" />
          <stop offset="100%" stopColor="#9E2A32" />
        </linearGradient>
      </defs>

      {/* Ambient ground shadow */}
      <ellipse cx="90" cy="158" rx="34" ry="6" fill="#000000" opacity="0.32" />

      <g className={motionClass} style={{ transformOrigin: '90px 146px' }}>
        {/* Frosty star halo ring */}
        <circle
          cx="90"
          cy="90"
          r={mood === 'happy' ? '56' : '50'}
          stroke="#9FE0C8"
          strokeOpacity={mood === 'happy' ? '0.45' : '0.24'}
          strokeWidth="1.4"
          strokeDasharray="4 8"
        />

        {/* Hint glowing beacon around cap */}
        {mood === 'hint' ? (
          <circle
            cx="132"
            cy="58"
            r="16"
            stroke="#E8BE65"
            strokeWidth="2"
            className={reducedMotion ? '' : 'utsav-sound-ring'}
            style={{ transformOrigin: '132px 58px' }}
          />
        ) : null}

        {/* Fluttering scarf tail */}
        <g
          className={reducedMotion ? '' : 'utsav-scarf-sway'}
          style={{ transformOrigin: '112px 104px' }}
        >
          <path
            d="M108 102C122 104 128 114 132 126L121 129C118 120 112 114 104 111Z"
            fill={`url(#${scarfId})`}
            stroke="#E8BE65"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <line x1="122" y1="122" x2="128" y2="120" stroke="#FFE8A3" strokeWidth="1.8" strokeLinecap="round" />
        </g>

        {/* Lower snow body */}
        <ellipse
          cx="90"
          cy="126"
          rx="32"
          ry="27"
          fill={`url(#${bodyId})`}
          stroke="#E8BE65"
          strokeOpacity="0.45"
          strokeWidth="1.5"
        />

        {/* Tiny golden coat buttons */}
        <circle cx="90" cy="119" r="3" fill="#2F7D5B" stroke="#E8BE65" strokeWidth="1" />
        <circle cx="90" cy="131" r="3" fill="#D64949" stroke="#E8BE65" strokeWidth="1" />

        {/* Cozy red scarf collar */}
        <path
          d="M64 95C76 102 104 102 116 95L118 106C104 113 76 113 62 106L64 95Z"
          fill={`url(#${scarfId})`}
          stroke="#FFE8A3"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />

        {/* Round head */}
        <ellipse
          cx="90"
          cy="76"
          rx="25"
          ry="23"
          fill={`url(#${bodyId})`}
        />

        {/* Knit pine-green winter cap */}
        <path
          d="M65 66C66 44 79 26 95 26C105 26 113 38 115 66H65Z"
          fill={`url(#${hatId})`}
          stroke="#E8BE65"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <rect x="61" y="61" width="58" height="10" rx="5" fill="#F8FBFE" stroke="#C6D9E6" strokeWidth="1.2" />
        <circle cx="96" cy="24" r="6.5" fill="#F8D270" stroke="#FFF9E0" strokeWidth="1.2" />

        {/* Eyes by mood */}
        {mood === 'happy' ? (
          <g>
            <path d="M75 78C77.5 73.5 82.5 73.5 85 78" stroke="#1E303A" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M95 78C97.5 73.5 102.5 73.5 105 78" stroke="#1E303A" strokeWidth="2.5" strokeLinecap="round" />
          </g>
        ) : (
          <g className={reducedMotion ? '' : 'utsav-blink'} style={{ transformOrigin: '90px 77px' }}>
            <ellipse cx="80" cy="77" rx="3.2" ry="4" fill="#1E303A" />
            <ellipse cx="100" cy="77" rx="3.2" ry="4" fill="#1E303A" />
            <circle cx="81.2" cy="75.4" r="1.2" fill="#FFFFFF" />
            <circle cx="101.2" cy="75.4" r="1.2" fill="#FFFFFF" />
          </g>
        )}

        {/* Carrot-coral button nose & rosy cheeks */}
        <path d="M90 80L98 83.2L90 85.4Z" fill="#E87D4B" stroke="#C75E2F" strokeWidth="0.9" strokeLinejoin="round" />
        <ellipse cx="72" cy="83.5" rx="4.4" ry="2.2" fill="#E07C7C" opacity="0.38" />
        <ellipse cx="108" cy="83.5" rx="4.4" ry="2.2" fill="#E07C7C" opacity="0.38" />
        <path
          d={mood === 'happy' ? 'M83.5 87.5C87 91.5 93 91.5 96.5 87.5' : 'M85 88C87.8 90.2 92.2 90.2 95 88'}
          stroke="#2A3E48"
          strokeWidth="1.9"
          strokeLinecap="round"
        />

        {/* Mittens & glowing crystal star ornament */}
        <g
          className={!reducedMotion && mood === 'hint' ? 'utsav-prop-lift' : ''}
          style={{ transformOrigin: '54px 118px' }}
        >
          <circle cx="60" cy="121" r="6" fill="#D64949" stroke="#FFE8A3" strokeWidth="1" />
          <circle cx="120" cy="121" r="6" fill="#D64949" stroke="#FFE8A3" strokeWidth="1" />

          {/* Glowing pine star ornament held on right mitten */}
          <g className={reducedMotion ? '' : 'utsav-spark'} style={{ transformOrigin: '132px 104px' }}>
            <circle cx="132" cy="104" r="15" fill="#E8BE65" fillOpacity="0.26" />
            <FourPointSpark x={132} y={104} r={10.5} fill="#FFE28F" />
            <circle cx="132" cy="104" r="3.2" fill="#FFFFFF" />
          </g>
        </g>

        {/* Mood accents */}
        {mood === 'happy' ? (
          <g>
            <FourPointSpark x={42} y={56} r={8.5} fill="#FFE699" className={reducedMotion ? '' : 'utsav-sparkle-pop'} />
            <FourPointSpark x={138} y={54} r={7.5} fill="#72D1A5" className={reducedMotion ? '' : 'utsav-sparkle-pop-delay'} />
            <FourPointSpark x={48} y={104} r={6} fill="#F27272" className={reducedMotion ? '' : 'utsav-sparkle-pop-delay'} />
          </g>
        ) : mood === 'hint' ? (
          <g className={reducedMotion ? '' : 'utsav-prop-lift'} style={{ transformOrigin: '132px 58px' }}>
            <circle cx="132" cy="58" r="11" fill="#E8BE65" fillOpacity="0.25" stroke="#FFE8A3" strokeWidth="1.4" />
            <FourPointSpark x={132} y={58} r={7} fill="#FFFDF5" />
          </g>
        ) : (
          <g>
            <circle cx="46" cy="58" r="2.2" fill="#FFFFFF" opacity="0.65" />
            <circle cx="136" cy="64" r="1.8" fill="#FFFFFF" opacity="0.55" />
          </g>
        )}
      </g>
    </svg>
  );
}

/**
 * Renders one of the three original animated SVG companions:
 * Mira (Lamp Keeper), Dhaki Dada (Drummer), or Pip (Snow Helper).
 */
export function FestivalCharacter({
  characterId,
  mood = 'idle',
  reducedMotion = false,
  className = '',
}: FestivalCharacterProps) {
  const profile = getCharacterById(characterId);

  return (
    <div
      data-testid={`character-${characterId}`}
      data-character={characterId}
      data-mood={mood}
      role="img"
      aria-label={`${profile.name}, ${profile.role} (${mood})`}
      className={`relative select-none ${className}`}
    >
      {characterId === 'mira' ? (
        <MiraSvg mood={mood} reducedMotion={reducedMotion} />
      ) : characterId === 'dhaki-dada' ? (
        <DhakiDadaSvg mood={mood} reducedMotion={reducedMotion} />
      ) : (
        <PipSvg mood={mood} reducedMotion={reducedMotion} />
      )}
    </div>
  );
}
