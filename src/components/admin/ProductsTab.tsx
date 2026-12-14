import React, { useState } from 'react';
import {
  Plus,
  Search,
  Edit,
  Trash2,
  X,
  Upload,
  Link as LinkIcon,
  Loader2,
  Wind
} from 'lucide-react';
import { useCatalogStore, useOrderStore } from '../../store';
import { formatRupiah } from '../../utils/format';
import { Perfume } from '../../types';
import Swal from 'sweetalert2';
import { validateProduct, validateStockAdjustment } from '../../utils/validations';
import { SearchableAromaSelect } from './SearchableAromaSelect';
import PaginationControl from './PaginationControl';

// Helper function to resize and compress image client-side before S3 storage
const resizeImage = (file: File, maxWidth = 800, maxHeight = 800): Promise<Blob> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve(blob);
            } else {
              reject(new Error('Gagal mengompresi gambar.'));
            }
          },
          'image/jpeg',
          0.85 // 85% high-quality compression
        );
      };
    };
    reader.onerror = (err) => reject(err);
  });
};

export default function ProductsTab() {
  const {
    perfumes,
    categories,
    sizes,
    aromas,
    addPerfume,
    updatePerfume,
    deletePerfume
  } = useCatalogStore();
  const { addTransaction } = useOrderStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingPerfume, setEditingPerfume] = useState<Perfume | null>(null);

  // S3 Upload specific states
  const [imageInputMethod, setImageInputMethod] = useState<'upload' | 'url'>('upload');
  const [isUploading, setIsUploading] = useState(false);

  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      // 1. Resize/Compress client side using Canvas helper (reduces S3 storage load)
      const resizedBlob = await resizeImage(file, 800, 800);

      // 2. Convert blob to Base64 to safely post to Express S3 API proxy
      const reader = new FileReader();
      reader.readAsDataURL(resizedBlob);
      reader.onloadend = async () => {
        const base64Data = reader.result as string;

        // 3. Post to backend upload endpoint
        const response = await fetch('/api/upload', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            image: base64Data,
            filename: file.name
          })
        });

        if (!response.ok) {
          const errMsg = await response.text();
          throw new Error(errMsg || 'Gagal mengunggah foto ke S3.');
        }

        const data = await response.json();
        if (data && data.url) {
          setFormData(prev => ({ ...prev, image: data.url }));
          Swal.fire({
            icon: 'success',
            title: 'Upload Berhasil',
            text: 'Foto parfum berhasil dikompresi & disimpan ke Neo Cloud S3!',
            timer: 1800,
            showConfirmButton: false
          });
        }
        setIsUploading(false);
      };
    } catch (err: any) {
      console.error(err);
      Swal.fire({
        icon: 'error',
        title: 'Upload Gagal',
        text: err.message || 'Gagal memproses upload gambar.',
        confirmButtonColor: '#171717'
      });
      setIsUploading(false);
    }
  };

  // Form Fields State
  const [formData, setFormData] = useState({
    name: '',
    brand: '',
    description: '',
    price: 1500000,
    image: 'https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&q=80&w=600',
    size: '100ml',
    category: 'Woody',
    gender: 'Unisex' as 'Unisex' | 'Men' | 'Women',
    stock: 20,
    aromaNotes: [] as string[],
    topNotes: '',
    middleNotes: '',
    baseNotes: ''
  });

  // Stock Adjustment State
  const [selectedStockPerfume, setSelectedStockPerfume] = useState<Perfume | null>(null);
  const [adjustQty, setAdjustQty] = useState(5);
  const [adjustType, setAdjustType] = useState<'Masuk' | 'Keluar'>('Masuk');
  const [adjustReason, setAdjustReason] = useState('Restock Supplier');

  // Form Validation State
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  const handleOpenAdd = () => {
    setEditingPerfume(null);
    setValidationErrors({});
    const defaultAroma = aromas && aromas.length > 0 ? aromas[0].name : '';
    setFormData({
      name: '',
      brand: '',
      description: '',
      price: 1500000,
      image: 'https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&q=80&w=600',
      size: sizes && sizes.length > 0 ? sizes[0].name : '100ml',
      category: categories && categories.length > 0 ? categories[0].name : 'Woody',
      gender: 'Unisex',
      stock: 20,
      aromaNotes: defaultAroma ? [defaultAroma] : [''],
      topNotes: '',
      middleNotes: '',
      baseNotes: ''
    });
    setIsFormOpen(true);
  };

  const handleOpenEdit = (p: Perfume) => {
    setEditingPerfume(p);
    setValidationErrors({});

    let existingAromas: string[] = [];
    if (p.aromaNotes && Array.isArray(p.aromaNotes) && p.aromaNotes.length > 0) {
      existingAromas = [...p.aromaNotes];
    } else {
      const top = p.notes?.top ? p.notes.top.split(',').map((s) => s.trim()).filter(Boolean) : [];
      const mid = p.notes?.middle ? p.notes.middle.split(',').map((s) => s.trim()).filter(Boolean) : [];
      const base = p.notes?.base ? p.notes.base.split(',').map((s) => s.trim()).filter(Boolean) : [];
      existingAromas = [...top, ...mid, ...base];
    }
    if (existingAromas.length === 0) {
      existingAromas = [aromas && aromas.length > 0 ? aromas[0].name : ''];
    }

    setFormData({
      name: p.name,
      brand: p.brand,
      description: p.description,
      price: p.price,
      image: p.image,
      size: p.size,
      category: p.category,
      gender: p.gender,
      stock: p.stock,
      aromaNotes: existingAromas,
      topNotes: p.notes?.top || '',
      middleNotes: p.notes?.middle || '',
      baseNotes: p.notes?.base || ''
    });
    setIsFormOpen(true);
  };

  const handleAddAromaRow = () => {
    const defaultOption = aromas && aromas.length > 0 ? aromas[0].name : '';
    setFormData((prev) => ({
      ...prev,
      aromaNotes: [...prev.aromaNotes, defaultOption]
    }));
  };

  const handleRemoveAromaRow = (index: number) => {
    if (formData.aromaNotes.length <= 1) return;
    setFormData((prev) => ({
      ...prev,
      aromaNotes: prev.aromaNotes.filter((_, idx) => idx !== index)
    }));
  };

  const handleAromaChange = (index: number, value: string) => {
    setFormData((prev) => {
      const updated = [...prev.aromaNotes];
      updated[index] = value;
      return { ...prev, aromaNotes: updated };
    });
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const cleanedAromas = formData.aromaNotes.map((a) => a.trim()).filter(Boolean);
    const topNote = cleanedAromas[0] || formData.topNotes || '';
    const middleNote = cleanedAromas.length > 2 ? cleanedAromas.slice(1, -1).join(', ') : (cleanedAromas[1] || formData.middleNotes || '');
    const baseNote = cleanedAromas.length > 1 ? cleanedAromas[cleanedAromas.length - 1] : (formData.baseNotes || '');

    const submissionData = {
      ...formData,
      aromaNotes: cleanedAromas,
      topNotes: topNote
    };

    const result = validateProduct(submissionData);
    if (!result.isValid) {
      setValidationErrors(result.errors);
      return;
    }
    setValidationErrors({});

    try {
      if (editingPerfume) {
        // Edit product
        await updatePerfume(editingPerfume.id, {
          name: formData.name,
          brand: formData.brand,
          description: formData.description,
          price: Number(formData.price),
          image: formData.image,
          size: formData.size,
          category: formData.category,
          gender: formData.gender,
          aromaNotes: cleanedAromas,
          notes: {
            top: topNote,
            middle: middleNote,
            base: baseNote
          },
          stock: Number(formData.stock)
        });
        
        Swal.fire({
          icon: 'success',
          title: 'Berhasil',
          text: 'Data produk berhasil diperbarui!',
          confirmButtonColor: '#171717',
          timer: 1500
        });
      } else {
        // Add product
        await addPerfume({
          name: formData.name,
          brand: formData.brand,
          description: formData.description,
          price: Number(formData.price),
          image: formData.image,
          size: formData.size,
          category: formData.category,
          gender: formData.gender,
          aromaNotes: cleanedAromas,
          notes: {
            top: topNote,
            middle: middleNote,
            base: baseNote
          },
          stock: Number(formData.stock)
        });

        Swal.fire({
          icon: 'success',
          title: 'Berhasil',
          text: 'Produk parfum baru berhasil diterbitkan!',
          confirmButtonColor: '#171717',
          timer: 1500
        });
      }
      setIsFormOpen(false);
    } catch (err) {
      console.error(err);
      Swal.fire({
        icon: 'error',
        title: 'Gagal',
        text: 'Gagal menyimpan produk.',
        confirmButtonColor: '#171717'
      });
    }
  };

  const handleStockAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStockPerfume) return;

    const result = validateStockAdjustment(adjustQty, adjustReason);
    if (!result.isValid) {
      setValidationErrors(result.errors);
      return;
    }
    setValidationErrors({});

    try {
      await addTransaction({
        perfumeId: selectedStockPerfume.id,
        perfumeName: `${selectedStockPerfume.brand} - ${selectedStockPerfume.name}`,
        quantity: Number(adjustQty),
        type: adjustType,
        notes: adjustReason
      });

      Swal.fire({
        icon: 'success',
        title: 'Mutasi Berhasil',
        text: `Berhasil mencatat transaksi penyesuaian stok (${adjustType} sebanyak ${adjustQty} pcs).`,
        confirmButtonColor: '#171717',
        timer: 1500
      });
      setSelectedStockPerfume(null);
    } catch (err) {
      console.error(err);
      Swal.fire({
        icon: 'error',
        title: 'Gagal',
        text: 'Terjadi kesalahan saat menyimpan transaksi mutasi stok.',
        confirmButtonColor: '#171717'
      });
    }
  };

  const filteredPerfumes = perfumes.filter(
    (p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.brand.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const totalPages = Math.ceil(filteredPerfumes.length / pageSize) || 1;
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * pageSize;
  const paginatedPerfumes = filteredPerfumes.slice(startIndex, startIndex + pageSize);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-bold text-luxury-charcoal">Kelola Produk</h2>
          <p className="text-xs text-neutral-400 font-sans">Tambah, edit, sesuaikan stock dan hapus daftar wewangian.</p>
        </div>

        <button
          id="add-perfume-btn"
          onClick={handleOpenAdd}
          className="flex items-center justify-center gap-2 px-5 py-3 bg-luxury-charcoal hover:bg-neutral-800 text-white text-xs uppercase tracking-widest font-semibold transition-all shadow-md cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Parfum</span>
        </button>
      </div>

      {/* Search bar inside admin table */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
        <input
          type="text"
          placeholder="Cari berdasarkan nama, brand, atau kategori..."
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setCurrentPage(1);
          }}
          className="w-full bg-luxury-stone border border-neutral-200 focus:border-luxury-gold py-2.5 pl-10 pr-4 text-xs font-sans focus:outline-hidden"
        />
      </div>

      {/* Products Table */}
      <div className="overflow-x-auto border border-neutral-150">
        <table className="min-w-full divide-y divide-neutral-200 text-left text-xs font-sans">
          <thead className="bg-luxury-stone text-[10px] uppercase tracking-wider text-neutral-500">
            <tr>
              <th className="px-6 py-4 font-bold">Produk</th>
              <th className="px-6 py-4 font-bold">Kategori / Sizing</th>
              <th className="px-6 py-4 font-bold">Harga</th>
              <th className="px-6 py-4 font-bold">Stok</th>
              <th className="px-6 py-4 font-bold">Terjual</th>
              <th className="px-6 py-4 font-bold text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200 bg-white">
            {filteredPerfumes.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-neutral-400 italic">
                  Tidak ada produk wewangian yang ditemukan.
                </td>
              </tr>
            ) : (
              paginatedPerfumes.map((p) => (
                <tr key={p.id} className="hover:bg-neutral-50/50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-3">
                      <img
                        src={p.image}
                        alt={p.name}
                        className="w-10 h-10 object-cover border border-neutral-150"
                        referrerPolicy="no-referrer"
                      />
                      <div>
                        <span className="block text-[9px] uppercase tracking-widest text-luxury-gold-dark font-bold">
                          {p.brand}
                        </span>
                        <span className="font-serif text-sm font-bold text-luxury-charcoal">
                          {p.name}
                        </span>
                        {((p.aromaNotes && p.aromaNotes.length > 0) || p.notes?.top) && (
                          <div className="flex flex-wrap gap-1 mt-1">
                            {(p.aromaNotes && p.aromaNotes.length > 0
                              ? p.aromaNotes
                              : [p.notes?.top, p.notes?.middle, p.notes?.base].filter(Boolean) as string[]
                            ).slice(0, 3).map((note, i) => (
                              <span
                                key={i}
                                className="inline-flex items-center text-[9px] font-sans px-1.5 py-0.2 bg-luxury-stone text-neutral-600 border border-neutral-200"
                              >
                                {note}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="block text-neutral-800 font-semibold">{p.category}</span>
                    <span className="text-[10px] text-neutral-400 font-sans block mt-0.5">{p.size}</span>
                  </td>
                  <td className="px-6 py-4 font-semibold text-neutral-800">
                    {formatRupiah(p.price)}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center space-x-2">
                      <span className={`font-bold ${p.stock <= 5 ? 'text-amber-600 animate-pulse' : 'text-neutral-800'}`}>
                        {p.stock} pcs
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedStockPerfume(p);
                          setAdjustQty(5);
                          setAdjustType('Masuk');
                          setAdjustReason('Restock Supplier');
                        }}
                        className="text-[10px] text-luxury-gold hover:underline cursor-pointer"
                      >
                        (Suaikan)
                      </button>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-neutral-500 font-mono">
                    {p.salesCount} unit
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end space-x-2">
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(p)}
                        className="p-1.5 text-neutral-500 hover:text-luxury-gold hover:bg-neutral-100 transition-colors cursor-pointer"
                        title="Edit Parfum"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const confirmResult = await Swal.fire({
                            title: 'Hapus Produk?',
                            text: `Apakah Anda yakin ingin menghapus produk "${p.brand} - ${p.name}"?`,
                            icon: 'warning',
                            showCancelButton: true,
                            confirmButtonColor: '#dc2626',
                            cancelButtonColor: '#737373',
                            confirmButtonText: 'Ya, Hapus!',
                            cancelButtonText: 'Batal'
                          });
                          if (confirmResult.isConfirmed) {
                            try {
                              await deletePerfume(p.id);
                              Swal.fire({
                                icon: 'success',
                                title: 'Berhasil',
                                text: 'Produk parfum berhasil dihapus.',
                                confirmButtonColor: '#171717',
                                timer: 1500
                              });
                            } catch (e) {
                              Swal.fire({
                                icon: 'error',
                                title: 'Gagal',
                                text: 'Gagal menghapus produk.',
                                confirmButtonColor: '#171717'
                              });
                            }
                          }
                        }}
                        className="p-1.5 text-neutral-500 hover:text-red-500 hover:bg-red-50 transition-colors cursor-pointer"
                        title="Hapus Parfum"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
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
        totalItems={filteredPerfumes.length}
        pageSize={pageSize}
        onPageChange={setCurrentPage}
        onPageSizeChange={setPageSize}
      />

      {/* FORM MODAL */}
      {isFormOpen && (
        <div id="product-form-overlay" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="relative w-full max-w-2xl bg-luxury-cream border border-luxury-gold/25 shadow-2xl p-6 sm:p-8 max-h-[90vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className="absolute top-4 right-4 p-1.5 hover:bg-luxury-stone cursor-pointer transition-colors"
            >
              <X className="w-5 h-5 text-luxury-charcoal" />
            </button>

            <h3 className="font-serif text-2xl font-bold text-luxury-charcoal mb-6">
              {editingPerfume ? 'Edit Produk Parfum' : 'Tambah Produk Parfum Baru'}
            </h3>

            <form onSubmit={handleFormSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-neutral-500 mb-1">Brand <span className="text-red-500 font-bold">*</span></label>
                  <input
                    type="text"
                    value={formData.brand}
                    onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                    placeholder="Contoh: Tom Ford, Chanel"
                    className="w-full bg-white border border-neutral-200 px-3 py-2 text-xs focus:outline-hidden focus:border-luxury-gold"
                  />
                  {validationErrors.brand && (
                    <p className="text-red-500 text-[10px] mt-1 font-semibold">{validationErrors.brand}</p>
                  )}
                </div>

                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-neutral-500 mb-1">Nama Parfum <span className="text-red-500 font-bold">*</span></label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Contoh: Oud Wood, Lost Cherry"
                    className="w-full bg-white border border-neutral-200 px-3 py-2 text-xs focus:outline-hidden focus:border-luxury-gold"
                  />
                  {validationErrors.name && (
                    <p className="text-red-500 text-[10px] mt-1 font-semibold">{validationErrors.name}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-neutral-500 mb-1">Kategori <span className="text-red-500 font-bold">*</span></label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full bg-white border border-neutral-200 px-3 py-2 text-xs focus:outline-hidden focus:border-luxury-gold"
                  >
                    {categories.map(c => (
                      <option key={c.id} value={c.name}>{c.name}</option>
                    ))}
                  </select>
                  {validationErrors.category && (
                    <p className="text-red-500 text-[10px] mt-1 font-semibold">{validationErrors.category}</p>
                  )}
                </div>

                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-neutral-500 mb-1">Gender <span className="text-red-500 font-bold">*</span></label>
                  <select
                    value={formData.gender}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value as any })}
                    className="w-full bg-white border border-neutral-200 px-3 py-2 text-xs focus:outline-hidden focus:border-luxury-gold"
                  >
                    {['Unisex', 'Men', 'Women'].map(g => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                  {validationErrors.gender && (
                    <p className="text-red-500 text-[10px] mt-1 font-semibold">{validationErrors.gender}</p>
                  )}
                </div>

                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-neutral-500 mb-1">Ukuran Default <span className="text-red-500 font-bold">*</span></label>
                  <select
                    value={formData.size}
                    onChange={(e) => setFormData({ ...formData, size: e.target.value })}
                    className="w-full bg-white border border-neutral-200 px-3 py-2 text-xs focus:outline-hidden focus:border-luxury-gold"
                  >
                    {sizes && sizes.length > 0 ? (
                      sizes.map(s => (
                        <option key={s.id} value={s.name}>{s.name}</option>
                      ))
                    ) : (
                      <>
                        <option value="50ml">50ml</option>
                        <option value="100ml">100ml</option>
                      </>
                    )}
                  </select>
                  {validationErrors.size && (
                    <p className="text-red-500 text-[10px] mt-1 font-semibold">{validationErrors.size}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-neutral-500 mb-1">Harga (IDR) <span className="text-red-500 font-bold">*</span></label>
                  <input
                    type="number"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: Number(e.target.value) })}
                    className="w-full bg-white border border-neutral-200 px-3 py-2 text-xs focus:outline-hidden focus:border-luxury-gold"
                  />
                  {validationErrors.price && (
                    <p className="text-red-500 text-[10px] mt-1 font-semibold">{validationErrors.price}</p>
                  )}
                </div>

                <div>
                  <label className="block text-[10px] uppercase tracking-wider text-neutral-500 mb-1">Stok Awal <span className="text-red-500 font-bold">*</span></label>
                  <input
                    type="number"
                    value={formData.stock}
                    onChange={(e) => setFormData({ ...formData, stock: Number(e.target.value) })}
                    className="w-full bg-white border border-neutral-200 px-3 py-2 text-xs focus:outline-hidden focus:border-luxury-gold"
                  />
                  {validationErrors.stock && (
                    <p className="text-red-500 text-[10px] mt-1 font-semibold">{validationErrors.stock}</p>
                  )}
                </div>
              </div>

              {/* PRODUCT IMAGE SELECTOR (S3 FILE UPLOAD WITH AUTO-RESIZE VS DIRECT URL LINK) */}
              <div className="space-y-2">
                <label className="block text-[10px] uppercase tracking-wider text-neutral-500 font-bold">
                  Foto Produk (S3 Storage Supported) <span className="text-red-500 font-bold">*</span>
                </label>
                
                {/* Method Toggles */}
                <div className="grid grid-cols-2 gap-1 bg-luxury-stone p-1 border border-neutral-200">
                  <button
                    type="button"
                    onClick={() => setImageInputMethod('upload')}
                    className={`flex items-center justify-center gap-1.5 py-1.5 text-[10px] uppercase tracking-wider font-bold transition-all cursor-pointer ${
                      imageInputMethod === 'upload'
                        ? 'bg-white text-luxury-charcoal shadow-sm'
                        : 'text-neutral-400 hover:text-neutral-600'
                    }`}
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Upload File (Auto Resize)
                  </button>
                  <button
                    type="button"
                    onClick={() => setImageInputMethod('url')}
                    className={`flex items-center justify-center gap-1.5 py-1.5 text-[10px] uppercase tracking-wider font-bold transition-all cursor-pointer ${
                      imageInputMethod === 'url'
                        ? 'bg-white text-luxury-charcoal shadow-sm'
                        : 'text-neutral-400 hover:text-neutral-600'
                    }`}
                  >
                    <LinkIcon className="w-3.5 h-3.5" />
                    URL Gambar / Link
                  </button>
                </div>

                {imageInputMethod === 'upload' ? (
                  <div className="space-y-3">
                    <div className="relative border-2 border-dashed border-neutral-250 hover:border-luxury-gold/50 transition-colors p-4 flex flex-col items-center justify-center text-center bg-neutral-50/50">
                      {isUploading ? (
                        <div className="flex flex-col items-center justify-center py-2 space-y-2">
                          <Loader2 className="w-8 h-8 text-luxury-gold animate-spin" />
                          <span className="text-xs text-neutral-500 font-sans font-medium">Mengompresi & Menyimpan ke S3...</span>
                        </div>
                      ) : (
                        <label className="cursor-pointer w-full h-full flex flex-col items-center justify-center">
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleImageFileChange}
                            className="hidden"
                          />
                          <Upload className="w-8 h-8 text-neutral-400 mb-2" />
                          <span className="text-xs text-luxury-charcoal font-semibold mb-0.5">Pilih File Foto Parfum</span>
                          <span className="text-[10px] text-neutral-400">JPG, PNG, WEBP (Akan dikompres otomatis &lt; 150KB)</span>
                        </label>
                      )}
                    </div>

                    {formData.image && (
                      <div className="flex items-center gap-3 p-2 bg-luxury-stone border border-neutral-200">
                        <img
                          src={formData.image}
                          alt="Pratinjau Parfum"
                          className="w-12 h-12 object-cover border border-neutral-300"
                          referrerPolicy="no-referrer"
                        />
                        <div className="flex-1 min-w-0">
                          <span className="block text-[9px] text-neutral-400 uppercase font-bold tracking-wider">URL S3 Terpilih:</span>
                          <span className="block text-[10px] text-luxury-charcoal truncate font-mono">{formData.image}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setFormData(prev => ({ ...prev, image: '' }))}
                          className="p-1 hover:bg-neutral-200 text-red-650 rounded-none cursor-pointer"
                          title="Hapus foto"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={formData.image}
                      onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                      placeholder="https://images.unsplash.com/..."
                      className="w-full bg-white border border-neutral-200 px-3 py-2 text-xs focus:outline-hidden focus:border-luxury-gold font-mono"
                    />
                    {formData.image && (
                      <div className="flex items-center gap-3 p-2 bg-luxury-stone border border-neutral-200">
                        <img
                          src={formData.image}
                          alt="Pratinjau Parfum"
                          className="w-12 h-12 object-cover border border-neutral-300"
                          referrerPolicy="no-referrer"
                        />
                        <div className="flex-1 min-w-0">
                          <span className="block text-[9px] text-neutral-400 uppercase font-bold tracking-wider">Preview Gambar:</span>
                          <span className="block text-[10px] text-luxury-charcoal truncate font-mono">{formData.image}</span>
                        </div>
                      </div>
                    )}
                  </div>
                )}
                {validationErrors.image && (
                  <p className="text-red-500 text-[10px] mt-1 font-semibold">{validationErrors.image}</p>
                )}
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-wider text-neutral-500 mb-1">Deskripsi Produk <span className="text-red-500 font-bold">*</span></label>
                <textarea
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Tulis karakteristik scent atau cerita kemewahan parfum..."
                  className="w-full bg-white border border-neutral-200 px-3 py-2 text-xs focus:outline-hidden focus:border-luxury-gold resize-none"
                />
                {validationErrors.description && (
                  <p className="text-red-500 text-[10px] mt-1 font-semibold">{validationErrors.description}</p>
                )}
              </div>

              <div className="bg-luxury-stone/80 p-4 border border-neutral-200/80 space-y-3 font-sans">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Wind className="w-4 h-4 text-luxury-gold" />
                    <span className="text-[10px] uppercase tracking-widest text-luxury-charcoal font-bold">
                      Aroma Pyramid Notes (Pilihan Aroma)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddAromaRow}
                    className="px-2.5 py-1 bg-white hover:bg-neutral-100 border border-neutral-300 text-luxury-charcoal text-[10px] font-bold uppercase tracking-wider transition-colors flex items-center gap-1 cursor-pointer shadow-2xs"
                  >
                    <Plus className="w-3.5 h-3.5 text-luxury-gold" />
                    <span>Tambah Aroma</span>
                  </button>
                </div>

                <p className="text-[10px] text-neutral-500 leading-relaxed">
                  Pilih 1 atau lebih aroma dari Master Aroma. Anda dapat menambah atau mengurangi pilihan aroma sesuai karakter olfaktori parfum.
                </p>

                {validationErrors.aromaNotes && (
                  <p className="text-red-500 text-[10px] font-semibold">{validationErrors.aromaNotes}</p>
                )}

                <div className="space-y-2">
                  {formData.aromaNotes.map((aromaVal, index) => (
                    <div key={index} className="flex items-center gap-2 bg-white p-2 border border-neutral-200 shadow-2xs">
                      <span className="w-20 flex-shrink-0 text-[10px] uppercase tracking-wider font-bold text-neutral-500 bg-neutral-100 py-1 px-2 text-center">
                        Aroma #{index + 1}
                      </span>
                      
                      <div className="flex-1">
                        <SearchableAromaSelect
                          aromas={aromas}
                          value={aromaVal}
                          onChange={(val) => handleAromaChange(index, val)}
                          placeholder="-- Pilih atau cari aroma --"
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemoveAromaRow(index)}
                        disabled={formData.aromaNotes.length <= 1}
                        className={`p-1.5 transition-colors ${
                          formData.aromaNotes.length <= 1
                            ? 'text-neutral-300 cursor-not-allowed'
                            : 'text-neutral-400 hover:text-red-600 hover:bg-red-50 cursor-pointer'
                        }`}
                        title={formData.aromaNotes.length <= 1 ? 'Minimal harus ada 1 aroma' : 'Hapus aroma ini'}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                {aromas.length === 0 && (
                  <div className="text-[10px] text-amber-700 bg-amber-50 border border-amber-200 p-2">
                    Belum ada master aroma. Silakan kelola di menu <strong>Master Aroma</strong> pada sidebar.
                  </div>
                )}
              </div>

              <button
                type="submit"
                className="w-full bg-luxury-charcoal hover:bg-neutral-800 text-white text-xs font-semibold uppercase tracking-widest py-3.5 transition-colors shadow-md mt-6 cursor-pointer"
              >
                {editingPerfume ? 'Simpan Perubahan' : 'Publish Parfum Baru'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* QUICK STOCK ADJUSTMENT DIALOG */}
      {selectedStockPerfume && (
        <div id="stock-adjust-overlay" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="relative w-full max-w-md bg-luxury-cream border border-luxury-gold/25 shadow-2xl p-6 rounded-none">
            <button
              type="button"
              onClick={() => setSelectedStockPerfume(null)}
              className="absolute top-4 right-4 p-1.5 hover:bg-luxury-stone cursor-pointer transition-colors"
            >
              <X className="w-5 h-5 text-luxury-charcoal" />
            </button>

            <h3 className="font-serif text-lg font-bold text-luxury-charcoal mb-1">
              Mutasi Penyesuaian Stok
            </h3>
            <span className="text-[10px] text-luxury-gold font-sans block mb-5 uppercase tracking-wider">
              {selectedStockPerfume.brand} - {selectedStockPerfume.name}
            </span>

            <form onSubmit={handleStockAdjustSubmit} className="space-y-4 font-sans">
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setAdjustType('Masuk');
                    setAdjustReason('Restock Supplier');
                  }}
                  className={`py-2.5 text-xs font-bold border transition-all cursor-pointer ${
                    adjustType === 'Masuk'
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                      : 'border-neutral-200 text-neutral-500'
                  }`}
                >
                  Stok Masuk (+)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAdjustType('Keluar');
                    setAdjustReason('Penyesuaian Manual');
                  }}
                  className={`py-2.5 text-xs font-bold border transition-all cursor-pointer ${
                    adjustType === 'Keluar'
                      ? 'border-red-650 bg-red-50 text-red-900'
                      : 'border-neutral-200 text-neutral-500'
                  }`}
                >
                  Stok Keluar (-)
                </button>
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-wider text-neutral-500 mb-1">
                  Jumlah Botol (Vial)
                </label>
                <input
                  type="number"
                  min={1}
                  value={adjustQty}
                  onChange={(e) => setAdjustQty(Number(e.target.value))}
                  className="w-full bg-white border border-neutral-200 px-3 py-2 text-xs focus:outline-hidden focus:border-luxury-gold"
                />
                {validationErrors.qty && (
                  <p className="text-red-500 text-[10px] mt-1 font-semibold">{validationErrors.qty}</p>
                )}
              </div>

              <div>
                <label className="block text-[10px] uppercase tracking-wider text-neutral-500 mb-1">
                  Alasan Penyesuaian
                </label>
                <input
                  type="text"
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  placeholder="e.g. Supplier Restock, Rusak, Retur"
                  className="w-full bg-white border border-neutral-200 px-3 py-2 text-xs focus:outline-hidden focus:border-luxury-gold"
                />
                {validationErrors.reason && (
                  <p className="text-red-500 text-[10px] mt-1 font-semibold">{validationErrors.reason}</p>
                )}
              </div>

              <button
                type="submit"
                className="w-full bg-luxury-charcoal hover:bg-neutral-800 text-white text-xs font-bold uppercase tracking-widest py-3 mt-4 cursor-pointer"
              >
                Simpan Penyesuaian Stok
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
