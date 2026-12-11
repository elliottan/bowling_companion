import type { OilPass } from "../types/bowling";
import type { PatternClass } from "../lib/oilPattern";
import { catalogOrigins, siteUrl } from "../lib/platform";

/**
 * The shipped oil pattern catalog (ADR-104).
 *
 * Built by `scripts/sync-patterns`, where every pattern was checked against the
 * totals its own sheet prints before it was allowed in. Nothing here re-reads a
 * sheet: by the time a pattern is in this file it has been verified once, by a
 * pipeline, rather than on every bowler's phone.
 *
 * Fetched rather than bundled, and cached at runtime like the ball catalog, so
 * the patterns can grow without every app boot paying for them.
 */

export interface CatalogPattern {
  id: string;
  name: string;
  vendor: string;
  /** Where the sheet was published. Provenance for the pipeline: the app shows
   *  its own copy, `sheet`, and never links out to this (ADR-136). */
  sourceUrl?: string;
  /** Our copy of the original sheet, relative to `catalog/` (ADR-136). */
  sheet?: string;
  /** That sheet's pages drawn as images, relative to `catalog/`, in order. */
  sheetPages?: string[];
  distance: number;
  volumeMl: number;
  ratio: number | null;
  /** Sport, challenge or recreation. Derived at ingest, shipped so a long list
   *  does not recompute it on every keystroke of a search. */
  shape: PatternClass | null;
  passes: OilPass[];
}

interface PatternCatalogFile {
  version: 1;
  generated_at: string;
  patterns: CatalogPattern[];
}

interface LoadedCatalog {
  /** When the pipeline wrote the file; empty when no catalog could be read. */
  generatedAt: string;
  patterns: CatalogPattern[];
}

let cache: Promise<LoadedCatalog> | null = null;

/**
 * The catalog file, read once per session from the first place that answers
 * (`catalogOrigins`): the site on the web, and in the store app headpin.app
 * before the snapshot built into the app (ADR-155).
 */
function loadCatalog(): Promise<LoadedCatalog> {
  cache ??= (async () => {
    for (const origin of catalogOrigins()) {
      const file = await fetch(`${origin}${import.meta.env.BASE_URL}catalog/patterns.json`)
        .then((r) => (r.ok ? (r.json() as Promise<PatternCatalogFile>) : null))
        .catch(() => null);
      if (file?.patterns) return { generatedAt: file.generated_at ?? "", patterns: file.patterns };
    }
    return { generatedAt: "", patterns: [] };
  })();
  return cache;
}

/** The catalog, read once per session. An unreachable catalog is an empty one:
 *  the pattern list still works, it just offers nothing to start from. */
export async function getCatalogPatterns(): Promise<CatalogPattern[]> {
  return (await loadCatalog()).patterns;
}

/** A catalog pattern's original sheet, as the app serves it (ADR-136). */
export interface KeptSheet {
  /** The PDF itself. */
  pdf: string;
  /** Its pages as images, for showing it in-app. */
  pages: string[];
}

/**
 * Our copy of a catalog pattern's sheet, or undefined when it has none. Opened
 * on demand, never fetched ahead: the service worker keeps what has been
 * opened, so a sheet seen once is there offline after that.
 */
export async function catalogSheet(catalogId: string): Promise<KeptSheet | undefined> {
  const pattern = (await getCatalogPatterns()).find((p) => p.id === catalogId);
  if (!pattern?.sheet) return undefined;
  // From headpin.app in the store app, which keeps no sheets of its own.
  const at = (path: string) => siteUrl(`${import.meta.env.BASE_URL}catalog/${path}`);
  return { pdf: at(pattern.sheet), pages: (pattern.sheetPages ?? []).map(at) };
}

/** Test seam. */
export function resetPatternCatalogCache(): void {
  cache = null;
}

/**
 * Seed the catalog into the bowler's own pattern list (ADR-105).
 *
 * The catalog and the patterns you can pick for a session used to be two
 * lists, which meant a pattern had to be "added" before it could be used, and
 * a bowler had to know the difference. There is no difference worth knowing.
 * So every catalog pattern becomes a row like any other, and nothing
 * downstream, the session form, the visualizer, the settings list, has to care
 * where a pattern came from.
 *
 * Rows are matched by `catalog_id`, never by name, so a bowler who renamed one
 * keeps their name and still gets the load table updated when the catalog
 * improves. A name they already used for a pattern of their own is left alone:
 * theirs is theirs, and the link is offered in the editor instead.
 */
/**
 * A one-time reset of every catalog link (ADR-106).
 *
 * Linking was one way by design, which is right for a link made deliberately
 * and wrong for the first one made by mistake. Rather than add an unlink
 * button, which would undo the property the model rests on, every link is
 * cleared once so the bowler can make them again. The load tables are left
 * alone: a row keeps what it had, and adoption below re-links whatever is
 * unambiguous, so in practice only the mistake needs redoing.
 */
const RESET_KEY = "oil_pattern_links_reset";

async function resetLinksOnce(): Promise<void> {
  const { getSetting, setSetting } = await import("./bowlingRepository");
  if (await getSetting(RESET_KEY)) return;

  const { db } = await import("../db/bowlingDb");
  const linked = (await db.oil_patterns.toArray()).filter((p) => p.catalog_id != null);
  for (const pattern of linked) {
    if (pattern.id != null) await db.oil_patterns.update(pattern.id, { catalog_id: undefined });
  }
  await setSetting(RESET_KEY, new Date().toISOString());
}

/** Two rows are the same pattern when their load tables are, whatever they are
 *  called. This is what lets a renamed row be re-adopted rather than duplicated. */
function sameTable(a: OilPass[] | undefined, b: OilPass[]): boolean {
  if (!a || a.length !== b.length) return false;
  return a.every((pass, i) => JSON.stringify(pass) === JSON.stringify(b[i]));
}

/**
 * Collapse rows that are already the same catalog pattern twice (ADR-107).
 *
 * A link made before this shipped left a pair: the bowler's own row, now
 * carrying the catalog id, and the row the catalog had seeded beside it. The
 * survivor is the older of the two, which is the one their sessions were
 * written against, and the younger one's sessions are repointed at it anyway
 * before it goes. Linking collapses its own duplicates now, so this only ever
 * has work to do once per pair.
 */
async function healDuplicateLinks(): Promise<void> {
  const { db } = await import("../db/bowlingDb");
  const { collapseCatalogDuplicates } = await import("./ballRepository");

  const linked = (await db.oil_patterns.toArray()).filter((p) => p.catalog_id != null && p.id != null);
  const oldestByCatalogId = new Map<string, number>();
  for (const row of linked) {
    const seen = oldestByCatalogId.get(row.catalog_id!);
    if (seen == null || row.id! < seen) oldestByCatalogId.set(row.catalog_id!, row.id!);
  }
  for (const [catalogId, keepId] of oldestByCatalogId) {
    await db.transaction("rw", db.oil_patterns, db.sessions, db.games, () =>
      collapseCatalogDuplicates(keepId, catalogId)
    );
  }
}

/**
 * The link a catalog row keeps: one the bowler typed, never the publisher's
 * (ADR-136). Seeding used to copy `sourceUrl` onto every row, so a row still
 * carrying exactly that link has it taken off, and the sheet the app keeps is
 * what the pattern screen opens instead.
 */
function ownLink(url: string | undefined, pattern: CatalogPattern): string | undefined {
  return url != null && url === pattern.sourceUrl ? undefined : url;
}

// The run in flight, shared by any call that arrives while it is going. Two
// runs at once each read the table before the other wrote to it, and each
// added every pattern: boot runs twice under StrictMode, and the duplicates
// waited a launch for healDuplicateLinks.
let syncing: Promise<void> | null = null;

export function syncPatternCatalog(): Promise<void> {
  syncing ??= runPatternSync().finally(() => {
    syncing = null;
  });
  return syncing;
}

/**
 * The catalog file the bowler's rows were last brought up to. The store app
 * falls back to the snapshot it was built with when it is offline, and that
 * snapshot can be older than the file it read online last week, so an older
 * file is never applied over a newer one: it would put back a load table the
 * catalog has since corrected (ADR-155).
 */
const APPLIED_KEY = "pattern_catalog_generated_at";

async function runPatternSync(): Promise<void> {
  await resetLinksOnce();

  const [{ generatedAt, patterns: catalog }, { db }, { getSetting, setSetting }] = await Promise.all([
    loadCatalog(),
    import("../db/bowlingDb"),
    import("./bowlingRepository"),
  ]);
  if (catalog.length === 0) return;
  const applied = await getSetting(APPLIED_KEY);
  if (applied && generatedAt && generatedAt < applied) return;

  await healDuplicateLinks();

  const mine = await db.oil_patterns.toArray();
  const byCatalogId = new Map(mine.filter((p) => p.catalog_id).map((p) => [p.catalog_id!, p]));
  const usedNames = new Set(mine.map((p) => p.name.trim().toLowerCase()));

  for (const pattern of catalog) {
    const existing = byCatalogId.get(pattern.id);
    if (existing?.id != null) {
      // The catalog is the source of truth for everything except the name.
      await db.oil_patterns.update(existing.id, {
        passes: pattern.passes,
        url: ownLink(existing.url, pattern),
      });
      continue;
    }
    // Adopt a row that is plainly this pattern already: one carrying exactly
    // its load table, whatever it has been renamed to, or one that still has
    // its name. Both are unambiguous, and adopting beats inserting a duplicate
    // beside a pattern the bowler is already using.
    const adoptable = mine.find(
      (row) =>
        row.catalog_id == null &&
        (sameTable(row.passes, pattern.passes) ||
          row.name.trim().toLowerCase() === pattern.name.trim().toLowerCase())
    );
    if (adoptable?.id != null) {
      await db.oil_patterns.update(adoptable.id, {
        catalog_id: pattern.id,
        passes: pattern.passes,
        url: ownLink(adoptable.url, pattern),
      });
      adoptable.catalog_id = pattern.id;
      continue;
    }
    if (usedNames.has(pattern.name.trim().toLowerCase())) continue;
    await db.oil_patterns.add({
      name: pattern.name,
      passes: pattern.passes,
      catalog_id: pattern.id,
    });
    usedNames.add(pattern.name.trim().toLowerCase());
  }
  if (generatedAt) await setSetting(APPLIED_KEY, generatedAt);
}
