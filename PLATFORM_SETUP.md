# NexBlog AI — Platform Connection Guide

Everything below uses **free tiers only**. No billing signup is required for
MongoDB Atlas M0, Vercel Hobby, Upstash Redis free, Firebase Spark, or a Meta
for Developers app. AI provider keys (Gemini/OpenAI/Anthropic) are optional —
without any key the app uses its built-in local fallback generator.

## Architecture / wiring order

Two separate Vercel projects from this one repo:

| Project | Root Directory | Purpose |
|---|---|---|
| `nexblog-api` | `api/` | Express API (serverless) |
| `nexblog-client` | `client/` | React/Vite SPA |

Order matters because each side needs the other's URL:

1. Deploy **api** first → note its URL, e.g. `https://nexblog-api.vercel.app`
2. Deploy **client** with `VITE_BACKEND_URL=https://nexblog-api.vercel.app`
3. Back in **api** env, set `ALLOWED_ORIGINS` and `CLIENT_URL` to the client
   URL, e.g. `https://nexblog-client.vercel.app`, then redeploy api.
4. Register the OAuth redirect URIs (below) using the api URL, add those env
   vars to the api project, redeploy.

Verify anytime: `GET https://<api>/api/v1/health` reports which platforms are
configured/reachable (booleans only, never secret values), and
`GET https://<api>/api/auth/providers` reports which sign-in buttons are live.

## 1. MongoDB Atlas (required)

1. cloud.mongodb.com → create a free **M0** cluster.
2. Database Access → add a database user (username + password).
3. Network Access → allow `0.0.0.0/0` (Vercel serverless has dynamic IPs;
   the database user password is the protection — use a strong one).
4. Connect → Drivers → copy the connection string, set the database name:
   `mongodb+srv://<user>:<password>@<cluster>.mongodb.net/nexblog?retryWrites=true&w=majority`
5. Put it in the **api** Vercel project as `MONGO`.
6. Optional demo data (locally): `cd api && SEED_ADMIN_EMAIL=you@example.com SEED_ADMIN_PASSWORD=... npm run seed`

## 2. Vercel — api project env vars

Root Directory `api/`. Environment variables:

| Name | Value |
|---|---|
| `MONGO` | Atlas connection string (above) |
| `JWT_SECRET` | long random string (`openssl rand -hex 32`) |
| `NODE_ENV` | `production` |
| `ALLOWED_ORIGINS` | exact client origin, e.g. `https://nexblog-client.vercel.app` (comma-separate more) |
| `CLIENT_URL` | same client origin (OAuth redirects return here) |
| `GEMINI_API_KEY` / `OPENAI_API_KEY` / `ANTHROPIC_API_KEY` | optional, any subset |
| `FIREBASE_PROJECT_ID` | Firebase project id (Google sign-in) |
| `META_APP_ID`, `META_APP_SECRET` | Facebook Login app (below) |
| `META_REDIRECT_URI` | `https://<api-domain>/api/auth/meta/callback` |
| `INSTAGRAM_APP_ID`, `INSTAGRAM_APP_SECRET` | Instagram Login app (below) |
| `INSTAGRAM_REDIRECT_URI` | `https://<api-domain>/api/auth/instagram/callback` |
| `REDIS_URL` | optional Upstash `rediss://...` (below) |

## 3. Vercel — client project env vars

Root Directory `client/`. Environment variables:

| Name | Value |
|---|---|
| `VITE_BACKEND_URL` | `https://<api-domain>` (no trailing slash) |
| `VITE_FIREBASE_API_KEY` | Firebase web config |
| `VITE_FIREBASE_AUTH_DOMAIN` | e.g. `<project>.firebaseapp.com` |
| `VITE_FIREBASE_PROJECT_ID` | same as api `FIREBASE_PROJECT_ID` |
| `VITE_FIREBASE_STORAGE_BUCKET` | e.g. `<project>.appspot.com` |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Firebase web config |
| `VITE_FIREBASE_APP_ID` | Firebase web config |
| `VITE_CONTACT_EMAIL` | real contact inbox shown on `/privacy`, `/terms`, `/data-deletion` (set before Meta Live) |

Redeploy the client after changing any `VITE_*` var (they are build-time).

## 4. Firebase / Google sign-in

1. console.firebase.google.com → create/select project (Spark/free plan).
2. Authentication → Sign-in method → enable **Google**.
3. Authentication → Settings → Authorized domains → add the client domain
   (`nexblog-client.vercel.app`) and `localhost`.
4. Project settings → Your apps → add a **Web app** → copy the six config
   values into the client `VITE_FIREBASE_*` vars; put the project id in the
   api project as `FIREBASE_PROJECT_ID`.
5. The client sends the Firebase ID token to `POST /api/auth/google`; the
   server verifies signature/audience/issuer/expiry before trusting it.

## 5. Meta — Facebook Login

1. developers.facebook.com → My Apps → Create App (type: Consumer / "Authenticate and request data from users with Facebook Login").
2. Add the **Facebook Login** product → Settings:
   - Valid OAuth Redirect URIs:
     - `https://<api-domain>/api/auth/meta/callback`
     - `http://localhost:3000/api/auth/meta/callback` (local dev)
   - Client OAuth Login + Web OAuth Login: **On**
3. App settings → Basic: copy **App ID** / **App Secret** into the api env
   as `META_APP_ID` / `META_APP_SECRET`, with `META_REDIRECT_URI` exactly
   as registered.
4. **Going Live so ANY user can sign in** (not only admins/testers). While
   the app is in Development mode only app admins/developers/testers can
   sign in; switch the app to **Live** for public sign-in. In App settings
   → Basic, fill in (all URLs are public pages already in the client):
   - App Domains: `<client-domain>` (no `https://`, no path)
   - Privacy Policy URL: `https://<client-domain>/privacy`
   - Terms of Service URL: `https://<client-domain>/terms`
   - User Data Deletion: choose "Data Deletion Instructions URL" →
     `https://<client-domain>/data-deletion`
   - App Icon: upload `client/public/meta-app-icon.png` (1024×1024; also
     served at `https://<client-domain>/meta-app-icon.png`)
   - Category: e.g. "Entertainment" or "Productivity" (pick what the
     console offers that fits a blogging app)
   - Contact Email: a real monitored inbox. Set the same address as
     `VITE_CONTACT_EMAIL` in the client Vercel project and redeploy, so the
     legal pages stop showing the placeholder from
     `client/src/lib/appConfig.js`.
   Then flip the app mode toggle from Development to **Live** and confirm
   any checklist the console shows. Check in the console whether App
   Review is required for the `public_profile`/`email` permissions this
   app requests — requirements change, so follow what the console states
   for your app rather than assuming.
5. Flow: `GET /api/auth/meta` → Facebook dialog → `GET /api/auth/meta/callback`
   (state check, code exchange, `debug_token` validation, profile fetch,
   session cookie, redirect to `CLIENT_URL/ai-workspace`). Users who decline
   the email permission still get an account linked by their Facebook id.

## 6. Instagram Login

1. In the same (or a new) Meta app, add the **Instagram** product →
   "API setup with Instagram login".
2. Add redirect URIs:
   - `https://<api-domain>/api/auth/instagram/callback`
   - `http://localhost:3000/api/auth/instagram/callback` (local dev)
3. Copy the **Instagram App ID / App Secret** into the api env as
   `INSTAGRAM_APP_ID` / `INSTAGRAM_APP_SECRET` with `INSTAGRAM_REDIRECT_URI`
   exactly as registered. Scope used: `instagram_business_basic`.
4. Add Instagram testers (App roles) while in development — testers can
   sign in immediately in Development mode; the Instagram account must be
   a Business/Creator account for Instagram Login. For sign-in by **all**
   Instagram users, the app must be Live (step 5.4 above) and Meta may
   additionally require App Review and/or business verification for
   Instagram permissions — check the requirements shown in the console
   for your app and complete what it asks.
5. Flow: `GET /api/auth/instagram` → Instagram dialog →
   `GET /api/auth/instagram/callback`. Instagram does not provide email;
   accounts are linked by Instagram id with the Instagram username.

Threads login is intentionally not included: it needs separate Threads app
credentials/review and adds no sign-in value beyond Instagram here.

## 7. Upstash Redis (optional)

1. upstash.com → create a free Redis database.
2. Copy the `rediss://` connection URL into api env `REDIS_URL`.
3. Without it, background jobs use the built-in in-memory queue (fine for
   single-instance/free deployment; jobs don't survive restarts).

## 8. AI provider keys (optional, any subset)

- Gemini: aistudio.google.com → Get API key → `GEMINI_API_KEY` (free tier)
- OpenAI: platform.openai.com → API keys → `OPENAI_API_KEY`
- Anthropic: console.anthropic.com → API keys → `ANTHROPIC_API_KEY`

Routing order: Gemini → OpenAI → Anthropic → local fallback generator. A
failing provider automatically falls through to the next configured one.

## Local development

```bash
cd api && cp .env.example .env      # set MONGO + JWT_SECRET at minimum
npm install && npm run dev          # http://localhost:3000
cd ../client && cp .env.example .env
npm install && npm run dev          # http://localhost:5173 (proxies /api)
```

Local OAuth redirect URIs are the `localhost:3000` ones listed above.
