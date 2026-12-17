import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { GetTheAppBar } from "./GetTheAppBar";
import { getTheAppOffer } from "../lib/getTheAppOffer";
import type { LockedProAccess } from "../lib/pro";

const LISTED: LockedProAccess = { locked: true, appStoreUrl: "https://apps.apple.com/app/id1" };
const DESKTOP = "Mozilla/5.0 (X11; Linux x86_64)";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1";

describe("the get-the-app bar on the free web app (ADR-280)", () => {
  it("is offered on the web once the app is listed, iPhone Safari included", () => {
    expect(getTheAppOffer(LISTED, DESKTOP)).toBe(LISTED);
    expect(getTheAppOffer(LISTED, IPHONE)).toBe(LISTED);
  });

  it("is not on Android, before the app is listed, where Pro is open or owned, or inside the app", () => {
    expect(getTheAppOffer(LISTED, "Mozilla/5.0 (Linux; Android 14)")).toBeNull();
    expect(getTheAppOffer({ locked: true, appStoreUrl: null }, DESKTOP)).toBeNull();
    expect(getTheAppOffer({ locked: false }, DESKTOP)).toBeNull();
    expect(getTheAppOffer({ locked: false, owned: true }, DESKTOP)).toBeNull();
    const store = { locked: true, store: {} } as unknown as LockedProAccess;
    expect(getTheAppOffer(store, IPHONE)).toBeNull();
  });

  it("offers the app with no close, and Get starts with the steps for moving games over", () => {
    render(<GetTheAppBar access={LISTED} />);
    expect(screen.getByText("Free on the App Store")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Not now" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Get" }));
    expect(screen.getByRole("dialog", { name: "Bowled with Headpin on the web?" })).toBeInTheDocument();
  });

  it("is one button in a wide screen's header", () => {
    render(<GetTheAppBar access={LISTED} wide />);
    fireEvent.click(screen.getByRole("button", { name: "Get the app" }));
    expect(screen.getByRole("dialog", { name: "Bowled with Headpin on the web?" })).toBeInTheDocument();
  });
});
