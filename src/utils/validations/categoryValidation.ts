import { ValidationResult } from './productValidation';

export function validateCategory(name: string): ValidationResult {
  const errors: Record<string, string> = {};

  if (!name.trim()) {
    errors.name = 'Nama kategori wajib diisi.';
  } else if (name.trim().length < 2) {
    errors.name = 'Nama kategori minimal terdiri dari 2 karakter.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
}
