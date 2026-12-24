/**
 * Where every fact in the catalog comes from (ADR-289).
 *
 * Usage:
 *   npm run catalog-sources                      # counts by brand and field
 *   npm run catalog-sources -- --database        # list the balls that still rest on a database
 *   npm run catalog-sources -- "Storm:Phaze V"   # one ball, field by field
 *
 * Nothing here is stored. A field's source follows from the seeds and the row:
 * a maker's reading that the row agrees with, then a distributor's, then
 * whatever the row still cites. Photos carry their own `source` in images.json.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { ballId } from "../normalize.js";
import type { RawBall } from "../types.js";
import { applyReading, makerReadings, SPEC_FIELDS, type BrandReading, type SpecField } from "./apply-brand-pages.js";
import { applyDistributor, type DistributorReading } from "./apply-distributors.js";
import type { ImageEntry } from "./render.js";

export type SourceKind = "maker" | "distributor" | "database" | "unknown";

const DATABASES = /bowwwl\.com|bowlingball\.com|bowlersmart\.com|bowlingthismonth\.com|123bowl/;
const DISTRIBUTORS = /absbowling\.co\.jp|hi-sp\.co\.jp|sunbridge-group\.com/;
const MAKERS =
  /motivbowling|stormbowling|stormproducts|commercebuild|rotogrip|900global|brunswickbowling|hammerbowling|trackbowling|ebonite|columbia300|dv8bowling|radicalbowling|swagbowling|pyramidbowling|cdn\.shopify\.com/;

export function kindOf(url: string | null | undefined): SourceKind {
  if (!url) return "unknown";
  if (DATABASES.test(url)) return "database";
  if (DISTRIBUTORS.test(url)) return "distributor";
  return MAKERS.test(url) ? "maker" : "unknown";
}

export type FieldSources = Partial<Record<SpecField | "photo", { kind: SourceKind; urls: string[] }>>;

export function sourcesOf(
  row: RawBall,
  maker: BrandReading | undefined,
  distributor: DistributorReading | undefined,
  image: ImageEntry | undefined
): FieldSources {
  const out: FieldSources = {};
  const byMaker = maker ? applyReading(row, maker).backed : new Set<SpecField>();
  const byDistributor = distributor ? applyDistributor(row, distributor, byMaker).backed : new Set<SpecField>();
  const seeds = new Set([...(maker?.sourceUrls ?? []), ...(distributor ? [distributor.sourceUrl] : [])]);
  const left = row.sourceUrls.filter((u) => !seeds.has(u));
  for (const k of SPEC_FIELDS) {
    if (row[k] == null) continue;
    if (byMaker.has(k)) out[k] = { kind: "maker", urls: [maker!.readAt?.[k] ?? maker!.sourceUrls[0]] };
    else if (byDistributor.has(k)) out[k] = { kind: "distributor", urls: [distributor!.sourceUrl] };
    else {
      // Several sources may be left, and which one gave the field is not known,
      // so it counts as the weakest of them.
      const kinds = left.map(kindOf);
      const kind = (["database", "unknown", "distributor", "maker"] as const).find((x) => kinds.includes(x)) ?? "unknown";
      out[k] = { kind, urls: left };
    }
  }
  if (image) out.photo = { kind: kindOf(image.source), urls: image.source ? [image.source] : [] };
  return out;
}

function main(): void {
  const DATA = resolve(fileURLToPath(new URL(".", import.meta.url)), "../data");
  const read = <T>(f: string): T => JSON.parse(readFileSync(resolve(DATA, f), "utf-8"));
  const key = (b: { brand: string; name: string }) => `${b.brand}|${b.name}`;
  const makers = makerReadings(DATA);
  const distributors = new Map(read<DistributorReading[]>("seed/distributor-seed.json").map((p) => [key(p), p]));
  const images = read<Record<string, ImageEntry>>("images.json");
  const all = read<RawBall[]>("balls.json").map((row) => ({
    row,
    from: sourcesOf(row, makers.get(key(row)), distributors.get(key(row)), images[ballId(row)]),
  }));

  const args = process.argv.slice(2);
  const named = args.filter((a) => !a.startsWith("--"));
  if (named.length > 0) {
    for (const { row, from } of all.filter((b) => named.includes(`${b.row.brand}:${b.row.name}`))) {
      console.log(`${row.brand} ${row.name}`);
      for (const [k, s] of Object.entries(from)) console.log(`  ${k.padEnd(14)} ${s.kind.padEnd(12)} ${s.urls.join(" ")}`);
    }
    return;
  }
  if (args.includes("--database")) {
    for (const { row, from } of all) {
      const weak = Object.entries(from).filter(([, s]) => s.kind === "database" || s.kind === "unknown");
      if (weak.length > 0) console.log(`${row.brand}\t${row.name}\t${row.releaseDate ?? ""}\t${weak.map(([k]) => k).join(",")}`);
    }
    return;
  }
  const kinds: SourceKind[] = ["maker", "distributor", "database", "unknown"];
  const line = (label: string, cells: (string | number)[]) =>
    console.log(label.padEnd(16) + cells.map((c) => String(c).padStart(13)).join(""));
  line("field", kinds);
  for (const k of [...SPEC_FIELDS, "photo"] as const) {
    line(k, kinds.map((kind) => all.filter((b) => b.from[k]?.kind === kind).length));
  }
  line("\nrg by brand", kinds);
  for (const brand of [...new Set(all.map((b) => b.row.brand))].sort()) {
    line(brand, kinds.map((kind) => all.filter((b) => b.row.brand === brand && b.from.rg?.kind === kind).length));
  }
}

if (process.argv[1]?.endsWith("catalog-sources.ts")) main();
