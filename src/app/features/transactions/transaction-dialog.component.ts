import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogModule, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule, MAT_DATE_LOCALE } from '@angular/material/core';
import { MatButtonToggleModule } from '@angular/material/button-toggle';
import { CategoriesService } from '../../core/services/categories.service';
import { Transaction } from '../../core/models/transaction.model';

export interface TransactionDialogData {
  mode: 'add' | 'edit';
  transaction?: Transaction;
}

@Component({
  selector: 'app-transaction-dialog',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule, MatFormFieldModule, MatInputModule,
    MatButtonModule, MatIconModule, MatSelectModule,
    MatDatepickerModule, MatNativeDateModule, MatButtonToggleModule,
  ],
  providers: [
    { provide: MAT_DATE_LOCALE, useValue: 'en-US' },
  ],
  template: `
    <h2 mat-dialog-title class="dialog-title">
      {{ data.mode === 'add' ? 'New transaction' : 'Edit transaction' }}
    </h2>

    <mat-dialog-content>
      <form [formGroup]="form" class="dialog-form">
        <mat-button-toggle-group formControlName="type" class="type-toggle">
          <mat-button-toggle value="expense">
            <mat-icon>arrow_upward</mat-icon>
            Expense
          </mat-button-toggle>
          <mat-button-toggle value="income">
            <mat-icon>arrow_downward</mat-icon>
            Income
          </mat-button-toggle>
        </mat-button-toggle-group>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Amount</mat-label>
          <span matTextPrefix>$&nbsp;</span>
          <input matInput type="number" formControlName="amount" min="0" step="0.01">
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Category</mat-label>
          <mat-select formControlName="categoryId">
            @for (cat of categoriesService.categories(); track cat.id) {
              <mat-option [value]="cat.id">
                <span class="cat-option">
                  <mat-icon [style.color]="cat.color" class="cat-option-icon">{{ cat.icon }}</mat-icon>
                  {{ cat.name }}
                </span>
              </mat-option>
            }
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Date</mat-label>
          <input matInput [matDatepicker]="picker" formControlName="date">
          <mat-datepicker-toggle matIconSuffix [for]="picker"></mat-datepicker-toggle>
          <mat-datepicker #picker></mat-datepicker>
        </mat-form-field>

        <mat-form-field appearance="outline" class="full-width">
          <mat-label>Notes (optional)</mat-label>
          <textarea matInput formControlName="notes" rows="3" maxlength="500"></textarea>
        </mat-form-field>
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
    .dialog-form { display: flex; flex-direction: column; gap: 16px; min-width: 400px; }
    .full-width { width: 100%; }
    .type-toggle {
      width: 100%;
    }
    .type-toggle ::ng-deep .mat-button-toggle {
      flex: 1;
    }
    .cat-option {
      display: inline-flex;
      align-items: center;
      gap: 8px;
    }
    .cat-option-icon {
      font-size: 18px;
      width: 18px;
      height: 18px;
    }
  `],
})
export class TransactionDialogComponent {
  private fb = inject(FormBuilder);
  private dialogRef = inject(MatDialogRef<TransactionDialogComponent>);
  data = inject<TransactionDialogData>(MAT_DIALOG_DATA);
  categoriesService = inject(CategoriesService);

  form = this.fb.nonNullable.group({
    type: [this.data.transaction?.type ?? 'expense' as 'expense' | 'income', Validators.required],
    amount: [this.data.transaction?.amount ?? 0, [Validators.required, Validators.min(0.01)]],
    // CRITICAL: bind to categoryId (a string), never to a category object.
    // This is the fix for the previous build's broken dropdown.
    categoryId: [this.data.transaction?.categoryId ?? '', Validators.required],
    date: [this.data.transaction ? new Date(this.data.transaction.date) : new Date(), Validators.required],
    notes: [this.data.transaction?.notes ?? ''],
  });

  save(): void {
    if (this.form.invalid) return;
    const v = this.form.getRawValue();
    this.dialogRef.close({
      type: v.type,
      amount: Number(v.amount),
      categoryId: v.categoryId,
      date: v.date.getTime(),  // Convert Date object to Unix timestamp
      notes: v.notes,
    });
  }

  cancel(): void {
    this.dialogRef.close();
  }
}