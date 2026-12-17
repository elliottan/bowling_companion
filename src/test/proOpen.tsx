import { render, type RenderOptions, type RenderResult } from "@testing-library/react";
import { createElement, type ReactElement, type ReactNode } from "react";
import { PRO_OPEN } from "../lib/pro";
import { ProAccessContext } from "../lib/useProAccess";

/**
 * `render` with Pro open, for tests of what Pro shows. Since the app is listed
 * (2026-12-17) the web's own default is locked (`webProAccess`), so a test of a
 * Pro view says it wants Pro. A test that locks provides its own access inside,
 * and the nearer provider wins.
 */
export function renderProOpen(ui: ReactElement, options?: RenderOptions): RenderResult {
  const wrapper = ({ children }: { children: ReactNode }) => createElement(ProAccessContext.Provider, { value: PRO_OPEN }, children);
  return render(ui, { wrapper, ...options });
}
