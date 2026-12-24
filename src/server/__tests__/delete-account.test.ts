import { describe, expect, it } from "bun:test";
import { Hono } from "hono";
import {
  createDeleteAccountHandler,
  deleteAccountSchema,
  type DeleteAccountDeps,
} from "../routes/auth.routes";
import { computeCommunityCounterDecrements } from "../services/account-deletion";
import { createSessionToken, SESSION_COOKIE_NAME } from "../middleware/auth";

function buildTestApp(overrides: Partial<DeleteAccountDeps> = {}) {
  const deps: DeleteAccountDeps = {
    findGuardianById: async () => ({
      id: "guardian-1",
      role: "GUARDIAN",
      passwordHash: "hashed-secret",
    }),
    verifyPassword: async (password, hash) =>
      password === "PasswordSehat123!" && hash === "hashed-secret",
    deleteGuardianAccount: async () => true,
    ...overrides,
  };

  const app = new Hono();
  app.delete("/api/auth/account", createDeleteAccountHandler(deps));
  return app;
}

describe("deleteAccountSchema", () => {
  it("rejects missing or empty password", () => {
    expect(deleteAccountSchema.safeParse(null).success).toBe(false);
    expect(deleteAccountSchema.safeParse({}).success).toBe(false);
    expect(deleteAccountSchema.safeParse({ password: "" }).success).toBe(false);
  });

  it("accepts a non-empty password", () => {
    const res = deleteAccountSchema.safeParse({ password: "secret" });
    expect(res.success).toBe(true);
  });
});

describe("computeCommunityCounterDecrements", () => {
  it("excludes posts owned by the deleted guardian and aggregates other posts", () => {
    const { commentDecrements, likeDecrements } =
      computeCommunityCounterDecrements({
        ownedPostIds: ["post-own"],
        commentPostIds: ["post-own", "post-other-1", "post-other-1", "post-other-2"],
        likedPostIds: ["post-own", "post-other-2", "post-other-3", "post-other-2"],
      });

    expect(commentDecrements.get("post-own")).toBeUndefined();
    expect(commentDecrements.get("post-other-1")).toBe(2);
    expect(commentDecrements.get("post-other-2")).toBe(1);
    expect(likeDecrements.sort()).toEqual(["post-other-2", "post-other-3"]);
  });
});

describe("DELETE /api/auth/account", () => {
  it("returns 401 when unauthenticated", async () => {
    const app = buildTestApp();
    const res = await app.request("/api/auth/account", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: "PasswordSehat123!" }),
    });

    expect(res.status).toBe(401);
  });

  it("returns 400 when password is missing", async () => {
    const app = buildTestApp();
    const token = await createSessionToken({
      id: "guardian-1",
      email: "ibu@example.com",
      role: "GUARDIAN",
    });

    const res = await app.request("/api/auth/account", {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({}),
    });

    expect(res.status).toBe(400);
  });

  it("returns 404 when guardian record does not exist", async () => {
    const app = buildTestApp({
      findGuardianById: async () => null,
    });
    const token = await createSessionToken({
      id: "guardian-missing",
      email: "missing@example.com",
      role: "GUARDIAN",
    });

    const res = await app.request("/api/auth/account", {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ password: "PasswordSehat123!" }),
    });

    expect(res.status).toBe(404);
  });

  it("returns 403 for ADMIN and POSYANDU accounts", async () => {
    for (const role of ["ADMIN", "POSYANDU"]) {
      const app = buildTestApp({
        findGuardianById: async () => ({
          id: "admin-1",
          role,
          passwordHash: "hashed-secret",
        }),
      });
      const token = await createSessionToken({
        id: "admin-1",
        email: "admin@sicehat.id",
        role,
      });

      const res = await app.request("/api/auth/account", {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ password: "PasswordSehat123!" }),
      });

      expect(res.status).toBe(403);
    }
  });

  it("returns 401 when password does not match", async () => {
    let deleteCalled = false;
    const app = buildTestApp({
      deleteGuardianAccount: async () => {
        deleteCalled = true;
        return true;
      },
    });
    const token = await createSessionToken({
      id: "guardian-1",
      email: "ibu@example.com",
      role: "GUARDIAN",
    });

    const res = await app.request("/api/auth/account", {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ password: "wrong-password" }),
    });

    expect(res.status).toBe(401);
    expect(deleteCalled).toBe(false);
  });

  it("deletes guardian account and clears session cookie on valid request", async () => {
    const deletedIds: string[] = [];
    const app = buildTestApp({
      deleteGuardianAccount: async (id) => {
        deletedIds.push(id);
        return true;
      },
    });
    const token = await createSessionToken({
      id: "guardian-1",
      email: "ibu@example.com",
      role: "GUARDIAN",
    });

    const res = await app.request("/api/auth/account", {
      method: "DELETE",
      headers: {
        Cookie: `${SESSION_COOKIE_NAME}=${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ password: "PasswordSehat123!" }),
    });

    expect(res.status).toBe(200);
    expect(deletedIds).toEqual(["guardian-1"]);

    const body = (await res.json()) as { success: boolean; message: string };
    expect(body.success).toBe(true);
    expect(body.message).toContain("berhasil dihapus");

    const setCookie = res.headers.get("set-cookie") ?? "";
    expect(setCookie).toContain(`${SESSION_COOKIE_NAME}=`);
    expect(setCookie).toContain("Max-Age=0");
  });

  it("returns 500 when account deletion throws", async () => {
    const origError = console.error;
    console.error = () => {};
    try {
      const app = buildTestApp({
        deleteGuardianAccount: async () => {
          throw new Error("DB error");
        },
      });
      const token = await createSessionToken({
        id: "guardian-1",
        email: "ibu@example.com",
        role: "GUARDIAN",
      });

      const res = await app.request("/api/auth/account", {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ password: "PasswordSehat123!" }),
      });

      expect(res.status).toBe(500);
    } finally {
      console.error = origError;
    }
  });
});
