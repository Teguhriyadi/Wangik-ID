import { ValidationResult } from './productValidation';

export function validateSlide(formData: {
  image: string;
  tag: string;
  iconType: string;
  title: string;
  subtitle: string;
  expiryDate?: string | null;
}): ValidationResult {
  const errors: Record<string, string> = {};

  // Image Validation
  if (!formData.image.trim()) {
    errors.image = 'Tautan gambar promo wajib diisi.';
  } else {
    const isUrl = formData.image.startsWith('http://') || formData.image.startsWith('https://');
    const isBase64 = formData.image.startsWith('data:image/');
    if (!isUrl && !isBase64) {
      errors.image = 'Format gambar tidak valid. Harus berupa URL (http/https) atau base64.';
    }
  }

  // Tag Validation
  if (!formData.tag.trim()) {
    errors.tag = 'Label/Tag promo wajib diisi.';
  } else if (formData.tag.trim().length < 2) {
    errors.tag = 'Label/Tag minimal terdiri dari 2 karakter.';
  }

  // Title Validation
  if (!formData.title.trim()) {
    errors.title = 'Judul promo wajib diisi.';
  } else if (formData.title.trim().length < 3) {
    errors.title = 'Judul promo minimal terdiri dari 3 karakter.';
  }

  // Subtitle Validation
  if (!formData.subtitle.trim()) {
    errors.subtitle = 'Sub-judul promo wajib diisi.';
  } else if (formData.subtitle.trim().length < 5) {
    errors.subtitle = 'Sub-judul promo minimal terdiri dari 5 karakter.';
  }

  // Expiry Date Validation (Optional)
  if (formData.expiryDate) {
    const timestamp = Date.parse(formData.expiryDate);
    if (isNaN(timestamp)) {
      errors.expiryDate = 'Format tanggal kadaluwarsa tidak valid.';
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
}
