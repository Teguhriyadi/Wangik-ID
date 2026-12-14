import { Star, ShoppingCart, Eye, AlertCircle } from 'lucide-react';
import { Perfume } from '../types';

interface PerfumeCardProps {
  key?: string;
  perfume: Perfume;
  onViewDetail: (perfume: Perfume) => void;
  onAddToCart: (perfume: Perfume, size: string) => void;
}

export default function PerfumeCard({ perfume, onViewDetail, onAddToCart }: PerfumeCardProps) {
  // Format rupiah
  const formatRupiah = (value: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value);
  };

  return (
    <div className="group relative bg-white border border-neutral-100 shadow-xs hover:shadow-lg transition-all duration-300 flex flex-col h-full rounded-none overflow-hidden">
      
      {/* Category / Gender Badge overlay */}
      <div className="absolute top-3 left-3 z-10 flex flex-col gap-1.5 pointer-events-none">
        <span className="bg-luxury-charcoal text-white text-[9px] font-sans font-semibold uppercase tracking-widest px-2.5 py-0.5 shadow-sm">
          {perfume.category}
        </span>
        <span className="bg-white/90 border border-neutral-200 text-neutral-600 text-[8px] font-sans font-semibold uppercase tracking-wider px-2 py-0.5 shadow-xs">
          {perfume.gender}
        </span>
      </div>

      {/* Image container with hover zoom */}
      <div className="relative aspect-square w-full overflow-hidden bg-neutral-50 border-b border-neutral-100">
        <img
          src={perfume.image}
          alt={perfume.name}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          referrerPolicy="no-referrer"
        />
        
        {/* Quick View overlay */}
        <div className="absolute inset-0 bg-black/30 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-3">
          <button
            onClick={() => onViewDetail(perfume)}
            className="p-2.5 bg-white text-luxury-charcoal hover:bg-luxury-gold hover:text-white transition-all duration-300 shadow-md flex items-center justify-center"
            title="Lihat Detail Scent"
          >
            <Eye className="w-4 h-4" />
          </button>
          
          {perfume.stock > 0 && (
            <button
              onClick={() => onAddToCart(perfume, perfume.size)}
              className="p-2.5 bg-white text-luxury-charcoal hover:bg-luxury-gold hover:text-white transition-all duration-300 shadow-md flex items-center justify-center"
              title="Tambah Langsung ke Keranjang"
            >
              <ShoppingCart className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Card Info Content */}
      <div className="p-3 sm:p-5 flex-1 flex flex-col">
        {/* Brand and Rating Row */}
        <div className="flex items-center justify-between mb-1 gap-1">
          <span className="text-[9px] sm:text-[10px] uppercase tracking-widest text-luxury-gold-dark font-sans font-bold truncate">
            {perfume.brand}
          </span>
          <div className="flex items-center space-x-0.5 flex-shrink-0">
            <Star className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-amber-400 text-amber-400" />
            <span className="text-[9px] sm:text-[10px] font-sans font-semibold text-neutral-600">
              {perfume.rating.toFixed(1)}
            </span>
          </div>
        </div>

        {/* Perfume Name */}
        <h3 className="font-serif text-xs sm:text-base md:text-lg font-bold text-luxury-charcoal group-hover:text-luxury-gold-dark transition-colors duration-300 line-clamp-1 mb-0.5 sm:mb-1">
          {perfume.name}
        </h3>

        {/* Aroma Notes Preview */}
        <div className="mt-0.5 mb-2 sm:mb-3 text-[9px] sm:text-[10.5px] text-neutral-500 font-sans line-clamp-1 italic">
          Aroma: {
            perfume.aromaNotes && perfume.aromaNotes.length > 0
              ? perfume.aromaNotes.join(' • ')
              : [perfume.notes?.top, perfume.notes?.middle, perfume.notes?.base].filter(Boolean).join(' • ') || perfume.category
          }
        </div>

        {/* Price and Stock Indicator */}
        <div className="mt-auto pt-2 sm:pt-3 border-t border-neutral-100 flex items-end justify-between gap-1">
          <div className="flex flex-col min-w-0">
            <span className="text-[8px] sm:text-[9px] uppercase tracking-wider text-neutral-400 font-sans">Harga ({perfume.size})</span>
            <span className="text-xs sm:text-sm font-semibold text-luxury-charcoal font-sans truncate">
              {formatRupiah(perfume.price)}
            </span>
          </div>

          <div className="flex-shrink-0">
            {perfume.stock <= 0 ? (
              <span className="text-[8px] sm:text-[9px] uppercase tracking-wider font-semibold text-red-500 bg-red-50 px-1.5 sm:px-2 py-0.5 sm:py-1 flex items-center gap-0.5">
                Habis
              </span>
            ) : perfume.stock <= 5 ? (
              <span className="text-[8px] sm:text-[9px] uppercase tracking-wider font-semibold text-amber-600 bg-amber-50 px-1.5 sm:px-2 py-0.5 sm:py-1 flex items-center gap-0.5 animate-pulse">
                <AlertCircle className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                Sisa {perfume.stock}
              </span>
            ) : (
              <span className="text-[8px] sm:text-[9px] uppercase tracking-wider text-neutral-500 bg-neutral-50 px-1.5 sm:px-2 py-0.5 sm:py-1">
                Stok {perfume.stock}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Button (Desktop/Mobile adaptive trigger) */}
      <div className="px-3 pb-3 sm:px-5 sm:pb-5 pt-0">
        <button
          id={`add-to-cart-card-${perfume.id}`}
          onClick={() => {
            if (perfume.stock > 0) {
              onAddToCart(perfume, perfume.size);
            } else {
              onViewDetail(perfume);
            }
          }}
          disabled={perfume.stock <= 0}
          className={`w-full py-2 sm:py-2.5 px-1.5 text-[9px] sm:text-[10px] font-sans font-semibold uppercase tracking-wider sm:tracking-widest transition-all duration-300 flex items-center justify-center space-x-1 sm:space-x-1.5 ${
            perfume.stock <= 0
              ? 'bg-neutral-100 text-neutral-400 cursor-not-allowed border border-neutral-100'
              : 'bg-transparent border border-luxury-charcoal hover:bg-luxury-charcoal hover:text-white text-luxury-charcoal'
          }`}
        >
          {perfume.stock <= 0 ? (
            <span>Stok Habis</span>
          ) : (
            <>
              <ShoppingCart className="w-3 h-3 sm:w-3.5 sm:h-3.5 flex-shrink-0" />
              <span className="hidden sm:inline">Tambah Keranjang</span>
              <span className="inline sm:hidden">+ Keranjang</span>
            </>
          )}
        </button>
      </div>

    </div>
  );
}
