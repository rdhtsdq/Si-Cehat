import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";
import http from "node:http";
import { Readable } from "node:stream";

/**
 * Bridge plugin for Flutter WebView development.
 * Allows Flutter apps hardcoded or configured to http://localhost:5173 to reach the unified Si-Cehat app.
 */
function port5173BridgePlugin(): Plugin {
  return {
    name: "port-5173-bridge",
    configureServer(server) {
      const port = Number(process.env.VITE_BRIDGE_PORT || 5173);
      if (server.config.server.port === port) return;

      const bridgeServer = http.createServer((req, res) => {
        server.middlewares(req, res);
      });

      bridgeServer.listen(port, "0.0.0.0", () => {
        console.log(`[PlayLab Bridge] Listening on http://localhost:${port} -> forwarding to unified app!`);
      });

      bridgeServer.on("error", (err: any) => {
        if (err.code === "EADDRINUSE") {
          console.log(`[PlayLab Bridge] Port ${port} already in use, skipping secondary listener.`);
        } else {
          console.warn(`[PlayLab Bridge] Port ${port} warning:`, err.message);
        }
      });

      server.httpServer?.on("close", () => {
        bridgeServer.close();
      });
    },
  };
}

/**
 * In-process Hono API middleware for Vite dev server.
 * Runs both Frontend HMR and Backend API in a single process to minimize RAM usage on 8 GB systems.
 */
function honoDevPlugin(): Plugin {
  return {
    name: "hono-dev-middleware",
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        if (req.url === "/kebun-gizi" || req.url === "/kebun-gizi/") {
          req.url = "/kebun-gizi/index.html";
        } else if (req.url === "/buku-cerita" || req.url === "/buku-cerita/") {
          req.url = "/buku-cerita/index.html";
        }
        next();
      });

      server.middlewares.use(async (req, res, next) => {
        if (!req.url || !req.url.startsWith("/api")) {
          return next();
        }

        try {
          const mod = await server.ssrLoadModule("/src/server/app.ts");
          const apiApp = mod.apiApp;

          const protocol = "http";
          const host = req.headers.host || "localhost:3000";
          const url = new URL(req.url, `${protocol}://${host}`);

          const headers = new Headers();
          for (const [key, value] of Object.entries(req.headers)) {
            if (Array.isArray(value)) {
              for (const v of value) headers.append(key, v);
            } else if (typeof value === "string") {
              headers.set(key, value);
            }
          }

          const hasBody = req.method !== "GET" && req.method !== "HEAD";
          const chunks: Buffer[] = [];
          if (hasBody) {
            for await (const chunk of req) {
              chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
            }
          }

          const webReq = new Request(url.toString(), {
            method: req.method || "GET",
            headers,
            body: hasBody && chunks.length > 0 ? Buffer.concat(chunks) : undefined,
          });

          const webRes: Response = await apiApp.fetch(webReq);
          res.statusCode = webRes.status;

          webRes.headers.forEach((val, key) => {
            if (key.toLowerCase() === "set-cookie") {
              const cookies = webRes.headers.getSetCookie?.() ?? [val];
              res.setHeader("set-cookie", cookies);
            } else {
              res.setHeader(key, val);
            }
          });

          if (req.method === "HEAD" || !webRes.body) {
            res.end();
          } else {
            const nodeStream = Readable.fromWeb(webRes.body as any);
            nodeStream.on("error", () => {
              if (!res.writableEnded) res.end();
            });
            nodeStream.pipe(res);
          }
        } catch (err) {
          console.error("[hono-dev-middleware] Error handling API request:", err);
          res.statusCode = 500;
          res.setHeader("content-type", "application/json");
          res.end(
            JSON.stringify({
              error: { message: "Terjadi kesalahan pada server internal." },
            })
          );
        }
      });
    },
  };
}

const rootDir = import.meta.dirname;

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  for (const [key, value] of Object.entries(env)) {
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }

  return {
    plugins: [react(), tailwindcss(), honoDevPlugin(), port5173BridgePlugin()],
    resolve: {
      alias: {
        "@": path.resolve(rootDir, "./src"),
        "next/link": path.resolve(rootDir, "./src/client/compat/next-link.tsx"),
        "next/navigation": path.resolve(rootDir, "./src/client/compat/next-navigation.ts"),
        "next-auth/react": path.resolve(rootDir, "./src/client/compat/next-auth-react.ts"),
      },
    },
    server: {
      host: true,
      port: 3000,
      strictPort: false,
    },
    build: {
      outDir: "dist",
      emptyOutDir: true,
      sourcemap: false,
    },
  };
});
