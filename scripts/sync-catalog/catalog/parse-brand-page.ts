/**
 * Read a ball off its own maker's product page: Brunswick, Hammer, Track,
 * Ebonite, Columbia 300, DV8, Radical, Swag and Storm.
 *
 * The input is the page's HTML as a browser rendered it. Its table rows become
 * tab-separated lines and its other blocks plain lines, so one set of rules
 * reads every site. Each prints its specs as labelled lines, in a handful of
 * shapes:
 *
 *   "RELEASE DATE\tNovember 20, 2025" or "RELEASE DATE November 20, 2025"
 *   "DIFFERENTIAL: DIFF (15LB)\t" with the value on the next line
 *   a weight table by row ("16 lb\t2.510\t0.048"), by column ("RG\t2.505\t2.495"),
 *   or in words ("16 lb - RG (2.501) DIFF (0.046) ASY (0.007)")
 *
 * It is read by label, never by position, and a value the page does not print
 * is null. These are the makers' own pages, so a reading is official (ADR-043).
 *
 * `readSheet` does the same for the one-page PDF the page links (DV8's and
 * Brunswick's Info Sheet, Storm's Tech Data), whose numbers a retired ball's
 * page often no longer prints.
 */
import type { WeightSpec } from "../../../src/types/catalog.js";
import type { RawBall } from "../types.js";

export type BrandPage = RawBall & { _imageUrl: string | null; _color: string | null };

const MONTHS = [
  "january", "february", "march", "april", "may", "june",
  "july", "august", "september", "october", "november", "december",
];

/** "November 20, 2025", "Aug 2016" or "01/15/27" as ISO, to the precision given. */
export function brandDate(raw: string | null): string | null {
  if (!raw) return null;
  const us = raw.match(/\b(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})\b/);
  if (us) {
    const year = us[3].length === 2 ? `20${us[3]}` : us[3];
    return `${year}-${us[1].padStart(2, "0")}-${us[2].padStart(2, "0")}`;
  }
  const words = raw.match(/\b([A-Za-z]{3,9})\.?\s+(?:(\d{1,2})(?:st|nd|rd|th)?,?\s+)?(\d{4})\b/);
  if (words) {
    const month = MONTHS.findIndex((m) => m.startsWith(words[1].toLowerCase()));
    if (month >= 0) {
      const ym = `${words[3]}-${String(month + 1).padStart(2, "0")}`;
      return words[2] ? `${ym}-${words[2].padStart(2, "0")}` : ym;
    }
  }
  return raw.trim().match(/^\d{4}$/)?.[0] ?? null;
}

const num = (s: string | undefined): number | null => {
  const m = s?.match(/\d?\.\d+/);
  return m ? Number(m[0]) : null;
};

const LABELS: Record<"cover" | "coverType" | "finish" | "core" | "color" | "date", RegExp> = {
  cover: /^(coverstock|cover|bowling ball cover name)$/,
  coverType: /^(cover type|coverstock type|bowling ball coverstock type)$/,
  finish: /^(factory finish|finish|surface finish)$/,
  core: /^(core|weight block|core name|bowling ball core name)$/,
  color: /^(colors?|ball color)$/,
  date: /^(release date|released)$/,
};
const ALL_LABELS =
  /^(performance|part number|colors?|core type|core|coverstock type|coverstock|cover type|factory finish|surface finish|finish|weights?|lane condition|reaction|warranty|release date|hook|length|level|series)\s+(.+)$/i;

/** Every "label, value" the page prints, first occurrence first. */
function labelled(lines: string[]): Map<string, string> {
  const out = new Map<string, string>();
  const put = (label: string, value: string) => {
    const k = label.replace(/:\s*$/, "").trim().toLowerCase();
    if (k && value.trim() && !out.has(k)) out.set(k, value.trim());
  };
  // Hammer sets label and value on one line with only a space between them, so
  // that shape is read only inside its spec block, where a sentence cannot be
  // mistaken for one.
  const block = lines.findIndex((l) => /^ball specs$/i.test(l.trim()));
  lines.forEach((line, i) => {
    const tab = line.indexOf("\t");
    if (tab > 0) {
      const value = line.slice(tab + 1).trim();
      put(line.slice(0, tab), value || (lines[i + 1] ?? ""));
      return;
    }
    const colon = line.match(/^([A-Za-z ]{3,24}):\s+(.+)$/);
    if (colon) put(colon[1], colon[2]);
    if (block >= 0 && i > block && i < block + 20) {
      const spaced = line.trim().match(ALL_LABELS);
      if (spaced) put(spaced[1], spaced[2]);
    }
  });
  return out;
}

function weightTable(lines: string[]): WeightSpec[] {
  const rows = new Map<number, WeightSpec>();
  const put = (weight: number, rg: number | null, diff: number | null, mbDiff: number | null) => {
    if (weight >= 6 && weight <= 16 && rg !== null && !rows.has(weight)) rows.set(weight, { weight, rg, diff, mbDiff });
  };
  let columns: string[] | null = null;
  let across: number[] | null = null;
  const byColumn = new Map<string, (number | null)[]>();

  for (const line of lines) {
    const said = line.match(/^\s*#?(\d{1,2})\s*(?:lbs?\.?)?\s*-?\s*RG\s*\(([\d.]+)\)\s*DIFF\s*\(([\d.]+)\)(?:\s*(?:ASY|MB|PSA)\s*\(([\d.]+)\))?/i);
    if (said) {
      put(Number(said[1]), num(said[2]), num(said[3]), num(said[4]));
      continue;
    }
    const cells = line.split("\t").map((c) => c.trim());
    if (cells.length < 2) continue;
    if (/^weights?$/i.test(cells[0]) && /^rg$/i.test(cells[1])) {
      columns = cells.map((c) => c.toLowerCase());
      continue;
    }
    const heads = cells.filter(Boolean).map((c) => c.match(/^(\d{1,2})\s*lbs?\.?$/i)?.[1]);
    if (heads.length >= 1 && heads.every(Boolean) && !columns) {
      across = heads.map(Number);
      continue;
    }
    const lb = cells[0].match(/^(\d{1,2})(?:\s*lbs?\.?)?$/i);
    if (lb && columns) {
      const at = (label: RegExp) => {
        const i = columns!.findIndex((c) => label.test(c));
        return i < 0 ? null : num(cells[i]);
      };
      put(Number(lb[1]), at(/^rg/), at(/^diff/), at(/mb|mass|asy|int|psa/));
      continue;
    }
    if (across && /^(rg|diff|asy|int diff|psa|mb)$/i.test(cells[0])) {
      const k = cells[0].toLowerCase();
      if (!byColumn.has(k)) byColumn.set(k, cells.slice(1).map(num));
    }
  }
  if (across) {
    const mb = byColumn.get("asy") ?? byColumn.get("int diff") ?? byColumn.get("psa") ?? byColumn.get("mb");
    across.forEach((w, i) => put(w, byColumn.get("rg")?.[i] ?? null, byColumn.get("diff")?.[i] ?? null, mb?.[i] ?? null));
  }
  return [...rows.values()].sort((a, b) => b.weight - a.weight);
}

/** The page as lines: a table row is one line with tabs between its cells. */
export function pageLines(html: string): string[] {
  const flat = (s: string) => entity(s.replace(/<[^>]+>/g, " "));
  return html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(script|style|noscript|template)\b[\s\S]*?<\/\1>/gi, "")
    .replace(/<tr\b[^>]*>([\s\S]*?)(?=<\/tr>|<tr\b|<\/table>)/gi, (_, row: string) => {
      const cells = row.split(/<t[dh]\b[^>]*>/i).slice(1).map(flat);
      return `\n${cells.join("\t")}\n`;
    })
    .replace(/<(br|\/?(p|div|li|ul|h\d|section|table|tbody|dt|dd|dl))\b[^>]*>/gi, "\n")
    .split("\n")
    .map((l) => l.split("\t").map(flat).join("\t"))
    .filter((l) => l.trim());
}

const entity = (s: string) =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&#0?39;|&rsquo;|&#8217;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&sup2;/g, "\u00b2")
    .replace(/&[a-z]+;|&#\d+;/g, " ")
    .replace(/[™®©]/g, "")
    .replace(/\s+/g, " ")
    .trim();

/** The spec PDF a page links: an Info Sheet, or Storm's Tech Data. */
export function sheetUrl(html: string): string | null {
  const links = [...html.matchAll(/https?:[^"'\s]+\.pdf/gi)].map((m) => entity(m[0]));
  return links.find((u) => /info[-_ %20]*sheet|tech(%20|[ _-])*(data|doc)/i.test(u)) ?? null;
}

/**
 * The spec PDF's text, as `pdftotext -layout` prints it. Its columns sit beside
 * each other, so a value ends at the first wide gap.
 */
export function readSheet(text: string): Pick<RawBall, "coverstockRaw" | "factoryFinish" | "coreName" | "weights"> {
  const at = (label: string) => {
    const m = text.match(new RegExp(`(?:^|\\s{2,})(?:${label}):?\\s+(\\S+(?: \\S+)*)`, "m"));
    return m ? entity(m[1].replace(/TM\b|\u2122/g, " ")) : null;
  };
  const byRow = [...text.matchAll(/\b(\d{1,2}) ?lbs?\.?\s+(\d\.\d+)\s+(\d?\.\d+)(?:\s+(\d?\.\d+))?/gi)].map((m) => ({
    weight: Number(m[1]),
    rg: Number(m[2]),
    diff: Number(m[3]),
    mbDiff: num(m[4]) || null,
  }));
  const across = weightTable(text.split("\n").map((l) => l.trim().replace(/ {2,}/g, "\t")));
  const weights = byRow.length > 0 ? byRow : across;
  return {
    coverstockRaw: joinCover(at("COVERSTOCK") ?? "", at("COVER TYPE") ?? ""),
    factoryFinish: at("FACTORY FINISH|FINISH"),
    coreName: at("WEIGHT ?BLOCK|CORE"),
    weights: weights.length > 0 ? weights : undefined,
  };
}

function meta(html: string, property: string): string | null {
  const tag = html.match(new RegExp(`<meta[^>]*property="${property}"[^>]*>`))?.[0];
  const content = tag?.match(/content="([^"]*)"/)?.[1];
  return content ? entity(content) : null;
}

/** Cover name plus the type words it does not already carry. */
function joinCover(name: string, type: string): string {
  const seen = new Set(name.toLowerCase().split(/[\s-]+/));
  const joined = [name, ...type.split(/\s+/).filter((w) => w && !seen.has(w.toLowerCase()))].filter(Boolean).join(" ");
  // Track puts the additive in brackets, "QR-11 Hybrid (HK22) Reactive". Its
  // sister brands lead with it, and so does every other row.
  const additive = joined.match(/\s*\(\s*(HK22C?)\s*(\u00b2)?\s*\)/i);
  return additive ? `${additive[1].toUpperCase()}${additive[2] ?? ""} - ${joined.replace(additive[0], "")}` : joined;
}

export function parseBrandPage(brand: RawBall["brand"], url: string, html: string): BrandPage {
  const lines = pageLines(html);
  const text = lines.join("\n");
  const found = labelled(lines);
  const get = (k: keyof typeof LABELS) => {
    for (const [label, value] of found) if (LABELS[k].test(label)) return entity(value);
    return null;
  };

  let name = (meta(html, "og:title") ?? "").split(" | ")[0];
  name = name
    .replace(/ Bowling Ball\b.*$/i, "")
    .replace(/^(swag|storm|roto grip|900 global)\s+/i, "")
    .trim();
  if (!name) throw new Error(`No ball name at ${url}`);

  const weights = weightTable(lines);
  // One 15 lb figure in place of a table: Swag's listing, both generations.
  const said15 = text.match(/15\s?lb specs:\s*RG\s*([\d.]+)\s*\|\s*Diff\s*([\d.]+)(?:\s*\|\s*MB\s*([\d.]+))?/i);
  const one = (label: RegExp) => {
    for (const [k, v] of found) if (label.test(k)) return num(v);
    return null;
  };
  const fifteen = weights.find((w) => w.weight === 15);
  // Track and Ebonite print one intermediate differential under the table, and
  // do not say for which weight, so it is taken for the headline 15 lb only.
  const under = num(text.match(/^Intermediate Differential:\s*([\d.]+)/im)?.[1]) || null;
  const mbDiff = (fifteen?.mbDiff ?? num(said15?.[3]) ?? one(/^(mass bias strength|asy|int diff|mb|psa)$/) ?? under) || null;
  if (fifteen && fifteen.mbDiff === null && mbDiff !== null) fifteen.mbDiff = mbDiff;

  const image = meta(html, "og:image");
  return {
    brand,
    name,
    releaseDate: brandDate(get("date")),
    coverstockRaw: joinCover(get("cover") ?? "", get("coverType") ?? ""),
    factoryFinish: get("finish"),
    coreName: get("core"),
    rg: fifteen?.rg ?? num(said15?.[1]) ?? one(/^(radius of gyration|rg$)/),
    diff: fifteen?.diff ?? num(said15?.[2]) ?? one(/^(differential|diff$)/),
    mbDiff,
    sourceUrls: [url],
    productUrl: url,
    weights: weights.length > 0 ? weights : undefined,
    _imageUrl: image ? image.replace(/^http:/, "https:") : null,
    _color: get("color"),
  };
}
