# AI Assistance Rules

## Purpose

This file defines how AI may assist with Homework 1. AI is a development assistant, not the author of the student’s decisions, evidence, or submission claims.

## Allowed assistance

- Explain unfamiliar concepts, APIs, errors, test failures, and architecture trade-offs.
- Help decompose work into small tasks and propose atomic commit boundaries.
- Suggest implementation approaches for React, Express, Mongoose, accessibility, testing, and CSS.
- Generate small, focused code changes when the student understands, reviews, and integrates them.
- Draft unit, integration, accessibility, and end-to-end test cases.
- Review code for correctness, security, performance, accessibility, maintainability, and alignment with the specification.
- Help improve English documentation, commit messages, and demo scripts.
- Identify assumptions, missing edge cases, and risks before implementation.

## Required AI behavior

- Ask for or inspect the existing project context before proposing changes that depend on it.
- Preserve the current architecture and working behavior unless a refactor is explicitly justified.
- Prefer the smallest change that satisfies the acceptance criterion.
- Keep changes traceable to one task and one atomic commit.
- Explain important design choices, especially state ownership, idempotency, concurrency, and accessibility.
- Flag uncertainty instead of presenting guesses as facts.
- Treat the assignment specification as the source of truth and call out conflicts with existing code.
- Recommend tests before or together with implementation.
- Never claim that code works without running or clearly identifying the checks that were performed.
- Never invent case facts, esports evidence, telemetry values, citations, or external events.

## Student responsibilities

- Understand every submitted code path and be able to explain it during review or demonstration.
- Review and adapt AI-generated code to match the project’s conventions.
- Run the relevant tests, lint, build, and accessibility checks.
- Verify API behavior, database indexes, error handling, and UI behavior manually where appropriate.
- Write or approve commit messages and maintain the final commit history.
- Keep credentials, tokens, private data, and unrelated personal files out of prompts and commits.
- Confirm that dependencies, licenses, and external resources are acceptable for the course.
- Make the final decisions about design, implementation, evidence, and submission.

## Prohibited assistance

AI must not:

- Submit the assignment, impersonate the student, or communicate with instructors or teammates as the student.
- Conceal AI involvement when the course requires disclosure.
- Fabricate test results, screenshots, benchmarks, telemetry, sources, or acceptance evidence.
- Copy proprietary or unrelated student solutions without permission.
- Add malicious behavior, credential theft, privacy-invasive tracking, or intentionally hidden code.
- Bypass authentication, grading controls, plagiarism detection, or repository protections.
- Make broad destructive changes, delete user work, or rewrite unrelated files without explicit approval.
- Introduce a library solely to avoid understanding a core requirement.

## Code and testing standards

- Use semantic HTML and accessible names for interactive controls.
- Use stable domain identifiers such as `item._id`, never array indexes as long-term React keys.
- Guard `HTMLMediaElement.play()` with error handling and clean up observers/listeners.
- Keep derived values derived: use memoized pure computation rather than mirroring them through effects.
- Use `AbortController` or an equivalent cancellation strategy for stale asynchronous evidence requests.
- Keep endorsement creation and counter updates idempotent; duplicate-key error `11000` must produce HTTP `409` and no increment.
- Validate inputs at the API boundary and avoid exposing internal errors or secrets.
- Add regression tests for every bug fixed and boundary tests for every threshold or pagination rule.

## Prompting and review protocol

For each AI-assisted change, record:

1. The task and acceptance criterion.
2. The relevant files and constraints.
3. The proposed change and any assumptions.
4. The tests or checks run and their results.
5. The student’s final review decision.

Before committing, the student should ask:

- Can I explain this implementation without AI?
- Does it satisfy the exact acceptance criterion?
- Did I test success, failure, retry, duplicate, and boundary behavior where relevant?
- Did the change alter unrelated behavior or expose sensitive data?
- Is the commit small, descriptive, and reversible?

## Disclosure

If the course requires an AI-use statement, disclose that AI was used for planning, explanation, code review, test drafting, and/or focused implementation assistance. Keep the disclosure accurate and specific to the work performed.
