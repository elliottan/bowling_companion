import { describe, expect, it } from "vitest";

import type { RawBall } from "../types.js";
import type { SpecField } from "./apply-brand-pages.js";
import { applyDistributor } from "./apply-distributors.js";

const DB = "https://www.bowwwl.com/ball";
const JP = "https://distributor.test/ball";
const row: RawBall = {
  brand: "Storm",
  name: "Test",
  releaseDate: null,
  coverstockRaw: "R2S Solid Reactive",
  factoryFinish: null,
  coreName: null,
  rg: 2.48,
  diff: 0.051,
  mbDiff: null,
  sourceUrls: [DB],
};
const page = { brand: "Storm", name: "Test", rg: 2.48, diff: 0.051, mbDiff: null, sourceUrl: JP };
const NONE = new Set<SpecField>();

describe("applyDistributor", () => {
  it("backs a number it agrees with, and keeps the database for the rest", () => {
    const { row: out, backed } = applyDistributor(row, page, NONE);
    expect([...backed]).toEqual(["rg", "diff"]);
    expect(out.sourceUrls).toEqual([DB, JP]);
  });

  it("drops the database once nothing rests on it", () => {
    const { row: out } = applyDistributor(row, page, new Set<SpecField>(["coverstockRaw"]));
    expect(out.sourceUrls).toEqual([JP]);
  });

  it("changes nothing when a number disagrees", () => {
    const result = applyDistributor(row, { ...page, rg: 2.54 }, NONE);
    expect(result.row).toBe(row);
    expect(result.conflict).toContain("2.54");
  });

  it("does not turn a symmetric ball into an asymmetric one", () => {
    const result = applyDistributor(row, { ...page, mbDiff: 0.015 }, NONE);
    expect(result.row).toBe(row);
    expect(result.conflict).toContain("mbDiff");
  });

  it("leaves a number the maker backs alone, whatever it says", () => {
    const known = new Set<SpecField>(["rg", "diff"]);
    expect(applyDistributor(row, { ...page, rg: 2.6 }, known)).toMatchObject({ row, conflict: null });
  });

  it("adds the weights the row has no numbers for", () => {
    const weights = [
      { weight: 16, rg: 2.48, diff: 0.051, mbDiff: null },
      { weight: 15, rg: 2.48, diff: 0.051, mbDiff: null },
    ];
    const mine = { ...row, weights: [weights[1]] };
    expect(applyDistributor(mine, { ...page, weights }, NONE).row.weights).toEqual(weights);
  });
});
