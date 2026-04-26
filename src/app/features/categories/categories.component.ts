import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatChipsModule } from '@angular/material/chips';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { CategoriesService } from '../../core/services/categories.service';
import { Category } from '../../core/models/category.model';
import { CategoryDialogComponent, CategoryDialogData } from './category-dialog.component';

@Component({
  selector: 'app-categories',
  standalone: true,
  imports: [
    MatButtonModule, MatIconModule, MatCardModule, MatChipsModule,
    MatProgressSpinnerModule, MatDialogModule, MatTooltipModule,
  ],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Categories</h1>
        <p class="muted-text">Organize your transactions with custom categories.</p>
      </div>
      <button mat-raised-button color="primary" (click)="openAddDialog()">
        <mat-icon>add</mat-icon>
        New category
      </button>
    </div>

    @if (categoriesService.loading()) {
      <div class="loading-state">
        <mat-spinner diameter="40"></mat-spinner>
      </div>
    } @else if (categoriesService.error()) {
      <mat-card class="error-card">
        <mat-icon class="error-icon">error</mat-icon>
        <div>
          <h3>Couldn't load categories</h3>
          <p class="muted-text">{{ categoriesService.error() }}</p>
        </div>
      </mat-card>
    } @else if (categoriesService.categories().length === 0) {
      <mat-card class="empty-state">
        <mat-icon class="empty-icon">category</mat-icon>
        <h3>No categories yet</h3>
        <p class="muted-text">Create your first category to start tracking transactions.</p>
      </mat-card>
    } @else {
      <div class="category-grid">
        @for (cat of categoriesService.categories(); track cat.id) {
          <mat-card class="category-card">
            <div class="cat-header">
              <div class="cat-icon-wrap" [style.background]="cat.color + '22'">
                <mat-icon [style.color]="cat.color">{{ cat.icon }}</mat-icon>
              </div>
              <div class="cat-info">
                <h3 class="cat-name">{{ cat.name }}</h3>
                @if (cat.isDefault) {
                  <span class="default-badge">Default</span>
                }
              </div>
            </div>
            <div class="cat-actions">
              <button mat-icon-button (click)="openEditDialog(cat)" matTooltip="Edit">
                <mat-icon>edit</mat-icon>
              </button>
              <button mat-icon-button (click)="confirmDelete(cat)" matTooltip="Delete">
                <mat-icon>delete</mat-icon>
              </button>
            </div>
          </mat-card>
        }
      </div>
    }
  `,
  styles: [`
    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 32px;
      gap: 16px;
    }
    .page-title {
      color: var(--gold);
      margin: 0 0 4px;
      font-size: 28px;
    }
    .loading-state {
      display: flex;
      justify-content: center;
      padding: 60px;
    }
    .error-card, .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 12px;
      padding: 48px;
      text-align: center;
    }
    .error-card { flex-direction: row; text-align: left; }
    .error-icon { color: var(--danger); font-size: 48px; width: 48px; height: 48px; }
    .empty-icon { color: var(--text-muted); font-size: 64px; width: 64px; height: 64px; }
    .category-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
      gap: 16px;
    }
    .category-card {
      padding: 20px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      transition: border-color 0.15s ease;
    }
    .category-card:hover { border-color: var(--gold) !important; }
    .cat-header {
      display: flex;
      align-items: center;
      gap: 14px;
      flex: 1;
      min-width: 0;
    }
    .cat-icon-wrap {
      width: 48px;
      height: 48px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }
    .cat-icon-wrap mat-icon { font-size: 24px; }
    .cat-info { min-width: 0; }
    .cat-name {
      margin: 0;
      font-size: 16px;
      font-weight: 500;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .default-badge {
      display: inline-block;
      margin-top: 4px;
      font-size: 10px;
      padding: 2px 8px;
      border-radius: 10px;
      background: rgba(255, 215, 0, 0.15);
      color: var(--gold);
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .cat-actions { display: flex; gap: 4px; }
  `],
})
export class CategoriesComponent {
  categoriesService = inject(CategoriesService);
  private dialog = inject(MatDialog);
  private snackBar = inject(MatSnackBar);

  openAddDialog(): void {
    const ref = this.dialog.open<CategoryDialogComponent, CategoryDialogData, any>(
      CategoryDialogComponent,
      { data: { mode: 'add' } },
    );
    ref.afterClosed().subscribe(async (result) => {
      if (!result) return;
      try {
        await this.categoriesService.addCategory(result);
        this.snackBar.open('Category created', 'Close', { duration: 2500 });
      } catch (err: any) {
        this.snackBar.open(`Failed: ${err.message}`, 'Close', { duration: 4000 });
      }
    });
  }

  openEditDialog(cat: Category): void {
    const ref = this.dialog.open<CategoryDialogComponent, CategoryDialogData, any>(
      CategoryDialogComponent,
      { data: { mode: 'edit', category: cat } },
    );
    ref.afterClosed().subscribe(async (result) => {
      if (!result) return;
      try {
        await this.categoriesService.updateCategory(cat.id, result);
        this.snackBar.open('Category updated', 'Close', { duration: 2500 });
      } catch (err: any) {
        this.snackBar.open(`Failed: ${err.message}`, 'Close', { duration: 4000 });
      }
    });
  }

  async confirmDelete(cat: Category): Promise<void> {
    // Lightweight confirm — could be replaced with a Material dialog later.
    // For default categories, warn the user.
    const message = cat.isDefault
      ? `Delete default category "${cat.name}"? This cannot be undone, and existing transactions in this category will lose their reference.`
      : `Delete "${cat.name}"? Transactions in this category will lose their reference.`;
    if (!confirm(message)) return;

    try {
      await this.categoriesService.deleteCategory(cat.id);
      this.snackBar.open('Category deleted', 'Close', { duration: 2500 });
    } catch (err: any) {
      this.snackBar.open(`Failed: ${err.message}`, 'Close', { duration: 4000 });
    }
  }
}