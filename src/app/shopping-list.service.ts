import { Injectable, computed, effect, signal } from '@angular/core';
import { moveItemInArray } from '@angular/cdk/drag-drop';
import {
  Category,
  CategoryGroup,
  DEFAULT_CATEGORIES,
  FALLBACK_CATEGORY,
  ShoppingItem,
  UNITS,
  Unit,
  amountStep,
} from './models';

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

/** Older saved lists have no amount/unit – give those items sensible defaults. */
function normalizeItems(items: Partial<ShoppingItem>[]): ShoppingItem[] {
  return items.map((i) => ({
    id: i.id ?? crypto.randomUUID(),
    name: i.name ?? '',
    category: i.category ?? FALLBACK_CATEGORY,
    amount: typeof i.amount === 'number' && i.amount > 0 ? i.amount : 1,
    unit: UNITS.includes(i.unit as Unit) ? (i.unit as Unit) : '',
    done: !!i.done,
  }));
}

/**
 * Clean up a stored category list: no duplicates, the fallback category always exists,
 * and every category used by an item is present.
 */
function normalizeOrder(order: Category[], items: ShoppingItem[]): Category[] {
  const result = [...new Set(order.filter((c) => typeof c === 'string' && c.trim()))];
  for (const c of [FALLBACK_CATEGORY, ...items.map((i) => i.category)]) {
    if (!result.includes(c)) result.push(c);
  }
  return result;
}

@Injectable({ providedIn: 'root' })
export class ShoppingListService {
  readonly items = signal<ShoppingItem[]>(normalizeItems(load(ITEMS_KEY, [])));

  /** All categories (built-in and user-created) in the user's chosen display order. */
  readonly categoryOrder = signal<Category[]>(
    normalizeOrder(load<Category[]>(ORDER_KEY, DEFAULT_CATEGORIES), this.items()),
  );

  /** Items grouped by category, following the user's chosen category order. */
  readonly groupedItems = computed<CategoryGroup[]>(() => {
    const items = this.items();
    return this.categoryOrder()
      .map((category) => ({
        category,
        items: items
          .filter((i) => i.category === category)
          .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' })),
      }))
      .filter((group) => group.items.length > 0);
  });

  readonly doneCount = computed(() => this.items().filter((i) => i.done).length);

  constructor() {
    effect(() => save(ITEMS_KEY, this.items()));
    effect(() => save(ORDER_KEY, this.categoryOrder()));
  }

  /**
   * Add an item. If the same item (same name, category and unit) is already on the list
   * and not checked off, its amount is increased instead of adding a duplicate.
   */
  addItem(name: string, category: Category, amount = 1, unit: Unit = ''): void {
    const trimmed = name.trim();
    if (!trimmed) return;
    if (!this.categoryOrder().includes(category)) category = FALLBACK_CATEGORY;
    if (!(amount > 0)) amount = 1;

    const existing = this.items().find(
      (i) =>
        !i.done &&
        i.category === category &&
        i.unit === unit &&
        i.name.toLowerCase() === trimmed.toLowerCase(),
    );
    if (existing) {
      this.setAmount(existing.id, existing.amount + amount);
      return;
    }

    const item: ShoppingItem = {
      id: crypto.randomUUID(),
      name: trimmed,
      category,
      amount,
      unit,
      done: false,
    };
    this.items.update((items) => [...items, item]);
  }

  /** Set an item's amount. Values below the smallest step are ignored. */
  setAmount(id: string, amount: number): void {
    this.items.update((items) =>
      items.map((i) =>
        i.id === id && amount >= Math.min(1, amountStep(i.unit))
          ? { ...i, amount: Math.round(amount * 100) / 100 }
          : i,
      ),
    );
  }

  /** Increase (+1) or decrease (-1) an item's amount by one step for its unit. */
  stepAmount(id: string, direction: 1 | -1): void {
    const item = this.items().find((i) => i.id === id);
    if (item) this.setAmount(id, item.amount + direction * amountStep(item.unit));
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

  /** Find an existing category with the same name, ignoring upper/lower case. */
  findCategory(name: string): Category | undefined {
    const wanted = name.trim().toLowerCase();
    return this.categoryOrder().find((c) => c.toLowerCase() === wanted);
  }

  /**
   * Add a user-defined category at the end of the order.
   * Returns the category name, or the existing one if it already exists (any casing).
   */
  addCategory(name: string): Category | undefined {
    const trimmed = name.trim();
    if (!trimmed) return undefined;
    const existing = this.findCategory(trimmed);
    if (existing) return existing;
    this.categoryOrder.update((order) => [...order, trimmed]);
    return trimmed;
  }

  /** Remove a category. Its items are moved to the fallback category ("Other"). */
  removeCategory(category: Category): void {
    if (category === FALLBACK_CATEGORY) return;
    this.items.update((items) =>
      items.map((i) => (i.category === category ? { ...i, category: FALLBACK_CATEGORY } : i)),
    );
    this.categoryOrder.update((order) => order.filter((c) => c !== category));
  }

  /** Move a category from one position to another (used by drag and drop). */
  reorderCategory(fromIndex: number, toIndex: number): void {
    this.categoryOrder.update((order) => {
      const next = [...order];
      moveItemInArray(next, fromIndex, toIndex);
      return next;
    });
  }

  /** Put built-in categories back in their default order; custom categories follow. */
  resetOrder(): void {
    this.categoryOrder.update((order) => [
      ...DEFAULT_CATEGORIES.filter((c) => order.includes(c)),
      ...order.filter((c) => !DEFAULT_CATEGORIES.includes(c)),
    ]);
  }
}
