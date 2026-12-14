import React, { useState, useRef, useEffect } from 'react';
import { Search, ChevronDown, Check, X, Wind } from 'lucide-react';
import { Aroma } from '../../types';

interface SearchableAromaSelectProps {
  aromas: Aroma[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

export const SearchableAromaSelect: React.FC<SearchableAromaSelectProps> = ({
  aromas,
  value,
  onChange,
  placeholder = '-- Pilih atau cari aroma --',
  disabled = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  // Focus search input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 50);
    } else {
      setSearchTerm('');
    }
  }, [isOpen]);

  const filteredAromas = aromas.filter((aroma) => {
    const q = searchTerm.toLowerCase().trim();
    if (!q) return true;
    const matchName = aroma.name.toLowerCase().includes(q);
    const matchDesc = aroma.description ? aroma.description.toLowerCase().includes(q) : false;
    return matchName || matchDesc;
  });

  const selectedAromaObj = aromas.find(
    (a) => a.name.toLowerCase() === (value || '').toLowerCase()
  );

  const handleSelect = (aromaName: string) => {
    onChange(aromaName);
    setIsOpen(false);
    setSearchTerm('');
  };

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation();
    onChange('');
  };

  return (
    <div ref={containerRef} className="relative w-full font-sans text-xs">
      {/* Trigger Button */}
      <div
        onClick={() => {
          if (!disabled) setIsOpen(!isOpen);
        }}
        className={`w-full min-h-[34px] px-2.5 py-1.5 bg-white border text-luxury-charcoal flex items-center justify-between cursor-pointer transition-all ${
          disabled
            ? 'opacity-60 cursor-not-allowed bg-neutral-100 border-neutral-200'
            : isOpen
            ? 'border-luxury-gold ring-1 ring-luxury-gold/30 shadow-xs'
            : 'border-neutral-200 hover:border-neutral-300'
        }`}
      >
        <div className="flex items-center gap-1.5 flex-1 min-w-0 pr-1">
          {value ? (
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="w-1.5 h-1.5 bg-luxury-gold flex-shrink-0" />
              <span className="font-semibold text-luxury-charcoal truncate">{value}</span>
              {selectedAromaObj?.description && (
                <span className="text-[10px] text-neutral-400 truncate hidden sm:inline">
                  — {selectedAromaObj.description}
                </span>
              )}
            </div>
          ) : (
            <span className="text-neutral-400 text-xs truncate">{placeholder}</span>
          )}
        </div>

        <div className="flex items-center gap-1 flex-shrink-0">
          {value && !disabled && (
            <button
              type="button"
              onClick={handleClear}
              className="p-0.5 text-neutral-400 hover:text-neutral-600 hover:bg-neutral-100 cursor-pointer"
              title="Hapus pilihan"
            >
              <X className="w-3 h-3" />
            </button>
          )}
          <ChevronDown
            className={`w-3.5 h-3.5 text-neutral-400 transition-transform duration-200 ${
              isOpen ? 'rotate-180 text-luxury-gold' : ''
            }`}
          />
        </div>
      </div>

      {/* Dropdown Popover */}
      {isOpen && (
        <div className="absolute z-50 left-0 right-0 mt-1 bg-white border border-neutral-200 shadow-xl overflow-hidden animate-fade-in">
          {/* Search Box Header */}
          <div className="p-2 border-b border-neutral-100 bg-neutral-50/80 flex items-center gap-2">
            <Search className="w-3.5 h-3.5 text-neutral-400 flex-shrink-0 ml-1" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Ketik untuk mencari aroma..."
              className="w-full bg-transparent border-none text-xs text-luxury-charcoal placeholder:text-neutral-400 focus:outline-hidden"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="text-neutral-400 hover:text-neutral-600 p-0.5"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Aromas List */}
          <div className="max-h-56 overflow-y-auto divide-y divide-neutral-50">
            {filteredAromas.length === 0 ? (
              <div className="p-4 text-center text-neutral-400">
                <p className="text-xs italic">
                  Tidak ada aroma "{searchTerm}" di Master Aroma.
                </p>
                <p className="text-[10px] text-neutral-400 mt-1">
                  Bisa ditambahkan terlebih dahulu lewat menu Master Aroma.
                </p>
              </div>
            ) : (
              filteredAromas.map((aroma) => {
                const isSelected = (value || '').toLowerCase() === aroma.name.toLowerCase();
                return (
                  <div
                    key={aroma.id}
                    onClick={() => handleSelect(aroma.name)}
                    className={`px-3 py-2 text-xs flex items-center justify-between cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-luxury-stone/80 text-luxury-charcoal font-semibold'
                        : 'hover:bg-neutral-50 text-neutral-700'
                    }`}
                  >
                    <div className="flex flex-col min-w-0 pr-2">
                      <div className="flex items-center gap-1.5">
                        <Wind className={`w-3 h-3 ${isSelected ? 'text-luxury-gold' : 'text-neutral-400'}`} />
                        <span className="truncate">{aroma.name}</span>
                      </div>
                      {aroma.description && (
                        <span className="text-[10px] text-neutral-400 font-normal truncate mt-0.5 ml-4.5">
                          {aroma.description}
                        </span>
                      )}
                    </div>

                    {isSelected && (
                      <Check className="w-3.5 h-3.5 text-luxury-gold flex-shrink-0 ml-2" />
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Footer count indicator */}
          <div className="px-3 py-1.5 bg-neutral-50 border-t border-neutral-100 flex items-center justify-between text-[10px] text-neutral-400">
            <span>
              Menampilkan {filteredAromas.length} dari {aromas.length} aroma
            </span>
            {value && (
              <button
                type="button"
                onClick={() => handleSelect('')}
                className="text-neutral-500 hover:text-red-500 underline text-[10px] cursor-pointer"
              >
                Reset Pilihan
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
