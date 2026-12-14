import { ValidationResult } from './productValidation';

export function validateFaq(formData: {
  question: string;
  answer: string;
  orderIndex: number | string;
}): ValidationResult {
  const errors: Record<string, string> = {};

  if (!formData.question.trim()) {
    errors.question = 'Pertanyaan wajib diisi.';
  } else if (formData.question.trim().length < 5) {
    errors.question = 'Pertanyaan minimal terdiri dari 5 karakter.';
  }

  if (!formData.answer.trim()) {
    errors.answer = 'Jawaban penjelasan wajib diisi.';
  } else if (formData.answer.trim().length < 10) {
    errors.answer = 'Jawaban penjelasan minimal terdiri dari 10 karakter.';
  }

  const orderNum = Number(formData.orderIndex);
  if (formData.orderIndex === '' || isNaN(orderNum)) {
    errors.orderIndex = 'Nomor urut tampil wajib berupa angka.';
  } else if (orderNum < 1) {
    errors.orderIndex = 'Nomor urut tampil minimal bernilai 1.';
  } else if (!Number.isInteger(orderNum)) {
    errors.orderIndex = 'Nomor urut tampil harus berupa bilangan bulat.';
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
}
