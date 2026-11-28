import { SAAS_URL } from "./site-url";

/** Base URL for the billing product (Yegova app on the saas host). */
export function billingAppOrigin(): string {
  return (process.env.NEXT_PUBLIC_BILLING_URL || SAAS_URL).replace(/\/$/, "");
}

/** Full URL — use from store, journal, and other hosts. */
export function billingLoginUrl(): string {
  return `${billingAppOrigin()}/login`;
}

export function billingRegisterUrl(): string {
  return `${billingAppOrigin()}/register`;
}

/**
 * Absolute links into the billing app on saas.ebenezerdigital.com.
 * The saas host now serves /login and /register itself (the old /saas/* paths 404 there),
 * so the Eben-side landing pages link straight to them.
 */
export const BILLING_LOGIN_PATH = billingLoginUrl();
export const BILLING_REGISTER_PATH = billingRegisterUrl();
