export interface Budget {
  id: string;
  userId: string;
  categoryId: string;
  monthlyLimit: number;
  // Format: 'YYYY-MM', e.g. '2026-04'. Lets us scope budgets per month.
  yearMonth: string;
}