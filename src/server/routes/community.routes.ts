import { Hono } from "hono";
import { z } from "zod";
import { and, asc, desc, eq, gte, inArray, sql } from "drizzle-orm";
import { drizzleDb } from "../db";
import {
  communityPosts,
  communityComments,
  communityLikes,
  guardians,
} from "../db/schema";
import { getSession } from "../middleware/auth";
import { rateLimiter } from "../middleware/rate-limiter";

export const communityRoutes = new Hono();

const PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 50;

const communityPostRateLimiter = rateLimiter({
  windowMs: 60 * 60 * 1000,
  max: 5,
  message: "Terlalu banyak postingan. Silakan coba lagi nanti.",
});

const communityCommentRateLimiter = rateLimiter({
  windowMs: 60 * 60 * 1000,
  max: 20,
  message: "Terlalu banyak komentar. Silakan coba lagi nanti.",
});

export const createPostSchema = z.object({
  title: z
    .string()
    .trim()
    .min(8, "Judul minimal 8 karakter")
    .max(120, "Judul maksimal 120 karakter"),
  content: z
    .string()
    .trim()
    .min(10, "Isi minimal 10 karakter")
    .max(2000, "Isi maksimal 2000 karakter"),
});

export const createCommentSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, "Komentar tidak boleh kosong")
    .max(500, "Komentar maksimal 500 karakter"),
});

export const postStatusSchema = z.enum(["PUBLISHED", "HIDDEN"]);

const DEFAULT_AUTHOR_NAME = "Ibu";

/**
 * Masks an author's display name for privacy: keeps a leading "Ibu "/"Bunda "
 * prefix when present, then shows only the first initial of the name.
 *
 * Examples: "Ibu Rina Sasmita" -> "Ibu R***"; "Ratna" -> "R***"; "" -> "Ibu".
 */
export function maskAuthorName(name?: string | null): string {
  const raw = (name ?? "").trim();
  if (!raw) return DEFAULT_AUTHOR_NAME;

  const prefixMatch = raw.match(/^(ibu|bunda)\s+/i);
  const prefix = prefixMatch
    ? `${prefixMatch[1][0].toUpperCase()}${prefixMatch[1].slice(1).toLowerCase()} `
    : "";
  const rest = prefixMatch ? raw.slice(prefixMatch[0].length).trim() : raw;
  const first = rest[0]?.toUpperCase() ?? "I";
  return `${prefix}${first}***`;
}

export function toCommunityPostJson(
  row: typeof communityPosts.$inferSelect,
  opts: { authorName?: string | null; isMine?: boolean; likedByMe?: boolean } = {}
) {
  return {
    id: row.id,
    title: row.title,
    content: row.content,
    authorName: maskAuthorName(opts.authorName),
    isMine: opts.isMine ?? false,
    likedByMe: opts.likedByMe ?? false,
    likeCount: row.likeCount,
    commentCount: row.commentCount,
    status: row.status,
    createdAt: row.createdAt,
  };
}

export function toCommunityCommentJson(
  row: typeof communityComments.$inferSelect,
  opts: { authorName?: string | null; isMine?: boolean } = {}
) {
  return {
    id: row.id,
    postId: row.postId,
    content: row.content,
    authorName: maskAuthorName(opts.authorName),
    isMine: opts.isMine ?? false,
    createdAt: row.createdAt,
  };
}

async function resolveAuthorNames(guardianIds: string[]) {
  const unique = [...new Set(guardianIds)];
  if (unique.length === 0) return new Map<string, string | null>();
  const rows = await drizzleDb
    .select({ id: guardians.id, name: guardians.name })
    .from(guardians)
    .where(inArray(guardians.id, unique));
  return new Map(rows.map((r) => [r.id, r.name]));
}

// GET /api/community/posts?tab=all|popular|mine&limit&offset
communityRoutes.get("/community/posts", async (c) => {
  const session = await getSession(c);
  const viewerId = session?.user?.id ?? null;
  const tab = (c.req.query("tab") ?? "all").toLowerCase();
  const limit = Math.min(
    Number(c.req.query("limit")) || PAGE_SIZE,
    MAX_PAGE_SIZE
  );
  const offset = Number(c.req.query("offset")) || 0;

  if (tab === "mine" && !viewerId) {
    return c.json({ error: { message: "Harus login terlebih dahulu." } }, 401);
  }

  try {
    const conditions = [eq(communityPosts.status, "PUBLISHED")];
    if (tab === "mine") {
      conditions.push(eq(communityPosts.guardianId, viewerId!));
    }
    if (tab === "popular") {
      // "Populer" only considers the last 30 days.
      conditions.push(
        gte(
          communityPosts.createdAt,
          new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
        )
      );
    }

    const orderBy =
      tab === "popular"
        ? [
            desc(communityPosts.likeCount),
            desc(communityPosts.commentCount),
            desc(communityPosts.createdAt),
          ]
        : [desc(communityPosts.createdAt)];

    const rows = await drizzleDb
      .select()
      .from(communityPosts)
      .where(and(...conditions))
      .orderBy(...orderBy)
      .limit(limit + 1)
      .offset(offset);

    const hasMore = rows.length > limit;
    const page = rows.slice(0, limit);

    const authorNames = await resolveAuthorNames(page.map((p) => p.guardianId));
    const likedPostIds = new Set<string>();
    if (viewerId && page.length > 0) {
      const likes = await drizzleDb
        .select({ postId: communityLikes.postId })
        .from(communityLikes)
        .where(
          and(
            inArray(
              communityLikes.postId,
              page.map((p) => p.id)
            ),
            eq(communityLikes.guardianId, viewerId)
          )
        );
      likes.forEach((l) => likedPostIds.add(l.postId));
    }

    const posts = page.map((p) =>
      toCommunityPostJson(p, {
        authorName: authorNames.get(p.guardianId),
        isMine: p.guardianId === viewerId,
        likedByMe: likedPostIds.has(p.id),
      })
    );

    return c.json({ posts, hasMore });
  } catch (error) {
    console.error("Get community posts error:", error);
    return c.json({ error: { message: "Gagal memuat postingan komunitas." } }, 500);
  }
});

// GET /api/community/posts/:id
communityRoutes.get("/community/posts/:id", async (c) => {
  const session = await getSession(c);
  const viewerId = session?.user?.id ?? null;
  const id = c.req.param("id");

  try {
    const [post] = await drizzleDb
      .select()
      .from(communityPosts)
      .where(eq(communityPosts.id, id))
      .limit(1);
    if (!post) {
      return c.json({ error: { message: "Postingan tidak ditemukan." } }, 404);
    }

    const [author] = await drizzleDb
      .select({ name: guardians.name })
      .from(guardians)
      .where(eq(guardians.id, post.guardianId))
      .limit(1);

    let likedByMe = false;
    if (viewerId) {
      const [like] = await drizzleDb
        .select({ postId: communityLikes.postId })
        .from(communityLikes)
        .where(
          and(
            eq(communityLikes.postId, id),
            eq(communityLikes.guardianId, viewerId)
          )
        )
        .limit(1);
      likedByMe = Boolean(like);
    }

    return c.json({
      post: toCommunityPostJson(post, {
        authorName: author?.name,
        isMine: post.guardianId === viewerId,
        likedByMe,
      }),
    });
  } catch (error) {
    console.error("Get community post error:", error);
    return c.json({ error: { message: "Gagal memuat postingan." } }, 500);
  }
});

// POST /api/community/posts
communityRoutes.post("/community/posts", communityPostRateLimiter, async (c) => {
  const session = await getSession(c);
  if (!session?.user?.id) {
    return c.json({ error: { message: "Harus login terlebih dahulu." } }, 401);
  }

  const raw = await c.req.json().catch(() => null);
  const parsed = createPostSchema.safeParse(raw);
  if (!parsed.success) {
    return c.json(
      {
        error: {
          message: parsed.error.issues[0]?.message || "Input postingan tidak valid.",
        },
      },
      400
    );
  }

  try {
    const [post] = await drizzleDb
      .insert(communityPosts)
      .values({
        guardianId: session.user.id,
        title: parsed.data.title,
        content: parsed.data.content,
      })
      .returning();

    const [author] = await drizzleDb
      .select({ name: guardians.name })
      .from(guardians)
      .where(eq(guardians.id, post.guardianId))
      .limit(1);

    return c.json(
      {
        post: toCommunityPostJson(post, {
          authorName: author?.name,
          isMine: true,
          likedByMe: false,
        }),
      },
      201
    );
  } catch (error) {
    console.error("Create community post error:", error);
    return c.json({ error: { message: "Gagal membuat postingan." } }, 500);
  }
});

// POST /api/community/posts/:id/like (toggle)
communityRoutes.post("/community/posts/:id/like", async (c) => {
  const session = await getSession(c);
  if (!session?.user?.id) {
    return c.json({ error: { message: "Harus login terlebih dahulu." } }, 401);
  }

  const viewerId = session.user.id;
  const id = c.req.param("id");

  try {
    const [post] = await drizzleDb
      .select()
      .from(communityPosts)
      .where(eq(communityPosts.id, id))
      .limit(1);
    if (!post) {
      return c.json({ error: { message: "Postingan tidak ditemukan." } }, 404);
    }

    const result = await drizzleDb.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(communityLikes)
        .where(
          and(
            eq(communityLikes.postId, id),
            eq(communityLikes.guardianId, viewerId)
          )
        )
        .limit(1);

      if (existing) {
        await tx
          .delete(communityLikes)
          .where(
            and(
              eq(communityLikes.postId, id),
              eq(communityLikes.guardianId, viewerId)
            )
          );
        const likeCount = Math.max(0, post.likeCount - 1);
        await tx
          .update(communityPosts)
          .set({ likeCount })
          .where(eq(communityPosts.id, id));
        return { liked: false, likeCount };
      }

      await tx.insert(communityLikes).values({ postId: id, guardianId: viewerId });
      const likeCount = post.likeCount + 1;
      await tx
        .update(communityPosts)
        .set({ likeCount })
        .where(eq(communityPosts.id, id));
      return { liked: true, likeCount };
    });

    return c.json(result);
  } catch (error) {
    console.error("Toggle community like error:", error);
    return c.json({ error: { message: "Gagal memperbarui dukungan." } }, 500);
  }
});

// GET /api/community/posts/:id/comments
communityRoutes.get("/community/posts/:id/comments", async (c) => {
  const session = await getSession(c);
  const viewerId = session?.user?.id ?? null;
  const id = c.req.param("id");
  const limit = Math.min(
    Number(c.req.query("limit")) || PAGE_SIZE,
    MAX_PAGE_SIZE
  );
  const offset = Number(c.req.query("offset")) || 0;

  try {
    const rows = await drizzleDb
      .select()
      .from(communityComments)
      .where(
        and(
          eq(communityComments.postId, id),
          eq(communityComments.status, "PUBLISHED")
        )
      )
      .orderBy(asc(communityComments.createdAt))
      .limit(limit + 1)
      .offset(offset);

    const hasMore = rows.length > limit;
    const page = rows.slice(0, limit);

    const authorNames = await resolveAuthorNames(page.map((cm) => cm.guardianId));
    const comments = page.map((cm) =>
      toCommunityCommentJson(cm, {
        authorName: authorNames.get(cm.guardianId),
        isMine: cm.guardianId === viewerId,
      })
    );

    return c.json({ comments, hasMore });
  } catch (error) {
    console.error("Get community comments error:", error);
    return c.json({ error: { message: "Gagal memuat komentar." } }, 500);
  }
});

// POST /api/community/posts/:id/comments
communityRoutes.post(
  "/community/posts/:id/comments",
  communityCommentRateLimiter,
  async (c) => {
    const session = await getSession(c);
    if (!session?.user?.id) {
      return c.json({ error: { message: "Harus login terlebih dahulu." } }, 401);
    }

    const viewerId = session.user.id;
    const id = c.req.param("id");

    const raw = await c.req.json().catch(() => null);
    const parsed = createCommentSchema.safeParse(raw);
    if (!parsed.success) {
      return c.json(
        {
          error: {
            message:
              parsed.error.issues[0]?.message || "Input komentar tidak valid.",
          },
        },
        400
      );
    }

    try {
      const [post] = await drizzleDb
        .select({ id: communityPosts.id, commentCount: communityPosts.commentCount })
        .from(communityPosts)
        .where(eq(communityPosts.id, id))
        .limit(1);
      if (!post) {
        return c.json({ error: { message: "Postingan tidak ditemukan." } }, 404);
      }

      const [comment] = await drizzleDb
        .insert(communityComments)
        .values({
          postId: id,
          guardianId: viewerId,
          content: parsed.data.content,
        })
        .returning();

      await drizzleDb
        .update(communityPosts)
        .set({ commentCount: post.commentCount + 1 })
        .where(eq(communityPosts.id, id));

      const [author] = await drizzleDb
        .select({ name: guardians.name })
        .from(guardians)
        .where(eq(guardians.id, viewerId))
        .limit(1);

      return c.json(
        {
          comment: toCommunityCommentJson(comment, {
            authorName: author?.name,
            isMine: true,
          }),
        },
        201
      );
    } catch (error) {
      console.error("Create community comment error:", error);
      return c.json({ error: { message: "Gagal menambahkan komentar." } }, 500);
    }
  }
);

// DELETE /api/community/posts/:id (author only)
communityRoutes.delete("/community/posts/:id", async (c) => {
  const session = await getSession(c);
  if (!session?.user?.id) {
    return c.json({ error: { message: "Harus login terlebih dahulu." } }, 401);
  }

  const viewerId = session.user.id;
  const id = c.req.param("id");

  try {
    const [post] = await drizzleDb
      .select({ guardianId: communityPosts.guardianId })
      .from(communityPosts)
      .where(eq(communityPosts.id, id))
      .limit(1);

    if (!post) {
      return c.json({ error: { message: "Postingan tidak ditemukan." } }, 404);
    }
    if (post.guardianId !== viewerId) {
      return c.json(
        { error: { message: "Hanya penulis yang dapat menghapus postingan ini." } },
        403
      );
    }

    await drizzleDb.delete(communityPosts).where(eq(communityPosts.id, id));
    return c.json({ success: true });
  } catch (error) {
    console.error("Delete community post error:", error);
    return c.json({ error: { message: "Gagal menghapus postingan." } }, 500);
  }
});

// DELETE /api/community/comments/:id (author only)
communityRoutes.delete("/community/comments/:id", async (c) => {
  const session = await getSession(c);
  if (!session?.user?.id) {
    return c.json({ error: { message: "Harus login terlebih dahulu." } }, 401);
  }

  const viewerId = session.user.id;
  const id = c.req.param("id");

  try {
    const [comment] = await drizzleDb
      .select({
        postId: communityComments.postId,
        guardianId: communityComments.guardianId,
      })
      .from(communityComments)
      .where(eq(communityComments.id, id))
      .limit(1);

    if (!comment) {
      return c.json({ error: { message: "Komentar tidak ditemukan." } }, 404);
    }
    if (comment.guardianId !== viewerId) {
      return c.json(
        { error: { message: "Hanya penulis yang dapat menghapus komentar ini." } },
        403
      );
    }

    await drizzleDb.transaction(async (tx) => {
      await tx.delete(communityComments).where(eq(communityComments.id, id));
      await tx
        .update(communityPosts)
        .set({ commentCount: sql`GREATEST("commentCount" - 1, 0)` })
        .where(eq(communityPosts.id, comment.postId));
    });

    return c.json({ success: true });
  } catch (error) {
    console.error("Delete community comment error:", error);
    return c.json({ error: { message: "Gagal menghapus komentar." } }, 500);
  }
});
