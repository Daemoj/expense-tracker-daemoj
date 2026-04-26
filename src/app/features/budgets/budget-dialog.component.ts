import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { CategoriesService } from '../../core/services/categories.service';

export interface BudgetDialogData {
  yearMonth: string;
  // If editing: pre-fill these
  categoryId?: string;
  monthlyLimit?: number;
  // List of categoryIds that already have a budget this month (so we hide them in "add" mode)
  takenCategoryIds: string[];
}

@Component({
  selector: 'app-budget-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule, MatFormFieldModule, MatInputModule,
    MatButtonModule, MatIconModule, MatSelectModule,
  ],
  template: `
    <h2 mat-dialog-title class="dialog-title">
      {{ isEdit ? 'Edit budget' : 'Set budget' }}
    </h2>

    <mat-dialog-content>
      <p class="muted-text month-label">For {{ formattedMonth }}</p>

      <form [formGroup]="form" class="dialog-form">
        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Category</mat-label>
          <mat-select formControlName="categoryId" [disabled]="isEdit">
            @for (cat of availableCategories(); track cat.id) {
              <mat-option [value]="cat.id">
                <span class="cat-option">
                  <mat-icon [style.color]="cat.color" class="cat-option-icon">{{ cat.icon }}</mat-icon>
                  {{ cat.name }}
                </span>
              </mat-option>
            }
          </mat-select>
          @if (availableCategories().length === 0 && !isEdit) {
            <mat-hint>All categories already have a budget this month.</mat-hint>
          }
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Monthly limit</mat-label>
          <span matTextPrefix>$&nbsp;</span>
          <input matInput type="number" formControlName="monthlyLimit" min="0" step="0.01">
        </mat-form-field>
      </form>
    </mat-dialog-content>

    <mat-dialog-actions align="end">
      <button mat-button (click)="cancel()">Cancel</button>
      <button mat-raised-button color="primary"
              [disabled]="form.invalid"
              (click)="save()">
        {{ isEdit ? 'Save' : 'Set budget' }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [`
    .dialog-title { color: var(--gold); margin: 0 0 4px; }
    .month-label { margin: 0 0 16px; font-size: 14px; }
    .dialog-form { display: flex; flex-direction: column; gap: 16px; min-width: 380px; }
    .full-width { width: 100%; }
    .cat-option { display: inline-flex; align-items: center; gap: 8px; }
    .cat-option-icon { font-size: 18px; width: 18px; height: 18px; }
  `],
})
export class BudgetDialogComponent {
  private fb = inject(FormBuilder);
  private dialogRef = inject(MatDialogRef<BudgetDialogComponent>);
  data = inject<BudgetDialogData>(MAT_DIALOG_DATA);
  private categoriesService = inject(CategoriesService);

  isEdit = !!this.data.categoryId;

  form = this.fb.nonNullable.group({
    categoryId: [this.data.categoryId ?? '', Validators.required],
    monthlyLimit: [this.data.monthlyLimit ?? 0, [Validators.required, Validators.min(0.01)]],
  });

  availableCategories = () => {
    const all = this.categoriesService.categories();
    if (this.isEdit) {
      // In edit mode, show all categories (the disabled select shows the current one)
      return all;
    }
    // In add mode, hide categories that already have a budget this month
    return all.filter(c => !this.data.takenCategoryIds.includes(c.id));
  };

  get formattedMonth(): string {
    const [year, month] = this.data.yearMonth.split('-').map(Number);
    return new Date(year, month - 1).toLocaleString('default', { month: 'long', year: 'numeric' });
  }

  save(): void {
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    this.dialogRef.close({
      categoryId: v.categoryId,
      monthlyLimit: Number(v.monthlyLimit),
    });
  }

  cancel(): void {
    this.dialogRef.close();
  }
}