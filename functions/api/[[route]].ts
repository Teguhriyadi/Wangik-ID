// Cloudflare Pages Functions API Router (/api/*)
// Connects directly to Google Spreadsheet via Apps Script + S3 Neo Object Storage (Web Crypto SigV4)
// Zero Node.js/MySQL dependencies — ready for Cloudflare Pages deployment on wangik.id

import {
  isSheetsEnabled,
  checkSheetsHealth,
  loadFromSheets,
  DEFAULT_SHOP_SETTINGS,
  upsertUserSheets,
  upsertPerfumeSheets,
  deletePerfumeSheets,
  insertOrderSheets,
  updateOrderSheets,
  deleteOrderSheets,
  insertTransactionSheets,
  upsertCategorySheets,
  deleteCategorySheets,
  upsertSizeSheets,
  deleteSizeSheets,
  upsertAromaSheets,
  deleteAromaSheets,
  upsertPaymentMethodSheets,
  deletePaymentMethodSheets,
  upsertShopSettingsSheets,
  upsertPromoSlideSheets,
  deletePromoSlideSheets,
  upsertReviewSheets,
  deleteReviewSheets,
  upsertFaqSheets,
  deleteFaqSheets,
  sendEmailViaSheets,
  type SheetsEnvConfig,
} from '../../sheetsDb';

interface Env {
  GOOGLE_APPS_SCRIPT_URL?: string;
  GOOGLE_APPS_SCRIPT_TOKEN?: string;
  SATSETSOLUTION_ACCESS_KEY?: string;
  SATSETSOLUTION_SECRET_KEY?: string;
  SATSETSOLUTION_ENDPOINT?: string;
  SATSETSOLUTION_DEFAULT_REGION?: string;
  SATSETSOLUTION_BUCKET?: string;
  NOTIFICATION_EMAIL?: string;
  SMTP_FROM_NAME?: string;
}

interface PagesFunctionContext {
  request: Request;
  env: Env;
  params: { route?: string | string[] };
}

function jsonRes(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function textRes(message: string, status = 400): Response {
  return new Response(message, {
    status,
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}

// --- Web Crypto AWS Signature V4 Uploader for S3 Neo Object Storage ---
const encoder = new TextEncoder();

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function sha256Hex(data: Uint8Array | string): Promise<string> {
  const bytes = typeof data === 'string' ? encoder.encode(data) : data;
  const hash = await crypto.subtle.digest('SHA-256', bytes as BufferSource);
  return toHex(hash);
}

async function hmacSha256(key: ArrayBuffer | Uint8Array, message: string): Promise<ArrayBuffer> {
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    key as BufferSource,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  return crypto.subtle.sign('HMAC', cryptoKey, encoder.encode(message));
}

function decodeBase64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function uploadImageToS3Edge(
  env: Env,
  image: string,
  filename?: string
): Promise<string> {
  const accessKey = (env.SATSETSOLUTION_ACCESS_KEY || '').trim();
  const secretKey = (env.SATSETSOLUTION_SECRET_KEY || '').trim();
  const bucket = (env.SATSETSOLUTION_BUCKET || 'image-storage').trim();
  const endpoint = (env.SATSETSOLUTION_ENDPOINT || 'https://nos.wjv-1.neo.id')
    .trim()
    .replace(/\/+$/, '');
  const region = (env.SATSETSOLUTION_DEFAULT_REGION || 'wjv-1').trim();

  if (!accessKey || !secretKey) {
    throw new Error(
      'Konfigurasi S3 belum diatur (SATSETSOLUTION_ACCESS_KEY / SATSETSOLUTION_SECRET_KEY).'
    );
  }

  const match = image.match(/^data:([^;]+);base64,(.+)$/);
  const contentType = match ? match[1] : 'image/jpeg';
  const rawBase64 = match ? match[2] : image;
  const bodyBytes = decodeBase64ToBytes(rawBase64);

  const ext = (contentType.split('/')[1] || 'jpg').replace(/[^a-z0-9]/gi, '');
  const cleanName = filename
    ? filename.toLowerCase().replace(/[^a-z0-9._-]/g, '_')
    : `perfume_${Date.now()}.${ext}`;
  const key = `uploads/${Date.now()}_${cleanName}`;

  const targetUrl = new URL(`${endpoint}/${bucket}/${key}`);
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '');
  const dateStamp = amzDate.slice(0, 8);
  const payloadHash = await sha256Hex(bodyBytes);

  const signAndPut = async (includeAcl: boolean): Promise<Response> => {
    const headersObj: Record<string, string> = {
      'content-type': contentType,
      host: targetUrl.host,
      'x-amz-content-sha256': payloadHash,
      'x-amz-date': amzDate,
    };
    if (includeAcl) {
      headersObj['x-amz-acl'] = 'public-read';
    }

    const sortedKeys = Object.keys(headersObj).sort();
    const canonicalHeaders = sortedKeys.map((k) => `${k}:${headersObj[k]}\n`).join('');
    const signedHeaders = sortedKeys.join(';');
    const canonicalRequest = [
      'PUT',
      targetUrl.pathname,
      '',
      canonicalHeaders,
      signedHeaders,
      payloadHash,
    ].join('\n');

    const credentialScope = `${dateStamp}/${region}/s3/aws4_request`;
    const stringToSign = [
      'AWS4-HMAC-SHA256',
      amzDate,
      credentialScope,
      await sha256Hex(canonicalRequest),
    ].join('\n');

    const kDate = await hmacSha256(encoder.encode(`AWS4${secretKey}`), dateStamp);
    const kRegion = await hmacSha256(kDate, region);
    const kService = await hmacSha256(kRegion, 's3');
    const kSigning = await hmacSha256(kService, 'aws4_request');
    const signature = toHex(await hmacSha256(kSigning, stringToSign));

    const authHeader = `AWS4-HMAC-SHA256 Credential=${accessKey}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

    const fetchHeaders: Record<string, string> = {
      'Content-Type': contentType,
      'x-amz-content-sha256': payloadHash,
      'x-amz-date': amzDate,
      Authorization: authHeader,
    };
    if (includeAcl) {
      fetchHeaders['x-amz-acl'] = 'public-read';
    }

    return fetch(targetUrl.toString(), {
      method: 'PUT',
      headers: fetchHeaders,
      body: bodyBytes as BodyInit,
    });
  };

  let res = await signAndPut(true);
  if (!res.ok) {
    res = await signAndPut(false);
  }
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Upload S3 Neo gagal (${res.status}): ${errText.slice(0, 200)}`);
  }

  return targetUrl.toString();
}

async function offloadIfLargeBase64(
  env: Env,
  value: unknown,
  prefix: string
): Promise<string | undefined> {
  if (typeof value !== 'string') return undefined;
  if (!value.startsWith('data:image/') || value.length < 40000) return value;
  if (!env.SATSETSOLUTION_ACCESS_KEY || !env.SATSETSOLUTION_SECRET_KEY) return value;
  try {
    return await uploadImageToS3Edge(env, value, `${prefix}.jpg`);
  } catch {
    return value;
  }
}

export async function onRequest(context: PagesFunctionContext): Promise<Response> {
  const { request, env } = context;
  const method = request.method.toUpperCase();
  const url = new URL(request.url);
  const subPath = url.pathname.replace(/^\/api\/?/, '').replace(/\/+$/, '');
  const segments = subPath ? subPath.split('/') : [];

  const sheetsConfig: SheetsEnvConfig = {
    url: env.GOOGLE_APPS_SCRIPT_URL || '',
    token: env.GOOGLE_APPS_SCRIPT_TOKEN || '',
  };

  try {
    // --- HEALTH ---
    if (subPath === 'health' && method === 'GET') {
      const sheetsConfigured = isSheetsEnabled(sheetsConfig);
      const health = sheetsConfigured
        ? await checkSheetsHealth(sheetsConfig)
        : { connected: false, error: 'GOOGLE_APPS_SCRIPT_URL belum diatur di Cloudflare Environment Variables.' };
      return jsonRes({
        status: 'ok',
        runtime: 'Cloudflare Pages Functions',
        storageEngine: 'Google Sheets (Apps Script)',
        sheetsConfigured,
        sheetsConnected: health.connected,
        spreadsheetName: health.spreadsheetName || null,
        sheetCounts: health.counts || null,
        sheetsError: health.connected ? null : health.error,
        s3Configured: !!(env.SATSETSOLUTION_ACCESS_KEY && env.SATSETSOLUTION_SECRET_KEY),
      });
    }

    // --- S3 IMAGE UPLOAD ---
    if (subPath === 'upload' && method === 'POST') {
      const body: any = await request.json();
      if (!body?.image) return textRes('Image data (base64) is required', 400);
      const uploadedUrl = await uploadImageToS3Edge(env, body.image, body.filename);
      return jsonRes({ url: uploadedUrl });
    }

    if (!isSheetsEnabled(sheetsConfig)) {
      return jsonRes(
        {
          ok: false,
          error:
            'GOOGLE_APPS_SCRIPT_URL belum diatur. Tambahkan di Cloudflare Pages -> Settings -> Environment Variables.',
        },
        503
      );
    }

    // --- MANUAL SYNC CHECK ---
    if (subPath === 'sheets/sync' && method === 'POST') {
      const freshData = await loadFromSheets(sheetsConfig);
      return jsonRes({
        ok: true,
        message: 'Sinkronisasi data dari Google Spreadsheet berhasil.',
        counts: {
          perfumes: freshData.perfumes.length,
          orders: freshData.orders.length,
          transactions: freshData.transactions.length,
          categories: freshData.categories.length,
          reviews: freshData.reviews.length,
          faqs: freshData.faqs.length,
        },
      });
    }

    const db = await loadFromSheets(sheetsConfig);

    // --- BOOTSTRAP ---
    if (subPath === 'bootstrap' && method === 'GET') {
      return jsonRes({
        perfumes: db.perfumes || [],
        orders: db.orders || [],
        transactions: db.transactions || [],
        categories: db.categories || [],
        paymentMethods: db.paymentMethods || [],
        shopSettings: db.settings || DEFAULT_SHOP_SETTINGS,
        sizes: db.sizes || [],
        aromas: db.aromas || [],
        promoSlides: db.promoSlides || [],
        reviews: db.reviews || [],
        faqs: [...(db.faqs || [])].sort((a: any, b: any) => (a.orderIndex || 0) - (b.orderIndex || 0)),
      });
    }

    // --- AUTH ---
    if (subPath === 'auth/login' && method === 'POST') {
      const { email, password, role }: any = await request.json();
      if (!email) return textRes('Email is required', 400);
      const normalizedEmail = email.toLowerCase() === 'admin' ? 'admin@wangik.com' : email.toLowerCase();
      let user = db.users.find((u: any) => String(u.email).toLowerCase() === normalizedEmail);

      if (normalizedEmail === 'admin@wangik.com') {
        if (!user) {
          user = { id: 'usr-admin', name: 'Wangik Admin', email: 'admin@wangik.com', role: 'admin', password: 'admin123' };
          await upsertUserSheets(user, sheetsConfig);
        }
        const expected = user.password || 'admin123';
        if (password !== expected) return textRes('Password Admin salah. Silakan coba lagi.', 401);
        return jsonRes(user);
      }

      if (!user) {
        user = {
          id: `usr-${Date.now()}`,
          name: email.split('@')[0],
          email,
          role: role || 'customer',
          password: password || 'customer123',
        };
        await upsertUserSheets(user, sheetsConfig);
      } else {
        const expected = user.password || 'customer123';
        if (password && password !== expected) return textRes('Password salah. Silakan coba lagi.', 401);
        if (role && user.role !== role) {
          user.role = role;
          await upsertUserSheets(user, sheetsConfig);
        }
      }
      return jsonRes(user);
    }

    if (subPath === 'auth/register' && method === 'POST') {
      const { name, email, password, role }: any = await request.json();
      if (!email || !name) return textRes('Name and Email are required', 400);
      const exists = db.users.find((u: any) => String(u.email).toLowerCase() === email.toLowerCase());
      if (exists) return textRes('User already exists', 400);
      const newUser = {
        id: `usr-${Date.now()}`,
        name,
        email,
        role: role || 'customer',
        password: password || 'customer123',
      };
      await upsertUserSheets(newUser, sheetsConfig);
      return jsonRes(newUser);
    }

    if (subPath === 'auth/forgot-password' && method === 'POST') {
      const { email }: any = await request.json();
      if (!email) return textRes('Email is required', 400);
      const normalizedEmail = email.toLowerCase() === 'admin' ? 'admin@wangik.com' : email.toLowerCase();
      const user = db.users.find((u: any) => String(u.email).toLowerCase() === normalizedEmail);
      if (!user) return textRes('Email tidak terdaftar di sistem Wangik.', 404);

      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      user.otpCode = otp;
      user.otpExpiry = Date.now() + 600000;
      await upsertUserSheets(user, sheetsConfig);

      const htmlBody = `<p>Halo <strong>${user.name}</strong>, kode OTP pemulihan password Wangik Anda adalah: <strong>${otp}</strong> (berlaku 10 menit).</p>`;
      const emailSent = await sendEmailViaSheets(
        user.email,
        `[WANGIK] Kode OTP Pemulihan Password - ${otp}`,
        htmlBody,
        env.SMTP_FROM_NAME || 'Wangik Parfumerie',
        sheetsConfig
      );
      return jsonRes({ success: true, message: 'Kode OTP telah dikirim.', emailSent });
    }

    if (subPath === 'auth/verify-otp' && method === 'POST') {
      const { email, otp }: any = await request.json();
      if (!email || !otp) return textRes('Email and OTP are required', 400);
      const normalizedEmail = email.toLowerCase() === 'admin' ? 'admin@wangik.com' : email.toLowerCase();
      const user = db.users.find((u: any) => String(u.email).toLowerCase() === normalizedEmail);
      if (!user) return textRes('User tidak ditemukan.', 404);
      if (!user.otpCode || String(user.otpCode) !== String(otp)) return textRes('Kode OTP salah atau tidak valid.', 400);
      if (user.otpExpiry && Date.now() > Number(user.otpExpiry)) return textRes('Kode OTP telah kedaluwarsa.', 400);
      return jsonRes({ success: true, message: 'OTP terverifikasi.' });
    }

    if (subPath === 'auth/reset-password' && method === 'POST') {
      const { email, otp, password }: any = await request.json();
      if (!email || !otp || !password) return textRes('Email, OTP, and password are required', 400);
      const normalizedEmail = email.toLowerCase() === 'admin' ? 'admin@wangik.com' : email.toLowerCase();
      const user = db.users.find((u: any) => String(u.email).toLowerCase() === normalizedEmail);
      if (!user) return textRes('User tidak ditemukan.', 404);
      if (!user.otpCode || String(user.otpCode) !== String(otp)) return textRes('Permintaan tidak valid.', 400);
      user.password = password;
      user.otpCode = '';
      user.otpExpiry = '';
      await upsertUserSheets(user, sheetsConfig);
      return jsonRes({ success: true, message: 'Password berhasil diubah. Silakan login kembali.' });
    }

    const resource = segments[0];
    const id = segments[1];

    // --- PERFUMES ---
    if (resource === 'perfumes') {
      if (method === 'GET') return jsonRes(db.perfumes || []);
      if (method === 'POST') {
        const body: any = await request.json();
        const newPerfume = { ...body, id: `p-${Date.now()}`, salesCount: 0, rating: 5.0 };
        await upsertPerfumeSheets(newPerfume, sheetsConfig);
        return jsonRes(newPerfume, 201);
      }
      if (method === 'PUT' && id) {
        const existing = db.perfumes.find((p: any) => p.id === id);
        if (!existing) return textRes('Perfume not found', 404);
        const updated = { ...existing, ...((await request.json()) as Record<string, unknown>) };
        await upsertPerfumeSheets(updated, sheetsConfig);
        return jsonRes(updated);
      }
      if (method === 'DELETE' && id) {
        await deletePerfumeSheets(id, sheetsConfig);
        return jsonRes({ success: true });
      }
    }

    // --- ORDERS ---
    if (resource === 'orders') {
      if (method === 'GET') return jsonRes(db.orders || []);
      if (method === 'POST') {
        const body: any = await request.json();
        const newOrder = {
          ...body,
          id: `WNGK-${new Date().toISOString().split('T')[0].replace(/-/g, '')}-${Math.floor(100 + Math.random() * 900)}`,
          createdAt: new Date().toISOString(),
        };
        const affectedPerfumes: any[] = [];
        const newTransactions: any[] = [];
        (newOrder.items || []).forEach((item: any) => {
          const p = db.perfumes.find((pf: any) => pf.id === item.perfumeId);
          if (p) {
            p.stock = Math.max(0, Number(p.stock || 0) - Number(item.quantity || 1));
            p.salesCount = Number(p.salesCount || 0) + Number(item.quantity || 1);
            affectedPerfumes.push(p);
            newTransactions.push({
              id: `TX-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
              perfumeId: p.id,
              perfumeName: p.name,
              quantity: item.quantity,
              type: 'Keluar',
              notes: `Terjual pada pesanan ${newOrder.id}`,
              createdAt: new Date().toISOString(),
            });
          }
        });
        await insertOrderSheets(newOrder, affectedPerfumes, newTransactions, sheetsConfig);
        return jsonRes(newOrder, 201);
      }
      if (method === 'PUT' && id) {
        const existing = db.orders.find((o: any) => o.id === id);
        if (!existing) return textRes('Order not found', 404);
        const body: any = await request.json();
        if (typeof body.paymentReceipt === 'string' && body.paymentReceipt.startsWith('data:image/')) {
          body.paymentReceipt = await offloadIfLargeBase64(env, body.paymentReceipt, `receipt_${id}`);
        }
        const updated = { ...existing, ...body };
        const rollbackPerfumes: any[] = [];
        const rollbackTransactions: any[] = [];
        if (body.status === 'Dibatalkan' && existing.status !== 'Dibatalkan') {
          (existing.items || []).forEach((item: any) => {
            const p = db.perfumes.find((pf: any) => pf.id === item.perfumeId);
            if (p) {
              p.stock = Number(p.stock || 0) + Number(item.quantity || 1);
              p.salesCount = Math.max(0, Number(p.salesCount || 0) - Number(item.quantity || 1));
              rollbackPerfumes.push(p);
              rollbackTransactions.push({
                id: `TX-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
                perfumeId: p.id,
                perfumeName: p.name,
                quantity: item.quantity,
                type: 'Masuk',
                notes: `Pengembalian stok dari pesanan batal ${id}`,
                createdAt: new Date().toISOString(),
              });
            }
          });
        }
        await updateOrderSheets(updated, rollbackPerfumes, rollbackTransactions, sheetsConfig);
        const becamePaid = body.status === 'Diproses' && existing.status !== 'Diproses';
        const uploadedReceipt = body.paymentReceipt && !existing.paymentReceipt;
        if (becamePaid || uploadedReceipt) {
          const recipients = [env.NOTIFICATION_EMAIL, updated.customerEmail].filter(Boolean) as string[];
          if (recipients.length > 0) {
            await sendEmailViaSheets(
              recipients,
              `[WANGIK] Pesanan #${updated.id} - ${updated.status}`,
              `<p>Halo <strong>${updated.customerName}</strong>, pesanan Anda <strong>${updated.id}</strong> (Rp ${Number(updated.totalAmount || 0).toLocaleString('id-ID')}) kini berstatus <strong>${updated.status}</strong>.</p>`,
              env.SMTP_FROM_NAME || 'Wangik Parfumerie',
              sheetsConfig
            );
          }
        }
        return jsonRes(updated);
      }
      if (method === 'DELETE' && id) {
        await deleteOrderSheets(id, sheetsConfig);
        return jsonRes({ success: true });
      }
    }

    // --- TRANSACTIONS ---
    if (resource === 'transactions') {
      if (method === 'GET') return jsonRes(db.transactions || []);
      if (method === 'POST') {
        const body: any = await request.json();
        const newTx = { ...body, id: `TX-${Date.now()}`, createdAt: new Date().toISOString() };
        const p = db.perfumes.find((pf: any) => pf.id === newTx.perfumeId);
        if (p) {
          p.stock =
            newTx.type === 'Masuk'
              ? Number(p.stock || 0) + Number(newTx.quantity || 0)
              : Math.max(0, Number(p.stock || 0) - Number(newTx.quantity || 0));
        }
        await insertTransactionSheets(newTx, p, sheetsConfig);
        return jsonRes(newTx, 201);
      }
    }

    // --- CATEGORIES ---
    if (resource === 'categories') {
      if (method === 'GET') return jsonRes(db.categories || []);
      if (method === 'POST') {
        const { name }: any = await request.json();
        if (!name) return textRes('Category name is required', 400);
        const capitalized = name.charAt(0).toUpperCase() + name.slice(1);
        const newCat = { id: `cat-${Date.now()}`, name: capitalized };
        await upsertCategorySheets(newCat, sheetsConfig);
        return jsonRes(newCat, 201);
      }
      if (method === 'PUT' && id) {
        const { name }: any = await request.json();
        if (!name) return textRes('Category name is required', 400);
        const updated = { id, name: name.charAt(0).toUpperCase() + name.slice(1) };
        await upsertCategorySheets(updated, sheetsConfig);
        return jsonRes(updated);
      }
      if (method === 'DELETE' && id) {
        await deleteCategorySheets(id, sheetsConfig);
        return jsonRes({ success: true });
      }
    }

    // --- SIZES ---
    if (resource === 'sizes') {
      if (method === 'GET') return jsonRes(db.sizes || []);
      if (method === 'POST') {
        const { name }: any = await request.json();
        if (!name) return textRes('Size name is required', 400);
        const newSize = { id: `sz-${Date.now()}`, name };
        await upsertSizeSheets(newSize, sheetsConfig);
        return jsonRes(newSize, 201);
      }
      if (method === 'PUT' && id) {
        const { name }: any = await request.json();
        if (!name) return textRes('Size name is required', 400);
        const updated = { id, name };
        await upsertSizeSheets(updated, sheetsConfig);
        return jsonRes(updated);
      }
      if (method === 'DELETE' && id) {
        await deleteSizeSheets(id, sheetsConfig);
        return jsonRes({ success: true });
      }
    }

    // --- AROMAS ---
    if (resource === 'aromas') {
      if (method === 'GET') return jsonRes(db.aromas || []);
      if (method === 'POST') {
        const { name, description }: any = await request.json();
        if (!name || !name.trim()) return textRes('Nama aroma wajib diisi', 400);
        const newAroma = {
          id: `arm-${Date.now()}`,
          name: name.trim(),
          description: description ? description.trim() : '',
        };
        await upsertAromaSheets(newAroma, sheetsConfig);
        return jsonRes(newAroma, 201);
      }
      if (method === 'PUT' && id) {
        const existing = db.aromas.find((a: any) => a.id === id);
        if (!existing) return textRes('Aroma tidak ditemukan', 404);
        const { name, description }: any = await request.json();
        const updated = {
          ...existing,
          name: name ? name.trim() : existing.name,
          description: description !== undefined ? description.trim() : existing.description,
        };
        await upsertAromaSheets(updated, sheetsConfig);
        return jsonRes(updated);
      }
      if (method === 'DELETE' && id) {
        await deleteAromaSheets(id, sheetsConfig);
        return jsonRes({ success: true });
      }
    }

    // --- PAYMENT METHODS ---
    if (resource === 'payment-methods') {
      if (method === 'GET') return jsonRes(db.paymentMethods || []);
      if (method === 'POST') {
        const body: any = await request.json();
        const newPm = {
          ...body,
          id: `pay-${Date.now()}`,
          isActive: body.isActive !== undefined ? body.isActive : true,
        };
        await upsertPaymentMethodSheets(newPm, sheetsConfig);
        return jsonRes(newPm, 201);
      }
      if (method === 'PUT' && id) {
        const existing = db.paymentMethods.find((p: any) => p.id === id);
        if (!existing) return textRes('Payment method not found', 404);
        const updated = { ...existing, ...((await request.json()) as Record<string, unknown>) };
        await upsertPaymentMethodSheets(updated, sheetsConfig);
        return jsonRes(updated);
      }
      if (method === 'DELETE' && id) {
        await deletePaymentMethodSheets(id, sheetsConfig);
        return jsonRes({ success: true });
      }
    }

    // --- SETTINGS ---
    if (resource === 'settings') {
      if (method === 'GET') return jsonRes(db.settings || DEFAULT_SHOP_SETTINGS);
      if (method === 'PUT') {
        const incoming: any = await request.json();
        if (typeof incoming.qrisImage === 'string' && incoming.qrisImage.startsWith('data:image/')) {
          incoming.qrisImage = await offloadIfLargeBase64(env, incoming.qrisImage, 'qris_merchant');
        }
        const updated = { ...(db.settings || DEFAULT_SHOP_SETTINGS), ...incoming };
        await upsertShopSettingsSheets(updated, sheetsConfig);
        return jsonRes(updated);
      }
    }

    // --- PROMO SLIDES ---
    if (resource === 'promo-slides') {
      if (method === 'GET') return jsonRes(db.promoSlides || []);
      if (method === 'POST') {
        const body: any = await request.json();
        const newSlide = { ...body, id: `slide-${Date.now()}` };
        await upsertPromoSlideSheets(newSlide, sheetsConfig);
        return jsonRes(newSlide, 201);
      }
      if (method === 'PUT' && id) {
        const existing = db.promoSlides.find((s: any) => s.id === id);
        if (!existing) return textRes('Promo slide not found', 404);
        const updated = { ...existing, ...((await request.json()) as Record<string, unknown>) };
        await upsertPromoSlideSheets(updated, sheetsConfig);
        return jsonRes(updated);
      }
      if (method === 'DELETE' && id) {
        await deletePromoSlideSheets(id, sheetsConfig);
        return jsonRes({ success: true });
      }
    }

    // --- FAQS ---
    if (resource === 'faqs') {
      if (method === 'GET') {
        return jsonRes(
          [...(db.faqs || [])].sort((a: any, b: any) => (a.orderIndex || 0) - (b.orderIndex || 0))
        );
      }
      if (method === 'POST') {
        const { question, answer, orderIndex }: any = await request.json();
        if (!question || !answer) return textRes('Question and Answer are required', 400);
        const newFaq = {
          id: `faq-${Date.now()}`,
          question,
          answer,
          orderIndex: Number(orderIndex) || (db.faqs || []).length + 1,
        };
        await upsertFaqSheets(newFaq, sheetsConfig);
        return jsonRes(newFaq, 201);
      }
      if (method === 'PUT' && id) {
        const existing = db.faqs.find((f: any) => f.id === id);
        if (!existing) return textRes('FAQ not found', 404);
        const body: any = await request.json();
        const updated = {
          ...existing,
          question: body.question !== undefined ? body.question : existing.question,
          answer: body.answer !== undefined ? body.answer : existing.answer,
          orderIndex: body.orderIndex !== undefined ? Number(body.orderIndex) : existing.orderIndex,
        };
        await upsertFaqSheets(updated, sheetsConfig);
        return jsonRes(updated);
      }
      if (method === 'DELETE' && id) {
        await deleteFaqSheets(id, sheetsConfig);
        return jsonRes({ success: true });
      }
    }

    // --- REVIEWS ---
    if (resource === 'reviews') {
      if (method === 'GET') {
        if (id) {
          return jsonRes((db.reviews || []).filter((r: any) => r.perfumeId === id));
        }
        return jsonRes(db.reviews || []);
      }
      if (method === 'POST') {
        const body: any = await request.json();
        if (!body.customerName || !body.rating) {
          return jsonRes({ error: 'Nama konsumen dan rating wajib diisi' }, 400);
        }
        const newReview = {
          id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          orderId: body.orderId || `MANUAL-${Date.now().toString().slice(-6)}`,
          perfumeId: body.perfumeId || 'general',
          customerName: body.customerName.trim(),
          customerEmail:
            body.customerEmail?.trim() ||
            `${body.customerName.toLowerCase().replace(/[^a-z0-9]/g, '') || 'konsumen'}@wangik.id`,
          rating: Math.max(1, Math.min(5, Number(body.rating) || 5)),
          comment: body.comment ? body.comment.trim() : '',
          location: body.location?.trim() || 'Verified Buyer',
          createdAt: new Date().toISOString(),
        };
        const allReviews = [newReview, ...(db.reviews || [])];
        let affectedPerfume: any = undefined;
        if (newReview.perfumeId !== 'general') {
          const p = db.perfumes.find((pf: any) => pf.id === newReview.perfumeId);
          if (p) {
            const pReviews = allReviews.filter((r: any) => r.perfumeId === p.id);
            const total = pReviews.reduce((s: number, r: any) => s + Number(r.rating || 0), 0);
            p.rating = Number((total / pReviews.length).toFixed(1));
            affectedPerfume = p;
          }
        }
        await upsertReviewSheets(newReview, affectedPerfume, sheetsConfig);
        return jsonRes(newReview, 201);
      }
      if (method === 'PUT' && id) {
        const existing = (db.reviews || []).find((r: any) => r.id === id);
        if (!existing) return jsonRes({ error: 'Ulasan tidak ditemukan' }, 404);
        const body: any = await request.json();
        const updated = { ...existing, ...body };
        await upsertReviewSheets(updated, undefined, sheetsConfig);
        return jsonRes(updated);
      }
      if (method === 'DELETE' && id) {
        await deleteReviewSheets(id, undefined, sheetsConfig);
        return jsonRes({ success: true, message: 'Ulasan berhasil dihapus' });
      }
    }

    // --- QRIS WEBHOOK ---
    if (subPath === 'qris/webhook' && method === 'POST') {
      const payload: any = await request.json().catch(() => ({}));
      const rawString = JSON.stringify(payload);
      let order = (db.orders || []).find(
        (o: any) => rawString.includes(o.id)
      );
      if (!order) {
        const pending = (db.orders || []).filter((o: any) => o.status === 'Pending');
        for (const candidate of pending) {
          const amt = Number(candidate.totalAmount || 0);
          if (amt < 1000) continue;
          const amtStr = String(amt);
          const dotFmt = amtStr.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
          const commaFmt = amtStr.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
          if (rawString.includes(amtStr) || rawString.includes(dotFmt) || rawString.includes(commaFmt)) {
            order = candidate;
            break;
          }
        }
      }
      if (!order) {
        return jsonRes({ status: 'error', message: 'Order tidak ditemukan pada payload.' }, 400);
      }
      if (order.status !== 'Diproses' && order.status !== 'Selesai') {
        order.status = 'Diproses';
        order.paymentDetails = {
          ...(order.paymentDetails || {}),
          webhookReceived: true,
          paidAt: new Date().toISOString(),
        };
        await updateOrderSheets(order, [], [], sheetsConfig);
      }
      return jsonRes({
        status: 'success',
        order: { id: order.id, totalAmount: order.totalAmount, status: order.status },
      });
    }

    return jsonRes({ error: `Endpoint /api/${subPath} tidak ditemukan.` }, 404);
  } catch (err: any) {
    return jsonRes(
      { ok: false, error: err?.message || 'Terjadi kesalahan pada server API.' },
      500
    );
  }
}
