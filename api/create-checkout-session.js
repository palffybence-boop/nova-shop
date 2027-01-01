const { getSecretKey, stripeRequest, getSiteUrl, sendJson } = require("../lib/stripe");
const PRODUCTS = Object.fromEntries(require("../catalog").map((product) => [product.id, product]));

const MAX_QUANTITY = 10;
const MAX_LINES = 20;

function validateItems(body) {
  if (!body || !Array.isArray(body.items) || body.items.length === 0 || body.items.length > MAX_LINES) {
    const error = new Error("A kosár üres vagy túl sok különböző tételt tartalmaz.");
    error.statusCode = 400;
    throw error;
  }
  const aggregated = new Map();
  for (const item of body.items) {
    if (!item || typeof item.id !== "string" || !Object.hasOwn(PRODUCTS, item.id)) {
      const error = new Error("A kosár ismeretlen mintaterméket tartalmaz.");
      error.statusCode = 400;
      throw error;
    }
    const product = PRODUCTS[item.id];
    const size = Number(item.size);
    if (!Number.isInteger(size) || !product.sizes.includes(size)) {
      const error = new Error("Érvénytelen cipőméret.");
      error.statusCode = 400;
      throw error;
    }
    if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > MAX_QUANTITY) {
      const error = new Error(`A mennyiség 1 és ${MAX_QUANTITY} között lehet.`);
      error.statusCode = 400;
      throw error;
    }
    const key = `${item.id}:${size}`;
    const quantity = (aggregated.get(key)?.quantity || 0) + item.quantity;
    if (quantity > MAX_QUANTITY) {
      const error = new Error(`Egy termékből legfeljebb ${MAX_QUANTITY} darab tehető a kosárba.`);
      error.statusCode = 400;
      throw error;
    }
    aggregated.set(key, { id: item.id, size, quantity });
  }
  return [...aggregated.values()];
}

module.exports = async function createCheckoutSession(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return sendJson(res, 405, { error: "Ez a végpont POST kérést fogad." });
  }
  try {
    const items = validateItems(req.body);
    getSecretKey();
    const params = new URLSearchParams();
    const baseUrl = getSiteUrl();
    params.set("mode", "payment");
    params.set("success_url", `${baseUrl}/?checkout=success&session_id={CHECKOUT_SESSION_ID}`);
    params.set("cancel_url", `${baseUrl}/?checkout=cancel`);
    params.set("metadata[store_mode]", "demo");
    params.set("submit_type", "pay");
    items.forEach((item, index) => {
      const product = PRODUCTS[item.id];
      params.set(`line_items[${index}][quantity]`, String(item.quantity));
      params.set(`line_items[${index}][price_data][currency]`, "huf");
      params.set(`line_items[${index}][price_data][unit_amount]`, String(product.price));
      params.set(`line_items[${index}][price_data][product_data][name]`, `${product.name} — EU ${item.size}`);
      params.set(`line_items[${index}][price_data][product_data][description]`, "Tesztüzemű mintatermék; nem hoz létre valódi rendelést.");
      params.set(`line_items[${index}][price_data][product_data][metadata][demo]`, "true");
    });
    const session = await stripeRequest("/checkout/sessions", { method: "POST", body: params });
    return sendJson(res, 200, { url: session.url });
  } catch (error) {
    console.error("Checkout session creation failed.", error);
    return sendJson(res, error.statusCode || 500, { error: error.message || "A checkout létrehozása nem sikerült." });
  }
};
