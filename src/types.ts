export interface Perfume {
  id: string;
  name: string;
  brand: string;
  description: string;
  price: number;
  image: string;
  size: string; // was '50ml' | '100ml', now holds active sizes comma-separated
  sizes?: string[]; // array of chosen sizes e.g. ['50ml', '100ml']
  category: string;
  gender: 'Unisex' | 'Men' | 'Women';
  notes: {
    top: string;
    middle: string;
    base: string;
  };
  aromaNotes?: string[]; // Dynamic list of aromas selected from Master Aroma
  stock: number;
  rating: number;
  salesCount: number;
}

export interface CartItem {
  perfume: Perfume;
  quantity: number;
  selectedSize: string;
}

export type OrderStatus = 'Pending' | 'Sudah Pembayaran' | 'Diproses' | 'Dikirim' | 'Selesai' | 'Dibatalkan';

export interface Order {
  id: string;
  customerName: string;
  customerEmail: string;
  items: {
    perfumeId: string;
    name: string;
    brand: string;
    image: string;
    price: number;
    quantity: number;
    selectedSize: string;
  }[];
  totalAmount: number;
  paymentMethod: string;
  paymentDetails: {
    bankName?: string;
    accountNumber?: string;
    eWalletType?: string;
    phoneNumber?: string;
    codStatus?: string;
    codLatitude?: number;
    codLongitude?: number;
    codAddress?: string;
    codDistance?: number;
  };
  paymentReceipt?: string; // Base64 or mock file path
  status: OrderStatus;
  createdAt: string;
  trackingNumber?: string; // e.g. JNE-129384
  courierName?: string; // e.g. JNE Express
  uniqueCode?: number; // Unique payment verification code
}

export type StockTransactionType = 'Masuk' | 'Keluar';

export interface StockTransaction {
  id: string;
  perfumeId: string;
  perfumeName: string;
  quantity: number;
  type: StockTransactionType;
  notes: string; // e.g., "Supplier Restock", "Pelanggan Checkout", "Retur"
  createdAt: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'customer';
}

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
  logoUrl?: string;
}

export interface ShopSettings {
  shopName: string;
  shopDescription: string;
  operationalHours: string;
  qrisImage?: string;
  qrisPayload?: string;
  qrisMerchantName?: string;
  qrisNmid?: string;
  logoUrl?: string;
  address?: string;
  phone?: string;
  codMaxDistance?: number;
  storeLatitude?: number;
  storeLongitude?: number;
}

export interface PerfumeSize {
  id: string;
  name: string;
}

export interface PromoSlide {
  id: string;
  image: string;
  tag: string;
  iconType: string;
  title: string;
  subtitle: string;
  expiryDate?: string; // Expiry date format YYYY-MM-DD
}

export interface Faq {
  id: string;
  question: string;
  answer: string;
  orderIndex: number;
}

export interface Review {
  id: string;
  orderId?: string;
  perfumeId?: string;
  customerName: string;
  customerEmail?: string;
  rating: number;
  comment: string;
  location?: string;
  createdAt: string;
}

export interface Aroma {
  id: string;
  name: string;
  description?: string;
}

