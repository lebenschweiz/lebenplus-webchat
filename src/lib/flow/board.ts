import type { Flow } from "./types";
import { currentFlows, listOverrides, originalFlows, type OverrideInfo } from "./overrides";

/** Alles, was das Prozessboard zum Anzeigen braucht. */
export interface BoardData {
  flows: Flow[];
  originals: Flow[];
  overrides: OverrideInfo[];
}

export function boardData(): BoardData {
  return { flows: currentFlows(), originals: originalFlows(), overrides: listOverrides() };
}
