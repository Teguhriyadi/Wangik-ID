import { CartItem, Perfume } from '../../types';
import type { AppSlice } from '../types';

let cartToastTimer: ReturnType<typeof setTimeout> | null = null;

export interface CartNotification {
  perfume: Perfume;
  size: string;
}

export interface CartSlice {
  cart: CartItem[];
  cartNotification: CartNotification | null;
  setCart: (cart: CartItem[]) => void;
  clearCart: () => void;
  setCartNotification: (notif: CartNotification | null) => void;
  addToCart: (perfume: Perfume, size: string, customPrice?: number) => void;
  removeFromCart: (perfumeId: string, size: string) => void;
  updateCartQty: (perfumeId: string, size: string, quantity: number) => void;
  updateCartQuantity: (
    perfumeId: string,
    size: string,
    action: 'increase' | 'decrease'
  ) => { ok: boolean; message?: string };
}

export const createCartSlice: AppSlice<CartSlice> = (set, get) => ({
  cart: [],
  cartNotification: null,

  setCart: (cart) => set({ cart }),
  clearCart: () => set({ cart: [] }),
  setCartNotification: (cartNotification) => set({ cartNotification }),

  addToCart: (perfume, size, customPrice) => {
    const { cart } = get();
    const existingIndex = cart.findIndex(
      (item) => item.perfume.id === perfume.id && item.selectedSize === size
    );

    let newCart: CartItem[];
    if (existingIndex > -1) {
      newCart = cart.map((item, idx) =>
        idx === existingIndex ? { ...item, quantity: item.quantity + 1 } : item
      );
    } else {
      const cartPerfume: Perfume = {
        ...perfume,
        size,
        ...(customPrice !== undefined ? { price: customPrice } : {}),
      };
      newCart = [...cart, { perfume: cartPerfume, quantity: 1, selectedSize: size }];
    }

    set({
      cart: newCart,
      cartNotification: { perfume, size },
    });

    if (cartToastTimer) clearTimeout(cartToastTimer);
    cartToastTimer = setTimeout(() => {
      set({ cartNotification: null });
      cartToastTimer = null;
    }, 3000);
  },

  removeFromCart: (perfumeId, size) => {
    const { cart } = get();
    set({
      cart: cart.filter(
        (item) => !(item.perfume.id === perfumeId && item.selectedSize === size)
      ),
    });
  },

  updateCartQty: (perfumeId, size, quantity) => {
    if (quantity <= 0) {
      get().removeFromCart(perfumeId, size);
      return;
    }
    const { cart } = get();
    set({
      cart: cart.map((item) =>
        item.perfume.id === perfumeId && item.selectedSize === size
          ? { ...item, quantity }
          : item
      ),
    });
  },

  updateCartQuantity: (perfumeId, size, action) => {
    const { cart, perfumes } = get();
    const existingIndex = cart.findIndex(
      (item) => item.perfume.id === perfumeId && item.selectedSize === size
    );
    if (existingIndex === -1) return { ok: false };

    const target = cart[existingIndex];
    if (action === 'increase') {
      const originPerfume = perfumes.find((p) => p.id === perfumeId);
      if (originPerfume && target.quantity >= originPerfume.stock) {
        return {
          ok: false,
          message: `Maaf, stok ${originPerfume.brand} - ${originPerfume.name} terbatas.`,
        };
      }
      set({
        cart: cart.map((item, idx) =>
          idx === existingIndex ? { ...item, quantity: item.quantity + 1 } : item
        ),
      });
      return { ok: true };
    }

    if (target.quantity > 1) {
      set({
        cart: cart.map((item, idx) =>
          idx === existingIndex ? { ...item, quantity: item.quantity - 1 } : item
        ),
      });
    } else {
      set({
        cart: cart.filter((_, idx) => idx !== existingIndex),
      });
    }
    return { ok: true };
  },
});
