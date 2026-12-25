import { describe, expect, it } from "vitest";

import { parsePyramidPage } from "./parse-pyramid.js";

const row = (label: string, value: string) => `<tr><td width="96"><b>${label}</b></td> <td>${value}</td></tr>`;
const page = (specs: string) =>
  `<img class="product" src="../../images/balls/PathPerformance/Curse Front.jpg" id="large_img"/><div class="ball_specs"><h1>Curse</h1><table>${specs}</table></div>`;
const URL_ = "https://pyramidbowling.com/bowling-balls/PathPerformance/curse.html";

describe("parsePyramidPage", () => {
  it("reads the older page, where the 15 lb numbers are labelled rows", () => {
    const ball = parsePyramidPage(
      page(
        row("Release Date:", "08/24/2016") +
          row("Coverstock:", "GPS Navigational ATX Solid") +
          row("Coverstock Type:", "Solid Reactive Resin") +
          row("Core Name:", "SG Equinox Symmetric") +
          row("RG", "2.469") +
          row("Differential", "0.047") +
          row("Mass Bias Diff", "n/a") +
          row("Factory Finish", "2000-Grit Abralon/Factory Finish Polish")
      ),
      URL_
    );
    expect(ball).toMatchObject({
      brand: "Pyramid",
      name: "Curse",
      releaseDate: "2016-08-24",
      coverstockRaw: "GPS Navigational ATX Solid Reactive",
      factoryFinish: "2000-Grit Abralon/Factory Finish Polish",
      coreName: "SG Equinox Symmetric",
      rg: 2.469,
      diff: 0.047,
      mbDiff: null,
      weights: undefined,
      _imageUrl: "https://pyramidbowling.com/images/balls/PathPerformance/Curse%20Front.jpg",
    });
  });

  it("reads the newer page, where the numbers are a table by weight", () => {
    const ball = parsePyramidPage(
      page(
        row("Coverstock:", "Hybrid Reactive") +
          row("Coverstock Name:", "XF Gravitational ATX-XX Hybrid") +
          "<tr><td>Weight</td><td>RG</td><td>Differential</td></tr>" +
          "<tr><td><p>14 LB</p></td><td>2.555</td><td>0.040</td></tr>" +
          "<tr><td><p>15 LB</p></td><td>2.499</td><td>0.051</td></tr>"
      ),
      URL_
    );
    expect(ball.coverstockRaw).toBe("XF Gravitational ATX-XX Hybrid Reactive");
    expect([ball.rg, ball.diff, ball.mbDiff]).toEqual([2.499, 0.051, null]);
    expect(ball.weights?.map((w) => w.weight)).toEqual([15, 14]);
  });

  it("reads the RG after a row the page left unclosed", () => {
    const ball = parsePyramidPage(page('<tr><td>Product Line:</td><td>Pro</td>' + row("RG", "2.550")), URL_);
    expect(ball.rg).toBe(2.55);
  });

  it("refuses a page with no spec block", () => {
    expect(() => parsePyramidPage("<h1>Not found</h1>", URL_)).toThrow(/No ball specs/);
  });
});
