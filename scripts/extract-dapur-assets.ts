import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const sourceHtmlPath =
  process.argv[2] || "/home/sectra/Downloads/Si-Cehat-Gabungan(1).html";
const outRoot = join(process.cwd(), "public/kebun-gizi/assets");
const artOutDir = join(outRoot, "art");
const dishOutDir = join(outRoot, "dishes");

function extractJsonStringLiteral(
  text: string,
  startQuoteIndex: number,
): { value: string; endIndex: number } {
  let i = startQuoteIndex;
  if (text[i] !== '"') {
    throw new Error(`Expected '"' at index ${i}`);
  }
  i++;
  while (i < text.length) {
    const ch = text[i];
    if (ch === "\\") {
      i += 2;
      continue;
    }
    if (ch === '"') {
      return {
        value: JSON.parse(text.slice(startQuoteIndex, i + 1)),
        endIndex: i + 1,
      };
    }
    i++;
  }
  throw new Error("Unterminated JSON string literal");
}

function extractDapurHtml(combinedHtml: string): string {
  const marker = combinedHtml.indexOf("const APPS={");
  if (marker === -1) throw new Error("Could not locate const APPS={ in source HTML");

  let pos = marker + "const APPS={".length;
  while (pos < combinedHtml.length) {
    const keyMatch = combinedHtml.slice(pos, pos + 40).match(/^\s*([a-zA-Z0-9_]+)\s*:\s*/);
    if (!keyMatch) break;
    const key = keyMatch[1];
    pos += keyMatch[0].length;
    const { value, endIndex } = extractJsonStringLiteral(combinedHtml, pos);
    if (key === "dapur") return value;
    pos = endIndex;
    if (combinedHtml[pos] === ",") {
      pos++;
    } else {
      break;
    }
  }
  throw new Error("Could not locate APPS.dapur in source HTML");
}

function decodeWebpDataUri(uri: string): Buffer {
  const prefix = "data:image/webp;base64,";
  if (!uri.startsWith(prefix)) {
    throw new Error(`Unexpected data URI prefix: ${uri.slice(0, 40)}`);
  }
  return Buffer.from(uri.slice(prefix.length), "base64");
}

const combinedHtml = readFileSync(sourceHtmlPath, "utf8");
const dapurHtml = extractDapurHtml(combinedHtml);

const artMap: Record<string, string> = {};
const dishMap: Record<string, string> = {};

// 1. const ART = { ... };
const artBaseMatch = dapurHtml.match(/const ART=(\{[\s\S]*?\});/);
if (!artBaseMatch) throw new Error("Missing const ART block");
Object.assign(artMap, JSON.parse(artBaseMatch[1]));

// 2. Object.assign(ART, { ... }); (two blocks: 35 s_* slices + sutil/kunyitmangkuk)
const artAssignRegex = /Object\.assign\(ART,(\{[\s\S]*?\})\);/g;
for (const match of dapurHtml.matchAll(artAssignRegex)) {
  const objText = match[1];
  const pairRegex = /["']?([a-zA-Z0-9_]+)["']?\s*:\s*["'](data:image\/webp;base64,[A-Za-z0-9+/=]+)["']/g;
  for (const pair of objText.matchAll(pairRegex)) {
    artMap[pair[1]] = pair[2];
  }
}

// 3. const GBR = { ... };
const gbrMatch = dapurHtml.match(/const GBR=(\{[\s\S]*?\});/);
if (!gbrMatch) throw new Error("Missing const GBR block");
Object.assign(dishMap, JSON.parse(gbrMatch[1]));

// 4. LUKIS.<key>.src = '...' and (LUKIS.<key>=new Image()).src = '...'
const lukisAssignRegex =
  /(?:\(LUKIS\.([a-zA-Z0-9_]+)=new Image\(\)\)|LUKIS\.([a-zA-Z0-9_]+))\.src=['"](data:image\/webp;base64,[A-Za-z0-9+/=]+)['"]/g;
for (const match of dapurHtml.matchAll(lukisAssignRegex)) {
  const key = match[1] || match[2];
  dishMap[key] = match[3];
}

mkdirSync(artOutDir, { recursive: true });
mkdirSync(dishOutDir, { recursive: true });

for (const [key, uri] of Object.entries(artMap)) {
  writeFileSync(join(artOutDir, `${key}.webp`), decodeWebpDataUri(uri));
}
for (const [key, uri] of Object.entries(dishMap)) {
  writeFileSync(join(dishOutDir, `${key}.webp`), decodeWebpDataUri(uri));
}

console.log(
  `Extracted ${Object.keys(artMap).length} art WebP files and ${Object.keys(dishMap).length} dish WebP files.`,
);
