import { Hono } from "hono";
import { cors } from "hono/cors";
import { appLogger } from "./middleware/logger";
import {
  apiRateLimiter,
  authRateLimiter,
  aiChatRateLimiter,
} from "./middleware/rate-limiter";
import { authRoutes } from "./routes/auth.routes";
import { publicRoutes } from "./routes/public.routes";
import { parentRoutes } from "./routes/parent.routes";
import { adminRoutes } from "./routes/admin.routes";
import { adminCommunityRoutes } from "./routes/admin-community.routes";
import { communityRoutes } from "./routes/community.routes";
import { gameRoutes } from "./routes/game.routes";
import { nutritionRoutes } from "./routes/nutrition.routes";
import { mediaRoutes } from "./routes/media.routes";

export const apiApp = new Hono()
  .basePath("/api")
  // 0. CORS support for cross-origin mobile web / PWA clients
  .use(
    "*",
    cors({
      origin: (origin) => origin || "*",
      allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
      allowHeaders: ["Content-Type", "Authorization", "Accept"],
      credentials: true,
      maxAge: 86400,
    })
  )
  // 1. Request logging for all API calls
  .use("*", appLogger())
  // 2. Global API rate limit (120 req/min per IP, excludes /health & /media)
  .use("*", apiRateLimiter)
  // 3. Stricter rate limit on auth endpoints (15 req/min per IP)
  .use("/auth/*", authRateLimiter)
  // 4. Stricter rate limit on AI chat (20 req/min per IP)
  .use("/chat", aiChatRateLimiter)
  .get("/health", (c) => {
    return c.json({
      status: "ok",
      runtime: "bun-hono",
      timestamp: new Date().toISOString(),
    });
  })
  .route("/", mediaRoutes)
  .route("/auth", authRoutes)
  .route("/admin", adminRoutes)
  .route("/admin", adminCommunityRoutes)
  .route("/", communityRoutes)
  .route("/", gameRoutes)
  .route("/", nutritionRoutes)
  .route("/", publicRoutes)
  .route("/", parentRoutes);

export type AppType = typeof apiApp;
