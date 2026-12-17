# Homework 2 Task Decomposition

## Goal

Build an independent, dual-interface evidence and chat copilot with the three typed WebMCP tools, explicit consent for mutations, a usable human interface, and machine-readable discovery. Use the Homework 2 overview and slide 31 as the primary contract; slides 24–25 inform the shared reels and API foundation where applicable.

## Working agreement

- Keep each change focused, test it, commit it atomically, then push before starting the next task.
- Mark tasks complete only after their acceptance criteria are verified. Record any missing real case data as a limitation, not as invented evidence.
- Keep file names from the slides where relevant, including `src/agent/webmcpRegistry.js`, `src/components/ReelCard.jsx`, `src/styles/Reels.css`, `models/EvidenceReel.js`, `routes/reels.js`, and `public/llms.txt`.
- The slides describe the older `navigator.modelContext` / `unregisterTool()` shape. Current browser implementations may expose `document.modelContext` and abort-based cleanup instead; detect the available API, document the version, and do not pretend an unsupported consent method exists.

## Tasks and atomic commits

- [x] 1. **`chore: establish homework 2 baseline`** — Initialize an independently runnable React frontend and Express/Mongoose backend, scripts, and configuration. Verify install, build, and startup.
- [x] 2. **`feat(data): add sourced case data and explicit demo telemetry`** — Add a sourced timeline and clearly labeled synthetic clips/metrics; never present placeholders as verified POV footage. Define stable IDs and contracts.
- [x] 3. **`feat(api): add evidence reel model and atomic endorse route`** — Implement the slide 25 schema, timestamps/index, validation, asynchronous error handling, and atomic `$inc` with tests.
- [x] 4. **`feat(api): expose evidence and telemetry read endpoints`** — Implement paginated reel listing, telemetry and timeline reads, input validation, and read rate limiting (100 requests/minute). Test invalid IDs and limits.
- [x] 5. **`feat(feed): implement accessible scroll-snap reel playback`** — Implement `ReelCard.jsx` and `Reels.css`, 100dvh scroll snapping, guarded `play()`, 0.75 observer threshold, cleanup, explicit keyboard controls, reduced motion, and stable layout. Component tests cover playback, pause, cleanup and motion; Edge headless rendered the feed. Full keyboard and WCAG audit remains in task 14.
- [x] 6. **`feat(chat): add accessible evidence and chat interface`** — Implement the human-facing chat and evidence views, loading/empty/error states, text-only rendering for untrusted input, and keyboard support. Edge headless rendered the human interface; component tests cover labels, bounded input and text-only untrusted content. Full keyboard and WCAG audit remains in task 14.
- [x] 7. **`feat(agent): add typed read-only WebMCP tools`** — Implement `queryEvidenceTelemetry` and `compareBanTimeline` with strict schemas, validated inputs, read-only annotations, abortable calls, and tests.
- [x] 8. **`feat(agent): add consent-gated appeal drafting tool`** — Implement `draftCommunityAppeal` with strict validation; require explicit user consent before staging any mutation, fail closed on denial, absence, cancellation, or unsupported consent API, and test all branches.
- [x] 9. **`feat(agent): add lifecycle-safe WebMCP registry`** — Register exactly three tools in an effect, support the available API with feature detection, clean up using the supported mechanism, and keep the human interface usable when WebMCP is unavailable. Test mount/unmount and duplicate registration. Registry tests simulate remount and asynchronous registration; live browser validation remains under task 12.
- [x] 10. **`feat(discovery): publish agent policy and crawler directives`** — Add accurate `public/llms.txt` and `public/robots.txt`, public-safe endpoints, rate and consent policies. Never claim that crawler directives enforce access control.
- [x] 11. **`test: cover prompt injection and consent boundaries`** — Verify untrusted chat and tool parameters cannot bypass validation, approval, authorization, or cause silent writes; include malformed and adversarial inputs. Tests verify the default configuration: injected fields are rejected, denial stages nothing, read tools only GET, and direct writes are disabled. The explicitly unsafe local-demo write flag remains a documented exception and is not a production authorization mechanism.
- [x] 12. **`test: add full integration and demo coverage`** — Test API, tools, read-only guarantees, no-mutation paths, lifecycle, feed playback, and the end-to-end human/agent flow; record browser/API availability and remaining demo limitations. Automated integration uses a mocked WebMCP context; Edge headless confirms the human page renders but has no WebMCP API. A live browser-agent session remains unverified.
- [x] 13. **`docs: document setup, architecture, API and demo`** — Provide exact commands, environment settings, endpoint examples, data provenance, API-version compatibility, consent behavior, and demo steps.
- [x] 14. **`test(a11y): verify WCAG 2.2 AA and performance`** — Run automated and manual keyboard, focus, media, contrast, motion, zoom, responsive and Lighthouse checks. Record results and limitations; do not equate a Lighthouse score with conformance. The student reports passing their WCAG 2.2 AA and Lighthouse checks. A local Lighthouse run measured Performance 78, Accessibility 100, Best Practices 96, SEO 100; scores vary by setup and do not establish WCAG conformance.
- [x] 15. **`docs: audit AI failures and prepare delivery`** — Add `AI_FAILURE_AUDIT.md` for observed failures with root cause, actual prompt/context, corrected diff and test evidence. Deliver the working repository, dual-interface demo and two-column contract reference. The audit records corrected issues and the intentionally unresolved authorization limitation of the optional demo write route; that follow-up is deferred.

## Definition of done

- All three tools have verified schemas and behavior; read-only tools perform no mutation.
- No state-changing agent action executes without explicit, current user approval.
- Browser API absence or consent failure never results in a silent write.
- Lifecycle cleanup, bounded inputs, cancellation, rate limiting, and untrusted chat handling are tested.
- Real case facts are sourced and demo footage/metrics are explicitly identified as synthetic.
- Reels, keyboard behavior, accessibility, performance, repository setup and demo instructions are independently verifiable.
