import { mailEnabled, sendMail } from "@/lib/mail/send";
import type { Lang } from "@/lib/i18n/lang";

/**
 * Versand der Login-Mail.
 *
 * Läuft über den allgemeinen Mailversand (lib/mail/send.ts: Brevo, ersatzweise
 * Resend), Absender team@lebenplus-community.ch. Ohne eingerichteten Versand
 * wird der Link nur ins Server-Log geschrieben, damit sich der Ablauf lokal
 * ohne Mailkonto testen lässt.
 */
export async function sendLoginMail(email: string, link: string, code: string, lang: Lang = "de"): Promise<void> {
  if (!mailEnabled()) {
    console.log(`[login] Kein Mailversand eingerichtet. Login fuer ${email}: Code ${code}, Link ${link}`);
    return;
  }

  if (lang === "en") {
    await sendMail({
      to: [{ email }],
      subject: `${code} is your Lebenplus login code`,
      text: [
        "Hello,",
        "",
        `your login code: ${code}`,
        "Enter it on the login page where you requested it (e.g. in the app).",
        "",
        "Or log in with this link:",
        link,
        "",
        "Code and link are valid for 30 minutes and only work once.",
        "If you didn't request this, you can ignore this email.",
      ].join("\n"),
      html: `<p>Hello,</p>
<p>your login code for Lebenplus:</p>
<p style="font-size:30px;font-weight:700;letter-spacing:6px;margin:8px 0 4px">${code}</p>
<p style="color:#667085;font-size:13px;margin-top:0">Enter it on the login page where you requested it, for example in the app or the web app on your home screen.</p>
<p>Or log in directly with this link:</p>
<p><a href="${link}" style="display:inline-block;padding:10px 18px;border-radius:999px;background:#cba65c;color:#1a1305;text-decoration:none;font-weight:600">Log in now</a></p>
<p style="color:#667085;font-size:13px">Code and link are valid for 30 minutes and only work once. If you didn't request this, you can ignore this email.</p>`,
    });
    return;
  }

  if (lang === "ru") {
    await sendMail({
      to: [{ email }],
      subject: `${code} — твой код для входа в Lebenplus`,
      text: [
        "Здравствуй!",
        "",
        `Твой код для входа: ${code}`,
        "Введи его на странице входа, где ты его запросил (например, в приложении).",
        "",
        "Или войди по этой ссылке:",
        link,
        "",
        "Код и ссылка действуют 30 минут и работают только один раз.",
        "Если ты ничего не запрашивал, просто проигнорируй это письмо.",
      ].join("\n"),
      html: `<p>Здравствуй!</p>
<p>Твой код для входа в Lebenplus:</p>
<p style="font-size:30px;font-weight:700;letter-spacing:6px;margin:8px 0 4px">${code}</p>
<p style="color:#667085;font-size:13px;margin-top:0">Введи его на странице входа, где ты его запросил, например в приложении или веб-приложении на главном экране.</p>
<p>Или войди сразу по этой ссылке:</p>
<p><a href="${link}" style="display:inline-block;padding:10px 18px;border-radius:999px;background:#cba65c;color:#1a1305;text-decoration:none;font-weight:600">Войти сейчас</a></p>
<p style="color:#667085;font-size:13px">Код и ссылка действуют 30 минут и работают только один раз. Если ты ничего не запрашивал, просто проигнорируй это письмо.</p>`,
    });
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
