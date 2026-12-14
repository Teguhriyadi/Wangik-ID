import { create } from 'zustand';
import { useShallow } from 'zustand/react/shallow';
import { apiService } from '../services/apiService';
import type { AppState } from './types';
import { createAuthSlice } from './slices/authSlice';
import { createCartSlice } from './slices/cartSlice';
import { createCatalogSlice } from './slices/catalogSlice';
import { createOrderSlice } from './slices/orderSlice';
import { createReviewSlice } from './slices/reviewSlice';
import { createSettingsSlice } from './slices/settingsSlice';
import { createUISlice } from './slices/uiSlice';

export type { AdminTabType, AppState } from './types';

export const useAppStore = create<AppState>()((...a) => {
  const [set, get] = a;

  return {
    ...createAuthSlice(...a),
    ...createCartSlice(...a),
    ...createCatalogSlice(...a),
    ...createOrderSlice(...a),
    ...createReviewSlice(...a),
    ...createSettingsSlice(...a),
    ...createUISlice(...a),

    fetchInitialData: async () => {
      try {
        const data = await apiService.bootstrap();
        set({
          perfumes: data.perfumes || [],
          orders: data.orders || [],
          transactions: data.transactions || [],
          categories: data.categories || [],
          paymentMethods: data.paymentMethods || [],
          shopSettings: data.shopSettings || get().shopSettings,
          sizes: data.sizes || [],
          aromas: data.aromas || [],
          promoSlides: data.promoSlides || [],
          reviews: data.reviews || [],
          faqs: data.faqs || [],
        });
      } catch (err) {
        console.error('Error fetching initial data in store, trying fallback:', err);
        try {
          const [perfumesData, ordersData, txData] = await Promise.all([
            apiService.perfumes.getAll(),
            apiService.orders.getAll(),
            apiService.transactions.getAll(),
          ]);
          set({
            perfumes: perfumesData || [],
            orders: ordersData || [],
            transactions: txData || [],
          });
        } catch (fallbackErr) {
          console.error('Fallback failed:', fallbackErr);
        }
      }
    },
  };
});

// Modular Domain Selector Hooks (shallow-compared to prevent unnecessary re-renders)
export const useAuthStore = () =>
  useAppStore(
    useShallow((s) => ({
      user: s.user,
      setUser: s.setUser,
      login: s.login,
      register: s.register,
      logout: s.logout,
    }))
  );

export const useCartStore = () =>
  useAppStore(
    useShallow((s) => ({
      cart: s.cart,
      cartNotification: s.cartNotification,
      setCart: s.setCart,
      clearCart: s.clearCart,
      setCartNotification: s.setCartNotification,
      addToCart: s.addToCart,
      removeFromCart: s.removeFromCart,
      updateCartQty: s.updateCartQty,
      updateCartQuantity: s.updateCartQuantity,
    }))
  );

export const useCatalogStore = () =>
  useAppStore(
    useShallow((s) => ({
      perfumes: s.perfumes,
      categories: s.categories,
      sizes: s.sizes,
      aromas: s.aromas,
      promoSlides: s.promoSlides,
      faqs: s.faqs,
      searchQuery: s.searchQuery,
      selectedCategory: s.selectedCategory,
      selectedAroma: s.selectedAroma,
      selectedGender: s.selectedGender,
      sortBy: s.sortBy,
      setSearchQuery: s.setSearchQuery,
      setSelectedCategory: s.setSelectedCategory,
      setSelectedAroma: s.setSelectedAroma,
      setSelectedGender: s.setSelectedGender,
      setSortBy: s.setSortBy,
      addPerfume: s.addPerfume,
      updatePerfume: s.updatePerfume,
      deletePerfume: s.deletePerfume,
      addCategory: s.addCategory,
      updateCategory: s.updateCategory,
      deleteCategory: s.deleteCategory,
      addSize: s.addSize,
      updateSize: s.updateSize,
      deleteSize: s.deleteSize,
      addAroma: s.addAroma,
      updateAroma: s.updateAroma,
      deleteAroma: s.deleteAroma,
      addPromoSlide: s.addPromoSlide,
      updatePromoSlide: s.updatePromoSlide,
      deletePromoSlide: s.deletePromoSlide,
      addFaq: s.addFaq,
      updateFaq: s.updateFaq,
      deleteFaq: s.deleteFaq,
    }))
  );

export const useOrderStore = () =>
  useAppStore(
    useShallow((s) => ({
      orders: s.orders,
      transactions: s.transactions,
      activeCheckoutOrder: s.activeCheckoutOrder,
      justPaidOrder: s.justPaidOrder,
      setActiveCheckoutOrder: s.setActiveCheckoutOrder,
      setJustPaidOrder: s.setJustPaidOrder,
      addOrder: s.addOrder,
      submitCheckout: s.submitCheckout,
      confirmOrderPayment: s.confirmOrderPayment,
      updateOrderStatus: s.updateOrderStatus,
      addTransaction: s.addTransaction,
      receiveOrderUpdate: s.receiveOrderUpdate,
    }))
  );

export const useReviewStore = () =>
  useAppStore(
    useShallow((s) => ({
      reviews: s.reviews,
      currentReviewIndex: s.currentReviewIndex,
      setCurrentReviewIndex: s.setCurrentReviewIndex,
      nextReview: s.nextReview,
      prevReview: s.prevReview,
      submitReview: s.submitReview,
      addReview: s.addReview,
      updateReview: s.updateReview,
      deleteReview: s.deleteReview,
    }))
  );

export const useSettingsStore = () =>
  useAppStore(
    useShallow((s) => ({
      shopSettings: s.shopSettings,
      paymentMethods: s.paymentMethods,
      updateShopSettings: s.updateShopSettings,
      addPaymentMethod: s.addPaymentMethod,
      updatePaymentMethod: s.updatePaymentMethod,
      togglePaymentMethod: s.togglePaymentMethod,
      deletePaymentMethod: s.deletePaymentMethod,
    }))
  );

export const useUIStore = () =>
  useAppStore(
    useShallow((s) => ({
      isAdminView: s.isAdminView,
      adminTab: s.adminTab,
      authOpen: s.authOpen,
      cartOpen: s.cartOpen,
      historyOpen: s.historyOpen,
      detailPerfume: s.detailPerfume,
      setIsAdminView: s.setIsAdminView,
      setAdminTab: s.setAdminTab,
      setAuthOpen: s.setAuthOpen,
      setCartOpen: s.setCartOpen,
      setHistoryOpen: s.setHistoryOpen,
      setDetailPerfume: s.setDetailPerfume,
    }))
  );
