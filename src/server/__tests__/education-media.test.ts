import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { Hono } from "hono";
import {
  MediaUploadError,
  deleteEducationMediaFile,
  getRequestBaseUrl,
  inferMediaKind,
  matchesMediaSignature,
  normalizeMediaUrlForStorage,
  parseByteRange,
  parseEducationMediaPath,
  resolveEducationMediaFilePath,
  resolveMediaUrl,
  saveEducationMediaFile,
  withResolvedEducationMedia,
} from "../services/media-storage";
import { createMediaRoutes } from "../routes/media.routes";

function makeMp4Bytes(extraSize = 32): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(new ArrayBuffer(12 + extraSize));
  // 0..3 box size, 4..7 'ftyp', 8..11 'isom'
  bytes.set([0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d], 0);
  for (let i = 12; i < bytes.length; i++) {
    bytes[i] = i % 256;
  }
  return bytes;
}

function makePngBytes(): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(new ArrayBuffer(16));
  bytes.set([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
  ]);
  return bytes;
}

function makeJpegBytes(): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(new ArrayBuffer(8));
  bytes.set([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46]);
  return bytes;
}

function makeWebpBytes(): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(new ArrayBuffer(16));
  bytes.set([
    0x52, 0x49, 0x46, 0x46, 0x10, 0x00, 0x00, 0x00,
    0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x20,
  ]);
  return bytes;
}

describe("Education media validation & URL helpers", () => {
  it("infers media kind from explicit type, MIME type, or filename", () => {
    expect(inferMediaKind("video", { type: "", name: "x.bin" })).toBe("video");
    expect(inferMediaKind("thumbnail", { type: "", name: "x.bin" })).toBe("thumbnail");
    expect(inferMediaKind(undefined, { type: "video/mp4", name: "clip" })).toBe("video");
    expect(inferMediaKind(undefined, { type: "image/webp", name: "thumb" })).toBe("thumbnail");
    expect(inferMediaKind(undefined, { type: "", name: "clip.webm" })).toBe("video");
    expect(inferMediaKind(undefined, { type: "", name: "poster.png" })).toBe("thumbnail");
    expect(inferMediaKind(undefined, { type: "text/plain", name: "notes.txt" })).toBeNull();
  });

  it("validates magic byte signatures for videos and thumbnails", () => {
    expect(matchesMediaSignature("video", ".mp4", makeMp4Bytes())).toBe(true);
    expect(matchesMediaSignature("thumbnail", ".png", makePngBytes())).toBe(true);
    expect(matchesMediaSignature("thumbnail", ".jpg", makeJpegBytes())).toBe(true);
    expect(matchesMediaSignature("thumbnail", ".webp", makeWebpBytes())).toBe(true);

    const htmlPayload = new TextEncoder().encode("<html><script>alert(1)</script></html>");
    expect(matchesMediaSignature("thumbnail", ".png", htmlPayload)).toBe(false);
    expect(matchesMediaSignature("video", ".mp4", htmlPayload)).toBe(false);
  });

  it("blocks path traversal and non-media extensions in file path resolution", () => {
    expect(resolveEducationMediaFilePath("videos", "../secret.mp4", "/tmp/up")).toBeNull();
    expect(resolveEducationMediaFilePath("videos", "a/b.mp4", "/tmp/up")).toBeNull();
    expect(resolveEducationMediaFilePath("scripts", "test.mp4", "/tmp/up")).toBeNull();
    expect(resolveEducationMediaFilePath("thumbnails", "xss.svg", "/tmp/up")).toBeNull();

    const valid = resolveEducationMediaFilePath("videos", "123-abc.mp4", "/tmp/up");
    expect(valid).toEqual({
      filePath: path.resolve("/tmp/up", "education", "videos", "123-abc.mp4"),
      mimeType: "video/mp4",
    });
  });

  it("normalizes same-origin media URLs to relative paths for storage and resolves them on read", () => {
    const baseUrl = "https://sicehat.example.com";
    const fullUrl = "https://sicehat.example.com/api/media/education/videos/123-abc.mp4";
    const relativePath = "/api/media/education/videos/123-abc.mp4";

    expect(normalizeMediaUrlForStorage(fullUrl, baseUrl)).toBe(relativePath);
    expect(normalizeMediaUrlForStorage(relativePath, baseUrl)).toBe(relativePath);
    expect(
      normalizeMediaUrlForStorage("https://youtu.be/dQw4w9WgXcQ", baseUrl)
    ).toBe("https://youtu.be/dQw4w9WgXcQ");

    expect(resolveMediaUrl(relativePath, "http://10.0.2.2:3000")).toBe(
      "http://10.0.2.2:3000/api/media/education/videos/123-abc.mp4"
    );

    const resolved = withResolvedEducationMedia(
      {
        id: "art-1",
        videoUrl: relativePath,
        imageUrl: "/api/media/education/thumbnails/456-def.png",
      },
      "https://api.sicehat.id"
    );
    expect(resolved.videoUrl).toBe(
      "https://api.sicehat.id/api/media/education/videos/123-abc.mp4"
    );
    expect(resolved.imageUrl).toBe(
      "https://api.sicehat.id/api/media/education/thumbnails/456-def.png"
    );
  });

  it("derives request base URL from forwarded headers or configured base URL", () => {
    const req = {
      url: "http://127.0.0.1:3000/api/education/articles",
      header: (name: string) => {
        if (name === "x-forwarded-proto") return "https";
        if (name === "x-forwarded-host") return "app.sicehat.id";
        return undefined;
      },
    };
    expect(getRequestBaseUrl(req, "")).toBe("https://app.sicehat.id");
    expect(getRequestBaseUrl(req, "https://cdn.sicehat.id/")).toBe("https://cdn.sicehat.id");
  });

  it("parses valid and invalid HTTP byte ranges", () => {
    expect(parseByteRange("bytes=0-9", 100)).toEqual({ start: 0, end: 9 });
    expect(parseByteRange("bytes=50-", 100)).toEqual({ start: 50, end: 99 });
    expect(parseByteRange("bytes=-20", 100)).toEqual({ start: 80, end: 99 });
    expect(parseByteRange("bytes=0-500", 100)).toEqual({ start: 0, end: 99 });
    expect(parseByteRange("bytes=100-120", 100)).toBe("unsatisfiable");
    expect(parseByteRange("bytes=20-10", 100)).toBe("unsatisfiable");
    expect(parseByteRange("bytes=0-5, 10-15", 100)).toBeNull();
  });
});

describe("Education media storage & HTTP Range serving", () => {
  let tmpDir: string;
  let app: Hono;

  beforeAll(async () => {
    tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), "sicehat-media-test-"));
    app = new Hono().basePath("/api").route("/", createMediaRoutes({ uploadRoot: tmpDir }));
  });

  afterAll(async () => {
    await fs.rm(tmpDir, { recursive: true, force: true });
  });

  it("saves a video file and serves full, partial Range (206), invalid Range (416), and HEAD responses", async () => {
    const mp4Bytes = makeMp4Bytes(40); // 52 bytes total
    const file = new File([mp4Bytes], "edukasi-gizi.mp4", { type: "video/mp4" });

    const saved = await saveEducationMediaFile(file, "video", { uploadRoot: tmpDir });
    expect(saved.kind).toBe("video");
    expect(saved.folder).toBe("videos");
    expect(saved.mimeType).toBe("video/mp4");
    expect(saved.size).toBe(mp4Bytes.length);
    expect(parseEducationMediaPath(saved.path)).toEqual({
      folder: "videos",
      filename: saved.filename,
    });

    // Full GET
    const fullRes = await app.request(`http://localhost:3000${saved.path}`);
    expect(fullRes.status).toBe(200);
    expect(fullRes.headers.get("content-type")).toBe("video/mp4");
    expect(fullRes.headers.get("accept-ranges")).toBe("bytes");
    expect(fullRes.headers.get("content-length")).toBe(String(mp4Bytes.length));
    expect(fullRes.headers.get("cross-origin-resource-policy")).toBe("cross-origin");
    const fullBody = new Uint8Array(await fullRes.arrayBuffer());
    expect(fullBody).toEqual(mp4Bytes);

    // Partial Range GET (206)
    const rangeRes = await app.request(`http://localhost:3000${saved.path}`, {
      headers: { Range: "bytes=4-11" },
    });
    expect(rangeRes.status).toBe(206);
    expect(rangeRes.headers.get("content-range")).toBe(`bytes 4-11/${mp4Bytes.length}`);
    expect(rangeRes.headers.get("content-length")).toBe("8");
    const rangeBody = new Uint8Array(await rangeRes.arrayBuffer());
    expect(rangeBody).toEqual(mp4Bytes.slice(4, 12));

    // Unsatisfiable Range GET (416)
    const badRangeRes = await app.request(`http://localhost:3000${saved.path}`, {
      headers: { Range: "bytes=9999-" },
    });
    expect(badRangeRes.status).toBe(416);
    expect(badRangeRes.headers.get("content-range")).toBe(`bytes */${mp4Bytes.length}`);

    // HEAD request
    const headRes = await app.request(`http://localhost:3000${saved.path}`, {
      method: "HEAD",
    });
    expect(headRes.status).toBe(200);
    expect(headRes.headers.get("content-length")).toBe(String(mp4Bytes.length));
    expect((await headRes.arrayBuffer()).byteLength).toBe(0);

    // Delete cleans up file and subsequent GET returns 404
    const deleted = await deleteEducationMediaFile(saved.path, tmpDir);
    expect(deleted).toBe(true);
    const afterDeleteRes = await app.request(`http://localhost:3000${saved.path}`);
    expect(afterDeleteRes.status).toBe(404);
  });

  it("saves and serves a PNG thumbnail", async () => {
    const pngBytes = makePngBytes();
    const file = new File([pngBytes], "thumb.png", { type: "image/png" });

    const saved = await saveEducationMediaFile(file, "thumbnail", { uploadRoot: tmpDir });
    expect(saved.folder).toBe("thumbnails");
    expect(saved.mimeType).toBe("image/png");

    const res = await app.request(`http://localhost:3000${saved.path}`);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("image/png");
    expect(new Uint8Array(await res.arrayBuffer())).toEqual(pngBytes);
  });

  it("rejects oversized files, SVG uploads, and mismatched magic bytes", async () => {
    const bigVideo = new File([makeMp4Bytes(200)], "big.mp4", { type: "video/mp4" });
    await expect(
      saveEducationMediaFile(bigVideo, "video", {
        uploadRoot: tmpDir,
        maxVideoBytes: 50,
      })
    ).rejects.toMatchObject({ status: 413 } satisfies Partial<MediaUploadError>);

    const svgFile = new File(["<svg></svg>"], "bad.svg", { type: "image/svg+xml" });
    await expect(
      saveEducationMediaFile(svgFile, "thumbnail", { uploadRoot: tmpDir })
    ).rejects.toMatchObject({ status: 415 } satisfies Partial<MediaUploadError>);

    const fakePng = new File(["not-really-a-png-file"], "fake.png", { type: "image/png" });
    await expect(
      saveEducationMediaFile(fakePng, "thumbnail", { uploadRoot: tmpDir })
    ).rejects.toMatchObject({ status: 415 } satisfies Partial<MediaUploadError>);

    const emptyFile = new File([], "empty.mp4", { type: "video/mp4" });
    await expect(
      saveEducationMediaFile(emptyFile, "video", { uploadRoot: tmpDir })
    ).rejects.toMatchObject({ status: 400 } satisfies Partial<MediaUploadError>);
  });
});
