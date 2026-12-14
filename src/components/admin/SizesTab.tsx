import React, { useState } from 'react';
import {
  Plus,
  Edit,
  Trash2,
  X
} from 'lucide-react';
import { useCatalogStore } from '../../store';
import { PerfumeSize } from '../../types';
import Swal from 'sweetalert2';
import { validateSize } from '../../utils/validations';
import PaginationControl from './PaginationControl';

export default function SizesTab() {
  const { sizes, addSize, updateSize, deleteSize } = useCatalogStore();

  const [sizePage, setSizePage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [isSizeModalOpen, setIsSizeModalOpen] = useState(false);
  const [editingSize, setEditingSize] = useState<PerfumeSize | null>(null);
  const [sizeFormName, setSizeFormName] = useState('');
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  const totalPages = Math.ceil(sizes.length / pageSize) || 1;
  const currentPage = Math.min(sizePage, totalPages);
  const startIndex = (currentPage - 1) * pageSize;
  const paginatedSizes = sizes.slice(startIndex, startIndex + pageSize);

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-neutral-100">
        <div>
          <h2 className="font-serif text-2xl font-bold text-luxury-charcoal">Master Ukuran ML Parfum</h2>
          <p className="text-xs text-neutral-400 font-sans mt-0.5">Kelola varian ukuran volume botol parfum Anda secara dinamis.</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setEditingSize(null);
              setSizeFormName('');
              setValidationErrors({});
              setIsSizeModalOpen(true);
            }}
            className="px-4 py-2 bg-luxury-charcoal hover:bg-neutral-800 text-white text-[10.5px] uppercase font-bold tracking-wider transition-all duration-300 flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Ukuran</span>
          </button>
        </div>
      </div>

      <div className="border border-neutral-200 bg-white p-6 space-y-4">
        <h3 className="font-serif text-base font-bold text-luxury-charcoal">Daftar Ukuran Aktif ({sizes.length})</h3>
        <div className="overflow-x-auto border border-neutral-100">
          <table className="min-w-full divide-y divide-neutral-200 text-left text-xs font-sans">
            <thead className="bg-neutral-50 font-bold text-neutral-600">
              <tr>
                <th className="px-4 py-3">ID Ukuran</th>
                <th className="px-4 py-3">Nama Ukuran (ML)</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 text-neutral-600">
              {paginatedSizes.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-4 py-12 text-center text-neutral-400 italic">Belum ada ukuran terdaftar.</td>
                </tr>
              ) : (
                paginatedSizes.map((sz) => (
                  <tr key={sz.id} className="hover:bg-neutral-50/50 transition-colors">
                    <td className="px-4 py-3 font-mono font-bold text-neutral-500">{sz.id}</td>
                    <td className="px-4 py-3">
                      <span className="font-semibold bg-luxury-stone/30 border border-luxury-gold/15 text-luxury-charcoal px-2.5 py-0.5 text-[11px] font-sans">
                        {sz.name}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingSize(sz);
                          setSizeFormName(sz.name);
                          setValidationErrors({});
                          setIsSizeModalOpen(true);
                        }}
                        className="p-1 text-neutral-500 hover:text-luxury-charcoal hover:bg-neutral-100 border border-transparent hover:border-neutral-200 transition-all rounded-xs inline-block cursor-pointer"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const confirmResult = await Swal.fire({
                            title: 'Hapus Ukuran?',
                            text: `Apakah Anda yakin ingin menghapus ukuran "${sz.name}"? Ini mungkin mempengaruhi pilihan varian produk.`,
                            icon: 'warning',
                            showCancelButton: true,
                            confirmButtonColor: '#dc2626',
                            cancelButtonColor: '#737373',
                            confirmButtonText: 'Ya, Hapus!',
                            cancelButtonText: 'Batal'
                          });
                          if (confirmResult.isConfirmed) {
                            try {
                              await deleteSize(sz.id);
                              Swal.fire({
                                icon: 'success',
                                title: 'Berhasil',
                                text: 'Ukuran berhasil dihapus.',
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

        <PaginationControl
          currentPage={currentPage}
          totalItems={sizes.length}
          pageSize={pageSize}
          onPageChange={setSizePage}
          onPageSizeChange={setPageSize}
        />
      </div>

      {/* SIZING MODAL */}
      {isSizeModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-white border border-neutral-200 shadow-xl max-w-md w-full p-6 space-y-4 font-sans text-left">
            <div className="flex justify-between items-center pb-2 border-b border-neutral-150">
              <h3 className="font-serif text-lg font-bold text-luxury-charcoal">
                {editingSize ? 'Edit Master Ukuran' : 'Tambah Master Ukuran Baru'}
              </h3>
              <button type="button" onClick={() => setIsSizeModalOpen(false)} className="text-neutral-400 hover:text-neutral-600 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 font-sans">
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-neutral-500 mb-1 font-bold">Nama Ukuran / Volume (e.g., 75ml, 125ml) <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  value={sizeFormName}
                  onChange={(e) => setSizeFormName(e.target.value)}
                  placeholder="Contoh: 75ml, 120ml"
                  className="w-full bg-white border border-neutral-200 px-3.5 py-2.5 text-xs focus:outline-hidden text-neutral-800"
                />
                {validationErrors.name && (
                  <p className="text-red-500 text-[10px] mt-1 font-semibold">{validationErrors.name}</p>
                )}
              </div>
              <div className="flex justify-end gap-2 pt-2 font-sans">
                <button
                  type="button"
                  onClick={() => setIsSizeModalOpen(false)}
                  className="px-4 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-[10.5px] uppercase font-bold tracking-wider transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const validation = validateSize(sizeFormName);
                    if (!validation.isValid) {
                      setValidationErrors(validation.errors);
                      return;
                    }
                    setValidationErrors({});
                    try {
                      if (editingSize) {
                        await updateSize(editingSize.id, sizeFormName.trim());
                        Swal.fire({
                          icon: 'success',
                          title: 'Berhasil',
                          text: 'Ukuran berhasil diperbarui!',
                          confirmButtonColor: '#171717'
                        });
                      } else {
                        await addSize(sizeFormName.trim());
                        Swal.fire({
                          icon: 'success',
                          title: 'Berhasil',
                          text: 'Ukuran baru berhasil ditambahkan!',
                          confirmButtonColor: '#171717'
                        });
                      }
                      setIsSizeModalOpen(false);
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
