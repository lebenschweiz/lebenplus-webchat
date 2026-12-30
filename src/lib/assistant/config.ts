export const MODEL = "gpt-6-luna";
export const MAX_OUTPUT_TOKENS = 850;
export const MAX_QUESTION_LENGTH = 1200;
export const MAX_HISTORY_BYTES = 5500;
export const MAX_BODY_BYTES = 16000;
export const MAX_PROMPT_BYTES = 16000;

export function assistantEnabled(): boolean {
  return Boolean(process.env.OPENAI_API_KEY?.trim()) && process.env.LP_AI_ENABLED !== "false";
}
export function membersAllowed(): boolean {
  return process.env.LP_AI_ACCESS === "members";
}
export function monthlyLimitMicros(): number {
  const usd = Number(process.env.LP_AI_MONTHLY_USD ?? "8");
  return Number.isFinite(usd) && usd >= 0 && usd <= 10 ? Math.floor(usd * 1e6) : 0;
}
