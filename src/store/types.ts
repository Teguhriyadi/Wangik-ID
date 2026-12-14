import type { StateCreator } from 'zustand';
import type { AuthSlice } from './slices/authSlice';
import type { CartSlice } from './slices/cartSlice';
import type { CatalogSlice } from './slices/catalogSlice';
import type { OrderSlice } from './slices/orderSlice';
import type { ReviewSlice } from './slices/reviewSlice';
import type { SettingsSlice } from './slices/settingsSlice';
import type { UISlice } from './slices/uiSlice';

export type AdminTabType =
  | 'overview'
  | 'products'
  | 'stock'
  | 'orders'
  | 'reports'
  | 'database'
  | 'categories'
  | 'sizes'
  | 'aromas'
  | 'slides'
  | 'faqs'
  | 'reviews'
  | 'payments'
  | 'settings';

export interface BootstrapSlice {
  fetchInitialData: () => Promise<void>;
}

export type AppState = AuthSlice &
  CartSlice &
  CatalogSlice &
  OrderSlice &
  ReviewSlice &
  SettingsSlice &
  UISlice &
  BootstrapSlice;

export type AppSlice<T> = StateCreator<AppState, [], [], T>;
