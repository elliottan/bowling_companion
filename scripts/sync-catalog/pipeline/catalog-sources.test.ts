import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

import type { RawBall } from "../types.js";
import { kindOf, sourcesOf } from "./catalog-sources.js";
import type { ImageEntry } from "./render.js";

const DATA = resolve(__dirname, "../data");
const images: Record<string, ImageEntry> = JSON.parse(readFileSync(resolve(DATA, "images.json"), "utf-8"));
const balls: RawBall[] = JSON.parse(readFileSync(resolve(DATA, "balls.json"), "utf-8"));

const row: RawBall = {
  brand: "Hammer",
  name: "Web",
  releaseDate: "2018-09",
  coverstockRaw: "Semtex Solid Reactive",
  factoryFinish: null,
  coreName: null,
  rg: 2.5,
  diff: 0.046,
  mbDiff: null,
  sourceUrls: ["https://hammerbowling.com/products/web", "https://www.bowwwl.com/web"],
};

describe("sourcesOf", () => {
  it("names the maker for what its page says and the database for what is left", () => {
    const maker = { ...row, releaseDate: null, coverstockRaw: null, sourceUrls: [row.sourceUrls[0]] };
    const from = sourcesOf(row, maker, undefined, undefined);
    expect(from.rg).toEqual({ kind: "maker", urls: [row.sourceUrls[0]] });
    expect(from.releaseDate).toEqual({ kind: "database", urls: [row.sourceUrls[1]] });
    expect(from.coreName).toBeUndefined();
  });
});

describe("the catalog's sources", () => {
  it("says of every photo where it came from, or that it was not written down", () => {
    expect(Object.entries(images).filter(([, e]) => e.source === undefined).map(([id]) => id)).toEqual([]);
  });

  it("cites a real address for every ball", () => {
    expect(balls.filter((b) => !b.sourceUrls.every((u) => u.startsWith("https://"))).map((b) => b.name)).toEqual([]);
  });

  it("knows a brand's file host from a database", () => {
    expect(kindOf("https://stormproducts.nyc3.cdn.digitaloceanspaces.com/x.pdf")).toBe("maker");
    expect(kindOf("https://www.bowwwl.com/x")).toBe("database");
    expect(kindOf(null)).toBe("unknown");
  });
});
