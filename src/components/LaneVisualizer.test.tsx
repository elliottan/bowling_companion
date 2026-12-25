import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { HandednessContext } from "../lib/handednessContext";
import { ProAccessContext } from "../lib/useProAccess";
import { ProOfferContext } from "../lib/proOffer";
import { DriftModelContext } from "../lib/driftModelContext";
import { DEFAULT_DRIFT_MODEL } from "../lib/driftModel";
import { OilPatternContext } from "../lib/oilPatternContext";
import { getOilPatterns } from "../services/ballRepository";
import type { LineSpec, OilPattern } from "../types/bowling";

// Defaults to no saved patterns, so every other test in this file behaves as it
// did: the picker only appears where there is something to pick.
vi.mock("../services/ballRepository", () => ({
  getOilPatterns: vi.fn(() => Promise.resolve([])),
}));
const listPatterns = vi.mocked(getOilPatterns);
import { LaneVisualizer } from "./LaneVisualizer";
import { boardToX, feetToY, xToBoard } from "../lib/laneGeometry";

function renderViz(props: Partial<React.ComponentProps<typeof LaneVisualizer>> = {}) {
  return render(
    <HandednessContext.Provider value="right">
      <LaneVisualizer line={{ laydown: 18, target: 10, breakpoint: 6 }} onClose={() => {}} {...props} />
    </HandednessContext.Provider>
  );
}

describe("LaneVisualizer", () => {
  it("renders a dialog with the lane surface and a close button", () => {
    renderViz();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByLabelText(/close/i)).toBeInTheDocument();
    expect(document.querySelector('[data-role="ball-path"]')).not.toBeNull();
  });

  it("starts in the bowler view and exposes a Top-down toggle", () => {
    renderViz();
    const stage = document.querySelector('[data-role="tilt-stage"]') as HTMLElement;
    expect(stage.style.transform).toContain("rotateX");
    expect(screen.getByRole("button", { name: /top-down/i })).toBeInTheDocument();
  });

  it("close button fires onClose", () => {
    const onClose = vi.fn();
    renderViz({ onClose });
    fireEvent.click(screen.getByLabelText(/close/i));
    expect(onClose).toHaveBeenCalled();
  });
});

describe("LaneVisualizer editing", () => {
  it("renders a draggable handle per peg, including the breakpoint (ADR-026)", () => {
    const onChange = vi.fn();
    render(
      <HandednessContext.Provider value="right">
        <LaneVisualizer line={{ laydown: 18, target: 10, breakpoint: 6 }} onClose={() => {}} onChange={onChange} />
      </HandednessContext.Provider>
    );
    const keys = [...document.querySelectorAll('[data-role="handle"]')].map((c) => c.getAttribute("data-key"));
    expect(keys).toEqual(["laydown", "target", "breakpoint", "final"]);
  });

  it("spare mode has a draggable breakpoint handle too (ADR-026)", () => {
    const onChange = vi.fn();
    render(
      <HandednessContext.Provider value="right">
        <LaneVisualizer line={{ laydown: 18, target: 10 }} leave={[10]} spare onClose={() => {}} onChange={onChange} />
      </HandednessContext.Provider>
    );
    const keys = [...document.querySelectorAll('[data-role="handle"]')].map((c) => c.getAttribute("data-key"));
    expect(keys).toContain("breakpoint");
  });

  /**
   * A saved spare line hands the scorer stance and target only. The spare seed
   * used to drop the laydown on the leave's aim board (3 for the 10), and the
   * scorer derived the stance back from it, so opening the lane view turned a
   * 10-pin line standing on 31 into one standing on 1.
   */
  it.each(["right", "left"] as const)(
    "seeds a spare line's laydown from its stance, not from the aim board (%s)",
    (hand) => {
      const onChange = vi.fn();
      render(
        <HandednessContext.Provider value={hand}>
          <DriftModelContext.Provider value={DEFAULT_DRIFT_MODEL}>
            <LaneVisualizer
              line={{ stance: 31, target: 22 }}
              leave={[10]}
              spare
              onClose={() => {}}
              onChange={onChange}
            />
          </DriftModelContext.Provider>
        </HandednessContext.Provider>
      );
      expect(onChange).toHaveBeenCalled();
      const seeded = onChange.mock.calls[0][0] as LineSpec;
      expect(seeded.stance).toBe(31);
      expect(seeded.target).toBe(22);
      expect(seeded.laydown).toBeGreaterThan(20);
      expect(seeded.final_board).toBeDefined();
    }
  );

  it.each([
    [[10], 25.5, "4"],
    [[6], 24, "9"],
    [[1, 5], 25.5, "17.5"] // a pocket leave is thrown on the strike line
  ] as const)("ends a spare line that is only shown at its leave: %j (ADR-291)", (leave, laydown, board) => {
    render(
      <HandednessContext.Provider value="right">
        <LaneVisualizer
          line={{ stance: 36, laydown, target: 20 }}
          leave={[...leave]}
          spare
          onClose={() => {}}
        />
      </HandednessContext.Provider>
    );
    expect(screen.getByText(`Final ${board}`)).toBeInTheDocument();
  });

  it("hook sliders are the same pair in strike and spare mode (ADR-026)", () => {
    const onChange = vi.fn();
    const { unmount } = render(
      <HandednessContext.Provider value="right">
        <LaneVisualizer line={{ laydown: 18, target: 10, breakpoint: 6 }} onClose={() => {}} onChange={onChange} />
      </HandednessContext.Provider>
    );
    fireEvent.click(screen.getByLabelText(/lane options/i));
    expect(screen.getByText(/hook start/i)).toBeInTheDocument();
    expect(screen.getByText(/hook length/i)).toBeInTheDocument();
    expect(screen.queryByText(/breakpoint distance/i)).toBeNull();
    unmount();
    render(
      <HandednessContext.Provider value="right">
        <LaneVisualizer line={{ laydown: 18, target: 10 }} leave={[10]} spare onClose={() => {}} onChange={onChange} />
      </HandednessContext.Provider>
    );
    fireEvent.click(screen.getByLabelText(/lane options/i));
    expect(screen.getByText(/hook start/i)).toBeInTheDocument();
    expect(screen.getByText(/hook length/i)).toBeInTheDocument();
  });

  it("renders no handles in read-only mode (no onChange)", () => {
    render(
      <HandednessContext.Provider value="right">
        <LaneVisualizer line={{ laydown: 18, target: 10, breakpoint: 6 }} onClose={() => {}} />
      </HandednessContext.Provider>
    );
    expect(document.querySelectorAll('[data-role="handle"]').length).toBe(0);
  });

  it("computes board from x via the geometry inverse", () => {
    const x = boardToX(12, "right");
    expect(Math.round(xToBoard(x, "right"))).toBe(12);
    expect(feetToY(15)).toBeGreaterThan(0);
  });

  it("stays top-down after a handle drag, no tilt restore (ADR-025)", () => {
    (Element.prototype as unknown as { setPointerCapture?: () => void }).setPointerCapture ??= () => {};
    const onChange = vi.fn();
    render(
      <HandednessContext.Provider value="right">
        <LaneVisualizer line={{ laydown: 18, target: 10, breakpoint: 6 }} onClose={() => {}} onChange={onChange} />
      </HandednessContext.Provider>
    );
    const handle = document.querySelector('[data-role="handle"][data-key="target"]')!;
    // A real drag (past the tap deadzone), a bare tap toggles a lock instead
    // and deliberately leaves the camera alone (ADR-028).
    fireEvent.pointerDown(handle, { clientX: 0, clientY: 0 });
    // jsdom has no PointerEvent, a MouseEvent with the pointermove type keeps
    // `buttons` intact so the drag guard sees a held button.
    fireEvent(handle, new MouseEvent("pointermove", { bubbles: true, buttons: 1, clientX: 12, clientY: 0 }));
    fireEvent.pointerUp(handle);
    const stage = document.querySelector('[data-role="tilt-stage"]') as HTMLElement;
    expect(stage.style.transform).toContain("rotateX(0deg)");
    // The drag did not toggle a lock.
    expect(handle.getAttribute("data-locked")).toBe("false");
  });

  it("a peg tap keeps the bowler-view tilt (only a drag snaps flat, ADR-028)", () => {
    (Element.prototype as unknown as { setPointerCapture?: () => void }).setPointerCapture ??= () => {};
    const onChange = vi.fn();
    render(
      <HandednessContext.Provider value="right">
        <LaneVisualizer line={{ laydown: 18, target: 10, breakpoint: 6 }} onClose={() => {}} onChange={onChange} />
      </HandednessContext.Provider>
    );
    const handle = document.querySelector('[data-role="handle"][data-key="target"]')!;
    fireEvent.pointerDown(handle, { clientX: 0, clientY: 0 });
    fireEvent.pointerUp(handle);
    const stage = document.querySelector('[data-role="tilt-stage"]') as HTMLElement;
    expect(stage.style.transform).toContain("rotateX(45deg)");
    expect(handle.getAttribute("data-locked")).toBe("true");
  });

  it("shows a Pocket chip when the strike final is off the pocket, snapping it back", () => {
    const onChange = vi.fn();
    render(
      <HandednessContext.Provider value="right">
        <LaneVisualizer line={{ laydown: 18, target: 10, breakpoint: 6, final_board: 12 }} onClose={() => {}} onChange={onChange} />
      </HandednessContext.Provider>
    );
    fireEvent.click(screen.getByRole("button", { name: /pocket/i }));
    expect(onChange.mock.lastCall![0].final_board).toBe(17.5);
  });

  it("lateral arrows are screen-spatial: ◀ raises the board for a right-hander", () => {
    const onChange = vi.fn();
    render(
      <HandednessContext.Provider value="right">
        <LaneVisualizer line={{ laydown: 18, target: 10, breakpoint: 6 }} onClose={() => {}} onChange={onChange} />
      </HandednessContext.Provider>
    );
    fireEvent.click(screen.getByLabelText("Target left"));
    expect(onChange.mock.lastCall![0].target).toBe(10.5);
  });

  it("strike mode seeds a missing laydown from stance via the drift model (ADR-030)", () => {
    const onChange = vi.fn();
    render(
      <HandednessContext.Provider value="right">
        <DriftModelContext.Provider value={DEFAULT_DRIFT_MODEL}>
          <LaneVisualizer line={{ stance: 20, target: 10, breakpoint: 6 }} onClose={() => {}} onChange={onChange} />
        </DriftModelContext.Provider>
      </HandednessContext.Provider>
    );
    expect(onChange).toHaveBeenCalled();
    expect(onChange.mock.calls[0][0]).toMatchObject({ stance: 20, laydown: 14 });
  });

  it("tapping a peg toggles a hard lock (ADR-028)", () => {
    (Element.prototype as unknown as { setPointerCapture?: () => void }).setPointerCapture ??= () => {};
    const onChange = vi.fn();
    render(
      <HandednessContext.Provider value="right">
        <LaneVisualizer line={{ laydown: 18, target: 10, breakpoint: 6 }} onClose={() => {}} onChange={onChange} />
      </HandednessContext.Provider>
    );
    const handle = document.querySelector('[data-role="handle"][data-key="target"]')!;
    fireEvent.pointerDown(handle);
    fireEvent.pointerUp(handle);
    expect(handle.getAttribute("data-locked")).toBe("true");
    // Locked ⇒ its stepper is read-only (tapping it releases the peg instead of
    // typing) and edits that would move it are rejected.
    expect((screen.getByLabelText("Target") as HTMLInputElement).readOnly).toBe(true);
    fireEvent.pointerDown(handle);
    fireEvent.pointerUp(handle);
    expect(handle.getAttribute("data-locked")).toBe("false");
  });

  it("opens with defaultLocks applied and releases a peg when its stepper is tapped (ADR-032)", () => {
    (Element.prototype as unknown as { setPointerCapture?: () => void }).setPointerCapture ??= () => {};
    render(
      <HandednessContext.Provider value="right">
        <LaneVisualizer
          line={{ slide: 24, laydown: 18, target: 10, breakpoint: 6 }}
          onClose={() => {}}
          onChange={vi.fn()}
          defaultLocks={["laydown", "target"]}
        />
      </HandednessContext.Provider>
    );

    const target = screen.getByLabelText("Target") as HTMLInputElement;
    const laydown = screen.getByLabelText("Laydown") as HTMLInputElement;
    expect(target.readOnly).toBe(true);
    expect(laydown.readOnly).toBe(true);
    // Final stays free, otherwise nothing could be dragged.
    expect((screen.getByLabelText("Final") as HTMLInputElement).readOnly).toBe(false);

    fireEvent.focus(target);
    expect((screen.getByLabelText("Target") as HTMLInputElement).readOnly).toBe(false);
  });

  it("draws the slide tick from an actual line's own slide board (ADR-032)", () => {
    const { container } = render(
      <HandednessContext.Provider value="right">
        <DriftModelContext.Provider value={DEFAULT_DRIFT_MODEL}>
          <LaneVisualizer
            line={{ slide: 24, laydown: 18, target: 10, breakpoint: 6 }}
            onClose={() => {}}
            onChange={vi.fn()}
          />
        </DriftModelContext.Provider>
      </HandednessContext.Provider>
    );
    const tick = container.querySelector('[data-role="slide-tick"] circle');
    expect(tick).not.toBeNull();
    expect(Number(tick!.getAttribute("cx"))).toBeCloseTo(boardToX(24, "right"), 5);
  });
});

describe("LaneVisualizer oil pattern", () => {
  const pattern: OilPattern = {
    id: 1,
    name: "Main Street",
    passes: [
      { direction: "forward", start_distance: 0, end_distance: 39, left_board: 5, right_board: 35, loads: 2, microliters: 20 },
      { direction: "forward", start_distance: 0, end_distance: 25, left_board: 15, right_board: 25, loads: 2, microliters: 20 },
    ],
  };

  function renderWithPattern(value: OilPattern | null) {
    return render(
      <HandednessContext.Provider value="right">
        <OilPatternContext.Provider value={value}>
          <LaneVisualizer line={{ laydown: 18, target: 10, breakpoint: 6 }} onClose={() => {}} />
        </OilPatternContext.Provider>
      </HandednessContext.Provider>
    );
  }

  it("draws the session's pattern on the lane", () => {
    const { container } = renderWithPattern(pattern);
    expect(container.querySelectorAll('[data-role="oil-band"]').length).toBeGreaterThan(1);
    expect(container.querySelector('[data-role="oil-exit"]')).not.toBeNull();
  });

  it("draws nothing extra when the session names no pattern", () => {
    const { container } = renderWithPattern(null);
    expect(container.querySelector('[data-role="oil-film"]')).toBeNull();
    expect(screen.queryByLabelText(/lane options/i)).toBeNull();
  });

  it("reads the pattern out, and draws it with no switch to hide it (ADR-199)", () => {
    const { container } = renderWithPattern(pattern);
    fireEvent.click(screen.getByLabelText(/lane options/i));
    // One readout line, so the name and the numbers it belongs to stay together.
    expect(screen.getByText(/Main Street/).textContent).toMatch(/39 ft · 1\.68 mL · 3\.3:1/);
    // A chosen pattern is drawn; clearing it is how the oil goes.
    expect(screen.queryByRole("switch", { name: /oil/i })).toBeNull();
    expect(container.querySelector('[data-role="oil-film"]')).not.toBeNull();
  });

  it("shows the hook sliders without Pro, under a lock, and moves nothing (ADR-199)", () => {
    const onChange = vi.fn();
    render(
      <ProAccessContext.Provider value={{ locked: true, appStoreUrl: "https://apps.apple.com/app/id1" }}>
        <HandednessContext.Provider value="right">
          <LaneVisualizer
            line={{ laydown: 18, target: 10, breakpoint: 6 }}
            editLocked
            onClose={() => {}}
          />
        </HandednessContext.Provider>
      </ProAccessContext.Provider>
    );
    fireEvent.click(screen.getByLabelText(/lane options/i));
    expect(screen.getByText(/hook shape/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Changing the hook shape/ })).toBeInTheDocument();
    // One lock per slider, on its thumb (ADR-209).
    expect(document.querySelectorAll("[data-slider-lock]")).toHaveLength(2);
    const slider = screen.getAllByRole("slider", { hidden: true })[0];
    fireEvent.change(slider, { target: { value: "40" } });
    expect(onChange).not.toHaveBeenCalled();
  });

  it("offers no hook sliders on a read-only line", () => {
    renderWithPattern(pattern);
    fireEvent.click(screen.getByLabelText(/lane options/i));
    expect(screen.queryByText(/hook shape/i)).toBeNull();
  });
});

// The sandbox has no session to inherit a pattern from, so the visualizer lets
// you choose one there. A session still names its own, and that is not the
// visualizer's to override.
describe("LaneVisualizer pattern picker", () => {
  const saved: OilPattern = {
    id: 7,
    name: "Chromium 6742",
    passes: [
      { direction: "forward", left_board: 5, right_board: 35, loads: 2, microliters: 20, start_distance: 0, end_distance: 39 },
    ],
  };

  beforeEach(() => {
    listPatterns.mockClear();
    listPatterns.mockResolvedValue([saved]);
  });

  function renderSandbox(value: OilPattern | null = null) {
    return render(
      <HandednessContext.Provider value="right">
        <OilPatternContext.Provider value={value}>
          <LaneVisualizer line={{ laydown: 18, target: 10, breakpoint: 6 }} onClose={() => {}} />
        </OilPatternContext.Provider>
      </HandednessContext.Provider>
    );
  }

  it("offers the patterns you have saved when no session names one", async () => {
    renderSandbox();
    await waitFor(() => expect(listPatterns).toHaveBeenCalled());
    fireEvent.click(screen.getByLabelText(/lane options/i));
    expect(await screen.findByRole("combobox", { name: /oil pattern/i })).toBeInTheDocument();
  });

  it("draws the pattern once one is chosen", async () => {
    const { container } = renderSandbox();
    await waitFor(() => expect(listPatterns).toHaveBeenCalled());
    fireEvent.click(screen.getByLabelText(/lane options/i));
    const field = await screen.findByRole("combobox", { name: /oil pattern/i });
    fireEvent.focus(field);
    fireEvent.change(field, { target: { value: "chrom" } });
    fireEvent.click(await screen.findByRole("button", { name: /Chromium 6742/ }));
    await waitFor(() =>
      expect(container.querySelector('[data-role="oil-film"]')).not.toBeNull()
    );
  });

  it("puts the breakpoint 2 ft past the pattern length once one is chosen (ADR-212)", async () => {
    const onChange = vi.fn();
    render(
      <HandednessContext.Provider value="right">
        <LaneVisualizer
          line={{ laydown: 20, target: 16, final_board: 17.5, breakpoint: 9, hook_start_distance: 28, hook_length: 14 }}
          onClose={() => {}}
          onChange={onChange}
        />
      </HandednessContext.Provider>
    );
    await waitFor(() => expect(listPatterns).toHaveBeenCalled());
    fireEvent.click(screen.getByLabelText(/lane options/i));
    const field = await screen.findByRole("combobox", { name: /oil pattern/i });
    fireEvent.focus(field);
    fireEvent.change(field, { target: { value: "chrom" } });
    fireEvent.click(await screen.findByRole("button", { name: /Chromium 6742/ }));
    await waitFor(() => expect(onChange).toHaveBeenCalled());
    const moved: LineSpec = onChange.mock.calls[onChange.mock.calls.length - 1][0];
    expect(moved.breakpoint_distance).toBeCloseTo(41, 0);
  });

  it("does not offer a choice where the session already made one", async () => {
    renderSandbox(saved);
    fireEvent.click(screen.getByLabelText(/lane options/i));
    expect(screen.queryByRole("combobox", { name: /oil pattern/i })).toBeNull();
    // It still reads the session's pattern out.
    expect(screen.getByText(/Chromium 6742/)).toBeInTheDocument();
  });

  it("skips a pattern that is only a name, since it would draw nothing", async () => {
    listPatterns.mockResolvedValue([{ id: 8, name: "Just a name" }]);
    renderSandbox();
    await waitFor(() => expect(listPatterns).toHaveBeenCalled());
    expect(screen.queryByLabelText(/lane options/i)).toBeNull();
  });
});

describe("LaneVisualizer hand switch (ADR-108)", () => {
  it("offers L / R only where the caller says the view belongs to no shot", () => {
    const onChange = vi.fn();
    const { rerender } = render(
      <HandednessContext.Provider value="right">
        <LaneVisualizer line={{ laydown: 18, target: 10 }} onClose={() => {}} onChange={onChange} />
      </HandednessContext.Provider>
    );
    fireEvent.click(screen.getByLabelText(/lane options/i));
    expect(screen.queryByRole("group", { name: /bowling hand/i })).toBeNull();

    rerender(
      <HandednessContext.Provider value="right">
        <LaneVisualizer line={{ laydown: 18, target: 10 }} onClose={() => {}} onChange={onChange} handSwitchable />
      </HandednessContext.Provider>
    );
    fireEvent.click(screen.getByLabelText(/lane options/i));
    expect(screen.getByRole("group", { name: /bowling hand/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Right" })).toHaveAttribute("aria-pressed", "true");
  });

  it("mirrors the steppers with the lane, so the arrows keep pointing on screen", () => {
    const onChange = vi.fn();
    render(
      <HandednessContext.Provider value="right">
        <LaneVisualizer line={{ laydown: 18, target: 10 }} onClose={() => {}} onChange={onChange} handSwitchable />
      </HandednessContext.Provider>
    );
    fireEvent.click(screen.getByLabelText(/lane options/i));
    fireEvent.click(screen.getByRole("button", { name: "Left" }));
    fireEvent.click(screen.getByRole("button", { name: /done/i }));
    // Right-handed, ◀ raises the board; left-handed it lowers it.
    fireEvent.click(screen.getByLabelText("Target left"));
    expect(onChange.mock.lastCall![0].target).toBe(9.5);
  });
});

describe("LaneVisualizer quick moves (ADR-109)", () => {
  function openMoves(hand: "left" | "right", onChange: (line: LineSpec | undefined) => void) {
    render(
      <HandednessContext.Provider value={hand}>
        <LaneVisualizer
          line={{ laydown: 20, target: 15, final_board: 17.5 }}
          onClose={() => {}}
          onChange={onChange}
        />
      </HandednessContext.Provider>
    );
    fireEvent.click(screen.getByLabelText(/quick moves/i));
  }

  it("moves the foul-line board and the arrows together, leaving the final alone", () => {
    const onChange = vi.fn();
    openMoves("right", onChange);
    fireEvent.click(screen.getByLabelText("Move 2-1 in"));
    const moved = onChange.mock.lastCall![0];
    expect(moved.laydown).toBe(22);
    expect(moved.target).toBe(16);
    expect(moved.final_board).toBe(17.5);
  });

  it("in is up-board for either hand, so the arrow flips and the word does not", () => {
    const right = vi.fn();
    openMoves("right", right);
    // Right-hander: the LEFT arrow is the move inside.
    expect(screen.getByLabelText("Move 1-1 in").textContent).toContain("In");
    fireEvent.click(screen.getByLabelText("Move 1-1 out"));
    expect(right.mock.lastCall![0].target).toBe(14);
  });

  it("closes on a tap anywhere else, so it never sits in the way of the lane", () => {
    const onChange = vi.fn();
    openMoves("right", onChange);
    expect(screen.getByRole("group", { name: /move presets/i })).toBeInTheDocument();
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole("group", { name: /move presets/i })).toBeNull();
  });

  it("closes on a second tap of its button, and stays shut", () => {
    openMoves("right", vi.fn());
    const button = screen.getByRole("button", { name: "Quick moves" });
    // The tap's own pointerdown lands on the button, not outside the panel,
    // so it is the click that closes it, once.
    fireEvent.pointerDown(button);
    fireEvent.click(button);
    expect(screen.queryByRole("group", { name: /move presets/i })).toBeNull();
    expect(button).toHaveAttribute("aria-expanded", "false");
  });

  it("stays open for a tap inside it", () => {
    openMoves("right", vi.fn());
    fireEvent.pointerDown(screen.getByLabelText("Move 1-1 in"));
    expect(screen.getByRole("group", { name: /move presets/i })).toBeInTheDocument();
  });

  it("is not offered on a read-only line", () => {
    render(
      <HandednessContext.Provider value="right">
        <LaneVisualizer line={{ laydown: 20, target: 15 }} onClose={() => {}} />
      </HandednessContext.Provider>
    );
    expect(screen.queryByLabelText(/quick moves/i)).toBeNull();
  });
});

describe("LaneVisualizer share (ADR-110)", () => {
  it("offers a share on every mode, read-only included", () => {
    renderViz();
    expect(screen.getByLabelText(/share line/i)).toBeInTheDocument();
  });

  it("previews the line before it goes anywhere", async () => {
    renderViz({ line: { laydown: 20, target: 15, final_board: 17.5 } });
    fireEvent.click(screen.getByLabelText(/share line/i));
    expect(await screen.findByRole("dialog", { name: /share image/i })).toBeInTheDocument();
  });
});

describe("the hint under the lane", () => {
  it("offers the points to drag only when there are points to drag", () => {
    const { unmount } = renderViz({ onChange: vi.fn() });
    expect(screen.getByText(/Drag a point to move it/)).toBeInTheDocument();
    unmount();
    renderViz();
    expect(screen.getByText("Drag the lane to tilt")).toBeInTheDocument();
  });

  it("keeps the fields in place, blurred, as the way to Pro when moving the line is Pro", () => {
    const openOffer = vi.fn();
    const { container } = render(
      <ProAccessContext.Provider value={{ locked: true, appStoreUrl: null }}>
        <ProOfferContext.Provider value={openOffer}>
          <HandednessContext.Provider value="right">
            <LaneVisualizer line={{ laydown: 20, target: 15 }} onClose={() => {}} editLocked />
          </HandednessContext.Provider>
        </ProOfferContext.Provider>
      </ProAccessContext.Provider>
    );
    // The fields are drawn but out of reach: no field answers to its name, and
    // each carries its own small lock, the veil adding none (ADR-209).
    expect(screen.queryByRole("textbox", { name: /Laydown/i })).toBeNull();
    expect(screen.queryByText("Move it with Pro")).toBeNull();
    expect(container.querySelectorAll("[data-field-lock]")).toHaveLength(3);
    const veil = screen.getByRole("button", { name: "Moving the line. See Headpin Pro" });
    expect(veil.querySelector("[data-pro-mark]")).toBeNull();
    // Each point on the lane carries a lock, and none of them drags.
    expect(container.querySelectorAll('[data-role="point-lock"]').length).toBeGreaterThan(0);
    expect(container.querySelector('[data-role="handle"]')).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Moving the line. See Headpin Pro" }));
    expect(openOffer).toHaveBeenCalledTimes(1);
  });

  it("keeps the hint when moving the line is Pro", () => {
    renderViz({ line: { laydown: 20, target: 15, final_board: 17.5 }, editLocked: true });
    expect(screen.getByText("Drag the lane to tilt")).toBeInTheDocument();
  });
});
