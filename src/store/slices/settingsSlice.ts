import { PaymentMethod, ShopSettings } from '../../types';
import { apiService } from '../../services/apiService';
import type { AppSlice } from '../types';

export const DEFAULT_SHOP_SETTINGS: ShopSettings = {
  shopName: 'Wangik',
  shopDescription:
    'Reseller parfum dengan pilihan aroma berkualitas untuk menemani setiap aktivitas kamu.\n\nTemukan wangi favoritmu bersama kami.',
  operationalHours: 'Setiap Hari, 09:00 - 21:00 WIB',
  qrisImage: '',
  logoUrl: '',
  address:
    'Ruko Chelsea No. 8, Cirebon Super Block (CSB Mall), Jl. Dr. Cipto Mangunkusumo, Pekiringan, Kec. Kesambi, Kota Cirebon, Jawa Barat 45131',
  phone: '+62 858-6426-5223',
  codMaxDistance: 15,
  storeLatitude: -6.725,
  storeLongitude: 108.544,
};

export interface SettingsSlice {
  shopSettings: ShopSettings;
  paymentMethods: PaymentMethod[];

  updateShopSettings: (settings: Partial<ShopSettings>) => Promise<void>;
  addPaymentMethod: (method: Omit<PaymentMethod, 'id'>) => Promise<void>;
  updatePaymentMethod: (id: string, method: Partial<PaymentMethod>) => Promise<void>;
  togglePaymentMethod: (id: string, isActive: boolean) => Promise<void>;
  deletePaymentMethod: (id: string) => Promise<void>;
}

export const createSettingsSlice: AppSlice<SettingsSlice> = (set) => ({
  shopSettings: DEFAULT_SHOP_SETTINGS,
  paymentMethods: [],

  updateShopSettings: async (settings) => {
    const updated = await apiService.settings.update(settings);
    set({ shopSettings: updated });
  },

  addPaymentMethod: async (method) => {
    await apiService.paymentMethods.create(method);
    const updated = await apiService.paymentMethods.getAll();
    set({ paymentMethods: updated });
  },

  updatePaymentMethod: async (id, method) => {
    await apiService.paymentMethods.update(id, method);
    const updated = await apiService.paymentMethods.getAll();
    set({ paymentMethods: updated });
  },

  togglePaymentMethod: async (id, isActive) => {
    await apiService.paymentMethods.toggleActive(id, isActive);
    const updated = await apiService.paymentMethods.getAll();
    set({ paymentMethods: updated });
  },

  deletePaymentMethod: async (id) => {
    await apiService.paymentMethods.delete(id);
    const updated = await apiService.paymentMethods.getAll();
    set({ paymentMethods: updated });
  },
});
