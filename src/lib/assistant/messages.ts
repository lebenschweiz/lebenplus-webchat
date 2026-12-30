export interface ChatTurn {
  role: "user" | "assistant";
  text: string;
}
export type AssistantError = "login" | "premium" | "unavailable" | "invalid" | "rate" | "budget" | "provider";
