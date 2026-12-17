import { AVATAR_CHARACTERS, type AvatarAccessory, type AvatarShape } from "@/lib/avatar-characters";

function clamp(n: number) {
  return Math.max(0, Math.min(255, n));
}

/** Blends a hex color toward white (percent > 0) or black (percent < 0). */
function shade(hex: string, percent: number) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 0xff;
  const g = (n >> 8) & 0xff;
  const b = n & 0xff;
  const target = percent > 0 ? 255 : 0;
  const amt = Math.abs(percent);
  const mix = (c: number) => clamp(Math.round(c + (target - c) * amt));
  return `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})`;
}

function Accessory({ type }: { type: AvatarAccessory }) {
  switch (type) {
    case "leaf": {
      const petal = "M50 17 C47.3 12.4 47.3 6.4 50 2.6 C52.7 6.4 52.7 12.4 50 17 Z";
      return (
        <g stroke="#3a6e30" strokeWidth="1.1" strokeLinejoin="round">
          <path d={petal} fill="#4b8a3f" transform="rotate(-52 50 17)" />
          <path d={petal} fill="#5c9c4d" transform="rotate(-26 50 17)" />
          <path d={petal} fill="#4b8a3f" transform="rotate(0 50 17)" />
          <path d={petal} fill="#5c9c4d" transform="rotate(26 50 17)" />
          <path d={petal} fill="#4b8a3f" transform="rotate(52 50 17)" />
          <circle cx="50" cy="17" r="2.6" fill="#3a6e30" stroke="none" />
        </g>
      );
    }
    case "chefHat":
      return (
        <g>
          <circle cx="36" cy="18" r="11" fill="#fbfbfb" stroke="#c7c7c7" strokeWidth="1.6" />
          <circle cx="50" cy="10" r="13" fill="#fbfbfb" stroke="#c7c7c7" strokeWidth="1.6" />
          <circle cx="64" cy="18" r="11" fill="#fbfbfb" stroke="#c7c7c7" strokeWidth="1.6" />
          <rect x="30" y="20" width="40" height="12" rx="4" fill="#fbfbfb" stroke="#c7c7c7" strokeWidth="1.6" />
        </g>
      );
    case "steam":
      return (
        <g stroke="#cdbfb3" strokeWidth="2.6" strokeLinecap="round" fill="none" opacity="0.85">
          <path d="M40 2 C37 9 44 11 41 18" />
          <path d="M56 2 C53 9 60 11 57 18" />
        </g>
      );
    default:
      return null;
  }
}

function Face({ cy }: { cy: number }) {
  return (
    <g>
      <ellipse cx="29" cy={cy + 10} rx="7" ry="4.4" fill="#ef9a8d" opacity="0.35" />
      <ellipse cx="71" cy={cy + 10} rx="7" ry="4.4" fill="#ef9a8d" opacity="0.35" />
      <ellipse cx="38" cy={cy} rx="4.4" ry="5.6" fill="#2b2b2b" />
      <ellipse cx="62" cy={cy} rx="4.4" ry="5.6" fill="#2b2b2b" />
      <circle cx="36.3" cy={cy - 2} r="1.5" fill="white" />
      <circle cx="60.3" cy={cy - 2} r="1.5" fill="white" />
      <path
        d={`M37 ${cy + 11} Q50 ${cy + 20} 63 ${cy + 11}`}
        fill="none"
        stroke="#2b2b2b"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
    </g>
  );
}

function Body({ shape, base, light, dark }: { shape: AvatarShape; base: string; light: string; dark: string }) {
  switch (shape) {
    case "pear":
      return (
        <path
          d="M50 14 C34 14 30 30 32 42 C20 48 14 62 14 72 C14 88 30 96 50 96 C70 96 86 88 86 72 C86 62 80 48 68 42 C70 30 66 14 50 14 Z"
          fill={base}
        />
      );
    case "heart":
      return (
        <path
          d="M50 32 C38 14 14 20 14 42 C14 64 34 80 50 96 C66 80 86 64 86 42 C86 20 62 14 50 32 Z"
          fill={base}
        />
      );
    case "oval":
      return (
        <g>
          <polygon points="14,54 22,50 22,58" fill={base} />
          <polygon points="86,54 78,50 78,58" fill={base} />
          <ellipse cx="50" cy="54" rx="34" ry="30" fill={base} />
        </g>
      );
    case "cone":
      return (
        <path
          d="M26 24 C26 16 74 16 74 24 C74 34 58 86 50 96 C42 86 26 34 26 24 Z"
          fill={base}
        />
      );
    case "teardrop":
      return (
        <path
          d="M50 12 C56 12 58 20 56 26 C72 30 86 46 86 64 C86 84 70 96 50 96 C30 96 14 84 14 64 C14 46 28 30 44 26 C42 20 44 12 50 12 Z"
          fill={base}
        />
      );
    case "blob":
      return (
        <g>
          <path
            d="M50 16 C66 14 82 24 84 40 C94 48 92 66 82 76 C78 90 60 96 46 94 C28 92 14 80 14 64 C14 48 22 34 34 26 C38 18 44 16 50 16 Z"
            fill={base}
          />
          <ellipse cx="34" cy="48" rx="3.2" ry="2.2" fill={dark} opacity="0.3" />
          <ellipse cx="66" cy="72" rx="3.2" ry="2.2" fill={dark} opacity="0.3" />
        </g>
      );
    case "cup":
      return (
        <g>
          <path d="M78 44 C94 44 94 68 78 68" fill="none" stroke={base} strokeWidth="7" strokeLinecap="round" />
          <path d="M24 30 L76 30 L70 84 C70 92 30 92 30 84 Z" fill={base} />
          <rect x="24" y="26" width="52" height="8" rx="4" fill={dark} opacity="0.5" />
        </g>
      );
    case "bread":
      return (
        <g>
          <path d="M16 92 L16 50 C16 22 84 22 84 50 L84 92 Z" fill={dark} opacity="0.6" />
          <path d="M24 90 L24 52 C24 30 76 30 76 52 L76 90 Z" fill={base} />
        </g>
      );
    case "pod":
      return (
        <g>
          <path
            d="M8 54 C8 32 28 22 50 22 C72 22 92 32 92 54 C92 76 72 86 50 86 C28 86 8 76 8 54 Z"
            fill={base}
          />
          <circle cx="30" cy="54" r="15" fill={light} />
          <circle cx="50" cy="54" r="16" fill={light} />
          <circle cx="70" cy="54" r="15" fill={light} />
        </g>
      );
    case "dome":
      return (
        <g>
          <rect x="38" y="52" width="24" height="38" rx="10" fill="#f0dcc4" />
          <path d="M10 54 C10 20 90 20 90 54 Z" fill={base} />
          <ellipse cx="32" cy="36" rx="5" ry="3.6" fill={light} opacity="0.85" />
          <ellipse cx="54" cy="28" rx="4.4" ry="3.2" fill={light} opacity="0.85" />
          <ellipse cx="70" cy="40" rx="4.6" ry="3.4" fill={light} opacity="0.85" />
        </g>
      );
    case "round":
    default:
      return <circle cx="50" cy="54" r="36" fill={base} />;
  }
}

const FACE_CY: Record<AvatarShape, number> = {
  round: 50,
  pear: 58,
  heart: 48,
  oval: 54,
  cone: 40,
  teardrop: 62,
  blob: 54,
  cup: 52,
  bread: 56,
  pod: 54,
  dome: 70,
};

/** Renders a stored avatar value: a character id (cartoon mascot), an emoji, or null. */
export function AvatarGlyph({ value, className }: { value: string; className?: string }) {
  const character = AVATAR_CHARACTERS.find((c) => c.id === value);
  if (!character) {
    return <span className={className}>{value}</span>;
  }

  const base = character.bodyColor;
  const light = shade(base, 0.45);
  const dark = shade(base, -0.3);
  const cy = FACE_CY[character.shape];

  return (
    <svg viewBox="0 0 100 100" className={className} role="img" aria-label={character.label}>
      <defs>
        <radialGradient id={`g-${character.id}`} cx="38%" cy="32%" r="75%">
          <stop offset="0%" stopColor={light} />
          <stop offset="100%" stopColor={base} />
        </radialGradient>
      </defs>
      <Body shape={character.shape} base={`url(#g-${character.id})`} light={light} dark={dark} />
      <Face cy={cy} />
      <Accessory type={character.accessory} />
    </svg>
  );
}
