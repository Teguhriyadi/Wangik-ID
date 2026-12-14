import React, { useState } from 'react';
import {
  Plus,
  Edit,
  Trash2,
  X
} from 'lucide-react';
import { useCatalogStore } from '../../store';
import { Category } from '../../types';
import Swal from 'sweetalert2';
import { validateCategory } from '../../utils/validations';

export default function CategoriesTab() {
  const { categories, addCategory, updateCategory, deleteCategory } = useCatalogStore();

  const [categoryPage, setCategoryPage] = useState(1);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [categoryFormName, setCategoryFormName] = useState('');
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  const renderPagination = (
    currentPage: number,
    totalPages: number,
    onPageChange: (page: number) => void
  ) => {
    if (totalPages <= 1) return null;

    const pages = [];
    for (let i = 1; i <= totalPages; i++) {
      pages.push(i);
    }

    return (
      <div className="flex items-center justify-between border-t border-neutral-100 px-4 py-3 sm:px-6 mt-4 bg-white font-sans">
        <div className="flex flex-1 justify-between sm:hidden">
          <button
            type="button"
            onClick={() => onPageChange(Math.max(currentPage - 1, 1))}
            disabled={currentPage === 1}
            className={`relative inline-flex items-center border border-neutral-300 bg-white px-4 py-2 text-xs font-bold text-neutral-700 hover:bg-neutral-50 ${
              currentPage === 1 ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
            }`}
          >
            Kembali
          </button>
          <button
            type="button"
            onClick={() => onPageChange(Math.min(currentPage + 1, totalPages))}
            disabled={currentPage === totalPages}
            className={`relative ml-3 inline-flex items-center border border-neutral-300 bg-white px-4 py-2 text-xs font-bold text-neutral-700 hover:bg-neutral-50 ${
              currentPage === totalPages ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
            }`}
          >
            Lanjut
          </button>
        </div>
        <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
          <div>
            <p className="text-xs text-neutral-500">
              Menampilkan Halaman <span className="font-bold text-neutral-800">{currentPage}</span> dari <span className="font-bold text-neutral-800">{totalPages}</span>
            </p>
          </div>
          <div>
            <nav className="isolate inline-flex -space-x-px animate-none" aria-label="Pagination">
              <button
                type="button"
                onClick={() => onPageChange(Math.max(currentPage - 1, 1))}
                disabled={currentPage === 1}
                className={`relative inline-flex items-center px-2 py-2 text-neutral-400 ring-1 ring-inset ring-neutral-200 hover:bg-neutral-50 focus:z-20 focus:outline-offset-0 ${
                  currentPage === 1 ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
                }`}
              >
                &larr;
              </button>
              {pages.map((p) => (
                <button
                  type="button"
                  key={p}
                  onClick={() => onPageChange(p)}
                  className={`relative inline-flex items-center px-4 py-2 text-xs font-bold focus:z-20 ${
                    p === currentPage
                      ? 'z-10 bg-luxury-charcoal text-white'
                      : 'text-neutral-900 ring-1 ring-inset ring-neutral-200 hover:bg-neutral-50'
                  }`}
                >
                  {p}
                </button>
              ))}
              <button
                type="button"
                onClick={() => onPageChange(Math.min(currentPage + 1, totalPages))}
                disabled={currentPage === totalPages}
                className={`relative inline-flex items-center px-2 py-2 text-neutral-400 ring-1 ring-inset ring-neutral-200 hover:bg-neutral-50 focus:z-20 focus:outline-offset-0 ${
                  currentPage === totalPages ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
                }`}
              >
                &rarr;
              </button>
            </nav>
          </div>
        </div>
      </div>
    );
  };

  const itemsPerPage = 10;
  const totalPages = Math.ceil(categories.length / itemsPerPage);
  const currentPage = Math.min(categoryPage, Math.max(totalPages, 1));
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedCategories = categories.slice(startIndex, startIndex + itemsPerPage);

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-neutral-100">
        <div>
          <h2 className="font-serif text-2xl font-bold text-luxury-charcoal">Master Kategori Parfum</h2>
          <p className="text-xs text-neutral-400 font-sans mt-0.5">Kelola grup kategori wewangian secara dinamis. Perubahan langsung diaplikasikan ke katalog dan opsi penyaringan.</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setEditingCategory(null);
              setCategoryFormName('');
              setValidationErrors({});
              setIsCategoryModalOpen(true);
            }}
            className="px-4 py-2 bg-luxury-charcoal hover:bg-neutral-800 text-white text-[10.5px] uppercase font-bold tracking-wider transition-all duration-300 flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Kategori</span>
          </button>
        </div>
      </div>

      {/* Categories List Table Panel */}
      <div className="border border-neutral-200 bg-white p-6 space-y-4">
        <h3 className="font-serif text-base font-bold text-luxury-charcoal">Daftar Kategori Aktif ({categories.length})</h3>
        <div className="overflow-x-auto border border-neutral-100">
          <table className="min-w-full divide-y divide-neutral-200 text-left text-xs font-sans">
            <thead className="bg-neutral-50 font-bold text-neutral-600">
              <tr>
                <th className="px-4 py-3">ID Kategori</th>
                <th className="px-4 py-3">Nama Kategori</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 text-neutral-600">
              {paginatedCategories.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-4 py-12 text-center text-neutral-400 italic">Belum ada kategori terdaftar di master database.</td>
                </tr>
              ) : (
                paginatedCategories.map((cat) => (
                  <tr key={cat.id} className="hover:bg-neutral-50/50 transition-colors">
                    <td className="px-4 py-3 font-mono font-bold text-neutral-500">{cat.id}</td>
                    <td className="px-4 py-3">
                      <span className="font-semibold bg-luxury-stone/30 border border-luxury-gold/15 text-luxury-charcoal px-2.5 py-0.5 text-[11px] font-sans">
                        {cat.name}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCategory(cat);
                          setCategoryFormName(cat.name);
                          setValidationErrors({});
                          setIsCategoryModalOpen(true);
                        }}
                        className="p-1 text-neutral-500 hover:text-luxury-charcoal hover:bg-neutral-100 border border-transparent hover:border-neutral-200 transition-all rounded-xs inline-block cursor-pointer"
                        title="Edit Kategori"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const confirmResult = await Swal.fire({
                            title: 'Hapus Kategori?',
                            text: `Apakah Anda yakin ingin menghapus kategori "${cat.name}"?`,
                            icon: 'warning',
                            showCancelButton: true,
                            confirmButtonColor: '#dc2626',
                            cancelButtonColor: '#737373',
                            confirmButtonText: 'Ya, Hapus!',
                            cancelButtonText: 'Batal'
                          });
                          if (confirmResult.isConfirmed) {
                            try {
                              await deleteCategory(cat.id);
                              Swal.fire({
                                icon: 'success',
                                title: 'Berhasil',
                                text: 'Kategori berhasil dihapus.',
                                confirmButtonColor: '#171717'
                              });
                              // Adjust page index if necessary
                              const newTotal = categories.length - 1;
                              const maxPage = Math.ceil(newTotal / itemsPerPage) || 1;
                              if (currentPage > maxPage) {
                                setCategoryPage(maxPage);
                              }
                            } catch (err) {
                              console.error(err);
                            }
                          }
                        }}
                        className="p-1 text-red-500 hover:text-red-700 hover:bg-red-50 border border-transparent hover:border-red-100 transition-all rounded-xs inline-block cursor-pointer"
                        title="Hapus Kategori"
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

        {/* Pagination Controls */}
        {renderPagination(currentPage, totalPages, setCategoryPage)}
      </div>

      {/* CATEGORY MODAL */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-white border border-neutral-200 shadow-xl max-w-md w-full p-6 space-y-4 font-sans text-left">
            <div className="flex justify-between items-center pb-2 border-b border-neutral-150">
              <h3 className="font-serif text-lg font-bold text-luxury-charcoal">
                {editingCategory ? 'Edit Kategori' : 'Tambah Kategori Baru'}
              </h3>
              <button type="button" onClick={() => setIsCategoryModalOpen(false)} className="text-neutral-400 hover:text-neutral-600 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-neutral-500 mb-1 font-bold">Nama Kategori <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  value={categoryFormName}
                  onChange={(e) => setCategoryFormName(e.target.value)}
                  placeholder="Contoh: Woody, Floral, Fresh"
                  className="w-full bg-white border border-neutral-200 px-3.5 py-2.5 text-xs focus:outline-hidden focus:border-luxury-gold"
                />
                {validationErrors.name && (
                  <p className="text-red-500 text-[10px] mt-1 font-semibold">{validationErrors.name}</p>
                )}
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCategoryModalOpen(false)}
                  className="px-4 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-[10.5px] uppercase font-bold tracking-wider transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const validation = validateCategory(categoryFormName);
                    if (!validation.isValid) {
                      setValidationErrors(validation.errors);
                      return;
                    }
                    setValidationErrors({});
                    try {
                      if (editingCategory) {
                        await updateCategory(editingCategory.id, categoryFormName.trim());
                        Swal.fire({
                          icon: 'success',
                          title: 'Berhasil',
                          text: 'Kategori berhasil diperbarui!',
                          confirmButtonColor: '#171717'
                        });
                      } else {
                        await addCategory(categoryFormName.trim());
                        Swal.fire({
                          icon: 'success',
                          title: 'Berhasil',
                          text: 'Kategori baru berhasil ditambahkan!',
                          confirmButtonColor: '#171717'
                        });
                      }
                      setIsCategoryModalOpen(false);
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
