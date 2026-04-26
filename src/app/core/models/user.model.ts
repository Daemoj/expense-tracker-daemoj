export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  monthlyBudget: number;
  createdAt: number;  // Unix timestamp ms
}