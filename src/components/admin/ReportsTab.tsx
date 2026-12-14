import React, { useState } from 'react';
import {
  Printer,
  Download,
  FileSpreadsheet,
  Layers,
  Database,
  CheckCircle
} from 'lucide-react';
import { useOrderStore, useCatalogStore } from '../../store';
import { formatRupiah } from '../../utils/format';

export default function ReportsTab() {
  const { orders } = useOrderStore();
  const { perfumes } = useCatalogStore();
  const [exportSuccessMessage, setExportSuccessMessage] = useState<string | null>(null);

  const completedOrders = orders.filter(o => o.status === 'Selesai');
  const totalRevenue = completedOrders.reduce((sum, o) => sum + o.totalAmount, 0);

  const downloadFile = (content: string, filename: string, contentType: string) => {
    const blob = new Blob([content], { type: contentType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExportOrdersExcel = () => {
    const headers = ['ID Pesanan', 'Tanggal', 'Nama Pelanggan', 'Email', 'Item Pembelian', 'Total Tagihan', 'Metode Bayar', 'Status', 'Kurir', 'No Resi'];
    const rows = orders.map(o => [
      o.id,
      new Date(o.createdAt).toLocaleDateString('id-ID'),
      o.customerName,
      o.customerEmail,
      o.items.map(item => `${item.brand} ${item.name} (${item.selectedSize}) x${item.quantity}`).join('; '),
      o.totalAmount,
      o.paymentMethod,
      o.status,
      o.courierName || '-',
      o.trackingNumber || '-'
    ]);
    
    const csvContent = '\uFEFF' + [headers, ...rows].map(e => e.map(val => `"${String(val).replace(/"/g, '""')}"`).join(',')).join('\n');
    downloadFile(csvContent, `Laporan_Pesanan_Wangik_${new Date().toISOString().split('T')[0]}.csv`, 'text/csv;charset=utf-8;');
    
    setExportSuccessMessage('Laporan Pesanan berhasil diexport ke format Excel (.csv)!');
    setTimeout(() => setExportSuccessMessage(null), 4000);
  };

  const handleExportStockExcel = () => {
    const headers = ['ID Parfum', 'Brand', 'Nama', 'Kategori', 'Sizing', 'Stok Saat Ini', 'Volume Terjual', 'Harga Satuan', 'Total Nilai Aset'];
    const rows = perfumes.map(p => [
      p.id,
      p.brand,
      p.name,
      p.category,
      p.size,
      p.stock,
      p.salesCount,
      p.price,
      p.stock * p.price
    ]);
    const csvContent = '\uFEFF' + [headers, ...rows].map(e => e.map(val => `"${String(val).replace(/"/g, '""')}"`).join(',')).join('\n');
    downloadFile(csvContent, `Laporan_Stok_Wangik_${new Date().toISOString().split('T')[0]}.csv`, 'text/csv;charset=utf-8;');
    
    setExportSuccessMessage('Laporan Inventori Stok berhasil diexport ke format Excel (.csv)!');
    setTimeout(() => setExportSuccessMessage(null), 4000);
  };

  const handleExportJsonBackup = () => {
    const backupPayload = {
      exportedAt: new Date().toISOString(),
      source: 'Google Spreadsheet (Apps Script)',
      summary: {
        totalPerfumes: perfumes.length,
        totalOrders: orders.length
      },
      perfumes,
      orders
    };
    const jsonContent = JSON.stringify(backupPayload, null, 2);
    downloadFile(jsonContent, `wangik_backup_${new Date().toISOString().split('T')[0]}.json`, 'application/json;charset=utf-8;');

    setExportSuccessMessage('Backup katalog dan pesanan berhasil diunduh sebagai berkas JSON (.json)!');
    setTimeout(() => setExportSuccessMessage(null), 4000);
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-neutral-100">
        <div>
          <h2 className="font-serif text-2xl font-bold text-luxury-charcoal">Laporan Bisnis & Export</h2>
          <p className="text-xs text-neutral-400 font-sans mt-0.5">Unduh data performa wewangian dan catatan audit dalam format Excel (CSV) dan PDF.</p>
        </div>
      </div>

      {exportSuccessMessage && (
        <div className="bg-emerald-50 border border-emerald-300 text-emerald-800 px-5 py-4 text-xs font-sans font-bold flex items-center gap-2">
          <CheckCircle className="w-4 h-4 text-emerald-600" />
          <span>{exportSuccessMessage}</span>
        </div>
      )}

      {/* Interactive Report Export Cards (Bento-Grid layout) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Excel Export Order Card */}
        <div className="border border-neutral-200 p-6 bg-white flex flex-col justify-between hover:border-luxury-gold/40 hover:shadow-xs transition-all">
          <div className="space-y-2">
            <div className="p-2 bg-emerald-50 border border-emerald-100 text-emerald-700 w-fit">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <h3 className="font-serif text-base font-bold text-luxury-charcoal">Ekspor Pesanan & Keuangan</h3>
            <p className="text-[11px] text-neutral-400 font-sans leading-relaxed">Ekspor seluruh riwayat penjualan, alamat pelanggan, total tagihan, kurir, dan no resi ke spreadsheet Excel (.csv).</p>
          </div>
          <button
            type="button"
            onClick={handleExportOrdersExcel}
            className="mt-6 w-full py-2.5 border border-neutral-300 bg-white hover:bg-neutral-50 hover:border-luxury-charcoal text-luxury-charcoal text-[10.5px] uppercase font-bold tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Ekspor ke Excel</span>
          </button>
        </div>

        {/* Excel Export Stock Card */}
        <div className="border border-neutral-200 p-6 bg-white flex flex-col justify-between hover:border-luxury-gold/40 hover:shadow-xs transition-all">
          <div className="space-y-2">
            <div className="p-2 bg-blue-50 border border-blue-100 text-blue-700 w-fit">
              <Layers className="w-5 h-5" />
            </div>
            <h3 className="font-serif text-base font-bold text-luxury-charcoal">Ekspor Inventori & Aset</h3>
            <p className="text-[11px] text-neutral-400 font-sans leading-relaxed">Ekspor total sisa stok botol, harga pokok penjualan, volume penjualan per wewangian, dan valuasi aset toko saat ini.</p>
          </div>
          <button
            type="button"
            onClick={handleExportStockExcel}
            className="mt-6 w-full py-2.5 border border-neutral-300 bg-white hover:bg-neutral-50 hover:border-luxury-charcoal text-luxury-charcoal text-[10.5px] uppercase font-bold tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Ekspor Inventori</span>
          </button>
        </div>

        {/* Backup Data JSON */}
        <div className="border border-neutral-200 p-6 bg-white flex flex-col justify-between hover:border-luxury-gold/40 hover:shadow-xs transition-all">
          <div className="space-y-2">
            <div className="p-2 bg-purple-50 border border-purple-100 text-purple-700 w-fit">
              <Database className="w-5 h-5" />
            </div>
            <h3 className="font-serif text-base font-bold text-luxury-charcoal">Arsip Backup Data (.json)</h3>
            <p className="text-[11px] text-neutral-400 font-sans leading-relaxed">Unduh salinan lengkap katalog parfum dan riwayat pesanan dalam format JSON untuk cadangan Google Spreadsheet.</p>
          </div>
          <button
            type="button"
            onClick={handleExportJsonBackup}
            className="mt-6 w-full py-2.5 border border-neutral-300 bg-white hover:bg-neutral-50 hover:border-luxury-charcoal text-luxury-charcoal text-[10.5px] uppercase font-bold tracking-wider transition-all flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Unduh Backup JSON (.json)</span>
          </button>
        </div>

      </div>

      {/* PDF Preview & Balance Sheet Section (Print Ledger) */}
      <div className="border border-neutral-200 bg-white">
        <div className="bg-neutral-50 px-6 py-4 border-b border-neutral-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h3 className="font-serif text-base font-bold text-luxury-charcoal">Pratinjau Dokumen PDF Resmi (Audit Ledger)</h3>
            <p className="text-[11px] text-neutral-400 font-sans mt-0.5">Dokumen berformat neraca korporat Wangik Parfumerie yang siap dicetak langsung atau disimpan sebagai PDF.</p>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="bg-luxury-charcoal hover:bg-neutral-800 text-white px-4 py-2.5 text-[10px] uppercase font-bold tracking-widest transition-colors flex items-center gap-2 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak Dokumen / Simpan PDF</span>
          </button>
        </div>

        <div className="p-6 md:p-12 font-serif max-w-4xl mx-auto overflow-y-auto max-h-[480px] bg-neutral-50 border-y border-neutral-200 print:bg-white print:max-h-full print:border-none print:p-0">
          {/* Ledger Body */}
          <div className="bg-white p-8 md:p-12 border border-neutral-300 shadow-sm print:shadow-none print:border-none space-y-8 font-sans">
            
            {/* Brand Header */}
            <div className="flex justify-between items-start border-b-2 border-luxury-charcoal pb-6">
              <div>
                <h1 className="font-serif text-3xl font-extrabold tracking-tight text-luxury-charcoal">WANGIK</h1>
                <span className="text-[10px] tracking-widest text-luxury-gold uppercase font-bold">BUTIK PARFUM MEWAH</span>
                <p className="text-[11px] text-neutral-400 mt-2 font-sans">
                  Kawasan Mega Kuningan, Menara Wangik Lantai 42<br />
                  Jakarta Selatan, DKI Jakarta 12950
                </p>
              </div>
              <div className="text-right">
                <span className="bg-neutral-100 text-neutral-800 px-3 py-1 text-[10px] font-bold uppercase tracking-wider border border-neutral-250 font-sans inline-block mb-3">LEDGER BISNIS RESMI</span>
                <p className="text-[11px] text-neutral-400 font-sans">
                  Tanggal Cetak: {new Date().toLocaleDateString('id-ID', { dateStyle: 'long' })}<br />
                  Pembuat: Admin Wangik Workspace
                </p>
              </div>
            </div>

            {/* Executive Summary Metrics Block */}
            <div className="grid grid-cols-3 gap-6 py-4 bg-neutral-50 border border-neutral-200 p-4">
              <div>
                <span className="block text-[9px] uppercase tracking-wider text-neutral-400 font-bold font-sans">TOTAL PENJUALAN</span>
                <span className="block text-lg font-bold font-mono text-luxury-charcoal mt-1">{formatRupiah(totalRevenue)}</span>
              </div>
              <div>
                <span className="block text-[9px] uppercase tracking-wider text-neutral-400 font-bold font-sans">AVERAGE BASKET (AOV)</span>
                <span className="block text-lg font-bold font-mono text-luxury-charcoal mt-1">
                  {formatRupiah(completedOrders.length > 0 ? Math.round(totalRevenue / completedOrders.length) : 0)}
                </span>
              </div>
              <div>
                <span className="block text-[9px] uppercase tracking-wider text-neutral-400 font-bold font-sans">VOLUME ARTIKEL</span>
                <span className="block text-lg font-bold font-mono text-luxury-charcoal mt-1">
                  {orders.filter(o => o.status === 'Selesai').reduce((sum, o) => sum + o.items.reduce((s, i) => s + i.quantity, 0), 0)} Pcs Terjual
                </span>
              </div>
            </div>

            {/* Statement Table of Sales Audit Ledger */}
            <div className="space-y-3">
              <h4 className="font-serif text-sm font-bold text-luxury-charcoal uppercase tracking-wider">REKAPITULASI TRANSAKSI JURNAL</h4>
              <div className="border border-neutral-200">
                <table className="min-w-full divide-y divide-neutral-200 text-left text-[11px]">
                  <thead className="bg-neutral-100 font-bold text-neutral-600">
                    <tr>
                      <th className="px-4 py-3">ID Jurnal</th>
                      <th className="px-4 py-3">Nama Pelanggan</th>
                      <th className="px-4 py-3">Item Pembelian</th>
                      <th className="px-4 py-3">Metode Bayar</th>
                      <th className="px-4 py-3 text-right">Volume Pajak</th>
                      <th className="px-4 py-3 text-right">Subtotal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200 text-neutral-600">
                    {orders.filter(o => o.status === 'Selesai').map((o) => (
                      <tr key={o.id}>
                        <td className="px-4 py-3 font-mono font-bold text-neutral-800">{o.id}</td>
                        <td className="px-4 py-3">{o.customerName}</td>
                        <td className="px-4 py-3 truncate max-w-[200px]">{o.items.map(i => `${i.brand} x${i.quantity}`).join(', ')}</td>
                        <td className="px-4 py-3 text-neutral-500 font-sans">{o.paymentMethod}</td>
                        <td className="px-4 py-3 text-right font-sans">0% (Nett)</td>
                        <td className="px-4 py-3 text-right font-mono font-bold text-neutral-800">{formatRupiah(o.totalAmount)}</td>
                      </tr>
                    ))}
                    {orders.filter(o => o.status === 'Selesai').length === 0 && (
                      <tr>
                        <td colSpan={6} className="px-4 py-6 text-center text-neutral-400 italic">Belum ada transaksi berstatus Selesai untuk diaudit.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Ledger Signature Block */}
            <div className="pt-10 flex justify-between text-xs text-neutral-400">
              <div>
                <span>Sertifikasi Keaslian Terjamin & Seluruh Produk Orisinal 100%</span>
                <p className="text-[9.5px] mt-1 leading-relaxed font-sans">Laporan ini dibuat otomatis oleh Wangik Workspace dan sah secara digital.</p>
              </div>
              <div className="text-right font-sans">
                <span className="block border-b border-neutral-300 pb-12 w-40 ml-auto" />
                <span className="block text-[10px] uppercase tracking-wider font-bold text-luxury-charcoal mt-2">Drs. Wangik Chief Auditor</span>
                <span className="block text-[9px]">Wangik Parfumerie Jakarta</span>
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
