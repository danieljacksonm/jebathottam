/** Shared translation layer types (Ebenezer + future Canaan reuse). */
export type TextFormat = "text" | "html";

export type TranslateInput = {
  texts: string[];
  /** ISO 639-1 code, e.g. "en" */
  src: string;
  /** ISO 639-1 code, e.g. "ta" */
  tgt: string;
  format?: TextFormat;
  /** Skip cache read (still writes validated results). */
  noCache?: boolean;
  /** Restrict / reorder providers (debugging). */
  providers?: ProviderName[];
};

export type ProviderName = "cache" | "indictrans2" | "nllb" | "mozhi" | "ollama" | "groq" | "gemini" | "gemini-lite" | "cohere" | "openrouter" | "cerebras" | "sambanova" | "mistral" | "cloudflare" | "github" | "huggingface" | "nvidia" | "fallback" | "passthrough";

export type TranslateItem = {
  text: string;
  provider: ProviderName;
  /** True when the source text was returned unchanged (no valid translation). */
  fallback: boolean;
  /** Check failures from rejected provider attempts (empty when clean). */
  issues: string[];
};

export type TranslateResult = {
  src: string;
  tgt: string;
  items: TranslateItem[];
  ms: number;
};

export interface TranslationProvider {
  name: Exclude<ProviderName, "cache" | "fallback" | "passthrough">;
  supports(src: string, tgt: string): boolean;
  available(): Promise<boolean>;
  /** Translate plain-text segments (placeholders already masked). Same length/order as input. */
  translate(segments: string[], src: string, tgt: string): Promise<string[]>;
}
