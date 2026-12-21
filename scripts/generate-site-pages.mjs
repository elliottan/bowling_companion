// The website's generated pages (ADR-286). Run: npm run site-pages
//
// Every guide and every catalog oil pattern gets a page of its own, readable
// without a script, so a search engine can list it and a shared link opens on
// the words: public/guides/, public/patterns/, and the sitemap that lists them.
// The pages are rendered by src/site with the app's own figures, through Vite
// so the Lingui macros and the JSX compile as they do in the app. Each guide
// also gets a 1200x630 card for the preview a chat app draws under its link,
// and public/site.css is built from src/site/site.css with Tailwind, keeping
// only the utilities the pages use.
//
// Output is committed, like the icons and the screenshots, and a test holds the
// pages to src/site. Re-run after changing a guide, the pattern catalog or
// anything in src/site.
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import postcss from "postcss";
import sharp from "sharp";
import tailwind from "tailwindcss";
import { createServer } from "vite";
import { BAND, CREAM, FELT, PIN_H, PIN_PATH, PIN_W } from "./pin-mark.mjs";
import tailwindConfig from "../tailwind.config.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const W = 1200;
const H = 630;
const FONT = "Inter, Helvetica, Arial, sans-serif";

const escapeXml = (t) => t.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

/** Break a title into lines no wider than `max` characters, at spaces. A drawn
 *  card cannot wrap on its own. */
function wrap(text, max) {
  const lines = [];
  let line = "";
  for (const word of text.split(" ")) {
    if (line && `${line} ${word}`.length > max) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function cardSvg(guide) {
  const lines = wrap(guide.title, 24);
  if (lines.length > 3) throw new Error(`"${guide.title}" needs more than three lines on its card`);
  const size = lines.length > 2 ? 64 : 72;
  const lineHeight = size * 1.15;
  const textX = 150;
  // The block of title lines is centred on the card's middle, with the label
  // above it and the reading time below.
  const blockTop = (H - lines.length * lineHeight) / 2 + size * 0.85 + 10;
  const pinH = 150;
  const pinW = (pinH * PIN_W) / PIN_H;

  const title = lines
    .map(
      (l, i) =>
        `<text x="${textX}" y="${blockTop + i * lineHeight}" fill="${CREAM}" font-family="${FONT}" font-size="${size}" font-weight="700" letter-spacing="-1.5">${escapeXml(l)}</text>`
    )
    .join("\n      ");

  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
      <rect width="${W}" height="${H}" fill="${FELT}"/>
      <g transform="translate(${W - 150 - pinW} ${H - 70 - pinH}) scale(${pinW / PIN_W} ${pinH / PIN_H})" opacity="0.9">
        <path d="${PIN_PATH}" fill="${CREAM}"/>
        <rect x="41" y="44" width="18" height="5" rx="2.5" fill="${BAND}"/>
        <rect x="41" y="53" width="18" height="5" rx="2.5" fill="${BAND}"/>
      </g>
      <text x="${textX}" y="${blockTop - size * 0.85 - 40}" fill="${CREAM}" fill-opacity="0.7" font-family="${FONT}" font-size="30" font-weight="600" letter-spacing="3">HEADPIN GUIDE</text>
      ${title}
      <text x="${textX}" y="${blockTop + (lines.length - 1) * lineHeight + 70}" fill="${CREAM}" fill-opacity="0.7" font-family="${FONT}" font-size="30">${escapeXml(`${guide.topic} · ${guide.minutes} min read`)}</text>
    </svg>`
  );
}

const server = await createServer({
  root,
  logLevel: "error",
  appType: "custom",
  server: { middlewareMode: true, hmr: false, ws: false },
  optimizeDeps: { noDiscovery: true, entries: [] }
});
let files;
let guides;
try {
  const { sitePages } = await server.ssrLoadModule("/src/site/sitePages.ts");
  ({ GUIDES: guides } = await server.ssrLoadModule("/src/lib/guides.ts"));
  const { patterns } = JSON.parse(await readFile(join(root, "public", "catalog", "patterns.json"), "utf8"));
  files = sitePages(patterns);
} finally {
  await server.close();
}

// A guide or a pattern that was removed must not keep answering its old link.
for (const section of ["guides", "patterns"]) {
  const dir = join(root, "public", section);
  const wanted = new Set(
    files.filter((f) => f.file.startsWith(`${section}/`) && f.file.split("/").length === 3).map((f) => f.file.split("/")[1])
  );
  for (const entry of await readdir(dir, { withFileTypes: true }).catch(() => [])) {
    if (entry.isDirectory() && !wanted.has(entry.name)) {
      await rm(join(dir, entry.name), { recursive: true });
      console.log("removed", `${section}/${entry.name}/`);
    }
  }
}

for (const { file, content } of files) {
  const path = join(root, "public", file);
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, content);
}
console.log("wrote", files.length, "files");

for (const guide of guides) {
  await writeFile(join(root, "public", "guides", guide.id, "card.png"), await sharp(cardSvg(guide)).png().toBuffer());
}
console.log("wrote", guides.length, "guide cards");

// Only the utilities the pages use: the rendered pages are Tailwind's content.
const html = files.filter((f) => f.file.endsWith(".html")).map((f) => ({ raw: f.content, extension: "html" }));
const source = join(root, "src", "site", "site.css");
const css = await postcss([tailwind({ ...tailwindConfig, content: html })]).process(await readFile(source, "utf8"), {
  from: source
});
await writeFile(join(root, "public", "site.css"), css.css);
console.log("wrote site.css");
