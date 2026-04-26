import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { Category } from '../../core/models/category.model';

// Curated icon set — Material icon names. Keeps the picker manageable.
const ICON_OPTIONS = [
  'restaurant', 'home', 'flight', 'bolt', 'movie', 'local_hospital',
  'shopping_bag', 'payments', 'directions_car', 'pets', 'fitness_center',
  'school', 'work', 'sports_esports', 'music_note', 'brush', 'phone',
  'wifi', 'credit_card', 'savings', 'redeem', 'celebration', 'category',
];

const COLOR_OPTIONS = [
  '#FFD700', '#E63946', '#457B9D', '#06AED5', '#F4A261',
  '#9D4EDD', '#2A9D8F', '#FFB703', '#52B788', '#8D99AE',
  '#FF006E', '#FB5607', '#3A86FF', '#8338EC', '#FFBE0B',
];

export interface CategoryDialogData {
  mode: 'add' | 'edit';
  category?: Category;
}

@Component({
  selector: 'app-category-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule, MatFormFieldModule, MatInputModule,
    MatButtonModule, MatIconModule,
  ],
  template: `
    <h2 mat-dialog-title class="dialog-title">
      {{ data.mode === 'add' ? 'New category' : 'Edit category' }}
    </h2>

    <mat-dialog-content>
      <form [formGroup]="form" class="dialog-form">
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Name</mat-label>
          <input matInput formControlName="name" maxlength="30">
        </mat-form-field>

        <label class="picker-label">Icon</label>
        <div class="icon-grid">
          @for (icon of icons; track icon) {
            <button type="button" class="icon-btn"
                    [class.selected]="form.value.icon === icon"
                    (click)="selectIcon(icon)">
              <mat-icon>{{ icon }}</mat-icon>
            </button>
          }
        </div>

        <label class="picker-label">Color</label>
        <div class="color-grid">
          @for (color of colors; track color) {
            <button type="button" class="color-btn"
                    [class.selected]="form.value.color === color"
                    [style.background]="color"
                    (click)="selectColor(color)">
            </button>
          }
        </div>

        <div class="preview">
          <span class="muted-text">Preview:</span>
          <div class="preview-chip" [style.background]="form.value.color + '22'"
               [style.border-color]="form.value.color">
            <mat-icon [style.color]="form.value.color">{{ form.value.icon }}</mat-icon>
            <span>{{ form.value.name || 'Category name' }}</span>
          </div>
        </div>
      </form>
    </mat-dialog-content>

    <mat-dialog-actions align="end">
      <button mat-button (click)="cancel()">Cancel</button>
      <button mat-raised-button color="primary"
              [disabled]="form.invalid"
              (click)="save()">
        {{ data.mode === 'add' ? 'Create' : 'Save' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .dialog-title { color: var(--gold); margin: 0 0 8px; }
    .dialog-form { display: flex; flex-direction: column; gap: 16px; min-width: 380px; }
    .full-width { width: 100%; }
    .picker-label {
      font-size: 12px;
      color: var(--text-muted);
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: -8px;
    }
    .icon-grid {
      display: grid;
      grid-template-columns: repeat(8, 1fr);
      gap: 6px;
    }
    .icon-btn {
      background: var(--bg-elevated);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 8px;
      cursor: pointer;
      color: var(--text-primary);
      transition: all 0.15s ease;
    }
    .icon-btn:hover { border-color: var(--gold); }
    .icon-btn.selected {
      background: rgba(255, 215, 0, 0.15);
      border-color: var(--gold);
    }
    .color-grid {
      display: grid;
      grid-template-columns: repeat(8, 1fr);
      gap: 6px;
    }
    .color-btn {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      border: 2px solid transparent;
      cursor: pointer;
      transition: transform 0.15s ease;
    }
    .color-btn:hover { transform: scale(1.1); }
    .color-btn.selected {
      border-color: var(--text-primary);
      transform: scale(1.1);
    }
    .preview {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px;
      background: var(--bg-elevated);
      border-radius: 8px;
    }
    .preview-chip {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 6px 12px;
      border-radius: 16px;
      border: 1px solid;
    }
  `],
})
export class CategoryDialogComponent {
  private fb = inject(FormBuilder);
  private dialogRef = inject(MatDialogRef<CategoryDialogComponent>);
  data = inject<CategoryDialogData>(MAT_DIALOG_DATA);

  icons = ICON_OPTIONS;
  colors = COLOR_OPTIONS;

  form = this.fb.nonNullable.group({
    name: [this.data.category?.name ?? '', [Validators.required, Validators.minLength(1)]],
    icon: [this.data.category?.icon ?? 'category', Validators.required],
    color: [this.data.category?.color ?? '#FFD700', Validators.required],
  });

  selectIcon(icon: string): void {
    this.form.patchValue({ icon });
  }

  selectColor(color: string): void {
    this.form.patchValue({ color });
  }

  save(): void {
    if (this.form.invalid) return;
    this.dialogRef.close(this.form.getRawValue());
  }

  cancel(): void {
    this.dialogRef.close();
  }
}