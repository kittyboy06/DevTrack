# DevTrack v1 — Implementation Plan & Delivery Alignment

This plan operationalizes [v1-design-and-decisions.md](../architecture/v1-design-and-decisions.md) against [the intern delivery checklist](../intern/delivery-checklist.md), [assessment requirements](../intern/assessment-requirements.md), and [the validation plan](validation-and-delivery.md).

---

## 0. Pre-Implementation Gate (Candidate Action Required)

Before starting Milestone 1, complete these two non-code checks from [the delivery checklist](../intern/delivery-checklist.md):

1. **Calculate the 72-hour deadline:** Check the exact receipt timestamp of the Frigga Cloud Labs assessment email and record the exact submission cutoff.
2. **Confirm submission destination:** Check the original email/portal for the actual "Email / Submission Link" target.

---

## 1. Using the CodeZero Extension (`frigga.code0-2.3.2`)

The assessment requires **3–5 actual CodeZero-assisted activities**, each documenting: (1) task/context, (2) how CodeZero helped, (3) what you independently inspected, ran, or reasoned through, and (4) the verified outcome.

### Why CodeZero runs in VS Code (and must not be faked)

`frigga.code0-2.3.2` (**CodeZero AI IDE**) is installed locally in VS Code (`~/.vscode/extensions/frigga.code0-2.3.2`) and operates inside VS Code's UI/webview (`CodeZero: Chat`, `CodeZero: Tasks`, `CodeZero: Functions`, `CodeZero: Graph`, `CodeZero: Git Tree`). Automated scripts or external agents cannot execute CodeZero UI sessions on your behalf, and [assessment-requirements.md](../intern/assessment-requirements.md) explicitly prohibits recording hypothetical usage.

### Planned CodeZero Checkpoints (Pick 4–5 During Implementation)

| Checkpoint | Milestone | VS Code CodeZero Action | Independent Verification to Perform & Record |
| --- | --- | --- | --- |
| **CZ-1** | M2 | Use **CodeZero: Chat** to review or draft `authenticate`, `requireOrgMembership`, and `requireRole` middleware. | Inspect token expiry, `401` vs `403` vs `404` behavior, and run auth/tenant-isolation `supertest` cases. |
| **CZ-2** | M3 | Use **CodeZero: Functions** / **CodeZero: Graph** + **Chat** on `taskService.js` to trace cross-entity org checks (`project`, `team`, `assignee`) and `Activity` logging. | Run tests verifying cross-org IDs are rejected (`400`/`404`) and archived projects reject task creation. |
| **CZ-3** | M3 | Use **CodeZero: Chat** to inspect regex escaping and query building in `GET /api/tasks` search/filters. | Test special characters (`(`, `[`, `.*`) in `search`, multi-filter combinations, and pagination bounds. |
| **CZ-4** | M4 | Use **CodeZero: Chat** to review `client/src/api/client.js` and `OrgContext.jsx` for `X-Organization-Id` switching and `401` handling. | Verify in browser that switching orgs reloads projects/tasks/dashboard cleanly and clears stale state on logout. |
| **CZ-5** | M5 / M6 | Use **CodeZero: Git Tree** + **Chat** to diagnose a real bug or failing test discovered during the E2E walkthrough. | Record the failing symptom, root cause, fix, and re-run check in both [validation-and-delivery.md](validation-and-delivery.md) and [delivery-checklist.md](../intern/delivery-checklist.md). |

Log each completed checkpoint immediately in [delivery-checklist.md](../intern/delivery-checklist.md) with only observed results.

---

## 2. Milestone Plan (Mapped to Delivery Checklist)

### Milestone 1 — Workspace, Tooling & Health Baseline
- **Deliverables:**
  - Root `package.json` convenience scripts (`dev`, `build`, `test`) and updated `.gitignore` (`node_modules/`, `dist/`, `.env`, local DB artifacts).
  - `server/` scaffold (`package.json`, `.env.example`, `src/config/env.js`, `src/config/db.js`, `src/app.js`, `src/index.js`, `src/routes/health.js`).
  - `client/` Vite + React scaffold (`package.json`, `.env.example`, `vite.config.js` `/api` proxy, `src/styles/tokens.css`).
- **Checklist Verification:**
  - Confirm `GET /api/health` reports process status and MongoDB connectivity state cleanly.
  - Confirm DB startup failure logs safely without exposing credentials.
  - Confirm `.env.example` contains placeholders only and no secrets are tracked by git.

### Milestone 2 — Authentication, Organizations, Memberships & Roles
- **Deliverables:**
  - Models: `User`, `Organization`, `Membership` (with unique `(user, organization)` index).
  - Middleware: `authenticate`, `requireOrgMembership`, `requireRole`, `validateObjectId`, `errorHandler`.
  - Auth endpoints: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`.
  - Org & member endpoints: `GET/POST /api/organizations`, `GET/POST/PATCH/DELETE /api/organizations/:orgId/members` (add by email, role updates, last-admin guard).
- **Checklist Verification:**
  - Automated tests (`supertest` + `mongodb-memory-server`) verifying: password hashing (never returned), duplicate email `409`, invalid JWT `401`, cross-org access rejection, and last-admin demotion/removal rejection `400`.
  - **Run Checkpoint CZ-1.**

### Milestone 3 — Teams, Projects, Tasks, Dashboard & Activity API
- **Deliverables:**
  - Models: `Team`, `Project`, `Task`, `Activity` with documented indexes.
  - Services & endpoints:
    - Teams: `GET/POST/PATCH /api/organizations/:orgId/teams` (verify all `members` belong to the org).
    - Projects: `GET/POST /api/projects`, `GET/PATCH/DELETE /api/projects/:id` (`team` required & same-org; `DELETE` sets `isArchived: true`).
    - Tasks: `GET/POST /api/tasks`, `GET/PATCH/DELETE /api/tasks/:id` (strict `member` assigned-task `status`-only update rule; archived project blocks new tasks; `DELETE` hard-deletes and logs `Activity`; escaped regex search, composable filters, allowlisted sort, bounded pagination).
    - Dashboard & Activity: `GET /api/dashboard` (counts by status, overdue count, active projects, recent tasks) and `GET /api/activity`.
- **Checklist Verification:**
  - Full backend API test suite passes against `mongodb-memory-server` and is smoke-tested against local/Atlas MongoDB.
  - **Run Checkpoints CZ-2 and CZ-3.**

### Milestone 4 — React App Shell, Auth & Organization/Team Management UI
- **Deliverables:**
  - `client/src/api/` fetch wrapper (injects `Bearer` token and `X-Organization-Id`, preserves validation error details, clears auth on `401`).
  - `AuthContext` + `OrgContext` + `AppShell` (workspace switcher, role-aware navigation, 0-org creation prompt).
  - Pages: `LoginPage`, `RegisterPage`, `TeamsPage`, `OrgSettingsPage` (admin add member by email, role selector, member removal).
- **Checklist Verification:**
  - Verify register -> login -> create org -> create team -> add member flows work from React UI and persist across browser reload.
  - Verify form inputs stay intact on validation errors (`400`/`409`).
  - **Run Checkpoint CZ-4.**

### Milestone 5 — Dashboard, Project Board, Task Search/Filters & Activity UI
- **Deliverables:**
  - `DashboardPage`: active project count, task status breakdown, overdue count, recent activity preview (scoped to org, optional team filter).
  - `ProjectsPage` & `ProjectBoardPage`: project create/edit/archive + 5-column status board (`backlog`, `todo`, `in-progress`, `in-review`, `done`) + task detail/edit modal.
  - `TasksPage`: cross-project task list with search + composable filters (project, team, assignee, status, priority, due state, archived toggle) + clear-filters empty state.
  - `Activity` view/panel + responsive CSS (`375px` mobile and `1280px` desktop), accessible labels, keyboard focus states, and explicit loading/empty/error-retry/not-found UI states.
- **Checklist Verification:**
  - Complete the 8-step core workflow from [validation-and-delivery.md](validation-and-delivery.md) in the browser.
  - Verify React never relies solely on hidden UI controls (test restricted mutations directly via API too).
  - **Run Checkpoint CZ-5.**

### Milestone 6 — Full Validation, Documentation, Demo & Submission Readiness
- **Deliverables:**
  - Execute and record the verification table in [validation-and-delivery.md](validation-and-delivery.md).
  - Run `npm run build` in `client/` and test setup from a clean checkout (`npm install`, `.env` from `.env.example`, server + client startup).
  - Capture screenshots or a short demo walkthrough video/GIF.
  - Update root `README.md` with every item required by [assessment-requirements.md](../intern/assessment-requirements.md) (features, MERN architecture, setup/run commands, test results, screenshots/demo, 3–5 verified CodeZero activities, known limitations).
  - Complete all checkboxes in [delivery-checklist.md](../intern/delivery-checklist.md) and confirm public GitHub repository visibility while signed out.

---

## 3. Recommended Execution Order & Time Allocation (Within 72h)

| Window | Focus | Exit Gate |
| --- | --- | --- |
| **Hours 0–6** | Milestone 1 + Milestone 2 | Health, Auth, Orgs, Memberships & auth tests passing. |
| **Hours 6–20** | Milestone 3 | Teams, Projects, Tasks, Dashboard, Activity APIs + full backend test suite passing. |
| **Hours 20–36** | Milestone 4 + Milestone 5 | Complete React UI wired to MongoDB via Express, responsive CSS, all UI states handled. |
| **Hours 36–52** | E2E validation + Bug fixes + CZ-5 | All 8 core workflows + error/mobile checks verified and logged. |
| **Hours 52–64** | README, Screenshots/Demo, Clean Checkout | Public repo verified signed out; CodeZero log & limitations accurate. |
| **Hours 64–72** | Buffer & Final Submission | Links double-checked and submitted before deadline. |
