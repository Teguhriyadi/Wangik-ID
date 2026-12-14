import React, { useState } from 'react';
import {
  Plus,
  Search,
  Edit,
  Trash2,
  X,
  Star,
  MessageSquareQuote,
  Filter
} from 'lucide-react';
import { useReviewStore, useCatalogStore } from '../../store';
import { Review } from '../../types';
import Swal from 'sweetalert2';
import PaginationControl from './PaginationControl';

export default function ReviewsTab() {
  const { reviews = [], addReview, updateReview, deleteReview } = useReviewStore();
  const { perfumes = [] } = useCatalogStore();

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [searchQuery, setSearchQuery] = useState('');
  const [ratingFilter, setRatingFilter] = useState<number | 'all'>('all');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingReview, setEditingReview] = useState<Review | null>(null);

  // Form states
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [perfumeId, setPerfumeId] = useState('general');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [location, setLocation] = useState('Verified Buyer');
  const [orderId, setOrderId] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Filtered reviews
  const filteredReviews = reviews.filter(rev => {
    const matchesSearch =
      rev.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (rev.comment || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (rev.location || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (rev.customerEmail || '').toLowerCase().includes(searchQuery.toLowerCase());

    const matchesRating = ratingFilter === 'all' || rev.rating === ratingFilter;

    return matchesSearch && matchesRating;
  });

  const displayedReviews = filteredReviews.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const handleOpenCreate = () => {
    setEditingReview(null);
    setCustomerName('');
    setCustomerEmail('');
    setPerfumeId(perfumes.length > 0 ? perfumes[0].id : 'general');
    setRating(5);
    setComment('');
    setLocation('Verified Buyer • Cirebon');
    setOrderId(`WNGK-MANUAL-${Date.now().toString().slice(-4)}`);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (review: Review) => {
    setEditingReview(review);
    setCustomerName(review.customerName);
    setCustomerEmail(review.customerEmail || '');
    setPerfumeId(review.perfumeId || 'general');
    setRating(review.rating || 5);
    setComment(review.comment || '');
    setLocation(review.location || 'Verified Buyer');
    setOrderId(review.orderId || '');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) {
      Swal.fire({
        icon: 'warning',
        title: 'Perhatian',
        text: 'Nama konsumen wajib diisi!',
        confirmButtonColor: '#171717'
      });
      return;
    }

    if (!comment.trim()) {
      Swal.fire({
        icon: 'warning',
        title: 'Perhatian',
        text: 'Isi ulasan / komentar konsumen wajib diisi!',
        confirmButtonColor: '#171717'
      });
      return;
    }

    setIsSubmitting(true);
    try {
      if (editingReview) {
        await updateReview(editingReview.id, {
          customerName: customerName.trim(),
          customerEmail: customerEmail.trim() || `${customerName.toLowerCase().replace(/[^a-z0-9]/g, '') || 'konsumen'}@wangik.id`,
          perfumeId: perfumeId || 'general',
          rating: Number(rating),
          comment: comment.trim(),
          location: location.trim() || 'Verified Buyer',
          orderId: orderId.trim() || editingReview.orderId
        });
        Swal.fire({
          icon: 'success',
          title: 'Berhasil',
          text: 'Ulasan konsumen berhasil diperbarui!',
          timer: 1500,
          showConfirmButton: false
        });
      } else {
        await addReview({
          customerName: customerName.trim(),
          customerEmail: customerEmail.trim() || `${customerName.toLowerCase().replace(/[^a-z0-9]/g, '') || 'konsumen'}@wangik.id`,
          perfumeId: perfumeId || 'general',
          rating: Number(rating),
          comment: comment.trim(),
          location: location.trim() || 'Verified Buyer',
          orderId: orderId.trim() || `WNGK-MANUAL-${Date.now().toString().slice(-4)}`
        });
        Swal.fire({
          icon: 'success',
          title: 'Berhasil',
          text: 'Ulasan baru berhasil ditambahkan dan akan tampil di Landing Page!',
          timer: 1500,
          showConfirmButton: false
        });
      }
      setIsModalOpen(false);
    } catch (err) {
      console.error('Failed saving review:', err);
      Swal.fire({
        icon: 'error',
        title: 'Gagal',
        text: 'Terjadi kesalahan saat menyimpan ulasan.',
        confirmButtonColor: '#171717'
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    const result = await Swal.fire({
      title: 'Hapus Ulasan?',
      text: `Apakah Anda yakin ingin menghapus ulasan dari "${name}"? Ulasan ini tidak akan tampil lagi di Landing Page.`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#737373',
      confirmButtonText: 'Ya, Hapus',
      cancelButtonText: 'Batal'
    });

    if (result.isConfirmed) {
      try {
        await deleteReview(id);
        Swal.fire({
          icon: 'success',
          title: 'Terhapus',
          text: 'Ulasan berhasil dihapus.',
          timer: 1200,
          showConfirmButton: false
        });
      } catch (err) {
        console.error('Failed deleting review:', err);
        Swal.fire({
          icon: 'error',
          title: 'Gagal',
          text: 'Gagal menghapus ulasan.',
          confirmButtonColor: '#171717'
        });
      }
    }
  };

  // Stats calculation
  const totalReviews = reviews.length;
  const avgRating = totalReviews > 0
    ? (reviews.reduce((acc, r) => acc + (r.rating || 5), 0) / totalReviews).toFixed(1)
    : '5.0';
  const fiveStarCount = reviews.filter(r => r.rating === 5).length;

  return (
    <div className="space-y-6">
      {/* Header & Overview */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-200 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <MessageSquareQuote className="w-5 h-5 text-luxury-gold" />
            <h2 className="font-serif text-2xl font-bold text-luxury-charcoal">
              Ulasan & Testimoni Konsumen
            </h2>
          </div>
          <p className="text-xs text-neutral-500 mt-1 font-sans">
            Kelola ulasan yang tampil pada bagian &ldquo;Apa Kata Konsumen&rdquo; di Landing Page. Tambah ulasan baru atau edit testimoni pelanggan.
          </p>
        </div>

        <button
          onClick={handleOpenCreate}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-luxury-charcoal hover:bg-neutral-800 text-white text-xs font-semibold uppercase tracking-wider transition-colors shadow-xs"
        >
          <Plus className="w-4 h-4 text-luxury-gold" />
          <span>Tambah Ulasan Baru</span>
        </button>
      </div>

      {/* Metric Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-neutral-50 border border-neutral-200 p-4">
          <span className="text-[10px] uppercase tracking-wider font-semibold text-neutral-500 block">Total Testimoni</span>
          <span className="text-2xl font-serif font-bold text-luxury-charcoal mt-1 block">{totalReviews}</span>
          <span className="text-[10px] text-neutral-400 mt-0.5 block">Aktif di Landing Page</span>
        </div>

        <div className="bg-neutral-50 border border-neutral-200 p-4">
          <span className="text-[10px] uppercase tracking-wider font-semibold text-neutral-500 block">Rata-Rata Rating</span>
          <div className="flex items-center gap-2 mt-1">
            <span className="text-2xl font-serif font-bold text-luxury-charcoal">{avgRating}</span>
            <div className="flex text-amber-500">
              <Star className="w-4 h-4 fill-amber-400 stroke-amber-400" />
            </div>
          </div>
          <span className="text-[10px] text-neutral-400 mt-0.5 block">Dari skala 5.0 bintang</span>
        </div>

        <div className="bg-neutral-50 border border-neutral-200 p-4">
          <span className="text-[10px] uppercase tracking-wider font-semibold text-neutral-500 block">Kepuasan Bintang 5</span>
          <span className="text-2xl font-serif font-bold text-emerald-700 mt-1 block">
            {totalReviews > 0 ? `${Math.round((fiveStarCount / totalReviews) * 100)}%` : '100%'}
          </span>
          <span className="text-[10px] text-neutral-400 mt-0.5 block">{fiveStarCount} ulasan dengan rating sempurna</span>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-neutral-50 border border-neutral-200 p-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Cari ulasan berdasarkan nama konsumen, isi ulasan, atau kota..."
            className="w-full pl-9 pr-4 py-2 text-xs border border-neutral-300 bg-white focus:outline-none focus:border-luxury-gold"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-neutral-500" />
          <select
            value={ratingFilter}
            onChange={(e) => {
              setRatingFilter(e.target.value === 'all' ? 'all' : Number(e.target.value));
              setCurrentPage(1);
            }}
            aria-label="Filter Rating Bintang"
            className="text-xs border border-neutral-300 bg-white px-3 py-2 focus:outline-none focus:border-luxury-gold"
          >
            <option value="all">Semua Rating</option>
            <option value="5">Bintang 5 ★★★★★</option>
            <option value="4">Bintang 4 ★★★★☆</option>
            <option value="3">Bintang 3 ★★★☆☆</option>
            <option value="2">Bintang 2 ★★☆☆☆</option>
            <option value="1">Bintang 1 ★☆☆☆☆</option>
          </select>
        </div>
      </div>

      {/* Table of Reviews */}
      <div className="bg-white border border-neutral-200 overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="bg-neutral-100 text-neutral-600 border-b border-neutral-200">
              <th className="py-3 px-4 font-semibold uppercase tracking-wider text-[10px]">Konsumen</th>
              <th className="py-3 px-4 font-semibold uppercase tracking-wider text-[10px]">Produk / Sub</th>
              <th className="py-3 px-4 font-semibold uppercase tracking-wider text-[10px]">Rating</th>
              <th className="py-3 px-4 font-semibold uppercase tracking-wider text-[10px] w-1/3">Kutipan / Komentar</th>
              <th className="py-3 px-4 font-semibold uppercase tracking-wider text-[10px]">Tanggal</th>
              <th className="py-3 px-4 font-semibold uppercase tracking-wider text-[10px] text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {displayedReviews.length > 0 ? (
              displayedReviews.map((rev) => {
                const perfumeObj = perfumes.find(p => p.id === rev.perfumeId);
                const perfumeLabel = perfumeObj
                  ? `${perfumeObj.brand} - ${perfumeObj.name}`
                  : rev.perfumeId === 'general' || !rev.perfumeId
                  ? 'Wangik Parfumerie (Umum)'
                  : rev.perfumeId;

                return (
                  <tr key={rev.id} className="hover:bg-neutral-50/70 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-luxury-charcoal">{rev.customerName}</div>
                      <div className="text-[10px] text-neutral-400">{rev.location || 'Verified Buyer'}</div>
                      {rev.customerEmail && (
                        <div className="text-[10px] text-neutral-400">{rev.customerEmail}</div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className="font-medium text-neutral-700 block">{perfumeLabel}</span>
                      {rev.orderId && (
                        <span className="text-[9px] text-neutral-400 block font-mono">
                          ID: {rev.orderId}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1">
                        <div className="flex text-amber-500">
                          {Array.from({ length: rev.rating || 5 }).map((_, i) => (
                            <Star key={i} className="w-3.5 h-3.5 fill-amber-400 stroke-amber-400" />
                          ))}
                          {Array.from({ length: 5 - (rev.rating || 5) }).map((_, i) => (
                            <Star key={i} className="w-3.5 h-3.5 text-neutral-200 stroke-neutral-200" />
                          ))}
                        </div>
                        <span className="text-[11px] font-bold text-neutral-600 ml-1">{rev.rating}/5</span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <p className="text-neutral-600 italic font-serif text-[11px] line-clamp-3 leading-relaxed">
                        &ldquo;{rev.comment}&rdquo;
                      </p>
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap text-[10px] text-neutral-500">
                      {rev.createdAt
                        ? new Date(rev.createdAt).toLocaleDateString('id-ID', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric'
                          })
                        : '-'}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => handleOpenEdit(rev)}
                          className="p-1.5 text-neutral-600 hover:text-luxury-charcoal hover:bg-neutral-100 border border-neutral-200 transition-colors"
                          title="Edit Ulasan"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(rev.id, rev.customerName)}
                          className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 border border-red-200 transition-colors"
                          title="Hapus Ulasan"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={6} className="text-center py-12 text-neutral-400 italic">
                  Belum ada ulasan konsumen yang sesuai dengan pencarian.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {filteredReviews.length > 0 && (
        <PaginationControl
          currentPage={currentPage}
          pageSize={pageSize}
          totalItems={filteredReviews.length}
          onPageChange={setCurrentPage}
          onPageSizeChange={(size) => {
            setPageSize(size);
            setCurrentPage(1);
          }}
        />
      )}

      {/* Modal Add / Edit Review */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs">
          <div className="bg-white border border-neutral-200 max-w-lg w-full p-6 space-y-5 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
              <h3 className="font-serif text-lg font-bold text-luxury-charcoal">
                {editingReview ? 'Edit Ulasan Konsumen' : 'Tambah Ulasan Konsumen'}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1 text-neutral-400 hover:text-neutral-700 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-neutral-700 mb-1">
                  Nama Konsumen <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Contoh: Budi Pratama"
                  required
                  className="w-full px-3 py-2 border border-neutral-300 bg-white focus:outline-none focus:border-luxury-gold"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-neutral-700 mb-1">
                    Label Lokasi / Badge
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Contoh: Verified Buyer • Cirebon"
                    className="w-full px-3 py-2 border border-neutral-300 bg-white focus:outline-none focus:border-luxury-gold"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-neutral-700 mb-1">
                    Email Konsumen (Opsional)
                  </label>
                  <input
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="budi@gmail.com"
                    className="w-full px-3 py-2 border border-neutral-300 bg-white focus:outline-none focus:border-luxury-gold"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-neutral-700 mb-1">
                  Produk yang Diulas
                </label>
                <select
                  value={perfumeId}
                  onChange={(e) => setPerfumeId(e.target.value)}
                  className="w-full px-3 py-2 border border-neutral-300 bg-white focus:outline-none focus:border-luxury-gold"
                >
                  <option value="general">Wangik Signature / Butik Umum</option>
                  {perfumes.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.brand} - {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-neutral-700 mb-1">
                  Rating Bintang (1 - 5) <span className="text-red-500">*</span>
                </label>
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((starVal) => (
                      <button
                        type="button"
                        key={starVal}
                        onClick={() => setRating(starVal)}
                        className="p-1 text-amber-500 hover:scale-110 transition-transform"
                      >
                        <Star
                          className={`w-6 h-6 ${
                            starVal <= rating
                              ? 'fill-amber-400 stroke-amber-400'
                              : 'text-neutral-200 stroke-neutral-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                  <span className="font-bold text-sm text-neutral-700 ml-2">
                    {rating} dari 5 Bintang
                  </span>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-neutral-700 mb-1">
                  Isi Ulasan / Testimoni Konsumen <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={4}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Tulis ulasan jujur konsumen mengenai aroma, daya tahan parfum, atau layanan..."
                  required
                  className="w-full px-3 py-2 border border-neutral-300 bg-white focus:outline-none focus:border-luxury-gold font-sans leading-relaxed"
                />
                <div className="text-[10px] text-neutral-400 text-right mt-0.5">
                  {comment.length} karakter
                </div>
              </div>

              <div>
                <label className="block font-semibold text-neutral-700 mb-1">
                  Nomor Referensi Invoice / Pesanan
                </label>
                <input
                  type="text"
                  value={orderId}
                  onChange={(e) => setOrderId(e.target.value)}
                  placeholder="Contoh: WNGK-20260624-001"
                  className="w-full px-3 py-2 border border-neutral-300 bg-white focus:outline-none focus:border-luxury-gold font-mono text-xs"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  disabled={isSubmitting}
                  className="px-4 py-2 border border-neutral-300 text-neutral-700 hover:bg-neutral-50 transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 bg-luxury-charcoal hover:bg-neutral-800 text-white font-semibold uppercase tracking-wider transition-colors disabled:opacity-50"
                >
                  {isSubmitting ? 'Menyimpan...' : editingReview ? 'Simpan Perubahan' : 'Terbitkan Ulasan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
