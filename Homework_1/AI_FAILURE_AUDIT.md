# AI Failure Audit

Audit scope: the Homework 1 source and dependency declarations at commit `e1f30db`. The findings and diffs below preserve the original audit; the corrections were subsequently implemented. A failure prompt is quoted only when available in this conversation; otherwise the relevant request is identified rather than invented.

## 1. Concurrent first endorsements can create two anonymous identities

- **Status:** Mitigated in application code with Web Locks; automated tests simulate competing tabs sharing a lock. A real two-tab browser test is still outstanding. Browsers without Web Locks fail closed with an explanation. Non-browser clients and intentional identity resets remain outside this mitigation.
- **Severity:** High for the claimed per-browser duplicate guard; this is not protection against intentional identity resets or multiple devices.
- **Location:** `src/components/EndorseButton.jsx`, `server/app.js` (`POST /api/v2/identity`).
- **Failure prompt / context:** The user requested anonymous identification: “dùg điinh dang ẩn danh”. The assistant implemented identity initialization inside each endorsement request.
- **Root cause:** Two tabs in the same browser with no `voter_id` cookie can send `POST /api/v2/identity` concurrently. Both requests can arrive before either response sets the cookie, so the server issues two different tokens. Each tab may then send a different token with its PATCH request. The database correctly enforces uniqueness per hash, but two hashes bypass the intended one-signature-per-browser behavior. The comment in `server/app.js` claiming this avoids first-request races is therefore too broad.
- **Reproduction:** In two same-origin tabs with no identity cookie, trigger endorsement concurrently and delay both identity responses until both requests have reached the server; then release them and dispatch the PATCH requests with their respective cookies. Both different token hashes can be inserted for the same reel.
- **Evidence status:** Concurrency scenario established by code inspection; the existing tests do not simulate two independent cookie jars/tabs racing. A browser integration regression test is required before calling this fixed.
- **Corrected diff (proposed):** Serialize identity initialization across same-origin tabs using the Web Locks API. The unsupported-browser case below fails closed; a product-ready fallback needs its own cross-tab coordination protocol and tests. This does not prevent deliberate cookie deletion or multiple browsers.

```diff
--- a/Homework_1/src/components/EndorseButton.jsx
+++ b/Homework_1/src/components/EndorseButton.jsx
@@
-      const identity = await fetch('/api/v2/identity', { method: 'POST', credentials: 'same-origin' });
-      if (!identity.ok) throw new Error('Identity failed');
+      if (!navigator.locks) throw new Error('Cross-tab identity coordination is unavailable');
+      await navigator.locks.request('telemetry-voter-identity', async () => {
+        const identity = await fetch('/api/v2/identity', { method: 'POST', credentials: 'same-origin' });
+        if (!identity.ok) throw new Error('Identity failed');
+      });
```

Also update the misleading server comment and test two actual tabs with a shared browser cookie store, delayed responses, and simultaneous clicks. Verify one successful endorsement and one `409`, and that an unsupported browser reports a useful error.

## 2. Duplicate response can leave a stale endorsement count

- **Status:** Fixed; regression tests cover a delayed stale initial response, refresh success, and refresh failure. The initial request is invalidated when endorsement begins.
- **Severity:** Medium: the user may see “already endorsed” next to an incorrect count.
- **Location:** `src/components/EndorseButton.jsx`.
- **Failure prompt / context:** The user requested the next implementation steps, including task 18's duplicate-conflict state and integration with the backend.
- **Root cause:** The initial GET count request is silently discarded on failure and also discarded while an endorsement is pending. When the PATCH returns `409`, the component changes status but never refreshes the count. For example, if the initial GET fails while the API is unavailable, then the API recovers and reports an existing signature, the button can still display the default `0` even though the stored count is positive.
- **Evidence status:** Confirmed by tracing the failure and `409` branches; existing `EndorseButton.test.js` checks only that a supplied count remains unchanged, not that the current server count is fetched after a stale or failed GET.
- **Corrected diff (proposed):** Refresh the count after a conflict and avoid claiming a stale number if that refresh fails. The corresponding JSX must render the unavailable state.

```diff
--- a/Homework_1/src/components/EndorseButton.jsx
+++ b/Homework_1/src/components/EndorseButton.jsx
@@
-      if (response.status === 409) { setStatus('duplicate'); return; }
+      if (response.status === 409) {
+        requestSeq.current += 1; // invalidate any earlier count response
+        try {
+          const current = await fetch(`/api/v2/reels/${encodeURIComponent(reelId)}`);
+          if (!current.ok) throw new Error('Count unavailable');
+          const reel = await current.json();
+          setCount(reel.endorsements);
+        } catch {
+          setCount(null);
+        }
+        setStatus('duplicate');
+        return;
+      }
@@
-  return <div className="endorsement"><button type="button" onClick={endorse} disabled={['pending', 'success', 'duplicate'].includes(status)} aria-pressed={status === 'success' || status === 'duplicate'}>{status === 'pending' ? 'Endorsing…' : 'Endorse'}</button> <span>{count} endorsements</span><p role="status">{status === 'success' ? 'Endorsement recorded.' : status === 'duplicate' ? 'This browser has already endorsed this reel.' : status === 'error' ? 'Could not endorse. Please try again.' : ''}</p></div>;
+  return <div className="endorsement"><button type="button" onClick={endorse} disabled={['pending', 'success', 'duplicate'].includes(status)} aria-pressed={status === 'success' || status === 'duplicate'}>{status === 'pending' ? 'Endorsing…' : 'Endorse'}</button> <span>{count === null ? 'Count unavailable' : `${count} endorsements`}</span><p role="status">{status === 'success' ? 'Endorsement recorded.' : status === 'duplicate' ? 'This browser has already endorsed this reel.' : status === 'error' ? 'Could not endorse. Please try again.' : ''}</p></div>;
```

Add the request generation guard to the existing initial GET effect as well:

```diff
--- a/Homework_1/src/components/EndorseButton.jsx
+++ b/Homework_1/src/components/EndorseButton.jsx
@@
   const didEndorse = useRef(false);
+  const requestSeq = useRef(0);
   useEffect(() => {
     const controller = new AbortController();
+    const sequence = ++requestSeq.current;
@@
-      .then(data => { if (data && !controller.signal.aborted && !pending.current && !didEndorse.current) setCount(data.endorsements); })
+      .then(data => { if (data && sequence === requestSeq.current && !controller.signal.aborted && !pending.current && !didEndorse.current) setCount(data.endorsements); })
```

Regression tests should simulate an initial failed GET, a `409`, a successful refresh, a failed refresh, and an initially delayed GET returning after the `409`.

## 3. Decorative marquee has no pause or stop control

- **Status:** The decorative animation now runs once for four seconds. Manual testing in a browser with normal and reduced-motion preferences and a complete WCAG audit remain outstanding.
- **Severity:** Medium accessibility issue; requires a full WCAG audit beyond this finding.
- **Location:** `src/styles.css`, `.telemetry-marquee span`.
- **Failure prompt / context:** The user requested a pure CSS marquee and a final WCAG 2.2 AA check. The assistant implemented a 12-second animation that repeats indefinitely.
- **Root cause:** The animation starts automatically and continues longer than five seconds without a pause, stop, or hide control. `aria-hidden` only hides the decoration from assistive technology; it does not stop visible motion. The reduced-motion media query helps users who have set that OS preference but does not provide a general pause mechanism.
- **Evidence status:** Directly observable in the CSS. Validate the final solution against WCAG 2.2.2 and with keyboard and reduced-motion settings in a real browser.
- **Corrected diff (proposed):** Make the decorative marquee stop automatically within five seconds. This retains CSS keyframe animation while eliminating indefinite movement.

```diff
--- a/Homework_1/src/styles.css
+++ b/Homework_1/src/styles.css
@@
-.telemetry-marquee span { display: inline-block; animation: marquee 12s linear infinite; }
+.telemetry-marquee span { display: inline-block; animation: marquee 4s linear 1 forwards; }
```

Alternatively add an accessible pause/resume control if continuous motion is required. Test both normal and reduced-motion settings.

## 4. Incorrect documentation and prior answer about Vite preview

- **Status:** README corrected; the prior incorrect chat answer cannot be changed retroactively.
- **Severity:** Low: users are incorrectly told that endorsements cannot work in preview.
- **Location:** `README.md`, Local verification section; prior assistant answer to “chạy web ở preview thì nhập lệnh j”.
- **Failure prompt / context:** The user asked for the command to run the website in preview. The assistant claimed that preview did not proxy the API without verifying the running configuration.
- **Root cause:** The documentation and answer assumed the development proxy was absent from Vite preview. In the installed configuration, Vite preview inherits the server proxy unless preview proxy is overridden.
- **Reproduction / result:** With the API on port `3000`, a clean `npm run preview -- --host 127.0.0.1 --port 4175 --strictPort` returned HTTP `204` for `POST /api/v2/identity` and HTTP `200` JSON for `GET /api/v2/reels/665000000000000000000001`. This tests local preview, not production hosting.
- **Corrected diff (proposed):**

```diff
--- a/Homework_1/README.md
+++ b/Homework_1/README.md
@@
-The Vite development server proxies `/api` requests to `http://127.0.0.1:3000`. If the API port is changed, update the proxy accordingly. Production hosting must also route `/api` to the API server on the same origin; `vite preview` does not provide that proxy.
+The Vite development and local preview servers proxy `/api` requests to `http://127.0.0.1:3000` with the current configuration. If the API port is changed, update the proxy accordingly. Production hosting must separately route `/api` to the API server on the same origin.
```

## Slide 29 pattern check

The audit searched application code and direct dependencies for the five named patterns. No WebSocket subscription implementation, Firebase SDK, Mongoose callback/deprecated connection options, listed dead UI dependencies, or `navigator.modelContext` agent handlers were found. Mongoose operations use async/await. This is a scoped source inspection, not proof that the entire dependency tree or application is free from defects. The four findings above are separate from the slide's five examples.

## Verification and remaining work

- The preview check above was executed against the running local API; no endorsement was submitted during the check.
- After correction, the full suite passed 21 tests with MongoDB and a replica set configured; the frontend production build passed.
- The cross-tab lock test uses a simulated lock manager and cookie state, not two real browser tabs. Manual keyboard, reduced-motion, two-tab, and full WCAG checks remain outstanding.
