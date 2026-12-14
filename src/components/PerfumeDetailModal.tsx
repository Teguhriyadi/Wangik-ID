import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Star, ShoppingBag, Wind, Layers, Check } from 'lucide-react';
import { Perfume } from '../types';

interface PerfumeDetailModalProps {
  perfume: Perfume | null;
  isOpen: boolean;
  onClose: () => void;
  onAddToCart: (perfume: Perfume, size: '50ml' | '100ml', customPrice?: number) => void;
}

export default function PerfumeDetailModal({ perfume, isOpen, onClose, onAddToCart }: PerfumeDetailModalProps) {
  const [selectedSize, setSelectedSize] = useState<'50ml' | '100ml'>('100ml');
  const [isAdded, setIsAdded] = useState(false);

  // Lock background body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  // Set default size based on perfume's default size when model opens
  useEffect(() => {
    if (perfume) {
      setSelectedSize(perfume.size);
      setIsAdded(false);
    }
  }, [perfume]);

  if (!perfume) return null;

  // Calculate dynamic price based on size
  // If base perfume is 100ml and user selects 50ml, let's discount it by 30%
  // If base perfume is 50ml and user selects 100ml, let's markup by 40%
  const getPriceForSize = () => {
    if (perfume.size === selectedSize) {
      return perfume.price;
    }
    if (perfume.size === '100ml' && selectedSize === '50ml') {
      return Math.round(perfume.price * 0.7); // 30% off
    }
    if (perfume.size === '50ml' && selectedSize === '100ml') {
      return Math.round(perfume.price * 1.4); // 40% more
    }
    return perfume.price;
  };

  const currentPrice = getPriceForSize();

  const handleAddToCart = () => {
    onAddToCart(perfume, selectedSize, currentPrice);
    setIsAdded(true);
    setTimeout(() => {
      setIsAdded(false);
      onClose();
    }, 1200);
  };

  const formatRupiah = (value: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div id="perfume-detail-overlay" className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-xs"
          />

          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 20 }}
            transition={{ type: 'spring', duration: 0.5 }}
            className="relative z-10 w-full max-w-3xl overflow-hidden bg-luxury-cream border border-luxury-gold/20 shadow-2xl rounded-none flex flex-col max-h-[90vh]"
          >
            {/* Header Modal with Close Button */}
            <div className="bg-white border-b border-neutral-150 px-4 sm:px-6 py-3 flex items-center justify-between z-20 flex-shrink-0 shadow-xs">
              <div className="flex flex-col min-w-0 pr-2">
                <span className="text-[9px] sm:text-[10px] uppercase tracking-widest text-luxury-gold-dark font-sans font-bold">
                  {perfume.brand}
                </span>
                <h3 className="text-sm sm:text-base font-serif font-bold text-luxury-charcoal leading-tight line-clamp-1">
                  {perfume.name}
                </h3>
              </div>
              <button
                id="close-detail-modal"
                onClick={onClose}
                className="p-1.5 sm:px-3 sm:py-1.5 bg-neutral-100 hover:bg-luxury-charcoal hover:text-white text-luxury-charcoal transition-all border border-neutral-200 flex items-center space-x-1.5 text-[11px] font-sans font-semibold uppercase tracking-wider flex-shrink-0 ml-2"
                aria-label="Tutup Detail Produk"
              >
                <span className="hidden sm:inline">Tutup</span>
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body Content Grid */}
            <div className="overflow-y-auto grid grid-cols-1 md:grid-cols-12 flex-1">
              {/* Column Left: High-Res Clean Full-Bleed Image (md: col-span-5) */}
              <div className="md:col-span-5 relative bg-neutral-100 border-b md:border-b-0 md:border-r border-neutral-100 aspect-square md:aspect-auto md:h-full overflow-hidden min-h-[280px] sm:min-h-[320px]">
                <img
                  src={perfume.image}
                  alt={perfume.name}
                  className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                  referrerPolicy="no-referrer"
                />
                <span className="absolute top-3 left-3 bg-luxury-charcoal/80 backdrop-blur-xs text-white text-[8px] sm:text-[9px] font-mono uppercase tracking-widest px-2.5 py-1 shadow-sm">
                  {perfume.category}
                </span>
              </div>

              {/* Column Right: Details (md: col-span-7) */}
              <div className="md:col-span-7 p-5 sm:p-8 flex flex-col justify-between">
              
              <div>
                {/* Brand & Scent Category */}
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs uppercase tracking-widest text-luxury-gold-dark font-sans font-bold">
                    {perfume.brand}
                  </span>
                  <div className="flex items-center space-x-1 bg-amber-50 px-2.5 py-0.5 border border-amber-200">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    <span className="text-xs font-sans font-bold text-amber-800">
                      {perfume.rating.toFixed(1)} / 5.0
                    </span>
                  </div>
                </div>

                {/* Name */}
                <h2 className="font-serif text-2xl sm:text-3xl font-bold text-luxury-charcoal mb-3">
                  {perfume.name}
                </h2>

                {/* Gender Tag & Scent family */}
                <div className="flex flex-wrap gap-2 mb-4">
                  <span className="text-[10px] uppercase tracking-widest text-neutral-500 bg-neutral-100 px-3 py-1 font-semibold">
                    {perfume.category} Family
                  </span>
                  <span className="text-[10px] uppercase tracking-widest text-neutral-500 bg-neutral-100 px-3 py-1 font-semibold">
                    Untuk {perfume.gender === 'Unisex' ? 'Semua (Unisex)' : perfume.gender === 'Men' ? 'Pria' : 'Wanita'}
                  </span>
                </div>

                {/* Description */}
                <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed font-sans mb-6">
                  {perfume.description}
                </p>

                {/* Olfactory Notes Pyramid (Bespoke/Craft detail) */}
                <div className="bg-luxury-stone/50 border border-neutral-100 p-4 mb-6">
                  <span className="block text-[10px] uppercase tracking-widest text-neutral-400 font-bold mb-3 font-sans">
                    Piramida Olfaktori (Aroma Notes)
                  </span>
                  {perfume.aromaNotes && perfume.aromaNotes.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {perfume.aromaNotes.map((aroma, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center text-xs font-sans px-3 py-1.5 bg-white text-luxury-charcoal border border-luxury-gold/30 shadow-2xs"
                        >
                          <span className="font-medium">{aroma}</span>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <div className="space-y-3.5">
                      {/* Top Note */}
                      {perfume.notes?.top && (
                        <div className="flex items-start space-x-3">
                          <div className="mt-0.5 p-1 bg-white text-luxury-gold border border-luxury-gold/20">
                            <Wind className="w-3.5 h-3.5" />
                          </div>
                          <div>
                            <span className="block text-[10px] uppercase tracking-widest text-luxury-gold-dark font-bold">
                              Top Notes (Kesan Pertama)
                            </span>
                            <span className="text-xs text-neutral-600 font-sans">{perfume.notes.top}</span>
                          </div>
                        </div>
                      )}
                      {/* Middle Note */}
                      {perfume.notes?.middle && (
                        <div className="flex items-start space-x-3">
                          <div className="mt-0.5 p-1 bg-white text-luxury-gold border border-luxury-gold/20">
                            <Layers className="w-3.5 h-3.5" />
                          </div>
                          <div>
                            <span className="block text-[10px] uppercase tracking-widest text-luxury-gold-dark font-bold">
                              Middle Notes (Karakter Utama)
                            </span>
                            <span className="text-xs text-neutral-600 font-sans">{perfume.notes.middle}</span>
                          </div>
                        </div>
                      )}
                      {/* Base Note */}
                      {perfume.notes?.base && (
                        <div className="flex items-start space-x-3">
                          <div className="mt-0.5 p-1 bg-white text-luxury-gold border border-luxury-gold/20">
                            <Layers className="w-3.5 h-3.5 rotate-180" />
                          </div>
                          <div>
                            <span className="block text-[10px] uppercase tracking-widest text-luxury-gold-dark font-bold">
                              Base Notes (Jejak Aroma Akhir)
                            </span>
                            <span className="text-xs text-neutral-600 font-sans">{perfume.notes.base}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* Sizing Toggle */}
                <div className="mb-6">
                  <span className="block text-[10px] uppercase tracking-widest text-neutral-400 font-bold mb-2 font-sans">
                    Pilih Ukuran (Size)
                  </span>
                  <div className="flex space-x-3">
                    <button
                      id="select-size-50"
                      onClick={() => setSelectedSize('50ml')}
                      className={`px-5 py-2.5 text-xs font-semibold tracking-wider uppercase border transition-all duration-300 ${
                        selectedSize === '50ml'
                          ? 'border-luxury-charcoal bg-luxury-charcoal text-white'
                          : 'border-neutral-200 bg-white hover:border-neutral-400 text-neutral-700'
                      }`}
                    >
                      50 ml
                    </button>
                    <button
                      id="select-size-100"
                      onClick={() => setSelectedSize('100ml')}
                      className={`px-5 py-2.5 text-xs font-semibold tracking-wider uppercase border transition-all duration-300 ${
                        selectedSize === '100ml'
                          ? 'border-luxury-charcoal bg-luxury-charcoal text-white'
                          : 'border-neutral-200 bg-white hover:border-neutral-400 text-neutral-700'
                      }`}
                    >
                      100 ml
                    </button>
                  </div>
                </div>

              </div>

              {/* Price & Cart Actions Row */}
              <div className="pt-3 sm:pt-4 border-t border-neutral-100 flex items-center justify-between gap-2">
                <div>
                  <span className="block text-[9px] sm:text-[10px] uppercase tracking-wider text-neutral-400 font-sans">
                    Total Harga ({selectedSize})
                  </span>
                  <span className="text-base sm:text-2xl font-bold text-luxury-charcoal font-sans">
                    {formatRupiah(currentPrice)}
                  </span>
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    id="add-to-cart-modal-btn"
                    onClick={handleAddToCart}
                    disabled={perfume.stock <= 0 || isAdded}
                    className={`px-3.5 sm:px-6 py-2.5 sm:py-3.5 text-[10px] sm:text-xs font-sans font-bold uppercase tracking-wider sm:tracking-widest shadow-xs sm:shadow-md transition-all duration-300 flex items-center space-x-1.5 sm:space-x-2 ${
                      perfume.stock <= 0
                        ? 'bg-neutral-100 text-neutral-400 cursor-not-allowed border border-neutral-100'
                        : isAdded
                        ? 'bg-emerald-600 text-white'
                        : 'bg-luxury-charcoal hover:bg-neutral-800 text-white'
                    }`}
                  >
                    {isAdded ? (
                      <>
                        <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4 flex-shrink-0" />
                        <span>Berhasil Ditambahkan</span>
                      </>
                    ) : perfume.stock <= 0 ? (
                      <span>Stok Habis</span>
                    ) : (
                      <>
                        <ShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4 flex-shrink-0" />
                        <span className="hidden sm:inline">Masukkan Keranjang</span>
                        <span className="inline sm:hidden">+ Keranjang</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

            </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
