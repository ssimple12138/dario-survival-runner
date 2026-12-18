// Packs the remix kit into dist/dario-survival-remix-kit.zip: sprites sorted into folders,
// the ban screens, the self-contained Ban Notice Maker, the license and the manifest.
// Usage: node tools/make-remix-kit.mjs   (needs Node 22+ for zlib.crc32; run tools/build.mjs first)
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { crc32, deflateRawSync } from "node:zlib";

const root = fileURLToPath(new URL("..", import.meta.url));
const list = (dir, test) => readdirSync(join(root, dir)).filter(test).sort().map((f) => [join(dir, f), f]);
const sprite = (re) => list("assets/sprites", (f) => re.test(f) && !f.includes("-sheet"));
const groups = {
  "characters/": [...sprite(/^dario-(side|back)-/), ...sprite(/^inspector-/)],
  "portraits/": sprite(/^dario-portrait/),
  "obstacles/": list("assets/obstacles", (f) => f.endsWith(".png") && !f.includes("-sheet")),
  "items/": sprite(/^(claude-spark|token-capsule|context-scroll|safety-shield|powerup-|hoverboard-)/),
  "sprite-sheets/": [...list("assets/sprites", (f) => f.endsWith("-sheet.png")), ...list("assets/obstacles", (f) => f.endsWith("-sheet.png"))],
  "backgrounds/": list("assets/backgrounds", (f) => f.endsWith(".png")),
  "audio/": list("assets/audio", (f) => f.endsWith(".wav")),
  "ban-screens/": [...list("remix-kit/ban-screens", (f) => f.endsWith(".png")), ["ban-notice-maker.html", "ban-notice-maker.html"]],
  "": [["remix-kit/README.md", "README.md"], ["remix-kit/LICENSE.md", "LICENSE.md"], ["assets/manifest.json", "manifest.json"]],
};
const readme = (text) => text.replace("(../ban-notice-maker.html)", "(ban-screens/ban-notice-maker.html)");

const entries = [];
for (const [folder, files] of Object.entries(groups)) {
  for (const [path, name] of files) {
    if (!existsSync(join(root, path))) throw new Error(`missing ${path}, run node tools/build.mjs first`);
    let data = readFileSync(join(root, path));
    if (name === "README.md") data = Buffer.from(readme(data.toString("utf8")));
    entries.push({ name: `dario-survival-remix-kit/${folder}${name}`, data });
  }
}

// Minimal ZIP writer: deflate for text and audio, store for PNGs that are already compressed.
const locals = [], centrals = []; let offset = 0;
const dosTime = 0, dosDate = ((2026 - 1980) << 9) | (12 << 5) | 18;
for (const { name, data } of entries) {
  const nameBuf = Buffer.from(name, "utf8");
  const deflate = !name.endsWith(".png");
  const body = deflate ? deflateRawSync(data, { level: 9 }) : data;
  const crc = crc32(data);
  const head = Buffer.alloc(30);
  head.writeUInt32LE(0x04034b50, 0); head.writeUInt16LE(20, 4); head.writeUInt16LE(0x0800, 6); head.writeUInt16LE(deflate ? 8 : 0, 8);
  head.writeUInt16LE(dosTime, 10); head.writeUInt16LE(dosDate, 12); head.writeUInt32LE(crc, 14); head.writeUInt32LE(body.length, 18); head.writeUInt32LE(data.length, 22);
  head.writeUInt16LE(nameBuf.length, 26); head.writeUInt16LE(0, 28);
  locals.push(head, nameBuf, body);
  const cen = Buffer.alloc(46);
  cen.writeUInt32LE(0x02014b50, 0); cen.writeUInt16LE(20, 4); cen.writeUInt16LE(20, 6); cen.writeUInt16LE(0x0800, 8); cen.writeUInt16LE(deflate ? 8 : 0, 10);
  cen.writeUInt16LE(dosTime, 12); cen.writeUInt16LE(dosDate, 14); cen.writeUInt32LE(crc, 16); cen.writeUInt32LE(body.length, 20); cen.writeUInt32LE(data.length, 24);
  cen.writeUInt16LE(nameBuf.length, 28); cen.writeUInt32LE(offset, 42);
  centrals.push(cen, nameBuf);
  offset += head.length + nameBuf.length + body.length;
}
const central = Buffer.concat(centrals);
const end = Buffer.alloc(22);
end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10); end.writeUInt32LE(central.length, 12); end.writeUInt32LE(offset, 16);
mkdirSync(join(root, "dist"), { recursive: true });
const target = join(root, "dist", "dario-survival-remix-kit.zip");
writeFileSync(target, Buffer.concat([...locals, central, end]));
console.log(`${target}: ${entries.length} files, ${(readFileSync(target).length / 1024 / 1024).toFixed(2)} MB`);
