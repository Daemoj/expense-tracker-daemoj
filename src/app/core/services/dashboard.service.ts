import { Injectable, computed, inject } from '@angular/core';
import { TransactionsService } from './transactions.service';
import { CategoriesService } from './categories.service';
import { BudgetsService, toYearMonth } from './budgets.service';
import { Transaction } from '../models/transaction.model';

export interface CategoryBreakdown {
  categoryId: string;
  name: string;
  color: string;
  amount: number;
}

export interface MonthlyComparison {
  yearMonth: string;
  label: string;       // e.g. "Apr 2026"
  income: number;
  expense: number;
}

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private txService = inject(TransactionsService);
  private categoriesService = inject(CategoriesService);
  private budgetsService = inject(BudgetsService);

  // The "current month" for dashboard purposes — driven by the budgets service
  // so the user has one consistent month selector across the app.
  readonly selectedMonth = computed(() => this.budgetsService.selectedMonth());

  // All transactions in the selected month, ignoring user filters.
  // The dashboard shows true monthly totals, not filtered ones.
  private readonly monthTransactions = computed(() => {
    const month = this.selectedMonth();
    const [year, monthNum] = month.split('-').map(Number);
    const monthStart = new Date(year, monthNum - 1, 1).getTime();
    const monthEnd = new Date(year, monthNum, 1).getTime();
    return this.txService.transactions().filter(t =>
      t.date >= monthStart && t.date < monthEnd
    );
  });

  readonly monthIncome = computed(() =>
    this.monthTransactions()
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0)
  );

  readonly monthExpense = computed(() =>
    this.monthTransactions()
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0)
  );

  readonly monthNet = computed(() => this.monthIncome() - this.monthExpense());

  readonly transactionCount = computed(() => this.monthTransactions().length);

  // Category-wise spending breakdown for the pie chart.
  // Only expenses, only categories that have spending > 0.
  readonly categoryBreakdown = computed<CategoryBreakdown[]>(() => {
    const expenses = this.monthTransactions().filter(t => t.type === 'expense');
    const catMap = this.categoriesService.categoriesById();

    const totals = new Map<string, number>();
    for (const tx of expenses) {
      totals.set(tx.categoryId, (totals.get(tx.categoryId) ?? 0) + tx.amount);
    }

    const breakdown: CategoryBreakdown[] = [];
    for (const [categoryId, amount] of totals) {
      const cat = catMap.get(categoryId);
      breakdown.push({
        categoryId,
        name: cat?.name ?? 'Uncategorized',
        color: cat?.color ?? '#8D99AE',
        amount,
      });
    }
    // Sort largest first for visual hierarchy
    breakdown.sort((a, b) => b.amount - a.amount);
    return breakdown;
  });

  // Income vs expense for the last 6 months (including current).
  // Drives the bar chart.
  readonly sixMonthComparison = computed<MonthlyComparison[]>(() => {
    const allTx = this.txService.transactions();
    const now = new Date();
    const result: MonthlyComparison[] = [];

    for (let offset = 5; offset >= 0; offset--) {
      const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      const ym = toYearMonth(d);
      const monthStart = d.getTime();
      const monthEnd = new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime();

      let income = 0, expense = 0;
      for (const tx of allTx) {
        if (tx.date < monthStart || tx.date >= monthEnd) continue;
        if (tx.type === 'income') income += tx.amount;
        else expense += tx.amount;
      }

      result.push({
        yearMonth: ym,
        label: d.toLocaleString('default', { month: 'short', year: '2-digit' }),
        income,
        expense,
      });
    }
    return result;
  });

  // 5 most recent transactions for the preview card.
  readonly recentTransactions = computed<Transaction[]>(() =>
    this.txService.transactions().slice(0, 5)
  );
}