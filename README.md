<div align="center">

# 📝 NexBlog AI

**AI blogging + RAG knowledge base — live in production**

![React](https://img.shields.io/badge/React-111827?style=for-the-badge) ![Express](https://img.shields.io/badge/Express-111827?style=for-the-badge) ![MongoDB](https://img.shields.io/badge/MongoDB-111827?style=for-the-badge) ![RAG](https://img.shields.io/badge/RAG-111827?style=for-the-badge) ![Live](https://img.shields.io/badge/Live-111827?style=for-the-badge)

</div>

---

# NexBlog AI

Full-stack AI-assisted blogging and knowledge platform: a React/Vite client
(`client/`) and a Node.js/Express API (`api/`) backed by MongoDB, with
multi-provider AI generation, a RAG knowledge base, and multi-agent writing
workflows.

## Features

- **Blog engine** — posts CRUD, comments, tags/categories, search, admin dashboard
- **Authentication** — email/password (JWT httpOnly cookie), Google (Firebase
  ID token verified server-side), Facebook Login and Instagram Login
  (server-side OAuth). Social buttons appear only when configured; accounts
  link by provider id or verified email
- **AI providers** — Gemini, OpenAI and Anthropic adapters with automatic
  fall-through (Gemini → OpenAI → Anthropic → built-in local fallback when no
  key is configured)
- **RAG knowledge base** — ingest PDF/DOCX/URL/text, chunk + embed, grounded answers
- **Multi-agent workflows** — chained research/outline/write/SEO agents, workflow studio
- **Background jobs** — BullMQ on Redis when `REDIS_URL` is set, in-memory queue otherwise
- **Security** — Helmet, rate limiting, exact CORS allowlist (`ALLOWED_ORIGINS`),
  DOMPurify-sanitized post HTML, debug endpoints disabled in production
- **Health endpoint** — `GET /api/v1/health` reports which platforms are
  configured/reachable (no secret values); `GET /api/auth/providers` reports
  enabled sign-in methods

## Tech stack

React 18 + Vite + Redux Toolkit + Tailwind (client) · Express (ESM) +
Mongoose + Zod + Jest/Supertest (api) · MongoDB · optional Redis/BullMQ ·
Firebase Auth (Google) · Meta/Instagram OAuth

## Quick start (local)

```bash
git clone https://github.com/Sujit-S3/nexblog-ai.git
cd nexblog-ai/api && cp .env.example .env   # set MONGO and JWT_SECRET
npm install && npm run dev                  # API on http://localhost:3000

cd ../client && cp .env.example .env
npm install && npm run dev                  # Client on http://localhost:5173
```

Optional demo data: `cd api && SEED_ADMIN_EMAIL=you@example.com SEED_ADMIN_PASSWORD=... npm run seed`

## Connecting platforms (deployment)

Step-by-step free-tier setup — MongoDB Atlas, two Vercel projects
(api + client) with exact env var names and wiring order, Firebase/Google,
Meta Facebook Login, Instagram Login, Upstash Redis, AI keys — is in
**[PLATFORM_SETUP.md](PLATFORM_SETUP.md)**.

| Platform | Code status | Needs from you |
|---|---|---|
| MongoDB Atlas | ✅ connected via `MONGO` | free cluster + connection string |
| Vercel (api + client) | ✅ configs included | two projects + env vars |
| Google (Firebase) | ✅ server-verified ID tokens | Firebase project + web config |
| Facebook Login | ✅ OAuth complete | Meta app id/secret + redirect URI |
| Instagram Login | ✅ OAuth complete | Instagram app id/secret + redirect URI |
| Redis/BullMQ | ✅ optional, in-memory fallback | Upstash URL (optional) |
| Gemini/OpenAI/Anthropic | ✅ adapters + fallback chain | any one API key (optional) |

No live demo is linked yet — deploy using the guide, then add the URL here.

## Testing

```bash
cd api && npm test        # Jest; integration tests use in-memory MongoDB
cd api && npm run lint
cd client && npm run lint && npm run build
```

---

## 🗺️ Roadmap

- [ ] Add screenshots / short demo GIF to this README
- [ ] Publish a tagged release with changelog
- [ ] Expand automated tests around edge cases

## 🤝 Contributing

Issues and pull requests are welcome. Please open an issue first for larger changes, keep claims in docs matched to what the code actually does, and run the test suite before submitting.

## 👤 Author

**Surya Sujit Sanapala** — AI/ML + Full-Stack Developer, B.Tech CSE (Andhra University, 2028)
[GitHub](https://github.com/Sujit-S3) · [LinkedIn](https://linkedin.com/in/surya-sujit-s-400361381)
