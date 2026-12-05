/** A category name. Users can create their own, so any string is allowed. */
export type Category = string;

/** Catch-all category. It always exists and cannot be removed. */
export const FALLBACK_CATEGORY: Category = 'Other';

/** Built-in categories, in the default display order. */
export const DEFAULT_CATEGORIES: Category[] = [
  'Fruit',
  'Vegetables',
  'Dairy',
  'Meat & Fish',
  'Bakery',
  'Frozen',
  'Drinks',
  FALLBACK_CATEGORY,
];

/** Units an amount can be given in. An empty string means "just a count". */
export const UNITS = ['', 'g', 'kg', 'ml', 'l', 'pack'] as const;
export type Unit = (typeof UNITS)[number];

export interface ShoppingItem {
  id: string;
  name: string;
  category: Category;
  amount: number;
  unit: Unit;
  done: boolean;
}

/** How much the − / + buttons change the amount for a unit. */
export function amountStep(unit: Unit): number {
  return unit === 'g' || unit === 'ml' ? 100 : unit === 'kg' || unit === 'l' ? 0.5 : 1;
}

const CATEGORY_EMOJI: Record<string, string> = {
  Fruit: '🍎',
  Vegetables: '🥦',
  Dairy: '🧀',
  'Meat & Fish': '🍗',
  Bakery: '🥖',
  Frozen: '🧊',
  Drinks: '🥤',
  Other: '🛍️',
};

/** Emoji shown next to a category. Custom categories get a tag. */
export function categoryEmoji(category: Category): string {
  return CATEGORY_EMOJI[category] ?? '🏷️';
}

/** A stable colour hue (0–359) for a category, so each one gets its own colour. */
export function categoryHue(category: Category): number {
  let hash = 0;
  for (const ch of category) hash = (hash * 31 + ch.charCodeAt(0)) % 360;
  return hash;
}

/** A saved grocery store with its own category order (the way you walk through that shop). */
export interface StoreLayout {
  id: string;
  name: string;
  order: Category[];
}

export interface CategoryGroup {
  category: Category;
  items: ShoppingItem[];
}
