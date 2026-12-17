export type AvatarAccessory = "none" | "leaf" | "chefHat" | "steam" | "cap";

export type AvatarShape =
  | "round"
  | "pear"
  | "heart"
  | "oval"
  | "cone"
  | "teardrop"
  | "blob"
  | "cup"
  | "bread"
  | "pod"
  | "dome";

export type AvatarCharacter = {
  id: string;
  label: string;
  bodyColor: string;
  shape: AvatarShape;
  accessory: AvatarAccessory;
};

/**
 * Small cartoon mascots, rendered as inline SVG (see AvatarGlyph) rather
 * than fetched images — no external avatar service, so there's nothing to
 * go offline or rate-limit.
 */
export const AVATAR_CHARACTERS: AvatarCharacter[] = [
  { id: "tomato", label: "Tomato", bodyColor: "#e5533d", shape: "round", accessory: "leaf" },
  { id: "avocado", label: "Avocado", bodyColor: "#7ba05b", shape: "pear", accessory: "none" },
  { id: "strawberry", label: "Strawberry", bodyColor: "#e0355b", shape: "heart", accessory: "leaf" },
  { id: "lemon", label: "Lemon", bodyColor: "#f4c430", shape: "oval", accessory: "none" },
  { id: "carrot", label: "Carrot", bodyColor: "#ed8936", shape: "cone", accessory: "leaf" },
  { id: "eggplant", label: "Eggplant", bodyColor: "#6b4079", shape: "teardrop", accessory: "leaf" },
  { id: "potato", label: "Potato", bodyColor: "#c89b6e", shape: "blob", accessory: "none" },
  { id: "chef", label: "Chef", bodyColor: "#f0c99a", shape: "round", accessory: "chefHat" },
  { id: "coffee", label: "Coffee", bodyColor: "#8a5a3c", shape: "cup", accessory: "steam" },
  { id: "toast", label: "Toast", bodyColor: "#e3a857", shape: "bread", accessory: "none" },
  { id: "pea", label: "Pea pod", bodyColor: "#8fc76b", shape: "pod", accessory: "none" },
  { id: "mushroom", label: "Mushroom", bodyColor: "#c0533e", shape: "dome", accessory: "none" },
];
