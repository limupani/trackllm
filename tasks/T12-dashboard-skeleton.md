# T12 · Dashboard skeleton

**Phase:** P1 · **Estimate:** 2 h · **Depends on:** T00
**Requirements:** foundation for FR-037 to FR-040; NFR-018, NFR-019, NFR-022
**Read first:** `docs/UI_SPEC.md` (General, Routes), `design/DESIGN.md`, `docs/DECISIONS.md` (D13, D16, D17)

## Build

- `dashboard/vite.config.js`: React plugin; dev server on 5173 with proxy `/api` → `http://localhost:3000`.
- `dashboard/index.html`, `src/main.jsx`, `src/App.jsx`: React Router routes from `docs/UI_SPEC.md` (`/` → `/traces`, `/traces`, `/traces/:id`, and a "Page not found" route). Use the router from the installed `react-router` package; if an import name fails, check the installed version's exports instead of guessing.
- `src/styles/tokens.css`: every token in `design/DESIGN.md`. `src/styles/global.css`: base styles using only tokens, visible focus outline.
- `src/components/Layout.jsx` and `NavBar.jsx` (product name and "Traces"; Overview and Log out hidden, D17).
- `src/api/client.js`: `apiGet(path, params)` building the query string, parsing JSON, throwing `ApiError` (`status`, `code`, `message`) on non-2xx or network failure.
- `src/lib/format.js`: `formatCost`, `formatLatency`, `formatDateTime`, `formatTokens`, `truncate`, following `docs/UI_SPEC.md`.
- Shared state components: `LoadingState`, `EmptyState`, `ErrorState` (with optional Retry), `StatusBadge`, `FlagBadge` (text plus icon, not colour only).
- Placeholder pages for the two routes.

## Acceptance

- [x] `npm run dev:dashboard` shows the layout; `/traces` and an unknown route both render (dev server 200 on `/`, `/traces`, `/traces/123`, `/no-such-page`; `test/app.test.jsx` renders layout + Traces page and "Page not found.")
- [x] `/api/health` works through the proxy (`curl :5173/api/health` → 200 `{"status":"ok"}`)
- [x] No hard-coded colours or font sizes outside `tokens.css` (search the code: no hex, rgb/hsl, px/rem/em or `style=` in `dashboard/src` outside `tokens.css`)
- [x] `format.js` tests pass (`dashboard/test/format.test.js`): `$0.000123`, `—` for null, `820 ms`, `1.24 s`
- [x] `npm run build -w dashboard` succeeds

## Verify

```
npm test -w dashboard && npm run build -w dashboard
npm run dev:server   # terminal 1
npm run dev:dashboard  # terminal 2, open http://localhost:5173
```
