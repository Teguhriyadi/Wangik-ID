import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Minus, Plus, Trash2, ArrowRight, CreditCard, Building, Truck } from 'lucide-react';
import { CartItem, PaymentMethod, ShopSettings } from '../types';
import Swal from 'sweetalert2';
import InteractiveMap from './InteractiveMap';

function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Radius of the earth in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c; // Distance in km
}

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  cart: CartItem[];
  onUpdateQuantity: (perfumeId: string, size: string, action: 'increase' | 'decrease') => void;
  onRemoveItem: (perfumeId: string, size: string) => void;
  onCheckout: (customerName: string, customerEmail: string, paymentMethod: string, paymentDetails: any) => void;
  paymentMethods: PaymentMethod[];
  shopSettings: ShopSettings;
  userEmail?: string;
  userName?: string;
}

export default function CartDrawer({
  isOpen,
  onClose,
  cart,
  onUpdateQuantity,
  onRemoveItem,
  onCheckout,
  paymentMethods,
  shopSettings,
  userEmail = '',
  userName = ''
}: CartDrawerProps) {
  const [customerName, setCustomerName] = useState(userName || '');
  const [customerEmail, setCustomerEmail] = useState(userEmail || '');
  const [paymentType, setPaymentType] = useState<'bank' | 'ewallet'>('bank');
  
  const activeBanks = paymentMethods.filter(pm => pm.isActive && pm.type === 'bank');
  const activeWallets = paymentMethods.filter(pm => pm.isActive && pm.type === 'ewallet');

  const [selectedMethod, setSelectedMethod] = useState(() => {
    return activeBanks[0]?.name || 'BCA';
  });
  const [phoneOrAccount, setPhoneOrAccount] = useState('');
  const [error, setError] = useState('');

  // COD Geolocation specific states
  const [codAddress, setCodAddress] = useState('');
  const [mapAddress, setMapAddress] = useState('');
  const [addressDetail, setAddressDetail] = useState('');
  const [codLatitude, setCodLatitude] = useState<number | null>(null);
  const [codLongitude, setCodLongitude] = useState<number | null>(null);

  // Sync address detail and map auto-address into codAddress
  useEffect(() => {
    const combined = [addressDetail.trim(), mapAddress.trim()].filter(Boolean).join(', ');
    setCodAddress(combined);
  }, [addressDetail, mapAddress]);

  const computedDistance = (() => {
    if (codLatitude === null || codLongitude === null) return null;
    const storeLat = shopSettings.storeLatitude !== undefined ? shopSettings.storeLatitude : -6.2514;
    const storeLng = shopSettings.storeLongitude !== undefined ? shopSettings.storeLongitude : 106.8158;
    return calculateDistance(storeLat, storeLng, codLatitude, codLongitude);
  })();

  const handleSetSimulationPreset = (lat: number, lng: number, addressPreset: string) => {
    setCodLatitude(lat);
    setCodLongitude(lng);
    setMapAddress(addressPreset);
    Swal.fire({
      icon: 'info',
      title: 'Simulasi Lokasi Diaktifkan',
      text: `Lokasi disimulasikan di: ${addressPreset}`,
      timer: 2000,
      showConfirmButton: false
    });
  };

  // Update inputs if user logs in
  useEffect(() => {
    if (userName) setCustomerName(userName);
    if (userEmail) setCustomerEmail(userEmail);
  }, [userName, userEmail]);

  const subtotal = cart.reduce((total, item) => {
    // Calculate size price
    let itemPrice = item.perfume.price;
    if (item.perfume.size !== item.selectedSize) {
      if (item.perfume.size === '100ml' && item.selectedSize === '50ml') {
        itemPrice = Math.round(item.perfume.price * 0.7);
      } else if (item.perfume.size === '50ml' && item.selectedSize === '100ml') {
        itemPrice = Math.round(item.perfume.price * 1.4);
      }
    }
    return total + (itemPrice * item.quantity);
  }, 0);

  const adminFee = 0;
  const total = subtotal + adminFee;

  const handleCheckoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (cart.length === 0) {
      setError('Keranjang Anda kosong.');
      return;
    }
    if (!customerName.trim()) {
      setError('Nama lengkap wajib diisi.');
      return;
    }
    if (!customerEmail.trim() || !customerEmail.includes('@')) {
      setError('Email yang valid wajib diisi.');
      return;
    }
    if (paymentType === 'ewallet' && selectedMethod !== 'QRIS' && !phoneOrAccount.trim()) {
      setError('Nomor HP E-Wallet wajib diisi.');
      return;
    }

    const paymentDetails: any = {};
    let finalPaymentMethod = '';
    
    if (paymentType === 'bank') {
      paymentDetails.bankName = selectedMethod;
      paymentDetails.accountNumber = selectedMethod === 'BCA' ? '8720192831' : selectedMethod === 'Mandiri' ? '123000987112' : '900234123321';
      finalPaymentMethod = `Bank Transfer (${selectedMethod})`;
    } else if (paymentType === 'ewallet') {
      paymentDetails.eWalletType = selectedMethod;
      paymentDetails.phoneNumber = selectedMethod === 'QRIS' ? 'Dinamis Otomatis' : phoneOrAccount;
      finalPaymentMethod = `E-Wallet (${selectedMethod})`;
    } else {
      // Validate COD
      if (!addressDetail.trim()) {
        setError('Detail alamat jalan, RT/RW, atau nomor rumah wajib diisi.');
        return;
      }
      if (!mapAddress.trim() || codLatitude === null || codLongitude === null) {
        setError('Lokasi GPS / Titik koordinat peta wajib ditentukan.');
        return;
      }

      // Calculate distance
      const storeLat = shopSettings.storeLatitude !== undefined ? shopSettings.storeLatitude : -6.2514;
      const storeLng = shopSettings.storeLongitude !== undefined ? shopSettings.storeLongitude : 106.8158;
      const maxDist = shopSettings.codMaxDistance !== undefined ? shopSettings.codMaxDistance : 15;

      const distance = calculateDistance(storeLat, storeLng, codLatitude, codLongitude);

      if (distance > maxDist) {
        Swal.fire({
          icon: 'error',
          title: 'Lokasi Diluar Jangkauan COD',
          html: `<div class="text-left text-xs font-sans space-y-2 leading-relaxed text-neutral-600">
            <p>Maaf, jarak pengantaran COD Anda sebesar <strong>${distance.toFixed(1)} km</strong> melebihi batas maksimal jangkauan kurir kami yang ditentukan sebesar <strong>${maxDist} km</strong>.</p>
            <p class="font-semibold text-neutral-800">Silakan pilih metode pembayaran Bank Transfer atau E-Wallet untuk pesanan Anda, atau gunakan alamat lain.</p>
          </div>`,
          confirmButtonColor: '#171717'
        });
        setError(`Jarak COD (${distance.toFixed(1)} km) di luar batas (${maxDist} km).`);
        return;
      }

      paymentDetails.codStatus = 'Menunggu Konfirmasi Kurir';
      paymentDetails.codAddress = codAddress;
      paymentDetails.codLatitude = codLatitude;
      paymentDetails.codLongitude = codLongitude;
      paymentDetails.codDistance = parseFloat(distance.toFixed(2));
      finalPaymentMethod = 'COD (Bayar di Tempat)';
    }

    onCheckout(customerName, customerEmail, finalPaymentMethod, paymentDetails);
  };

  const formatRupiah = (value: number) => {
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(value);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div id="cart-drawer-overlay" className="fixed inset-0 z-50 overflow-hidden">
          {/* Overlay Background */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-xs"
          />

          {/* Sliding Sidebar panel */}
          <div className="absolute inset-y-0 right-0 max-w-full flex pl-4 sm:pl-10">
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'tween', duration: 0.35 }}
              className="w-full max-w-md md:max-w-3xl lg:max-w-4xl bg-luxury-cream border-l border-luxury-gold/15 shadow-2xl flex flex-col"
            >
              {/* Drawer Header */}
              <div className="p-6 border-b border-luxury-gold/10 flex items-center justify-between">
                <div>
                  <h2 className="font-serif text-xl font-bold text-luxury-charcoal">Keranjang Belanja</h2>
                  <span className="text-[10px] uppercase tracking-wider text-luxury-gold-dark font-sans block">
                    {cart.length} item wewangian terpilih
                  </span>
                </div>
                <button
                  id="close-cart-drawer"
                  onClick={onClose}
                  className="p-1 hover:bg-luxury-stone transition-colors border border-transparent hover:border-neutral-200"
                >
                  <X className="w-5 h-5 text-luxury-charcoal" />
                </button>
              </div>

              {/* Drawer Main Content */}
              {cart.length === 0 ? (
                <div className="flex-1 overflow-y-auto p-6 flex flex-col items-center justify-center space-y-3">
                  <div className="w-16 h-16 bg-luxury-stone flex items-center justify-center text-neutral-400">
                    <Trash2 className="w-6 h-6 text-neutral-400" />
                  </div>
                  <p className="font-serif text-lg text-neutral-500">Keranjang Masih Kosong</p>
                  <p className="text-xs text-neutral-400 max-w-xs leading-relaxed text-center">
                    Jelajahi halaman parfum kami dan tambahkan aroma favorit Anda untuk memulai belanja.
                  </p>
                </div>
              ) : (
                <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden">
                  {/* Left Side: Product List */}
                  <div className="w-full md:w-1/2 p-6 border-b md:border-b-0 md:border-r border-neutral-100 flex flex-col min-h-0 bg-white/40">
                    <h3 className="font-serif text-xs font-bold text-luxury-charcoal uppercase tracking-wider mb-3 flex-shrink-0">
                      Daftar Item Belanja
                    </h3>
                    <div className="flex-1 overflow-y-auto pr-1 min-h-0">
                      {error && (
                        <div className="p-3 mb-4 bg-red-50 text-red-600 text-xs border-l-2 border-red-500 font-sans">
                          {error}
                        </div>
                      )}
                      <div className="divide-y divide-neutral-100">
                        {cart.map((item) => {
                          // Calc exact size price
                          let sizePrice = item.perfume.price;
                          if (item.perfume.size !== item.selectedSize) {
                            if (item.perfume.size === '100ml' && item.selectedSize === '50ml') {
                              sizePrice = Math.round(item.perfume.price * 0.7);
                            } else if (item.perfume.size === '50ml' && item.selectedSize === '100ml') {
                              sizePrice = Math.round(item.perfume.price * 1.4);
                            }
                          }

                          return (
                            <div key={`${item.perfume.id}-${item.selectedSize}`} className="py-4 flex items-start space-x-4">
                              <img
                                src={item.perfume.image}
                                alt={item.perfume.name}
                                className="w-14 h-14 object-cover border border-neutral-100 flex-shrink-0"
                                referrerPolicy="no-referrer"
                              />
                              <div className="flex-1 min-w-0">
                                <span className="block text-[9px] uppercase tracking-widest text-luxury-gold-dark font-sans font-bold">
                                  {item.perfume.brand}
                                </span>
                                <h4 className="font-serif text-sm font-bold text-luxury-charcoal truncate">
                                  {item.perfume.name}
                                </h4>
                                <span className="inline-block bg-neutral-100 text-neutral-500 text-[9px] font-sans px-1.5 py-0.5 uppercase tracking-wider font-semibold mt-0.5">
                                  Ukuran: {item.selectedSize}
                                </span>
                                
                                <div className="flex items-center justify-between mt-3">
                                  <div className="flex items-center space-x-2 border border-neutral-200 bg-white">
                                    <button
                                      id={`dec-qty-${item.perfume.id}-${item.selectedSize}`}
                                      onClick={() => onUpdateQuantity(item.perfume.id, item.selectedSize, 'decrease')}
                                      className="p-1 hover:bg-neutral-50 text-neutral-500"
                                    >
                                      <Minus className="w-3 h-3" />
                                    </button>
                                    <span className="text-xs font-sans font-semibold px-2 text-neutral-800">
                                      {item.quantity}
                                    </span>
                                    <button
                                      id={`inc-qty-${item.perfume.id}-${item.selectedSize}`}
                                      onClick={() => onUpdateQuantity(item.perfume.id, item.selectedSize, 'increase')}
                                      className="p-1 hover:bg-neutral-50 text-neutral-500"
                                    >
                                      <Plus className="w-3 h-3" />
                                    </button>
                                  </div>

                                  <span className="text-xs font-sans font-semibold text-luxury-charcoal">
                                    {formatRupiah(sizePrice * item.quantity)}
                                  </span>
                                </div>
                              </div>

                              <button
                                id={`remove-${item.perfume.id}-${item.selectedSize}`}
                                onClick={() => onRemoveItem(item.perfume.id, item.selectedSize)}
                                className="p-1.5 hover:bg-red-50 text-neutral-400 hover:text-red-500 transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Right Side: Form (Informasi Pengiriman & Metode Pembayaran) */}
                  <div className="w-full md:w-1/2 p-6 flex flex-col min-h-0 bg-luxury-cream">
                    <div className="flex-1 overflow-y-auto pr-1 min-h-0 space-y-6">
                      <div className="space-y-4">
                        <h3 className="font-serif text-xs font-bold text-luxury-charcoal uppercase tracking-wider">
                          Informasi Pengiriman
                        </h3>

                        <div className="space-y-3">
                          <div>
                            <label className="block text-[10px] uppercase tracking-wider text-neutral-500 mb-1 font-sans">
                              Nama Penerima
                            </label>
                            <input
                              type="text"
                              required
                              value={customerName}
                              onChange={(e) => setCustomerName(e.target.value)}
                              placeholder="Nama lengkap"
                              className="w-full bg-white border border-neutral-200 focus:border-luxury-gold px-3 py-2 text-xs font-sans focus:outline-hidden"
                            />
                          </div>

                          <div>
                            <label className="block text-[10px] uppercase tracking-wider text-neutral-500 mb-1 font-sans">
                              Alamat Email
                            </label>
                            <input
                              type="email"
                              required
                              value={customerEmail}
                              onChange={(e) => setCustomerEmail(e.target.value)}
                              placeholder="email@penerima.com"
                              className="w-full bg-white border border-neutral-200 focus:border-luxury-gold px-3 py-2 text-xs font-sans focus:outline-hidden"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Payment Methods Section */}
                      <div className="pt-3 space-y-3">
                        <label className="block text-[10px] uppercase tracking-wider text-neutral-500 font-sans font-bold">
                          Metode Pembayaran
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setPaymentType('bank');
                              setSelectedMethod(activeBanks[0]?.name || 'BCA');
                            }}
                            className={`flex flex-col items-center justify-center gap-1.5 py-2 px-1 border text-[10px] font-bold ${
                              paymentType === 'bank'
                                ? 'border-luxury-charcoal bg-luxury-charcoal text-white'
                                : 'border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50'
                            }`}
                          >
                            <Building className="w-3.5 h-3.5" />
                            <span className="text-center">Transfer Bank</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setPaymentType('ewallet');
                              setSelectedMethod(activeWallets[0]?.name || 'QRIS');
                            }}
                            className={`flex flex-col items-center justify-center gap-1.5 py-2 px-1 border text-[10px] font-bold ${
                              paymentType === 'ewallet'
                                ? 'border-luxury-charcoal bg-luxury-charcoal text-white'
                                : 'border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50'
                            }`}
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                            <span className="text-center">QRIS/E-Wallet</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setPaymentType('cod' as any);
                              setSelectedMethod('COD');
                            }}
                            className={`flex flex-col items-center justify-center gap-1.5 py-2 px-1 border text-[10px] font-bold rounded-none ${
                              (paymentType as string) === 'cod'
                                ? 'border-luxury-charcoal bg-luxury-charcoal text-white'
                                : 'border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50'
                            }`}
                          >
                            <Truck className="w-3.5 h-3.5" />
                            <span className="text-center">COD</span>
                          </button>
                        </div>

                        {paymentType === 'bank' ? (
                          <div className="space-y-2">
                            <label className="block text-[9px] uppercase tracking-wider text-neutral-400 font-sans">
                              Pilih Bank Tujuan
                            </label>
                            <div className="grid grid-cols-3 gap-2">
                              {activeBanks.map((bank) => (
                                <button
                                  key={bank.id}
                                  type="button"
                                  onClick={() => setSelectedMethod(bank.name)}
                                  className={`py-1.5 border text-[10px] font-bold ${
                                    selectedMethod === bank.name && paymentType === 'bank'
                                      ? 'border-luxury-gold bg-luxury-gold/5 text-luxury-gold-dark'
                                      : 'border-neutral-200 text-neutral-500 hover:border-neutral-300'
                                  }`}
                                >
                                  {bank.name}
                                </button>
                              ))}
                              {activeBanks.length === 0 && (
                                <span className="col-span-3 text-[10px] text-amber-600 italic">Tidak ada bank aktif.</span>
                              )}
                            </div>
                          </div>
                        ) : paymentType === 'ewallet' ? (
                          <div className="space-y-3">
                            <label className="block text-[9px] uppercase tracking-wider text-neutral-400 font-sans">
                              Pilih Dompet Digital
                            </label>
                            <div className="grid grid-cols-4 gap-1.5">
                              {activeWallets.map((wallet) => (
                                <button
                                  key={wallet.id}
                                  type="button"
                                  onClick={() => setSelectedMethod(wallet.name)}
                                  className={`py-1.5 border text-[9px] font-bold ${
                                    selectedMethod === wallet.name && paymentType === 'ewallet'
                                      ? 'border-luxury-gold bg-luxury-gold/5 text-luxury-gold-dark'
                                      : 'border-neutral-200 text-neutral-500 hover:border-neutral-300'
                                  }`}
                                >
                                  {wallet.name}
                                </button>
                              ))}
                              {activeWallets.length === 0 && (
                                <span className="col-span-4 text-[10px] text-amber-600 italic">Tidak ada e-wallet aktif.</span>
                              )}
                            </div>
                            {selectedMethod === 'QRIS' ? (
                              <div className="p-3 bg-neutral-50 border border-neutral-200 text-neutral-600 space-y-1">
                                <div className="text-[10px] font-bold uppercase tracking-wider text-luxury-charcoal">
                                  Pembayaran QRIS Nasional (GPN)
                                </div>
                                <p className="text-[9.5px] text-neutral-500 leading-relaxed font-sans">
                                  Kode QRIS dengan nominal otomatis akan ditampilkan di langkah berikutnya setelah Anda menekan tombol <strong>Konfirmasi &amp; Lanjut Pembayaran</strong>.
                                </p>
                              </div>
                            ) : (
                              <div>
                                <label className="block text-[10px] uppercase tracking-wider text-neutral-500 mb-1 font-sans">
                                  Nomor HP Terdaftar ({selectedMethod})
                                </label>
                                <input
                                  type="tel"
                                  required
                                  value={phoneOrAccount}
                                  onChange={(e) => setPhoneOrAccount(e.target.value)}
                                  placeholder="Contoh: 08123456789"
                                  className="w-full bg-white border border-neutral-200 focus:border-luxury-gold px-3 py-2 text-xs font-sans focus:outline-hidden"
                                />
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="bg-emerald-500/5 border border-emerald-500/15 p-4 text-[11px] text-neutral-600 leading-relaxed font-sans mt-3 space-y-3.5">
                            <span className="flex items-center gap-1.5 font-bold text-emerald-700 uppercase tracking-wider text-[10.5px]">
                              <Truck className="w-4 h-4" /> Layanan COD (Bayar di Tempat) Aktif
                            </span>
                            
                            <div className="space-y-3 pt-1 text-left">
                              <div>
                                <label className="block text-[10px] uppercase tracking-wider text-neutral-500 font-bold mb-1 font-sans">
                                  1. Detail Alamat Jalan, RT/RW, Rumah, Kelurahan, Kecamatan
                                </label>
                                <textarea
                                  required
                                  value={addressDetail}
                                  onChange={(e) => setAddressDetail(e.target.value)}
                                  placeholder="Tulis detail alamat (Contoh: Jl. Ki Hajar Dewantara No. 12, RT 02 / RW 03, Blok Sigaga, Kelurahan Battembat, Kecamatan Tengah Tani)"
                                  rows={2}
                                  className="w-full bg-white border border-neutral-200 px-3 py-2 text-xs focus:border-luxury-gold focus:outline-hidden resize-none font-sans"
                                />
                              </div>

                              <div className="space-y-2">
                                <label className="block text-[10px] uppercase tracking-wider text-neutral-500 font-bold font-sans">
                                  2. Peta Lokasi Pengiriman COD (Kunci GPS)
                                </label>

                                <InteractiveMap
                                  initialLat={codLatitude || shopSettings.storeLatitude || -6.2514}
                                  initialLng={codLongitude || shopSettings.storeLongitude || 106.8158}
                                  onChange={(lat, lng) => {
                                    setCodLatitude(lat);
                                    setCodLongitude(lng);
                                  }}
                                  onAddressFetch={(addr) => {
                                    setMapAddress(addr);
                                  }}
                                  height="180px"
                                />

                                <div className="border-t border-neutral-150 pt-2 space-y-1">
                                  <span className="block text-[9px] uppercase tracking-wider text-neutral-400 font-bold font-sans">
                                    Simulasi Lokasi Cirebon:
                                  </span>
                                  <div className="grid grid-cols-2 gap-1 text-[9px]">
                                    <button
                                      type="button"
                                      onClick={() => handleSetSimulationPreset(-6.7115, 108.5574, 'Grage Mall Cirebon, Jl. Tentara Pelajar No. 1, Kejaksan, Kec. Kejaksan, Kota Cirebon, Jawa Barat 45123 (Dalam Jangkauan)')}
                                      className="p-1 border border-neutral-200 hover:border-luxury-gold bg-neutral-50 text-neutral-700 text-left truncate cursor-pointer"
                                      title="Grage Mall Cirebon (~2 km)"
                                    >
                                      📍 Grage Mall (~2 km)
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleSetSimulationPreset(-6.6789, 108.5432, 'Jl. Raya Sunan Gunung Jati No. 45, Klayan, Kec. Gunungjati, Kab. Cirebon, Jawa Barat 45151 (Dalam Jangkauan)')}
                                      className="p-1 border border-neutral-200 hover:border-luxury-gold bg-neutral-50 text-neutral-700 text-left truncate cursor-pointer"
                                      title="Klayan / Gunungjati (~5.5 km)"
                                    >
                                      📍 Klayan / G.Jati (~5.5 km)
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleSetSimulationPreset(-6.7180, 108.4550, 'Ruko Gading Plumbon, Jl. Raya Plumbon No. 128, Kec. Plumbon, Kab. Cirebon, Jawa Barat 45155 (Dalam Jangkauan)')}
                                      className="p-1 border border-neutral-200 hover:border-luxury-gold bg-neutral-50 text-neutral-700 text-left truncate cursor-pointer"
                                      title="Plumbon (~10 km)"
                                    >
                                      📍 Plumbon (~10 km)
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleSetSimulationPreset(-6.9745, 108.4830, 'Taman Kota Kuningan, Jl. Veteran, Kuningan, Kec. Kuningan, Kab. Kuningan, Jawa Barat 45511 (DI LUAR JANGKAUAN)')}
                                      className="p-1 border border-red-200 hover:border-red-400 bg-red-50/10 text-red-700 text-left truncate cursor-pointer"
                                      title="Kuningan (~32 km - DI LUAR JANGKAUAN)"
                                    >
                                      ❌ Kuningan (~32 km)
                                    </button>
                                  </div>
                                </div>

                                {codLatitude !== null && codLongitude !== null ? (
                                  <div className="p-2.5 bg-neutral-50 border border-neutral-200 text-[10px] text-neutral-600 rounded-none flex flex-col gap-1.5 font-sans">
                                    <div className="flex items-center gap-1.5 text-neutral-800 font-bold">
                                      <span className="w-2 h-2 bg-emerald-500 inline-block animate-pulse"></span>
                                      <span className="uppercase text-[9px] tracking-wider text-emerald-700 font-bold">Lokasi GPS Terkunci</span>
                                    </div>
                                    {mapAddress && (
                                      <div className="bg-white p-2 border border-neutral-150 rounded-none font-sans">
                                        <span className="block text-[8px] uppercase tracking-wider text-neutral-400 font-bold mb-0.5">Wilayah Geocoder:</span>
                                        <span className="text-[11px] text-luxury-charcoal font-medium leading-relaxed">{mapAddress}</span>
                                      </div>
                                    )}
                                    <div className="grid grid-cols-2 gap-2 text-[9px] font-mono bg-neutral-100 p-1.5 border border-neutral-150">
                                      <div>LAT: {codLatitude.toFixed(5)}</div>
                                      <div>LNG: {codLongitude.toFixed(5)}</div>
                                    </div>
                                    {computedDistance !== null && (
                                      <div className="mt-1 border-t border-neutral-200 pt-1.5 text-[10px] text-luxury-charcoal font-bold flex justify-between items-center">
                                        <span>Jarak ke Butik:</span>
                                        <span className={computedDistance <= (shopSettings.codMaxDistance || 15) ? 'text-emerald-700' : 'text-red-700'}>
                                          {computedDistance.toFixed(2)} km
                                        </span>
                                      </div>
                                    )}
                                  </div>
                                ) : (
                                  <div className="p-2 bg-amber-50 border border-amber-200 text-[10px] text-amber-800 font-sans leading-relaxed">
                                    ⚠️ GPS koordinat belum ditentukan. Klik pin di peta atau pilih tombol simulasi di atas.
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Drawer Footer summary (only show if items exist) */}
              {cart.length > 0 && (
                <div className="p-6 border-t border-luxury-gold/10 bg-luxury-stone/50 space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-neutral-500 font-sans">
                      <span>Subtotal</span>
                      <span>{formatRupiah(subtotal)}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-neutral-500 font-sans">
                      <span>Biaya Layanan & Admin</span>
                      <span>{formatRupiah(adminFee)}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm font-bold text-luxury-charcoal pt-2 border-t border-neutral-200 font-sans">
                      <span>Total Bayar</span>
                      <span className="text-luxury-gold-dark">{formatRupiah(total)}</span>
                    </div>
                  </div>

                  <button
                    id="checkout-trigger-btn"
                    onClick={handleCheckoutSubmit}
                    className="w-full bg-luxury-charcoal hover:bg-neutral-800 text-white font-medium text-xs uppercase tracking-widest py-4 transition-all duration-300 flex items-center justify-center space-x-2 shadow-md"
                  >
                    <span>{((paymentType as string) === 'cod') ? "Buat Pesanan (COD)" : selectedMethod === 'QRIS' ? "Konfirmasi & Lanjut Pembayaran" : "Lanjut Pembayaran"}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
}
