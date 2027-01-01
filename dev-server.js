const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const createCheckoutSession = require("./api/create-checkout-session");
const checkoutStatus = require("./api/checkout-status");
const stripeWebhook = require("./api/stripe-webhook");

const ROOT = __dirname;
const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".svg": "image/svg+xml"
};
const STATIC_FILES = new Set(["/", "/index.html", "/styles.css", "/script.js", "/catalog.js"]);
const API_HANDLERS = {
  "/api/create-checkout-session": createCheckoutSession,
  "/api/checkout-status": checkoutStatus,
  "/api/stripe-webhook": stripeWebhook
};
const MAX_JSON_BYTES = 32 * 1024;

function sendError(res, statusCode, message) {
  res.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  res.end(JSON.stringify({ error: message }));
}

async function parseJsonBody(req) {
  const chunks = [];
  let length = 0;
  for await (const chunk of req) {
    length += chunk.length;
    if (length > MAX_JSON_BYTES) {
      const error = new Error("A kérés túl nagy.");
      error.statusCode = 413;
      throw error;
    }
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    const error = new Error("A kérés törzse nem érvényes JSON.");
    error.statusCode = 400;
    throw error;
  }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  const handler = API_HANDLERS[url.pathname];
  if (handler) {
    req.query = Object.fromEntries(url.searchParams.entries());
    if (url.pathname === "/api/create-checkout-session") {
      try {
        req.body = await parseJsonBody(req);
      } catch (error) {
        return sendError(res, error.statusCode || 400, error.message);
      }
    }
    return handler(req, res);
  }

  let filePath;
  if (STATIC_FILES.has(url.pathname)) {
    filePath = path.join(ROOT, url.pathname === "/" ? "index.html" : url.pathname.slice(1));
  } else if (url.pathname.startsWith("/assets/") && /^\/assets\/[a-z0-9-]+\.svg$/.test(url.pathname)) {
    filePath = path.join(ROOT, url.pathname.slice(1));
  } else {
    return sendError(res, 404, "Not found");
  }

  fs.stat(filePath, (error, stats) => {
    if (error || !stats.isFile()) return sendError(res, 404, "Not found");
    res.writeHead(200, {
      "Content-Type": MIME_TYPES[path.extname(filePath)] || "application/octet-stream",
      "Content-Length": stats.size,
      "X-Content-Type-Options": "nosniff"
    });
    fs.createReadStream(filePath).pipe(res);
  });
});

const port = Number(process.env.PORT) || 3000;
server.listen(port, "0.0.0.0", () => {
  console.info(`NOVA demo shop available at http://localhost:${port}`);
});
