import { TestBed } from '@angular/core/testing';
import {
  ACTIVE_STORE_KEY,
  ITEMS_KEY,
  ORDER_KEY,
  STORES_KEY,
  ShoppingListService,
} from './shopping-list.service';

describe('ShoppingListService', () => {
  function create(): ShoppingListService {
    return TestBed.inject(ShoppingListService);
  }

  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
  });

  it('groups items by category in the default order', () => {
    const s = create();
    s.addItem('Milk', 'Dairy');
    s.addItem('Apple', 'Fruit');
    s.addItem('Cheese', 'Dairy');

    const groups = s.groupedItems();
    expect(groups.map((g) => g.category)).toEqual(['Fruit', 'Dairy']);
    expect(groups[1].items.map((i) => i.name)).toEqual(['Cheese', 'Milk']);
  });

  it('ignores empty names', () => {
    const s = create();
    s.addItem('   ', 'Fruit');
    expect(s.items().length).toBe(0);
  });

  it('sorts items A–Z (ignoring case) and checked items keep their place', () => {
    const s = create();
    s.addItem('cherry', 'Fruit');
    s.addItem('Banana', 'Fruit');
    s.addItem('apple', 'Fruit');
    s.toggleDone(s.items().find((i) => i.name === 'apple')!.id);
    expect(s.groupedItems()[0].items.map((i) => i.name)).toEqual(['apple', 'Banana', 'cherry']);
  });

  it('reorderCategory moves a category to a new position (drag and drop)', () => {
    const s = create();
    s.addItem('Apple', 'Fruit');
    s.addItem('Milk', 'Dairy');
    const dairyIndex = s.categoryOrder().indexOf('Dairy');
    s.reorderCategory(dairyIndex, 0);
    expect(s.categoryOrder()[0]).toBe('Dairy');
    expect(s.groupedItems().map((g) => g.category)).toEqual(['Dairy', 'Fruit']);
  });

  it('adds custom categories and ignores duplicates (any casing)', () => {
    const s = create();
    expect(s.addCategory('  Spices ')).toBe('Spices');
    expect(s.addCategory('spices')).toBe('Spices');
    expect(s.addCategory('   ')).toBeUndefined();
    expect(s.categoryOrder().filter((c) => c === 'Spices').length).toBe(1);
    expect(s.categoryOrder().at(-1)).toBe('Spices');

    s.addItem('Pepper', 'Spices');
    expect(s.groupedItems()[0].category).toBe('Spices');
  });

  it('removing a category moves its items to Other; Other cannot be removed', () => {
    const s = create();
    s.addCategory('Spices');
    s.addItem('Pepper', 'Spices');
    s.removeCategory('Spices');
    expect(s.categoryOrder()).not.toContain('Spices');
    expect(s.items()[0].category).toBe('Other');

    s.removeCategory('Other');
    expect(s.categoryOrder()).toContain('Other');
  });

  it('adding an item to an unknown category puts it in Other', () => {
    const s = create();
    s.addItem('Thing', 'Does not exist');
    expect(s.items()[0].category).toBe('Other');
  });

  it('resetOrder restores built-in order and keeps custom categories last', () => {
    const s = create();
    s.addCategory('Spices');
    s.reorderCategory(s.categoryOrder().indexOf('Spices'), 0);
    s.reorderCategory(s.categoryOrder().indexOf('Drinks'), 1);
    s.resetOrder();
    expect(s.categoryOrder()[0]).toBe('Fruit');
    expect(s.categoryOrder().at(-1)).toBe('Spices');
  });

  it('stores amount and unit, defaulting to 1 piece', () => {
    const s = create();
    s.addItem('Apple', 'Fruit');
    s.addItem('Flour', 'Bakery', 2, 'kg');
    expect(s.items()[0]).toMatchObject({ amount: 1, unit: '' });
    expect(s.items()[1]).toMatchObject({ amount: 2, unit: 'kg' });
  });

  it('adding the same item again increases its amount instead of duplicating', () => {
    const s = create();
    s.addItem('Apple', 'Fruit', 2);
    s.addItem('apple', 'Fruit', 3);
    expect(s.items().length).toBe(1);
    expect(s.items()[0].amount).toBe(5);

    s.addItem('Apple', 'Fruit', 1, 'kg'); // different unit -> separate item
    expect(s.items().length).toBe(2);
  });

  it('stepAmount uses unit-sized steps and never goes below the minimum', () => {
    const s = create();
    s.addItem('Apple', 'Fruit');
    s.addItem('Cheese', 'Dairy', 200, 'g');
    const [apple, cheese] = s.items();

    s.stepAmount(apple.id, 1);
    expect(s.items()[0].amount).toBe(2);
    s.stepAmount(apple.id, -1);
    s.stepAmount(apple.id, -1);
    expect(s.items()[0].amount).toBe(1);

    s.stepAmount(cheese.id, 1);
    expect(s.items()[1].amount).toBe(300);
  });

  it('loads old saved items without amount as 1 piece', () => {
    localStorage.setItem(ITEMS_KEY, JSON.stringify([{ id: 'x', name: 'Milk', category: 'Dairy', done: false }]));
    const s = create();
    expect(s.items()[0]).toMatchObject({ name: 'Milk', amount: 1, unit: '' });
  });

  it('persists items and order to localStorage', () => {
    const s = create();
    s.addItem('Milk', 'Dairy');
    s.addCategory('Spices');
    s.reorderCategory(s.categoryOrder().indexOf('Spices'), 0);
    TestBed.tick();

    expect(JSON.parse(localStorage.getItem(ITEMS_KEY)!)[0].name).toBe('Milk');
    expect(JSON.parse(localStorage.getItem(ORDER_KEY)!)[0]).toBe('Spices');

    TestBed.resetTestingModule();
    const reloaded = create();
    expect(reloaded.items()[0].name).toBe('Milk');
    expect(reloaded.categoryOrder()[0]).toBe('Spices');
  });

  describe('stores', () => {
    it('saves the current order as a new store and selects it', () => {
      const s = create();
      s.reorderCategory(s.categoryOrder().indexOf('Bakery'), 0);
      const store = s.addStore('  City Market ')!;
      expect(store.name).toBe('City Market');
      expect(s.activeStore()?.id).toBe(store.id);
      expect(s.categoryOrder()[0]).toBe('Bakery');
    });

    it('rejects empty and duplicate store names (any casing)', () => {
      const s = create();
      s.addStore('City Market');
      expect(s.addStore('city market')).toBeUndefined();
      expect(s.addStore('   ')).toBeUndefined();
      expect(s.stores().length).toBe(1);
    });

    it('each store keeps its own order; reordering only changes the selected one', () => {
      const s = create();
      s.addItem('Bread', 'Bakery');
      s.addItem('Apple', 'Fruit');

      const a = s.addStore('Store A')!;
      s.reorderCategory(s.categoryOrder().indexOf('Bakery'), 0);
      const b = s.addStore('Store B')!; // copies Store A's order...
      s.reorderCategory(s.categoryOrder().indexOf('Fruit'), 0); // ...then changes only B

      s.selectStore(a.id);
      expect(s.groupedItems().map((g) => g.category)).toEqual(['Bakery', 'Fruit']);
      s.selectStore(b.id);
      expect(s.groupedItems().map((g) => g.category)).toEqual(['Fruit', 'Bakery']);

      s.selectStore(null); // Standard order was never touched
      expect(s.categoryOrder()[0]).toBe('Fruit');
      expect(s.categoryOrder().indexOf('Bakery')).toBeGreaterThan(1);
    });

    it('resetOrder only resets the selected store', () => {
      const s = create();
      s.addStore('Store A');
      s.reorderCategory(s.categoryOrder().indexOf('Drinks'), 0);
      s.resetOrder();
      expect(s.categoryOrder()[0]).toBe('Fruit');
      s.selectStore(null);
      expect(s.categoryOrder()[0]).toBe('Fruit');
    });

    it('new categories appear in every store; removed ones disappear from every store', () => {
      const s = create();
      const a = s.addStore('Store A')!;
      s.selectStore(null);
      s.addCategory('Spices');

      s.selectStore(a.id);
      expect(s.categoryOrder().at(-1)).toBe('Spices');
      s.reorderCategory(s.categoryOrder().indexOf('Spices'), 0);

      s.removeCategory('Spices');
      expect(s.categoryOrder()).not.toContain('Spices');
      expect(s.stores()[0].order).not.toContain('Spices');
    });

    it('renames stores and refuses names used by another store', () => {
      const s = create();
      const a = s.addStore('Store A')!;
      s.addStore('Store B');
      expect(s.renameStore(a.id, 'store b')).toBe(false);
      expect(s.renameStore(a.id, 'Store A2')).toBe(true);
      expect(s.renameStore(a.id, 'store a2')).toBe(true); // changing case of own name is fine
      expect(s.stores()[0].name).toBe('store a2');
    });

    it('deleting the selected store goes back to Standard', () => {
      const s = create();
      const a = s.addStore('Store A')!;
      s.deleteStore(a.id);
      expect(s.stores().length).toBe(0);
      expect(s.activeStore()).toBeNull();
    });

    it('selecting an unknown store falls back to Standard', () => {
      const s = create();
      s.selectStore('does-not-exist');
      expect(s.activeStoreId()).toBeNull();
    });

    it('persists stores and the selected store', () => {
      const s = create();
      s.reorderCategory(s.categoryOrder().indexOf('Frozen'), 0);
      const a = s.addStore('Store A')!;
      TestBed.tick();
      expect(JSON.parse(localStorage.getItem(STORES_KEY)!)[0].name).toBe('Store A');
      expect(JSON.parse(localStorage.getItem(ACTIVE_STORE_KEY)!)).toBe(a.id);

      TestBed.resetTestingModule();
      const reloaded = create();
      expect(reloaded.activeStore()?.name).toBe('Store A');
      expect(reloaded.categoryOrder()[0]).toBe('Frozen');
    });

    it('lists saved before stores existed still load in the Standard order', () => {
      localStorage.setItem(ORDER_KEY, JSON.stringify(['Drinks', 'Fruit']));
      const s = create();
      expect(s.stores()).toEqual([]);
      expect(s.activeStore()).toBeNull();
      expect(s.categoryOrder().slice(0, 2)).toEqual(['Drinks', 'Fruit']);
    });
  });
});
