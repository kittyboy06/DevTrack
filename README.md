# DevTrack

**DevTrack** is a full-stack MERN development tracker for teams and organizations. It gives organizations a shared workspace to manage members and roles, organize teams, plan projects, track tasks across a 5-stage workflow, search and filter work, and review activity history.

---

## Implemented Features

- **Authentication:** User registration, sign-in, current profile inspection (`/api/auth/me`), and sign-out using `bcryptjs` password hashes and JWT bearer tokens.
- **Multi-Organization Workspaces & Role Matrix:** Users can belong to multiple organizations with per-workspace roles (`admin`, `lead`, `member`). Organization administrators add existing registered users by email, update roles (with a last-admin protection guard), and remove members.
- **Teams:** Organization administrators create and update teams and assign organization members to them.
- **Projects & Archival:** Project leads and admins create and update projects owned by a team (`planned`, `active`, `paused`, `complete`) with optional target dates. Deleting a project archives it (`isArchived: true`), hiding it from default active lists while preserving its tasks and activity history as read-only.
- **Tasks & 5-Stage Board:** Create, edit, assign, filter, and hard-delete tasks (`backlog`, `todo`, `in-progress`, `in-review`, `done`; priorities `low`, `medium`, `high`). Members can read organization tasks and update `status` only on tasks assigned to them, enforced on the server.
- **Progress Dashboard:** Displays persisted active/planned/complete project counts, open and overdue task counts, status distribution, active project progress, overdue task list, and recent activity feed, with optional team filtering.
- **Cross-Project Search & Filters:** Search title/description with escaped regex matching and compose filters across project, team, assignee, status, priority, due state (`overdue` / `upcoming`), archived-project toggle, allowlisted sorting, and bounded pagination.
- **Activity History:** Records actor, target resource, action, summary, and allowlisted changes for project and task mutations without logging credentials or tokens.

---

## Technology Stack & Architecture

- **Database:** MongoDB with Mongoose schemas, indexes, and persistence validation
- **Backend API:** Node.js + Express.js (`helmet`, `cors` allowlist, `express-rate-limit`, JSON body size cap)
- **Frontend UI:** React 19 + React Router + Vite + plain CSS design tokens (`Inter` + `JetBrains Mono`)
- **Testing:** Node built-in test runner (`node --test`), `supertest`, and `mongodb-memory-server`

```text
DevTrack/
├── client/                  # React + Vite frontend
│   └── src/
│       ├── api/             # Fetch wrapper (Bearer + X-Organization-Id) & API modules
│       ├── app/             # Router, AuthContext, OrgContext, AppShell
│       ├── components/      # Icons, StatusBadge, Loading/Empty/Error/Modal states
│       ├── features/        # ProjectModal, TaskModal, NoWorkspaceState
│       ├── pages/           # Login, Register, Dashboard, Projects, ProjectBoard, Tasks, Teams, Organization
│       └── styles/          # CSS tokens, global styles, app layout/components
├── server/                  # Express + Mongoose API
│   ├── src/
│   │   ├── config/          # Environment loading & MongoDB connection
│   │   ├── middleware/      # authenticate, orgContext, requireRole, validateObjectId, errorHandler
│   │   ├── models/          # User, Organization, Membership, Team, Project, Task, Activity
│   │   ├── services/        # Domain rules, cross-org checks, Activity logging
│   │   ├── controllers/     # Input allowlisting & response formatting
│   │   ├── routes/          # auth, organizations, teams, projects, tasks, dashboard, activity, health
│   │   └── utils/           # pickAllowedFields, membershipCheck, queryHelpers, asyncHandler
│   └── tests/               # Integration tests using Supertest + MongoMemoryServer
└── docs/                    # Assessment profile, product plan, design decisions, and checklists
```

---

## Setup & Installation

### Prerequisites

- **Node.js** 20+ (verified on `v24.18.0`) and **npm**
- **MongoDB** (local `mongod` instance or a MongoDB Atlas connection string)

### 1. Install dependencies

```bash
npm run install:all
```

### 2. Configure environment variables

Create `server/.env` from `server/.env.example`:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/devtrack
JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRES_IN=7d
CLIENT_ORIGIN=http://localhost:5173
```

Create `client/.env` from `client/.env.example` (optional; Vite proxies `/api` to `http://localhost:5000` in development):

```env
VITE_API_BASE_URL=/api
```

### 3. Run in development

Start the Express API and Vite dev server in two terminals:

```bash
npm run dev:server
npm run dev:client
```

### 4. Production build & automated tests

```bash
npm run test:server
npm run build:client
```

---

## Verification Results (Observed)

- **`npm run test:server`** (`server/tests/health.test.js`, `server/tests/auth-org.test.js`, `server/tests/workspace.test.js`): **7/7 tests passing** against `mongodb-memory-server`:
  - `GET /api/health` degraded state (`503`) when disconnected and `404` error envelope for unknown routes.
  - Fail-fast `loadConfig()` check when `JWT_SECRET` is missing outside test mode.
  - Registration password hashing, duplicate email (`409`), login, `/api/auth/me`, deleted-user JWT rejection (`401`).
  - Organization creation, admin member-add by email (`404` unregistered, `409` duplicate), cross-tenant `404` isolation, cross-org `memberId` scoping, non-admin `403`, and concurrent last-admin guard (`400`).
  - Teams, Projects, Tasks, role matrix (`member` assigned-only `status` edits vs `403`), archived-project mutation guards (`400`), hard-delete task preserving `Activity`, dashboard counts, regex-escaped search, sort allowlist (`Object.hasOwn`), and pagination bounds (`limit <= 50`).
- **`npm run build:client`**: Vite production build succeeded (`61 modules transformed`).
- **Live Browser + MongoDB Walkthrough:** Pending local/Atlas `MONGODB_URI` connection and browser screenshot capture (checklist tracked in [docs/development/validation-and-delivery.md](docs/development/validation-and-delivery.md)).

---

## AI Development Experience (CodeZero)

CodeZero (`frigga.code0-2.3.2` in VS Code) was used alongside implementation to review security boundaries, race conditions, and domain invariants, with every suggestion independently inspected and verified by automated tests:

| # | Task and context | How CodeZero helped | What I independently verified | Outcome |
| --- | --- | --- | --- | --- |
| 1 | Reviewing Milestone 1 Express app/env/error handling (`server/src/app.js`, `config/env.js`, `middleware/errorHandler.js`) and Milestone 2 middleware contracts (`401` vs `403` vs `404`). | Audited CORS allowlist, `/api/auth` rate limiting, `JWT_SECRET` fallback, and error envelope; verified `authenticate` (`401`), `requireOrgMembership` (`400`/`404`), and `requireRole` (`403`) separation. | Confirmed `index.js` exited on missing `JWT_SECRET`, but `loadConfig()` itself returned `''`; added fail-fast check in `env.js` plus general `/api` rate limiter in `app.js`, and added automated test in `server/tests/auth-org.test.js`. | Hardened `env.js` and `app.js`; verified via `npm run test:server`. |
| 2 | Auditing Milestone 2 auth/org middleware and `organizationService.js` for cross-tenant enumeration, last-admin race conditions, and mass assignment. | Identified a check-then-act race in `ensureNotLastAdmin`, confirmed `pickAllowedFields` prevented mass assignment, noted `404` vs `409` email lookup trade-off on admin member-add, and listed 11 edge cases. | Evaluated MongoDB transaction vs standalone compatibility; implemented per-org async mutex + post-write rollback guard in `organizationService.js`, accepted admin-only email lookup `404` for UX, and added concurrent-race, cross-org `memberId`, deleted-user JWT, and invalid-role tests. | Last-admin race fixed without replica-set dependency; all Milestone 2 tests pass in `server/tests/auth-org.test.js`. |
| 3 | Auditing Milestone 3 domain services (`taskService.js`, `projectService.js`, `dashboardService.js`) for regex/query injection, archived-project mutations, role bypasses, and dashboard count consistency. | Confirmed `escapeRegex` + allowlisted filters, flagged `deleteTask` and `updateProject` missing archived-project guards, noted `SORT_ALLOWLIST` prototype-key edge case, and compared `getDashboardSummary` vs `listTasks` archival scope. | Implemented archived-project guards in `deleteTask` and `updateProject`, switched `SORT_ALLOWLIST` lookup to `Object.hasOwn`, kept dashboard exclusion of archived projects as designed, and added regression tests in `server/tests/workspace.test.js`. | Archived-project read-only integrity enforced; `sort=toString` rejected with `400`; all Milestone 1–3 tests pass. |

---

## Known Limitations

- **Member onboarding without email delivery:** Admins add users who have already registered an account by email; email invitation delivery is out of scope for v1.
- **Stateless JWT lifecycle:** Tokens are stored in `localStorage` without refresh-token rotation or server-side token revocation lists; tokens remain valid until expiry unless the account is removed.
- **Single-instance concurrency assumptions:** The per-organization last-admin lock in `organizationService.js` coordinates concurrent requests within a single Node process (plus a post-write rollback check) rather than requiring a MongoDB replica-set transaction.
- **Search scaling:** Task search uses escaped case-insensitive regular expressions over `title` and `description`, which is suited to small/medium organizations rather than large full-text datasets.
- **Deferred features:** Real-time WebSocket updates, file attachments, pull-request/git integrations, and time tracking are intentionally excluded from v1.

---

## Documentation

Start at [docs/README.md](docs/README.md) for the assessment profile, product specification, locked v1 design and decision log, implementation plan, and validation checklist.
