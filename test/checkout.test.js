const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const createCheckoutSession = require("../api/create-checkout-session");
const checkoutStatus = require("../api/checkout-status");
const stripeWebhook = require("../api/stripe-webhook");

class MockResponse {
  headers = {};
  statusCode = 200;
  body = "";

  setHeader(name, value) {
    this.headers[name.toLowerCase()] = value;
  }

  end(body = "") {
    this.body = body;
  }

  json() {
    return JSON.parse(this.body);
  }
}

function request(method, body, query = {}) {
  return { method, body, query, headers: {} };
}

function mockFetch(result, status = 200) {
  const originalFetch = global.fetch;
  const calls = [];
  global.fetch = async (url, options) => {
    calls.push({ url: String(url), options });
    return {
      ok: status >= 200 && status < 300,
      status,
      json: async () => result
    };
  };
  return {
    calls,
    restore() { global.fetch = originalFetch; }
  };
}

test("checkout uses the server catalog price and test mode only", async () => {
  const oldSecret = process.env.STRIPE_SECRET_KEY;
  const oldSite = process.env.SITE_URL;
  process.env.STRIPE_SECRET_KEY = "sk_test_example";
  process.env.SITE_URL = "https://shop.example";
  const stripe = mockFetch({ url: "https://checkout.stripe.com/c/pay/cs_test_example" });
  try {
    const res = new MockResponse();
    await createCheckoutSession(request("POST", {
      items: [{ id: "air-force-1", size: 42, quantity: 2, price: 1 }]
    }), res);
    assert.equal(res.statusCode, 200);
    assert.match(res.json().url, /^https:\/\/checkout\.stripe\.com/);
    const body = new URLSearchParams(stripe.calls[0].options.body);
    assert.equal(body.get("line_items[0][price_data][unit_amount]"), "42990");
    assert.equal(body.get("line_items[0][quantity]"), "2");
    assert.equal(body.get("metadata[store_mode]"), "demo");
    assert.match(body.get("success_url"), /shop\.example\/\?checkout=success/);
  } finally {
    stripe.restore();
    if (oldSecret === undefined) delete process.env.STRIPE_SECRET_KEY;
    else process.env.STRIPE_SECRET_KEY = oldSecret;
    if (oldSite === undefined) delete process.env.SITE_URL;
    else process.env.SITE_URL = oldSite;
  }
});

test("checkout rejects unknown products, sizes, invalid quantities, and live Stripe keys", async (t) => {
  const oldSecret = process.env.STRIPE_SECRET_KEY;
  const oldSite = process.env.SITE_URL;
  process.env.STRIPE_SECRET_KEY = "sk_test_example";
  process.env.SITE_URL = "https://shop.example";
  t.after(() => {
    if (oldSecret === undefined) delete process.env.STRIPE_SECRET_KEY;
    else process.env.STRIPE_SECRET_KEY = oldSecret;
    if (oldSite === undefined) delete process.env.SITE_URL;
    else process.env.SITE_URL = oldSite;
  });

  for (const item of [
    { id: "not-a-product", size: 42, quantity: 1 },
    { id: "air-force-1", size: 99, quantity: 1 },
    { id: "air-force-1", size: 42, quantity: 11 }
  ]) {
    const res = new MockResponse();
    await createCheckoutSession(request("POST", { items: [item] }), res);
    assert.equal(res.statusCode, 400);
  }
  const duplicateRes = new MockResponse();
  await createCheckoutSession(request("POST", {
    items: [
      { id: "air-force-1", size: 42, quantity: 6 },
      { id: "air-force-1", size: 42, quantity: 6 }
    ]
  }), duplicateRes);
  assert.equal(duplicateRes.statusCode, 400);

  process.env.STRIPE_SECRET_KEY = "sk_live_do_not_charge";
  const liveRes = new MockResponse();
  await createCheckoutSession(request("POST", {
    items: [{ id: "air-force-1", size: 42, quantity: 1 }]
  }), liveRes);
  assert.equal(liveRes.statusCode, 503);
  assert.match(liveRes.json().error, /valódi fizetést nem fogad/);
});

test("checkout status accepts only a demo test session", async (t) => {
  const oldSecret = process.env.STRIPE_SECRET_KEY;
  process.env.STRIPE_SECRET_KEY = "sk_test_example";
  t.after(() => {
    if (oldSecret === undefined) delete process.env.STRIPE_SECRET_KEY;
    else process.env.STRIPE_SECRET_KEY = oldSecret;
  });

  const stripe = mockFetch({ metadata: { store_mode: "demo" }, payment_status: "paid", currency: "huf", amount_total: 42990 });
  try {
    const res = new MockResponse();
    await checkoutStatus(request("GET", null, { session_id: "cs_test_example123" }), res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.json().paymentStatus, "paid");
    const invalidRes = new MockResponse();
    await checkoutStatus(request("GET", null, { session_id: "cs_live_example" }), invalidRes);
    assert.equal(invalidRes.statusCode, 400);
  } finally {
    stripe.restore();
  }
});

test("webhook verifies Stripe signatures and rejects bad signatures", async (t) => {
  const oldSecret = process.env.STRIPE_SECRET_KEY;
  const oldWebhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  process.env.STRIPE_SECRET_KEY = "sk_test_example";
  process.env.STRIPE_WEBHOOK_SECRET = "whsec_example";
  t.after(() => {
    if (oldSecret === undefined) delete process.env.STRIPE_SECRET_KEY;
    else process.env.STRIPE_SECRET_KEY = oldSecret;
    if (oldWebhookSecret === undefined) delete process.env.STRIPE_WEBHOOK_SECRET;
    else process.env.STRIPE_WEBHOOK_SECRET = oldWebhookSecret;
  });

  const body = Buffer.from(JSON.stringify({
    id: "evt_example",
    type: "checkout.session.completed",
    data: { object: { id: "cs_test_example", payment_status: "paid", metadata: { store_mode: "demo" } } }
  }));
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = crypto.createHmac("sha256", process.env.STRIPE_WEBHOOK_SECRET)
    .update(`${timestamp}.${body}`)
    .digest("hex");
  const makeRequest = (header) => ({
    method: "POST",
    headers: { "stripe-signature": header },
    async *[Symbol.asyncIterator]() { yield body; }
  });
  const validRes = new MockResponse();
  await stripeWebhook(makeRequest(`t=${timestamp},v1=${signature}`), validRes);
  assert.equal(validRes.statusCode, 200);
  assert.equal(validRes.json().received, true);
  const invalidRes = new MockResponse();
  await stripeWebhook(makeRequest(`t=${timestamp},v1=${"0".repeat(64)}`), invalidRes);
  assert.equal(invalidRes.statusCode, 400);
});
