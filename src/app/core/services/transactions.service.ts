import { Injectable, signal, computed, inject, effect, DestroyRef } from '@angular/core';
import {
  collection, query, where, onSnapshot, orderBy,
  addDoc, updateDoc, deleteDoc, doc,
  Unsubscribe,
} from 'firebase/firestore';
import { firebaseDb } from '../firebase';
import { Transaction, TransactionType } from '../models/transaction.model';
import { AuthService } from './auth.service';

export interface TransactionFilters {
  startDate: number | null;
  endDate: number | null;
  categoryId: string | null;
  minAmount: number | null;
  maxAmount: number | null;
  type: TransactionType | null;
}

@Injectable({ providedIn: 'root' })
export class TransactionsService {
  private auth = inject(AuthService);
  private destroyRef = inject(DestroyRef);

  readonly transactions = signal<Transaction[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  // Filter state lives in the service so it survives navigation away and back.
  readonly filters = signal<TransactionFilters>({
    startDate: null,
    endDate: null,
    categoryId: null,
    minAmount: null,
    maxAmount: null,
    type: null,
  });

  // Derived: filtered list, recomputed automatically when transactions OR filters change.
  readonly filteredTransactions = computed(() => {
    const all = this.transactions();
    const f = this.filters();

    return all.filter(t => {
      if (f.startDate !== null && t.date < f.startDate) return false;
      if (f.endDate !== null && t.date > f.endDate) return false;
      if (f.categoryId !== null && t.categoryId !== f.categoryId) return false;
      if (f.minAmount !== null && t.amount < f.minAmount) return false;
      if (f.maxAmount !== null && t.amount > f.maxAmount) return false;
      if (f.type !== null && t.type !== f.type) return false;
      return true;
    });
  });

  // Aggregates derived from the filtered list — used by the dashboard later.
  readonly totalIncome = computed(() =>
    this.filteredTransactions()
      .filter(t => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0)
  );

  readonly totalExpense = computed(() =>
    this.filteredTransactions()
      .filter(t => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0)
  );

  readonly netBalance = computed(() => this.totalIncome() - this.totalExpense());

  private currentUnsubscribe: Unsubscribe | null = null;

  constructor() {
    effect(() => {
      const userId = this.auth.userId();
      this.cleanup();

      if (!userId) {
        this.transactions.set([]);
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

    // orderBy on the server side — newer transactions first.
    const q = query(
      collection(firebaseDb, 'transactions'),
      where('userId', '==', userId),
      orderBy('date', 'desc'),
    );

    this.currentUnsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const txs: Transaction[] = snapshot.docs.map(d => ({
          id: d.id,
          ...(d.data() as Omit<Transaction, 'id'>),
        }));
        this.transactions.set(txs);
        this.loading.set(false);
      },
      (err) => {
        console.error('[TransactionsService] Listener error:', err);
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

  async addTransaction(data: Omit<Transaction, 'id' | 'userId' | 'createdAt'>): Promise<void> {
    const userId = this.auth.userId();
    if (!userId) throw new Error('Not logged in');

    await addDoc(collection(firebaseDb, 'transactions'), {
      ...data,
      userId,
      createdAt: Date.now(),
    });
  }

  async updateTransaction(id: string, updates: Partial<Omit<Transaction, 'id' | 'userId' | 'createdAt'>>): Promise<void> {
    const ref = doc(firebaseDb, 'transactions', id);
    await updateDoc(ref, updates);
  }

  async deleteTransaction(id: string): Promise<void> {
    const ref = doc(firebaseDb, 'transactions', id);
    await deleteDoc(ref);
  }

  setFilters(updates: Partial<TransactionFilters>): void {
    this.filters.update(f => ({ ...f, ...updates }));
  }

  clearFilters(): void {
    this.filters.set({
      startDate: null,
      endDate: null,
      categoryId: null,
      minAmount: null,
      maxAmount: null,
      type: null,
    });
  }
}