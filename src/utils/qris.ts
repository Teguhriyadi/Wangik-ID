import jsQR from 'jsqr';

/**
 * Standard Official QRIS Static Base for TEGUH R DIGITAL KREATIF (NMID: ID1026496343140)
 * Fully compliant with EMVCo & Bank Indonesia (ASPI) specification with valid CRC16 (B5D1)
 */
export const OFFICIAL_QRIS_STATIC_BASE = '00020101021126450015CO.QRIS.WYD01010115ID10264963431400203A015204592653033605802ID5923TEGUH R DIGITAL KREATIF6007CIREBON6304B5D1';

export interface TLV {
  tag: string;
  length: number;
  value: string;
}

/**
 * Parses an EMVCo QRIS payload into sequential TLV elements
 */
export function parseTLV(data: string): TLV[] {
  const elements: TLV[] = [];
  let pos = 0;
  while (pos < data.length) {
    if (pos + 4 > data.length) break;
    const tag = data.substring(pos, pos + 2);
    const length = parseInt(data.substring(pos + 2, pos + 4), 10);
    if (isNaN(length) || pos + 4 + length > data.length) break;
    const value = data.substring(pos + 4, pos + 4 + length);
    elements.push({ tag, length, value });
    pos += 4 + length;
  }
  return elements;
}

/**
 * Calculates standard CRC-16/CCITT-FALSE (polynomial 0x1021, initial value 0xFFFF)
 */
export function calculateCRC16(data: string): string {
  let crc = 0xFFFF;
  for (let i = 0; i < data.length; i++) {
    const code = data.charCodeAt(i);
    crc ^= (code << 8);
    for (let j = 0; j < 8; j++) {
      if (crc & 0x8000) {
        crc = ((crc << 1) ^ 0x1021) & 0xFFFF;
      } else {
        crc = (crc << 1) & 0xFFFF;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

/**
 * Extracts merchant display details from an EMVCo QRIS payload
 */
export function extractQrisMerchantInfo(payload: string, fallback?: { merchantName?: string; nmid?: string; city?: string }): {
  merchantName: string;
  nmid: string;
  criteria: string;
  terminal: string;
  city: string;
} {
  const defaultInfo = {
    merchantName: fallback?.merchantName || 'WANGIK PARFUMERIE',
    nmid: fallback?.nmid || 'ID1026496343140',
    criteria: 'A01',
    terminal: 'A01',
    city: fallback?.city || 'INDONESIA'
  };

  if (!payload || !payload.startsWith('000201')) {
    return defaultInfo;
  }

  try {
    const elements = parseTLV(payload);
    let merchantName = '';
    let nmid = '';
    let city = '';

    for (const el of elements) {
      if (el.tag === '59') {
        merchantName = el.value.trim();
      } else if (el.tag === '60') {
        city = el.value.trim();
      } else if (el.tag === '26' || el.tag === '51' || (parseInt(el.tag, 10) >= 26 && parseInt(el.tag, 10) <= 51)) {
        const match = el.value.match(/ID\d{13}/i);
        if (match) {
          nmid = match[0].toUpperCase();
        } else {
          const subElements = parseTLV(el.value);
          for (const sub of subElements) {
            if (sub.value.startsWith('ID')) {
              nmid = sub.value;
              break;
            }
          }
        }
      }
    }

    return {
      merchantName: merchantName || defaultInfo.merchantName,
      nmid: nmid || defaultInfo.nmid,
      criteria: 'A01',
      terminal: 'A01',
      city: city || defaultInfo.city
    };
  } catch (err) {
    return defaultInfo;
  }
}

/**
 * Converts any static QRIS string into a dynamic QRIS string with locked transaction amount
 * Following the Bank Indonesia (ASPI) / EMVCo standard:
 * - Sequentially parses TLV (eliminating accidental regex substrings)
 * - Changes Tag 01 from "11" (static) to "12" (dynamic)
 * - Sets Tag 54 to the transaction amount (integer IDR)
 * - Inserts Tag 54 right before Tag 58 (Country Code)
 * - Keeps original merchant metadata intact (Tags 26-51, 52, 53, 58, 59, 60, 61)
 * - Strips any old fee tags (55, 56, 57) and CRC (63)
 * - Calculates standard CRC-16/CCITT-FALSE
 */
export function makeQRISDynamic(baseQRIS: string, amount: number, _orderId?: string): string {
  try {
    if (!baseQRIS || typeof baseQRIS !== 'string') return baseQRIS;
    const cleanQris = baseQRIS.trim();
    if (!cleanQris.startsWith('000201')) return cleanQris;

    const elements = parseTLV(cleanQris);
    if (elements.length === 0) return cleanQris;

    const result: TLV[] = [];
    let amountInserted = false;
    const managedTags = new Set(['54', '55', '56', '57', '63']);

    for (const el of elements) {
      if (managedTags.has(el.tag)) continue;

      if (el.tag === '01') {
        result.push({ tag: '01', length: 2, value: '12' });
        continue;
      }

      if (el.tag === '58' && !amountInserted) {
        const validAmount = typeof amount === 'number' && !isNaN(amount) && amount > 0 ? Math.round(amount) : 0;
        const amountStr = validAmount.toString();
        result.push({ tag: '54', length: amountStr.length, value: amountStr });
        amountInserted = true;
      }

      result.push(el);
    }

    if (!amountInserted) {
      const validAmount = typeof amount === 'number' && !isNaN(amount) && amount > 0 ? Math.round(amount) : 0;
      const amountStr = validAmount.toString();
      result.push({ tag: '54', length: amountStr.length, value: amountStr });
    }

    const withoutCRC = result.map((el) => {
      const len = el.value.length.toString().padStart(2, '0');
      return el.tag + len + el.value;
    }).join('');

    const crcInput = withoutCRC + '6304';
    const crc = calculateCRC16(crcInput);
    return crcInput + crc;
  } catch (err) {
    console.error('Error generating dynamic QRIS with TLV:', err);
    return baseQRIS;
  }
}

/**
 * Robustly decodes a QR code string from a base64 image data URL or file URL
 * Uses browser native BarcodeDetector API when supported, plus multi-crop & adaptive contrast canvas jsQR.
 */
export async function decodeQRFromBase64(base64Image: string): Promise<string | null> {
  if (!base64Image || typeof window === 'undefined') return null;

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = async () => {
      try {
        // Method 1: Try modern native BarcodeDetector if supported by browser
        if ('BarcodeDetector' in window) {
          try {
            const BarcodeDetectorClass = (window as any).BarcodeDetector;
            const detector = new BarcodeDetectorClass({ formats: ['qr_code'] });
            const barcodes = await detector.detect(img);
            if (barcodes && barcodes.length > 0 && barcodes[0].rawValue) {
              const raw = barcodes[0].rawValue.trim();
              if (raw.startsWith('000201')) {
                resolve(raw);
                return;
              }
            }
          } catch (_) {
            // Continue to canvas jsQR fallback
          }
        }

        const scanImageData = (imageData: ImageData): string | null => {
          try {
            const res = jsQR(imageData.data, imageData.width, imageData.height, {
              inversionAttempts: 'attemptBoth'
            });
            if (res && res.data && res.data.trim().startsWith('000201')) {
              return res.data.trim();
            }
          } catch (e) {
            // Ignore scan errors
          }
          return null;
        };

        const scanCanvasWithContrast = (cvs: HTMLCanvasElement): string | null => {
          const c = cvs.getContext('2d', { willReadFrequently: true });
          if (!c) return null;

          const imgData = c.getImageData(0, 0, cvs.width, cvs.height);
          let found = scanImageData(imgData);
          if (found) return found;

          // Binarization & contrast boost
          const data = imgData.data;
          let sumLum = 0;
          for (let i = 0; i < data.length; i += 4) {
            const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
            sumLum += lum;
          }
          const avgLum = sumLum / (data.length / 4);

          for (let i = 0; i < data.length; i += 4) {
            const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
            const v = lum < avgLum * 0.95 ? 0 : 255;
            data[i] = v;
            data[i + 1] = v;
            data[i + 2] = v;
          }
          c.putImageData(imgData, 0, 0);
          found = scanImageData(imgData);
          if (found) return found;

          return null;
        };

        // Pass 1: Scaled image
        const maxDim = 900;
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          const ratio = Math.min(maxDim / w, maxDim / h);
          w = Math.round(w * ratio);
          h = Math.round(h * ratio);
        }

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);

        let code = scanCanvasWithContrast(canvas);
        if (code) {
          resolve(code);
          return;
        }

        // Pass 2: Center crop 75%
        const cropW = Math.round(w * 0.75);
        const cropH = Math.round(h * 0.75);
        const cropX = Math.round(w * 0.125);
        const cropY = Math.round(h * 0.125);

        const cropCanvas = document.createElement('canvas');
        cropCanvas.width = cropW;
        cropCanvas.height = cropH;
        const cropCtx = cropCanvas.getContext('2d', { willReadFrequently: true });
        if (cropCtx) {
          cropCtx.drawImage(canvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
          code = scanCanvasWithContrast(cropCanvas);
          if (code) {
            resolve(code);
            return;
          }
        }

        // Pass 3: Center crop 60%
        const standCropW = Math.round(w * 0.6);
        const standCropH = Math.round(h * 0.5);
        const standCropX = Math.round(w * 0.2);
        const standCropY = Math.round(h * 0.2);

        const standCanvas = document.createElement('canvas');
        standCanvas.width = standCropW;
        standCanvas.height = standCropH;
        const standCtx = standCanvas.getContext('2d', { willReadFrequently: true });
        if (standCtx) {
          standCtx.drawImage(canvas, standCropX, standCropY, standCropW, standCropH, 0, 0, standCropW, standCropH);
          code = scanCanvasWithContrast(standCanvas);
          if (code) {
            resolve(code);
            return;
          }
        }

        // Pass 4: Native full resolution
        if (img.width !== w || img.height !== h) {
          const fullCanvas = document.createElement('canvas');
          fullCanvas.width = img.width;
          fullCanvas.height = img.height;
          const fullCtx = fullCanvas.getContext('2d', { willReadFrequently: true });
          if (fullCtx) {
            fullCtx.drawImage(img, 0, 0);
            code = scanCanvasWithContrast(fullCanvas);
            if (code) {
              resolve(code);
              return;
            }
          }
        }

        resolve(null);
      } catch (err) {
        console.error('Error decoding QRIS image:', err);
        resolve(null);
      }
    };

    img.onerror = () => {
      resolve(null);
    };

    // CRITICAL: set src to actually trigger image load!
    img.src = base64Image;
  });
}
