/**
 * Allgemeiner Mailversand mit Anhängen, ohne Dependency.
 *
 * Läuft über die HTTP-API von Brevo (BREVO_API_KEY). Die Domain
 * lebenplus-community.ch ist dort authentifiziert, Absender
 * team@lebenplus-community.ch. SMTP geht auf Railway (Hobby-Plan) nicht,
 * die Ports sind gesperrt — deshalb HTTP.
 *
 * Ersatzweise Resend (RESEND_API_KEY), falls dort einmal eine Domain
 * eingerichtet ist. Ohne beides: mailEnabled() ist false.
 */

export interface MailAttachment {
  name: string;
  /** Inhalt als Base64. */
  content: string;
}

export interface Mail {
  to: { email: string; name?: string }[];
  subject: string;
  text: string;
  html?: string;
  replyTo?: { email: string; name?: string };
  attachments?: MailAttachment[];
}

const DEFAULT_SENDER = { name: "Lebenplus", email: "team@lebenplus-community.ch" };

export function mailEnabled(): boolean {
  return Boolean(process.env.BREVO_API_KEY || process.env.RESEND_API_KEY);
}

/** "Name <adresse>" oder nur "adresse" aus MAIL_SENDER. */
function sender(): { name: string; email: string } {
  const raw = process.env.MAIL_SENDER?.trim();
  if (!raw) return DEFAULT_SENDER;
  const m = /^(.*)<([^>]+)>$/.exec(raw);
  return m ? { name: m[1].trim() || DEFAULT_SENDER.name, email: m[2].trim() } : { name: DEFAULT_SENDER.name, email: raw };
}

export async function sendMail(mail: Mail): Promise<void> {
  if (process.env.BREVO_API_KEY) return sendBrevo(process.env.BREVO_API_KEY, mail);
  if (process.env.RESEND_API_KEY) return sendResend(process.env.RESEND_API_KEY, mail);
  throw new Error("Kein Mailversand eingerichtet (BREVO_API_KEY fehlt).");
}

async function sendBrevo(apiKey: string, mail: Mail): Promise<void> {
  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": apiKey, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      sender: sender(),
      to: mail.to,
      subject: mail.subject,
      textContent: mail.text,
      htmlContent: mail.html,
      replyTo: mail.replyTo,
      attachment: mail.attachments?.length ? mail.attachments : undefined,
    }),
  });
  if (!response.ok) throw new Error(`Brevo antwortet ${response.status}: ${await response.text()}`);
}

async function sendResend(apiKey: string, mail: Mail): Promise<void> {
  const from = sender();
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.MAIL_FROM ?? `${from.name} <${from.email}>`,
      to: mail.to.map((t) => t.email),
      subject: mail.subject,
      text: mail.text,
      html: mail.html,
      reply_to: mail.replyTo?.email,
      attachments: mail.attachments?.map((a) => ({ filename: a.name, content: a.content })),
    }),
  });
  if (!response.ok) throw new Error(`Resend antwortet ${response.status}: ${await response.text()}`);
}

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
