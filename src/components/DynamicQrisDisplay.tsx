import { useState, useEffect } from 'react';
import QRCode from 'qrcode';
import { Copy, Check, Download, RefreshCw, Smartphone } from 'lucide-react';
import { 
  OFFICIAL_QRIS_STATIC_BASE, 
  makeQRISDynamic, 
  extractQrisMerchantInfo, 
  decodeQRFromBase64 
} from '../utils/qris';

interface DynamicQrisDisplayProps {
  amount: number;
  orderId?: string;
  qrisImage?: string;
  qrisPayload?: string;
  merchantName?: string;
  nmid?: string;
  shopName?: string;
  showInstructions?: boolean;
}

export default function DynamicQrisDisplay({
  amount,
  orderId = '',
  qrisImage = '',
  qrisPayload = '',
  merchantName = '',
  nmid = '',
  shopName = '',
  showInstructions = true
}: DynamicQrisDisplayProps) {
  const [decodedBase, setDecodedBase] = useState<string | null>(null);
  const [generatedQrUrl, setGeneratedQrUrl] = useState<string>('');
  const [copiedNominal, setCopiedNominal] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);

  // Decode QR string if image is provided and no explicit payload is present
  useEffect(() => {
    let isMounted = true;
    if (qrisPayload && qrisPayload.trim().startsWith('000201')) {
      setDecodedBase(qrisPayload.trim());
      return;
    }

    if (qrisImage && qrisImage.trim()) {
      decodeQRFromBase64(qrisImage)
        .then((result) => {
          if (!isMounted) return;
          if (result && result.startsWith('000201')) {
            setDecodedBase(result);
          } else {
            setDecodedBase(null);
          }
        })
        .catch(() => {
          if (isMounted) setDecodedBase(null);
        });
    } else {
      setDecodedBase(null);
    }
    return () => {
      isMounted = false;
    };
  }, [qrisImage, qrisPayload]);

  // Use the custom QRIS uploaded on the Dashboard as the base, or standard fallback
  const basePayload = (qrisPayload && qrisPayload.trim().startsWith('000201'))
    ? qrisPayload.trim()
    : (decodedBase || OFFICIAL_QRIS_STATIC_BASE);

  const merchantInfo = extractQrisMerchantInfo(basePayload, {
    merchantName: merchantName || shopName || 'TEGUH R DIGITAL KREATIF',
    nmid: nmid || 'ID1026496343140'
  });
  const effectiveMerchantName = merchantName || merchantInfo.merchantName;
  const effectiveNmid = nmid || merchantInfo.nmid;

  // Generate dynamic QR Code (Auto Nominal) with amount locked in EMVCo TLV format
  useEffect(() => {
    let isMounted = true;
    setIsGenerating(true);

    const dynamicPayload = makeQRISDynamic(basePayload, amount, orderId);

    QRCode.toDataURL(dynamicPayload, {
      margin: 2,
      width: 320,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      }
    })
      .then((url) => {
        if (isMounted) {
          setGeneratedQrUrl(url);
          setIsGenerating(false);
        }
      })
      .catch((err) => {
        console.error('Gagal membuat kode QR dinamis:', err);
        // Fallback: render base payload if dynamic generation had issue
        QRCode.toDataURL(basePayload, { margin: 2, width: 320 })
          .then((fallbackUrl) => {
            if (isMounted) {
              setGeneratedQrUrl(fallbackUrl);
              setIsGenerating(false);
            }
          })
          .catch(() => {
            if (isMounted) setIsGenerating(false);
          });
      });

    return () => {
      isMounted = false;
    };
  }, [basePayload, amount, orderId]);

  const formattedAmount = `Rp ${(amount || 0).toLocaleString('id-ID')}`;

  const handleCopyNominal = () => {
    const rawAmount = Math.round(amount || 0).toString();
    navigator.clipboard.writeText(rawAmount).then(() => {
      setCopiedNominal(true);
      setTimeout(() => setCopiedNominal(false), 2500);
    });
  };

  const handleDownloadQR = () => {
    if (!generatedQrUrl) return;

    const link = document.createElement('a');
    link.href = generatedQrUrl;
    link.download = `QRIS-Wangik-${orderId || 'AutoNominal'}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="w-full max-w-sm mx-auto bg-white border border-neutral-300 shadow-sm rounded-none overflow-hidden font-sans text-neutral-800 select-none">
      {/* Official QRIS Header - Indonesian Standard */}
      <div className="bg-[#DF2027] text-white py-2.5 px-4 flex justify-between items-center relative rounded-none">
        <div className="flex items-center gap-2">
          <span className="font-sans font-black text-xl tracking-tighter text-white leading-none">
            QR<span className="text-amber-300">IS</span>
          </span>
          <div className="text-left border-l border-white/30 pl-2">
            <span className="text-[7.5px] text-white font-bold block uppercase tracking-wider leading-tight">
              QR Code Standar
            </span>
            <span className="text-[7.5px] text-white/90 font-medium block uppercase tracking-wider leading-tight">
              Pembayaran Nasional
            </span>
          </div>
        </div>
        
        {/* Clean GPN Badge */}
        <div className="flex items-center gap-1.5 bg-white px-2.5 py-1 border border-red-800/20 rounded-none shadow-xs">
          <span className="text-[9px] font-black italic tracking-wider text-red-600 leading-none">
            GPN
          </span>
        </div>
      </div>

      {/* Merchant Title & NMID Header */}
      <div className="py-2.5 px-4 text-center border-b border-neutral-200 bg-neutral-50/70">
        <h4 className="font-sans text-xs font-black uppercase tracking-wider text-neutral-900 leading-snug">
          {effectiveMerchantName}
        </h4>
        <div className="mt-1 flex items-center justify-center gap-2 text-[10px] font-mono text-neutral-600">
          <span>NMID: <strong className="font-bold text-neutral-800">{effectiveNmid}</strong></span>
          <span>|</span>
          <span>A01</span>
        </div>
      </div>

      {/* Auto Nominal Active Badge */}
      <div className="px-3 py-1.5 bg-emerald-50 border-b border-emerald-100 flex items-center justify-center gap-1.5 text-emerald-800 text-[10px] font-bold">
        <Check className="w-3.5 h-3.5 text-emerald-600" />
        <span>Auto Nominal Terkunci: <span className="font-mono text-emerald-950 font-extrabold">{formattedAmount}</span></span>
      </div>

      {/* QR Code Container */}
      <div className="p-4 flex flex-col items-center justify-center bg-white">
        <div className="w-56 h-56 bg-white border border-neutral-200 p-2 flex items-center justify-center rounded-none shadow-2xs relative">
          {isGenerating ? (
            <div className="text-center space-y-2">
              <RefreshCw className="w-6 h-6 text-neutral-400 animate-spin mx-auto" />
              <span className="text-[9px] text-neutral-400 font-sans block">Menyiapkan QRIS Auto Nominal...</span>
            </div>
          ) : generatedQrUrl ? (
            <img
              src={generatedQrUrl}
              alt="QRIS Pembayaran Resmi"
              className="w-full h-full object-contain select-none"
            />
          ) : (
            <div className="text-center p-3 text-neutral-400 text-xs">
              Gagal memuat QRIS
            </div>
          )}
        </div>

        {/* Action Buttons: Copy Nominal & Download QR */}
        <div className="w-full mt-3 space-y-2">
          {/* Nominal Box with 1-Click Copy */}
          <div className="bg-neutral-900 text-white p-2.5 flex items-center justify-between rounded-none shadow-xs">
            <div className="text-left">
              <span className="block text-[8px] uppercase tracking-widest text-neutral-400 font-sans font-bold">
                Total Pembayaran
              </span>
              <span className="block text-base sm:text-lg font-serif font-extrabold text-white tracking-wide">
                {formattedAmount}
              </span>
            </div>
            <button
              type="button"
              onClick={handleCopyNominal}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-[9px] font-bold uppercase tracking-wider transition-all duration-200 cursor-pointer ${
                copiedNominal
                  ? 'bg-emerald-600 text-white'
                  : 'bg-luxury-gold text-neutral-950 hover:bg-amber-400'
              }`}
            >
              {copiedNominal ? (
                <>
                  <Check className="w-3 h-3" />
                  <span>Tersalin!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  <span>Salin Nominal</span>
                </>
              )}
            </button>
          </div>

          {/* Download / Gallery helper */}
          <button
            type="button"
            onClick={handleDownloadQR}
            className="w-full flex items-center justify-center gap-1.5 py-1.5 bg-neutral-50 hover:bg-neutral-100 border border-neutral-200 text-neutral-700 text-[9px] font-bold uppercase tracking-wider transition-all cursor-pointer"
          >
            <Download className="w-3 h-3 text-neutral-500" />
            <span>Simpan QR (Untuk Scan dari Galeri HP)</span>
          </button>
        </div>
      </div>

      {/* Supported Payment Channels */}
      <div className="bg-neutral-50 px-3 py-2 border-t border-neutral-200 text-center">
        <div className="flex items-center justify-center gap-1.5 flex-wrap text-[8px] font-mono font-bold text-neutral-600 uppercase tracking-wider">
          <span className="px-1.5 py-0.5 bg-white border border-neutral-200">BCA</span>
          <span className="px-1.5 py-0.5 bg-white border border-neutral-200">Mandiri</span>
          <span className="px-1.5 py-0.5 bg-white border border-neutral-200">BRI</span>
          <span className="px-1.5 py-0.5 bg-white border border-neutral-200">BNI</span>
          <span className="px-1.5 py-0.5 bg-white border border-neutral-200">GoPay</span>
          <span className="px-1.5 py-0.5 bg-white border border-neutral-200">OVO</span>
          <span className="px-1.5 py-0.5 bg-white border border-neutral-200">DANA</span>
          <span className="px-1.5 py-0.5 bg-white border border-neutral-200">ShopeePay</span>
        </div>
      </div>

      {/* Step by Step Instructions */}
      {showInstructions && (
        <div className="px-3 py-2.5 bg-white border-t border-neutral-200 text-left space-y-1.5">
          <div className="flex items-center gap-1.5 text-neutral-800">
            <Smartphone className="w-3 h-3 text-luxury-gold" />
            <span className="text-[8.5px] uppercase tracking-wider font-bold text-neutral-700">
              Panduan Pembayaran QRIS Auto Nominal
            </span>
          </div>
          <ol className="text-[8px] text-neutral-600 space-y-1 list-decimal list-inside font-sans leading-relaxed">
            <li>Buka BCA, Mandiri, BRI, BNI, GoPay, OVO, atau DANA di HP Anda.</li>
            <li>Pilih menu <strong>Scan / Bayar QRIS</strong> (atau ambil dari Galeri HP).</li>
            <li>Arahkan kamera ke QR di atas & pastikan nama merchant sesuai.</li>
            <li>Nominal otomatis terisi senilai <strong>{formattedAmount}</strong>.</li>
            <li>Simpan bukti bayar & unggah di formulir bawah ini.</li>
          </ol>
        </div>
      )}
    </div>
  );
}
