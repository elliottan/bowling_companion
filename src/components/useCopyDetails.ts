import { useMemo } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { copyDetails } from "../lib/arsenal";
import { getLayoutSystem } from "../services/bowlingRepository";
import type { Ball } from "../types/bowling";

/** `copyDetails` read in the bowler's own layout notation. */
export function useCopyDetails(balls: readonly Ball[]): Map<number, string> {
  const system = useLiveQuery(getLayoutSystem, [], undefined) ?? "dual";
  return useMemo(() => copyDetails(balls, system), [balls, system]);
}
