// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { countLabsTap, LABS_TAP_GAP_MS, LABS_TAPS, labsAllowed, readLabsOn, readTracerDiagnostics, writeLabsOn, writeTracerDiagnostics } from "./labs";

describe("Labs", () => {
  afterEach(() => localStorage.clear());

  it("is off until turned on, and remembered", () => {
    expect(readLabsOn()).toBe(false);
    writeLabsOn(true);
    expect(readLabsOn()).toBe(true);
    writeLabsOn(false);
    expect(readLabsOn()).toBe(false);
  });

  it("toggles on the seventh quick tap and starts over after a pause", () => {
    let state = { count: 0, toggle: false };
    let at = -Infinity;
    for (let i = 1; i < LABS_TAPS; i++) {
      state = countLabsTap(state.count, at, i * 100);
      at = i * 100;
      expect(state.toggle).toBe(false);
    }
    expect(countLabsTap(state.count, at, at + 100)).toEqual({ count: 0, toggle: true });
    expect(countLabsTap(state.count, at, at + LABS_TAP_GAP_MS + 1)).toEqual({ count: 1, toggle: false });
  });

  it("is never on in the Android app, whose Play listing ships without the shot tracer", () => {
    const android = { Capacitor: { isNativePlatform: () => true, getPlatform: () => "android" } };
    const iphone = { Capacitor: { isNativePlatform: () => true, getPlatform: () => "ios" } };
    writeLabsOn(true);
    expect(labsAllowed(android)).toBe(false);
    expect(readLabsOn(android)).toBe(false);
    expect(labsAllowed(iphone)).toBe(true);
    expect(readLabsOn(iphone)).toBe(true);
    expect(labsAllowed({})).toBe(true);
  });

  it("keeps the tracer's diagnostics off until turned on, and off wherever Labs is off", () => {
    expect(readTracerDiagnostics()).toBe(false);
    writeTracerDiagnostics(true);
    // Labs off: a stored "on" reads as off.
    expect(readTracerDiagnostics()).toBe(false);
    writeLabsOn(true);
    expect(readTracerDiagnostics()).toBe(true);
    writeTracerDiagnostics(false);
    expect(readTracerDiagnostics()).toBe(false);
  });
});
