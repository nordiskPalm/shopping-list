import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Category, DEFAULT_CATEGORIES } from './models';
import { ShoppingListService } from './shopping-list.service';

@Component({
  selector: 'app-root',
  imports: [FormsModule],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly list = inject(ShoppingListService);
  protected readonly categories = DEFAULT_CATEGORIES;

  protected readonly newName = signal('');
  protected readonly newCategory = signal<Category>('Fruit');

  protected add(): void {
    this.list.addItem(this.newName(), this.newCategory());
    this.newName.set('');
  }

  protected showFirst(category: string): void {
    if (category) this.list.setFirstCategory(category as Category);
  }
}
