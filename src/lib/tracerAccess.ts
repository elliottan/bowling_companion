/**
 * Who may use the shot tracer (ADR-282). It is Pro, with one free trace for a
 * bowler without Pro to see what it does. The owner's copy opens it free with
 * Labs (seven taps on the version line, `labs.ts`). The Android app does not
 * have it yet: its first Play release ships without it.
 */

import { isAndroidApp } from "./platform";
import { readLabsOn } from "./labs";

export type TracerAccess =
  /** Not offered here at all: no row, and its address opens Settings. */
  | "hidden"
  /** Pro, or the owner's Labs: trace as often as you like. */
  | "open"
  /** No Pro, and the free trace not used yet. */
  | "free"
  /** No Pro, and the free trace used: the row opens the Pro page. */
  | "locked";

const FREE_USED_KEY = "tracer-free-used";

export function tracerAccess(proLocked: boolean, scope: object = globalThis): TracerAccess {
  if (isAndroidApp(scope)) return "hidden";
  if (!proLocked || readLabsOn(scope)) return "open";
  return readFreeTraceUsed() ? "locked" : "free";
}

export function readFreeTraceUsed(): boolean {
  try {
    return localStorage.getItem(FREE_USED_KEY) === "1";
  } catch {
    return false;
  }
}

/** Spends the free trace: called once a trace without Pro has a result to show. */
export function spendFreeTrace(): void {
  try {
    localStorage.setItem(FREE_USED_KEY, "1");
  } catch {
    // Storage blocked: the trace stays free for this run only.
  }
}
