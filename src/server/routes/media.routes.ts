import { Hono, type Context } from "hono";
import { createReadStream } from "node:fs";
import fs from "node:fs/promises";
import { Readable } from "node:stream";
import {
  parseByteRange,
  resolveEducationMediaFilePath,
} from "../services/media-storage";

export function createMediaRoutes(options?: { uploadRoot?: string }) {
  const mediaRoutes = new Hono();

  const handleEducationMedia = async (c: Context, isHead: boolean) => {
    const folder = c.req.param("folder") ?? "";
    const filename = c.req.param("filename") ?? "";

    const resolved = resolveEducationMediaFilePath(
      folder,
      filename,
      options?.uploadRoot
    );
    if (!resolved) {
      return c.json({ error: { message: "Media tidak valid." } }, 400);
    }

    let fileStat: Awaited<ReturnType<typeof fs.stat>>;
    try {
      fileStat = await fs.stat(resolved.filePath);
      if (!fileStat.isFile()) {
        return c.json({ error: { message: "Media tidak ditemukan." } }, 404);
      }
    } catch {
      return c.json({ error: { message: "Media tidak ditemukan." } }, 404);
    }

    const totalSize = fileStat.size;
    const baseHeaders: Record<string, string> = {
      "Content-Type": resolved.mimeType,
      "Accept-Ranges": "bytes",
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Cross-Origin-Resource-Policy": "cross-origin",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Expose-Headers": "Content-Length, Content-Range, Accept-Ranges",
    };

    const rangeHeader = c.req.header("range");
    if (rangeHeader) {
      const parsedRange = parseByteRange(rangeHeader, totalSize);
      if (parsedRange === "unsatisfiable") {
        return new Response(null, {
          status: 416,
          headers: {
            ...baseHeaders,
            "Content-Range": `bytes */${totalSize}`,
          },
        });
      }

      if (parsedRange) {
        const { start, end } = parsedRange;
        const chunkSize = end - start + 1;
        const headers = {
          ...baseHeaders,
          "Content-Range": `bytes ${start}-${end}/${totalSize}`,
          "Content-Length": String(chunkSize),
        };

        if (isHead) {
          return new Response(null, { status: 206, headers });
        }

        const stream = Readable.toWeb(
          createReadStream(resolved.filePath, { start, end })
        ) as unknown as BodyInit;
        return new Response(stream, { status: 206, headers });
      }
    }

    const headers = {
      ...baseHeaders,
      "Content-Length": String(totalSize),
    };

    if (isHead) {
      return new Response(null, { status: 200, headers });
    }

    const stream = Readable.toWeb(
      createReadStream(resolved.filePath)
    ) as unknown as BodyInit;
    return new Response(stream, { status: 200, headers });
  };

  mediaRoutes.get("/media/education/:folder/:filename", (c) =>
    handleEducationMedia(c, false)
  );
  mediaRoutes.on("HEAD", "/media/education/:folder/:filename", (c) =>
    handleEducationMedia(c, true)
  );

  return mediaRoutes;
}

export const mediaRoutes = createMediaRoutes();
