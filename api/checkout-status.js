const { stripeRequest, sendJson } = require("../lib/stripe");

module.exports = async function checkoutStatus(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return sendJson(res, 405, { error: "Ez a végpont GET kérést fogad." });
  }
  const sessionId = typeof req.query?.session_id === "string" ? req.query.session_id : "";
  if (!/^cs_test_[A-Za-z0-9]+$/.test(sessionId)) {
    return sendJson(res, 400, { error: "Érvénytelen Stripe teszt-checkout azonosító." });
  }
  try {
    const session = await stripeRequest(`/checkout/sessions/${encodeURIComponent(sessionId)}`);
    if (session.metadata?.store_mode !== "demo") {
      return sendJson(res, 404, { error: "A teszt-checkout nem található." });
    }
    return sendJson(res, 200, {
      paymentStatus: session.payment_status,
      currency: session.currency,
      amountTotal: session.amount_total
    });
  } catch (error) {
    console.error("Checkout status lookup failed.", error);
    return sendJson(res, error.statusCode || 500, { error: error.message || "A fizetés állapota nem ellenőrizhető." });
  }
};
