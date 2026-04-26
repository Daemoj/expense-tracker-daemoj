import { Component, inject, computed, signal } from '@angular/core';
import { ReactiveFormsModule, FormBuilder } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatTableModule } from '@angular/material/table';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatChipsModule } from '@angular/material/chips';
import { MatMenuModule } from '@angular/material/menu';
import { CurrencyPipe, DatePipe } from '@angular/common';
import { TransactionsService } from '../../core/services/transactions.service';
import { CategoriesService } from '../../core/services/categories.service';
import { Transaction } from '../../core/models/transaction.model';
import { TransactionDialogComponent, TransactionDialogData } from './transaction-dialog.component';

@Component({
  selector: 'app-transactions',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    CurrencyPipe, DatePipe,
    MatButtonModule, MatIconModule, MatCardModule, MatTableModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    MatDatepickerModule, MatNativeDateModule,
    MatProgressSpinnerModule, MatDialogModule, MatTooltipModule,
    MatChipsModule, MatMenuModule,
  ],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Transactions</h1>
        <p class="muted-text">Track your income and expenses.</p>
      </div>
      <button mat-raised-button color="primary" (click)="openAddDialog()">
        <mat-icon>add</mat-icon>
        New transaction
      </button>
    </div>

    <!-- Summary cards -->
    <div class="summary-row">
      <mat-card class="summary-card">
        <span class="summary-label">Income</span>
        <span class="summary-value income">{{ txService.totalIncome() | currency }}</span>
      </mat-card>
      <mat-card class="summary-card">
        <span class="summary-label">Expenses</span>
        <span class="summary-value expense">{{ txService.totalExpense() | currency }}</span>
      </mat-card>
      <mat-card class="summary-card">
        <span class="summary-label">Net</span>
        <span class="summary-value" [class.income]="txService.netBalance() >= 0"
                                    [class.expense]="txService.netBalance() < 0">
          {{ txService.netBalance() | currency }}
        </span>
      </mat-card>
    </div>

    <!-- Filters -->
    <mat-card class="filter-card">
      <div class="filter-row">
        <mat-form-field appearance="outline">
          <mat-label>Type</mat-label>
          <mat-select [value]="txService.filters().type"
                      (selectionChange)="setFilter('type', $event.value)">
            <mat-option [value]="null">All</mat-option>
            <mat-option value="income">Income</mat-option>
            <mat-option value="expense">Expense</mat-option>
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Category</mat-label>
          <mat-select [value]="txService.filters().categoryId"
                      (selectionChange)="setFilter('categoryId', $event.value)">
            <mat-option [value]="null">All categories</mat-option>
            @for (cat of categoriesService.categories(); track cat.id) {
              <mat-option [value]="cat.id">{{ cat.name }}</mat-option>
            }
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>From date</mat-label>
          <input matInput [matDatepicker]="startPicker"
                 [value]="filterDate('startDate')"
                 (dateChange)="setDateFilter('startDate', $event.value)">
          <mat-datepicker-toggle matIconSuffix [for]="startPicker"></mat-datepicker-toggle>
          <mat-datepicker #startPicker></mat-datepicker>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>To date</mat-label>
          <input matInput [matDatepicker]="endPicker"
                 [value]="filterDate('endDate')"
                 (dateChange)="setDateFilter('endDate', $event.value)">
          <mat-datepicker-toggle matIconSuffix [for]="endPicker"></mat-datepicker-toggle>
          <mat-datepicker #endPicker></mat-datepicker>
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Min $</mat-label>
          <input matInput type="number" min="0"
                 [value]="txService.filters().minAmount"
                 (input)="setAmountFilter('minAmount', $any($event.target).value)">
        </mat-form-field>

        <mat-form-field appearance="outline">
          <mat-label>Max $</mat-label>
          <input matInput type="number" min="0"
                 [value]="txService.filters().maxAmount"
                 (input)="setAmountFilter('maxAmount', $any($event.target).value)">
        </mat-form-field>

        <button mat-stroked-button (click)="clearFilters()" class="clear-btn">
          <mat-icon>clear</mat-icon>
          Clear
        </button>
      </div>
    </mat-card>

    <!-- Transactions list -->
    @if (txService.loading()) {
      <div class="loading-state">
        <mat-spinner diameter="40"></mat-spinner>
      </div>
    } @else if (txService.error()) {
      <mat-card class="error-card">
        <mat-icon class="error-icon">error</mat-icon>
        <div>
          <h3>Couldn't load transactions</h3>
          <p class="muted-text">{{ txService.error() }}</p>
          <p class="muted-text">If you see a Firestore index error, check the browser console for a clickable link to create the index.</p>
        </div>
      </mat-card>
    } @else if (txService.transactions().length === 0) {
      <mat-card class="empty-state">
        <mat-icon class="empty-icon">receipt_long</mat-icon>
        <h3>No transactions yet</h3>
        <p class="muted-text">Add your first transaction to get started.</p>
      </mat-card>
    } @else if (txService.filteredTransactions().length === 0) {
      <mat-card class="empty-state">
        <mat-icon class="empty-icon">filter_alt_off</mat-icon>
        <h3>No matches</h3>
        <p class="muted-text">No transactions match your filters.</p>
      </mat-card>
    } @else {
      <mat-card class="list-card">
        <table mat-table [dataSource]="txService.filteredTransactions()" class="tx-table">
          <ng-container matColumnDef="category">
            <th mat-header-cell *matHeaderCellDef>Category</th>
            <td mat-cell *matCellDef="let tx">
              <div class="cat-cell">
                <div class="cat-icon-sm" [style.background]="categoryColor(tx.categoryId) + '22'">
                  <mat-icon [style.color]="categoryColor(tx.categoryId)">{{ categoryIcon(tx.categoryId) }}</mat-icon>
                </div>
                <span>{{ categoryName(tx.categoryId) }}</span>
              </div>
            </td>
          </ng-container>

          <ng-container matColumnDef="date">
            <th mat-header-cell *matHeaderCellDef>Date</th>
            <td mat-cell *matCellDef="let tx">{{ tx.date | date:'mediumDate' }}</td>
          </ng-container>

          <ng-container matColumnDef="notes">
            <th mat-header-cell *matHeaderCellDef>Notes</th>
            <td mat-cell *matCellDef="let tx" class="notes-cell">{{ tx.notes || '—' }}</td>
          </ng-container>

          <ng-container matColumnDef="amount">
            <th mat-header-cell *matHeaderCellDef class="amount-col">Amount</th>
            <td mat-cell *matCellDef="let tx" class="amount-col">
              <span [class.income]="tx.type === 'income'" [class.expense]="tx.type === 'expense'">
                {{ tx.type === 'income' ? '+' : '-' }}{{ tx.amount | currency }}
              </span>
            </td>
          </ng-container>

          <ng-container matColumnDef="actions">
            <th mat-header-cell *matHeaderCellDef class="actions-col"></th>
            <td mat-cell *matCellDef="let tx" class="actions-col">
              <button mat-icon-button [matMenuTriggerFor]="menu">
                <mat-icon>more_vert</mat-icon>
              </button>
              <mat-menu #menu="matMenu">
                <button mat-menu-item (click)="openEditDialog(tx)">
                  <mat-icon>edit</mat-icon>
                  <span>Edit</span>
                </button>
                <button mat-menu-item (click)="confirmDelete(tx)">
                  <mat-icon>delete</mat-icon>
                  <span>Delete</span>
                </button>
              </mat-menu>
            </td>
          </ng-container>

          <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>
          <tr mat-row *matRowDef="let row; columns: displayedColumns;"></tr>
        </table>
      </mat-card>
    }
  `,
  styles: [`
    .page-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 24px;
      gap: 16px;
    }
    .page-title { color: var(--gold); margin: 0 0 4px; font-size: 28px; }

    .summary-row {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 16px;
      margin-bottom: 24px;
    }
    .summary-card {
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .summary-label {
      font-size: 12px;
      color: var(--text-muted);
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .summary-value { font-size: 24px; font-weight: 600; }
    .income { color: var(--success); }
    .expense { color: var(--danger); }

    .filter-card {
      padding: 16px;
      margin-bottom: 16px;
    }
    .filter-row {
      display: flex;
      gap: 12px;
      flex-wrap: wrap;
      align-items: flex-start;
    }
    .filter-row mat-form-field { flex: 1; min-width: 140px; }
    .clear-btn { height: 56px; }

    .loading-state, .empty-state, .error-card {
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 48px;
      flex-direction: column;
      gap: 12px;
      text-align: center;
    }
    .error-card { flex-direction: row; text-align: left; }
    .error-icon { color: var(--danger); font-size: 48px; width: 48px; height: 48px; }
    .empty-icon { color: var(--text-muted); font-size: 64px; width: 64px; height: 64px; }

    .list-card { padding: 0; overflow: hidden; }
    .tx-table { width: 100%; background: transparent !important; }
    .tx-table ::ng-deep .mat-mdc-header-cell {
      background: var(--bg-elevated) !important;
      color: var(--text-muted) !important;
      font-weight: 600;
      text-transform: uppercase;
      font-size: 11px;
      letter-spacing: 0.5px;
    }
    .tx-table ::ng-deep .mat-mdc-cell {
      color: var(--text-primary) !important;
      border-bottom-color: var(--border) !important;
    }

    .cat-cell { display: flex; align-items: center; gap: 10px; }
    .cat-icon-sm {
      width: 32px;
      height: 32px;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .cat-icon-sm mat-icon { font-size: 18px; width: 18px; height: 18px; }

    .notes-cell {
      max-width: 240px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      color: var(--text-muted);
    }
    .amount-col { text-align: right; font-weight: 600; }
    .actions-col { width: 48px; text-align: right; }
  `],
})
export class TransactionsComponent {
  txService = inject(TransactionsService);
  categoriesService = inject(CategoriesService);
  private dialog = inject(MatDialog);
  private snackBar = inject(MatSnackBar);

  displayedColumns = ['category', 'date', 'notes', 'amount', 'actions'];

  // Helper methods to resolve categoryId -> display data.
  // Note: looking up via the computed Map is O(1).
  categoryName(id: string): string {
    return this.categoriesService.categoriesById().get(id)?.name ?? 'Uncategorized';
  }
  categoryIcon(id: string): string {
    return this.categoriesService.categoriesById().get(id)?.icon ?? 'help_outline';
  }
  categoryColor(id: string): string {
    return this.categoriesService.categoriesById().get(id)?.color ?? '#8D99AE';
  }

  filterDate(key: 'startDate' | 'endDate'): Date | null {
    const ts = this.txService.filters()[key];
    return ts ? new Date(ts) : null;
  }

  setFilter(key: 'type' | 'categoryId', value: any): void {
    this.txService.setFilters({ [key]: value });
  }

  setDateFilter(key: 'startDate' | 'endDate', value: Date | null): void {
    this.txService.setFilters({ [key]: value ? value.getTime() : null });
  }

  setAmountFilter(key: 'minAmount' | 'maxAmount', value: string): void {
    const num = value === '' ? null : Number(value);
    this.txService.setFilters({ [key]: num });
  }

  clearFilters(): void {
    this.txService.clearFilters();
  }

  openAddDialog(): void {
    const ref = this.dialog.open<TransactionDialogComponent, TransactionDialogData, any>(
      TransactionDialogComponent,
      { data: { mode: 'add' } },
    );
    ref.afterClosed().subscribe(async (result) => {
      if (!result) return;
      try {
        await this.txService.addTransaction(result);
        this.snackBar.open('Transaction added', 'Close', { duration: 2500 });
      } catch (err: any) {
        this.snackBar.open(`Failed: ${err.message}`, 'Close', { duration: 4000 });
      }
    });
  }

  openEditDialog(tx: Transaction): void {
    const ref = this.dialog.open<TransactionDialogComponent, TransactionDialogData, any>(
      TransactionDialogComponent,
      { data: { mode: 'edit', transaction: tx } },
    );
    ref.afterClosed().subscribe(async (result) => {
      if (!result) return;
      try {
        await this.txService.updateTransaction(tx.id, result);
        this.snackBar.open('Transaction updated', 'Close', { duration: 2500 });
      } catch (err: any) {
        this.snackBar.open(`Failed: ${err.message}`, 'Close', { duration: 4000 });
      }
    });
  }

  async confirmDelete(tx: Transaction): Promise<void> {
    if (!confirm(`Delete this ${tx.type} of $${tx.amount.toFixed(2)}?`)) return;
    try {
      await this.txService.deleteTransaction(tx.id);
      this.snackBar.open('Transaction deleted', 'Close', { duration: 2500 });
    } catch (err: any) {
      this.snackBar.open(`Failed: ${err.message}`, 'Close', { duration: 4000 });
    }
  }
}