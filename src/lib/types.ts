export type StorageLocation = "cupboard" | "fridge" | "freezer" | "other";
export type MealSlot = "breakfast" | "lunch" | "dinner" | "snack";

/** Meal slots in the order they're eaten, for sorting a day's entries. */
export const MEAL_SLOT_ORDER: MealSlot[] = ["breakfast", "lunch", "dinner", "snack"];

export type RecipeCourse = "main" | "side" | "snack" | "dessert";

export type Recipe = {
  id: string;
  household_id: string | null;
  name: string;
  description: string | null;
  cuisine: string | null;
  diet: string[] | null;
  protein_tag: string | null;
  main_protein_source: string | null;
  total_time_minutes: number | null;
  servings: number;
  course: RecipeCourse;
  equipment: string | null;
  method: string | null;
  source: "seed" | "manual" | "photo" | "url" | "community" | "ai";
  calories: number | null;
  protein_g: number | null;
  carbs_g: number | null;
  fat_g: number | null;
  fibre_g: number | null;
  nutrition_note: string | null;
  image_url: string | null;
  image_is_stock: boolean;
  tags: string[];
  prep_note: string | null;
  created_at: string;
  is_shared: boolean;
  shared_at: string | null;
  community_origin_id: string | null;
  imported_from_recipe_id: string | null;
};

export type RecipeIngredient = {
  id: string;
  recipe_id: string;
  ingredient_name: string;
  quantity: number | null;
  unit: string | null;
  category: string | null;
  notes: string | null;
  sort_order: number;
};

export type RecipeWithIngredients = Recipe & {
  recipe_ingredients: RecipeIngredient[];
};

export type MealPlanEntry = {
  id: string;
  household_id: string;
  plan_date: string;
  meal_slot: MealSlot;
  recipe_id: string | null;
  batch_multiplier: number;
  cooked: boolean;
  cooked_at: string | null;
  side_of: string | null;
  batch_id: string | null;
  batch_qty: number | null;
  recipes?: Recipe;
  batch?: { recipe_name: string; recipe_id: string | null; portions_remaining: number } | null;
  sides?: MealPlanEntry[];
};

export type MealBatchStorage = "fridge" | "freezer";

export type MealBatch = {
  id: string;
  household_id: string;
  recipe_id: string | null;
  recipe_name: string;
  meal_plan_entry_id: string | null;
  portions_total: number;
  portions_remaining: number;
  storage_location: MealBatchStorage;
  cooked_date: string;
  notes: string | null;
  created_at: string;
};

export type PantryItem = {
  id: string;
  household_id: string;
  ingredient_name: string;
  storage_location: StorageLocation;
  quantity: number;
  unit: string | null;
  expiry_date: string | null;
  source: "manual" | "photo";
  notes: string | null;
  updated_at: string;
};

export type KeyIngredient = {
  id: string;
  household_id: string;
  ingredient_name: string;
  unit: string | null;
  target_quantity: number;
  created_at: string;
};

export type KeyIngredientStatusKind = "ok" | "low" | "out" | "expiring";

export type KeyIngredientStatus = {
  id: string;
  ingredient_name: string;
  unit: string | null;
  target_quantity: number;
  current_quantity: number;
  status: KeyIngredientStatusKind;
  nearest_expiry: string | null;
};

export type ShoppingListItem = {
  id: string;
  household_id: string;
  ingredient_name: string;
  unit: string | null;
  needed_qty: number;
  pantry_qty: number;
  to_buy_qty: number;
  ticked: boolean;
  is_manual: boolean;
  updated_at: string;
};

export type Region = "uk" | "us" | "unspecified";

export type Profile = {
  user_id: string;
  display_name: string | null;
  default_household_id: string | null;
  dietary_preference: string | null;
  disliked_ingredients: string[];
  units: string;
  is_admin: boolean;
  avatar_url: string | null;
  avatar_emoji: string | null;
  avatar_bg: string | null;
};

export type CommunityRecipeReport = {
  id: string;
  recipe_id: string;
  reporter_user_id: string;
  reporter_household_id: string;
  reason: string;
  created_at: string;
  resolved: boolean;
};

export type Household = {
  id: string;
  name: string;
  default_supermarket: string | null;
  invite_code: string;
  plan: "free" | "pro";
  region: Region;
  cooking_machine: string;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  stripe_price_id: string | null;
  plan_interval: "month" | "year" | null;
  plan_status: "none" | "active" | "past_due" | "canceled";
  pro_override: boolean;
  household_size: number;
};

export type RecipeRating = {
  id: string;
  recipe_id: string;
  household_id: string;
  user_id: string;
  rating: number;
  updated_at: string;
};
