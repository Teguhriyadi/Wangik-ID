// Google Spreadsheet Database Adapter via Google Apps Script Web App
// Compatible with both Node.js (Express) and Cloudflare Pages Functions (Fetch API)

export interface SheetsEnvConfig {
  url?: string;
  token?: string;
}

const ALLOWED_APPS_SCRIPT_HOSTS = new Set([
  'script.google.com',
  'script.googleusercontent.com',
]);

function resolveConfig(config?: SheetsEnvConfig): { url: string; token: string } {
  const envUrl =
    config?.url ??
    (typeof process !== 'undefined' && process.env
      ? process.env.GOOGLE_APPS_SCRIPT_URL || ''
      : '');
  const envToken =
    config?.token ??
    (typeof process !== 'undefined' && process.env
      ? process.env.GOOGLE_APPS_SCRIPT_TOKEN || ''
      : '');

  return {
    url: envUrl.trim(),
    token: envToken.trim(),
  };
}

export function isValidAppsScriptUrl(rawUrl: string): boolean {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl);
    return (
      parsed.protocol === 'https:' &&
      ALLOWED_APPS_SCRIPT_HOSTS.has(parsed.hostname)
    );
  } catch {
    return false;
  }
}

export function isSheetsEnabled(config?: SheetsEnvConfig): boolean {
  const { url } = resolveConfig(config);
  return isValidAppsScriptUrl(url);
}

async function callAppsScript<T = any>(
  payload: Record<string, unknown>,
  config?: SheetsEnvConfig
): Promise<T> {
  const { url, token } = resolveConfig(config);
  if (!isValidAppsScriptUrl(url)) {
    throw new Error(
      'GOOGLE_APPS_SCRIPT_URL belum dikonfigurasi atau bukan URL Google Apps Script yang valid (https://script.google.com/...).'
    );
  }

  const bodyPayload = token ? { ...payload, token } : payload;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      // text/plain avoids unnecessary CORS preflight while still parsed by Apps Script e.postData.contents
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(bodyPayload),
    redirect: 'follow',
  });

  const rawText = await response.text();
  if (!response.ok) {
    throw new Error(
      `Apps Script HTTP ${response.status}: ${rawText.slice(0, 200)}`
    );
  }

  let parsed: any;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error(
      'Respon Google Apps Script bukan JSON valid. Pastikan Web App di-deploy dengan akses "Anyone" dan URL berakhir dengan /exec.'
    );
  }

  if (!parsed || parsed.ok === false) {
    throw new Error(parsed?.error || 'Google Apps Script mengembalikan error.');
  }

  return parsed as T;
}

export async function checkSheetsHealth(config?: SheetsEnvConfig): Promise<{
  connected: boolean;
  spreadsheetName?: string;
  counts?: Record<string, number>;
  error?: string;
}> {
  if (!isSheetsEnabled(config)) {
    return {
      connected: false,
      error: 'GOOGLE_APPS_SCRIPT_URL belum diatur.',
    };
  }

  try {
    const res = await callAppsScript<{
      ok: boolean;
      spreadsheetName?: string;
      counts?: Record<string, number>;
    }>({ action: 'ping' }, config);

    return {
      connected: true,
      spreadsheetName: res.spreadsheetName,
      counts: res.counts,
    };
  } catch (err: any) {
    return {
      connected: false,
      error: err?.message || 'Gagal menghubungi Google Apps Script.',
    };
  }
}

export const DEFAULT_SHOP_SETTINGS = {
  shopName: 'Wangik',
  shopDescription:
    'Reseller parfum dengan pilihan aroma berkualitas untuk menemani setiap aktivitas kamu.\n\nTemukan wangi favoritmu bersama kami.',
  operationalHours: 'Setiap Hari, 09:00 - 21:00 WIB',
  qrisImage: '',
  qrisPayload:
    '00020101021126450015CO.QRIS.WYD01010115ID10264963431400203A015204592653033605802ID5923TEGUH R DIGITAL KREATIF6007CIREBON6304B5D1',
  qrisMerchantName: 'TEGUH R DIGITAL KREATIF',
  qrisNmid: 'ID1026496343140',
  logoUrl:
    'https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&q=80&w=200',
  address:
    'Ruko Chelsea No. 8, Cirebon Super Block (CSB Mall), Jl. Dr. Cipto Mangunkusumo, Pekiringan, Kec. Kesambi, Kota Cirebon, Jawa Barat 45131',
  phone: '+62 858-6426-5223',
  codMaxDistance: 15,
  storeLatitude: -6.725,
  storeLongitude: 108.544,
};

export async function loadFromSheets(config?: SheetsEnvConfig): Promise<any> {
  const res = await callAppsScript<{
    ok: boolean;
    spreadsheetName?: string;
    data: any;
  }>({ action: 'loadAll' }, config);

  const d = res.data || {};
  return {
    users: Array.isArray(d.users) && d.users.length > 0
      ? d.users
      : [{ id: 'usr-admin', name: 'Wangik Admin', email: 'admin@wangik.com', role: 'admin' }],
    perfumes: Array.isArray(d.perfumes) ? d.perfumes : [],
    orders: Array.isArray(d.orders) ? d.orders : [],
    transactions: Array.isArray(d.transactions) ? d.transactions : [],
    categories: Array.isArray(d.categories) ? d.categories : [],
    sizes: Array.isArray(d.sizes) ? d.sizes : [],
    aromas: Array.isArray(d.aromas) ? d.aromas : [],
    paymentMethods: Array.isArray(d.paymentMethods) ? d.paymentMethods : [],
    settings: d.settings && Object.keys(d.settings).length > 0
      ? { ...DEFAULT_SHOP_SETTINGS, ...d.settings }
      : { ...DEFAULT_SHOP_SETTINGS },
    promoSlides: Array.isArray(d.promoSlides) ? d.promoSlides : [],
    reviews: Array.isArray(d.reviews) ? d.reviews : [],
    faqs: Array.isArray(d.faqs) ? d.faqs : [],
  };
}

// --- GRANULAR CRUD SYNC HELPERS ---

export async function upsertUserSheets(user: any, config?: SheetsEnvConfig): Promise<void> {
  if (!isSheetsEnabled(config)) return;
  try {
    await callAppsScript({ action: 'upsert', sheet: 'users', row: user }, config);
  } catch (err) {
    console.error('[Sheets upsertUser ERROR]:', err);
  }
}

export async function upsertPerfumeSheets(perfume: any, config?: SheetsEnvConfig): Promise<void> {
  if (!isSheetsEnabled(config)) return;
  try {
    await callAppsScript({ action: 'upsert', sheet: 'perfumes', row: perfume }, config);
  } catch (err) {
    console.error('[Sheets upsertPerfume ERROR]:', err);
  }
}

export async function deletePerfumeSheets(id: string, config?: SheetsEnvConfig): Promise<void> {
  if (!isSheetsEnabled(config)) return;
  try {
    await callAppsScript({ action: 'delete', sheet: 'perfumes', id }, config);
  } catch (err) {
    console.error('[Sheets deletePerfume ERROR]:', err);
  }
}

export async function insertOrderSheets(
  order: any,
  affectedPerfumes: any[] = [],
  newTransactions: any[] = [],
  config?: SheetsEnvConfig
): Promise<void> {
  if (!isSheetsEnabled(config)) return;
  try {
    const operations: Array<Record<string, unknown>> = [
      { type: 'upsert', sheet: 'orders', row: order },
      ...affectedPerfumes.map((p) => ({ type: 'upsert', sheet: 'perfumes', row: p })),
      ...newTransactions.map((tx) => ({ type: 'upsert', sheet: 'transactions', row: tx })),
    ];
    await callAppsScript({ action: 'batchUpsert', operations }, config);
  } catch (err) {
    console.error('[Sheets insertOrder ERROR]:', err);
  }
}

export async function updateOrderSheets(
  order: any,
  rollbackPerfumes: any[] = [],
  rollbackTransactions: any[] = [],
  config?: SheetsEnvConfig
): Promise<void> {
  if (!isSheetsEnabled(config)) return;
  try {
    const operations: Array<Record<string, unknown>> = [
      { type: 'upsert', sheet: 'orders', row: order },
      ...rollbackPerfumes.map((p) => ({ type: 'upsert', sheet: 'perfumes', row: p })),
      ...rollbackTransactions.map((tx) => ({ type: 'upsert', sheet: 'transactions', row: tx })),
    ];
    await callAppsScript({ action: 'batchUpsert', operations }, config);
  } catch (err) {
    console.error('[Sheets updateOrder ERROR]:', err);
  }
}

export async function deleteOrderSheets(id: string, config?: SheetsEnvConfig): Promise<void> {
  if (!isSheetsEnabled(config)) return;
  try {
    await callAppsScript({ action: 'delete', sheet: 'orders', id }, config);
  } catch (err) {
    console.error('[Sheets deleteOrder ERROR]:', err);
  }
}

export async function insertTransactionSheets(
  tx: any,
  affectedPerfume?: any,
  config?: SheetsEnvConfig
): Promise<void> {
  if (!isSheetsEnabled(config)) return;
  try {
    const operations: Array<Record<string, unknown>> = [
      { type: 'upsert', sheet: 'transactions', row: tx },
    ];
    if (affectedPerfume) {
      operations.push({ type: 'upsert', sheet: 'perfumes', row: affectedPerfume });
    }
    await callAppsScript({ action: 'batchUpsert', operations }, config);
  } catch (err) {
    console.error('[Sheets insertTransaction ERROR]:', err);
  }
}

export async function upsertCategorySheets(cat: any, config?: SheetsEnvConfig): Promise<void> {
  if (!isSheetsEnabled(config)) return;
  try {
    await callAppsScript({ action: 'upsert', sheet: 'categories', row: cat }, config);
  } catch (err) {
    console.error('[Sheets upsertCategory ERROR]:', err);
  }
}

export async function deleteCategorySheets(id: string, config?: SheetsEnvConfig): Promise<void> {
  if (!isSheetsEnabled(config)) return;
  try {
    await callAppsScript({ action: 'delete', sheet: 'categories', id }, config);
  } catch (err) {
    console.error('[Sheets deleteCategory ERROR]:', err);
  }
}

export async function upsertSizeSheets(size: any, config?: SheetsEnvConfig): Promise<void> {
  if (!isSheetsEnabled(config)) return;
  try {
    await callAppsScript({ action: 'upsert', sheet: 'sizes', row: size }, config);
  } catch (err) {
    console.error('[Sheets upsertSize ERROR]:', err);
  }
}

export async function deleteSizeSheets(id: string, config?: SheetsEnvConfig): Promise<void> {
  if (!isSheetsEnabled(config)) return;
  try {
    await callAppsScript({ action: 'delete', sheet: 'sizes', id }, config);
  } catch (err) {
    console.error('[Sheets deleteSize ERROR]:', err);
  }
}

export async function upsertAromaSheets(aroma: any, config?: SheetsEnvConfig): Promise<void> {
  if (!isSheetsEnabled(config)) return;
  try {
    await callAppsScript({ action: 'upsert', sheet: 'aromas', row: aroma }, config);
  } catch (err) {
    console.error('[Sheets upsertAroma ERROR]:', err);
  }
}

export async function deleteAromaSheets(id: string, config?: SheetsEnvConfig): Promise<void> {
  if (!isSheetsEnabled(config)) return;
  try {
    await callAppsScript({ action: 'delete', sheet: 'aromas', id }, config);
  } catch (err) {
    console.error('[Sheets deleteAroma ERROR]:', err);
  }
}

export async function upsertPaymentMethodSheets(
  pm: any,
  config?: SheetsEnvConfig
): Promise<void> {
  if (!isSheetsEnabled(config)) return;
  try {
    await callAppsScript({ action: 'upsert', sheet: 'payment_methods', row: pm }, config);
  } catch (err) {
    console.error('[Sheets upsertPaymentMethod ERROR]:', err);
  }
}

export async function deletePaymentMethodSheets(
  id: string,
  config?: SheetsEnvConfig
): Promise<void> {
  if (!isSheetsEnabled(config)) return;
  try {
    await callAppsScript({ action: 'delete', sheet: 'payment_methods', id }, config);
  } catch (err) {
    console.error('[Sheets deletePaymentMethod ERROR]:', err);
  }
}

export async function upsertShopSettingsSheets(
  settings: Record<string, unknown>,
  config?: SheetsEnvConfig
): Promise<void> {
  if (!isSheetsEnabled(config)) return;
  try {
    await callAppsScript({ action: 'replaceSettings', settings }, config);
  } catch (err) {
    console.error('[Sheets upsertShopSettings ERROR]:', err);
  }
}

export async function upsertPromoSlideSheets(
  slide: any,
  config?: SheetsEnvConfig
): Promise<void> {
  if (!isSheetsEnabled(config)) return;
  try {
    await callAppsScript({ action: 'upsert', sheet: 'promo_slides', row: slide }, config);
  } catch (err) {
    console.error('[Sheets upsertPromoSlide ERROR]:', err);
  }
}

export async function deletePromoSlideSheets(
  id: string,
  config?: SheetsEnvConfig
): Promise<void> {
  if (!isSheetsEnabled(config)) return;
  try {
    await callAppsScript({ action: 'delete', sheet: 'promo_slides', id }, config);
  } catch (err) {
    console.error('[Sheets deletePromoSlide ERROR]:', err);
  }
}

export async function upsertReviewSheets(
  review: any,
  affectedPerfume?: any,
  config?: SheetsEnvConfig
): Promise<void> {
  if (!isSheetsEnabled(config)) return;
  try {
    const operations: Array<Record<string, unknown>> = [
      { type: 'upsert', sheet: 'reviews', row: review },
    ];
    if (affectedPerfume) {
      operations.push({ type: 'upsert', sheet: 'perfumes', row: affectedPerfume });
    }
    await callAppsScript({ action: 'batchUpsert', operations }, config);
  } catch (err) {
    console.error('[Sheets upsertReview ERROR]:', err);
  }
}

export async function deleteReviewSheets(
  id: string,
  affectedPerfume?: any,
  config?: SheetsEnvConfig
): Promise<void> {
  if (!isSheetsEnabled(config)) return;
  try {
    const operations: Array<Record<string, unknown>> = [
      { type: 'delete', sheet: 'reviews', id },
    ];
    if (affectedPerfume) {
      operations.push({ type: 'upsert', sheet: 'perfumes', row: affectedPerfume });
    }
    await callAppsScript({ action: 'batchUpsert', operations }, config);
  } catch (err) {
    console.error('[Sheets deleteReview ERROR]:', err);
  }
}

export async function upsertFaqSheets(faq: any, config?: SheetsEnvConfig): Promise<void> {
  if (!isSheetsEnabled(config)) return;
  try {
    await callAppsScript({ action: 'upsert', sheet: 'faqs', row: faq }, config);
  } catch (err) {
    console.error('[Sheets upsertFaq ERROR]:', err);
  }
}

export async function deleteFaqSheets(id: string, config?: SheetsEnvConfig): Promise<void> {
  if (!isSheetsEnabled(config)) return;
  try {
    await callAppsScript({ action: 'delete', sheet: 'faqs', id }, config);
  } catch (err) {
    console.error('[Sheets deleteFaq ERROR]:', err);
  }
}

export async function sendEmailViaSheets(
  to: string | string[],
  subject: string,
  htmlBody: string,
  fromName?: string,
  config?: SheetsEnvConfig
): Promise<boolean> {
  if (!isSheetsEnabled(config)) return false;
  try {
    await callAppsScript(
      {
        action: 'sendEmail',
        to,
        subject,
        htmlBody,
        fromName: fromName || 'Wangik Parfumerie',
      },
      config
    );
    return true;
  } catch (err) {
    console.error('[Sheets sendEmail ERROR]:', err);
    return false;
  }
}
