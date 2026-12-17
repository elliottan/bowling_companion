import { unthenable } from "./nativePlugin";
import { isIOSApp } from "./platform";

/**
 * The shot tracer's own camera in the iPhone app (ADR-283,
 * `ios/App/App/HeadpinCameraPlugin.swift`): portrait, 1080p at 60 frames a
 * second, H.264, focus and exposure held for the shot, an outline to line the
 * lane up with and a steadiness light. Everywhere else, and in an older build
 * without it, the tracer falls back to the system camera through a file input.
 */

/** The words on the camera's screen, in the bowler's language. */
export interface CameraStrings {
  lineUp: string;
  steady: string;
  unsteady: string;
  recording: string;
  cancel: string;
  record: string;
  stop: string;
}

export type CameraResult =
  | { cancelled: true }
  | { cancelled?: false; path: string; width: number; height: number; fps: number; duration: number };

export interface CameraPlugin {
  available(): Promise<{ available: boolean }>;
  record(options: { strings: CameraStrings; maxSeconds?: number }): Promise<CameraResult>;
}

/** The longest a shot is recorded for before the camera stops by itself, seconds. */
export const MAX_RECORD_SECONDS = 15;

let plugin: Promise<CameraPlugin | null> | null = null;

/**
 * The camera, where this build has one: the iPhone app whose native side
 * answers `available`. Null on the web, in the Android app, and in an iPhone
 * build from before the camera, whose bridge rejects the call.
 */
export function loadCamera(): Promise<CameraPlugin | null> {
  if (!isIOSApp()) return Promise.resolve(null);
  plugin ??= import("@capacitor/core")
    .then(({ registerPlugin }) => unthenable(registerPlugin<CameraPlugin>("HeadpinCamera")))
    .then(async (camera) => ((await camera.available()).available ? camera : null))
    .catch(() => null);
  return plugin;
}

/** Whether the camera refused because the bowler has not allowed it. */
export function cameraDenied(e: unknown): boolean {
  return typeof e === "object" && e !== null && (e as { code?: unknown }).code === "denied";
}

/**
 * The video the camera wrote, as a File for the tracer: read through the web
 * view's own address for the app's files.
 */
export async function recordedFile(path: string): Promise<File> {
  const { Capacitor } = await import("@capacitor/core");
  const response = await fetch(Capacitor.convertFileSrc(path));
  if (!response.ok) throw new Error(`the recording could not be read (${response.status})`);
  const blob = await response.blob();
  return new File([blob], path.split("/").pop() ?? "shot.mov", { type: blob.type || "video/quicktime" });
}
