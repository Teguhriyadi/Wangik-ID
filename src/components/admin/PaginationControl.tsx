import React from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';

interface PaginationControlProps {
  currentPage: number; // 1-based index
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  pageSizeOptions?: number[];
  className?: string;
}

export default function PaginationControl({
  currentPage,
  totalItems,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [10, 25, 50, 100],
  className = ''
}: PaginationControlProps) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);

  const startItem = totalItems === 0 ? 0 : (safeCurrentPage - 1) * pageSize + 1;
  const endItem = Math.min(totalItems, safeCurrentPage * pageSize);

  // Generate visible page numbers
  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      if (safeCurrentPage <= 4) {
        pages.push(1, 2, 3, 4, 5, '...', totalPages);
      } else if (safeCurrentPage >= totalPages - 3) {
        pages.push(1, '...', totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
      } else {
        pages.push(1, '...', safeCurrentPage - 1, safeCurrentPage, safeCurrentPage + 1, '...', totalPages);
      }
    }
    return pages;
  };

  return (
    <div className={`flex flex-col sm:flex-row items-center justify-between gap-4 py-4 px-3 sm:px-4 bg-white border border-neutral-200/90 font-sans text-xs shadow-2xs ${className}`}>
      {/* Left: Info & Page Size Select */}
      <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-neutral-600">
        <div className="flex items-center space-x-2">
          <span className="text-[11px] text-neutral-500 font-medium">Tampilkan:</span>
          <select
            value={pageSize}
            onChange={(e) => {
              const newSize = Number(e.target.value);
              onPageSizeChange(newSize);
              onPageChange(1); // Reset to page 1 on page size change
            }}
            className="bg-neutral-50 border border-neutral-300 px-2.5 py-1 text-xs font-semibold text-luxury-charcoal focus:outline-hidden focus:border-luxury-gold cursor-pointer transition-colors"
          >
            {pageSizeOptions.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
          <span className="text-[11px] text-neutral-500">per halaman</span>
        </div>

        <span className="text-neutral-300 hidden sm:inline">|</span>

        <span className="text-[11px] text-neutral-500">
          Menampilkan <span className="font-semibold text-luxury-charcoal">{startItem}</span> -{' '}
          <span className="font-semibold text-luxury-charcoal">{endItem}</span> dari{' '}
          <span className="font-semibold text-luxury-charcoal">{totalItems}</span> data
        </span>
      </div>

      {/* Right: Page Buttons */}
      <div className="flex items-center space-x-1">
        {/* First Page */}
        <button
          type="button"
          onClick={() => onPageChange(1)}
          disabled={safeCurrentPage <= 1}
          className="p-1.5 border border-neutral-200 bg-neutral-50 text-neutral-600 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-neutral-100 hover:text-luxury-charcoal transition-colors cursor-pointer"
          title="Halaman Pertama"
        >
          <ChevronsLeft className="w-3.5 h-3.5" />
        </button>

        {/* Previous Page */}
        <button
          type="button"
          onClick={() => onPageChange(safeCurrentPage - 1)}
          disabled={safeCurrentPage <= 1}
          className="p-1.5 border border-neutral-200 bg-neutral-50 text-neutral-600 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-neutral-100 hover:text-luxury-charcoal transition-colors cursor-pointer"
          title="Halaman Sebelumnya"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>

        {/* Numeric Page Buttons */}
        <div className="flex items-center space-x-1 px-1">
          {getPageNumbers().map((p, idx) => {
            if (p === '...') {
              return (
                <span key={`ellipsis-${idx}`} className="px-1.5 py-1 text-neutral-400 font-mono">
                  ...
                </span>
              );
            }
            const isCurrent = p === safeCurrentPage;
            return (
              <button
                key={`page-${p}`}
                type="button"
                onClick={() => onPageChange(Number(p))}
                className={`min-w-[28px] h-7 px-1.5 text-xs font-semibold flex items-center justify-center transition-all cursor-pointer ${
                  isCurrent
                    ? 'bg-luxury-charcoal text-white border border-luxury-charcoal shadow-2xs font-bold'
                    : 'bg-white border border-neutral-200 text-neutral-600 hover:bg-neutral-50 hover:border-neutral-300'
                }`}
              >
                {p}
              </button>
            );
          })}
        </div>

        {/* Next Page */}
        <button
          type="button"
          onClick={() => onPageChange(safeCurrentPage + 1)}
          disabled={safeCurrentPage >= totalPages}
          className="p-1.5 border border-neutral-200 bg-neutral-50 text-neutral-600 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-neutral-100 hover:text-luxury-charcoal transition-colors cursor-pointer"
          title="Halaman Selanjutnya"
        >
          <ChevronRight className="w-3.5 h-3.5" />
        </button>

        {/* Last Page */}
        <button
          type="button"
          onClick={() => onPageChange(totalPages)}
          disabled={safeCurrentPage >= totalPages}
          className="p-1.5 border border-neutral-200 bg-neutral-50 text-neutral-600 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-neutral-100 hover:text-luxury-charcoal transition-colors cursor-pointer"
          title="Halaman Terakhir"
        >
          <ChevronsRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
