export interface Category {
  id: string;        // Firestore doc ID
  userId: string;
  name: string;
  icon: string;      // Material icon name, e.g. 'restaurant'
  color: string;     // Hex color, e.g. '#FFD700'
  isDefault: boolean;
}

// Seed data for first-time users
export const DEFAULT_CATEGORIES: Omit<Category, 'id' | 'userId'>[] = [
  { name: 'Food',          icon: 'restaurant',         color: '#E63946', isDefault: true },
  { name: 'Rent',          icon: 'home',               color: '#457B9D', isDefault: true },
  { name: 'Travel',        icon: 'flight',             color: '#06AED5', isDefault: true },
  { name: 'Utilities',     icon: 'bolt',               color: '#F4A261', isDefault: true },
  { name: 'Entertainment', icon: 'movie',              color: '#9D4EDD', isDefault: true },
  { name: 'Healthcare',    icon: 'local_hospital',     color: '#2A9D8F', isDefault: true },
  { name: 'Shopping',      icon: 'shopping_bag',       color: '#FFB703', isDefault: true },
  { name: 'Salary',        icon: 'payments',           color: '#52B788', isDefault: true },
  { name: 'Other',         icon: 'category',           color: '#8D99AE', isDefault: true },
];