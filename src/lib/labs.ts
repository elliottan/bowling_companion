/**
 * Labs: the owner's copy, hidden from everyone else. With it on, the shot
 * tracer opens free whatever Pro says (`tracerAccess`, ADR-282) and its
 * diagnostics switch shows in Settings. Turned on and off on this device by tapping the version
 * line at the foot of Settings `LABS_TAPS` times, and remembered here as the
 * theme is. Nothing in Labs touches a bowler's games.
 *
 * Never in the Android app: its Play listing ships without the shot tracer
 * (2026-12-17, the owner), so there the taps do nothing, a stored "on" reads
 * as off, and the tracer's address opens Settings.
 */

import { isAndroidApp } from "./platform";

const LABS_KEY = "labs";

/** Taps on the version line that turn Labs on or off. */
export const LABS_TAPS = 7;

/** Two taps further apart than this start the count again, milliseconds. */
export const LABS_TAP_GAP_MS = 1500;

/** Whether Labs can be turned on here at all: everywhere but the Android app. */
export function labsAllowed(scope: object = globalThis): boolean {
  return !isAndroidApp(scope);
}

export function readLabsOn(scope: object = globalThis): boolean {
  if (!labsAllowed(scope)) return false;
  try {
    return localStorage.getItem(LABS_KEY) === "on";
  } catch {
    return false;
  }
}

export function writeLabsOn(on: boolean): void {
  try {
    if (on) localStorage.setItem(LABS_KEY, "on");
    else localStorage.removeItem(LABS_KEY);
  } catch {
    // Private mode or storage blocked: it holds for this run only.
  }
}

/**
 * Counts taps on the version line: the next count after a tap at `now`, given
 * the count so far and when the last tap was. Returns whether this tap is the
 * one that toggles Labs, and the count to keep (back to 0 once it does).
 */
export function countLabsTap(count: number, lastAt: number, now: number): { count: number; toggle: boolean } {
  const next = now - lastAt > LABS_TAP_GAP_MS ? 1 : count + 1;
  return next >= LABS_TAPS ? { count: 0, toggle: true } : { count: next, toggle: false };
}

const TRACER_DIAGNOSTICS_KEY = "tracer-diagnostics";

/**
 * Whether the shot tracer shows its diagnostics: the timing line, the details
 * block and the pictures of what it saw, under every end screen. Off unless
 * turned on in Settings' Labs group, so a bowler sees the trace and its
 * readings and nothing written for tuning. Off wherever Labs is off.
 */
export function readTracerDiagnostics(scope: object = globalThis): boolean {
  if (!readLabsOn(scope)) return false;
  try {
    return localStorage.getItem(TRACER_DIAGNOSTICS_KEY) === "on";
  } catch {
    return false;
  }
}

export function writeTracerDiagnostics(on: boolean): void {
  try {
    if (on) localStorage.setItem(TRACER_DIAGNOSTICS_KEY, "on");
    else localStorage.removeItem(TRACER_DIAGNOSTICS_KEY);
  } catch {
    // Private mode or storage blocked: it holds for this run only.
  }
}
