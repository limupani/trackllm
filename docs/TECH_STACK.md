# Tech stack

Versions are the latest stable releases on the npm registry on **25 November 2026**, pinned in each `package.json`. **Do not add or upgrade a dependency without asking the developer.**

| Purpose | Technology | Version | Licence |
|---|---|---|---|
| Runtime | Node.js | 26 LTS preferred, 24 LTS accepted | n/a |
| Package manager | npm | 11 or newer (required) | n/a |
| Dashboard UI | React, React DOM | 19.3.1 | MIT |
| Dashboard build | Vite, @vitejs/plugin-react | 8.3.8, 6.3.0 | MIT |
| Dashboard routing | React Router | 8.5.3 | MIT |
| Dashboard charts (P3, not installed yet) | Recharts | 3.11.1 | MIT |
| Server framework | Express | 5.3.0 | MIT |
| Input validation | Zod | 4.6.7 | MIT |
| Password hashing (P2) | bcryptjs | 3.0.3 | BSD-3-Clause |
| Cookies (P2) | cookie-parser | 1.4.7 | MIT |
| Security headers | Helmet | 8.3.0 | MIT |
| Database | SQLite via better-sqlite3 | 13.2.0 | MIT |
| Tests | Vitest, Supertest | 5.1.1, 7.3.2 | MIT |
| LLM provider | OpenAI API, Chat Completions endpoint | current | n/a |

The SDK has **no runtime dependencies**; it uses the built-in `fetch` (Node 18 or later for anyone who installs it). Environment variables load with `node --env-file-if-exists=../.env`, so there is no `dotenv`.

## Known problems

1. **npm 10 cannot install Vitest 5.** It fails with `Cannot read properties of null (reading 'edgesOut')`. npm 11 and 12 work (checked). Fix: `npm install -g npm@latest`. Node 22 ships npm 10, one reason Node 24 or 26 is required.
2. **better-sqlite3 is a native module.** It needs a prebuilt binary for your Node version or a C++ compiler. A prebuilt binary for Node 26 was not confirmed. T00 tests this. If it fails on Node 26, use **Node 24 LTS** (every package supports it) and record the choice as D15.
3. **Express 5 differences.** Rejected promises in async handlers reach the error handler automatically. A wildcard route needs a name (`/*splat`, not `/*`). `req.body` is `undefined` unless `express.json()` ran.
4. **Chat Completions versus Responses.** OpenAI recommends its newer Responses API for new work. We use Chat Completions: still supported, and copied by many other providers. Only the OpenAI adapter knows the difference.
5. **Free hosting loses SQLite files.** Free Render web services have an ephemeral filesystem. Run locally for the defense. See `docs/DECISIONS.md`, O4.

## Ports

Server `3000`. Dashboard dev server (Vite) `5173`, which proxies `/api` to the server. Demo Application `3001`.
