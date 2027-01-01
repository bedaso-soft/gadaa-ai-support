# Gadaa AI Support — Vercel Deployment Guide

## 1. Project Preparation Summary

**Gadaa AI Support** (by **Gadaa Digital Solutions**) has been restored to standard **Next.js 16.5.3 (App Router, JavaScript/JSX)** for reliable Node.js serverless deployment on **Vercel**, moving away from Cloudflare Workers / Vinext where the MongoDB Node.js driver caused recurring warm-isolate `Error 1101` crashes.

All existing pages, API routes, Mongoose models, authentication flows, dashboard UI, Groq AI integration, conversation archiving, lead extraction, and Telegram webhook logic are preserved.

---

## 2. Changes Made

### Standard Next.js Architecture
- Removed Cloudflare/Vinext configuration and build directories: `cloudflare.config.ts`, `vite.config.ts`, `.cloudflare/`, `.vinext/`, `dist/`.
- Removed Vinext/Cloudflare deployment scripts from `package.json` (`dev:vinext`, `build:vinext`, `start:vinext`, `deploy:vinext`).
- Removed unused dependencies from `package.json` and updated `package-lock.json`:
  - Removed from `dependencies`: `@vinext/cloudflare`, `vinext`, `react-server-dom-webpack`
  - Removed from `devDependencies`: `@cloudflare/vite-plugin`, `@vitejs/plugin-react`, `@vitejs/plugin-rsc`, `cf`, `vite`
- Kept `telegraf` so the local polling script (`scripts/bot.js`) continues working if needed locally.
- Cleaned `.cloudflare/**` and `.vinext/**` from `eslint.config.mjs` and `.gitignore`.
- No `vercel.json` was added because standard Next.js auto-detection on Vercel handles the build and runtime cleanly.

### MongoDB & Mongoose Reliability (`src/lib/mongodb.js`)
- Replaced Cloudflare Workers per-request disconnect/reconnect logic with standard **global cached Mongoose pooling** (`globalThis.__gadaaMongoose`) suitable for Vercel Node.js serverless warm invocations.
- Connections stay open across warm requests (`maxPoolSize: 10`, `minPoolSize: 0`, `bufferCommands: false`, `maxIdleTimeMS: 60000`, `serverSelectionTimeoutMS: 8000`).
- Concurrent calls share the same in-flight `cached.promise`; dropped connections reset cleanly; failed promises clear so subsequent requests recover automatically.
- All 9 Mongoose models already guard against duplicate registration using `mongoose.models.X || mongoose.model("X", schema)`.
- Existing collections and customer records are untouched.

### Authentication & Route Security
- Preserved Web Crypto PBKDF2-SHA256 password hashing (100,000 iterations, random 16-byte salt), opaque SHA-256 hashed MongoDB session tokens, HTTP-only `SameSite=Lax` cookies, CSRF-protected Google OAuth with `email_verified === true` enforcement, RBAC (`owner`, `admin`, `support`), rate limiting, and Owner-only bootstrap (`scripts/bootstrap-owner.js`).
- Added `x-forwarded-proto` / `x-forwarded-host` fallback in `getAppBaseUrl()` (`src/lib/auth.js`) when `APP_URL` is not explicitly set (still set `APP_URL` in production).
- Removed unused `SESSION_SECRET` from `.env.example` (sessions use MongoDB-stored hashed opaque tokens).

### Telegram Webhook (`src/app/api/telegram/webhook/route.js`)
- Configured `export const runtime = "nodejs";`, `export const dynamic = "force-dynamic";`, and `export const maxDuration = 60;` for Vercel Node.js serverless headroom.
- Redacts bot tokens and MongoDB URIs from error logs/telemetry inside the catch handler.
- Preserves `TELEGRAM_WEBHOOK_SECRET` verification (`timingSafeEqualHex`), `update_id` deduplication (`TelegramUpdate` collection), conversation archiving (`ConversationMessage`), lead extraction/updates (`Lead`), admin Telegram alerts, and graceful `200` return on post-dedupe processing errors.

### Business Contact & Human Handoff
- Updated `src/data/business.js`:
  - `telegram`: `@midhaksa` (human contact)
  - `email`: `bedasodersu2@gmail.com`
  - `phone`: `0972935131`
  - `internationalPhone`: `+251972935131`
  - `website`: `https://bedaso-portfolio.vercel.app/`
  - `supportBot`: `@GadaaDigitalSupportBot` (used only for bot identity fallback in `src/app/api/settings/route.js`)
- Updated `src/lib/response.js` fallback to include international phone and handle human-handoff requests directly without sending users back to `@GadaaDigitalSupportBot`.
- Updated `src/components/SettingsClient.jsx` to display Telegram, Email, Phone (local + international), and Website separately.
- Updated demo script copy (`scripts/seed-demo.js`) to reference `@midhaksa`.

### AI Response Quality (`src/lib/ai.js`)
- Added **English and Afaan Oromoo** language mirroring.
- Enforced **plain text only** (prompt rule + lightweight `stripTelegramMarkdown()` helper) so Telegram does not print raw `**`, backticks, or `[label](url)`.
- Restricted follow-ups to **1–2 concise, relevant questions per turn** instead of repeating a 5-bullet checklist.
- Enforced explicit direct human contact (`@midhaksa`, `bedasodersu2@gmail.com`, `0972935131` / `+251972935131`, `https://bedaso-portfolio.vercel.app/`) and prohibited routing human requests back to `@GadaaDigitalSupportBot`.

---

## 3. Vercel Environment Variables

Configure these in **Vercel Dashboard → Project → Settings → Environment Variables** (Production, and Preview if desired). Never commit real values.

| Variable | Required | Secret? | Purpose |
| --- | --- | --- | --- |
| `APP_URL` | **Yes** | No | Canonical production URL (e.g. `https://your-project.vercel.app`, no trailing slash). Used for Google OAuth callbacks, reset-password links, and invite links. |
| `MONGODB_URI` | **Yes** | **Yes** | MongoDB Atlas connection string (`mongodb+srv://...` or `mongodb://...`). |
| `GROQ_API_KEY` | **Yes** | **Yes** | Groq API key for customer replies and lead extraction. |
| `GROQ_MODEL` | Optional (Recommended) | No | Groq model name (defaults to `openai/gpt-oss-20b`). |
| `TELEGRAM_BOT_TOKEN` | **Yes** | **Yes** | Bot token from `@BotFather` for `@GadaaDigitalSupportBot`. |
| `TELEGRAM_WEBHOOK_SECRET` | **Yes** | **Yes** | Random secret shared between Vercel and Telegram `setWebhook` (`openssl rand -hex 32`). |
| `ADMIN_TELEGRAM_CHAT_ID` | Recommended | **Yes** | Admin Telegram chat ID for new/updated lead alerts. |
| `GOOGLE_CLIENT_ID` | Optional | No | Google OAuth 2.0 Client ID for admin sign-in. |
| `GOOGLE_CLIENT_SECRET` | Optional | **Yes** | Google OAuth 2.0 Client Secret. |
| `RESEND_API_KEY` | Optional | **Yes** | Resend API key for password reset and admin invitation emails. |
| `EMAIL_FROM` | Optional | No | Verified sender email address for Resend (e.g. `Gadaa AI Support <noreply@yourdomain.com>`). |

**Do NOT add these CLI-only variables to Vercel:**
`OWNER_NAME`, `OWNER_EMAIL`, `OWNER_PASSWORD`, `SEED_DEMO_DATA`, `MONGODB_DEMO_URI`.

*(Note: `SESSION_SECRET` is not used by this app because sessions are opaque random tokens stored as SHA-256 hashes in MongoDB.)*

---

## 4. Production Configuration

### Vercel Project Settings
- **Framework Preset:** `Next.js` (auto-detected)
- **Root Directory:** `./`
- **Build Command:** `npm run build` (default)
- **Install Command:** `npm install` (default — note: `eslint@10` currently produces peer dependency warnings with `eslint-config-next@16.5.3` but installs and passes lint cleanly)
- **Node.js Version:** `20.x` or `22.x` (Node 24 also tested locally)

### MongoDB Atlas Requirements
- Confirm **Network Access** permits Vercel outbound connections (on dynamic Vercel IPs, Atlas typically requires `0.0.0.0/0` with strong credentials, or Vercel Static IPs if on a compatible plan).
- Confirm your database user has read/write access to the existing database so existing `leads`, `conversations`, `conversationMessages`, `admins`, `sessions`, `settings`, `activityLogs`, `rateLimits`, and `telegramUpdates` collections remain intact.
- Standard `mongodb+srv://` Atlas URIs work natively in Vercel's Node.js runtime.

### Google OAuth Callback Configuration (Optional)
In **Google Cloud Console → APIs & Services → Credentials → your OAuth 2.0 Client**:
- **Authorized JavaScript origin:** `https://<your-vercel-domain>`
- **Authorized redirect URI:** `https://<your-vercel-domain>/api/auth/google/callback`
- Ensure `APP_URL` in Vercel matches `https://<your-vercel-domain>` exactly (no trailing slash).
- Only pre-authorized active admin emails in MongoDB can sign in with Google; unapproved Google accounts are rejected.

### Email Reset & Invitations (Optional)
- Without `RESEND_API_KEY` and `EMAIL_FROM`, forgot-password honestly reports that email delivery is unavailable, and admin invitations generate a one-time setup link you can share manually.
- With Resend configured, reset links use `${APP_URL}/reset-password?token=...` and invite links use `${APP_URL}/accept-invite?token=...`.

---

## 5. Telegram Webhook Registration

After Vercel finishes deploying and `TELEGRAM_BOT_TOKEN` + `TELEGRAM_WEBHOOK_SECRET` are set in Vercel:

1. **Important:** Make sure `scripts/bot.js` (long polling) is **not** running anywhere.
2. Run this in your terminal (replaces the old Cloudflare webhook URL with your new Vercel URL without leaving secrets in shell history):

```bash
read -rs -p "TELEGRAM_BOT_TOKEN: " BOT_TOKEN && echo
read -rs -p "TELEGRAM_WEBHOOK_SECRET (exact Vercel value): " WEBHOOK_SECRET && echo
read -r -p "Vercel Domain (e.g. gadaa-ai-support.vercel.app): " VERCEL_DOMAIN

curl -sS -X POST "https://api.telegram.org/bot${BOT_TOKEN}/setWebhook" \
  --data-urlencode "url=https://${VERCEL_DOMAIN}/api/telegram/webhook" \
  --data-urlencode "secret_token=${WEBHOOK_SECRET}" \
  --data-urlencode 'allowed_updates=["message"]' \
  --data-urlencode "drop_pending_updates=true"

echo
curl -sS "https://api.telegram.org/bot${BOT_TOKEN}/getWebhookInfo"
echo
unset BOT_TOKEN WEBHOOK_SECRET VERCEL_DOMAIN
```

Confirm the response includes `"ok":true,"result":true,"description":"Webhook was set"` and `getWebhookInfo` shows your Vercel URL with no `last_error_message`.

---

## 6. Deployment Procedure

1. Create and push the `deploy/vercel` branch (see commands provided in the final handoff summary).
2. In **Vercel Dashboard**, import `bedaso-soft/gadaa-ai-support` (or update your project's Production Branch to `deploy/vercel`).
3. Add all required environment variables from Section 3.
4. Trigger the deployment.
5. Once live, copy the assigned `https://...vercel.app` URL (or your custom domain), set `APP_URL` to match (redeploy if you added/changed `APP_URL`), and register the Telegram webhook (Section 5).
6. **First Owner account:** Only if no Owner exists yet in MongoDB, run once locally against your Atlas URI:
   ```bash
   OWNER_NAME="Your Name" OWNER_EMAIL="you@example.com" OWNER_PASSWORD="StrongPassword123!" node scripts/bootstrap-owner.js
   ```

---

## 7. Post-Deployment Testing Checklist

- [ ] `GET https://<vercel-domain>/` (logged out) redirects `307` to `/login`.
- [ ] `GET https://<vercel-domain>/login` returns `200` and renders cleanly on desktop & mobile.
- [ ] Sign in with valid Owner/admin credentials → redirects to `/dashboard` with zero errors.
- [ ] Refresh `/dashboard`, `/dashboard/leads`, `/dashboard/conversations`, `/dashboard/system-status`, `/dashboard/settings`, `/dashboard/admins`, `/dashboard/account` multiple times (warm invocations).
- [ ] `GET https://<vercel-domain>/api/system-status` shows MongoDB, Telegram, Groq AI, and Bot Service healthy.
- [ ] Invalid login returns `401 Invalid email or password.`
- [ ] `GET https://<vercel-domain>/api/telegram/webhook` returns `200 {"ok":true,...}`.
- [ ] `POST https://<vercel-domain>/api/telegram/webhook` with a wrong secret returns `401`.
- [ ] On `@GadaaDigitalSupportBot`:
  - [ ] `/start`, `/help`, `/myid`, `/clear` all reply.
  - [ ] English question replies in plain text (no `**` or backticks) and asks only 1–2 follow-up questions.
  - [ ] Afaan Oromoo question replies naturally in Afaan Oromoo.
  - [ ] Asking for a human returns `@midhaksa`, `bedasodersu2@gmail.com`, `0972935131` (`+251972935131`), and `https://bedaso-portfolio.vercel.app/` (not `@GadaaDigitalSupportBot`).
  - [ ] Project inquiry saves to **Leads** and **Conversations** and sends admin alert (if `ADMIN_TELEGRAM_CHAT_ID` is set).
- [ ] Settings → Business Info shows `@midhaksa`, email, local/international phone, and website; Bot Settings shows `@GadaaDigitalSupportBot`.
- [ ] Logout invalidates the session and redirects back to `/login`.

---

## 8. Troubleshooting

- **MongoDB timeout / `NETWORK_TIMEOUT`:** Check Atlas Network Access rules and verify `MONGODB_URI` is set in Vercel Production env vars.
- **Google OAuth `redirect_uri_mismatch`:** Verify `APP_URL` has no trailing slash and matches the exact authorized redirect URI `https://<domain>/api/auth/google/callback` in Google Cloud Console.
- **Bot not replying after switching from Cloudflare to Vercel:** Run `getWebhookInfo` — verify `url` points to `https://<vercel-domain>/api/telegram/webhook` (not `.workers.dev`) and check `last_error_message`:
  - `401 Unauthorized` → `TELEGRAM_WEBHOOK_SECRET` in `setWebhook` does not match Vercel's secret.
  - `pending_update_count > 0` → inspect **Vercel Dashboard → Logs** for `/api/telegram/webhook`.
- **Groq fallback replies:** Check `GROQ_API_KEY`, `GROQ_MODEL`, and **System Status** in the dashboard.
- **Slow first request after idle:** Normal serverless cold start; warm requests reuse the cached Mongoose connection.
