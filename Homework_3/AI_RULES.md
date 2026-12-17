# AI Assistance Rules — Homework 3

## Purpose

This file defines the rules, technical contracts, and **WCAG 2.2 Level AA** accessibility standards that AI assistants must follow when helping with **Homework 3: Multi-Room Real-Time Chat & Production Deploy**. AI acts as a disciplined engineering assistant—never as the final authority on submission claims, credentials, or verification results.

---

## Allowed Assistance

- Explain architecture patterns, Express 5 middleware, MongoDB Change Streams, Pusher channels, Firebase v10+ modular auth, WebMCP, and CSS `@container` queries.
- Decompose features into small, verifiable tasks and atomic commits.
- Generate focused code snippets or edits that strictly follow the Homework 3 Code Contracts.
- Write unit, integration, WebSocket lifecycle, and WCAG 2.2 AA accessibility tests.
- Review code for security leaks, memory/WebSocket leaks, contrast/target-size violations, and spec drift.
- Help draft clear English documentation, `.env.example` templates, and `AI_FAILURE_AUDIT.md` entries.

---

## Required AI Behavior

1. **Inspect Before Editing**: Read existing project files and `TASK_DECOMPOSITION.md` before proposing changes.
2. **Treat Slide Contracts as Source of Truth**: Enforce the exact patterns from Slides 26, 27, and 32 without silently substituting legacy or incompatible APIs.
3. **Verify, Never Fabricate**: Never claim a build, test, Lighthouse score, or WebSocket check passed unless it was actually executed and observed after the final edit.
4. **Flag Uncertainties & Failures**: Explicitly call out assumptions, edge cases, or AI mistakes so they can be recorded accurately in `AI_FAILURE_AUDIT.md`.
5. **Respect Git Boundaries**: Never create commits or push unless explicitly instructed by the student, and never commit `.env` or secret material.

---

## Mandatory Homework 3 Code & Security Contracts

AI-generated or AI-reviewed code **must** obey all of the following invariants:

### 1. Leak-Free Real-Time Hook (`src/hooks/useRealtimeRoom.js`)
- `useEffect` dependency array **must** be strictly `[roomId, dispatch]`.
- **Never** include `[messages]` or message-list state in the `useEffect` dependency array (doing so tears down and reconnects the socket on every message).
- **Mandatory teardown** in the `useEffect` return cleanup:
  - `channel.unbind_all()`
  - `pusher.unsubscribe(\`room-${roomId}\`)`
  - `pusher.disconnect()`
- Target invariant: **exactly 1 WebSocket connection** remains open across 20+ messages in a room.

### 2. Firebase v10+ Modular Auth (`lib/firebase.js`)
- Use tree-shakable modular imports only:
  - `import { initializeApp } from 'firebase/app';`
  - `import { getAuth, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';`
- **Purge all legacy v8 namespaced syntax** (`firebase.initializeApp`, `firebase.auth()`).

### 3. Express 5 Bearer Token Guard (`middleware/verifyFirebaseToken.js`)
- Inspect `req.headers.authorization` for `Bearer <token>`.
- Return HTTP `401` (`Missing token` / `Unauthorized`) when the header is missing, malformed, or fails `admin.auth().verifyIdToken(token)`.
- Attach `req.user = decoded` only on verified requests, blocking unauthenticated MongoDB writes at the middleware boundary.

### 4. Scoped MongoDB Change Streams (`server.js`)
- Watch collection mutations with `{ fullDocument: 'updateLookup' }`.
- Filter `insert` and `update` operations and broadcast strictly to the scoped room channel `` `room-${fullDocument.roomId}` ``.
- Attach `changeStream.on('error', (err) => reconnectChangeStream(err))` for resilient stream recovery.

### 5. WebMCP Human-in-the-Loop Consent (`useWebMcpChatTools.js`)
- Register `sendSupportMessage` via `navigator.modelContext.registerTool(...)` (safely guarded if `navigator.modelContext` is not present in the runtime).
- Require `await client.requestUserInteraction({ reason: 'Confirm posting message to public room' })` before dispatching any message.
- Clean up on unmount with `navigator.modelContext.unregisterTool('sendSupportMessage')`.

### 6. Zero Hardcoded Secrets
- Never hardcode API keys, MongoDB URIs, Pusher secrets, or Firebase Admin private keys in source files or tests.
- Document all required variables in `.env.example` and keep `.env` in `.gitignore`.

---

## WCAG 2.2 Level AA Engineering Rules

All UI components and stylesheets (`src/styles/ChatWorkspace.css` and React components) **must** satisfy WCAG 2.2 AA and the Homework 3 accessibility checklist:

1. **Perceivable**:
   - **Color Contrast (SC 1.4.3 & 1.4.11)**: Maintain `>= 4.5:1` contrast for normal text (e.g., `.chat-bubble { background: #161F30; color: #F8FAFC; }`) and `>= 3:1` for UI controls, borders, and focus indicators. Do not rely on color alone to distinguish rooms, errors, or message states.
   - **Reflow & Container Queries (SC 1.4.10)**: Use CSS `@container` queries on `.chat-workspace-container` (`container-type: inline-size; container-name: chatWorkspace;`) switching to a stacked drawer at `max-width: 600px` without horizontal scrolling or clipped content.
   - **Text Resize & Motion**: Support browser zoom up to 200% and respect `@media (prefers-reduced-motion: reduce)`.

2. **Operable**:
   - **Target Size (SC 2.5.8 & Homework 3 Spec)**: Enforce `min-height: 44px; min-width: 44px;` on `.drawer-toggle`, `.chat-send-btn`, room switchers, and all interactive controls.
   - **Keyboard Navigation (SC 2.1.1 & 2.1.2)**: Every action (sign-in, room switching, drawer toggle, message send, modal/consent actions) must be operable by keyboard alone with no keyboard traps; `Escape` should close an open mobile drawer and restore focus to the toggle button.
   - **Focus Visible & Focus Not Obscured (SC 2.4.7 & 2.4.11)**: Provide a high-contrast `:focus-visible` ring on all focusable elements, and ensure sticky headers, drawers, or toast banners never cover the currently focused element.

3. **Understandable**:
   - **Clear Labels & Errors (SC 3.3.1 & 3.3.2)**: Associate every input with a visible `<label>` or accessible name; announce validation and `401`/network errors in plain, actionable English without exposing sensitive stack traces.

4. **Robust**:
   - **Semantic HTML & ARIA (SC 4.1.2 & 4.1.3)**:
     - Synchronize the responsive drawer state with `aria-expanded="true" | "false"` and `aria-controls` on `.drawer-toggle`, matching `.chat-drawer[aria-expanded="true"] { display: block; }`.
     - Use `aria-live="polite"` for incoming chat messages and status updates so screen readers announce updates without stealing focus.
     - Use unique, stable domain IDs (`message._id`) as React `key`s—never array indexes.
   - **Target Score**: Achieve **Lighthouse Accessibility >= 95**.

---

## Prohibited Assistance

AI must **not**:
- Suggest or generate Firebase v8 namespaced SDK code (`firebase.initializeApp`, `firebase.auth()`).
- Place `messages` in `useRealtimeRoom`'s `useEffect` dependency array or omit WebSocket cleanup.
- Bypass `verifyFirebaseToken` or `requestUserInteraction` consent gates.
- Replace `@container` queries with viewport `@media` queries where the contract specifies `@container`.
- Hardcode credentials or remove `.env` from `.gitignore`.
- Fabricate Lighthouse scores, deployment URLs, WebSocket counts, or `AI_FAILURE_AUDIT.md` entries.

---

## Student Responsibilities

- Review, understand, and test every AI-assisted file before committing.
- Maintain `.env` locally and verify `.env` is never staged in Git.
- Run live verification on the deployed production URL (dual rooms, 1 WebSocket across 20+ messages, HTTP 401 on invalid token, 600px drawer, Lighthouse Accessibility >= 95).
- Honestly document real AI errors and corrections in `AI_FAILURE_AUDIT.md` (15% of grade).
