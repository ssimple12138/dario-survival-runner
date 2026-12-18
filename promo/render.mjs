// Renders promo/trailer.html into an MP4 for X (1920x1080, 30 fps, H.264 + AAC).
// Usage: node promo/render.mjs                 full render -> promo/out/dario-survival-runner-trailer.mp4
//        node promo/render.mjs --cut short --out trailer-25s.mp4   the 25-second cut
//        node promo/render.mjs --stills 3,12   PNG stills at the given seconds -> promo/out/stills/
//        node promo/render.mjs --page poster.html --size 1600x900 --stills 0   the 3,999 vs 4,000 poster
// Needs Google Chrome and ffmpeg (with libx264) on PATH or at the default install locations.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = join(here, "out");
mkdirSync(out, { recursive: true });
const FPS = 30;
const CHROME = ["C:/Program Files/Google/Chrome/Application/chrome.exe", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome"].find(existsSync);
const FFMPEG = process.env.FFMPEG || "ffmpeg";
const stillsArg = process.argv.indexOf("--stills");
const stills = stillsArg > 0 ? process.argv[stillsArg + 1].split(",").map(Number) : null;
const pageArg = process.argv.indexOf("--page"), sizeArg = process.argv.indexOf("--size");
const PAGE = pageArg > 0 ? process.argv[pageArg + 1] : "trailer.html";
const [VW, VH] = sizeArg > 0 ? process.argv[sizeArg + 1].split("x").map(Number) : [1920, 1080];

const profile = mkdtempSync(join(tmpdir(), "dario-trailer-"));
const chrome = spawn(CHROME, ["--headless=new", "--remote-debugging-port=9341", `--user-data-dir=${profile}`, "--hide-scrollbars", "--allow-file-access-from-files", "about:blank"], { stdio: "ignore" });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let targets;
for (let i = 0; i < 120 && !targets?.some((t) => t.type === "page"); i += 1) { try { targets = await (await fetch("http://127.0.0.1:9341/json")).json(); } catch {} await sleep(250); }
const ws = new WebSocket(targets.find((t) => t.type === "page").webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener("open", r));
let id = 0; const pending = new Map(); const errors = [];
ws.addEventListener("message", (e) => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
  else if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  else if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") errors.push(m.params.args.map((a) => a.value).join(" "));
});
const send = (method, params = {}) => new Promise((resolve) => { id += 1; pending.set(id, resolve); ws.send(JSON.stringify({ id, method, params })); });
const evaluate = async (expression) => (await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })).result?.result?.value;
const frame = async (t, format) => { await evaluate(`renderAt(${t})`); return Buffer.from((await send("Page.captureScreenshot", { format, quality: 92, clip: { x: 0, y: 0, width: VW, height: VH, scale: 1 } })).result.data, "base64"); };

await send("Page.enable"); await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", { width: VW, height: VH, deviceScaleFactor: 1, mobile: false });
const share = JSON.parse(readFileSync(join(here, "..", "src", "share.json"), "utf8"));
const shareShort = { handle: share.handle, url: share.url.replace(/^https?:\/\//, "").replace(/\/$/, "") };
await send("Page.addScriptToEvaluateOnNewDocument", { source: `window.SHARE = ${JSON.stringify(shareShort)};` });
const cutArg = process.argv.indexOf("--cut");
await send("Page.navigate", { url: pathToFileURL(join(here, PAGE)).href + (cutArg > 0 ? `?cut=${process.argv[cutArg + 1]}` : "") });
await sleep(1500);
await evaluate("window.ready");
const duration = await evaluate("window.DURATION");
const cues = await evaluate("window.AUDIO_CUES");

if (stills) {
  mkdirSync(join(out, "stills"), { recursive: true });
  for (const t of stills) writeFileSync(join(out, "stills", `t${String(t).replace(".", "_")}.png`), await frame(t, "png"));
  console.log(`wrote ${stills.length} stills to ${join(out, "stills")}`);
} else {
  // Soundtrack: the game's chiptune BGM under its own sound effects, mixed at 22.05 kHz mono.
  const RATE = 22050, files = { jump: "jump", duck: "duck", lane: "lane", collect: "collect", callClaude: "call-claude", shield: "shield", hit: "hit", stageUp: "stage-up", win: "win", ban: "ban", likeTick: "like-tick", newsAlert: "news-alert", bgm: "bgm-chiptune" };
  // Reads mono 8-bit or 16-bit PCM at any sample rate and resamples it to RATE.
  const pcm = (name) => {
    const b = readFileSync(join(here, "..", "assets", "audio", `${files[name]}.wav`));
    let o = 12, rate = RATE, bits = 16;
    while (o < b.length) {
      const id = b.toString("ascii", o, o + 4), len = b.readUInt32LE(o + 4);
      if (id === "fmt ") { rate = b.readUInt32LE(o + 12); bits = b.readUInt16LE(o + 22); }
      if (id === "data") {
        const n = bits === 8 ? len : len / 2, src = new Float32Array(n);
        for (let i = 0; i < n; i += 1) src[i] = bits === 8 ? (b[o + 8 + i] - 128) / 128 : b.readInt16LE(o + 8 + i * 2) / 32768;
        if (rate === RATE) return src;
        const outN = Math.floor(n * RATE / rate), s = new Float32Array(outN);
        for (let i = 0; i < outN; i += 1) { const x = i * rate / RATE, j = Math.floor(x), f = x - j; s[i] = src[j] * (1 - f) + src[Math.min(n - 1, j + 1)] * f; }
        return s;
      }
      o += 8 + len + (len % 2);
    }
    throw new Error(`no audio data in ${name}`);
  };
  const mix = new Float32Array(Math.ceil(duration * RATE));
  const bgm = pcm("bgm"); const fade = 1.5 * RATE;
  for (let i = 0; i < mix.length; i += 1) mix[i] = bgm[i % bgm.length] * 0.32 * Math.min(1, (mix.length - i) / fade, i / (0.4 * RATE));
  const cache = {};
  for (const [t, name, vol] of cues) { const s = (cache[name] ??= pcm(name)); const at = Math.round(t * RATE); for (let i = 0; i < s.length && at + i < mix.length; i += 1) mix[at + i] += s[i] * vol; }
  const wav = Buffer.alloc(44 + mix.length * 2);
  wav.write("RIFF", 0); wav.writeUInt32LE(36 + mix.length * 2, 4); wav.write("WAVEfmt ", 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(RATE, 24); wav.writeUInt32LE(RATE * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write("data", 36); wav.writeUInt32LE(mix.length * 2, 40);
  for (let i = 0; i < mix.length; i += 1) wav.writeInt16LE(Math.round(Math.max(-1, Math.min(1, Math.tanh(mix[i] * 1.1))) * 32767), 44 + i * 2);
  const audioPath = join(profile, "soundtrack.wav"); writeFileSync(audioPath, wav);

  const outArg = process.argv.indexOf("--out");
  const target = join(out, outArg > 0 ? process.argv[outArg + 1] : "dario-survival-runner-trailer.mp4");
  const ff = spawn(FFMPEG, ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "mjpeg", "-i", "-", "-i", audioPath,
    "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-profile:v", "high", "-pix_fmt", "yuv420p", "-r", String(FPS),
    "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-c:a", "aac", "-b:a", "160k", "-ar", "44100", "-ac", "2", "-shortest", "-movflags", "+faststart", target], { stdio: ["pipe", "inherit", "inherit"] });
  // If ffmpeg dies early (for example because a video player has the output file open on Windows),
  // its stdin never drains again; stop instead of waiting forever.
  let ffExit = null;
  const closed = new Promise((r) => ff.on("close", (c) => { ffExit = c; r(c); }));
  ff.stdin.on("error", () => {});
  const total = Math.round(duration * FPS);
  for (let f = 0; f < total; f += 1) {
    if (ffExit !== null) throw new Error(`ffmpeg exited with ${ffExit} at frame ${f}; is ${target} open in another program?`);
    const jpg = await frame(f / FPS, "jpeg");
    if (!ff.stdin.write(jpg)) await Promise.race([new Promise((r) => ff.stdin.once("drain", r)), closed]);
    if (f % 150 === 0) console.log(`frame ${f}/${total}`);
  }
  ff.stdin.end();
  const code = await closed;
  if (code !== 0) throw new Error(`ffmpeg exited with ${code}`);
  console.log(`wrote ${target}`);
  spawnSync(FFMPEG.replace(/ffmpeg(\.exe)?$/, "ffprobe$1"), ["-v", "error", "-show_entries", "format=duration,size:stream=codec_name,width,height,r_frame_rate", "-of", "compact", target], { stdio: "inherit" });
}
if (errors.length) console.log("page errors:", errors);
ws.close(); chrome.kill();
try { rmSync(profile, { recursive: true, force: true }); } catch {}
process.exit(0);
