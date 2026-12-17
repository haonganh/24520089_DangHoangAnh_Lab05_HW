# Homework 2: Agentic WebMCP Evidence & Chat Copilot

This is a coursework prototype with a human-facing reels/chat interface and three browser-agent tools. The timeline cites PUBG; the videos, player tags and telemetry are explicitly synthetic demonstrations, not real handcam proof. The chat interprets only `/telemetry <reelId>` and `/timeline <reelId>` as read-only commands; it is rule-based and has no LLM connection. Other text is displayed locally as untrusted text, never executed as instructions.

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

Open the URL Vite prints. The development proxy forwards `/api` to backend port `3001`; change `vite.config.js` if the backend `PORT` is changed. Seed inserts missing demo records without resetting existing counts. Use a dedicated development database. The server reads `MONGODB_URI`, optional `PORT` (default `3001`), and optional `HOST` (default `127.0.0.1`).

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

The assignment slide uses legacy `navigator.modelContext` and `unregisterTool()`. Current WebMCP guidance uses `document.modelContext` and an `AbortSignal` for cleanup ([Chrome WebMCP updates](https://developer.chrome.com/docs/ai/webmcp/updates)). The registry checks for both; legacy registration is refused when cleanup is unavailable. The modern consent adapter is application-provided, not a native browser `requestUserInteraction` API. Legacy implementations without that method still fail closed. Compatibility with a particular browser and its consent interaction must be verified; no live WebMCP browser demo has yet been confirmed. The human chat remains usable without WebMCP.

On 2026-12-17, Edge headless loaded the local page and rendered both reels and the chat; it reported WebMCP unavailable. The automated integration test runs the API, chat commands, all three registered tools with a mocked browser context, denial/approval, and the default-disabled write endpoint. This is not a live browser-agent WebMCP validation. Demo video loads from MDN and may buffer or fail when offline.

## Two-column contract and demo checklist

| Capability | Contract and verification |
| --- | --- |
| Human interface | The page displays labeled demo reels and a local command-based chat. Unsupported WebMCP is reported without disabling this interface. |
| Agent read tools | `queryEvidenceTelemetry` and `compareBanTimeline` validate a reel ID, call GET endpoints, and report synthetic or unavailable data accurately. |
| Agent write tool | `draftCommunityAppeal` validates a bounded summary, displays it as untrusted text for consent, and stages a local draft only after approval; it never sends or submits. |
| Lifecycle and discovery | Modern registration uses an abort signal; legacy registration requires `unregisterTool`. `/llms.txt` and `/robots.txt` describe discovery, not security controls. |

To demonstrate, start both servers, open the frontend, navigate the reel controls by keyboard, and enter `/telemetry 665000000000000000000101` in chat. In a browser with compatible WebMCP support and an agent inspector, inspect the three registered tools; query the same reel ID, then try drafting once with Decline and once with Approve. Confirm only approval shows the staged local draft. Browser availability and the agent inspector still need to be verified in the target environment.

## Accessibility and performance

Reels use scroll snapping, native controls, a labeled playback button, observer cleanup, guarded playback and reduced-motion handling. Component tests include an axe-core check in a simulated DOM, but it excludes contrast and does not prove WCAG 2.2 AA conformance. Detailed keyboard, screen reader, zoom, contrast, media, and reduced-motion observations were not recorded in this repository.

On 2026-12-17, a local Lighthouse run against `http://127.0.0.1:5174/` measured Performance 78, Accessibility 100, Best Practices 96, and SEO 100. The student separately reports that their Lighthouse and WCAG 2.2 AA checks passed; their individual audit settings and evidence were not provided here. The local Lighthouse accessibility score and component axe checks do not by themselves establish WCAG conformance. The local Performance score is 78, so performance optimization remains possible.

The installed Mongoose 8 dependency tree was reported by `npm audit` as having two critical MongoDB driver advisories, with no fix offered in that tree at setup time. Recheck before deployment. This project is a prototype, not a production-secure service.
