/**
 * ============================================================================
 * WANGIK PARFUMERIE - GOOGLE SPREADSHEET BACKEND (GOOGLE APPS SCRIPT)
 * ============================================================================
 * Cara Deploy:
 * 1. Buka Google Spreadsheet baru (mis. "Wangik Database").
 * 2. Klik menu: Extensions -> Apps Script.
 * 3. Hapus semua kode bawaan lalu tempel (paste) seluruh file ini.
 * 4. (Opsional - Disarankan untuk Keamanan):
 *    Buka Project Settings (ikon gerigi) -> Script Properties -> Add script property:
 *    - Property : API_TOKEN
 *    - Value    : <isi token rahasia acak, samakan dengan GOOGLE_APPS_SCRIPT_TOKEN di Cloudflare / .env>
 * 5. Jalankan fungsi `setupSheets` sekali dari editor untuk membuat seluruh 12 sheet & header otomatis.
 * 6. Klik Deploy -> New deployment -> pilih Type: "Web app":
 *    - Execute as       : Me
 *    - Who has access   : Anyone
 * 7. Salin Web App URL (https://script.google.com/macros/s/.../exec) dan simpan ke
 *    Environment Variable `GOOGLE_APPS_SCRIPT_URL` di Cloudflare Pages / `.env`.
 */

var SHEET_SCHEMAS = {
  users: ['id', 'name', 'email', 'role', 'password', 'otpCode', 'otpExpiry'],
  perfumes: [
    'id',
    'name',
    'brand',
    'category',
    'gender',
    'size',
    'sizes',
    'sizePrices',
    'price',
    'stock',
    'salesCount',
    'rating',
    'description',
    'image',
    'notes',
    'aromaNotes'
  ],
  orders: [
    'id',
    'customerName',
    'customerEmail',
    'items',
    'totalAmount',
    'uniqueCode',
    'paymentMethod',
    'paymentDetails',
    'paymentReceipt',
    'status',
    'courierName',
    'trackingNumber',
    'createdAt'
  ],
  transactions: ['id', 'perfumeId', 'perfumeName', 'quantity', 'type', 'notes', 'createdAt'],
  categories: ['id', 'name'],
  sizes: ['id', 'name'],
  aromas: ['id', 'name', 'description'],
  payment_methods: ['id', 'name', 'type', 'isActive', 'accountNumber', 'accountName', 'logoUrl'],
  shop_settings: ['key_name', 'key_value'],
  promo_slides: ['id', 'image', 'tag', 'iconType', 'title', 'subtitle', 'expiryDate'],
  reviews: ['id', 'orderId', 'perfumeId', 'customerName', 'customerEmail', 'rating', 'comment', 'location', 'createdAt'],
  faqs: ['id', 'question', 'answer', 'orderIndex']
};

var JSON_COLUMNS = {
  sizes: true,
  sizePrices: true,
  notes: true,
  aromaNotes: true,
  items: true,
  paymentDetails: true
};

var NUMBER_COLUMNS = {
  price: true,
  stock: true,
  salesCount: true,
  rating: true,
  totalAmount: true,
  uniqueCode: true,
  quantity: true,
  orderIndex: true,
  otpExpiry: true
};

var BOOLEAN_COLUMNS = {
  isActive: true
};

function setupSheets() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheetNames = Object.keys(SHEET_SCHEMAS);

  for (var i = 0; i < sheetNames.length; i++) {
    var name = sheetNames[i];
    var headers = SHEET_SCHEMAS[name];
    var sheet = ss.getSheetByName(name);
    if (!sheet) {
      sheet = ss.insertSheet(name);
    }
    if (sheet.getLastRow() === 0) {
      sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
      sheet.getRange(1, 1, 1, headers.length)
        .setFontWeight('bold')
        .setBackground('#171717')
        .setFontColor('#FFFFFF');
      sheet.setFrozenRows(1);
    }
  }

  return { ok: true, spreadsheetName: ss.getName(), sheets: sheetNames };
}

function getOrCreateSheet_(ss, sheetName) {
  var headers = SHEET_SCHEMAS[sheetName];
  if (!headers) {
    throw new Error('Sheet tidak dikenal: ' + sheetName);
  }
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(1, 1, 1, headers.length)
      .setFontWeight('bold')
      .setBackground('#171717')
      .setFontColor('#FFFFFF');
    sheet.setFrozenRows(1);
  } else if (sheet.getLastRow() === 0) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  }
  return sheet;
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function verifyToken_(providedToken) {
  var expected = PropertiesService.getScriptProperties().getProperty('API_TOKEN');
  if (!expected) {
    return true; // Token belum diatur, tetap izinkan
  }
  return providedToken === expected;
}

function serializeCell_(colName, val) {
  if (val === undefined || val === null) return '';
  if (JSON_COLUMNS[colName] || typeof val === 'object') {
    return JSON.stringify(val);
  }
  if (BOOLEAN_COLUMNS[colName]) {
    return val ? 'true' : 'false';
  }
  return val;
}

function deserializeCell_(colName, val) {
  if (val === '' || val === null || val === undefined) {
    if (colName === 'aromaNotes' || colName === 'items' || colName === 'sizes') return [];
    if (colName === 'notes' || colName === 'sizePrices' || colName === 'paymentDetails') return undefined;
    if (NUMBER_COLUMNS[colName]) return 0;
    if (BOOLEAN_COLUMNS[colName]) return false;
    return '';
  }

  if (JSON_COLUMNS[colName]) {
    if (typeof val === 'string') {
      try {
        return JSON.parse(val);
      } catch (err) {
        return colName === 'aromaNotes' || colName === 'items' || colName === 'sizes' ? [] : undefined;
      }
    }
    return val;
  }

  if (BOOLEAN_COLUMNS[colName]) {
    if (typeof val === 'boolean') return val;
    return String(val).toLowerCase() === 'true' || String(val) === '1';
  }

  if (NUMBER_COLUMNS[colName]) {
    var num = Number(val);
    return isNaN(num) ? 0 : num;
  }

  if (val instanceof Date) {
    return val.toISOString();
  }

  return String(val);
}

function readSheetRows_(ss, sheetName) {
  var sheet = getOrCreateSheet_(ss, sheetName);
  var lastRow = sheet.getLastRow();
  var headers = SHEET_SCHEMAS[sheetName];
  if (lastRow <= 1) return [];

  var rawValues = sheet.getRange(2, 1, lastRow - 1, headers.length).getValues();
  var result = [];

  for (var r = 0; r < rawValues.length; r++) {
    var rowArr = rawValues[r];
    if (rowArr[0] === '' || rowArr[0] === null || rowArr[0] === undefined) {
      continue;
    }
    var obj = {};
    for (var c = 0; c < headers.length; c++) {
      var col = headers[c];
      var parsed = deserializeCell_(col, rowArr[c]);
      if (parsed !== undefined) {
        obj[col] = parsed;
      }
    }
    result.push(obj);
  }

  return result;
}

function readSettingsObject_(ss) {
  var rows = readSheetRows_(ss, 'shop_settings');
  if (rows.length === 0) return null;

  var settings = {};
  for (var i = 0; i < rows.length; i++) {
    var key = rows[i].key_name;
    var rawVal = rows[i].key_value;
    if (!key) continue;

    if (key === 'codMaxDistance' || key === 'storeLatitude' || key === 'storeLongitude') {
      var parsedNum = Number(rawVal);
      settings[key] = isNaN(parsedNum) ? rawVal : parsedNum;
    } else {
      settings[key] = rawVal;
    }
  }
  return settings;
}

function upsertRow_(ss, sheetName, rowObj, keyField) {
  var sheet = getOrCreateSheet_(ss, sheetName);
  var headers = SHEET_SCHEMAS[sheetName];
  var keyCol = keyField || headers[0];
  var keyIdx = headers.indexOf(keyCol);
  if (keyIdx === -1) keyIdx = 0;

  var targetKey = String(rowObj[keyCol] !== undefined ? rowObj[keyCol] : '');
  if (!targetKey) {
    throw new Error('Field kunci "' + keyCol + '" wajib diisi untuk sheet ' + sheetName);
  }

  var rowValues = [];
  for (var c = 0; c < headers.length; c++) {
    var col = headers[c];
    rowValues.push(serializeCell_(col, rowObj[col]));
  }

  var lastRow = sheet.getLastRow();
  if (lastRow > 1) {
    var existingKeys = sheet.getRange(2, keyIdx + 1, lastRow - 1, 1).getValues();
    for (var r = 0; r < existingKeys.length; r++) {
      if (String(existingKeys[r][0]) === targetKey) {
        sheet.getRange(r + 2, 1, 1, headers.length).setValues([rowValues]);
        return { action: 'updated', id: targetKey };
      }
    }
  }

  sheet.appendRow(rowValues);
  return { action: 'inserted', id: targetKey };
}

function deleteRow_(ss, sheetName, id, keyField) {
  var sheet = getOrCreateSheet_(ss, sheetName);
  var headers = SHEET_SCHEMAS[sheetName];
  var keyCol = keyField || headers[0];
  var keyIdx = headers.indexOf(keyCol);
  if (keyIdx === -1) keyIdx = 0;

  var targetKey = String(id);
  var lastRow = sheet.getLastRow();
  if (lastRow <= 1) return { deleted: false };

  var existingKeys = sheet.getRange(2, keyIdx + 1, lastRow - 1, 1).getValues();
  for (var r = existingKeys.length - 1; r >= 0; r--) {
    if (String(existingKeys[r][0]) === targetKey) {
      sheet.deleteRow(r + 2);
      return { deleted: true, id: targetKey };
    }
  }
  return { deleted: false, id: targetKey };
}

function replaceSettings_(ss, settingsObj) {
  var sheet = getOrCreateSheet_(ss, 'shop_settings');
  var keys = Object.keys(settingsObj || {});

  if (sheet.getLastRow() > 1) {
    sheet.deleteRows(2, sheet.getLastRow() - 1);
  }

  if (keys.length === 0) return { updated: 0 };

  var rows = [];
  for (var i = 0; i < keys.length; i++) {
    var k = keys[i];
    var v = settingsObj[k];
    if (v === undefined) continue;
    rows.push([k, v === null ? '' : String(v)]);
  }

  if (rows.length > 0) {
    sheet.getRange(2, 1, rows.length, 2).setValues(rows);
  }

  return { updated: rows.length };
}

function doGet(e) {
  try {
    var token = (e && e.parameter && e.parameter.token) ? e.parameter.token : '';
    if (!verifyToken_(token)) {
      return jsonResponse_({ ok: false, error: 'Unauthorized token' });
    }
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    return jsonResponse_({
      ok: true,
      service: 'Wangik Google Sheets API',
      spreadsheetName: ss.getName(),
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  var hasLock = false;

  try {
    var rawBody = (e && e.postData && e.postData.contents) ? e.postData.contents : '{}';
    var payload = JSON.parse(rawBody);

    if (!verifyToken_(payload.token || '')) {
      return jsonResponse_({ ok: false, error: 'Unauthorized: token tidak cocok' });
    }

    var action = payload.action || 'ping';
    var ss = SpreadsheetApp.getActiveSpreadsheet();

    if (action === 'ping') {
      setupSheets();
      var counts = {};
      var names = Object.keys(SHEET_SCHEMAS);
      for (var i = 0; i < names.length; i++) {
        var s = ss.getSheetByName(names[i]);
        counts[names[i]] = s ? Math.max(0, s.getLastRow() - 1) : 0;
      }
      return jsonResponse_({
        ok: true,
        spreadsheetName: ss.getName(),
        spreadsheetId: ss.getId(),
        counts: counts,
        timestamp: new Date().toISOString()
      });
    }

    if (action === 'loadAll') {
      setupSheets();
      var settings = readSettingsObject_(ss);
      return jsonResponse_({
        ok: true,
        spreadsheetName: ss.getName(),
        data: {
          users: readSheetRows_(ss, 'users'),
          perfumes: readSheetRows_(ss, 'perfumes'),
          orders: readSheetRows_(ss, 'orders'),
          transactions: readSheetRows_(ss, 'transactions'),
          categories: readSheetRows_(ss, 'categories'),
          sizes: readSheetRows_(ss, 'sizes'),
          aromas: readSheetRows_(ss, 'aromas'),
          paymentMethods: readSheetRows_(ss, 'payment_methods'),
          settings: settings,
          promoSlides: readSheetRows_(ss, 'promo_slides'),
          reviews: readSheetRows_(ss, 'reviews'),
          faqs: readSheetRows_(ss, 'faqs')
        }
      });
    }

    if (action === 'sendEmail') {
      var recipients = Array.isArray(payload.to) ? payload.to.join(',') : String(payload.to || '');
      if (!recipients || !payload.subject) {
        return jsonResponse_({ ok: false, error: 'Parameter to dan subject wajib diisi' });
      }
      MailApp.sendEmail({
        to: recipients,
        subject: String(payload.subject),
        htmlBody: String(payload.htmlBody || ''),
        name: String(payload.fromName || 'Wangik Parfumerie')
      });
      return jsonResponse_({ ok: true, sent: true });
    }

    // Mutating operations acquire script lock to prevent race conditions
    hasLock = lock.tryLock(15000);
    if (!hasLock) {
      return jsonResponse_({ ok: false, error: 'Server spreadsheet sedang sibuk, silakan coba lagi.' });
    }

    if (action === 'upsert') {
      var resUpsert = upsertRow_(ss, payload.sheet, payload.row, payload.keyField);
      return jsonResponse_({ ok: true, result: resUpsert });
    }

    if (action === 'delete') {
      var resDel = deleteRow_(ss, payload.sheet, payload.id, payload.keyField);
      return jsonResponse_({ ok: true, result: resDel });
    }

    if (action === 'batchUpsert') {
      var ops = payload.operations || [];
      var results = [];
      for (var j = 0; j < ops.length; j++) {
        var op = ops[j];
        if (op.type === 'delete') {
          results.push(deleteRow_(ss, op.sheet, op.id, op.keyField));
        } else {
          results.push(upsertRow_(ss, op.sheet, op.row, op.keyField));
        }
      }
      return jsonResponse_({ ok: true, results: results });
    }

    if (action === 'replaceSettings') {
      var resSettings = replaceSettings_(ss, payload.settings || {});
      return jsonResponse_({ ok: true, result: resSettings });
    }

    return jsonResponse_({ ok: false, error: 'Action tidak dikenal: ' + action });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  } finally {
    if (hasLock) {
      lock.releaseLock();
    }
  }
}
