import React, { useState } from 'react';
import {
  Plus,
  Edit,
  Trash2,
  X
} from 'lucide-react';
import { useSettingsStore } from '../../store';
import { PaymentMethod } from '../../types';
import Swal from 'sweetalert2';
import { validatePayment } from '../../utils/validations';

export default function PaymentsTab() {
  const { paymentMethods, addPaymentMethod, updatePaymentMethod, deletePaymentMethod } = useSettingsStore();

  const [paymentPage, setPaymentPage] = useState(1);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [editingPayment, setEditingPayment] = useState<PaymentMethod | null>(null);

  const [paymentFormName, setPaymentFormName] = useState('');
  const [paymentFormType, setPaymentFormType] = useState<'bank' | 'ewallet'>('bank');
  const [paymentFormNumber, setPaymentFormNumber] = useState('');
  const [paymentFormAccount, setPaymentFormAccount] = useState('');
  const [paymentFormLogo, setPaymentFormLogo] = useState('');
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  const renderPagination = (
    currentPage: number,
    totalPages: number,
    onPageChange: (page: number) => void
  ) => {
    if (totalPages <= 1) return null;

    const pages = [];
    for (let i = 1; i <= totalPages; i++) {
      pages.push(i);
    }

    return (
      <div className="flex items-center justify-between border-t border-neutral-100 px-4 py-3 sm:px-6 mt-4 bg-white font-sans">
        <div className="flex flex-1 justify-between sm:hidden">
          <button
            type="button"
            onClick={() => onPageChange(Math.max(currentPage - 1, 1))}
            disabled={currentPage === 1}
            className={`relative inline-flex items-center border border-neutral-300 bg-white px-4 py-2 text-xs font-bold text-neutral-700 hover:bg-neutral-50 ${
              currentPage === 1 ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
            }`}
          >
            Kembali
          </button>
          <button
            type="button"
            onClick={() => onPageChange(Math.min(currentPage + 1, totalPages))}
            disabled={currentPage === totalPages}
            className={`relative ml-3 inline-flex items-center border border-neutral-300 bg-white px-4 py-2 text-xs font-bold text-neutral-700 hover:bg-neutral-50 ${
              currentPage === totalPages ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
            }`}
          >
            Lanjut
          </button>
        </div>
        <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
          <div>
            <p className="text-xs text-neutral-500">
              Menampilkan Halaman <span className="font-bold text-neutral-800">{currentPage}</span> dari <span className="font-bold text-neutral-800">{totalPages}</span>
            </p>
          </div>
          <div>
            <nav className="isolate inline-flex -space-x-px" aria-label="Pagination">
              <button
                type="button"
                onClick={() => onPageChange(Math.max(currentPage - 1, 1))}
                disabled={currentPage === 1}
                className={`relative inline-flex items-center px-2 py-2 text-neutral-400 ring-1 ring-inset ring-neutral-200 hover:bg-neutral-50 focus:z-20 focus:outline-offset-0 ${
                  currentPage === 1 ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
                }`}
              >
                &larr;
              </button>
              {pages.map((p) => (
                <button
                  type="button"
                  key={p}
                  onClick={() => onPageChange(p)}
                  className={`relative inline-flex items-center px-4 py-2 text-xs font-bold focus:z-20 ${
                    p === currentPage
                      ? 'z-10 bg-luxury-charcoal text-white'
                      : 'text-neutral-900 ring-1 ring-inset ring-neutral-200 hover:bg-neutral-50'
                  }`}
                >
                  {p}
                </button>
              ))}
              <button
                type="button"
                onClick={() => onPageChange(Math.min(currentPage + 1, totalPages))}
                disabled={currentPage === totalPages}
                className={`relative inline-flex items-center px-2 py-2 text-neutral-400 ring-1 ring-inset ring-neutral-200 hover:bg-neutral-50 focus:z-20 focus:outline-offset-0 ${
                  currentPage === totalPages ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
                }`}
              >
                &rarr;
              </button>
            </nav>
          </div>
        </div>
      </div>
    );
  };

  const itemsPerPage = 10;
  const totalPages = Math.ceil(paymentMethods.length / itemsPerPage);
  const currentPage = Math.min(paymentPage, Math.max(totalPages, 1));
  const startIndex = (currentPage - 1) * itemsPerPage;
  const paginatedPayments = paymentMethods.slice(startIndex, startIndex + itemsPerPage);

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-neutral-100">
        <div>
          <h2 className="font-serif text-2xl font-bold text-luxury-charcoal">Master Metode Pembayaran</h2>
          <p className="text-xs text-neutral-400 font-sans mt-0.5">Aktifkan atau nonaktifkan metode pembayaran pelanggan, atau tambahkan metode bayar bank / e-wallet kustom.</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setEditingPayment(null);
              setPaymentFormName('');
              setPaymentFormType('bank');
              setPaymentFormNumber('');
              setPaymentFormAccount('');
              setPaymentFormLogo('');
              setValidationErrors({});
              setIsPaymentModalOpen(true);
            }}
            className="px-4 py-2 bg-luxury-charcoal hover:bg-neutral-800 text-white text-[10.5px] uppercase font-bold tracking-wider transition-all duration-300 flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Metode</span>
          </button>
        </div>
      </div>

      {/* Payments List Table Panel */}
      <div className="border border-neutral-200 bg-white p-6 space-y-4">
        <h3 className="font-serif text-base font-bold text-luxury-charcoal">Saluran Pembayaran Aktif ({paymentMethods.length})</h3>
        <div className="overflow-x-auto border border-neutral-100">
          <table className="min-w-full divide-y divide-neutral-200 text-left text-xs font-sans">
            <thead className="bg-neutral-50 font-bold text-neutral-600">
              <tr>
                <th className="px-4 py-3">Nama Metode</th>
                <th className="px-4 py-3">Tipe</th>
                <th className="px-4 py-3">No Rekening / HP</th>
                <th className="px-4 py-3">Pemilik</th>
                <th className="px-4 py-3 text-center">Status</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 text-neutral-600">
              {paginatedPayments.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-neutral-400 italic">Belum ada metode pembayaran terdaftar.</td>
                </tr>
              ) : (
                paginatedPayments.map((pm) => (
                  <tr key={pm.id} className="hover:bg-neutral-50/50 transition-colors">
                    <td className="px-4 py-3 font-semibold text-neutral-800">{pm.name}</td>
                    <td className="px-4 py-3">
                      <span className={`text-[9px] uppercase tracking-wider px-2 py-0.5 font-sans font-bold border rounded-xs ${
                        pm.type === 'bank' ? 'bg-indigo-50 border-indigo-150 text-indigo-700' : 'bg-emerald-50 border-emerald-150 text-emerald-700'
                      }`}>
                        {pm.type === 'bank' ? 'Bank' : 'E-Wallet'}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono font-semibold text-neutral-700">{pm.accountNumber || '-'}</td>
                    <td className="px-4 py-3 text-neutral-500 font-sans truncate max-w-[100px]" title={pm.accountName}>{pm.accountName || '-'}</td>
                    <td className="px-4 py-3 text-center">
                      <button
                        type="button"
                        onClick={async () => {
                          const newStatus = !pm.isActive;
                          await updatePaymentMethod(pm.id, { isActive: newStatus });
                          Swal.fire({
                            icon: 'success',
                            title: 'Status Diperbarui',
                            text: `Metode pembayaran ${pm.name} berhasil ${newStatus ? 'diaktifkan' : 'dinonaktifkan'}.`,
                            confirmButtonColor: '#171717',
                            timer: 1500
                          });
                        }}
                        className={`px-2.5 py-1 text-[9.5px] uppercase font-bold tracking-wider rounded-xs border transition-all cursor-pointer ${
                          pm.isActive 
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-250 hover:bg-red-50 hover:text-red-700 hover:border-red-250' 
                            : 'bg-neutral-100 text-neutral-400 border-neutral-200 hover:bg-emerald-50 hover:text-emerald-700 hover:border-emerald-250'
                        }`}
                      >
                        {pm.isActive ? 'Aktif' : 'Non-Aktif'}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPayment(pm);
                          setPaymentFormName(pm.name);
                          setPaymentFormType(pm.type);
                          setPaymentFormNumber(pm.accountNumber || '');
                          setPaymentFormAccount(pm.accountName || '');
                          setPaymentFormLogo(pm.logoUrl || '');
                          setValidationErrors({});
                          setIsPaymentModalOpen(true);
                        }}
                        className="p-1 text-neutral-500 hover:text-luxury-charcoal hover:bg-neutral-100 border border-transparent hover:border-neutral-200 transition-all rounded-xs inline-block cursor-pointer"
                        title="Edit Metode Pembayaran"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const confirmResult = await Swal.fire({
                            title: 'Hapus Metode Pembayaran?',
                            text: `Apakah Anda yakin menghapus metode pembayaran "${pm.name}"?`,
                            icon: 'warning',
                            showCancelButton: true,
                            confirmButtonColor: '#dc2626',
                            cancelButtonColor: '#737373',
                            confirmButtonText: 'Ya, Hapus!',
                            cancelButtonText: 'Batal'
                          });
                          if (confirmResult.isConfirmed) {
                            try {
                              await deletePaymentMethod(pm.id);
                              Swal.fire({
                                icon: 'success',
                                title: 'Berhasil',
                                text: 'Metode pembayaran berhasil dihapus.',
                                confirmButtonColor: '#171717'
                              });
                              // Adjust page index if necessary
                              const newTotal = paymentMethods.length - 1;
                              const maxPage = Math.ceil(newTotal / itemsPerPage) || 1;
                              if (currentPage > maxPage) {
                                setPaymentPage(maxPage);
                              }
                            } catch (err) {
                              console.error(err);
                            }
                          }
                        }}
                        className="p-1 text-red-500 hover:text-red-700 hover:bg-red-50 border border-transparent hover:border-red-100 transition-all rounded-xs inline-block cursor-pointer"
                        title="Hapus Metode Pembayaran"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        {renderPagination(currentPage, totalPages, setPaymentPage)}
      </div>

      {/* PAYMENT METHOD MODAL */}
      {isPaymentModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-white border border-neutral-200 shadow-xl max-w-lg w-full p-6 space-y-4 font-sans text-left">
            <div className="flex justify-between items-center pb-2 border-b border-neutral-150">
              <h3 className="font-serif text-lg font-bold text-luxury-charcoal">
                {editingPayment ? 'Edit Metode Pembayaran' : 'Tambah Metode Pembayaran'}
              </h3>
              <button type="button" onClick={() => setIsPaymentModalOpen(false)} className="text-neutral-400 hover:text-neutral-600 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-neutral-500 mb-1 font-bold font-sans">Nama Provider / Bank</label>
                <input
                  type="text"
                  value={paymentFormName}
                  onChange={(e) => setPaymentFormName(e.target.value)}
                  placeholder="Contoh: Mandiri, BCA, OVO"
                  className="w-full bg-white border border-neutral-200 px-3 py-2 text-xs focus:outline-hidden"
                />
                {validationErrors.name && (
                  <p className="text-red-500 text-[10px] mt-1 font-semibold">{validationErrors.name}</p>
                )}
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-neutral-500 mb-1 font-bold">Tipe Pembayaran</label>
                <select
                  value={paymentFormType}
                  onChange={(e) => setPaymentFormType(e.target.value as 'bank' | 'ewallet')}
                  className="w-full bg-white border border-neutral-200 px-3 py-2 text-xs focus:outline-hidden"
                >
                  <option value="bank">Transfer Bank</option>
                  <option value="ewallet">E-Wallet (Dompet Digital)</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-neutral-500 mb-1 font-bold">
                  {paymentFormType === 'bank' ? 'Nomor Rekening Bank' : 'Nomor HP Dompet Digital'}
                </label>
                <input
                  type="text"
                  value={paymentFormNumber}
                  onChange={(e) => setPaymentFormNumber(e.target.value)}
                  placeholder={paymentFormType === 'bank' ? 'Contoh: 8720192831' : 'Contoh: 0812-3456-7890'}
                  className="w-full bg-white border border-neutral-200 px-3 py-2 text-xs focus:outline-hidden"
                />
                {validationErrors.accountNumber && (
                  <p className="text-red-500 text-[10px] mt-1 font-semibold">{validationErrors.accountNumber}</p>
                )}
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-neutral-500 mb-1 font-bold">Nama Pemilik Akun / Atas Nama</label>
                <input
                  type="text"
                  value={paymentFormAccount}
                  onChange={(e) => setPaymentFormAccount(e.target.value)}
                  placeholder="Contoh: Wangik Parfumerie"
                  className="w-full bg-white border border-neutral-200 px-3 py-2 text-xs focus:outline-hidden"
                />
                {validationErrors.accountName && (
                  <p className="text-red-500 text-[10px] mt-1 font-semibold">{validationErrors.accountName}</p>
                )}
              </div>
              <div>
                <label className="block text-[10px] uppercase tracking-wider text-neutral-500 mb-1 font-bold font-sans">Logo URL Provider / Bank</label>
                <input
                  type="text"
                  value={paymentFormLogo}
                  onChange={(e) => setPaymentFormLogo(e.target.value)}
                  placeholder="Contoh: https://upload.wikimedia.org/.../BCA_logo.svg"
                  className="w-full bg-white border border-neutral-200 px-3 py-2 text-xs focus:outline-hidden font-mono"
                />
                {validationErrors.logoUrl && (
                  <p className="text-red-500 text-[10px] mt-1 font-semibold">{validationErrors.logoUrl}</p>
                )}
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsPaymentModalOpen(false)}
                  className="px-4 py-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 text-[10.5px] uppercase font-bold tracking-wider transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const validation = validatePayment({
                      name: paymentFormName,
                      type: paymentFormType,
                      accountNumber: paymentFormNumber,
                      accountName: paymentFormAccount,
                      logoUrl: paymentFormLogo
                    });
                    if (!validation.isValid) {
                      setValidationErrors(validation.errors);
                      return;
                    }
                    setValidationErrors({});
                    try {
                      if (editingPayment) {
                        await updatePaymentMethod(editingPayment.id, {
                          name: paymentFormName.trim(),
                          type: paymentFormType,
                          accountNumber: paymentFormNumber.trim(),
                          accountName: paymentFormAccount.trim(),
                          logoUrl: paymentFormLogo.trim() || undefined
                        });
                        Swal.fire({
                          icon: 'success',
                          title: 'Berhasil',
                          text: 'Metode pembayaran berhasil diperbarui!',
                          confirmButtonColor: '#171717'
                        });
                      } else {
                        await addPaymentMethod({
                          name: paymentFormName.trim(),
                          type: paymentFormType,
                          accountNumber: paymentFormNumber.trim(),
                          accountName: paymentFormAccount.trim(),
                          logoUrl: paymentFormLogo.trim() || undefined,
                          isActive: true
                        });
                        Swal.fire({
                          icon: 'success',
                          title: 'Berhasil',
                          text: 'Metode pembayaran berhasil ditambahkan!',
                          confirmButtonColor: '#171717'
                        });
                      }
                      setIsPaymentModalOpen(false);
                    } catch (err) {
                      console.error(err);
                    }
                  }}
                  className="px-4 py-2 bg-luxury-charcoal hover:bg-neutral-800 text-white text-[10.5px] uppercase font-bold tracking-wider transition-colors cursor-pointer"
                >
                  Simpan
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
