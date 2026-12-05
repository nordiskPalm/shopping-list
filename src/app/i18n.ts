import { Injectable, computed, effect, signal } from '@angular/core';
import { Category, DEFAULT_CATEGORIES, Unit } from './models';

/**
 * Translations for the app's own texts (buttons, headings, messages).
 *
 * Only text the app itself provides is translated. Anything the user types –
 * item names, their own categories, store names – is shown exactly as entered.
 * Built-in categories are stored under their English names and only *displayed*
 * in the chosen language.
 */

export type Language = 'en' | 'sv';
export const LANGUAGES: { code: Language; flag: string; label: string }[] = [
  { code: 'en', flag: '🇬🇧', label: 'English' },
  { code: 'sv', flag: '🇸🇪', label: 'Svenska' },
];
export const LANGUAGE_KEY = 'shopping-list.language';

const en = {
  pageTitle: 'Shopping List',
  title: 'Shopping List',
  languageLabel: 'Language',
  allDone: '🎉 All done – time to go home!',
  progress: (done: number, total: number) => `${done} of ${total} in the basket`,
  emptyPrompt: 'What do we need today?',

  chooseStore: 'Choose store',
  standard: 'Standard',
  newStore: 'New store',

  itemPlaceholder: 'Add an item, e.g. Bananas',
  amount: 'Amount',
  unit: 'Unit',
  category: 'Category',
  add: 'Add',

  allInBasket: '✓ All in the basket',
  less: 'Less',
  more: 'More',
  removeItem: 'Remove item',
  emptyList: 'Your list is empty.',
  emptyListHint: 'Add something above to get started!',
  clearChecked: (n: number) => `Clear checked items (${n})`,

  categoriesAndStores: 'Categories & stores',
  categoryOrder: 'Category order',
  dragHint: 'Drag ⠿ to choose the order categories are shown in.',
  storeAutoSave: 'Changes are saved to this store automatically.',
  dragToReorder: 'Drag to reorder',
  removeCategory: 'Remove category',
  newCategoryPlaceholder: 'New category, e.g. Spices',
  resetOrder: 'Reset to default order',
  confirmRemoveCategory: (category: string, count: number, fallback: string) =>
    `Remove "${category}"? Its ${count} item(s) will be moved to "${fallback}".`,

  myStores: 'My stores',
  storesHint:
    'Save the category order above as a store – e.g. the way you walk through your local ' +
    'supermarket. Then switch between stores with the buttons at the top.',
  inUse: 'in use',
  renameStore: 'Rename store',
  deleteStore: 'Delete store',
  storeNamePlaceholder: 'Store name, e.g. City Market',
  saveStore: 'Save store',
  storeExists: (name: string) => `You already have a store called "${name}".`,
  renameStorePrompt: 'New name for the store:',
  nameEmpty: 'The name cannot be empty.',
  confirmDeleteStore: (name: string) =>
    `Delete the store "${name}"? Your items and categories are not affected.`,

  categories: {
    Fruit: 'Fruit',
    Vegetables: 'Vegetables',
    Dairy: 'Dairy',
    'Meat & Fish': 'Meat & Fish',
    Bakery: 'Bakery',
    Frozen: 'Frozen',
    Drinks: 'Drinks',
    Other: 'Other',
  } as Record<string, string>,

  units: { '': 'pcs', g: 'g', kg: 'kg', ml: 'ml', l: 'l', pack: 'pack' } as Record<Unit, string>,

  cheers: [
    { emoji: '🎉', title: 'Shopping complete!', text: 'Everything is in the basket. Nice work!' },
    { emoji: '🏆', title: 'Shopping champion!', text: 'Not a single item forgotten.' },
    { emoji: '🛒', title: 'Basket full!', text: 'Time to head to the checkout.' },
    { emoji: '🥳', title: 'You did it!', text: 'The whole list – done and dusted.' },
    { emoji: '⭐', title: 'Superstar shopper!', text: 'That was quick. Treat yourself!' },
  ],
  yay: 'Yay! 🙌',
};

export type Translations = typeof en;

const sv: Translations = {
  pageTitle: 'Inköpslista',
  title: 'Inköpslista',
  languageLabel: 'Språk',
  allDone: '🎉 Allt klart – dags att gå hem!',
  progress: (done, total) => `${done} av ${total} i korgen`,
  emptyPrompt: 'Vad behöver vi idag?',

  chooseStore: 'Välj butik',
  standard: 'Standard',
  newStore: 'Ny butik',

  itemPlaceholder: 'Lägg till en vara, t.ex. Bananer',
  amount: 'Antal',
  unit: 'Enhet',
  category: 'Kategori',
  add: 'Lägg till',

  allInBasket: '✓ Allt i korgen',
  less: 'Färre',
  more: 'Fler',
  removeItem: 'Ta bort vara',
  emptyList: 'Din lista är tom.',
  emptyListHint: 'Lägg till något ovan för att komma igång!',
  clearChecked: (n) => `Rensa avbockade varor (${n})`,

  categoriesAndStores: 'Kategorier & butiker',
  categoryOrder: 'Kategoriordning',
  dragHint: 'Dra ⠿ för att välja i vilken ordning kategorierna visas.',
  storeAutoSave: 'Ändringar sparas automatiskt i den här butiken.',
  dragToReorder: 'Dra för att flytta',
  removeCategory: 'Ta bort kategori',
  newCategoryPlaceholder: 'Ny kategori, t.ex. Kryddor',
  resetOrder: 'Återställ standardordning',
  confirmRemoveCategory: (category, count, fallback) =>
    `Ta bort ”${category}”? ${count} vara/varor flyttas till ”${fallback}”.`,

  myStores: 'Mina butiker',
  storesHint:
    'Spara kategoriordningen ovan som en butik – t.ex. i den ordning du går genom din ' +
    'vanliga mataffär. Byt sedan mellan butiker med knapparna högst upp.',
  inUse: 'används',
  renameStore: 'Byt namn på butik',
  deleteStore: 'Ta bort butik',
  storeNamePlaceholder: 'Butikens namn, t.ex. Stormarknaden',
  saveStore: 'Spara butik',
  storeExists: (name) => `Du har redan en butik som heter ”${name}”.`,
  renameStorePrompt: 'Nytt namn på butiken:',
  nameEmpty: 'Namnet får inte vara tomt.',
  confirmDeleteStore: (name) =>
    `Ta bort butiken ”${name}”? Dina varor och kategorier påverkas inte.`,

  categories: {
    Fruit: 'Frukt',
    Vegetables: 'Grönsaker',
    Dairy: 'Mejeri',
    'Meat & Fish': 'Kött & fisk',
    Bakery: 'Bröd',
    Frozen: 'Fryst',
    Drinks: 'Dryck',
    Other: 'Övrigt',
  },

  units: { '': 'st', g: 'g', kg: 'kg', ml: 'ml', l: 'l', pack: 'förp' },

  cheers: [
    { emoji: '🎉', title: 'Handlingen klar!', text: 'Allt ligger i korgen. Snyggt jobbat!' },
    { emoji: '🏆', title: 'Handlingsmästare!', text: 'Inte en enda vara glömd.' },
    { emoji: '🛒', title: 'Full korg!', text: 'Dags att gå till kassan.' },
    { emoji: '🥳', title: 'Du klarade det!', text: 'Hela listan – klar och avbockad.' },
    { emoji: '⭐', title: 'Superhandlare!', text: 'Det gick snabbt. Unna dig något gott!' },
  ],
  yay: 'Hurra! 🙌',
};

export const TRANSLATIONS: Record<Language, Translations> = { en, sv };

function initialLanguage(): Language {
  try {
    const saved = localStorage.getItem(LANGUAGE_KEY);
    if (saved === 'en' || saved === 'sv') return saved;
  } catch {
    // Storage unavailable – fall through to the browser language.
  }
  return typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('sv')
    ? 'sv'
    : 'en';
}

@Injectable({ providedIn: 'root' })
export class I18nService {
  /** The selected language. Saved in localStorage; defaults to the browser language. */
  readonly language = signal<Language>(initialLanguage());

  /** All texts in the selected language. Use as `t().someKey` in templates. */
  readonly t = computed(() => TRANSLATIONS[this.language()]);

  constructor() {
    effect(() => {
      const lang = this.language();
      try {
        localStorage.setItem(LANGUAGE_KEY, lang);
      } catch {
        // Ignore – the choice just won't be remembered.
      }
      document.documentElement.lang = lang;
      document.title = TRANSLATIONS[lang].pageTitle;
    });
  }

  setLanguage(language: Language): void {
    this.language.set(language);
  }

  /** Display name of a category: built-in ones are translated, the user's own are not. */
  categoryLabel(category: Category): string {
    return this.t().categories[category] ?? category;
  }

  /** Display name of a unit, e.g. "pcs" / "st". */
  unitLabel(unit: Unit): string {
    return this.t().units[unit];
  }

  /**
   * If a name matches a built-in category in *any* language (e.g. "Frukt" or "fruit"),
   * return that built-in category. Prevents creating a custom "Frukt" next to "Fruit".
   */
  builtInCategoryFor(name: string): Category | undefined {
    const wanted = name.trim().toLowerCase();
    return DEFAULT_CATEGORIES.find((c) =>
      Object.values(TRANSLATIONS).some((t) => (t.categories[c] ?? c).toLowerCase() === wanted),
    );
  }
}
