import { describe, expect, it } from "bun:test";
import {
  createPostSchema,
  createCommentSchema,
  postStatusSchema,
  maskAuthorName,
  toCommunityPostJson,
  toCommunityCommentJson,
} from "../routes/community.routes";

const basePost = {
  id: "p1",
  guardianId: "g1",
  title: "Judul Postingan",
  content: "Isi postingan komunitas.",
  status: "PUBLISHED",
  likeCount: 3,
  commentCount: 2,
  createdAt: new Date("2026-11-14T10:00:00Z"),
  updatedAt: new Date("2026-11-14T10:00:00Z"),
};

const baseComment = {
  id: "c1",
  postId: "p1",
  guardianId: "g1",
  content: "Komentar pertama.",
  status: "PUBLISHED",
  createdAt: new Date("2026-11-14T10:00:00Z"),
};

describe("Community validation schemas", () => {
  it("rejects a post title shorter than 8 characters", () => {
    const res = createPostSchema.safeParse({ title: "Pendek", content: "Isi yang cukup panjang untuk postingan." });
    expect(res.success).toBe(false);
  });

  it("rejects a post title longer than 120 characters", () => {
    const res = createPostSchema.safeParse({
      title: "a".repeat(121),
      content: "Isi yang cukup panjang untuk postingan.",
    });
    expect(res.success).toBe(false);
  });

  it("rejects post content shorter than 10 characters", () => {
    const res = createPostSchema.safeParse({ title: "Judul yang valid", content: "Pendek" });
    expect(res.success).toBe(false);
  });

  it("accepts and trims a valid post", () => {
    const res = createPostSchema.safeParse({
      title: "  Judul yang valid sekali  ",
      content: "  Isi postingan yang valid dan cukup panjang.  ",
    });
    expect(res.success).toBe(true);
    if (res.success) {
      expect(res.data.title).toBe("Judul yang valid sekali");
      expect(res.data.content).toBe("Isi postingan yang valid dan cukup panjang.");
    }
  });

  it("rejects an empty comment", () => {
    expect(createCommentSchema.safeParse({ content: "   " }).success).toBe(false);
  });

  it("rejects a comment longer than 500 characters", () => {
    expect(createCommentSchema.safeParse({ content: "a".repeat(501) }).success).toBe(false);
  });

  it("accepts a valid comment", () => {
    expect(createCommentSchema.safeParse({ content: "Komentar ok" }).success).toBe(true);
  });

  it("accepts only PUBLISHED or HIDDEN statuses", () => {
    expect(postStatusSchema.safeParse("PUBLISHED").success).toBe(true);
    expect(postStatusSchema.safeParse("HIDDEN").success).toBe(true);
    expect(postStatusSchema.safeParse("DRAFT").success).toBe(false);
  });
});

describe("Community serializers", () => {
  it("serializes a post with defaults for privacy-safe fields", () => {
    const json = toCommunityPostJson(basePost, {
      authorName: "Ibu Rina",
      isMine: true,
      likedByMe: false,
    });
    expect(json).toEqual({
      id: "p1",
      title: "Judul Postingan",
      content: "Isi postingan komunitas.",
      authorName: "Ibu R***",
      isMine: true,
      likedByMe: false,
      likeCount: 3,
      commentCount: 2,
      status: "PUBLISHED",
      createdAt: basePost.createdAt,
    });
  });

  it("falls back to a neutral author name when missing", () => {
    const json = toCommunityPostJson(basePost);
    expect(json.authorName).toBe("Ibu");
    expect(json.isMine).toBe(false);
    expect(json.likedByMe).toBe(false);
  });

  it("serializes a comment with a masked author name", () => {
    const json = toCommunityCommentJson(baseComment, { authorName: "Ibu Rina", isMine: true });
    expect(json.authorName).toBe("Ibu R***");
    expect(json.isMine).toBe(true);
    expect(json.content).toBe("Komentar pertama.");
  });
});

describe("maskAuthorName", () => {
  it("masks a full name with an Ibu prefix", () => {
    expect(maskAuthorName("Ibu Rina Sasmita")).toBe("Ibu R***");
  });

  it("masks a name without a prefix", () => {
    expect(maskAuthorName("Ratna")).toBe("R***");
  });

  it("handles a Bunda prefix case-insensitively", () => {
    expect(maskAuthorName("bunda Dewi")).toBe("Bunda D***");
  });

  it("falls back to Ibu for empty or missing names", () => {
    expect(maskAuthorName("")).toBe("Ibu");
    expect(maskAuthorName(null)).toBe("Ibu");
    expect(maskAuthorName("   ")).toBe("Ibu");
  });
});
