// Captures the raw footage for the feature reel from the real app.
//
//   1. npm run dev
//   2. SHOTS_STATE=/tmp/headpin-state.json SHOTS_DIR=/tmp/shots npm run shots
//   3. REEL_STATE=/tmp/headpin-state.json REEL_OUT=/tmp/reel node scripts/ad-content/reel/capture.mjs
//
// Each take is the app at 390 x 844 in an iframe drawn twice its size, so the
// frames are 780 x 1688 and stay sharp when compose.mjs zooms in. Chrome's
// screencast saves a JPEG each time the screen changes (about 25 a second
// here), and every tap and every thing worth pointing at is written down as a
// "mark": a time and the boxes it covers, in the app's own pixels. compose.mjs
// cuts the takes and draws the camera, spotlights, circles and taps from the
// marks, so none of that is baked into the footage.
//
// The app is driven, never mocked: the reel shows only screens the app has.
import { mkdir, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { chromium } from "@playwright/test";
import { seedHistory as writeHistory } from "../history.mjs";

const BASE = process.env.REEL_BASE ?? "http://localhost:5173";
const STATE = process.env.REEL_STATE;
const OUT = process.env.REEL_OUT ?? "reel-out";
const ONLY = process.env.REEL_ONLY?.split(",");
if (!STATE) throw new Error("REEL_STATE must name a saved bowler (see the header).");

const SCALE = 2;
const W = 390;
const H = 844;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const now = () => Date.now() / 1000;

const browser = await chromium.launch(
  process.env.SHOTS_CHROMIUM ? { executablePath: process.env.SHOTS_CHROMIUM } : {}
);

/** A fresh bowler from the saved state, with the app in a scaled iframe. */
async function open() {
  const context = await browser.newContext({
    viewport: { width: W * SCALE, height: H * SCALE },
    storageState: STATE,
    colorScheme: "dark"
  });
  // The reel sells the store app, which is installed by definition. A browser
  // tab gets the web's own asks (the "save a copy before closing the tab"
  // toast after the tenth), which the app on the phone never shows, so the
  // app is told it is installed. Init scripts reach the iframe too.
  await context.addInitScript(() => {
    const query = window.matchMedia.bind(window);
    window.matchMedia = (q) =>
      q.includes("display-mode: standalone")
        ? { matches: true, media: q, onchange: null, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => false }
        : query(q);
  });
  // No blinking text cursor in a filmed field: a preset tap leaves the
  // stance box focused, and the caret reads as a typo in a still.
  await context.addInitScript(() => {
    const css = () => {
      const st = document.createElement("style");
      st.textContent = "input, textarea { caret-color: transparent !important; }";
      document.head.appendChild(st);
    };
    if (document.head) css(); else document.addEventListener("DOMContentLoaded", css);
  });
  // REEL_HIDE_LANE_FIELDS=1 hides the lane view's side column (the Laydown,
  // Target and Final fields, where moving the line is Pro), for posts that
  // show the line and not the tool.
  if (process.env.REEL_HIDE_LANE_FIELDS) {
    await context.addInitScript(() => {
      const hide = () => {
        for (const p of document.querySelectorAll("p")) {
          if (p.textContent?.includes("Drag the lane to tilt") && p.parentElement) p.parentElement.style.visibility = "hidden";
        }
      };
      new MutationObserver(hide).observe(document, { childList: true, subtree: true });
    });
  }
  // REEL_FREE=1 opens the app without Pro, so Pro numbers show the app's own
  // blur and lock. It hides the two things only the web build has: the
  // "Headpin for iPhone" bar, and the Stats foot card that points at the
  // App Store (the iPhone app has its own Pro button there).
  if (process.env.REEL_FREE) {
    await context.addInitScript(() => {
      const hide = () => {
        for (const el of document.querySelectorAll("p, span, div")) {
          if (el.childElementCount > 0) continue;
          const tx = el.textContent?.trim() ?? "";
          if (tx === "Free on the App Store") {
            const bar = el.closest("[class*='rounded-full']");
            if (bar) bar.style.display = "none";
          } else if (tx.startsWith("Get a deeper analysis")) {
            const card = el.closest("section, div[class*='rounded-']");
            if (card) card.style.display = "none";
          }
        }
      };
      new MutationObserver(hide).observe(document, { childList: true, subtree: true });
    });
  }
  // REEL_HIDE_TRACER=1 leaves the shot tracer's button off every screen, for
  // posts made while the store build does not have the tracer yet.
  if (process.env.REEL_HIDE_TRACER) {
    await context.addInitScript(() => {
      const hide = () => {
        for (const b of document.querySelectorAll("button, a")) {
          if (b.textContent?.trim() === "Trace from video") b.style.display = "none";
        }
        // The Pro page's own card for the tracer, and its "You have Pro"
        // note, which would read oddly in a post for bowlers without it.
        for (const h of document.querySelectorAll("h2, h3, h4")) {
          if (h.textContent?.trim() === "Shot tracer") {
            const card = h.closest("section, li, article, div[class*='rounded-']");
            if (card) card.style.display = "none";
          }
        }
        for (const el of document.querySelectorAll("p, div, span")) {
          if (el.childElementCount <= 1 && el.textContent?.trim().startsWith("You have Headpin Pro")) {
            el.style.visibility = "hidden";
          }
        }
      };
      new MutationObserver(hide).observe(document, { childList: true, subtree: true });
    });
  }
  const page = await context.newPage();
  // The frame must be same-site with the page around it, or the browser
  // partitions its storage and the app opens empty, without the saved bowler.
  await page.goto(`${BASE}/scripts/ad-content/stage.html`);
  await page.setContent(
    `<html><body style="margin:0;background:#0b1220;overflow:hidden">` +
      `<iframe id="app" src="${BASE}/app${process.env.REEL_FREE ? "" : "?pro"}" style="border:0;width:${W}px;height:${H}px;` +
      `transform:scale(${SCALE});transform-origin:0 0"></iframe></body></html>`
  );
  const app = page.frameLocator("#app");
  await app.getByRole("navigation").first().waitFor();
  // The app reopens on the tab it was left on; every take starts from Home.
  current = page;
  await click(app.getByRole("navigation").getByRole("button", { name: "Home" }));
  await wait(1200);
  return { context, page, app };
}

/** The box around one or several locators, in the app's pixels. */
async function boxOf(things) {
  const rects = [];
  for (const thing of [things].flat()) {
    if (typeof thing.evaluate !== "function") {
      rects.push([thing.x, thing.y, thing.x + thing.w, thing.y + thing.h]);
      continue;
    }
    rects.push(
      await thing.first().evaluate((el) => {
        const r = el.getBoundingClientRect();
        return [r.left, r.top, r.right, r.bottom];
      })
    );
  }
  const x = Math.min(...rects.map((r) => r[0]));
  const y = Math.min(...rects.map((r) => r[1]));
  const round = (v) => Math.round(v * 10) / 10;
  return {
    x: round(x),
    y: round(y),
    w: round(Math.max(...rects.map((r) => r[2])) - x),
    h: round(Math.max(...rects.map((r) => r[3])) - y)
  };
}

/**
 * One take: screencast frames plus marks. `run` drives the app with `tap`,
 * `type` and `mark`, all of which write marks.
 */
async function take(name, { setup, run }) {
  if (ONLY && !ONLY.includes(name)) return;
  const dir = join(OUT, name);
  await rm(dir, { recursive: true, force: true });
  await mkdir(join(dir, "frames"), { recursive: true });
  const { context, page, app } = await open();
  current = page;
  // A failed step leaves a picture of where it stopped.
  const failed = async (e) => {
    await page.screenshot({ path: join(OUT, `${name}-failed.png`) }).catch(() => {});
    throw e;
  };
  if (setup) await setup({ page, app }).catch(failed);

  const frames = [];
  const marks = [];
  const cdp = await context.newCDPSession(page);
  let i = 0;
  const writes = [];
  cdp.on("Page.screencastFrame", (f) => {
    const file = `f${String(i++).padStart(5, "0")}.jpg`;
    frames.push({ file, t: now() });
    writes.push(writeFile(join(dir, "frames", file), Buffer.from(f.data, "base64")));
    cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }).catch(() => {});
  });
  await cdp.send("Page.startScreencast", {
    format: "jpeg",
    quality: 88,
    maxWidth: W * SCALE,
    maxHeight: H * SCALE,
    everyNthFrame: 1
  });
  // Nothing changes on a still screen, so nudge one frame out at the start.
  await page.evaluate(() => (document.body.style.background = "#0b1221"));
  await wait(300);
  const t0 = now();

  async function mark(label, things, extra = {}) {
    const boxes = [];
    for (const t of [things ?? []].flat()) boxes.push(await boxOf(t));
    marks.push({ label, t: now() - t0, boxes, ...extra });
  }
  async function tap(locator, label = "tap", pause = 350) {
    await reveal(locator);
    const b = await boxOf(locator);
    const x = b.x + b.w / 2;
    const y = b.y + b.h / 2;
    marks.push({ label, t: now() - t0, boxes: [b], tap: { x, y } });
    await page.mouse.click(x * SCALE, y * SCALE);
    await wait(pause);
  }
  // Drag a range slider's thumb to a value, a mark at each step so the
  // finger follows it (drag marks draw no ripple and tick only at the start).
  async function drag(slider, to, label = "drag", steps = 30, stepMs = 60) {
    await reveal(slider);
    const b = await boxOf(slider);
    const min = Number(await slider.first().getAttribute("min"));
    const max = Number(await slider.first().getAttribute("max"));
    const from = Number(await slider.first().inputValue());
    const thumb = 11;
    const at = (v) => b.x + thumb + (b.w - 2 * thumb) * ((v - min) / (max - min));
    const y = b.y + b.h / 2;
    const x0 = at(from);
    marks.push({ label: `${label}-down`, t: now() - t0, boxes: [b], tap: { x: x0, y }, drag: true });
    await page.mouse.move(x0 * SCALE, y * SCALE);
    await page.mouse.down();
    await wait(120);
    for (let k = 1; k <= steps; k++) {
      const e = k / steps;
      const x = x0 + (at(to) - x0) * (e < 0.5 ? 2 * e * e : 1 - (-2 * e + 2) ** 2 / 2);
      await page.mouse.move(x * SCALE, y * SCALE);
      marks.push({ label: `${label}-${k}`, t: now() - t0, boxes: [b], tap: { x, y }, drag: true, dragging: true });
      await wait(stepMs);
    }
    await page.mouse.up();
    marks.push({ label: `${label}-up`, t: now() - t0, boxes: [b] });
    await wait(150);
  }
  // A finger slid across several pins in one stroke (PinGrid's drag gesture),
  // a mark at each step so the finger follows it.
  async function swipe(locators, label = "swipe", stepsEach = 10, stepMs = 40) {
    const pts = [];
    for (const l of locators) { const b = await boxOf(l); pts.push({ x: b.x + b.w / 2, y: b.y + b.h / 2, b }); }
    marks.push({ label: `${label}-down`, t: now() - t0, boxes: pts.map((p) => p.b), tap: { x: pts[0].x, y: pts[0].y }, drag: true });
    await page.mouse.move(pts[0].x * SCALE, pts[0].y * SCALE);
    await page.mouse.down();
    await wait(140);
    let k = 0;
    for (let i = 1; i < pts.length; i++) {
      for (let j = 1; j <= stepsEach; j++) {
        const e = j / stepsEach;
        const x = pts[i - 1].x + (pts[i].x - pts[i - 1].x) * e;
        const y = pts[i - 1].y + (pts[i].y - pts[i - 1].y) * e;
        await page.mouse.move(x * SCALE, y * SCALE);
        marks.push({ label: `${label}-${++k}`, t: now() - t0, boxes: pts.map((p) => p.b), tap: { x, y }, drag: true, dragging: true });
        await wait(stepMs);
      }
    }
    await page.mouse.up();
    marks.push({ label: `${label}-up`, t: now() - t0, boxes: pts.map((p) => p.b) });
    await wait(150);
  }
  async function type(text, delay = 110) {
    await page.keyboard.type(text, { delay });
  }

  await run({ page, app, tap, type, mark, wait, drag, swipe }).catch(failed);
  await wait(400);
  await cdp.send("Page.stopScreencast");
  await Promise.all(writes);
  await context.close();
  await writeFile(
    join(dir, "take.json"),
    JSON.stringify({ name, scale: SCALE, width: W, height: H, frames: frames.map((f) => ({ ...f, t: f.t - t0 })), marks }, null, 1)
  );
  console.log(`take ${name}: ${frames.length} frames, ${marks.length} marks, ${(now() - t0).toFixed(1)} s`);
}

// --- Shared setup -----------------------------------------------------------

/** Scrolls a control to the middle of the screen, if it is not on it. Scrolled
 *  only just into view, it would sit under the floating tab bar, and a tap there
 *  lands on a tab. */
async function reveal(locator) {
  await locator.first().evaluate((el) => {
    const r = el.getBoundingClientRect();
    if (r.top < 60 || r.bottom > innerHeight - 110) el.scrollIntoView({ block: "center" });
  });
}

// Playwright places a click in a scaled iframe as if it were not scaled, so
// every click, setup included, goes to the element's centre by hand.
let current = null;
async function click(locator) {
  await reveal(locator);
  const b = await boxOf(locator);
  await current.mouse.click((b.x + b.w / 2) * SCALE, (b.y + b.h / 2) * SCALE);
  await wait(250);
}

/** Back, through the banner's Back buttons. */
async function back(app, n = 1) {
  for (let i = 0; i < n; i++) {
    await click(app.getByRole("banner").getByRole("button", { name: "Back", exact: true }).last());
    await wait(450);
  }
}

/**
 * A spare ball and a line for the 10: Brunswick's TZone from the catalog,
 * picked on Spare lines, and a straight shot that makes the 10 for a
 * right-hander. The 10 sits on board 3.1 at 62.6 ft; from stance 36 over 20 at
 * the arrows (laydown 25.5, ADR-291), a straight ball reaches about board 4.
 */
async function spareSystem(app, { line = true } = {}) {
  await click(app.getByRole("button", { name: /^Ball catalog/ }));
  // The saved bowler's catalog can be older than the app's: let it sync first.
  await wait(500);
  await app.getByText(/Syncing catalog/).waitFor({ state: "hidden", timeout: 60000 }).catch(() => {});
  await app.getByPlaceholder("Search name, brand, coverstock…").fill("TZone");
  await click(app.getByRole("button", { name: /TZone/i }).first());
  await click(app.getByRole("button", { name: "Add to arsenal" }).first());
  await click(app.getByRole("dialog", { name: "Add ball to arsenal" }).getByRole("button", { name: "Add", exact: true }));
  await wait(400);
  await back(app, 2);
  await click(app.getByRole("button", { name: "Spare lines", exact: true }));
  await click(app.getByText("Choose one"));
  await click(app.getByRole("dialog").last().getByRole("button", { name: /TZone/ }));
  await wait(400);
  if (!line) {
    await back(app);
    return;
  }
  await click(app.getByRole("button", { name: "Open spare line for pins 10" }).first());
  const sheet = app.getByRole("dialog").last();
  // A seeded leave opens to read; the pencil makes it a form.
  const edit = sheet.getByRole("button", { name: "Edit spare line" });
  if (await edit.count()) await click(edit);
  const boards = sheet.locator('input[type="number"]');
  await boards.nth(0).fill("36");
  await boards.nth(1).fill("20");
  await boards.nth(1).blur();
  await click(sheet.getByRole("button", { name: "Save spare line" }));
  // Saving leaves the sheet open to read; close it, then leave the screen.
  await wait(600);
  const close = app.getByRole("dialog").last().getByRole("button", { name: "Close" });
  if (await close.count()) await click(close);
  await wait(600);
  await back(app);
}

const RECORD = /^Next( \(|$)/;
/** A fresh rack reads as all down: tap the pins left standing. */
const pinDown = (app, n) => app.locator(`button[aria-label="Pin ${n}, down"]:not([disabled])`);

/** A session at Sunset Lanes with frames 1 to 7 bowled: X X 9/ X 8/ X X. */
async function sessionToFrame8(app, frames = ["X", "X", 7, "X", 4, "X", "X"]) {
  const nav = app.getByRole("navigation");
  await click(nav.getByRole("button", { name: "Home" }));
  // Home's empty state skips the form (ADR-150): with no session yet, the
  // form is opened from the Score tab instead.
  const start = app.getByRole("button", { name: /^(Start session|Start scoring)$/ }).first();
  await start.waitFor();
  if ((await start.textContent())?.includes("Start scoring")) {
    await click(nav.getByRole("button", { name: "Score", exact: true }));
  }
  await click(app.getByRole("button", { name: "Start session" }).first());
  const sheet = app.getByRole("dialog", { name: "Start session" });
  await sheet.getByPlaceholder("Pinecrest Lanes").fill("Sunset Lanes");
  await click(sheet.getByRole("button", { name: "Start session" }));
  const lanes = app.getByRole("dialog", { name: /lanes/i });
  await lanes.waitFor({ state: "visible", timeout: 2500 }).catch(() => {});
  if (await lanes.count()) {
    // One lane, not a pair: a strike ball carries from the last frame on its
    // own lane (ADR-151), and the carry beat wants the frame just bowled.
    await lanes.getByRole("textbox", { name: "First lane" }).fill("11").catch(() => {});
    await click(lanes.getByRole("button", { name: "Close" }));
  }
  await app.getByRole("button", { name: RECORD }).waitFor();
  const strike = () => click(app.getByRole("button", { name: "Strike", exact: true }));
  const spare = async (pin) => {
    await click(pinDown(app, pin));
    await click(app.getByRole("button", { name: RECORD }));
    await click(app.getByRole("button", { name: "Spare", exact: true }));
  };
  for (const f of frames) {
    if (f === "X") await strike();
    else await spare(f);
    await wait(250);
  }
  // The scorer offers to save a line for a spare made in setup. Not the
  // story here, and it would sit over the bottom of every shot.
  await wait(400);
  const offer = app.getByText(/Save this as your line/).first();
  if (await offer.count()) {
    const dismiss = offer.locator("xpath=ancestor::*[.//button][1]").getByRole("button").last();
    await click(dismiss);
  }
}

// --- Takes ------------------------------------------------------------------

// The game: frames 8 to 10, the way a bowler uses it, then the session stats.
await take("game", {
  async setup({ page, app }) {
    await spareSystem(app);
    // The lane view is lazy, and a lazy screen shows its spinner on its first
    // open even with its code in hand. In a fresh browser that first open was
    // the "lane" beat, which flashed a spinner where the lane should land. So
    // it opens once here, from Home's Line visualizer, and the tap in the take
    // goes straight onto the lane.
    await click(app.getByRole("button", { name: /^Line visualizer/ }).first());
    await app.getByText("Laydown", { exact: false }).first().waitFor({ timeout: 15000 }).catch(() => {});
    await wait(500);
    await page.keyboard.press("Escape");
    await wait(600);
    await sessionToFrame8(app);
    await wait(600);
  },
  async run({ app, tap, type, mark, wait }) {
    const ball = app.getByRole("button", { name: /^Ball: / });
    const stance = app.locator('input[title="Stance board"]').first();
    const target = app.locator('input[title="Target board (arrows)"]').first();
    const strike = app.getByRole("button", { name: "Strike", exact: true });
    const spareBtn = app.getByRole("button", { name: "Spare", exact: true });
    const next = app.getByRole("button", { name: RECORD });
    const frame = (n) =>
      app
        .locator(`button[aria-label^="Frame ${n}, shot"], button[aria-label="Go to live entry frame ${n}"]`)
        .first()
        .locator("xpath=../..");
    const lineBox = () => [stance, target];

    await mark("scorer", { x: 0, y: 0, w: 390, h: 640 });
    // The scorer's three cards, for framing a shot on a card's own edges.
    await mark("card", app.locator('button[aria-label="Go to live entry frame 8"]').first().locator("xpath=ancestor::div[contains(@class,'overflow-hidden')][1]"));
    await mark("deck", app.locator('button[aria-label="Pin 1, down"]').first().locator("xpath=ancestor::div[contains(@class,'space-y-2')][1]"));
    await mark("panel", stance.locator("xpath=ancestor::div[contains(@class,'divide-y')][1]"));
    // The Intended line box: LineInput's root, the div that holds its heading
    // row and its four fields.
    await mark("intended", stance.locator("xpath=ancestor::div[./div[contains(@class,'mb-1.5')]][1]"));
    // Frame 8, half done, held long enough to be seen whole before the camera
    // goes in on the Ball button.
    await wait(1800);
    await mark("ball", ball);
    await wait(900);
    await tap(ball, "tap-ball", 200);
    // The picker slides up: mark its rows once it has stopped.
    const picker = app.getByRole("dialog", { name: "Ball" });
    const pick = picker.getByRole("button", { name: /Phaze Crimson/i }).first();
    await wait(650);
    await mark("picker", picker);
    await mark("pick", pick);
    await wait(350);
    await tap(pick, "tap-pick", 600);
    await mark("line", lineBox());
    await tap(stance, "tap-stance", 150);
    await type("20");
    await tap(target, "tap-target", 150);
    await type("10");
    await wait(300);
    await mark("line-set", lineBox());
    // A beat on the eye before it is tapped, so it can be lit first.
    const eye = app.getByRole("button", { name: "View intended line" });
    await wait(300);
    await mark("eye", eye);
    await wait(800);
    await tap(eye, "tap-eye", 300);
    await mark("lane-open", { x: 0, y: 0, w: 390, h: 844 });
    await wait(1600);
    await mark("lane-held", { x: 0, y: 0, w: 390, h: 844 });
    await tap(app.getByRole("dialog", { name: /visualizer/i }).getByRole("button", { name: "Close" }), "tap-close", 500);
    // A beat on the whole scorer before the tap, so the camera can pull back
    // to show where Strike is and then go in on it.
    await mark("strike-wide", [strike, frame(8), ...lineBox()]);
    await wait(1200);
    await mark("strike", [strike, frame(8)]);
    await wait(500);
    await tap(strike, "tap-strike", 700);
    await mark("frame8", frame(8));
    await wait(500);

    // Frame 9: the line carried over, a 2-1 move, then the 10.
    await mark("carry", [ball, ...lineBox()]);
    await wait(1500);
    await tap(stance, "tap-stance2", 450);
    const move = app.getByRole("button", { name: "Move 2-1 in" });
    await mark("moves", [move, stance]);
    await wait(300);
    await tap(move, "tap-move", 600);
    await mark("moved", lineBox());
    await wait(500);
    await stance.first().blur();
    await wait(400);
    await mark("ten", pinDown(app, 10));
    await tap(pinDown(app, 10), "tap-ten", 400);
    await tap(next, "tap-next", 700);
    await mark("spare-set", [ball, ...lineBox()]);
    await wait(900);
    await mark("spare", [spareBtn, frame(9)]);
    await tap(spareBtn, "tap-spare", 700);
    await mark("frame9", frame(9));
    await wait(500);

    // The tenth: three strikes.
    for (let i = 0; i < 3; i++) {
      await mark(`tenth-${i}`, [strike, frame(10)]);
      await tap(strike, `tap-tenth-${i}`, 550);
    }
    await mark("frame10", frame(10));
    await wait(900);

    // The numbers across every night, down to which ball carries.
    const statsTab = app.getByRole("navigation").getByRole("button", { name: "Stats" });
    await mark("stats-btn", statsTab);
    await tap(statsTab, "tap-stats", 1000);
    await mark("stats", { x: 0, y: 0, w: 390, h: 844 });
    await wait(600);
    const balls = app.getByText("Balls", { exact: true }).first();
    await balls.evaluate((el) => el.scrollIntoView({ behavior: "smooth", block: "start" }));
    await wait(1300);
    await mark("balls", balls.locator("xpath=ancestor::section[1] | ancestor::div[contains(@class,'rounded')][1]").last());
    await wait(600);
    await mark("stats-end", { x: 0, y: 0, w: 390, h: 844 });
    await wait(600);
  }
});

// An oil pattern, then the line drawn over it.
await take("patterns", {
  async run({ app, tap, type, mark, wait }) {
    await tap(app.getByRole("button", { name: /Oil patterns/ }).first(), "tap-patterns", 700);
    const search = app.getByRole("searchbox").or(app.getByPlaceholder(/search/i)).first();
    await tap(search, "tap-search", 200);
    await type("Shark", 90);
    await wait(400);
    await tap(app.getByText("2019 PBA Shark 48").first(), "tap-shark", 900);
    await mark("graph", app.getByText("Oil on the lane", { exact: false }).first().locator("xpath=.."));
    await wait(1200);
    await tap(app.getByRole("button", { name: "Try in the line visualizer" }), "tap-try", 1800);
    await mark("oil-lane", { x: 0, y: 0, w: 390, h: 844 });
    await wait(800);
  }
});

// Spare lines: the leave you have most, the grid of leaves.
await take("spares", {
  // On the weeks of history, so the 10 pin's own rate is a real bowler's.
  async setup({ page, app }) {
    await seedHistory(page, app);
    await spareSystem(app);
  },
  async run({ app, tap, mark, wait }) {
    await tap(app.getByRole("button", { name: "Spare lines", exact: true }), "tap-spares", 900);
    await mark("nudge", app.getByText(/most often/).first().locator("xpath=../.."));
    await wait(900);
    await tap(app.getByRole("button", { name: "Open spare line for pins 10" }).first(), "tap-ten", 1200);
    await mark("ten-line", { x: 0, y: 300, w: 390, h: 544 });
    await wait(800);
  }
});

// A spare line typed in for the 10 pin, then one added for the 4-7, on the weeks
// of history (shorts/d06ten.mjs, d07spares.mjs).
await take("spareset", {
  async setup({ page, app }) {
    await seedHistory(page, app);
    await spareSystem(app, { line: false });
  },
  async run({ app, tap, type, mark, wait, swipe }) {
    await tap(app.getByRole("button", { name: "Spare lines", exact: true }), "tap-spares", 1000);
    await mark("list", { x: 0, y: 0, w: 390, h: 844 });
    for (const [pin, stance, target] of [[10, "36", "23.5"], ["4, 7", "13", "11"]]) {
      const key = String(pin).replace(", ", "-");
      const sheet = app.getByRole("dialog").last();
      if (String(pin).includes(",")) {
        // A leave with no line yet: Add spare line, then the pins slid in.
        await tap(app.getByRole("button", { name: "Add spare line" }).first(), `tap-${key}`, 1100);
        await mark(`pins-${key}`, { x: 0, y: 0, w: 390, h: 844 });
        // Tapped one by one: a drag up the sheet would pull the sheet itself.
        for (const n of String(pin).split(", ")) await tap(sheet.locator(`button[aria-label="Pin ${n}, down"]`), `pin-${n}`, 450);
        await wait(400);
      } else {
        await tap(app.getByRole("button", { name: `Open spare line for pins ${pin}` }).first(), `tap-${key}`, 1100);
      }
      const edit = sheet.getByRole("button", { name: "Edit spare line" });
      if (await edit.count()) await tap(edit, `edit-${key}`, 800);
      await mark(`sheet-${key}`, { x: 0, y: 300, w: 390, h: 544 });
      const boards = sheet.locator('input[type="number"]');
      await tap(boards.nth(0), `stance-${key}`, 200);
      await boards.nth(0).fill("");
      await type(stance, 160);
      await wait(300);
      await tap(boards.nth(1), `target-${key}`, 200);
      await boards.nth(1).fill("");
      await type(target, 160);
      await boards.nth(1).blur();
      await mark(`typed-${key}`, { x: 0, y: 300, w: 390, h: 544 });
      await wait(900);
      await tap(sheet.getByRole("button", { name: "Save spare line" }), `save-${key}`, 1000);
      await mark(`saved-${key}`, { x: 0, y: 300, w: 390, h: 544 });
      await wait(900);
      const close = app.getByRole("dialog").last().getByRole("button", { name: "Close" });
      if (await close.count()) await tap(close, `close-${key}`, 900);
    }
    await mark("done", { x: 0, y: 0, w: 390, h: 844 });
    await wait(1200);
    // Then a game where the 4-7 is left: its line fills in on its own.
    await back(app);
    await sessionToFrame8(app, []);
    await wait(800);
    await mark("game", { x: 0, y: 0, w: 390, h: 844 });
    await mark("lineset", app.locator('input[title="Stance board"]').first().locator("xpath=ancestor::div[./div[contains(@class,'mb-1.5')]][1]"));
    await swipe([pinDown(app, 4), pinDown(app, 7)], "slide");
    await wait(700);
    await tap(app.getByRole("button", { name: RECORD }), "tap-next", 1400);
    await mark("filled", { x: 0, y: 0, w: 390, h: 844 });
    await wait(1800);
  }
});

// The lane view's side column (Laydown, Target, Final, where moving the
// line is Pro) hidden from the frame, the Break label too so the Exit label
// reads alone.
async function laneClean(app) {
  await app.locator("body").evaluate(() => {
    for (const p of document.querySelectorAll("p")) {
      if (!p.textContent?.includes("Drag the lane to tilt")) continue;
      let el = p;
      while (el.parentElement && el.getBoundingClientRect().height < 200) el = el.parentElement;
      el.style.visibility = "hidden";
    }
    // The breakpoint's dot sits over the Exit label's board number: its whole
    // group (dot and label) goes.
    for (const t of document.querySelectorAll("text")) if (t.textContent?.startsWith("Break")) (t.parentElement ?? t).style.display = "none";
  });
}

// High Street V2 (a common house pattern): its sheet, then a line in the
// visualizer and where it leaves the oil (shorts/d09oil.mjs, d10sheet.mjs).
await take("highstreet", {
  async run({ app, tap, type, mark, wait }) {
    await tap(app.getByRole("button", { name: /Oil patterns/ }).first(), "tap-patterns", 800);
    await mark("list", { x: 0, y: 0, w: 390, h: 844 });
    const search = app.getByRole("searchbox").or(app.getByPlaceholder(/search/i)).first();
    await tap(search, "tap-search", 200);
    await type("High Street", 90);
    await wait(700);
    await mark("found", { x: 0, y: 0, w: 390, h: 844 });
    await tap(app.getByText(/High Street V2/).first(), "tap-pattern", 1300);
    await mark("sheet", { x: 0, y: 0, w: 390, h: 844 });
    await mark("dist", { x: 12, y: 112, w: 178, h: 60 });
    await mark("ratio", { x: 12, y: 182, w: 178, h: 60 });
    await mark("chart", { x: 12, y: 258, w: 366, h: 440 });
    await wait(2500);
    await tap(app.getByRole("button", { name: "Try in the line visualizer" }), "tap-try", 1800);
    for (const [l, v] of [["Laydown", "24"], ["Target", "19.5"], ["Final", "17.5"]]) {
      await app.locator(`input[aria-label="${l}"]`).evaluate((el, v) => {
        const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
        el.focus(); set.call(el, v);
        el.dispatchEvent(new Event("input", { bubbles: true }));
        el.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
        el.blur();
      }, v);
    }
    await wait(300);
    await laneClean(app);
    await wait(900);
    await mark("lane", { x: 0, y: 0, w: 390, h: 844 });
    await mark("exit", { x: 120, y: 160, w: 240, h: 140 });
    await wait(2200);
    await tap(app.getByRole("button", { name: "Top-down" }), "tap-td", 1200);
    await laneClean(app);
    await mark("td", { x: 0, y: 0, w: 390, h: 844 });
    await wait(2200);
  }
});

// The 2-4-6 spare system from the 10 pin line: the 10, 6 and 3 pin lines
// typed with the feet kept at 36 and only the target moved, each seen on the
// lane (shorts/spare246.mjs).
await take("spare246", {
  async setup({ page, app }) {
    await seedHistory(page, app);
    await spareSystem(app, { line: false });
  },
  async run({ app, tap, type, mark, wait }) {
    await tap(app.getByRole("button", { name: "Spare lines", exact: true }), "tap-spares", 1000);
    for (const [pin, target] of [[10, "23.5"], [6, "25.5"], [3, "27.5"]]) {
      await tap(app.getByRole("button", { name: `Open spare line for pins ${pin}` }).first(), `tap-${pin}`, 1100);
      const sheet = app.getByRole("dialog").last();
      const edit = sheet.getByRole("button", { name: "Edit spare line" });
      if (await edit.count()) await tap(edit, `edit-${pin}`, 800);
      await mark(`sheet-${pin}`, { x: 0, y: 300, w: 390, h: 544 });
      const boards = sheet.locator('input[type="number"]');
      await tap(boards.nth(0), `stance-${pin}`, 200);
      await boards.nth(0).fill("");
      await type("36", 160);
      await wait(250);
      await tap(boards.nth(1), `target-${pin}`, 200);
      await boards.nth(1).fill("");
      await type(target, 160);
      await boards.nth(1).blur();
      await mark(`typed-${pin}`, { x: 0, y: 300, w: 390, h: 544 });
      await wait(800);
      await tap(sheet.getByRole("button", { name: "View line on the lane" }), `tap-eye-${pin}`, 1500);
      const view = app.getByRole("button", { name: "Top-down" });
      if (await view.count()) { await view.click(); await wait(1000); }
      await laneClean(app);
      await wait(300);
      await mark(`lane-${pin}`, { x: 0, y: 0, w: 390, h: 844 });
      await wait(2200);
      await app.locator("body").press("Escape");
      await wait(900);
      await tap(app.getByRole("dialog").last().getByRole("button", { name: "Save spare line" }), `save-${pin}`, 1000);
      await wait(600);
      const close = app.getByRole("dialog").last().getByRole("button", { name: "Close" });
      if (await close.count()) await tap(close, `close-${pin}`, 900);
    }
    await mark("done", { x: 0, y: 0, w: 390, h: 844 });
    await wait(1500);
    // Then a game where the 6 pin is left: its line fills in on its own.
    await back(app);
    await sessionToFrame8(app, []);
    await wait(800);
    await mark("game", { x: 0, y: 0, w: 390, h: 844 });
    await mark("lineset", app.locator('input[title="Stance board"]').first().locator("xpath=ancestor::div[./div[contains(@class,'mb-1.5')]][1]"));
    await tap(pinDown(app, 6), "pin-6", 700);
    await tap(app.getByRole("button", { name: RECORD }), "tap-next", 1400);
    await mark("filled", { x: 0, y: 0, w: 390, h: 844 });
    await wait(1800);
  }
});

// The 3-6-9 spare system from the 10 pin line (Elliot 25 Dec): the target
// kept at 20 and only the feet moved, 36, 33 and 30, each line seen on the
// whole lane down to the pins (shorts/spare369.mjs). Needs 0.135.4, where
// the spare line is drawn from the feet through the target.
await take("spare369", {
  async setup({ page, app }) {
    await seedHistory(page, app);
    await spareSystem(app, { line: false });
  },
  async run({ app, tap, type, mark, wait }) {
    await tap(app.getByRole("button", { name: "Spare lines", exact: true }), "tap-spares", 1000);
    for (const [pin, stance] of [[10, "36"], [6, "33"], [3, "30"]]) {
      await tap(app.getByRole("button", { name: `Open spare line for pins ${pin}` }).first(), `tap-${pin}`, 1100);
      const sheet = app.getByRole("dialog").last();
      const edit = sheet.getByRole("button", { name: "Edit spare line" });
      if (await edit.count()) await tap(edit, `edit-${pin}`, 800);
      await mark(`sheet-${pin}`, { x: 0, y: 300, w: 390, h: 544 });
      const boards = sheet.locator('input[type="number"]');
      await tap(boards.nth(0), `stance-${pin}`, 200);
      await boards.nth(0).fill("");
      await type(stance, 160);
      await wait(250);
      await tap(boards.nth(1), `target-${pin}`, 200);
      await boards.nth(1).fill("");
      await type("20", 160);
      await boards.nth(1).blur();
      await mark(`typed-${pin}`, { x: 0, y: 300, w: 390, h: 544 });
      await wait(800);
      await tap(sheet.getByRole("button", { name: "View line on the lane" }), `tap-eye-${pin}`, 1500);
      const view = app.getByRole("button", { name: "Top-down" });
      if (await view.count()) { await view.click(); await wait(1000); }
      await laneClean(app);
      await wait(300);
      await mark(`lane-${pin}`, { x: 0, y: 0, w: 390, h: 844 });
      await wait(2200);
      await app.locator("body").press("Escape");
      await wait(900);
      await tap(app.getByRole("dialog").last().getByRole("button", { name: "Save spare line" }), `save-${pin}`, 1000);
      await wait(600);
      const close = app.getByRole("dialog").last().getByRole("button", { name: "Close" });
      if (await close.count()) await tap(close, `close-${pin}`, 900);
    }
    await mark("done", { x: 0, y: 0, w: 390, h: 844 });
    await wait(1500);
    // Then a game where the 6 pin is left: its line fills in on its own.
    await back(app);
    await sessionToFrame8(app, []);
    await wait(800);
    await mark("game", { x: 0, y: 0, w: 390, h: 844 });
    await mark("lineset", app.locator('input[title="Stance board"]').first().locator("xpath=ancestor::div[./div[contains(@class,'mb-1.5')]][1]"));
    await tap(pinDown(app, 6), "pin-6", 700);
    await tap(app.getByRole("button", { name: RECORD }), "tap-next", 1400);
    await mark("filled", { x: 0, y: 0, w: 390, h: 844 });
    await wait(1800);
  }
});

// The ball catalog: search, a ball's page.
await take("catalog", {
  async run({ page, app, tap, type, mark, wait }) {
    await tap(app.getByRole("button", { name: /^Ball catalog/ }), "tap-catalog", 900);
    await mark("list", { x: 0, y: 0, w: 390, h: 844 });
    await wait(300);
    // A thumb's flick down the list: the wheel in small steps, easing off.
    await mark("scroll", { x: 0, y: 0, w: 390, h: 844 });
    await page.mouse.move(195 * SCALE, 560 * SCALE);
    for (let k = 0; k < 40; k++) {
      await page.mouse.wheel(0, 70 * (1 - k / 48));
      await wait(30);
    }
    await mark("scrolled", { x: 0, y: 0, w: 390, h: 844 });
    await wait(500);
    const search = app.getByPlaceholder("Search name, brand, coverstock…");
    await tap(search, "tap-search", 200);
    await type("Phaze", 90);
    // The list filters a moment after the last key: tap once it has settled.
    await wait(1100);
    // Scoped to the catalog: the bag under it has a Phaze Crimson button too.
    await tap(app.getByRole("dialog", { name: "Catalog" }).getByRole("button", { name: /Phaze Crimson/i }).first(), "tap-ball", 1200);
    await mark("ball", { x: 0, y: 0, w: 390, h: 844 });
    await wait(800);
  }
});

/** The weeks of history (../history.mjs), then the app reloaded onto them. */
async function seedHistory(page, app) {
  const frame = page.frames().find((f) => f.url().includes("/app"));
  await writeHistory(frame);
  await frame.evaluate(() => location.reload());
  await wait(1500);
  await app.getByRole("navigation").first().waitFor();
  await wait(800);
}

// History: every night, kept on the phone.
await take("history", {
  async setup({ page, app }) {
    await seedHistory(page, app);
  },
  async run({ app, tap, mark, wait }) {
    await tap(app.getByRole("navigation").getByRole("button", { name: "History" }), "tap-history", 900);
    await mark("list", { x: 0, y: 0, w: 390, h: 844 });
    await wait(1200);
  }
});

// The arsenal: every ball the bowler owns, from the balls beside the greeting
// on Home (Home has no Arsenal button).
await take("arsenal", {
  async setup({ app }) {
    // A league bowler's bag is bigger than the saved bowler's five.
    for (const [query, name] of [["Dynasty", /Black Widow 3\.0 Dynasty/], ["Hy-Road Pearl", /Hy-Road Pearl/], ["Summit Peak", /Summit Peak/], ["Idol Helios", /Idol Helios/]]) {
      await click(app.getByRole("button", { name: /^Ball catalog/ }));
      await wait(500);
      await app.getByText(/Syncing catalog/).waitFor({ state: "hidden", timeout: 60000 }).catch(() => {});
      await app.getByPlaceholder("Search name, brand, coverstock…").fill(query);
      await wait(700);
      await click(app.getByRole("dialog", { name: "Catalog" }).getByRole("button", { name }).first());
      await click(app.getByRole("button", { name: "Add to arsenal" }).first());
      await click(app.getByRole("dialog", { name: "Add ball to arsenal" }).getByRole("button", { name: "Add", exact: true }));
      await wait(400);
      await back(app, 2);
    }
    await wait(800);
  },
  async run({ app, tap, mark, wait }) {
    await mark("home", { x: 0, y: 0, w: 390, h: 844 });
    await wait(500);
    await tap(app.getByRole("button", { name: /^Arsenal/ }), "tap-arsenal", 900);
    await mark("list", { x: 0, y: 0, w: 390, h: 844 });
    await wait(1400);
  }
});

// Stats across the weeks of history: the average and the trend at the top.
await take("stats", {
  async setup({ page, app }) {
    await seedHistory(page, app);
  },
  async run({ app, tap, mark, wait }) {
    await tap(app.getByRole("navigation").getByRole("button", { name: "Stats" }), "tap-stats", 1200);
    await mark("top", { x: 0, y: 0, w: 390, h: 844 });
    const average = app.getByText("Average", { exact: true }).first().locator("xpath=ancestor::section[1] | ancestor::div[contains(@class,'rounded')][1]").last();
    await mark("average", average);
    await mark("trend", app.getByText("Your score per finished game.").first().locator("xpath=ancestor::*[contains(@class,'rounded-xl')][1]"));
    await wait(1600);
  }
});

// The night's share card: a finished game, then the card it makes (shorts/).
await take("share", {
  async setup({ app }) {
    await sessionToFrame8(app);
    for (let i = 0; i < 5; i++) {
      await click(app.getByRole("button", { name: "Strike", exact: true }));
      await wait(250);
    }
    await wait(1200);
    // The end of a game may offer the card itself; the take opens it from the header.
    const offer = app.getByRole("button", { name: /^(Not now|Dismiss share offer)$/ }).first();
    if (await offer.count()) await click(offer);
    await wait(400);
  },
  async run({ app, tap, mark, wait }) {
    await mark("scorer", { x: 0, y: 0, w: 390, h: 844 });
    await wait(600);
    await tap(app.getByRole("button", { name: "Share this session" }).first(), "tap-share", 1400);
    const dialog = app.getByRole("dialog", { name: "Share image" }).last();
    await dialog.waitFor().catch(() => {});
    await wait(800);
    await mark("card", dialog.locator("img").first());
    await wait(1800);
  }
});

// The same card for an everyday league game (about 197, four strikes), for
// posts that are not about a big night.
await take("share2", {
  async setup({ app }) {
    await sessionToFrame8(app, [10, "X", 7, 10, "X", 4, 10, "X", 6, 10]);
    await click(app.getByRole("button", { name: "Strike", exact: true }));
    await wait(1200);
    const offer = app.getByRole("button", { name: /^(Not now|Dismiss share offer)$/ }).first();
    if (await offer.count()) await click(offer);
    const line = app.getByText(/Save this as your line/).first();
    if (await line.count()) await click(line.locator("xpath=ancestor::*[.//button][1]").getByRole("button").last());
    await wait(400);
  },
  async run({ app, tap, mark, wait }) {
    await mark("scorer", { x: 0, y: 0, w: 390, h: 844 });
    await wait(600);
    await tap(app.getByRole("button", { name: "Share this session" }).first(), "tap-share", 1400);
    const dialog = app.getByRole("dialog", { name: "Share image" }).last();
    await dialog.waitFor().catch(() => {});
    await wait(800);
    await mark("card", dialog.locator("img").first());
    await wait(1800);
  }
});

// The layout lab: the drilled ball, then a preset applied (shorts/).
await take("layout", {
  async run({ app, tap, mark, wait }) {
    await tap(app.getByRole("button", { name: /^Layouts/ }).first(), "tap-layouts", 1800);
    await mark("lab", { x: 0, y: 0, w: 390, h: 844 });
    await wait(1200);
    await tap(app.getByRole("button", { name: /^Presets/ }).first(), "tap-presets", 700);
    await mark("menu", app.getByText("Pin down", { exact: true }).first().locator("xpath=ancestor::*[.//*[text()='Benchmark']][1]"));
    await tap(app.getByText("Pin down", { exact: true }).first(), "tap-preset", 700);
    const replace = app.getByRole("button", { name: "Replace", exact: true });
    if (await replace.count()) await tap(replace.first(), "tap-replace", 900);
    await mark("changed", { x: 0, y: 0, w: 390, h: 844 });
    await wait(1600);
  }
});

// The layout lab's sliders dragged by a finger, so the ball and its bars
// change with each number (shorts/newball.mjs).
await take("layoutdrag", {
  async run({ page, app, tap, mark, wait, drag }) {
    await tap(app.getByRole("button", { name: /^Layouts/ }).first(), "tap-layouts", 1800);
    await mark("lab", { x: 0, y: 0, w: 390, h: 844 });
    await wait(900);
    await drag(app.getByLabel("Drill angle", { exact: true }), 70, "drill");
    await wait(500);
    await drag(app.getByLabel("Pin to PAP", { exact: true }), 4, "pin");
    await wait(500);
    await drag(app.getByLabel("VAL angle", { exact: true }), 35, "val");
    await mark("dragged", { x: 0, y: 0, w: 390, h: 844 });
    await wait(1600);
  }
});

// A ball's layout typed in on its own page (free), then the ball graph
// (shorts/d02.mjs).
await take("ballgraph", {
  // The saved bowler's catalog can be older than the app's: let it sync once
  // first, so the catalog opens on its list and not on "Loading catalog".
  async setup({ app }) {
    await click(app.getByRole("button", { name: /^Ball catalog/ }));
    await wait(500);
    await app.getByText(/Syncing catalog|Loading catalog/).first().waitFor({ state: "hidden", timeout: 60000 }).catch(() => {});
    await app.getByPlaceholder("Search name, brand, coverstock…").first().waitFor({ timeout: 30000 });
    await wait(800);
    await back(app);
    await wait(600);
  },
  async run({ page, app, tap, type, mark, wait, drag }) {
    await tap(app.getByRole("button", { name: /^Arsenal/ }).first(), "tap-arsenal", 900);
    await mark("list", { x: 0, y: 0, w: 390, h: 844 });
    await wait(600);
    await tap(app.getByRole("button", { name: "Add ball" }), "tap-add", 1000);
    await tap(app.getByRole("button", { name: /Link to catalog/ }), "tap-link", 1000);
    await tap(app.getByPlaceholder("Search name, brand, coverstock…").last(), "tap-search", 200);
    await type("Hy-Road", 90);
    await wait(1100);
    await mark("found", { x: 0, y: 0, w: 390, h: 844 });
    await tap(app.getByRole("button", { name: /Hy-Road/ }).first(), "tap-ball", 1100);
    await mark("linked", { x: 0, y: 0, w: 390, h: 844 });
    await tap(app.getByRole("button", { name: /^Add layout/ }), "tap-add-layout", 1000);
    await mark("layout", { x: 0, y: 0, w: 390, h: 844 });
    await drag(app.getByLabel("Drill angle", { exact: true }).last(), 70, "drill");
    await wait(400);
    await drag(app.getByLabel("Pin to PAP", { exact: true }).last(), 5.5, "pin");
    await wait(400);
    await drag(app.getByLabel("VAL angle", { exact: true }).last(), 40, "val");
    await mark("typed", { x: 0, y: 0, w: 390, h: 844 });
    await wait(1000);
    await tap(app.getByRole("dialog").last().getByRole("button", { name: "Add", exact: true }), "tap-save", 1200);
    await mark("saved", { x: 0, y: 0, w: 390, h: 844 });
    await wait(800);
    await tap(app.getByRole("button", { name: "Ball graph" }), "tap-graph", 1500);
    await mark("graph", { x: 0, y: 0, w: 390, h: 844 });
    await wait(2000);
  }
});

// Scoring a few frames from a fresh game, the quick way: Strike, a finger
// slid over the pins left standing, Next, Spare (shorts/quickscore.mjs).
await take("quickscore", {
  async setup({ app }) {
    await sessionToFrame8(app, []);
    await wait(600);
    // A ball picked first, as a bowler does at the start of a game.
    await click(app.getByRole("button", { name: /^Ball: / }));
    await click(app.getByRole("dialog").last().getByRole("button", { name: /Phaze Crimson/ }).first());
    await wait(600);
  },
  async run({ app, tap, type, mark, wait, swipe }) {
    const strike = app.getByRole("button", { name: "Strike", exact: true });
    const spareBtn = app.getByRole("button", { name: "Spare", exact: true });
    const next = app.getByRole("button", { name: RECORD });
    const pin = (n) => pinDown(app, n);
    await mark("scorer", { x: 0, y: 0, w: 390, h: 640 });
    await mark("sheet", app.locator('button[aria-label^="Frame 1, shot"], button[aria-label="Go to live entry frame 1"]').first().locator("xpath=ancestor::div[contains(@class,'overflow-hidden')][1]"));
    await mark("deck", app.locator('button[aria-label="Pin 1, down"]').first().locator("xpath=ancestor::div[contains(@class,'space-y-2')][1]"));
    await wait(1500);
    // Frame 1: a strike.
    await tap(strike, "strike1", 1300);
    // Frame 2: the 3-6-10 left, one slide of the finger, then the spare.
    await mark("f2", { x: 0, y: 0, w: 390, h: 640 });
    await swipe([pin(3), pin(6), pin(10)], "slide");
    await wait(700);
    await tap(next, "next2", 1000);
    await tap(spareBtn, "spare2", 1300);
    // Frame 3: a 10 pin, one tap, then the spare.
    await tap(pin(10), "pin10", 600);
    await tap(next, "next3", 1000);
    await tap(spareBtn, "spare3", 1300);
    // Frame 4: a strike. Frame 5: the 4-7 slid, then the spare.
    await tap(strike, "strike4", 1300);
    await swipe([pin(4), pin(7)], "slide5");
    await wait(600);
    await tap(next, "next5", 1000);
    await tap(spareBtn, "spare5", 1300);
    await mark("end", { x: 0, y: 0, w: 390, h: 640 });
    await wait(1800);
    // Frame 6: the line typed once, then a strike; frame 7, same lane and the
    // same ball, opens with that line already in the box (ADR-113).
    const stance = app.locator('input[title="Stance board"]').first();
    const target = app.locator('input[title="Target board (arrows)"]').first();
    await mark("intended", stance.locator("xpath=ancestor::div[./div[contains(@class,'mb-1.5')]][1]"));
    await tap(stance, "tap-stance", 200);
    await type("18", 180);
    await tap(target, "tap-target", 200);
    await type("12", 180);
    await target.blur();
    await mark("lineset", { x: 0, y: 0, w: 390, h: 844 });
    await wait(1000);
    await tap(strike, "strike6", 1200);
    await mark("carried", { x: 0, y: 0, w: 390, h: 844 });
    await wait(2200);
  }
});

// The game plan across the weeks of history (shorts/).
await take("gameplan", {
  async setup({ page, app }) {
    await seedHistory(page, app);
  },
  async run({ app, tap, mark, wait, page }) {
    await tap(app.getByRole("button", { name: /^Game plan/ }).first(), "tap-plan", 1600);
    await mark("plan", { x: 0, y: 0, w: 390, h: 844 });
    await wait(800);
    await page.mouse.move(195 * SCALE, 500 * SCALE);
    for (let i = 0; i < 6; i++) {
      await page.mouse.wheel(0, 160);
      await wait(260);
    }
    await mark("scrolled", { x: 0, y: 0, w: 390, h: 844 });
    await wait(1200);
  }
});

// The Pro page: what Pro adds (shorts/).
await take("pro", {
  async run({ app, tap, mark, wait, page }) {
    await tap(app.getByRole("navigation").getByRole("button", { name: "Settings" }), "tap-settings", 900);
    await tap(app.getByRole("button", { name: /^(Headpin Pro|Get Headpin Pro)/ }).first(), "tap-pro", 1600);
    await mark("pro", { x: 0, y: 0, w: 390, h: 844 });
    await wait(700);
    await page.mouse.move(195 * SCALE, 500 * SCALE);
    for (let i = 0; i < 14; i++) {
      await page.mouse.wheel(0, 180);
      await wait(280);
    }
    await mark("scrolled", { x: 0, y: 0, w: 390, h: 844 });
    await wait(1000);
  }
});

// --- Takes for days 31 to 58 (shorts/) ---------------------------------------

/** Stats, from the tab, with the mouse over the list so the wheel scrolls it. */
async function openStats(app, tap, page) {
  await tap(app.getByRole("navigation").getByRole("button", { name: "Stats" }), "tap-stats", 1200);
  await page.mouse.move(195 * SCALE, 500 * SCALE);
}

// Spare % by leave: every leave ranked, then the one that costs the most.
await take("leaves", {
  async setup({ page, app }) {
    await seedHistory(page, app);
  },
  async run({ page, app, tap, mark, wait }) {
    await openStats(app, tap, page);
    await mark("top", { x: 0, y: 0, w: 390, h: 844 });
    const spares = app.getByText("of makeables made").first().locator("xpath=ancestor::*[contains(@class,'rounded')][1]");
    await reveal(spares);
    await wait(700);
    await mark("spares", spares);
    await wait(900);
    await tap(app.getByRole("button", { name: /^View all \d+ leaves/ }), "tap-all", 1300);
    await mark("all", { x: 0, y: 0, w: 390, h: 844 });
    await wait(1200);
    await tap(app.getByRole("dialog").getByRole("button", { name: "Open Pin 10" }).first(), "tap-ten", 1400);
    await mark("ten", { x: 0, y: 0, w: 390, h: 844 });
    await wait(1600);
  }
});

// The first ball card: pocket, carry, strike.
await take("firstball", {
  async setup({ page, app }) {
    await seedHistory(page, app);
  },
  async run({ page, app, tap, mark, wait }) {
    await openStats(app, tap, page);
    await mark("top", { x: 0, y: 0, w: 390, h: 844 });
    const card = app.getByText("First ball", { exact: true }).first().locator("xpath=ancestor::*[contains(@class,'rounded')][1]");
    await mark("card", card);
    await mark("pocket", app.getByText("Pocket", { exact: true }).last().locator("xpath=.."));
    await mark("carry", app.getByText("Carry", { exact: true }).last().locator("xpath=.."));
    await wait(1400);
    await page.mouse.wheel(0, 900);
    await wait(900);
    const balls = app.getByText("Balls", { exact: true }).first().locator("xpath=ancestor::*[contains(@class,'rounded')][1]");
    await reveal(balls);
    await wait(700);
    await mark("balls", balls);
    await wait(1600);
  }
});

// Per lane: pick the house, then lane 8, and the ball rows count only that lane.
await take("lanefilter", {
  async setup({ page, app }) {
    // The night on lanes 7 and 8 was bowled with one ball; give each game
    // its own ball from the bag, so lane 8 has a row per ball to compare.
    const frame = page.frames().find((f) => f.url().includes("/app"));
    await writeHistory(frame);
    await frame.evaluate(async () => {
      const { db } = await import("/src/db/bowlingDb.ts");
      const bag = (await db.balls.toArray()).filter((b) => !b.is_spare_ball).map((b) => b.id);
      const games = (await db.games.toArray()).filter((g) => (g.lanes ?? []).includes("8"));
      for (const [k, g] of games.sort((a, b) => a.game_number - b.game_number).entries()) {
        const ball = bag[k % bag.length];
        for (const fr of await db.frames.where("game_id").equals(g.id).toArray())
          await db.frames.update(fr.id, { shots: fr.shots.map((s, j) => (j === 0 || s.pins_standing.length === 0 && j === 0 ? { ...s, ball_id: ball } : s)) });
      }
    });
    await frame.evaluate(() => location.reload());
    await wait(1500);
    await app.getByRole("navigation").first().waitFor();
    await wait(800);
  },
  async run({ page, app, tap, mark, wait }) {
    await openStats(app, tap, page);
    await mark("top", { x: 0, y: 0, w: 390, h: 844 });
    await wait(600);
    await tap(app.getByRole("button", { name: /^Filters/ }).first(), "tap-filters", 900);
    await mark("sheet", { x: 0, y: 0, w: 390, h: 844 });
    // The alley list is a native select, which the screencast never shows,
    // so the house that has lane 8 goes straight into the field.
    const house = await page.frames().find((f) => f.url().includes("/app")).evaluate(async () => {
      const { db } = await import("/src/db/bowlingDb.ts");
      const g = (await db.games.toArray()).find((x) => (x.lanes ?? []).includes("8"));
      return (await db.sessions.get(g.session_id)).alley_name;
    });
    const field = app.locator("#filter-alley");
    await mark("alley", field);
    if ((await field.inputValue()) !== house) {
      await tap(field, "tap-alley", 500);
      await field.selectOption({ label: house });
      await wait(900);
    }
    const eight = app.getByRole("dialog").getByRole("button", { name: "8", exact: true });
    await reveal(eight);
    await wait(400);
    await mark("lanes", eight.locator("xpath=.."));
    await tap(eight, "tap-eight", 900);
    await mark("picked", eight.locator("xpath=.."));
    await tap(app.getByRole("button", { name: "Done" }).last(), "tap-done", 1200);
    await mark("chips", { x: 0, y: 0, w: 390, h: 300 });
    await wait(600);
    await page.mouse.wheel(0, 900);
    await wait(900);
    const balls = app.getByText("Balls", { exact: true }).first().locator("xpath=ancestor::*[contains(@class,'rounded')][1]");
    await reveal(balls);
    await wait(700);
    await mark("balls", balls);
    await wait(1800);
  }
});

// Lane notes: a note written for a lane, there the next time.
await take("lanenotes", {
  async run({ app, tap, type, mark, wait }) {
    await tap(app.getByRole("button", { name: "Lane notes" }).first(), "tap-notes", 1100);
    await mark("empty", { x: 0, y: 0, w: 390, h: 844 });
    await tap(app.getByRole("button", { name: "Add a lane note" }), "tap-add", 1000);
    await mark("sheet", { x: 0, y: 0, w: 390, h: 844 });
    await tap(app.getByPlaceholder("Pinecrest Lanes"), "tap-alley", 300);
    await type("Sunset Lanes", 60);
    await tap(app.getByRole("dialog").getByPlaceholder("12"), "tap-lane", 300);
    await type("11", 90);
    await tap(app.getByPlaceholder(/How this lane plays/), "tap-text", 400);
    await type("Dry outside 8 by game 2. Move 2 left, eyes 1.", 55);
    await mark("typed", app.getByPlaceholder(/How this lane plays/));
    await wait(700);
    await tap(app.getByRole("dialog").getByRole("button", { name: "Add", exact: true }), "tap-save", 1200);
    await mark("saved", { x: 0, y: 0, w: 390, h: 844 });
    await wait(1600);
  }
});

// A lane note written, then a new session at that house opening its notes
// from the scorer (shorts/housenotes.mjs, d08).
await take("lanenotes2", {
  async run({ app, tap, type, mark, wait }) {
    await tap(app.getByRole("button", { name: "Lane notes" }).first(), "tap-notes", 1100);
    await mark("empty", { x: 0, y: 0, w: 390, h: 844 });
    await tap(app.getByRole("button", { name: "Add a lane note" }), "tap-add", 1000);
    await mark("sheet", { x: 0, y: 0, w: 390, h: 844 });
    await tap(app.getByPlaceholder("Pinecrest Lanes"), "tap-alley", 300);
    await type("Sunset Lanes", 60);
    await tap(app.getByRole("dialog").getByPlaceholder("12"), "tap-lane", 300);
    await type("11", 90);
    await tap(app.getByPlaceholder(/How this lane plays/), "tap-text", 400);
    await type("Dry outside 8 by game 2. Moved 2 left.", 55);
    await mark("typed", app.getByPlaceholder(/How this lane plays/));
    await wait(700);
    await tap(app.getByRole("dialog").getByRole("button", { name: "Add", exact: true }), "tap-save", 1200);
    await mark("saved", { x: 0, y: 0, w: 390, h: 844 });
    await wait(1200);
    await back(app);
    await sessionToFrame8(app, []);
    await mark("session", { x: 0, y: 0, w: 390, h: 844 });
    await wait(1200);
    await tap(app.getByRole("button", { name: "Open session sheet and lane notes" }), "tap-sheet", 1000);
    await tap(app.getByText("Lanes", { exact: true }).first(), "tap-lanes", 1000);
    await mark("panel", { x: 0, y: 0, w: 390, h: 844 });
    await wait(2000);
  }
});

// lanenotes2, then the Lane notes list with notes for several alleys and
// lanes (d08 v3, Elliot 25 Dec: end on every alley and lane in one place).
// The other alleys' notes are written straight to the database while the
// session sheet is open, then the app reloads, so the list opens with them
// beside the new one.
await take("lanenotes3", {
  async run({ page, app, tap, type, mark, wait }) {
    await tap(app.getByRole("button", { name: "Lane notes" }).first(), "tap-notes", 1100);
    await mark("empty", { x: 0, y: 0, w: 390, h: 844 });
    await tap(app.getByRole("button", { name: "Add a lane note" }), "tap-add", 1000);
    await mark("sheet", { x: 0, y: 0, w: 390, h: 844 });
    await tap(app.getByPlaceholder("Pinecrest Lanes"), "tap-alley", 300);
    await type("Sunset Lanes", 60);
    await tap(app.getByRole("dialog").getByPlaceholder("12"), "tap-lane", 300);
    await type("11", 90);
    await tap(app.getByPlaceholder(/How this lane plays/), "tap-text", 400);
    await type("Dry outside 8 by game 2. Moved 2 left.", 55);
    await mark("typed", app.getByPlaceholder(/How this lane plays/));
    await wait(700);
    await tap(app.getByRole("dialog").getByRole("button", { name: "Add", exact: true }), "tap-save", 1200);
    await mark("saved", { x: 0, y: 0, w: 390, h: 844 });
    await wait(1200);
    await back(app);
    await sessionToFrame8(app, []);
    await mark("session", { x: 0, y: 0, w: 390, h: 844 });
    await wait(1200);
    await tap(app.getByRole("button", { name: "Open session sheet and lane notes" }), "tap-sheet", 1000);
    await tap(app.getByText("Lanes", { exact: true }).first(), "tap-lanes", 1000);
    await mark("panel", { x: 0, y: 0, w: 390, h: 844 });
    await wait(2000);
    const frame = page.frames().find((f) => f.url().includes("/app"));
    await frame.evaluate(() => new Promise((done, fail) => {
      const notes = [
        ["Sunset Lanes", "12", "Hooks early. Stand 3 right of 11."],
        ["Sunset Lanes", "21", "Tight. Hold the line, more speed."],
        ["Pinecrest Lanes", "3", "Pair plays wide. Fine at 10 on the arrows."],
        ["Pinecrest Lanes", "4", "Carry is weak. Ball down."],
        ["Pinecrest Lanes", "17", "Fresh at 7 PM, tight by game 3."],
        ["Riverside Bowl", "7", "Left lane dries fast. Move left by game 2."],
        ["Riverside Bowl", "8", "Holds well. Stay at 15."],
        ["Starlight Lanes", "15", "Long oil. Play straighter."]
      ];
      const open = indexedDB.open("BowlingCompanionDB");
      open.onerror = () => fail(open.error);
      open.onsuccess = () => {
        const tx = open.result.transaction("lane_notes", "readwrite");
        for (const [alley, lane, text] of notes) tx.objectStore("lane_notes").add({ alley, lane, notes: text });
        tx.oncomplete = () => { open.result.close(); done(); };
        tx.onerror = () => fail(tx.error);
      };
    }));
    // Dexie caches its live queries and never sees a raw write, so reload.
    await frame.evaluate(() => location.reload());
    await wait(1500);
    await app.getByRole("navigation").first().waitFor();
    await wait(800);
    // The reload brings back the session with its sheet open: close it, go Home.
    await page.keyboard.press("Escape");
    await wait(800);
    await tap(app.getByRole("navigation").getByRole("button", { name: "Home" }), "tap-home", 1200);
    await mark("home");
    await tap(app.getByRole("button", { name: "Lane notes" }).first(), "tap-notes2", 1200);
    await mark("list", { x: 0, y: 0, w: 390, h: 844 });
    await wait(1500);
    await page.mouse.move(195 * 2, 600 * 2);
    for (let k = 0; k < 6; k++) { await page.mouse.wheel(0, 90); await wait(160); }
    await mark("scrolled", { x: 0, y: 0, w: 390, h: 844 });
    await wait(2000);
  }
});

// Ball compare (Elliot 25 Dec: ball comparison, and against your arsenal):
// three catalog balls picked, side by side at their weights, then the graph
// with the bowler's own bag on it. All free (ADR-258, docs/PRO-LAUNCH.md).
await take("compare", {
  async setup({ app }) {
    await click(app.getByRole("button", { name: /^Ball catalog/ }));
    await wait(500);
    await app.getByText(/Syncing catalog|Loading catalog/).first().waitFor({ state: "hidden", timeout: 60000 }).catch(() => {});
    await app.getByPlaceholder("Search name, brand, coverstock…").first().waitFor({ timeout: 30000 });
    await wait(800);
    await back(app);
    await wait(600);
  },
  async run({ page, app, tap, type, mark, wait }) {
    await tap(app.getByRole("button", { name: /^Ball catalog/ }), "tap-catalog", 1000);
    await mark("list", { x: 0, y: 0, w: 390, h: 844 });
    await tap(app.getByRole("button", { name: "Select to compare" }), "tap-select", 800);
    await mark("selecting", { x: 0, y: 0, w: 390, h: 844 });
    const search = app.getByPlaceholder("Search name, brand, coverstock…");
    // Far apart on the graph (Elliot 25 Dec): a strong asymmetric, a mid
    // symmetric and a urethane, low RG and high diff to high RG and low diff.
    for (const [i, q] of ["Summit Peak", "Max Thrill Solid", "Black Pearl Urethane"].entries()) {
      await tap(search, `tap-search-${i}`, 200);
      await search.fill("");
      await type(q, 80);
      await wait(1100);
      await tap(app.getByRole("button", { name: new RegExp(`^Compare ${q.replace(/[.]/g, "\\.")}`) }).first(), `pick-${i}`, 900);
    }
    await mark("tray", { x: 0, y: 600, w: 390, h: 244 });
    await wait(600);
    await tap(app.getByRole("button", { name: "Compare", exact: true }).last(), "tap-compare", 1300);
    await mark("specs", { x: 0, y: 0, w: 390, h: 844 });
    await wait(1600);
    await page.mouse.move(195 * 2, 600 * 2);
    for (let k = 0; k < 5; k++) { await page.mouse.wheel(0, 80); await wait(160); }
    await mark("specs2", { x: 0, y: 0, w: 390, h: 844 });
    await wait(1600);
    await tap(app.getByRole("button", { name: "Graph" }).or(app.getByRole("radio", { name: "Graph" })).first(), "tap-graph", 1400);
    await mark("graph", { x: 0, y: 0, w: 390, h: 844 });
    await wait(2200);
    await page.mouse.move(195 * 2, 600 * 2);
    for (let k = 0; k < 5; k++) { await page.mouse.wheel(0, 90); await wait(160); }
    await mark("key", { x: 0, y: 0, w: 390, h: 844 });
    await wait(2000);
  }
});

// Every night on one pattern, then Stats for just it, then one lane, then
// the best ball (Elliot 25 Dec). Three of the five nights are put on High
// Street V2, two of them on lanes 7 and 8 with a ball a game, so lane 8 has
// rows for more than one ball. History and Stats share their filters.
await take("patternstats", {
  async setup({ page, app }) {
    const frame = page.frames().find((f) => f.url().includes("/app"));
    await writeHistory(frame);
    await frame.evaluate(async () => {
      const { db } = await import("/src/db/bowlingDb.ts");
      const hs = (await db.oil_patterns.toArray()).find((p) => /High Street V2/.test(p.name));
      const sessions = (await db.sessions.toArray()).sort((a, b) => a.date.localeCompare(b.date));
      const bag = (await db.balls.toArray()).filter((b) => !b.is_spare_ball).map((b) => b.id);
      const spareIds = new Set((await db.balls.toArray()).filter((b) => b.is_spare_ball).map((b) => b.id));
      const last = sessions[sessions.length - 1];
      const alley = last.alley_name;
      // Elliot's board note (26 Dec): a season of High Street nights, enough
      // to fill the calendar and scroll a long list, with plenty of games on
      // the lane 7-8 pair, where the main ball strikes more on 7 than on 8.
      // Each new night reuses real games of the sample bowler (lower half
      // of the scores, as a tougher pattern reads), with their frames.
      const pool = [];
      for (const g of await db.games.toArray()) {
        const frames = (await db.frames.where("game_id").equals(g.id).toArray()).sort((x, y) => x.frame_number - y.frame_number);
        if (frames.length === 10 && g.final_score) pool.push({ g, frames });
      }
      pool.sort((x, y) => x.g.final_score - y.g.final_score);
      let seed = 7;
      const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      const low = pool.slice(0, Math.max(6, Math.ceil(pool.length * 0.55)));
      // The second ball gets the games with the fewest strikes, so the main
      // ball stays the best on both lanes.
      const strikes = (x) => x.frames.filter((f) => f.is_strike).length;
      const fewStrikes = low.slice().sort((x, y) => strikes(x) - strikes(y)).slice(0, Math.ceil(low.length / 4));
      // Deal games from a shuffled deck, so the same score doesn't come
      // back night after night.
      let deck = [];
      const deal = (from) => {
        if (!deck.length) deck = low.map((x) => x).sort(() => rnd() - 0.5);
        const i = deck.findIndex((x) => from.includes(x));
        return deck.splice(i < 0 ? 0 : i, 1)[0];
      };
      const fmt = (d) => (last.date.length === 10 ? d.toISOString().slice(0, 10) : d.toISOString());
      const end = new Date(last.date);
      const pairs = [["7", "8"], ["7", "8"], ["7", "8"], ["11", "12"], ["3", "4"]];
      // Two or three nights a week for eleven weeks, ending the day before
      // the last saved night.
      const days = [];
      for (let back = 1; back <= 77; back++) if ([1, 3, 6].includes(back % 7)) days.push(back);
      // House-shot nights in between (other days of the week, the last
      // night's own pattern), from the better games, so the bowler's overall
      // numbers sit clearly above their High Street ones.
      const high = pool.slice(Math.floor(pool.length * 0.5));
      let hdeck = [];
      for (let back = 1; back <= 77; back++) {
        if (![2, 5].includes(back % 7)) continue;
        const d = new Date(end); d.setDate(d.getDate() - back);
        const sid = await db.sessions.add({ ...Object.fromEntries(Object.entries(last).filter(([key]) => key !== "id")), date: fmt(d) });
        for (let gn = 1; gn <= 3; gn++) {
          if (!hdeck.length) hdeck = high.map((x) => x).sort(() => rnd() - 0.5);
          const src = hdeck.pop();
          const { id: gid, ...grest } = src.g;
          const ng = await db.games.add({ ...grest, session_id: sid, game_number: gn });
          for (const fr of src.frames) {
            const { id: fid, ...frest } = fr;
            await db.frames.add({ ...frest, game_id: ng, shots: fr.shots.map((sh) => (spareIds.has(sh.ball_id) ? sh : { ...sh, ball_id: bag[0] })) });
          }
        }
      }
      for (const [k, back] of days.entries()) {
        const d = new Date(end); d.setDate(d.getDate() - back);
        const lanes = pairs[k % pairs.length];
        const sid = await db.sessions.add({ ...Object.fromEntries(Object.entries(last).filter(([key]) => key !== "id")), date: fmt(d), oil_pattern_id: hs.id, alley_name: alley });
        const n = 3 + (k % 3 === 0 ? 1 : 0);
        for (let gn = 1; gn <= n; gn++) {
          // The main ball most games; the second ball now and then, in its
          // weaker games, so the main ball stays the best on both lanes.
          const ball = rnd() < (lanes[0] === "7" ? 0.25 : 0.5) ? bag[1] : bag[0];
          const src = deal(ball === bag[0] ? low : fewStrikes);
          // The main ball on the 7-8 pair, so one ball reads on both lanes;
          // the second ball now and then on the other pairs.

          // Start the game on whichever lane puts more of its strikes on 7,
          // most of the time, so lane 7 reads stronger than lane 8.
          const odd = src.frames.filter((f) => f.frame_number % 2 === 1 && f.is_strike).length;
          const even = src.frames.filter((f) => f.frame_number % 2 === 0 && f.is_strike).length;
          const favour7 = rnd() < 0.8;
          const start = lanes[0] !== "7" ? lanes[0] : ((odd >= even) === favour7 ? "7" : "8");
          const { id: gid, ...grest } = src.g;
          const ng = await db.games.add({ ...grest, session_id: sid, game_number: gn, lanes, start_lane: start, lane_number: lanes[0] });
          for (const fr of src.frames) {
            const { id: fid, ...frest } = fr;
            // Every shot with that ball except a spare-ball shot, so no other
            // ball picks up a stray handful of throws.
            await db.frames.add({ ...frest, game_id: ng, shots: fr.shots.map((sh) => (spareIds.has(sh.ball_id) ? sh : { ...sh, ball_id: ball })) });
          }
        }
      }
    });
    await frame.evaluate(() => location.reload());
    await wait(1500);
    await app.getByRole("navigation").first().waitFor();
    await wait(800);
  },
  async run({ page, app, tap, type, mark, wait }) {
    await tap(app.getByRole("navigation").getByRole("button", { name: "Stats" }), "tap-statsall", 1300);
    await mark("statsall", { x: 0, y: 0, w: 390, h: 844 });
    await wait(1600);
    await tap(app.getByRole("navigation").getByRole("button", { name: "History" }), "tap-history", 1100);
    await mark("history", { x: 0, y: 0, w: 390, h: 844 });
    await wait(800);
    await tap(app.getByRole("button", { name: /^Filters/ }).first(), "tap-filters", 900);
    await mark("sheet", { x: 0, y: 0, w: 390, h: 844 });
    const home = await page.frames().find((f) => f.url().includes("/app")).evaluate(async () => {
      const { db } = await import("/src/db/bowlingDb.ts");
      const hs = (await db.oil_patterns.toArray()).find((p) => /High Street V2/.test(p.name));
      return (await db.sessions.toArray()).find((x) => x.oil_pattern_id === hs.id).alley_name;
    });
    const alleyField = app.locator("#filter-alley");
    await tap(alleyField, "tap-alley0", 500);
    await alleyField.selectOption({ label: home });
    await wait(900);
    const pat = app.locator("#filter-pattern");
    await tap(pat, "tap-pattern", 300);
    await type("High Street", 90);
    await wait(700);
    await tap(app.getByRole("option").filter({ hasText: "High Street V2" }).first().locator("button, [role=button]").first().or(app.getByRole("option").filter({ hasText: "High Street V2" }).first()).first(), "pick-pattern", 800);
    await tap(app.getByRole("button", { name: "Done" }).last(), "tap-done", 1200);
    await mark("nights", { x: 0, y: 0, w: 390, h: 844 });
    await wait(2200);
    await tap(app.getByRole("button", { name: "Calendar" }).first(), "tap-calendar", 1100);
    await mark("list", { x: 0, y: 0, w: 390, h: 844 });
    await wait(700);
    // A long, even scroll down the nights.
    await page.mouse.move(195 * SCALE, 500 * SCALE);
    for (let n = 0; n < 60; n++) { await page.mouse.wheel(0, 45); await wait(40); }
    await wait(700);
    await mark("scrolled", { x: 0, y: 0, w: 390, h: 844 });
    await wait(1000);
    for (let n = 0; n < 30; n++) { await page.mouse.wheel(0, -200); await wait(20); }
    await wait(500);
    await tap(app.getByRole("navigation").getByRole("button", { name: "Stats" }), "tap-stats", 1400);
    await mark("stats", { x: 0, y: 0, w: 390, h: 844 });
    await wait(2400);
    await tap(app.getByRole("button", { name: /^Filters/ }).first(), "tap-filters2", 900);
    // The alley list is a native select, which the screencast never shows,
    // so the house goes straight into the field; its lanes then appear.
    const house = await page.frames().find((f) => f.url().includes("/app")).evaluate(async () => {
      const { db } = await import("/src/db/bowlingDb.ts");
      const hs = (await db.oil_patterns.toArray()).find((p) => /High Street V2/.test(p.name));
      return (await db.sessions.toArray()).find((x) => x.oil_pattern_id === hs.id).alley_name;
    });
    const field = app.locator("#filter-alley");
    await mark("alley", field);
    if ((await field.inputValue()) !== house) {
      await tap(field, "tap-alley", 500);
      await field.selectOption({ label: house });
      await wait(900);
    }
    const chip = (n) => app.getByRole("dialog").getByRole("button", { name: n, exact: true });
    const ballsCard = () => app.getByText("Balls", { exact: true }).first().locator("xpath=ancestor::*[contains(@class,'rounded')][1]");
    await reveal(chip("7"));
    await wait(400);
    await mark("lanes", chip("7").locator("xpath=.."));
    await tap(chip("7"), "tap-seven", 900);
    await tap(app.getByRole("button", { name: "Done" }).last(), "tap-done2", 1400);
    await mark("lane7", { x: 0, y: 0, w: 390, h: 844 });
    await wait(1600);
    await page.mouse.move(195 * SCALE, 500 * SCALE);
    await reveal(ballsCard());
    await wait(900);
    await mark("balls", ballsCard());
    await wait(2200);
    // The other lane of the pair: the same ball strikes less on 8.
    await tap(app.getByRole("button", { name: /^Filters/ }).first(), "tap-filters3", 900);
    await reveal(chip("8"));
    await wait(300);
    await tap(chip("7"), "tap-seven-off", 500);
    await tap(chip("8"), "tap-eight", 900);
    await tap(app.getByRole("button", { name: "Done" }).last(), "tap-done3", 1400);
    await mark("lane8", { x: 0, y: 0, w: 390, h: 844 });
    await reveal(ballsCard());
    await wait(900);
    await mark("balls8", ballsCard());
    await wait(2400);
  }
});

// History as a calendar, then a night reopened.
await take("calendar", {
  async setup({ page, app }) {
    await seedHistory(page, app);
  },
  async run({ app, tap, mark, wait }) {
    await tap(app.getByRole("navigation").getByRole("button", { name: "History" }), "tap-history", 1100);
    await mark("list", { x: 0, y: 0, w: 390, h: 844 });
    await wait(800);
    await mark("month", app.getByRole("button", { name: "Choose month" }).locator("xpath=ancestor::*[contains(@class,'rounded')][1]"));
    await wait(900);
    await tap(app.getByRole("button", { name: /October 14, average \d+/ }), "tap-day", 1200);
    await mark("day", { x: 0, y: 0, w: 390, h: 844 });
    await wait(900);
    await tap(app.getByRole("button", { name: /^Open session: Sunset Lanes, Oct 14/ }).first(), "tap-night", 1500);
    await mark("night", { x: 0, y: 0, w: 390, h: 844 });
    await wait(1600);
  }
});

/** The line visualizer, with a pattern from the catalog under the line. */
async function sandboxOn(app, tap, type, wait, query, name) {
  await tap(app.getByRole("button", { name: "Lane options" }), "tap-options", 900);
  const field = app.locator("#visualizer-pattern");
  await tap(field, "tap-pattern", 400);
  await field.fill("");
  await type(query, 120);
  await wait(600);
  await tap(app.getByRole("option").filter({ hasText: name }).first().locator("button").first(), "tap-pick", 900);
  await tap(app.getByRole("button", { name: "Done", exact: true }).last(), "tap-done", 1100);
}

/** Laydown 31, target 23: a breakpoint near 16 at 34 ft, the rule of 31's
 *  board for a 48 ft pattern (each press is half a board). */
async function deepLine(app, wait) {
  for (let i = 0; i < 22; i++) { await click(app.getByRole("button", { name: "Laydown left" })); await wait(40); }
  for (let i = 0; i < 16; i++) { await click(app.getByRole("button", { name: "Target left" })); await wait(40); }
  await wait(500);
}

// The sandbox, read: a line drawn over Wolf 32, then over Shark 48.
await take("sandbox", {
  async run({ app, tap, type, mark, wait }) {
    await tap(app.getByRole("button", { name: "Line visualizer" }).first(), "tap-lv", 1400);
    await deepLine(app, wait);
    await mark("lane", { x: 0, y: 0, w: 390, h: 844 });
    await wait(700);
    await sandboxOn(app, tap, type, wait, "Wolf", /Wolf 32/);
    await mark("wolf", { x: 0, y: 0, w: 390, h: 844 });
    await wait(1600);
    await sandboxOn(app, tap, type, wait, "Shark", /Shark 48/);
    await mark("shark", { x: 0, y: 0, w: 390, h: 844 });
    await wait(1600);
  }
});

// Guides: the bowling terms, scrolled.
await take("guides", {
  async run({ page, app, tap, mark, wait }) {
    await tap(app.getByRole("button", { name: /^Guides/ }).first(), "tap-guides", 1200);
    await mark("list", { x: 0, y: 0, w: 390, h: 844 });
    await wait(700);
    await tap(app.getByRole("button", { name: /^Bowling terms/ }).first(), "tap-terms", 1300);
    await mark("terms", { x: 0, y: 0, w: 390, h: 844 });
    await page.mouse.move(195 * SCALE, 500 * SCALE);
    await wait(800);
    for (let i = 0; i < 5; i++) {
      await page.mouse.wheel(0, 150);
      await wait(240);
    }
    await mark("brooklyn", app.getByText("Brooklyn", { exact: true }).first().locator("xpath=.."));
    await wait(1800);
  }
});

// One search box: a pattern, a night, the catalog.
await take("search", {
  async setup({ page, app }) {
    await seedHistory(page, app);
  },
  async run({ app, tap, type, mark, wait }) {
    await tap(app.getByRole("button", { name: "Search" }).first(), "tap-search", 900);
    await mark("empty", { x: 0, y: 0, w: 390, h: 844 });
    await type("shark", 140);
    await wait(900);
    await mark("results", { x: 0, y: 0, w: 390, h: 844 });
    await wait(1400);
  }
});

// Backup: Home's nudge, then the one file.
await take("backup", {
  async setup({ page, app }) {
    await seedHistory(page, app);
    // The store app never says "this browser may clear your scores" (its
    // database is the app's own), so the web's storage check is left unanswered.
    const frame = page.frames().find((f) => f.url().includes("/app"));
    await frame.evaluate(() => {
      if (navigator.storage) navigator.storage.persisted = () => new Promise(() => {});
    });
  },
  async run({ page, app, tap, mark, wait }) {
    await page.mouse.move(195 * SCALE, 500 * SCALE);
    const nudge = app.getByRole("button", { name: "Save a copy" }).locator("xpath=ancestor::*[contains(@class,'rounded')][1]");
    await reveal(nudge);
    await wait(800);
    await mark("nudge", nudge);
    await wait(1200);
    await tap(app.getByRole("button", { name: "Save a copy" }), "tap-copy", 1300);
    await mark("screen", { x: 0, y: 0, w: 390, h: 844 });
    await wait(1600);
  }
});

// Score first, file later: Start session, straight to the scorer, a strike.
await take("quickstart", {
  async run({ app, tap, mark, wait }) {
    await mark("home", { x: 0, y: 0, w: 390, h: 844 });
    await tap(app.getByRole("button", { name: "Start session" }).first(), "tap-start", 1000);
    await mark("sheet", { x: 0, y: 0, w: 390, h: 844 });
    await wait(600);
    await tap(app.getByRole("dialog").getByRole("button", { name: "Start session" }).last(), "tap-go", 1400);
    const lanes = app.getByRole("dialog", { name: /lanes/ }).getByRole("button", { name: "Close" });
    if (await lanes.count()) await tap(lanes.first(), "tap-close", 800);
    await mark("scorer", { x: 0, y: 0, w: 390, h: 844 });
    await wait(500);
    await tap(app.getByRole("button", { name: "Strike", exact: true }), "tap-strike", 900);
    await tap(app.getByRole("button", { name: "Strike", exact: true }), "tap-strike2", 900);
    await mark("scored", { x: 0, y: 0, w: 390, h: 844 });
    await wait(1400);
  }
});

// A line drawn over a pattern, sent as a card (free to make and send).
await take("lineshare", {
  async run({ app, tap, type, mark, wait }) {
    await tap(app.getByRole("button", { name: "Line visualizer" }).first(), "tap-lv", 1400);
    await sandboxOn(app, tap, type, wait, "Bear", /Bear 41/);
    await mark("bear", { x: 0, y: 0, w: 390, h: 844 });
    await wait(900);
    await tap(app.getByRole("button", { name: "Share line" }), "tap-share", 1600);
    await mark("card", { x: 0, y: 0, w: 390, h: 844 });
    await wait(1800);
  }
});

// A leave's strike-ball move: for the 10, feet twelve boards left of wherever
// the strike line is, saved once (ADR-053).
await take("sparemove", {
  async run({ page, app, tap, mark, wait }) {
    await tap(app.getByRole("button", { name: "Spare lines" }).first(), "tap-spares", 1100);
    await tap(app.getByRole("button", { name: "Open spare line for pins 10" }).first(), "tap-ten", 1200);
    await mark("sheet", { x: 0, y: 0, w: 390, h: 844 });
    const left = app.getByRole("button", { name: "stance move left half a board" });
    await mark("move", left.locator("xpath=ancestor::div[2]"));
    await wait(600);
    await tap(left, "tap-left", 120);
    for (let i = 1; i < 24; i++) {
      await click(left);
      await wait(70);
    }
    await wait(500);
    await mark("moved", left.locator("xpath=ancestor::div[2]"));
    await wait(1200);
    await tap(app.getByRole("button", { name: "Save spare line" }), "tap-save", 1200);
    await mark("saved", { x: 0, y: 0, w: 390, h: 844 });
    await wait(1200);
  }
});

// Spare balls: the catalog searched for "spare", plastic and polyester first.
await take("plastic", {
  async run({ app, tap, type, mark, wait }) {
    await tap(app.getByRole("button", { name: /^Ball catalog/ }), "tap-catalog", 900);
    await mark("list", { x: 0, y: 0, w: 390, h: 844 });
    const search = app.getByPlaceholder("Search name, brand, coverstock…");
    await tap(search, "tap-search", 200);
    await type("polyester", 90);
    await wait(900);
    await mark("results", { x: 0, y: 0, w: 390, h: 844 });
    await wait(1600);
  }
});

// The common moves (d03): a 2-1 in from the score entry presets, the line on
// the lane before and after, then each move in the menu, in and out. Every
// tap is in score entry, which is free; the lane view only shows the line.
async function movesSetup(page, app) {
  await sessionToFrame8(app);
  await wait(600);
  await click(app.getByRole("button", { name: /^Ball: / }));
  await wait(500);
  await click(app.getByRole("dialog", { name: "Ball" }).getByRole("button", { name: /Phaze Crimson/i }).first());
  await wait(600);
}
const lineFields = (app) => [
  app.locator('input[title="Stance board"]').first(),
  app.locator('input[title="Target board (arrows)"]').first()
];
async function setLine(app, stanceBoard, targetBoard) {
  const [stance, target] = lineFields(app);
  await stance.fill(String(stanceBoard));
  await target.fill(String(targetBoard));
  await target.blur();
  await wait(300);
}
await take("moves", {
  async setup({ page, app }) {
    await movesSetup(page, app);
    await setLine(app, 20, 10);
  },
  async run({ app, tap, mark, wait }) {
    const [stance, target] = lineFields(app);
    const eye = app.getByRole("button", { name: "View intended line" });
    const lane = () => app.getByRole("dialog", { name: /visualizer/i });
    await mark("intended", stance.locator("xpath=ancestor::div[./div[contains(@class,'mb-1.5')]][1]"));
    await mark("deck", app.locator('button[aria-label="Pin 1, down"]').first().locator("xpath=ancestor::div[contains(@class,'space-y-2')][1]"));
    await wait(900);
    await tap(stance, "tap-stance", 450);
    const move = (m, dir = "in") => app.getByRole("button", { name: `Move ${m} ${dir}` });
    await mark("presets", [move("1-1"), move("2-1"), stance, target]);
    await wait(500);
    await tap(move("2-1"), "tap-21", 700);
    await mark("moved", [stance, target]);
    await wait(700);
    await stance.blur();
    await wait(400);
    await tap(eye, "tap-eye", 300);
    await mark("lane", { x: 0, y: 0, w: 390, h: 844 });
    await wait(1800);
    await tap(lane().getByRole("button", { name: "Close" }), "tap-close", 600);
    // The menu: each move as the voice names it.
    await tap(stance, "tap-stance2", 450);
    await mark("menu", [move("1-1"), move("2-1"), stance, target]);
    await wait(500);
    for (const [m, d, label] of [["1-1", "in", "m11"], ["1.5-1", "in", "m151"], ["2-1", "in", "m21"], ["2-1", "out", "m21out"]]) {
      await tap(move(m, d), label, 900);
      await mark(`${label}-done`, [stance, target]);
    }
    await wait(800);
  }
});

// The line on the lane, drawn by the app at each step of a 2-1 in, so the
// reel can move it smoothly between the real before and after: one still a
// step, twenty steps, from feet 20 and target 10 to feet 22 and target 11.
if (!ONLY || ONLY.includes("lanemorph")) {
  const dir = join(OUT, "lanemorph");
  await rm(dir, { recursive: true, force: true });
  await mkdir(join(dir, "frames"), { recursive: true });
  const { context, page, app } = await open();
  await movesSetup(page, app);
  const frames = [];
  const steps = 20;
  for (let k = 0; k <= steps; k++) {
    await setLine(app, Math.round((20 + (2 * k) / steps) * 10) / 10, Math.round((10 + k / steps) * 10) / 10);
    await click(app.getByRole("button", { name: "View intended line" }));
    await wait(1500);
    // The side column's fields are where moving the line is Pro; a post
    // about the line shows the line alone.
    await app.getByText("Drag the lane to tilt").first()
      .evaluate((hint) => { hint.closest("p").parentElement.style.visibility = "hidden"; }).catch(() => {});
    await wait(100);
    const file = `f${String(k).padStart(5, "0")}.jpg`;
    await page.screenshot({ path: join(dir, "frames", file), type: "jpeg", quality: 90 });
    frames.push({ file, t: k / steps });
    await click(app.getByRole("dialog", { name: /visualizer/i }).getByRole("button", { name: "Close" }));
    await wait(500);
  }
  await context.close();
  const all = { x: 0, y: 0, w: 390, h: 844 };
  await writeFile(join(dir, "take.json"), JSON.stringify({ name: "lanemorph", scale: SCALE, width: W, height: H, frames,
    marks: [{ label: "before", t: 0, boxes: [all] }, { label: "after", t: 1, boxes: [all] }] }, null, 1));
  console.log(`take lanemorph: ${frames.length} stills`);
}

await browser.close();
