import { db } from "@/lib/db";
import { MAX_OUTPUT_TOKENS, monthlyLimitMicros } from "./config";

// USD-Millionstel, ausschließlich Standardtarif für das fest konfigurierte Modell.
// Vor dem API-Aufruf eine konservative Obergrenze reservieren (Bytes >= Texttokens,
// zusätzlich 1024 Tokens Protokoll-Overhead und doppelter Preispuffer).
const INPUT_RATE = 0.1;
const OUTPUT_RATE = 0.5;
const DAY_LIMIT = 20;
const MONTH_LIMIT = 120;
const COOLDOWN_MS = 8000;
db.exec(`
  CREATE TABLE IF NOT EXISTS assistant_usage (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    member_id TEXT NOT NULL,
    month TEXT NOT NULL,
    day TEXT NOT NULL,
    started INTEGER NOT NULL,
    micros INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS assistant_usage_month ON assistant_usage(month);
  CREATE INDEX IF NOT EXISTS assistant_usage_member ON assistant_usage(member_id, month, day);
`);
type Counts = { total: number; today: number; latest: number | null };
type Sum = { total: number };

export function reserve(memberId: string, promptBytes: number, now = new Date()): { id: number; reserved: number } | { error: "rate" | "budget" } {
  const month = now.toISOString().slice(0, 7);
  const day = now.toISOString().slice(0, 10);
  const reserved = Math.ceil(2 * ((promptBytes + 1024) * INPUT_RATE + MAX_OUTPUT_TOKENS * OUTPUT_RATE));
  db.exec("BEGIN IMMEDIATE");
  try {
    // Usage counters only; delete old records after the accounting period.
    db.prepare("DELETE FROM assistant_usage WHERE month < ?").run(new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1)).toISOString().slice(0, 7));
    const counts = db.prepare("SELECT COUNT(*) total, COALESCE(SUM(day = ?), 0) today, MAX(started) latest FROM assistant_usage WHERE member_id = ? AND month = ?").get(day, memberId, month) as Counts;
    const total = (db.prepare("SELECT COALESCE(SUM(micros), 0) total FROM assistant_usage WHERE month = ?").get(month) as Sum).total;
    let result: ReturnType<typeof reserve>;
    if (counts.today >= DAY_LIMIT || counts.total >= MONTH_LIMIT || (counts.latest !== null && now.getTime() - counts.latest < COOLDOWN_MS)) {
      result = { error: "rate" };
    } else if (total + reserved > monthlyLimitMicros()) {
      result = { error: "budget" };
    } else {
      const row = db.prepare("INSERT INTO assistant_usage(member_id, month, day, started, micros) VALUES (?, ?, ?, ?, ?)").run(memberId, month, day, now.getTime(), reserved);
      result = { id: Number(row.lastInsertRowid), reserved };
    }
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function settle(id: number, usage: { input_tokens?: number; output_tokens?: number } | undefined) {
  const input = usage?.input_tokens;
  const output = usage?.output_tokens;
  if (typeof input !== "number" || typeof output !== "number" || !Number.isSafeInteger(input) || !Number.isSafeInteger(output) || input < 0 || output < 0) return;
  // Doppelte Standardkosten im Ledger: Puffer für mögliche Tarif-/Overhead-Abweichungen.
  // Bei Timeout/unklarem Verbrauch bleibt die ursprüngliche Reservierung bestehen.
  db.prepare("UPDATE assistant_usage SET micros = ? WHERE id = ?").run(Math.ceil(2 * (input * INPUT_RATE + output * OUTPUT_RATE)), id);
}
