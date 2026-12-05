import { TestBed } from '@angular/core/testing';
import { App } from './app';
import { ShoppingListService } from './shopping-list.service';

describe('App', () => {
  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [App],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should render the title', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Shopping List');
  });

  it('collapses a completed category, reopens on click, and re-collapses after re-completing', async () => {
    const fixture = TestBed.createComponent(App);
    const list = TestBed.inject(ShoppingListService);
    const el = fixture.nativeElement as HTMLElement;
    const fruit = () => el.querySelector('section.group') as HTMLElement;

    list.addItem('Apple', 'Fruit');
    await fixture.whenStable();
    expect(fruit().classList).not.toContain('collapsed');

    list.toggleDone(list.items()[0].id);
    await fixture.whenStable();
    expect(fruit().classList).toContain('collapsed');

    (fruit().querySelector('.group-header') as HTMLButtonElement).click();
    await fixture.whenStable();
    expect(fruit().classList).not.toContain('collapsed');

    // Adding a new item makes it incomplete; completing it again collapses it again.
    list.addItem('Banana', 'Fruit');
    await fixture.whenStable();
    list.toggleDone(list.items()[1].id);
    await fixture.whenStable();
    expect(fruit().classList).toContain('collapsed');
  });

  it('switches category order with the store buttons', async () => {
    const fixture = TestBed.createComponent(App);
    const list = TestBed.inject(ShoppingListService);
    const el = fixture.nativeElement as HTMLElement;
    const firstGroup = () => el.querySelector('section.group h2')?.textContent ?? '';
    const chip = (text: string) =>
      [...el.querySelectorAll<HTMLButtonElement>('.store-chip')].find((b) =>
        b.textContent?.includes(text),
      )!;

    list.addItem('Apple', 'Fruit');
    list.addItem('Milk', 'Dairy');
    list.addStore('Dairy First');
    list.reorderCategory(list.categoryOrder().indexOf('Dairy'), 0);
    await fixture.whenStable();
    expect(firstGroup()).toContain('Dairy');

    chip('Standard').click();
    await fixture.whenStable();
    expect(firstGroup()).toContain('Fruit');
    expect(chip('Standard').classList).toContain('active');

    chip('Dairy First').click();
    await fixture.whenStable();
    expect(firstGroup()).toContain('Dairy');
  });
});
