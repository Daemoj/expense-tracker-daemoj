export type TransactionType = 'income' | 'expense';

export interface Transaction {
  id: string;          // Firestore doc ID
  userId: string;
  amount: number;
  categoryId: string;  // FK to Category.id — store IDs not objects
  date: number;        // Unix timestamp ms
  notes: string;
  type: TransactionType;
  createdAt: number;
}