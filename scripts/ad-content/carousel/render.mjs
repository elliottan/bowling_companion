// Renders a carousel for the social accounts: 1080 x 1350 JPEG slides, from a
// JSON file of slides, in the reel's look (dark lane, gold emphasis, the
// teal "Free" and gold "Pro" pills).
//
//   node scripts/ad-content/carousel/render.mjs slides.json out-dir/
//
// Slides are 1080 x 1350, or 1080 x 1920 with CAROUSEL_H=1920, or square
// with CAROUSEL_H=1080 (YouTube posts show 1:1). Square slides put the words
// on the left and the phone screen on the right, running off the bottom, so a
// tall screen stays big; the Christmas tree sits on the right too.
//
// A slide is { kicker?, pill?: "free" | "pro", title, body?, rows?: [[left, right]], image?, bleed?, foot? }.
// `image` is a JPEG or PNG path (a crop of a real app capture), drawn under the words.
// `brand: "big"` puts the App Store icon and name large at the foot (the
// first and last slides, so nobody takes the post for another app's), and
// `story: true` keeps the lower part clear for an Instagram link sticker.
// `tree: true` draws a Christmas tree above the words: the ten pins of a
// rack as baubles, gold star on top (drawn here, so no AI label is needed).
// `width` sets a bleed screen's width, to fit more of a long list.
// `bleed: true` draws a whole phone screen big, starting under the words and
// running off the bottom of the slide, with the footer faded over it.
// <em>…</em> in a title is drawn gold. The first slide is the cover.
import { mkdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "@playwright/test";

const [src, out] = process.argv.slice(2);
// CAROUSEL_H=1920 draws the same slides at 9:16, for TikTok's photo mode.
const H = Number(process.env.CAROUSEL_H ?? 1350);
const SQ = H <= 1100;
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
  .bleed .foot { left: 0; right: 0; bottom: 0; padding: ${H < 1500 ? "110px 96px 60px" : "120px 96px 240px"}; }
  .foot { position: absolute; left: 96px; right: 96px; bottom: 84px; display: flex; justify-content: space-between; align-items: center;
    font: 600 30px Inter; color: #9fb3ad; }
  .brand { display: flex; align-items: center; gap: 22px; font: 800 48px Inter; color: #f4efe6; }
  .brand img { width: 84px; height: 84px; border-radius: 20px; }
  .bigbrand { display: flex; align-items: center; gap: 36px; font: 900 112px Inter; letter-spacing: -.02em; color: #f4efe6; }
  .bigbrand img { width: 200px; height: 200px; border-radius: 46px; box-shadow: 0 20px 60px rgb(0 0 0 / .45); }
  .big .s { padding-bottom: 380px; }
  .tree { height: ${H < 1500 ? 250 : 380}px; width: auto; display: block; align-self: flex-start; margin-bottom: ${H < 1500 ? 24 : 56}px; filter: drop-shadow(0 20px 40px rgb(0 0 0 / .45)); }
  ${H < 1500 ? ".big .s { padding-top: 90px; padding-bottom: 330px; }" : ""}
  .foot { align-items: flex-end; }
  ${H >= 1500 ? ".foot { bottom: 240px; } .big .s { padding-bottom: 520px; }" : ""}
  .story .s { padding-top: 300px; padding-bottom: 700px; }
  .story .foot { bottom: 260px; }
  ${SQ ? `
  .s { padding: 90px 90px 230px; }
  h1 { font-size: 80px; letter-spacing: -.03em; } .cover h1 { font-size: 74px; } .cover .body { font-size: 36px; }
  .body { margin-top: 32px; font-size: 40px; }
  .rows { margin-top: 40px; } .row { font-size: 40px; padding: 24px 32px; }
  .foot { bottom: 70px; left: 90px; right: 90px; }
  .bigbrand { font-size: 84px; gap: 28px; } .bigbrand img { width: 150px; height: 150px; border-radius: 34px; }
  .big .s { padding-top: 80px; padding-bottom: 260px; }
  .bleed .s, .tree-right .s { padding: 0 500px 200px 80px; justify-content: center; }
  .bleed h1 { font-size: 70px; } .bleed .body { font-size: 36px; margin-top: 28px; }
  .bleed .shot { position: absolute; right: 64px; top: 70px; width: 410px; height: auto; margin: 0;
    object-fit: cover; object-position: top; border-radius: 40px 40px 0 0; }
  .bleed .foot { left: 90px; right: auto; bottom: 70px; padding: 0; }
  .bleed .row { font-size: 32px; padding: 20px 26px; white-space: nowrap; gap: 24px; }
  .tree-right .tree { position: absolute; right: 80px; top: 50%; transform: translateY(-60%); height: 400px; margin: 0; }
  .shot.plain { margin-top: 36px; } .big.hasimg .bigbrand { font-size: 72px; gap: 24px; } .big.hasimg .bigbrand img { width: 128px; height: 128px; border-radius: 30px; } .big.hasimg .s { padding-bottom: 200px; } .big.hasimg .row { padding: 18px 30px; } .big .rows { margin-top: 28px; }
  .plain { border: 0 !important; box-shadow: none !important; border-radius: 0 !important; }
  .side .s { padding-right: 560px; } .side .shot { position: absolute; right: 70px; top: 50%; transform: translateY(-50%); margin: 0; }
  .tree-right .s { padding-right: 440px; } .tree-right .row { font-size: 36px; white-space: nowrap; gap: 28px; }` : ""}
`;
// The rack as a tree: rows of 1, 2, 3, 4 from the top, like the app's pin deck.
const tree = (() => {
  const fills = ["#5ed6c1", "#2fa58f", "#ffd166", "#2fa58f", "#e5484d", "#5ed6c1", "#2fa58f", "#ffd166", "#e5484d", "#5ed6c1"];
  let k = 0, dots = "";
  for (let r = 0; r < 4; r++) for (let c = 0; c <= r; c++) {
    const x = 150 + (c - r / 2) * 74, y = 96 + r * 66, f = fills[k++];
    dots += `<circle cx="${x}" cy="${y}" r="30" fill="${f}"/><circle cx="${x - 9}" cy="${y - 10}" r="8" fill="#fff" opacity=".35"/>`;
  }
  const star = (cx, cy, R, r) => Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, d = i % 2 ? r : R; return `${(cx + d * Math.cos(a)).toFixed(1)},${(cy + d * Math.sin(a)).toFixed(1)}`; }).join(" ");
  return `<svg class="tree" viewBox="0 0 300 360" xmlns="http://www.w3.org/2000/svg">
    <path d="M150 52 L280 330 L20 330 Z" fill="#17423b" opacity=".9"/>
    <rect x="128" y="330" width="44" height="30" rx="6" fill="#8a5a2b"/>
    ${dots}
    <polygon points="${star(150, 40, 34, 14)}" fill="#ffd166"/>
  </svg>`;
})();
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/&lt;(\/?)em>/g, "<$1em>").replace(/\n/g, "<br>");
// The App Store icon itself, so the slides match what bowlers see in the store.
const icon = `data:image/png;base64,${(await readFile(new URL("../../../ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png", import.meta.url))).toString("base64")}`;

const browser = await chromium.launch(process.env.SHOTS_CHROMIUM ? { executablePath: process.env.SHOTS_CHROMIUM } : {});
const page = await browser.newPage({ viewport: { width: 1080, height: H } });
for (const [i, s] of deck.entries()) {
  const html = `<!doctype html><html><head><style>${css}</style></head><body class="${i === 0 ? "cover" : ""}${s.bleed ? " bleed" : ""}${s.story ? " story" : ""}${s.brand === "big" ? " big" : ""}${SQ && s.tree ? " tree-right" : ""}${SQ && s.side ? " side" : ""}${SQ && s.image && s.rows ? " hasimg" : ""}"><div class="s">
    ${s.tree ? tree : ""}
    ${s.kicker ? `<div class="kicker">${esc(s.kicker)}</div>` : ""}
    ${s.pill ? `<div class="pill ${s.pill}">${s.pill === "pro" ? "Pro" : "Free"}</div>` : ""}
    <h1>${esc(s.title)}</h1>
    ${s.body ? `<div class="body">${esc(s.body)}</div>` : ""}
    ${s.image ? `<img class="shot${s.plain ? " plain" : ""}"${s.width ? ` data-w="${s.width}"` : ""} src="data:image/${s.image.endsWith(".png") ? "png" : "jpeg"};base64,${(await readFile(s.image)).toString("base64")}">` : ""}
    ${s.rows ? `<div class="rows${s.rows.length > 5 ? " many" : ""}">${s.rows.map(([a, b]) => `<div class="row"><span>${esc(a)}</span><b>${esc(b)}</b></div>`).join("")}</div>` : ""}
  </div><div class="foot">${s.brand === "big" ? `<div class="bigbrand"><img src="${icon}">Headpin</div>` : `<div class="brand"><img src="${icon}">Headpin</div>`}<div>${esc(s.foot ?? "")}</div></div></body></html>`;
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
    if (document.body.classList.contains("bleed") && innerHeight <= 1100) {
      // As tall as the slide allows, cut at the foot only, never at the sides.
      if (img.getBoundingClientRect().height > 940) img.style.height = "940px";
      // A short picture sits in the middle of the slide, not stuck to the top.
      else { img.style.top = `${Math.max(70, (innerHeight - img.getBoundingClientRect().height) / 2 - 30)}px`; img.style.borderRadius = "28px"; img.style.webkitMaskImage = img.style.maskImage = "none"; return; }
      img.style.webkitMaskImage = img.style.maskImage = "linear-gradient(180deg, #000 calc(100% - 160px), transparent)";
      return;
    }
    if (document.body.classList.contains("bleed")) {
      img.style.width = `${Number(img.dataset.w) || bleedW}px`;
      // The screen stops short of the footer and fades out there, so the
      // Headpin icon and name never sit over the app.
      const brand = document.querySelector(".foot .brand, .foot .bigbrand");
      const stop = brand.getBoundingClientRect().top - 48 - img.getBoundingClientRect().top;
      if (img.getBoundingClientRect().height > stop) {
        img.style.height = `${stop}px`;
        img.style.objectFit = "cover";
        img.style.objectPosition = "top";
      }
      // Faded at the foot either way, so a screen that ends short of the
      // footer never stops on a hard square edge.
      img.style.webkitMaskImage = img.style.maskImage = "linear-gradient(180deg, #000 calc(100% - 140px), transparent)";
      return;
    }
    const ratio = img.naturalWidth / img.naturalHeight;
    if (document.body.classList.contains("side")) { img.style.width = `${Math.min(460, 900 * ratio)}px`; return; }
    img.style.width = `${Math.min(innerHeight <= 1100 ? 900 : 888, maxH * ratio)}px`;
    const kids = [...document.querySelector(".s").children];
    const used = kids.reduce((h, k) => h + k.getBoundingClientRect().height + parseFloat(getComputedStyle(k).marginTop), 0);
    const room = innerHeight - (innerHeight <= 1100 ? 250 : 340); // inside the padding, with a little air
    if (used > room) {
      const h = img.getBoundingClientRect().height - (used - room);
      img.style.width = `${Math.max(200, h * ratio)}px`;
    }
    // And whatever sits under the screen stops short of the Headpin footer.
    const brand = document.querySelector(".foot .brand, .foot .bigbrand");
    const last = Math.max(...kids.map((k) => k.getBoundingClientRect().bottom));
    const over = last - (brand.getBoundingClientRect().top - 48);
    if (over > 0) {
      const h = img.getBoundingClientRect().height - over;
      img.style.width = `${Math.max(200, h * ratio)}px`;
    }
  }, H > 1500 ? [1000, 570] : SQ ? [760, 410] : [640, 520]);
  await page.screenshot({ path: join(out, `${String(i + 1).padStart(2, "0")}.jpg`), type: "jpeg", quality: 92 });
}
await browser.close();
console.log(`wrote ${deck.length} slides to ${out}`);
