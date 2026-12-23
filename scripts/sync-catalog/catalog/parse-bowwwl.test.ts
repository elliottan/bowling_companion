import { describe, expect, it } from "vitest";

import { brandFromSlug, cleanName, parsePage } from "./parse-bowwwl.js";

describe("brandFromSlug", () => {
  it("title-cases a slug into the catalog's brand name", () => {
    expect(brandFromSlug("roto-grip")).toBe("Roto Grip");
    expect(brandFromSlug("900-global")).toBe("900 Global");
    expect(brandFromSlug("columbia-300")).toBe("Columbia 300");
    expect(brandFromSlug("storm")).toBe("Storm");
  });

  it("spells DV8 the way the catalog does", () => {
    expect(brandFromSlug("dv8")).toBe("DV8");
  });
});

describe("cleanName", () => {
  it("drops the note that a ball is sold in many colours", () => {
    expect(cleanName("Path (various colors)")).toBe("Path");
  });

  it("moves a cover named in that note in front, as part of the name", () => {
    expect(cleanName("Rhino (pearl, various colors)")).toBe("Rhino Pearl");
    expect(cleanName("Tropical Surge (Pearl, Various Colors)")).toBe("Tropical Surge Pearl");
  });

  it("drops a trailing colour description of one colourway", () => {
    expect(cleanName("Hustle ETF (Electric Blue Teal Fuchsia)")).toBe("Hustle ETF");
  });

  it("keeps the year that tells two balls of one name apart, and only the year", () => {
    expect(cleanName("Scream (2014)")).toBe("Scream (2014)");
    expect(cleanName("Diesel (2017, Black/Red/Orange)")).toBe("Diesel (2017)");
  });

  it("keeps a cover word that is the whole note", () => {
    expect(cleanName("Loco (Pearl)")).toBe("Loco Pearl");
  });

  it("leaves a bracket that is part of a word alone", () => {
    expect(cleanName("Nexxus ƒ(P+R)")).toBe("Nexxus ƒ(P+R)");
  });

  it("leaves a plain name alone", () => {
    expect(cleanName("Black Widow 3.0")).toBe("Black Widow 3.0");
  });
});

describe("parsePage", () => {
  const page = (tag: string) =>
    `<main><h1><span class="field--name-title">Ruckus</span></h1>
     <div class="field field--name-field-coverstock card"><${tag} class="h5 card-title"><a href="/c">Class 8F Hybrid Coverstock</a></${tag}>
       <div class="field field--name-field-coverstock-type x"><div class="field__label">Type</div><div class="field__item">Hybrid Reactive</div></div></div>
     <div class="field field--name-field-core x"><article><${tag} class="h5 card-header"><a href="/r">Ruckus Core</a></${tag}></article></div></main>`;

  it.each(["h5", "h2"])("reads the cover and core names from an %s heading", (tag) => {
    const ball = parsePage(page(tag), "https://www.bowwwl.com/bowling-ball-database/dv8/ruckus");
    expect(ball).toMatchObject({ brand: "DV8", name: "Ruckus", coverstockRaw: "Class 8F Hybrid Reactive", coreName: "Ruckus" });
  });

  it("reads a year filed as 1 January as the year alone", () => {
    const dated = (iso: string) =>
      page("h2").replace("<main>", `<main><div class="field field--name-field-release-date x"><time datetime="${iso}T12:00:00Z"></time></div>`);
    const url = "https://www.bowwwl.com/bowling-ball-database/dv8/ruckus";
    expect(parsePage(dated("2013-01-01"), url).releaseDate).toBe("2013");
    expect(parsePage(dated("2013-10-11"), url).releaseDate).toBe("2013-10-11");
  });
});
