import type { AssistantError } from "./messages";

/** Return only safe, fixed categories. Never expose/log raw provider errors:
 * they can contain account identifiers, key fragments or input details.
 */
export function providerError(status: number, code: unknown): AssistantError {
  if (code === "insufficient_quota" || code === "billing_not_active" || code === "billing_hard_limit_reached") return "provider_quota";
  if (code === "model_not_found" || status === 404) return "provider_model";
  if (status === 401 || status === 403 || code === "invalid_api_key") return "provider_auth";
  if (status === 429) return "provider_rate";
  if (status === 400 || status === 422) return "provider_request";
  return "provider";
}
