import { TestBed } from '@angular/core/testing';
import { ITEMS_KEY, ORDER_KEY, ShoppingListService } from './shopping-list.service';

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

  it('puts done items last within a category', () => {
    const s = create();
    s.addItem('Apple', 'Fruit');
    s.addItem('Banana', 'Fruit');
    s.toggleDone(s.items()[0].id);
    expect(s.groupedItems()[0].items.map((i) => i.name)).toEqual(['Banana', 'Apple']);
  });

  it('setFirstCategory shows that category first', () => {
    const s = create();
    s.addItem('Apple', 'Fruit');
    s.addItem('Milk', 'Dairy');
    s.setFirstCategory('Dairy');
    expect(s.categoryOrder()[0]).toBe('Dairy');
    expect(s.groupedItems().map((g) => g.category)).toEqual(['Dairy', 'Fruit']);
  });

  it('moveCategory swaps neighbours and ignores out-of-range moves', () => {
    const s = create();
    s.moveCategory('Vegetables', -1);
    expect(s.categoryOrder().slice(0, 2)).toEqual(['Vegetables', 'Fruit']);
    s.moveCategory('Vegetables', -1);
    expect(s.categoryOrder()[0]).toBe('Vegetables');
  });

  it('persists items and order to localStorage', () => {
    const s = create();
    s.addItem('Milk', 'Dairy');
    s.setFirstCategory('Drinks');
    TestBed.tick();

    expect(JSON.parse(localStorage.getItem(ITEMS_KEY)!)[0].name).toBe('Milk');
    expect(JSON.parse(localStorage.getItem(ORDER_KEY)!)[0]).toBe('Drinks');

    TestBed.resetTestingModule();
    const reloaded = create();
    expect(reloaded.items()[0].name).toBe('Milk');
    expect(reloaded.categoryOrder()[0]).toBe('Drinks');
  });
});
