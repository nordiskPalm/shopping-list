import { TestBed } from '@angular/core/testing';
import { I18nService, LANGUAGE_KEY, TRANSLATIONS } from './i18n';
import { DEFAULT_CATEGORIES, UNITS } from './models';

describe('I18nService', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.resetTestingModule();
  });

  it('every built-in category and unit has a label in every language', () => {
    for (const t of Object.values(TRANSLATIONS)) {
      for (const c of DEFAULT_CATEGORIES) expect(t.categories[c]).toBeTruthy();
      for (const u of UNITS) expect(t.units[u]).toBeTruthy();
      expect(t.cheers.length).toBeGreaterThan(0);
    }
  });

  it('switches language, remembers it, and updates the page language and title', () => {
    const i18n = TestBed.inject(I18nService);
    i18n.setLanguage('sv');
    TestBed.tick();
    expect(i18n.t().title).toBe('Inköpslista');
    expect(localStorage.getItem(LANGUAGE_KEY)).toBe('sv');
    expect(document.documentElement.lang).toBe('sv');
    expect(document.title).toBe('Inköpslista');

    TestBed.resetTestingModule();
    expect(TestBed.inject(I18nService).language()).toBe('sv');
  });

  it('translates built-in categories and units, but never custom categories', () => {
    const i18n = TestBed.inject(I18nService);
    i18n.setLanguage('sv');
    expect(i18n.categoryLabel('Fruit')).toBe('Frukt');
    expect(i18n.categoryLabel('Spices')).toBe('Spices');
    expect(i18n.unitLabel('')).toBe('st');
    expect(i18n.unitLabel('pack')).toBe('förp');
  });

  it('recognises built-in category names typed in any language', () => {
    const i18n = TestBed.inject(I18nService);
    expect(i18n.builtInCategoryFor(' frukt ')).toBe('Fruit');
    expect(i18n.builtInCategoryFor('Kött & fisk')).toBe('Meat & Fish');
    expect(i18n.builtInCategoryFor('DAIRY')).toBe('Dairy');
    expect(i18n.builtInCategoryFor('Spices')).toBeUndefined();
  });
});
