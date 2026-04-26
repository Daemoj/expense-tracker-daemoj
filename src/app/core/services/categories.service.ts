import { Injectable, signal, computed, inject, effect, DestroyRef } from '@angular/core';
import {
  collection, query, where, onSnapshot,
  addDoc, updateDoc, deleteDoc, doc,
  Unsubscribe,
} from 'firebase/firestore';
import { firebaseDb } from '../firebase';
import { Category } from '../models/category.model';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class CategoriesService {
  private auth = inject(AuthService);
  private destroyRef = inject(DestroyRef);

  // The single source of truth for categories. Components read this signal.
  readonly categories = signal<Category[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  // Convenient lookup: id -> category. Components use this to resolve
  // categoryId references in transactions/budgets back to display data.
  readonly categoriesById = computed(() => {
    const map = new Map<string, Category>();
    for (const c of this.categories()) map.set(c.id, c);
    return map;
  });

  private currentUnsubscribe: Unsubscribe | null = null;

  constructor() {
    // React to auth state changes. When user logs in, start listening.
    // When they log out, stop listening and clear data.
    effect(() => {
      const userId = this.auth.userId();

      // Always tear down the previous listener before starting a new one.
      this.cleanup();

      if (!userId) {
        this.categories.set([]);
        this.loading.set(false);
        return;
      }

      this.startListening(userId);
    });

    // Belt-and-suspenders: also clean up on service destroy.
    this.destroyRef.onDestroy(() => this.cleanup());
  }

  private startListening(userId: string): void {
    this.loading.set(true);
    this.error.set(null);

    const q = query(
      collection(firebaseDb, 'categories'),
      where('userId', '==', userId),
    );

    this.currentUnsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const cats: Category[] = snapshot.docs.map(d => ({
          id: d.id,
          ...(d.data() as Omit<Category, 'id'>),
        }));
        // Sort alphabetically for consistent display
        cats.sort((a, b) => a.name.localeCompare(b.name));
        this.categories.set(cats);
        this.loading.set(false);
      },
      (err) => {
        console.error('[CategoriesService] Listener error:', err);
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

  async addCategory(data: Omit<Category, 'id' | 'userId' | 'isDefault'>): Promise<void> {
    const userId = this.auth.userId();
    if (!userId) throw new Error('Not logged in');

    await addDoc(collection(firebaseDb, 'categories'), {
      ...data,
      userId,
      isDefault: false,
    });
    // Don't update local signal here — onSnapshot will fire with the new data.
    // Trying to update both causes flicker and inconsistency.
  }

  async updateCategory(id: string, updates: Partial<Pick<Category, 'name' | 'icon' | 'color'>>): Promise<void> {
    const ref = doc(firebaseDb, 'categories', id);
    await updateDoc(ref, updates);
  }

  async deleteCategory(id: string): Promise<void> {
    const ref = doc(firebaseDb, 'categories', id);
    await deleteDoc(ref);
  }
}