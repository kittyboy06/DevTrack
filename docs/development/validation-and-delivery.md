# Validation and delivery plan

This document defines the checks expected before presenting DevTrack as a working assessment project. It is a plan until each check has actually been performed; record evidence and outcomes during implementation.

## Core end-to-end workflow

1. Register/sign in and establish an organization workspace.
2. Create a team and add or associate a member.
3. Create a project owned by that team.
4. Create a task, assign a member, set priority and due date.
5. Load the task list and confirm the record came from MongoDB.
6. Change task status and confirm the board/dashboard updates from the persisted response.
7. Search and filter tasks; verify combinations of filters and clearing filters.
8. Open recent activity and verify a meaningful change was recorded.

If time does not allow authentication or all organization management workflows, reduce the user journey honestly and document the exact limitation. The required MERN persistence and core workflow should still be demonstrable.

## API checks

For each implemented resource, verify:

- Valid creation returns the expected status and resource shape.
- Missing required values, wrong types, too-long values, and invalid enum values are rejected.
- Invalid IDs return a client error rather than an unhandled server error.
- Updating a nonexistent resource returns a predictable not-found response.
- Deleting a nonexistent resource returns a predictable not-found response.
- Unsupported fields are rejected and cannot overwrite ownership or role fields.
- Unauthorized requests are rejected.
- Users cannot read or modify records outside their organization.
- Search and filters validate input and return only matching records.
- Database errors are handled without leaking credentials or stack traces to the client.

## Data and persistence checks

- A successful create appears in MongoDB and in subsequent API reads.
- Updates persist and return the updated values.
- Delete/archive behavior matches the documented retention policy.
- Required indexes and uniqueness constraints behave as expected (for example, normalized email uniqueness and one membership per user/organization).
- Invalid references are rejected; task, project, team, and member references remain in the same organization.
- Timestamps and activity records correspond to the saved operation.

## Interface checks

- Verify loading, empty workspace, no search results, validation errors, server errors, and success states.
- Verify forms retain useful user input when validation fails.
- Verify the primary views at narrow/mobile and desktop viewport widths.
- Verify that keyboard focus and labels make forms usable without relying only on color.
- Verify refresh behavior and direct navigation for supported routes.
- Verify React does not present hidden controls as the only enforcement of permissions.

## Debugging and evidence log

Record issues found and the change made to resolve each one. Capture API examples or screenshots where useful. Do not describe an automated test as passing if it was not run; distinguish automated checks from manual walkthroughs.

| Date | Workflow or check | Expected result | Actual result | Fix or follow-up |
| --- | --- | --- | --- | --- |
| 2026-12-13 | Automated backend suite (`npm run test:server`) via `mongodb-memory-server` | Health, auth/org isolation, last-admin guard, teams, projects, tasks, role matrix, archival, search/filter, and dashboard tests pass | **7/7 tests passed** in 3.19s across `health.test.js`, `auth-org.test.js`, and `workspace.test.js` | Re-run after any backend changes |
| 2026-12-13 | Frontend production build (`npm run build:client`) | Vite bundles React client cleanly | **Passed** (`61 modules transformed`, built in ~1.1s) | Re-verified after final CSS layout fixes |
| 2026-12-13 | Browser E2E walkthrough (`http://localhost:5173` + Express + `MongoMemoryServer`) | All 8 core workflows, reload persistence, filters, `375x812` mobile & `1440x900` desktop pass with zero console/HTTP errors | Found mobile `375x812` horizontal page overflow on `Active projects` table and 2-line `<select>` wrapping on `204px` Kanban cards; all functional/reload checks passed (`0` console errors, `0` failed requests) | Added `min-width: 0` + `minmax(0, 1fr)` grid bounds, `204px` columns, and stacked `.dt-task-card-foot` in `client/src/styles/app.css`; re-verified both viewports and saved screenshots |
| 2026-12-14 | Live Atlas checklist test (`http://localhost:5173` + live `MONGODB_URI`) | Multi-user auth, admin add-by-email validation (`404`), last-admin guard (`400`), team/project/task CRUD, member RBAC, invalid project `404`, and reload persistence pass against Atlas | **All 11 checks passed** against live MongoDB Atlas (`0` console errors, `0` uncaught crashes, `0` unexpected HTTP errors) | Ready for final commit/push and public repo verification |

## Documentation required for handoff

Before submission, the project README should explain:

- The product problem and features.
- MERN technologies and architecture.
- Prerequisites and database setup.
- Environment variables and example configuration.
- Install, development, and production run commands.
- How to run tests or reproduce manual checks.
- Screenshots or a concise demo link.
- Three to five actual Code0 activities and the candidate's independent verification for each.
- Known limitations and deferred work.

## Known limitations to assess and disclose

Review these points against the implementation and list only those that apply:

- Email invitations require a delivery provider; a local demo flow is not the same as delivered invitations.
- JWT expiry, refresh, revocation, cookie settings, and secret rotation need production-specific decisions.
- Activity history is a product feature and may not meet regulatory audit requirements.
- Deployment requires correct CORS origins, HTTPS, secrets, and production database access controls.
- Search strategy and pagination may need optimization for large organizations.
- Data export, backup/restore, real-time updates, and integrations may be out of scope for the assessment version.

## Final release checklist

- [ ] Install and run instructions have been followed from a clean checkout.
- [x] Client production build completes successfully.
- [x] Major application workflow has been completed end to end.
- [x] API validation and common error cases have been exercised.
- [x] Database create/read/update/delete behavior has been checked.
- [x] Organization and role access restrictions have been checked if implemented.
- [x] Known limitations and uncompleted checks are stated accurately.
- [ ] Public repository visibility and demo links have been verified.
- [ ] Candidate can explain the code and decisions without relying on generated descriptions.
