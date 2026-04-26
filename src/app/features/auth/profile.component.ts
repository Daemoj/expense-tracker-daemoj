import { Component, inject, signal, effect } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatCardModule, MatFormFieldModule, MatInputModule,
    MatButtonModule, MatIconModule,
  ],
  template: `
    <div class="page-header">
      <div>
        <h1 class="page-title">Profile</h1>
        <p class="muted-text">Manage your account and budget goals.</p>
      </div>
    </div>

    <div class="profile-grid">
      <mat-card class="profile-card">
        <h3 class="card-title">Account</h3>

        <div class="info-row">
          <span class="info-label">Email</span>
          <span>{{ auth.userProfile()?.email }}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Member since</span>
          <span>{{ memberSince() }}</span>
        </div>

        <form [formGroup]="form" (ngSubmit)="save()" class="profile-form">
          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Display name</mat-label>
            <input matInput formControlName="displayName">
          </mat-form-field>

          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Monthly budget goal</mat-label>
            <span matTextPrefix>$&nbsp;</span>
            <input matInput type="number" formControlName="monthlyBudget" min="0" step="10">
            <mat-hint>The total you want to spend per month, across all categories.</mat-hint>
          </mat-form-field>

          <button mat-raised-button color="primary" type="submit"
                  [disabled]="form.invalid || saving() || form.pristine">
            {{ saving() ? 'Saving…' : 'Save changes' }}
          </button>
        </form>
      </mat-card>

      <mat-card class="profile-card">
        <h3 class="card-title">Sign out</h3>
        <p class="muted-text">Sign out of your account on this device.</p>
        <button mat-stroked-button color="warn" (click)="auth.logout()">
          <mat-icon>logout</mat-icon>
          Sign out
        </button>
      </mat-card>
    </div>
  `,
  styles: [`
    .page-header { margin-bottom: 24px; }
    .page-title { color: var(--gold); margin: 0 0 4px; font-size: 28px; }

    .profile-grid {
      display: grid;
      grid-template-columns: 2fr 1fr;
      gap: 16px;
    }
    @media (max-width: 900px) {
      .profile-grid { grid-template-columns: 1fr; }
    }

    .profile-card { padding: 24px; }
    .card-title {
      margin: 0 0 16px;
      font-size: 16px;
      font-weight: 500;
      color: var(--text-primary);
    }

    .info-row {
      display: flex;
      justify-content: space-between;
      padding: 10px 0;
      border-bottom: 1px solid var(--border);
      font-size: 14px;
    }
    .info-row:last-of-type { border-bottom: none; margin-bottom: 16px; }
    .info-label { color: var(--text-muted); }

    .profile-form {
      display: flex;
      flex-direction: column;
      gap: 4px;
      margin-top: 16px;
    }
    .full-width { width: 100%; }
  `],
})
export class ProfileComponent {
  private fb = inject(FormBuilder);
  auth = inject(AuthService);
  private snackBar = inject(MatSnackBar);

  saving = signal(false);

  form = this.fb.nonNullable.group({
    displayName: ['', [Validators.required, Validators.minLength(2)]],
    monthlyBudget: [0, [Validators.required, Validators.min(0)]],
  });

  constructor() {
    // Sync form values when profile loads/changes
    effect(() => {
      const profile = this.auth.userProfile();
      if (profile) {
        this.form.patchValue({
          displayName: profile.displayName,
          monthlyBudget: profile.monthlyBudget,
        }, { emitEvent: false });
        this.form.markAsPristine();
      }
    });
  }

  memberSince(): string {
    const ts = this.auth.userProfile()?.createdAt;
    if (!ts) return '';
    return new Date(ts).toLocaleDateString('default', {
      year: 'numeric', month: 'long', day: 'numeric'
    });
  }

  async save(): Promise<void> {
    if (this.form.invalid) return;
    this.saving.set(true);
    try {
      const v = this.form.getRawValue();
      await this.auth.updateUserProfile({
        displayName: v.displayName,
        monthlyBudget: Number(v.monthlyBudget),
      });
      this.form.markAsPristine();
      this.snackBar.open('Profile updated', 'Close', { duration: 2500 });
    } catch (err: any) {
      this.snackBar.open(`Failed: ${err.message}`, 'Close', { duration: 4000 });
    } finally {
      this.saving.set(false);
    }
  }
}