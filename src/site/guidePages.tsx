import { GuideFigure } from "../components/GuideFigure";
import { TermFigure } from "../components/TermFigure";
import { GUIDES, guideAppPath, guidesByTopic, termSlug, type Guide, type GuideBlock, type GuideTerm } from "../lib/guides";
import { GetTheApp, ORGANIZATION_ID, renderSitePage, WEBSITE_ID } from "./SitePage";
import { absolute, guidePath, guidesPath } from "./siteUrls";

/**
 * A guide as a page of the website (ADR-286): the whole article, readable
 * without the app and without a script, so a search engine can list it and a
 * shared link opens on the words. It carries a link into the app on the same
 * guide, for a bowler who has Headpin.
 *
 * The blocks are drawn with the app's own figures, so the article and the
 * screen in the app say and show the same thing.
 */

/** The 1200 x 630 card the generator draws for each guide. */
export const guideCardUrl = (guide: Guide): string => absolute(`${guidePath(guide.id)}/card.png`);

const GUIDE_PITCH =
  "Keep score at the alley, with the ball and the line behind every shot, and see what's working: your average, your spares and your line drawn over the oil. Works offline, with no account.";

function Term({ item, id }: { item: GuideTerm; id?: string }) {
  return (
    <li className="term" id={id}>
      <div>
        <h3>{item.term}</h3>
        <p>{item.text}</p>
      </div>
      {item.figure && (
        <div className="pic">
          <TermFigure figure={item.figure} term={item.term} />
        </div>
      )}
    </li>
  );
}

function Block({ block, glossary }: { block: GuideBlock; glossary: boolean }) {
  switch (block.kind) {
    case "heading":
      return <h2>{block.text}</h2>;
    case "text":
      return <p>{block.text}</p>;
    case "list":
      return (
        <ul>
          {block.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      );
    case "terms":
      return (
        <ul className="terms">
          {block.items.map((item) => (
            // On the glossary, every term can be linked to by name, as the
            // app's search opens it (ADR-249).
            <Term key={item.term} item={item} id={glossary ? `term-${termSlug(item.term)}` : undefined} />
          ))}
        </ul>
      );
    case "figure":
      return (
        <div className="guide-figure">
          <GuideFigure figure={block.figure} caption={block.caption} />
        </div>
      );
  }
}

/** Other guides, its own topic first, so every article links on to more. */
function related(guide: Guide): Guide[] {
  const others = GUIDES.filter((g) => g.id !== guide.id);
  const same = others.filter((g) => g.topic === guide.topic);
  return [...same, ...others.filter((g) => g.topic !== guide.topic)].slice(0, 4);
}

function articleJsonLd(guide: Guide): object {
  const url = absolute(guidePath(guide.id));
  const common = {
    "@context": "https://schema.org",
    url,
    name: guide.title,
    description: guide.summary,
    inLanguage: "en"
  };
  if (guide.glossary) {
    const terms = guide.body.flatMap((b) => (b.kind === "terms" ? b.items : []));
    return {
      ...common,
      "@type": "DefinedTermSet",
      hasDefinedTerm: terms.map((term) => ({
        "@type": "DefinedTerm",
        name: term.term,
        description: term.text,
        url: `${url}#term-${termSlug(term.term)}`
      }))
    };
  }
  return {
    ...common,
    "@type": "Article",
    headline: guide.title,
    image: guideCardUrl(guide),
    mainEntityOfPage: url,
    isPartOf: { "@id": WEBSITE_ID },
    author: { "@id": ORGANIZATION_ID },
    publisher: { "@id": ORGANIZATION_ID },
    ...(guide.sources?.length ? { citation: guide.sources.map((s) => s.url) } : {})
  };
}

/** The <title>: the guide's own, then what it's about where the title alone
 *  doesn't say bowling, then the site. */
export function guideTitle(guide: Guide): string {
  const bowling = /bowl/i.test(guide.title) ? guide.title : `${guide.title}, a bowling guide`;
  return `${bowling} | Headpin`;
}

export function renderGuidePage(guide: Guide): string {
  const path = guidePath(guide.id);
  return renderSitePage({
    path,
    title: guideTitle(guide),
    shareTitle: guide.title,
    description: guide.summary,
    ogType: "article",
    image: guideCardUrl(guide),
    imageAlt: `Headpin guide: ${guide.title}`,
    section: "guides",
    campaign: `web_guide_${guide.id}`,
    crumbs: [{ name: "Headpin", path: "/" }, { name: "Guides", path: guidesPath }, { name: guide.title }],
    jsonLd: [articleJsonLd(guide)],
    children: (
      <article>
        <p className="meta">
          {guide.topic} · {guide.minutes} min read
        </p>
        <h1>{guide.title}</h1>
        <p className="lede">{guide.summary}</p>
        {guide.body.map((block, i) => (
          <Block key={i} block={block} glossary={guide.glossary === true} />
        ))}

        {guide.sources && guide.sources.length > 0 && (
          <section className="sources" aria-labelledby="sources">
            <h2 id="sources">Sources</h2>
            <ul>
              {guide.sources.map((source) => (
                <li key={source.url}>
                  <a href={source.url} rel="noopener">
                    {source.label}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}

        <p>
          <a href={guideAppPath(guide.id)}>Open this guide in Headpin</a>
        </p>

        <GetTheApp campaign={`web_guide_${guide.id}`} pitch={GUIDE_PITCH} />

        <section aria-labelledby="more-guides">
          <h2 id="more-guides">More guides</h2>
          <ul className="list">
            {related(guide).map((g) => (
              <li key={g.id}>
                <a href={guidePath(g.id)}>
                  <strong>{g.title}</strong>
                  <span>{g.summary}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      </article>
    )
  });
}

export function renderGuidesIndex(): string {
  return renderSitePage({
    path: guidesPath,
    title: "Bowling guides: scoring, oil patterns, spares and layouts | Headpin",
    shareTitle: "Bowling guides",
    description:
      "Short, sourced guides for league bowlers: how scoring and handicap work, reading an oil pattern, spare systems, ball layouts and the words bowlers use.",
    ogType: "website",
    image: absolute("/og-image.png"),
    imageAlt: "A bowling pin beside the word Headpin",
    section: "guides",
    campaign: "web_guides",
    crumbs: [{ name: "Headpin", path: "/" }, { name: "Guides" }],
    jsonLd: [
      {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        name: "Bowling guides",
        url: absolute(guidesPath),
        isPartOf: { "@id": WEBSITE_ID },
        hasPart: GUIDES.map((g) => ({ "@type": "Article", name: g.title, url: absolute(guidePath(g.id)) }))
      }
    ],
    children: (
      <>
        <h1>Bowling guides</h1>
        <p className="lede">
          Short guides for league bowlers, each with its sources. They're in the Headpin app too, where they work
          offline at the alley.
        </p>
        {guidesByTopic().map(({ topic, guides }) => (
          <section key={topic}>
            <h2>{topic}</h2>
            <ul className="list">
              {guides.map((g) => (
                <li key={g.id}>
                  <a href={guidePath(g.id)}>
                    <strong>{g.title}</strong>
                    <span>
                      {g.summary} {g.minutes} min read.
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <p>
          Looking for a pattern? <a href="/patterns">Every oil pattern in the library</a>, drawn on the lane.
        </p>
        <GetTheApp campaign="web_guides" pitch={GUIDE_PITCH} />
      </>
    )
  });
}
