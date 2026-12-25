import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import type { Ball, LineSpec, PinNumber } from "../types/bowling";
import { ShotDetailBar } from "./ShotDetailBar";

const BALLS: Ball[] = [
  { id: 1, name: "Plastic", is_spare_ball: true },
  { id: 2, name: "Hook", is_spare_ball: false }
];

function renderBar(ballId: number | undefined, spareLeave: PinNumber[] | undefined) {
  const onActualChange = vi.fn<(line: LineSpec | undefined) => void>();
  render(
    <ShotDetailBar
      balls={BALLS}
      ballId={ballId}
      onBallChange={() => {}}
      intended={{ stance: 36, target: 20 }}
      onIntendedChange={() => {}}
      actual={undefined}
      onActualChange={onActualChange}
      notes=""
      onNotesChange={() => {}}
      onOpenArsenal={() => {}}
      spareLeave={spareLeave}
    />
  );
  return onActualChange;
}

describe("where the scorer says a ball is laid down (ADR-291)", () => {
  it.each([
    ["a spare ball at a leave", 1, [10], "25.5"],
    ["no ball at a leave", undefined, [10], "25.5"],
    ["a strike ball at a leave", 2, [10], "30"],
    ["a pocket leave", 1, [1, 5], "30"],
    ["a full rack", 1, undefined, "30"]
  ] as const)("%s", (_, ball, leave, board) => {
    renderBar(ball, leave && ([...leave] as PinNumber[]));
    expect(screen.getByText(`Laydown ${board}`)).toBeInTheDocument();
  });

  it("copies the walked slide into the Actual line", () => {
    const onActualChange = renderBar(1, [10]);
    fireEvent.click(screen.getByRole("button", { name: "As intended" }));
    expect(onActualChange).toHaveBeenCalledWith({ slide: 31.5, laydown: 25.5, target: 20 });
  });
});
