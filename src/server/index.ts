import { Hono } from "hono";
import { serveStatic } from "hono/bun";
import { apiApp } from "./app";
import { getServerEnv } from "./env";

const env = getServerEnv();
const app = new Hono();

// Mount all /api/* routes
app.route("/", apiApp);

// Convenience routes for web games (Kebun Gizi Pixel & Buku Cerita)
app.get("/kebun-gizi", (c) => c.redirect("/kebun-gizi/index.html", 302));
app.get("/kebun-gizi/", serveStatic({ path: "./dist/kebun-gizi/index.html" }));
app.get("/buku-cerita", (c) => c.redirect("/buku-cerita/index.html", 302));
app.get("/buku-cerita/", serveStatic({ path: "./dist/buku-cerita/index.html" }));

// Serve static assets from Vite build output (./dist)
app.use("/*", serveStatic({ root: "./dist" }));

// SPA fallback to index.html for client-side routes
app.get("*", serveStatic({ path: "./dist/index.html" }));

const maxRequestBodySize =
  Math.max(128, env.MAX_VIDEO_UPLOAD_MB + 16) * 1024 * 1024;

console.log(`[Si-Cehat] Hono + Bun server listening on http://localhost:${env.PORT}`);

export default {
  port: env.PORT,
  maxRequestBodySize,
  fetch: app.fetch,
};
