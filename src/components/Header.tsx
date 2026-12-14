import { useState } from 'react';
import { ShoppingBag, History, LogOut, User, LayoutDashboard, Menu, X } from 'lucide-react';
import { User as UserType, CartItem, Perfume } from '../types';
import Swal from 'sweetalert2';
import SearchAutocomplete from './SearchAutocomplete';

interface HeaderProps {
  user: UserType | null;
  onOpenAuth: () => void;
  onLogout: () => void;
  cart: CartItem[];
  onOpenCart: () => void;
  onOpenHistory: () => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  onToggleAdminView: () => void;
  isAdminView: boolean;
  perfumes?: Perfume[];
  onSelectPerfume?: (perfume: Perfume) => void;
  onSearchSubmit?: () => void;
  onNavigate?: (path: string) => void;
}

export default function Header({
  user,
  onOpenAuth,
  onLogout,
  cart,
  onOpenCart,
  onOpenHistory,
  searchQuery,
  setSearchQuery,
  onToggleAdminView,
  isAdminView,
  perfumes = [],
  onSelectPerfume,
  onSearchSubmit,
  onNavigate
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);

  return (
    <header className="sticky top-0 z-40 bg-luxury-cream/90 backdrop-blur-md border-b border-luxury-gold/15">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-16">
          
          {/* Logo Brand - Strictly "WANGIK" as requested */}
          <div className="flex-shrink-0 flex items-center">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                if (onNavigate) {
                  onNavigate('/');
                } else if (isAdminView) {
                  onToggleAdminView();
                }
              }}
              className="flex items-center text-left focus:outline-hidden group cursor-pointer"
            >
              <span className="font-serif text-2xl sm:text-2xl font-bold tracking-[0.22em] text-luxury-charcoal group-hover:text-luxury-gold transition-colors duration-300 select-none">
                WANGIK
              </span>
            </a>
          </div>

          {/* Search bar with Instant Auto-Suggest (Desktop) */}
          {!isAdminView && (
            <div className="hidden md:flex flex-1 max-w-xs xl:max-w-sm mx-3 xl:mx-5">
              <SearchAutocomplete
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
                perfumes={perfumes}
                onSelectPerfume={onSelectPerfume}
                onSearchSubmit={onSearchSubmit}
                idPrefix="desktop-search"
                placeholder="Cari parfum..."
              />
            </div>
          )}

          {/* Navigasi Halaman Utama untuk Desktop (Compact & Elegant, Tidak Makan Tempat) */}
          {!isAdminView && (
            <nav className="hidden lg:flex items-center space-x-3 xl:space-x-5 text-[11px] uppercase tracking-wider text-neutral-600 font-sans font-medium">
              <a
                href="/katalog"
                onClick={(e) => {
                  e.preventDefault();
                  if (onNavigate) onNavigate('/katalog');
                }}
                className="hover:text-luxury-gold transition-colors py-1 cursor-pointer"
              >
                Katalog
              </a>
              <a
                href="/ulasan"
                onClick={(e) => {
                  e.preventDefault();
                  if (onNavigate) onNavigate('/ulasan');
                }}
                className="hover:text-luxury-gold transition-colors py-1 cursor-pointer"
              >
                Ulasan
              </a>
              <a
                href="/tentang-kami"
                onClick={(e) => {
                  e.preventDefault();
                  if (onNavigate) onNavigate('/tentang-kami');
                }}
                className="hover:text-luxury-gold transition-colors py-1 cursor-pointer"
              >
                Tentang
              </a>
              <a
                href="/faq"
                onClick={(e) => {
                  e.preventDefault();
                  if (onNavigate) onNavigate('/faq');
                }}
                className="hover:text-luxury-gold transition-colors py-1 cursor-pointer"
              >
                FAQ
              </a>
              <a
                href="/lokasi"
                onClick={(e) => {
                  e.preventDefault();
                  if (onNavigate) onNavigate('/lokasi');
                }}
                className="hover:text-luxury-gold transition-colors py-1 cursor-pointer"
              >
                Lokasi
              </a>
            </nav>
          )}

          {/* Actions & Navigation (Desktop) */}
          <div className="hidden lg:flex items-center space-x-3 xl:space-x-4">
            {!isAdminView && (
              <>
                <button
                  id="open-history-btn"
                  onClick={onOpenHistory}
                  title="Riwayat Belanja"
                  className="flex items-center space-x-1.5 text-xs uppercase tracking-wider text-neutral-600 hover:text-luxury-gold transition-colors py-1 cursor-pointer"
                >
                  <History className="w-3.5 h-3.5 text-luxury-gold" />
                  <span className="hidden xl:inline text-[11px]">Riwayat</span>
                </button>

                <button
                  id="open-cart-btn"
                  onClick={onOpenCart}
                  aria-label="Keranjang Belanja"
                  title="Keranjang Belanja"
                  className="relative p-1.5 text-neutral-700 hover:text-luxury-gold transition-colors duration-200 cursor-pointer"
                >
                  <ShoppingBag className="w-5 h-5" />
                  {cartCount > 0 && (
                    <span className="absolute -top-1 -right-1 flex h-4 min-w-4 px-1 items-center justify-center bg-luxury-gold text-[9px] font-semibold text-white shadow-2xs">
                      {cartCount}
                    </span>
                  )}
                </button>
              </>
            )}

            {/* Admin toggle if logged in as admin */}
            {user && user.role === 'admin' && (
              <button
                id="toggle-admin-btn"
                onClick={onToggleAdminView}
                className="flex items-center space-x-1.5 px-3 py-1.5 bg-luxury-gold hover:bg-luxury-gold-dark text-white text-[11px] uppercase tracking-wider transition-all duration-200 shadow-xs"
              >
                {isAdminView ? (
                  <>
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Lihat Toko</span>
                  </>
                ) : (
                  <>
                    <LayoutDashboard className="w-3.5 h-3.5" />
                    <span className="hidden xl:inline">Dashboard</span>
                  </>
                )}
              </button>
            )}

            {/* Profile / Auth Button */}
            {user ? (
              <div className="flex items-center space-x-3 border-l border-neutral-200 pl-3">
                <div className="flex flex-col items-end">
                  <span className="text-xs font-semibold text-neutral-800 truncate max-w-[100px]">{user.name}</span>
                  <span className="text-[9px] text-luxury-gold uppercase tracking-wider">{user.role}</span>
                </div>
                <button
                  id="logout-btn"
                  onClick={async () => {
                    const result = await Swal.fire({
                      title: 'Keluar dari Akun?',
                      text: 'Apakah Anda yakin ingin keluar dari sesi saat ini?',
                      icon: 'question',
                      showCancelButton: true,
                      confirmButtonColor: '#171717',
                      cancelButtonColor: '#737373',
                      confirmButtonText: 'Ya, Keluar!',
                      cancelButtonText: 'Batal'
                    });
                    if (result.isConfirmed) {
                      onLogout();
                      Swal.fire({
                        icon: 'success',
                        title: 'Sampai Jumpa',
                        text: 'Anda berhasil keluar dari akun.',
                        confirmButtonColor: '#171717',
                        timer: 1500
                      });
                    }
                  }}
                  title="Logout"
                  className="p-1.5 hover:bg-red-50 text-neutral-500 hover:text-red-500 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                id="login-trigger-btn"
                onClick={onOpenAuth}
                className="flex items-center space-x-1.5 border border-luxury-charcoal hover:bg-luxury-charcoal hover:text-white px-3.5 py-1.5 text-xs uppercase tracking-widest transition-all duration-200"
              >
                <User className="w-3 h-3" />
                <span>Masuk</span>
              </button>
            )}
          </div>

          {/* Mobile Menu Buttons (Always visible & accessible on Mobile) */}
          <div className="flex lg:hidden items-center space-x-2 flex-shrink-0">
            {!isAdminView && (
              <button
                id="mobile-cart-btn"
                aria-label="Keranjang Belanja"
                onClick={onOpenCart}
                className="relative p-2 text-neutral-700 hover:text-luxury-gold focus:outline-hidden"
              >
                <ShoppingBag className="w-5 h-5" />
                {cartCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 px-1 items-center justify-center bg-luxury-gold text-[9px] font-semibold text-white shadow-2xs">
                    {cartCount}
                  </span>
                )}
              </button>
            )}
            <button
              id="mobile-menu-toggle-btn"
              aria-label="Menu Navigasi"
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 border border-neutral-300 hover:border-luxury-gold text-luxury-charcoal hover:text-luxury-gold transition-all duration-200 focus:outline-hidden bg-white/80 active:scale-95 flex items-center justify-center cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

        </div>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-luxury-cream border-t border-luxury-gold/10 px-4 pt-4 pb-6 space-y-4">
          {!isAdminView && (
            <div className="w-full">
              <SearchAutocomplete
                searchQuery={searchQuery}
                setSearchQuery={setSearchQuery}
                perfumes={perfumes}
                onSelectPerfume={(perfume) => {
                  setMobileMenuOpen(false);
                  onSelectPerfume?.(perfume);
                }}
                onSearchSubmit={() => {
                  setMobileMenuOpen(false);
                  onSearchSubmit?.();
                }}
                idPrefix="mobile-search"
                placeholder="Cari parfum impian..."
              />
            </div>
          )}

          <div className="flex flex-col space-y-3">
            {!isAdminView && (
              <>
                <div className="py-2 border-b border-neutral-100 flex flex-col space-y-2 text-xs uppercase tracking-wider text-neutral-600 font-sans">
                  <a
                    href="/katalog"
                    onClick={(e) => {
                      e.preventDefault();
                      setMobileMenuOpen(false);
                      onNavigate?.('/katalog');
                    }}
                    className="py-1 hover:text-luxury-gold"
                  >
                    Katalog Parfum
                  </a>
                  <a
                    href="/ulasan"
                    onClick={(e) => {
                      e.preventDefault();
                      setMobileMenuOpen(false);
                      onNavigate?.('/ulasan');
                    }}
                    className="py-1 hover:text-luxury-gold"
                  >
                    Ulasan Konsumen
                  </a>
                  <a
                    href="/tentang-kami"
                    onClick={(e) => {
                      e.preventDefault();
                      setMobileMenuOpen(false);
                      onNavigate?.('/tentang-kami');
                    }}
                    className="py-1 hover:text-luxury-gold"
                  >
                    Cerita Butik
                  </a>
                  <a
                    href="/faq"
                    onClick={(e) => {
                      e.preventDefault();
                      setMobileMenuOpen(false);
                      onNavigate?.('/faq');
                    }}
                    className="py-1 hover:text-luxury-gold"
                  >
                    Tanya Jawab (FAQ)
                  </a>
                  <a
                    href="/lokasi"
                    onClick={(e) => {
                      e.preventDefault();
                      setMobileMenuOpen(false);
                      onNavigate?.('/lokasi');
                    }}
                    className="py-1 hover:text-luxury-gold"
                  >
                    Lokasi & Kontak
                  </a>
                </div>

                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenHistory();
                  }}
                  className="flex items-center space-x-2 text-sm text-neutral-600 py-1"
                >
                  <History className="w-4 h-4" />
                  <span>Riwayat Belanja</span>
                </button>
              </>
            )}

            {user && user.role === 'admin' && (
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  onToggleAdminView();
                }}
                className="flex items-center space-x-2 text-sm text-luxury-gold py-1 font-semibold"
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>{isAdminView ? 'Lihat Halaman Toko' : 'Dashboard Admin'}</span>
              </button>
            )}

            {user ? (
              <div className="pt-3 border-t border-neutral-100 flex items-center justify-between">
                <div>
                  <div className="text-sm font-semibold text-neutral-800">{user.name}</div>
                  <div className="text-xs text-neutral-400">{user.email}</div>
                </div>
                <button
                  onClick={async () => {
                    setMobileMenuOpen(false);
                    const result = await Swal.fire({
                      title: 'Keluar dari Akun?',
                      text: 'Apakah Anda yakin ingin keluar dari sesi saat ini?',
                      icon: 'question',
                      showCancelButton: true,
                      confirmButtonColor: '#171717',
                      cancelButtonColor: '#737373',
                      confirmButtonText: 'Ya, Keluar!',
                      cancelButtonText: 'Batal'
                    });
                    if (result.isConfirmed) {
                      onLogout();
                      Swal.fire({
                        icon: 'success',
                        title: 'Sampai Jumpa',
                        text: 'Anda berhasil keluar dari akun.',
                        confirmButtonColor: '#171717',
                        timer: 1500
                      });
                    }
                  }}
                  className="flex items-center space-x-1.5 py-1.5 px-3 bg-red-50 text-red-500 text-xs rounded-sm"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Keluar</span>
                </button>
              </div>
            ) : (
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAuth();
                }}
                className="w-full text-center border border-luxury-charcoal py-2 text-xs uppercase tracking-widest text-neutral-800"
              >
                Masuk ke Akun
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
