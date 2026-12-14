import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Copy, Check, UploadCloud, Smartphone, Truck } from 'lucide-react';
import { ShopSettings } from '../types';
import DynamicQrisDisplay from './DynamicQrisDisplay';

interface CheckoutModalProps {
  isOpen: boolean;
  order: any; // Order details passed down
  onClose: () => void;
  onPaymentSuccess: (orderId: string, receiptBase64: string) => void;
  shopSettings?: ShopSettings;
}

export default function CheckoutModal({ isOpen, order, onClose, onPaymentSuccess, shopSettings }: CheckoutModalProps) {
  const [copied, setCopied] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [receipt, setReceipt] = useState<string | null>(null);
  const [isPaying, setIsPaying] = useState(false);

  // Countdown timer in seconds (5 minutes = 300s)
  const [timeLeft, setTimeLeft] = useState(300);
  const [simulationStep, setSimulationStep] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState('');

  useEffect(() => {
    if (!isOpen || !order) return;

    setTimeLeft(300);
    setSimulationStep('');
    setReceipt(null);
    setIsPaying(false);
  }, [isOpen, order?.id]);

  useEffect(() => {
    if (!isOpen || timeLeft <= 0) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isOpen, timeLeft]);

  if (!order) return null;

  const isBank = order.paymentMethod.includes('Bank');
  const isCOD = order.paymentMethod.includes('COD');
  const paymentChannel = order.paymentMethod.match(/\(([^)]+)\)/)?.[1] || 'BCA';

  // Bank or wallet accounts
  const getPaymentDetails = () => {
    switch (paymentChannel) {
      case 'BCA':
        return { accountName: 'Wangik Parfumerie', number: '8720192831' };
      case 'Mandiri':
        return { accountName: 'Wangik Parfumerie', number: '123000987112' };
      case 'BNI':
        return { accountName: 'Wangik Parfumerie', number: '900234123321' };
      default:
        return { accountName: 'Wangik E-Wallet Hub', number: order?.paymentDetails?.phoneNumber || '0812-3456-7890' };
    }
  };

  const paymentDetails = getPaymentDetails();

  const handleCopy = () => {
    navigator.clipboard.writeText(paymentDetails.number);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Drag and drop receipt
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleFile = (file: File) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      setReceipt(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const playSuccessSound = () => {
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      
      // Sweet double-tone luxury chime
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
      osc1.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.12); // A5
      
      gain1.gain.setValueAtTime(0.1, ctx.currentTime);
      gain1.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
      
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start();
      osc1.stop(ctx.currentTime + 0.5);
    } catch (e) {
      console.warn('Audio feedback failed or blocked by autoplay guidelines', e);
    }
  };

  const handleSubmitProof = async () => {
    if (!receipt) {
      alert('Silakan pilih atau unggah bukti transfer terlebih dahulu.');
      return;
    }
    
    setIsSubmitting(true);
    setSubmitMessage('Mengirim bukti transfer ke server...');
    
    setTimeout(() => {
      setSubmitMessage('Memvalidasi nominal & nomor pesanan...');
    }, 650);

    setTimeout(async () => {
      try {
        await onPaymentSuccess(order.id, receipt);
        playSuccessSound();
        setSubmitMessage('Bukti pembayaran berhasil dikirim!');
        setTimeout(() => {
          setIsSubmitting(false);
          onClose();
        }, 1200);
      } catch (err) {
        console.error(err);
        alert('Gagal mengirim bukti pembayaran. Silakan coba lagi.');
        setIsSubmitting(false);
      }
    }, 1500);
  };

  const handleConfirmCOD = async () => {
    setIsSubmitting(true);
    setSubmitMessage('Mengirimkan data pesanan COD ke server kurir...');
    
    setTimeout(() => {
      setSubmitMessage('Menyiapkan nomor registrasi kurir...');
    }, 650);

    setTimeout(async () => {
      try {
        await onPaymentSuccess(order.id, 'COD_CONFIRMED');
        playSuccessSound();
        setSubmitMessage('Pemesanan COD berhasil dikonfirmasi!');
        setTimeout(() => {
          setIsSubmitting(false);
          onClose();
        }, 1200);
      } catch (err) {
        console.error(err);
        alert('Gagal mengonfirmasi pesanan COD. Silakan coba lagi.');
        setIsSubmitting(false);
      }
    }, 1500);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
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
        <div id="checkout-modal-overlay" className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-xs"
          />

          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 20 }}
            transition={{ type: 'spring', duration: 0.5 }}
            className="relative z-10 w-full max-w-lg bg-luxury-cream border border-luxury-gold/20 shadow-2xl rounded-none p-6 sm:p-8 max-h-[90vh] overflow-y-auto"
          >
            {/* Close */}
            <button
              id="close-checkout-modal"
              onClick={onClose}
              className="absolute top-4 right-4 p-1 hover:bg-luxury-stone transition-colors border border-transparent hover:border-neutral-200"
            >
              <X className="w-5 h-5 text-luxury-charcoal" />
            </button>

            {isPaying && (
              <div className="absolute inset-0 bg-luxury-cream/98 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center z-20">
                <div className="w-12 h-12 border-4 border-luxury-gold border-t-transparent rounded-full animate-spin mb-4"></div>
                <p className="text-[10px] tracking-widest text-luxury-gold-dark font-sans font-bold uppercase animate-pulse">SISTEM INTEGRASI PEMBAYARAN</p>
                <h4 className="font-serif text-sm font-bold text-luxury-charcoal mt-1">{simulationStep}</h4>
                <p className="text-[9px] text-neutral-400 mt-2 font-mono">ID Transaksi: {order.id}</p>
              </div>
            )}

            {timeLeft <= 0 ? (
              // Expired Screen
              <div className="text-center py-8 space-y-4">
                <div className="flex justify-center">
                  <div className="w-16 h-16 bg-red-50 border border-red-200 flex items-center justify-center text-red-500">
                    <X className="w-10 h-10 animate-pulse" />
                  </div>
                </div>
                <h3 className="font-serif text-2xl font-bold text-luxury-charcoal">Batas Waktu Habis</h3>
                <p className="text-xs text-neutral-500 max-w-md mx-auto leading-relaxed">
                  Maaf, batas waktu pembayaran 5 menit untuk pesanan <strong className="text-luxury-charcoal">{order.id}</strong> telah kedaluwarsa demi keamanan transaksi Anda.
                </p>
                <p className="text-[10px] text-neutral-400">
                  Silakan tutup halaman ini dan lakukan checkout ulang di keranjang belanja Anda.
                </p>
                <div className="pt-6">
                  <button
                    id="expired-close-btn"
                    onClick={onClose}
                    className="bg-neutral-800 hover:bg-neutral-900 text-white font-medium text-xs uppercase tracking-widest px-8 py-3 transition-colors shadow-xs"
                  >
                    Tutup & Hubungi Admin
                  </button>
                </div>
              </div>
            ) : (
              // Payment detail details
              <div>
                <h3 className="font-serif text-2xl font-bold text-luxury-charcoal mb-1">
                  Instruksi Pembayaran
                </h3>
                <span className="block text-[10px] tracking-widest text-luxury-gold-dark uppercase font-sans mb-6">
                  Selesaikan transfer Anda untuk memproses parfum impian
                </span>

                {/* Sub Total Info */}
                <div className="bg-luxury-stone border border-neutral-100 p-4 mb-3 flex justify-between items-center">
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-neutral-500 font-sans block">TOTAL TAGIHAN</span>
                    <span className="text-lg font-bold text-luxury-charcoal font-sans">{formatRupiah(order.totalAmount)}</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] uppercase tracking-wider text-neutral-500 font-sans block">KODE PESANAN</span>
                    <span className="text-xs font-mono font-bold text-luxury-gold-dark">{order.id}</span>
                  </div>
                </div>

                {/* Payment channel information */}
                <div className="space-y-4 mb-6">
                  <div className="border-b border-neutral-100 pb-3">
                    <span className="block text-[10px] uppercase tracking-wider text-neutral-400 font-sans">SALURAN PEMBAYARAN</span>
                    <span className="text-sm font-bold text-neutral-800 font-sans">{order.paymentMethod}</span>
                  </div>

                  {isCOD ? (
                    <div className="flex flex-col items-center bg-white border border-neutral-200 shadow-sm p-5 rounded-xs w-full text-center">
                      <div className="w-16 h-16 bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 shadow-sm mb-4">
                        <Truck className="w-8 h-8 animate-pulse" />
                      </div>
                      <h4 className="font-serif text-base font-bold text-luxury-charcoal uppercase tracking-wider mb-2">
                        Metode COD (Bayar di Tempat)
                      </h4>
                      <p className="text-xs text-neutral-500 font-sans leading-relaxed max-w-xs mb-4">
                        Anda tidak perlu melakukan transfer bank sekarang. Cukup konfirmasi pesanan Anda di bawah ini, dan tim kami akan segera memproses pengiriman parfum mewah Anda.
                      </p>
                      
                      <div className="bg-emerald-500/5 border border-emerald-500/10 p-3.5 rounded-xs w-full text-left space-y-2">
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-neutral-500 font-sans">Kurir Pengirim:</span>
                          <span className="font-bold text-neutral-800">Kurir Kemitraan Wangik</span>
                        </div>
                        <div className="flex justify-between items-center text-xs border-t border-neutral-100 pt-2">
                          <span className="text-neutral-500 font-sans">Siapkan Pembayaran Tunai:</span>
                          <span className="font-black text-emerald-600">{formatRupiah(order.totalAmount)}</span>
                        </div>
                      </div>
                    </div>
                  ) : isBank ? (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 items-center">
                      <div className="sm:col-span-8">
                        <span className="block text-[10px] uppercase tracking-wider text-neutral-400 font-sans">NOMOR VIRTUAL ACCOUNT / REKENING</span>
                        <span className="text-lg font-mono font-bold text-luxury-charcoal block tracking-wider">
                          {paymentDetails.number}
                        </span>
                        <span className="text-[10px] text-neutral-500 font-sans mt-0.5 block">
                          Atas Nama: <strong className="text-neutral-700">{paymentDetails.accountName}</strong>
                        </span>
                      </div>
                      <div className="sm:col-span-4 flex justify-start sm:justify-end">
                        <button
                          id="copy-account-btn"
                          onClick={handleCopy}
                          className="flex items-center gap-1.5 px-3 py-1.5 border border-neutral-200 text-xs hover:border-neutral-400 bg-white text-neutral-700 transition-colors"
                        >
                          {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copied ? 'Tersalin' : 'Salin No'}</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center bg-white border border-neutral-200 shadow-sm p-4 sm:p-5 rounded-none w-full">
                      {/* Active Gateway Bar */}
                      <div className="w-full bg-neutral-900 text-white p-2.5 mb-4 flex items-center justify-between rounded-none shadow-xs">
                        <div className="flex items-center gap-1.5">
                          <Smartphone className="w-3.5 h-3.5 text-luxury-gold" />
                          <span className="text-[9px] uppercase tracking-widest text-neutral-300 font-sans font-bold">
                            Gateway QRIS Aktif (GPN)
                          </span>
                        </div>
                        <div className="flex items-center gap-1 bg-luxury-gold/20 border border-luxury-gold/40 px-2 py-0.5 rounded-none">
                          <span className="text-[10px] font-mono font-bold text-luxury-gold">
                            {formatTime(timeLeft)}
                          </span>
                        </div>
                      </div>

                      {/* Official Custom Dynamic QRIS Component */}
                      <DynamicQrisDisplay
                        amount={order.totalAmount}
                        orderId={order.id}
                        qrisImage={shopSettings?.qrisImage}
                        qrisPayload={shopSettings?.qrisPayload}
                        merchantName={shopSettings?.qrisMerchantName}
                        nmid={shopSettings?.qrisNmid}
                        shopName={shopSettings?.shopName}
                        showInstructions={true}
                      />

                      {/* E-wallet alternate details */}
                      {paymentChannel !== 'QRIS' && (
                        <div className="mt-4 text-center">
                          <span className="text-[10px] text-neutral-400 font-sans">
                            Atau transfer manual ke nomor {paymentChannel}:
                          </span>
                          <div className="flex items-center justify-center gap-1.5 mt-1">
                            <span className="text-xs font-mono font-bold text-neutral-800">
                              {paymentDetails.number}
                            </span>
                            <span className="text-[9px] bg-neutral-100 text-neutral-500 px-1.5 py-0.5 uppercase tracking-wide">
                              {paymentDetails.accountName}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {isCOD ? (
                  <div className="space-y-3 mt-4">
                    {isSubmitting ? (
                      <div className="bg-neutral-50 border border-neutral-200 p-4 text-center space-y-2">
                        <div className="w-5 h-5 border-2 border-luxury-gold border-t-transparent rounded-none animate-spin mx-auto"></div>
                        <span className="block text-[10px] text-neutral-600 font-medium font-sans">{submitMessage}</span>
                      </div>
                    ) : (
                      <>
                        <button
                          id="confirm-cod-order-btn"
                          onClick={handleConfirmCOD}
                          className="w-full bg-luxury-charcoal hover:bg-neutral-800 text-white text-[10px] font-bold uppercase tracking-widest py-3.5 transition-all duration-300 shadow-md flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Truck className="w-4 h-4" />
                          <span>Konfirmasi Pemesanan COD</span>
                        </button>
                        <span className="block text-center text-[8.5px] text-neutral-400 font-sans leading-normal">
                          Klik tombol di atas untuk mengirimkan pesanan langsung ke antrean packing kami.
                        </span>
                      </>
                    )}
                  </div>
                ) : (
                  <>
                    {/* Upload proof block */}
                    <div className="space-y-3 mb-6">
                      <span className="block text-[10px] uppercase tracking-wider text-neutral-500 font-sans font-bold">
                        Unggah Bukti Transfer / Screenshot Transaksi
                      </span>

                      <div
                        onDragEnter={handleDrag}
                        onDragOver={handleDrag}
                        onDragLeave={handleDrag}
                        onDrop={handleDrop}
                        className={`border-2 border-dashed rounded-none p-6 text-center transition-all ${
                          dragActive ? 'border-luxury-gold bg-luxury-gold/5' : 'border-neutral-200 bg-white hover:border-neutral-300'
                        }`}
                      >
                        <input
                          type="file"
                          id="upload-receipt"
                          className="hidden"
                          accept="image/*"
                          onChange={handleFileChange}
                        />
                        
                        {receipt ? (
                          <div className="space-y-3">
                            <img
                              src={receipt}
                              alt="Struk Pembayaran"
                              className="max-h-36 mx-auto object-contain border border-neutral-200 p-1 bg-white"
                              referrerPolicy="no-referrer"
                            />
                            <p className="text-[10px] text-emerald-600 font-sans font-semibold">
                              Bukti transfer berhasil dimuat! Ready untuk dikirim.
                            </p>
                            <button
                              type="button"
                              onClick={() => setReceipt(null)}
                              className="text-[9px] text-red-500 hover:underline font-sans font-bold"
                            >
                              Hapus & Ganti Gambar
                            </button>
                          </div>
                        ) : (
                          <label htmlFor="upload-receipt" className="cursor-pointer space-y-2 block">
                            <UploadCloud className="w-8 h-8 text-neutral-400 mx-auto" />
                            <span className="block text-xs font-sans text-neutral-600">
                              Tarik gambar struk kesini, atau <strong className="text-luxury-gold-dark hover:underline">pilih file</strong>
                            </span>
                            <span className="block text-[9px] text-neutral-400">
                              Format: PNG, JPG, WEBP (Maksimal 2MB)
                            </span>
                          </label>
                        )}
                      </div>
                    </div>

                    {/* Submit button & Simulation Helper */}
                    <div className="space-y-3">
                      {isSubmitting ? (
                        <div className="bg-neutral-50 border border-neutral-200 p-4 text-center space-y-2">
                          <div className="w-5 h-5 border-2 border-luxury-gold border-t-transparent rounded-none animate-spin mx-auto"></div>
                          <span className="block text-[10px] text-neutral-600 font-medium font-sans">{submitMessage}</span>
                        </div>
                      ) : (
                        <>
                          <button
                            id="submit-payment-btn"
                            onClick={handleSubmitProof}
                            disabled={!receipt}
                            className={`w-full text-white text-[10px] font-bold uppercase tracking-widest py-3.5 transition-all duration-300 shadow-md flex items-center justify-center gap-2 ${
                              receipt
                                ? 'bg-luxury-charcoal hover:bg-neutral-800 cursor-pointer'
                                : 'bg-neutral-300 cursor-not-allowed'
                            }`}
                          >
                            <UploadCloud className="w-4 h-4" />
                            <span>Kirim Bukti Pembayaran</span>
                          </button>
                        </>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}

          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
