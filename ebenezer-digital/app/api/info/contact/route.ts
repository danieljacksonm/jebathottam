import { promises as fs } from "fs";
import path from "path";
import { NextResponse } from "next/server";
import { rateLimit, rateLimitResponse } from "@/lib/rate-limit";
import { checkFormSubmission, logBlocked } from "@/lib/form-guard";
import { sendFormNotification } from "@/lib/form-mailer";

const FILE = path.join(process.cwd(), "data", "info-contact.json");

type Row = { name: string; email: string; message: string; at: string };

async function readRows(): Promise<Row[]> {
  try {
    const raw = await fs.readFile(FILE, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function POST(req: Request) {
  const limited = rateLimit(req, "info-contact", 6, 60_000);
  if (!limited.ok) return rateLimitResponse(limited.retryAfterSec);

  try {
    const body = await req.json();

    const guard = checkFormSubmission(req, body, "info-contact");
    if (!guard.ok) {
      logBlocked(req, "info-contact", guard.reason);
      // Quiet rejection: look like a normal success so bots don't adapt.
      return NextResponse.json({ ok: true });
    }

    const name = String(body?.name || "").trim().slice(0, 120);
    const email = String(body?.email || "")
      .trim()
      .toLowerCase()
      .slice(0, 160);
    const message = String(body?.message || "").trim().slice(0, 4000);
    if (!name || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: "invalid" }, { status: 400 });
    }
    const rows = await readRows();
    rows.push({ name, email, message, at: new Date().toISOString() });
    await fs.mkdir(path.dirname(FILE), { recursive: true });
    await fs.writeFile(FILE, JSON.stringify(rows, null, 2), "utf8");

    // Email notification is best-effort and never blocks or fails the submission.
    void sendFormNotification({
      kind: "Info contact message",
      name,
      email,
      fields: [["Form", "info / contact"]],
      message,
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "server" }, { status: 500 });
  }
}
