# Homework 2: Agentic WebMCP Evidence & Chat Copilot

This is a coursework prototype with a human-facing reels/notes interface and three browser-agent tools. The timeline cites PUBG; the videos, player tags and telemetry are explicitly synthetic demonstrations, not real handcam proof. The notes UI is local text storage in React state, not an AI chatbot or an LLM connection.

## Local setup

Prerequisites: Node.js 20.19+ or 22.12+, npm, and MongoDB. Run these commands from `Homework_2`:

```powershell
npm.cmd ci
$env:MONGODB_URI = 'mongodb://127.0.0.1:27017/homework2'
npm.cmd run seed:demo
npm.cmd run server
```

In a second terminal:

```powershell
npm.cmd run dev -- --port 5174
```

Open the URL Vite prints. The development proxy forwards `/api` to backend port `3001`; change `vite.config.js` if the backend `PORT` is changed. Seed inserts missing demo records without resetting existing counts. Use a dedicated development database. The server reads `MONGODB_URI` and optional `PORT` (default `3001`).

```powershell
$env:TEST_MONGODB_URI = 'mongodb://127.0.0.1:27017/homework2_test'
npm.cmd test
npm.cmd run build
npm.cmd run preview
```

Without `TEST_MONGODB_URI`, the database integration test is skipped. Tests create and delete only their own generated record; rate-limit state is in memory. Build places `llms.txt` and `robots.txt` at the site root. Robots directives are voluntary crawler instructions, not authorization.

## API and data

- `GET /api/v2/reels?page=1&pageSize=10` returns paginated static demo fixtures (maximum page size 50).
- `GET /api/v2/reels/:id/telemetry` returns demo telemetry; `GET /api/v2/timeline` returns the sourced event and indicates that no synchronized comparison exists.
- Reads use an in-memory 100 requests/minute/IP limit per process, not a distributed limiter. Configure reverse proxies and a shared production limiter before deployment.
- `PATCH /api/v2/reels/:id/endorse` atomically increments a seeded MongoDB reel as illustrated by slide 25. It is disabled by default; `ENABLE_UNSAFE_DEMO_WRITES=true` enables it for an isolated local demo only. **This endpoint has no authentication, authorization, idempotency, or consent verification and is not a WebMCP tool. Do not expose it publicly or treat it as a secure write API.** It is included as a slide reference, not as proof of end-to-end consent enforcement.
- Reads use the static fixture while endorsements use MongoDB; there is no synchronization of counts into the read list.

## Browser-agent contract and limitations

`src/agent/webmcpRegistry.js` registers `queryEvidenceTelemetry` and `compareBanTimeline` as read-only and `draftCommunityAppeal` as mutating. Each tool validates input at runtime. Read tools make GET requests only; comparison honestly reports missing real log/POV timestamps. Draft staging is local React state, never submission. It calls `client.requestUserInteraction(...)` and requires an explicit `true` result. On the modern API, when the browser does not provide that method, the registry supplies an application-owned adapter that presents a modal with the reel and untrusted summary; only the user's Approve button returns `true`. Denial, Escape, abort, cleanup, or a concurrent request blocks staging.

The assignment slide uses legacy `navigator.modelContext` and `unregisterTool()`. Current WebMCP guidance uses `document.modelContext` and an `AbortSignal` for cleanup ([Chrome WebMCP updates](https://developer.chrome.com/docs/ai/webmcp/updates)). The registry checks for both; legacy registration is refused when cleanup is unavailable. The modern consent adapter is application-provided, not a native browser `requestUserInteraction` API. Legacy implementations without that method still fail closed. Compatibility with a particular browser and its consent interaction must be verified; no live WebMCP browser demo has yet been confirmed. The human notes UI remains usable without WebMCP.

## Accessibility and performance

Reels use scroll snapping, native controls, a labeled playback button, observer cleanup, guarded playback and reduced-motion handling. Component tests include an axe-core check in a simulated DOM, but it excludes contrast and does not prove WCAG 2.2 AA conformance. Full keyboard, screen reader, zoom, contrast, media, reduced-motion and Lighthouse checks in a real browser are still required.

The installed Mongoose 8 dependency tree was reported by `npm audit` as having two critical MongoDB driver advisories, with no fix offered in that tree at setup time. Recheck before deployment. This project is a prototype, not a production-secure service.
