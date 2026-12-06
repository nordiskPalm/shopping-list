# 🛒 Shopping List

A colourful, simple shopping list that keeps your items organised by category — so you can walk through the shop in the order that suits you.

Built with [Angular](https://angular.dev) 22. Everything runs in the browser and your list is saved locally, so no account or server is needed.

**Try it:** https://nordiskpalm.github.io/shopping-list/ (always the latest release).

## Features

### Items
- **Add items** with a name, an **amount** and a **unit** (pcs, g, kg, ml, l or pack).
- **Adjust amounts** with the − / + buttons. The step size fits the unit: 1 for pieces and packs, 100 for g and ml, 0.5 for kg and l.
- **No duplicates** – adding an item that is already on the list (same name, category and unit) increases its amount instead.
- **Check items off** as they go in the basket. Checked items are crossed out but stay in place.
- Items in each category are **sorted A–Z** (upper/lower case doesn't matter).
- **Clear checked items** with one click when you're done.

### Categories
- Items are **grouped by category**: Fruit 🍎, Vegetables 🥦, Dairy 🧀, Meat & Fish 🍗, Bakery 🥖, Frozen 🧊, Drinks 🥤 and Other 🛍️.
- **Drag and drop** categories to choose the order they are shown in – for example, matching the layout of your favourite store.
- **Create your own categories** (e.g. "Spices") and remove ones you don't need. Items in a removed category are moved to *Other*, which always exists.
- **Completed categories collapse** automatically when every item is checked off. Click the header to open it again and double-check. It reopens by itself if you add a new item or uncheck one.

### Stores
- **Save store layouts** – arrange the categories the way you walk through a shop, then save that order as a store (e.g. "City Market").
- **Switch stores** with the buttons at the top of the page. The list is instantly re-sorted to match that store.
- While a store is selected, dragging categories **updates that store automatically**. *📋 Standard* is the order used when no store is selected.
- Rename (✏️) or delete (✕) stores under *Categories & stores*. Deleting a store never touches your items or categories.
- New categories show up at the end in every store; removed categories disappear from every store.

### Language
- Switch between **English 🇬🇧 and Swedish 🇸🇪** with the toggle in the header. Your choice is remembered; on the first visit the browser's language is used.
- Buttons, headings, messages, built-in category names (e.g. *Fruit* → *Frukt*) and units (*pcs* → *st*) are translated.
- **What you type is never translated** – item names, your own categories and store names are shown exactly as you wrote them.
- Items are sorted using the selected language's alphabet (in Swedish, *å ä ö* come after *z*).
- Typing a built-in category name in either language (e.g. "Frukt") uses the existing category instead of creating a duplicate.

### Look and feel
- Each category gets its own colour and emoji.
- Progress bar showing how much is in the basket.
- **A celebration** 🎉 when you check off the last item: confetti and a random cheer. Close it with the button, by clicking outside it or pressing Escape – or it closes by itself after a few seconds.
- Automatic **dark mode** that follows your system setting.
- Works on phones and desktops, and respects the "reduce motion" accessibility setting.

### Saved automatically
Your items, category order, stores, selected store and language are stored in the browser's `localStorage`, so they are still there after a reload. The list is stored per browser – it is not synced between devices.

## Getting started

You need [Node.js](https://nodejs.org) (with npm) installed.

```bash
git clone https://github.com/nordiskPalm/shopping-list.git
cd shopping-list
npm install
npm start
```

Then open <http://localhost:4200>. The page reloads automatically when you change the code.

## Other commands

| Command          | What it does                                         |
| ---------------- | ---------------------------------------------------- |
| `npm start`      | Start the development server                         |
| `npm test`       | Run the unit tests ([Vitest](https://vitest.dev))    |
| `npm run build`  | Build a production version into `dist/shopping-list` |

## Development workflow

| Branch        | Purpose                                                         |
| ------------- | --------------------------------------------------------------- |
| `production`  | The stable, released version. Protected – changes only via PR.  |
| `main`        | Where new work comes together. Protected – changes only via PR. |
| `feature/…`, `fix/…`, `docs/…` | Short-lived branches for one change each.      |

1. Create a branch from `main`, make the change, and open a pull request into `main`.
2. GitHub Actions runs the tests and a production build on every pull request – it must pass before merging.
3. **Releases:** bump the version in `package.json` on `main`, then open a pull request from `main` into `production` ("Release vX.Y.Z"). When it's merged, a GitHub Actions workflow **automatically** tests and builds the app, tags the version and publishes it with release notes on the [Releases](https://github.com/nordiskPalm/shopping-list/releases) page.
4. **Hotfixes** for the released version branch off `production` (including a patch version bump), are merged back into `production` – which releases them automatically – and then into `main`.

## Project structure

```
src/
├── index.html                       Page shell (title, font)
├── styles.css                       Global colours, background, dark mode
└── app/
    ├── i18n.ts                      English & Swedish texts and the language service
    ├── models.ts                    Item, category & store types, default categories, units, emojis, colours
    ├── shopping-list.service.ts     All list logic: add/remove/check items, amounts,
    │                                categories, ordering, stores, saving to localStorage
    ├── shopping-list.service.spec.ts  Tests for the service
    ├── app.ts                       The main component (form state, collapsing categories)
    ├── app.html                     The page layout
    ├── app.css                      Styling for the page
    ├── celebration.ts/.html/.css    The confetti "list completed" overlay
    ├── app.spec.ts                  Tests for the page
    ├── celebration.spec.ts          Tests for the celebration
    └── i18n.spec.ts                 Tests for translations
```

### Customising
- **Default categories, emojis and units** are defined in `src/app/models.ts`.
- **Texts and translations** are in `src/app/i18n.ts` – one dictionary per language.
- **Colours** (light and dark mode) are CSS variables at the top of `src/styles.css`.

## Built with
- [Angular 22](https://angular.dev) with standalone components and signals
- [Angular CDK](https://material.angular.dev/cdk/drag-drop/overview) for drag and drop
- [Vitest](https://vitest.dev) for unit tests
- [Nunito](https://fonts.google.com/specimen/Nunito) font from Google Fonts
