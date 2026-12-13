# DevTrack v1 — Final Design and Decision Log

This document locks the validated v1 design for DevTrack following the brainstorming review of [docs/README.md](../README.md) and the project planning files.

---

## 1. Understanding Summary

- **What is being built:** **DevTrack v1**, a full-stack **MERN** (MongoDB, Express.js, React.js + Vite, Node.js) multi-tenant project and task tracker covering Authentication, multi-organization workspaces, 3-role Memberships (`admin`, `lead`, `member`), Teams, Projects, Tasks (status board + CRUD), Progress Dashboard, Search & Filters, and Activity History.
- **Why it exists:** Give engineering teams a persistent shared workspace for project ownership, task progress, deadlines, and activity history, while satisfying the Frigga Cloud Labs Software Developer Intern 72-hour assessment (including genuine CodeZero usage and independent verification).
- **Who it is for:** Organization Administrators (workspace, membership, and team management), Project Leads (project and task planning), and Team Members (task execution and status updates), with support for belonging to multiple organizations.
- **Key constraints:**
  - Strict MERN stack with Mongoose, Vite, JWT, bcrypt, and plain CSS (no heavy UI component framework).
  - 72-hour assessment window; codebase must stay modular, readable, and fully explainable by the candidate.
  - Org-wide read visibility with strict server-enforced write roles; Admin adds existing registered users by email; Projects require an owning Team; `DELETE /api/projects/:id` archives while `DELETE /api/tasks/:id` hard-deletes.
- **Explicit non-goals (v1):** Email invitation delivery, real-time WebSockets/chat, PR/git analytics, time tracking, file attachments, complex portfolio reporting, automated deployment tracking, and refresh-token rotation / SSO.

---

## 2. Explicit Assumptions (Including Non-Functional Requirements)

1. **Performance & Scale (NFR):** Internship-scale usage (dozens of users/organizations, hundreds of tasks per organization), targeting sub-200ms API reads via indexed MongoDB queries and bounded pagination (`page`, `limit <= 50`).
2. **Security & Privacy (NFR):** Stateless JWTs (`Authorization: Bearer <token>` stored in client storage/state for v1), `bcrypt` password hashing (`select: false` on `passwordHash`), `helmet`, allowlisted `CORS`, request body size limits, rate-limiting on auth endpoints, strict server-side membership/role middleware, and zero secrets in git or `Activity` logs.
3. **Reliability & Availability (NFR):** Single-instance Node/Express process + MongoDB (local or Atlas); graceful database connection/failure error handling, `GET /api/health` process/DB status reporting, and explicit loading/empty/error/retry UI states.
4. **Maintenance & Ownership (NFR):** Single-maintainer modular structure (`server/src` and `client/src`), automated API integration tests (`supertest` + `mongodb-memory-server`), and documented manual E2E walkthroughs.
5. **Product Policy Defaults:** Organization creator automatically becomes `admin`; `member` role updates only `status` on tasks assigned to them; archived projects (`isArchived: true`) are hidden from default active lists (accessible via filter) and reject new task mutations.
6. **Dates & Search:** Due dates are handled in UTC (`overdue` = `dueDate < start of today UTC` and `status !== 'done'`); task search uses escaped regular expressions over `title` and `description`.

---

## 3. Decision Log

| # | Topic | Decision | Alternatives Considered | Rationale |
| --- | --- | --- | --- | --- |
| 1 | v1 Scope | Build the full documented v1 feature set (Auth, Multi-Org, Teams, Projects, Tasks, Dashboard, Search/Filters, Activity). | Lean single-org MVP; docs-only refinement. | Satisfies all planned workflows in `features-and-workflows.md` while keeping each module small and disciplined. |
| 2 | Member Onboarding | Registration creates a user account only; any user can create an org; Admins add existing registered users by email. | In-app join codes; mandatory org creation at signup. | Avoids email-provider scope while cleanly supporting multi-org membership and role assignment. |
| 3 | Authorization Policy | Org-wide read visibility for org members; strict server-enforced write roles (`admin` manages members/teams + lead powers; `lead` manages projects/tasks; `member` updates `status` on assigned tasks only). | Team-scoped read isolation; member task creation. | Keeps team collaboration simple and prevents hidden-team confusion while enforcing clear server-side role boundaries. |
| 4 | Project-Team & Retention | `Project.team` is required; `DELETE /api/projects/:id` sets `isArchived: true` (preserving tasks & activity); `DELETE /api/tasks/:id` hard-deletes the task while preserving `Activity`. | Optional `team`; hard-delete projects; soft-delete tasks too. | Preserves project history as planned in `features-and-workflows.md` while keeping task deletion straightforward. |
| 5 | Architecture Style | **Option A:** Plain MERN (`routes -> controllers -> services -> models`) + custom `fetch` wrapper + React Context + plain CSS tokens. | Option B (`zod` + TanStack Query); Option C (unified single-origin + shared folder). | Lowest dependency surface, matches `technology-and-architecture.md`, fastest to debug and explain in full during evaluation. |
| 6 | Org Context Passing | Route params for `/api/organizations/:orgId/...` routes and `X-Organization-Id` header for `/api/projects`, `/api/tasks`, `/api/dashboard`, `/api/activity`. | Nesting every resource under `/api/organizations/:orgId/...`; trusting `organization` in request body. | Matches planned URL paths in `data-model-and-api.md` without ever trusting a client-supplied body organization ID. |
| 7 | Last-Admin Guard | Reject demoting or removing the sole `admin` of an organization (`400`). | Allow removing last admin; delete org automatically. | Prevents orphaned workspaces with no administrator. |

---

## 4. Final Technical Design

### 4.1 Backend Architecture (`server/src/`)

```text
server/src/
  index.js                 # Env loading, MongoDB connection, graceful shutdown
  app.js                   # Helmet, CORS allowlist, JSON limit, rate-limit, routes, error handler
  config/                  # env.js, db.js
  middleware/              # authenticate.js, orgContext.js, requireRole.js, validateObjectId.js, errorHandler.js
  models/                  # User, Organization, Membership, Team, Project, Task, Activity
  services/                # Domain logic, cross-entity org checks, Activity recording
  controllers/             # Request field allowlisting, validation, response shaping
  routes/                  # auth, organizations, teams, projects, tasks, dashboard, activity, health
```

- **Response Envelope:** Success returns `{ data, meta? }`; failures return `{ error: { message, details? } }`.
- **Information Disclosure Policy:** Missing or cross-tenant organization resources return `404`; authenticated org members lacking permission return `403`; malformed IDs or invalid fields return `400`.

### 4.2 Data Model & Indexes

- **`User`**: `name`, `email` (lowercase, unique index), `passwordHash` (`select: false`), timestamps.
- **`Organization`**: `name`, `createdBy` (`User`), timestamps.
- **`Membership`**: `user`, `organization`, `role` (`admin | lead | member`), `joinedAt`. Unique index: `(user, organization)`.
- **`Team`**: `organization`, `name`, `members` (`User[]`), timestamps. Unique index: `(organization, name)`.
- **`Project`**: `organization`, `team` (required), `name`, `description`, `status` (`planned | active | paused | complete`), `isArchived` (`false`), `targetDate`, `createdBy`, timestamps. Index: `(organization, isArchived, status)`.
- **`Task`**: `organization`, `project`, `title` (3–120 chars), `description`, `assignee` (`User | null`), `priority` (`low | medium | high`), `status` (`backlog | todo | in-progress | in-review | done`), `dueDate`, `createdBy`, timestamps. Indexes: `(organization, status)`, `(organization, project)`, `(organization, assignee)`.
- **`Activity`**: `organization`, `actor`, `resourceType` (`project | task`), `resourceId`, `action`, `summary`, `changes` (allowlisted before/after), `createdAt`. Index: `(organization, createdAt: -1)`.

### 4.3 Final API Surface (`/api`)

- **Auth:** `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- **Organizations & Members:** `GET /api/organizations`, `POST /api/organizations`, `GET /api/organizations/:orgId/members`, `POST /api/organizations/:orgId/members` (add by email + role), `PATCH /api/organizations/:orgId/members/:memberId`, `DELETE /api/organizations/:orgId/members/:memberId`
- **Teams:** `GET /api/organizations/:orgId/teams`, `POST /api/organizations/:orgId/teams`, `PATCH /api/organizations/:orgId/teams/:teamId`
- **Projects (via `X-Organization-Id`):** `GET /api/projects`, `POST /api/projects`, `GET /api/projects/:id`, `PATCH /api/projects/:id`, `DELETE /api/projects/:id` (archives)
- **Tasks (via `X-Organization-Id`):** `GET /api/tasks` (supports `search`, `project`, `team`, `assignee`, `status`, `priority`, `due`, `includeArchived`, `sort`, `page`, `limit`), `POST /api/tasks`, `GET /api/tasks/:id`, `PATCH /api/tasks/:id`, `DELETE /api/tasks/:id`
- **Dashboard & Activity (via `X-Organization-Id`):** `GET /api/dashboard` (persisted counts by status, overdue count, active projects count, recent tasks), `GET /api/activity`
- **Health:** `GET /api/health`

### 4.4 Frontend Architecture (`client/src/`)

```text
client/src/
  api/                     # Fetch client (Bearer token + X-Organization-Id + 401 handling) & resource modules
  app/                     # Router, AuthContext, OrgContext, AppShell
  components/              # EmptyState, LoadingState, ErrorBanner, StatusBadge, PriorityBadge, Modal
  features/                # auth, organizations, teams, projects, tasks, dashboard, activity
  pages/                   # Login, Register, Dashboard, Projects, ProjectBoard, Tasks, Teams, OrgSettings
  styles/                  # tokens.css, global.css, layout.css
```

- **State & Error Handling:** Forms retain entered values on validation failures; empty workspace prompts org/team/project creation based on the user's role; filter views include a one-click clear-filters action; unknown/inaccessible IDs show a clean not-found view.

### 4.5 Testing & Verification

- **Automated Backend Suite:** `supertest` + `mongodb-memory-server` covering auth/hashing, tenant isolation, role matrix, last-admin guard, cross-org reference rejection, archival vs hard-delete, search regex escaping, and pagination/sort allowlists.
- **Frontend & End-to-End:** `vite build` verification + full 8-step walkthrough in [validation-and-delivery.md](validation-and-delivery.md) against live MongoDB.
