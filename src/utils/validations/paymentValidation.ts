import { ValidationResult } from './productValidation';

export function validatePayment(formData: {
  name: string;
  type: 'bank' | 'ewallet';
  accountNumber: string;
  accountName: string;
  logoUrl?: string;
}): ValidationResult {
  const errors: Record<string, string> = {};

  // Name Validation
  if (!formData.name.trim()) {
    errors.name = 'Nama bank / e-wallet wajib diisi.';
  } else if (formData.name.trim().length < 2) {
    errors.name = 'Nama bank / e-wallet minimal terdiri dari 2 karakter.';
  }

  // Type Validation
  const validTypes = ['bank', 'ewallet'];
  if (!formData.type || !validTypes.includes(formData.type)) {
    errors.type = 'Pilihan tipe metode bayar harus Bank atau E-Wallet.';
  }

  // Account Number Validation
  if (!formData.accountNumber.trim()) {
    errors.accountNumber = 'Nomor rekening atau nomor handphone wajib diisi.';
  } else if (formData.accountNumber.trim().length < 4) {
    errors.accountNumber = 'Nomor rekening atau nomor handphone minimal terdiri dari 4 digit.';
  } else if (formData.type === 'ewallet' && !/^[0-9+]+$/.test(formData.accountNumber.trim())) {
    errors.accountNumber = 'Nomor HP e-wallet hanya boleh berisi angka dan tanda +.';
  }

  // Account Name Validation
  if (!formData.accountName.trim()) {
    errors.accountName = 'Nama pemilik akun wajib diisi.';
  } else if (formData.accountName.trim().length < 3) {
    errors.accountName = 'Nama pemilik akun minimal terdiri dari 3 karakter.';
  }

  // Logo URL Validation (Optional)
  if (formData.logoUrl && formData.logoUrl.trim() !== '') {
    const isUrl = formData.logoUrl.startsWith('http://') || formData.logoUrl.startsWith('https://');
    const isBase64 = formData.logoUrl.startsWith('data:image/');
    if (!isUrl && !isBase64) {
      errors.logoUrl = 'Tautan logo harus berupa URL (http/https) atau format gambar base64 yang valid.';
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
}
