import React from 'react';
import {
  TrendingUp,
  FileText,
  AlertTriangle,
  DollarSign,
  Clock,
  ArrowUpRight
} from 'lucide-react';
import { useCatalogStore, useOrderStore } from '../../store';
import { formatRupiah } from '../../utils/format';

export default function OverviewTab() {
  const { perfumes } = useCatalogStore();
  const { orders } = useOrderStore();

  const completedOrders = orders.filter((o) => o.status === 'Selesai');
  const totalRevenue = completedOrders.reduce((sum, o) => sum + o.totalAmount, 0);
  const totalStock = perfumes.reduce((sum, p) => sum + p.stock, 0);
  const lowStockItems = perfumes.filter((p) => p.stock <= 5);

  return (
    <div className="space-y-10 animate-fade-in">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-neutral-100">
        <div>
          <h2 className="font-serif text-3xl font-bold text-luxury-charcoal">Dashboard</h2>
          <p className="text-xs text-neutral-400 font-sans mt-1">Laporan kesehatan finansial, inventaris parfum, dan aktivitas operasional toko.</p>
        </div>
      </div>

      {/* Top Analytical Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="border border-neutral-200 p-6 bg-white hover:border-luxury-gold/40 hover:shadow-sm transition-all duration-300">
          <div className="flex justify-between items-start">
            <span className="text-[10px] uppercase tracking-wider text-neutral-400 font-bold font-sans">Omset Terverifikasi</span>
            <span className="p-1.5 bg-emerald-50 text-emerald-700 border border-emerald-100"><DollarSign className="w-3.5 h-3.5" /></span>
          </div>
          <span className="text-2xl font-bold text-luxury-charcoal font-sans block mt-4">{formatRupiah(totalRevenue)}</span>
          <div className="mt-3 pt-3 border-t border-neutral-100 flex items-center justify-between text-[10px] text-neutral-400 font-sans">
            <span>Selesai: {completedOrders.length} Pesanan</span>
            <span className="text-emerald-600 font-bold flex items-center">
              <ArrowUpRight className="w-3 h-3 mr-0.5" />
              100% Lunas
            </span>
          </div>
        </div>

        <div className="border border-neutral-200 p-6 bg-white hover:border-luxury-gold/40 hover:shadow-sm transition-all duration-300">
          <div className="flex justify-between items-start">
            <span className="text-[10px] uppercase tracking-wider text-neutral-400 font-bold font-sans">Rata-rata Pembelian</span>
            <span className="p-1.5 bg-luxury-cream text-luxury-gold border border-luxury-gold/15"><TrendingUp className="w-3.5 h-3.5" /></span>
          </div>
          <span className="text-2xl font-bold text-luxury-charcoal font-sans block mt-4">
            {formatRupiah(completedOrders.length > 0 ? Math.round(totalRevenue / completedOrders.length) : 0)}
          </span>
          <div className="mt-3 pt-3 border-t border-neutral-100 flex items-center justify-between text-[10px] text-neutral-400 font-sans">
            <span>Average Order Value</span>
            <span className="text-neutral-500 font-semibold">Toko Depan</span>
          </div>
        </div>

        <div className="border border-neutral-200 p-6 bg-white hover:border-luxury-gold/40 hover:shadow-sm transition-all duration-300">
          <div className="flex justify-between items-start">
            <span className="text-[10px] uppercase tracking-wider text-neutral-400 font-bold font-sans">Pipeline (Pending/Proses)</span>
            <span className="p-1.5 bg-blue-50 text-blue-700 border border-blue-100"><Clock className="w-3.5 h-3.5" /></span>
          </div>
          <span className="text-2xl font-bold text-luxury-charcoal font-sans block mt-4">
            {formatRupiah(
              orders
                .filter(o => o.status === 'Pending' || o.status === 'Diproses' || o.status === 'Dikirim')
                .reduce((sum, o) => sum + o.totalAmount, 0)
            )}
          </span>
          <div className="mt-3 pt-3 border-t border-neutral-100 flex items-center justify-between text-[10px] text-neutral-400 font-sans">
            <span>Antrean Verifikasi:</span>
            <span className="text-amber-600 font-bold font-sans">
              {orders.filter(o => o.status === 'Pending').length} Order
            </span>
          </div>
        </div>

        <div className="border border-neutral-200 p-6 bg-white hover:border-luxury-gold/40 hover:shadow-sm transition-all duration-300">
          <div className="flex justify-between items-start">
            <span className="text-[10px] uppercase tracking-wider text-neutral-400 font-bold font-sans">Stok Kritis</span>
            <span className={`p-1.5 border ${lowStockItems.length > 0 ? 'bg-red-50 text-red-700 border-red-200' : 'bg-neutral-100 text-neutral-600 border-neutral-200'}`}><AlertTriangle className="w-3.5 h-3.5" /></span>
          </div>
          <span className={`text-2xl font-bold font-sans block mt-4 ${lowStockItems.length > 0 ? 'text-red-600' : 'text-luxury-charcoal'}`}>
            {lowStockItems.length} Varian
          </span>
          <div className="mt-3 pt-3 border-t border-neutral-100 flex items-center justify-between text-[10px] text-neutral-400 font-sans">
            <span>Total Stok Toko: {totalStock} Pcs</span>
            <span className={`font-bold ${lowStockItems.length > 0 ? 'text-red-500 animate-pulse' : 'text-neutral-500'}`}>
              {lowStockItems.length > 0 ? 'Butuh Restock' : 'Aman'}
            </span>
          </div>
        </div>
      </div>

      {/* Bar Chart for Best Sellers */}
      <div className="border border-neutral-200 p-6 md:p-8 hover:shadow-xs transition-shadow">
        <div className="mb-6">
          <h3 className="font-serif text-lg font-bold text-luxury-charcoal">
            Performa Varian Terlaris
          </h3>
          <p className="text-xs text-neutral-400 font-sans mt-0.5">Varian parfum teratas diurutkan berdasarkan unit penjualan terverifikasi.</p>
        </div>
        
        <div className="space-y-6">
          {perfumes.slice(0, 5).map((perfume) => {
            const maxSales = Math.max(...perfumes.map(p => p.salesCount), 1);
            const percentage = (perfume.salesCount / maxSales) * 100;

            return (
              <div key={perfume.id} className="space-y-2">
                <div className="flex justify-between text-xs items-center">
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 bg-luxury-gold"></span>
                    <span className="font-bold text-neutral-800">
                      {perfume.brand}
                    </span>
                    <span className="text-neutral-400">/</span>
                    <span className="text-neutral-600 italic">
                      {perfume.name}
                    </span>
                    <span className="text-[10px] bg-neutral-100 text-neutral-500 px-1.5 py-0.5 rounded-xs font-sans">
                      {perfume.category}
                    </span>
                  </div>
                  <span className="font-mono font-bold text-luxury-charcoal bg-neutral-50 border border-neutral-150 px-2 py-0.5">
                    {perfume.salesCount} unit terjual
                  </span>
                </div>
                <div className="w-full h-3 bg-neutral-100 overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-luxury-gold-dark to-luxury-gold transition-all duration-500"
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Grid for warning and activities */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        
        {/* Low stock warning */}
        <div className="border border-neutral-200 overflow-hidden shadow-xs hover:shadow-sm transition-shadow duration-300">
          <div className="bg-neutral-50/80 px-5 py-4 border-b border-neutral-200 flex items-center justify-between">
            <h3 className="font-serif text-sm font-bold text-luxury-charcoal uppercase tracking-wider flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500 animate-pulse" />
              <span>Peringatan Stok Menipis</span>
            </h3>
            <span className="text-[10px] bg-amber-50 text-amber-700 border border-amber-200 px-2.5 py-0.5 font-bold font-sans">
              {lowStockItems.length} Warning
            </span>
          </div>

          <div className="p-5">
            {lowStockItems.length === 0 ? (
              <p className="text-xs text-neutral-400 italic py-6 text-center">Semua stok produk dalam kondisi aman dan mencukupi.</p>
            ) : (
              <div className="divide-y divide-neutral-100 max-h-[250px] overflow-y-auto pr-1">
                {lowStockItems.map((p) => (
                  <div key={p.id} className="py-3.5 flex items-center justify-between text-xs hover:bg-neutral-50/50 px-1.5 transition-colors">
                    <div>
                      <span className="font-bold text-neutral-800 block">{p.brand} - {p.name}</span>
                      <span className="text-[9px] text-neutral-400 block mt-0.5">Kategori: {p.category} | Sisa: {p.size}</span>
                    </div>
                    <span className="bg-red-50 text-red-700 border border-red-200/60 px-3 py-1 font-mono font-bold text-[10.5px]">
                      Sisa {p.stock} pcs
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Recent orders overview */}
        <div className="border border-neutral-200 overflow-hidden shadow-xs hover:shadow-sm transition-shadow duration-300">
          <div className="bg-neutral-50/80 px-5 py-4 border-b border-neutral-200 flex items-center justify-between">
            <h3 className="font-serif text-sm font-bold text-luxury-charcoal uppercase tracking-wider flex items-center gap-2">
              <FileText className="w-4 h-4 text-neutral-500" />
              <span>Aktivitas Pesanan Terbaru</span>
            </h3>
            <span className="text-[10px] bg-neutral-100 text-neutral-600 border border-neutral-250 px-2.5 py-0.5 font-bold font-sans">
              {orders.length} Total
            </span>
          </div>

          <div className="p-5">
            {orders.length === 0 ? (
              <p className="text-xs text-neutral-400 italic py-6 text-center">Belum ada pesanan yang terdaftar di sistem.</p>
            ) : (
              <div className="divide-y divide-neutral-100 max-h-[250px] overflow-y-auto pr-1">
                {orders.slice(0, 5).map((o) => (
                  <div key={o.id} className="py-3 flex items-center justify-between text-xs hover:bg-neutral-50/50 px-1.5 transition-colors">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-neutral-800">{o.id}</span>
                        <span className="text-[9px] text-neutral-400">| {o.customerName}</span>
                      </div>
                      <span className="text-[9px] text-neutral-400 block mt-0.5">
                        {o.items.length} item • {new Date(o.createdAt).toLocaleString('id-ID', { dateStyle: 'short' })}
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="font-bold text-neutral-800 block">{formatRupiah(o.totalAmount)}</span>
                      <span className={`inline-block text-[9px] font-sans uppercase font-bold px-1.5 py-0.5 border rounded-xs mt-0.5 ${
                        o.status === 'Selesai' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                        o.status === 'Pending' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                        o.status === 'Dikirim' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                        'bg-neutral-50 text-neutral-500 border-neutral-200'
                      }`}>
                        {o.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
