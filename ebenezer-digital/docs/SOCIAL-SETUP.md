# Connect Instagram + YouTube for Ebenezer auto-posting

Plain steps for Daniel. Free tools only. Do this once on a phone or PC.

Your handles:
- Instagram: `ebenezerdigital_official`
- YouTube: `ebenezerdigital_official` (channel id `UCP-hfm52d_ko8wLTQdvv8kw`)
- X: `ebenezerdigi` (already on the site)

Auto-post stays **off** until the env vars below are in the server `.env`. Cron is already installed (max 1–2 posts per platform per day).

---

## A) YouTube (Google Cloud) — about 10 minutes

1. Open [Google Cloud Console](https://console.cloud.google.com/) and sign in with the same Google account that owns the Ebenezer YouTube channel.
2. Create a project (or pick one). Name it e.g. `Ebenezer Social`.
3. Open **APIs & Services → Library**. Search **YouTube Data API v3** and click **Enable**.
4. Open **APIs & Services → OAuth consent screen**.
   - User type: **External**.
   - App name: `Ebenezer Digital`.
   - Support email: your email.
   - Add yourself under **Test users** (your Gmail).
   - Scopes later: `youtube.upload` and `youtube.readonly` (the helper requests these).
5. Open **APIs & Services → Credentials → Create credentials → OAuth client ID**.
   - Application type: **Web application**.
   - Name: `Ebenezer YouTube`.
   - **Authorized redirect URIs** — add both (exact):
     - `https://ebenezerdigital.com/api/admin/youtube/callback` ← use this from Admin → Settings
     - `http://127.0.0.1:8787/youtube/callback` (optional local helper)
6. Copy the **Client ID** and **Client secret** into the server `.env` as:
   - `YOUTUBE_CLIENT_ID` (or `YT_CLIENT_ID`)
   - `YOUTUBE_CLIENT_SECRET` (or `YT_CLIENT_SECRET`)
7. Connect from the site (preferred): open **Admin → Settings → Social connections → Connect YouTube**,
   sign in with the Google account that owns the channel, and approve access.
   The refresh token is saved server-side under `data/social/youtube.json` (never share it in chat).
8. Optional local helper: `npx tsx scripts/social-oauth-helper.ts` then open `http://127.0.0.1:8787`
   (via SSH tunnel if needed). That path writes `YOUTUBE_REFRESH_TOKEN` into `.env` instead.

Tip: while the OAuth app is in **Testing**, Google refresh tokens expire in 7 days. When you are happy, click **Publish app** on the consent screen so the refresh token lasts.

---

## B) Instagram (Meta developer app) — about 15 minutes

Instagram only allows auto-posting if the account is **Professional** and linked to a **Facebook Page**.

1. In the Instagram app: Profile → Menu → **Account type and tools** → switch to **Professional** (Creator or Business). Category: Shopping and retail is fine.
2. Create a Facebook Page for Ebenezer (or use one you already have). In Meta Business Suite / Instagram settings, **link** `@ebenezerdigital_official` to that Page.
3. Open [Meta for Developers](https://developers.facebook.com/) → **My Apps → Create App**.
   - Type: **Business**.
   - App name: `Ebenezer Digital Social`.
4. Add the product **Instagram** (Instagram Graph API / Instagram API with Instagram Login — follow the Graph API path) and **Facebook Login**.
5. Under **Facebook Login → Settings**, add **Valid OAuth Redirect URIs**:
   `http://127.0.0.1:8787/meta/callback`
6. From **App settings → Basic**, copy:
   - **App ID** → `META_APP_ID`
   - **App Secret** → `META_APP_SECRET`
7. Send App ID + App Secret. We put them in `.env`, then run the same OAuth helper and click **Connect Instagram + Page**.
8. The helper saves (values never printed in logs):
   - `META_PAGE_ID`
   - `META_PAGE_ACCESS_TOKEN` (also accepted as `IG_ACCESS_TOKEN`)
   - `META_IG_USER_ID` (also accepted as `IG_USER_ID`)
   - `META_USER_ACCESS_TOKEN` (for renewing the page token)

Permissions the helper asks for: `pages_show_list`, `pages_manage_posts`, `instagram_basic`, `instagram_content_publish`, `business_management`.

While the Meta app is in **Development**, only app admins/testers can be posted as. Add your Facebook user as admin/tester, or submit for App Review later for live mode.

---

## C) What to send back

Please send **only** these (in a private message, not a public chat):

| What | Env name |
|------|----------|
| Google OAuth Client ID | `YOUTUBE_CLIENT_ID` |
| Google OAuth Client Secret | `YOUTUBE_CLIENT_SECRET` |
| Meta App ID | `META_APP_ID` |
| Meta App Secret | `META_APP_SECRET` |

Do **not** paste long-lived access tokens into chat if you can avoid it — the OAuth helper writes them on the server. If Meta shows you a Page token and IG user id in Graph Explorer, those map to `META_PAGE_ACCESS_TOKEN` / `META_IG_USER_ID`.

---

## D) After tokens are set

- Cron posts at most **2×/day Instagram**, **1×/day YouTube** (IST schedule).
- Captions are short and person-made; affiliate posts include the words **affiliate link** and `#ad`.
- Dry-run anytime:  
  `npx tsx scripts/social-autopost.ts --dry-run --one-per-platform`
- Kill switch: set `SOCIAL_AUTOPOST_DISABLED=1` in `.env`.

Public profiles already on the website (footer + Google sameAs):
- YouTube: https://www.youtube.com/channel/UCP-hfm52d_ko8wLTQdvv8kw
- X: https://x.com/ebenezerdigi
- Instagram: https://www.instagram.com/ebenezerdigital_official/
