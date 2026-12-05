import {
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  CdkDrag,
  CdkDragDrop,
  CdkDragHandle,
  CdkDragPlaceholder,
  CdkDropList,
} from '@angular/cdk/drag-drop';
import {
  Category,
  CategoryGroup,
  FALLBACK_CATEGORY,
  UNITS,
  Unit,
  categoryEmoji,
  categoryHue,
} from './models';
import { ShoppingListService } from './shopping-list.service';
import { Celebration } from './celebration';
import { I18nService, LANGUAGES } from './i18n';

@Component({
  selector: 'app-root',
  imports: [FormsModule, CdkDropList, CdkDrag, CdkDragHandle, CdkDragPlaceholder, Celebration],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly list = inject(ShoppingListService);
  protected readonly i18n = inject(I18nService);
  /** Shortcut for templates: `t().someText` is the text in the selected language. */
  protected readonly t = this.i18n.t;
  protected readonly languages = LANGUAGES;
  protected readonly fallbackCategory = FALLBACK_CATEGORY;
  protected readonly units = UNITS;
  protected readonly emoji = categoryEmoji;
  protected readonly hue = categoryHue;

  protected readonly newName = signal('');
  protected readonly newAmount = signal(1);
  protected readonly newUnit = signal<Unit>('');
  protected readonly newCategory = signal<Category>(this.list.categoryOrder()[0]);
  protected readonly newCategoryName = signal('');

  /** Whether the "Categories & stores" panel is open. */
  protected readonly panelOpen = signal(false);
  protected readonly newStoreName = signal('');
  /** Set to the name the user tried when a store with that name already exists. */
  protected readonly duplicateStoreName = signal<string | null>(null);
  private readonly storeNameInput = viewChild<ElementRef<HTMLInputElement>>('storeNameInput');

  protected readonly total = computed(() => this.list.items().length);
  protected readonly progress = computed(() =>
    this.total() ? Math.round((this.list.doneCount() / this.total()) * 100) : 0,
  );
  // Compare the real counts (not the rounded percentage, which shows 100% at 199 of 200).
  protected readonly allDone = computed(
    () => this.total() > 0 && this.list.doneCount() === this.total(),
  );

  /** True while the "list completed" celebration is showing. */
  protected readonly celebrating = signal(false);

  /** Completed categories the user has opened again to double-check. */
  private readonly reopened = signal<ReadonlySet<Category>>(new Set());

  constructor() {
    // Celebrate when the list *becomes* complete (the last item is checked off) –
    // not when the page is opened with an already-completed list.
    let wasDone = this.allDone();
    effect(() => {
      const done = this.allDone();
      if (done && !wasDone) this.celebrating.set(true);
      if (!done) this.celebrating.set(false);
      wasDone = done;
    });

    // Once a category is no longer complete, forget that it was reopened,
    // so it collapses again automatically the next time it is completed.
    effect(() => {
      const incomplete = new Set(
        this.list.groupedItems().filter((g) => !this.isComplete(g)).map((g) => g.category),
      );
      const current = untracked(this.reopened);
      if ([...current].some((c) => incomplete.has(c))) {
        this.reopened.set(new Set([...current].filter((c) => !incomplete.has(c))));
      }
    });
  }

  protected isComplete(group: CategoryGroup): boolean {
    return group.items.every((i) => i.done);
  }

  protected isCollapsed(group: CategoryGroup): boolean {
    return this.isComplete(group) && !this.reopened().has(group.category);
  }

  protected toggleGroup(group: CategoryGroup): void {
    if (!this.isComplete(group)) return;
    const next = new Set(this.reopened());
    if (next.has(group.category)) next.delete(group.category);
    else next.add(group.category);
    this.reopened.set(next);
  }

  protected add(): void {
    this.list.addItem(this.newName(), this.newCategory(), Number(this.newAmount()), this.newUnit());
    this.newName.set('');
    this.newAmount.set(1);
    this.newUnit.set('');
  }

  protected addCategory(): void {
    // Typing a built-in category's name in any language (e.g. "Frukt") means that category.
    const name = this.newCategoryName();
    const category = this.list.addCategory(this.i18n.builtInCategoryFor(name) ?? name);
    if (category) {
      this.newCategory.set(category); // pre-select it in the "add item" form
      this.newCategoryName.set('');
    }
  }

  protected removeCategory(category: Category): void {
    const count = this.list.items().filter((i) => i.category === category).length;
    if (
      count > 0 &&
      !confirm(
        this.t().confirmRemoveCategory(
          this.i18n.categoryLabel(category),
          count,
          this.i18n.categoryLabel(FALLBACK_CATEGORY),
        ),
      )
    ) {
      return;
    }
    this.list.removeCategory(category);
    if (this.newCategory() === category) this.newCategory.set(FALLBACK_CATEGORY);
  }

  protected dropCategory(event: CdkDragDrop<Category[]>): void {
    this.list.reorderCategory(event.previousIndex, event.currentIndex);
  }

  // ---------- Stores ----------

  /** Open the panel and jump to the "new store" field. */
  protected startNewStore(): void {
    this.panelOpen.set(true);
    setTimeout(() => this.storeNameInput()?.nativeElement.focus());
  }

  protected addStore(): void {
    const name = this.newStoreName().trim();
    if (!name) return;
    if (this.list.addStore(name)) {
      this.newStoreName.set('');
      this.duplicateStoreName.set(null);
    } else {
      this.duplicateStoreName.set(name);
    }
  }

  protected renameStore(id: string, currentName: string): void {
    const name = prompt(this.t().renameStorePrompt, currentName);
    if (name === null || name.trim() === currentName) return;
    if (!this.list.renameStore(id, name)) {
      alert(name.trim() ? this.t().storeExists(name.trim()) : this.t().nameEmpty);
    }
  }

  protected deleteStore(id: string, name: string): void {
    if (confirm(this.t().confirmDeleteStore(name))) {
      this.list.deleteStore(id);
    }
  }
}
