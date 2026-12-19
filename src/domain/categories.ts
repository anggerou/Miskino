import type { Category } from './types';

/**
 * Default categories matching the Stitch design 1:1.
 * Expense page 1 has 9 slots (3×3), page 2 has 5 items + "+ new" button.
 * Income has 6 items.
 */
export const DEFAULT_CATEGORIES: Category[] = [
  // Expense — Page 1 (3×3)
  { id: 'cat_food', name: 'Food', icon: 'restaurant', type: 'expense', page: 1, sortOrder: 1, isCustom: false, archived: false },
  { id: 'cat_transport', name: 'Transport', icon: 'directions_car', type: 'expense', page: 1, sortOrder: 2, isCustom: false, archived: false },
  { id: 'cat_shopping', name: 'Shopping', icon: 'shopping_bag', type: 'expense', page: 1, sortOrder: 3, isCustom: false, archived: false },
  { id: 'cat_bills', name: 'Bills', icon: 'bolt', type: 'expense', page: 1, sortOrder: 4, isCustom: false, archived: false },
  { id: 'cat_health', name: 'Health', icon: 'favorite', type: 'expense', page: 1, sortOrder: 5, isCustom: false, archived: false },
  { id: 'cat_fun', name: 'Fun', icon: 'movie', type: 'expense', page: 1, sortOrder: 6, isCustom: false, archived: false },
  { id: 'cat_education', name: 'Education', icon: 'school', type: 'expense', page: 1, sortOrder: 7, isCustom: false, archived: false },
  { id: 'cat_family', name: 'Family', icon: 'family_restroom', type: 'expense', page: 1, sortOrder: 8, isCustom: false, archived: false },
  { id: 'cat_other', name: 'Other', icon: 'category', type: 'expense', page: 1, sortOrder: 9, isCustom: false, archived: false },

  // Expense — Page 2 (+ new slot rendered after these)
  { id: 'cat_coffee', name: 'Coffee', icon: 'local_cafe', type: 'expense', page: 2, sortOrder: 10, isCustom: false, archived: false },
  { id: 'cat_groceries', name: 'Groceries', icon: 'shopping_cart', type: 'expense', page: 2, sortOrder: 11, isCustom: false, archived: false },
  { id: 'cat_travel', name: 'Travel', icon: 'flight', type: 'expense', page: 2, sortOrder: 12, isCustom: false, archived: false },
  { id: 'cat_gifts', name: 'Gifts', icon: 'redeem', type: 'expense', page: 2, sortOrder: 13, isCustom: false, archived: false },
  { id: 'cat_pets', name: 'Pets', icon: 'pets', type: 'expense', page: 2, sortOrder: 14, isCustom: false, archived: false },

  // Income
  { id: 'cat_salary', name: 'Salary', icon: 'payments', type: 'income', page: 1, sortOrder: 1, isCustom: false, archived: false },
  { id: 'cat_bonus', name: 'Bonus', icon: 'stars', type: 'income', page: 1, sortOrder: 2, isCustom: false, archived: false },
  { id: 'cat_business', name: 'Business', icon: 'storefront', type: 'income', page: 1, sortOrder: 3, isCustom: false, archived: false },
  { id: 'cat_income_gift', name: 'Gift', icon: 'redeem', type: 'income', page: 1, sortOrder: 4, isCustom: false, archived: false },
  { id: 'cat_investment', name: 'Investment', icon: 'trending_up', type: 'income', page: 1, sortOrder: 5, isCustom: false, archived: false },
  { id: 'cat_income_other', name: 'Other', icon: 'category', type: 'income', page: 1, sortOrder: 6, isCustom: false, archived: false },
];

export const CUSTOM_CATEGORY_ICONS = [
  'local_cafe',
  'shopping_cart',
  'restaurant',
  'directions_car',
  'shopping_bag',
  'bolt',
  'favorite',
  'movie',
  'school',
  'flight',
  'redeem',
  'pets',
  'home',
  'savings',
  'category',
] as const;
