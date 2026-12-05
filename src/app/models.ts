export type Category =
  | 'Fruit'
  | 'Vegetables'
  | 'Dairy'
  | 'Meat & Fish'
  | 'Bakery'
  | 'Frozen'
  | 'Drinks'
  | 'Other';

/** All categories, in the default display order. */
export const DEFAULT_CATEGORIES: Category[] = [
  'Fruit',
  'Vegetables',
  'Dairy',
  'Meat & Fish',
  'Bakery',
  'Frozen',
  'Drinks',
  'Other',
];

export interface ShoppingItem {
  id: string;
  name: string;
  category: Category;
  done: boolean;
}

export interface CategoryGroup {
  category: Category;
  items: ShoppingItem[];
}
