import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { version as pkgVersion } from "./package.json";
import react from "@vitejs/plugin-react";
import { lingui } from "@lingui/vite-plugin";
import { VitePWA, type ManifestOptions } from "vite-plugin-pwa";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";
import { BALL_IMAGE_CACHE, BALL_IMAGE_MAX_AGE_SECONDS } from "./src/lib/ballImageCacheConfig";
import { appStoreId, pointLandingAtStore } from "./src/lib/appStore";
import { appStoreCampaignUrl } from "./src/site/siteUrls";

/** Each clean URL that builds to a directory, and the page that answers it. */
const CLEAN_URLS: Record<string, string> = {
  "/app": "/app/index.html",
  "/legal": "/legal/index.html"
};

/** A page of the website, /guides, /patterns or one guide or pattern under
 *  them, each of which is a directory with its own index.html (ADR-286). */
const SITE_PAGE = /^\/(guides|patterns)(\/[^/?#]+)?$/;

/**
 * Serve /app and /legal in dev the way the host serves them in production.
 *
 * Vercel resolves /app to app/index.html, but Vite's dev server only
 * resolves the directory form, /app/. Without this the app's real URL 404s
 * locally, the e2e suite has to ask for a URL no user will ever type, and dev
 * and prod disagree about the one path the whole app hangs off.
 */
function serveCleanUrls(): Plugin {
  return {
    name: "clean-urls",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        const url = req.url;
        const bare = url?.split(/[?#]/)[0] ?? "";
        if (SITE_PAGE.test(bare)) req.url = `${bare}/index.html`;
        for (const [path, page] of Object.entries(CLEAN_URLS)) {
          if (url === path || url?.startsWith(`${path}#`) || url?.startsWith(`${path}?`)) {
            req.url = page + url.slice(path.length);
            break;
          }
        }
        next();
      });
    }
  };
}

/**
 * Safari's Smart App Banner, on every page the build writes, once the app has
 * an App Store page (ADR-159): a visitor with the app installed is offered to
 * open it, and one without it to get it. Nothing until then. The landing
 * page's buttons turn to the App Store at the same moment (`pointLandingAtStore`;
 * only the landing page carries its marks), tagged `web_home` so App Analytics
 * counts the landing page's downloads apart from the guides' and patterns'.
 */
function appStoreBanner(id: string | null = appStoreId()): Plugin {
  return {
    name: "headpin-app-store-banner",
    transformIndexHtml(html) {
      if (!id) return html;
      return pointLandingAtStore(html, appStoreCampaignUrl("web_home")).replace("</head>", `  <meta name="apple-itunes-app" content="app-id=${id}" />\n  </head>`);
    }
  };
}

/**
 * The install manifest. It opens the app at `path`, so a home screen app opens
 * the app rather than the landing page.
 */
function appManifest(path: string): Partial<ManifestOptions> {
  return {
    // `id` pins the app's identity independently of `start_url`. Without
    // it a browser derives identity from the start URL, so changing that
    // path later would register as a *different* app: a second icon, and a
    // second origin-scoped database the user cannot see their history in.
    // It cannot be retrofitted safely once anyone has installed.
    id: "/",
    lang: "en",
    name: "Headpin",
    short_name: "Headpin",
    description: "Offline bowling score keeper. Your scores stay on your phone.",
    theme_color: "#1b5148",
    background_color: "#fff8ed",
    display: "standalone",
    orientation: "portrait",
    // Points at the app, not at the landing page: this is what opens when
    // the home screen icon is tapped, and an installed user tapping their
    // own icon must never land on a pitch for the app they installed.
    start_url: path,
    // Scope stays the whole origin even though the app lives under /app.
    // A browser only offers to install from a page inside scope, and the
    // landing page is where a first visitor decides to install, so scoping
    // to /app would put the install prompt behind a click. The usual cost
    // of the wide scope, the landing page opening inside the app window, is
    // already handled: that page bounces a standalone launch to /app.
    scope: "/",
    categories: ["sports", "utilities"],
    icons: [
      // `purpose: "any"` is stated rather than left to the default, because
      // a manifest that names a maskable icon and no explicit "any" lets a
      // launcher use the maskable one everywhere, padding included.
      { src: "icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      {
        src: "icons/icon-512-maskable.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable"
      },
      // Android themed icons: recoloured to the wallpaper palette, so it
      // must be one colour on transparency.
      {
        src: "icons/icon-512-monochrome.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "monochrome"
      }
    ],
    // The richer install sheet on Android: without screenshots it shows a
    // single line of text, with them it shows the app.
    screenshots: [
      {
        src: "shots/scorer.webp",
        sizes: "880x1912",
        type: "image/webp",
        form_factor: "narrow",
        label: "Scoring a game frame by frame"
      },
      {
        src: "shots/line.webp",
        sizes: "880x1912",
        type: "image/webp",
        form_factor: "narrow",
        label: "The line you threw, drawn on the lane"
      },
      {
        src: "shots/stats.webp",
        sizes: "880x1912",
        type: "image/webp",
        form_factor: "narrow",
        label: "Averages, strike and spare rates over time"
      },
      {
        src: "shots/arsenal.webp",
        sizes: "880x1912",
        type: "image/webp",
        form_factor: "narrow",
        label: "Your arsenal, with the specs of every ball"
      }
    ],
    shortcuts: [
      { name: "Start session", url: `${path}#/home`, icons: [{ src: "icons/icon-192.png", sizes: "192x192" }] },
      { name: "Stats", url: `${path}#/stats`, icons: [{ src: "icons/icon-192.png", sizes: "192x192" }] }
    ]
  };
}

/**
 * Fingerprints the landing page's screenshots: `/shots/scorer.webp` becomes
 * `/shots/scorer.webp?v=<the file's hash>`. The service worker answers
 * `/shots/*.webp` stale-while-revalidate, so a visitor who has the app
 * installed was shown the last deploy's picture inside this deploy's page: a
 * retaken shot reached them a visit late, and once it was one taken before the
 * phone had a status bar, with the island over the app's header. A new picture
 * now has a new address, which no cache has seen.
 */
function fingerprintLandingShots(): Plugin {
  const hashes = new Map<string, string>();
  const hashOf = (file: string) => {
    let hash = hashes.get(file);
    if (!hash) {
      hash = createHash("sha256").update(readFileSync(`public/shots/${file}`)).digest("hex").slice(0, 10);
      hashes.set(file, hash);
    }
    return hash;
  };
  return {
    name: "fingerprint-landing-shots",
    transformIndexHtml: {
      order: "pre",
      handler(html, ctx) {
        // The landing page only: the app shell names no shots.
        if (!/(^|\/)index\.html$/.test(ctx.filename) || /(app|legal)\/index\.html$/.test(ctx.filename)) {
          return html;
        }
        return html.replace(/\/shots\/([\w-]+\.webp)(?!\?)/g, (_, file: string) => `/shots/${file}?v=${hashOf(file)}`);
      }
    }
  };
}

/**
 * Fails the build on a worker that was not built. Vite builds a worker only
 * from `new Worker(new URL("x.worker.ts", import.meta.url))` written in one
 * piece, or a `?worker` import. A `new URL` of a .ts file anywhere else is
 * taken for an asset and inlined as a `data:` URL of the TypeScript source,
 * which no browser runs: from 0.112.0 to 0.113.0 the shot search's worker
 * failed to load on every phone, with an error that says nothing, and every
 * video was "no shot found".
 */
function noInlinedSources(): Plugin {
  return {
    name: "headpin-no-inlined-sources",
    apply: "build",
    generateBundle(_options, bundle) {
      for (const file of Object.values(bundle)) {
        if (file.type !== "chunk") continue;
        const m = /new URL\(\s*["'`]data:(video\/mp2t|text\/x-typescript|application\/x-typescript)/.exec(file.code);
        if (m) this.error(`${file.fileName} inlines a source file as a data URL (${m[1]}): start a worker as new Worker(new URL(...), ...) in one piece, or import it with ?worker&url`);
      }
    }
  };
}

export default defineConfig({
  // Baked in so a pasted bug report says which build it came from. The app has
  // no backend to ask, and a screenshot never carries it.
  define: {
    __APP_VERSION__: JSON.stringify(pkgVersion),
    __BUILD_TIME__: JSON.stringify(new Date().toISOString().slice(0, 16) + "Z")
  },
  // MPA, not SPA: the default SPA fallback answers *every* HTML request with
  // the root index.html, which would serve the landing page at /app and hide
  // the app entirely. There are two real HTML entries and no server routing to
  // fake, so the fallback is not wanted.
  appType: "mpa",
  // Where a compiled `<Trans>` macro gets its component (`runtimeConfigModule`
  // in lingui.config.ts): one that reads the global `i18n`, so a sentence with
  // bold or an icon in it needs no provider (ADR-223).
  resolve: {
    alias: {
      "@headpin/trans": fileURLToPath(new URL("./src/lib/i18nTrans.tsx", import.meta.url))
    }
  },
  // Pre-bundled at dev-server start, not found on first load. The only import
  // of it is the one the `<Trans>` macro writes at transform time, through the
  // alias above, so Vite's dependency scan never sees it. Found late, it made
  // Vite re-optimize and force a full reload of the first page a cold server
  // served, which killed the first e2e test's `page.evaluate` mid-flight.
  optimizeDeps: {
    include: ["@lingui/react/server"]
  },
  build: {
    rollupOptions: {
      input: {
        // The landing page a search engine and a link scraper read.
        landing: "index.html",
        // The app shell. Routing inside it is hash-based (see appRoute.ts), so
        // every screen is /app#/..., and this is the only app URL a server
        // ever sees.
        //
        // It builds to app/index.html but is linked, shared and installed as
        // /app. Hosts disagree about whether they resolve that themselves
        // (`vite preview` does not), so neither end is left to chance: the dev
        // server gets the middleware above, and production gets an explicit
        // rewrite in vercel.json. Both are inert where the host is already
        // right, and this is the one URL the whole app hangs off.
        app: "app/index.html",
        // Privacy, terms and trademark notices. Static like the landing page,
        // and deliberately not part of the app bundle: it is a page a store
        // reviewer, a crawler and a manufacturer's lawyer must be able to read
        // without running any JavaScript.
        legal: "legal/index.html"
      },
      output: {
        /**
         * Explicit lists, never a function over `id.includes("node_modules")`.
         * A catch-all vendor rule would pull `@dnd-kit` out of the Arsenal's
         * lazy chunk and into a bundle every visitor downloads, which is the
         * opposite of what this is for.
         *
         * React and Dexie are split out because they change only when they are
         * upgraded. An app-only deploy then re-downloads the app chunk and
         * leaves both of these in the service worker's precache, so an
         * installed user pays roughly 75KB gzip less per deploy.
         */
        manualChunks: {
          react: ["react", "react-dom", "react-dom/client", "scheduler"],
          dexie: ["dexie", "dexie-react-hooks"]
        }
      }
    }
  },
  plugins: [
    noInlinedSources(),
    serveCleanUrls(),
    fingerprintLandingShots(),
    appStoreBanner(),
    // The Lingui macros (`t`, `plural`, `<Trans>`) are rewritten by Babel at
    // build time, and a `.po` catalog is compiled when it is imported (ADR-220).
    react({ babel: { plugins: ["@lingui/babel-plugin-lingui-macro"] } }),
    lingui(),
    VitePWA({
      registerType: "prompt",
      includeAssets: ["icons/*.png"],
      manifest: appManifest("/app"),
      workbox: {
        // Offline navigations to /app (no trailing slash) are not a precache
        // URL, so without this they would fall through to the root index.html
        // and the app would look like it had been replaced by its own advert.
        // "/" is denied because it *is* precached, via workbox's directoryIndex.
        //
        // /legal is denied for the opposite reason: it is a real page and not
        // the app, but as a clean URL it is not a precache entry either, so the
        // fallback answered it with the app shell. Anyone tapping "Privacy and
        // terms" landed on the dashboard with /legal still in the address bar.
        navigateFallback: "/app/index.html",
        //
        // /guides and /patterns are denied for the same reason as /legal: they
        // are the website's own pages (ADR-286), and the fallback would answer
        // them with the app shell.
        //
        // /catalog is denied because a pattern sheet PDF is opened as a page of
        // its own, so it arrives as a navigation, and the fallback would answer
        // it with the app shell instead of the PDF (ADR-136).
        navigateFallbackDenylist: [/^\/$/, /^\/legal(\/|$)/, /^\/guides(\/|$)/, /^\/patterns(\/|$)/, /^\/catalog\//],
        // NOTE: webp and catalog JSON are intentionally excluded from precache
        // to keep boot light. They are runtime-cached on first use instead.
        globPatterns: ["**/*.{js,css,html,svg,png,ico,webmanifest}"],
        // The website's pages, their preview cards and their stylesheet are for
        // a reader on the web, not for the app, so they are not worth a
        // download here (ADR-286).
        globIgnores: ["guides/**", "patterns/**", "site.css"],
        runtimeCaching: [
          {
            // NetworkFirst (not SWR): online clients must read the *current*
            // manifest/catalog so a freshly deployed catalog syncs on the first
            // refresh instead of lagging a version behind. Cache is the offline
            // fallback.
            urlPattern: /\/catalog\/catalog-manifest\.json$/,
            handler: "NetworkFirst",
            options: { cacheName: "catalog-manifest", networkTimeoutSeconds: 5 }
          },
          {
            // The pattern catalog, same bargain as the ball one: fetched rather
            // than precached, so boot stays light as it grows (ADR-104).
            urlPattern: /\/catalog\/patterns\.json$/,
            handler: "NetworkFirst",
            options: { cacheName: "pattern-catalog", networkTimeoutSeconds: 5 }
          },
          {
            urlPattern: /\/catalog\/catalog\.json$/,
            handler: "NetworkFirst",
            options: { cacheName: "catalog-data", networkTimeoutSeconds: 5 }
          },
          {
            // CacheFirst, not SWR: a ball's photo hardly ever changes, and SWR
            // went back to the network for every photo on every screen it was
            // shown on. Expiry is what lets a replaced photo through, since
            // the files are named after the ball rather than their content.
            // The arsenal's photos are warmed into this cache at boot
            // (warmArsenalImages), so they are here before a screen asks.
            urlPattern: /\/catalog\/img\/.*\.webp$/,
            handler: "CacheFirst",
            options: {
              cacheName: BALL_IMAGE_CACHE,
              cacheableResponse: { statuses: [200] },
              expiration: { maxEntries: 600, maxAgeSeconds: BALL_IMAGE_MAX_AGE_SECONDS }
            }
          },
          {
            // The pattern sheets (ADR-136): each PDF and the page images drawn
            // from it. Never precached and never fetched ahead: a sheet is
            // downloaded the first time a bowler opens it, and kept from then on
            // so it opens offline. CacheFirst with no revalidation is safe
            // because each file is named for its hash, so a changed sheet is a
            // new URL and an old one never changes.
            urlPattern: /\/catalog\/sheets\/[^/]+\.(pdf|webp)$/,
            handler: "CacheFirst",
            options: {
              cacheName: "pattern-sheets",
              cacheableResponse: { statuses: [200] },
              expiration: { maxEntries: 60, purgeOnQuotaError: true }
            }
          },
          {
            // The legal page, which the fallback denylist above hands to the
            // network. NetworkFirst so it is still readable offline once seen,
            // rather than being the one page in an offline-first app that needs
            // a connection.
            urlPattern: /\/legal(\/|$)/,
            handler: "NetworkFirst",
            options: { cacheName: "legal-page", networkTimeoutSeconds: 5 }
          },
          {
            // The landing page's screenshots. They follow the same rule as the
            // catalog images (webp stays out of precache to keep boot light),
            // but the landing page is served from the cache, so without this it
            // would come back offline with two holes where the app used to be.
            //
            // CacheFirst, because the page fingerprints each one
            // (fingerprintLandingShots): a URL names one version of a picture,
            // so the cached copy is never stale, and a retaken shot arrives as
            // a new URL. Stale-while-revalidate showed the last deploy's
            // picture for a visit. The cap clears the versions left behind.
            urlPattern: /\/shots\/[\w-]+\.webp(\?v=\w+)?$/,
            handler: "CacheFirst",
            options: {
              cacheName: "landing-shots",
              cacheableResponse: { statuses: [200] },
              expiration: { maxEntries: 40 }
            }
          }
        ]
      }
    })
  ],
  test: {
    setupFiles: ["./src/test/setup.ts"],
    globals: true,
    exclude: ["**/node_modules/**", "**/dist/**", "**/e2e/**"],
    // Two environments, by file type. A component test (.tsx) renders, so it
    // gets jsdom. A logic test (.ts) runs on plain Node: building a jsdom per
    // file was most of the suite's time (117s of "environment" across 186
    // files), and scoring, geometry and stats never touch a document. A .ts
    // test that does reach for `window` or `document` says so in its first
    // line, `// @vitest-environment jsdom`, and one that forgets fails at once
    // with "window is not defined".
    projects: [
      { extends: true, test: { name: "dom", environment: "jsdom", include: ["**/*.test.tsx"] } },
      { extends: true, test: { name: "logic", environment: "node", include: ["**/*.test.ts"] } }
    ],
    coverage: {
      provider: "v8",
      reporter: ["text-summary", "html", "json-summary"],
      // Only the app ships. `scripts/` is offline catalog tooling run by hand,
      // and screens are covered by Playwright rather than jsdom.
      include: ["src/**/*.{ts,tsx}"],
      exclude: ["src/main.tsx", "src/test/**", "src/**/*.test.{ts,tsx}"],
      // Floors, not targets: the scoring engine, the geometry and the
      // repositories are where a regression corrupts a user's data, and there
      // is no backend to restore it from. They stay covered.
      //
      // Set a few points under what the suite measures today (lib 93/94/85,
      // services 87/83/71). Vitest 4 counts branches differently to Vitest 2,
      // so these numbers are not comparable to the ones set before that
      // upgrade: the tests did not change, the accounting did.
      thresholds: {
        "src/lib/**": { lines: 90, functions: 90, branches: 82 },
        "src/services/**": { lines: 83, functions: 80, branches: 68 },
        // Views and components have floors now, which they did not before, and
        // the point is that a floor exists rather than that it is high: it
        // stops the five screens that carry the data-loss risks from quietly
        // going back to zero. Measured at views 34/21/24 and components
        // 62/52/59; set a few points under each so a refactor that moves a
        // branch around does not fail the build.
        "src/views/**": { lines: 30, functions: 18, branches: 21 },
        "src/components/**": { lines: 58, functions: 48, branches: 55 }
      }
    }
  }
});
