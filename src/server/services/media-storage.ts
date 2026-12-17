import crypto from "node:crypto";
import { createWriteStream } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { getServerEnv } from "../env";

export type EducationMediaKind = "video" | "thumbnail";
export type EducationMediaFolder = "videos" | "thumbnails";

export const EDUCATION_MEDIA_ROUTE_PREFIX = "/api/media/education";

export const VIDEO_MIME_TO_EXT: Record<string, string> = {
  "video/mp4": ".mp4",
  "video/webm": ".webm",
  "video/quicktime": ".mov",
  "video/ogg": ".ogv",
};

export const THUMBNAIL_MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/jpg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};

export const EXT_TO_MIME: Record<string, string> = {
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
  ".ogv": "video/ogg",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
};

const SAFE_FILENAME_RE = /^[a-zA-Z0-9._-]+$/;
const EDUCATION_MEDIA_PATH_RE =
  /^\/api\/media\/education\/(videos|thumbnails)\/([a-zA-Z0-9._-]+)$/;

export class MediaUploadError extends Error {
  status: 400 | 413 | 415;

  constructor(message: string, status: 400 | 413 | 415 = 400) {
    super(message);
    this.name = "MediaUploadError";
    this.status = status;
  }
}

export interface SavedEducationMedia {
  kind: EducationMediaKind;
  folder: EducationMediaFolder;
  filename: string;
  mimeType: string;
  size: number;
  path: string;
}

export function getUploadRootDir(overrideDir?: string): string {
  const configured = overrideDir ?? getServerEnv().UPLOAD_DIR;
  return path.isAbsolute(configured)
    ? configured
    : path.resolve(process.cwd(), configured);
}

export function kindToFolder(kind: EducationMediaKind): EducationMediaFolder {
  return kind === "video" ? "videos" : "thumbnails";
}

export function inferMediaKind(
  explicitKind: string | undefined,
  file: Pick<File, "type" | "name">
): EducationMediaKind | null {
  if (explicitKind === "video" || explicitKind === "thumbnail") {
    return explicitKind;
  }
  const mime = (file.type || "").toLowerCase();
  if (mime.startsWith("video/")) return "video";
  if (mime.startsWith("image/")) return "thumbnail";

  const ext = path.extname(file.name || "").toLowerCase();
  if (ext === ".mp4" || ext === ".webm" || ext === ".mov" || ext === ".ogv") {
    return "video";
  }
  if (
    ext === ".jpg" ||
    ext === ".jpeg" ||
    ext === ".png" ||
    ext === ".webp" ||
    ext === ".gif"
  ) {
    return "thumbnail";
  }
  return null;
}

export function resolveAllowedExtension(
  kind: EducationMediaKind,
  mimeType: string,
  originalName: string
): { ext: string; canonicalMime: string } | null {
  const mime = mimeType.toLowerCase().split(";")[0]?.trim() || "";
  const rawExt = path.extname(originalName || "").toLowerCase();

  if (kind === "video") {
    const extFromMime = VIDEO_MIME_TO_EXT[mime];
    if (extFromMime) {
      return { ext: extFromMime, canonicalMime: EXT_TO_MIME[extFromMime] };
    }
    if (
      (!mime || mime === "application/octet-stream") &&
      (rawExt === ".mp4" ||
        rawExt === ".webm" ||
        rawExt === ".mov" ||
        rawExt === ".ogv")
    ) {
      return { ext: rawExt, canonicalMime: EXT_TO_MIME[rawExt] };
    }
    return null;
  }

  const extFromMime = THUMBNAIL_MIME_TO_EXT[mime];
  if (extFromMime) {
    return { ext: extFromMime, canonicalMime: EXT_TO_MIME[extFromMime] };
  }
  if (
    (!mime || mime === "application/octet-stream") &&
    (rawExt === ".jpg" ||
      rawExt === ".jpeg" ||
      rawExt === ".png" ||
      rawExt === ".webp" ||
      rawExt === ".gif")
  ) {
    const normalizedExt = rawExt === ".jpeg" ? ".jpg" : rawExt;
    return { ext: normalizedExt, canonicalMime: EXT_TO_MIME[normalizedExt] };
  }
  return null;
}

export function matchesMediaSignature(
  kind: EducationMediaKind,
  ext: string,
  header: Uint8Array
): boolean {
  if (header.length < 4) return false;

  if (kind === "thumbnail") {
    if (ext === ".jpg" || ext === ".jpeg") {
      return header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
    }
    if (ext === ".png") {
      return (
        header.length >= 8 &&
        header[0] === 0x89 &&
        header[1] === 0x50 &&
        header[2] === 0x4e &&
        header[3] === 0x47 &&
        header[4] === 0x0d &&
        header[5] === 0x0a &&
        header[6] === 0x1a &&
        header[7] === 0x0a
      );
    }
    if (ext === ".gif") {
      return (
        header[0] === 0x47 &&
        header[1] === 0x49 &&
        header[2] === 0x46 &&
        header[3] === 0x38
      );
    }
    if (ext === ".webp") {
      return (
        header.length >= 12 &&
        header[0] === 0x52 &&
        header[1] === 0x49 &&
        header[2] === 0x46 &&
        header[3] === 0x46 &&
        header[8] === 0x57 &&
        header[9] === 0x45 &&
        header[10] === 0x42 &&
        header[11] === 0x50
      );
    }
    return false;
  }

  // Video formats
  if (ext === ".mp4" || ext === ".mov") {
    if (header.length < 8) return false;
    const boxType = String.fromCharCode(
      header[4],
      header[5],
      header[6],
      header[7]
    );
    return (
      boxType === "ftyp" ||
      boxType === "moov" ||
      boxType === "mdat" ||
      boxType === "wide" ||
      boxType === "free" ||
      boxType === "skip"
    );
  }

  if (ext === ".webm") {
    return (
      header[0] === 0x1a &&
      header[1] === 0x45 &&
      header[2] === 0xdf &&
      header[3] === 0xa3
    );
  }

  if (ext === ".ogv") {
    return (
      header[0] === 0x4f &&
      header[1] === 0x67 &&
      header[2] === 0x67 &&
      header[3] === 0x53
    );
  }

  return false;
}

export async function saveEducationMediaFile(
  file: File,
  kind: EducationMediaKind,
  options?: {
    uploadRoot?: string;
    maxVideoBytes?: number;
    maxThumbnailBytes?: number;
  }
): Promise<SavedEducationMedia> {
  if (!file || file.size <= 0) {
    throw new MediaUploadError("File tidak boleh kosong.", 400);
  }

  const env = getServerEnv();
  const maxBytes =
    kind === "video"
      ? (options?.maxVideoBytes ?? env.MAX_VIDEO_UPLOAD_MB * 1024 * 1024)
      : (options?.maxThumbnailBytes ?? env.MAX_THUMBNAIL_UPLOAD_MB * 1024 * 1024);

  if (file.size > maxBytes) {
    const maxMb = Math.round(maxBytes / (1024 * 1024));
    throw new MediaUploadError(
      kind === "video"
        ? `Ukuran video terlalu besar. Maksimal ${maxMb} MB.`
        : `Ukuran thumbnail terlalu besar. Maksimal ${maxMb} MB.`,
      413
    );
  }

  const resolved = resolveAllowedExtension(kind, file.type || "", file.name || "");
  if (!resolved) {
    throw new MediaUploadError(
      kind === "video"
        ? "Format video tidak didukung. Gunakan MP4, WebM, MOV, atau OGV."
        : "Format thumbnail tidak didukung. Gunakan JPG, PNG, WebP, atau GIF.",
      415
    );
  }

  const headerSlice = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  if (!matchesMediaSignature(kind, resolved.ext, headerSlice)) {
    throw new MediaUploadError(
      kind === "video"
        ? "Isi file tidak sesuai format video yang valid."
        : "Isi file tidak sesuai format gambar yang valid.",
      415
    );
  }

  const folder = kindToFolder(kind);
  const uploadRoot = getUploadRootDir(options?.uploadRoot);
  const targetDir = path.resolve(uploadRoot, "education", folder);
  await fs.mkdir(targetDir, { recursive: true });

  const filename = `${Date.now()}-${crypto.randomBytes(8).toString("hex")}${resolved.ext}`;
  const targetPath = path.resolve(targetDir, filename);

  await pipeline(
    Readable.fromWeb(file.stream() as any),
    createWriteStream(targetPath)
  );

  return {
    kind,
    folder,
    filename,
    mimeType: resolved.canonicalMime,
    size: file.size,
    path: `${EDUCATION_MEDIA_ROUTE_PREFIX}/${folder}/${filename}`,
  };
}

export function getRequestBaseUrl(
  req: { url: string; header: (name: string) => string | undefined },
  configuredBaseUrl?: string
): string {
  const envBase = (configuredBaseUrl ?? getServerEnv().PUBLIC_BASE_URL ?? "").trim();
  if (envBase) {
    return envBase.replace(/\/+$/, "");
  }

  const parsedUrl = new URL(req.url);
  const forwardedProto = req.header("x-forwarded-proto")?.split(",")[0]?.trim();
  const forwardedHost = req.header("x-forwarded-host")?.split(",")[0]?.trim();
  const host = forwardedHost || req.header("host")?.trim() || parsedUrl.host;
  const proto = forwardedProto || parsedUrl.protocol.replace(":", "") || "http";

  return `${proto}://${host}`.replace(/\/+$/, "");
}

export function resolveMediaUrl(
  value: string | null | undefined,
  baseUrl: string
): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith(`${EDUCATION_MEDIA_ROUTE_PREFIX}/`)) {
    return `${baseUrl.replace(/\/+$/, "")}${trimmed}`;
  }
  return trimmed;
}

export function normalizeMediaUrlForStorage(
  value: string | null | undefined,
  baseUrl?: string
): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;

  if (EDUCATION_MEDIA_PATH_RE.test(trimmed)) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (EDUCATION_MEDIA_PATH_RE.test(parsed.pathname)) {
      const normalizedEnvBase = (getServerEnv().PUBLIC_BASE_URL || "").trim().replace(/\/+$/, "");
      const normalizedReqBase = (baseUrl || "").trim().replace(/\/+$/, "");
      const parsedOrigin = parsed.origin.replace(/\/+$/, "");
      if (
        (normalizedReqBase && parsedOrigin === normalizedReqBase) ||
        (normalizedEnvBase && parsedOrigin === normalizedEnvBase)
      ) {
        return parsed.pathname;
      }
    }
  } catch {
    // Not a full URL; keep trimmed value as-is
  }

  return trimmed;
}

export function withResolvedEducationMedia<
  T extends { videoUrl?: string | null; imageUrl?: string | null },
>(article: T, baseUrl: string): T {
  return {
    ...article,
    videoUrl: resolveMediaUrl(article.videoUrl, baseUrl),
    imageUrl: resolveMediaUrl(article.imageUrl, baseUrl),
  };
}

export function parseEducationMediaPath(
  storedPath: string | null | undefined
): { folder: EducationMediaFolder; filename: string } | null {
  if (!storedPath) return null;
  const trimmed = storedPath.trim();
  const match = EDUCATION_MEDIA_PATH_RE.exec(trimmed);
  if (!match) return null;
  return {
    folder: match[1] as EducationMediaFolder,
    filename: match[2],
  };
}

export function resolveEducationMediaFilePath(
  folder: string,
  filename: string,
  uploadRoot?: string
): { filePath: string; mimeType: string } | null {
  if (folder !== "videos" && folder !== "thumbnails") return null;
  if (!filename || !SAFE_FILENAME_RE.test(filename) || filename.includes("..")) {
    return null;
  }

  const ext = path.extname(filename).toLowerCase();
  const mimeType = EXT_TO_MIME[ext];
  if (!mimeType) return null;

  const baseDir = path.resolve(getUploadRootDir(uploadRoot), "education", folder);
  const resolved = path.resolve(baseDir, filename);
  if (!resolved.startsWith(baseDir + path.sep)) {
    return null;
  }

  return { filePath: resolved, mimeType };
}

export async function deleteEducationMediaFile(
  storedPath: string | null | undefined,
  uploadRoot?: string
): Promise<boolean> {
  const parsed = parseEducationMediaPath(storedPath);
  if (!parsed) return false;
  const resolved = resolveEducationMediaFilePath(
    parsed.folder,
    parsed.filename,
    uploadRoot
  );
  if (!resolved) return false;

  try {
    await fs.unlink(resolved.filePath);
    return true;
  } catch {
    return false;
  }
}

export function parseByteRange(
  rangeHeader: string,
  totalSize: number
): { start: number; end: number } | "unsatisfiable" | null {
  if (!rangeHeader.startsWith("bytes=") || totalSize <= 0) {
    return null;
  }

  const spec = rangeHeader.slice("bytes=".length).trim();
  if (!spec || spec.includes(",")) {
    return null;
  }

  const dashIdx = spec.indexOf("-");
  if (dashIdx === -1) return "unsatisfiable";

  const startStr = spec.slice(0, dashIdx).trim();
  const endStr = spec.slice(dashIdx + 1).trim();

  if (startStr === "" && endStr === "") {
    return "unsatisfiable";
  }

  // Suffix byte range: bytes=-500 (last 500 bytes)
  if (startStr === "") {
    const suffixLength = Number(endStr);
    if (!Number.isInteger(suffixLength) || suffixLength <= 0) {
      return "unsatisfiable";
    }
    const start = Math.max(0, totalSize - suffixLength);
    return { start, end: totalSize - 1 };
  }

  const start = Number(startStr);
  if (!Number.isInteger(start) || start < 0 || start >= totalSize) {
    return "unsatisfiable";
  }

  if (endStr === "") {
    return { start, end: totalSize - 1 };
  }

  const rawEnd = Number(endStr);
  if (!Number.isInteger(rawEnd) || rawEnd < start) {
    return "unsatisfiable";
  }

  return {
    start,
    end: Math.min(rawEnd, totalSize - 1),
  };
}
