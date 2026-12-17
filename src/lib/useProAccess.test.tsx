import { describe, expect, it } from "vitest";
import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { webProAccess } from "./pro";
import { ProAccessContext, useProAccess } from "./useProAccess";

describe("useProAccess", () => {
  it("answers the web's way when nothing provides it: locked, pointing at the App Store", () => {
    const { result } = renderHook(() => useProAccess());
    expect(result.current).toEqual(webProAccess());
    expect(result.current).toEqual({ locked: true, appStoreUrl: "https://apps.apple.com/app/id6827599111" });
  });

  it("reads what a provider says", () => {
    const locked = { locked: true as const, appStoreUrl: "https://apps.apple.com/app/id1" };
    const wrapper = ({ children }: { children: ReactNode }) => (
      <ProAccessContext.Provider value={locked}>{children}</ProAccessContext.Provider>
    );
    const { result } = renderHook(() => useProAccess(), { wrapper });
    expect(result.current).toBe(locked);
  });
});
