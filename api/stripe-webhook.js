const crypto = require("node:crypto");
const { getSecretKey, sendJson } = require("../lib/stripe");

const MAX_BODY_BYTES = 1024 * 1024;
const SIGNATURE_TOLERANCE_SECONDS = 300;

async function readRawBody(req) {
  const chunks = [];
  let length = 0;
  for await (const chunk of req) {
    length += chunk.length;
    if (length > MAX_BODY_BYTES) {
      const error = new Error("A webhook kérés túl nagy.");
      error.statusCode = 413;
      throw error;
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

function verifySignature(payload, signatureHeader, secret) {
  const parts = signatureHeader.split(",").map((part) => part.trim().split("="));
  const timestamp = parts.find(([key]) => key === "t")?.[1];
  const signatures = parts.filter(([key]) => key === "v1").map(([, value]) => value);
  if (!timestamp || !/^\d+$/.test(timestamp) || signatures.length === 0) return false;
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > SIGNATURE_TOLERANCE_SECONDS) return false;
  const expected = crypto.createHmac("sha256", secret).update(`${timestamp}.${payload}`).digest();
  return signatures.some((signature) => {
    if (!/^[a-f0-9]{64}$/i.test(signature)) return false;
    const actual = Buffer.from(signature, "hex");
    return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
  });
}

module.exports = async function stripeWebhook(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return sendJson(res, 405, { error: "Ez a végpont POST kérést fogad." });
  }
  try {
    getSecretKey();
    const secret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!secret || !secret.startsWith("whsec_")) {
      return sendJson(res, 503, { error: "A Stripe webhook tesztkulcs nincs beállítva." });
    }
    const payload = await readRawBody(req);
    const signature = req.headers["stripe-signature"];
    if (typeof signature !== "string" || !verifySignature(payload, signature, secret)) {
      return sendJson(res, 400, { error: "Érvénytelen vagy lejárt Stripe-aláírás." });
    }
    let event;
    try {
      event = JSON.parse(payload.toString("utf8"));
    } catch {
      return sendJson(res, 400, { error: "A webhook törzse nem érvényes JSON." });
    }
    const session = event.data?.object;
    if (
      ["checkout.session.completed", "checkout.session.async_payment_succeeded"].includes(event.type) &&
      session?.metadata?.store_mode === "demo"
    ) {
      console.info("Verified demo Stripe checkout event.", {
        eventId: event.id,
        eventType: event.type,
        sessionId: session.id,
        paymentStatus: session.payment_status
      });
    }
    return sendJson(res, 200, { received: true });
  } catch (error) {
    console.error("Stripe webhook processing failed.", error);
    return sendJson(res, error.statusCode || 500, { error: error.message || "A webhook feldolgozása sikertelen." });
  }
};

module.exports.config = { api: { bodyParser: false } };
