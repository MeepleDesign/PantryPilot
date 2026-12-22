import type { AvatarPictureId } from "@/lib/avatar-pictures";

/** Profile pictures, plus foods only used on the shopping list. */
export type FoodArtId = AvatarPictureId | "pepper" | "onion" | "potato" | "milk";

/** Flat shapes with no fine detail, so they still read at 36px in the top bar. */
export const FOOD_ART: Record<FoodArtId, React.ReactNode> = {
  tomato: (
    <>
      <path d="M50 28c22-9 37 6 37 25 0 20-16 33-37 33S13 73 13 53c0-19 15-34 37-25Z" fill="#dc4a34" />
      <path d="M22 50c0-9 5-15 12-17" fill="none" stroke="#f08a76" strokeWidth="4.5" strokeLinecap="round" />
      <path
        d="M50 31 34 24l10-1 1-10 5 8 6-9 1 10 11 0-13 7 5 9Z"
        fill="#2f7a4f"
        stroke="#2f7a4f"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
    </>
  ),
  lemon: (
    <>
      <circle cx="50" cy="50" r="35" fill="#f2b81f" />
      <circle cx="50" cy="50" r="31" fill="#fff3c4" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((angle) => (
        <path
          key={angle}
          transform={`rotate(${angle} 50 50)`}
          d="M50 45 42 26.5Q50 20 58 26.5Z"
          fill="#f9cf45"
          stroke="#f9cf45"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      ))}
    </>
  ),
  avocado: (
    <g transform="rotate(20 50 50)">
      <path d="M50 12C38 12 36 26 31 38 25 48 22 54 22 62a28 27 0 0 0 56 0c0-8-3-14-9-24C64 26 62 12 50 12Z" fill="#2f5d34" />
      <path d="M50 18C42 18 41 30 36 41 30 50 27.5 55 27.5 62a22.5 21.5 0 0 0 45 0c0-7-2.5-12-8.5-21C59 30 58 18 50 18Z" fill="#dbe58a" />
      <circle cx="50" cy="62" r="13" fill="#8a5230" />
      <path d="M42 59a9 9 0 0 1 7-6" fill="none" stroke="#b67a50" strokeWidth="3" strokeLinecap="round" />
    </g>
  ),
  mushroom: (
    <>
      <path d="M40 50h20c0 14 2 22 5 29 2 6-4 8-15 8s-17-2-15-8c3-7 5-15 5-29Z" fill="#f2dcc0" />
      <path d="M12 52C12 28 28 15 50 15s38 13 38 37c0 6-76 6-76 0Z" fill="#fff6e8" />
      <circle cx="34" cy="35" r="6" fill="#e9c9a4" />
      <circle cx="56" cy="27" r="4.5" fill="#e9c9a4" />
      <circle cx="69" cy="41" r="6" fill="#e9c9a4" />
    </>
  ),
  egg: (
    <>
      <path d="M49 14c14-2 18 10 27 17 11 8 14 22 6 33-7 10-15 9-23 16-9 8-24 8-30-3-4-8-13-12-15-23-2-12 7-17 13-24 6-8 11-14 22-16Z" fill="#fffdf6" />
      <circle cx="49" cy="50" r="16.5" fill="#f5b02e" />
      <path d="M39 48a10.5 10.5 0 0 1 7-8" fill="none" stroke="#ffe09a" strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  carrot: (
    <g transform="rotate(40 50 50)">
      <path d="M50 32C43 22 38 14 36 5c8 3 12 9 14 17 1-9 3-14 6-20 5 8 3 17-1 24 4-6 8-9 14-10-3 9-9 13-15 17Z" fill="#2f7a4f" />
      <path d="M34 36c0-9 32-9 32 0 0 18-8 42-16 60-8-18-16-42-16-60Z" fill="#ec7c30" />
      <path d="M36 47h11M54 57h9M40 67h8" fill="none" stroke="#bf5a1b" strokeWidth="3.2" strokeLinecap="round" />
    </g>
  ),
  eggplant: (
    <g transform="rotate(35 50 50)">
      <path d="M50 26c12 0 14 12 19 24 8 18 2 42-19 42S23 68 31 50c5-12 7-24 19-24Z" fill="#5b2f63" />
      <path d="M36 60c-2 8-1 14 3 19" fill="none" stroke="#9a68a3" strokeWidth="4.5" strokeLinecap="round" />
      <path d="M34 37c3-13 9-15 13-16l-2-12 9-2 0 14c5 1 10 4 12 16-6-1-8-3-11-6-1 6-3 8-6 10-2-4-4-6-5-10-3 4-6 6-10 6Z" fill="#3f8a55" />
    </g>
  ),
  chilli: (
    <>
      <path d="M66 28c10 8 8 26-3 38C52 78 34 85 15 82c16-4 24-12 29-23 5-12 7-27 22-31Z" fill="#cf3527" />
      <path d="M61 38c-7 4-8 12-12 21" fill="none" stroke="#ef7c69" strokeWidth="4" strokeLinecap="round" />
      <path d="M53 33c4-9 18-11 23-2-7 0-9 2-11 6-4-4-7-5-12-4Z" fill="#2f7a4f" />
      <path d="M69 28c0-8 4-12 11-14" fill="none" stroke="#2f7a4f" strokeWidth="5.5" strokeLinecap="round" />
    </>
  ),
  strawberry: (
    <>
      <path d="M50 28c16-8 34 0 33 18-1 19-19 38-33 43-14-5-32-24-33-43-1-18 17-26 33-18Z" fill="#d93a4a" />
      <g fill="#ffd98a">
        {[[33, 45], [50, 43], [67, 45], [41, 57], [59, 57], [50, 70]].map(([x, y]) => (
          <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="2.3" ry="3.4" />
        ))}
      </g>
      <path
        d="M50 33 28 29l12-7-5-9 13 4 2-7 2 7 13-4-5 9 12 7Z"
        fill="#2f7a4f"
        stroke="#2f7a4f"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
    </>
  ),
  pea: (
    <g transform="rotate(-35 50 50)">
      <path d="M6 48c10 32 78 32 88 0-14 6-74 6-88 0Z" fill="#4f9a55" />
      <circle cx="30" cy="49" r="10.5" fill="#a9d86c" />
      <circle cx="50" cy="51" r="12" fill="#a9d86c" />
      <circle cx="70" cy="49" r="10.5" fill="#a9d86c" />
      <path d="M6 48c12 21 76 21 88 0-6 34-82 34-88 0Z" fill="#3f8246" />
    </g>
  ),
  toast: (
    <>
      <path d="M20 45c-9-7-5-25 12-25h36c17 0 21 18 12 25v32c0 4-2 6-6 6H26c-4 0-6-2-6-6Z" fill="#9a5528" />
      <path d="M26 43c-7-5-4-17 7-17h34c11 0 14 12 7 17v31c0 2-1 3-3 3H29c-2 0-3-1-3-3Z" fill="#f6d79c" />
      <path d="M41 42h19c3 0 5 2 5 5v15c0 3-2 5-5 5H41c-3 0-5-2-5-5V47c0-3 2-5 5-5Z" fill="#fff0a8" transform="rotate(-8 50 54)" />
    </>
  ),
  coffee: (
    <>
      <path d="M69 48h6c15 0 15 22 0 22h-8" fill="none" stroke="#c8553d" strokeWidth="7" />
      <path d="M20 40h52v24c0 13-9 21-26 21s-26-8-26-21Z" fill="#c8553d" />
      <ellipse cx="46" cy="40" rx="26" ry="8.5" fill="#e4775f" />
      <ellipse cx="46" cy="40.5" rx="20.5" ry="5.5" fill="#4a2a1c" />
      <path d="M37 26c-5-6 5-8 0-14M53 26c-5-6 5-8 0-14" fill="none" stroke="#a88a6c" strokeWidth="4.5" strokeLinecap="round" />
    </>
  ),
  pizza: (
    <>
      <path d="M20 32 50 90 80 32Z" fill="#f7cd5d" stroke="#f7cd5d" strokeWidth="4" strokeLinejoin="round" />
      <path d="M17 32c14-14 52-14 66 0" fill="none" stroke="#c97f3c" strokeWidth="12" strokeLinecap="round" />
      <circle cx="39" cy="45" r="7.5" fill="#cf3f2e" />
      <circle cx="60" cy="49" r="7.5" fill="#cf3f2e" />
      <circle cx="49" cy="67" r="6.5" fill="#cf3f2e" />
      <path d="M50 38q6-5 9-1-4 5-9 1Z" fill="#2f7a4f" />
    </>
  ),
  watermelon: (
    <g transform="rotate(-18 50 50)">
      <path d="M10 38a40 40 0 0 0 80 0Z" fill="#2f7a4f" />
      <path d="M16 38a34 34 0 0 0 68 0Z" fill="#eaf3cf" />
      <path d="M20 38a30 30 0 0 0 60 0Z" fill="#e2495a" />
      <g fill="#3a1d1f">
        {[[35, 46], [50, 45], [65, 46], [42, 56], [58, 56]].map(([x, y]) => (
          <ellipse key={`${x}-${y}`} cx={x} cy={y} rx="2.4" ry="3.6" />
        ))}
      </g>
    </g>
  ),
  cheese: (
    <>
      <path d="M12 52 66 24c12 3 21 14 22 28Z" fill="#fbdc7c" stroke="#fbdc7c" strokeWidth="3" strokeLinejoin="round" />
      <path d="M12 52h76v24H12Z" fill="#f2b434" stroke="#f2b434" strokeWidth="3" strokeLinejoin="round" />
      <circle cx="33" cy="65" r="6.5" fill="#cf8a1c" />
      <circle cx="58" cy="60" r="4.5" fill="#cf8a1c" />
      <circle cx="74" cy="69" r="5.5" fill="#cf8a1c" />
    </>
  ),
  cherries: (
    <>
      <path d="M33 60C36 40 46 26 64 16 62 34 64 46 68 58" fill="none" stroke="#3f6b3a" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M62 17c-14-8-28-4-36 8 14 7 28 4 36-8Z" fill="#2f7a4f" />
      <circle cx="32" cy="68" r="17" fill="#b8243a" />
      <circle cx="69" cy="66" r="17" fill="#b8243a" />
      <path d="M22 66a10 10 0 0 1 7-8M59 64a10 10 0 0 1 7-8" fill="none" stroke="#ec7886" strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  pepper: (
    <>
      <path d="M50 34c10-9 33-5 33 17 0 21-11 38-22 38-5 0-7-3-11-3s-6 3-11 3C28 89 17 72 17 51c0-22 23-26 33-17Z" fill="#d63a2b" />
      <path d="M27 50c0-7 4-11 9-12" fill="none" stroke="#f28a7a" strokeWidth="5" strokeLinecap="round" />
      <path d="M36 35c4-7 24-7 28 0-5 4-9 1-14 4-5-3-9 0-14-4Z" fill="#2f7a4f" />
      <path d="M50 32c-1-9 2-14 9-18" fill="none" stroke="#2f7a4f" strokeWidth="7" strokeLinecap="round" />
    </>
  ),
  onion: (
    <>
      <path d="M50 12c2 14 8 20 18 27 13 9 18 18 18 27 0 14-16 22-36 22s-36-8-36-22c0-9 5-18 18-27 10-7 16-13 18-27Z" fill="#c9823a" />
      <path d="M50 30c-9 12-20 22-20 36 0 8 5 14 11 17M50 30c9 12 20 22 20 36 0 8-5 14-11 17M50 34v48" fill="none" stroke="#9f5f22" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  potato: (
    <>
      <path d="M30 24c14-12 40-8 50 10 9 17 5 40-14 48-17 7-38 4-47-12-9-15-3-35 11-46Z" fill="#c99455" />
      <g fill="#9c6a34">
        <ellipse cx="42" cy="38" rx="4" ry="2.6" />
        <ellipse cx="63" cy="50" rx="4" ry="2.6" />
        <ellipse cx="38" cy="62" rx="3.4" ry="2.3" />
        <ellipse cx="59" cy="70" rx="3" ry="2" />
      </g>
    </>
  ),
  milk: (
    <>
      <path d="M40 24h20v10l10 13v37c0 4-2 6-6 6H36c-4 0-6-2-6-6V47l10-13Z" fill="#ffffff" stroke="#b9cfd6" strokeWidth="2.5" />
      <path d="M31.3 54h37.4v20H31.3Z" fill="#4a90a4" />
      <rect x="37" y="11" width="26" height="13" rx="3.5" fill="#2f7a4f" />
    </>
  ),
};
