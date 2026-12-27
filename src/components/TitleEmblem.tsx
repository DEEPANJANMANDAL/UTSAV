interface TitleEmblemProps {
  accentColor: string;
  textColor: string;
  secondaryColor: string;
}

export function TitleEmblem({
  accentColor,
  textColor,
  secondaryColor,
}: TitleEmblemProps) {
  return (
    <div className="flex flex-col items-center text-center select-none">
      <svg
        width="88"
        height="88"
        viewBox="0 0 88 88"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="mb-3"
      >
        {/* Outer festival ring */}
        <circle
          cx="44"
          cy="44"
          r="38"
          stroke={accentColor}
          strokeOpacity="0.35"
          strokeWidth="1.25"
        />
        <circle
          cx="44"
          cy="44"
          r="30"
          stroke={secondaryColor}
          strokeOpacity="0.45"
          strokeWidth="1"
          strokeDasharray="3 5"
        />
        {/* Cardinal light rays */}
        <path
          d="M44 4V16M44 72V84M4 44H16M72 44H84"
          stroke={accentColor}
          strokeWidth="1.6"
          strokeLinecap="round"
        />
        {/* Diagonal star points */}
        <path
          d="M17 17L24 24M64 64L71 71M71 17L64 24M24 64L17 71"
          stroke={accentColor}
          strokeOpacity="0.6"
          strokeWidth="1.25"
          strokeLinecap="round"
        />
        {/* Stylized flame / diya silhouette */}
        <path
          d="M44 21C44 21 55 34.5 55 44C55 50.0751 50.0751 55 44 55C37.9249 55 33 50.0751 33 44C33 34.5 44 21 44 21Z"
          fill={accentColor}
          fillOpacity="0.22"
          stroke={accentColor}
          strokeWidth="2"
        />
        <path
          d="M44 30C44 30 49.5 37.5 49.5 43C49.5 46.0376 47.0376 48.5 44 48.5C40.9624 48.5 38.5 46.0376 38.5 43C38.5 37.5 44 30 44 30Z"
          fill={textColor}
        />
        {/* Base vessel */}
        <path
          d="M27 57C31.5 64 37.5 67 44 67C50.5 67 56.5 64 61 57H27Z"
          fill={secondaryColor}
          fillOpacity="0.32"
          stroke={accentColor}
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
      </svg>

      <h1
        className="font-display text-5xl sm:text-6xl font-semibold tracking-[0.14em] leading-none"
        style={{ color: textColor }}
      >
        Utsav
      </h1>
      <p
        className="mt-2.5 text-sm sm:text-base tracking-[0.26em] uppercase font-medium"
        style={{ color: accentColor }}
      >
        Path of Light
      </p>
    </div>
  );
}
