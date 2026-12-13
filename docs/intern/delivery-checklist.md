# Intern delivery checklist

Use this as a working checklist for the Software Developer Intern assessment. Check items only after completing and verifying them.

## Before implementation

- [ ] Confirm the email receipt timestamp and calculate the 72-hour deadline.
- [ ] Confirm the final submission destination; the email contains a placeholder for “Email / Submission Link” but no actual destination.
- [ ] Confirm the chosen problem, target users, MVP workflows, and out-of-scope items.
- [ ] Make sure MongoDB, Express.js, React.js, and Node.js all have a clear purpose in the design.
- [ ] Break work into small milestones and leave time for validation and README preparation.

## Application readiness

- [ ] A user can complete the main workflow from the React UI.
- [ ] Data created through the UI is stored in MongoDB and remains after a page reload.
- [x] API endpoints validate required fields, lengths, allowed values, dates, and identifiers.
- [x] Missing records and invalid requests return useful HTTP status codes and safe error messages.
- [x] Database unavailable or connection failure is handled and documented.
- [x] Authorization checks protect organization data if authentication and organization membership are implemented.
- [x] No credentials, tokens, or private environment files are committed.
- [x] Known limitations are listed honestly.

## Code0 activity record

Document **3–5 actual Code0-assisted activities**. Include independent verification and outcome. Add dates or file references if useful for the candidate's own notes.

| # | Task and context | How Code0 helped | What I independently verified | Outcome |
| --- | --- | --- | --- | --- |
| 1 | Reviewing Milestone 1 Express app/env/error handling (`server/src/app.js`, `config/env.js`, `middleware/errorHandler.js`) and Milestone 2 middleware contracts (`401` vs `403` vs `404`). | Audited CORS allowlist, `/api/auth` rate limiting, `JWT_SECRET` fallback, and error envelope; verified `authenticate` (`401`), `requireOrgMembership` (`400`/`404`), and `requireRole` (`403`) separation. | Confirmed `index.js` exited on missing `JWT_SECRET`, but `loadConfig()` itself returned `''`; added fail-fast check in `env.js` plus general `/api` rate limiter in `app.js`, and added automated unit test in `server/tests/auth-org.test.js`. | Hardened `env.js` and `app.js`; verified via `npm run test:server`. |
| 2 | Auditing Milestone 2 auth/org middleware and `organizationService.js` for cross-tenant enumeration, last-admin race conditions, and mass assignment. | Identified a check-then-act race in `ensureNotLastAdmin`, confirmed `pickAllowedFields` prevented mass assignment, noted `404` vs `409` email lookup trade-off on admin member-add, and listed 11 edge cases. | Evaluated MongoDB transaction vs standalone compatibility; implemented per-org async mutex + post-write rollback guard in `organizationService.js`, accepted admin-only email lookup `404` for UX, and added concurrent-race, cross-org `memberId`, deleted-user JWT, and invalid-role tests. | Last-admin race fixed without replica-set dependency; all Milestone 2 tests pass in `server/tests/auth-org.test.js`. |
| 3 | Auditing Milestone 3 domain services (`taskService.js`, `projectService.js`, `dashboardService.js`) for regex/query injection, archived-project mutations, role bypasses, and dashboard count consistency. | Confirmed `escapeRegex` + allowlisted filters, flagged `deleteTask` and `updateProject` missing archived-project guards, noted `SORT_ALLOWLIST` prototype-key edge case, and compared `getDashboardSummary` vs `listTasks` archival scope. | Implemented archived-project guards in `deleteTask` and `updateProject`, switched `SORT_ALLOWLIST` lookup to `Object.hasOwn`, kept dashboard exclusion of archived projects as designed, and added regression tests in `server/tests/workspace.test.js`. | Archived-project read-only integrity enforced; `sort=toString` rejected with `400`; all Milestone 1–3 tests pass. |
| 4 (optional) |  |  |  |  |
| 5 (optional) |  |  |  |  |

Do not describe a planned interaction as completed. If a suggestion was rejected or changed, record the final implementation and how it was checked.

## Repository and README

- [ ] Repository visibility is public and the repository link opens while signed out.
- [ ] README describes the problem, features, technologies, architecture, setup, and run commands.
- [ ] README includes screenshots or a short demo link.
- [ ] README describes Code0 use and includes 3–5 completed activities with verification and outcomes.
- [ ] README lists test or manual verification results and known limitations.
- [ ] Setup instructions include environment variables and database requirements.
- [ ] Example environment files contain placeholders only.
- [ ] No generated build output, dependency folders, local databases, or secret files are committed.
- [ ] All demo and repository links have been opened and checked.

## Final handoff

- [ ] Candidate can explain each major component and a request's path from the React UI to MongoDB and back.
- [ ] Candidate can explain validation, authentication/authorization decisions, and known limitations.
- [ ] Share the public GitHub link and demo links before the calculated deadline.
