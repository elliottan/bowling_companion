import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { APP_STORE_URL, appStoreId } from "../lib/appStore";
import { absolute, appStoreCampaignUrl, guidesPath, patternsPath } from "./siteUrls";

/**
 * The frame every page of the website sits in (ADR-286): one head with the
 * tags a search engine and a chat app's scraper read, a top bar, breadcrumbs,
 * the page, and a footer. Pages are plain HTML with one shared stylesheet and
 * no script of their own, so they paint from what the crawler fetched.
 */

/** Who Headpin is, the same on every page and on the landing page, so a search
 *  engine sees one "Headpin" behind all of them and not a word on a page. */
export const ORGANIZATION_ID = `${absolute("/")}#organization`;
export const WEBSITE_ID = `${absolute("/")}#website`;

/** Headpin itself, written out on every page: a search engine reads each page
 *  on its own and does not follow an `@id` to the landing page. */
const ORGANIZATION = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": ORGANIZATION_ID,
  name: "Headpin",
  url: absolute("/"),
  logo: absolute("/icons/icon-512.png"),
  email: "hello@headpin.app"
};

export interface Crumb {
  name: string;
  /** Site path; the last crumb, the page itself, has none. */
  path?: string;
}

export interface SitePageOptions {
  /** The page's own path, e.g. /guides/spare-systems. */
  path: string;
  /** The <title>, which is also what a search result shows. */
  title: string;
  /** What a search result prints under the title. Kept under about 160. */
  description: string;
  /** The share card's title, when it differs from the <title>. */
  shareTitle?: string;
  ogType: "website" | "article";
  /** A 1200 x 630 share card, absolute. */
  image: string;
  imageAlt: string;
  crumbs: Crumb[];
  /** Structured data beyond the breadcrumbs, one schema.org object each. */
  jsonLd?: object[];
  /** Which top bar link is this page's section. */
  section?: "guides" | "patterns";
  /** The App Store campaign this page's buttons are tagged with. */
  campaign: string;
  children: ReactNode;
}

const escapeAttr = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** JSON inside a script tag: `<` escaped so no string in it can close the tag. */
const scriptJson = (value: unknown) => JSON.stringify(value, null, 2).replace(/</g, "\\u003c");

function breadcrumbList(crumbs: Crumb[], path: string): object {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: crumb.name,
      item: absolute(crumb.path ?? path)
    }))
  };
}

/** The box at the foot of every page: what Headpin is, and the way to get it. */
export function GetTheApp({ campaign, pitch }: { campaign: string; pitch: string }) {
  const store = appStoreCampaignUrl(campaign);
  return (
    <aside className="cta-box" aria-labelledby="get-headpin">
      <h2 id="get-headpin">Headpin for iPhone</h2>
      <p>{pitch}</p>
      <div className="cta-row">
        {store && (
          <a href={store}>
            <img src="/badges/download-on-the-app-store.svg" width={156} height={52} alt="Download on the App Store" />
          </a>
        )}
        <a className="web" href="/app">
          Or use it in your browser
        </a>
      </div>
    </aside>
  );
}

function Shell({ options }: { options: SitePageOptions }) {
  const { crumbs, section, children } = options;
  return (
    <>
      <header className="topbar">
        <div className="wrap">
          <a className="brand" href="/">
            <img src="/icons/icon-192.png" width={28} height={28} alt="" />
            Headpin
          </a>
          <nav className="topnav" aria-label="Site">
            <a href={guidesPath} aria-current={section === "guides" ? "page" : undefined}>
              Guides
            </a>
            <a href={patternsPath} aria-current={section === "patterns" ? "page" : undefined}>
              Oil patterns
            </a>
            <a href={APP_STORE_URL ?? "/app"}>Get the app</a>
          </nav>
        </div>
      </header>
      <div className="wrap">
        <nav aria-label="Breadcrumb">
          <ol className="crumbs">
            {crumbs.map((crumb) => (
              <li key={crumb.name}>{crumb.path ? <a href={crumb.path}>{crumb.name}</a> : <span aria-current="page">{crumb.name}</span>}</li>
            ))}
          </ol>
        </nav>
        <main>{children}</main>
      </div>
      <footer className="site">
        <div className="wrap">
          <p>
            <a href="/">Headpin</a> · <a href={guidesPath}>Guides</a> · <a href={patternsPath}>Oil patterns</a> ·{" "}
            <a href="/legal">Privacy and terms</a> · <a href="mailto:hello@headpin.app">hello@headpin.app</a>
          </p>
          <p>
            Headpin is independent and isn't affiliated with any ball manufacturer, pattern maker or bowling
            organization. Names belong to their owners.
          </p>
        </div>
      </footer>
    </>
  );
}

export function renderSitePage(options: SitePageOptions): string {
  const url = absolute(options.path);
  const id = appStoreId(APP_STORE_URL);
  const shareTitle = options.shareTitle ?? options.title;
  const jsonLd = [ORGANIZATION, breadcrumbList(options.crumbs, options.path), ...(options.jsonLd ?? [])];
  const body = renderToStaticMarkup(<Shell options={options} />);

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="theme-color" content="#1b5148" />
    <link rel="icon" type="image/png" sizes="96x96" href="/icons/icon-96.png" />
    <link rel="icon" type="image/png" sizes="48x48" href="/icons/icon-48.png" />
    <link rel="icon" href="/favicon.ico" sizes="any" />
    <link rel="apple-touch-icon" sizes="180x180" href="/icons/apple-touch-icon.png" />

    <title>${escapeAttr(options.title)}</title>
    <meta name="description" content="${escapeAttr(options.description)}" />
    <link rel="canonical" href="${url}" />
${id ? `    <meta name="apple-itunes-app" content="app-id=${id}" />\n` : ""}
    <meta property="og:type" content="${options.ogType}" />
    <meta property="og:site_name" content="Headpin" />
    <meta property="og:url" content="${url}" />
    <meta property="og:title" content="${escapeAttr(shareTitle)}" />
    <meta property="og:description" content="${escapeAttr(options.description)}" />
    <meta property="og:image" content="${options.image}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${escapeAttr(options.imageAlt)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeAttr(shareTitle)}" />
    <meta name="twitter:description" content="${escapeAttr(options.description)}" />
    <meta name="twitter:image" content="${options.image}" />

${jsonLd.map((data) => `    <script type="application/ld+json">\n${scriptJson(data)}\n    </script>`).join("\n")}

    <link rel="stylesheet" href="/site.css" />
    <!-- Page counts, as on the landing page (ADR-121): cookieless, no identifier. -->
    <script defer src="/_vercel/insights/script.js"></script>
    <script defer src="https://cloud.umami.is/script.js" data-website-id="5beede37-b88c-4664-a67a-f6205b66b8b6" data-domains="headpin.app"></script>
  </head>
  <body>
${body}
  </body>
</html>
`;
}
