import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * The website's stylesheet against its committed pages (ADR-286), which
 * `site/sitePages.test.ts` holds to what src/site renders. Here, and reading
 * from disk, because a CSS import is handled as a stylesheet in the tests,
 * not as text.
 */
const publicDir = new URL("../../public/", import.meta.url);
const siteCss = readFileSync(new URL("site.css", publicDir), "utf8");
const pages = ["guides", "patterns"].flatMap((section) => {
  const dir = new URL(`${section}/`, publicDir);
  const index = { content: readFileSync(new URL("index.html", dir), "utf8") };
  return [
    index,
    ...readdirSync(dir, { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .map((e) => ({ content: readFileSync(new URL(`${e.name}/index.html`, dir), "utf8") }))
  ];
});

describe("public/site.css", () => {
  it("has a style for every class the pages use", () => {
    // Set by the app's own stylesheet for its text size, and inert here.
    const ignored = new Set(["type-cap-dense"]);
    const classes = new Set(
      pages.flatMap((p) => Array.from(p.content.matchAll(/class="([^"]*)"/g)).flatMap((m) => m[1].split(/\s+/).filter(Boolean)))
    );
    const escape = (c: string) => c.replace(/[^a-zA-Z0-9_-]/g, (ch) => `\\${ch}`);
    const missing = Array.from(classes).filter((c) => !ignored.has(c) && !siteCss.includes(`.${escape(c)}`));
    // If this fails: npm run site-pages
    expect(missing).toEqual([]);
  });
});
