/**
 * Official Ebenezer Digital social profiles — single source for footers + Organization sameAs.
 * Instagram is included only when INSTAGRAM_PUBLIC is true (account must be live, not under appeal).
 */
export const SOCIAL_HANDLE_YT = "ebenezerdigital_official";
export const SOCIAL_HANDLE_IG = "ebenezerdigital_official";
export const SOCIAL_HANDLE_X = "ebenezerdigi";

export const YOUTUBE_CHANNEL_ID = "UCP-hfm52d_ko8wLTQdvv8kw";
export const YOUTUBE_URL = `https://www.youtube.com/channel/${YOUTUBE_CHANNEL_ID}`;
export const X_URL = "https://x.com/ebenezerdigi";
export const X_HANDLE = "@ebenezerdigi";
/** Set true only after the IG profile returns 200 (not appeal/disabled). */
export const INSTAGRAM_PUBLIC = true; // flipped by deploy script after curl check
export const INSTAGRAM_URL = "https://www.instagram.com/ebenezerdigital_official/";

/** URLs safe to put in footer links and JSON-LD sameAs right now. */
export function publicSocialUrls(): string[] {
  const out = [YOUTUBE_URL, X_URL];
  if (INSTAGRAM_PUBLIC) out.push(INSTAGRAM_URL.replace(/\/$/, ""));
  return out;
}

export type FooterSocial = { key: "youtube" | "x" | "instagram" | "twitter" | "linkedin" | "github"; href: string; label: string };

/** Default footer socials (empty href = hidden). Admin/settings can still override twitter/linkedin/github/instagram. */
export function defaultFooterSocialHrefs(): Record<string, string> {
  return {
    youtube: YOUTUBE_URL,
    x: X_URL,
    twitter: X_URL, // legacy settings key
    instagram: INSTAGRAM_PUBLIC ? INSTAGRAM_URL.replace(/\/$/, "") : "",
    linkedin: "",
    github: "",
  };
}
