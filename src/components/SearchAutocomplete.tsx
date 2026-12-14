import React, { useState, useRef, useEffect } from 'react';
import { Search, X, ArrowRight, Package, Tag, Wind } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Perfume } from '../types';

interface SearchAutocompleteProps {
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  perfumes: Perfume[];
  onSelectPerfume?: (perfume: Perfume) => void;
  onSearchSubmit?: () => void;
  placeholder?: string;
  idPrefix?: string;
  className?: string;
}

export default function SearchAutocomplete({
  searchQuery,
  setSearchQuery,
  perfumes = [],
  onSelectPerfume,
  onSearchSubmit,
  placeholder = 'Cari keharuman impianmu (e.g. Tom Ford, Oud, Rose)...',
  idPrefix = 'desktop-search',
  className = ''
}: SearchAutocompleteProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState<number>(-1);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const formatRupiah = (value: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value);
  };

  const cleanQuery = searchQuery.trim().toLowerCase();

  // Filter matching perfumes
  const matchingPerfumes = perfumes.filter((p) => {
    if (!cleanQuery) return false;
    const nameMatch = p.name.toLowerCase().includes(cleanQuery);
    const brandMatch = p.brand.toLowerCase().includes(cleanQuery);
    const categoryMatch = p.category?.toLowerCase().includes(cleanQuery);
    const aromaMatch = p.aromaNotes && Array.isArray(p.aromaNotes)
      ? p.aromaNotes.some(a => a.toLowerCase().includes(cleanQuery))
      : false;
    const topMatch = p.notes?.top?.toLowerCase().includes(cleanQuery);
    const middleMatch = p.notes?.middle?.toLowerCase().includes(cleanQuery);
    const baseMatch = p.notes?.base?.toLowerCase().includes(cleanQuery);

    return nameMatch || brandMatch || categoryMatch || aromaMatch || topMatch || middleMatch || baseMatch;
  });

  // Display suggestions (show up to 15 items in scrollable list)
  const displaySuggestions = matchingPerfumes.slice(0, 15);

  // Fallback / popular suggestions when query is empty but input focused
  const popularPerfumes = perfumes.slice(0, 6);

  // Quick categories and aromas that match
  const matchingAromas = Array.from(
    new Set(
      perfumes
        .flatMap((p) => p.aromaNotes || [])
        .filter((a) => cleanQuery && a.toLowerCase().includes(cleanQuery))
    )
  ).slice(0, 4);

  const matchingCategories = Array.from(
    new Set(
      perfumes
        .map((p) => p.category)
        .filter((c) => Boolean(c) && cleanQuery && c.toLowerCase().includes(cleanQuery))
    )
  ).slice(0, 3);

  // Helper to highlight matching text
  const highlightMatch = (text: string, query: string) => {
    if (!query) return text;
    const index = text.toLowerCase().indexOf(query.toLowerCase());
    if (index === -1) return text;

    const before = text.substring(0, index);
    const match = text.substring(index, index + query.length);
    const after = text.substring(index + query.length);

    return (
      <>
        {before}
        <span className="bg-amber-100 text-amber-950 font-bold px-0.5 rounded-xs border-b border-amber-400">
          {match}
        </span>
        {after}
      </>
    );
  };

  const handleSelectProduct = (perfume: Perfume) => {
    setSearchQuery(perfume.name);
    setIsOpen(false);
    if (onSelectPerfume) {
      onSelectPerfume(perfume);
    } else if (onSearchSubmit) {
      onSearchSubmit();
    }
  };

  const handleApplyKeyword = (keyword: string) => {
    setSearchQuery(keyword);
    setIsOpen(false);
    if (onSearchSubmit) {
      onSearchSubmit();
    }
  };

  const handleSubmitAll = () => {
    setIsOpen(false);
    if (onSearchSubmit) {
      onSearchSubmit();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'Enter') {
        setIsOpen(true);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev < displaySuggestions.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev > 0 ? prev - 1 : displaySuggestions.length - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (activeIndex >= 0 && activeIndex < displaySuggestions.length) {
        handleSelectProduct(displaySuggestions[activeIndex]);
      } else {
        handleSubmitAll();
      }
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  return (
    <div ref={wrapperRef} className={`relative w-full ${className}`}>
      {/* Search Input Bar */}
      <div className="relative w-full">
        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-neutral-400">
          <Search className="h-4 w-4" />
        </div>
        <input
          ref={inputRef}
          id={`${idPrefix}-input`}
          type="text"
          placeholder={placeholder}
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setIsOpen(true);
            setActiveIndex(-1);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          autoComplete="off"
          className="w-full bg-luxury-stone/50 hover:bg-white focus:bg-white border border-neutral-200 focus:border-luxury-gold py-2.5 pl-10 pr-9 text-xs font-sans tracking-wide text-luxury-charcoal placeholder-neutral-400 transition-all duration-200 focus:outline-hidden shadow-2xs"
        />

        {searchQuery && (
          <button
            type="button"
            id={`${idPrefix}-clear-btn`}
            onClick={() => {
              setSearchQuery('');
              inputRef.current?.focus();
            }}
            className="absolute inset-y-0 right-0 pr-3 flex items-center text-neutral-400 hover:text-neutral-700 transition-colors"
            title="Hapus pencarian"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Auto-Suggest Dropdown Popup */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            transition={{ duration: 0.15 }}
            className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-neutral-200/90 shadow-2xl z-50 overflow-hidden font-sans text-luxury-charcoal max-h-[80vh] flex flex-col"
          >
            {/* When user has typed query */}
            {cleanQuery ? (
              <div className="flex flex-col max-h-[75vh]">
                {/* Quick matching Category or Aroma Chips */}
                {(matchingCategories.length > 0 || matchingAromas.length > 0) && (
                  <div className="p-3 bg-neutral-50/80 border-b border-neutral-100 flex flex-wrap items-center gap-1.5 flex-shrink-0">
                    <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider mr-1">
                      Kategori & Aroma Terkait:
                    </span>
                    {matchingCategories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => handleApplyKeyword(cat)}
                        className="inline-flex items-center gap-1 text-[10px] bg-white border border-neutral-200 text-neutral-700 px-2 py-0.5 hover:border-luxury-gold hover:text-luxury-gold-dark font-medium transition-colors"
                      >
                        <Tag className="w-2.5 h-2.5 text-luxury-gold" />
                        <span>{cat}</span>
                      </button>
                    ))}
                    {matchingAromas.map((aroma) => (
                      <button
                        key={aroma}
                        type="button"
                        onClick={() => handleApplyKeyword(aroma)}
                        className="inline-flex items-center gap-1 text-[10px] bg-white border border-neutral-200 text-neutral-700 px-2 py-0.5 hover:border-luxury-gold hover:text-luxury-gold-dark font-medium transition-colors"
                      >
                        <Wind className="w-2.5 h-2.5 text-amber-600" />
                        <span>{aroma}</span>
                      </button>
                    ))}
                  </div>
                )}

                {/* Suggestions List */}
                {displaySuggestions.length > 0 ? (
                  <div className="flex flex-col flex-1 min-h-0">
                    <div className="px-3.5 py-1.5 flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-neutral-400 border-b border-neutral-100 flex-shrink-0 bg-neutral-50/50">
                      <span>Rekomendasi Parfum ({matchingPerfumes.length})</span>
                      <span className="text-[9px] text-neutral-400 font-normal">Tekan Enter untuk melihat semua</span>
                    </div>

                    {/* Scrollable products list */}
                    <div className="divide-y divide-neutral-100 overflow-y-auto max-h-64 sm:max-h-80 overscroll-contain">
                      {displaySuggestions.map((perfume, idx) => (
                        <div
                          key={perfume.id}
                          id={`${idPrefix}-suggest-item-${idx}`}
                          onClick={() => handleSelectProduct(perfume)}
                          onMouseEnter={() => setActiveIndex(idx)}
                          className={`flex items-center justify-between p-3 cursor-pointer transition-colors ${
                            activeIndex === idx
                              ? 'bg-luxury-stone/80 text-luxury-charcoal'
                              : 'hover:bg-neutral-50/80 text-neutral-800'
                          }`}
                        >
                          <div className="flex items-center space-x-3 min-w-0 flex-1 pr-3">
                            <div className="w-11 h-11 bg-neutral-100 border border-neutral-200 flex-shrink-0 overflow-hidden">
                              <img
                                src={perfume.image}
                                alt={perfume.name}
                                className="w-full h-full object-cover"
                                referrerPolicy="no-referrer"
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <span className="text-[9px] uppercase tracking-widest text-luxury-gold-dark font-bold truncate">
                                  {highlightMatch(perfume.brand, searchQuery)}
                                </span>
                                {perfume.category && (
                                  <span className="text-[8.5px] bg-neutral-100 text-neutral-600 px-1 py-0.2 rounded-2xs font-medium">
                                    {perfume.category}
                                  </span>
                                )}
                              </div>
                              <h4 className="font-serif text-xs font-bold text-luxury-charcoal truncate">
                                {highlightMatch(perfume.name, searchQuery)}
                              </h4>
                              {perfume.aromaNotes && perfume.aromaNotes.length > 0 && (
                                <p className="text-[9.5px] text-neutral-400 truncate italic">
                                  {perfume.aromaNotes.join(', ')}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="text-right flex-shrink-0">
                            <span className="block text-xs font-bold text-luxury-charcoal">
                              {formatRupiah(perfume.price)}
                            </span>
                            <span className={`text-[9px] font-medium ${perfume.stock > 0 ? 'text-emerald-600' : 'text-rose-500'}`}>
                              {perfume.stock > 0 ? `Tersedia (${perfume.stock})` : 'Habis'}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Bottom Action */}
                    <button
                      type="button"
                      onClick={handleSubmitAll}
                      className="w-full py-2.5 px-4 bg-neutral-50 hover:bg-luxury-stone border-t border-neutral-200 text-xs font-semibold text-luxury-charcoal flex items-center justify-between transition-colors flex-shrink-0"
                    >
                      <span className="flex items-center gap-1.5">
                        <Package className="w-3.5 h-3.5 text-luxury-gold" />
                        <span>Lihat Semua ({matchingPerfumes.length}) Hasil untuk "{searchQuery}"</span>
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-luxury-gold" />
                    </button>
                  </div>
                ) : (
                  <div className="p-6 text-center space-y-3">
                    <p className="text-xs text-neutral-500">
                      Tidak ditemukan parfum dengan kata kunci <span className="font-bold text-luxury-charcoal">"{searchQuery}"</span>
                    </p>
                    <p className="text-[11px] text-neutral-400">
                      Coba cari berdasarkan nama brand (e.g. Dior, Tom Ford), jenis aroma (e.g. Vanilla, Oud), atau kategori.
                    </p>
                  </div>
                )}
              </div>
            ) : (
              /* When input is focused but empty */
              <div className="p-4 space-y-3 overflow-y-auto max-h-72">
                <div>
                  <div className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider mb-2">
                    <span>Pencarian Populer</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {['Tom Ford', 'Oud', 'Vanilla', 'Floral', 'Citrus', 'Sauvage', 'Baccarat'].map((keyword) => (
                      <button
                        key={keyword}
                        type="button"
                        onClick={() => handleApplyKeyword(keyword)}
                        className="text-[11px] bg-neutral-50 hover:bg-luxury-stone text-neutral-700 px-2.5 py-1 border border-neutral-200 transition-colors"
                      >
                        {keyword}
                      </button>
                    ))}
                  </div>
                </div>

                {popularPerfumes.length > 0 && (
                  <div className="pt-2 border-t border-neutral-100">
                    <span className="block text-[10px] font-bold text-neutral-400 uppercase tracking-wider mb-2">
                      Koleksi Pilihan Terlaris
                    </span>
                    <div className="space-y-1.5">
                      {popularPerfumes.map((perfume) => (
                        <div
                          key={`pop-${perfume.id}`}
                          onClick={() => handleSelectProduct(perfume)}
                          className="flex items-center justify-between p-1.5 hover:bg-neutral-50 cursor-pointer transition-colors"
                        >
                          <div className="flex items-center space-x-2 min-w-0">
                            <img
                              src={perfume.image}
                              alt={perfume.name}
                              className="w-7 h-7 object-cover border border-neutral-200 flex-shrink-0"
                              referrerPolicy="no-referrer"
                            />
                            <div className="truncate">
                              <span className="text-xs font-semibold text-neutral-800 truncate block">
                                {perfume.name}
                              </span>
                              <span className="text-[9px] text-neutral-400 uppercase tracking-wider block">
                                {perfume.brand}
                              </span>
                            </div>
                          </div>
                          <span className="text-[11px] font-bold text-neutral-700">
                            {formatRupiah(perfume.price)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
