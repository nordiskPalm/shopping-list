import { TestBed } from '@angular/core/testing';
import { App } from './app';
import { ShoppingListService } from './shopping-list.service';
import { I18nService } from './i18n';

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

  it('celebrates when the last item is checked off, and again after re-completing', async () => {
    const fixture = TestBed.createComponent(App);
    const list = TestBed.inject(ShoppingListService);
    const el = fixture.nativeElement as HTMLElement;
    const overlay = () => el.querySelector('app-celebration');

    list.addItem('Apple', 'Fruit');
    list.addItem('Milk', 'Dairy');
    await fixture.whenStable();
    list.toggleDone(list.items()[0].id);
    await fixture.whenStable();
    expect(overlay()).toBeNull(); // only half done

    list.toggleDone(list.items()[1].id);
    await fixture.whenStable();
    expect(overlay()).not.toBeNull();

    (el.querySelector('.yay') as HTMLButtonElement).click();
    await fixture.whenStable();
    expect(overlay()).toBeNull();

    // Uncheck and check again -> celebrate again
    list.toggleDone(list.items()[1].id);
    await fixture.whenStable();
    list.toggleDone(list.items()[1].id);
    await fixture.whenStable();
    expect(overlay()).not.toBeNull();
  });

  it('does not celebrate when opening an already completed list', async () => {
    const list = TestBed.inject(ShoppingListService);
    list.addItem('Apple', 'Fruit');
    list.toggleDone(list.items()[0].id);

    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('app-celebration')).toBeNull();
  });

  it('does not count 199 of 200 as done', async () => {
    const list = TestBed.inject(ShoppingListService);
    for (let n = 0; n < 200; n++) list.addItem(`Item ${n}`, 'Other');
    list.items().slice(1).forEach((i) => list.toggleDone(i.id));

    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('.subtitle')?.textContent).not.toContain(
      'All done',
    );
  });

  it('the language toggle translates the app but never item names, own categories or stores', async () => {
    const fixture = TestBed.createComponent(App);
    const list = TestBed.inject(ShoppingListService);
    const el = fixture.nativeElement as HTMLElement;

    list.addItem('Milk', 'Dairy', 2);
    list.addCategory('Spices');
    list.addItem('Pepper', 'Spices', 1, 'pack');
    list.addStore('City Market');
    await fixture.whenStable();

    const svButton = [...el.querySelectorAll<HTMLButtonElement>('.lang-toggle button')].find(
      (b) => b.textContent?.includes('SV'),
    )!;
    svButton.click();
    await fixture.whenStable();

    const text = el.textContent ?? '';
    expect(el.querySelector('h1')?.textContent).toContain('Inköpslista');
    expect(text).toContain('Mejeri'); // built-in category translated
    expect(el.querySelector('select[name="unit"]')?.textContent).toContain('st'); // unit translated
    expect(text).toContain('1 förp');
    expect(text).toContain('Milk'); // item names are never translated
    expect(text).toContain('Pepper');
    expect(text).toContain('Spices'); // own categories are never translated
    expect(text).toContain('City Market'); // store names are never translated
    expect(svButton.getAttribute('aria-pressed')).toBe('true');
  });

  it('sorts items by the Swedish alphabet in Swedish (å ä ö after z)', async () => {
    const list = TestBed.inject(ShoppingListService);
    const i18n = TestBed.inject(I18nService);
    ['Äpple', 'Zucchini', 'Apelsin'].forEach((n) => list.addItem(n, 'Fruit'));

    i18n.setLanguage('sv');
    expect(list.groupedItems()[0].items.map((i) => i.name)).toEqual(['Apelsin', 'Zucchini', 'Äpple']);
    i18n.setLanguage('en');
    expect(list.groupedItems()[0].items.map((i) => i.name)).toEqual(['Apelsin', 'Äpple', 'Zucchini']);
  });

  it('typing a built-in category name in Swedish does not create a duplicate', async () => {
    const fixture = TestBed.createComponent(App);
    const list = TestBed.inject(ShoppingListService);
    const before = list.categoryOrder().length;
    const el = fixture.nativeElement as HTMLElement;
    await fixture.whenStable();

    const input = el.querySelector<HTMLInputElement>('input[name="categoryName"]')!;
    input.value = 'Frukt';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    (input.form!.querySelector('button[type="submit"]') as HTMLButtonElement).click();
    await fixture.whenStable();

    expect(list.categoryOrder().length).toBe(before);
  });
});
