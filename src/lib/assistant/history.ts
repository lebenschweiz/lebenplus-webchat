import type { ChatTurn } from "./messages";
import { MAX_HISTORY_BYTES } from "./config";

/** Pick only an explicit KI transcript, not guided-flow questions or stored account fields. */
export function assistantHistory(turns: readonly ChatTurn[]): ChatTurn[] {
  const history: ChatTurn[] = [];
  let bytes = 0;
  for (const turn of turns.slice(-6).reverse()) {
    const text = turn.text.slice(0, 1800);
    bytes += new TextEncoder().encode(text).length;
    if (bytes > MAX_HISTORY_BYTES) break;
    history.unshift({ role: turn.role, text });
  }
  return history;
}
