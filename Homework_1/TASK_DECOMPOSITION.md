# Homework 1 Task Decomposition

## Project goal

Build the `#JusticeForHimassTanVuu` telemetry reels platform described in the Homework 1 specification. The implementation must cover the frontend reels experience, telemetry HUD, derived filtering/pagination, accessibility, and the backend appeal-signature contract.

## Working principles

- Complete one task at a time and keep every commit buildable whenever practical.
- Use atomic commits: one coherent behavior or structural change per commit.
- Do not mix formatting-only changes, unrelated refactors, or generated files into feature commits.
- Each commit must include the relevant tests or documentation updates.
- Verify the acceptance criteria locally before moving to the next dependent task.

## Atomic implementation plan

### Phase 0 — Baseline and project setup

- [ ] 1. **`chore: establish homework 1 application baseline`**
   - Inspect the existing application and preserve working Lab 5 functionality.
   - Confirm the runtime, scripts, environment variables, and current test/build commands.
   - Add only the minimum Homework 1 folder structure and shared configuration required by the existing stack.
   - Acceptance: the existing project can install, run, and build from a clean checkout.

- [ ] 2. **`docs: record homework 1 contract and local verification commands`**
   - Document routes, API assumptions, required environment variables, and manual verification steps.
   - Acceptance: another developer can start the project and understand how to verify it.

### Phase 1 — Backend contract

- [ ] 3. **`feat(api): add AppealSignature mongoose model and compound uniqueness`**
   - Create `models/AppealSignature.js` with `reelId` and `voterHash`.
   - Add the compound unique index `{ reelId: 1, voterHash: 1 }`.
   - Acceptance: valid documents persist and duplicate signatures are rejected with MongoDB error `11000`.

- [ ] 4. **`feat(api): implement atomic endorsement counter update`**
   - Implement the endorsement update using an atomic `$inc` operation.
   - Ensure the counter changes only after a newly inserted signature is accepted.
   - Acceptance: repeated requests cannot increase the counter more than once per `(reelId, voterHash)` pair.

- [ ] 5. **`feat(api): add idempotent reel signature endpoint`**
   - Implement `PATCH /api/v2/reels/:id/endorse`.
   - Insert the signature, apply the atomic counter increment, and return a clear success response.
   - Translate duplicate-key error `11000` to HTTP `409 Conflict` with zero counter increment.
   - Add request validation and safe error responses.
   - Acceptance: success, invalid input, missing reel, and duplicate endorsement paths are covered by tests.

- [ ] 6. **`test(api): verify endorsement concurrency and idempotency`**
   - Add integration tests for duplicate requests, concurrent requests, and failure behavior.
   - Acceptance: the counter is mathematically idempotent under retries and concurrent duplicate submissions.

### Phase 2 — Application state architecture

- [ ] 7. **`refactor(state): split app state and dispatch contexts`**
   - Separate read-only state from dispatch using `AppStateContext` and `AppDispatchContext`.
   - Keep the reducer as the single source of state transitions.
   - Synchronize `document.documentElement.dataset.theme` from theme state with a narrowly scoped effect.
   - Acceptance: dispatch-only consumers do not re-render for unrelated state changes.

- [ ] 8. **`refactor(state): add stable reducer actions and initial data loading`**
   - Define explicit actions for reels, filters, pagination, playback, and theme updates.
   - Add loading/error states without duplicating derived state.
   - Acceptance: state transitions are deterministic and reducer tests cover the action contract.

### Phase 3 — Reels feed and playback

- [ ] 9. **`feat(feed): render vertical 100dvh scroll-snap reels feed`**
   - Build the feed and reel card layout with one viewport-height item per snap position.
   - Use stable `item._id` keys and semantic HTML.
   - Acceptance: the feed scrolls vertically with CSS scroll snapping and remains usable on narrow screens.

- [ ] 10. **`feat(feed): add guarded IntersectionObserver video playback`**
    - Play the active video when it intersects the viewport and pause non-active videos.
    - Guard autoplay/play promise failures with `video.play().catch(...)`.
    - Clean up observers and media listeners on unmount.
    - Acceptance: only the visible reel attempts playback and rejected autoplay does not create an unhandled error.

- [ ] 11. **`feat(feed): add accessible reel controls`**
    - Add keyboard-operable, semantic buttons with accessible names and focus states.
    - Respect reduced-motion preferences where animation or smooth scrolling is used.
    - Acceptance: controls satisfy the project’s WCAG 2.2 AA expectations and can be used without a pointer.

### Phase 4 — Telemetry HUD

- [ ] 12. **`feat(telemetry): add recoil telemetry HUD overlay`**
    - Implement `src/components/RecoilTelemetryHud.jsx` and render `fps`, `verticalRecoilDeg`, and `syncOffsetMs` in a fixed overlay.
    - Use pure CSS keyframe marquee behavior for the recoil readout.
    - Acceptance: the HUD is readable, does not block essential controls, and exposes the three required metrics.

- [ ] 13. **`feat(telemetry): add derived status badges and regional variance`**
    - Derive NOMINAL, MARGINAL, and DESYNC statuses from the FPS thresholds in the specification.
    - Derive regional variance with `useMemo` from telemetry and tournament zone data.
    - Acceptance: status thresholds are deterministic and covered by unit tests.

### Phase 5 — Filtering and zero-effect pagination

- [ ] 14. **`feat(evidence): add player-tag and tournament-stage filters`**
    - Filter evidence by Himass/TanVuu player tags and tournament stages.
    - Cancel or ignore stale requests with `AbortController` when evidence loading is asynchronous.
    - Acceptance: changing a filter never displays stale results from a previous request.

- [ ] 15. **`feat(evidence): implement pure derived in-memory pagination`**
    - Implement the derived pagination in `src/components/EvidenceGrid.jsx`.
    - Compute `filtered` and `paginated` values with `useMemo` from source evidence, filter, page, and page size.
    - Do not synchronize filtered data into local state with a secondary `useEffect`.
    - Reset or clamp the page through explicit user/reducer actions when the filter changes.
    - Acceptance: no derived-state synchronization effect exists; pagination produces correct slices.

- [ ] 16. **`test(evidence): cover filtering, pagination, and stable keys`**
    - Test empty states, page boundaries, filter changes, and stable `_id` rendering.
    - Acceptance: tests demonstrate zero-effect derived computation and no unstable array-index keys.

### Phase 6 — Esports case data and integration

- [ ] 17. **`feat(case): add grounded esports case dataset`**
    - Add the September 23, 2026 ban timeline and associated telemetry metadata as clearly labeled case data.
    - Keep factual/source assumptions separate from UI presentation.
    - Acceptance: the case view renders the required timeline and metadata without fabricated uncited claims.

- [ ] 18. **`feat(integration): connect endorsement UI to the backend contract`**
    - Add loading, success, duplicate-conflict, and failure states for endorsement actions.
    - Prevent duplicate submissions while a request is pending and make retry behavior explicit.
    - Acceptance: the UI correctly represents HTTP `409` without implying that the endorsement count increased.

### Phase 7 — Quality, documentation, and delivery

- [ ] 19. **`test: add end-to-end acceptance coverage`**
    - Verify feed snapping, guarded playback, HUD visibility, filtering, pagination, accessibility controls, and endorsement idempotency.
    - Acceptance: the critical user journey passes from a clean local environment.

- [ ] 20. **`docs: add setup, API contract, and architecture notes`**
    - Document startup, environment configuration, API request/response examples, state architecture, and known limitations.
    - Acceptance: documentation matches the implemented behavior and contract.

- [ ] 21. **`chore: run final quality gates and prepare demo`**
    - Run lint, unit tests, integration tests, build, and accessibility checks.
    - Remove debug output, verify responsive behavior, and prepare the required demo evidence.
    - Acceptance: all required checks pass and the repository is ready for submission.

- [ ] 22. **`test(a11y): verify WCAG 2.2 AA compliance`**
    - Run automated accessibility checks on the main reels, evidence, case, and endorsement flows.
    - Manually verify keyboard-only navigation, visible focus indicators, semantic buttons, accessible names, color contrast, heading structure, media alternatives, reduced-motion behavior, and form/error announcements.
    - Fix every critical or serious finding and document any accepted limitation with a reason.
    - Acceptance: the implemented flows meet the applicable WCAG 2.2 Level AA requirements, with no unresolved critical accessibility violations.

## Dependency order

`1 → 2 → 3 → 4 → 5 → 6`

`1 → 7 → 8 → 9 → 10 → 11`

`8 → 12 → 13`

`8 → 14 → 15 → 16`

`6, 11, 13, 16 → 17 → 18 → 19 → 20 → 21 → 22`

## Definition of done

- All required frontend and backend acceptance criteria are implemented.
- Tests cover normal, failure, retry, duplicate, and boundary cases.
- The API preserves idempotency and maps duplicate signatures to HTTP `409`.
- Derived filtering and pagination contain no secondary synchronization effect.
- Video playback is observer-driven and guarded against rejected play promises.
- Controls are semantic, keyboard accessible, and stable across renders.
- Documentation, demo instructions, and atomic commit history are complete.
- WCAG 2.2 AA automated and manual checks have been completed and recorded.
