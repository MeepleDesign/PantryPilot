/** The PantryNavigator compass-and-cutlery mark, for use inside a colored badge (uses currentColor for the ring/ticks/needle tail). */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} role="img" aria-label="PantryNavigator">
      <circle cx="32" cy="32" r="18.5" fill="none" stroke="currentColor" strokeWidth="2.6" opacity="0.95" />
      <g fill="currentColor" opacity="0.9">
        <rect x="30.6" y="6.2" width="2.8" height="5.2" rx="1.4" />
        <rect x="30.6" y="52.6" width="2.8" height="5.2" rx="1.4" />
        <rect x="6.2" y="30.6" width="5.2" height="2.8" rx="1.4" />
        <rect x="52.6" y="30.6" width="5.2" height="2.8" rx="1.4" />
      </g>
      <g transform="rotate(45 32 32)">
        <polygon points="32,14.5 38,32 32,32" fill="#f7b733" />
        <polygon points="32,49.5 26,32 32,32" fill="currentColor" opacity="0.55" />
      </g>
      <circle cx="32" cy="32" r="7.4" fill="white" />
      <g stroke="#1f5c3d" strokeWidth="1.8" strokeLinecap="round" fill="none">
        <line x1="28.7" y1="28" x2="28.7" y2="36.2" />
        <line x1="27.2" y1="28" x2="27.2" y2="31" />
        <line x1="30.2" y1="28" x2="30.2" y2="31" />
        <path d="M35.6 28 C33.6 29.6 33.6 32.2 35.6 33.6 L35.6 36.2" />
      </g>
    </svg>
  );
}
