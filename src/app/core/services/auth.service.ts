import { Injectable, signal, computed, inject } from '@angular/core';
import { Router } from '@angular/router';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User as FirebaseUser,
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc, writeBatch, collection } from 'firebase/firestore';
import { firebaseAuth, firebaseDb, googleProvider } from '../firebase';
import { UserProfile } from '../models/user.model';
import { DEFAULT_CATEGORIES } from '../models/category.model';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private router = inject(Router);

  readonly firebaseUser = signal<FirebaseUser | null | undefined>(undefined);
  readonly userProfile = signal<UserProfile | null>(null);

  readonly isLoggedIn = computed(() => !!this.firebaseUser());
  readonly isAuthResolved = computed(() => this.firebaseUser() !== undefined);
  readonly userId = computed(() => this.firebaseUser()?.uid ?? null);

  constructor() {
    onAuthStateChanged(firebaseAuth, async (user) => {
      this.firebaseUser.set(user);
      if (user) {
        await this.loadOrCreateProfile(user);
      } else {
        this.userProfile.set(null);
      }
    });
  }

  private async loadOrCreateProfile(user: FirebaseUser): Promise<void> {
    const profileRef = doc(firebaseDb, 'users', user.uid);
    try {
      const snap = await getDoc(profileRef);

      if (snap.exists()) {
        this.userProfile.set(snap.data() as UserProfile);
      } else {
        // First-time user: create profile + seed default categories atomically
        const newProfile: UserProfile = {
          uid: user.uid,
          email: user.email ?? '',
          displayName: user.displayName ?? user.email?.split('@')[0] ?? 'User',
          monthlyBudget: 0,
          createdAt: Date.now(),
        };

        const batch = writeBatch(firebaseDb);
        batch.set(profileRef, newProfile);

        // Seed each default category as part of the same atomic write.
        // If profile creation fails, no orphan categories. If categories fail,
        // no orphan profile. All-or-nothing.
        const categoriesCol = collection(firebaseDb, 'categories');
        for (const cat of DEFAULT_CATEGORIES) {
          const catRef = doc(categoriesCol);
          batch.set(catRef, { ...cat, userId: user.uid });
        }

        await batch.commit();
        this.userProfile.set(newProfile);
      }
    } catch (err) {
      // Surface seeding failures loudly. Previously these were swallowed.
      console.error('[AuthService] Failed to load/create profile:', err);
      throw err;
    }
  }

  async registerWithEmail(email: string, password: string, displayName: string): Promise<void> {
    const cred = await createUserWithEmailAndPassword(firebaseAuth, email, password);
    await updateProfile(cred.user, { displayName });
  }

  async loginWithEmail(email: string, password: string): Promise<void> {
    await signInWithEmailAndPassword(firebaseAuth, email, password);
  }

  async loginWithGoogle(): Promise<void> {
    await signInWithPopup(firebaseAuth, googleProvider);
  }

  async logout(): Promise<void> {
    await signOut(firebaseAuth);
    this.router.navigate(['/login']);
  }

  async updateUserProfile(updates: Partial<Pick<UserProfile, 'displayName' | 'monthlyBudget'>>): Promise<void> {
    const uid = this.userId();
    if (!uid) throw new Error('Not logged in');
    const profileRef = doc(firebaseDb, 'users', uid);
    await updateDoc(profileRef, updates);
    this.userProfile.update(p => p ? { ...p, ...updates } : p);
  }
}