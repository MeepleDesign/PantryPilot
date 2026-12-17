export type AvatarBackground = {
  id: string;
  label: string;
  css: string;
};

export const AVATAR_BACKGROUNDS: AvatarBackground[] = [
  { id: "cream", label: "Cream", css: "#faf3e6" },
  { id: "mint", label: "Mint", css: "#dcf2e3" },
  { id: "peach", label: "Peach", css: "#fde3d1" },
  { id: "sky", label: "Sky", css: "#dcedfb" },
  { id: "lavender", label: "Lavender", css: "#e7dffa" },
  { id: "blush", label: "Blush", css: "#fbe0e6" },
  { id: "sunset", label: "Sunset", css: "linear-gradient(135deg, #ffd199, #ff8a73)" },
  { id: "ocean", label: "Ocean", css: "linear-gradient(135deg, #a7e8f0, #4f9ddb)" },
  { id: "forest", label: "Forest", css: "linear-gradient(135deg, #c7eeb2, #4f9d5e)" },
  { id: "dusk", label: "Dusk", css: "linear-gradient(135deg, #cdb6f2, #6f6fd8)" },
];

export const DEFAULT_AVATAR_BACKGROUND = "cream";

export function getAvatarBackgroundCss(id: string | null | undefined) {
  return (
    AVATAR_BACKGROUNDS.find((b) => b.id === id)?.css ??
    AVATAR_BACKGROUNDS.find((b) => b.id === DEFAULT_AVATAR_BACKGROUND)!.css
  );
}
