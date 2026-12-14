import React, { useState } from 'react';
import {
  Plus,
  Wind,
  Edit,
  Trash2,
  X,
  Search,
  Package
} from 'lucide-react';
import { useCatalogStore } from '../../store';
import { Aroma } from '../../types';
import Swal from 'sweetalert2';
import PaginationControl from './PaginationControl';

export default function AromasTab() {
  const { aromas, perfumes, addAroma, updateAroma, deleteAroma } = useCatalogStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [isAromaModalOpen, setIsAromaModalOpen] = useState(false);
  const [editingAroma, setEditingAroma] = useState<Aroma | null>(null);
  const [aromaFormName, setAromaFormName] = useState('');
  const [aromaFormDesc, setAromaFormDesc] = useState('');
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  // Filter aromas based on search query
  const filteredAromas = (aromas || []).filter((a) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      a.name.toLowerCase().includes(q) ||
      (a.description && a.description.toLowerCase().includes(q))
    );
  });

  const totalPages = Math.ceil(filteredAromas.length / pageSize) || 1;
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * pageSize;
  const paginatedAromas = filteredAromas.slice(startIndex, startIndex + pageSize);

  // Helper to count how many perfumes use a specific aroma
  const getPerfumeUsageCount = (aromaName: string) => {
    const target = aromaName.toLowerCase();
    return (perfumes || []).filter((p) => {
      const topMatch = p.notes?.top?.toLowerCase().includes(target);
      const midMatch = p.notes?.middle?.toLowerCase().includes(target);
      const baseMatch = p.notes?.base?.toLowerCase().includes(target);
      const arrayMatch = p.aromaNotes?.some((n) => n.toLowerCase() === target);
      return topMatch || midMatch || baseMatch || arrayMatch;
    }).length;
  };

  const handleOpenAdd = () => {
    setEditingAroma(null);
    setAromaFormName('');
    setAromaFormDesc('');
    setValidationErrors({});
    setIsAromaModalOpen(true);
  };

  const handleOpenEdit = (a: Aroma) => {
    setEditingAroma(a);
    setAromaFormName(a.name);
    setAromaFormDesc(a.description || '');
    setValidationErrors({});
    setIsAromaModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errors: Record<string, string> = {};

    if (!aromaFormName.trim()) {
      errors.name = 'Nama aroma wajib diisi.';
    } else if (aromaFormName.trim().length < 2) {
      errors.name = 'Nama aroma minimal 2 karakter.';
    }

    // Check duplicate
    const duplicate = (aromas || []).find(
      (a) =>
        a.name.toLowerCase() === aromaFormName.trim().toLowerCase() &&
        a.id !== editingAroma?.id
    );
    if (duplicate) {
      errors.name = 'Aroma dengan nama ini sudah terdaftar.';
    }

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }
    setValidationErrors({});

    try {
      if (editingAroma) {
        await updateAroma(editingAroma.id, aromaFormName.trim(), aromaFormDesc.trim());
        Swal.fire({
          icon: 'success',
          title: 'Aroma Diperbarui',
          text: `Aroma "${aromaFormName.trim()}" berhasil diperbarui.`,
          timer: 1800,
          showConfirmButton: false,
        });
      } else {
        await addAroma(aromaFormName.trim(), aromaFormDesc.trim());
        Swal.fire({
          icon: 'success',
          title: 'Aroma Ditambahkan',
          text: `Aroma "${aromaFormName.trim()}" siap dipilih pada kelola produk.`,
          timer: 1800,
          showConfirmButton: false,
        });
      }
      setIsAromaModalOpen(false);
    } catch (err: any) {
      Swal.fire({
        icon: 'error',
        title: 'Gagal Menyimpan',
        text: err.message || 'Terjadi kesalahan saat menyimpan master aroma.',
        confirmButtonColor: '#171717',
      });
    }
  };

  const handleDelete = async (a: Aroma) => {
    const usage = getPerfumeUsageCount(a.name);
    const confirm = await Swal.fire({
      title: 'Hapus Master Aroma?',
      text: usage > 0
        ? `Aroma "${a.name}" sedang digunakan oleh ${usage} produk parfum. Apakah Anda yakin ingin menghapusnya?`
        : `Apakah Anda yakin ingin menghapus master aroma "${a.name}"?`,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#dc2626',
      cancelButtonColor: '#737373',
      confirmButtonText: 'Ya, Hapus!',
      cancelButtonText: 'Batal',
    });

    if (confirm.isConfirmed) {
      try {
        await deleteAroma(a.id);
        Swal.fire({
          icon: 'success',
          title: 'Aroma Dihapus',
          text: `Master aroma "${a.name}" telah dihapus.`,
          timer: 1800,
          showConfirmButton: false,
        });
      } catch (err: any) {
        Swal.fire({
          icon: 'error',
          title: 'Gagal Menghapus',
          text: err.message || 'Terjadi kesalahan.',
          confirmButtonColor: '#171717',
        });
      }
    }
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header Panel */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-neutral-100">
        <div>
          <h2 className="font-serif text-2xl font-bold text-luxury-charcoal">Master Aroma & Olfactory Notes</h2>
          <p className="text-xs text-neutral-400 font-sans mt-0.5">
            Kelola pustaka aroma/wewangian untuk dijadikan pilihan dinamis pada Piramida Olfaktori di Kelola Produk.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            id="btn-add-aroma"
            onClick={handleOpenAdd}
            className="px-4 py-2 bg-luxury-charcoal hover:bg-neutral-800 text-white text-[10.5px] uppercase font-bold tracking-wider transition-all duration-300 flex items-center gap-2 cursor-pointer shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Aroma Baru</span>
          </button>
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between bg-neutral-50 p-4 border border-neutral-200/80">
        <div className="relative w-full sm:w-80">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Cari aroma atau deskripsi..."
            className="w-full bg-white border border-neutral-200 pl-9 pr-4 py-2 text-xs focus:outline-hidden focus:border-luxury-gold"
          />
          <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-2.5" />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setCurrentPage(1);
              }}
              className="absolute right-3 top-2.5 text-neutral-400 hover:text-neutral-600"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="text-xs text-neutral-500 font-sans">
          Total Master Aroma: <span className="font-bold text-luxury-charcoal">{aromas.length} item</span>
        </div>
      </div>

      {/* Aromas Table */}
      <div className="border border-neutral-200 bg-white p-6 space-y-4 shadow-xs">
        <h3 className="font-serif text-base font-bold text-luxury-charcoal flex items-center gap-2">
          <Wind className="w-4 h-4 text-luxury-gold" />
          Daftar Pilihan Aroma ({filteredAromas.length})
        </h3>
        <div className="overflow-x-auto border border-neutral-100">
          <table className="min-w-full divide-y divide-neutral-200 text-left text-xs font-sans">
            <thead className="bg-neutral-50 font-bold text-neutral-600">
              <tr>
                <th className="px-4 py-3">ID Aroma</th>
                <th className="px-4 py-3">Nama Aroma</th>
                <th className="px-4 py-3">Karakteristik / Profil Aroma</th>
                <th className="px-4 py-3 text-center">Dipakai di Produk</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 text-neutral-600">
              {paginatedAromas.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-neutral-400 italic">
                    {searchQuery
                      ? `Tidak ada aroma yang sesuai dengan pencarian "${searchQuery}".`
                      : 'Belum ada data master aroma.'}
                  </td>
                </tr>
              ) : (
                paginatedAromas.map((a) => {
                  const usage = getPerfumeUsageCount(a.name);
                  return (
                    <tr key={a.id} className="hover:bg-neutral-50/50 transition-colors">
                      <td className="px-4 py-3 font-mono font-bold text-neutral-400 text-[11px]">{a.id}</td>
                      <td className="px-4 py-3">
                        <span className="font-bold bg-luxury-stone/60 border border-luxury-gold/25 text-luxury-charcoal px-3 py-1 text-xs inline-flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 bg-luxury-gold inline-block" />
                          {a.name}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-neutral-500 text-xs max-w-xs truncate">
                        {a.description || <span className="italic text-neutral-300">Belum ada deskripsi profil</span>}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {usage > 0 ? (
                          <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 text-[10px] font-bold">
                            <Package className="w-3 h-3" />
                            {usage} Parfum
                          </span>
                        ) : (
                          <span className="text-neutral-300 text-[10px] italic">0 Parfum</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(a)}
                          className="p-1.5 text-neutral-500 hover:text-luxury-charcoal hover:bg-neutral-100 border border-transparent hover:border-neutral-200 transition-all rounded-xs inline-block cursor-pointer"
                          title="Edit Aroma"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(a)}
                          className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 border border-transparent hover:border-red-100 transition-all rounded-xs inline-block cursor-pointer"
                          title="Hapus Aroma"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        
        {/* Pagination Control */}
        <PaginationControl
          currentPage={safeCurrentPage}
          totalItems={filteredAromas.length}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
        />
      </div>

      {/* Add / Edit Aroma Modal */}
      {isAromaModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white w-full max-w-md border border-neutral-200 shadow-2xl p-6 relative animate-scale-in">
            <button
              type="button"
              onClick={() => setIsAromaModalOpen(false)}
              className="absolute top-4 right-4 text-neutral-400 hover:text-neutral-700 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-5 border-b border-neutral-100 pb-3">
              <span className="text-[9.5px] uppercase tracking-widest text-luxury-gold font-bold">
                {editingAroma ? 'Perbarui Data' : 'Tambah Master'}
              </span>
              <h3 className="font-serif text-lg font-bold text-luxury-charcoal mt-0.5">
                {editingAroma ? 'Edit Master Aroma' : 'Tambah Master Aroma Baru'}
              </h3>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 font-sans text-xs">
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-neutral-500 mb-1 font-bold">
                  Nama Aroma <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={aromaFormName}
                  onChange={(e) => setAromaFormName(e.target.value)}
                  placeholder="Contoh: Bergamot, Rose, Oud, Vanilla..."
                  className="w-full bg-white border border-neutral-200 px-3 py-2 text-xs focus:outline-hidden focus:border-luxury-gold"
                  autoFocus
                />
                {validationErrors.name && (
                  <p className="text-red-500 text-[10px] mt-1 font-semibold">{validationErrors.name}</p>
                )}
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-wider text-neutral-500 mb-1 font-bold">
                  Deskripsi / Karakteristik Profil (Opsional)
                </label>
                <textarea
                  rows={3}
                  value={aromaFormDesc}
                  onChange={(e) => setAromaFormDesc(e.target.value)}
                  placeholder="Contoh: Citrus segar dan cerah khas Italia yang membangkitkan kesegaran..."
                  className="w-full bg-white border border-neutral-200 px-3 py-2 text-xs focus:outline-hidden focus:border-luxury-gold resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-neutral-100">
                <button
                  type="button"
                  onClick={() => setIsAromaModalOpen(false)}
                  className="px-4 py-2 border border-neutral-200 text-neutral-600 text-xs font-semibold hover:bg-neutral-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-luxury-charcoal hover:bg-neutral-800 text-white text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer shadow-xs"
                >
                  {editingAroma ? 'Simpan Perubahan' : 'Tambah Aroma'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
