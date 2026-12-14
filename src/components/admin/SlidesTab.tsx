import React, { useState } from 'react';
import {
  Plus,
  Edit,
  Trash2,
  X
} from 'lucide-react';
import { useCatalogStore } from '../../store';
import { PromoSlide } from '../../types';
import Swal from 'sweetalert2';
import { validateSlide } from '../../utils/validations';
import PaginationControl from './PaginationControl';

export default function SlidesTab() {
  const { promoSlides, addPromoSlide, updatePromoSlide, deletePromoSlide } = useCatalogStore();

  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [isSlideModalOpen, setIsSlideModalOpen] = useState(false);
  const [editingSlide, setEditingSlide] = useState<PromoSlide | null>(null);

  const [slideFormImage, setSlideFormImage] = useState('');
  const [slideFormTag, setSlideFormTag] = useState('PROMO EKSKLUSIF');
  const [slideFormIconType, setSlideFormIconType] = useState('Tag');
  const [slideFormTitle, setSlideFormTitle] = useState('');
  const [slideFormSubtitle, setSlideFormSubtitle] = useState('');
  const [slideFormExpiryDate, setSlideFormExpiryDate] = useState('');
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  const totalPages = Math.ceil(promoSlides.length / pageSize) || 1;
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * pageSize;
  const paginatedSlides = promoSlides.slice(startIndex, startIndex + pageSize);

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-neutral-100">
        <div>
          <h2 className="font-serif text-2xl font-bold text-luxury-charcoal">Master Banner & Promo</h2>
          <p className="text-xs text-neutral-400 font-sans mt-0.5">Kelola poster slide promo interaktif pada halaman depan secara dinamis.</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setEditingSlide(null);
              setSlideFormImage('');
              setSlideFormTag('PROMO EKSKLUSIF');
              setSlideFormIconType('Tag');
              setSlideFormTitle('');
              setSlideFormSubtitle('');
              setSlideFormExpiryDate('');
              setValidationErrors({});
              setIsSlideModalOpen(true);
            }}
            className="px-4 py-2 bg-luxury-charcoal hover:bg-neutral-800 text-white text-[10.5px] uppercase font-bold tracking-wider transition-all duration-300 flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Banner</span>
          </button>
        </div>
      </div>

      <div className="border border-neutral-200 bg-white p-6 space-y-4">
        <h3 className="font-serif text-base font-bold text-luxury-charcoal">Daftar Banner Promo ({promoSlides.length})</h3>
        <div className="overflow-x-auto border border-neutral-100">
          <table className="min-w-full divide-y divide-neutral-200 text-left text-xs font-sans">
            <thead className="bg-neutral-50 font-bold text-neutral-600">
              <tr>
                <th className="px-4 py-3">Visual</th>
                <th className="px-4 py-3">Tag / Lencana</th>
                <th className="px-4 py-3">Judul Promo</th>
                <th className="px-4 py-3">Sub-Judul</th>
                <th className="px-4 py-3">Tanggal Berakhir</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 text-neutral-600">
              {paginatedSlides.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-neutral-400 italic">Belum ada slide promo terdaftar.</td>
                </tr>
              ) : (
                paginatedSlides.map((slide) => (
                  <tr key={slide.id} className="hover:bg-neutral-50/50 transition-colors">
                    <td className="px-4 py-3">
                      <img src={slide.image} alt={slide.title} className="w-16 h-10 object-cover border border-neutral-200 p-0.5" referrerPolicy="no-referrer" />
                    </td>
                    <td className="px-4 py-3 font-mono font-bold text-neutral-500">
                      <span className="bg-amber-100 text-amber-800 border border-amber-200 px-2 py-0.5 text-[9px]">
                        {slide.tag}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-semibold text-neutral-800">{slide.title}</td>
                    <td className="px-4 py-3 text-neutral-500 truncate max-w-[150px]">{slide.subtitle}</td>
                    <td className="px-4 py-3">
                      {slide.expiryDate ? (
                        <div className="space-y-1">
                          <span className="font-mono text-[11px] font-semibold text-neutral-700 block">
                            {slide.expiryDate}
                          </span>
                          {(() => {
                            const expiry = new Date(slide.expiryDate);
                            expiry.setHours(23, 59, 59, 999);
                            const expired = new Date() > expiry;
                            return expired ? (
                              <span className="bg-red-100 text-red-800 border border-red-200 px-1.5 py-0.5 text-[8.5px] uppercase font-sans font-bold">
                                Kedaluwarsa
                              </span>
                            ) : (
                              <span className="bg-emerald-100 text-emerald-800 border border-emerald-200 px-1.5 py-0.5 text-[8.5px] uppercase font-sans font-bold">
                                Aktif
                              </span>
                            );
                          })()}
                        </div>
                      ) : (
                        <span className="text-neutral-400 text-xs italic">Tanpa Batas</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingSlide(slide);
                          setSlideFormImage(slide.image);
                          setSlideFormTag(slide.tag);
                          setSlideFormIconType(slide.iconType || 'Tag');
                          setSlideFormTitle(slide.title);
                          setSlideFormSubtitle(slide.subtitle);
                          setSlideFormExpiryDate(slide.expiryDate || '');
                          setValidationErrors({});
                          setIsSlideModalOpen(true);
                        }}
                        className="p-1 text-neutral-500 hover:text-luxury-charcoal hover:bg-neutral-100 border border-transparent hover:border-neutral-200 transition-all rounded-xs inline-block cursor-pointer"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const confirmResult = await Swal.fire({
                            title: 'Hapus Banner Promo?',
                            text: `Apakah Anda yakin ingin menghapus banner "${slide.title}"?`,
                            icon: 'warning',
                            showCancelButton: true,
                            confirmButtonColor: '#dc2626',
                            cancelButtonColor: '#737373',
                            confirmButtonText: 'Ya, Hapus!',
                            cancelButtonText: 'Batal'
                          });
                          if (confirmResult.isConfirmed) {
                            try {
                              await deletePromoSlide(slide.id);
                              Swal.fire({
                                icon: 'success',
                                title: 'Berhasil',
                                text: 'Banner promo berhasil dihapus.',
                                confirmButtonColor: '#171717'
                              });
                            } catch (err) {
                              console.error(err);
                            }
                          }
                        }}
                        className="p-1 text-red-500 hover:text-red-700 hover:bg-red-50 border border-transparent hover:border-red-100 transition-all rounded-xs inline-block cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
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
          totalItems={promoSlides.length}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
        />
      </div>

      {/* SLIDES MODAL */}
      {isSlideModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-white border border-neutral-200 shadow-xl max-w-lg w-full p-6 space-y-4 font-sans text-left">
            <div className="flex justify-between items-center pb-2 border-b border-neutral-150">
              <h3 className="font-serif text-lg font-bold text-luxury-charcoal">
                {editingSlide ? 'Edit Banner Promo' : 'Tambah Banner Promo Baru'}
              </h3>
              <button type="button" onClick={() => setIsSlideModalOpen(false)} className="text-neutral-400 hover:text-neutral-600 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 font-sans text-neutral-800">
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-neutral-500 mb-1 font-bold">Judul Promo (Title)</label>
                <input
                  type="text"
                  value={slideFormTitle}
                  onChange={(e) => setSlideFormTitle(e.target.value)}
                  placeholder="Contoh: Beli 1 Gratis 1 Varian Oud Wood"
                  className="w-full bg-white border border-neutral-200 px-3 py-2 text-xs focus:outline-hidden text-neutral-800"
                />
                {validationErrors.title && (
                  <p className="text-red-500 text-[10px] mt-1 font-semibold">{validationErrors.title}</p>
                )}
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-neutral-500 mb-1 font-bold">Sub-judul / Deskripsi Pendek</label>
                <input
                  type="text"
                  value={slideFormSubtitle}
                  onChange={(e) => setSlideFormSubtitle(e.target.value)}
                  placeholder="Contoh: Dapatkan gratis botol 50ml eksklusif setiap pembelian hari ini"
                  className="w-full bg-white border border-neutral-200 px-3 py-2 text-xs focus:outline-hidden text-neutral-800"
                />
                {validationErrors.subtitle && (
                  <p className="text-red-500 text-[10px] mt-1 font-semibold">{validationErrors.subtitle}</p>
                )}
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-neutral-500 mb-1 font-bold font-sans">Lencana / Badge Tag</label>
                  <input
                    type="text"
                    value={slideFormTag}
                    onChange={(e) => setSlideFormTag(e.target.value)}
                    placeholder="PROMO TERBATAS"
                    className="w-full bg-white border border-neutral-200 px-3 py-2 text-xs focus:outline-hidden text-neutral-800"
                  />
                  {validationErrors.tag && (
                    <p className="text-red-500 text-[10px] mt-1 font-semibold">{validationErrors.tag}</p>
                  )}
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-neutral-500 mb-1 font-bold">Icon Lencana (Lucide Type)</label>
                  <select
                    value={slideFormIconType}
                    onChange={(e) => setSlideFormIconType(e.target.value)}
                    className="w-full bg-white border border-neutral-200 px-3 py-2 text-xs focus:outline-hidden text-neutral-800"
                  >
                    <option value="Tag">Tag (Kupon Diskon)</option>
                    <option value="ShieldCheck">ShieldCheck (Jaminan Original)</option>
                    <option value="Clock">Clock (Waktu / Jam)</option>
                    <option value="Award">Award (Penghargaan)</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-neutral-500 mb-1 font-bold">URL Gambar Slide Promo (Foto)</label>
                <input
                  type="text"
                  value={slideFormImage}
                  onChange={(e) => setSlideFormImage(e.target.value)}
                  placeholder="Contoh: https://images.unsplash.com/..."
                  className="w-full bg-white border border-neutral-200 px-3 py-2 text-xs focus:outline-hidden font-mono text-neutral-800"
                />
                {validationErrors.image && (
                  <p className="text-red-500 text-[10px] mt-1 font-semibold">{validationErrors.image}</p>
                )}
                {slideFormImage && (
                  <div className="mt-2 text-center border border-neutral-200 p-1 bg-neutral-50">
                    <img src={slideFormImage} alt="Preview Slide" className="h-28 mx-auto object-cover" referrerPolicy="no-referrer" />
                  </div>
                )}
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-neutral-500 mb-1 font-bold">Tanggal Berakhir Promo (Opsional)</label>
                <input
                  type="date"
                  value={slideFormExpiryDate}
                  onChange={(e) => setSlideFormExpiryDate(e.target.value)}
                  className="w-full bg-white border border-neutral-200 px-3 py-2 text-xs focus:outline-hidden text-neutral-800 font-mono"
                />
                <span className="block text-[9px] text-neutral-400 mt-1">Jika diisi, promo otomatis disembunyikan dari halaman depan saat melewati tanggal tersebut. Kosongkan jika tanpa batas waktu.</span>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsSlideModalOpen(false)}
                  className="px-4 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-[10.5px] uppercase font-bold tracking-wider transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const validation = validateSlide({
                      title: slideFormTitle,
                      subtitle: slideFormSubtitle,
                      tag: slideFormTag,
                      image: slideFormImage,
                      iconType: slideFormIconType,
                      expiryDate: slideFormExpiryDate || null
                    });
                    if (!validation.isValid) {
                      setValidationErrors(validation.errors);
                      return;
                    }
                    setValidationErrors({});
                    try {
                      const payload = {
                        image: slideFormImage.trim(),
                        tag: slideFormTag.trim() || 'PROMO EKSKLUSIF',
                        iconType: slideFormIconType,
                        title: slideFormTitle.trim(),
                        subtitle: slideFormSubtitle.trim(),
                        expiryDate: slideFormExpiryDate.trim() || null
                      };
                      if (editingSlide) {
                        await updatePromoSlide(editingSlide.id, payload);
                        Swal.fire({
                          icon: 'success',
                          title: 'Berhasil',
                          text: 'Banner promo berhasil diperbarui!',
                          confirmButtonColor: '#171717'
                        });
                      } else {
                        await addPromoSlide(payload);
                        Swal.fire({
                          icon: 'success',
                          title: 'Berhasil',
                          text: 'Banner promo berhasil ditambahkan!',
                          confirmButtonColor: '#171717'
                        });
                      }
                      setIsSlideModalOpen(false);
                    } catch (err) {
                      console.error(err);
                    }
                  }}
                  className="px-4 py-2 bg-luxury-charcoal hover:bg-neutral-800 text-white text-[10.5px] uppercase font-bold tracking-wider transition-colors cursor-pointer"
                >
                  Simpan
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
