# Homework 1: Telemetry Reels

This project is the starting point for the Homework 1 telemetry reels platform. It uses React 19 and Vite for the frontend, and Express 5 and Mongoose 8 for the backend. The current frontend only displays a heading; the anonymous endorsement API is available separately.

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

## Local verification

```sh
npm run build
npm run preview
```

Open the preview URL printed by Vite and confirm that the page shows the Telemetry Reels heading. Start the server separately and confirm it prints its listening port. Run `npm test` for model tests. The MongoDB integration test is skipped unless `TEST_MONGODB_URI` points to a dedicated test database; it creates and deletes test records and initializes the model's unique index. There are currently no automated accessibility checks to run.

## Planned API contract and assumptions

- The overview slide specifies `PATCH /api/v2/reels/:id/endorse`; slide 30 instead shows `POST /api/v2/reels/:id/signatures`. The implementation follows the overview's PATCH route; the POST signature route is not implemented.
- The planned `AppealSignature` model has a unique compound index on `{ reelId, voterHash }`. A duplicate signature should return HTTP `409` without incrementing the endorsement count.
- The slide shows a signature insertion followed by an atomic `$inc`. These are separate writes: an atomic increment and unique index alone do not guarantee consistency if a failure occurs between them. The implementation must address this failure mode and test concurrent retries.
- The endorsement service uses a MongoDB transaction, so its database must be a replica set or sharded cluster. Set `TEST_MONGODB_REPLICA_URI` to a dedicated test database on such a deployment to run the transaction integration test with `npm test`.
- The browser first calls `POST /api/v2/identity`, which sets an HttpOnly, SameSite=Strict anonymous cookie, then sends it with `PATCH /api/v2/reels/:id/endorse`. The server hashes the cookie and stores the hash. Success returns `{ "id": "...", "endorsements": 1 }`; invalid IDs, missing identity, missing reels, and duplicates return 400, 401, 404, and 409 respectively. This is a per-browser identifier, not authentication: clearing the cookie or changing devices creates a new identity.

## Current dependency advisory

An `npm audit` run during initial setup reported critical advisories affecting the MongoDB driver dependency of Mongoose 8, with no fix available in that dependency tree at the time of the check. Recheck the audit before deployment and evaluate the applicable mitigations while honoring the assignment's Mongoose 8 requirement.
