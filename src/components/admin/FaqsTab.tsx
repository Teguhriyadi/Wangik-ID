import React, { useState } from 'react';
import {
  Plus,
  Edit,
  Trash2,
  X,
  HelpCircle
} from 'lucide-react';
import { Faq } from '../../types';
import { useCatalogStore } from '../../store';
import Swal from 'sweetalert2';
import { validateFaq } from '../../utils/validations';
import PaginationControl from './PaginationControl';

export default function FaqsTab() {
  const { faqs, addFaq, updateFaq, deleteFaq } = useCatalogStore();
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingFaq, setEditingFaq] = useState<Faq | null>(null);

  // Form states
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [orderIndex, setOrderIndex] = useState<number | ''>(0);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  const handleOpenCreate = () => {
    setEditingFaq(null);
    setQuestion('');
    setAnswer('');
    setOrderIndex(faqs.length + 1);
    setValidationErrors({});
    setIsModalOpen(true);
  };

  const handleOpenEdit = (faq: Faq) => {
    setEditingFaq(faq);
    setQuestion(faq.question);
    setAnswer(faq.answer);
    setOrderIndex(faq.orderIndex || 0);
    setValidationErrors({});
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const validation = validateFaq({
      question,
      answer,
      orderIndex
    });

    if (!validation.isValid) {
      setValidationErrors(validation.errors);
      return;
    }
    setValidationErrors({});

    try {
      if (editingFaq) {
        await updateFaq(editingFaq.id, {
          question: question.trim(),
          answer: answer.trim(),
          orderIndex: Number(orderIndex) || 0
        });
        Swal.fire({
          icon: 'success',
          title: 'Berhasil',
          text: 'FAQ berhasil diperbarui!',
          timer: 1500,
          showConfirmButton: false
        });
      } else {
        await addFaq({
          question: question.trim(),
          answer: answer.trim(),
          orderIndex: Number(orderIndex) || (faqs.length + 1)
        });
        Swal.fire({
          icon: 'success',
          title: 'Berhasil',
          text: 'FAQ baru berhasil ditambahkan!',
          timer: 1500,
          showConfirmButton: false
        });
      }
      setIsModalOpen(false);
    } catch (err) {
      console.error(err);
      Swal.fire({
        icon: 'error',
        title: 'Gagal',
        text: 'Terjadi kesalahan saat memproses data FAQ.',
        confirmButtonColor: '#1e1e1e'
      });
    }
  };

  const handleDelete = async (id: string) => {
    const result = await Swal.fire({
      title: 'Apakah Anda yakin?',
      text: 'FAQ yang dihapus tidak dapat dikembalikan!',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#737373',
      confirmButtonText: 'Ya, Hapus!',
      cancelButtonText: 'Batal'
    });

    if (result.isConfirmed) {
      try {
        await deleteFaq(id);
        Swal.fire({
          icon: 'success',
          title: 'Terhapus',
          text: 'FAQ telah berhasil dihapus.',
          timer: 1500,
          showConfirmButton: false
        });
      } catch (err) {
        console.error(err);
        Swal.fire({
          icon: 'error',
          title: 'Gagal',
          text: 'Gagal menghapus FAQ.',
          confirmButtonColor: '#1e1e1e'
        });
      }
    }
  };

  const sortedFaqs = [...faqs].sort((a, b) => (a.orderIndex || 0) - (b.orderIndex || 0));
  const totalPages = Math.ceil(sortedFaqs.length / pageSize) || 1;
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * pageSize;
  const paginatedFaqs = sortedFaqs.slice(startIndex, startIndex + pageSize);

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-neutral-100">
        <div>
          <h2 className="font-serif text-2xl font-bold text-luxury-charcoal">Master FAQ Toko</h2>
          <p className="text-xs text-neutral-400 font-sans mt-0.5">Kelola informasi bantuan dan pertanyaan umum (Frequently Asked Questions) pelanggan.</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleOpenCreate}
            className="px-4 py-2 bg-luxury-charcoal hover:bg-neutral-800 text-white text-[10.5px] uppercase font-bold tracking-wider transition-all duration-300 flex items-center gap-2 cursor-pointer border border-transparent"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah FAQ</span>
          </button>
        </div>
      </div>

      <div className="border border-neutral-200 bg-white p-6 space-y-4">
        <div className="flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-luxury-gold" />
          <h3 className="font-serif text-base font-bold text-luxury-charcoal">Daftar FAQ Aktif ({faqs.length})</h3>
        </div>
        <div className="overflow-x-auto border border-neutral-100">
          <table className="min-w-full divide-y divide-neutral-200 text-left text-xs font-sans">
            <thead className="bg-neutral-50 font-bold text-neutral-600">
              <tr>
                <th className="px-4 py-3 w-16">No. Urut</th>
                <th className="px-4 py-3 w-1/3">Pertanyaan (Question)</th>
                <th className="px-4 py-3">Jawaban (Answer)</th>
                <th className="px-4 py-3 text-right w-24">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 text-neutral-600">
              {paginatedFaqs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-12 text-center text-neutral-400 italic">Belum ada FAQ terdaftar.</td>
                </tr>
              ) : (
                paginatedFaqs.map((faq) => (
                  <tr key={faq.id} className="hover:bg-neutral-50/50 transition-colors">
                    <td className="px-4 py-3">
                      <span className="font-bold font-mono text-neutral-500 bg-neutral-100 border border-neutral-200 px-2 py-0.5 rounded-sm">
                        {faq.orderIndex || 0}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-semibold text-neutral-800">{faq.question}</td>
                    <td className="px-4 py-3 text-neutral-500 max-w-sm truncate whitespace-normal leading-normal">{faq.answer}</td>
                    <td className="px-4 py-3 text-right space-x-2">
                      <div className="flex justify-end items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(faq)}
                          className="p-1.5 border border-neutral-200 text-neutral-500 hover:text-luxury-gold hover:border-luxury-gold transition-colors cursor-pointer"
                          title="Edit FAQ"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(faq.id)}
                          className="p-1.5 border border-neutral-200 text-neutral-500 hover:text-red-500 hover:border-red-500 transition-colors cursor-pointer"
                          title="Hapus FAQ"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Control */}
        <PaginationControl
          currentPage={safeCurrentPage}
          totalItems={sortedFaqs.length}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          onPageSizeChange={setPageSize}
        />
      </div>

      {/* FAQ Creation & Editing Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs font-sans">
          <div className="relative w-full max-w-xl bg-white border border-neutral-200 shadow-xl overflow-hidden animate-fade-in">
            
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 bg-neutral-50 border-b border-neutral-200">
              <h3 className="font-serif text-lg font-bold text-luxury-charcoal">
                {editingFaq ? 'Edit FAQ Master' : 'Tambah FAQ Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-neutral-400 hover:text-neutral-600 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form body */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              
              <div className="grid grid-cols-1 gap-4">
                
                {/* Question */}
                <div>
                  <label className="block text-[10.5px] font-bold uppercase tracking-wider text-neutral-500 mb-1.5">Pertanyaan (Question) <span className="text-red-500 font-bold">*</span></label>
                  <input
                    type="text"
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="Contoh: Apakah seluruh produk parfum di Wangik dijamin original?"
                    className="w-full bg-neutral-50 border border-neutral-300 focus:border-luxury-gold px-3.5 py-2 text-xs focus:outline-hidden text-neutral-800 transition-colors"
                  />
                  {validationErrors.question && (
                    <p className="text-red-500 text-[10px] mt-1 font-semibold">{validationErrors.question}</p>
                  )}
                </div>

                {/* Answer */}
                <div>
                  <label className="block text-[10.5px] font-bold uppercase tracking-wider text-neutral-500 mb-1.5">Jawaban (Answer) <span className="text-red-500 font-bold">*</span></label>
                  <textarea
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    placeholder="Tuliskan jawaban penjelasan secara detail dan informatif..."
                    rows={4}
                    className="w-full bg-neutral-50 border border-neutral-300 focus:border-luxury-gold px-3.5 py-2 text-xs focus:outline-hidden text-neutral-800 transition-colors resize-none leading-relaxed"
                  />
                  {validationErrors.answer && (
                    <p className="text-red-500 text-[10px] mt-1 font-semibold">{validationErrors.answer}</p>
                  )}
                </div>

                {/* Order Index */}
                <div className="w-1/2">
                  <label className="block text-[10.5px] font-bold uppercase tracking-wider text-neutral-500 mb-1.5">Nomor Urut Tampil</label>
                  <input
                    type="number"
                    value={orderIndex}
                    onChange={(e) => setOrderIndex(e.target.value === '' ? '' : Number(e.target.value))}
                    className="w-full bg-neutral-50 border border-neutral-300 focus:border-luxury-gold px-3.5 py-2 text-xs focus:outline-hidden text-neutral-800 transition-colors"
                    min="1"
                  />
                  {validationErrors.orderIndex && (
                    <p className="text-red-500 text-[10px] mt-1 font-semibold">{validationErrors.orderIndex}</p>
                  )}
                  <span className="block text-[9px] text-neutral-400 mt-1">Mengontrol urutan tampil dari atas ke bawah pada landing page.</span>
                </div>

              </div>

              {/* Actions Footer */}
              <div className="flex justify-end gap-3 pt-4 border-t border-neutral-100 mt-6">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 border border-neutral-300 text-neutral-500 hover:bg-neutral-50 text-[10.5px] font-bold uppercase tracking-wider transition-all cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-luxury-charcoal text-white hover:bg-neutral-800 text-[10.5px] font-bold uppercase tracking-wider transition-all cursor-pointer"
                >
                  {editingFaq ? 'Simpan Perubahan' : 'Tambahkan FAQ'}
                </button>
              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
}
