interface StarRatingRowProps {
  stars: number;
  maxStars?: number;
  accentColor: string;
  emptyStrokeColor: string;
  emptyFillColor: string;
  size?: number;
  label?: string;
}

export function StarRatingRow({
  stars,
  maxStars = 3,
  accentColor,
  emptyStrokeColor,
  emptyFillColor,
  size = 34,
  label,
}: StarRatingRowProps) {
  const clamped = Math.max(0, Math.min(maxStars, Math.round(stars)));
  const items = Array.from({ length: maxStars }, (_, i) => i < clamped);

  return (
    <div
      className="flex items-center justify-center gap-2"
      role="img"
      aria-label={label ?? `${clamped} of ${maxStars} stars`}
    >
      {items.map((filled, idx) => (
        <svg
          key={idx}
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M12 2.4L14.88 8.24L21.32 9.18L16.66 13.72L17.76 20.14L12 17.11L6.24 20.14L7.34 13.72L2.68 9.18L9.12 8.24L12 2.4Z"
            fill={filled ? accentColor : emptyFillColor}
            stroke={filled ? '#FFF6DC' : emptyStrokeColor}
            strokeWidth={filled ? 1.4 : 1.5}
            strokeLinejoin="round"
          />
        </svg>
      ))}
    </div>
  );
}
