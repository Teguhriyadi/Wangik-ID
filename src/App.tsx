import { useState, useEffect, useRef } from 'react';
import { Perfume, Order, User, Faq } from './types';
import Header from './components/Header';
import Hero from './components/Hero';
import PromoCarousel from './components/PromoCarousel';
import BestSellers from './components/BestSellers';
import PerfumeCard from './components/PerfumeCard';
import PerfumeDetailModal from './components/PerfumeDetailModal';
import CartDrawer from './components/CartDrawer';
import CheckoutModal from './components/CheckoutModal';
import HistoryModal from './components/HistoryModal';
import AuthModal from './components/AuthModal';
import AdminDashboard, { TabType } from './components/AdminDashboard';
import { parsePath, updatePageSEO, navigateTo } from './utils/router';
import { formatRupiah } from './utils/format';
import {
  useAppStore,
  useAuthStore,
  useCartStore,
  useCatalogStore,
  useOrderStore,
  useReviewStore,
  useSettingsStore,
  useUIStore,
} from './store';
import { Wind, SlidersHorizontal, ArrowUpDown, ShieldCheck, Heart, Info, MapPin, Instagram, Facebook, ShoppingBag, Check, Truck, Clock, ArrowLeft, ArrowRight, Star, ChevronDown, HelpCircle, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Swal from 'sweetalert2';

function FAQItem({ faq }: { faq: Faq; key?: any }) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div className="border border-neutral-200 bg-white shadow-xs overflow-hidden rounded-none transition-all duration-300">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex justify-between items-center px-6 py-4 text-left font-sans text-sm font-semibold text-neutral-800 hover:text-luxury-gold hover:bg-neutral-50 transition-all focus:outline-hidden cursor-pointer"
      >
        <span className="flex items-center gap-3">
          <HelpCircle className="w-4 h-4 text-luxury-gold shrink-0" />
          {faq.question}
        </span>
        <ChevronDown 
          className={`w-4 h-4 text-neutral-400 shrink-0 transition-transform duration-300 ${isOpen ? 'rotate-180 text-luxury-gold' : ''}`} 
        />
      </button>
      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="overflow-hidden"
          >
            <div className="px-6 pb-5 text-xs sm:text-sm text-neutral-500 leading-relaxed font-sans border-t border-neutral-100 pt-4 bg-neutral-50/50">
              {faq.answer}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  const fetchInitialData = useAppStore((s) => s.fetchInitialData);
  const { user, setUser, logout } = useAuthStore();
  const {
    cart,
    cartNotification,
    setCartNotification,
    addToCart,
    removeFromCart,
    updateCartQuantity,
  } = useCartStore();
  const {
    perfumes,
    categories,
    aromas,
    promoSlides,
    faqs,
    searchQuery,
    selectedCategory,
    selectedAroma,
    selectedGender,
    sortBy,
    setSearchQuery,
    setSelectedCategory,
    setSelectedAroma,
    setSelectedGender,
    setSortBy,
  } = useCatalogStore();
  const {
    orders,
    activeCheckoutOrder,
    justPaidOrder,
    setActiveCheckoutOrder,
    setJustPaidOrder,
    submitCheckout,
    confirmOrderPayment,
    updateOrderStatus,
  } = useOrderStore();
  const {
    reviews,
    currentReviewIndex,
    setCurrentReviewIndex,
    nextReview,
    prevReview,
    submitReview,
  } = useReviewStore();
  const { shopSettings, paymentMethods } = useSettingsStore();
  const {
    isAdminView,
    adminTab,
    authOpen,
    cartOpen,
    historyOpen,
    detailPerfume,
    setIsAdminView,
    setAdminTab,
    setAuthOpen,
    setCartOpen,
    setHistoryOpen,
    setDetailPerfume,
  } = useUIStore();

  // Lock background body & html scroll when any modal or drawer is open
  useEffect(() => {
    const isAnyModalOpen = authOpen || cartOpen || historyOpen || !!detailPerfume || !!activeCheckoutOrder || !!justPaidOrder;
    if (isAnyModalOpen) {
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
      document.body.classList.add('modal-open');
      document.documentElement.classList.add('modal-open');
    } else {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
      document.body.classList.remove('modal-open');
      document.documentElement.classList.remove('modal-open');
    }

    return () => {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
      document.body.classList.remove('modal-open');
      document.documentElement.classList.remove('modal-open');
    };
  }, [authOpen, cartOpen, historyOpen, detailPerfume, activeCheckoutOrder, justPaidOrder]);

  // Repurchase section mobile pagination scroll ref & state
  const [repActivePage, setRepActivePage] = useState(0);
  const repScrollRef = useRef<HTMLDivElement>(null);

  const handleRepScroll = () => {
    if (!repScrollRef.current) return;
    const { scrollLeft, clientWidth } = repScrollRef.current;
    if (clientWidth > 0) {
      const page = Math.round(scrollLeft / clientWidth);
      setRepActivePage(page);
    }
  };

  const scrollToRepPage = (pageIdx: number) => {
    if (!repScrollRef.current) return;
    const targetLeft = pageIdx * repScrollRef.current.clientWidth;
    repScrollRef.current.scrollTo({ left: targetLeft, behavior: 'smooth' });
    setRepActivePage(pageIdx);
  };

  // Catalog section mobile pagination scroll ref & state
  const [catalogActivePage, setCatalogActivePage] = useState(0);
  const catalogScrollRef = useRef<HTMLDivElement>(null);

  const handleCatalogScroll = () => {
    if (!catalogScrollRef.current) return;
    const { scrollLeft, clientWidth } = catalogScrollRef.current;
    if (clientWidth > 0) {
      const page = Math.round(scrollLeft / clientWidth);
      setCatalogActivePage(page);
    }
  };

  const scrollToCatalogPage = (pageIdx: number) => {
    if (!catalogScrollRef.current) return;
    const targetLeft = pageIdx * catalogScrollRef.current.clientWidth;
    catalogScrollRef.current.scrollTo({ left: targetLeft, behavior: 'smooth' });
    setCatalogActivePage(pageIdx);
  };

  const shopSectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Clear legacy cache that held old dummy seed data
    try {
      localStorage.removeItem('wangik_perfumes');
      localStorage.removeItem('wangik_orders');
      localStorage.removeItem('wangik_transactions');
    } catch {
      // Ignore storage access errors
    }

    fetchInitialData();
  }, [fetchInitialData]);

  // Synchronize component views and Google SEO tags with the current URL path
  const syncWithURL = () => {
    const route = parsePath(window.location.pathname);

    switch (route.type) {
      case 'history':
        setHistoryOpen(true);
        setCartOpen(false);
        setAuthOpen(false);
        setDetailPerfume(null);
        setIsAdminView(false);
        updatePageSEO({
          title: 'Riwayat Transaksi & Belanja Konsumen | Wangik',
          description: 'Lacak status pengiriman, bukti bayar resi kurir, dan riwayat pesanan parfum original Anda di Wangik Cirebon.',
          path: '/riwayat-transaksi'
        });
        break;

      case 'cart':
        setCartOpen(true);
        setHistoryOpen(false);
        setAuthOpen(false);
        setDetailPerfume(null);
        setIsAdminView(false);
        updatePageSEO({
          title: 'Keranjang Belanja Parfum | Wangik',
          description: 'Periksa daftar pesanan parfum mewah Anda, klaim potongan promo, dan lanjutkan ke checkout aman.',
          path: '/keranjang'
        });
        break;

      case 'auth':
        setAuthOpen(true);
        setCartOpen(false);
        setHistoryOpen(false);
        setDetailPerfume(null);
        setIsAdminView(false);
        updatePageSEO({
          title: 'Masuk & Pendaftaran Akun Pelanggan | Wangik',
          description: 'Akses akun pelanggan setia Wangik untuk promo wewangian eksklusif dan kemudahan reorder.',
          path: '/login'
        });
        break;

      case 'product':
        if (route.param) {
          const found = perfumes.find(
            p => p.id.toLowerCase() === route.param?.toLowerCase() ||
                 p.name.toLowerCase().replace(/\s+/g, '-') === route.param?.toLowerCase()
          );
          if (found) {
            setDetailPerfume(found);
            setIsAdminView(false);
            updatePageSEO({
              title: `${found.name} by ${found.brand} Original | Wangik`,
              description: `Beli parfum original ${found.name} by ${found.brand} di Wangik. Kualitas terjamin, pengiriman kilat, dan opsi bayar COD.`,
              path: `/produk/${found.id}`
            });
          }
        }
        break;

      case 'admin':
        setIsAdminView(true);
        setHistoryOpen(false);
        setCartOpen(false);
        setAuthOpen(false);
        setDetailPerfume(null);
        if (route.param) {
          setAdminTab(route.param as TabType);
        }
        updatePageSEO({
          title: `Dashboard Administrator - ${route.param || 'Overview'} | Wangik`,
          description: 'Panel administrasi dan tata kelola toko parfum Wangik.',
          path: `/admin${route.param ? '/' + route.param : ''}`
        });
        break;

      case 'catalog':
        setHistoryOpen(false);
        setCartOpen(false);
        setAuthOpen(false);
        setDetailPerfume(null);
        setIsAdminView(false);
        updatePageSEO({
          title: 'Katalog Lengkap Parfum Mewah & Eksklusif Original | Wangik',
          description: 'Jelajahi seluruh koleksi parfum mewah original terkurasi untuk pria, wanita, dan unisex di Wangik Cirebon.',
          path: '/katalog'
        });
        setTimeout(() => {
          const el = document.getElementById('shop-catalog') || document.getElementById('shop-section');
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        }, 150);
        break;

      case 'reviews':
        setHistoryOpen(false);
        setCartOpen(false);
        setAuthOpen(false);
        setDetailPerfume(null);
        setIsAdminView(false);
        updatePageSEO({
          title: 'Apa Kata Konsumen - Ulasan & Testimoni Pelanggan | Wangik',
          description: 'Simak testimoni dan ulasan otentik ribuan konsumen yang telah mempercayakan wewangian orisinal mereka kepada Wangik.',
          path: '/ulasan'
        });
        setTimeout(() => {
          const el = document.getElementById('apa-kata-konsumen') || document.getElementById('ulasan');
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        }, 150);
        break;

      case 'faq':
        setHistoryOpen(false);
        setCartOpen(false);
        setAuthOpen(false);
        setDetailPerfume(null);
        setIsAdminView(false);
        updatePageSEO({
          title: 'Tanya Jawab & Panduan Berbelanja (FAQ) | Wangik',
          description: 'Jawaban atas pertanyaan seputar garansi keaslian parfum, pengiriman COD cepat, dan metode pembayaran aman.',
          path: '/faq'
        });
        setTimeout(() => {
          const el = document.getElementById('faq-section') || document.getElementById('faq');
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        }, 150);
        break;

      case 'about':
        setHistoryOpen(false);
        setCartOpen(false);
        setAuthOpen(false);
        setDetailPerfume(null);
        setIsAdminView(false);
        updatePageSEO({
          title: 'Tentang Kami - Butik Parfum Wangik',
          description: 'Mengenal visi, cerita, dan dedikasi Wangik dalam menghadirkan wewangian berkualitas prima.',
          path: '/tentang-kami'
        });
        setTimeout(() => {
          const el = document.getElementById('cerita-butik') || document.getElementById('tentang-kami');
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        }, 150);
        break;

      case 'location':
        setHistoryOpen(false);
        setCartOpen(false);
        setAuthOpen(false);
        setDetailPerfume(null);
        setIsAdminView(false);
        updatePageSEO({
          title: 'Lokasi Butik Parfum & Jam Operasional Cirebon | Wangik',
          description: 'Kunjungi toko fisik resmi Wangik di Cirebon. Informasi alamat akurat dan jam operasional harian.',
          path: '/lokasi'
        });
        setTimeout(() => {
          const el = document.getElementById('lokasi-butik') || document.getElementById('lokasi');
          if (el) el.scrollIntoView({ behavior: 'smooth' });
        }, 150);
        break;

      case 'home':
      default:
        // Default home SEO
        if (!detailPerfume && !isAdminView && !historyOpen && !cartOpen && !authOpen) {
          updatePageSEO({
            title: 'Wangik | Jual Parfum Mewah & Eksklusif Original Cirebon',
            description: 'Wangik adalah toko parfum terpercaya di Cirebon yang menyediakan berbagai pilihan parfum original dengan kualitas terbaik dan harga kompetitif.',
            path: '/'
          });
        }
        break;
    }
  };

  useEffect(() => {
    window.addEventListener('popstate', syncWithURL);
    syncWithURL();
    return () => window.removeEventListener('popstate', syncWithURL);
  }, [perfumes]);

  // Dynamic SEO Document Title, Metadata Updates & Schema.org Product JSON-LD (E-commerce SEO Best Practice)
  useEffect(() => {
    let dynamicProductScript = document.getElementById('dynamic-product-jsonld') as HTMLScriptElement | null;

    if (detailPerfume) {
      document.title = `${detailPerfume.name} by ${detailPerfume.brand} | Wangik`;
      
      // Update meta description tag dynamically for Google and other indexers
      const metaDescription = document.querySelector('meta[name="description"]');
      if (metaDescription) {
        const aromaText = detailPerfume.aromaNotes && detailPerfume.aromaNotes.length > 0
          ? detailPerfume.aromaNotes.join(', ')
          : [detailPerfume.notes?.top, detailPerfume.notes?.middle, detailPerfume.notes?.base].filter(Boolean).join(', ');
        metaDescription.setAttribute('content', `Beli parfum original ${detailPerfume.name} by ${detailPerfume.brand} di Wangik. Aroma: ${aromaText}.`);
      }

      // Inject or update Schema.org Product structured data
      if (!dynamicProductScript) {
        dynamicProductScript = document.createElement('script');
        dynamicProductScript.id = 'dynamic-product-jsonld';
        dynamicProductScript.type = 'application/ld+json';
        document.head.appendChild(dynamicProductScript);
      }
      dynamicProductScript.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'Product',
        'name': detailPerfume.name,
        'image': [detailPerfume.image],
        'description': detailPerfume.description || `${detailPerfume.name} by ${detailPerfume.brand}`,
        'sku': detailPerfume.id,
        'brand': {
          '@type': 'Brand',
          'name': detailPerfume.brand
        },
        'offers': {
          '@type': 'Offer',
          'url': `https://wangik.id/?product=${detailPerfume.id}`,
          'priceCurrency': 'IDR',
          'price': detailPerfume.price,
          'itemCondition': 'https://schema.org/NewCondition',
          'availability': detailPerfume.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
          'seller': {
            '@type': 'Organization',
            'name': 'Wangik'
          }
        },
        ...(detailPerfume.rating ? {
          'aggregateRating': {
            '@type': 'AggregateRating',
            'ratingValue': detailPerfume.rating,
            'reviewCount': Math.max(1, detailPerfume.salesCount || 12)
          }
        } : {})
      });
    } else if (isAdminView) {
      document.title = `Admin Dashboard | Wangik`;
      if (dynamicProductScript) dynamicProductScript.remove();
    } else {
      document.title = `Wangik | Butik Parfum Mewah & Eksklusif Terkurasi`;
      const metaDescription = document.querySelector('meta[name="description"]');
      if (metaDescription) {
        metaDescription.setAttribute('content', 'Wangik adalah butik wewangian premium terkurasi untuk pria dan wanita. Temukan koleksi parfum original mewah dengan pembayaran GPN QRIS instan.');
      }
      if (dynamicProductScript) dynamicProductScript.remove();
    }
  }, [detailPerfume, isAdminView]);

  // Login handler
  const handleLogin = (loggedInUser: User) => {
    setUser(loggedInUser);
    if (loggedInUser.role === 'admin') {
      setIsAdminView(true);
    }

    Swal.fire({
      icon: 'success',
      title: 'Selamat Datang!',
      text: `Halo ${loggedInUser.name}, Anda berhasil masuk sebagai ${loggedInUser.role === 'admin' ? 'Administrator' : 'Pelanggan'}.`,
      confirmButtonColor: '#171717',
      timer: 2500
    });
  };

  const handleUpdateCartQuantity = (perfumeId: string, size: string, action: 'increase' | 'decrease') => {
    const res = updateCartQuantity(perfumeId, size, action);
    if (!res.ok && res.message) {
      Swal.fire({
        icon: 'warning',
        title: 'Stok Terbatas',
        text: res.message,
        confirmButtonColor: '#171717'
      });
    }
  };

  // Checkout submit handler (Creates pending order via store)
  const handleCheckout = async (
    customerName: string,
    customerEmail: string,
    paymentMethod: string,
    paymentDetails: Record<string, unknown>
  ) => {
    try {
      await submitCheckout(customerName, customerEmail, paymentMethod, paymentDetails);
    } catch (err) {
      console.error("Gagal melakukan checkout via API:", err);
      Swal.fire({
        icon: 'error',
        title: 'Checkout Gagal',
        text: 'Gagal melakukan checkout via API. Silakan coba lagi.',
        confirmButtonColor: '#171717'
      });
    }
  };

  // Payment is confirmed/receipt uploaded by customer via store
  const handlePaymentSuccess = async (orderId: string, receiptBase64: string) => {
    try {
      await confirmOrderPayment(orderId, receiptBase64);
    } catch (err) {
      console.error("Gagal mengirim bukti pembayaran via API:", err);
      Swal.fire({
        icon: 'error',
        title: 'Gagal Konfirmasi',
        text: 'Gagal mengirim bukti pembayaran via API. Silakan coba lagi.',
        confirmButtonColor: '#171717'
      });
    }
  };

  const handleCreateReview = async (review: { orderId: string; perfumeId: string; customerName: string; customerEmail: string; rating: number; comment: string }) => {
    try {
      await submitReview(review);
    } catch (err) {
      console.error("Gagal mengirim ulasan via API:", err);
      throw err;
    }
  };

  // Get items purchased in the past for quick reordering
  const getRepurchaseItems = () => {
    if (!user || !orders || !perfumes) return [];
    
    const customerEmail = user.email.toLowerCase();
    const userOrders = orders.filter(
      (order) => order.customerEmail.toLowerCase() === customerEmail && order.status !== 'Dibatalkan'
    );
    
    const items: { perfume: Perfume; selectedSize: string; lastOrdered: string }[] = [];
    const seenKeys = new Set<string>(); // "perfumeId-size" to avoid duplicate recommendations
    
    // Sort orders by date descending to get the most recent purchases first
    const sortedOrders = [...userOrders].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    
    for (const order of sortedOrders) {
      for (const item of order.items) {
        const perfume = perfumes.find(p => p.id === item.perfumeId);
        if (perfume) {
          const key = `${item.perfumeId}-${item.selectedSize}`;
          if (!seenKeys.has(key)) {
            seenKeys.add(key);
            items.push({
              perfume,
              selectedSize: item.selectedSize,
              lastOrdered: order.createdAt
            });
          }
        }
      }
    }
    
    return items;
  };

  // Client Filter logic
  const getFilteredPerfumes = () => {
    return perfumes.filter((perfume) => {
      const q = searchQuery.toLowerCase().trim();
      const aromaMatches = perfume.aromaNotes && Array.isArray(perfume.aromaNotes)
        ? perfume.aromaNotes.some(a => a.toLowerCase().includes(q))
        : false;

      const matchesSearch =
        !q ||
        perfume.name.toLowerCase().includes(q) ||
        perfume.brand.toLowerCase().includes(q) ||
        (perfume.category && perfume.category.toLowerCase().includes(q)) ||
        aromaMatches ||
        (perfume.notes?.top && perfume.notes.top.toLowerCase().includes(q)) ||
        (perfume.notes?.middle && perfume.notes.middle.toLowerCase().includes(q)) ||
        (perfume.notes?.base && perfume.notes.base.toLowerCase().includes(q));

      const matchesCategory =
        selectedCategory === 'Semua' || perfume.category === selectedCategory;

      const matchesAroma =
        selectedAroma === 'Semua' ||
        (perfume.aromaNotes && perfume.aromaNotes.includes(selectedAroma)) ||
        (perfume.notes?.top && perfume.notes.top.toLowerCase().includes(selectedAroma.toLowerCase())) ||
        (perfume.notes?.middle && perfume.notes.middle.toLowerCase().includes(selectedAroma.toLowerCase())) ||
        (perfume.notes?.base && perfume.notes.base.toLowerCase().includes(selectedAroma.toLowerCase()));

      const matchesGender =
        selectedGender === 'Semua' ||
        (selectedGender === 'Pria' && perfume.gender === 'Men') ||
        (selectedGender === 'Wanita' && perfume.gender === 'Women') ||
        (selectedGender === 'Unisex' && perfume.gender === 'Unisex');

      return matchesSearch && matchesCategory && matchesAroma && matchesGender;
    }).sort((a, b) => {
      if (sortBy === 'terlaris') return b.salesCount - a.salesCount;
      if (sortBy === 'rating') return b.rating - a.rating;
      if (sortBy === 'harga-rendah') return a.price - b.price;
      if (sortBy === 'harga-tinggi') return b.price - a.price;
      return 0;
    });
  };

  const shopPerfumes = getFilteredPerfumes();

  const handleScrollToShop = () => {
    shopSectionRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleReopenPayment = (order: Order) => {
    setActiveCheckoutOrder(order);
    setHistoryOpen(false);
  };

  const handleSelectPerfume = (p: Perfume) => {
    setDetailPerfume(p);
    navigateTo(`/produk/${p.id}`);
  };

  const allReviewsToShow = (reviews && reviews.length > 0) ? reviews.map(r => {
    const perfumeObj = perfumes.find(p => p.id === r.perfumeId);
    return {
      id: r.id,
      name: r.customerName,
      rating: r.rating,
      comment: r.comment || '',
      sub: perfumeObj ? `${perfumeObj.brand} - ${perfumeObj.name}` : (r.perfumeId === 'general' ? 'Koleksi Wangik' : 'Aroma Terpilih'),
      location: r.location || 'Verified Buyer'
    };
  }) : [];

  return (
    <div className="min-h-screen flex flex-col bg-luxury-cream w-full max-w-full overflow-x-hidden">
      
      {/* Header element */}
      <Header
        user={user}
        onOpenAuth={() => {
          setAuthOpen(true);
          navigateTo('/login');
        }}
        onLogout={logout}
        cart={cart}
        onOpenCart={() => {
          setCartOpen(true);
          navigateTo('/keranjang');
        }}
        onOpenHistory={() => {
          if (user) {
            setHistoryOpen(true);
            navigateTo('/riwayat-transaksi');
          } else {
            Swal.fire({
              icon: 'info',
              title: 'Masuk Terlebih Dahulu',
              text: 'Silakan masuk (login) terlebih dahulu untuk melihat riwayat belanja Anda.',
              confirmButtonColor: '#171717'
            });
            setAuthOpen(true);
            navigateTo('/login');
          }
        }}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        onToggleAdminView={() => {
          if (!isAdminView) {
            setIsAdminView(true);
            navigateTo(`/admin/${adminTab}`);
          } else {
            setIsAdminView(false);
            navigateTo('/');
          }
        }}
        isAdminView={isAdminView}
        perfumes={perfumes}
        onSelectPerfume={(perfume) => {
          setDetailPerfume(perfume);
          navigateTo(`/produk/${perfume.id}`);
        }}
        onSearchSubmit={handleScrollToShop}
        onNavigate={(path) => navigateTo(path)}
      />

      {/* Main Body view routing */}
      {isAdminView ? (
        // Admin View Dashboard - Full Width Edge-to-Edge Layout
        <main className="flex-1 bg-luxury-stone py-6 w-full">
          <div className="w-full px-6 lg:px-12 flex items-center justify-between mb-6">
            <span className="text-[10.5px] uppercase font-sans tracking-widest text-emerald-700 font-bold bg-emerald-50 border border-emerald-200/60 px-4 py-1.5 flex items-center gap-2 shadow-xs">
              <span className="w-2 h-2 bg-emerald-500 animate-pulse"></span>
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Sesi Administrator Aktif</span>
            </span>
            <button
              onClick={() => {
                setIsAdminView(false);
                navigateTo('/');
              }}
              className="text-xs font-semibold uppercase tracking-wider text-neutral-600 hover:text-luxury-gold flex items-center gap-2 transition-colors py-1.5 px-3 border border-neutral-300 hover:border-luxury-gold"
            >
              <span>Lihat Toko Depan</span>
              <span>&rarr;</span>
            </button>
          </div>
          <AdminDashboard
            currentTab={adminTab}
            onTabChange={(tab) => {
              setAdminTab(tab);
              navigateTo(`/admin/${tab}`);
            }}
          />
        </main>
      ) : (
        // User View Shop front page
        <main className="flex-1 overflow-hidden">
          {/* Editorial Banner Section */}
          <Hero onScrollToShop={handleScrollToShop} shopSettings={shopSettings} />

          {/* Promotional Banner Carousel (Promo Slider) */}
          <PromoCarousel slides={promoSlides.filter(slide => {
            if (!slide.expiryDate) return true;
            const expiry = new Date(slide.expiryDate);
            expiry.setHours(23, 59, 59, 999);
            return new Date() <= expiry;
          })} />

          {/* Best Selling Products Section (Sering Laris Dibeli) */}
          <BestSellers 
            perfumes={perfumes} 
            onViewDetail={handleSelectPerfume} 
            onAddToCart={(p, sz) => addToCart(p, sz)} 
          />

          {/* Section: Beli Lagi (Sesuaikan saja bahasa nya) */}
          {user && getRepurchaseItems().length > 0 && (() => {
            const repurchaseItems = getRepurchaseItems();
            const repTotalPages = Math.ceil(repurchaseItems.length / 2);

            return (
              <motion.section
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-100px" }}
                transition={{ duration: 0.8 }}
                className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-b border-neutral-100"
              >
                <div className="text-center max-w-2xl mx-auto mb-10 space-y-2">
                  <div className="inline-flex items-center gap-1.5 bg-luxury-gold/10 border border-luxury-gold/20 px-3 py-1">
                    <ShoppingBag className="w-3.5 h-3.5 text-luxury-gold-dark animate-pulse" />
                    <span className="text-[10px] font-mono tracking-widest text-luxury-gold-dark uppercase font-bold">
                      BELI LAGI (PURCHASE AGAIN)
                    </span>
                  </div>
                  <h2 className="font-serif text-3xl font-bold text-luxury-charcoal">
                    Wewangian Favorit Anda
                  </h2>
                  <p className="text-xs text-neutral-400 font-sans">
                    Pesan kembali dengan cepat parfum mewah yang pernah Anda beli sebelumnya dengan satu klik mudah.
                  </p>
                </div>

                {/* MOBILE VIEW: Swipeable pages of 2 items each with pagination */}
                <div className="block sm:hidden">
                  <div 
                    ref={repScrollRef}
                    onScroll={handleRepScroll}
                    className="flex overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar space-x-4"
                  >
                    {Array.from({ length: repTotalPages }).map((_, pageIdx) => {
                      const pageItems = repurchaseItems.slice(pageIdx * 2, pageIdx * 2 + 2);
                      return (
                        <div 
                          key={`rep-page-${pageIdx}`}
                          className="w-full flex-shrink-0 snap-start grid grid-cols-2 gap-3"
                        >
                          {pageItems.map(({ perfume, selectedSize }) => (
                            <div 
                              key={`rep-mob-${perfume.id}-${selectedSize}`}
                              className="group relative bg-white border border-neutral-150 p-3 shadow-xs hover:shadow-md transition-all duration-300 flex flex-col justify-between"
                            >
                              <div>
                                <div className="relative aspect-square w-full mb-2 bg-neutral-50 overflow-hidden border border-neutral-100">
                                  <img
                                    src={perfume.image}
                                    alt={perfume.name}
                                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                                    referrerPolicy="no-referrer"
                                  />
                                  <span className="absolute bottom-1.5 left-1.5 bg-luxury-charcoal text-white text-[7px] font-mono uppercase tracking-wider px-1.5 py-0.5">
                                    Pernah Beli: {selectedSize}
                                  </span>
                                </div>

                                <span className="block text-[8px] uppercase tracking-widest text-luxury-gold-dark font-sans font-bold">
                                  {perfume.brand}
                                </span>
                                <h4 className="font-serif text-xs font-bold text-luxury-charcoal truncate mt-0.5 group-hover:text-luxury-gold-dark transition-colors duration-300">
                                  {perfume.name}
                                </h4>

                                <div className="text-[8.5px] text-neutral-400 font-sans italic truncate mt-0.5">
                                  {perfume.aromaNotes && perfume.aromaNotes.length > 0
                                    ? perfume.aromaNotes.join(' • ')
                                    : [perfume.notes?.top, perfume.notes?.middle].filter(Boolean).join(' • ') || perfume.category}
                                </div>

                                <span className="block text-[11px] font-sans text-neutral-700 font-semibold mt-0.5">
                                  {formatRupiah(perfume.price)}
                                </span>
                              </div>

                              <button
                                onClick={() => {
                                  addToCart(perfume, selectedSize);
                                  setCartOpen(true);
                                }}
                                className="w-full mt-3 py-1.5 bg-luxury-charcoal hover:bg-[#1A1A1A] text-white border border-transparent text-[9px] font-sans font-semibold uppercase tracking-widest transition-all flex items-center justify-center space-x-1"
                              >
                                <ShoppingBag className="w-3 h-3" />
                                <span>Pesan Lagi</span>
                              </button>
                            </div>
                          ))}
                        </div>
                      );
                    })}
                  </div>

                  {/* Mobile Pagination Controls */}
                  {repTotalPages > 1 && (
                    <div className="flex items-center justify-between mt-6 px-2 font-sans">
                      <div className="text-[10px] font-mono font-bold text-neutral-500 uppercase tracking-wider">
                        Halaman <span className="text-luxury-gold-dark font-extrabold">{repActivePage + 1}</span> dari {repTotalPages} ({repurchaseItems.length} produk)
                      </div>

                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => scrollToRepPage(Math.max(0, repActivePage - 1))}
                          disabled={repActivePage === 0}
                          className="p-1.5 border border-neutral-200 bg-white text-luxury-charcoal disabled:opacity-30 disabled:cursor-not-allowed hover:bg-neutral-50 transition-all shadow-xs"
                          aria-label="Halaman Sebelumnya"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                        </button>

                        <div className="flex items-center space-x-1">
                          {Array.from({ length: repTotalPages }).map((_, idx) => (
                            <button
                              key={`rep-dot-${idx}`}
                              onClick={() => scrollToRepPage(idx)}
                              className={`h-1 transition-all duration-300 ${
                                idx === repActivePage 
                                  ? 'w-5 bg-luxury-gold' 
                                  : 'w-2 bg-neutral-200 hover:bg-neutral-300'
                              }`}
                              aria-label={`Ke Halaman ${idx + 1}`}
                            />
                          ))}
                        </div>

                        <button
                          onClick={() => scrollToRepPage(Math.min(repTotalPages - 1, repActivePage + 1))}
                          disabled={repActivePage === repTotalPages - 1}
                          className="p-1.5 border border-neutral-200 bg-white text-luxury-charcoal disabled:opacity-30 disabled:cursor-not-allowed hover:bg-neutral-50 transition-all shadow-xs"
                          aria-label="Halaman Selanjutnya"
                        >
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* DESKTOP VIEW: Grid */}
                <div className="hidden sm:grid sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                  {repurchaseItems.map(({ perfume, selectedSize }) => (
                    <div 
                      key={`rep-dt-${perfume.id}-${selectedSize}`}
                      className="group relative bg-white border border-neutral-150 p-4 shadow-xs hover:shadow-md transition-all duration-300 flex flex-col justify-between"
                    >
                      <div>
                        <div className="relative aspect-square w-full mb-3 bg-neutral-50 overflow-hidden border border-neutral-100">
                          <img
                            src={perfume.image}
                            alt={perfume.name}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                            referrerPolicy="no-referrer"
                          />
                          <span className="absolute bottom-2 left-2 bg-luxury-charcoal text-white text-[8px] font-mono uppercase tracking-wider px-2 py-0.5">
                            Pernah Beli: {selectedSize}
                          </span>
                        </div>

                        <span className="block text-[9px] uppercase tracking-widest text-luxury-gold-dark font-sans font-bold">
                          {perfume.brand}
                        </span>
                        <h4 className="font-serif text-sm font-bold text-luxury-charcoal truncate mt-0.5 group-hover:text-luxury-gold-dark transition-colors duration-300">
                          {perfume.name}
                        </h4>

                        <div className="text-[9.5px] text-neutral-400 font-sans italic truncate mt-0.5">
                          {perfume.aromaNotes && perfume.aromaNotes.length > 0
                            ? perfume.aromaNotes.join(' • ')
                            : [perfume.notes?.top, perfume.notes?.middle].filter(Boolean).join(' • ') || perfume.category}
                        </div>

                        <span className="block text-xs font-sans text-neutral-700 font-semibold mt-1">
                          {formatRupiah(perfume.price)}
                        </span>
                      </div>

                      <button
                        onClick={() => {
                          addToCart(perfume, selectedSize);
                          setCartOpen(true);
                        }}
                        className="w-full mt-4 py-2 bg-luxury-charcoal hover:bg-[#1A1A1A] text-white border border-transparent text-[10px] font-sans font-semibold uppercase tracking-widest transition-all flex items-center justify-center space-x-1"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>Pesan Lagi</span>
                      </button>
                    </div>
                  ))}
                </div>
              </motion.section>
            );
          })()}

          {/* Core Perfume Shop catalog */}
          <motion.section 
            id="shop-catalog" 
            ref={shopSectionRef} 
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.8 }}
            className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16"
          >
            
            {/* Scent Categories Header */}
            <div className="text-center max-w-2xl mx-auto mb-12">
              <span className="font-serif text-3xl font-bold text-luxury-charcoal block">Koleksi Parfum Pilihan</span>
              <span className="text-xs uppercase tracking-widest text-luxury-gold-dark font-sans block mt-1">
                Koleksi aroma mewah terpilih untuk menyempurnakan kharisma Anda
              </span>
            </div>

            {/* Filter and sorting system menu */}
            <div className="border border-neutral-100 bg-white p-4 sm:p-6 mb-10 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
              
              {/* Left filters: Category, Aroma & Gender */}
              <div className="space-y-3 flex-1 min-w-0">
                {/* Scent category filters */}
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
                  <span className="text-[10px] uppercase tracking-wider text-neutral-400 font-bold font-sans mr-1 flex items-center gap-1 flex-shrink-0">
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    Kategori
                  </span>
                  <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5 min-w-0">
                    {['Semua', ...categories.map(c => c.name)].map((cat) => (
                      <button
                        key={cat}
                        id={`filter-cat-${cat}`}
                        onClick={() => {
                          setSelectedCategory(cat);
                          setCatalogActivePage(0);
                        }}
                        className={`px-3 py-1 text-[11px] font-semibold tracking-wider uppercase border transition-all duration-300 flex-shrink-0 whitespace-nowrap ${
                          selectedCategory === cat
                            ? 'bg-luxury-charcoal border-luxury-charcoal text-white'
                            : 'bg-transparent border-neutral-200 text-neutral-600 hover:border-neutral-400'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Master Aroma notes filter */}
                {aromas.length > 0 && (
                  <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-2 border-t border-neutral-100">
                    <span className="text-[10px] uppercase tracking-wider text-neutral-400 font-bold font-sans mr-1 flex items-center gap-1 flex-shrink-0">
                      <Wind className="w-3.5 h-3.5" />
                      Aroma
                    </span>
                    <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5 min-w-0">
                      {['Semua', ...aromas.map(a => a.name)].map((aroma) => (
                        <button
                          key={aroma}
                          id={`filter-aroma-${aroma}`}
                          onClick={() => {
                            setSelectedAroma(aroma);
                            setCatalogActivePage(0);
                          }}
                          className={`px-3 py-1 text-[11px] font-semibold tracking-wider uppercase border transition-all duration-300 flex-shrink-0 whitespace-nowrap ${
                            selectedAroma === aroma
                              ? 'bg-luxury-gold/15 border-luxury-gold text-luxury-gold-dark font-bold'
                              : 'bg-transparent border-neutral-200 text-neutral-500 hover:border-neutral-300'
                          }`}
                        >
                          {aroma}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Gender target filter */}
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-2 border-t border-neutral-50">
                  <span className="text-[10px] uppercase tracking-wider text-neutral-400 font-bold font-sans mr-1 flex items-center gap-1 flex-shrink-0">Target</span>
                  <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5 min-w-0">
                    {['Semua', 'Pria', 'Wanita', 'Unisex'].map((g) => (
                      <button
                        key={g}
                        id={`filter-gender-${g}`}
                        onClick={() => {
                          setSelectedGender(g);
                          setCatalogActivePage(0);
                        }}
                        className={`px-3 py-1 text-[11px] font-semibold tracking-wider uppercase border transition-all duration-300 flex-shrink-0 whitespace-nowrap ${
                          selectedGender === g
                            ? 'bg-luxury-gold/15 border-luxury-gold text-luxury-gold-dark font-bold'
                            : 'bg-transparent border-neutral-200 text-neutral-500 hover:border-neutral-300'
                        }`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right sorting element */}
              <div className="flex items-center space-x-3 self-start md:self-center border-t md:border-t-0 md:border-l border-neutral-100 pt-3 md:pt-0 md:pl-6">
                <span className="text-[10px] uppercase tracking-wider text-neutral-400 font-bold font-sans flex items-center gap-1">
                  <ArrowUpDown className="w-3.5 h-3.5" />
                  Urutan
                </span>
                <select
                  value={sortBy}
                  onChange={(e) => {
                    setSortBy(e.target.value);
                    setCatalogActivePage(0);
                  }}
                  className="bg-luxury-stone border border-neutral-200 py-1.5 px-3 text-xs focus:outline-hidden font-semibold text-neutral-700"
                >
                  <option value="terlaris">Produk Terlaris</option>
                  <option value="rating">Rating Tertinggi</option>
                  <option value="harga-rendah">Harga: Rendah ke Tinggi</option>
                  <option value="harga-tinggi">Harga: Tinggi ke Rendah</option>
                </select>
              </div>

            </div>

            {/* Active search filter indicator */}
            {searchQuery && (
              <div className="mb-6 bg-white border border-luxury-gold/30 p-3.5 flex flex-wrap items-center justify-between gap-3 font-sans text-xs shadow-2xs">
                <div className="flex items-center space-x-2 flex-wrap gap-1">
                  <span className="text-neutral-500">Hasil pencarian untuk:</span>
                  <span className="font-bold text-luxury-charcoal bg-amber-50 text-amber-900 px-2 py-0.5 border border-amber-200">
                    "{searchQuery}"
                  </span>
                  <span className="text-neutral-500 font-medium">({shopPerfumes.length} parfum ditemukan)</span>
                </div>
                <button
                  onClick={() => setSearchQuery('')}
                  className="text-luxury-gold-dark hover:text-luxury-charcoal font-bold underline text-xs flex items-center gap-1 transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Reset Pencarian</span>
                </button>
              </div>
            )}

            {/* Perfume list grid results */}
            {shopPerfumes.length === 0 ? (
              <div className="text-center py-20 border border-neutral-100 bg-white">
                <span className="font-serif text-lg text-neutral-500 block">Wewangian Tidak Ditemukan</span>
                <span className="text-xs text-neutral-400 font-sans mt-1 block">
                  Coba sesuaikan kata kunci pencarian atau filter kategori parfum Anda.
                </span>
              </div>
            ) : (() => {
              const catalogTotalPages = Math.ceil(shopPerfumes.length / 4);
              return (
                <>
                  {/* MOBILE VIEW: Swipeable 4 items per page (2x2 grid) with pagination */}
                  <div className="block sm:hidden">
                    <div 
                      ref={catalogScrollRef}
                      onScroll={handleCatalogScroll}
                      className="flex overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar space-x-4"
                    >
                      {Array.from({ length: catalogTotalPages }).map((_, pageIdx) => {
                        const pageItems = shopPerfumes.slice(pageIdx * 4, pageIdx * 4 + 4);
                        return (
                          <div 
                            key={`catalog-page-${pageIdx}`}
                            className="w-full flex-shrink-0 snap-start grid grid-cols-2 gap-3"
                          >
                            {pageItems.map((perfume) => (
                              <PerfumeCard
                                key={`catalog-mob-${perfume.id}`}
                                perfume={perfume}
                                onViewDetail={handleSelectPerfume}
                                onAddToCart={(p, sz) => addToCart(p, sz)}
                              />
                            ))}
                          </div>
                        );
                      })}
                    </div>

                    {/* Mobile Pagination Controls */}
                    {catalogTotalPages > 1 && (
                      <div className="flex items-center justify-between mt-6 px-2 font-sans">
                        <div className="text-[10px] font-mono font-bold text-neutral-500 uppercase tracking-wider">
                          Halaman <span className="text-luxury-gold-dark font-extrabold">{catalogActivePage + 1}</span> dari {catalogTotalPages} ({shopPerfumes.length} produk)
                        </div>

                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => scrollToCatalogPage(Math.max(0, catalogActivePage - 1))}
                            disabled={catalogActivePage === 0}
                            className="p-1.5 border border-neutral-200 bg-white text-luxury-charcoal disabled:opacity-30 disabled:cursor-not-allowed hover:bg-neutral-50 transition-all shadow-xs"
                            aria-label="Halaman Sebelumnya"
                          >
                            <ChevronLeft className="w-3.5 h-3.5" />
                          </button>

                          <div className="flex items-center space-x-1">
                            {Array.from({ length: catalogTotalPages }).map((_, idx) => (
                              <button
                                key={`catalog-dot-${idx}`}
                                onClick={() => scrollToCatalogPage(idx)}
                                className={`h-1 transition-all duration-300 ${
                                  idx === catalogActivePage 
                                    ? 'w-5 bg-luxury-gold' 
                                    : 'w-2 bg-neutral-200 hover:bg-neutral-300'
                                }`}
                                aria-label={`Ke Halaman ${idx + 1}`}
                              />
                            ))}
                          </div>

                          <button
                            onClick={() => scrollToCatalogPage(Math.min(catalogTotalPages - 1, catalogActivePage + 1))}
                            disabled={catalogActivePage === catalogTotalPages - 1}
                            className="p-1.5 border border-neutral-200 bg-white text-luxury-charcoal disabled:opacity-30 disabled:cursor-not-allowed hover:bg-neutral-50 transition-all shadow-xs"
                            aria-label="Halaman Selanjutnya"
                          >
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* DESKTOP VIEW: Standard Responsive Grid */}
                  <div className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-8">
                    {shopPerfumes.map((perfume) => (
                      <PerfumeCard
                        key={`catalog-dt-${perfume.id}`}
                        perfume={perfume}
                        onViewDetail={handleSelectPerfume}
                        onAddToCart={(p, sz) => addToCart(p, sz)}
                      />
                    ))}
                  </div>
                </>
              );
            })()}
          </motion.section>

          {/* Elegant customer review section */}
          {allReviewsToShow.length > 0 && (
            <motion.section 
              id="apa-kata-konsumen"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.8 }}
              className="bg-luxury-stone border-y border-luxury-gold/10 py-16"
            >
              <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative">
                <span className="block text-[10px] uppercase tracking-widest text-luxury-gold font-bold mb-2">APA KATA KONSUMEN</span>
                <h2 className="font-serif text-3xl font-bold text-luxury-charcoal mb-8">Kisah Keharuman Wangik</h2>
                
                {/* Slider Container */}
                <div className="relative bg-white border border-luxury-gold/15 p-8 md:p-12 min-h-[220px] flex flex-col justify-between shadow-xs">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={currentReviewIndex}
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      transition={{ duration: 0.3 }}
                      className="space-y-6"
                    >
                      {/* Stars */}
                      <div className="flex justify-center text-amber-400 gap-1">
                        {Array.from({ length: allReviewsToShow[currentReviewIndex]?.rating || 5 }).map((_, i) => (
                          <Star key={i} className="w-4 h-4 fill-amber-400 stroke-amber-400" />
                        ))}
                        {Array.from({ length: 5 - (allReviewsToShow[currentReviewIndex]?.rating || 5) }).map((_, i) => (
                          <Star key={i} className="w-4 h-4 text-neutral-200 stroke-neutral-200" />
                        ))}
                      </div>

                      {/* Comment */}
                      <p className="text-xs sm:text-sm md:text-base text-neutral-600 italic leading-relaxed font-serif px-4 md:px-8">
                        {allReviewsToShow[currentReviewIndex]?.comment ? (
                          allReviewsToShow[currentReviewIndex].comment.startsWith('"') 
                            ? allReviewsToShow[currentReviewIndex].comment 
                            : `"${allReviewsToShow[currentReviewIndex].comment}"`
                        ) : '""'}
                      </p>

                      {/* Reviewer Details */}
                      <div>
                        <span className="block text-xs font-bold text-luxury-charcoal tracking-wider uppercase">
                          {allReviewsToShow[currentReviewIndex]?.name}
                        </span>
                        <span className="block text-[10px] text-luxury-gold font-medium mt-0.5">
                          Beli: {allReviewsToShow[currentReviewIndex]?.sub}
                        </span>
                        <span className="block text-[9px] text-neutral-400 font-sans mt-0.5 uppercase tracking-widest">
                          {allReviewsToShow[currentReviewIndex]?.location}
                        </span>
                      </div>
                    </motion.div>
                  </AnimatePresence>

                  {/* Left/Right Navigation Arrows */}
                  <button
                    type="button"
                    onClick={prevReview}
                    className="absolute left-2 md:left-4 top-1/2 -translate-y-1/2 p-2 border border-neutral-200 hover:border-luxury-gold text-neutral-400 hover:text-luxury-charcoal transition-all bg-white hover:shadow-xs cursor-pointer focus:outline-hidden"
                    aria-label="Previous testimonial"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={nextReview}
                    className="absolute right-2 md:right-4 top-1/2 -translate-y-1/2 p-2 border border-neutral-200 hover:border-luxury-gold text-neutral-400 hover:text-luxury-charcoal transition-all bg-white hover:shadow-xs cursor-pointer focus:outline-hidden"
                    aria-label="Next testimonial"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                {/* Slide Indicators */}
                <div className="flex justify-center gap-1.5 mt-6">
                  {allReviewsToShow.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setCurrentReviewIndex(idx)}
                      className={`w-1.5 h-1.5 transition-all ${
                        idx === currentReviewIndex
                          ? 'w-6 bg-luxury-gold'
                          : 'bg-neutral-300 hover:bg-neutral-400'
                      }`}
                      aria-label={`Go to slide ${idx + 1}`}
                    />
                  ))}
                </div>
              </div>
            </motion.section>
          )}

          {/* FAQ Accordion Section */}
          {faqs && faqs.length > 0 && (
            <motion.section 
              id="faq-section"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-100px" }}
              transition={{ duration: 0.8 }}
              className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 border-t border-neutral-100"
            >
              <div className="text-center mb-10">
                <span className="block text-[10px] uppercase tracking-widest text-luxury-gold font-bold mb-2">PERTANYAAN UMUM</span>
                <h2 className="font-serif text-3xl font-bold text-luxury-charcoal">Pertanyaan yang Sering Diajukan</h2>
                <p className="text-xs text-neutral-400 font-sans mt-2">Punya pertanyaan seputar keaslian produk, klaim garansi, pengiriman, atau metode pembayaran?</p>
              </div>

              <div className="space-y-4">
                {faqs.map((faq) => (
                  <FAQItem key={faq.id} faq={faq} />
                ))}
              </div>
            </motion.section>
          )}

          {/* Luxury Curated About Section */}
          <motion.section 
            id="cerita-butik"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-100px" }}
            transition={{ duration: 0.8 }}
            className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 text-center space-y-6"
          >
            <span className="font-serif text-3xl font-bold tracking-wider text-luxury-charcoal">WANGIK</span>
            <div className="text-xs sm:text-sm text-neutral-500 max-w-2xl mx-auto leading-relaxed space-y-3">
              <p className="font-semibold text-luxury-charcoal text-sm sm:text-base">
                Selamat Datang di Wangik Indonesia
              </p>
              <p>
                Kami hadir sebagai reseller parfum yang menyediakan pilihan parfum berkualitas dengan aroma yang berkarakter dan cocok untuk berbagai suasana. Melayani pembelian seluruh Indonesia.
              </p>
              <p>
                Dari aroma fresh, sweet, elegant, hingga maskulin - kami siap membantu kamu menemukan wangi yang paling cocok.
              </p>
            </div>
            <div className="flex justify-center space-x-6 text-xs font-bold uppercase tracking-widest text-neutral-400">
              <span className="flex items-center gap-1.5"><MapPin className="w-4 h-4 text-luxury-gold" /> Cirebon</span>
              <span>•</span>
              <span className="flex items-center gap-1.5"><Heart className="w-4 h-4 text-red-400" /> Your Scent, Your Identity.</span>
            </div>
          </motion.section>
        </main>
      )}

      {/* Footer Element */}
      {isAdminView ? (
        <footer className="bg-luxury-charcoal text-neutral-400 py-8 border-t border-neutral-800 font-sans">
          <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between text-[11px] text-neutral-500">
            <span>&copy; {new Date().getFullYear()} Wangik. All Rights Reserved.</span>
            <span className="flex items-center gap-1.5 mt-2 sm:mt-0">
              <Info className="w-3.5 h-3.5 text-luxury-gold" />
              Sertifikasi Keaslian Terjamin & Seluruh Produk Orisinal 100%
            </span>
          </div>
        </footer>
      ) : (
        <footer className="bg-luxury-charcoal text-neutral-400 py-16 border-t border-neutral-800 font-sans">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {/* Column 1: Brand & Desc */}
            <div className="space-y-4">
              <div className="flex flex-col gap-2">
                {shopSettings.logoUrl ? (
                  <div className="flex items-center gap-2.5">
                    <img src={shopSettings.logoUrl} alt={shopSettings.shopName} className="h-10 w-auto object-contain bg-white p-1" referrerPolicy="no-referrer" />
                    <span className="font-serif text-xl font-bold tracking-widest text-white uppercase">{shopSettings.shopName}</span>
                  </div>
                ) : (
                  <span className="font-serif text-2xl font-bold tracking-widest text-white block">WANGIK</span>
                )}
                {!shopSettings.logoUrl && (
                  <span className="text-[10px] text-neutral-400 font-sans tracking-wide uppercase">{shopSettings.shopName}</span>
                )}
              </div>
              <p className="text-xs text-neutral-400 leading-relaxed whitespace-pre-line">
                {shopSettings.shopDescription || "Reseller parfum dengan pilihan aroma berkualitas untuk menemani setiap aktivitas kamu.\n\nTemukan wangi favoritmu bersama kami."}
              </p>
              <div className="space-y-2 text-xs text-neutral-500 pt-1">
                <div className="flex items-start gap-2">
                  <MapPin className="w-3.5 h-3.5 text-luxury-gold mt-0.5 flex-shrink-0" />
                  <span>{shopSettings.address || "Cirebon, Indonesia"}</span>
                </div>
                {shopSettings.phone && (
                  <div className="flex items-center gap-2">
                    <svg className="w-3.5 h-3.5 text-luxury-gold flex-shrink-0" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.724-1.457L0 24zm6.59-4.846c1.6.95 3.188 1.449 4.825 1.451 5.436 0 9.86-4.37 9.864-9.799.002-2.63-1.023-5.101-2.885-6.965C16.528 2.01 14.069.99 11.45.989c-5.442 0-9.866 4.372-9.87 9.802 0 1.761.488 3.479 1.412 5.013l-.995 3.633 3.74-.967zm12.39-4.904c-.31-.156-1.83-.901-2.11-.1-.28.1-.48.79-.59.901-.11.11-.22.12-.53-.04-.31-.156-1.3-.479-2.477-1.529-.918-.819-1.538-1.831-1.718-2.143-.18-.31-.02-.48.136-.635.14-.14.31-.36.467-.54.156-.18.21-.31.31-.52.11-.21.05-.4-.03-.56-.08-.16-.79-1.9-1.08-2.6-.288-.695-.58-.6-.79-.61H8.81c-.207 0-.544.078-.83.39-.285.31-1.09 1.066-1.09 2.6 0 1.533 1.114 3.016 1.27 3.223.155.207 2.193 3.349 5.313 4.697.74.32 1.318.51 1.77.653.743.236 1.419.203 1.953.124.596-.089 1.83-.747 2.09-1.43.26-.683.26-1.27.18-1.393-.08-.124-.28-.207-.59-.364z" />
                    </svg>
                    <span>{shopSettings.phone}</span>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-luxury-gold flex-shrink-0" />
                  <span>{shopSettings.operationalHours || "Setiap Hari, 09:00 - 21:00 WIB"}</span>
                </div>
              </div>
            </div>

            {/* Column 2: Navigation */}
            <div>
              <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-4 font-sans">Navigasi Utama</h4>
              <ul className="space-y-3 text-xs">
                <li><button onClick={handleScrollToShop} className="hover:text-luxury-gold transition-colors text-neutral-400">Katalog Parfum</button></li>
                <li><button onClick={() => { if(user) setHistoryOpen(true); else setAuthOpen(true); }} className="hover:text-luxury-gold transition-colors text-neutral-400">Lacak Riwayat Belanja</button></li>
                <li><button onClick={() => setAuthOpen(true)} className="hover:text-luxury-gold transition-colors text-neutral-400">Sesi Akun & Login</button></li>
              </ul>
            </div>

            {/* Column 3: Store & Socials */}
            <div>
              <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-4 font-sans">Official Store & Sosial</h4>
              <div className="space-y-4">
                <p className="text-xs text-neutral-400 leading-relaxed">Temukan toko resmi kami di marketplace terkemuka atau hubungi layanan kami.</p>
                
                {/* Marketplace buttons */}
                <div className="flex flex-col gap-2 pt-1">
                  <a href="https://shopee.co.id" target="_blank" rel="noreferrer" className="flex items-center gap-2.5 px-3 py-2 bg-neutral-800/50 hover:bg-orange-500/10 hover:text-orange-400 border border-neutral-700/40 hover:border-orange-500/30 transition-all text-xs text-neutral-300">
                    <svg className="w-4 h-4 text-orange-500 fill-current" viewBox="0 0 24 24">
                      <path d="M12 2c-1.5 0-2.8 1.1-3 2.6L7.1 7H3v13c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V7h-4.1l-1.9-4.4c-.2-1.5-1.5-2.6-3-2.6zm0 1.8c.7 0 1.3.5 1.4 1.2L14.7 7H9.3l1.3-2c.1-.7.7-1.2 1.4-1.2zM5.5 8.5h13v11h-13v-11zm6.5 1.5c-1.4 0-2.5 1.1-2.5 2.5s1.1 2.5 2.5 2.5c1.4 0 2.5-1.1 2.5-2.5S13.4 10 12 10zm0 1.2c.7 0 1.3.6 1.3 1.3s-.6 1.3-1.3 1.3-1.3-.6-1.3-1.3.6-1.3 1.3-1.3z" />
                    </svg>
                    <span className="font-semibold text-[11px]">Shopee Official</span>
                  </a>
                  <a href="https://tokopedia.com" target="_blank" rel="noreferrer" className="flex items-center gap-2.5 px-3 py-2 bg-neutral-800/50 hover:bg-emerald-500/10 hover:text-emerald-400 border border-neutral-700/40 hover:border-emerald-500/30 transition-all text-xs text-neutral-300">
                    <svg className="w-4 h-4 text-emerald-500 fill-current" viewBox="0 0 24 24">
                      <path d="M19 6h-2c0-2.76-2.24-5-5-5S7 3.24 7 6H5c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zm-7-3.5c1.66 0 3 1.34 3 3H9c0-1.66 1.34-3 3-3zm7 15.5H5V8h14v11zm-7-9c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4-1.79-4-4-4zm0 6c-1.1 0-2-.9-2-2s.9-2 2-2 2 .9 2 2-.9 2-2 2z" />
                    </svg>
                    <span className="font-semibold text-[11px]">Tokopedia Store</span>
                  </a>
                </div>

                {/* Social media icons */}
                <div className="flex gap-2.5 pt-1.5">
                  <a href="https://instagram.com" target="_blank" rel="noreferrer" className="p-2.5 rounded-sm bg-neutral-800 hover:bg-pink-600/20 hover:text-pink-400 border border-neutral-700/40 transition-all text-neutral-300" title="Instagram">
                    <Instagram className="w-4 h-4" />
                  </a>
                  <a href="https://facebook.com" target="_blank" rel="noreferrer" className="p-2.5 rounded-sm bg-neutral-800 hover:bg-blue-600/20 hover:text-blue-400 border border-neutral-700/40 transition-all text-neutral-300" title="Facebook">
                    <Facebook className="w-4 h-4" />
                  </a>
                  <a 
                    href={(() => {
                      const raw = (shopSettings.phone || "+62 858-6426-5223").replace(/[^0-9]/g, '');
                      const num = raw.startsWith('0') ? '62' + raw.slice(1) : raw;
                      return `https://wa.me/${num}?text=Halo%20Admin%20Wangik,%20saya%20ingin%20bertanya%20seputar%20produk%20dan%20layanan.`;
                    })()} 
                    target="_blank" 
                    rel="noreferrer" 
                    className="p-2.5 rounded-sm bg-neutral-800 hover:bg-emerald-600/20 hover:text-emerald-400 border border-neutral-700/40 transition-all text-neutral-300 flex items-center justify-center" 
                    title="WhatsApp Admin Wangik"
                  >
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946C.06 5.348 5.397.01 12.008.01c3.202.001 6.212 1.246 8.477 3.514 2.266 2.268 3.507 5.28 3.505 8.484-.004 6.657-5.34 11.997-11.953 11.997-2.005-.001-3.973-.502-5.724-1.457L0 24zm6.59-4.846c1.6.95 3.188 1.449 4.825 1.451 5.436 0 9.86-4.37 9.864-9.799.002-2.63-1.023-5.101-2.885-6.965C16.528 2.01 14.069.99 11.45.989c-5.442 0-9.866 4.372-9.87 9.802 0 1.761.488 3.479 1.412 5.013l-.995 3.633 3.74-.967zm12.39-4.904c-.31-.156-1.83-.901-2.11-.1-.28.1-.48.79-.59.901-.11.11-.22.12-.53-.04-.31-.156-1.3-.479-2.477-1.529-.918-.819-1.538-1.831-1.718-2.143-.18-.31-.02-.48.136-.635.14-.14.31-.36.467-.54.156-.18.21-.31.31-.52.11-.21.05-.4-.03-.56-.08-.16-.79-1.9-1.08-2.6-.288-.695-.58-.6-.79-.61H8.81c-.207 0-.544.078-.83.39-.285.31-1.09 1.066-1.09 2.6 0 1.533 1.114 3.016 1.27 3.223.155.207 2.193 3.349 5.313 4.697.74.32 1.318.51 1.77.653.743.236 1.419.203 1.953.124.596-.089 1.83-.747 2.09-1.43.26-.683.26-1.27.18-1.393-.08-.124-.28-.207-.59-.364z" />
                    </svg>
                  </a>
                </div>
              </div>
            </div>

            {/* Column 4: Supported Payments */}
            <div className="space-y-5">
              <div>
                <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-3 font-sans">Transfer Bank</h4>
                <div className="grid grid-cols-2 gap-2 text-neutral-300 font-sans text-[10px] font-bold">
                  {paymentMethods.filter(pm => pm.isActive && pm.type === 'bank').length > 0 ? (
                    paymentMethods.filter(pm => pm.isActive && pm.type === 'bank').map((pm) => (
                      <div key={pm.id} className="bg-neutral-800/60 border border-neutral-700/45 px-2.5 py-1.5 rounded-none flex items-center justify-between gap-1.5 hover:border-neutral-500 transition-colors">
                        <span className="truncate text-[10px] uppercase font-sans tracking-wide text-neutral-200">{pm.name}</span>
                        {pm.logoUrl ? (
                          <img src={pm.logoUrl} alt={pm.name} className="h-4 w-auto object-contain bg-white/95 p-0.5 rounded-2xs" referrerPolicy="no-referrer" />
                        ) : (
                          <span className="text-[7.5px] text-blue-400 font-semibold font-mono tracking-widest uppercase">Atm</span>
                        )}
                      </div>
                    ))
                  ) : (
                    <span className="text-[10px] text-neutral-500 italic col-span-2">Transfer Bank dinonaktifkan</span>
                  )}
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-3 font-sans">E-Wallet & QRIS</h4>
                <div className="grid grid-cols-2 gap-2 text-neutral-300 font-sans text-[10px] font-bold">
                  {paymentMethods.filter(pm => pm.isActive && pm.type === 'ewallet').length > 0 ? (
                    paymentMethods.filter(pm => pm.isActive && pm.type === 'ewallet').map((pm) => (
                      <div key={pm.id} className="bg-neutral-800/60 border border-neutral-700/45 px-2.5 py-1.5 rounded-none flex items-center justify-between gap-1.5 hover:border-neutral-500 transition-colors">
                        <span className="truncate text-[10px] uppercase font-sans tracking-wide text-neutral-200">{pm.name}</span>
                        {pm.logoUrl ? (
                          <img src={pm.logoUrl} alt={pm.name} className="h-4 w-auto object-contain bg-white/95 p-0.5 rounded-2xs" referrerPolicy="no-referrer" />
                        ) : (
                          <span className="w-1.5 h-1.5 bg-emerald-400"></span>
                        )}
                      </div>
                    ))
                  ) : (
                    <span className="text-[10px] text-neutral-500 italic col-span-2">E-Wallet dinonaktifkan</span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-neutral-800 mt-12 pt-6 flex flex-col sm:flex-row items-center justify-between text-[11px] text-neutral-500">
            <span>&copy; {new Date().getFullYear()} Wangik. All Rights Reserved.</span>
            <span className="flex items-center gap-1.5 mt-2 sm:mt-0">
              <Info className="w-3.5 h-3.5 text-luxury-gold" />
              Sertifikasi Keaslian Terjamin & Seluruh Produk Orisinal 100%
            </span>
          </div>
        </div>
      </footer>
      )}

      {/* ==================== GLOBAL MODALS ==================== */}
      
      {/* 1. Auth Login / Register Modal */}
      <AuthModal
        isOpen={authOpen}
        onClose={() => {
          setAuthOpen(false);
          if (window.location.pathname.startsWith('/login') || window.location.pathname.startsWith('/daftar')) {
            navigateTo('/', { replace: true });
          }
        }}
        onLoginSuccess={handleLogin}
      />

      {/* 2. Cart Drawer Sidebar */}
      <CartDrawer
        isOpen={cartOpen}
        onClose={() => {
          setCartOpen(false);
          if (window.location.pathname.startsWith('/keranjang')) {
            navigateTo('/', { replace: true });
          }
        }}
        cart={cart}
        onUpdateQuantity={handleUpdateCartQuantity}
        onRemoveItem={removeFromCart}
        onCheckout={handleCheckout}
        paymentMethods={paymentMethods}
        shopSettings={shopSettings}
        userName={user?.name}
        userEmail={user?.email}
      />

      {/* 3. Perfume Detail Modal */}
      <PerfumeDetailModal
        perfume={detailPerfume}
        isOpen={!!detailPerfume}
        onClose={() => {
          setDetailPerfume(null);
          if (window.location.pathname.startsWith('/produk/')) {
            navigateTo('/', { replace: true });
          }
        }}
        onAddToCart={addToCart}
      />

      {/* 4. Checkout Payment Modal (Virtual Account & QR) */}
      <CheckoutModal
        isOpen={!!activeCheckoutOrder}
        order={activeCheckoutOrder}
        onClose={() => {
          setActiveCheckoutOrder(null);
          if (window.location.pathname.startsWith('/checkout')) {
            navigateTo('/', { replace: true });
          }
        }}
        onPaymentSuccess={handlePaymentSuccess}
        shopSettings={shopSettings}
      />

      {/* 4.5. Elegant Payment Success Celebration Modal */}
      <AnimatePresence>
        {justPaidOrder && (
          <div id="payment-success-overlay" className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                setJustPaidOrder(null);
                navigateTo('/', { replace: true });
              }}
              className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            />

            {/* Modal Body */}
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 30 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 30 }}
              transition={{ type: 'spring', damping: 25, stiffness: 180 }}
              className="relative z-10 w-full max-w-lg bg-luxury-cream border-2 border-luxury-gold/30 shadow-2xl rounded-none p-6 sm:p-8 text-center"
            >
              {/* Green Accent Badge */}
              <div className="flex justify-center mb-6">
                <motion.div
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{ scale: [1, 1.1, 1], opacity: 1 }}
                  transition={{ delay: 0.2, duration: 0.5 }}
                  className="w-16 h-16 bg-emerald-50 border-2 border-emerald-500/30 flex items-center justify-center text-emerald-500 shadow-md shadow-emerald-500/10"
                >
                  <Check className="w-9 h-9 stroke-[2.5]" />
                </motion.div>
              </div>

              {/* Success Texts */}
              <span className="text-[10px] tracking-widest text-luxury-gold-dark font-sans font-black uppercase block mb-1">
                {justPaidOrder.paymentMethod.includes('COD') ? 'PESANAN COD TERKONFIRMASI' : 'TRANSAKSI BERHASIL TERVERIFIKASI'}
              </span>
              <h3 className="font-serif text-2xl sm:text-3xl font-bold text-luxury-charcoal leading-tight">
                {justPaidOrder.paymentMethod.includes('COD') ? 'Pesanan COD Anda Telah Terkonfirmasi!' : 'Terima Kasih Atas Pembayaran Anda!'}
              </h3>
              
              <div className="mt-4 bg-white border border-neutral-100 p-4 rounded-none text-left space-y-3.5 shadow-xs">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-neutral-400 font-sans">KODE PESANAN</span>
                  <span className="font-mono font-bold text-luxury-charcoal">{justPaidOrder.id}</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-neutral-400 font-sans">NAMA PENERIMA</span>
                  <span className="font-sans font-bold text-luxury-charcoal uppercase">{justPaidOrder.customerName}</span>
                </div>
                <div className="flex justify-between items-center text-xs border-t border-dashed border-neutral-100 pt-3">
                  <span className="text-neutral-500 font-sans font-bold">
                    {justPaidOrder.paymentMethod.includes('COD') ? 'TOTAL BAYAR DI TEMPAT' : 'TOTAL DANA MASUK'}
                  </span>
                  <span className="font-sans font-black text-emerald-600 text-sm">
                    {new Intl.NumberFormat('id-ID', {
                      style: 'currency',
                      currency: 'IDR',
                      minimumFractionDigits: 0
                    }).format(justPaidOrder.totalAmount)}
                  </span>
                </div>
              </div>

              <div className="mt-5 text-xs text-neutral-500 font-sans leading-relaxed flex items-start gap-2.5 text-left bg-emerald-500/5 border border-emerald-500/10 p-3">
                <Truck className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
                <p>
                  {justPaidOrder.paymentMethod.includes('COD') ? (
                    <>
                      Pesanan Cash on Delivery (COD) Anda telah dialihkan ke status <strong className="text-emerald-700 font-bold">"Diproses"</strong>. Tim Wangik sedang menyiapkan pengemasan premium untuk dikirim secepatnya. Mohon persiapkan uang tunai sebesar <strong className="text-neutral-800">{new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(justPaidOrder.totalAmount)}</strong> saat kurir mengantarkan paket Anda.
                    </>
                  ) : (
                    <>
                      Sinyal mutasi telah kami terima secara instan via <strong className="text-neutral-700">GPN QRIS Gateway</strong>. Pesanan Anda telah dialihkan ke status <strong className="text-emerald-700 font-bold">"Diproses"</strong> dan tim Wangik sedang menyiapkan pengemasan premium untuk dikirim secepatnya.
                    </>
                  )}
                </p>
              </div>

              {/* Action Buttons */}
              <div className="mt-8 flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setJustPaidOrder(null);
                    setHistoryOpen(true);
                    navigateTo('/riwayat-transaksi');
                  }}
                  className="flex-1 border border-luxury-charcoal text-luxury-charcoal hover:bg-luxury-stone font-sans text-xs font-bold uppercase tracking-widest py-3.5 transition-colors"
                >
                  Lihat Riwayat Pesanan
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setJustPaidOrder(null);
                    navigateTo('/', { replace: true });
                  }}
                  className="flex-1 bg-luxury-charcoal hover:bg-[#1A1A1A] text-white font-sans text-xs font-bold uppercase tracking-widest py-3.5 transition-colors shadow-md"
                >
                  Kembali Belanja
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 5. Customer Purchase History Modal */}
      <HistoryModal
        isOpen={historyOpen}
        onClose={() => {
          setHistoryOpen(false);
          if (window.location.pathname.startsWith('/riwayat-transaksi')) {
            navigateTo('/', { replace: true });
          }
        }}
        orders={orders}
        reviews={reviews}
        perfumes={perfumes}
        customerEmail={user?.email || ''}
        onReopenPayment={handleReopenPayment}
        onUpdateOrderStatus={updateOrderStatus}
        onSubmitReview={handleCreateReview}
      />

      {/* Elegant Toast Notification for Cart Add */}
      <AnimatePresence>
        {cartNotification && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className="fixed bottom-6 right-4 sm:right-6 left-4 sm:left-auto z-50 flex items-center space-x-4 bg-luxury-charcoal/95 backdrop-blur-md text-white border border-luxury-gold/30 p-4 shadow-2xl rounded-xs max-w-md w-auto"
            id="cart-add-toast"
          >
            <div className="flex-shrink-0 w-10 h-10 bg-luxury-gold/15 border border-luxury-gold/40 flex items-center justify-center rounded-xs text-luxury-gold animate-pulse">
              <ShoppingBag className="w-5 h-5 text-luxury-gold" />
            </div>
            <div className="flex-1 min-w-0 pr-2">
              <p className="text-[10px] tracking-widest text-luxury-gold font-sans font-bold uppercase">BERHASIL DITAMBAHKAN</p>
              <h4 className="font-serif text-xs font-bold text-neutral-100 truncate mt-0.5">
                {cartNotification.perfume.name}
              </h4>
              <p className="text-[10px] text-neutral-400 font-sans mt-0.5">
                Ukuran: {cartNotification.size} — Ditambahkan ke keranjang belanja
              </p>
            </div>
            <div className="flex flex-col space-y-1.5 border-l border-neutral-700/60 pl-3">
              <button
                onClick={() => {
                  setCartOpen(true);
                  setCartNotification(null);
                }}
                className="text-[10px] tracking-wider text-luxury-gold font-bold uppercase hover:text-white transition-colors py-0.5"
              >
                Keranjang
              </button>
              <button
                onClick={() => setCartNotification(null)}
                className="text-[9px] text-neutral-400 hover:text-white transition-colors py-0.5"
              >
                Tutup
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
