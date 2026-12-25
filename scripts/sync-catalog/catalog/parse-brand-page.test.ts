import { describe, expect, it } from "vitest";

import { brandDate, parseBrandPage, readSheet, sheetUrl } from "./parse-brand-page.js";

const page = (title: string, body: string) =>
  `<html><head><meta property="og:title" content="${title}"><meta property="og:image" content="http://x.test/ball.png"></head><body><script>var a = "16 lb 9.9"</script>${body}</body></html>`;
const row = (...cells: string[]) => `<tr>${cells.map((c) => `<td>${c}</td>`).join("")}</tr>`;

describe("brandDate", () => {
  it("keeps the precision the page gives", () => {
    expect(brandDate("November 20, 2025")).toBe("2025-11-20");
    expect(brandDate("Aug 2016")).toBe("2016-08");
    expect(brandDate("01/15/27")).toBe("2027-01-15");
    expect(brandDate("2019")).toBe("2019");
    expect(brandDate("Coming soon")).toBeNull();
  });
});

describe("parseBrandPage", () => {
  it("reads a labelled table and a weight table by row", () => {
    const ball = parseBrandPage(
      "Brunswick",
      "https://x.test/ball",
      page(
        "Ethos&trade; Hybrid Bowling Ball | Brunswick",
        `<table>${row("Coverstock", "HK22 - EAP Hybrid")}${row("Core", "Ethos")}${row("Release Date", "May 5, 2025")}</table>
         <table>${row("Weight", "RG", "Diff", "ASY")}${row("16 lb", "2.481", "0.050", "0.016")}${row("15 lb", "2.490", "0.052", "0.017")}</table>`,
      ),
    );
    expect(ball).toMatchObject({
      name: "Ethos Hybrid",
      coverstockRaw: "HK22 - EAP Hybrid",
      coreName: "Ethos",
      releaseDate: "2025-05-05",
      rg: 2.49,
      diff: 0.052,
      mbDiff: 0.017,
      _imageUrl: "https://x.test/ball.png",
    });
    expect(ball.weights).toHaveLength(2);
  });

  it("reads a weight table by column", () => {
    const ball = parseBrandPage(
      "Storm",
      "https://x.test/ball",
      page("Storm Ion", `<table>${row("", "16 lb", "15 lb")}${row("RG", "2.47", "2.48")}${row("DIFF", ".050", ".051")}</table>`),
    );
    expect(ball).toMatchObject({ name: "Ion", rg: 2.48, diff: 0.051, mbDiff: null });
  });

  it("reads weights written in words, and a value on the next line", () => {
    const ball = parseBrandPage(
      "Hammer",
      "https://x.test/ball",
      page("Web", "<div>Ball Specs</div><p>Coverstock Aggression Solid CFI</p><p>15 lb - RG (2.501) DIFF (0.046) ASY (0.007)</p>"),
    );
    expect(ball).toMatchObject({ coverstockRaw: "Aggression Solid CFI", rg: 2.501, diff: 0.046, mbDiff: 0.007 });
  });

  it("leaves what the page does not print empty", () => {
    const ball = parseBrandPage("Track", "https://x.test/ball", page("Freak", "<p>A ball.</p>"));
    expect(ball).toMatchObject({ rg: null, diff: null, mbDiff: null, coreName: null, releaseDate: null });
    expect(ball.weights).toBeUndefined();
  });

  it("puts the additive first and joins the cover's type", () => {
    const ball = parseBrandPage(
      "Track",
      "https://x.test/ball",
      page("Stealth", `<table>${row("Coverstock", "QR-11 (HK22C&sup2;)")}${row("Cover type", "Hybrid Reactive")}</table>`),
    );
    expect(ball.coverstockRaw).toBe("HK22C² - QR-11 Hybrid Reactive");
  });

  it("refuses a page with no ball on it", () => {
    expect(() => parseBrandPage("Track", "https://x.test/", "<html></html>")).toThrow(/No ball name/);
  });
});

describe("the linked spec PDF", () => {
  it("is found by its name", () => {
    expect(sheetUrl('<a href="https://x.test/care.pdf"></a><a href="https://x.test/Info-Sheet_Hexxen.pdf"></a>')).toBe(
      "https://x.test/Info-Sheet_Hexxen.pdf",
    );
    expect(sheetUrl('<a href="https://x.test/care.pdf"></a>')).toBeNull();
  });

  it("reads a value up to the next column, and the weights", () => {
    const sheet = readSheet(
      ["COVERSTOCK  R2S Pearl Reactive      LANE  Medium", "WEIGHT BLOCK  Centripetal", "15 lb   2.48   0.051   0.012", "14 lb   2.49   0.050"].join("\n"),
    );
    expect(sheet.coverstockRaw).toBe("R2S Pearl Reactive");
    expect(sheet.coreName).toBe("Centripetal");
    expect(sheet.weights).toEqual([
      { weight: 15, rg: 2.48, diff: 0.051, mbDiff: 0.012 },
      { weight: 14, rg: 2.49, diff: 0.05, mbDiff: null },
    ]);
  });
});
