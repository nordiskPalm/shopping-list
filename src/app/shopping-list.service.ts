import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { moveItemInArray } from '@angular/cdk/drag-drop';
import {
  Category,
  CategoryGroup,
  DEFAULT_CATEGORIES,
  FALLBACK_CATEGORY,
  ShoppingItem,
  StoreLayout,
  UNITS,
  Unit,
  amountStep,
} from './models';
import { I18nService } from './i18n';

export const ITEMS_KEY = 'shopping-list.items';
export const ORDER_KEY = 'shopping-list.order';
export const STORES_KEY = 'shopping-list.stores';
export const ACTIVE_STORE_KEY = 'shopping-list.active-store';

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

/** Older or broken saved stores are cleaned up: every store needs an id, a name and an order. */
function normalizeStores(stores: Partial<StoreLayout>[]): StoreLayout[] {
  if (!Array.isArray(stores)) return [];
  return stores
    .filter((s) => s && typeof s.name === 'string' && s.name.trim())
    .map((s) => ({
      id: s.id ?? crypto.randomUUID(),
      name: s.name!.trim(),
      order: Array.isArray(s.order) ? s.order.filter((c) => typeof c === 'string') : [],
    }));
}

/**
 * The category order to show for a store: the store's own order, limited to categories
 * that still exist, with any categories the store doesn't know about yet added at the end.
 */
function applyStoreOrder(storeOrder: Category[], allCategories: Category[]): Category[] {
  const known = storeOrder.filter((c) => allCategories.includes(c));
  return [...new Set(known), ...allCategories.filter((c) => !known.includes(c))];
}

@Injectable({ providedIn: 'root' })
export class ShoppingListService {
  private readonly i18n = inject(I18nService);

  readonly items = signal<ShoppingItem[]>(normalizeItems(load(ITEMS_KEY, [])));

  /**
   * All categories (built-in and user-created) in the "Standard" order, used when no store
   * is selected. This list is also the master list of which categories exist.
   */
  private readonly standardOrder = signal<Category[]>(
    normalizeOrder(load<Category[]>(ORDER_KEY, DEFAULT_CATEGORIES), this.items()),
  );

  /** Saved grocery stores, each with its own category order. */
  readonly stores = signal<StoreLayout[]>(normalizeStores(load(STORES_KEY, [])));

  /** The id of the selected store, or null for the Standard order. */
  readonly activeStoreId = signal<string | null>(load<string | null>(ACTIVE_STORE_KEY, null));

  readonly activeStore = computed(
    () => this.stores().find((s) => s.id === this.activeStoreId()) ?? null,
  );

  /** All categories in the order currently shown (the selected store's, or Standard). */
  readonly categoryOrder = computed<Category[]>(() => {
    const store = this.activeStore();
    const all = this.standardOrder();
    return store ? applyStoreOrder(store.order, all) : all;
  });

  /** Items grouped by category, following the user's chosen category order. */
  readonly groupedItems = computed<CategoryGroup[]>(() => {
    const items = this.items();
    const language = this.i18n.language();
    return this.categoryOrder()
      .map((category) => ({
        category,
        items: items
          .filter((i) => i.category === category)
          // Sort by the selected language's alphabet (in Swedish, å ä ö come after z).
          .sort((a, b) => a.name.localeCompare(b.name, language, { sensitivity: 'base' })),
      }))
      .filter((group) => group.items.length > 0);
  });

  readonly doneCount = computed(() => this.items().filter((i) => i.done).length);

  constructor() {
    effect(() => save(ITEMS_KEY, this.items()));
    effect(() => save(ORDER_KEY, this.standardOrder()));
    effect(() => save(STORES_KEY, this.stores()));
    effect(() => save(ACTIVE_STORE_KEY, this.activeStore()?.id ?? null));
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
   * Add a user-defined category. It goes at the end of the Standard order, and at the end
   * of every store's order (stores that don't list it show it last automatically).
   * Returns the category name, or the existing one if it already exists (any casing).
   */
  addCategory(name: string): Category | undefined {
    const trimmed = name.trim();
    if (!trimmed) return undefined;
    const existing = this.findCategory(trimmed);
    if (existing) return existing;
    this.standardOrder.update((order) => [...order, trimmed]);
    return trimmed;
  }

  /** Remove a category everywhere. Its items are moved to the fallback category ("Other"). */
  removeCategory(category: Category): void {
    if (category === FALLBACK_CATEGORY) return;
    this.items.update((items) =>
      items.map((i) => (i.category === category ? { ...i, category: FALLBACK_CATEGORY } : i)),
    );
    this.standardOrder.update((order) => order.filter((c) => c !== category));
    this.stores.update((stores) =>
      stores.map((s) => ({ ...s, order: s.order.filter((c) => c !== category) })),
    );
  }

  /**
   * Change the order that is currently shown. If a store is selected the change is saved
   * to that store; otherwise it changes the Standard order.
   */
  private updateShownOrder(change: (order: Category[]) => Category[]): void {
    const next = change([...this.categoryOrder()]);
    const store = this.activeStore();
    if (store) {
      this.stores.update((stores) =>
        stores.map((s) => (s.id === store.id ? { ...s, order: next } : s)),
      );
    } else {
      this.standardOrder.set(next);
    }
  }

  /** Move a category from one position to another (used by drag and drop). */
  reorderCategory(fromIndex: number, toIndex: number): void {
    this.updateShownOrder((order) => {
      moveItemInArray(order, fromIndex, toIndex);
      return order;
    });
  }

  /** Put built-in categories back in their default order; custom categories follow. */
  resetOrder(): void {
    this.updateShownOrder((order) => [
      ...DEFAULT_CATEGORIES.filter((c) => order.includes(c)),
      ...order.filter((c) => !DEFAULT_CATEGORIES.includes(c)),
    ]);
  }

  // ---------- Stores ----------

  /** Find a saved store by name, ignoring upper/lower case. */
  findStore(name: string): StoreLayout | undefined {
    const wanted = name.trim().toLowerCase();
    return this.stores().find((s) => s.name.toLowerCase() === wanted);
  }

  /**
   * Save the order currently shown as a new store, and select it.
   * Returns the new store, or undefined if the name is empty or already taken.
   */
  addStore(name: string): StoreLayout | undefined {
    const trimmed = name.trim();
    if (!trimmed || this.findStore(trimmed)) return undefined;
    const store: StoreLayout = {
      id: crypto.randomUUID(),
      name: trimmed,
      order: [...this.categoryOrder()],
    };
    this.stores.update((stores) => [...stores, store]);
    this.activeStoreId.set(store.id);
    return store;
  }

  /** Select a store by id, or null for the Standard order. */
  selectStore(id: string | null): void {
    this.activeStoreId.set(id !== null && this.stores().some((s) => s.id === id) ? id : null);
  }

  /** Rename a store. Returns false if the new name is empty or used by another store. */
  renameStore(id: string, name: string): boolean {
    const trimmed = name.trim();
    const clash = this.findStore(trimmed);
    if (!trimmed || (clash && clash.id !== id)) return false;
    this.stores.update((stores) => stores.map((s) => (s.id === id ? { ...s, name: trimmed } : s)));
    return true;
  }

  /** Delete a store. If it was selected, the Standard order is shown again. */
  deleteStore(id: string): void {
    this.stores.update((stores) => stores.filter((s) => s.id !== id));
    if (this.activeStoreId() === id) this.activeStoreId.set(null);
  }
}
