import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  Package,
  ArrowUpDown,
  FileText,
  FileSpreadsheet,
  Tag,
  Sliders,
  Image as ImageIcon,
  DollarSign,
  Database,
  HelpCircle,
  Wind,
  MessageSquareQuote
} from 'lucide-react';
import { useAppStore, useOrderStore, type AdminTabType } from '../store';

// Modular Tab Components
import OverviewTab from './admin/OverviewTab';
import ProductsTab from './admin/ProductsTab';
import OrdersTab from './admin/OrdersTab';
import StockTab from './admin/StockTab';
import ReportsTab from './admin/ReportsTab';
import CategoriesTab from './admin/CategoriesTab';
import SizesTab from './admin/SizesTab';
import AromasTab from './admin/AromasTab';
import SlidesTab from './admin/SlidesTab';
import FaqsTab from './admin/FaqsTab';
import ReviewsTab from './admin/ReviewsTab';
import PaymentsTab from './admin/PaymentsTab';
import SettingsTab from './admin/SettingsTab';
import DatabaseTab from './admin/DatabaseTab';

export type TabType = AdminTabType;

interface AdminDashboardProps {
  currentTab?: TabType;
  onTabChange?: (tab: TabType) => void;
}

export default function AdminDashboard({
  currentTab,
  onTabChange
}: AdminDashboardProps) {
  const [internalTab, setInternalTab] = useState<TabType>(currentTab || 'overview');
  const activeTab = currentTab || internalTab;

  const handleTabChange = (tab: TabType) => {
    setInternalTab(tab);
    if (onTabChange) {
      onTabChange(tab);
    }
  };

  const fetchInitialData = useAppStore((s) => s.fetchInitialData);
  const { orders } = useOrderStore();

  // Populate Zustand store state on mount to ensure full-stack actions are synced
  useEffect(() => {
    fetchInitialData();
  }, [fetchInitialData]);

  return (
    <div className="w-full px-6 lg:px-12 py-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        
        {/* Left Side Navigation Menu */}
        <div className="lg:col-span-3 bg-white border border-neutral-200/80 p-6 space-y-6 shadow-xs">
          <div className="border-b border-neutral-100 pb-4">
            <span className="inline-block text-[9.5px] uppercase tracking-widest text-luxury-gold font-bold bg-neutral-50 border border-neutral-200 px-2 py-0.5 mb-2 font-sans">
              ADMIN CONTROL
            </span>
            <span className="block font-serif text-xl font-bold text-luxury-charcoal mt-1">Wangik Workspace</span>
            <p className="text-[10px] text-neutral-400 mt-1 leading-normal font-sans">Sistem Manajemen Persediaan & Verifikasi Invoice</p>
          </div>

          <nav className="flex flex-col space-y-1.5">
            <button
              id="tab-overview"
              onClick={() => handleTabChange('overview')}
              className={`flex items-center space-x-3 w-full text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                activeTab === 'overview'
                  ? 'bg-luxury-charcoal text-white shadow-xs border-l-2 border-luxury-gold'
                  : 'text-neutral-600 hover:bg-luxury-stone hover:text-luxury-charcoal border-l-2 border-transparent'
              }`}
            >
              <TrendingUp className="w-4 h-4 text-luxury-gold" />
              <span className="font-sans">Dashboard</span>
            </button>

            <button
              id="tab-categories"
              onClick={() => handleTabChange('categories')}
              className={`flex items-center space-x-3 w-full text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                activeTab === 'categories'
                  ? 'bg-luxury-charcoal text-white shadow-xs border-l-2 border-luxury-gold'
                  : 'text-neutral-600 hover:bg-luxury-stone hover:text-luxury-charcoal border-l-2 border-transparent'
              }`}
            >
              <Tag className="w-4 h-4 text-luxury-gold" />
              <span className="font-sans">Master Kategori</span>
            </button>

            <button
              id="tab-sizes"
              onClick={() => handleTabChange('sizes')}
              className={`flex items-center space-x-3 w-full text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                activeTab === 'sizes'
                  ? 'bg-luxury-charcoal text-white shadow-xs border-l-2 border-luxury-gold'
                  : 'text-neutral-600 hover:bg-luxury-stone hover:text-luxury-charcoal border-l-2 border-transparent'
              }`}
            >
              <Sliders className="w-4 h-4 text-luxury-gold" />
              <span className="font-sans">Master Ukuran ML</span>
            </button>

            <button
              id="tab-products"
              onClick={() => handleTabChange('products')}
              className={`flex items-center space-x-3 w-full text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                activeTab === 'products'
                  ? 'bg-luxury-charcoal text-white shadow-xs border-l-2 border-luxury-gold'
                  : 'text-neutral-600 hover:bg-luxury-stone hover:text-luxury-charcoal border-l-2 border-transparent'
              }`}
            >
              <Package className="w-4 h-4" />
              <span className="font-sans">Kelola Produk</span>
            </button>

            <button
              id="tab-orders"
              onClick={() => handleTabChange('orders')}
              className={`flex items-center space-x-3 w-full text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                activeTab === 'orders'
                  ? 'bg-luxury-charcoal text-white shadow-xs border-l-2 border-luxury-gold'
                  : 'text-neutral-600 hover:bg-luxury-stone hover:text-luxury-charcoal border-l-2 border-transparent'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span className="flex-1 font-sans">Kelola Pesanan</span>
              {orders.filter(o => o.status === 'Pending').length > 0 && (
                <span className="bg-amber-500 text-white text-[9px] px-2 py-0.5 font-sans font-bold animate-pulse">
                  {orders.filter(o => o.status === 'Pending').length}
                </span>
              )}
            </button>

            <button
              id="tab-stock"
              onClick={() => handleTabChange('stock')}
              className={`flex items-center space-x-3 w-full text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                activeTab === 'stock'
                  ? 'bg-luxury-charcoal text-white shadow-xs border-l-2 border-luxury-gold'
                  : 'text-neutral-600 hover:bg-luxury-stone hover:text-luxury-charcoal border-l-2 border-transparent'
              }`}
            >
              <ArrowUpDown className="w-4 h-4" />
              <span className="font-sans">Arus Mutasi Stok</span>
            </button>

            <button
              id="tab-reports"
              onClick={() => handleTabChange('reports')}
              className={`flex items-center space-x-3 w-full text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                activeTab === 'reports'
                  ? 'bg-luxury-charcoal text-white shadow-xs border-l-2 border-luxury-gold'
                  : 'text-neutral-600 hover:bg-luxury-stone hover:text-luxury-charcoal border-l-2 border-transparent'
              }`}
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span className="font-sans">Laporan & Export</span>
            </button>

            <button
              id="tab-aromas"
              onClick={() => handleTabChange('aromas')}
              className={`flex items-center space-x-3 w-full text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                activeTab === 'aromas'
                  ? 'bg-luxury-charcoal text-white shadow-xs border-l-2 border-luxury-gold'
                  : 'text-neutral-600 hover:bg-luxury-stone hover:text-luxury-charcoal border-l-2 border-transparent'
              }`}
            >
              <Wind className="w-4 h-4 text-luxury-gold" />
              <span className="font-sans">Master Aroma</span>
            </button>

            <button
              id="tab-slides"
              onClick={() => handleTabChange('slides')}
              className={`flex items-center space-x-3 w-full text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                activeTab === 'slides'
                  ? 'bg-luxury-charcoal text-white shadow-xs border-l-2 border-luxury-gold'
                  : 'text-neutral-600 hover:bg-luxury-stone hover:text-luxury-charcoal border-l-2 border-transparent'
              }`}
            >
              <ImageIcon className="w-4 h-4 text-luxury-gold" />
              <span className="font-sans">Master Banner Promo</span>
            </button>

            <button
              id="tab-faqs"
              onClick={() => handleTabChange('faqs')}
              className={`flex items-center space-x-3 w-full text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                activeTab === 'faqs'
                  ? 'bg-luxury-charcoal text-white shadow-xs border-l-2 border-luxury-gold'
                  : 'text-neutral-600 hover:bg-luxury-stone hover:text-luxury-charcoal border-l-2 border-transparent'
              }`}
            >
              <HelpCircle className="w-4 h-4 text-luxury-gold" />
              <span className="font-sans">Master FAQ</span>
            </button>

            <button
              id="tab-reviews"
              onClick={() => handleTabChange('reviews')}
              className={`flex items-center space-x-3 w-full text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                activeTab === 'reviews'
                  ? 'bg-luxury-charcoal text-white shadow-xs border-l-2 border-luxury-gold'
                  : 'text-neutral-600 hover:bg-luxury-stone hover:text-luxury-charcoal border-l-2 border-transparent'
              }`}
            >
              <MessageSquareQuote className="w-4 h-4 text-luxury-gold" />
              <span className="font-sans">Ulasan & Testimoni</span>
            </button>

            <button
              id="tab-payments"
              onClick={() => handleTabChange('payments')}
              className={`flex items-center space-x-3 w-full text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                activeTab === 'payments'
                  ? 'bg-luxury-charcoal text-white shadow-xs border-l-2 border-luxury-gold'
                  : 'text-neutral-600 hover:bg-luxury-stone hover:text-luxury-charcoal border-l-2 border-transparent'
              }`}
            >
              <DollarSign className="w-4 h-4 text-luxury-gold" />
              <span className="font-sans">Metode Pembayaran</span>
            </button>

            <button
              id="tab-settings"
              onClick={() => handleTabChange('settings')}
              className={`flex items-center space-x-3 w-full text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                activeTab === 'settings'
                  ? 'bg-luxury-charcoal text-white shadow-xs border-l-2 border-luxury-gold'
                  : 'text-neutral-600 hover:bg-luxury-stone hover:text-luxury-charcoal border-l-2 border-transparent'
              }`}
            >
              <Sliders className="w-4 h-4 text-luxury-gold" />
              <span className="font-sans">Pengaturan Toko</span>
            </button>

            <button
              id="tab-database"
              onClick={() => handleTabChange('database')}
              className={`flex items-center space-x-3 w-full text-left py-3 px-4 text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                activeTab === 'database'
                  ? 'bg-luxury-charcoal text-white shadow-xs border-l-2 border-luxury-gold'
                  : 'text-neutral-600 hover:bg-luxury-stone hover:text-luxury-charcoal border-l-2 border-transparent'
              }`}
            >
              <Database className="w-4 h-4 text-luxury-gold" />
              <span className="font-sans">Integrasi DB & API</span>
            </button>
          </nav>
        </div>

        {/* Right Side Work Area */}
        <div className="lg:col-span-9 bg-white border border-neutral-200/80 p-8 md:p-10 shadow-xs min-h-[700px]">
          {activeTab === 'overview' && <OverviewTab />}
          {activeTab === 'products' && <ProductsTab />}
          {activeTab === 'orders' && <OrdersTab />}
          {activeTab === 'stock' && <StockTab />}
          {activeTab === 'reports' && <ReportsTab />}
          {activeTab === 'categories' && <CategoriesTab />}
          {activeTab === 'sizes' && <SizesTab />}
          {activeTab === 'aromas' && <AromasTab />}
          {activeTab === 'slides' && <SlidesTab />}
          {activeTab === 'faqs' && <FaqsTab />}
          {activeTab === 'reviews' && <ReviewsTab />}
          {activeTab === 'payments' && <PaymentsTab />}
          {activeTab === 'settings' && <SettingsTab />}
          {activeTab === 'database' && <DatabaseTab />}
        </div>
      </div>
    </div>
  );
}
