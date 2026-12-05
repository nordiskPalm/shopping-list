# CLAUDE.md

Guidance for Claude Code when working in this repository.

## Project
A client-side shopping list web app (Angular 22, standalone components, signals, zoneless). Items have a name, amount, unit and category; the list is grouped by category in a user-chosen order. No backend — all state lives in the browser's `localStorage`. See `README.md` for the user-facing feature list.

The owner is new to web development and building this as a first app with Claude: explain changes in plain language, keep code simple and well commented, and don't over-engineer.

Repo: https://github.com/nordiskPalm/shopping-list (private), branch `main`.

## Commands
- `npm start` — dev server at http://localhost:4200
- `npx ng test --watch=false` — run all unit tests once (Vitest via `@angular/build:unit-test`). Plain `npm test` starts watch mode.
- `npm run build` — production build to `dist/shopping-list`; should finish with no warnings.

Always run tests and the build after a change.

## Architecture
- `src/app/models.ts` — types and constants: `Category` (plain string, users can create their own), `DEFAULT_CATEGORIES`, `FALLBACK_CATEGORY` (`'Other'`, always exists, can't be removed), `UNITS`, `amountStep()`, `categoryEmoji()`, `categoryHue()`.
- `src/app/shopping-list.service.ts` — **all list logic and state**. Signals: `items`; private `standardOrder` (the master list of which categories exist, in the Standard order — key `shopping-list.order`); `stores` (`StoreLayout[]`, key `shopping-list.stores`); `activeStoreId` (key `shopping-list.active-store`). `categoryOrder` is a **computed** (selected store's order via `applyStoreOrder()`, else `standardOrder`) — never write to it; change order through `updateShownOrder()`, which saves to the selected store or to Standard. `groupedItems` computed. `effect()`s persist each signal to localStorage. `normalizeItems()` / `normalizeOrder()` repair older or malformed saved data — keep them backward compatible when changing the model.
- `src/app/app.ts` / `app.html` / `app.css` — single root component. Holds form state, drag-and-drop handler, and the collapse state for completed categories (`reopened` set, cleared by an effect when a category becomes incomplete again). This state is UI-only and not persisted.
- `src/app/i18n.ts` — `I18nService` with `language` signal (`'en' | 'sv'`, key `shopping-list.language`, default from `navigator.language`) and `t()` computed returning the dictionary. Dictionaries `en` / `sv` (`sv` is typed `Translations = typeof en`, so missing keys fail to compile). Texts with values are functions, e.g. `t().progress(done, total)`. Helpers `categoryLabel()`, `unitLabel()`, `builtInCategoryFor()`. Sets `<html lang>` and `document.title`.
- `src/app/celebration.ts` / `.html` / `.css` — standalone overlay (confetti + random cheer from `CHEERS`) shown by `App` via the `celebrating` signal. Emits `closed` on button, backdrop click, Escape, or after `AUTO_CLOSE_MS`. Pure CSS animation, no libraries.
- `src/styles.css` — global CSS variables (light + dark mode via `prefers-color-scheme`), font, background.

## Behaviour rules (intended, keep them)
- Items within a category are sorted A–Z, case-insensitive, using the selected language's collation (Swedish puts å ä ö after z). Checked items stay in place (they are **not** moved to the bottom).
- Adding an item with the same name (case-insensitive), category and unit as an unchecked item increases its amount instead of adding a duplicate.
- Amount steps: 1 for pcs/pack, 100 for g/ml, 0.5 for kg/l; amount can't drop below the minimum (remove with ✕ instead).
- Removing a category moves its items to `Other`.
- Stores: each saved store has its own category order. Switching with the store chips re-sorts the list; drag-and-drop while a store is selected auto-saves to that store. Store names are unique (case-insensitive). Adding a category appends it to Standard; stores show categories they don't list at the end. Removing a category removes it from Standard and all stores. Deleting the selected store falls back to Standard.
- Category order is changed only by drag and drop (Angular CDK `cdkDropList`); "Reset" puts built-ins in default order and custom categories last (only for the order currently shown).
- The celebration appears only when the list *becomes* complete (last item checked off), not when opening an already-completed list. It shows again if an item is unchecked and the list is completed again. `allDone` compares real counts, not the rounded percentage. With reduced motion, the message shows without confetti.
- A category whose items are all checked collapses automatically; clicking its header reopens it. Collapsed content is `inert` so it can't be tabbed into.

## Conventions
- **All UI text goes through `i18n.ts`** — never hard-code user-visible text (including `aria-label`, `placeholder`, `title`, `confirm`/`prompt`/`alert` messages) in templates or components. Add every new key to both `en` and `sv`.
- **Never translate user-entered data**: item names, custom category names and store names are displayed as typed. Built-in categories are stored by their English key (e.g. `'Fruit'`) and only displayed translated via `i18n.categoryLabel()`; units likewise via `i18n.unitLabel()`. Never store translated text.
- Use signals (`signal`, `computed`, `effect`) and the `@if` / `@for` control flow; bind forms with `[ngModel]` + `(ngModelChange)` to signals.
- Put logic in the service and test it in `shopping-list.service.spec.ts`; UI behaviour tests go in `app.spec.ts`. Tests clear `localStorage` in `beforeEach`.
- Wrap all `localStorage` access in try/catch (see `load` / `save` in the service).
- Use CSS variables from `styles.css` for colours so dark mode keeps working; category colours come from the `--hue` custom property.
- Respect `prefers-reduced-motion` for any new animation.
- The `anyComponentStyle` budget in `angular.json` was raised to 8 kB warning / 16 kB error for `app.css`.
- The UI is available in English and Swedish (see `i18n.ts`). Code, comments and commit messages are in English.

## Git
- **Never commit directly to `main`.** `main` only changes by merging a pull request.
- **Always work on a feature branch.** Before making any change, check the current branch (`git branch --show-current`). If it is `main`, first update it (`git switch main && git pull`) and create a new branch from it. Use descriptive names with a prefix: `feature/…` for new functionality, `fix/…` for bug fixes, `docs/…` for documentation-only changes.
- Keep one topic per branch; don't mix unrelated changes into an existing feature branch.
- **Always merge into `main` through a pull request** (`gh pr create --base main`). Never merge or push to `main` locally. Describe what changed, how it works, and how it was tested in the PR body.
- After a PR is merged, switch back to `main` and pull before starting the next branch.
- Only commit or push when the user asks. End commit messages with the Co-Authored-By line.
- `gh` is installed and authenticated; `gh auth setup-git` has been run, so `git push` works over HTTPS.
