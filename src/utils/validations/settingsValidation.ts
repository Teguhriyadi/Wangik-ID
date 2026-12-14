import { ValidationResult } from './productValidation';

export function validateSettings(formData: {
  shopName: string;
  logoUrl?: string;
  operationalHours: string;
  phone: string;
  address: string;
  codMaxDistance: number | string;
  storeLatitude: number | string;
  storeLongitude: number | string;
  shopDescription?: string;
  qrisImage?: string;
}): ValidationResult {
  const errors: Record<string, string> = {};

  // Shop Name Validation
  if (!formData.shopName.trim()) {
    errors.shopName = 'Nama toko / brand wajib diisi.';
  } else if (formData.shopName.trim().length < 3) {
    errors.shopName = 'Nama toko minimal terdiri dari 3 karakter.';
  }

  // Logo URL Validation (Optional)
  if (formData.logoUrl && formData.logoUrl.trim() !== '') {
    const isUrl = formData.logoUrl.startsWith('http://') || formData.logoUrl.startsWith('https://');
    const isBase64 = formData.logoUrl.startsWith('data:image/');
    if (!isUrl && !isBase64) {
      errors.logoUrl = 'Tautan logo toko harus berupa URL (http/https) atau base64.';
    }
  }

  // Operational Hours Validation
  if (!formData.operationalHours.trim()) {
    errors.operationalHours = 'Jam operasional toko wajib diisi.';
  } else if (formData.operationalHours.trim().length < 5) {
    errors.operationalHours = 'Jam operasional minimal terdiri dari 5 karakter.';
  }

  // Phone Validation
  const phoneClean = formData.phone.trim();
  if (!phoneClean) {
    errors.phone = 'Nomor telepon toko wajib diisi.';
  } else if (phoneClean.length < 8) {
    errors.phone = 'Nomor telepon minimal terdiri dari 8 digit.';
  } else if (!/^[0-9+\s-]+$/.test(phoneClean)) {
    errors.phone = 'Nomor telepon hanya boleh berisi angka, spasi, tanda hubung (-), dan tanda +.';
  }

  // Address Validation
  if (!formData.address.trim()) {
    errors.address = 'Alamat fisik toko wajib diisi.';
  } else if (formData.address.trim().length < 10) {
    errors.address = 'Alamat fisik minimal terdiri dari 10 karakter.';
  }

  // COD Max Distance Validation
  const distanceNum = Number(formData.codMaxDistance);
  if (formData.codMaxDistance === '' || isNaN(distanceNum)) {
    errors.codMaxDistance = 'Jarak maksimum COD wajib diisi dengan angka.';
  } else if (distanceNum < 0) {
    errors.codMaxDistance = 'Jarak maksimum COD tidak boleh kurang dari 0 km.';
  }

  // Latitude Validation
  const latNum = Number(formData.storeLatitude);
  if (formData.storeLatitude === '' || isNaN(latNum)) {
    errors.storeLatitude = 'Garis lintang (Latitude) peta wajib diisi dengan angka.';
  } else if (latNum < -90 || latNum > 90) {
    errors.storeLatitude = 'Latitude harus bernilai di antara -90 derajat dan 90 derajat.';
  }

  // Longitude Validation
  const lngNum = Number(formData.storeLongitude);
  if (formData.storeLongitude === '' || isNaN(lngNum)) {
    errors.storeLongitude = 'Garis bujur (Longitude) peta wajib diisi dengan angka.';
  } else if (lngNum < -180 || lngNum > 180) {
    errors.storeLongitude = 'Longitude harus bernilai di antara -180 derajat dan 180 derajat.';
  }

  // Shop Description Validation (Optional)
  if (formData.shopDescription && formData.shopDescription.trim() !== '') {
    if (formData.shopDescription.trim().length < 10) {
      errors.shopDescription = 'Deskripsi toko minimal terdiri dari 10 karakter jika diisi.';
    }
  }

  // QRIS Image Validation (Optional)
  if (formData.qrisImage && formData.qrisImage.trim() !== '') {
    const isUrl = formData.qrisImage.startsWith('http://') || formData.qrisImage.startsWith('https://');
    const isBase64 = formData.qrisImage.startsWith('data:image/');
    if (!isUrl && !isBase64) {
      errors.qrisImage = 'Gambar QRIS harus berupa URL (http/https) atau base64.';
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors
  };
}
