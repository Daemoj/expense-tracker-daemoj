import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'dashboard',
    pathMatch: 'full',
  },
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/login.component').then(m => m.LoginComponent),
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/register.component').then(m => m.RegisterComponent),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./shared/components/app-shell.component').then(m => m.AppShellComponent),
    children: [
      { path: 'dashboard', loadComponent: () =>
          import('./features/dashboard/dashboard.component').then(m => m.DashboardComponent) },
      { path: 'transactions', loadComponent: () =>
          import('./features/transactions/transactions.component').then(m => m.TransactionsComponent) },
      { path: 'categories', loadComponent: () =>
          import('./features/categories/categories.component').then(m => m.CategoriesComponent) },
      { path: 'budgets', loadComponent: () =>
          import('./features/budgets/budgets.component').then(m => m.BudgetsComponent) },
      { path: 'profile', loadComponent: () =>
          import('./features/auth/profile.component').then(m => m.ProfileComponent) },
    ],
  },
  { path: '**', redirectTo: 'dashboard' },
];