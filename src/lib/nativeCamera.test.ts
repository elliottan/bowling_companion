// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { cameraDenied, loadCamera } from "./nativeCamera";

describe("nativeCamera", () => {
  it("has no camera of its own off the iPhone app, so the tracer uses the system camera", async () => {
    expect(await loadCamera()).toBeNull();
  });

  it("tells a camera the bowler has not allowed from one that failed", () => {
    expect(cameraDenied(Object.assign(new Error("The camera is not allowed"), { code: "denied" }))).toBe(true);
    expect(cameraDenied(new Error("The recording failed"))).toBe(false);
    expect(cameraDenied(null)).toBe(false);
  });
});
