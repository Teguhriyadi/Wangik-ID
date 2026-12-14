import React, { useState } from 'react';
import {
  Search,
  ArrowUpRight,
  ArrowDownRight
} from 'lucide-react';
import { useOrderStore, useCatalogStore } from '../../store';
import PaginationControl from './PaginationControl';

export default function StockTab() {
  const { transactions: stockTransactions } = useOrderStore();
  const { perfumes } = useCatalogStore();

  const [stockSearchQuery, setStockSearchQuery] = useState('');
  const [stockTypeFilter, setStockTypeFilter] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const filteredTransactions = stockTransactions.filter(tx => {
    const matchesSearch = tx.perfumeName.toLowerCase().includes(stockSearchQuery.toLowerCase());
    const matchesType = stockTypeFilter === 'All' || tx.type === stockTypeFilter;
    return matchesSearch && matchesType;
  });

  const reversedTransactions = [...filteredTransactions].reverse();
  const totalPages = Math.ceil(reversedTransactions.length / pageSize) || 1;
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * pageSize;
  const paginatedTransactions = reversedTransactions.slice(startIndex, startIndex + pageSize);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-neutral-100">
        <div>
          <h2 className="font-serif text-2xl font-bold text-luxury-charcoal">Arus Mutasi Stok</h2>
          <p className="text-xs text-neutral-400 font-sans mt-0.5">Pantau, audit, dan saring log arus masuk-keluar botol parfum secara realtime.</p>
        </div>
        <div className="text-xs font-semibold bg-neutral-50 border border-neutral-200 px-3.5 py-1.5 flex items-center gap-2">
          <span className="w-2 h-2 bg-emerald-500 animate-pulse"></span>
          <span className="font-sans">Log Transaksi Aktif</span>
        </div>
      </div>

      {/* Mutation Analytics Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-neutral-50/50 p-4 border border-neutral-200">
          <span className="block text-[9px] uppercase tracking-wider text-neutral-400 font-bold font-sans">Total Aktivitas</span>
          <span className="block text-xl font-bold text-luxury-charcoal font-mono mt-1">{stockTransactions.length} Log</span>
        </div>
        <div className="bg-neutral-50/50 p-4 border border-neutral-200">
          <span className="block text-[9px] uppercase tracking-wider text-neutral-400 font-bold font-sans">Stok Ditambahkan (+)</span>
          <span className="block text-xl font-bold text-emerald-600 font-mono mt-1">
            {stockTransactions.filter(t => t.type === 'Masuk').reduce((sum, t) => sum + t.quantity, 0)} Botol
          </span>
        </div>
        <div className="bg-neutral-50/50 p-4 border border-neutral-200">
          <span className="block text-[9px] uppercase tracking-wider text-neutral-400 font-bold font-sans">Stok Keluar (-)</span>
          <span className="block text-xl font-bold text-red-650 font-mono mt-1">
            {stockTransactions.filter(t => t.type === 'Keluar').reduce((sum, t) => sum + t.quantity, 0)} Botol
          </span>
        </div>
        <div className="bg-neutral-50/50 p-4 border border-neutral-200">
          <span className="block text-[9px] uppercase tracking-wider text-neutral-400 font-bold font-sans">Varian Terpantau</span>
          <span className="block text-xl font-bold text-luxury-charcoal font-mono mt-1">{perfumes.length} SKU</span>
        </div>
      </div>

      {/* Search & Type Filters */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center bg-neutral-50 p-4 border border-neutral-200">
        <div className="relative md:col-span-2">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-neutral-400" />
          <input
            type="text"
            placeholder="Saring mutasi berdasarkan nama parfum..."
            value={stockSearchQuery}
            onChange={(e) => {
              setStockSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full bg-white border border-neutral-200 pl-9 pr-3 py-2 text-xs font-sans focus:outline-hidden focus:border-luxury-gold"
          />
        </div>
        <div>
          <select
            value={stockTypeFilter}
            onChange={(e) => {
              setStockTypeFilter(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full bg-white border border-neutral-200 px-3 py-2 text-xs focus:outline-hidden font-sans focus:border-luxury-gold"
          >
            <option value="All">Semua Jenis Arus</option>
            <option value="Masuk">Stok Masuk (+)</option>
            <option value="Keluar">Stok Keluar (-)</option>
          </select>
        </div>
      </div>

      {/* Transactions list table */}
      <div className="overflow-x-auto border border-neutral-150">
        <table className="min-w-full divide-y divide-neutral-200 text-left text-xs font-sans">
          <thead className="bg-luxury-stone text-[10px] uppercase tracking-wider text-neutral-500 font-bold">
            <tr>
              <th className="px-6 py-4">ID Mutasi</th>
              <th className="px-6 py-4">Waktu</th>
              <th className="px-6 py-4">Nama Parfum</th>
              <th className="px-6 py-4">Jenis</th>
              <th className="px-6 py-4">Volume (Pcs)</th>
              <th className="px-6 py-4">Keterangan / Alasan</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200 bg-white">
            {filteredTransactions.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-neutral-400 italic">
                  Tidak ada catatan mutasi stok yang cocok dengan kriteria saringan.
                </td>
              </tr>
            ) : (
              paginatedTransactions.map((tx) => (
                <tr key={tx.id} className="hover:bg-neutral-50/50 transition-colors">
                  <td className="px-6 py-4 font-mono font-bold text-neutral-600">
                    {tx.id}
                  </td>
                  <td className="px-6 py-4 text-neutral-500">
                    {new Date(tx.createdAt).toLocaleString('id-ID', {
                      dateStyle: 'short',
                      timeStyle: 'short'
                    })}
                  </td>
                  <td className="px-6 py-4 font-bold text-neutral-800">
                    {tx.perfumeName}
                  </td>
                  <td className="px-6 py-4">
                    {tx.type === 'Masuk' ? (
                      <span className="inline-flex items-center px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">
                        <ArrowUpRight className="w-3 h-3 mr-0.5" />
                        Stok Masuk
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2 py-0.5 bg-red-50 text-red-700 border border-red-200 font-bold">
                        <ArrowDownRight className="w-3 h-3 mr-0.5" />
                        Stok Keluar
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 font-bold font-mono">
                    {tx.type === 'Keluar' ? '-' : '+'}{tx.quantity} Pcs
                  </td>
                  <td className="px-6 py-4 text-neutral-500 italic">
                    {tx.notes}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Control */}
      <PaginationControl
        currentPage={safeCurrentPage}
        totalItems={filteredTransactions.length}
        pageSize={pageSize}
        onPageChange={setCurrentPage}
        onPageSizeChange={setPageSize}
      />
    </div>
  );
}
