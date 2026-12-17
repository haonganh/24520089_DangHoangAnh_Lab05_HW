# AI Failure Audit Log — Homework 3 (15% Grade)

## Purpose

This audit records real AI-assisted engineering failures, contract drifts, and runtime bugs encountered during the development of **Homework 3: Multi-Room Real-Time Chat & Production Deploy**, along with root causes, fixes, and verification status.

---

## Observed AI Failures & Corrections

### 1. ESM Getter Mutation Error in `firebase-admin` v13 Test Mock
- **Symptom**: `TypeError: Cannot set property auth of #<FirebaseNamespace> which has only a getter` in `tests/verifyFirebaseToken.test.js`.
- **Root Cause**: The AI-generated test attempted to monkey-patch `admin.auth = () => ...`, assuming `admin.auth` was a writable property as in older CommonJS versions. In `firebase-admin` v13 ESM, `admin.auth` is a read-only getter.
- **Fix**: Refactored `middleware/verifyFirebaseToken.js` to export `createVerifyFirebaseToken(verifyIdTokenFn)` for clean dependency injection while preserving the default `verifyFirebaseToken` export.
- **Verification**: All 4 auth-guard unit tests in `tests/verifyFirebaseToken.test.js` pass.

### 2. Regex Assertion False Positive on Code Comments
- **Symptom**: `tests/contractsAndA11y.test.js` failed on `doesNotMatch(/\[.*messages.*\]/)` against `src/hooks/useRealtimeRoom.js`.
- **Root Cause**: The AI-written static contract test scanned raw source text including comments, matching `// NO [messages] state array` even though the actual `useEffect` dependency array was strictly `[roomId, dispatch]`.
- **Fix**: Updated the test to strip single-line and block comments before asserting on the `useEffect` dependency array.
- **Verification**: Contract test passes and confirms `[roomId, dispatch]` with full Pusher teardown (`unbind_all`, `unsubscribe`, `disconnect`).

### 3. Unhandled Non-JSON Response When Express Backend Is Offline
- **Symptom**: Browser UI displayed `Unexpected token '<', "<!DOCTYPE "... is not valid JSON` when opening `http://localhost:5173/` or submitting a message without `server.js` running.
- **Root Cause**: `src/App.jsx` called `response.json()` unconditionally on `fetch('/api/...')` responses. When the Express 5 server was not running, Vite returned an HTML response, causing `JSON.parse` to throw an opaque syntax error.
- **Fix**: Added `parseJsonSafely(response)` in `src/App.jsx` to inspect `content-type` before parsing JSON and surface an actionable diagnostic message.
- **Verification**: Confirmed via `npm test` (12/12 passing) and local Vite HMR.

### 4. Node.js Native ESM `.jsx` Extension Rejection in Accessibility Test
- **Symptom**: `ERR_UNKNOWN_FILE_EXTENSION: Unknown file extension ".jsx"` when `node --test` imported `src/App.jsx` directly in `tests/a11yAudit.test.js`.
- **Root Cause**: Node's built-in test runner does not transpile JSX without a loader.
- **Fix**: Used `esbuild` (already present via Vite) inside `tests/a11yAudit.test.js` to bundle `src/App.jsx` in-memory and render it with `react-dom/server` into `jsdom` for `axe-core` WCAG 2.2 AA auditing.
- **Verification**: `tests/a11yAudit.test.js` passes with **0 WCAG 2.2 AA violations**.

### 5. Commit Granularity Drift (Phase Grouping vs. Atomic Tasks)
- **Symptom**: Initial GitHub push combined Steps 1–12 into 4 phase-level commits instead of 1 atomic commit per task in `TASK_DECOMPOSITION.md`.
- **Root Cause**: AI grouped multiple independent tasks together to reduce Git commands.
- **Fix**: Reset `main` to `b53c617` and re-committed Steps 1–12 as 12 atomic commits (`e2164b8` through `b0ac8f8`) matching `TASK_DECOMPOSITION.md`.

---

## Remaining Manual / Live Production Verification (Pending User `.env` & Hosting)

The following live checks require your `.env` secrets (`MONGODB_URI`, `PUSHER_*`, `FIREBASE_*`) and production hosting account and were **not** fabricated:
- [ ] Live production deployment URL (Frontend + Express 5 backend + MongoDB Atlas Change Streams).
- [ ] Browser DevTools Network/WS check confirming **1 open WebSocket** across **20+ messages** in a live room.
- [ ] Live **Lighthouse Accessibility score >= 95** on the deployed URL.
