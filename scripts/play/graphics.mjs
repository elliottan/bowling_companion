// The Google Play listing's icon and feature graphic. Run:
//
//   PLAY_OUT=marketing/play/<date> node scripts/play/graphics.mjs
//
// The icon (icon-512.png, 512 x 512, 32-bit, under 1 MB) is drawn by
// scripts/native/icons.mjs in its ICON_PLAY_OUT mode, so it is the same pin as
// the app's launcher icons. The feature graphic (feature-graphic.png, 1024 x
// 500, no alpha) is feature-graphic.html in this folder, rendered by Chromium
// with that icon set in it. No dev server is needed. SHOTS_CHROMIUM names a
// Chromium to launch when Playwright's own is not installed.
//
// The screenshots are scripts/app-store/screenshots.mjs with STORE_TARGET=play.
import { execFileSync } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const here = dirname(fileURLToPath(import.meta.url));
const OUT = resolve(process.env.PLAY_OUT ?? "play-out");
await mkdir(OUT, { recursive: true });

const icon = join(OUT, "icon-512.png");
execFileSync(process.execPath, [join(here, "..", "native", "icons.mjs")], {
  env: { ...process.env, ICON_PLAY_OUT: icon },
  stdio: "inherit"
});

const browser = await chromium.launch(process.env.SHOTS_CHROMIUM ? { executablePath: process.env.SHOTS_CHROMIUM } : {});
const page = await browser.newPage({ viewport: { width: 1024, height: 500 }, deviceScaleFactor: 1 });
await page.goto(pathToFileURL(join(here, "feature-graphic.html")).href);
const src = `data:image/png;base64,${(await readFile(icon)).toString("base64")}`;
await page.evaluate(async (src) => {
  const img = new Image();
  img.src = src;
  img.alt = "";
  img.style.cssText = "display:block;width:100%;height:100%";
  await img.decode();
  document.getElementById("icon").appendChild(img);
  await document.fonts.ready;
}, src);
// Play takes the feature graphic as a JPEG or a 24-bit PNG: no alpha.
const graphic = join(OUT, "feature-graphic.png");
await writeFile(graphic, await sharp(await page.screenshot({ type: "png" })).removeAlpha().png().toBuffer());
console.log("wrote", graphic);
await browser.close();
