import { mailEnabled, sendMail } from "@/lib/mail/send";

/**
 * Versand der Login-Mail.
 *
 * Läuft über den allgemeinen Mailversand (lib/mail/send.ts: Brevo, ersatzweise
 * Resend), Absender team@lebenplus-community.ch. Ohne eingerichteten Versand
 * wird der Link nur ins Server-Log geschrieben, damit sich der Ablauf lokal
 * ohne Mailkonto testen lässt.
 */
export async function sendLoginMail(email: string, link: string, code: string): Promise<void> {
  if (!mailEnabled()) {
    console.log(`[login] Kein Mailversand eingerichtet. Login fuer ${email}: Code ${code}, Link ${link}`);
    return;
  }

  await sendMail({
    to: [{ email }],
    subject: `${code} ist dein Login-Code für Lebenplus`,
    text: [
      "Hallo,",
      "",
      `dein Login-Code: ${code}`,
      "Gib ihn auf der Anmeldeseite ein, auf der du ihn angefordert hast (z. B. in der App).",
      "",
      "Oder melde dich mit diesem Link an:",
      link,
      "",
      "Code und Link gelten 30 Minuten und funktionieren nur einmal.",
      "Wenn du das nicht angefordert hast, kannst du diese Mail ignorieren.",
    ].join("\n"),
    html: `<p>Hallo,</p>
<p>dein Login-Code für Lebenplus:</p>
<p style="font-size:30px;font-weight:700;letter-spacing:6px;margin:8px 0 4px">${code}</p>
<p style="color:#667085;font-size:13px;margin-top:0">Gib ihn auf der Anmeldeseite ein, auf der du ihn angefordert hast, zum Beispiel in der App oder der Webapp auf dem Home-Bildschirm.</p>
<p>Oder melde dich direkt mit diesem Link an:</p>
<p><a href="${link}" style="display:inline-block;padding:10px 18px;border-radius:999px;background:#cba65c;color:#1a1305;text-decoration:none;font-weight:600">Jetzt anmelden</a></p>
<p style="color:#667085;font-size:13px">Code und Link gelten 30 Minuten und funktionieren nur einmal. Wenn du das nicht angefordert hast, kannst du diese Mail ignorieren.</p>`,
  });
}
