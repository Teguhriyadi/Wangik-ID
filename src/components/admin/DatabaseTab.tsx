import { useState, useEffect } from 'react';
import {
  Database,
  RefreshCw,
  Table,
  CheckCircle2,
  CloudUpload,
  AlertTriangle,
  FileSpreadsheet
} from 'lucide-react';
import { useAppStore, useOrderStore, useCatalogStore } from '../../store';
import Swal from 'sweetalert2';

interface HealthPayload {
  status?: string;
  runtime?: string;
  storageEngine?: string;
  sheetsConfigured?: boolean;
  sheetsConnected?: boolean;
  spreadsheetName?: string | null;
  sheetsError?: string | null;
  s3Configured?: boolean;
}

export default function DatabaseTab() {
  const fetchInitialData = useAppStore((s) => s.fetchInitialData);
  const { orders, transactions: stockTransactions } = useOrderStore();
  const { perfumes, categories, faqs } = useCatalogStore();

  const [health, setHealth] = useState<HealthPayload | null>(null);
  const [isTesting, setIsTesting] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string>(
    'Memeriksa status koneksi Google Spreadsheet...'
  );

  const checkHealth = async () => {
    setIsTesting(true);
    try {
      const res = await fetch('/api/health');
      const data: HealthPayload = await res.json();
      setHealth(data);
      if (data.sheetsConnected) {
        setStatusMessage(
          `Terhubung ke Google Spreadsheet "${data.spreadsheetName || 'Wangik Database'}" melalui Apps Script.`
        );
      } else if (data.sheetsConfigured) {
        setStatusMessage(
          data.sheetsError || 'URL Apps Script terdeteksi, tetapi gagal menghubungi Web App.'
        );
      } else {
        setStatusMessage(
          'Mode cache lokal aktif. Atur GOOGLE_APPS_SCRIPT_URL di Environment Variables untuk terhubung ke Google Spreadsheet.'
        );
      }
    } catch {
      setStatusMessage('Gagal menghubungi endpoint /api/health.');
    } finally {
      setIsTesting(false);
    }
  };

  useEffect(() => {
    checkHealth();
  }, []);

  const handleSyncFromSheet = async () => {
    setIsSyncing(true);
    try {
      const res = await fetch('/api/sheets/sync', { method: 'POST' });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Gagal melakukan sinkronisasi dari Google Spreadsheet.');
      }
      await fetchInitialData();
      await checkHealth();
      Swal.fire({
        icon: 'success',
        title: 'Sinkronisasi Berhasil',
        text: 'Seluruh data katalog, pesanan, dan pengaturan telah dimuat ulang dari Google Spreadsheet.',
        confirmButtonColor: '#171717',
      });
    } catch (err: any) {
      Swal.fire({
        icon: 'warning',
        title: 'Sinkronisasi Belum Tersedia',
        text: err?.message || 'Pastikan GOOGLE_APPS_SCRIPT_URL sudah dikonfigurasi dengan benar.',
        confirmButtonColor: '#171717',
      });
    } finally {
      setIsSyncing(false);
    }
  };

  const isConnected = !!health?.sheetsConnected;

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-neutral-100">
        <div>
          <h2 className="font-serif text-2xl font-bold text-luxury-charcoal">
            Google Spreadsheet & S3 Storage
          </h2>
          <p className="text-xs text-neutral-400 font-sans mt-0.5">
            Pengelolaan koneksi database Google Spreadsheet (Apps Script) dan penyimpanan foto S3 Neo Object Storage.
          </p>
        </div>
        <div className="text-[11px] font-mono font-bold bg-neutral-100 border border-neutral-200 text-neutral-600 px-3.5 py-1.5 flex items-center gap-2">
          <FileSpreadsheet className="w-3.5 h-3.5 text-luxury-gold" />
          <span>{health?.storageEngine || 'Google Sheets (Apps Script)'}</span>
        </div>
      </div>

      {/* Sheet Row Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="border border-neutral-200 bg-white p-5 space-y-2">
          <div className="flex items-center justify-between text-neutral-500">
            <span className="text-[10px] uppercase tracking-wider font-bold">Sheet Perfumes</span>
            <Table className="w-4 h-4 text-luxury-gold" />
          </div>
          <div className="text-2xl font-serif font-bold text-luxury-charcoal">
            {perfumes.length}{' '}
            <span className="text-xs font-sans text-neutral-400 font-normal">baris</span>
          </div>
          <p className="text-[10.5px] text-neutral-400 font-sans">Koleksi produk parfum aktif</p>
        </div>

        <div className="border border-neutral-200 bg-white p-5 space-y-2">
          <div className="flex items-center justify-between text-neutral-500">
            <span className="text-[10px] uppercase tracking-wider font-bold">Sheet Orders</span>
            <Table className="w-4 h-4 text-luxury-gold" />
          </div>
          <div className="text-2xl font-serif font-bold text-luxury-charcoal">
            {orders.length}{' '}
            <span className="text-xs font-sans text-neutral-400 font-normal">transaksi</span>
          </div>
          <p className="text-[10.5px] text-neutral-400 font-sans">Pesanan masuk pelanggan</p>
        </div>

        <div className="border border-neutral-200 bg-white p-5 space-y-2">
          <div className="flex items-center justify-between text-neutral-500">
            <span className="text-[10px] uppercase tracking-wider font-bold">Sheet Transactions</span>
            <Table className="w-4 h-4 text-luxury-gold" />
          </div>
          <div className="text-2xl font-serif font-bold text-luxury-charcoal">
            {stockTransactions.length}{' '}
            <span className="text-xs font-sans text-neutral-400 font-normal">entri</span>
          </div>
          <p className="text-[10.5px] text-neutral-400 font-sans">Log mutasi stok masuk/keluar</p>
        </div>

        <div className="border border-neutral-200 bg-white p-5 space-y-2">
          <div className="flex items-center justify-between text-neutral-500">
            <span className="text-[10px] uppercase tracking-wider font-bold">Master Data</span>
            <Database className="w-4 h-4 text-luxury-gold" />
          </div>
          <div className="text-2xl font-serif font-bold text-luxury-charcoal">
            {categories.length + faqs.length}{' '}
            <span className="text-xs font-sans text-neutral-400 font-normal">item</span>
          </div>
          <p className="text-[10.5px] text-neutral-400 font-sans">
            {categories.length} kategori &bull; {faqs.length} FAQ
          </p>
        </div>
      </div>

      {/* Connection Status & Actions */}
      <div className="border border-neutral-200 bg-white p-6 md:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-100">
          <div>
            <h3 className="font-serif text-lg font-bold text-luxury-charcoal">
              Status Koneksi Backend
            </h3>
            <p className="text-xs text-neutral-400 font-sans mt-0.5">
              Seluruh kredensial Apps Script dan S3 disimpan aman pada Environment Variables server / Cloudflare Pages.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 text-[10px] uppercase font-bold tracking-wider border ${
                isConnected
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-amber-50 text-amber-700 border-amber-200'
              }`}
            >
              {isConnected ? (
                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
              ) : (
                <AlertTriangle className="w-3 h-3 text-amber-600" />
              )}
              <span>{isConnected ? 'Sheets Terhubung' : 'Sheets Belum Aktif'}</span>
            </span>

            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 text-[10px] uppercase font-bold tracking-wider border ${
                health?.s3Configured
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                  : 'bg-neutral-50 text-neutral-600 border-neutral-200'
              }`}
            >
              <CloudUpload className="w-3 h-3" />
              <span>{health?.s3Configured ? 'S3 Neo Siap' : 'S3 Belum Diatur'}</span>
            </span>
          </div>
        </div>

        <div className="bg-neutral-50 border border-neutral-200 p-4 text-xs font-sans text-neutral-700">
          <p className="font-semibold text-luxury-charcoal mb-1">Ringkasan Koneksi</p>
          <p className="text-neutral-600 leading-relaxed">{statusMessage}</p>
          {health?.spreadsheetName && (
            <p className="mt-2 font-mono text-[11px] text-emerald-700">
              Spreadsheet Aktif: {health.spreadsheetName}
            </p>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={checkHealth}
            disabled={isTesting}
            className="px-4 py-2.5 bg-luxury-charcoal hover:bg-neutral-800 disabled:bg-neutral-300 text-white text-[10px] uppercase font-bold tracking-wider transition-colors flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isTesting ? 'animate-spin' : ''}`} />
            <span>{isTesting ? 'Memeriksa...' : 'Uji Koneksi Apps Script'}</span>
          </button>

          <button
            type="button"
            onClick={handleSyncFromSheet}
            disabled={isSyncing || !health?.sheetsConfigured}
            className="px-4 py-2.5 border border-luxury-charcoal text-luxury-charcoal hover:bg-neutral-50 disabled:opacity-40 disabled:cursor-not-allowed text-[10px] uppercase font-bold tracking-wider transition-colors flex items-center gap-2 cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-luxury-gold" />
            <span>{isSyncing ? 'Menyinkronkan...' : 'Tarik Data Terbaru dari Sheet'}</span>
          </button>
        </div>

        {/* Deployment Checklist for Cloudflare Pages */}
        <div className="pt-4 border-t border-neutral-100 space-y-3 font-sans">
          <h4 className="text-xs font-bold uppercase tracking-wider text-luxury-charcoal">
            Panduan Integrasi Google Apps Script & Cloudflare Pages
          </h4>
          <ol className="list-decimal list-inside space-y-2 text-xs text-neutral-600 leading-relaxed">
            <li>
              Buka Google Spreadsheet Anda, masuk ke <strong>Extensions &rarr; Apps Script</strong>, lalu tempel kode dari file{' '}
              <code className="bg-neutral-100 px-1.5 py-0.5 text-[11px] font-mono">google-apps-script/Code.gs</code>.
            </li>
            <li>
              (Disarankan) Tambahkan Script Property <code className="bg-neutral-100 px-1.5 py-0.5 text-[11px] font-mono">API_TOKEN</code> di menu Project Settings Apps Script agar hanya server Anda yang dapat mengakses data.
            </li>
            <li>
              Jalankan fungsi <code className="bg-neutral-100 px-1.5 py-0.5 text-[11px] font-mono">setupSheets</code> sekali untuk membuat 12 tab sheet otomatis, lalu klik <strong>Deploy &rarr; New deployment &rarr; Web app</strong> (Execute as: <em>Me</em>, Who has access: <em>Anyone</em>).
            </li>
            <li>
              Masukkan Environment Variables berikut pada <strong>Cloudflare Pages &rarr; Settings &rarr; Environment variables</strong> (atau file <code className="bg-neutral-100 px-1.5 py-0.5 text-[11px] font-mono">.env</code> lokal):
            </li>
          </ol>

          <div className="bg-neutral-900 text-neutral-200 p-4 font-mono text-[11px] space-y-1 overflow-x-auto">
            <div>GOOGLE_APPS_SCRIPT_URL=https://script.google.com/macros/s/.../exec</div>
            <div>GOOGLE_APPS_SCRIPT_TOKEN=token_rahasia_anda</div>
            <div>SATSETSOLUTION_ACCESS_KEY=...</div>
            <div>SATSETSOLUTION_SECRET_KEY=...</div>
            <div>SATSETSOLUTION_ENDPOINT=https://nos.wjv-1.neo.id</div>
            <div>SATSETSOLUTION_DEFAULT_REGION=wjv-1</div>
            <div>SATSETSOLUTION_BUCKET=image-storage</div>
          </div>
        </div>
      </div>
    </div>
  );
}
