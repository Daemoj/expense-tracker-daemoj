# Expense Tracker

A full-featured personal finance web application built with Angular 21 and Firebase. Track income and expenses, organize transactions with custom categories, set monthly budgets, and visualize your spending patterns through interactive charts.

## Features

- **User Authentication** — Email/password and Google OAuth sign-in via Firebase Authentication
- **Transaction Management** — Full CRUD for income and expenses with category, date, amount, and notes
- **Custom Categories** — 9 pre-seeded categories plus user-defined categories with custom icons and colors
- **Budget Planning** — Set monthly spending limits per category with automatic alerts at 80% and 100%
- **Search & Filters** — Filter transactions by date range, category, amount range, and type
- **Dashboard Analytics** — Monthly summaries, category-wise spending pie chart, 6-month income vs expense bar chart, and budget vs actual progress
- **Real-time Sync** — All changes propagate instantly via Firestore realtime listeners
- **Responsive Dark UI** — Custom dark theme with gold accents, built on Angular Material

## Tech Stack

- **Frontend:** Angular 21 (standalone components, signals, zoneless change detection)
- **UI Components:** Angular Material 21 (Material 3)
- **Charts:** ngx-echarts + Apache ECharts
- **Backend:** Firebase Firestore (NoSQL)
- **Authentication:** Firebase Authentication (Email/Password + Google OAuth)
- **State Management:** Angular signals + computed values
- **Forms:** Angular Reactive Forms

## Architecture

The app uses a layered architecture:

- `core/firebase.ts` — Single Firebase initialization, exports `Auth` and `Firestore` instances
- `core/services/` — Service-per-collection pattern (`AuthService`, `CategoriesService`, `TransactionsService`, `BudgetsService`, `DashboardService`); each service owns a signal-based state and a single Firestore listener
- `core/models/` — TypeScript interfaces matching Firestore schemas
- `core/guards/` — Route guards for authenticated/guest routes
- `features/` — Feature modules (auth, dashboard, transactions, categories, budgets)
- `shared/components/` — Reusable shell components

State flows: Firestore `onSnapshot` → service signal → component reads signal → template renders. Mutations call service methods, which write to Firestore; the listener echoes back the change to the signal. This single-source-of-truth pattern eliminates the cache-invalidation bugs common in CRUD apps.

## Setup

### Prerequisites

- Node.js 20+ and npm 10+
- Angular CLI 21: `npm install -g @angular/cli@21`
- A Firebase project (see below)

### Firebase Configuration

1. Create a new Firebase project at https://console.firebase.google.com
2. Add a Web app and copy the config object
3. Enable **Authentication** → **Sign-in method** → enable both **Email/Password** and **Google**
4. Enable **Firestore Database** in production mode (rules below)
5. Copy `src/environments/environment.example.ts` to `src/environments/environment.ts`
6. Paste your Firebase config values into `environment.ts`

### Firestore Security Rules

Paste the contents of `firestore.rules` (in this repo) into Firebase Console → Firestore → Rules → Publish.

### Run locally

```bash
npm install
ng serve
```

App opens at http://localhost:4200.

## Database Schema

### `users/{uid}`
```typescript
{
  uid: string;
  email: string;
  displayName: string;
  monthlyBudget: number;
  createdAt: number;  // Unix timestamp ms
}
```

### `categories/{autoId}`
```typescript
{
  userId: string;
  name: string;
  icon: string;        // Material icon name
  color: string;       // Hex color
  isDefault: boolean;
}
```

### `transactions/{autoId}`
```typescript
{
  userId: string;
  amount: number;
  categoryId: string;  // FK to categories
  date: number;        // Unix timestamp ms
  notes: string;
  type: 'income' | 'expense';
  createdAt: number;
}
```

### `budgets/{autoId}`
```typescript
{
  userId: string;
  categoryId: string;
  monthlyLimit: number;
  yearMonth: string;   // 'YYYY-MM' format
}
```

## Author

Ethan

Built with AI assistance as part of the course's required AI-pair-programming methodology.