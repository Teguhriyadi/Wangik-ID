// Optimize for cPanel / CloudLinux LVE: reduce libuv worker thread pool from default 4 to 1 to minimize Number of Processes (NPROC)
process.env.UV_THREADPOOL_SIZE = process.env.UV_THREADPOOL_SIZE || '1';

import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import {
  isSheetsEnabled,
  checkSheetsHealth,
  loadFromSheets,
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
  sendEmailViaSheets
} from './sheetsDb';

// Load environment variables from .env (secrets stay strictly in environment variables)
dotenv.config();

// Initialize S3 Client for image uploads
const s3Client = new S3Client({
  endpoint: process.env.SATSETSOLUTION_ENDPOINT || 'https://nos.wjv-1.neo.id',
  region: process.env.SATSETSOLUTION_DEFAULT_REGION || 'wjv-1',
  credentials: {
    accessKeyId: process.env.SATSETSOLUTION_ACCESS_KEY || '',
    secretAccessKey: process.env.SATSETSOLUTION_SECRET_KEY || ''
  },
  forcePathStyle: true,
});

const app = express();
const PORT = 3000;

app.disable('x-powered-by');
app.use(express.json({ limit: '10mb' }));

// Initial database schema structure with empty datasets (Google Sheets via Apps Script is the primary persistence source)
const INITIAL_DATABASE = {
  users: [
    { id: 'usr-admin', name: 'Wangik Admin', email: 'admin@wangik.com', role: 'admin' }
  ],
  perfumes: [],
  orders: [],
  transactions: [],
  categories: [
    { id: 'cat-1', name: 'Woody' },
    { id: 'cat-2', name: 'Floral' },
    { id: 'cat-3', name: 'Fresh' },
    { id: 'cat-4', name: 'Oriental' },
    { id: 'cat-5', name: 'Citrus' },
    { id: 'cat-6', name: 'Sweet' }
  ],
  paymentMethods: [
    { id: 'pay-8', name: 'QRIS', type: 'ewallet', isActive: true, accountNumber: 'Scan QRIS', accountName: 'Wangik Haute Parfumerie', logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/a/a2/Logo_QRIS.svg' },
    { id: 'pay-1', name: 'BCA', type: 'bank', isActive: true, accountNumber: '8720192831', accountName: 'Wangik Haute Parfumerie', logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/5/5c/Bank_Central_Asia.svg' },
    { id: 'pay-2', name: 'Mandiri', type: 'bank', isActive: true, accountNumber: '123000987112', accountName: 'Wangik Haute Parfumerie', logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/a/ad/Bank_Mandiri_logo_2016.svg' },
    { id: 'pay-3', name: 'BNI', type: 'bank', isActive: true, accountNumber: '900234123321', accountName: 'Wangik Haute Parfumerie', logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/5/5e/BNI_logo.svg' },
    { id: 'pay-4', name: 'GoPay', type: 'ewallet', isActive: true, accountNumber: '+62 858-6426-5223', accountName: 'Wangik E-Wallet Hub', logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/8/86/Gopay_logo.svg' },
    { id: 'pay-5', name: 'OVO', type: 'ewallet', isActive: true, accountNumber: '+62 858-6426-5223', accountName: 'Wangik E-Wallet Hub', logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/e/eb/Logo_OVO.svg' },
    { id: 'pay-6', name: 'Dana', type: 'ewallet', isActive: true, accountNumber: '+62 858-6426-5223', accountName: 'Wangik E-Wallet Hub', logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/7/72/Logo_dana_blue.svg' },
    { id: 'pay-7', name: 'ShopeePay', type: 'ewallet', isActive: false, accountNumber: '+62 858-6426-5223', accountName: 'Wangik E-Wallet Hub', logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/a/a2/ShopeePay_logo.svg' }
  ],
  settings: {
    shopName: "Wangik",
    shopDescription: "Reseller parfum dengan pilihan aroma berkualitas untuk menemani setiap aktivitas kamu.\n\nTemukan wangi favoritmu bersama kami.",
    operationalHours: "Setiap Hari, 09:00 - 21:00 WIB",
    qrisImage: "",
    qrisPayload: "00020101021126450015CO.QRIS.WYD01010115ID10264963431400203A015204592653033605802ID5923TEGUH R DIGITAL KREATIF6007CIREBON6304B5D1",
    qrisMerchantName: "TEGUH R DIGITAL KREATIF",
    qrisNmid: "ID1026496343140",
    logoUrl: "https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&q=80&w=200",
    address: "Ruko Chelsea No. 8, Cirebon Super Block (CSB Mall), Jl. Dr. Cipto Mangunkusumo, Pekiringan, Kec. Kesambi, Kota Cirebon, Jawa Barat 45131",
    phone: "+62 858-6426-5223",
    codMaxDistance: 15,
    storeLatitude: -6.7250,
    storeLongitude: 108.5440
  },
  sizes: [],
  aromas: [],
  promoSlides: [],
  reviews: [],
  faqs: []
};

// Global cached memory database instance
let globalCachedDB: any = null;
const DB_CACHE_FILE = path.join(process.cwd(), 'database_cache.json');

// Database Helper functions
function getDB() {
  if (!globalCachedDB) {
    if (fs.existsSync(DB_CACHE_FILE)) {
      try {
        const fileData = fs.readFileSync(DB_CACHE_FILE, 'utf-8');
        globalCachedDB = JSON.parse(fileData);
      } catch (e) {
        console.error('Error reading database_cache.json, using INITIAL_DATABASE:', e);
        globalCachedDB = { ...INITIAL_DATABASE };
      }
    } else {
      globalCachedDB = { ...INITIAL_DATABASE };
    }
  }
  return globalCachedDB;
}

// --- SMTP EMAIL SHARED SINGLETON TRANSPORTER ---
// Reuses single connection pool and prevents spawning socket threads
let cachedTransporter: nodemailer.Transporter | null = null;
let lastTransporterConfig = '';

function getMailTransporter(host: string, port: number, user?: string, pass?: string): nodemailer.Transporter | null {
  if (!user || !pass) return null;
  const currentConfigKey = `${host}:${port}:${user}:${pass}`;
  if (!cachedTransporter || lastTransporterConfig !== currentConfigKey) {
    cachedTransporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
      pool: true,
      maxConnections: 1,
      maxMessages: 100
    });
    lastTransporterConfig = currentConfigKey;
  }
  return cachedTransporter;
}

function saveDB(data: any) {
  globalCachedDB = data;
  try {
    fs.writeFileSync(DB_CACHE_FILE, JSON.stringify(data, null, 2), 'utf-8');
  } catch (e) {
    console.error('Failed to write database_cache.json to disk:', e);
  }
}

// Helper: upload base64 image to S3 Neo Storage (keeps Google Sheets cells well under 50k char limit)
async function uploadBase64ImageToS3(image: string, filenamePrefix = 'asset'): Promise<string> {
  const accessKey = process.env.SATSETSOLUTION_ACCESS_KEY;
  const secretKey = process.env.SATSETSOLUTION_SECRET_KEY;
  const bucketName = process.env.SATSETSOLUTION_BUCKET || 'image-storage';
  const endpoint = process.env.SATSETSOLUTION_ENDPOINT || 'https://nos.wjv-1.neo.id';

  if (!accessKey || !secretKey) {
    throw new Error('S3 configuration is missing. Please configure SATSETSOLUTION_ACCESS_KEY and SATSETSOLUTION_SECRET_KEY in your environment.');
  }

  const match = image.match(/^data:([^;]+);base64,(.+)$/);
  let buffer: Buffer;
  let contentType: string;
  if (match) {
    contentType = match[1];
    buffer = Buffer.from(match[2], 'base64');
  } else {
    contentType = 'image/jpeg';
    buffer = Buffer.from(image, 'base64');
  }

  const ext = (contentType.split('/')[1] || 'jpg').replace(/[^a-z0-9]/gi, '');
  const cleanFilename = `${filenamePrefix.toLowerCase().replace(/[^a-z0-9._-]/g, '_')}_${Date.now()}.${ext}`;
  const key = `uploads/${cleanFilename}`;

  try {
    await s3Client.send(
      new PutObjectCommand({
        Bucket: bucketName,
        Key: key,
        Body: buffer,
        ContentType: contentType,
        ACL: 'public-read',
      })
    );
  } catch {
    await s3Client.send(
      new PutObjectCommand({
        Bucket: bucketName,
        Key: key,
        Body: buffer,
        ContentType: contentType,
      })
    );
  }

  const cleanEndpoint = endpoint.endsWith('/') ? endpoint.slice(0, -1) : endpoint;
  return `${cleanEndpoint}/${bucketName}/${key}`;
}

async function offloadLargeBase64IfPossible(value: unknown, prefix: string): Promise<string | undefined> {
  if (typeof value !== 'string') return undefined;
  if (!value.startsWith('data:image/') || value.length < 40000) return value;
  if (!process.env.SATSETSOLUTION_ACCESS_KEY || !process.env.SATSETSOLUTION_SECRET_KEY) {
    return value;
  }
  try {
    return await uploadBase64ImageToS3(value, prefix);
  } catch (err) {
    console.warn(`[S3 Offload] Gagal offload ${prefix} ke S3, menggunakan nilai asli:`, err);
    return value;
  }
}

// --- HEALTH & PROCESS MONITORING ENDPOINT ---
app.get('/api/health', async (_req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const sheetsConfigured = isSheetsEnabled();
  const sheetsHealth = sheetsConfigured
    ? await checkSheetsHealth()
    : { connected: false, error: 'GOOGLE_APPS_SCRIPT_URL belum diatur.' };

  res.json({
    status: 'ok',
    storageEngine: 'Google Sheets (Apps Script)',
    sheetsConfigured,
    sheetsConnected: sheetsHealth.connected,
    spreadsheetName: sheetsHealth.spreadsheetName || null,
    sheetCounts: sheetsHealth.counts || null,
    sheetsError: sheetsHealth.connected ? null : sheetsHealth.error,
    s3Configured: !!(process.env.SATSETSOLUTION_ACCESS_KEY && process.env.SATSETSOLUTION_SECRET_KEY),
    uptime: Math.floor(process.uptime()),
    memory: Math.round(process.memoryUsage().rss / 1024 / 1024) + 'MB'
  });
});

// --- MANUAL SYNC FROM GOOGLE SPREADSHEET ---
app.post('/api/sheets/sync', async (_req, res) => {
  if (!isSheetsEnabled()) {
    return res.status(400).json({
      ok: false,
      error: 'GOOGLE_APPS_SCRIPT_URL belum dikonfigurasi di environment variables.'
    });
  }
  try {
    const freshData = await loadFromSheets();
    saveDB(freshData);
    res.json({
      ok: true,
      message: 'Sinkronisasi data dari Google Spreadsheet berhasil.',
      counts: {
        perfumes: freshData.perfumes.length,
        orders: freshData.orders.length,
        transactions: freshData.transactions.length,
        categories: freshData.categories.length,
        reviews: freshData.reviews.length,
        faqs: freshData.faqs.length
      }
    });
  } catch (err: any) {
    res.status(502).json({
      ok: false,
      error: err?.message || 'Gagal menyinkronkan data dari Google Spreadsheet.'
    });
  }
});

// --- UNIFIED BOOTSTRAP ENDPOINT (1 Single Fast Request Instead of 11 Concurrent Calls) ---
app.get('/api/bootstrap', (_req, res) => {
  const db = getDB();
  res.json({
    perfumes: db.perfumes || [],
    orders: db.orders || [],
    transactions: db.transactions || [],
    categories: db.categories || [],
    paymentMethods: db.paymentMethods || [],
    shopSettings: db.settings || db.shopSettings || {
      shopName: "Wangik",
      shopDescription: "Reseller parfum dengan pilihan aroma berkualitas untuk menemani setiap aktivitas kamu.\n\nTemukan wangi favoritmu bersama kami.",
      operationalHours: "Setiap Hari, 09:00 - 21:00 WIB",
      phone: "+62 858-6426-5223",
      qrisImage: ""
    },
    sizes: db.sizes || [],
    aromas: db.aromas || [],
    promoSlides: db.promoSlides || [],
    reviews: db.reviews || [],
    faqs: [...(db.faqs || [])].sort((a: any, b: any) => (a.orderIndex || 0) - (b.orderIndex || 0)),
  });
});

// --- FAQ MASTER ENDPOINTS ---
app.get('/api/faqs', (_req, res) => {
  const db = getDB();
  const sortedFaqs = [...(db.faqs || [])].sort((a: any, b: any) => (a.orderIndex || 0) - (b.orderIndex || 0));
  res.json(sortedFaqs);
});

app.post('/api/faqs', (req, res) => {
  const db = getDB();
  if (!db.faqs) db.faqs = [];
  const { question, answer, orderIndex } = req.body;
  if (!question || !answer) {
    return res.status(400).send('Question and Answer are required');
  }
  const newFaq = {
    id: `faq-${Date.now()}`,
    question,
    answer,
    orderIndex: Number(orderIndex) || (db.faqs.length + 1)
  };
  db.faqs.push(newFaq);
  saveDB(db);
  upsertFaqSheets(newFaq);
  res.status(201).json(newFaq);
});

app.put('/api/faqs/:id', (req, res) => {
  const db = getDB();
  if (!db.faqs) db.faqs = [];
  const index = db.faqs.findIndex((f: any) => f.id === req.params.id);
  if (index === -1) {
    return res.status(404).send('FAQ not found');
  }
  const { question, answer, orderIndex } = req.body;
  db.faqs[index] = {
    ...db.faqs[index],
    question: question !== undefined ? question : db.faqs[index].question,
    answer: answer !== undefined ? answer : db.faqs[index].answer,
    orderIndex: orderIndex !== undefined ? Number(orderIndex) : db.faqs[index].orderIndex
  };
  saveDB(db);
  upsertFaqSheets(db.faqs[index]);
  res.json(db.faqs[index]);
});

app.delete('/api/faqs/:id', (req, res) => {
  const db = getDB();
  if (!db.faqs) db.faqs = [];
  db.faqs = db.faqs.filter((f: any) => f.id !== req.params.id);
  saveDB(db);
  deleteFaqSheets(req.params.id);
  res.json({ success: true });
});

// ==================== API ROUTES ====================

// --- AUTHENTICATION ---
app.post('/api/auth/login', (req, res) => {
  const { email, password, role } = req.body;
  if (!email) {
    return res.status(400).send('Email is required');
  }

  const db = getDB();
  const normalizedEmail = email.toLowerCase() === 'admin' ? 'admin@wangik.com' : email.toLowerCase();
  let user = db.users.find((u: any) => u.email.toLowerCase() === normalizedEmail);

  // Default admin credentials
  if (normalizedEmail === 'admin@wangik.com') {
    if (!user) {
      user = { id: 'usr-admin', name: 'Wangik Admin', email: 'admin@wangik.com', role: 'admin', password: 'admin123' };
      db.users.push(user);
      saveDB(db);
      upsertUserSheets(user);
    }
    const expectedPassword = user.password || 'admin123';
    if (password !== expectedPassword) {
      return res.status(401).send('Password Admin salah. Silakan coba lagi.');
    }
    return res.json(user);
  }

  if (!user) {
    // Auto-register during login for frictionless prototyping
    user = {
      id: `usr-${Date.now()}`,
      name: email.split('@')[0],
      email: email,
      role: role || 'customer',
      password: password || 'customer123' // Default password for new users
    };
    db.users.push(user);
    saveDB(db);
    upsertUserSheets(user);
  } else {
    // If user exists and has a password, verify it
    const expectedPassword = user.password || 'customer123'; // Default to customer123 if not set
    if (password && password !== expectedPassword) {
      return res.status(401).send('Password salah. Silakan coba lagi.');
    }
    if (role && user.role !== role) {
      user.role = role;
      saveDB(db);
      upsertUserSheets(user);
    }
  }

  res.json(user);
});

app.post('/api/auth/register', (req, res) => {
  const { name, email, password, role } = req.body;
  if (!email || !name) {
    return res.status(400).send('Name and Email are required');
  }

  const db = getDB();
  const exists = db.users.find((u: any) => u.email.toLowerCase() === email.toLowerCase());
  if (exists) {
    return res.status(400).send('User already exists');
  }

  const newUser = {
    id: `usr-${Date.now()}`,
    name,
    email,
    role: role || 'customer',
    password: password || 'customer123' // Default to customer123 if not set
  };

  db.users.push(newUser);
  saveDB(db);
  upsertUserSheets(newUser);
  res.json(newUser);
});

app.post('/api/auth/forgot-password', async (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).send('Email is required');
  }

  const db = getDB();
  const normalizedEmail = email.toLowerCase() === 'admin' ? 'admin@wangik.com' : email.toLowerCase();
  const user = db.users.find((u: any) => u.email.toLowerCase() === normalizedEmail);

  if (!user) {
    return res.status(404).send('Email tidak terdaftar di sistem Wangik.');
  }

  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  user.otpCode = otp;
  user.otpExpiry = Date.now() + 600000; // 10 minutes
  saveDB(db);
  upsertUserSheets(user);

  // Try sending email
  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = parseInt(process.env.SMTP_PORT || '587');
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASSWORD;
  const fromName = process.env.SMTP_FROM_NAME || 'Wangik Haute Parfumerie';
  const fromEmail = process.env.SMTP_FROM_EMAIL || 'noreply@wangik.com';

  const htmlContent = `
    <div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e0e0e0; padding: 30px; color: #333333; background-color: #fdfbf7;">
      <div style="text-align: center; border-bottom: 2px solid #D4AF37; padding-bottom: 15px; margin-bottom: 25px;">
        <h1 style="color: #171717; margin: 0; font-family: Georgia, serif; font-size: 26px; letter-spacing: 2px;">WANGIK HAUTE PARFUMERIE</h1>
        <p style="font-size: 11px; text-transform: uppercase; color: #D4AF37; margin: 5px 0 0 0; letter-spacing: 2px; font-weight: bold;">Keamanan Akun & Pemulihan Password</p>
      </div>
      
      <p style="font-size: 14px; line-height: 1.6;">Halo <strong>${user.name}</strong>,</p>
      <p style="font-size: 14px; line-height: 1.6;">Kami menerima permintaan untuk menyetel ulang password akun Wangik Anda. Gunakan kode verifikasi (OTP) sekali pakai berikut untuk melanjutkan:</p>
      
      <div style="text-align: center; margin: 30px 0; padding: 20px; background-color: #171717; border-left: 4px solid #D4AF37;">
        <span style="font-family: 'Courier New', monospace; font-size: 36px; font-weight: bold; color: #D4AF37; letter-spacing: 6px;">${otp}</span>
        <p style="color: #a3a3a3; font-size: 11px; margin: 8px 0 0 0; text-transform: uppercase; tracking: 1px;">Kode ini berlaku selama 10 menit</p>
      </div>
      
      <p style="font-size: 12px; line-height: 1.6; color: #737373;">Jika Anda tidak merasa mengajukan perubahan ini, harap abaikan email ini atau hubungi layanan pelanggan kami segera untuk memastikan keamanan akun Anda.</p>
      
      <p style="font-size: 11px; color: #a3a3a3; text-align: center; margin-top: 40px; border-top: 1px solid #e5e5e5; padding-top: 20px;">
        Wangik Haute Parfumerie &bull; Cirebon<br>
        Ini adalah email otomatis sistem. Harap tidak membalas email ini secara langsung.
      </p>
    </div>
  `;

  let emailSent = false;
  if (smtpUser && smtpPass) {
    try {
      const transporter = getMailTransporter(host, port, smtpUser, smtpPass);
      if (transporter) {
        await transporter.sendMail({
          from: `"${fromName}" <${fromEmail}>`,
          to: user.email,
          subject: `[WANGIK] Kode OTP Pemulihan Password - ${otp}`,
          html: htmlContent
        });
        emailSent = true;
      }
    } catch (error) {
      console.error(`[Email System OTP ERROR] Failed to send OTP email:`, error);
    }
  } else if (isSheetsEnabled()) {
    emailSent = await sendEmailViaSheets(
      user.email,
      `[WANGIK] Kode OTP Pemulihan Password - ${otp}`,
      htmlContent,
      fromName
    );
  }

  res.json({
    success: true,
    message: 'Kode OTP telah dikirim.',
    emailSent,
    demoOtp: otp // Send back OTP for frictionless testing in demo environments
  });
});

app.post('/api/auth/verify-otp', (req, res) => {
  const { email, otp } = req.body;
  if (!email || !otp) {
    return res.status(400).send('Email and OTP are required');
  }

  const db = getDB();
  const normalizedEmail = email.toLowerCase() === 'admin' ? 'admin@wangik.com' : email.toLowerCase();
  const user = db.users.find((u: any) => u.email.toLowerCase() === normalizedEmail);

  if (!user) {
    return res.status(404).send('User tidak ditemukan.');
  }

  if (!user.otpCode || user.otpCode !== otp) {
    return res.status(400).send('Kode OTP salah atau tidak valid.');
  }

  if (user.otpExpiry && Date.now() > user.otpExpiry) {
    return res.status(400).send('Kode OTP telah kedaluwarsa.');
  }

  res.json({ success: true, message: 'OTP terverifikasi.' });
});

app.post('/api/auth/reset-password', (req, res) => {
  const { email, otp, password } = req.body;
  if (!email || !otp || !password) {
    return res.status(400).send('Email, OTP, and password are required');
  }

  const db = getDB();
  const normalizedEmail = email.toLowerCase() === 'admin' ? 'admin@wangik.com' : email.toLowerCase();
  const user = db.users.find((u: any) => u.email.toLowerCase() === normalizedEmail);

  if (!user) {
    return res.status(404).send('User tidak ditemukan.');
  }

  if (!user.otpCode || user.otpCode !== otp) {
    return res.status(400).send('Permintaan tidak valid.');
  }

  user.password = password;
  delete user.otpCode;
  delete user.otpExpiry;
  saveDB(db);
  upsertUserSheets(user);

  res.json({ success: true, message: 'Password berhasil diubah. Silakan login kembali.' });
});

// --- PERFUMES ---
app.get('/api/perfumes', (_req, res) => {
  const db = getDB();
  res.json(db.perfumes);
});

app.post('/api/perfumes', (req, res) => {
  const db = getDB();
  const newPerfume = {
    ...req.body,
    id: `p-${Date.now()}`,
    salesCount: 0,
    rating: 5.0
  };
  db.perfumes.push(newPerfume);
  saveDB(db);
  upsertPerfumeSheets(newPerfume);
  res.status(201).json(newPerfume);
});

app.put('/api/perfumes/:id', (req, res) => {
  const db = getDB();
  const index = db.perfumes.findIndex((p: any) => p.id === req.params.id);
  if (index === -1) {
    return res.status(404).send('Perfume not found');
  }
  db.perfumes[index] = { ...db.perfumes[index], ...req.body };
  saveDB(db);
  upsertPerfumeSheets(db.perfumes[index]);
  res.json(db.perfumes[index]);
});

app.delete('/api/perfumes/:id', (req, res) => {
  const db = getDB();
  db.perfumes = db.perfumes.filter((p: any) => p.id !== req.params.id);
  saveDB(db);
  deletePerfumeSheets(req.params.id);
  res.json({ success: true });
});

// --- SMTP EMAIL SENDING HELPER ---
async function sendOrderEmail(order: any) {
  const recipient = process.env.NOTIFICATION_EMAIL || 'ilham.teguh55@gmail.com';
  
  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = parseInt(process.env.SMTP_PORT || '587');
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASSWORD;
  const fromName = process.env.SMTP_FROM_NAME || 'Wangik Haute Parfumerie';
  const fromEmail = process.env.SMTP_FROM_EMAIL || 'noreply@wangik.com';

  console.log(`[Email System] Menyiapkan email otomatis untuk order ${order.id} ke ${recipient}`);

  const itemsHtml = order.items.map((item: any) => `
    <tr>
      <td style="padding: 10px; border-bottom: 1px solid #eeeeee;">
        <strong>${item.brand} - ${item.name}</strong><br>
        <span style="font-size: 11px; color: #666666;">Ukuran: ${item.selectedSize}</span>
      </td>
      <td style="padding: 10px; border-bottom: 1px solid #eeeeee; text-align: center;">${item.quantity}x</td>
      <td style="padding: 10px; border-bottom: 1px solid #eeeeee; text-align: right;">Rp ${item.price.toLocaleString('id-ID')}</td>
    </tr>
  `).join('');

  const htmlContent = `
    <div style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #e0e0e0; padding: 20px; color: #333333;">
      <div style="text-align: center; border-bottom: 2px solid #e5c158; padding-bottom: 15px; margin-bottom: 20px;">
        <h1 style="color: #171717; margin: 0; font-family: Georgia, serif; font-size: 24px; letter-spacing: 1px;">WANGIK HAUTE PARFUMERIE</h1>
        <p style="font-size: 11px; text-transform: uppercase; color: #e5c158; margin: 5px 0 0 0; letter-spacing: 2px; font-weight: bold;">Pembayaran Berhasil / Pesanan Baru</p>
      </div>
      
      <p>Halo <strong>${order.customerName}</strong> (dan Tim Wangik Admin),</p>
      <p>Pembayaran atau bukti transfer untuk pesanan Anda telah berhasil kami terima. Pesanan Anda kini sedang diproses untuk pengiriman oleh tim kami.</p>
      
      <div style="background-color: #f9f9f9; padding: 15px; border-left: 4px solid #171717; margin-bottom: 20px;">
        <table style="width: 100%; font-size: 13px;">
          <tr>
            <td style="padding: 3px 0;"><strong>ID Pesanan:</strong></td>
            <td style="padding: 3px 0; font-family: monospace; font-weight: bold; color: #10b981;">${order.id}</td>
          </tr>
          <tr>
            <td style="padding: 3px 0;"><strong>Tanggal:</strong></td>
            <td style="padding: 3px 0;">${new Date(order.createdAt).toLocaleString('id-ID')}</td>
          </tr>
          <tr>
            <td style="padding: 3px 0;"><strong>Status:</strong></td>
            <td style="padding: 3px 0;"><span style="background-color: #d1fae5; color: #065f46; padding: 2px 6px; font-size: 11px; font-weight: bold; text-transform: uppercase;">${order.status}</span></td>
          </tr>
          <tr>
            <td style="padding: 3px 0;"><strong>Metode Bayar:</strong></td>
            <td style="padding: 3px 0;">${order.paymentMethod}</td>
          </tr>
        </table>
      </div>
      
      <h3 style="border-bottom: 1px solid #171717; padding-bottom: 5px; font-size: 14px; text-transform: uppercase;">Daftar Item</h3>
      <table style="width: 100%; border-collapse: collapse; font-size: 13px; margin-bottom: 20px;">
        <thead>
          <tr style="background-color: #f5f5f5;">
            <th style="padding: 8px; text-align: left; border-bottom: 2px solid #dddddd;">Produk</th>
            <th style="padding: 8px; text-align: center; border-bottom: 2px solid #dddddd;">Jumlah</th>
            <th style="padding: 8px; text-align: right; border-bottom: 2px solid #dddddd;">Subtotal</th>
          </tr>
        </thead>
        <tbody>
          ${itemsHtml}
          <tr>
            <td colspan="2" style="padding: 10px; text-align: right; font-weight: bold;">Kode Unik Verifikasi:</td>
            <td style="padding: 10px; text-align: right; font-family: monospace;">+Rp ${order.uniqueCode || 0}</td>
          </tr>
          <tr style="background-color: #fafafa;">
            <td colspan="2" style="padding: 10px; text-align: right; font-size: 14px; font-weight: bold; color: #171717;">TOTAL BAYAR:</td>
            <td style="padding: 10px; text-align: right; font-size: 16px; font-weight: bold; color: #10b981; border-top: 2px solid #171717;">Rp ${(order.totalAmount + (order.uniqueCode || 0)).toLocaleString('id-ID')}</td>
          </tr>
        </tbody>
      </table>
      
      <p style="font-size: 12px; color: #888888; text-align: center; margin-top: 30px; border-top: 1px solid #eeeeee; padding-top: 15px;">
        Wangik Haute Parfumerie &bull; Kemang, Jakarta Selatan<br>
        Ini adalah email otomatis sistem. Harap tidak membalas email ini secara langsung.
      </p>
    </div>
  `;

  if (!user || !pass) {
    if (isSheetsEnabled()) {
      await sendEmailViaSheets(
        [recipient, order.customerEmail].filter(Boolean),
        `[WANGIK] Pembayaran Berhasil / Pesanan #${order.id}`,
        htmlContent,
        fromName
      );
    }
    return;
  }

  try {
    const transporter = getMailTransporter(host, port, user, pass);
    if (transporter) {
      await transporter.sendMail({
        from: `"${fromName}" <${fromEmail}>`,
        to: [recipient, order.customerEmail],
        subject: `[WANGIK] Pembayaran Berhasil / Pesanan #${order.id}`,
        html: htmlContent
      });
      console.log(`[Email System SUCCESS] Email pembayaran pesanan #${order.id} berhasil terkirim ke ${recipient} dan ${order.customerEmail}`);
    }
  } catch (error) {
    console.error(`[Email System ERROR] Gagal mengirim email menggunakan SMTP:`, error);
  }
}

// --- ORDERS ---
app.get('/api/orders', (_req, res) => {
  const db = getDB();
  res.json(db.orders);
});

app.post('/api/orders', (req, res) => {
  const db = getDB();
  const newOrder = {
    ...req.body,
    id: `WNGK-${new Date().toISOString().split('T')[0].replace(/-/g, '')}-${Math.floor(100 + Math.random() * 900)}`,
    createdAt: new Date().toISOString()
  };
  
  db.orders.push(newOrder);

  const affectedPerfumes: any[] = [];
  const newTransactions: any[] = [];

  // Update Stock & Register Mutation log automatically on database for each items
  newOrder.items.forEach((item: any) => {
    const perfume = db.perfumes.find((p: any) => p.id === item.perfumeId);
    if (perfume) {
      perfume.stock = Math.max(0, perfume.stock - item.quantity);
      perfume.salesCount += item.quantity;
      affectedPerfumes.push(perfume);
      
      // Auto mutation log
      const tx = {
        id: `TX-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
        perfumeId: perfume.id,
        perfumeName: perfume.name,
        quantity: item.quantity,
        type: 'Keluar',
        notes: `Terjual pada pesanan ${newOrder.id}`,
        createdAt: new Date().toISOString()
      };
      db.transactions.push(tx);
      newTransactions.push(tx);
    }
  });

  saveDB(db);
  insertOrderSheets(newOrder, affectedPerfumes, newTransactions);

  res.status(201).json(newOrder);
});

app.put('/api/orders/:id', async (req, res) => {
  const db = getDB();
  const index = db.orders.findIndex((o: any) => o.id === req.params.id);
  if (index === -1) {
    return res.status(404).send('Order not found');
  }

  const oldStatus = db.orders[index].status;
  const oldReceipt = db.orders[index].paymentReceipt;
  const newStatus = req.body.status;
  let newReceipt = req.body.paymentReceipt;

  if (typeof newReceipt === 'string' && newReceipt.startsWith('data:image/')) {
    newReceipt = await offloadLargeBase64IfPossible(newReceipt, `receipt_${req.params.id}`);
  }

  db.orders[index] = {
    ...db.orders[index],
    ...req.body,
    ...(newReceipt !== undefined ? { paymentReceipt: newReceipt } : {}),
  };

  // Trigger background automatic email only on payment / receipt submission
  const becamePaid = (newStatus === 'Diproses' && oldStatus !== 'Diproses');
  const uploadedReceipt = (newReceipt && !oldReceipt);

  if (becamePaid || uploadedReceipt) {
    sendOrderEmail(db.orders[index]).catch(err => {
      console.error("[Email Error] Failed sending order update email:", err);
    });
  }

  const rollbackPerfumes: any[] = [];
  const rollbackTransactions: any[] = [];

  // Handle inventory rollback if order is cancelled
  if (newStatus === 'Dibatalkan' && oldStatus !== 'Dibatalkan') {
    db.orders[index].items.forEach((item: any) => {
      const perfume = db.perfumes.find((p: any) => p.id === item.perfumeId);
      if (perfume) {
        perfume.stock += item.quantity;
        perfume.salesCount = Math.max(0, perfume.salesCount - item.quantity);
        rollbackPerfumes.push(perfume);

        const tx = {
          id: `TX-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
          perfumeId: perfume.id,
          perfumeName: perfume.name,
          quantity: item.quantity,
          type: 'Masuk',
          notes: `Pengembalian stok dari pesanan batal ${req.params.id}`,
          createdAt: new Date().toISOString()
        };
        db.transactions.push(tx);
        rollbackTransactions.push(tx);
      }
    });
  }

  saveDB(db);
  updateOrderSheets(db.orders[index], rollbackPerfumes, rollbackTransactions);
  res.json(db.orders[index]);
});

app.delete('/api/orders/:id', (req, res) => {
  const db = getDB();
  if (!db.orders) db.orders = [];
  db.orders = db.orders.filter((o: any) => o.id !== req.params.id);
  saveDB(db);
  deleteOrderSheets(req.params.id);
  res.json({ success: true });
});

// --- S3 FILE UPLOADER FOR ADMIN ---
app.post('/api/upload', async (req, res) => {
  try {
    const { image, filename } = req.body;
    if (!image) {
      return res.status(400).send('Image data (base64) is required');
    }

    const accessKey = process.env.SATSETSOLUTION_ACCESS_KEY;
    const secretKey = process.env.SATSETSOLUTION_SECRET_KEY;
    const bucketName = process.env.SATSETSOLUTION_BUCKET || 'image-storage';
    const endpoint = process.env.SATSETSOLUTION_ENDPOINT || 'https://nos.wjv-1.neo.id';

    if (!accessKey || !secretKey) {
      return res.status(400).send('S3 configuration is missing. Please configure SATSETSOLUTION_ACCESS_KEY and SATSETSOLUTION_SECRET_KEY in your .env file.');
    }

    // Extract base64 data
    const match = image.match(/^data:([^;]+);base64,(.+)$/);
    let buffer: Buffer;
    let contentType: string;
    if (match) {
      contentType = match[1];
      buffer = Buffer.from(match[2], 'base64');
    } else {
      contentType = 'image/jpeg';
      buffer = Buffer.from(image, 'base64');
    }

    // Prepare filename and key
    const ext = contentType.split('/')[1] || 'jpg';
    const cleanFilename = filename 
      ? filename.toLowerCase().replace(/[^a-z0-9.]/g, '_')
      : `perfume_${Date.now()}.${ext}`;
    const key = `uploads/${Date.now()}_${cleanFilename}`;

    // Upload to S3 Client
    console.log(`[S3 Upload] Uploading ${key} to bucket ${bucketName}...`);
    try {
      const command = new PutObjectCommand({
        Bucket: bucketName,
        Key: key,
        Body: buffer,
        ContentType: contentType,
        ACL: 'public-read',
      });
      await s3Client.send(command);
    } catch (aclError) {
      console.warn("[S3 Upload] Upload with ACL failed, retrying without ACL...", aclError);
      const commandWithoutAcl = new PutObjectCommand({
        Bucket: bucketName,
        Key: key,
        Body: buffer,
        ContentType: contentType,
      });
      await s3Client.send(commandWithoutAcl);
    }

    // Return URL
    const cleanEndpoint = endpoint.endsWith('/') ? endpoint.slice(0, -1) : endpoint;
    const url = `${cleanEndpoint}/${bucketName}/${key}`;
    console.log(`[S3 Upload] Upload successful! URL: ${url}`);
    res.json({ url });
  } catch (err: any) {
    console.error("[S3 Upload Error] Failed to upload image:", err);
    res.status(500).send(err.message || 'Internal Server Error during S3 upload');
  }
});

// --- STOCK TRANSACTIONS ---
app.get('/api/transactions', (_req, res) => {
  const db = getDB();
  res.json(db.transactions);
});

app.post('/api/transactions', (req, res) => {
  const db = getDB();
  const newTx = {
    ...req.body,
    id: `TX-${Date.now()}`,
    createdAt: new Date().toISOString()
  };

  // Adjust current perfume stock correspondingly
  const perfume = db.perfumes.find((p: any) => p.id === newTx.perfumeId);
  if (perfume) {
    if (newTx.type === 'Masuk') {
      perfume.stock += newTx.quantity;
    } else {
      perfume.stock = Math.max(0, perfume.stock - newTx.quantity);
    }
  }

  db.transactions.push(newTx);
  saveDB(db);
  insertTransactionSheets(newTx, perfume);
  res.status(201).json(newTx);
});

// --- CATEGORIES GROUPING MASTER ---
app.get('/api/categories', (_req, res) => {
  const db = getDB();
  res.json(db.categories || []);
});

app.post('/api/categories', (req, res) => {
  const db = getDB();
  if (!db.categories) db.categories = [];
  
  const { name } = req.body;
  if (!name) {
    return res.status(400).send('Category name is required');
  }

  // Capitalize properly
  const capitalized = name.charAt(0).toUpperCase() + name.slice(1);
  const exists = db.categories.find((c: any) => c.name.toLowerCase() === capitalized.toLowerCase());
  if (exists) {
    return res.status(400).send('Category already exists');
  }

  const newCat = {
    id: `cat-${Date.now()}`,
    name: capitalized
  };

  db.categories.push(newCat);
  saveDB(db);
  upsertCategorySheets(newCat);
  res.status(201).json(newCat);
});

app.delete('/api/categories/:id', (req, res) => {
  const db = getDB();
  if (!db.categories) db.categories = [];
  
  db.categories = db.categories.filter((c: any) => c.id !== req.params.id);
  saveDB(db);
  deleteCategorySheets(req.params.id);
  res.json({ success: true });
});

app.put('/api/categories/:id', (req, res) => {
  const db = getDB();
  if (!db.categories) db.categories = [];
  const { name } = req.body;
  if (!name) {
    return res.status(400).send('Category name is required');
  }
  const index = db.categories.findIndex((c: any) => c.id === req.params.id);
  if (index === -1) {
    return res.status(404).send('Category not found');
  }
  const capitalized = name.charAt(0).toUpperCase() + name.slice(1);
  db.categories[index].name = capitalized;
  saveDB(db);
  upsertCategorySheets(db.categories[index]);
  res.json(db.categories[index]);
});

// --- PAYMENT METHODS ---
app.get('/api/payment-methods', (_req, res) => {
  const db = getDB();
  res.json(db.paymentMethods || []);
});

app.post('/api/payment-methods', (req, res) => {
  const db = getDB();
  if (!db.paymentMethods) db.paymentMethods = [];

  const newMethod = {
    ...req.body,
    id: `pay-${Date.now()}`,
    isActive: req.body.isActive !== undefined ? req.body.isActive : true
  };

  db.paymentMethods.push(newMethod);
  saveDB(db);
  upsertPaymentMethodSheets(newMethod);
  res.status(201).json(newMethod);
});

app.put('/api/payment-methods/:id', (req, res) => {
  const db = getDB();
  if (!db.paymentMethods) db.paymentMethods = [];

  const index = db.paymentMethods.findIndex((p: any) => p.id === req.params.id);
  if (index === -1) {
    return res.status(404).send('Payment method not found');
  }

  db.paymentMethods[index] = { ...db.paymentMethods[index], ...req.body };
  saveDB(db);
  upsertPaymentMethodSheets(db.paymentMethods[index]);
  res.json(db.paymentMethods[index]);
});

app.delete('/api/payment-methods/:id', (req, res) => {
  const db = getDB();
  if (!db.paymentMethods) db.paymentMethods = [];

  db.paymentMethods = db.paymentMethods.filter((p: any) => p.id !== req.params.id);
  saveDB(db);
  deletePaymentMethodSheets(req.params.id);
  res.json({ success: true });
});

// --- SETTINGS ---
app.get('/api/settings', (_req, res) => {
  const db = getDB();
  res.json(db.settings || {
    shopName: "Wangik",
    shopDescription: "Reseller parfum dengan pilihan aroma berkualitas untuk menemani setiap aktivitas kamu.\n\nTemukan wangi favoritmu bersama kami.",
    operationalHours: "Setiap Hari, 09:00 - 21:00 WIB",
    qrisImage: "",
    logoUrl: "https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&q=80&w=200",
    address: "Ruko Chelsea No. 8, Cirebon Super Block (CSB Mall), Jl. Dr. Cipto Mangunkusumo, Pekiringan, Kec. Kesambi, Kota Cirebon, Jawa Barat 45131",
    phone: "+62 858-6426-5223",
    codMaxDistance: 15,
    storeLatitude: -6.7250,
    storeLongitude: 108.5440
  });
});

app.put('/api/settings', async (req, res) => {
  const db = getDB();
  const incoming = { ...req.body };
  if (typeof incoming.qrisImage === 'string' && incoming.qrisImage.startsWith('data:image/')) {
    incoming.qrisImage = await offloadLargeBase64IfPossible(incoming.qrisImage, 'qris_merchant');
  }
  db.settings = { ...(db.settings || {}), ...incoming };
  saveDB(db);
  upsertShopSettingsSheets(db.settings);
  res.json(db.settings);
});

// --- SIZES MASTER (MASTER UKURAN ML) ---
app.get('/api/sizes', (_req, res) => {
  const db = getDB();
  res.json(db.sizes || []);
});

app.post('/api/sizes', (req, res) => {
  const db = getDB();
  if (!db.sizes) db.sizes = [];
  const { name } = req.body;
  if (!name) {
    return res.status(400).send('Size name is required');
  }
  const exists = db.sizes.find((s: any) => s.name.toLowerCase() === name.toLowerCase());
  if (exists) {
    return res.status(400).send('Size already exists');
  }
  const newSize = {
    id: `sz-${Date.now()}`,
    name: name
  };
  db.sizes.push(newSize);
  saveDB(db);
  upsertSizeSheets(newSize);
  res.status(201).json(newSize);
});

app.put('/api/sizes/:id', (req, res) => {
  const db = getDB();
  if (!db.sizes) db.sizes = [];
  const { name } = req.body;
  if (!name) {
    return res.status(400).send('Size name is required');
  }
  const index = db.sizes.findIndex((s: any) => s.id === req.params.id);
  if (index === -1) {
    return res.status(404).send('Size not found');
  }
  db.sizes[index].name = name;
  saveDB(db);
  upsertSizeSheets(db.sizes[index]);
  res.json(db.sizes[index]);
});

app.delete('/api/sizes/:id', (req, res) => {
  const db = getDB();
  if (!db.sizes) db.sizes = [];
  db.sizes = db.sizes.filter((s: any) => s.id !== req.params.id);
  saveDB(db);
  deleteSizeSheets(req.params.id);
  res.json({ success: true });
});

// --- AROMAS MASTER (MASTER AROMA / OLFFACTORY NOTES) ---
app.get('/api/aromas', (_req, res) => {
  const db = getDB();
  res.json(db.aromas || []);
});

app.post('/api/aromas', (req, res) => {
  const db = getDB();
  if (!db.aromas) db.aromas = [];
  const { name, description } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).send('Nama aroma wajib diisi');
  }
  const exists = db.aromas.find((a: any) => a.name.toLowerCase() === name.trim().toLowerCase());
  if (exists) {
    return res.status(400).send('Aroma dengan nama ini sudah ada');
  }
  const newAroma = {
    id: `arm-${Date.now()}`,
    name: name.trim(),
    description: description ? description.trim() : ''
  };
  db.aromas.push(newAroma);
  saveDB(db);
  upsertAromaSheets(newAroma);
  res.status(201).json(newAroma);
});

app.put('/api/aromas/:id', (req, res) => {
  const db = getDB();
  if (!db.aromas) db.aromas = [];
  const { name, description } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).send('Nama aroma wajib diisi');
  }
  const index = db.aromas.findIndex((a: any) => a.id === req.params.id);
  if (index === -1) {
    return res.status(404).send('Aroma tidak ditemukan');
  }
  db.aromas[index].name = name.trim();
  if (description !== undefined) {
    db.aromas[index].description = description.trim();
  }
  saveDB(db);
  upsertAromaSheets(db.aromas[index]);
  res.json(db.aromas[index]);
});

app.delete('/api/aromas/:id', (req, res) => {
  const db = getDB();
  if (!db.aromas) db.aromas = [];
  db.aromas = db.aromas.filter((a: any) => a.id !== req.params.id);
  saveDB(db);
  deleteAromaSheets(req.params.id);
  res.json({ success: true });
});

// --- PROMO CAROUSEL SLIDES MASTER ---
app.get('/api/promo-slides', (_req, res) => {
  const db = getDB();
  res.json(db.promoSlides || []);
});

app.post('/api/promo-slides', (req, res) => {
  const db = getDB();
  if (!db.promoSlides) db.promoSlides = [];
  const newSlide = {
    ...req.body,
    id: `slide-${Date.now()}`
  };
  db.promoSlides.push(newSlide);
  saveDB(db);
  upsertPromoSlideSheets(newSlide);
  res.status(201).json(newSlide);
});

app.put('/api/promo-slides/:id', (req, res) => {
  const db = getDB();
  if (!db.promoSlides) db.promoSlides = [];
  const index = db.promoSlides.findIndex((s: any) => s.id === req.params.id);
  if (index === -1) {
    return res.status(404).send('Promo slide not found');
  }
  db.promoSlides[index] = { ...db.promoSlides[index], ...req.body };
  saveDB(db);
  upsertPromoSlideSheets(db.promoSlides[index]);
  res.json(db.promoSlides[index]);
});

app.delete('/api/promo-slides/:id', (req, res) => {
  const db = getDB();
  if (!db.promoSlides) db.promoSlides = [];
  db.promoSlides = db.promoSlides.filter((s: any) => s.id !== req.params.id);
  saveDB(db);
  deletePromoSlideSheets(req.params.id);
  res.json({ success: true });
});

// --- REVIEWS & RATINGS SYSTEM (FULL CRUD FOR ADMIN & CUSTOMER) ---
app.get('/api/reviews', (_req, res) => {
  const db = getDB();
  res.json(db.reviews || []);
});

app.get('/api/reviews/:perfumeId', (req, res) => {
  const db = getDB();
  const reviews = (db.reviews || []).filter((r: any) => r.perfumeId === req.params.perfumeId);
  res.json(reviews);
});

app.post('/api/reviews', (req, res) => {
  const db = getDB();
  if (!db.reviews) db.reviews = [];
  
  const { orderId, perfumeId, customerName, customerEmail, rating, comment, location } = req.body;
  if (!customerName || !rating) {
    return res.status(400).json({ error: 'Nama konsumen dan rating wajib diisi' });
  }

  const newReview = {
    id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    orderId: orderId || `MANUAL-${Date.now().toString().slice(-6)}`,
    perfumeId: perfumeId || 'general',
    customerName: customerName.trim(),
    customerEmail: customerEmail?.trim() || `${customerName.toLowerCase().replace(/[^a-z0-9]/g, '') || 'konsumen'}@wangik.id`,
    rating: Math.max(1, Math.min(5, Number(rating) || 5)),
    comment: comment ? comment.trim() : '',
    location: location?.trim() || 'Verified Buyer',
    createdAt: new Date().toISOString()
  };
  db.reviews.unshift(newReview);

  // Recalculate average perfume rating if associated with a perfume
  let affectedPerfume: any = undefined;
  if (perfumeId && perfumeId !== 'general') {
    const perfumeReviews = db.reviews.filter((r: any) => r.perfumeId === perfumeId);
    if (perfumeReviews.length > 0) {
      const totalRating = perfumeReviews.reduce((sum: number, r: any) => sum + r.rating, 0);
      const avgRating = Number((totalRating / perfumeReviews.length).toFixed(1));
      const perfumeIndex = db.perfumes.findIndex((p: any) => p.id === perfumeId);
      if (perfumeIndex !== -1) {
        db.perfumes[perfumeIndex].rating = avgRating;
        affectedPerfume = db.perfumes[perfumeIndex];
      }
    }
  }

  saveDB(db);
  upsertReviewSheets(newReview, affectedPerfume);
  res.status(201).json(newReview);
});

app.put('/api/reviews/:id', (req, res) => {
  const db = getDB();
  if (!db.reviews) db.reviews = [];
  
  const revIndex = db.reviews.findIndex((r: any) => r.id === req.params.id);
  if (revIndex === -1) {
    return res.status(404).json({ error: 'Ulasan tidak ditemukan' });
  }

  const existing = db.reviews[revIndex];
  const { orderId, perfumeId, customerName, customerEmail, rating, comment, location, createdAt } = req.body;

  const updatedReview = {
    ...existing,
    ...(customerName !== undefined ? { customerName: customerName.trim() } : {}),
    ...(customerEmail !== undefined ? { customerEmail: customerEmail.trim() } : {}),
    ...(perfumeId !== undefined ? { perfumeId } : {}),
    ...(rating !== undefined ? { rating: Math.max(1, Math.min(5, Number(rating) || 5)) } : {}),
    ...(comment !== undefined ? { comment: comment.trim() } : {}),
    ...(location !== undefined ? { location: location.trim() } : {}),
    ...(orderId !== undefined ? { orderId } : {}),
    ...(createdAt !== undefined ? { createdAt } : {})
  };

  db.reviews[revIndex] = updatedReview;

  // Recalculate perfume rating for old and new perfumeId if changed
  let affectedPerfume: any = undefined;
  const pidsToUpdate = new Set([existing.perfumeId, updatedReview.perfumeId].filter(id => id && id !== 'general'));
  pidsToUpdate.forEach((pid) => {
    const pReviews = db.reviews.filter((r: any) => r.perfumeId === pid);
    const pIdx = db.perfumes.findIndex((p: any) => p.id === pid);
    if (pIdx !== -1) {
      if (pReviews.length > 0) {
        const total = pReviews.reduce((sum: number, r: any) => sum + r.rating, 0);
        db.perfumes[pIdx].rating = Number((total / pReviews.length).toFixed(1));
      } else {
        db.perfumes[pIdx].rating = 5.0;
      }
      affectedPerfume = db.perfumes[pIdx];
    }
  });

  saveDB(db);
  upsertReviewSheets(updatedReview, affectedPerfume);
  res.json(updatedReview);
});

app.delete('/api/reviews/:id', (req, res) => {
  const db = getDB();
  if (!db.reviews) db.reviews = [];

  const revIndex = db.reviews.findIndex((r: any) => r.id === req.params.id);
  if (revIndex === -1) {
    return res.status(404).json({ error: 'Ulasan tidak ditemukan' });
  }

  const deletedRev = db.reviews[revIndex];
  db.reviews.splice(revIndex, 1);

  // Recalculate perfume rating if associated with a perfume
  let affectedPerfume: any = undefined;
  if (deletedRev.perfumeId && deletedRev.perfumeId !== 'general') {
    const pReviews = db.reviews.filter((r: any) => r.perfumeId === deletedRev.perfumeId);
    const pIdx = db.perfumes.findIndex((p: any) => p.id === deletedRev.perfumeId);
    if (pIdx !== -1) {
      if (pReviews.length > 0) {
        const total = pReviews.reduce((sum: number, r: any) => sum + r.rating, 0);
        db.perfumes[pIdx].rating = Number((total / pReviews.length).toFixed(1));
      } else {
        db.perfumes[pIdx].rating = 5.0;
      }
      affectedPerfume = db.perfumes[pIdx];
    }
  }

  saveDB(db);
  deleteReviewSheets(deletedRev.id, affectedPerfume);
  res.json({ success: true, message: 'Ulasan berhasil dihapus' });
});

// ==================== QRIS GPN REAL-TIME WEBHOOK ====================

app.post('/api/qris/webhook', (req, res) => {
  const payload = req.body || {};
  const rawString = JSON.stringify(payload);
  console.log('[Webhook] Menerima sinyal pembayaran:', rawString);

  const db = getDB();
  let detectedOrderId: string | null = null;
  let matchedOrderIndex: number = -1;

  // --- METHOD A: Match by explicit WNGK Order ID ---
  // 1. Check common standard fields
  const commonFields = [
    'order_id', 'orderId', 'reference_id', 'referenceId', 'external_id', 'externalId',
    'id', 'transaction_id', 'payment_id', 'order_ref'
  ];

  for (const field of commonFields) {
    if (payload[field] && typeof payload[field] === 'string' && payload[field].startsWith('WNGK-')) {
      detectedOrderId = payload[field];
      break;
    }
  }

  // 2. Search inside nested objects (Midtrans or similar structures)
  if (!detectedOrderId && payload.transaction && typeof payload.transaction === 'object') {
    const tx = payload.transaction;
    for (const field of commonFields) {
      if (tx[field] && typeof tx[field] === 'string' && tx[field].startsWith('WNGK-')) {
        detectedOrderId = tx[field];
        break;
      }
    }
  }

  // 3. Fallback: Deep scan entire raw payload string with regex for custom mobile webhook posters
  if (!detectedOrderId) {
    const match = rawString.match(/WNGK-\d{8}-\d{3}/);
    if (match) {
      detectedOrderId = match[0];
      console.log(`[Webhook] Mendeteksi order ID '${detectedOrderId}' melalui pemindaian string JSON (Regex Fallback)`);
    }
  }

  // Find order by ID if detected
  if (detectedOrderId) {
    matchedOrderIndex = db.orders.findIndex((o: any) => o.id === detectedOrderId);
  }

  // --- METHOD B: Match by Intelligent Nominal Tagihan scan (For BCA, Jago, Brimo notifications with exact bill amount) ---
  // If no Order ID was detected, or if order ID wasn't found in database, we look for pending orders whose exact totalAmount format exists in the raw payload string!
  if (matchedOrderIndex === -1) {
    console.log('[Webhook] ID Order tidak ditemukan. Memulai pencarian via "Intelligent Nominal Matcher" (Nominal Tagihan)...');
    
    const pendingOrders = db.orders.filter((o: any) => o.status === 'Pending');
    
    for (const order of pendingOrders) {
      const amount = order.totalAmount;
      if (!amount) continue;

      const amtStr = amount.toString(); // e.g. "150000"
      
      // Formats commonly found in Indonesian bank notification texts:
      // 1. Dot format: "150.000"
      const dotFormatted = amtStr.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
      // 2. Comma format: "150,000"
      const commaFormatted = amtStr.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
      
      // Check if the raw notification contains either raw digits, dotted format, or comma format
      // To prevent false positive matches with small dates or generic strings, we only match amounts >= 1000
      if (amount >= 1000 && (
        rawString.includes(amtStr) || 
        rawString.includes(dotFormatted) || 
        rawString.includes(commaFormatted)
      )) {
        detectedOrderId = order.id;
        matchedOrderIndex = db.orders.findIndex((o: any) => o.id === order.id);
        console.log(`[Webhook SUCCESS] Cocok! Menemukan transaksi masuk dengan nominal Rp ${dotFormatted} (Milik order ${order.id})`);
        break;
      }
    }
  }

  if (matchedOrderIndex === -1) {
    return res.status(400).json({
      status: 'error',
      message: 'Gagal mendeteksi ID Pesanan maupun nominal tagihan di dalam payload notifikasi Anda.'
    });
  }

  const order = db.orders[matchedOrderIndex];
  
  if (order.status === 'Diproses' || order.status === 'Selesai') {
    return res.json({
      status: 'success',
      message: `Pesanan '${order.id}' sudah memiliki status pembayaran aktif sebelumnya (${order.status}).`
    });
  }

  // Update order status to "Diproses" (Paid / Processed)
  order.status = 'Diproses';
  order.paymentDetails = {
    ...order.paymentDetails,
    webhookReceived: true,
    webhookPayload: payload,
    paidAt: new Date().toISOString()
  };

  saveDB(db);
  updateOrderSheets(order);

  console.log(`[Webhook] Sukses memverifikasi pembayaran order: ${order.id}. Status diubah menjadi 'Diproses'.`);

  // Trigger background automatic email on webhook real-time payment success
  sendOrderEmail(order).catch(err => {
    console.error("[Email Error] Failed sending webhook order email:", err);
  });

  res.json({
    status: 'success',
    message: `Pembayaran pesanan '${order.id}' berhasil diverifikasi secara real-time via Webhook!`,
    order: {
      id: order.id,
      totalAmount: order.totalAmount,
      status: order.status
    }
  });
});

// ==================== FRONTEND ASSET ROUTING ====================

async function startServer() {
  // Initialize database before setting up routing or listening
  console.log('[Wangik Server] Initializing database...');
  if (isSheetsEnabled()) {
    try {
      console.log('[Google Sheets] Loading database from Google Apps Script...');
      globalCachedDB = await loadFromSheets();
      saveDB(globalCachedDB);
      console.log('[Google Sheets] Database state initialized successfully.');
    } catch (err) {
      console.error('[Google Sheets ERROR] Failed to load database from Apps Script:', err);
    }
  }

  // Fallback to local cache / clean in-memory database if Google Sheets is not configured yet
  if (!globalCachedDB) {
    globalCachedDB = getDB();
    console.log('[Database] Local cache database initialized (set GOOGLE_APPS_SCRIPT_URL to connect Google Sheets).');
  }

  // Detect if running from compiled production bundle (e.g. on cPanel or production server)
  // This guarantees Vite dev server is NEVER accidentally booted on cPanel, preventing huge NPROC and memory spikes
  const isBundled = (typeof __filename !== 'undefined' && (__filename.endsWith('.cjs') || __filename.includes('dist'))) || process.env.NODE_ENV === "production";

  if (!isBundled) {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, watch: null },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    // Cache static assets (JS, CSS, images) so requests don't repeatedly hit the Node process
    app.use(express.static(distPath, {
      maxAge: '1d',
      index: false,
    }));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const server = app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Wangik Server] Running on http://localhost:${PORT}`);
  });

  // Shorten keep-alive timeout so cPanel/Apache reverse proxy doesn't hold open idle worker processes
  server.keepAliveTimeout = 2000;
  server.headersTimeout = 2500;
  server.requestTimeout = 15000; // Drop hanging requests after 15s to prevent lingering worker processes

  // Clean shutdown handling
  const shutdown = () => {
    console.log('[Wangik Server] Shutting down gracefully...');
    server.close(() => {
      process.exit(0);
    });
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

startServer();
