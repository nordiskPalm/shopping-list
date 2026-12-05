import { Injectable, computed, effect, signal } from '@angular/core';
import { Category, CategoryGroup, DEFAULT_CATEGORIES, ShoppingItem } from './models';

export const ITEMS_KEY = 'shopping-list.items';
export const ORDER_KEY = 'shopping-list.order';

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function save(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage may be unavailable (private mode etc.) – the app still works in memory.
  }
}

/** Make sure a stored order contains every known category exactly once. */
function normalizeOrder(order: Category[]): Category[] {
  const known = order.filter((c) => DEFAULT_CATEGORIES.includes(c));
  const unique = [...new Set(known)];
  return [...unique, ...DEFAULT_CATEGORIES.filter((c) => !unique.includes(c))];
}

@Injectable({ providedIn: 'root' })
export class ShoppingListService {
  readonly items = signal<ShoppingItem[]>(load<ShoppingItem[]>(ITEMS_KEY, []));
  readonly categoryOrder = signal<Category[]>(
    normalizeOrder(load<Category[]>(ORDER_KEY, DEFAULT_CATEGORIES)),
  );

  /** Items grouped by category, following the user's chosen category order. */
  readonly groupedItems = computed<CategoryGroup[]>(() => {
    const items = this.items();
    return this.categoryOrder()
      .map((category) => ({
        category,
        items: items
          .filter((i) => i.category === category)
          .sort((a, b) => Number(a.done) - Number(b.done) || a.name.localeCompare(b.name)),
      }))
      .filter((group) => group.items.length > 0);
  });

  readonly doneCount = computed(() => this.items().filter((i) => i.done).length);

  constructor() {
    effect(() => save(ITEMS_KEY, this.items()));
    effect(() => save(ORDER_KEY, this.categoryOrder()));
  }

  addItem(name: string, category: Category): void {
    const trimmed = name.trim();
    if (!trimmed) return;
    const item: ShoppingItem = { id: crypto.randomUUID(), name: trimmed, category, done: false };
    this.items.update((items) => [...items, item]);
  }

  toggleDone(id: string): void {
    this.items.update((items) => items.map((i) => (i.id === id ? { ...i, done: !i.done } : i)));
  }

  removeItem(id: string): void {
    this.items.update((items) => items.filter((i) => i.id !== id));
  }

  clearDone(): void {
    this.items.update((items) => items.filter((i) => !i.done));
  }

  /** Move a category one step up (-1) or down (+1) in the display order. */
  moveCategory(category: Category, direction: -1 | 1): void {
    this.categoryOrder.update((order) => {
      const from = order.indexOf(category);
      const to = from + direction;
      if (from < 0 || to < 0 || to >= order.length) return order;
      const next = [...order];
      [next[from], next[to]] = [next[to], next[from]];
      return next;
    });
  }

  /** Put a category first in the display order. */
  setFirstCategory(category: Category): void {
    this.categoryOrder.update((order) => [category, ...order.filter((c) => c !== category)]);
  }

  resetOrder(): void {
    this.categoryOrder.set([...DEFAULT_CATEGORIES]);
  }
}
