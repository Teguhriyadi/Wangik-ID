import { useState, useRef } from 'react';
import { motion } from 'motion/react';
import { TrendingUp, ChevronLeft, ChevronRight } from 'lucide-react';
import { Perfume } from '../types';
import PerfumeCard from './PerfumeCard';

interface BestSellersProps {
  perfumes: Perfume[];
  onViewDetail: (perfume: Perfume) => void;
  onAddToCart: (perfume: Perfume, size: string) => void;
}

export default function BestSellers({ perfumes, onViewDetail, onAddToCart }: BestSellersProps) {
  const [activePage, setActivePage] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Sort perfumes by sales count (descending) and get top 8 items
  const bestSellers = [...perfumes]
    .filter(p => p.salesCount > 0)
    .sort((a, b) => b.salesCount - a.salesCount)
    .slice(0, 8);

  // If there are no sales count, fall back to highest ratings
  const displayedPerfumes = bestSellers.length > 0 
    ? bestSellers 
    : [...perfumes].sort((a, b) => b.rating - a.rating).slice(0, 8);

  // 4 items per page on mobile
  const totalPages = Math.ceil(displayedPerfumes.length / 4);

  if (!displayedPerfumes || displayedPerfumes.length === 0) {
    return null;
  }

  const handleScroll = () => {
    if (!scrollRef.current) return;
    const { scrollLeft, clientWidth } = scrollRef.current;
    if (clientWidth > 0) {
      const page = Math.round(scrollLeft / clientWidth);
      setActivePage(page);
    }
  };

  const scrollToPage = (pageIdx: number) => {
    if (!scrollRef.current) return;
    const targetLeft = pageIdx * scrollRef.current.clientWidth;
    scrollRef.current.scrollTo({ left: targetLeft, behavior: 'smooth' });
    setActivePage(pageIdx);
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-100px" }}
      transition={{ duration: 0.8 }}
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-b border-neutral-100"
    >
      <div className="text-center max-w-2xl mx-auto mb-10 space-y-2">
        <div className="inline-flex items-center gap-1.5 bg-luxury-gold/10 border border-luxury-gold/20 px-3 py-1">
          <TrendingUp className="w-3.5 h-3.5 text-luxury-gold-dark animate-bounce" />
          <span className="text-[10px] font-mono tracking-widest text-luxury-gold-dark uppercase font-bold">
            BEST-SELLER SIGNATURES
          </span>
        </div>
        <h2 className="font-serif text-3xl font-bold text-luxury-charcoal">
          Paling Laris & Sering Dibeli
        </h2>
        <p className="text-xs text-neutral-400 font-sans">
          Aroma favorit pelanggan dengan kharisma memikat yang paling sering dicari dan cepat habis.
        </p>
      </div>

      {/* MOBILE VIEW: Swipeable pages of 4 items each (2x2 grid) with pagination */}
      <div className="block sm:hidden w-full max-w-full overflow-hidden">
        <div 
          ref={scrollRef}
          onScroll={handleScroll}
          className="flex overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar space-x-4 w-full max-w-full overscroll-x-contain"
        >
          {Array.from({ length: totalPages }).map((_, pageIdx) => {
            const pageItems = displayedPerfumes.slice(pageIdx * 4, pageIdx * 4 + 4);
            return (
              <div 
                key={`bestseller-page-${pageIdx}`}
                className="w-full flex-shrink-0 snap-start grid grid-cols-2 gap-3"
              >
                {pageItems.map((perfume) => (
                  <div key={`bestseller-mob-${perfume.id}`} className="relative group flex flex-col">
                    {/* Hot Best Seller Label */}
                    <div className="absolute top-2 right-2 z-20 pointer-events-none">
                      <span className="bg-red-500 text-white text-[7.5px] font-mono font-bold uppercase tracking-wider px-1.5 py-0.5 shadow-xs">
                        LARIS
                      </span>
                    </div>
                    
                    <PerfumeCard
                      perfume={perfume}
                      onViewDetail={onViewDetail}
                      onAddToCart={onAddToCart}
                    />
                  </div>
                ))}
              </div>
            );
          })}
        </div>

        {/* Mobile Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-6 px-2 font-sans">
            <div className="text-[10px] font-mono font-bold text-neutral-500 uppercase tracking-wider">
              Halaman <span className="text-luxury-gold-dark font-extrabold">{activePage + 1}</span> dari {totalPages} ({displayedPerfumes.length} produk)
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={() => scrollToPage(Math.max(0, activePage - 1))}
                disabled={activePage === 0}
                className="p-1.5 border border-neutral-200 bg-white text-luxury-charcoal disabled:opacity-30 disabled:cursor-not-allowed hover:bg-neutral-50 transition-all shadow-xs"
                aria-label="Halaman Sebelumnya"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>

              <div className="flex items-center space-x-1">
                {Array.from({ length: totalPages }).map((_, idx) => (
                  <button
                    key={`bestseller-dot-${idx}`}
                    onClick={() => scrollToPage(idx)}
                    className={`h-1 transition-all duration-300 ${
                      idx === activePage 
                        ? 'w-5 bg-luxury-gold' 
                        : 'w-1.5 bg-neutral-200 hover:bg-neutral-300'
                    }`}
                    aria-label={`Ke Halaman ${idx + 1}`}
                  />
                ))}
              </div>

              <button
                onClick={() => scrollToPage(Math.min(totalPages - 1, activePage + 1))}
                disabled={activePage === totalPages - 1}
                className="p-1.5 border border-neutral-200 bg-white text-luxury-charcoal disabled:opacity-30 disabled:cursor-not-allowed hover:bg-neutral-50 transition-all shadow-xs"
                aria-label="Halaman Selanjutnya"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* DESKTOP VIEW: Standard Responsive Grid */}
      <div className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {displayedPerfumes.map((perfume) => (
          <div key={`bestseller-dt-${perfume.id}`} className="relative group flex flex-col">
            {/* Hot Best Seller Label */}
            <div className="absolute top-2 right-2 z-20 pointer-events-none">
              <span className="bg-red-500 text-white text-[8px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 shadow-xs">
                LARIS
              </span>
            </div>
            
            <PerfumeCard
              perfume={perfume}
              onViewDetail={onViewDetail}
              onAddToCart={onAddToCart}
            />
          </div>
        ))}
      </div>
    </motion.section>
  );
}

