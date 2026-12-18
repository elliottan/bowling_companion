import { describe, expect, it } from "vitest";
import { validateBackup } from "./backupValidation";
import type { BowlingBackup } from "../types/bowling";

const validBackup: BowlingBackup = {
  app: "bowling-companion",
  version: 1,
  exported_at: "2026-05-27T00:00:00.000Z",
  tables: {
    sessions: [{ id: 1, date: "2026-05-27", alley_name: "Test Lanes" }],
    games: [{ id: 1, session_id: 1, game_number: 1, lane_number: "4" }],
    frames: [
      {
        id: 1,
        game_id: 1,
        frame_number: 1,
        shots: [{ pins_standing: [] }],
        is_strike: true,
        is_spare: false
      }
    ]
  }
};

describe("validateBackup", () => {
  it("accepts a valid backup payload", () => {
    expect(validateBackup(validBackup).isValid).toBe(true);
  });

  // A lane on a different pattern from its session (ADR-278).
  it("accepts a game's lane patterns and refuses ones that name nothing", () => {
    const withLanes = (lane_pattern_ids: unknown) => ({
      ...validBackup,
      tables: {
        ...validBackup.tables,
        games: [{ id: 1, session_id: 1, game_number: 1, lanes: ["4", "5"], lane_pattern_ids }]
      }
    });
    expect(validateBackup(withLanes([null, 3])).isValid).toBe(true);
    expect(validateBackup(withLanes([3])).isValid).toBe(true);
    expect(validateBackup(withLanes(["3"])).isValid).toBe(false);
    expect(validateBackup(withLanes([1, 2, 3])).isValid).toBe(false);
    expect(validateBackup(withLanes(3)).isValid).toBe(false);
  });

  // A session can be started without naming the alley (ADR-080), so a file
  // carrying an empty one is a file this app wrote.
  it("accepts a session with no alley name", () => {
    const backup = {
      ...validBackup,
      tables: { ...validBackup.tables, sessions: [{ id: 1, date: "2026-05-27", alley_name: "" }] }
    };

    expect(validateBackup(backup).isValid).toBe(true);
  });

  it("rejects malformed app metadata", () => {
    const result = validateBackup({ ...validBackup, app: "other-app" });

    expect(result.isValid).toBe(false);
    expect(result.errors).toContain("That file is not a Headpin backup.");
  });

  it("still accepts the stored identifier under its original name", () => {
    // The rename to Headpin did NOT change the value written into the file,
    // because every backup already exported carries the old one. If this test
    // ever fails, someone has made every existing backup un-importable.
    expect(validateBackup({ ...validBackup, app: "bowling-companion" }).isValid).toBe(true);
  });

  it("rejects invalid pin arrays", () => {
    const result = validateBackup({
      ...validBackup,
      tables: {
        ...validBackup.tables,
        frames: [
          {
            ...validBackup.tables.frames[0],
            shots: [{ pins_standing: [1, 1, 12] }]
          }
        ]
      }
    });

    expect(result.isValid).toBe(false);
    expect(result.errors[0]).toContain("frames");
  });

  it("carries a shot's trace, and rejects a malformed one (ADR-285)", () => {
    const withTrace = (trace: unknown) =>
      validateBackup({
        ...validBackup,
        tables: {
          ...validBackup.tables,
          frames: [{ ...validBackup.tables.frames[0], shots: [{ pins_standing: [], trace }] }]
        }
      });
    expect(withTrace({ v: 1, points: [[4, 10], [6, 10.4]], from: 4, to: 6, rms: 0.2, speed: 16.8 }).isValid).toBe(true);
    const bad = withTrace({ v: 1, points: "4,10", from: 4, to: 6, rms: 0.2 });
    expect(bad.isValid).toBe(false);
    expect(bad.errors[0]).toContain("frames");
  });

  it("rejects a payload that is not an object at all", () => {
    const result = validateBackup("[]");

    expect(result.isValid).toBe(false);
    expect(result.errors).toEqual(["Backup must be a JSON object."]);
  });

  it("names every table that is not an array", () => {
    const result = validateBackup({ ...validBackup, tables: { sessions: {}, games: 3, frames: null } });

    expect(result.isValid).toBe(false);
    expect(result.errors).toEqual([
      "Backup table sessions must be an array.",
      "Backup table games must be an array.",
      "Backup table frames must be an array."
    ]);
  });

  it("accepts the optional tables a v1 file leaves out", () => {
    expect(validateBackup({ ...validBackup, tables: { ...validBackup.tables } }).isValid).toBe(true);
  });

  it("accepts the optional tables when they are filled in", () => {
    const result = validateBackup({
      ...validBackup,
      version: 3,
      tables: {
        ...validBackup.tables,
        balls: [{ id: 1, name: "Phaze II", is_spare_ball: false, layout: "45 x 4 x 35" }],
        oil_patterns: [{ id: 1, name: "Main Street", url: "https://kegel.net/main.pdf" }],
        spare_lines: [{ id: 1, pins: [10] }],
        lane_notes: [{ id: 1, alley: "Orchid Bowl", lane: "12", notes: "Tight" }],
        settings: [{ key: "handedness", value: "right" }]
      }
    });

    expect(result.errors).toEqual([]);
    expect(result.isValid).toBe(true);
  });

  // The URL is rendered as a link, so a file that smuggles in a script scheme
  // has to be refused at the door rather than on the click.
  it.each(["javascript:alert(1)", "data:text/html,<script>", "not a url", 12])(
    "rejects an oil pattern URL of %p",
    (url) => {
      const result = validateBackup({
        ...validBackup,
        tables: { ...validBackup.tables, oil_patterns: [{ name: "Bad", url }] }
      });

      expect(result.isValid).toBe(false);
      expect(result.errors[0]).toContain("oil_patterns");
    }
  );

  // A reverse pass ends before it starts and a buffer pass carries no oil.
  // Both are ordinary rows of a real sheet, and a restore has to take them.
  it("restores a reverse pass and a buffer pass", () => {
    const result = validateBackup({
      ...validBackup,
      tables: {
        ...validBackup.tables,
        oil_patterns: [{
          name: "Chromium",
          passes: [
            { direction: "reverse", start_distance: 28, end_distance: 20.4, left_board: 13, right_board: 27, loads: 3, microliters: 50 },
            { direction: "forward", start_distance: 35, end_distance: 42, left_board: 2, right_board: 38, loads: 0, microliters: 40 },
          ],
        }],
      }
    });

    expect(result.errors).toEqual([]);
    expect(result.isValid).toBe(true);
  });

  it("restores an oil pattern carrying its load table", () => {
    const result = validateBackup({
      ...validBackup,
      tables: {
        ...validBackup.tables,
        oil_patterns: [{
          id: 1,
          name: "Main Street",
          passes: [{
            direction: "forward", start_distance: 0, end_distance: 38,
            left_board: 5, right_board: 35, loads: 2, microliters: 30,
          }],
        }],
      }
    });

    expect(result.errors).toEqual([]);
    expect(result.isValid).toBe(true);
  });

  // One undrawable pass would put a pattern on the lane that was never laid,
  // and the bowler would read an exit point off it anyway.
  it.each([
    { direction: "sideways", start_distance: 0, end_distance: 38, left_board: 5, right_board: 35, loads: 2, microliters: 30 },
    { direction: "forward", start_distance: 38, end_distance: 38, left_board: 5, right_board: 35, loads: 0, microliters: 30 },
    { direction: "forward", start_distance: 0, end_distance: 38, left_board: 5, right_board: 44, loads: 2, microliters: 30 },
    { direction: "forward", start_distance: 0, end_distance: 38, left_board: 5, right_board: 35, loads: -2, microliters: 30 },
    { direction: "forward", start_distance: 0, end_distance: 38, left_board: 5, right_board: 35, loads: 2, microliters: "lots" },
  ])("rejects an undrawable pass %#", (pass) => {
    const result = validateBackup({
      ...validBackup,
      tables: { ...validBackup.tables, oil_patterns: [{ name: "Bent", passes: [pass] }] }
    });

    expect(result.isValid).toBe(false);
    expect(result.errors[0]).toContain("oil_patterns");
  });

  // Boardwalk V2 and Arsenic open with a drop at 0 to 0 ft (ADR-141). A catalog
  // pattern is a row in the bowler's own list, so a backup of it has to restore.
  it("restores a drop laid where the machine stands (ADR-141)", () => {
    const result = validateBackup({
      ...validBackup,
      tables: {
        ...validBackup.tables,
        oil_patterns: [{
          name: "Boardwalk V2",
          passes: [{ direction: "forward", start_distance: 0, end_distance: 0, left_board: 2, right_board: 38, loads: 1, microliters: 50 }],
        }],
      },
    });
    expect(result.errors).toEqual([]);
    expect(result.isValid).toBe(true);
  });

  it("carries a retired ball, and rejects a retired flag that is not a yes or no (ADR-133)", () => {
    const ok = validateBackup({
      ...validBackup,
      tables: { ...validBackup.tables, balls: [{ name: "Old Hammer", is_spare_ball: false, retired: true }] }
    });
    expect(ok.isValid).toBe(true);

    const bad = validateBackup({
      ...validBackup,
      tables: { ...validBackup.tables, balls: [{ name: "Old Hammer", is_spare_ball: false, retired: "yes" }] }
    });
    expect(bad.isValid).toBe(false);
  });

  it("rejects a ball with no name and a lane note with no lane", () => {
    const result = validateBackup({
      ...validBackup,
      tables: {
        ...validBackup.tables,
        balls: [{ name: "", is_spare_ball: false }],
        lane_notes: [{ alley: "Orchid Bowl", lane: "", notes: "" }]
      }
    });

    expect(result.isValid).toBe(false);
    expect(result.errors).toContain("Backup table balls has an invalid record at index 0.");
    expect(result.errors).toContain("Backup table lane_notes has an invalid record at index 0.");
  });

  it("rejects a spare line whose pins repeat, and a setting with no key", () => {
    const result = validateBackup({
      ...validBackup,
      tables: {
        ...validBackup.tables,
        spare_lines: [{ pins: [7, 7] }],
        settings: [{ key: "", value: "x" }]
      }
    });

    expect(result.isValid).toBe(false);
    expect(result.errors).toContain("Backup table spare_lines has an invalid record at index 0.");
    expect(result.errors).toContain("Backup table settings has an invalid record at index 0.");
  });

  it("sends a newer backup to the update, not to another file", () => {
    const result = validateBackup({ ...validBackup, version: 4 });

    expect(result.isValid).toBe(false);
    expect(result.errors).toContain(
      "This backup was made by a newer Headpin. Update the app, then try again."
    );
  });

  it("keeps the plain message for a version that is not a newer number", () => {
    for (const version of [0, "3", null, undefined]) {
      const result = validateBackup({ ...validBackup, version });

      expect(result.isValid).toBe(false);
      expect(result.errors).toContain("Backup version must be 1, 2, or 3.");
    }
  });
});
