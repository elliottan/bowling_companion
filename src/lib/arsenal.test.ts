import { describe, expect, it } from "vitest";
import type { Ball } from "../types/bowling";
import { activeBalls, copyDetails } from "./arsenal";

describe("activeBalls", () => {
  it("keeps the bag and leaves retired balls out, in order", () => {
    const balls = [{ id: 1 }, { id: 2, retired: true }, { id: 3, retired: false }];
    expect(activeBalls(balls).map((b) => b.id)).toEqual([1, 3]);
  });
});

describe("copyDetails", () => {
  const spec = (drillingAngle: number) => ({ drillingAngle, pinToPap: 4.5, valAngle: 35, symmetric: true, pinToCore: 0 });
  const phaze = (id: number, over: Partial<Ball> = {}): Ball => ({
    id,
    name: "Phaze II",
    is_spare_ball: false,
    catalog_ref_id: "storm-phaze-ii",
    weight: 15,
    ...over
  });
  const read = (balls: Ball[]) => Object.fromEntries(copyDetails(balls, "dual"));

  it("says nothing about a ball there is one of", () => {
    expect(read([phaze(1, { layout_spec: spec(50) }), phaze(2, { name: "Path", catalog_ref_id: "path" })])).toEqual({});
  });

  it("names the layout alone when only the layouts differ", () => {
    expect(read([phaze(1, { layout_spec: spec(50) }), phaze(2, { layout_spec: spec(70) })])).toEqual({
      1: "50\u00b0 x 4 1/2 x 35\u00b0",
      2: "70\u00b0 x 4 1/2 x 35\u00b0"
    });
  });

  it("names the weight alone when only the weights differ", () => {
    expect(read([phaze(1), phaze(2, { weight: 14 })])).toEqual({ 1: "15 lb", 2: "14 lb" });
  });

  it("names both when both differ, and only what a copy has", () => {
    expect(read([phaze(1, { layout_spec: spec(50) }), phaze(2, { weight: 14 })])).toEqual({
      1: "15 lb \u00b7 50\u00b0 x 4 1/2 x 35\u00b0",
      2: "14 lb"
    });
  });

  it("says nothing when the copies match in both", () => {
    expect(read([phaze(1, { layout_spec: spec(50) }), phaze(2, { layout_spec: spec(50) })])).toEqual({});
  });

  it("does not take one layout in two notations for two layouts", () => {
    expect(
      read([phaze(1, { layout_spec: spec(50) }), phaze(2, { layout_spec: { ...spec(50), system: "vls" } })])
    ).toEqual({});
  });

  it("knows a copy by its catalog ball after a rename, and a typed ball by its name", () => {
    expect(read([phaze(1), phaze(2, { name: "Phaze pin up", weight: 14 })])).toEqual({ 1: "15 lb", 2: "14 lb" });
    const typed = { catalog_ref_id: undefined };
    expect(
      read([phaze(1, { ...typed, layout: "Pin up" }), phaze(2, { ...typed, name: "phaze ii ", layout: "Pin down" })])
    ).toEqual({ 1: "Pin up", 2: "Pin down" });
  });
});
