import nodemailer from "nodemailer";

/**
 * Optional email notification for website form submissions.
 * Reads SMTP_HOST / SMTP_PORT / SMTP_USER / SMTP_PASS / SMTP_FROM and
 * ENQUIRY_NOTIFY_EMAIL (default info@ebenezerdigital.com) from the environment.
 * If SMTP is not configured, mailing is skipped silently. Never throws.
 */

const DEFAULT_NOTIFY = "info@ebenezerdigital.com";

type Transporter = ReturnType<typeof nodemailer.createTransport>;
let cached: { key: string; transporter: Transporter } | null = null;

function getTransporter(): Transporter | null {
  const host = process.env.SMTP_HOST?.trim();
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS;
  if (!host || !user || !pass) return null;

  const parsed = parseInt(process.env.SMTP_PORT || "587", 10);
  const port = Number.isNaN(parsed) ? 587 : parsed;
  const key = `${host}:${port}:${user}`;
  if (cached && cached.key === key) return cached.transporter;

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });
  cached = { key, transporter };
  return transporter;
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function oneLine(value: string) {
  return value.replace(/[\r\n]+/g, " ").trim();
}

export type FormNotification = {
  /** Short label, e.g. "Studio enquiry" or "Info contact". */
  kind: string;
  name: string;
  email: string;
  /** Ordered label/value pairs shown in the email body. */
  fields: Array<[string, string | undefined | null]>;
  message: string;
};

export async function sendFormNotification(n: FormNotification): Promise<"sent" | "skipped" | "failed"> {
  try {
    const transporter = getTransporter();
    if (!transporter) return "skipped";

    const to = process.env.ENQUIRY_NOTIFY_EMAIL?.trim() || DEFAULT_NOTIFY;
    const from =
      process.env.SMTP_FROM?.trim() || `Ebenezer Digital <${process.env.SMTP_USER?.trim()}>`;
    const name = oneLine(n.name).slice(0, 120);
    const replyTo = oneLine(n.email).slice(0, 160);
    const receivedAt = new Date().toISOString();

    const rows: Array<[string, string]> = [
      ["Name", name],
      ["Email", replyTo],
      ...n.fields
        .filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== "")
        .map(([k, v]) => [k, oneLine(String(v)).slice(0, 300)] as [string, string]),
      ["Received", receivedAt],
    ];

    const text = [
      `New ${n.kind} on ebenezerdigital.com`,
      "",
      ...rows.map(([k, v]) => `${k}: ${v}`),
      "",
      n.message || "(no message)",
    ].join("\n");

    const html = `
      <h2>New ${escapeHtml(n.kind)} on ebenezerdigital.com</h2>
      ${rows.map(([k, v]) => `<p><strong>${escapeHtml(k)}:</strong> ${escapeHtml(v)}</p>`).join("\n")}
      <hr />
      <p>${escapeHtml(n.message || "(no message)").replace(/\n/g, "<br/>")}</p>
    `;

    await transporter.sendMail({
      from,
      to,
      replyTo,
      subject: `[Ebenezer Digital] ${oneLine(n.kind)} — ${name}`,
      text,
      html,
    });
    return "sent";
  } catch (error) {
    console.error(
      `[form-mailer] ${n.kind} notification failed:`,
      error instanceof Error ? error.message : error
    );
    return "failed";
  }
}
