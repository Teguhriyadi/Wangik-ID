import React, { useState } from 'react';
import {
  Search,
  Eye,
  Check,
  X
} from 'lucide-react';
import { useOrderStore } from '../../store';
import { formatRupiah } from '../../utils/format';
import { Order, OrderStatus } from '../../types';
import Swal from 'sweetalert2';
import PaginationControl from './PaginationControl';

export default function OrdersTab() {
  const { orders, updateOrderStatus } = useOrderStore();

  const [orderSearchQuery, setOrderSearchQuery] = useState('');
  const [selectedOrderFilter, setSelectedOrderFilter] = useState('All');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);

  // Modals Local State
  const [shippingOrder, setShippingOrder] = useState<Order | null>(null);
  const [previewOrder, setPreviewOrder] = useState<Order | null>(null);

  const [courierNameInput, setCourierNameInput] = useState('JNE Express');
  const [trackingNumberInput, setTrackingNumberInput] = useState('');

  const handleUpdateOrderStatusWithLoading = async (
    orderId: string,
    status: OrderStatus,
    courierName?: string,
    trackingNumber?: string
  ) => {
    setUpdatingOrderId(orderId);
    try {
      await updateOrderStatus(orderId, status, courierName, trackingNumber);
      
      let successMessage = 'Status pesanan berhasil diperbarui!';
      if (status === 'Diproses') {
        successMessage = 'Pembayaran berhasil disetujui! Status pesanan kini berubah menjadi "Diproses".';
      } else if (status === 'Dikirim') {
        successMessage = `Pesanan berhasil dikirim menggunakan ${courierName || 'Kurir'} dengan No. Resi: ${trackingNumber || '-'}.`;
      } else if (status === 'Selesai') {
        successMessage = 'Pesanan telah diselesaikan! Terima kasih.';
      } else if (status === 'Dibatalkan') {
        successMessage = 'Pesanan berhasil dibatalkan dan stok telah dikembalikan.';
      }

      await Swal.fire({
        icon: 'success',
        title: 'Berhasil',
        text: successMessage,
        confirmButtonColor: '#171717'
      });
    } catch (err) {
      console.error(err);
      Swal.fire({
        icon: 'error',
        title: 'Gagal',
        text: 'Terjadi kesalahan saat memproses pesanan.',
        confirmButtonColor: '#171717'
      });
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const filteredOrders = orders.filter(o => {
    const matchesSearch = 
      o.id.toLowerCase().includes(orderSearchQuery.toLowerCase()) ||
      o.customerName.toLowerCase().includes(orderSearchQuery.toLowerCase()) ||
      o.customerEmail.toLowerCase().includes(orderSearchQuery.toLowerCase());
    const matchesStatus = selectedOrderFilter === 'All' || o.status === selectedOrderFilter;
    return matchesSearch && matchesStatus;
  });

  const totalPages = Math.ceil(filteredOrders.length / pageSize) || 1;
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * pageSize;
  const paginatedOrders = filteredOrders.slice(startIndex, startIndex + pageSize);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-neutral-100">
        <div>
          <h2 className="font-serif text-2xl font-bold text-luxury-charcoal">Kelola Pesanan Pelanggan</h2>
          <p className="text-xs text-neutral-400 font-sans mt-0.5">Verifikasi pembayaran, proses paket wewangian, dan kelola tracking pengiriman kurir.</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] bg-neutral-50 border border-neutral-200 text-neutral-500 font-mono font-bold px-3 py-1">
            Total: {orders.length} Transaksi
          </span>
        </div>
      </div>

      {/* Status Filters and Search Bar Row */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center bg-neutral-50 p-4 border border-neutral-200">
        <div className="md:col-span-5 relative">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-neutral-400" />
          <input
            type="text"
            placeholder="Cari ID Pesanan, Nama, atau Email..."
            value={orderSearchQuery}
            onChange={(e) => {
              setOrderSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full bg-white border border-neutral-200 pl-9 pr-3 py-2 text-xs font-sans focus:outline-hidden focus:border-luxury-gold"
          />
        </div>
        <div className="md:col-span-7 flex flex-wrap gap-1.5 justify-end">
          {['All', 'Pending', 'Sudah Pembayaran', 'Diproses', 'Dikirim', 'Selesai', 'Dibatalkan'].map((status) => {
            const count = status === 'All' 
              ? orders.length 
              : orders.filter(o => o.status === status).length;
            const isActive = selectedOrderFilter === status;
            
            return (
              <button
                key={status}
                type="button"
                onClick={() => {
                  setSelectedOrderFilter(status);
                  setCurrentPage(1);
                }}
                className={`px-3 py-1.5 text-[10px] font-sans font-bold uppercase tracking-wider border transition-all cursor-pointer ${
                  isActive 
                    ? 'bg-luxury-charcoal text-white border-luxury-charcoal' 
                    : 'bg-white text-neutral-500 border-neutral-200 hover:bg-neutral-100 hover:text-luxury-charcoal'
                }`}
              >
                {status} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Order list */}
      <div className="space-y-6">
        {filteredOrders.length === 0 ? (
          <div className="text-center py-16 border border-dashed border-neutral-200 text-neutral-400 italic">
            Tidak ada pesanan yang cocok dengan filter saat ini.
          </div>
        ) : (
          paginatedOrders.map((order) => {
            const statusSteps = ['Pending', 'Sudah Pembayaran', 'Diproses', 'Dikirim', 'Selesai'];
            const currentStepIndex = statusSteps.indexOf(order.status);
            const isCancelled = order.status === 'Dibatalkan';

            return (
              <div
                key={order.id}
                className="border border-neutral-200 bg-white shadow-xs hover:shadow-sm transition-all duration-300"
              >
                {/* Header Box */}
                <div className="bg-neutral-50/50 px-5 py-4 border-b border-neutral-150 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-xs font-extrabold text-luxury-charcoal bg-white border border-neutral-250 px-2.5 py-1">
                        {order.id}
                      </span>
                      <span className="text-[10px] text-neutral-400 font-sans">
                        {new Date(order.createdAt).toLocaleString('id-ID', {
                          dateStyle: 'medium',
                          timeStyle: 'short'
                        })}
                      </span>
                    </div>
                    <span className="block text-[10.5px] text-neutral-400 font-sans mt-2">
                      Pemesan: <strong className="text-neutral-700">{order.customerName}</strong> ({order.customerEmail})
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <span className="text-[10px] uppercase font-bold tracking-wider text-neutral-400 font-sans">STATUS:</span>
                    <span className={`text-[10px] font-sans font-bold uppercase tracking-widest px-3 py-1 border ${
                      order.status === 'Pending' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                      order.status === 'Sudah Pembayaran' ? 'bg-teal-50 text-teal-800 border-teal-200 font-extrabold' :
                      order.status === 'Diproses' ? 'bg-blue-50 text-blue-700 border-blue-200' :
                      order.status === 'Dikirim' ? 'bg-indigo-50 text-indigo-700 border-indigo-200' :
                      order.status === 'Selesai' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' :
                      'bg-red-50 text-red-700 border-red-200'
                    }`}>
                      {order.status}
                    </span>
                  </div>
                </div>

                {/* Visual Progress Stepper */}
                {!isCancelled && (
                  <div className="px-5 py-4 border-b border-neutral-100 bg-neutral-50/10">
                    <div className="flex items-center justify-between max-w-2xl mx-auto text-[8.5px] font-sans font-bold uppercase tracking-wider text-neutral-400">
                      <div className="flex flex-col items-center flex-1 relative">
                        <div className={`w-5 h-5 flex items-center justify-center border-2 mb-1.5 z-10 transition-colors ${
                          currentStepIndex >= 0 ? 'bg-luxury-gold border-luxury-gold text-white' : 'bg-white border-neutral-300'
                        }`}>
                          {currentStepIndex >= 0 ? <Check className="w-2.5 h-2.5" /> : '1'}
                        </div>
                        <span className={currentStepIndex >= 0 ? 'text-luxury-charcoal font-bold' : ''}>Dibuat</span>
                        <div className={`absolute left-1/2 top-2.5 w-full h-0.5 -z-0 transition-colors ${
                          currentStepIndex >= 1 ? 'bg-luxury-gold' : 'bg-neutral-200'
                        }`} style={{ transform: 'translateX(10px)' }} />
                      </div>

                      <div className="flex flex-col items-center flex-1 relative">
                        <div className={`w-5 h-5 flex items-center justify-center border-2 mb-1.5 z-10 transition-colors ${
                          currentStepIndex >= 1 ? 'bg-luxury-gold border-luxury-gold text-white' : 'bg-white border-neutral-300'
                        }`}>
                          {currentStepIndex >= 1 ? <Check className="w-2.5 h-2.5" /> : '2'}
                        </div>
                        <span className={currentStepIndex >= 1 ? 'text-luxury-charcoal font-bold' : ''}>Bukti Dikirim</span>
                        <div className={`absolute left-1/2 top-2.5 w-full h-0.5 -z-0 transition-colors ${
                          currentStepIndex >= 2 ? 'bg-luxury-gold' : 'bg-neutral-200'
                        }`} style={{ transform: 'translateX(10px)' }} />
                      </div>

                      <div className="flex flex-col items-center flex-1 relative">
                        <div className={`w-5 h-5 flex items-center justify-center border-2 mb-1.5 z-10 transition-colors ${
                          currentStepIndex >= 2 ? 'bg-luxury-gold border-luxury-gold text-white' : 'bg-white border-neutral-300'
                        }`}>
                          {currentStepIndex >= 2 ? <Check className="w-2.5 h-2.5" /> : '3'}
                        </div>
                        <span className={currentStepIndex >= 2 ? 'text-luxury-charcoal font-bold' : ''}>Diproses</span>
                        <div className={`absolute left-1/2 top-2.5 w-full h-0.5 -z-0 transition-colors ${
                          currentStepIndex >= 3 ? 'bg-luxury-gold' : 'bg-neutral-200'
                        }`} style={{ transform: 'translateX(10px)' }} />
                      </div>

                      <div className="flex flex-col items-center flex-1 relative">
                        <div className={`w-5 h-5 flex items-center justify-center border-2 mb-1.5 z-10 transition-colors ${
                          currentStepIndex >= 3 ? 'bg-luxury-gold border-luxury-gold text-white' : 'bg-white border-neutral-300'
                        }`}>
                          {currentStepIndex >= 3 ? <Check className="w-2.5 h-2.5" /> : '4'}
                        </div>
                        <span className={currentStepIndex >= 3 ? 'text-luxury-charcoal font-bold' : ''}>Pengiriman</span>
                        <div className={`absolute left-1/2 top-2.5 w-full h-0.5 -z-0 transition-colors ${
                          currentStepIndex >= 4 ? 'bg-luxury-gold' : 'bg-neutral-200'
                        }`} style={{ transform: 'translateX(10px)' }} />
                      </div>

                      <div className="flex flex-col items-center">
                        <div className={`w-5 h-5 flex items-center justify-center border-2 mb-1.5 z-10 transition-colors ${
                          currentStepIndex >= 4 ? 'bg-luxury-gold border-luxury-gold text-white' : 'bg-white border-neutral-300'
                        }`}>
                          {currentStepIndex >= 4 ? <Check className="w-2.5 h-2.5" /> : '5'}
                        </div>
                        <span className={currentStepIndex >= 4 ? 'text-luxury-charcoal font-bold' : ''}>Selesai</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* List of Ordered Perfume Bottles */}
                <div className="p-5 space-y-3.5">
                  <span className="block text-[9.5px] font-sans font-bold uppercase tracking-widest text-neutral-400 border-b border-neutral-100 pb-1">
                    RINCIAN PARFUM
                  </span>
                  <div className="space-y-2.5">
                    {order.items.map((item, i) => (
                      <div key={i} className="flex items-center justify-between text-xs font-sans text-neutral-700">
                        <div className="flex items-center space-x-2 truncate">
                          <span className="w-1.5 h-1.5 bg-luxury-gold" />
                          <span className="font-semibold text-neutral-800">{item.brand}</span>
                          <span className="text-neutral-400">/</span>
                          <span>{item.name} ({item.selectedSize})</span>
                          <span className="text-neutral-400">•</span>
                          <span className="text-neutral-500 font-bold bg-neutral-100 px-1.5 py-0.5">x {item.quantity}</span>
                        </div>
                        <span className="font-mono font-bold text-neutral-800">{formatRupiah(item.price * item.quantity)}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Footer Payment & Quick Actions */}
                <div className="bg-neutral-50 px-5 py-4 border-t border-neutral-150 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <span className="text-[9px] uppercase tracking-wider text-neutral-400 font-extrabold block font-sans">
                      METODE PEMBAYARAN & INVOICE
                    </span>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs text-neutral-700 font-bold font-sans">
                        {order.paymentMethod}
                      </span>
                      {order.paymentReceipt && (
                        <button
                          type="button"
                          onClick={() => setPreviewOrder(order)}
                          className="flex items-center space-x-1.5 bg-amber-50 hover:bg-amber-100 px-2 py-1 border border-amber-200 cursor-pointer text-amber-800 transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5 text-amber-600" />
                          <span className="text-[9.5px] font-bold font-sans">Lihat Bukti Transfer</span>
                        </button>
                      )}
                    </div>
                    <span className="text-base font-extrabold text-luxury-gold-dark mt-1 block font-mono">
                      {formatRupiah(order.totalAmount)}
                    </span>
                  </div>

                  {/* Shipment details if Shipped */}
                  {order.courierName && order.trackingNumber && (
                    <div className="bg-white border border-neutral-250 p-2.5 space-y-1 max-w-xs">
                      <span className="block text-[8.5px] uppercase font-bold tracking-wider text-neutral-400 font-sans">INFORMASI PENGIRIMAN</span>
                      <div className="flex items-center gap-1.5 text-xs text-neutral-700 font-semibold">
                        <span className="bg-neutral-100 px-1.5 py-0.5 text-[10px] font-bold text-luxury-charcoal uppercase border border-neutral-250">{order.courierName}</span>
                        <span className="font-mono font-bold text-neutral-800">{order.trackingNumber}</span>
                      </div>
                    </div>
                  )}

                  {/* Quick Actions Triggers */}
                  <div className="flex flex-wrap items-center gap-2">
                    {order.status === 'Sudah Pembayaran' && (
                      <button
                        type="button"
                        disabled={updatingOrderId !== null}
                        onClick={() => setPreviewOrder(order)}
                        className="px-4 py-2.5 bg-amber-600 hover:bg-amber-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-[10px] uppercase font-bold tracking-wider transition-colors shadow-xs flex items-center gap-1.5 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Review & Approve Bukti</span>
                      </button>
                    )}
                    {order.status === 'Pending' && (
                      <button
                        type="button"
                        disabled={updatingOrderId !== null}
                        onClick={() => handleUpdateOrderStatusWithLoading(order.id, 'Diproses')}
                        className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-neutral-400 disabled:cursor-not-allowed text-white text-[10px] uppercase font-bold tracking-wider transition-colors shadow-xs flex items-center gap-1.5 cursor-pointer"
                      >
                        {updatingOrderId === order.id ? (
                          <>
                            <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                            <span>Memproses...</span>
                          </>
                        ) : (
                          <span>Konfirmasi Pembayaran & Proses</span>
                        )}
                      </button>
                    )}
                    {order.status === 'Diproses' && (
                      <button
                        type="button"
                        disabled={updatingOrderId !== null}
                        onClick={() => {
                          setShippingOrder(order);
                          setCourierNameInput('JNE Express');
                          setTrackingNumberInput('');
                        }}
                        className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-[10px] uppercase font-bold tracking-wider transition-colors shadow-xs flex items-center gap-1.5 cursor-pointer"
                      >
                        <span>Input Resi & Kirim</span>
                      </button>
                    )}
                    {order.status === 'Dikirim' && (
                      <button
                        type="button"
                        disabled={updatingOrderId !== null}
                        onClick={() => handleUpdateOrderStatusWithLoading(order.id, 'Selesai')}
                        className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-neutral-400 disabled:cursor-not-allowed text-white text-[10px] uppercase font-bold tracking-wider transition-colors shadow-xs flex items-center gap-1.5 cursor-pointer"
                      >
                        {updatingOrderId === order.id ? (
                          <>
                            <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                            <span>Memproses...</span>
                          </>
                        ) : (
                          <span>Selesaikan Pesanan (Diterima)</span>
                        )}
                      </button>
                    )}
                    
                    {order.status !== 'Selesai' && order.status !== 'Dibatalkan' && (
                      <button
                        type="button"
                        disabled={updatingOrderId !== null}
                        onClick={async () => {
                          const confirmResult = await Swal.fire({
                            title: 'Batalkan Pesanan?',
                            text: 'Apakah Anda yakin ingin membatalkan pesanan ini? Stok yang terpotong akan dikembalikan ke inventori secara otomatis.',
                            icon: 'warning',
                            showCancelButton: true,
                            confirmButtonColor: '#d33',
                            cancelButtonColor: '#3085d6',
                            confirmButtonText: 'Ya, Batalkan!',
                            cancelButtonText: 'Kembali'
                          });
                          if (confirmResult.isConfirmed) {
                            handleUpdateOrderStatusWithLoading(order.id, 'Dibatalkan');
                          }
                        }}
                        className="px-3 py-2 bg-red-50 hover:bg-red-100 disabled:opacity-50 disabled:cursor-not-allowed text-red-650 text-[10px] uppercase tracking-wider transition-colors cursor-pointer"
                      >
                        Batalkan Order
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Pagination Control */}
      <PaginationControl
        currentPage={safeCurrentPage}
        totalItems={filteredOrders.length}
        pageSize={pageSize}
        onPageChange={setCurrentPage}
        onPageSizeChange={setPageSize}
      />

      {/* COURIER & TRACKING DIALOG OVERLAY */}
      {shippingOrder && (
        <div id="courier-tracker-overlay" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="relative w-full max-w-md bg-white border border-neutral-350 shadow-2xl p-6">
            <button
              type="button"
              onClick={() => setShippingOrder(null)}
              className="absolute top-4 right-4 p-1.5 hover:bg-neutral-100 text-neutral-500 cursor-pointer rounded-none"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-serif text-lg font-bold text-luxury-charcoal mb-1">
              Kirim Paket & Input Resi Kurir
            </h3>
            <p className="text-xs text-neutral-400 font-sans mb-5">
              Masukkan identitas kurir dan nomor resi pengiriman untuk melacak pesanan <strong className="text-neutral-750">{shippingOrder.id}</strong>.
            </p>

            <div className="space-y-4 font-sans">
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-neutral-500 mb-1">Pilih Ekspedisi / Kurir</label>
                <select
                  value={courierNameInput}
                  onChange={(e) => setCourierNameInput(e.target.value)}
                  className="w-full bg-white border border-neutral-200 px-3 py-2 text-xs focus:outline-hidden focus:border-luxury-gold"
                >
                  <option value="JNE Express">JNE Express (Reguler/YES)</option>
                  <option value="J&T Express">J&T Express</option>
                  <option value="Sicepat Gokil">Sicepat Express / Gokil</option>
                  <option value="Tiki Regular">TIKI Regular</option>
                  <option value="POS Indonesia">POS Indonesia</option>
                  <option value="GoSend / GrabExpress Instant">GoSend / GrabExpress Instant</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-wider text-neutral-500 mb-1">Nomor Resi Pengiriman (Airway Bill)</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. JB0293108219 or WG-10928"
                  value={trackingNumberInput}
                  onChange={(e) => setTrackingNumberInput(e.target.value)}
                  className="w-full bg-white border border-neutral-200 px-3 py-2 text-xs focus:outline-hidden font-mono focus:border-luxury-gold"
                />
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setShippingOrder(null)}
                  className="w-1/2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-xs font-semibold py-3 uppercase tracking-wider cursor-pointer"
                >
                  Kembali
                </button>
                <button
                  type="button"
                  disabled={updatingOrderId !== null}
                  onClick={async () => {
                    if (trackingNumberInput.trim() === '') {
                      await Swal.fire({
                        icon: 'warning',
                        title: 'Nomor Resi Kosong',
                        text: 'Silakan isi nomor resi pengiriman terlebih dahulu.',
                        confirmButtonColor: '#171717'
                      });
                      return;
                    }
                    const orderId = shippingOrder.id;
                    await handleUpdateOrderStatusWithLoading(orderId, 'Dikirim', courierNameInput, trackingNumberInput);
                    setShippingOrder(null);
                    setTrackingNumberInput('');
                  }}
                  className="w-1/2 bg-luxury-charcoal hover:bg-neutral-800 disabled:bg-neutral-400 disabled:cursor-not-allowed text-white text-xs font-semibold py-3 uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {updatingOrderId === shippingOrder.id ? (
                    <>
                      <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                      <span>Mengirim...</span>
                    </>
                  ) : (
                    <span>Konfirmasi Kirim</span>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MANUAL PAYMENT RECEIPT PREVIEW & APPROVAL MODAL OVERLAY */}
      {previewOrder && (
        <div id="payment-receipt-preview-overlay" className="fixed inset-0 z-55 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
          <div className="relative w-full max-w-2xl bg-white border border-neutral-350 shadow-2xl p-6 md:p-8 flex flex-col md:flex-row gap-6 max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setPreviewOrder(null)}
              className="absolute top-4 right-4 p-1.5 hover:bg-neutral-100 text-neutral-500 rounded-none border border-transparent hover:border-neutral-250 z-10 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Left Panel: Large Receipt Preview */}
            <div className="flex-1 flex flex-col items-center justify-center bg-neutral-900 border border-neutral-800 p-3 min-h-[300px] md:min-h-[400px]">
              <span className="text-[8px] uppercase tracking-widest text-amber-500 font-extrabold mb-2 block font-sans">
                BUKTI TRANSFER PELANGGAN
              </span>
              {previewOrder.paymentReceipt ? (
                <div className="relative w-full h-full flex items-center justify-center overflow-auto max-h-[340px]">
                  <img
                    src={previewOrder.paymentReceipt}
                    alt="Struk Transfer Pelanggan"
                    className="max-h-[320px] object-contain shadow-md hover:scale-105 transition-transform duration-300 bg-white p-1"
                    referrerPolicy="no-referrer"
                  />
                </div>
              ) : (
                <div className="text-neutral-500 text-xs italic font-sans py-16">
                  Tidak ada berkas bukti pembayaran yang diunggah.
                </div>
              )}
              <p className="text-[8.5px] text-neutral-400 font-sans mt-3 text-center">
                Arahkan kursor atau sentuh gambar untuk memperbesar detail struk.
              </p>
            </div>

            {/* Right Panel: Transaction Details & Verification Tools */}
            <div className="flex-1 flex flex-col justify-between font-sans">
              <div>
                <span className="text-[9px] bg-amber-155 text-amber-850 font-extrabold px-2 py-0.5 uppercase tracking-wider block w-fit mb-3 bg-amber-100">
                  STATUS: {previewOrder.status}
                </span>
                
                <h3 className="font-serif text-xl font-bold text-luxury-charcoal mb-1">
                  Verifikasi Pembayaran
                </h3>
                <p className="text-[10px] text-neutral-400 mb-4">
                  Periksa kesesuaian nominal struk pelanggan dengan tagihan di bawah sebelum memproses order.
                </p>

                <div className="space-y-3.5 bg-neutral-50 p-4 border border-neutral-200 mb-5">
                  <div>
                    <span className="block text-[8px] uppercase tracking-wider text-neutral-400 font-bold">TOTAL TAGIHAN ASLI</span>
                    <span className="text-lg font-bold text-red-600 font-mono">
                      {formatRupiah(previewOrder.totalAmount)}
                    </span>
                  </div>

                  <div>
                    <span className="block text-[8px] uppercase tracking-wider text-neutral-400 font-bold">ID PESANAN</span>
                    <span className="text-xs font-mono font-bold text-luxury-charcoal block">
                      {previewOrder.id}
                    </span>
                  </div>

                  <div>
                    <span className="block text-[8px] uppercase tracking-wider text-neutral-400 font-bold">METODE PEMBAYARAN</span>
                    <span className="text-xs font-semibold text-neutral-700 block">
                      {previewOrder.paymentMethod}
                    </span>
                  </div>

                  <div className="border-t border-neutral-200 pt-2">
                    <span className="block text-[8px] uppercase tracking-wider text-neutral-400 font-bold">PELANGGAN</span>
                    <span className="text-xs text-neutral-800 font-medium block">
                      {previewOrder.customerName}
                    </span>
                    <span className="text-[10px] text-neutral-500 block">
                      {previewOrder.customerEmail}
                    </span>
                  </div>
                </div>
              </div>

              {/* Manual Action Buttons */}
              <div className="space-y-2 pt-2 border-t border-neutral-100">
                {previewOrder.status === 'Sudah Pembayaran' && (
                  <button
                    type="button"
                    disabled={updatingOrderId !== null}
                    onClick={async () => {
                      const orderId = previewOrder.id;
                      await handleUpdateOrderStatusWithLoading(orderId, 'Diproses');
                      setPreviewOrder(null);
                    }}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-neutral-400 disabled:cursor-not-allowed text-white text-xs font-bold uppercase tracking-wider py-3.5 shadow-sm transition-all text-center flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {updatingOrderId === previewOrder.id ? (
                      <>
                        <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                        <span>Memproses Persetujuan...</span>
                      </>
                    ) : (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Setujui Pembayaran (Approve)</span>
                      </>
                    )}
                  </button>
                )}
                
                {previewOrder.status !== 'Selesai' && previewOrder.status !== 'Dibatalkan' && (
                  <button
                    type="button"
                    disabled={updatingOrderId !== null}
                    onClick={async () => {
                      const confirmResult = await Swal.fire({
                        title: 'Tolak Pembayaran?',
                        text: 'Apakah Anda yakin ingin menolak pembayaran ini dan membatalkan pesanan? Stok akan otomatis dikembalikan.',
                        icon: 'warning',
                        showCancelButton: true,
                        confirmButtonColor: '#d33',
                        cancelButtonColor: '#3085d6',
                        confirmButtonText: 'Ya, Tolak!',
                        cancelButtonText: 'Kembali'
                      });
                      if (confirmResult.isConfirmed) {
                        const orderId = previewOrder.id;
                        await handleUpdateOrderStatusWithLoading(orderId, 'Dibatalkan');
                        setPreviewOrder(null);
                      }
                    }}
                    className="w-full bg-red-50 hover:bg-red-100 border border-red-200 disabled:opacity-50 disabled:cursor-not-allowed text-red-600 text-xs font-bold uppercase tracking-wider py-2.5 transition-all text-center flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Tolak Pembayaran (Batalkan)</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={updatingOrderId !== null}
                  onClick={() => setPreviewOrder(null)}
                  className="w-full bg-neutral-100 hover:bg-neutral-200 disabled:opacity-50 text-neutral-700 text-xs font-semibold py-2.5 uppercase tracking-wider transition-colors text-center cursor-pointer"
                >
                  Tutup Preview
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
