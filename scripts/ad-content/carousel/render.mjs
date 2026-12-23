// Renders a carousel for the social accounts: 1080 x 1350 JPEG slides, from a
// JSON file of slides, in the reel's look (dark lane, gold emphasis, the
// teal "Free" and gold "Pro" pills).
//
//   node scripts/ad-content/carousel/render.mjs slides.json out-dir/
//
// Slides are 1080 x 1350, or 1080 x 1920 with CAROUSEL_H=1920.
//
// A slide is { kicker?, pill?: "free" | "pro", title, body?, rows?: [[left, right]], image?, bleed?, foot? }.
// `image` is a JPEG or PNG path (a crop of a real app capture), drawn under the words.
// `brand: "big"` puts the App Store icon and name large at the foot (the
// first and last slides, so nobody takes the post for another app's), and
// `story: true` keeps the lower part clear for an Instagram link sticker.
// `bleed: true` draws a whole phone screen big, starting under the words and
// running off the bottom of the slide, with the footer faded over it.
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
  .rows.many { gap: 14px; } .rows.many .row { padding: 20px 32px; font-size: 40px; }
  .shot { margin-top: 56px; align-self: center; max-width: 100%; border-radius: 28px; border: 1px solid rgb(255 255 255 / .12); box-shadow: 0 30px 80px rgb(0 0 0 / .45); }
  .bleed .s { justify-content: flex-start; padding-bottom: 0; }
  .bleed .shot { flex-shrink: 0; max-width: none; border-radius: 40px 40px 0 0; }
  ${H < 1500 ? ".bleed .s { padding-top: 96px; } .bleed h1 { font-size: 90px; } .bleed .body { margin-top: 28px; font-size: 44px; } .bleed .shot { margin-top: 40px; }" : ""}
  .bleed .foot { left: 0; right: 0; bottom: 0; padding: ${H < 1500 ? "110px 96px 60px" : "120px 96px 84px"}; background: linear-gradient(180deg, rgb(11 18 33 / 0), #0b1221 45%); }
  .foot { position: absolute; left: 96px; right: 96px; bottom: 84px; display: flex; justify-content: space-between; align-items: center;
    font: 600 30px Inter; color: #9fb3ad; }
  .brand { display: flex; align-items: center; gap: 22px; font: 800 48px Inter; color: #f4efe6; }
  .brand img { width: 84px; height: 84px; border-radius: 20px; }
  .bigbrand { display: flex; align-items: center; gap: 36px; font: 900 112px Inter; letter-spacing: -.02em; color: #f4efe6; }
  .bigbrand img { width: 200px; height: 200px; border-radius: 46px; box-shadow: 0 20px 60px rgb(0 0 0 / .45); }
  .big .s { padding-bottom: 380px; }
  .story .s { padding-top: 300px; padding-bottom: 700px; }
  .story .foot { bottom: 260px; }
`;
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/&lt;(\/?)em>/g, "<$1em>").replace(/\n/g, "<br>");
// The App Store icon itself, so the slides match what bowlers see in the store.
const icon = `data:image/png;base64,${(await readFile(new URL("../../../ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png", import.meta.url))).toString("base64")}`;

const browser = await chromium.launch(process.env.SHOTS_CHROMIUM ? { executablePath: process.env.SHOTS_CHROMIUM } : {});
const page = await browser.newPage({ viewport: { width: 1080, height: H } });
for (const [i, s] of deck.entries()) {
  const html = `<!doctype html><html><head><style>${css}</style></head><body class="${i === 0 ? "cover" : ""}${s.bleed ? " bleed" : ""}${s.story ? " story" : ""}${s.brand === "big" ? " big" : ""}"><div class="s">
    ${s.kicker ? `<div class="kicker">${esc(s.kicker)}</div>` : ""}
    ${s.pill ? `<div class="pill ${s.pill}">${s.pill === "pro" ? "Pro" : "Free"}</div>` : ""}
    <h1>${esc(s.title)}</h1>
    ${s.body ? `<div class="body">${esc(s.body)}</div>` : ""}
    ${s.image ? `<img class="shot" src="data:image/${s.image.endsWith(".png") ? "png" : "jpeg"};base64,${(await readFile(s.image)).toString("base64")}">` : ""}
    ${s.rows ? `<div class="rows${s.rows.length > 5 ? " many" : ""}">${s.rows.map(([a, b]) => `<div class="row"><span>${esc(a)}</span><b>${esc(b)}</b></div>`).join("")}</div>` : ""}
  </div><div class="foot">${s.brand === "big" ? `<div class="bigbrand"><img src="${icon}">Headpin</div>` : `<div class="brand"><img src="${icon}">Headpin</div>`}<div>${esc(s.foot ?? `${i + 1} / ${deck.length}`)}</div></div></body></html>`;
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  // A screen fills the width, unless that would make it taller than the room
  // under the words: then it is as tall as fits.
  // When the words and rows leave less room than that, the screen shrinks
  // until everything clears the footer.
  await page.evaluate(async ([maxH, bleedW]) => {
    const img = document.querySelector(".shot");
    if (!img) return;
    await img.decode();
    if (document.body.classList.contains("bleed")) {
      img.style.width = `${bleedW}px`;
      return;
    }
    const ratio = img.naturalWidth / img.naturalHeight;
    img.style.width = `${Math.min(888, maxH * ratio)}px`;
    const kids = [...document.querySelector(".s").children];
    const used = kids.reduce((h, k) => h + k.getBoundingClientRect().height + parseFloat(getComputedStyle(k).marginTop), 0);
    const room = innerHeight - 340; // inside the padding, with a little air
    if (used > room) {
      const h = img.getBoundingClientRect().height - (used - room);
      img.style.width = `${Math.max(200, h * ratio)}px`;
    }
  }, H > 1500 ? [1000, 570] : [640, 520]);
  await page.screenshot({ path: join(out, `${String(i + 1).padStart(2, "0")}.jpg`), type: "jpeg", quality: 92 });
}
await browser.close();
console.log(`wrote ${deck.length} slides to ${out}`);
