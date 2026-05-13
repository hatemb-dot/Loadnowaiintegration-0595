import { serve } from "bun";
import { join } from "path";

// ── Crash guards — never let a DB timeout or unhandled rejection kill the server ──
process.on("uncaughtException", (err) => {
  console.error("[server] uncaughtException (ignored):", err?.message ?? err);
});
process.on("unhandledRejection", (reason) => {
  console.error("[server] unhandledRejection (ignored):", (reason as any)?.message ?? reason);
});

// Load env manually since we're not in Vite
const envFile = Bun.file(join(import.meta.dir, "../../.env"));
if (await envFile.exists()) {
  const text = await envFile.text();
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const idx = trimmed.indexOf("=");
    if (idx < 0) continue;
    const key = trimmed.slice(0, idx).trim();
    const val = trimmed.slice(idx + 1).trim();
    if (!process.env[key]) process.env[key] = val;
  }
}

// Import Hono app AFTER env is set
const { default: app } = await import("./src/api/index.ts");

const distDir = join(import.meta.dir, "dist");

const MIME: Record<string, string> = {
  html: "text/html; charset=utf-8",
  js: "application/javascript",
  css: "text/css",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  svg: "image/svg+xml",
  ico: "image/x-icon",
  json: "application/json",
  woff2: "font/woff2",
  woff: "font/woff",
  ttf: "font/ttf",
};

const STATIC_HEADERS = {
  "X-Frame-Options": "ALLOWALL",
  "Content-Security-Policy": "frame-ancestors *",
};

function getCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin") || "*";
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Allow-Credentials": "true",
    "X-Frame-Options": "ALLOWALL",
    "Content-Security-Policy": "frame-ancestors *",
  };
}

serve({
  port: 4200,
  hostname: "0.0.0.0",
  async fetch(req) {
    const url = new URL(req.url);

    const corsHeaders = getCorsHeaders(req);

    // CORS preflight
    if (req.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    // API — pass to Hono
    if (url.pathname.startsWith("/api")) {
      const res = await app.fetch(req);
      const newHeaders = new Headers(res.headers);
      for (const [k, v] of Object.entries(corsHeaders)) newHeaders.set(k, v);
      return new Response(res.body, { status: res.status, headers: newHeaders });
    }

    // Static files from dist/
    let filePath = join(distDir, url.pathname === "/" ? "index.html" : url.pathname);

    const file = Bun.file(filePath);
    if (await file.exists()) {
      const ext = filePath.split(".").pop()?.toLowerCase() || "html";
      return new Response(file, {
        headers: {
          ...STATIC_HEADERS,
          "Content-Type": MIME[ext] || "application/octet-stream",
          "Cache-Control": ext === "html" ? "no-cache" : "public, max-age=31536000",
        },
      });
    }

    // SPA fallback → index.html
    return new Response(Bun.file(join(distDir, "index.html")), {
      headers: { ...STATIC_HEADERS, "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" },
    });
  },
});

console.log("✅ LoadNow AI running on http://0.0.0.0:4200");
