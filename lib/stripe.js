const STRIPE_API = "https://api.stripe.com/v1";

function getSecretKey() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key || !key.startsWith("sk_test_")) {
    const error = new Error("A checkout nincs beállítva Stripe tesztmódban. A mintaáruház valódi fizetést nem fogad.");
    error.statusCode = 503;
    throw error;
  }
  return key;
}

async function stripeRequest(path, options = {}) {
  let response;
  try {
    response = await fetch(`${STRIPE_API}${path}`, {
      ...options,
      signal: options.signal || AbortSignal.timeout(12000),
      headers: {
        Authorization: `Bearer ${getSecretKey()}`,
        ...(options.body ? { "Content-Type": "application/x-www-form-urlencoded" } : {}),
        ...options.headers
      }
    });
  } catch (cause) {
    if (cause.name !== "AbortError" && cause.name !== "TimeoutError") throw cause;
    const error = new Error("A Stripe teszt-checkout nem válaszolt időben.");
    error.statusCode = 502;
    throw error;
  }
  const result = await response.json();
  if (!response.ok) {
    const error = new Error(result.error?.message || "A Stripe teszt-checkout kérése sikertelen.");
    error.statusCode = response.status >= 500 ? 502 : 400;
    throw error;
  }
  return result;
}

function getSiteUrl() {
  const configured = process.env.SITE_URL || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "");
  if (!configured) {
    const error = new Error("Hiányzik a SITE_URL vagy a VERCEL_URL beállítás.");
    error.statusCode = 503;
    throw error;
  }
  let parsed;
  try {
    parsed = new URL(configured);
  } catch {
    const error = new Error("A SITE_URL beállítás nem érvényes URL.");
    error.statusCode = 500;
    throw error;
  }
  const isLocal = ["localhost", "127.0.0.1"].includes(parsed.hostname);
  if ((!isLocal && parsed.protocol !== "https:") || parsed.username || parsed.password || parsed.search || parsed.hash) {
    const error = new Error("A SITE_URL csak HTTPS-es webcímet tartalmazhat.");
    error.statusCode = 500;
    throw error;
  }
  return parsed.origin;
}

function sendJson(res, statusCode, data) {
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(data));
}

module.exports = { getSecretKey, stripeRequest, getSiteUrl, sendJson };
