import { loadSettings } from "./storage";

async function newsHeadlineContext(signal?: AbortSignal): Promise<string> {
  try {
    const res = await fetch("/api/news?limit=12", { cache: "no-store", signal });
    if (!res.ok) return "";
    const data = (await res.json()) as {
      items?: { region?: string; title?: string; dek?: string; sourceLabel?: string }[];
    };
    const lines = (data.items || []).slice(0, 12).map((s, i) => {
      const title = (s.title || "").trim();
      if (!title) return "";
      const region = (s.region || "World").trim();
      const dek = (s.dek || "").trim();
      const source = (s.sourceLabel || "desk").trim();
      return `${i + 1}. [${region}] ${title}${dek ? ` — ${dek}` : ""} (source: ${source})`;
    }).filter(Boolean);
    if (!lines.length) return "";
    return `Today's headlines (use only these):\n${lines.join("\n")}`;
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") throw err;
    return "";
  }
}

export async function streamChat(opts: {
  messages: { role: string; content: string }[];
  mode?: string;
  context?: string;
  fast?: boolean;
  signal?: AbortSignal;
  onToken: (full: string) => void;
}): Promise<string> {
  const settings = loadSettings();
  const bits = [opts.context || ""];
  if ((opts.mode || "general") === "news") {
    const headlines = await newsHeadlineContext(opts.signal);
    if (headlines) bits.unshift(headlines);
  }
  const context = bits.map((b) => b.trim()).filter(Boolean).join("\n\n");

  const res = await fetch("/api/ai/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      messages: opts.messages,
      stream: true,
      mode: opts.mode || "general",
      context: context || undefined,
      style: settings.style,
      language: settings.language,
      fast: opts.fast === true ? true : undefined,
    }),
    signal: opts.signal,
  });

  if (!res.ok || !res.body) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || err.hint || err.detail || `Request failed (${res.status})`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let full = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const parts = buffer.split("\n\n");
    buffer = parts.pop() || "";

    for (const part of parts) {
      const line = part
        .split("\n")
        .map((l) => l.trim())
        .find((l) => l.startsWith("data:"));
      if (!line) continue;
      const payload = line.slice(5).trim();
      if (payload === "[DONE]") continue;
      try {
        const json = JSON.parse(payload) as { token?: string; error?: string };
        if (json.error) throw new Error(json.error);
        if (json.token) {
          full += json.token;
          opts.onToken(full);
        }
      } catch (e) {
        if (e instanceof SyntaxError) continue;
        throw e;
      }
    }
  }

  return full;
}
