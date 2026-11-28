"use client";

import { useRef, useState } from "react";
import { FormHoneypot, useFormStartedAt } from "@/components/FormHoneypot";
import { FORM_STARTED_FIELD, HONEYPOT_FIELD } from "@/lib/form-guard-fields";

export function ContactForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "ok" | "err">("idle");
  const honeypotRef = useRef<HTMLInputElement>(null);
  const formStarted = useFormStartedAt();

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("loading");
    try {
      const res = await fetch("/api/info/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          message,
          [HONEYPOT_FIELD]: honeypotRef.current?.value || "",
          [FORM_STARTED_FIELD]: formStarted.get(),
        }),
      });
      if (!res.ok) throw new Error("fail");
      setStatus("ok");
      setName("");
      setEmail("");
      setMessage("");
      formStarted.reset();
    } catch {
      setStatus("err");
    }
  }

  return (
    <form className="info-form" style={{ position: "relative" }} onSubmit={onSubmit} noValidate>
      <FormHoneypot ref={honeypotRef} />
      <label>
        Name
        <input
          name="name"
          required
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <label>
        Email
        <input
          type="email"
          name="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </label>
      <label>
        Message
        <textarea
          name="message"
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
      </label>
      <button className="info-btn info-btn-solid" type="submit" disabled={status === "loading"}>
        {status === "loading" ? "Sending…" : "Send Message"}
      </button>
      {status === "ok" && <p className="info-form-msg ok">Message sent. Thank you — we&apos;ll reply soon.</p>}
      {status === "err" && (
        <p className="info-form-msg err">We couldn&apos;t send that. Please try again.</p>
      )}
    </form>
  );
}
