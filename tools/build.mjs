// Inlines every "asset:assets/..." reference in src/*.html as a base64 data URI
// and writes the self-contained page to the repository root. It also fills
// __SHARE_HANDLE__, __SHARE_HANDLE_NAME__, __SHARE_URL__ and __SHARE_URL_SHORT__ from src/share.json.
// Usage: node tools/build.mjs          rebuild all games
//        node tools/build.mjs --check  fail if a built file is missing or out of date
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const MIME = { ".png": "image/png", ".jpg": "image/jpeg", ".wav": "audio/wav" };
const REF = /asset:(assets\/[A-Za-z0-9_./-]+\.(?:png|jpg|wav))/g;
const check = process.argv.includes("--check");
const share = JSON.parse(readFileSync(join(root, "src", "share.json"), "utf8"));
const SHARE = { __SHARE_HANDLE__: share.handle, __SHARE_HANDLE_NAME__: share.handle.replace(/^@/, ""),__SHARE_URL__: share.url, __SHARE_URL_SHORT__: share.url.replace(/^https?:\/\//, "").replace(/\/$/, "") };

const cache = new Map();
function dataUri(path) {
  if (!cache.has(path)) {
    const file = join(root, path);
    if (!existsSync(file)) throw new Error(`missing asset ${path}`);
    cache.set(path, `data:${MIME[extname(path)]};base64,${readFileSync(file).toString("base64")}`);
  }
  return cache.get(path);
}

let stale = 0;
for (const name of readdirSync(join(root, "src")).filter((f) => f.endsWith(".html"))) {
  const template = readFileSync(join(root, "src", name), "utf8");
  const refs = new Set();
  const html = template
    .replace(/__SHARE_(HANDLE_NAME|HANDLE|URL_SHORT|URL)__/g, (token) => SHARE[token])
    .replace(REF, (_, path) => { refs.add(path); return dataUri(path); });
  const target = join(root, name);
  const current = existsSync(target) ? readFileSync(target, "utf8") : null;
  if (check) {
    if (current !== html) { stale += 1; console.error(`${name} is out of date, run node tools/build.mjs`); }
    continue;
  }
  writeFileSync(target, html);
  console.log(`${name}: ${refs.size} assets, ${(html.length / 1024 / 1024).toFixed(2)} MB`);
}
if (stale) process.exit(1);
