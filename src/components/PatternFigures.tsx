import { t } from "@lingui/core/macro";
import { useMemo } from "react";
import type { OilPass } from "../types/bowling";
import { formatSheetBoard, oilBands, oilZones, peakUnits } from "../lib/oilPattern";
import { LANE_BOARDS, arrowFeet } from "../lib/laneGeometry";
import { GROUP_HEADING } from "./ui/typography";
import { formatFixed, formatNumber } from "../lib/format";

/**
 * A pattern sheet's two drawings, read off its load table: the lane with the
 * oil on it, and the passes in the sheet's own terms. Pure, with no store and
 * no screen around them, so the pattern sheet in the app (ADR-106) and the
 * pattern's page on the website (src/site) draw the same thing.
 */

/**
 * The lane drawing a pattern sheet prints beside its tables: boards across,
 * feet up from the foul line, each spot shaded by the oil on it, and a line
 * where the oil ends. Drawn to read, not to scale: a lane is 60 ft long and 39
 * boards wide, so the feet are squeezed to keep the shape on one screen, and
 * the drawing stops a little past the pattern rather than running to the pins.
 */
export function PatternLaneMap({ passes, length }: { passes: OilPass[]; length: number }) {
  const zones = useMemo(() => oilZones(passes), [passes]);
  const bands = useMemo(() => oilBands(zones), [zones]);
  const peak = Math.max(peakUnits(zones), 1);
  // A pass that travels but loads nothing still buffs the oil along the lane,
  // which is how a sheet's drawing reaches the pattern distance past its last
  // load. The sheet paints it in its own colour, and so does this.
  const buffed = passes.filter(
    (p) => (p.loads === 0 || p.microliters === 0) && p.start_distance !== p.end_distance && p.right_board >= p.left_board
  );

  // Up to the next 5 ft past the end of the oil, so the dry lane beyond it shows.
  const top = Math.ceil((length + 2) / 5) * 5;
  const LEFT = 9; // room for the feet scale
  // The same gutter on the right, empty, so the lane sits in the middle of the
  // screen rather than pushed right by the scale.
  const RIGHT = LEFT;
  const W = 100;
  const LANE_RIGHT = W - RIGHT;
  const H = 96;
  const BASE = H + 2;
  const board = (LANE_RIGHT - LEFT) / LANE_BOARDS;
  const x = (b: number) => LEFT + (b - 1) * board;
  const y = (feet: number) => BASE - (feet / top) * H;
  const ticks = Array.from({ length: Math.floor(top / 5) + 1 }, (_, i) => i * 5);

  return (
    <svg
      viewBox={`0 0 ${W} ${BASE + 6}`}
      className="mt-1.5 w-full"
      role="img"
      aria-label={t`Oil on the lane, ending at ${{ feet: formatNumber(Math.round(length)) }} ft`}
    >
      {/* The wood. */}
      <rect x={LEFT} y={BASE - H} width={LANE_RIGHT - LEFT} height={H} className="fill-surface-muted" />

      {/* One layer at one opacity, so passes buffing the same stretch twice
          do not stack up into something that reads as oil. */}
      <g opacity={0.14}>
        {buffed.map((pass, i) => {
          const near = Math.min(pass.start_distance, pass.end_distance);
          const far = Math.max(pass.start_distance, pass.end_distance);
          return (
            <rect
              key={i}
              data-role="buff-band"
              x={x(pass.left_board)}
              y={y(far)}
              width={(pass.right_board - pass.left_board + 1) * board}
              height={y(near) - y(far)}
              className="fill-accent-fill"
            />
          );
        })}
      </g>

      {bands.map((band, i) => (
        <rect
          key={i}
          data-role="oil-band"
          x={x(band.fromBoard)}
          y={y(band.stop)}
          width={(band.toBoard - band.fromBoard + 1) * board}
          height={Math.max(y(band.start) - y(band.stop), 0.1)}
          className="fill-accent-fill"
          opacity={0.15 + 0.85 * (band.units / peak)}
        />
      ))}

      {/* The grid a printed sheet carries, laid over the oil so it reads
          through it: a line between every two boards, heavier every five like
          the arrows and dots, and one across every five feet. */}
      <g data-role="lane-grid" className="stroke-ink" pointerEvents="none">
        {Array.from({ length: LANE_BOARDS - 1 }, (_, i) => i + 1).map((b) => (
          <line
            key={`b${b}`}
            x1={x(b) + board} x2={x(b) + board} y1={BASE - H} y2={BASE}
            strokeWidth={b % 5 === 0 ? 0.2 : 0.1}
            opacity={b % 5 === 0 ? 0.5 : 0.3}
          />
        ))}
        {ticks.slice(1).map((feet) => (
          <line
            key={`f${feet}`}
            x1={LEFT} x2={LANE_RIGHT} y1={y(feet)} y2={y(feet)}
            strokeWidth={0.15} opacity={0.45}
          />
        ))}
      </g>

      {/* The arrows, on their chevron: the centre one furthest down-lane, the
          outer ones stepping back toward the foul line, as the lane's own are
          (laneGeometry.arrowFeet). Each points at the pins. */}
      {[5, 10, 15, 20, 25, 30, 35].map((b) => {
        const cx = x(b) + board / 2;
        const tip = y(arrowFeet(b));
        return (
          <path
            key={`a${b}`}
            data-role="lane-arrow"
            d={`M ${cx} ${tip} L ${cx + board * 0.45} ${tip + 3} L ${cx - board * 0.45} ${tip + 3} Z`}
            className="fill-ink"
            opacity={0.75}
          />
        );
      })}

      {/* The feet, every five, with the foul line at the bottom. */}
      {ticks.map((feet) => (
        <g key={feet}>
          <line x1={LEFT - 1} x2={LEFT} y1={y(feet)} y2={y(feet)} className="stroke-ink-tertiary" strokeWidth={0.2} />
          <text x={LEFT - 1.6} y={y(feet) + 1.1} textAnchor="end" fontSize="3.2" className="fill-ink-tertiary">
            {feet}
          </text>
        </g>
      ))}

      {/* Where the oil ends: the figure a bowler reads the sheet for. */}
      <line
        data-role="oil-end"
        x1={LEFT} x2={LANE_RIGHT} y1={y(length)} y2={y(length)}
        className="stroke-ink" strokeWidth={0.35} strokeDasharray="1.4 0.9"
      />
      <text x={LANE_RIGHT - 0.5} y={y(length) - 1.2} textAnchor="end" fontSize="3.6" fontWeight={700} className="fill-ink">
        {t`${{ feet: formatNumber(Math.round(length)) }} ft`}
      </text>

      {/* Boards, counted in from each gutter, as on the graph below. */}
      {[5, 10, 15, 20, 25, 30, 35].map((b) => (
        <text key={b} x={x(b) + board / 2} y={BASE + 4.6} textAnchor="middle" fontSize="3.2"
          fontWeight={b === 20 ? 700 : 400} className="fill-ink-tertiary">
          {20 - Math.abs(b - 20)}
        </text>
      ))}
    </svg>
  );
}

/** Every pass, in the sheet's own terms. */
export function PatternPassTable({ direction, passes }: { direction: "forward" | "reverse"; passes: OilPass[] }) {
  if (passes.length === 0) return null;
  const heading = direction === "forward" ? t`Forward passes` : t`Reverse passes`;
  return (
    <section>
      <h3 className={GROUP_HEADING}>{heading}</h3>
      <div className="mt-1.5 overflow-hidden rounded-xl border border-edge bg-surface">
        <table className="w-full text-xs tabular-nums">
          <thead>
            <tr className="border-b border-edge text-ink-tertiary">
              <th className="px-2 py-1.5 text-left font-medium">{t({ message: "Boards", comment: "Bowling term: the strips of wood across a lane; a table column heading" })}</th>
              <th className="px-2 py-1.5 text-right font-medium">{t({ message: "Loads", comment: "Bowling term: how many times the oil machine lays a pass of oil; a table column heading" })}</th>
              <th className="px-2 py-1.5 text-right font-medium">µL</th>
              <th className="px-2 py-1.5 text-right font-medium">{t({ message: "Feet", comment: "A table column heading: distance down the lane in feet" })}</th>
            </tr>
          </thead>
          <tbody>
            {passes.map((pass, i) => (
              <tr key={i} className="border-t border-edge/60">
                <td className="px-2 py-1.5 text-ink">
                  {t`${{ from: formatSheetBoard(pass.left_board) }} to ${{ to: formatSheetBoard(pass.right_board) }}`}
                </td>
                <td className="px-2 py-1.5 text-right text-ink-secondary">{pass.loads}</td>
                <td className="px-2 py-1.5 text-right text-ink-secondary">{pass.microliters}</td>
                <td className="px-2 py-1.5 text-right text-ink-secondary">
                  {t`${{ from: pass.start_distance }} to ${{ to: pass.end_distance }}`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/**
 * The track zone ratios in one row, the way the sheet prints them: left zones,
 * the middle, right zones, each a bare number. A ratio is always "to 1", so the
 * ":1" on every cell was noise, and the middle itself reads 1.00 because it is
 * what every other cell is measured against. A dry zone has no ratio to give.
 */
const ZONE_ROW = ["3L-7L", "8L-12L", "13L-17L", "18L-18R", "17R-13R", "12R-8R", "7R-3R"] as const;

/** A zone named as the lane drawing above names its boards: bare numbers, read
 *  left to right, the row's order saying which side ("13-17", not "13L-17L"). */
const shortZone = (label: string) => label.replace(/[LR]/g, "");

export function PatternTrackZones({ zones }: { zones: { label: string; ratio: number }[] }) {
  const byLabel = new Map(zones.map((z) => [z.label, z.ratio]));
  return (
    // Seven cells share the phone's width, so the row is capped as a table is
    // (`type-cap-dense`): it grows with the bowler's text size to 1.2x, and no
    // further. The labels drop the sheet's L and R to make that room: at
    // "13L-17L" the row only fit held at the base size, small beside
    // everything around it at a large one, and the lane drawing directly above
    // already numbers its boards 5, 10, 15, 20, 15, 10, 5 with no letters.
    <ul className="type-cap-dense mt-1.5 grid grid-cols-7 gap-0.5 text-center tabular-nums">
      {ZONE_ROW.map((label) => {
        const middle = label === "18L-18R";
        const ratio = middle ? 1 : byLabel.get(label);
        return (
          <li
            key={label}
            // An inset ring rather than a border: a border's two px come out
            // of the cell's width, which is room the label needs.
            className={`min-w-0 rounded-lg py-1.5 ring-1 ring-inset ${middle ? "bg-accent-soft ring-accent" : "bg-surface ring-edge"}`}
          >
            {/* The sheet's own name for a screen reader, which has no row
                order to read the side from. */}
            <span className="sr-only">{label}</span>
            <span aria-hidden="true" data-zone-label="" className="block whitespace-nowrap text-caption-2 leading-tight tracking-tight text-ink-tertiary">
              {shortZone(label)}
            </span>
            <span className="block text-sm font-semibold text-ink">
              {ratio != null ? formatFixed(ratio, 2) : "-"}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
