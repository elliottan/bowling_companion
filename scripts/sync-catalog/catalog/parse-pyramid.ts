/**
 * Parse Pyramid's own product pages into RawBall staging entries.
 *
 * Usage:
 *   npm run parse-pyramid -- <page-url> [<page-url> ...]
 *
 * Every spec on these pages is a two-cell table row, label then value
 * ("Core Name:" / "SG Equinox Symmetric"), in both generations of the page: the
 * older one prints a single 15 lb RG and Differential the same way, the newer
 * one a Weight / RG / Differential table. So the page reads off its labels, with
 * no positional guessing and no model. It is the manufacturer's own page, so its
 * readings count as official (ADR-043). A malformed number is recorded as null
 * or as printed; promote's range check is what catches it.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import type { RawBall } from "../types.js";
import type { WeightSpec } from "../../../src/types/catalog.js";

export type StagedBall = RawBall & { _imageUrl: string | null };

function text(s: string): string {
  return s
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&nbsp;/g, " ")
    .replace(/&#0?39;|&rsquo;/g, "'")
    .replace(/&[a-z]+;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function num(raw: string | undefined): number | null {
  const m = raw?.match(/^\d*\.\d+/);
  return m ? Number(m[0]) : null;
}

/** "8/24/2016" as an ISO date. Pyramid is a US company and prints month first. */
function isoDate(raw: string | undefined): string | null {
  const m = raw?.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return null;
  return `${m[3]}-${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}`;
}

/** Cover name plus the type words it does not already carry, as parse-bowwwl joins them. */
function joinCover(name: string, type: string): string {
  const seen = new Set(name.toLowerCase().split(/\s+/));
  const extra = type.split(/\s+/).filter((w) => w && !seen.has(w.toLowerCase()));
  return [name, ...extra].filter(Boolean).join(" ");
}

export function parsePyramidPage(html: string, url: string): StagedBall {
  const at = html.indexOf('class="ball_specs"');
  const specs = at === -1 ? "" : html.slice(at);
  const name = text(specs.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? "").replace(/ Bowling Ball$/i, "");
  if (!name) throw new Error(`No ball specs found at ${url}`);

  // Split on the opening tag: some pages leave a row unclosed, and matching
  // pairs would then run two rows together and lose the RG.
  const rows = specs.split(/<tr[^>]*>/).slice(1).map((r) =>
    [...r.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((c) => text(c[1]))
  );
  const labelled = new Map<string, string>();
  const weights: WeightSpec[] = [];
  let columns: string[] = [];
  for (const cells of rows) {
    if (/^weight$/i.test(cells[0] ?? "") && cells.length > 2) {
      columns = cells.map((c) => c.toLowerCase());
      continue;
    }
    const lb = cells[0]?.match(/^(\d{1,2})\s*lbs?\.?$/i);
    if (lb && columns.length > 0) {
      const at = (label: RegExp) => {
        const i = columns.findIndex((c) => label.test(c));
        return i === -1 ? null : num(cells[i]);
      };
      weights.push({ weight: Number(lb[1]), rg: at(/^rg/), diff: at(/^diff/), mbDiff: at(/mass|mb|int/) });
      continue;
    }
    // The first occurrence wins: some pages repeat a label in a table further down.
    const label = cells[0]?.replace(/:$/, "").trim().toLowerCase();
    if (cells.length === 2 && label && !labelled.has(label)) labelled.set(label, cells[1]);
  }
  weights.sort((a, b) => b.weight - a.weight);
  const get = (label: string) => labelled.get(label) || undefined;

  const cover = get("coverstock name") ?? get("coverstock") ?? "";
  const coverType = get("coverstock type") ?? (get("coverstock name") ? (get("coverstock") ?? "") : "");
  const fifteen = weights.find((w) => w.weight === 15);
  const image = html.match(/<img class="product" src="([^"]+)"/)?.[1];

  return {
    brand: "Pyramid",
    name,
    releaseDate: isoDate(get("release date")),
    coverstockRaw: joinCover(cover, coverType.replace(/\s*resin\s*$/i, "")),
    factoryFinish: get("factory finish") ?? null,
    coreName: get("core name") ?? null,
    rg: fifteen?.rg ?? num(get("rg")),
    diff: fifteen?.diff ?? num(get("differential")),
    mbDiff: fifteen?.mbDiff ?? num(get("mass bias diff")),
    sourceUrls: [url],
    productUrl: url,
    weights: weights.length > 0 ? weights : undefined,
    _imageUrl: image ? new URL(image, url).href : null,
  };
}

async function main(): Promise<void> {
  const urls = process.argv.slice(2);
  if (urls.length === 0) {
    console.error("Usage: npm run parse-pyramid -- <page-url> [<page-url> ...]");
    process.exit(1);
  }
  const seed = resolve(dirname(fileURLToPath(import.meta.url)), "../data/seed/pyramid-seed.json");
  const staged: StagedBall[] = existsSync(seed) ? JSON.parse(readFileSync(seed, "utf-8")) : [];
  for (const url of urls) {
    const res = await fetch(url, { headers: { "user-agent": "Mozilla/5.0" } });
    if (!res.ok) {
      console.error(`✗ ${url}: HTTP ${res.status}`);
    } else {
      try {
        const ball = parsePyramidPage(await res.text(), url);
        const i = staged.findIndex((b) => b.name === ball.name);
        if (i === -1) staged.push(ball);
        else staged[i] = ball;
        console.log(
          `✓ ${ball.name} | ${ball.releaseDate ?? "no date"} | ${ball.coverstockRaw} | ${ball.factoryFinish} | ` +
            `${ball.coreName} | ${ball.rg} ${ball.diff} ${ball.mbDiff} | ${ball.weights?.length ?? 0} weights`
        );
      } catch (err) {
        console.error(`✗ ${(err as Error).message}`);
      }
    }
    // Courtesy rate-limit: this is someone else's server.
    await new Promise((r) => setTimeout(r, 1000));
  }
  mkdirSync(dirname(seed), { recursive: true });
  writeFileSync(seed, JSON.stringify(staged, null, 2) + "\n");
  console.log(`\n→ ${staged.length} staged in data/seed/pyramid-seed.json`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  await main();
}
