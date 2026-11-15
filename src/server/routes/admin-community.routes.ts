import { Hono } from "hono";
import { z } from "zod";
import { and, asc, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { drizzleDb } from "../db";
import {
  communityPosts,
  communityComments,
  guardians,
} from "../db/schema";
import { verifyAdmin } from "../middleware/auth";
import { postStatusSchema } from "./community.routes";

export const adminCommunityRoutes = new Hono();

const PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

const updatePostStatusSchema = z.object({
  status: postStatusSchema,
});

const updateCommentStatusSchema = z.object({
  status: postStatusSchema,
});

async function scopedGuardianIds(authCheck: any) {
  if (authCheck.isPosyandu && authCheck.posyanduId) {
    const rows = await drizzleDb
      .select({ id: guardians.id })
      .from(guardians)
      .where(
        and(
          eq(guardians.role, "GUARDIAN"),
          eq(guardians.posyanduId, authCheck.posyanduId)
        )
      );
    return rows.map((r) => r.id);
  }
  return null;
}

// GET /api/admin/community/posts?status&search&limit&offset
adminCommunityRoutes.get("/community/posts", async (c) => {
  const authCheck = await verifyAdmin(c);
  if (!authCheck.authorized) return authCheck.response;

  const status = (c.req.query("status") || "").toUpperCase();
  const search = (c.req.query("search") || "").trim();
  const limit = Math.min(
    Number(c.req.query("limit")) || PAGE_SIZE,
    MAX_PAGE_SIZE
  );
  const offset = Number(c.req.query("offset")) || 0;

  try {
    const guardianIds = await scopedGuardianIds(authCheck);

    const conditions = [];
    if (status === "PUBLISHED" || status === "HIDDEN") {
      conditions.push(eq(communityPosts.status, status));
    }
    if (guardianIds) {
      if (guardianIds.length === 0) {
        return c.json({ posts: [], hasMore: false });
      }
      conditions.push(inArray(communityPosts.guardianId, guardianIds));
    }
    if (search) {
      conditions.push(
        or(
          ilike(communityPosts.title, `%${search}%`),
          ilike(communityPosts.content, `%${search}%`)
        )!
      );
    }

    const rows = await drizzleDb
      .select()
      .from(communityPosts)
      .where(conditions.length ? and(...conditions) : undefined)
      .orderBy(desc(communityPosts.createdAt))
      .limit(limit + 1)
      .offset(offset);

    const hasMore = rows.length > limit;
    const page = rows.slice(0, limit);

    const authorIds = [...new Set(page.map((p) => p.guardianId))];
    const authorRows = authorIds.length
      ? await drizzleDb
          .select({
            id: guardians.id,
            name: guardians.name,
            email: guardians.email,
            phone: guardians.phone,
          })
          .from(guardians)
          .where(inArray(guardians.id, authorIds))
      : [];
    const authorMap = new Map(authorRows.map((a) => [a.id, a]));

    const posts = page.map((p) => ({
      id: p.id,
      title: p.title,
      content: p.content,
      status: p.status,
      likeCount: p.likeCount,
      commentCount: p.commentCount,
      createdAt: p.createdAt,
      author: authorMap.get(p.guardianId)
        ? {
            name: authorMap.get(p.guardianId)!.name || "Ibu",
            email: authorMap.get(p.guardianId)!.email,
            phone: authorMap.get(p.guardianId)!.phone || null,
          }
        : { name: "Ibu", email: null, phone: null },
    }));

    return c.json({ posts, hasMore });
  } catch (error) {
    console.error("Admin get community posts error:", error);
    return c.json(
      { error: { message: "Gagal memuat data moderasi komunitas." } },
      500
    );
  }
});

// PATCH /api/admin/community/posts/:id
adminCommunityRoutes.patch("/community/posts/:id", async (c) => {
  const authCheck = await verifyAdmin(c);
  if (!authCheck.authorized) return authCheck.response;

  const id = c.req.param("id");
  const raw = await c.req.json().catch(() => null);
  const parsed = updatePostStatusSchema.safeParse(raw);
  if (!parsed.success) {
    return c.json(
      {
        error: {
          message: parsed.error.issues[0]?.message || "Status tidak valid.",
        },
      },
      400
    );
  }

  try {
    const [updated] = await drizzleDb
      .update(communityPosts)
      .set({ status: parsed.data.status, updatedAt: new Date() })
      .where(eq(communityPosts.id, id))
      .returning();

    if (!updated) {
      return c.json({ error: { message: "Postingan tidak ditemukan." } }, 404);
    }

    return c.json({ success: true, status: updated.status });
  } catch (error) {
    console.error("Admin update community post error:", error);
    return c.json({ error: { message: "Gagal memperbarui postingan." } }, 500);
  }
});

// DELETE /api/admin/community/posts/:id
adminCommunityRoutes.delete("/community/posts/:id", async (c) => {
  const authCheck = await verifyAdmin(c);
  if (!authCheck.authorized) return authCheck.response;

  const id = c.req.param("id");
  try {
    const [post] = await drizzleDb
      .select({ id: communityPosts.id })
      .from(communityPosts)
      .where(eq(communityPosts.id, id))
      .limit(1);
    if (!post) {
      return c.json({ error: { message: "Postingan tidak ditemukan." } }, 404);
    }

    await drizzleDb.delete(communityPosts).where(eq(communityPosts.id, id));
    return c.json({ success: true });
  } catch (error) {
    console.error("Admin delete community post error:", error);
    return c.json({ error: { message: "Gagal menghapus postingan." } }, 500);
  }
});

// GET /api/admin/community/posts/:id/comments
adminCommunityRoutes.get("/community/posts/:id/comments", async (c) => {
  const authCheck = await verifyAdmin(c);
  if (!authCheck.authorized) return authCheck.response;

  const id = c.req.param("id");
  try {
    const rows = await drizzleDb
      .select()
      .from(communityComments)
      .where(eq(communityComments.postId, id))
      .orderBy(asc(communityComments.createdAt));

    const authorIds = [...new Set(rows.map((r) => r.guardianId))];
    const authorRows = authorIds.length
      ? await drizzleDb
          .select({ id: guardians.id, name: guardians.name, email: guardians.email })
          .from(guardians)
          .where(inArray(guardians.id, authorIds))
      : [];
    const authorMap = new Map(authorRows.map((a) => [a.id, a]));

    const comments = rows.map((r) => ({
      id: r.id,
      content: r.content,
      status: r.status,
      createdAt: r.createdAt,
      author: authorMap.get(r.guardianId)
        ? {
            name: authorMap.get(r.guardianId)!.name || "Ibu",
            email: authorMap.get(r.guardianId)!.email,
          }
        : { name: "Ibu", email: null },
    }));

    return c.json({ comments });
  } catch (error) {
    console.error("Admin get community comments error:", error);
    return c.json({ error: { message: "Gagal memuat komentar." } }, 500);
  }
});

// PATCH /api/admin/community/comments/:id
adminCommunityRoutes.patch("/community/comments/:id", async (c) => {
  const authCheck = await verifyAdmin(c);
  if (!authCheck.authorized) return authCheck.response;

  const id = c.req.param("id");
  const raw = await c.req.json().catch(() => null);
  const parsed = updateCommentStatusSchema.safeParse(raw);
  if (!parsed.success) {
    return c.json(
      {
        error: {
          message: parsed.error.issues[0]?.message || "Status tidak valid.",
        },
      },
      400
    );
  }

  try {
    const [updated] = await drizzleDb
      .update(communityComments)
      .set({ status: parsed.data.status })
      .where(eq(communityComments.id, id))
      .returning();

    if (!updated) {
      return c.json({ error: { message: "Komentar tidak ditemukan." } }, 404);
    }

    return c.json({ success: true, status: updated.status });
  } catch (error) {
    console.error("Admin update community comment error:", error);
    return c.json({ error: { message: "Gagal memperbarui komentar." } }, 500);
  }
});

// DELETE /api/admin/community/comments/:id
adminCommunityRoutes.delete("/community/comments/:id", async (c) => {
  const authCheck = await verifyAdmin(c);
  if (!authCheck.authorized) return authCheck.response;

  const id = c.req.param("id");
  try {
    const [comment] = await drizzleDb
      .select({ id: communityComments.id, postId: communityComments.postId })
      .from(communityComments)
      .where(eq(communityComments.id, id))
      .limit(1);

    if (!comment) {
      return c.json({ error: { message: "Komentar tidak ditemukan." } }, 404);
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
    console.error("Admin delete community comment error:", error);
    return c.json({ error: { message: "Gagal menghapus komentar." } }, 500);
  }
});
