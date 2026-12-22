import { PatternLaneMap, PatternPassTable, PatternTrackZones } from "../components/PatternFigures";
import { formatFixed, formatNumber, formatRatio } from "../lib/format";
import { headlineRatio, oilStats, patternClass, trackZoneRatios, type PatternClass } from "../lib/oilPattern";
import type { CatalogPattern } from "../services/patternCatalog";
import { GetTheApp, renderSitePage, WEBSITE_ID } from "./SitePage";
import { absolute, guidePath, patternPath, patternsPath } from "./siteUrls";

/**
 * A catalog pattern as a page of the website (ADR-286): the figures and the
 * drawing the pattern sheet in the app shows (ADR-106), read off the same
 * verified load table (ADR-104), with a few sentences on where to start that
 * are worked out from its own numbers. People search for a pattern by name
 * before a tournament, and this is the page that answers them.
 */

const TIER: Readonly<Record<PatternClass, string>> = {
  sport: "sport",
  challenge: "challenge",
  recreation: "recreation"
};

const VENDOR: Readonly<Record<string, string>> = { kegel: "Kegel" };

/** What the pattern page shows, worked out once from the load table. */
export interface PatternFacts {
  pattern: CatalogPattern;
  length: number;
  volumeMl: number;
  forwardMl: number;
  reverseMl: number;
  ratio: number | null;
  tier: PatternClass | null;
}

export function patternFacts(pattern: CatalogPattern): PatternFacts {
  const stats = oilStats(pattern.passes);
  const ratio = headlineRatio(pattern.passes);
  return {
    pattern,
    length: stats.length || pattern.distance,
    volumeMl: stats.volumeMl || pattern.volumeMl,
    forwardMl: stats.forwardMl,
    reverseMl: stats.reverseMl,
    ratio,
    tier: patternClass(ratio)
  };
}

const feet = (n: number) => `${formatNumber(Math.round(n))} ft`;
const ml = (n: number) => `${formatFixed(n, 2)} mL`;
const vendorOf = (p: CatalogPattern) => VENDOR[p.vendor] ?? p.vendor;

/** Long, short or medium, as bowlers sort patterns by length. */
export function lengthWord(length: number): "short" | "medium" | "long" {
  if (length <= 36) return "short";
  return length >= 44 ? "long" : "medium";
}

/** The board the rule of 31 points at, kept on the lane. */
export function ruleOf31Board(length: number): number {
  return Math.min(Math.max(Math.round(length) - 31, 1), 20);
}

/** Where this pattern's oil sits among the library's, by volume. */
function volumeWord(facts: PatternFacts, all: readonly PatternFacts[]): "more" | "less" | null {
  const sorted = all.map((f) => f.volumeMl).sort((a, b) => a - b);
  const quarter = sorted[Math.floor(sorted.length / 4)];
  const threeQuarters = sorted[Math.floor((sorted.length * 3) / 4)];
  if (facts.volumeMl > threeQuarters) return "more";
  if (facts.volumeMl < quarter) return "less";
  return null;
}

/** The patterns most like this one: the same tier, then the nearest length. */
export function similarPatterns(facts: PatternFacts, all: readonly PatternFacts[], count = 5): PatternFacts[] {
  return all
    .filter((f) => f.pattern.id !== facts.pattern.id)
    .sort(
      (a, b) =>
        Number(b.tier === facts.tier) - Number(a.tier === facts.tier) ||
        Math.abs(a.length - facts.length) - Math.abs(b.length - facts.length) ||
        a.pattern.name.localeCompare(b.pattern.name)
    )
    .slice(0, count);
}

export function patternSummary(facts: PatternFacts): string {
  const { pattern, length, volumeMl, ratio, tier } = facts;
  const parts = [feet(length), ml(volumeMl)];
  if (ratio != null) parts.push(`${formatRatio(ratio, 1)}${tier ? ` (${TIER[tier]})` : ""}`);
  const lead = `${pattern.name}, from ${vendorOf(pattern)}'s pattern library: ${parts.join(", ")}.`;
  const tail = " The oil drawn on the lane, the load table and where to start.";
  // A search result cuts a description at about 160 characters.
  return lead.length + tail.length <= 160 ? lead + tail : lead;
}

function WhereToStart({ facts, all }: { facts: PatternFacts; all: readonly PatternFacts[] }) {
  const { pattern, length, ratio, tier } = facts;
  const board = ruleOf31Board(length);
  const word = lengthWord(length);
  const volume = volumeWord(facts, all);
  return (
    <>
      {length >= 35 ? (
        <p>
          The rule of 31 puts your ball near the {board} board as it leaves the oil at {feet(length)}, which is where
          to start looking in practice. It's a starting point: more revs play deeper inside, more speed a little
          further out.
        </p>
      ) : (
        <p>
          On a pattern this short the rule of 31 points almost at the gutter, so it's less use here. Short patterns are
          usually played from around the 3 to 8 board, keeping the ball near the edge of the oil.
        </p>
      )}
      <ul>
        <li>
          {word === "short" &&
            `At ${feet(length)} it's a short pattern. The ball meets dry lane early, so it's usually played straighter and closer to the outside boards.`}
          {word === "medium" &&
            `At ${feet(length)} it's a medium length pattern, close to a typical house shot's 38 to 42 feet.`}
          {word === "long" &&
            `At ${feet(length)} it's a long pattern. The ball has less dry lane left to hook in, so it's usually played further inside, and a stronger ball helps.`}
        </li>
        {ratio != null && tier && (
          <li>
            {tier === "sport" &&
              `At ${formatRatio(ratio, 1)} it's a sport pattern: the outside carries far more oil than on a house shot, so a missed target isn't pulled back to the pocket. Pick a line you can repeat.`}
            {tier === "challenge" &&
              `At ${formatRatio(ratio, 1)} it's a challenge pattern: there's some help in the middle of the lane, but much less than on a house shot.`}
            {tier === "recreation" &&
              `At ${formatRatio(ratio, 1)} it plays like a house shot: the oil in the middle holds a ball thrown inside, and the dry outside brings a wide one back.`}
          </li>
        )}
        {volume && (
          <li>
            {volume === "more"
              ? `${ml(facts.volumeMl)} is more oil than most patterns in this library, so expect the ball to skid further. A stronger, duller cover helps.`
              : `${ml(facts.volumeMl)} is less oil than most patterns in this library, so the lane can dry out quickly. A smoother or shinier ball helps once it does.`}
          </li>
        )}
      </ul>
      <p>
        More on all three numbers in <a href={guidePath("reading-oil-patterns")}>Reading an oil pattern</a>.{" "}
        {pattern.name} is one of the patterns built into Headpin.
      </p>
    </>
  );
}

export function renderPatternPage(facts: PatternFacts, all: readonly PatternFacts[]): string {
  const { pattern, length, volumeMl, forwardMl, reverseMl, ratio, tier } = facts;
  const path = patternPath(pattern.id);
  const zones = trackZoneRatios(pattern.passes);
  const forward = pattern.passes.filter((p) => p.direction === "forward");
  const reverse = pattern.passes.filter((p) => p.direction === "reverse");
  const campaign = `web_pattern_${pattern.id}`;
  const ratioText = ratio != null ? `, ${formatRatio(ratio, 1)}` : "";

  return renderSitePage({
    path,
    // A long name keeps the figures out of the title, so a search result shows the name whole.
    title:
      pattern.name.length > 40
        ? `${pattern.name} oil pattern | Headpin`
        : `${pattern.name} oil pattern: ${feet(length)}${ratioText} | Headpin`,
    shareTitle: `${pattern.name} oil pattern`,
    description: patternSummary(facts),
    ogType: "article",
    image: absolute("/og-image.png"),
    imageAlt: "A bowling pin beside the word Headpin",
    section: "patterns",
    campaign,
    crumbs: [{ name: "Headpin", path: "/" }, { name: "Oil patterns", path: patternsPath }, { name: pattern.name }],
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "WebPage",
        name: `${pattern.name} oil pattern`,
        url: absolute(path),
        description: patternSummary(facts),
        isPartOf: { "@id": WEBSITE_ID }
      }
    ],
    children: (
      <article>
        <p className="meta">
          {vendorOf(pattern)} library{tier ? ` · ${TIER[tier]}` : ""}
        </p>
        <h1>{pattern.name} oil pattern</h1>
        <p className="lede">
          {pattern.name} is a {feet(length)}
          {tier ? ` ${TIER[tier]}` : ""} pattern from {vendorOf(pattern)}'s library, with {ml(volumeMl)} of oil
          {ratio != null ? ` and a ${formatRatio(ratio, 1)} ratio` : ""}.
        </p>

        <dl className="figures">
          <div>
            <dt>Length</dt>
            <dd>{feet(length)}</dd>
          </div>
          <div>
            <dt>Volume</dt>
            <dd>{ml(volumeMl)}</dd>
          </div>
          <div>
            <dt>Ratio</dt>
            <dd>
              {ratio != null ? formatRatio(ratio, 2) : "Unknown"}
              {tier && <small>{TIER[tier]}</small>}
            </dd>
          </div>
          <div>
            <dt>Forward / reverse</dt>
            <dd>
              {formatFixed(forwardMl, 2)} / {formatFixed(reverseMl, 2)} mL
            </dd>
          </div>
        </dl>

        <h2>Oil on the lane</h2>
        <p>
          Boards across, feet up from the foul line, darker where there's more oil. The faint wash is where the machine
          only buffs, laying no oil of its own.
        </p>
        <div className="lane-map">
          <PatternLaneMap passes={pattern.passes} length={length} />
        </div>

        <h2>Where to start</h2>
        <WhereToStart facts={facts} all={all} />

        {zones.length > 0 && (
          <>
            <h2>Track zones</h2>
            <p>How many times more oil the middle of the lane carries than each band of boards, left to right.</p>
            <PatternTrackZones zones={zones} />
          </>
        )}

        <h2>Load table</h2>
        <p>Every pass the machine makes, as the sheet prints it: the boards it covers, its loads and microlitres.</p>
        <div className="scroll">
          <PatternPassTable direction="forward" passes={forward} />
          {reverse.length > 0 && <PatternPassTable direction="reverse" passes={reverse} />}
        </div>
        {pattern.sourceUrl && (
          <p>
            <a href={pattern.sourceUrl} rel="noopener">
              The published sheet (PDF)
            </a>
          </p>
        )}

        <GetTheApp
          campaign={campaign}
          pitch={`${pattern.name} is built into Headpin. Put it on the lane, see your line over the oil, and keep the line of every shot you throw on it. Works offline at the alley.`}
        />

        <section aria-labelledby="similar">
          <h2 id="similar">Similar patterns</h2>
          <ul className="list">
            {similarPatterns(facts, all).map((f) => (
              <li key={f.pattern.id}>
                <a href={patternPath(f.pattern.id)}>
                  <strong>{f.pattern.name}</strong>
                  <span>{patternLine(f)}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      </article>
    )
  });
}

/** One line under a pattern's name in a list. */
function patternLine(f: PatternFacts): string {
  const parts = [feet(f.length), ml(f.volumeMl)];
  if (f.ratio != null) parts.push(formatRatio(f.ratio, 1));
  return parts.join(" · ");
}

const TIER_ORDER: PatternClass[] = ["recreation", "challenge", "sport"];
const TIER_HEADING: Readonly<Record<PatternClass, string>> = {
  recreation: "Recreation patterns, like a house shot",
  challenge: "Challenge patterns",
  sport: "Sport patterns, 3 to 1 or flatter"
};

export function renderPatternsIndex(all: readonly PatternFacts[]): string {
  const groups = TIER_ORDER.map((tier) => ({
    tier,
    patterns: all.filter((f) => f.tier === tier).sort((a, b) => a.pattern.name.localeCompare(b.pattern.name))
  })).filter((g) => g.patterns.length > 0);
  const other = all.filter((f) => f.tier == null);

  return renderSitePage({
    path: patternsPath,
    title: "Bowling oil patterns: PBA and Kegel load tables | Headpin",
    shareTitle: "Bowling oil patterns",
    description: `${all.length} PBA and Kegel oil patterns, each drawn on the lane with its length, volume, ratio, full load table and where to start.`,
    ogType: "website",
    image: absolute("/og-image.png"),
    imageAlt: "A bowling pin beside the word Headpin",
    section: "patterns",
    campaign: "web_patterns",
    crumbs: [{ name: "Headpin", path: "/" }, { name: "Oil patterns" }],
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: "Bowling oil patterns",
        url: absolute(patternsPath),
        isPartOf: { "@id": WEBSITE_ID },
        hasPart: all.map((f) => ({ "@type": "WebPage", name: `${f.pattern.name} oil pattern`, url: absolute(patternPath(f.pattern.id)) }))
      }
    ],
    children: (
      <>
        <h1>Bowling oil patterns</h1>
        <p className="lede">
          {all.length} patterns, each read from its published sheet and checked against the sheet's own totals. Every
          one is drawn on the lane, with its full load table and where to start. New to patterns? Start with{" "}
          <a href={guidePath("reading-oil-patterns")}>Reading an oil pattern</a>.
        </p>
        {[...groups, ...(other.length ? [{ tier: null, patterns: other }] : [])].map((group) => (
          <section key={group.tier ?? "other"}>
            <h2>{group.tier ? TIER_HEADING[group.tier] : "Other patterns"}</h2>
            <ul className="list">
              {group.patterns.map((f) => (
                <li key={f.pattern.id}>
                  <a href={patternPath(f.pattern.id)}>
                    <strong>{f.pattern.name}</strong>
                    <span>{patternLine(f)}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <GetTheApp
          campaign="web_patterns"
          pitch="Every pattern here is built into Headpin. Put one on the lane, see your line over the oil, and keep the line of every shot you throw on it. Works offline at the alley."
        />
      </>
    )
  });
}
