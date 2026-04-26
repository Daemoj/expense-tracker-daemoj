import { Injectable, signal, computed, inject, effect, DestroyRef } from '@angular/core';
import {
  collection, query, where, onSnapshot,
  addDoc, updateDoc, deleteDoc, doc,
  Unsubscribe,
} from 'firebase/firestore';
import { firebaseDb } from '../firebase';
import { Budget } from '../models/budget.model';
import { AuthService } from './auth.service';
import { TransactionsService } from './transactions.service';

// Helper: format a Date as 'YYYY-MM' for budget month keys.
export function toYearMonth(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export interface BudgetStatus {
  budget: Budget;
  spent: number;
  remaining: number;
  percentUsed: number;
  status: 'ok' | 'warning' | 'exceeded';  // <80% / 80-100% / >100%
}

@Injectable({ providedIn: 'root' })
export class BudgetsService {
  private auth = inject(AuthService);
  private txService = inject(TransactionsService);
  private destroyRef = inject(DestroyRef);

  readonly budgets = signal<Budget[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  // The currently-viewed month. Defaults to today's month.
  readonly selectedMonth = signal<string>(toYearMonth(new Date()));

  // Derived: budgets for the selected month only.
  readonly currentMonthBudgets = computed(() => {
    const month = this.selectedMonth();
    return this.budgets().filter(b => b.yearMonth === month);
  });

  // Derived: enriched budget status (spent/remaining/percent) for the selected month.
  // This is where the magic happens — combines budgets + transactions reactively.
  readonly budgetStatuses = computed<BudgetStatus[]>(() => {
    const month = this.selectedMonth();
    const monthBudgets = this.currentMonthBudgets();
    const allTx = this.txService.transactions();

    // Compute month boundaries once
    const [year, monthNum] = month.split('-').map(Number);
    const monthStart = new Date(year, monthNum - 1, 1).getTime();
    const monthEnd = new Date(year, monthNum, 1).getTime();  // first ms of next month

    return monthBudgets.map(budget => {
      // Sum expenses for this category, within this month
      const spent = allTx
        .filter(t =>
          t.type === 'expense' &&
          t.categoryId === budget.categoryId &&
          t.date >= monthStart &&
          t.date < monthEnd
        )
        .reduce((sum, t) => sum + t.amount, 0);

      const remaining = budget.monthlyLimit - spent;
      const percentUsed = budget.monthlyLimit > 0
        ? (spent / budget.monthlyLimit) * 100
        : 0;

      let status: 'ok' | 'warning' | 'exceeded';
      if (percentUsed >= 100) status = 'exceeded';
      else if (percentUsed >= 80) status = 'warning';
      else status = 'ok';

      return { budget, spent, remaining, percentUsed, status };
    });
  });

  // Convenient: alerts for budgets that are warning or exceeded.
  // Used by the dashboard to surface notifications.
  readonly budgetAlerts = computed(() =>
    this.budgetStatuses().filter(s => s.status !== 'ok')
  );

  private currentUnsubscribe: Unsubscribe | null = null;

  constructor() {
    effect(() => {
      const userId = this.auth.userId();
      this.cleanup();

      if (!userId) {
        this.budgets.set([]);
        this.loading.set(false);
        return;
      }

      this.startListening(userId);
    });

    this.destroyRef.onDestroy(() => this.cleanup());
  }

  private startListening(userId: string): void {
    this.loading.set(true);
    this.error.set(null);

    const q = query(
      collection(firebaseDb, 'budgets'),
      where('userId', '==', userId),
    );

    this.currentUnsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const budgets: Budget[] = snapshot.docs.map(d => ({
          id: d.id,
          ...(d.data() as Omit<Budget, 'id'>),
        }));
        this.budgets.set(budgets);
        this.loading.set(false);
      },
      (err) => {
        console.error('[BudgetsService] Listener error:', err);
        this.error.set(err.message);
        this.loading.set(false);
      },
    );
  }

  private cleanup(): void {
    if (this.currentUnsubscribe) {
      this.currentUnsubscribe();
      this.currentUnsubscribe = null;
    }
  }

  async setBudget(categoryId: string, monthlyLimit: number, yearMonth: string): Promise<void> {
    const userId = this.auth.userId();
    if (!userId) throw new Error('Not logged in');

    // Check if a budget already exists for this category+month
    const existing = this.budgets().find(b =>
      b.categoryId === categoryId && b.yearMonth === yearMonth
    );

    if (existing) {
      const ref = doc(firebaseDb, 'budgets', existing.id);
      await updateDoc(ref, { monthlyLimit });
    } else {
      await addDoc(collection(firebaseDb, 'budgets'), {
        userId,
        categoryId,
        monthlyLimit,
        yearMonth,
      });
    }
  }

  async deleteBudget(id: string): Promise<void> {
    const ref = doc(firebaseDb, 'budgets', id);
    await deleteDoc(ref);
  }

  setSelectedMonth(yearMonth: string): void {
    this.selectedMonth.set(yearMonth);
  }
}