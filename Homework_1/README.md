# Homework 1: Telemetry Reels

This project is the starting point for the Homework 1 telemetry reels platform. It uses React 19 and Vite for the frontend, and Express 5 and Mongoose 8 for the backend. The reels experience and API are planned work; the current frontend only displays a heading and the server has no application routes or database connection yet.

## Requirements and setup

- Node.js 20.19+ or 22.12+ (as required by Vite 7) and npm.
- A MongoDB deployment will be needed for the planned persistence features; it is not needed to run the current baseline.

From the `Homework_1` directory:

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. In a second terminal, start the API server:

```sh
npm run server
```

The server defaults to port `3000`. Set the `PORT` environment variable before starting it to use a different port. No other environment variables are currently read or required. Database configuration will be documented when it is implemented. On Windows PowerShell, use `npm.cmd` in place of `npm` if script execution policy blocks `npm.ps1`.

## Local verification

```sh
npm run build
npm run preview
```

Open the preview URL printed by Vite and confirm that the page shows the Telemetry Reels heading. Start the server separately and confirm it prints its listening port. Run `npm test` for model tests. The MongoDB integration test is skipped unless `TEST_MONGODB_URI` points to a dedicated test database; it creates and deletes test records and initializes the model's unique index. There are currently no application API endpoints or automated accessibility checks to run. Future tasks will add and document them.

## Planned API contract and assumptions

- The overview slide specifies `PATCH /api/v2/reels/:id/endorse`; slide 30 instead shows `POST /api/v2/reels/:id/signatures`. This conflict needs clarification before choosing a final public contract. Neither route is implemented yet.
- The planned `AppealSignature` model has a unique compound index on `{ reelId, voterHash }`. A duplicate signature should return HTTP `409` without incrementing the endorsement count.
- The slide shows a signature insertion followed by an atomic `$inc`. These are separate writes: an atomic increment and unique index alone do not guarantee consistency if a failure occurs between them. The implementation must address this failure mode and test concurrent retries.
- The endorsement service uses a MongoDB transaction, so its database must be a replica set or sharded cluster. Set `TEST_MONGODB_REPLICA_URI` to a dedicated test database on such a deployment to run the transaction integration test with `npm test`.
- The slide illustrates a voter hash derived from IP and user ID. The identity source and exact request/response format are not yet specified; they must be settled when implementing the API. Do not treat a client-provided hash as an authenticated identity without validation.

## Current dependency advisory

An `npm audit` run during initial setup reported critical advisories affecting the MongoDB driver dependency of Mongoose 8, with no fix available in that dependency tree at the time of the check. Recheck the audit before deployment and evaluate the applicable mitigations while honoring the assignment's Mongoose 8 requirement.
