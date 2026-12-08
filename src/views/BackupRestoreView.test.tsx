import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BackupRestoreView } from "./BackupRestoreView";
import { db } from "../db/bowlingDb";
import { createBackup } from "../services/backupRepository";
import { createSession } from "../services/bowlingRepository";

/** A backup file holding one session, ready to drop on the input. */
async function backupFileWith(alley: string): Promise<File> {
  await createSession({ date: "2026-05-27", alley_name: alley });
  const backup = await createBackup();
  await db.sessions.clear();
  return new File([JSON.stringify(backup)], "headpin.json", { type: "application/json" });
}

/** Past the copy step, once the copy it opens with has been saved. */
// Reading the backup and comparing it with the local data runs on fake IndexedDB; on a loaded CI runner it has taken past the 1 s default.
const GATE_MS = 5000;
// A test waits on the copy step and then on the gate, each up to GATE_MS, after
// writing to the database. The 5 s default would cut it off before either wait
// could run out, so a slow run failed as a timeout, not as a missing gate.
const TEST_MS = 3 * GATE_MS;

async function continuePastCopy() {
  const next = await screen.findByRole("button", { name: "Continue" }, { timeout: GATE_MS });
  await waitFor(() => expect(next).toBeEnabled());
  fireEvent.click(next);
}

describe("BackupRestoreView", { timeout: TEST_MS }, () => {
  beforeEach(async () => {
    URL.createObjectURL = () => "blob:stub";
    URL.revokeObjectURL = () => {};
    await db.delete();
    await db.open();
  });

  it("refuses a file that is not a backup, in the app's own words", async () => {
    render(<BackupRestoreView />);

    fireEvent.change(document.querySelector('input[type="file"]')!, {
      target: { files: [new File(["not json at all"], "photo.json", { type: "application/json" })] }
    });

    expect(await screen.findByText("That file is not a Headpin backup.")).toBeInTheDocument();
  });

  /**
   * Import destroys every local row and there is no server copy behind it, so
   * the popup opens by saving a copy and moves on only when Continue is
   * pressed (ADR-274). The confirm is then one red button, with no typed word.
   */
  it("saves a copy as the popup opens, and confirms only after Continue", async () => {
    const downloads: string[] = [];
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement
    ) {
      downloads.push(this.download);
    });
    const file = await backupFileWith("Imported Lanes");
    await createSession({ date: "2026-05-27", alley_name: "Local Lanes" });

    render(<BackupRestoreView />);
    fireEvent.change(document.querySelector('input[type="file"]')!, { target: { files: [file] } });

    expect(await screen.findByText("Save a copy first")).toBeInTheDocument();
    await waitFor(() => expect(downloads).toHaveLength(1));
    expect(downloads[0]).toMatch(/^pre-import-headpin-/);
    expect(screen.queryByText("Replace all data?")).not.toBeInTheDocument();

    // A web download reports done before the bowler has kept it, so the popup
    // claims nothing about it, and the button reads the same either way
    // (ADR-276). Saving again is the bowler's to ask for.
    expect(screen.queryByText(/A copy is/)).toBeNull();
    const again = screen.getByRole("button", { name: "Save a copy" });
    await waitFor(() => expect(again).toBeEnabled());
    fireEvent.click(again);
    await waitFor(() => expect(downloads).toHaveLength(2));

    await continuePastCopy();
    const gate = (await screen.findByText("Replace all data?", {}, { timeout: GATE_MS })).closest(
      "[role=dialog]"
    ) as HTMLElement;
    expect(within(gate).queryByRole("textbox")).toBeNull();
    expect(within(gate).getByRole("button", { name: /Replace everything/ })).toBeEnabled();
    expect(await db.sessions.count()).toBe(1);
    click.mockRestore();
  });

  it("says what is about to be lost, in counts", async () => {
    const file = await backupFileWith("Imported Lanes");
    await createSession({ date: "2026-05-27", alley_name: "Local Lanes" });
    await createSession({ date: "2026-05-28", alley_name: "Local Lanes" });

    render(<BackupRestoreView />);
    fireEvent.change(document.querySelector('input[type="file"]')!, { target: { files: [file] } });
    await continuePastCopy();

    // Two on the device against one in the file: the shortfall is said out loud.
    // The copy step leaves and the gate comes in over two transitions: under a
    // loaded CI run that took longer than the default second.
    expect(await screen.findByText(/You would lose/, {}, { timeout: GATE_MS })).toHaveTextContent("1 session");
  });

  it("takes no for an answer and writes nothing", async () => {
    const file = await backupFileWith("Imported Lanes");
    await createSession({ date: "2026-05-27", alley_name: "Local Lanes" });

    render(<BackupRestoreView />);
    fireEvent.change(document.querySelector('input[type="file"]')!, { target: { files: [file] } });
    await continuePastCopy();

    const gate = (await screen.findByText("Replace all data?", {}, { timeout: GATE_MS })).closest(
      "[role=dialog]"
    ) as HTMLElement;
    fireEvent.click(within(gate).getByRole("button", { name: "Cancel" }));

    await waitFor(() => expect(screen.queryByText("Replace all data?")).not.toBeInTheDocument());
    expect(await db.sessions.count()).toBe(1);
    expect((await db.sessions.toArray())[0].alley_name).toBe("Local Lanes");
  });

  it("offers a backup and a restore, without naming a file format", () => {
    render(<BackupRestoreView />);

    expect(screen.getByRole("button", { name: "Save a backup" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Restore a backup" })).toBeInTheDocument();
    expect(screen.queryByText(/JSON/)).not.toBeInTheDocument();
  });
});

// The view reads `navigator.storage`, which jsdom does not implement.
vi.stubGlobal("navigator", navigator);

describe("BackupRestoreView's storage warning", () => {
  beforeEach(() => {
    Object.defineProperty(navigator, "storage", {
      configurable: true,
      value: { persisted: () => Promise.resolve(false), persist: () => Promise.resolve(false) }
    });
  });
  afterEach(() => {
    Reflect.deleteProperty(navigator, "storage");
    Reflect.deleteProperty(globalThis, "Capacitor");
  });

  it("warns a browser tab that its scores may be cleared", async () => {
    render(<BackupRestoreView />);
    expect(await screen.findByText(/This browser may clear your scores/)).toBeInTheDocument();
  });

  // The app's database is its own data, and "install the app" is advice to
  // someone already in it (ADR-155).
  it("says nothing about a browser in the store app", async () => {
    Object.assign(globalThis, { Capacitor: { isNativePlatform: () => true } });
    render(<BackupRestoreView />);
    await screen.findByText(/A backup is one file/);
    await new Promise((r) => setTimeout(r, 0));
    expect(screen.queryByText(/This browser/)).toBeNull();
  });
});
