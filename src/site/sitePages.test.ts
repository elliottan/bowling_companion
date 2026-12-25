import { describe, expect, it } from "vitest";
import catalog from "../../public/catalog/patterns.json";
import { GUIDES } from "../lib/guides";
import type { CatalogPattern } from "../services/patternCatalog";
import { guideCardUrl, guideTitle, renderGuidePage } from "./guidePages";
import { lengthWord, patternFacts, ruleOf31Board, similarPatterns } from "./patternPages";
import { sitePages } from "./sitePages";
import { appStoreCampaignUrl } from "./siteUrls";

const patterns = (catalog as unknown as { patterns: CatalogPattern[] }).patterns;
const pages = sitePages(patterns);
const byFile = new Map(pages.map((p) => [p.file, p.content]));

/** The committed files, read as the build would see them. */
const committed = {
  ...import.meta.glob("../../public/guides/**/index.html", { query: "?raw", import: "default", eager: true }),
  ...import.meta.glob("../../public/patterns/**/index.html", { query: "?raw", import: "default", eager: true }),
  ...import.meta.glob("../../public/sitemap.xml", { query: "?raw", import: "default", eager: true })
} as Record<string, string>;
const cards = Object.keys(import.meta.glob("../../public/guides/*/card.png"));

const jsonLd = (html: string) =>
  [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));

describe("the website's generated pages", () => {
  it("are the ones committed, so a changed guide or pattern cannot keep an old page", () => {
    // If this fails: npm run site-pages
    expect(Object.keys(committed).map((k) => k.replace("../../public/", "")).sort()).toEqual([...byFile.keys()].sort());
    for (const [file, content] of byFile) expect(committed[`../../public/${file}`], file).toBe(content);
  });

  it("gives every guide a page and a card, and every catalog pattern a page", () => {
    for (const guide of GUIDES) {
      expect(byFile.has(`guides/${guide.id}/index.html`)).toBe(true);
      expect(cards).toContain(`../../public/guides/${guide.id}/card.png`);
    }
    for (const pattern of patterns) expect(byFile.has(`patterns/${pattern.id}/index.html`)).toBe(true);
  });

  it("lets a search engine list every page, with a canonical link and a share card", () => {
    for (const { file, content } of pages.filter((p) => p.file.endsWith(".html"))) {
      expect(content, file).not.toContain("noindex");
      expect(content, file).toMatch(/<link rel="canonical" href="https:\/\/headpin\.app\/(guides|patterns)[^"]*" \/>/);
      expect(content, file).toContain('<meta property="og:image" content="https://headpin.app/');
      expect(content, file).toContain('<meta name="apple-itunes-app" content="app-id=6827599111" />');
      expect(content, file).toMatch(/<h1>[^<]+/);
    }
  });

  it("writes structured data that parses, with breadcrumbs on every page", () => {
    for (const { file, content } of pages.filter((p) => p.file.endsWith(".html"))) {
      const data = jsonLd(content);
      expect(data.map((d) => d["@type"]), file).toContain("BreadcrumbList");
    }
    const glossary = jsonLd(byFile.get("guides/bowling-terms/index.html")!);
    expect(glossary.find((d) => d["@type"] === "DefinedTermSet").hasDefinedTerm.length).toBeGreaterThan(50);
  });

  it("puts the whole article on a guide's page, not a hand-off to the app", () => {
    const guide = GUIDES.find((g) => g.id === "spare-systems")!;
    const html = renderGuidePage(guide);
    expect(html).not.toContain("location.replace");
    for (const block of guide.body) if (block.kind === "text") expect(html).toContain(block.text.replace(/'/g, "&#x27;"));
    expect(html).toContain(`<meta property="og:image" content="${guideCardUrl(guide)}" />`);
    expect(html).toContain('href="/app#/home/guides/guide/spare-systems"');
  });

  it("says bowling in every guide's title, for the search it answers", () => {
    expect(guideTitle(GUIDES.find((g) => g.id === "spare-systems")!)).toBe(
      "Spare systems: the 3-6-9 and cross lane, a bowling guide | Headpin"
    );
    expect(guideTitle(GUIDES.find((g) => g.id === "how-bowling-scoring-works")!)).toBe("How bowling scoring works | Headpin");
  });

  it("escapes a title rather than letting it into the markup", () => {
    const html = renderGuidePage({ ...GUIDES[0], title: 'A "bold" <b>claim</b> & more' });
    expect(html).toContain("A &quot;bold&quot; &lt;b&gt;claim&lt;/b&gt; &amp; more");
    expect(html).not.toContain("<b>claim</b>");
  });

  it("lists every page in the sitemap", () => {
    const sitemap = byFile.get("sitemap.xml")!;
    for (const file of byFile.keys()) {
      if (!file.endsWith("index.html")) continue;
      const path = `/${file.replace(/\/?index\.html$/, "")}`;
      expect(sitemap).toContain(`<loc>https://headpin.app${path}</loc>`);
    }
    expect(sitemap).toContain("<loc>https://headpin.app/</loc>");
    expect(sitemap).toContain("<loc>https://headpin.app/legal</loc>");
  });
});

describe("a pattern's page", () => {
  const facts = patterns.map(patternFacts);

  it("points the rule of 31 at a board on the lane", () => {
    expect(ruleOf31Board(41)).toBe(10);
    expect(ruleOf31Board(45)).toBe(14);
    expect(ruleOf31Board(30)).toBe(1);
    expect(ruleOf31Board(60)).toBe(20);
  });

  it("sorts lengths the way bowlers do", () => {
    expect(lengthWord(33)).toBe("short");
    expect(lengthWord(40)).toBe("medium");
    expect(lengthWord(48)).toBe("long");
  });

  it("offers patterns of the same kind and nearest length, never itself", () => {
    const shark = facts.find((f) => f.pattern.id === "2019-pba-shark-48")!;
    const similar = similarPatterns(shark, facts);
    expect(similar).toHaveLength(5);
    expect(similar.map((f) => f.pattern.id)).not.toContain(shark.pattern.id);
    expect(similar.every((f) => f.tier === shark.tier)).toBe(true);
  });

  it("reads its figures off the load table, as the app's sheet does", () => {
    const abbey = facts.find((f) => f.pattern.id === "abbey-road")!;
    expect(abbey.length).toBe(40);
    expect(abbey.tier).toBe("challenge");
    const html = byFile.get("patterns/abbey-road/index.html")!;
    expect(html).toContain("<title>Abbey Road oil pattern: 40 ft, 3.7:1 | Headpin</title>");
    expect(html).toContain('data-role="oil-band"');
    expect(html).toContain("near the 9 board");
  });
});

describe("a link to the App Store from the website", () => {
  it("names where on the site the tap came from", () => {
    const url = new URL(appStoreCampaignUrl("web_guide_spare-systems")!);
    expect(url.pathname).toBe("/app/apple-store/id6827599111");
    expect(url.searchParams.get("ct")).toBe("web_guide_spare-systems");
    // Without the team's provider token the App Store drops the campaign.
    expect(url.searchParams.get("pt")).toBe("129688584");
  });

  it("keeps the campaign within Apple's 40 characters", () => {
    expect(new URL(appStoreCampaignUrl("x".repeat(60))!).searchParams.get("ct")).toHaveLength(40);
  });
});
