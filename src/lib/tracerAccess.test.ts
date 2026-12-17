// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { writeLabsOn } from "./labs";
import { readFreeTraceUsed, spendFreeTrace, tracerAccess } from "./tracerAccess";

describe("tracerAccess", () => {
  afterEach(() => localStorage.clear());
  const android = { Capacitor: { isNativePlatform: () => true, getPlatform: () => "android" } };
  const iphone = { Capacitor: { isNativePlatform: () => true, getPlatform: () => "ios" } };

  it("is open with Pro, on the web and in the iPhone app", () => {
    expect(tracerAccess(false)).toBe("open");
    expect(tracerAccess(false, iphone)).toBe("open");
  });

  it("gives a bowler without Pro one free trace, then locks", () => {
    expect(tracerAccess(true)).toBe("free");
    expect(readFreeTraceUsed()).toBe(false);
    spendFreeTrace();
    expect(readFreeTraceUsed()).toBe(true);
    expect(tracerAccess(true)).toBe("locked");
    expect(tracerAccess(true, iphone)).toBe("locked");
  });

  it("opens free on the owner's copy, with Labs on", () => {
    spendFreeTrace();
    writeLabsOn(true);
    expect(tracerAccess(true)).toBe("open");
  });

  it("is not in the Android app, Pro or not", () => {
    writeLabsOn(true);
    expect(tracerAccess(false, android)).toBe("hidden");
    expect(tracerAccess(true, android)).toBe("hidden");
  });
});
