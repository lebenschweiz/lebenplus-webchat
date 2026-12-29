import { mailEnabled, sendMail } from "@/lib/mail/send";

/**
 * Versand der Login-Mail.
 *
 * Läuft über den allgemeinen Mailversand (lib/mail/send.ts: Brevo, ersatzweise
 * Resend), Absender team@lebenplus-community.ch. Ohne eingerichteten Versand
 * wird der Link nur ins Server-Log geschrieben, damit sich der Ablauf lokal
 * ohne Mailkonto testen lässt.
 */
export async function sendLoginMail(email: string, link: string): Promise<void> {
  if (!mailEnabled()) {
    console.log(`[login] Kein Mailversand eingerichtet. Login-Link fuer ${email}: ${link}`);
    return;
  }

  await sendMail({
    to: [{ email }],
    subject: "Dein Login-Link für Lebenplus",
    text: [
      "Hallo,",
      "",
      "mit diesem Link meldest du dich bei Lebenplus an:",
      link,
      "",
      "Der Link gilt 30 Minuten und funktioniert nur einmal.",
      "Wenn du das nicht angefordert hast, kannst du diese Mail ignorieren.",
    ].join("\n"),
    html: `<p>Hallo,</p>
<p>mit diesem Link meldest du dich bei Lebenplus an:</p>
<p><a href="${link}" style="display:inline-block;padding:10px 18px;border-radius:999px;background:#cba65c;color:#1a1305;text-decoration:none;font-weight:600">Jetzt anmelden</a></p>
<p style="color:#667085;font-size:13px">Der Link gilt 30 Minuten und funktioniert nur einmal. Wenn du das nicht angefordert hast, kannst du diese Mail ignorieren.</p>`,
  });
}
