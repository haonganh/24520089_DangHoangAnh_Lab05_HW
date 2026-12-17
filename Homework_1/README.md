# Homework 1: Telemetry Reels

This project is a work in progress for the Homework 1 telemetry reels platform. It uses React 19 and Vite for the frontend, and Express 5 and Mongoose 8 for the backend. The frontend includes filters, a reels feed, a derived evidence index, a telemetry HUD and a sourced case timeline. Demo entries use an illustrative MDN video and synthetic telemetry; they are not footage or measurements from the case.

## Requirements and setup

- Node.js 20.19+ or 22.12+ (as required by Vite 7) and npm.
- A MongoDB replica set or sharded cluster is required for the API's transactions.

From the `Homework_1` directory:

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. In a second terminal, start the API server:

```sh
npm run server
```

Set `MONGODB_URI` to your MongoDB replica set connection string before starting the server. It defaults to port `3000`; set `PORT` to change it. Set `NODE_ENV=production` to mark identity cookies Secure (HTTPS required). On Windows PowerShell, use `npm.cmd` in place of `npm` if script execution policy blocks `npm.ps1`.

For example, in PowerShell:

```powershell
$env:MONGODB_URI = 'mongodb://127.0.0.1:27017/homework1?replicaSet=rs0'
npm.cmd run server
```

To enable endorsements for the bundled demonstration entries, with the same `MONGODB_URI` configured, run `npm run seed:demo` once. It inserts missing demo reel IDs without resetting existing counts. Use a dedicated development database.

The Vite development and local preview servers proxy `/api` requests to `http://127.0.0.1:3000` with the current configuration. If the API port is changed, update the proxy accordingly. Production hosting must separately route `/api` to the API server on the same origin.

## Local verification

```sh
npm run build
npm run preview
```

Open the preview URL printed by Vite and confirm that the case timeline, filters and labeled demo reels are visible. Start the server separately and confirm it prints its listening port. Run `npm test` for unit and component tests. The MongoDB model integration test is skipped unless `TEST_MONGODB_URI` points to a dedicated test database; transaction and route tests require `TEST_MONGODB_REPLICA_URI` on a replica set. These tests create and remove their own test records and initialize indexes. No full browser end-to-end or WCAG audit has been completed yet.

The test suite includes an axe-core check of selected rendered components in a simulated DOM. It does not test color contrast, the complete application, media accessibility, or keyboard operation, and does not establish WCAG conformance; a browser-based automated and manual audit is still required.

## Evidence data

The frontend loads `public/evidence.json`, which contains explicitly labeled demonstration entries. They reference the sample flower video used in [MDN's video example](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/video); it is not a handcam, match recording, or verified 60 fps footage. Its displayed telemetry and player tags are synthetic. A future verified clip entry needs a stable MongoDB ObjectId string `_id`, `title`, `description`, `videoUrl`, `playerTags` (an array containing `Himass` and/or `TanVuu`), `stage`, and an optional `telemetry` object containing numeric `fps`, `verticalRecoilDeg`, and `syncOffsetMs`. The reel must also exist in MongoDB with that `_id` for endorsements to work. Only add real videos and measurements that can be verified and used with permission. No automatic import or synchronization between the file and MongoDB is implemented.

Application state and dispatch are provided through separate contexts. Filtered lists and pagination are calculated in memory; the evidence request is canceled when the provider unmounts. Video playback is driven by intersection visibility and can be blocked by browser autoplay policy.

For coursework only, regional delta is defined as `verticalRecoilDeg - zoneBaseline`, rounded to two decimal places. The assumed baselines are ASIA 14°, EUROPE 13.5°, and AMERICA 14.5°. These numbers and the formula are illustrative assumptions, not real PUBG measurements. Unknown zones or missing telemetry display “Unavailable”.

## Planned API contract and assumptions

- The overview slide specifies `PATCH /api/v2/reels/:id/endorse`; slide 30 instead shows `POST /api/v2/reels/:id/signatures`. The implementation follows the overview's PATCH route; the POST signature route is not implemented.
- The planned `AppealSignature` model has a unique compound index on `{ reelId, voterHash }`. A duplicate signature should return HTTP `409` without incrementing the endorsement count.
- The slide shows a signature insertion followed by an atomic `$inc`. These are separate writes: an atomic increment and unique index alone do not guarantee consistency if a failure occurs between them. The implementation must address this failure mode and test concurrent retries.
- The endorsement service uses a MongoDB transaction, so its database must be a replica set or sharded cluster. Set `TEST_MONGODB_REPLICA_URI` to a dedicated test database on such a deployment to run the transaction integration test with `npm test`.
- The browser first calls `POST /api/v2/identity`, which sets an HttpOnly, SameSite=Strict anonymous cookie, then sends it with `PATCH /api/v2/reels/:id/endorse`. The server hashes the cookie and stores the hash. Success returns `{ "id": "...", "endorsements": 1 }`; invalid IDs, missing identity, missing reels, and duplicates return 400, 401, 404, and 409 respectively. This is a per-browser identifier, not authentication: clearing the cookie or changing devices creates a new identity.
- Identity initialization is serialized across same-origin tabs with the Web Locks API. Browsers without this API cannot endorse; use a supported browser in a secure context (HTTPS or localhost). Non-browser clients must implement their own coordination.
- `GET /api/v2/reels/:id` returns the current endorsement count. The button loads it when available, so reloading the page does not reset the displayed count to the static demo value.

## Current dependency advisory

An `npm audit` run during initial setup reported critical advisories affecting the MongoDB driver dependency of Mongoose 8, with no fix available in that dependency tree at the time of the check. Recheck the audit before deployment and evaluate the applicable mitigations while honoring the assignment's Mongoose 8 requirement.
