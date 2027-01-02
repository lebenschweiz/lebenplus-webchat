import { db } from "../db";
// Legen beim Laden ihre Tabellen an; ohne sie scheitert das Loeschen unten.
import "../store";
import "../groups";
import "../assistant/quota";
import { cancelSubscriptions } from "../billing";
import { removeAppSignup } from "../mail/contacts";
import { sendMail, mailEnabled } from "../mail/send";
import { deleteDevicesOfUser } from "../push";
import { ACCOUNT_FIELD } from "../flow/flows";
import { appleRefreshToken, deleteUserRecords, type User } from "./accounts";
import { revokeAppleToken } from "./apple";

/** Hierhin geht ein Hinweis, wenn ein Abo nicht automatisch beendet werden konnte. */
const TEAM_EMAIL = "lebenschweizconsulting@gmail.com";

/**
 * "Konto loeschen" (verlangt Apple, App-Store-Regel 5.1.1 v).
 *
 * Loescht das Konto mit allen Daten, die daran haengen: Anmeldungen,
 * Chatverlaeufe des Kontos, eigene Beitraege in den Chatgruppen, Push-Geraete
 * und KI-Nutzung. Laufende Stripe-Abos werden beendet, die Verbindung zu Apple
 * getrennt und der Kontakt aus der Brevo-Liste «App-Nutzer» ausgetragen.
 */
export async function deleteAccount(user: User): Promise<void> {
  const subscriptionsCancelled = await cancelSubscriptions(user);
  const appleToken = appleRefreshToken(user.id);

  db.exec("BEGIN");
  try {
    // Chatverlaeufe, in denen das Konto angemeldet war.
    const sessions = db
      .prepare("SELECT id FROM sessions WHERE json_extract(data, ?) = ?")
      .all(`$.fields.${ACCOUNT_FIELD}`, user.email) as { id: string }[];
    for (const { id } of sessions) {
      db.prepare("DELETE FROM messages WHERE session_id = ?").run(id);
      db.prepare("DELETE FROM snapshots WHERE session_id = ?").run(id);
      db.prepare("DELETE FROM sessions WHERE id = ?").run(id);
    }
    db.prepare("DELETE FROM group_messages WHERE user_id = ?").run(user.id);
    db.prepare("DELETE FROM assistant_usage WHERE member_id = ?").run(user.id);
    deleteDevicesOfUser(user.id);
    deleteUserRecords(user);
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }

  if (appleToken) await revokeAppleToken(appleToken);
  await removeAppSignup(user.email);

  if (!subscriptionsCancelled && mailEnabled()) {
    await sendMail({
      to: [{ email: TEAM_EMAIL }],
      subject: "Konto gelöscht: Abo bitte von Hand beenden",
      text:
        `Das Konto ${user.email} wurde in der App gelöscht. ` +
        "Das Stripe-Abo konnte dabei nicht automatisch beendet werden. " +
        "Bitte im Stripe-Dashboard kündigen, damit nichts mehr abgebucht wird.",
    }).catch((error) => console.error("Hinweis-Mail nach Kontolöschung fehlgeschlagen:", error));
  }
}
