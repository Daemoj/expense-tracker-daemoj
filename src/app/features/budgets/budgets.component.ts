import { Component, inject, computed } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { BudgetsService, BudgetStatus, toYearMonth } from '../../core/services/budgets.service';
import { CategoriesService } from '../../core/services/categories.service';
import { BudgetDialogComponent, BudgetDialogData } from './budget-dialog.component';

@Component({
  selector: 'app-budgets',
  standalone: true,
  imports: [
    CurrencyPipe, DecimalPipe,
    MatButtonModule, MatIconModule, MatCardModule,
    MatProgressBarModule, MatProgressSpinnerModule,
    MatDialogModule, MatTooltipModule,
    MatFormFieldModule, MatSelectModule,
  ],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Budgets</h1>
        <p class="muted-text">Set monthly spending limits per category.</p>
      </div>
      <div class="header-actions">
        <mat-form-field appearance="outline" class="month-picker">
          <mat-label>Month</mat-label>
          <mat-select [value]="budgetsService.selectedMonth()"
                      (selectionChange)="budgetsService.setSelectedMonth($event.value)">
            @for (m of monthOptions; track m.value) {
              <mat-option [value]="m.value">{{ m.label }}</mat-option>
            }
          </mat-select>
        </mat-form-field>
        <button mat-raised-button color="primary" (click)="openAddDialog()"
                [disabled]="categoriesService.categories().length === 0">
          <mat-icon>add</mat-icon>
          Set budget
        </button>
      </div>
    </div>

    <!-- Alerts banner -->
    @if (budgetsService.budgetAlerts().length > 0) {
      <mat-card class="alerts-banner">
        <mat-icon class="alert-icon">warning</mat-icon>
        <div>
          <strong>{{ budgetsService.budgetAlerts().length }} budget alert(s)</strong>
          <p class="muted-text alert-detail">
            @for (a of budgetsService.budgetAlerts(); track a.budget.id; let last = $last) {
              {{ categoryName(a.budget.categoryId) }} ({{ a.percentUsed | number:'1.0-0' }}%){{ last ? '' : ', ' }}
            }
          </p>
        </div>
      </mat-card>
    }

    @if (budgetsService.loading()) {
      <div class="loading-state">
        <mat-spinner diameter="40"></mat-spinner>
      </div>
    } @else if (budgetsService.error()) {
      <mat-card class="error-card">
        <mat-icon class="error-icon">error</mat-icon>
        <div>
          <h3>Couldn't load budgets</h3>
          <p class="muted-text">{{ budgetsService.error() }}</p>
        </div>
      </mat-card>
    } @else if (budgetsService.currentMonthBudgets().length === 0) {
      <mat-card class="empty-state">
        <mat-icon class="empty-icon">account_balance_wallet</mat-icon>
        <h3>No budgets for this month</h3>
        <p class="muted-text">Set monthly spending limits to track your goals.</p>
      </mat-card>
    } @else {
      <div class="budget-grid">
        @for (status of budgetsService.budgetStatuses(); track status.budget.id) {
          <mat-card class="budget-card" [class.status-warning]="status.status === 'warning'"
                                          [class.status-exceeded]="status.status === 'exceeded'">
            <div class="card-header">
              <div class="cat-header">
                <div class="cat-icon-wrap" [style.background]="categoryColor(status.budget.categoryId) + '22'">
                  <mat-icon [style.color]="categoryColor(status.budget.categoryId)">
                    {{ categoryIcon(status.budget.categoryId) }}
                  </mat-icon>
                </div>
                <div>
                  <h3 class="cat-name">{{ categoryName(status.budget.categoryId) }}</h3>
                  @if (status.status === 'exceeded') {
                    <span class="status-pill exceeded">Over budget</span>
                  } @else if (status.status === 'warning') {
                    <span class="status-pill warning">Near limit</span>
                  } @else {
                    <span class="status-pill ok">On track</span>
                  }
                </div>
              </div>
              <div class="card-actions">
                <button mat-icon-button (click)="openEditDialog(status)" matTooltip="Edit">
                  <mat-icon>edit</mat-icon>
                </button>
                <button mat-icon-button (click)="confirmDelete(status)" matTooltip="Delete">
                  <mat-icon>delete</mat-icon>
                </button>
              </div>
            </div>

            <div class="amounts">
              <div class="amount-row">
                <span class="amount-label">Spent</span>
                <span class="amount-value">{{ status.spent | currency }}</span>
              </div>
              <div class="amount-row">
                <span class="amount-label">Limit</span>
                <span class="amount-value">{{ status.budget.monthlyLimit | currency }}</span>
              </div>
              <div class="amount-row">
                <span class="amount-label">{{ status.remaining >= 0 ? 'Remaining' : 'Over by' }}</span>
                <span class="amount-value"
                      [class.income]="status.remaining >= 0"
                      [class.expense]="status.remaining < 0">
                  {{ (status.remaining | currency) }}
                </span>
              </div>
            </div>

            <mat-progress-bar
              [mode]="'determinate'"
              [value]="status.percentUsed > 100 ? 100 : status.percentUsed"
              [color]="status.status === 'exceeded' ? 'warn' : status.status === 'warning' ? 'accent' : 'primary'">
            </mat-progress-bar>
            <p class="percent-text">{{ status.percentUsed | number:'1.0-0' }}% used</p>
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
      margin-bottom: 24px;
      gap: 16px;
      flex-wrap: wrap;
    }
    .page-title { color: var(--gold); margin: 0 0 4px; font-size: 28px; }
    .header-actions { display: flex; gap: 12px; align-items: flex-start; }
    .month-picker { width: 200px; }

    .alerts-banner {
      display: flex;
      gap: 16px;
      align-items: center;
      padding: 16px 20px;
      margin-bottom: 24px;
      background: rgba(244, 162, 97, 0.1) !important;
      border-color: #F4A261 !important;
    }
    .alert-icon { color: #F4A261; font-size: 32px; width: 32px; height: 32px; }
    .alert-detail { margin: 4px 0 0; }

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

    .budget-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
      gap: 16px;
    }
    .budget-card {
      padding: 20px;
      transition: border-color 0.15s ease;
    }
    .budget-card.status-warning { border-color: #F4A261 !important; }
    .budget-card.status-exceeded { border-color: var(--danger) !important; }

    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 16px;
    }
    .cat-header { display: flex; gap: 12px; align-items: center; }
    .cat-icon-wrap {
      width: 44px;
      height: 44px;
      border-radius: 10px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .cat-name { margin: 0 0 4px; font-size: 16px; font-weight: 500; }
    .status-pill {
      display: inline-block;
      font-size: 10px;
      padding: 2px 8px;
      border-radius: 10px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .status-pill.ok { background: rgba(82, 183, 136, 0.15); color: var(--success); }
    .status-pill.warning { background: rgba(244, 162, 97, 0.15); color: #F4A261; }
    .status-pill.exceeded { background: rgba(230, 57, 70, 0.15); color: var(--danger); }

    .card-actions { display: flex; gap: 4px; }

    .amounts { margin-bottom: 12px; }
    .amount-row {
      display: flex;
      justify-content: space-between;
      padding: 4px 0;
      font-size: 14px;
    }
    .amount-label { color: var(--text-muted); }
    .amount-value { font-weight: 500; }
    .income { color: var(--success); }
    .expense { color: var(--danger); }

    .percent-text {
      margin: 8px 0 0;
      font-size: 12px;
      color: var(--text-muted);
      text-align: right;
    }
  `],
})
export class BudgetsComponent {
  budgetsService = inject(BudgetsService);
  categoriesService = inject(CategoriesService);
  private dialog = inject(MatDialog);
  private snackBar = inject(MatSnackBar);

  // Generate a list of selectable months: 6 past, current, 6 future.
  // Lets the user budget ahead or review the past.
  monthOptions = (() => {
    const opts: { value: string; label: string }[] = [];
    const now = new Date();
    for (let offset = -6; offset <= 6; offset++) {
      const d = new Date(now.getFullYear(), now.getMonth() + offset, 1);
      opts.push({
        value: toYearMonth(d),
        label: d.toLocaleString('default', { month: 'long', year: 'numeric' }),
      });
    }
    return opts;
  })();

  takenCategoryIds = computed(() =>
    this.budgetsService.currentMonthBudgets().map(b => b.categoryId)
  );

  categoryName(id: string): string {
    return this.categoriesService.categoriesById().get(id)?.name ?? 'Uncategorized';
  }
  categoryIcon(id: string): string {
    return this.categoriesService.categoriesById().get(id)?.icon ?? 'help_outline';
  }
  categoryColor(id: string): string {
    return this.categoriesService.categoriesById().get(id)?.color ?? '#8D99AE';
  }

  openAddDialog(): void {
    const ref = this.dialog.open<BudgetDialogComponent, BudgetDialogData, any>(
      BudgetDialogComponent,
      {
        data: {
          yearMonth: this.budgetsService.selectedMonth(),
          takenCategoryIds: this.takenCategoryIds(),
        },
      },
    );
    ref.afterClosed().subscribe(async (result) => {
      if (!result) return;
      try {
        await this.budgetsService.setBudget(
          result.categoryId,
          result.monthlyLimit,
          this.budgetsService.selectedMonth(),
        );
        this.snackBar.open('Budget set', 'Close', { duration: 2500 });
      } catch (err: any) {
        this.snackBar.open(`Failed: ${err.message}`, 'Close', { duration: 4000 });
      }
    });
  }

  openEditDialog(status: BudgetStatus): void {
    const ref = this.dialog.open<BudgetDialogComponent, BudgetDialogData, any>(
      BudgetDialogComponent,
      {
        data: {
          yearMonth: status.budget.yearMonth,
          categoryId: status.budget.categoryId,
          monthlyLimit: status.budget.monthlyLimit,
          takenCategoryIds: this.takenCategoryIds(),
        },
      },
    );
    ref.afterClosed().subscribe(async (result) => {
      if (!result) return;
      try {
        await this.budgetsService.setBudget(
          status.budget.categoryId,
          result.monthlyLimit,
          status.budget.yearMonth,
        );
        this.snackBar.open('Budget updated', 'Close', { duration: 2500 });
      } catch (err: any) {
        this.snackBar.open(`Failed: ${err.message}`, 'Close', { duration: 4000 });
      }
    });
  }

  async confirmDelete(status: BudgetStatus): Promise<void> {
    if (!confirm(`Delete budget for ${this.categoryName(status.budget.categoryId)}?`)) return;
    try {
      await this.budgetsService.deleteBudget(status.budget.id);
      this.snackBar.open('Budget deleted', 'Close', { duration: 2500 });
    } catch (err: any) {
      this.snackBar.open(`Failed: ${err.message}`, 'Close', { duration: 4000 });
    }
  }
}