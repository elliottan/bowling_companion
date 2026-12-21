// Renders a carousel for the social accounts: 1080 x 1350 JPEG slides, from a
// JSON file of slides, in the reel's look (dark lane, gold emphasis, the
// teal "Free" and gold "Pro" pills).
//
//   node scripts/ad-content/carousel/render.mjs slides.json out-dir/
//
// Slides are 1080 x 1350, or 1080 x 1920 with CAROUSEL_H=1920.
//
// A slide is { kicker?, pill?: "free" | "pro", title, body?, rows?: [[left, right]], foot? }.
// <em>…</em> in a title is drawn gold. The first slide is the cover.
import { mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "@playwright/test";

const [src, out] = process.argv.slice(2);
// CAROUSEL_H=1920 draws the same slides at 9:16, for TikTok's photo mode.
const H = Number(process.env.CAROUSEL_H ?? 1350);
const deck = JSON.parse(await readFile(src, "utf8"));
await mkdir(out, { recursive: true });

const css = `
  * { margin: 0; box-sizing: border-box; }
  body { width: 1080px; height: ${H}px; font-family: Inter, sans-serif; color: #f4efe6;
    background: radial-gradient(120% 70% at 50% 0%, #17423b 0%, #0b1221 62%); overflow: hidden; }
  .s { position: absolute; inset: 0; padding: 120px 96px 200px; display: flex; flex-direction: column; justify-content: center; }
  .cover .s { justify-content: center; }
  .kicker { font: 800 30px Inter; letter-spacing: .18em; text-transform: uppercase; color: #5ed6c1; margin-bottom: 36px; }
  .pill { align-self: flex-start; padding: 10px 26px; border-radius: 999px; font: 900 26px Inter; letter-spacing: .2em; text-transform: uppercase; margin-bottom: 36px; }
  .pill.free { color: #5ed6c1; border: 2px solid rgb(94 214 193 / .55); background: rgb(94 214 193 / .12); }
  .pill.pro { color: #ffd166; border: 2px solid rgb(255 209 102 / .55); background: rgb(255 209 102 / .12); }
  h1 { font: 800 104px/1.04 Inter; letter-spacing: -.02em; }
  .cover h1 { font-size: 124px; }
  h1 em { font-style: normal; background: linear-gradient(180deg, #ffd166, #ff9f1c); -webkit-background-clip: text; background-clip: text; color: transparent; }
  .body { margin-top: 48px; font: 500 50px/1.34 Inter; color: #d9d3c8; }
  .rows { margin-top: 56px; display: flex; flex-direction: column; gap: 22px; }
  .row { display: flex; justify-content: space-between; align-items: baseline; padding: 30px 36px; border-radius: 28px;
    background: rgb(255 255 255 / .06); border: 1px solid rgb(255 255 255 / .1); font: 600 46px Inter; }
  .row b { font-weight: 800; color: #ffd166; }
  .foot { position: absolute; left: 96px; right: 96px; bottom: 84px; display: flex; justify-content: space-between; align-items: center;
    font: 600 30px Inter; color: #9fb3ad; }
  .brand { display: flex; align-items: center; gap: 18px; font: 800 34px Inter; color: #f4efe6; }
  .brand img { width: 56px; height: 56px; border-radius: 14px; }
`;
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/&lt;(\/?)em>/g, "<$1em>").replace(/\n/g, "<br>");
const icon = `data:image/png;base64,${(await readFile(new URL("../../../public/icons/icon-192.png", import.meta.url))).toString("base64")}`;

const browser = await chromium.launch(process.env.SHOTS_CHROMIUM ? { executablePath: process.env.SHOTS_CHROMIUM } : {});
const page = await browser.newPage({ viewport: { width: 1080, height: H } });
for (const [i, s] of deck.entries()) {
  const html = `<!doctype html><html><head><style>${css}</style></head><body class="${i === 0 ? "cover" : ""}"><div class="s">
    ${s.kicker ? `<div class="kicker">${esc(s.kicker)}</div>` : ""}
    ${s.pill ? `<div class="pill ${s.pill}">${s.pill === "pro" ? "Pro" : "Free"}</div>` : ""}
    <h1>${esc(s.title)}</h1>
    ${s.body ? `<div class="body">${esc(s.body)}</div>` : ""}
    ${s.rows ? `<div class="rows">${s.rows.map(([a, b]) => `<div class="row"><span>${esc(a)}</span><b>${esc(b)}</b></div>`).join("")}</div>` : ""}
  </div><div class="foot"><div class="brand"><img src="${icon}">Headpin</div><div>${esc(s.foot ?? `${i + 1} / ${deck.length}`)}</div></div></body></html>`;
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: join(out, `${String(i + 1).padStart(2, "0")}.jpg`), type: "jpeg", quality: 92 });
}
await browser.close();
console.log(`wrote ${deck.length} slides to ${out}`);
