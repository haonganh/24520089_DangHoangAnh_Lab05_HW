# AI Failure Audit — Homework 2

## 1. Slide and current WebMCP lifecycle/consent contract differ

- **Failure prompt / context:** The user requested implementation matching slide 31, which shows `navigator.modelContext`, `unregisterTool()` and `client.requestUserInteraction(...)`.
- **Root cause:** WebMCP is evolving. Current Chrome documentation uses `document.modelContext` and an abort signal for cleanup; the current registration callback may not supply the slide's consent method. Assuming these interfaces are identical would either break registration or bypass the required consent gate.
- **Current correction:** `src/agent/webmcpRegistry.js` feature-detects modern and legacy APIs and uses their respective cleanup mechanisms. For the modern API it supplies an application-owned consent-dialog adapter when the native interaction is missing; the tool fails closed on denial, cancellation, or unavailable approval. Read-only functions remain available when registration succeeds. See [Chrome's API updates](https://developer.chrome.com/docs/ai/webmcp/updates).
- **Corrected diff (conceptual):**

```diff
- navigator.modelContext.registerTool(tool);
- return () => navigator.modelContext.unregisterTool(tool.name);
+ const controller = new AbortController();
+ document.modelContext.registerTool(tool, { signal: controller.signal });
+ return () => controller.abort();
```

This diff represents the modern path only; the implementation also handles the legacy path. Unit tests use mocks. A live browser/agent validation of registration and consent remains outstanding; no claim of full compatibility is made.

## 2. Slide 25 write route lacks server-side authorization

- **Failure prompt / context:** The user provided slide 25's atomic `$inc` route alongside Homework 2's human-consent requirement.
- **Root cause:** The example PATCH route performs a database mutation directly and does not establish authenticated user identity or prove a user approved that particular mutation. Tool-side consent cannot secure a public HTTP route against direct calls.
- **Current status:** The route is disabled by default and can be explicitly enabled for a local demo with `ENABLE_UNSAFE_DEMO_WRITES=true`. It remains unauthenticated, non-idempotent, and unsuitable for public deployment. No agent tool calls it. **The default-off switch is not a complete security fix.**
- **Corrected diff (proposed direction, not implemented):** Require application-specific server-verified authorization and a one-use, action-bound approval token before enabling the route. The authorization design and user identity mechanism are not specified by the assignment; placeholders must not be treated as a working security implementation.

```diff
- reelsRouter.patch('/api/v2/reels/:id/endorse', async (req, res) => {
+ reelsRouter.patch('/api/v2/reels/:id/endorse', requireAuthenticatedUser, requireVerifiedSingleUseApproval, async (req, res) => {
```

Do not deploy this route until those middleware functions and their authorization, expiry, replay, and concurrency tests exist.

## 3. Observer activated playback below the specified visibility threshold

- **Failure prompt / context:** The user provided slide 24, which specifies a 0.75 IntersectionObserver threshold for reel playback.
- **Root cause:** The initial implementation configured `threshold: 0.75` but checked only `entry.isIntersecting`. The initial observer callback can report a partially visible element as intersecting even when less than 75% is visible.
- **Corrected diff:**

```diff
- if (entry.isIntersecting && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
+ if (entry.isIntersecting && entry.intersectionRatio >= 0.75 && !motion.matches) {
```

- **Verification:** `tests/ui.test.js` checks that 0.4 does not play and 0.75 attempts playback, handles rejected promises, and disconnects on unmount. This is a simulated DOM test, not a full browser playback audit.

## 4. WebMCP registration was treated as synchronous

- **Failure prompt / context:** The user asked for the slide 31 WebMCP registry and lifecycle contract. The initial registry called `registerTool()` and immediately reported all three tools as available.
- **Root cause:** The current WebMCP API returns a Promise from `registerTool()`. A rejected registration was not caught by the synchronous `try/catch`; the UI could report success before any registration completed. An unmount during an in-flight legacy registration could also leave a tool registered after cleanup.
- **Corrected diff:** The registry now awaits each registration, reports availability only after all three succeed, and checks for cancellation after every pending call. The React effect waits for the result and ignores it after unmount.

```diff
- context.registerTool(tool, options);
- registered.push(tool.name);
- return { available: true, cleanup };
+ await context.registerTool(tool, options);
+ if (controller.signal.aborted) {
+   if (useLegacy) context.unregisterTool(tool.name);
+   return { available: false, reason: 'WebMCP registration canceled.' };
+ }
+ registered.push(tool.name);
+ return { ready, cleanup };
```

The diff summarizes both API paths; see `src/agent/webmcpRegistry.js` for the precise modern and legacy branches. Tests cover asynchronous rejection and cancellation during legacy registration. A live browser WebMCP check is still pending.

## 5. Observer playback could override the user's Pause choice

- **Failure prompt / context:** Slide 24 requires automatic playback when a reel is visible and an accessible control to toggle playback.
- **Root cause:** The initial observer called `video.play()` whenever the reel crossed the visibility threshold. After a user paused the video, leaving and re-entering the viewport crossed that threshold again and resumed playback without another user request.
- **Corrected diff:** Track an explicit user pause and play only when the reel is eligible and the user has not paused it. A native video-controls pause also marks that choice while the reel is eligible. Programmatic pauses outside the viewport and under reduced motion do not mark it.

```diff
- if (entry.isIntersecting && entry.intersectionRatio >= 0.75 && !motion.matches) video.play().catch(() => {});
+ eligibleRef.current = entry.isIntersecting && entry.intersectionRatio >= 0.75 && !motion.matches;
+ if (eligibleRef.current && !userPausedRef.current) video.play().catch(() => {});
```

- **Verification:** `tests/ui.test.js` simulates manual and native Pause, scrolling away and back, and explicit resume. All 21 automated tests pass. Browser keyboard and full WCAG checks remain outstanding.
