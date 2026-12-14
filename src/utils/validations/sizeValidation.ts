import { ValidationResult } from './productValidation';

export function validateSize(name: string): ValidationResult {
  const errors: Record<string, string> = {};

  if (!name.trim()) {
    errors.name = 'Nama ukuran wewangian wajib diisi.';
  } else if (!/^\d+ml$/i.test(name.trim()) && name.trim().length < 2) {
    // Basic recommendation, but allow general size inputs if they satisfy a minimal length
    errors.name = 'Nama ukuran harus valid (contoh: 50ml, 100ml, dll).';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
}
