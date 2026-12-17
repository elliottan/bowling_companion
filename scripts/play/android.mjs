// The Android phone the Google Play screenshots are taken on and drawn in, the
// Play counterpart of scripts/app-store/iphone.mjs. screenshots.mjs uses it
// when STORE_TARGET=play; frame.html (this folder) loads it in the browser, so
// it is plain data and functions with no Node imports.
//
// Play promotes 9:16 screenshots (1080 x 1920) and refuses any whose long side
// is more than twice the short one, so the screen is drawn 9:16: 405 x 720
// points at 8/3, a little narrower than a Pixel's 412, exactly 1080 x 1920.

/** The screen, in points, and the scale that makes it 1080 x 1920. */
export const SCREEN = { width: 405, height: 720 };
export const STORE_DPR = 1080 / 405;

/**
 * The safe areas the app lays itself out around: Android's status bar (24dp)
 * and its gesture bar at the foot, as an edge to edge app is told them.
 */
export const INSETS = { top: 28, bottom: 18, left: 0, right: 0 };

/**
 * The drawn phone (frame.html): the glass's corner, the black border round it,
 * the edge round that, and the punch-hole camera centred in the status bar,
 * where nothing of the app sits.
 */
export const CORNER = 30;
export const BEZEL = 9;
export const EDGE = 2.5;
export const CAMERA = { size: 11, top: 8.5 };

/**
 * Android's status bar: the clock at the left, and Wi-Fi, signal and the
 * battery at the right, in Material's plain shapes. No notch art, nothing of
 * the iPhone's.
 */
const ICONS = `<svg viewBox="0 0 54 13" width="54" height="13" fill="currentColor"><path d="M8 2.2a10.6 10.6 0 0 1 7.6 3.1L8 12.8.4 5.3A10.6 10.6 0 0 1 8 2.2Z"/><path d="M33 1v11.8H21.2Z"/><rect x="43" y="1.5" width="6.5" height="11" rx="1.2"/><rect x="45" y="0.4" width="2.5" height="1.6" rx="0.4"/></svg>`;

/** Draws the status bar over `page`, in `colour`. `removeStatusBar` takes it
 *  off again. */
export async function drawStatusBar(page, colour) {
  await page.evaluate(
    ({ icons, colour, top }) => {
      document.getElementById("store-status-bar")?.remove();
      const bar = document.createElement("div");
      bar.id = "store-status-bar";
      bar.innerHTML = `<span>9:30</span><span>${icons}</span>`;
      Object.assign(bar.style, {
        position: "fixed", left: "0", right: "0", top: "0", height: `${top}px`, zIndex: "2147483647",
        pointerEvents: "none", display: "flex", justifyContent: "space-between", alignItems: "center",
        padding: "2px 18px 0 22px", color: colour,
        font: "500 14px/1 Roboto, Inter, system-ui, sans-serif", letterSpacing: "0.01em"
      });
      document.body.appendChild(bar);
    },
    { icons: ICONS, colour, top: INSETS.top }
  );
}

export async function removeStatusBar(page) {
  await page.evaluate(() => document.getElementById("store-status-bar")?.remove());
}

/**
 * Runs before the app on every page of `context`: the page is told it is
 * inside the Android app, as Capacitor's native side tells it (ADR-155), so it
 * shows the Android app's copy (Google Play's words for the purchase, no Labs
 * and no shot tracer) and sells Pro through the store plugin, which answers as
 * Play Billing would at the US price. Pro is owned only where
 * `localStorage["store-shots.pro"]` is "1", as in the App Store set.
 */
export async function actAsAndroidApp(context) {
  await context.addInitScript(() => {
    const owned = localStorage.getItem("store-shots.pro") === "1";
    const ids = owned ? ["app.headpin.pro"] : [];
    const answers = {
      HeadpinStore: {
        product: { id: "app.headpin.pro", name: "Headpin Pro", price: "$9.99" },
        entitlements: { ids },
        restore: { ids },
        removeListener: {}
      }
    };
    const methods = (names) => names.map((name) => ({ name, rtype: name === "addListener" ? "callback" : "promise" }));
    window.androidBridge = { postMessage() {} };
    window.Capacitor = {
      isNativePlatform: () => true,
      getPlatform: () => "android",
      PluginHeaders: [{ name: "HeadpinStore", methods: methods(["product", "purchase", "entitlements", "restore", "addListener", "removeListener"]) }],
      nativePromise: (plugin, method) =>
        answers[plugin]?.[method] ? Promise.resolve(answers[plugin][method]) : Promise.reject(new Error(`${plugin}.${method} is not in the screenshot bridge`)),
      nativeCallback: () => Promise.resolve("store-shots"),
      convertFileSrc: (path) => path
    };
  });
}

/** The phone's safe areas on `page`. */
export async function emulateSafeAreas(page) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setSafeAreaInsetsOverride", { insets: INSETS });
}
