import { describe, expect, it } from "vitest";

import type { RawBall } from "../types.js";
import { applyReading, cleanCore, coreFor, coverDiffers, finishDiffers, isRounding, mergeReadings } from "./apply-brand-pages.js";

const DB = "https://database.test/ball";
const MAKER = "https://maker.test/ball";

const row: RawBall = {
  brand: "Hammer",
  name: "Web",
  releaseDate: "2018-09",
  coverstockRaw: "Semtex Solid Reactive",
  factoryFinish: "500, 2000 Abralon",
  coreName: "Spheroid",
  rg: 2.501,
  diff: 0.046,
  mbDiff: null,
  sourceUrls: [DB],
  weights: [
    { weight: 15, rg: 2.501, diff: 0.046, mbDiff: null },
    { weight: 14, rg: 2.52, diff: 0.044, mbDiff: null },
  ],
};
const page = {
  brand: "Hammer" as const,
  name: "Web",
  releaseDate: null,
  coverstockRaw: null,
  factoryFinish: null,
  coreName: null,
  rg: null,
  diff: null,
  mbDiff: null,
  sourceUrls: [MAKER],
  productUrl: MAKER,
};

describe("applyReading", () => {
  it("takes a printed release date from another year, and writes the id down first", () => {
    const { row: out, backed } = applyReading(row, { ...page, releaseDate: "2016-10-04", readAt: { releaseDate: MAKER } });
    expect(out.releaseDate).toBe("2016-10-04");
    expect(out.id).toBe("hammer-web-2018");
    expect(backed.has("releaseDate")).toBe(true);
  });

  it("does not trust the day a shop page went up over the row's year", () => {
    const { row: out, backed } = applyReading(row, { ...page, releaseDate: "2021-05-20" });
    expect(out.releaseDate).toBe("2018-09");
    expect(out.id).toBeUndefined();
    expect(backed.has("releaseDate")).toBe(false);
  });

  it("takes a printed month over a day in another month, and keeps a day inside it", () => {
    const had = { ...row, releaseDate: "2006-05-20" };
    const seen = (releaseDate: string) => applyReading(had, { ...page, releaseDate, readAt: { releaseDate: MAKER } }).row;
    expect(seen("2006-07").releaseDate).toBe("2006-07");
    expect(seen("2006-05").releaseDate).toBe("2006-05-20");
  });

  it("drops a mass bias that belonged to another ball's numbers", () => {
    const wrong = { ...row, rg: 2.47, diff: 0.035, mbDiff: 0.014 };
    const table = [{ weight: 15, rg: 2.59, diff: 0.027, mbDiff: null }];
    const { row: out } = applyReading(wrong, { ...page, rg: 2.59, diff: 0.027, weights: table });
    expect(out.mbDiff).toBeNull();
    // The same silence changes nothing when the other numbers agree.
    const kept = applyReading({ ...row, mbDiff: 0.014 }, { ...page, rg: 2.501, diff: 0.046, weights: [{ weight: 15, rg: 2.501, diff: 0.046, mbDiff: null }] });
    expect(kept.row.mbDiff).toBe(0.014);
  });

  it("takes the maker's number and drops the weights that belonged to the old one", () => {
    const { row: out, corrected } = applyReading(row, { ...page, diff: 0.056 });
    expect(out.diff).toBe(0.056);
    expect(out.weights).toBeUndefined();
    expect(corrected).toEqual(["diff 0.046 to 0.056"]);
  });

  it("does not trade a number for its rounding", () => {
    const { row: out, corrected } = applyReading(row, { ...page, rg: 2.5 });
    expect(out.rg).toBe(2.501);
    expect(corrected).toEqual([]);
    expect(out.weights).toHaveLength(2);
  });

  it("does not take a mass bias of .001 from a symmetric ball", () => {
    expect(applyReading(row, { ...page, mbDiff: 0.001 }).row.mbDiff).toBeNull();
  });

  it("keeps the old source only while a field still rests on it", () => {
    expect(applyReading(row, page).row.sourceUrls).toEqual([MAKER, DB]);
    const full = {
      ...page,
      releaseDate: "2018-09-18",
      coverstockRaw: "Semtex Solid Reactive",
      factoryFinish: "500, 2000 Abralon",
      coreName: "Spheroid Core",
      rg: 2.501,
      diff: 0.046,
      weights: row.weights,
    };
    const { row: out } = applyReading(row, full);
    expect(out.sourceUrls).toEqual([MAKER]);
    expect(out.releaseDate).toBe("2018-09-18");
    expect(out.coreName).toBe("Spheroid");
  });

  it("leaves a date from another year alone, since the id is made from it", () => {
    expect(applyReading(row, { ...page, releaseDate: "2020-01-01" }).row.releaseDate).toBe("2018-09");
  });
});

describe("what counts as different", () => {
  it("numbers", () => {
    expect(isRounding(2.557, 2.55)).toBe(true);
    expect(isRounding(2.557, 2.56)).toBe(true);
    expect(isRounding(2.557, 2.555)).toBe(false);
  });

  it("covers", () => {
    expect(coverDiffers("AR300 Solid Reactive", "AR300 Solid")).toBe(false);
    expect(coverDiffers("Semtex Solid", "Semtex Pearl")).toBe(true);
    expect(coverDiffers("Cohesion Solid Reactive", "HK22 - Cohesion Solid Reactive")).toBe(true);
  });

  it("finishes", () => {
    expect(finishDiffers("500/2000 Abralon", "500, 2,000 Siaair")).toBe(false);
    expect(finishDiffers("500/2000 Abralon", "500, 1000 Siaair")).toBe(true);
    expect(finishDiffers("500/2000 Abralon", "Factory")).toBe(false);
  });

  it("cores", () => {
    expect(cleanCore("Hammer", "Hammer Gas Mask Core (Asymmetric)")).toBe("Gas Mask");
    expect(cleanCore("Track", "I-Core (Dual Density)")).toBe("I-Core");
    expect(cleanCore("Track", "Core 2 Technology")).toBe("Core 2");
    expect(cleanCore("DV8", "Low RG Asymmetric")).toBeNull();
    expect(coreFor("Resurgence (2007 - 2019)", "Resurgence")).toBe("Resurgence");
    expect(coreFor("Spheroid", "Gas Mask")).toBe("Gas Mask");
  });
});

describe("mergeReadings", () => {
  const OLD = "https://web.archive.org/web/2016/https://maker.test/ball";
  const first = { ...page, coverstockRaw: "Semtex Solid" };
  const second = { ...page, coverstockRaw: "Other", coreName: "Spheroid", rg: 2.5, diff: 0.046, sourceUrls: [OLD] };

  it("fills what the first page leaves out, and says where from", () => {
    const out = mergeReadings(first, second);
    expect(out).toMatchObject({ coverstockRaw: "Semtex Solid", coreName: "Spheroid", rg: 2.5, diff: 0.046 });
    expect(out.readAt).toMatchObject({ coreName: OLD, rg: OLD });
    expect(out.sourceUrls).toEqual([MAKER, OLD]);
  });

  it("never mixes one page's RG with another's differential", () => {
    const out = mergeReadings({ ...first, rg: 2.49 }, second);
    expect(out.rg).toBe(2.49);
    expect(out.diff).toBeNull();
  });

  it("does not cite a page it took nothing from", () => {
    expect(mergeReadings(second, { ...page, sourceUrls: [MAKER] }).sourceUrls).toEqual([OLD]);
  });
});
