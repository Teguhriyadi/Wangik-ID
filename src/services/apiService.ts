import { Perfume, Order, StockTransaction, User, OrderStatus, ShopSettings, PerfumeSize, PromoSlide, Review, Faq, Aroma } from '../types';

export interface Category {
  id: string;
  name: string;
}

export interface PaymentMethod {
  id: string;
  name: string;
  type: 'bank' | 'ewallet';
  isActive: boolean;
  accountNumber?: string;
  accountName?: string;
}

const API_BASE = '/api';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const url = `${API_BASE}${path}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(errText || `API error ${response.status}: ${response.statusText}`);
  }

  return response.json() as Promise<T>;
}

export interface BootstrapData {
  perfumes: Perfume[];
  orders: Order[];
  transactions: StockTransaction[];
  categories: Category[];
  paymentMethods: PaymentMethod[];
  shopSettings: ShopSettings;
  sizes: PerfumeSize[];
  aromas: Aroma[];
  promoSlides: PromoSlide[];
  reviews: Review[];
  faqs: Faq[];
}

export const apiService = {
  // Single Request Initializer to reduce server process count & network latency
  async bootstrap(): Promise<BootstrapData> {
    return request<BootstrapData>('/bootstrap');
  },

  // Authentication & Login Services
  auth: {
    async login(email: string, password?: string, role: 'customer' | 'admin' = 'customer'): Promise<User> {
      return request<User>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password, role }),
      });
    },

    async register(name: string, email: string, password?: string, role: 'customer' | 'admin' = 'customer'): Promise<User> {
      return request<User>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password, role }),
      });
    },

    async forgotPassword(email: string): Promise<{ success: boolean; message: string; emailSent: boolean; demoOtp?: string }> {
      return request<{ success: boolean; message: string; emailSent: boolean; demoOtp?: string }>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
    },

    async verifyOtp(email: string, otp: string): Promise<{ success: boolean; message: string }> {
      return request<{ success: boolean; message: string }>('/auth/verify-otp', {
        method: 'POST',
        body: JSON.stringify({ email, otp }),
      });
    },

    async resetPassword(email: string, otp: string, password?: string): Promise<{ success: boolean; message: string }> {
      return request<{ success: boolean; message: string }>('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ email, otp, password }),
      });
    }
  },

  // Perfume Products Management
  perfumes: {
    async getAll(): Promise<Perfume[]> {
      return request<Perfume[]>('/perfumes');
    },

    async create(perfume: Omit<Perfume, 'id' | 'salesCount' | 'rating'>): Promise<Perfume> {
      return request<Perfume>('/perfumes', {
        method: 'POST',
        body: JSON.stringify(perfume),
      });
    },

    async update(id: string, perfume: Partial<Perfume>): Promise<Perfume> {
      return request<Perfume>(`/perfumes/${id}`, {
        method: 'PUT',
        body: JSON.stringify(perfume),
      });
    },

    async delete(id: string): Promise<{ success: boolean }> {
      return request<{ success: boolean }>(`/perfumes/${id}`, {
        method: 'DELETE',
      });
    }
  },

  // Customer Orders & History
  orders: {
    async getAll(): Promise<Order[]> {
      return request<Order[]>('/orders');
    },

    async create(order: Omit<Order, 'id' | 'createdAt'>): Promise<Order> {
      return request<Order>('/orders', {
        method: 'POST',
        body: JSON.stringify(order),
      });
    },

    async updateStatus(
      id: string, 
      status: OrderStatus, 
      courierName?: string, 
      trackingNumber?: string,
      paymentReceipt?: string
    ): Promise<Order> {
      return request<Order>(`/orders/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ status, courierName, trackingNumber, paymentReceipt }),
      });
    }
  },

  // Stock Inventory Mutations
  transactions: {
    async getAll(): Promise<StockTransaction[]> {
      return request<StockTransaction[]>('/transactions');
    },

    async create(tx: Omit<StockTransaction, 'id' | 'createdAt'>): Promise<StockTransaction> {
      return request<StockTransaction>('/transactions', {
        method: 'POST',
        body: JSON.stringify(tx),
      });
    }
  },

  // Dynamic Fragrance Categories (Grouping)
  categories: {
    async getAll(): Promise<Category[]> {
      return request<Category[]>('/categories');
    },

    async create(name: string): Promise<Category> {
      return request<Category>('/categories', {
        method: 'POST',
        body: JSON.stringify({ name }),
      });
    },

    async update(id: string, name: string): Promise<Category> {
      return request<Category>(`/categories/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ name }),
      });
    },

    async delete(id: string): Promise<{ success: boolean }> {
      return request<{ success: boolean }>(`/categories/${id}`, {
        method: 'DELETE',
      });
    }
  },

  // Flexible Payment Methods
  paymentMethods: {
    async getAll(): Promise<PaymentMethod[]> {
      return request<PaymentMethod[]>('/payment-methods');
    },

    async create(method: Omit<PaymentMethod, 'id'>): Promise<PaymentMethod> {
      return request<PaymentMethod>('/payment-methods', {
        method: 'POST',
        body: JSON.stringify(method),
      });
    },

    async update(id: string, method: Partial<PaymentMethod>): Promise<PaymentMethod> {
      return request<PaymentMethod>(`/payment-methods/${id}`, {
        method: 'PUT',
        body: JSON.stringify(method),
      });
    },

    async toggleActive(id: string, isActive: boolean): Promise<PaymentMethod> {
      return request<PaymentMethod>(`/payment-methods/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ isActive }),
      });
    },

    async delete(id: string): Promise<{ success: boolean }> {
      return request<{ success: boolean }>(`/payment-methods/${id}`, {
        method: 'DELETE',
      });
    }
  },

  settings: {
    async get(): Promise<ShopSettings> {
      return request<ShopSettings>('/settings');
    },

    async update(settings: Partial<ShopSettings>): Promise<ShopSettings> {
      return request<ShopSettings>('/settings', {
        method: 'PUT',
        body: JSON.stringify(settings)
      });
    }
  },

  sizes: {
    async getAll(): Promise<PerfumeSize[]> {
      return request<PerfumeSize[]>('/sizes');
    },

    async create(name: string): Promise<PerfumeSize> {
      return request<PerfumeSize>('/sizes', {
        method: 'POST',
        body: JSON.stringify({ name }),
      });
    },

    async update(id: string, name: string): Promise<PerfumeSize> {
      return request<PerfumeSize>(`/sizes/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ name }),
      });
    },

    async delete(id: string): Promise<{ success: boolean }> {
      return request<{ success: boolean }>(`/sizes/${id}`, {
        method: 'DELETE',
      });
    }
  },

  aromas: {
    async getAll(): Promise<Aroma[]> {
      return request<Aroma[]>('/aromas');
    },

    async create(name: string, description?: string): Promise<Aroma> {
      return request<Aroma>('/aromas', {
        method: 'POST',
        body: JSON.stringify({ name, description }),
      });
    },

    async update(id: string, name: string, description?: string): Promise<Aroma> {
      return request<Aroma>(`/aromas/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ name, description }),
      });
    },

    async delete(id: string): Promise<{ success: boolean }> {
      return request<{ success: boolean }>(`/aromas/${id}`, {
        method: 'DELETE',
      });
    }
  },

  promoSlides: {
    async getAll(): Promise<PromoSlide[]> {
      return request<PromoSlide[]>('/promo-slides');
    },

    async create(slide: Omit<PromoSlide, 'id'>): Promise<PromoSlide> {
      return request<PromoSlide>('/promo-slides', {
        method: 'POST',
        body: JSON.stringify(slide),
      });
    },

    async update(id: string, slide: Partial<PromoSlide>): Promise<PromoSlide> {
      return request<PromoSlide>(`/promo-slides/${id}`, {
        method: 'PUT',
        body: JSON.stringify(slide),
      });
    },

    async delete(id: string): Promise<{ success: boolean }> {
      return request<{ success: boolean }>(`/promo-slides/${id}`, {
        method: 'DELETE',
      });
    }
  },

  reviews: {
    async getAll(): Promise<Review[]> {
      return request<Review[]>('/reviews');
    },

    async getByPerfumeId(perfumeId: string): Promise<Review[]> {
      return request<Review[]>(`/reviews/${perfumeId}`);
    },

    async create(review: Omit<Review, 'id' | 'createdAt'>): Promise<Review> {
      return request<Review>('/reviews', {
        method: 'POST',
        body: JSON.stringify(review),
      });
    },

    async update(id: string, review: Partial<Review>): Promise<Review> {
      return request<Review>(`/reviews/${id}`, {
        method: 'PUT',
        body: JSON.stringify(review),
      });
    },

    async delete(id: string): Promise<{ success: boolean }> {
      return request<{ success: boolean }>(`/reviews/${id}`, {
        method: 'DELETE',
      });
    }
  },

  faqs: {
    async getAll(): Promise<Faq[]> {
      return request<Faq[]>('/faqs');
    },

    async create(faq: Omit<Faq, 'id'>): Promise<Faq> {
      return request<Faq>('/faqs', {
        method: 'POST',
        body: JSON.stringify(faq),
      });
    },

    async update(id: string, faq: Partial<Faq>): Promise<Faq> {
      return request<Faq>(`/faqs/${id}`, {
        method: 'PUT',
        body: JSON.stringify(faq),
      });
    },

    async delete(id: string): Promise<{ success: boolean }> {
      return request<{ success: boolean }>(`/faqs/${id}`, {
        method: 'DELETE',
      });
    }
  }
};
