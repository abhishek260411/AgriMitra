// src/types/index.ts
export type Category = 'fruits' | 'vegetables' | 'crops' | 'dairy' | 'seeds';

export interface Product {
  id: string;
  title: string;
  name?: string; // Alias for title
  price: number;
  unit: string;
  location: string;
  category: Category;
  imageUrl?: string;
  image?: string; // Alias for imageUrl
  stock: number;
  vendorName: string;
  vendorId?: string;
  farmer?: string; // Alias for vendorName
  status?: string;
  deleted?: boolean;
  isDeleted?: boolean;
  description?: string;
  originalPrice?: number;
  discount?: number;
  harvestDate?: string | Date;
  maxPerOrder?: number;
  rating?: number;
  isFavorite?: boolean;
  // For cart functionality
  addToCart?: () => Promise<void>;
}

export const CATEGORIES: Category[] = ['fruits', 'vegetables', 'crops', 'dairy', 'seeds'];

export const normalizeCategory = (category: string): string => {
  if (!category) return '';
  return category.charAt(0).toUpperCase() + category.slice(1).toLowerCase();
};

export const isValidCategory = (category: string): category is Category => {
  return CATEGORIES.includes(category.toLowerCase() as Category);
};
