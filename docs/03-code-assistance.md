# AI Usage: Code Assistance

**Tool used:** Claude (Anthropic)

The AI was used as a pair-programming partner throughout the build. Below are 5 representative prompts and how they shaped the codebase.

## Prompt 1 — Firebase service architecture

> Generate an Angular service that handles CRUD operations for "transactions" in Firestore using the Firebase JavaScript SDK directly (not AngularFire). It should expose a signal of all the user's transactions, automatically update on Firestore changes via onSnapshot, and clean up listeners when auth changes. Use the `effect()` pattern to react to login/logout.

**Outcome:** This produced the `TransactionsService` template, which became the pattern reused for `CategoriesService` and `BudgetsService`. The key insight was using `effect()` to react to `auth.userId()` signal changes — when the user logs out, the effect re-runs, tears down the listener, and clears the signal. This avoided the "ghost listener" bug from a previous iteration where listeners from a logged-out user kept firing.

## Prompt 2 — Date range filter

> Create a function to filter a list of transactions by date range (start and end timestamps in milliseconds), category ID, amount range, and transaction type. The function should accept null for any field to mean "no filter on this field." All filters should apply simultaneously.

**Outcome:** This became the body of the `filteredTransactions` computed signal in `TransactionsService`. The AI suggested using a single `.filter()` call with early returns for each disabled filter, which is more readable than chained `.filter()` calls and equivalent in performance.

## Prompt 3 — mat-select binding correctness

> I'm using Angular Material's mat-select to pick a category for a transaction. The form is in reactive forms. The list of categories comes from a Firestore realtime listener. Sometimes when the list refreshes, the previously-selected option appears blank in edit mode. What am I doing wrong?

**Outcome:** The AI identified that I was binding `[value]` to the entire Category object. When Firestore pushes a new snapshot, all the Category objects are new references, so reference equality breaks. The fix was to bind to `category.id` (a string primitive). This single change fixed the most persistent bug in my previous attempt at this project.

## Prompt 4 — Reactive budget vs actual

> I have a `transactions` signal and a `budgets` signal. For each budget, I need to compute how much has been spent in that category for the budget's month. The result needs to update automatically when either signal changes. How do I structure this?

**Outcome:** This produced the `budgetStatuses` computed in `BudgetsService`. The AI emphasized that `computed` automatically tracks dependencies — I don't need to manually wire up subscriptions. As long as both signals are read inside the `computed`, Angular re-runs the computation when either changes. This is what makes the dashboard update without page refreshes.

## Prompt 5 — Firestore atomic seeding

> When a new user registers, I need to create their user profile document AND seed 9 default categories at the same time. If either write fails, I want neither to commit so I don't end up with an orphan profile or orphan categories. How do I do this with the Firebase JS SDK?

**Outcome:** The AI introduced `writeBatch` from `firebase/firestore`, which lets me queue multiple writes and commit them atomically. The pattern is now in `AuthService.loadOrCreateProfile`. This avoids race conditions where a user's first session could have a profile but no categories.
