import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    ReactiveFormsModule, RouterLink,
    MatCardModule, MatFormFieldModule, MatInputModule, MatButtonModule, MatIconModule,
  ],
  template: `
    <div class="auth-page">
      <mat-card class="auth-card">
        <h1 class="title">Welcome back</h1>
        <p class="subtitle muted-text">Sign in to your expense tracker</p>

        @if (errorMessage()) {
          <div class="error-banner">{{ errorMessage() }}</div>
        }

        <form [formGroup]="form" (ngSubmit)="submit()">
          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Email</mat-label>
            <input matInput type="email" formControlName="email" autocomplete="email">
          </mat-form-field>

          <mat-form-field appearance="outline" class="full-width">
            <mat-label>Password</mat-label>
            <input matInput type="password" formControlName="password" autocomplete="current-password">
          </mat-form-field>

          <button mat-raised-button color="primary" type="submit"
                  class="full-width" [disabled]="form.invalid || loading()">
            {{ loading() ? 'Signing in…' : 'Sign in' }}
          </button>
        </form>

        <div class="divider"><span>or</span></div>

        <button mat-stroked-button class="full-width google-btn"
                (click)="signInWithGoogle()" [disabled]="loading()">
          <mat-icon>login</mat-icon>
          Continue with Google
        </button>

        <p class="footer-text muted-text">
          No account? <a routerLink="/register" class="gold-accent">Create one</a>
        </p>
      </mat-card>
    </div>
  `,
  styles: [`
    .auth-page {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px;
      background:
        radial-gradient(circle at 20% 20%, rgba(255, 215, 0, 0.06), transparent 40%),
        radial-gradient(circle at 80% 80%, rgba(255, 215, 0, 0.04), transparent 40%),
        var(--bg-base);
    }
    .auth-card { width: 100%; max-width: 420px; padding: 40px 32px; }
    .title { margin: 0 0 8px; font-size: 28px; color: var(--gold); }
    .subtitle { margin: 0 0 32px; }
    .full-width { width: 100%; }
    .error-banner {
      background: rgba(230, 57, 70, 0.15);
      border: 1px solid var(--danger);
      color: var(--danger);
      padding: 12px;
      border-radius: 8px;
      margin-bottom: 16px;
      font-size: 14px;
    }
    .divider {
      text-align: center;
      margin: 24px 0;
      position: relative;
      color: var(--text-muted);
    }
    .divider::before, .divider::after {
      content: '';
      position: absolute;
      top: 50%;
      width: 40%;
      height: 1px;
      background: var(--border);
    }
    .divider::before { left: 0; }
    .divider::after { right: 0; }
    .divider span { background: var(--bg-surface); padding: 0 12px; font-size: 12px; }
    .google-btn { margin-top: 8px; }
    .google-btn mat-icon { margin-right: 8px; }
    .footer-text { text-align: center; margin: 24px 0 0; font-size: 14px; }
    .footer-text a { text-decoration: none; }
    .footer-text a:hover { text-decoration: underline; }
  `],
})
export class LoginComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);

  loading = signal(false);
  errorMessage = signal<string | null>(null);

  form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  async submit(): Promise<void> {
    if (this.form.invalid) return;
    this.loading.set(true);
    this.errorMessage.set(null);
    try {
      const { email, password } = this.form.getRawValue();
      await this.auth.loginWithEmail(email, password);
      this.router.navigate(['/dashboard']);
    } catch (err: any) {
      this.errorMessage.set(this.friendlyError(err.code));
    } finally {
      this.loading.set(false);
    }
  }

  async signInWithGoogle(): Promise<void> {
    this.loading.set(true);
    this.errorMessage.set(null);
    try {
      await this.auth.loginWithGoogle();
      this.router.navigate(['/dashboard']);
    } catch (err: any) {
      this.errorMessage.set(this.friendlyError(err.code));
    } finally {
      this.loading.set(false);
    }
  }

  private friendlyError(code?: string): string {
    switch (code) {
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'Invalid email or password.';
      case 'auth/too-many-requests':
        return 'Too many attempts. Try again later.';
      case 'auth/popup-closed-by-user':
        return 'Sign-in cancelled.';
      default:
        return 'Sign-in failed. Please try again.';
    }
  }
}