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
 * What it will not do:
 *  - Change an id. A row whose date moves keeps the year its id was made from.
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
import { mapCoverstock } from "../normalize.js";
import type { RawBall } from "../types.js";

export type BrandReading = Omit<RawBall, "coverstockRaw"> & { coverstockRaw: string | null };

export interface ApplyResult {
  row: RawBall;
  changes: string[];
  /** The numbers where the maker and the row disagreed. */
  corrected: string[];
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
  const backed = new Set<string>();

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
    const year = page.releaseDate.slice(0, 4);
    if (row.releaseDate?.slice(0, 4) === year) {
      backed.add("releaseDate");
      if (page.releaseDate.length >= row.releaseDate.length && page.releaseDate !== row.releaseDate) {
        out.releaseDate = page.releaseDate;
        changes.push(`releaseDate ${row.releaseDate} to ${page.releaseDate}`);
      }
    }
  }

  const rests = (["rg", "diff", "mbDiff", "weights", "coverstockRaw", "factoryFinish", "coreName", "releaseDate"] as const).some(
    (k) => out[k] != null && !backed.has(k),
  );
  out.sourceUrls = [...new Set([...page.sourceUrls, ...(rests ? row.sourceUrls : [])])];
  if (page.productUrl) out.productUrl = page.productUrl;
  return { row: out, changes, corrected };
}

function main(): void {
  const DATA = resolve(fileURLToPath(new URL(".", import.meta.url)), "../data");
  const readings: BrandReading[] = JSON.parse(readFileSync(resolve(DATA, "seed/brand-pages-seed.json"), "utf-8"));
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
