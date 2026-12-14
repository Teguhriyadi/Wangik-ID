import { Perfume } from '../../types';
import type { AdminTabType, AppSlice } from '../types';

export interface UISlice {
  isAdminView: boolean;
  adminTab: AdminTabType;
  authOpen: boolean;
  cartOpen: boolean;
  historyOpen: boolean;
  detailPerfume: Perfume | null;

  setIsAdminView: (isAdmin: boolean) => void;
  setAdminTab: (tab: AdminTabType) => void;
  setAuthOpen: (open: boolean) => void;
  setCartOpen: (open: boolean) => void;
  setHistoryOpen: (open: boolean) => void;
  setDetailPerfume: (perfume: Perfume | null) => void;
}

export const createUISlice: AppSlice<UISlice> = (set) => ({
  isAdminView: false,
  adminTab: 'overview',
  authOpen: false,
  cartOpen: false,
  historyOpen: false,
  detailPerfume: null,

  setIsAdminView: (isAdminView) => set({ isAdminView }),
  setAdminTab: (adminTab) => set({ adminTab }),
  setAuthOpen: (authOpen) => set({ authOpen }),
  setCartOpen: (cartOpen) => set({ cartOpen }),
  setHistoryOpen: (historyOpen) => set({ historyOpen }),
  setDetailPerfume: (detailPerfume) => set({ detailPerfume }),
});
