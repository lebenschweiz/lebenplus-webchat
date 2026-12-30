export interface ChatTurn {
  role: "user" | "assistant";
  text: string;
}
export type AssistantError = "login" | "premium" | "unavailable" | "invalid" | "rate" | "budget" | "provider" | "provider_quota" | "provider_model" | "provider_auth" | "provider_rate" | "provider_request" | "provider_empty";
