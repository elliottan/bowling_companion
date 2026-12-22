import { i18n } from "@lingui/core";
import { GUIDES } from "../lib/guides";
import type { CatalogPattern } from "../services/patternCatalog";
import { renderGuidePage, renderGuidesIndex } from "./guidePages";
import { patternFacts, renderPatternPage, renderPatternsIndex } from "./patternPages";
import { absolute, guidePath, guidesPath, patternPath, patternsPath } from "./siteUrls";

/**
 * Every page of the website that is generated rather than written (ADR-286),
 * and the sitemap that lists them with the hand-written ones. Run by
 * `npm run site-pages`, which writes them into `public/`; a test holds the
 * committed files to what this returns.
 */

export interface SiteFile {
  /** Path under public/, e.g. guides/spare-systems/index.html. */
  file: string;
  content: string;
}

/** The pages that are not generated, with how often they change. */
const HAND_WRITTEN: Array<{ path: string; priority: string }> = [
  { path: "/", priority: "1.0" },
  { path: "/legal", priority: "0.3" }
];

export function renderSitemap(paths: Array<{ path: string; priority: string }>): string {
  const urls = paths
    .map(({ path, priority }) => `  <url>\n    <loc>${absolute(path)}</loc>\n    <priority>${priority}</priority>\n  </url>`)
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

export function sitePages(patterns: readonly CatalogPattern[]): SiteFile[] {
  // The figures' words are the app's, in English: the website is English.
  if (i18n.locale !== "en") i18n.loadAndActivate({ locale: "en", messages: {} });

  const facts = patterns.map(patternFacts);
  const files: SiteFile[] = [
    { file: "guides/index.html", content: renderGuidesIndex() },
    ...GUIDES.map((guide) => ({ file: `guides/${guide.id}/index.html`, content: renderGuidePage(guide) })),
    { file: "patterns/index.html", content: renderPatternsIndex(facts) },
    ...facts.map((f) => ({ file: `patterns/${f.pattern.id}/index.html`, content: renderPatternPage(f, facts) }))
  ];

  const sitemap = renderSitemap([
    ...HAND_WRITTEN,
    { path: guidesPath, priority: "0.8" },
    ...GUIDES.map((g) => ({ path: guidePath(g.id), priority: "0.7" })),
    { path: patternsPath, priority: "0.8" },
    ...patterns.map((p) => ({ path: patternPath(p.id), priority: "0.6" }))
  ]);
  return [...files, { file: "sitemap.xml", content: sitemap }];
}
