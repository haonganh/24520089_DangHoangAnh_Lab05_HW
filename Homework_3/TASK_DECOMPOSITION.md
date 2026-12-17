# Homework 3 Task Decomposition

## Project Goal

Build and deploy the **Multi-Room Real-Time Chat & Production Deploy** capstone (`Homework 3`, 20% weight) for UIT S3T Lab 5. The application must support two real-time rooms—**Room A: Community Appeal Hub** (`#JusticeForHimassTanVuu` evidence verification) and **Room B: Hen Ho Nhung Khong Yeu** (`Khiem & Huong Giang` tactical debate)—backed by scoped MongoDB Change Streams, a leak-free Pusher WebSocket hook, modular Firebase v10+ Google OAuth, an Express 5 Bearer token guard, a browser-native WebMCP tool with human-in-the-loop consent, a responsive CSS `@container` query layout compliant with **WCAG 2.2 Level AA**, full-stack production deployment, and a complete `AI_FAILURE_AUDIT.md` hallucination log.

## Working Principles

- Complete tasks in dependency order and keep every commit buildable whenever practical.
- Use atomic commits: one coherent feature, contract, or fix per commit.
- Never commit secrets, `.env` files, or Firebase/Pusher private keys (`-20 pts` penalty if leaked).
- Verify each task's acceptance criteria locally (unit/integration tests, DevTools WebSocket check, and WCAG 2.2 AA checks) before moving to the next phase.
- Log any AI hallucinations, deprecated SDK suggestions, or contract violations encountered during development in `AI_FAILURE_AUDIT.md`.

---

## Atomic Implementation Plan

### Phase 0 — Baseline, Environment Security, and Contracts

- [x] 1. **`chore: establish homework 3 project baseline and gitignore`**
  - Initialize the frontend (React + Vite) and backend (Express 5 + Mongoose/MongoDB driver) structure inside `Homework_3/`.
  - Add `.gitignore` excluding `.env`, `.env.*` (except `.env.example`), `node_modules/`, `dist/`, and build artifacts.
  - Acceptance: `npm install` and baseline scripts run cleanly; `git status` confirms `.env` is ignored.

- [x] 2. **`docs: document environment contract in .env.example and README.md`**
  - Create `.env.example` listing all required client (`VITE_PUSHER_KEY`, `VITE_PUSHER_CLUSTER`, `VITE_FIREBASE_*`) and server (`MONGODB_URI`, `PUSHER_APP_ID`, `PUSHER_KEY`, `PUSHER_SECRET`, `PUSHER_CLUSTER`, `FIREBASE_SERVICE_ACCOUNT_*` / `GOOGLE_APPLICATION_CREDENTIALS`, `PORT`) variables with placeholder values only.
  - Document local setup, test commands, and architecture contracts in `README.md`.
  - Acceptance: Zero hardcoded secrets exist anywhere in the repository; another developer can configure `.env` from `.env.example`.

---

### Phase 1 — Authentication & Express 5 Security Boundary

- [x] 3. **`feat(auth): configure modular Firebase v10+ Google OAuth client`**
  - Create `src/lib/firebase.js` using tree-shakable Firebase v10+ modular imports (`initializeApp` from `firebase/app`; `getAuth`, `GoogleAuthProvider`, `signInWithPopup`, `signOut`, `onAuthStateChanged` from `firebase/auth`).
  - Completely avoid legacy v8 namespaced calls (`firebase.initializeApp`, `firebase.auth()`).
  - Read all Firebase config values from `import.meta.env.VITE_*`.
  - Acceptance: Users can sign in/out with Google OAuth; bundle/code inspection confirms zero v8 namespaced imports.

- [x] 4. **`feat(api): add Express 5 verifyFirebaseToken Bearer guard`**
  - Create `middleware/verifyFirebaseToken.js` using `firebase-admin`.
  - Check `req.headers.authorization` for a `Bearer <token>` prefix; return HTTP `401` (`{ error: 'Missing token' }`) when absent.
  - Verify the ID token via `admin.auth().verifyIdToken(token)`, attach `req.user = decoded`, and call `next()`.
  - Catch verification failures and return HTTP `401` (`{ error: 'Unauthorized' }`) before any MongoDB write occurs.
  - Acceptance: Protected REST routes reject missing, malformed, or expired/invalid tokens with HTTP `401` and zero database writes.

- [x] 5. **`test(api): verify token guard and zero-leak write boundary`**
  - Add integration tests covering missing `Authorization` header, non-Bearer scheme, invalid token, and valid decoded token propagation.
  - Acceptance: All auth-guard test cases pass deterministically.

---

### Phase 2 — Real-Time Data Pipeline (MongoDB Change Streams & Pusher)

- [x] 6. **`feat(api): implement room-scoped chat/evidence persistence routes`**
  - Define valid room invariants:
    - `community-appeal-hub` (Room A: Community Appeal Hub — `#JusticeForHimassTanVuu` evidence verification)
    - `hen-ho-nhung-khong-yeu` (Room B: Hen Ho Nhung Khong Yeu — Khiem & Huong Giang tactical debate)
  - Implement `GET /api/rooms/:roomId/messages` and `POST /api/rooms/:roomId/messages` (protected by `verifyFirebaseToken`), validating `roomId`, `messageContent`, and authenticated author metadata (`req.user`).
  - Acceptance: Messages persist to MongoDB scoped by `roomId`; invalid room IDs or unauthenticated `POST` requests are rejected.

- [x] 7. **`feat(realtime): add MongoDB Change Stream to Pusher bridge with recovery`**
  - In `server.js` (or a dedicated stream module), watch the target collection with `{ fullDocument: 'updateLookup' }`.
  - Filter `insert` and `update` operations and trigger room-scoped Pusher events on channel `` `room-${fullDocument.roomId}` `` (`new-message` / `evidence-updated`).
  - Attach `changeStream.on('error', (err) => reconnectChangeStream(err))` for resilient failure recovery and re-subscription.
  - Acceptance: Database mutations broadcast only to the matching `room-${roomId}` channel; stream errors trigger controlled reconnection.

- [x] 8. **`feat(realtime): implement leak-free useRealtimeRoom Pusher hook`**
  - Create `src/hooks/useRealtimeRoom.js` subscribing to `` `room-${roomId}` `` and binding `new-message` (and `evidence-updated` if applicable) to dispatch `{ type: 'APPEND_MESSAGE', payload: data }`.
  - Strictly restrict the `useEffect` dependency array to `[roomId, dispatch]`—never include `[messages]`.
  - Implement mandatory teardown in the cleanup function: `channel.unbind_all()`, `pusher.unsubscribe(\`room-${roomId}\`)`, and `pusher.disconnect()`.
  - Acceptance: Sending 20+ messages in a room maintains **exactly 1 open WebSocket connection** with zero reconnect cycles or duplicate message handlers.

- [x] 9. **`test(realtime): verify WebSocket lifecycle and room isolation`**
  - Add tests verifying that message state updates do not re-run the subscription effect, switching `roomId` tears down the previous channel/socket cleanly, and Room A events do not leak into Room B.
  - Acceptance: Automated tests pass and manual DevTools Network/WS inspection confirms 1 active WebSocket across 20+ messages.

---

### Phase 3 — Browser-Native WebMCP Chat Tool

- [x] 10. **`feat(agent): implement useWebMcpChatTools with human-in-the-loop consent`**
  - Create `src/hooks/useWebMcpChatTools.js` registering `sendSupportMessage` on `navigator.modelContext.registerTool(...)` (guarded cleanly when `navigator.modelContext` is unavailable in standard browsers).
  - Define parameters `{ roomId: 'string', messageContent: 'string', authorTag: 'string' }`.
  - Enforce the mandatory consent gate before posting: `await client.requestUserInteraction({ reason: 'Confirm posting message to public room' })`, then call authenticated `api.post('/chat', params)` (or the room message endpoint).
  - Unregister on unmount via `navigator.modelContext.unregisterTool('sendSupportMessage')` so zero ghost tools remain.
  - Acceptance: Tool registers on mount, blocks autonomous dispatch without user consent, and unregisters cleanly on unmount.

---

### Phase 4 — Multi-Room UI & WCAG 2.2 AA Accessibility

- [x] 11. **`feat(ui): build dual-room chat workspace with semantic HTML and state`**
  - Build the chat workspace UI supporting switching between **Community Appeal Hub** (`#JusticeForHimassTanVuu`) and **Hen Ho Nhung Khong Yeu** (`Khiem & Huong Giang`), plus Google OAuth sign-in/sign-out status and message composer.
  - Use semantic landmarks (`<header>`, `<nav>`, `<main>`, `<aside>`), proper heading hierarchy, stable `message._id` React keys, and an `aria-live="polite"` message feed region that announces new messages without stealing focus.
  - Acceptance: Users can authenticate, switch rooms, read history, and send real-time messages using keyboard only.

- [x] 12. **`style(a11y): implement CSS @container query drawer and WCAG 2.2 AA polish`**
  - Create `src/styles/ChatWorkspace.css` with `.chat-workspace-container` (`container-type: inline-size; container-name: chatWorkspace;`).
  - Add `@container chatWorkspace (max-width: 600px)` to switch the multi-column layout to a stacked drawer: `.chat-drawer { display: none; }` and `.chat-drawer[aria-expanded="true"] { display: block; }`, synchronized with the toggle button's `aria-expanded` and `aria-controls` attributes.
  - Enforce **WCAG 2.2 AA** requirements:
    - **Touch targets**: `min-height: 44px; min-width: 44px;` on `.drawer-toggle`, `.chat-send-btn`, room tabs, and all interactive controls (meets/exceeds SC 2.5.8).
    - **Color contrast**: `>= 4.5:1` for normal text (e.g., `.chat-bubble { background: #161F30; color: #F8FAFC; }`) and `>= 3:1` for UI components/borders/focus rings (SC 1.4.3 & SC 1.4.11).
    - **Focus management**: Clear `:focus-visible` outlines (SC 2.4.7), ensure sticky headers/drawers never obscure focused elements (SC 2.4.11 Focus Not Obscured), and support `Escape` to close the mobile drawer and return focus to `.drawer-toggle`.
    - **Reflow & Motion**: Clean reflow at 320px/600px/desktop without horizontal scroll (SC 1.4.10) and `prefers-reduced-motion` support.
  - Acceptance: Drawer toggles at `600px` container width via `aria-expanded`; all interactive controls are `>= 44x44px`; contrast and keyboard checks pass.

- [ ] 13. **`test(a11y): run Lighthouse Accessibility and WCAG 2.2 AA verification`**
  - Run automated accessibility checks (e.g., Lighthouse Accessibility audit, axe/unit DOM tests for `aria-expanded`, target sizes, and keyboard navigation).
  - Acceptance: **Lighthouse Accessibility score >= 95** with zero critical WCAG 2.2 AA violations.

---

### Phase 5 — Production Deployment, Live Verification, and AI Failure Audit

- [ ] 14. **`chore(deploy): deploy full-stack application to production`**
  - Deploy the backend (Express 5 + MongoDB Atlas Change Streams + Pusher + Firebase Admin) and frontend (Vite build + Firebase Auth authorized domains + environment variables) to production hosting.
  - Verify CORS, HTTPS, and production environment variables without exposing any secrets.
  - Acceptance: Publicly accessible Deployed URL loads and authenticates end-to-end.

- [ ] 15. **`test(e2e): verify live production invariants`**
  - Verify on the live deployed URL:
    1. Both rooms (`Community Appeal Hub` and `Hen Ho Nhung Khong Yeu`) deliver real-time messages across clients.
    2. Browser DevTools confirms **exactly 1 WebSocket** across 20+ sent messages.
    3. Unauthenticated/invalid-token API calls return **HTTP 401**.
    4. `@container` drawer switches cleanly at `600px` with `aria-expanded`.
    5. Lighthouse Accessibility score **>= 95**.
  - Acceptance: All live verification checks pass and are documented.

- [ ] 16. **`docs(audit): complete AI_FAILURE_AUDIT.md and final deliverables`**
  - Document all observed AI hallucinations, contract drifts, or failure modes (e.g., Firebase v8 vs v10+ suggestions, `[messages]` dependency array leaks, viewport `@media` vs `@container` mistakes, accessibility misses) with root cause and resolution in `AI_FAILURE_AUDIT.md` (15% grade).
  - Update `README.md` with the **Deployed URL**, **GitHub Repo**, and **Code Contract reference (Part 2, Slide 32)**.
  - Acceptance: All deliverables are complete, verified, and ready for submission.
