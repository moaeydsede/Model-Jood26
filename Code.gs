/****************************************************
 * Good Kids VIP — Google Apps Script Backend (CORS-free)
 * ✅ Works with GitHub Pages using JSONP (script-tag), so no "Failed to fetch"
 *
 * Endpoints:
 * 1) Products (JSON / JSONP):
 *    GET  /exec?api=products
 *    GET  /exec?api=products&callback=cb
 *
 * 2) Submit order (JSON / JSONP):
 *    POST /exec  (body JSON)
 *    GET  /exec?api=submit&payload=BASE64URL_JSON&callback=cb
 *
 * Deploy as Web App:
 *   Execute as: Me
 *   Who has access: Anyone
 ****************************************************/

const CONFIG = {
  FOLDER_ID: "1v_jFj7cQ3ZXiJc-9VWhss7nuzWoPBiws",
  SHEET_ID:  "11p7dGM3aqQamguDftWlGmVs0Oh0HkdUCR2bcXaEPByQ",
  WHATSAPP:  "201066031078",
  CACHE_SECONDS: 6 * 60 * 60,
};

function doGet(e) {
  try {
    const p = (e && e.parameter) ? e.parameter : {};
    const api = String(p.api || "").toLowerCase();
    const cb  = String(p.callback || "").trim();

    let data;
    if (api === "products") {
      data = { ok: true, products: getProducts_() };
      return respond_(data, cb);
    }

    if (api === "submit") {
      const payload = String(p.payload || "");
      if (!payload) throw new Error("Missing payload");
      const order = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(payload)).getDataAsString("utf-8"));
      const whatsappUrl = submitOrder_(order);
      data = { ok: true, whatsappUrl: whatsappUrl };
      return respond_(data, cb);
    }

    if (api === "ping") {
      data = { ok: true, time: new Date().toISOString() };
      return respond_(data, cb);
    }

    data = { ok: true, message: "Good Kids VIP API running. Use ?api=products or ?api=submit" };
    return respond_(data, cb);

  } catch (err) {
    return respond_({ ok: false, error: String(err && err.message ? err.message : err) }, (e && e.parameter && e.parameter.callback) ? e.parameter.callback : "");
  }
}

function doPost(e) {
  try {
    const body = e && e.postData && e.postData.contents ? e.postData.contents : "";
    const order = body ? JSON.parse(body) : null;
    if (!order) throw new Error("Missing JSON body");
    const whatsappUrl = submitOrder_(order);
    return json_( { ok: true, whatsappUrl } );
  } catch (err) {
    return json_( { ok: false, error: String(err && err.message ? err.message : err) } );
  }
}

/** ===== JSONP / JSON responder (CORS-free via script tag) ===== */
function respond_(obj, callback) {
  if (callback) {
    const safeCb = String(callback).replace(/[^\w$.]/g, ""); // basic sanitize
    const js = `${safeCb}(${JSON.stringify(obj)});`;
    return ContentService.createTextOutput(js).setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return json_(obj);
}

function json_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

/** ===== Products ===== */
function getProducts_() {
  const cache = CacheService.getScriptCache();
  const cached = cache.get("products_v4");
  if (cached) return JSON.parse(cached);

  const folder = DriveApp.getFolderById(CONFIG.FOLDER_ID);
  const files = folder.getFiles();

  const list = [];
  while (files.hasNext()) {
    const f = files.next();
    const mime = f.getMimeType() || "";
    if (!mime.startsWith("image/")) continue;

    const model = stripExt_(f.getName());
    const num = parseInt(model, 10);

    const section = (!isNaN(num) && num < 1000)
      ? model.substring(0, 1)
      : model.substring(0, 2);

    list.push({ id: f.getId(), model, section });
  }

  list.sort((a, b) => String(a.model).localeCompare(String(b.model), "ar"));
  cache.put("products_v4", JSON.stringify(list), CONFIG.CACHE_SECONDS);
  return list;
}

function stripExt_(name) {
  return String(name || "").replace(/\.[^/.]+$/, "");
}

/** ===== Orders ===== */
function submitOrder_(order) {
  const name = clean_(order.name);
  const phone = clean_(order.phone);
  const address = clean_(order.address);
  const shipping = clean_(order.shipping);

  const items = Array.isArray(order.items) ? order.items : [];
  if (!name || !phone || items.length === 0) throw new Error("بيانات ناقصة: الاسم/الهاتف/السلة");

  const safeItems = items
    .map(it => ({ model: clean_(it.model), qty: Number(it.qty || 0) }))
    .filter(it => it.model && it.qty > 0);

  if (!safeItems.length) throw new Error("السلة فارغة");

  const total = safeItems.reduce((s, it) => s + it.qty, 0);

  const sh = SpreadsheetApp.openById(CONFIG.SHEET_ID).getSheets()[0];
  sh.appendRow([
    new Date(),
    name,
    phone,
    address,
    shipping,
    safeItems.map(i => `${i.model} × ${i.qty}`).join(" | "),
    total
  ]);

  let msg = `طلب جديد - Good Kids VIP\n\n`;
  safeItems.forEach(i => { msg += `موديل ${i.model} × ${i.qty}\n`; });
  msg += `\nإجمالي السيريات: ${total}`;
  msg += `\nالاسم: ${name}`;
  msg += `\nالهاتف: ${phone}`;
  if (address) msg += `\nالعنوان: ${address}`;
  if (shipping) msg += `\nشركة الشحن: ${shipping}`;

  return `https://wa.me/${CONFIG.WHATSAPP}?text=${encodeURIComponent(msg)}`;
}

function clean_(v) {
  return String(v == null ? "" : v).trim();
}
