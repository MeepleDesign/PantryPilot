/**
 * The PantryNavigator mark: a compass whose needle is a fork, on a plate.
 * For use inside a coloured badge (the ring and needle tail use currentColor).
 * Kept to three bold shapes so it still reads at 20px; app/icon.svg is the
 * same drawing.
 */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="4 4 56 56" className={className} role="img" aria-label="PantryNavigator">
      <circle cx="32" cy="32" r="22" fill="none" stroke="currentColor" strokeWidth="4.5" />
      <g transform="rotate(45 32 32)">
        <path
          d="M25 16v6a7 7 0 0 0 14 0v-6M32 16v14"
          fill="none"
          stroke="#f7b733"
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M28.5 31h7L32 50.5Z" fill="currentColor" />
      </g>
    </svg>
  );
}
