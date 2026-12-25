/**
 * Check rows against the brands' official distributors in Japan (ADR-289).
 *
 * Usage:
 *   npm run apply-distributors            # report only
 *   npm run apply-distributors -- --write # apply
 *
 * Makers take a retired ball's page down, but the company that sold it in Japan
 * often keeps one, with the numbers the maker gave it. data/seed/
 * distributor-seed.json holds those readings: numbers only, since the wording
 * and photos on those pages are the distributor's own.
 *
 * A distributor's page is weaker than the maker's and stronger than a database,
 * so it only does two things, and only to a number no maker's page backs:
 *  - agree, which moves the citation from the database to the distributor;
 *  - fill a number the row does not have.
 * Where the two disagree the row stays as it is and the ball is printed, for the
 * maker to settle.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import type { WeightSpec } from "../../../src/types/catalog.js";
import type { RawBall } from "../types.js";
import { applyReading, isRounding, makerReadings, SPEC_FIELDS, type SpecField } from "./apply-brand-pages.js";

export interface DistributorReading {
  brand: string;
  name: string;
  rg: number;
  diff: number | null;
  mbDiff: number | null;
  weights?: WeightSpec[];
  sourceUrl: string;
}

export interface DistributorResult {
  row: RawBall;
  backed: Set<SpecField>;
  filled: string[];
  /** Set when a number disagrees. The row is then unchanged. */
  conflict: string | null;
}

const same = (a: number | null, b: number | null) =>
  (a ?? 0) === (b ?? 0) || (a != null && b != null && (isRounding(a, b) || isRounding(b, a) || Math.abs(a - b) < 0.0011));

/** `known` are the fields a maker already backs, which a distributor never touches. */
export function applyDistributor(row: RawBall, page: DistributorReading, known: Set<SpecField>): DistributorResult {
  const none = { row, backed: new Set<SpecField>(), filled: [], conflict: null };
  const open = (["rg", "diff", "mbDiff"] as const).filter((k) => !known.has(k));
  const off = open.filter((k) => row[k] != null && page[k] != null && !same(row[k], page[k]));
  if (off.length > 0) {
    return { ...none, conflict: off.map((k) => `${k} ${row[k]}, distributor ${page[k]}`).join("; ") };
  }
  const out: RawBall = { ...row };
  const backed = new Set<SpecField>();
  const filled: string[] = [];
  for (const k of open) {
    if (page[k] == null) continue;
    backed.add(k);
    if (row[k] != null) continue;
    // A mass bias the row lacks is a claim that the ball is another shape.
    if (k === "mbDiff") return { ...none, conflict: `mbDiff none, distributor ${page.mbDiff}` };
    out[k] = page[k];
    filled.push(`${k} ${page[k]}`);
  }
  if (!known.has("weights") && page.weights && page.weights.length > 1) {
    const mine = new Map((row.weights ?? []).map((w) => [w.weight, w]));
    const agrees = page.weights.every((w) => {
      const have = mine.get(w.weight);
      return !have || (same(have.rg, w.rg) && same(have.diff, w.diff));
    });
    if (agrees) {
      const extra = page.weights.filter((w) => !mine.has(w.weight));
      if (extra.length > 0) {
        out.weights = [...(row.weights ?? []), ...extra].sort((a, b) => b.weight - a.weight);
        filled.push(`${extra.length} weights`);
      }
      if ([...mine.keys()].every((w) => page.weights!.some((p) => p.weight === w))) backed.add("weights");
    }
  }
  if (backed.size === 0) return none;
  const rests = SPEC_FIELDS.some((k) => out[k] != null && !known.has(k) && !backed.has(k));
  const cited = rests ? row.sourceUrls : row.sourceUrls.filter((u) => !u.includes("bowwwl.com"));
  out.sourceUrls = [...new Set([...cited, page.sourceUrl])];
  return { row: out, backed, filled, conflict: null };
}

function main(): void {
  const DATA = resolve(fileURLToPath(new URL(".", import.meta.url)), "../data");
  const read = <T>(f: string): T => JSON.parse(readFileSync(resolve(DATA, f), "utf-8"));
  const makers = makerReadings(DATA);
  const balls = read<RawBall[]>("balls.json");
  let agreed = 0;
  let conflicts = 0;
  for (const page of read<DistributorReading[]>("seed/distributor-seed.json")) {
    const at = balls.findIndex((b) => b.brand === page.brand && b.name === page.name);
    if (at === -1) {
      console.log(`? ${page.brand} ${page.name} is not in the catalog`);
      continue;
    }
    const maker = makers.get(`${page.brand}|${page.name}`);
    const result = applyDistributor(balls[at], page, maker ? applyReading(balls[at], maker).backed : new Set());
    balls[at] = result.row;
    if (result.conflict) {
      conflicts++;
      console.log(`! ${page.brand} ${page.name}: ${result.conflict} (${page.sourceUrl})`);
    } else if (result.backed.size > 0) {
      agreed++;
      if (result.filled.length > 0) console.log(`${page.brand} ${page.name}: ${result.filled.join(", ")}`);
    }
  }
  console.log(`\n${agreed} rows confirmed by a distributor, ${conflicts} left alone because it disagrees.`);
  if (process.argv.includes("--write")) {
    writeFileSync(resolve(DATA, "balls.json"), `${JSON.stringify(balls, null, 2)}\n`);
    console.log("Wrote balls.json. Run npm run sync-catalog next.");
  }
}

if (process.argv[1]?.endsWith("apply-distributors.ts")) main();
