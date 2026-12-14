# DevTrack

**DevTrack** is a full-stack **MERN** (MongoDB, Express.js, React.js, Node.js) project and task tracker built for engineering teams and multi-workspace organizations. It gives organizations a single, persistent source of truth for team ownership, project planning, task execution, progress metrics, and recent activity history.

---

## Table of Contents

- [Problem Statement & Target Users](#problem-statement--target-users)
- [Core Features & Role Matrix](#core-features--role-matrix)
- [Core User Workflows](#core-user-workflows)
- [Technologies Used](#technologies-used)
- [Application Architecture & Data Flow](#application-architecture--data-flow)
- [API Overview](#api-overview)
- [Setup & Installation](#setup--installation)
- [Running & Testing the Application](#running--testing-the-application)
- [Screenshots](#screenshots)
- [Testing, Debugging & Verification](#testing-debugging--verification)
- [AI Development Experience (Code0)](#ai-development-experience-code0)
- [Known Limitations](#known-limitations)
- [Documentation](#documentation)

---

## Problem Statement & Target Users

### Problem
Development work spans multiple teams, repositories, and contributors. When project goals, task ownership, priorities, and status updates are scattered across chat threads or spreadsheets, teams lose visibility into what is in progress, what is overdue, and who owns the next step.

### Intended Users
- **Organization Administrator (`admin`)**: Creates and manages organization workspaces, adds registered users by email, assigns workspace roles, and manages teams.
- **Project Lead (`lead`)**: Plans projects under owning teams, creates and assigns tasks, tracks deadlines, and archives completed or retired projects.
- **Team Member (`member`)**: Reviews organization projects and tasks, monitors deadlines, and updates status on tasks assigned to them.

---

## Core Features & Role Matrix

- **Authentication:** User registration, sign-in, current profile inspection (`/api/auth/me`), and sign-out using `bcryptjs` password hashes and stateless JWT bearer tokens.
- **Multi-Organization Workspaces:** Users can belong to multiple organizations with distinct per-workspace roles. Every scoped request verifies active membership on the server via route parameters or the `X-Organization-Id` header.
- **Member & Role Management:** Admins add existing registered users by email, update roles, and remove members, protected by a **last-admin guard** that prevents demoting or removing an organization's sole administrator.
- **Teams:** Admins create and update teams and associate verified organization members with each team.
- **Projects & Archival:** Leads and admins create and update team-owned projects (`planned`, `active`, `paused`, `complete`) with optional target dates. Deleting a project archives it (`isArchived: true`), hiding it from default active lists while preserving its tasks and activity history as read-only.
- **Tasks & 5-Stage Kanban Board:** Create, edit, assign, filter, and hard-delete tasks across `backlog`, `todo`, `in-progress`, `in-review`, and `done` (with `low`, `medium`, `high` priority and optional UTC due dates).
- **Workspace Dashboard:** Displays persisted project counts, open and overdue task counts, a segmented status breakdown, active project completion progress (`done / total`), overdue task highlights, and recent activity with optional team filtering.
- **Cross-Project Search & Filters:** Escaped regex search over task `title` and `description` combined with composable filters (`project`, `team`, `assignee`, `status`, `priority`, `due`, `includeArchived`), allowlisted sorting, bounded pagination (`limit <= 50`), and a one-click clear-filters empty state.
- **Activity History:** Records actor, target resource, action, summary, and allowlisted field changes across project and task mutations without storing passwords or tokens.

### Server-Enforced Role Capability Matrix

| Capability | Admin (`admin`) | Project Lead (`lead`) | Member (`member`) |
| --- | --- | --- | --- |
| View org members, teams, projects, tasks & activity | Yes | Yes | Yes |
| Add/remove org members & change roles | Yes | No | No |
| Create & update teams | Yes | No | No |
| Create, edit & archive projects | Yes | Yes | No |
| Create, edit, assign & delete tasks | Yes | Yes | No |
| Update `status` on assigned tasks | Yes | Yes | Yes (assigned tasks only) |

---

## Core User Workflows

1. **Workspace & Team Setup:** Register or sign in → create an organization workspace → add registered teammates by email with `admin`, `lead`, or `member` roles → create teams and assign members.
2. **Project & Task Planning:** A lead or admin creates a project assigned to an owning team, sets a status and target date, and adds tasks with priority, assignee, and due date.
3. **Task Execution & Board Updates:** Team members view tasks on the 5-column Kanban board or cross-project task ledger, update status on assigned work, and verify changes persist across browser reloads.
4. **Progress Review & Filtering:** Leads and members inspect KPIs, overdue tasks, and activity on the Dashboard, or narrow tasks using search and composable filters.

---

## Technologies Used

| Layer | Technology | Purpose |
| --- | --- | --- |
| **Database** | **MongoDB** + **Mongoose** | Persist `User`, `Organization`, `Membership`, `Team`, `Project`, `Task`, and `Activity` documents with schema validation and compound indexes. |
| **Backend API** | **Node.js** + **Express.js** | Serve RESTful `/api` endpoints, middleware, validation, and centralized error handling. |
| **Frontend UI** | **React.js** (React 19) + **React Router** + **Vite** | Render workspace pages, contexts, forms, Kanban board, filters, and loading/empty/error states. |
| **Security & Middleware** | `jsonwebtoken`, `bcryptjs`, `helmet`, `cors`, `express-rate-limit` | Hash passwords, verify Bearer JWTs, set security headers, enforce CORS allowlists, and rate-limit API/auth traffic. |
| **Testing** | `node --test`, `supertest`, `mongodb-memory-server` | Run isolated API and database integration tests. |

---

## Application Architecture & Data Flow

### Request Lifecycle

```text
Browser (React 19 + Vite)
  └── apiRequest() attaches Authorization: Bearer <jwt> + X-Organization-Id
       └── Express API (Node.js)
            ├── Security & Parsing: helmet, CORS allowlist, 100kb JSON cap, auth/API rate limiters
            ├── authenticate: verifies JWT, loads safe User (returns 401 if invalid/deleted)
            ├── orgContext: resolves Membership for orgId (returns 400 if malformed, 404 if non-member)
            ├── requireRole: enforces admin / lead / member permissions (returns 403 if forbidden)
            ├── Controllers: pickAllowedFields() rejects unexpected keys with 400 (anti-mass-assignment)
            ├── Services: enforce cross-entity org consistency, last-admin lock, archival & Activity logs
            └── Mongoose Models ──▶ MongoDB
```

### Repository Structure

```text
DevTrack/
├── client/                  # React + Vite frontend
│   ├── .env.example         # Client env template (VITE_API_BASE_URL)
│   └── src/
│       ├── api/             # Fetch wrapper (Bearer + X-Organization-Id + 401 handler) & resource APIs
│       ├── app/             # Router, AuthContext, OrgContext, AppShell (workspace switcher & nav)
│       ├── components/      # SVG icons, StatusBadge, Loading/Empty/Error/Modal components
│       ├── features/        # ProjectModal, TaskModal, NoWorkspaceState
│       ├── pages/           # Login, Register, Dashboard, Projects, ProjectBoard, Tasks, Teams, Organization
│       └── styles/          # Design tokens, global styles, responsive app layout
├── server/                  # Express + Mongoose backend
│   ├── .env.example         # Server env template (PORT, MONGODB_URI, JWT_SECRET, CLIENT_ORIGIN)
│   ├── src/
│   │   ├── config/          # Environment validation (fail-fast JWT_SECRET) & MongoDB/DNS connection
│   │   ├── middleware/      # authenticate, orgContext, requireRole, validateObjectId, errorHandler
│   │   ├── models/          # User, Organization, Membership, Team, Project, Task, Activity
│   │   ├── services/        # Business rules, last-admin lock, archival checks, Activity recording
│   │   ├── controllers/     # Allowlisted HTTP input parsing & { data, meta } / { error } shaping
│   │   ├── routes/          # auth, organizations, teams, projects, tasks, dashboard, activity, health
│   │   └── utils/           # pickAllowedFields, membershipCheck, queryHelpers, asyncHandler
│   └── tests/               # Integration tests (health, auth-org, workspace)
└── docs/                    # Assessment profile, product plan, design decisions, screenshots, checklists
```

---

## API Overview

All responses follow consistent JSON envelopes: `{ "data": ..., "meta"?: ... }` on success and `{ "error": { "message": "...", "details"?: [...] } }` on failure.

| Area | Endpoints | Notes |
| --- | --- | --- |
| **Health** | `GET /api/health` | Reports API status and Mongoose connectivity (`200` connected, `503` degraded). |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` | Public register/login (rate-limited); `/me` requires Bearer JWT. |
| **Organizations & Members** | `GET/POST /api/organizations`, `GET/POST/PATCH/DELETE /api/organizations/:orgId/members` | Creator becomes `admin`; `admin` adds existing users by email; last-admin guard blocks removing/demoting sole admin. |
| **Teams** | `GET/POST/PATCH /api/organizations/:orgId/teams` | All team members must hold membership in `:orgId`. |
| **Projects** | `GET/POST /api/projects`, `GET/PATCH/DELETE /api/projects/:id` | Scoped by `X-Organization-Id`; `DELETE` sets `isArchived: true` and preserves tasks & activity. |
| **Tasks** | `GET/POST /api/tasks`, `GET/PATCH/DELETE /api/tasks/:id` | Scoped by `X-Organization-Id`; supports search, filters, allowlisted sort, and bounded pagination; `DELETE` hard-deletes active-project tasks while keeping activity. |
| **Dashboard & Activity** | `GET /api/dashboard`, `GET /api/activity` | Returns persisted summary counts, overdue list, active projects, and reverse-chronological activity feed. |

---

## Setup & Installation

### Prerequisites

- **Node.js** 20+ (verified on `v24.18.0`) and **npm**
- **MongoDB** (a MongoDB Atlas cluster or a local `mongod` instance)

### 1. Clone and install dependencies

```bash
git clone https://github.com/kittyboy06/DevTrack.git
cd DevTrack
npm run install:all
```

### 2. Configure environment variables

Copy the example environment files (real `.env` files are excluded by `.gitignore`):

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Edit `server/.env`:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/devtrack
JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRES_IN=7d
CLIENT_ORIGIN=http://localhost:5173
```

- **`MONGODB_URI`**: Use your local URI (`mongodb://127.0.0.1:27017/devtrack`) or a MongoDB Atlas `mongodb+srv://...` connection string. Mongoose creates the database, collections, and indexes automatically on first write.
- **`JWT_SECRET`**: Required outside `NODE_ENV=test`. Generate a strong secret with:
  ```bash
  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
  ```
- **`CLIENT_ORIGIN`**: Comma-separated list of allowed frontend origins for CORS.

`client/.env` defaults to `VITE_API_BASE_URL=/api`, which Vite proxies to `http://localhost:5000` in development.

---

## Running & Testing the Application

### Development mode (two terminals)

```bash
# Terminal 1: Start Express API (http://localhost:5000)
npm run dev:server

# Terminal 2: Start Vite + React UI (http://localhost:5173)
npm run dev:client
```

Open `http://localhost:5173` in your browser. You can check API and MongoDB readiness anytime at `http://localhost:5000/api/health`.

### Production build & automated tests

```bash
# Run backend integration test suite (7/7 tests)
npm run test:server

# Build production React bundle
npm run build:client

# Start production Express server
npm run start:server
```

---

## Screenshots

### Workspace Dashboard
![DevTrack Workspace Dashboard](docs/screenshots/dashboard.png)

### Project Kanban Board
![DevTrack Core API v3 Board](docs/screenshots/project-board.png)

### Cross-Project Task Search & Filters
![DevTrack Tasks Search and Filters](docs/screenshots/tasks.png)

### Teams & Members
![DevTrack Teams Directory](docs/screenshots/teams.png)

---

## Testing, Debugging & Verification

### Automated & Live Checks Performed
- **Backend Integration Suite (`npm run test:server`):** **7/7 tests passing** across [health.test.js](server/tests/health.test.js), [auth-org.test.js](server/tests/auth-org.test.js), and [workspace.test.js](server/tests/workspace.test.js) using `supertest` and `mongodb-memory-server`:
  - Health endpoint degraded state (`503`) when disconnected and `404` error envelope on unknown routes.
  - Fail-fast `loadConfig()` check when `JWT_SECRET` is missing outside test mode.
  - Password hashing (`passwordHash` never returned), duplicate email (`409`), login, `/api/auth/me`, and deleted-user JWT rejection (`401`).
  - Org creation, member-add by email (`404`/`409`/`201`), cross-tenant `404` isolation, cross-org `memberId` rejection, non-admin `403`, and concurrent last-admin guard (`400`).
  - Teams, Projects, Tasks, `member` assigned-only `status` restriction (`403` otherwise), archived-project mutation guards (`400`), hard-delete task preserving `Activity`, dashboard counts, escaped regex search, `Object.hasOwn` sort allowlist, and pagination bounds (`limit <= 50`).
- **Frontend Production Build (`npm run build:client`):** Passed cleanly (`61` modules bundled by Vite).
- **End-to-End Browser Walkthrough (against both `MongoMemoryServer` and live MongoDB Atlas):** Verified registration, multi-user login, workspace creation, admin member-by-email validation (`404`) and last-admin guard (`400`), team/project/task CRUD, Kanban status updates, member RBAC UI/API restrictions, invalid project URL (`404` graceful view), cross-project search & filter clearing, dashboard persistence across page reloads, `0` console errors, and `375×812` mobile + `1440×900` desktop responsiveness.

### Key Bugs Identified & Fixed During Development
1. **MongoDB Atlas SRV DNS Failure on Windows (`querySrv ECONNREFUSED`):** Local loopback DNS (`127.0.0.1`) refused SRV record lookups for `mongodb+srv://`. Added a targeted `querySrv` fallback to public DNS resolvers (`8.8.8.8`, `1.1.1.1`) in [server/src/config/db.js](server/src/config/db.js).
2. **Last-Admin Race Condition:** Replaced plain count-then-write checks in [server/src/services/organizationService.js](server/src/services/organizationService.js) with a per-organization async lock (`withOrgLock`) and post-write rollback guard so concurrent demotions/removals cannot leave zero admins.
3. **Archived-Project Mutation & Prototype-Key Gaps:** Blocked `updateProject` and `deleteTask` when a project is archived, and replaced bracket lookup on `SORT_ALLOWLIST` with `Object.hasOwn` in [server/src/services/taskService.js](server/src/services/taskService.js) so keys like `toString` return `400`.
4. **Responsive Layout Overflow & Card Clipping:** Fixed `375px` mobile horizontal page overflow on dashboard tables (`min-width: 0` and `minmax(0, 1fr)` grid tracks) and stacked Kanban card footers in [client/src/styles/app.css](client/src/styles/app.css) so status dropdowns never wrap or clip.

---

## AI Development Experience (Code0)

The [Code0 VS Code Extension (`frigga.code0`)](https://marketplace.visualstudio.com/items?itemName=frigga.code0) was used inside VS Code alongside implementation for architecture review, security auditing, edge-case discovery, and post-commit verification. Every Code0 suggestion was independently inspected against the codebase, adapted or rejected where appropriate, and verified by tests.

| # | Development Task & Context | How Code0 Assisted | What I Independently Verified & Decided | Final Outcome |
| --- | --- | --- | --- | --- |
| **1** | Reviewing Express app config, CORS, rate limiting, and Milestone 2 middleware contracts (`server/src/app.js`, `config/env.js`, `middleware/errorHandler.js`). | Audited the error envelope, CORS allowlist, `/api/auth` limiter, and `JWT_SECRET` fallback; outlined strict `401` (`authenticate`), `400`/`404` (`orgContext`), and `403` (`requireRole`) contracts to avoid tenant ID leakage. | Confirmed `index.js` exited on missing `JWT_SECRET`, but `loadConfig()` itself returned `''` if called standalone; added fail-fast validation in `env.js`, added `apiLimiter` across all `/api/*` routes in `app.js`, and wrote a unit test in `auth-org.test.js`. | Hardened `env.js` and `app.js`; verified via `npm run test:server`. |
| **2** | Auditing Milestone 2 auth/org middleware and `organizationService.js` for cross-tenant enumeration, last-admin races, and mass assignment. | Caught a check-then-act race condition in `ensureNotLastAdmin`, confirmed `pickAllowedFields` blocked mass assignment, noted the `404` vs `409` email lookup trade-off on admin member-add, and proposed 11 edge-case tests. | Evaluated MongoDB replica-set transactions vs standalone compatibility; chose an in-process per-org mutex (`withOrgLock`) + post-write rollback check in `organizationService.js`, kept admin-only `404` email feedback for UX, and added concurrent-race, cross-org `memberId`, deleted-user JWT, and invalid-role tests. | Last-admin race resolved without requiring a replica set; all auth/org tests pass. |
| **3** | Auditing Milestone 3 domain services (`taskService.js`, `projectService.js`, `dashboardService.js`) for query injection, archived-project mutations, role bypasses, and dashboard count parity. | Verified `escapeRegex` and allowlisted filters in `listTasks`, flagged missing archived-project guards in `deleteTask` and `updateProject`, noted `SORT_ALLOWLIST` prototype-key edge cases, and compared dashboard vs task list archival scope. | Implemented archived-project guards in `deleteTask` and `updateProject`, switched `SORT_ALLOWLIST` lookup to `Object.hasOwn`, confirmed dashboard exclusion of archived projects is intentional, and added regression assertions in `workspace.test.js`. | Archived projects remain strictly read-only; `sort=toString` rejected (`400`); all 7 test suites pass. |
| **4** | Running a full-repository re-audit after committing security and domain fixes (`5ce5987`). | Re-checked `env.js`, `app.js`, `organizationService.js`, `taskService.js`, `projectService.js`, `orgContext.js`, and executed `node --test` across the repository. | Checked `git log` and working tree against disk files, re-ran `npm run test:server` (7/7 pass) and `npm run build:client`, and verified all 11 live MongoDB Atlas readiness checks in the browser. | All critical, high, and medium security and archival findings confirmed resolved. |

---

## Known Limitations

- **Member onboarding without email delivery:** Organization administrators add teammates who have already registered an account by email; outbound email invitations are out of scope for v1.
- **Stateless JWT lifecycle:** Tokens are stored in `localStorage` without refresh-token rotation or server-side revocation lists; tokens remain valid until expiry unless the user account is deleted.
- **Single-instance concurrency assumption:** `withOrgLock` in `organizationService.js` serializes concurrent admin membership changes within a single Node.js process (supplemented by a post-write rollback check) rather than using multi-document replica-set transactions.
- **Search scaling:** Task search uses escaped case-insensitive regular expressions over `title` and `description`, suited to small/medium organizations rather than large full-text datasets.
- **Deferred v1 features:** Real-time WebSocket updates, file attachments, pull-request/git integrations, and time tracking are intentionally out of scope.

---

## Documentation

Further planning, design decisions, and validation records live under [docs/README.md](docs/README.md):
- [Product overview](docs/project/overview.md) & [Features and workflows](docs/project/features-and-workflows.md)
- [Final v1 design and decision log](docs/architecture/v1-design-and-decisions.md)
- [Validation and delivery plan](docs/development/validation-and-delivery.md)
- [Intern delivery checklist](docs/intern/delivery-checklist.md)
