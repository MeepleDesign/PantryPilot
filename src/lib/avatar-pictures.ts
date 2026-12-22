/**
 * Profile pictures people can pick. The artwork is in
 * components/avatar-picture.tsx; `id` is what's stored in
 * profiles.avatar_emoji, so don't rename one that is in use.
 */
export const AVATAR_PICTURES = [
  { id: "tomato", label: "Tomato", background: "#f7e3b5" },
  { id: "lemon", label: "Lemon", background: "#2f7a4f" },
  { id: "avocado", label: "Avocado", background: "#f3c9a8" },
  { id: "mushroom", label: "Mushroom", background: "#c8553d" },
  { id: "egg", label: "Fried egg", background: "#4a90a4" },
  { id: "carrot", label: "Carrot", background: "#a8d0b0" },
  { id: "eggplant", label: "Aubergine", background: "#f5c84c" },
  { id: "chilli", label: "Chilli", background: "#fbe9d3" },
  { id: "strawberry", label: "Strawberry", background: "#bfe0e2" },
  { id: "pea", label: "Peas", background: "#5b2f63" },
  { id: "toast", label: "Toast", background: "#d97a3f" },
  { id: "coffee", label: "Coffee", background: "#e9d5bd" },
  { id: "pizza", label: "Pizza", background: "#2c6e74" },
  { id: "watermelon", label: "Watermelon", background: "#f5c84c" },
  { id: "cheese", label: "Cheese", background: "#8c3b2e" },
  { id: "cherries", label: "Cherries", background: "#f6c6c0" },
] as const;

export type AvatarPictureId = (typeof AVATAR_PICTURES)[number]["id"];

/** The picture for a stored value, or undefined for anything no longer offered. */
export function findAvatarPicture(value: string | null | undefined) {
  return AVATAR_PICTURES.find((p) => p.id === value);
}

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
