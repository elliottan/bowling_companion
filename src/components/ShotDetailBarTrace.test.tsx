import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ActiveGameScorer, type TracerProps } from "./ActiveGameScorer";
import { ProAccessContext } from "../lib/useProAccess";
import { ProOfferContext } from "../lib/proOffer";
import type { ProAccess } from "../lib/pro";
import type { Frame, ShotTrace } from "../types/bowling";

vi.mock("../services/ballRepository", () => ({
  getBalls: () => Promise.resolve([]),
  getSpareLinesAll: () => Promise.resolve([]),
  findSpareLineByPins: () => undefined,
  getSpareLineByPins: () => Promise.resolve(undefined)
}));

const TRACE: ShotTrace = { v: 1, points: [[4, 10], [6, 10.2]], from: 4, to: 6, rms: 0.2, speed: 16.8, launch_speed: 18.1, entry_angle: 5.2 };
const LINE = { laydown: 24.3, target: 17.3, breakpoint: 7.5, breakpoint_distance: 43, final_board: 17.5 };

// The tracer itself is tested in its own view; here only what the shot does with what it hands back.
function FakeTracer({ spare, onUse, onBack }: TracerProps) {
  return (
    <div role="dialog" aria-label="Shot tracer" data-spare={String(spare)}>
      <button type="button" onClick={() => onUse({ trace: TRACE, line: LINE })}>
        Use for this shot
      </button>
      <button type="button" onClick={onBack}>
        Back
      </button>
    </div>
  );
}

function renderScorer(access: ProAccess, opts: { tracer?: boolean; onFrameComplete?: (f: Frame) => void } = {}) {
  const openOffer = vi.fn();
  render(
    <ProAccessContext.Provider value={access}>
      <ProOfferContext.Provider value={openOffer}>
        <ActiveGameScorer
          onFrameComplete={opts.onFrameComplete}
          renderTracer={opts.tracer === false ? undefined : (p) => <FakeTracer {...p} />}
        />
      </ProOfferContext.Provider>
    </ProAccessContext.Provider>
  );
  return openOffer;
}

beforeEach(() => localStorage.clear());
afterEach(() => localStorage.clear());

describe("a trace kept on its shot (ADR-285)", () => {
  it("fills the Actual line from the trace and keeps the trace on the shot it records", async () => {
    const saved: Frame[] = [];
    renderScorer({ locked: false }, { onFrameComplete: (f) => void saved.push(f) });
    fireEvent.click(await screen.findByRole("button", { name: "Trace from video" }));
    const tracer = screen.getByRole("dialog", { name: "Shot tracer" });
    expect(tracer).toHaveAttribute("data-spare", "false");
    fireEvent.click(screen.getByRole("button", { name: "Use for this shot" }));

    expect(screen.queryByRole("dialog", { name: "Shot tracer" })).not.toBeInTheDocument();
    expect(screen.getByTestId("shot-trace")).toHaveTextContent("Traced: 18.1 mph, 5.2° entry");
    expect(screen.getByRole("button", { name: "Trace again" })).toBeInTheDocument();
    await waitFor(() => expect((screen.getAllByLabelText("Target")[1] as HTMLInputElement).value).toBe("17.3"));

    fireEvent.click(screen.getByRole("button", { name: "Strike" }));
    await waitFor(() => expect(saved.length).toBeGreaterThan(0));
    const shot = saved[saved.length - 1].shots[0];
    expect(shot.trace).toEqual(TRACE);
    // The aim as traced; the breakpoint as the lane draws it nearest the traced one (`laneLineOf`).
    expect(shot.actual).toMatchObject({ laydown: 24.3, target: 17.3, final_board: 17.5 });
    expect(shot.actual?.breakpoint).toBeTypeOf("number");
    expect(shot.actual?.slide).toBeTypeOf("number");
  });

  it("closes the tracer with nothing kept on back", async () => {
    renderScorer({ locked: false });
    fireEvent.click(await screen.findByRole("button", { name: "Trace from video" }));
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.queryByRole("dialog", { name: "Shot tracer" })).not.toBeInTheDocument();
    expect(screen.queryByTestId("shot-trace")).toBeNull();
  });

  it("offers no tracer where the screen around the scorer has none", async () => {
    renderScorer({ locked: false }, { tracer: false });
    await screen.findByRole("button", { name: "View actual line" });
    expect(screen.queryByRole("button", { name: "Trace from video" })).not.toBeInTheDocument();
  });

  it("offers the free trace without Pro", async () => {
    renderScorer({ locked: true, appStoreUrl: "https://apps.apple.com/app/id1" });
    fireEvent.click(await screen.findByRole("button", { name: "Trace from video" }));
    expect(screen.getByRole("dialog", { name: "Shot tracer" })).toBeInTheDocument();
  });

  it("locks the tracer behind Pro once the free trace is spent", async () => {
    localStorage.setItem("tracer-free-used", "1");
    const openOffer = renderScorer({ locked: true, appStoreUrl: "https://apps.apple.com/app/id1" });
    fireEvent.click(await screen.findByRole("button", { name: /Trace from video/ }));
    expect(screen.queryByRole("dialog", { name: "Shot tracer" })).not.toBeInTheDocument();
    expect(openOffer).toHaveBeenCalledTimes(1);
  });
});
