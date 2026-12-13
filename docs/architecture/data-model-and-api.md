# Data model and API design

## Data ownership principles

- An organization is the tenant boundary for teams, projects, tasks, and activity.
- A membership connects one user to one organization and stores the role for that relationship.
- Projects belong to one organization and may be owned by a team.
- Tasks belong to one project and one organization. Keeping the organization reference on a task can simplify authorization filters; enforce consistency between task and parent project.
- Activity belongs to an organization and identifies its actor and related resource.
- Object references must be checked on the server. A valid MongoDB ID alone does not prove access.

## Proposed collections

### User

| Field | Type | Constraints / notes |
| --- | --- | --- |
| `name` | String | Required, trimmed, sensible maximum length. |
| `email` | String | Required, normalized to lowercase, unique index. |
| `passwordHash` | String | Required, produced by bcrypt; never returned by API responses. |
| timestamps | Date | Mongoose `createdAt` and `updatedAt`. |

### Organization

| Field | Type | Constraints / notes |
| --- | --- | --- |
| `name` | String | Required and trimmed. |
| `createdBy` | ObjectId → User | Required creator reference. |
| timestamps | Date | Record create/update times. |

### Membership

| Field | Type | Constraints / notes |
| --- | --- | --- |
| `user` | ObjectId → User | Required. |
| `organization` | ObjectId → Organization | Required. |
| `role` | Enum | `admin`, `lead`, or `member`. |
| `joinedAt` | Date | Defaults to current time. |

Create a unique compound index on `(user, organization)` to prevent duplicate memberships.

### Team

| Field | Type | Constraints / notes |
| --- | --- | --- |
| `organization` | ObjectId → Organization | Required owner. |
| `name` | String | Required; uniqueness may be scoped within the organization. |
| `members` | Array of ObjectId → User | Members must have a membership in the same organization. |
| timestamps | Date | Record create/update times. |

### Project

| Field | Type | Constraints / notes |
| --- | --- | --- |
| `organization` | ObjectId → Organization | Required owner. |
| `team` | ObjectId → Team | Optional or required by the chosen product policy; if present, must share organization. |
| `name` | String | Required, trimmed, bounded length. |
| `description` | String | Optional and bounded length. |
| `status` | Enum | `planned`, `active`, `paused`, `complete`. |
| `targetDate` | Date or null | Optional valid date. |
| `createdBy` | ObjectId → User | Required. |
| timestamps | Date | Record create/update times. |

### Task

| Field | Type | Constraints / notes |
| --- | --- | --- |
| `organization` | ObjectId → Organization | Required; must match the parent project. |
| `project` | ObjectId → Project | Required parent. |
| `title` | String | Required, trimmed, 3–120 characters (final bounds may be tuned). |
| `description` | String | Optional and bounded length. |
| `assignee` | ObjectId → User or null | Optional; assigned user must be a member of the organization. |
| `priority` | Enum | `low`, `medium`, `high`. |
| `status` | Enum | `backlog`, `todo`, `in-progress`, `in-review`, `done`. |
| `dueDate` | Date or null | Optional valid date. |
| `createdBy` | ObjectId → User | Required. |
| timestamps | Date | Used for recency and update tracking. |

### Activity

| Field | Type | Constraints / notes |
| --- | --- | --- |
| `organization` | ObjectId → Organization | Required scope. |
| `actor` | ObjectId → User | User responsible for the action. |
| `resourceType` | Enum | `project` or `task` for first release. |
| `resourceId` | ObjectId | ID of related resource. |
| `action` | Enum/string | Controlled action such as `task.status_changed`. |
| `summary` | String | Short safe description; do not store secrets. |
| `changes` | Object | Optional allowlisted before/after values. |
| `createdAt` | Date | Timestamp; newest activity listed first. |

## API conventions

- Prefix application routes with `/api`.
- Use JSON request and response bodies.
- Use `201 Created` for successful creation, `200 OK` for reads/updates, and `204 No Content` for successful deletion where appropriate.
- Use `400` for malformed or invalid input, `401` for missing/invalid authentication, `403` for authenticated users without permission, `404` for inaccessible or missing resources (choose a consistent information-disclosure policy), and `500` for unexpected server failures.
- Return client-safe errors in a consistent shape, such as `{ "error": { "message": "..." } }`.
- Return resources in a consistent shape, such as `{ "data": ... }`.
- Add pagination to lists if result sizes may grow. Validate page and limit bounds.
- Use an allowlist of sortable fields; never pass untrusted MongoDB operators or raw query objects from the client.

## Endpoint outline

| Method and path | Purpose | Access |
| --- | --- | --- |
| `POST /api/auth/register` | Create a user account and initial workspace or membership flow. | Public, with validated fields. |
| `POST /api/auth/login` | Verify credentials and issue a time-limited token. | Public, rate-limited in production. |
| `GET /api/auth/me` | Return the authenticated user's safe profile and memberships. | Authenticated. |
| `GET /api/organizations` | List organizations for the current user. | Authenticated; membership-scoped. |
| `POST /api/organizations` | Create organization and creator membership. | Authenticated. |
| `GET /api/organizations/:id/teams` | List teams in an organization. | Member of organization. |
| `POST /api/organizations/:id/teams` | Create a team. | Admin or permitted lead. |
| `GET /api/projects` | List allowed projects with filters and pagination. | Organization member. |
| `POST /api/projects` | Create project for a team. | Admin or project lead. |
| `GET /api/projects/:id` | Return project details and permitted summary. | Organization member. |
| `PATCH /api/projects/:id` | Update project fields. | Admin or project lead. |
| `DELETE /api/projects/:id` | Archive or remove a project according to retention policy. | Admin or project lead. |
| `GET /api/tasks` | List tasks by project/team/status/assignee/priority/search. | Organization member. |
| `POST /api/tasks` | Create task in a project. | Admin or project lead. |
| `GET /api/tasks/:id` | Return one task. | Organization member with access. |
| `PATCH /api/tasks/:id` | Update permitted task fields. | Role and field policy. |
| `DELETE /api/tasks/:id` | Remove task or mark archived, per policy. | Admin or project lead. |
| `GET /api/activity` | List recent activity with optional project/task filters. | Organization member. |
| `GET /api/health` | Report API process health (and optionally dependency readiness separately). | Public or deployment-restricted. |

Endpoint names and exact behavior are design proposals. Keep the implementation and README aligned with the final API.

## Validation rules

- Reject unknown update fields instead of allowing mass assignment.
- Trim strings and enforce required fields and maximum lengths.
- Validate enum values explicitly.
- Validate date format and semantics; define whether due dates are interpreted as date-only values or timestamps.
- Validate MongoDB identifiers before querying.
- Verify parent/child organization consistency for team, project, task, and assignee references.
- Escape user search input if building regular expressions, or use a safe text-search strategy.
- Do not return password hashes or internal stack traces.
