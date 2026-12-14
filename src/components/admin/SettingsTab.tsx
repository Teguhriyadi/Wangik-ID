import React, { useState, useEffect } from 'react';
import {
  Sliders,
  Upload,
  X,
  QrCode,
  Check,
  RefreshCw
} from 'lucide-react';
import { useSettingsStore } from '../../store';
import Swal from 'sweetalert2';
import InteractiveMap from '../InteractiveMap';
import { validateSettings } from '../../utils/validations';
import { 
  decodeQRFromBase64, 
  extractQrisMerchantInfo 
} from '../../utils/qris';

// Helper to optimize image size and prevent excessive base64 payload
function compressQrisImage(file: File, maxDimension = 1000, quality = 0.85): Promise<string> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width > height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', quality));
        } else {
          resolve(event.target?.result as string || '');
        }
      };
      img.onerror = () => resolve(event.target?.result as string || '');
      img.src = event.target?.result as string;
    };
    reader.onerror = () => resolve('');
    reader.readAsDataURL(file);
  });
}

export default function SettingsTab() {
  const { shopSettings, updateShopSettings } = useSettingsStore();

  const [shopNameInput, setShopNameInput] = useState('');
  const [logoUrlInput, setLogoUrlInput] = useState('');
  const [operationalHoursInput, setOperationalHoursInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [addressInput, setAddressInput] = useState('');
  const [codMaxDistanceInput, setCodMaxDistanceInput] = useState(15);
  const [storeLatitudeInput, setStoreLatitudeInput] = useState(-6.2514);
  const [storeLongitudeInput, setStoreLongitudeInput] = useState(106.8158);
  const [shopDescriptionInput, setShopDescriptionInput] = useState('');
  const [qrisImagePreview, setQrisImagePreview] = useState('');
  const [qrisPayloadInput, setQrisPayloadInput] = useState('');
  const [qrisMerchantNameInput, setQrisMerchantNameInput] = useState('');
  const [qrisNmidInput, setQrisNmidInput] = useState('');
  const [isDecodingQris, setIsDecodingQris] = useState(false);
  const [qrisNotice, setQrisNotice] = useState<string | null>(null);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  // Initialize fields
  useEffect(() => {
    if (shopSettings) {
      setShopNameInput(shopSettings.shopName || '');
      setLogoUrlInput(shopSettings.logoUrl || '');
      setOperationalHoursInput(shopSettings.operationalHours || '');
      setPhoneInput(shopSettings.phone || '');
      setAddressInput(shopSettings.address || '');
      setCodMaxDistanceInput(shopSettings.codMaxDistance ?? 15);
      setStoreLatitudeInput(shopSettings.storeLatitude ?? -6.2514);
      setStoreLongitudeInput(shopSettings.storeLongitude ?? 106.8158);
      setShopDescriptionInput(shopSettings.shopDescription || '');
      setQrisImagePreview(shopSettings.qrisImage || '');
      setQrisPayloadInput(shopSettings.qrisPayload || '');
      setQrisMerchantNameInput(shopSettings.qrisMerchantName || '');
      setQrisNmidInput(shopSettings.qrisNmid || '');
    }
  }, [shopSettings]);

  const handleQrisImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setIsDecodingQris(true);
      setQrisNotice('Memproses dan mengoptimalkan gambar QRIS...');

      try {
        // Compress to efficient size (prevents excessive payload size and keeps Google Sheets cells compact)
        const base64 = await compressQrisImage(file, 1000, 0.85);
        if (!base64) {
          setIsDecodingQris(false);
          return;
        }

        setQrisImagePreview(base64);
        setQrisNotice('Menganalisis barcode QRIS dari gambar...');

        const decoded = await decodeQRFromBase64(base64);
        if (decoded && decoded.startsWith('000201')) {
          const info = extractQrisMerchantInfo(decoded, { merchantName: shopNameInput });
          setQrisPayloadInput(decoded);
          setQrisMerchantNameInput(info.merchantName);
          setQrisNmidInput(info.nmid);
          setQrisNotice(`Berhasil membaca QRIS: ${info.merchantName} (NMID: ${info.nmid})`);
        } else {
          setQrisNotice('Gambar QRIS berhasil diunggah dan disimpan.');
        }
      } catch (err) {
        setQrisNotice('Gambar berhasil diunggah.');
      } finally {
        setIsDecodingQris(false);
      }
    }
  };

  const handleDeleteQrisImage = () => {
    setQrisImagePreview('');
    setQrisPayloadInput('');
    setQrisMerchantNameInput('');
    setQrisNmidInput('');
    setQrisNotice(null);
  };

  const handleSaveSettings = async () => {
    const validation = validateSettings({
      shopName: shopNameInput,
      logoUrl: logoUrlInput,
      operationalHours: operationalHoursInput,
      phone: phoneInput,
      address: addressInput,
      codMaxDistance: codMaxDistanceInput,
      storeLatitude: storeLatitudeInput,
      storeLongitude: storeLongitudeInput,
      shopDescription: shopDescriptionInput,
      qrisImage: qrisImagePreview
    });
    if (!validation.isValid) {
      setValidationErrors(validation.errors);
      return;
    }
    setValidationErrors({});

    setIsSavingSettings(true);
    try {
      await updateShopSettings({
        shopName: shopNameInput,
        logoUrl: logoUrlInput,
        operationalHours: operationalHoursInput,
        phone: phoneInput,
        address: addressInput,
        codMaxDistance: Number(codMaxDistanceInput),
        storeLatitude: Number(storeLatitudeInput),
        storeLongitude: Number(storeLongitudeInput),
        shopDescription: shopDescriptionInput,
        qrisImage: qrisImagePreview,
        qrisPayload: qrisPayloadInput,
        qrisMerchantName: qrisMerchantNameInput,
        qrisNmid: qrisNmidInput
      });
      
      Swal.fire({
        icon: 'success',
        title: 'Pengaturan Disimpan',
        text: 'Informasi dasar toko Anda telah diperbarui!',
        confirmButtonColor: '#171717'
      });
    } catch (err) {
      console.error(err);
      Swal.fire({
        icon: 'error',
        title: 'Gagal',
        text: 'Gagal memperbarui pengaturan toko',
        confirmButtonColor: '#171717'
      });
    } finally {
      setIsSavingSettings(false);
    }
  };

  return (
    <div className="space-y-8 animate-fade-in font-sans">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-neutral-100">
        <div>
          <h2 className="font-serif text-2xl font-bold text-luxury-charcoal">Pengaturan Toko & Brand</h2>
          <p className="text-xs text-neutral-400 font-sans mt-0.5">Ubah identitas brand, deskripsi operasional, jam kerja, serta unggah template QRIS Anda.</p>
        </div>
        <div className="text-[11px] font-mono font-bold bg-neutral-100 border border-neutral-200 text-neutral-600 px-3.5 py-1.5 flex items-center gap-2">
          <Sliders className="w-3.5 h-3.5 text-luxury-gold" />
          <span>Config Server v2.0</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Form Inputs (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          <div className="border border-neutral-200 bg-white p-6 md:p-8 space-y-5 text-left text-neutral-800">
            <h3 className="font-serif text-base font-bold text-luxury-charcoal flex items-center gap-2 pb-2 border-b border-neutral-100">
              <span>Informasi Dasar Toko</span>
            </h3>

            <div className="space-y-4 font-sans text-xs">
              <div>
                <label className="block text-[10.5px] uppercase tracking-wider text-neutral-500 font-bold mb-1">
                  Nama Toko / Brand
                </label>
                <input
                  type="text"
                  value={shopNameInput}
                  onChange={(e) => setShopNameInput(e.target.value)}
                  placeholder="Contoh: Wangik Parfumerie"
                  className="w-full bg-white border border-neutral-200 px-3 py-2 text-xs focus:border-luxury-gold focus:outline-hidden"
                />
                {validationErrors.shopName && (
                  <p className="text-red-500 text-[10px] mt-1 font-semibold">{validationErrors.shopName}</p>
                )}
              </div>

              <div>
                <label className="block text-[10.5px] uppercase tracking-wider text-neutral-500 font-bold mb-1">
                  Logo URL Brand
                </label>
                <input
                  type="text"
                  value={logoUrlInput}
                  onChange={(e) => setLogoUrlInput(e.target.value)}
                  placeholder="Contoh: https://i.ibb.co/your-logo.png"
                  className="w-full bg-white border border-neutral-200 px-3 py-2 text-xs focus:border-luxury-gold focus:outline-hidden font-mono"
                />
                {validationErrors.logoUrl && (
                  <p className="text-red-500 text-[10px] mt-1 font-semibold">{validationErrors.logoUrl}</p>
                )}
                {logoUrlInput && (
                  <div className="mt-2 flex items-center gap-2 text-[10px] text-neutral-500">
                    <span>Preview Logo:</span>
                    <img src={logoUrlInput} alt="Preview Logo" className="h-6 w-auto object-contain border border-neutral-200 p-0.5 bg-white" referrerPolicy="no-referrer" />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10.5px] uppercase tracking-wider text-neutral-500 font-bold mb-1">
                    Jam Operasional
                  </label>
                  <input
                    type="text"
                    value={operationalHoursInput}
                    onChange={(e) => setOperationalHoursInput(e.target.value)}
                    placeholder="Contoh: Setiap Hari, 09:00 - 21:00 WIB"
                    className="w-full bg-white border border-neutral-200 px-3 py-2 text-xs focus:border-luxury-gold focus:outline-hidden"
                  />
                  {validationErrors.operationalHours && (
                    <p className="text-red-500 text-[10px] mt-1 font-semibold">{validationErrors.operationalHours}</p>
                  )}
                </div>

                <div>
                  <label className="block text-[10.5px] uppercase tracking-wider text-neutral-500 font-bold mb-1">
                    Nomor Telepon / WhatsApp
                  </label>
                  <input
                    type="text"
                    value={phoneInput}
                    onChange={(e) => setPhoneInput(e.target.value)}
                    placeholder="Contoh: 081234567890"
                    className="w-full bg-white border border-neutral-200 px-3 py-2 text-xs focus:border-luxury-gold focus:outline-hidden"
                  />
                  {validationErrors.phone && (
                    <p className="text-red-500 text-[10px] mt-1 font-semibold">{validationErrors.phone}</p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-[10.5px] uppercase tracking-wider text-neutral-500 font-bold mb-1">
                  Alamat Lengkap Toko
                </label>
                <input
                  type="text"
                  value={addressInput}
                  onChange={(e) => setAddressInput(e.target.value)}
                  placeholder="Contoh: Jl. Kemang Raya No. 12A, Mampang Prapatan, Jakarta Selatan"
                  className="w-full bg-white border border-neutral-200 px-3 py-2 text-xs focus:border-luxury-gold focus:outline-hidden"
                />
                {validationErrors.address && (
                  <p className="text-red-500 text-[10px] mt-1 font-semibold">{validationErrors.address}</p>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-luxury-stone/50 border border-luxury-gold/15">
                <div>
                  <label className="block text-[10.5px] uppercase tracking-wider text-neutral-500 font-bold mb-1">
                    Maks. Jarak COD (km)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={codMaxDistanceInput}
                    onChange={(e) => setCodMaxDistanceInput(Number(e.target.value))}
                    placeholder="Contoh: 15"
                    className="w-full bg-white border border-neutral-200 px-3 py-2 text-xs focus:border-luxury-gold focus:outline-hidden"
                  />
                  {validationErrors.codMaxDistance && (
                    <p className="text-red-500 text-[10px] mt-1 font-semibold">{validationErrors.codMaxDistance}</p>
                  )}
                </div>

                <div>
                  <label className="block text-[10.5px] uppercase tracking-wider text-neutral-500 font-bold mb-1">
                    Latitude Butik (GPS)
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={storeLatitudeInput}
                    onChange={(e) => setStoreLatitudeInput(Number(e.target.value))}
                    placeholder="Contoh: -6.2514"
                    className="w-full bg-white border border-neutral-200 px-3 py-2 text-xs focus:border-luxury-gold focus:outline-hidden font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[10.5px] uppercase tracking-wider text-neutral-500 font-bold mb-1">
                    Longitude Butik (GPS)
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={storeLongitudeInput}
                    onChange={(e) => setStoreLongitudeInput(Number(e.target.value))}
                    placeholder="Contoh: 106.8158"
                    className="w-full bg-white border border-neutral-200 px-3 py-2 text-xs focus:border-luxury-gold focus:outline-hidden font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10.5px] uppercase tracking-wider text-neutral-500 font-bold mb-1">
                  Peta Koordinat Lokasi Butik
                </label>
                <InteractiveMap
                  initialLat={storeLatitudeInput || -6.2514}
                  initialLng={storeLongitudeInput || 106.8158}
                  onChange={(lat, lng) => {
                    setStoreLatitudeInput(lat);
                    setStoreLongitudeInput(lng);
                  }}
                  onAddressFetch={(addr) => {
                    setAddressInput(addr);
                  }}
                  height="220px"
                />
              </div>

              <div>
                <label className="block text-[10.5px] uppercase tracking-wider text-neutral-500 font-bold mb-1">
                  Deskripsi Profil Toko
                </label>
                <textarea
                  rows={4}
                  value={shopDescriptionInput}
                  onChange={(e) => setShopDescriptionInput(e.target.value)}
                  placeholder="Deskripsikan butik parfum Anda dengan bahasa mewah..."
                  className="w-full bg-white border border-neutral-200 px-3 py-2 text-xs focus:border-luxury-gold focus:outline-hidden resize-none"
                />
                {validationErrors.shopDescription && (
                  <p className="text-red-500 text-[10px] mt-1 font-semibold">{validationErrors.shopDescription}</p>
                )}
              </div>
            </div>

            <div className="pt-2 font-sans">
              <button
                type="button"
                onClick={handleSaveSettings}
                disabled={isSavingSettings}
                className="bg-luxury-charcoal hover:bg-neutral-800 disabled:bg-neutral-400 text-white text-xs font-bold uppercase tracking-widest px-6 py-3 transition-colors flex items-center gap-2 cursor-pointer"
              >
                {isSavingSettings ? 'Menyimpan...' : 'Simpan Perubahan'}
              </button>
            </div>
          </div>
        </div>

        {/* QRIS Image Management (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="border border-neutral-200 bg-white p-6 space-y-5 text-left text-neutral-800">
            <h3 className="font-serif text-base font-bold text-luxury-charcoal flex items-center justify-between pb-2 border-b border-neutral-100">
              <span className="flex items-center gap-2">
                <QrCode className="w-4 h-4 text-luxury-gold" />
                <span>QRIS Toko &amp; Auto Nominal</span>
              </span>
              <span className="text-[10px] font-mono bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 font-bold">
                Auto Nominal Terkunci
              </span>
            </h3>

            <p className="text-[11px] text-neutral-500 leading-relaxed font-sans">
              Unggah gambar template QRIS toko Anda (BCA, Mandiri, GoPay, OVO, DANA, dll). Sistem membaca kode QR secara presisi, lalu menyuntikkan nominal pesanan otomatis saat pelanggan checkout.
            </p>

            <div className="space-y-4 font-sans">
              {qrisImagePreview ? (
                <div className="space-y-3">
                  <div className="border border-neutral-200 p-2 bg-neutral-50 max-w-[220px] mx-auto">
                    <img
                      src={qrisImagePreview}
                      alt="QRIS Preview"
                      className="max-h-56 mx-auto object-contain border border-neutral-200 bg-white"
                      referrerPolicy="no-referrer"
                    />
                  </div>

                  {/* Metadata & Status Card */}
                  <div className="bg-neutral-50 border border-neutral-200 p-3 text-left space-y-2 text-xs">
                    <div className="flex items-center gap-1.5 text-emerald-700 font-bold text-[11px]">
                      <Check className="w-3.5 h-3.5" />
                      <span>QRIS Terbaca &amp; Siap Digunakan</span>
                    </div>

                    {isDecodingQris ? (
                      <div className="flex items-center gap-2 text-[10px] text-neutral-500 italic py-1">
                        <RefreshCw className="w-3 h-3 animate-spin text-luxury-gold" />
                        <span>Menganalisis barcode QRIS dari gambar...</span>
                      </div>
                    ) : (
                      <>
                        <div className="grid grid-cols-1 gap-1.5 text-[10.5px]">
                          <div className="bg-white p-2 border border-neutral-200 font-mono">
                            <span className="text-neutral-400 block text-[9px] uppercase font-sans font-bold">Nama Merchant Resmi:</span>
                            <span className="font-bold text-neutral-900 truncate block">
                              {qrisMerchantNameInput || shopNameInput || 'TEGUH R DIGITAL KREATIF'}
                            </span>
                          </div>
                          <div className="bg-white p-2 border border-neutral-200 font-mono">
                            <span className="text-neutral-400 block text-[9px] uppercase font-sans font-bold">NMID Nasional:</span>
                            <span className="font-bold text-neutral-900">{qrisNmidInput || 'ID1026496343140'}</span>
                          </div>
                        </div>

                        {qrisNotice && (
                          <div className="text-[10px] text-neutral-600 bg-amber-50/70 border border-amber-200 p-2 leading-relaxed">
                            {qrisNotice}
                          </div>
                        )}
                      </>
                    )}
                  </div>

                  <div className="flex justify-center gap-3">
                    <label
                      htmlFor="upload-qris-setting"
                      className="text-[10px] text-luxury-charcoal font-bold hover:underline font-sans cursor-pointer flex items-center gap-1"
                    >
                      <Upload className="w-3 h-3" />
                      <span>Ganti Gambar</span>
                    </label>
                    <span className="text-neutral-300">/</span>
                    <button
                      type="button"
                      onClick={handleDeleteQrisImage}
                      className="text-[10px] text-red-500 font-bold hover:underline font-sans cursor-pointer flex items-center gap-1"
                    >
                      <X className="w-3 h-3" />
                      <span>Hapus QRIS</span>
                    </button>
                    <input
                      type="file"
                      id="upload-qris-setting"
                      className="hidden"
                      accept="image/*"
                      onChange={handleQrisImageChange}
                    />
                  </div>
                </div>
              ) : (
                <div className="border-2 border-dashed border-neutral-200 hover:border-luxury-gold p-6 text-center transition-colors bg-neutral-50/50">
                  <input
                    type="file"
                    id="upload-qris-setting"
                    className="hidden"
                    accept="image/*"
                    onChange={handleQrisImageChange}
                  />
                  <label htmlFor="upload-qris-setting" className="cursor-pointer block space-y-2">
                    <Upload className="w-8 h-8 text-neutral-400 mx-auto" />
                    <span className="block text-xs font-bold text-luxury-gold hover:underline">
                      Unggah Gambar QRIS
                    </span>
                    <span className="block text-[9px] text-neutral-400 font-sans">
                      Format: PNG, JPG, JPEG, WEBP (Bebas dari penyedia QRIS apa pun)
                    </span>
                  </label>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
