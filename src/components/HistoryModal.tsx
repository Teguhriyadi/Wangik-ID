import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Calendar, Package, CreditCard, ExternalLink, CheckCircle, Star } from 'lucide-react';
import { Order, Review, Perfume } from '../types';
import Swal from 'sweetalert2';

interface HistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  orders: Order[];
  reviews: Review[];
  perfumes: Perfume[];
  customerEmail: string;
  onReopenPayment: (order: Order) => void;
  onUpdateOrderStatus?: (orderId: string, status: any, courierName?: string, trackingNumber?: string) => Promise<void>;
  onSubmitReview?: (review: { orderId: string; perfumeId: string; customerName: string; customerEmail: string; rating: number; comment: string }) => Promise<void>;
}

export default function HistoryModal({ 
  isOpen, 
  onClose, 
  orders, 
  reviews = [],
  perfumes = [],
  customerEmail, 
  onReopenPayment,
  onUpdateOrderStatus,
  onSubmitReview
}: HistoryModalProps) {
  const [activeTab, setActiveTab] = useState<'orders' | 'reviews'>('orders');
  const [feedbackOrder, setFeedbackOrder] = useState<Order | null>(null);
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [comments, setComments] = useState<Record<string, string>>({});

  useEffect(() => {
    if (feedbackOrder) {
      const initialRatings: Record<string, number> = {};
      const initialComments: Record<string, string> = {};
      feedbackOrder.items.forEach(item => {
        initialRatings[item.perfumeId] = 5;
        initialComments[item.perfumeId] = '';
      });
      setRatings(initialRatings);
      setComments(initialComments);
    }
  }, [feedbackOrder]);

  const handleFeedbackSubmit = async () => {
    if (!feedbackOrder || !onSubmitReview) return;
    try {
      for (const item of feedbackOrder.items) {
        await onSubmitReview({
          orderId: feedbackOrder.id,
          perfumeId: item.perfumeId,
          customerName: feedbackOrder.customerName,
          customerEmail: feedbackOrder.customerEmail,
          rating: ratings[item.perfumeId] || 5,
          comment: comments[item.perfumeId] || ''
        });
      }
      setFeedbackOrder(null);
      Swal.fire({
        icon: 'success',
        title: 'Ulasan Dikirim',
        text: 'Terima kasih atas penilaian dan ulasan berharga Anda!',
        confirmButtonColor: '#171717'
      });
    } catch (err) {
      console.error(err);
      Swal.fire({
        icon: 'error',
        title: 'Gagal',
        text: 'Gagal mengirimkan ulasan. Silakan coba lagi.',
        confirmButtonColor: '#171717'
      });
    }
  };

  // Filter orders related to this logged in customer email (or all if admin)
  const filteredOrders = customerEmail.toLowerCase() === 'admin@wangik.com'
    ? orders
    : orders.filter(
        (order) => order.customerEmail.toLowerCase() === customerEmail.toLowerCase()
      );

  // Filter reviews written by this customer (or all if admin)
  const myReviews = customerEmail.toLowerCase() === 'admin@wangik.com'
    ? (reviews || [])
    : (reviews || []).filter(
        (review) => review.customerEmail.toLowerCase() === customerEmail.toLowerCase()
      );

  const formatRupiah = (value: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value);
  };

  const getStatusStyle = (status: string) => {
    switch (status) {
      case 'Pending':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'Diproses':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'Dikirim':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      case 'Selesai':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      default:
        return 'bg-neutral-50 text-neutral-600 border-neutral-200';
    }
  };

  return (
    <>
      <AnimatePresence>
        {isOpen && (
        <div id="history-modal-overlay" className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-xs"
          />

          {/* Modal Container */}
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 20 }}
            transition={{ type: 'spring', duration: 0.5 }}
            className="relative z-10 w-full max-w-2xl bg-luxury-cream border border-luxury-gold/20 shadow-2xl rounded-none p-6 sm:p-8 max-h-[85vh] flex flex-col"
          >
            {/* Close */}
            <button
              id="close-history-modal"
              onClick={onClose}
              className="absolute top-4 right-4 p-1 hover:bg-luxury-stone transition-colors border border-transparent hover:border-neutral-200"
            >
              <X className="w-5 h-5 text-luxury-charcoal" />
            </button>

            {/* Header */}
            <div className="mb-4">
              <h3 className="font-serif text-2xl font-bold text-luxury-charcoal">Riwayat Belanja</h3>
              <span className="block text-[10px] tracking-widest text-luxury-gold-dark uppercase font-sans mt-1">
                Melacak seluruh status dan riwayat pesanan parfum eksklusif Anda
              </span>
            </div>

            {/* Tabs */}
            <div className="flex border-b border-neutral-200 mb-5 font-sans text-xs">
              <button
                onClick={() => setActiveTab('orders')}
                className={`flex-1 pb-2.5 text-center font-bold uppercase tracking-wider transition-all border-b-2 ${
                  activeTab === 'orders'
                    ? 'border-luxury-gold text-luxury-charcoal font-bold'
                    : 'border-transparent text-neutral-400 hover:text-neutral-600'
                }`}
              >
                Riwayat Pesanan ({filteredOrders.length})
              </button>
              <button
                onClick={() => setActiveTab('reviews')}
                className={`flex-1 pb-2.5 text-center font-bold uppercase tracking-wider transition-all border-b-2 ${
                  activeTab === 'reviews'
                    ? 'border-luxury-gold text-luxury-charcoal font-bold'
                    : 'border-transparent text-neutral-400 hover:text-neutral-600'
                }`}
              >
                Ulasan Saya ({myReviews.length})
              </button>
            </div>

            {/* Content List */}
            <div className="flex-1 overflow-y-auto space-y-4 pr-1">
              {activeTab === 'orders' ? (
                filteredOrders.length === 0 ? (
                  <div className="text-center py-16 space-y-3">
                    <div className="w-12 h-12 bg-luxury-stone flex items-center justify-center mx-auto text-neutral-400">
                      <Package className="w-5 h-5" />
                    </div>
                    <p className="font-serif text-lg text-neutral-500">Belum Ada Transaksi</p>
                    <p className="text-xs text-neutral-400 max-w-sm mx-auto leading-relaxed">
                      Pesanan Anda akan tercantum di sini setelah Anda melakukan checkout di keranjang belanja.
                    </p>
                  </div>
                ) : (
                  filteredOrders.map((order) => (
                    <div
                      key={order.id}
                      className="bg-white border border-neutral-150 p-5 shadow-xs hover:border-neutral-300 transition-all duration-300"
                    >
                      {/* Top Order Row */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-neutral-100 pb-3 mb-3">
                        <div className="flex items-center space-x-2.5">
                          <span className="font-mono text-xs font-bold text-luxury-charcoal">
                            {order.id}
                          </span>
                          <span className="text-neutral-300">|</span>
                          <div className="flex items-center text-neutral-400 text-[10.5px] font-sans">
                            <Calendar className="w-3.5 h-3.5 mr-1" />
                            {new Date(order.createdAt).toLocaleString('id-ID', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </div>
                        </div>

                        <span className={`text-[9px] uppercase tracking-wider font-semibold border px-2.5 py-0.5 rounded-sm ${getStatusStyle(order.status)}`}>
                          {order.status}
                        </span>
                      </div>

                      {/* Products list inside order */}
                      <div className="space-y-3 mb-4">
                        {order.items.map((item, idx) => (
                          <div key={idx} className="flex items-center justify-between">
                            <div className="flex items-center space-x-3 min-w-0">
                              <img
                                src={item.image}
                                alt={item.name}
                                className="w-10 h-10 object-cover border border-neutral-100 flex-shrink-0"
                                referrerPolicy="no-referrer"
                              />
                              <div className="min-w-0">
                                <h4 className="font-serif text-xs font-bold text-luxury-charcoal truncate">
                                  {item.brand} - {item.name}
                                </h4>
                                <span className="block text-[9px] text-neutral-400 font-sans mt-0.5">
                                  Ukuran: {item.selectedSize} | Qty: {item.quantity}
                                </span>
                              </div>
                            </div>
                            <span className="text-xs font-sans font-semibold text-neutral-700">
                              {formatRupiah(item.price * item.quantity)}
                            </span>
                          </div>
                        ))}
                      </div>

                      {/* Shipping Details */}
                      {(order.status === 'Dikirim' || order.status === 'Selesai') && (order.courierName || order.trackingNumber) && (
                        <div className="mb-4 p-3 bg-neutral-50 border border-neutral-150 font-sans text-xs rounded-none">
                          <div className="font-bold flex items-center gap-1 text-luxury-charcoal">
                            <Package className="w-3.5 h-3.5 text-luxury-gold-dark" />
                            <span>Informasi Pengiriman Kurir</span>
                          </div>
                          <div className="mt-1 text-[11px] space-y-0.5 text-neutral-500">
                            <div>Kurir / Ekspedisi: <strong className="text-neutral-700">{order.courierName || '-'}</strong></div>
                            <div>Nomor Resi Pelacakan: <strong className="text-neutral-700 font-mono select-all">{order.trackingNumber || '-'}</strong></div>
                          </div>
                        </div>
                      )}

                      {/* Bottom row summary */}
                      <div className="flex items-center justify-between pt-3 border-t border-neutral-100">
                        <div className="text-[10.5px] text-neutral-500 font-sans">
                          <span>Bayar via: </span>
                          <strong className="text-neutral-700">{order.paymentMethod}</strong>
                        </div>
                        <div className="flex items-center space-x-4">
                          <div className="text-right">
                            <span className="block text-[8px] uppercase tracking-wider text-neutral-400">Total Transaksi</span>
                            <span className="text-sm font-bold text-luxury-gold-dark font-sans">
                              {formatRupiah(order.totalAmount)}
                            </span>
                          </div>

                          {order.status === 'Pending' && (
                            <button
                              id={`repay-order-${order.id}`}
                              onClick={() => onReopenPayment(order)}
                              className="flex items-center space-x-1 py-1.5 px-3 bg-luxury-gold hover:bg-luxury-gold-dark text-white text-[10px] uppercase tracking-widest font-semibold transition-colors shadow-xs"
                            >
                              <CreditCard className="w-3.5 h-3.5" />
                              <span>Bayar</span>
                            </button>
                          )}

                          {order.status === 'Dikirim' && onUpdateOrderStatus && (
                            <button
                              id={`complete-order-${order.id}`}
                              onClick={async () => {
                                const confirmResult = await Swal.fire({
                                  title: 'Konfirmasi Terima Barang?',
                                  text: 'Apakah Anda yakin sudah menerima paket wewangian premium ini dengan baik dan lengkap?',
                                  icon: 'question',
                                  showCancelButton: true,
                                  confirmButtonColor: '#171717',
                                  cancelButtonColor: '#d33',
                                  confirmButtonText: 'Ya, Sudah Diterima',
                                  cancelButtonText: 'Belum'
                                });
                                 if (confirmResult.isConfirmed) {
                                  try {
                                    await onUpdateOrderStatus(order.id, 'Selesai');
                                    // Trigger feedback/rating modal directly
                                    setFeedbackOrder(order);
                                  } catch (err) {
                                    console.error(err);
                                    Swal.fire({
                                      icon: 'error',
                                      title: 'Gagal',
                                      text: 'Terjadi kesalahan saat menyelesaikan pesanan.',
                                      confirmButtonColor: '#171717'
                                    });
                                  }
                                }
                              }}
                              className="flex items-center space-x-1 py-1.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] uppercase font-bold tracking-wider transition-colors shadow-xs cursor-pointer"
                            >
                              <CheckCircle className="w-3.5 h-3.5" />
                              <span>Terima Paket</span>
                            </button>
                          )}
                        </div>
                      </div>

                    </div>
                  ))
                )
              ) : (
                myReviews.length === 0 ? (
                  <div className="text-center py-16 space-y-3">
                    <div className="w-12 h-12 bg-luxury-stone flex items-center justify-center mx-auto text-neutral-400">
                      <Star className="w-5 h-5 text-neutral-300" />
                    </div>
                    <p className="font-serif text-lg text-neutral-500">Belum Ada Ulasan</p>
                    <p className="text-xs text-neutral-400 max-w-sm mx-auto leading-relaxed">
                      Anda belum menulis ulasan untuk produk yang dibeli. Berikan ulasan Anda setelah pesanan Selesai!
                    </p>
                  </div>
                ) : (
                  myReviews.map((review) => {
                    const perfume = perfumes.find(p => p.id === review.perfumeId);
                    return (
                      <div
                        key={review.id}
                        className="bg-white border border-neutral-150 p-5 shadow-xs hover:border-neutral-300 transition-all duration-300 flex items-start gap-4 text-left"
                      >
                        <img
                          src={perfume?.image || 'https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&q=80&w=200'}
                          alt={perfume?.name || 'Parfum'}
                          className="w-14 h-14 object-cover border border-neutral-100 flex-shrink-0"
                          referrerPolicy="no-referrer"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2 mb-1">
                            <div>
                              <span className="block text-[8px] uppercase tracking-wider text-neutral-400 font-bold">
                                {perfume?.brand || 'Premium Brand'}
                              </span>
                              <h4 className="font-serif text-xs font-bold text-luxury-charcoal truncate">
                                {perfume?.name || 'Produk Parfum'}
                              </h4>
                            </div>
                            <span className="text-[10px] font-mono text-neutral-400">
                              {new Date(review.createdAt).toLocaleDateString('id-ID', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric'
                              })}
                            </span>
                          </div>

                          <div className="flex items-center gap-1 mb-2">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star
                                key={i}
                                className={`w-3.5 h-3.5 ${
                                  i < review.rating ? 'fill-amber-400 text-amber-400' : 'text-neutral-200'
                                }`}
                              />
                            ))}
                            <span className="text-[10px] font-mono font-bold text-neutral-500 ml-1.5">
                              {review.rating}/5
                            </span>
                          </div>

                          {review.comment ? (
                            <p className="text-xs text-neutral-600 font-sans italic bg-neutral-50 p-3 border-l-2 border-luxury-gold/40">
                              "{review.comment}"
                            </p>
                          ) : (
                            <p className="text-xs text-neutral-400 font-sans italic">
                              Tidak ada komentar tertulis.
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })
                )
              )}
            </div>

            <div className="mt-6 pt-4 border-t border-neutral-100 flex items-center justify-between text-[11px] text-neutral-400">
              <span>Butuh bantuan terkait pesanan?</span>
              <a
                href="https://wa.me/6285864265223?text=Halo%20Admin%20Wangik,%20saya%20butuh%20bantuan%20terkait%20pesanan%20saya."
                target="_blank"
                rel="noreferrer"
                className="flex items-center space-x-1 text-luxury-gold hover:text-luxury-gold-dark font-semibold hover:underline"
              >
                <span>WhatsApp Admin Wangik</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

          </motion.div>
        </div>
      )}
    </AnimatePresence>

    {/* Feedback & Satisfaction Rating Modal */}
    <AnimatePresence>
      {feedbackOrder && (
        <div id="feedback-modal-overlay" className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/85 backdrop-blur-xs overflow-y-auto">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="relative w-full max-w-lg bg-luxury-cream border border-luxury-gold/25 p-6 md:p-8 shadow-2xl space-y-6 max-h-[90vh] overflow-y-auto"
          >
            <div className="text-center space-y-2">
              <span className="text-[10px] uppercase tracking-widest text-luxury-gold font-bold">Ulasan Pelanggan</span>
              <h3 className="font-serif text-2xl font-bold text-luxury-charcoal">Bagaimana Pengalaman Anda?</h3>
              <p className="text-xs text-neutral-500 max-w-sm mx-auto">
                Kepuasan Anda adalah prioritas kami. Bantu kami meningkatkan layanan dengan memberikan ulasan produk (Opsional).
              </p>
            </div>

            <div className="space-y-6">
              {feedbackOrder.items.map((item) => {
                const currentRating = ratings[item.perfumeId] || 5;
                const currentComment = comments[item.perfumeId] || '';

                return (
                  <div key={item.perfumeId} className="p-4 bg-white border border-neutral-100 rounded-none space-y-3.5 shadow-xs">
                    <div className="flex items-center gap-3">
                      <img
                        src={item.image}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className="w-12 h-12 object-cover border border-neutral-150"
                      />
                      <div className="text-left">
                        <span className="block text-[8px] uppercase tracking-wider text-neutral-400 font-bold">{item.brand}</span>
                        <span className="block text-xs font-serif font-bold text-luxury-charcoal">{item.name}</span>
                        <span className="block text-[9px] text-neutral-500 font-sans font-medium">Varian: {item.selectedSize}</span>
                      </div>
                    </div>

                    {/* Star Rating selection */}
                    <div className="flex flex-col gap-1.5">
                      <label className="block text-[10px] uppercase tracking-wider text-neutral-500 font-bold text-left">
                        Rating Produk:
                      </label>
                      <div className="flex items-center gap-1.5">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            type="button"
                            onClick={() => setRatings(prev => ({ ...prev, [item.perfumeId]: star }))}
                            className="text-amber-400 hover:scale-110 transition-transform cursor-pointer"
                          >
                            <Star
                              className="w-5 h-5"
                              fill={star <= currentRating ? '#fbbf24' : 'none'}
                              stroke={star <= currentRating ? '#fbbf24' : '#d4d4d4'}
                            />
                          </button>
                        ))}
                        <span className="text-[10px] font-mono font-bold text-neutral-600 ml-2">
                          {currentRating === 5 ? 'Sangat Puas ⭐⭐⭐⭐⭐' :
                           currentRating === 4 ? 'Puas ⭐⭐⭐⭐' :
                           currentRating === 3 ? 'Cukup ⭐⭐⭐' :
                           currentRating === 2 ? 'Kurang ⭐⭐' : 'Sangat Kurang ⭐'}
                        </span>
                      </div>
                    </div>

                    {/* Optional Comment textarea */}
                    <div>
                      <label className="block text-[10px] uppercase tracking-wider text-neutral-500 font-bold text-left mb-1">
                        Ulasan / Komentar (Opsional)
                      </label>
                      <textarea
                        rows={2}
                        value={currentComment}
                        onChange={(e) => setComments(prev => ({ ...prev, [item.perfumeId]: e.target.value }))}
                        placeholder="Tulis ulasan jujur Anda tentang ketahanan, aroma, atau kemasan mewah parfum ini..."
                        className="w-full bg-neutral-50 border border-neutral-200 px-3 py-2 text-xs focus:border-luxury-gold focus:outline-hidden font-sans resize-none"
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-neutral-100">
              <button
                type="button"
                onClick={() => setFeedbackOrder(null)}
                className="flex-1 py-2.5 border border-neutral-300 hover:border-neutral-400 text-neutral-500 text-[11px] font-bold uppercase tracking-widest transition-colors cursor-pointer text-center"
              >
                Lewati Saja
              </button>
              <button
                type="button"
                onClick={handleFeedbackSubmit}
                className="flex-1 py-2.5 bg-luxury-charcoal hover:bg-neutral-800 text-white text-[11px] font-bold uppercase tracking-widest transition-colors cursor-pointer text-center"
              >
                Kirim Penilaian
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
    </>
  );
}
