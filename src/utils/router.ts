/**
 * Wangik URL Router & SEO Engine
 * Provides clean URL path synchronization and Google SEO meta updates
 * without requiring heavy external dependencies.
 */

export interface RouteInfo {
  path: string;
  type: 
    | 'home'
    | 'catalog'
    | 'product'
    | 'cart'
    | 'history'
    | 'reviews'
    | 'faq'
    | 'about'
    | 'location'
    | 'auth'
    | 'admin'
    | 'checkout';
  param?: string;
  query?: Record<string, string>;
}

export function parsePath(pathname: string): RouteInfo {
  const cleanPath = pathname.replace(/\/+$/, '') || '/';
  
  if (cleanPath === '/' || cleanPath === '/beranda') {
    return { path: '/', type: 'home' };
  }
  
  if (cleanPath === '/katalog' || cleanPath === '/koleksi' || cleanPath === '/shop') {
    return { path: '/katalog', type: 'catalog' };
  }

  if (cleanPath === '/riwayat-transaksi' || cleanPath === '/riwayat' || cleanPath === '/orders') {
    return { path: '/riwayat-transaksi', type: 'history' };
  }

  if (cleanPath === '/keranjang' || cleanPath === '/cart') {
    return { path: '/keranjang', type: 'cart' };
  }

  if (cleanPath === '/ulasan' || cleanPath === '/testimoni' || cleanPath === '/apa-kata-konsumen') {
    return { path: '/ulasan', type: 'reviews' };
  }

  if (cleanPath === '/faq' || cleanPath === '/tanya-jawab') {
    return { path: '/faq', type: 'faq' };
  }

  if (cleanPath === '/tentang-kami' || cleanPath === '/tentang' || cleanPath === '/about') {
    return { path: '/tentang-kami', type: 'about' };
  }

  if (cleanPath === '/lokasi' || cleanPath === '/kontak' || cleanPath === '/contact') {
    return { path: '/lokasi', type: 'location' };
  }

  if (cleanPath === '/login' || cleanPath === '/masuk' || cleanPath === '/auth') {
    return { path: '/login', type: 'auth' };
  }

  if (cleanPath === '/checkout') {
    return { path: '/checkout', type: 'checkout' };
  }

  if (cleanPath.startsWith('/produk/')) {
    const param = decodeURIComponent(cleanPath.replace('/produk/', ''));
    return { path: cleanPath, type: 'product', param };
  }

  if (cleanPath.startsWith('/admin')) {
    const tabParam = cleanPath.replace('/admin', '').replace(/^\//, '');
    return { path: cleanPath, type: 'admin', param: tabParam || 'overview' };
  }

  return { path: cleanPath, type: 'home' };
}

export function updatePageSEO({
  title,
  description,
  path,
  keywords
}: {
  title: string;
  description: string;
  path: string;
  keywords?: string;
}) {
  if (typeof document === 'undefined') return;

  document.title = title;

  // Meta description
  let metaDesc = document.querySelector('meta[name="description"]');
  if (!metaDesc) {
    metaDesc = document.createElement('meta');
    metaDesc.setAttribute('name', 'description');
    document.head.appendChild(metaDesc);
  }
  metaDesc.setAttribute('content', description);

  // Canonical
  const baseUrl = 'https://wangik.id';
  const fullUrl = `${baseUrl}${path.startsWith('/') ? path : '/' + path}`;
  let canonical = document.querySelector('link[rel="canonical"]');
  if (!canonical) {
    canonical = document.createElement('link');
    canonical.setAttribute('rel', 'canonical');
    document.head.appendChild(canonical);
  }
  canonical.setAttribute('href', fullUrl);

  // Open Graph Title
  let ogTitle = document.querySelector('meta[property="og:title"]');
  if (ogTitle) ogTitle.setAttribute('content', title);

  // Open Graph Description
  let ogDesc = document.querySelector('meta[property="og:description"]');
  if (ogDesc) ogDesc.setAttribute('content', description);

  // Open Graph URL
  let ogUrl = document.querySelector('meta[property="og:url"]');
  if (ogUrl) ogUrl.setAttribute('content', fullUrl);

  // Keywords if provided
  if (keywords) {
    let metaKeywords = document.querySelector('meta[name="keywords"]');
    if (metaKeywords) metaKeywords.setAttribute('content', keywords);
  }
}

export function navigateTo(url: string, options?: { replace?: boolean }) {
  if (typeof window === 'undefined') return;

  if (options?.replace) {
    window.history.replaceState({}, '', url);
  } else {
    window.history.pushState({}, '', url);
  }

  // Dispatch popstate event to let components sync with URL
  window.dispatchEvent(new Event('popstate'));
}
