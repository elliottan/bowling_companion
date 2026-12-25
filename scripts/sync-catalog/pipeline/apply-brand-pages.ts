/**
 * Put a maker's own numbers on rows already in balls.json (ADR-288).
 *
 * Usage:
 *   npm run apply-brand-pages            # report only
 *   npm run apply-brand-pages -- --write # apply
 *
 * Reads data/seed/brand-pages-seed.json: one entry per ball, under the name the
 * catalog gives it, holding what the maker's page, spec PDF or printed catalog
 * says. `fill-from-seed` only fills gaps. This one replaces, because the maker's
 * word outranks the database a row was first read from (ADR-043).
 *
 * data/seed/brand-archive-seed.json is the same thing for makers' pages read by
 * another agent, most of them old captures at web.archive.org (ADR-290).
 *
 * What it will not do:
 *  - Change an id. A row whose year moves has its id written down first (ADR-137).
 *  - Swap a value for a vaguer form of itself. A page that prints "2.55" agrees
 *    with a row holding 2.557, and "Reflex Solid" says less than "Reflex Solid
 *    Reactive", so both rows keep what they have.
 *  - Take a page's silence as a value. A field the page leaves out stays, and so
 *    does the citation it came from.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import type { WeightSpec } from "../../../src/types/catalog.js";
import { ballId, mapCoverstock } from "../normalize.js";
import type { RawBall } from "../types.js";

/** The parts of a row a source can back, as `field-sources.json` names them. */
export const SPEC_FIELDS = [
  "releaseDate",
  "coverstockRaw",
  "factoryFinish",
  "coreName",
  "rg",
  "diff",
  "mbDiff",
  "weights",
] as const;
export type SpecField = (typeof SPEC_FIELDS)[number];

export type BrandReading = Omit<RawBall, "coverstockRaw"> & {
  coverstockRaw: string | null;
  /** Where a field was read, when that is not `sourceUrls[0]`: a spec sheet the page links, say. */
  readAt?: Partial<Record<SpecField, string>>;
};

export interface ApplyResult {
  row: RawBall;
  changes: string[];
  /** The numbers where the maker and the row disagreed. */
  corrected: string[];
  /** The fields the page states and the row now agrees with. */
  backed: Set<SpecField>;
}

const words = (s: string) => s.toLowerCase().split(/[^a-z0-9.]+/).filter(Boolean);
const flat = (s: string) => words(s).join("").replace(/\./g, "");

/** Does `have` already say everything `seen` says? */
export function saysAsMuch(have: string, seen: string): boolean {
  if (flat(have) === flat(seen)) return true;
  const mine = new Set(words(have));
  return words(seen).every((w) => mine.has(w));
}

const TYPE_WORDS = new Set(["solid", "pearl", "hybrid", "reactive", "resin", "polyester", "urethane", "plastic"]);
const named = (s: string) => words(s).filter((w) => !TYPE_WORDS.has(w));

/**
 * Should the page's coverstock replace the row's? Makers and databases space
 * and abbreviate one cover differently ("AR 300 Solid Reactive", "AR300
 * Solid"), and that is no news. A different type, a different name, a different
 * additive or a fuller form is.
 */
export function coverDiffers(have: string, seen: string): boolean {
  if (saysAsMuch(have, seen)) return false;
  // "Solid Reactive Pearl" names two types, so it settles nothing.
  const types = ["solid", "pearl", "hybrid"].filter((t) => words(seen).includes(t));
  if (types.length > 1) return false;
  if (mapCoverstock(have) !== mapCoverstock(seen)) return true;
  const additive = (s: string) => s.match(/^HK22C?/i)?.[0].toUpperCase() ?? "";
  if (additive(have) !== additive(seen)) return true;
  if (saysAsMuch(seen, have)) return true;
  const mine = named(have);
  return flat(mine.join(" ")) !== flat(named(seen).join(" ")) && !named(seen).some((w) => mine.includes(w));
}

/** Is `seen` just `have` rounded or cut to two places? */
export function isRounding(have: number, seen: number): boolean {
  if (have === seen) return true;
  const places = String(seen).split(".")[1]?.length ?? 0;
  if (places > 2) return false;
  return have.toFixed(2) === seen.toFixed(2) || (Math.floor(have * 100 + 1e-6) / 100).toFixed(2) === seen.toFixed(2);
}

/**
 * A core name without its maker, the word "Core", or the description some
 * makers print in its place ("Symmetric with Scoop Technology", "Pitbull Low RG
 * Asymmetric"). Null when no name is left.
 */
export function cleanCore(brand: string, raw: string | null): string | null {
  if (!raw || raw.length > 90 || /\b(grit|reactive)\b/i.test(raw)) return null;
  const name = raw
    .replace(new RegExp(`^${brand}\\s+`, "i"), "")
    .replace(/\s*\([^)]*\)/g, "")
    .replace(/\s+(with|w\/|featuring)\s.*$/i, "")
    .replace(/\b(ultra |super )?(low|medium|high|mid)[ -]rg\b/gi, "")
    .replace(/\b(low|medium|high) (mass[ -]bias|differential)\b/gi, "")
    .replace(/\b(non-)?(as|s)ymmetric(al)?\b/gi, "")
    .replace(/(?<!-)\bcore\b(?!\s*\d)|\b(technology|design|shape)\b/gi, "")
    .replace(/\s*[;/,].*$/, "")
    .replace(/\s+/g, " ")
    .trim();
  return /^(light ?weight|no|a\.?i\.?|n\/?a|mass bias|)$/i.test(name) ? null : name;
}

/**
 * The core name the row should carry. One core goes by several spellings, so a
 * page that shares a word with the row's name is naming the same core, and the
 * row keeps its own, less the years a database adds to tell two cores apart
 * ("Resurgence (2007 - 2019)").
 */
export function coreFor(have: string | null, seen: string | null): string | null {
  const plain = have?.replace(/\s*\((modified|\d{4})[^)]*\)/i, "") ?? null;
  if (!seen || !plain) return plain ?? seen;
  const mine = new Set(words(plain));
  return words(seen).some((w) => mine.has(w)) || flat(plain) === flat(seen) ? plain : seen;
}

/**
 * Does the page state a different finish? The steps are what is compared: the
 * same grits in the same order are the same finish however they are written.
 */
export function finishDiffers(have: string | null, seen: string): boolean {
  if (!/\d|polish|gloss|sand/i.test(seen)) return false;
  if (!have) return true;
  const steps = (s: string) => (s.replace(/(\d),(\d{3})/g, "$1$2").match(/\d{3,}/g) ?? []).join("/");
  if (steps(have) !== steps(seen)) return steps(seen) !== "" && !steps(have).endsWith(`/${steps(seen)}`);
  const shiny = (s: string) => /polish|gloss|compound|lsp|shine|sheen|factory finish/i.test(s);
  return shiny(have) !== shiny(seen) && shiny(seen);
}

export function applyReading(row: RawBall, page: BrandReading): ApplyResult {
  const out: RawBall = { ...row };
  const changes: string[] = [];
  const corrected: string[] = [];
  /** Fields the page backs. What is left still rests on the row's old source. */
  const backed = new Set<SpecField>();

  for (const k of ["rg", "diff", "mbDiff"] as const) {
    const seen = page[k];
    // A mass bias of .001 is the slop in a symmetric core, not a mass bias.
    if (seen == null || (k === "mbDiff" && seen < 0.002)) continue;
    backed.add(k);
    const have = row[k];
    if (have === seen || (have != null && isRounding(have, seen))) continue;
    out[k] = seen;
    (have == null ? changes : corrected).push(`${k} ${have} to ${seen}`);
  }

  // A maker's table with no mass bias column is a symmetric ball. That is news
  // only when the row held another ball's numbers; otherwise it is silence.
  const at15 = page.weights?.find((w) => w.weight === 15);
  if (corrected.length > 0 && row.mbDiff != null && page.mbDiff == null && at15 && at15.mbDiff == null) {
    out.mbDiff = null;
    corrected.push(`mbDiff ${row.mbDiff} to null`);
  }

  if (page.weights?.length) {
    // The page's table wins line by line. A weight it leaves out is kept only
    // while the two agree at 15 lb, since otherwise it belongs to other numbers.
    const agree = corrected.length === 0;
    const seen = new Map(page.weights.map((w) => [w.weight, w]));
    const kept = agree ? (row.weights ?? []).filter((w) => !seen.has(w.weight)) : [];
    out.weights = [...page.weights, ...kept].sort((a, b) => b.weight - a.weight);
    if (kept.length === 0) backed.add("weights");
  } else if (corrected.length > 0) {
    delete out.weights;
    backed.add("weights");
  }
  const headline: WeightSpec | undefined = out.weights?.find((w) => w.weight === 15);
  if (headline) {
    out.weights = out.weights!.map((w) => (w.weight === 15 ? { weight: 15, rg: out.rg, diff: out.diff, mbDiff: out.mbDiff } : w));
  }
  out.weights = out.weights?.map((w) => (w.mbDiff != null && w.mbDiff < 0.002 ? { ...w, mbDiff: null } : w));
  if (!out.weights) delete out.weights;
  if (JSON.stringify(out.weights) !== JSON.stringify(row.weights)) changes.push("weights");

  const cover = page.coverstockRaw?.trim();
  if (cover && cover.length <= 70 && mapCoverstock(cover)) {
    backed.add("coverstockRaw");
    if (coverDiffers(row.coverstockRaw, cover)) {
      out.coverstockRaw = cover;
      changes.push(`coverstockRaw "${row.coverstockRaw}" to "${cover}"`);
    }
  }

  const finish = page.factoryFinish?.replace(/\ufffd/g, "").replace(/[,\s]+$/, "");
  if (finish && finish.length <= 110) {
    if (/\d|polish|gloss|sand/i.test(finish)) backed.add("factoryFinish");
    if (finishDiffers(row.factoryFinish, finish)) {
      out.factoryFinish = finish;
      changes.push(`factoryFinish "${row.factoryFinish}" to "${finish}"`);
    }
  }

  const seenCore = cleanCore(row.brand, page.coreName);
  if (seenCore) backed.add("coreName");
  const core = coreFor(row.coreName, seenCore);
  if (core !== row.coreName) {
    out.coreName = core;
    changes.push(`coreName "${row.coreName}" to "${core}"`);
  }

  if (page.releaseDate) {
    // Most dates come from when a shop page went up, which for an old ball can be
    // years late, so they count only inside the year the row already has. A date
    // with its own `readAt` is one the maker prints as the release date.
    const printed = page.readAt?.releaseDate != null;
    const sameYear = row.releaseDate?.slice(0, 4) === page.releaseDate.slice(0, 4);
    if (printed || sameYear) {
      backed.add("releaseDate");
      // "2006-07" says less than "2006-07-05" but contradicts "2006-05-20", and
      // a month the maker prints outranks a day it does not.
      const vaguer = row.releaseDate?.startsWith(page.releaseDate) ?? false;
      const longer = page.releaseDate.length >= (row.releaseDate?.length ?? 0);
      if (!vaguer && (printed || longer)) {
        out.releaseDate = page.releaseDate;
        if (!sameYear) out.id = row.id ?? ballId(row);
        changes.push(`releaseDate ${row.releaseDate} to ${page.releaseDate}`);
      }
    }
  }

  const rests = SPEC_FIELDS.some((k) => out[k] != null && !backed.has(k));
  out.sourceUrls = [...new Set([...page.sourceUrls, ...(rests ? row.sourceUrls : [])])];
  if (page.productUrl) out.productUrl = page.productUrl;
  return { row: out, changes, corrected, backed };
}

/** `first`, with the facts only `second` states, each noting where it was read. */
export function mergeReadings(first: BrandReading, second: BrandReading): BrandReading {
  const out: BrandReading = { ...first, readAt: { ...first.readAt } };
  const take = (k: SpecField) => {
    if (out[k] != null || second[k] == null) return;
    Object.assign(out, { [k]: second[k] });
    out.readAt![k] = second.readAt?.[k] ?? second.sourceUrls[0];
  };
  // One ball's numbers come from one place, never half from each.
  if (first.rg == null && first.diff == null) (["rg", "diff", "mbDiff", "weights"] as const).forEach(take);
  (["coverstockRaw", "factoryFinish", "coreName"] as const).forEach(take);
  if (second.readAt?.releaseDate && !first.readAt?.releaseDate) {
    out.releaseDate = second.releaseDate;
    out.readAt!.releaseDate = second.readAt.releaseDate;
  }
  const added = Object.values(out.readAt!).filter((u) => second.sourceUrls.includes(u));
  out.sourceUrls = [...new Set([...first.sourceUrls, ...added])];
  return out;
}

const readSeeds = (dataDir: string, seeds: string[]): Map<string, BrandReading> => {
  const out = new Map<string, BrandReading>();
  for (const f of seeds) {
    for (const r of JSON.parse(readFileSync(resolve(dataDir, `seed/${f}-seed.json`), "utf-8")) as BrandReading[]) {
      const key = `${r.brand}|${r.name}`;
      const have = out.get(key);
      out.set(key, have ? mergeReadings(have, r) : r);
    }
  }
  return out;
};

/** The seeds that hold a maker's word on rows already in the catalog. */
const APPLIED = ["brand-pages", "brand-archive"];

/**
 * What each ball's maker says, keyed `brand|name`. The seeds read for rows
 * already in come first; the others are the pages a maker's balls were added from.
 */
export function makerReadings(dataDir: string): Map<string, BrandReading> {
  return readSeeds(dataDir, [...APPLIED, "brand-new", "motiv", "pyramid"]);
}

function main(): void {
  const DATA = resolve(fileURLToPath(new URL(".", import.meta.url)), "../data");
  const readings = readSeeds(DATA, APPLIED).values();
  const balls: RawBall[] = JSON.parse(readFileSync(resolve(DATA, "balls.json"), "utf-8"));
  let applied = 0;
  let corrected = 0;
  for (const page of readings) {
    const at = balls.findIndex((b) => b.brand === page.brand && b.name === page.name);
    if (at === -1) {
      console.log(`? ${page.brand} ${page.name} is not in the catalog`);
      continue;
    }
    const result = applyReading(balls[at], page);
    balls[at] = result.row;
    applied++;
    if (result.corrected.length > 0) corrected++;
    const lines = [...result.corrected.map((c) => `! ${c}`), ...result.changes];
    if (lines.length > 0) console.log(`${page.brand} ${page.name}\n    ${lines.join("\n    ")}`);
  }
  console.log(`\n${applied} rows read from their maker, ${corrected} with a number the maker states differently.`);
  if (process.argv.includes("--write")) {
    writeFileSync(resolve(DATA, "balls.json"), `${JSON.stringify(balls, null, 2)}\n`);
    console.log("Wrote balls.json. Run npm run sync-catalog next.");
  }
}

if (process.argv[1]?.endsWith("apply-brand-pages.ts")) main();
