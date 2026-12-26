// Builds a long-form YouTube demo (16:9) from chapter edits.
//
//   REEL_OUT=/tmp/reel ADS_TTS_PYTHON=... ADS_TTS_MODELS=... \
//     node scripts/ad-content/reel/longform/build.mjs scripts/ad-content/reel/longform/v1.mjs out.mp4
//
// Each chapter is an ordinary edit for compose.mjs (beats + voice, like the
// Shorts), cut from the same takes, rendered vertical with the music turned
// down. This lays each one on the left of a 1920 x 1080 frame, with the
// chapter's title on the right (panel.html), and joins them with short
// crossfades. A chapter is only re-rendered when its edit changed.
import { execFileSync } from "node:child_process";
import { existsSync, statSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const HERE = dirname(fileURLToPath(import.meta.url));
const REEL = resolve(HERE, "..");
const BASE = process.env.REEL_BASE ?? "http://localhost:5173";
const OUT = resolve(process.env.REEL_OUT ?? "reel-out");
const [specPath, target] = process.argv.slice(2);
if (!specPath || !target) throw new Error("usage: build.mjs <spec.mjs> <out.mp4>");
const spec = await import(resolve(specPath));
const work = join(OUT, "long", spec.name);
await mkdir(work, { recursive: true });
const XF = 0.4; // crossfade between chapters, seconds
const SLOT = { x: 150, w: 608, h: 1080 }; // matches #slot in panel.html

const probe = (f) => Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString());
const ff = (args) => execFileSync("ffmpeg", ["-y", "-nostdin", "-loglevel", "error", ...args], { stdio: "inherit" });

// 1. The vertical chapters.
for (const ch of spec.chapters) {
  const mod = resolve(HERE, ch.edit);
  const { name } = await import(mod);
  ch.vertical = join(OUT, `${name}.mp4`);
  if (existsSync(ch.vertical) && statSync(ch.vertical).mtimeMs > statSync(mod).mtimeMs && !process.env.LONG_FORCE) continue;
  console.log("compose", name);
  execFileSync("node", [join(REEL, "compose.mjs")], {
    stdio: "inherit",
    env: { ...process.env, REEL_EDIT: mod, REEL_MUSIC_GAIN: process.env.REEL_MUSIC_GAIN ?? "0.13", REEL_SFX_GAIN: process.env.REEL_SFX_GAIN ?? "0.35" }
  });
}

// 2. The panels, and a mask that feathers the slot's sides into the panel.
const browser = await chromium.launch(process.env.SHOTS_CHROMIUM ? { executablePath: process.env.SHOTS_CHROMIUM } : {});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
await page.goto(`${BASE}/scripts/ad-content/reel/longform/panel.html`);
for (const [i, ch] of spec.chapters.entries()) {
  await page.evaluate((p) => window.setPanel(p), { count: ch.count ?? `Chapter ${i + 1} of ${spec.chapters.length}`, title: ch.title, line: ch.line, kind: ch.kind });
  ch.panel = join(work, `panel-${i + 1}.png`);
  await page.screenshot({ path: ch.panel });
}
const mask = join(work, "mask.png");
await page.setViewportSize({ width: SLOT.w, height: SLOT.h });
await page.setContent(`<body style="margin:0;background:#000"><div style="width:${SLOT.w}px;height:${SLOT.h}px;background:linear-gradient(90deg,#000 0,#fff 56px,#fff ${SLOT.w - 56}px,#000 ${SLOT.w}px)"></div></body>`);
await page.screenshot({ path: mask });
await browser.close();

// 3. Each chapter on its panel.
for (const [i, ch] of spec.chapters.entries()) {
  ch.wide = join(work, `chapter-${i + 1}.mp4`);
  // The looped stills are cut to the chapter's length, or the merge never ends.
  const len = String(probe(ch.vertical));
  ff(["-loop", "1", "-t", len, "-i", ch.panel, "-i", ch.vertical, "-loop", "1", "-t", len, "-i", mask,
    "-filter_complex", `[1:v]scale=${SLOT.w}:${SLOT.h}:flags=lanczos,format=rgba[v];[2:v]format=gray,scale=${SLOT.w}:${SLOT.h}[m];[v][m]alphamerge[va];[0:v][va]overlay=${SLOT.x}:0:shortest=1,format=yuv420p[o]`,
    "-map", "[o]", "-map", "1:a", "-r", "30", "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", ch.wide]);
  ch.dur = probe(ch.wide);
}

// 4. Joined with crossfades, then the loudness evened out for YouTube.
const inputs = spec.chapters.flatMap((c) => ["-i", c.wide]);
let v = "[0:v]", a = "[0:a]", t = 0, graph = "";
spec.chapters.slice(1).forEach((c, j) => {
  t += spec.chapters[j].dur - XF;
  const vo = `[v${j + 1}]`, ao = `[a${j + 1}]`;
  graph += `${v}[${j + 1}:v]xfade=transition=fade:duration=${XF}:offset=${t.toFixed(3)}${vo};${a}[${j + 1}:a]acrossfade=d=${XF}${ao};`;
  v = vo; a = ao;
});
graph += `${a}loudnorm=I=-16:TP=-1.5:LRA=11[ao]`;
await mkdir(dirname(resolve(target)), { recursive: true });
ff([...inputs, "-filter_complex", graph, "-map", v, "-map", "[ao]", "-c:v", "libx264", "-preset", "slow", "-crf", "20", "-pix_fmt", "yuv420p",
  "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-movflags", "+faststart", resolve(target)]);
console.log("chapters at:", spec.chapters.reduce((acc, c, j) => { acc.push(j === 0 ? 0 : acc[j - 1] + spec.chapters[j - 1].dur - XF); return acc; }, []).map((s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`).join(" "));
console.log("wrote", resolve(target), probe(resolve(target)).toFixed(1), "s");
