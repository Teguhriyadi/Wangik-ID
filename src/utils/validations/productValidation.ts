export interface ValidationResult {
  isValid: boolean;
  errors: Record<string, string>;
}

export function validateProduct(formData: {
  name: string;
  brand: string;
  description: string;
  price: number | string;
  image: string;
  size: string;
  category: string;
  gender: 'Unisex' | 'Men' | 'Women';
  stock: number | string;
  topNotes?: string;
  middleNotes?: string;
  baseNotes?: string;
  aromaNotes?: string[];
}): ValidationResult {
  const errors: Record<string, string> = {};

  // Name Validation
  if (!formData.name.trim()) {
    errors.name = 'Nama parfum wajib diisi.';
  } else if (formData.name.trim().length < 3) {
    errors.name = 'Nama parfum minimal terdiri dari 3 karakter.';
  }

  // Brand Validation
  if (!formData.brand.trim()) {
    errors.brand = 'Nama brand wajib diisi.';
  } else if (formData.brand.trim().length < 2) {
    errors.brand = 'Nama brand minimal terdiri dari 2 karakter.';
  }

  // Description Validation
  if (!formData.description.trim()) {
    errors.description = 'Deskripsi produk wajib diisi.';
  } else if (formData.description.trim().length < 10) {
    errors.description = 'Deskripsi produk minimal terdiri dari 10 karakter.';
  }

  // Price Validation
  const priceNum = Number(formData.price);
  if (formData.price === '' || isNaN(priceNum)) {
    errors.price = 'Harga wajib diisi dengan angka.';
  } else if (priceNum <= 0) {
    errors.price = 'Harga harus lebih besar dari Rp 0.';
  }

  // Image Validation
  if (!formData.image.trim()) {
    errors.image = 'Tautan atau file gambar wajib diisi.';
  } else {
    const isUrl = formData.image.startsWith('http://') || formData.image.startsWith('https://');
    const isBase64 = formData.image.startsWith('data:image/');
    if (!isUrl && !isBase64) {
      errors.image = 'Format gambar tidak valid. Harus berupa URL (http/https) atau unggahan file.';
    }
  }

  // Size Validation
  if (!formData.size.trim()) {
    errors.size = 'Pilihan ukuran wewangian wajib diisi.';
  }

  // Category Validation
  if (!formData.category.trim()) {
    errors.category = 'Pilihan kategori wajib diisi.';
  }

  // Gender Validation
  const validGenders = ['Unisex', 'Men', 'Women'];
  if (!formData.gender || !validGenders.includes(formData.gender)) {
    errors.gender = 'Pilihan gender harus Unisex, Men, atau Women.';
  }

  // Stock Validation
  const stockNum = Number(formData.stock);
  if (formData.stock === '' || isNaN(stockNum)) {
    errors.stock = 'Jumlah stok wajib diisi dengan angka.';
  } else if (stockNum < 0) {
    errors.stock = 'Jumlah stok tidak boleh kurang dari 0.';
  } else if (!Number.isInteger(stockNum)) {
    errors.stock = 'Jumlah stok harus berupa bilangan bulat.';
  }

  // Notes / Aroma Notes Validation
  const hasAromaNotes = formData.aromaNotes && formData.aromaNotes.some(a => a && a.trim().length > 0);
  const hasTopNotes = formData.topNotes && formData.topNotes.trim().length > 0;
  if (!hasAromaNotes && !hasTopNotes) {
    errors.aromaNotes = 'Pilih minimal 1 aroma wewangian untuk produk ini.';
    errors.topNotes = 'Pilih minimal 1 aroma wewangian.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
}

export function validateStockAdjustment(qty: number, reason: string): ValidationResult {
  const errors: Record<string, string> = {};

  if (isNaN(qty) || qty <= 0) {
    errors.qty = 'Jumlah penyesuaian stok harus berupa angka lebih besar dari 0.';
  } else if (!Number.isInteger(qty)) {
    errors.qty = 'Jumlah penyesuaian stok harus berupa bilangan bulat.';
  }

  if (!reason.trim()) {
    errors.reason = 'Alasan penyesuaian stok wajib diisi.';
  } else if (reason.trim().length < 3) {
    errors.reason = 'Alasan penyesuaian minimal terdiri dari 3 karakter.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
}
