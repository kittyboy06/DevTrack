# DevTrack features and workflows

## First-release feature set

### 1. Authentication

Users can register, sign in, inspect their current account, and sign out. Passwords are stored only as strong password hashes. Protected endpoints require a valid identity and organization membership.

### 2. Organization workspace

An organization is the data boundary for teams, projects, tasks, and activity. A workspace view provides a recognizable organization context and navigation. A user may belong to more than one organization, so the interface should make the active workspace clear.

### 3. Team management

Organization administrators or permitted leads can create and update teams and associate members with them. Teams group project ownership and help filter the task view. Membership changes must be validated against the same organization.

### 4. Project management

Users with the appropriate role can create and edit projects. Each project includes:

- Name and optional description.
- Owning team.
- Project status (for example: planned, active, paused, complete).
- Optional target date.
- Creator and creation/update timestamps.

Archiving or completing a project should preserve its tasks and activity history for later reference.

### 5. Task management

Project leads can create, edit, assign, and remove tasks. Members can view tasks allowed by their organization and project access, and update task fields permitted by their role. Each task includes:

- Required title and optional description.
- Parent project and organization.
- Optional assignee.
- Priority (low, medium, high).
- Status (backlog, to do, in progress, in review, done).
- Optional due date.
- Creation and update timestamps.

### 6. Progress dashboard

Show a concise snapshot of the current organization or selected team, such as active projects, task counts by status, overdue work, and recently changed tasks. Counts must come from persisted records and update after mutations.

### 7. Search and filters

Users can search task title and description and narrow results by project, team, assignee, status, priority, and due state. Filters should compose predictably. Empty results should explain that no matching work was found and allow the user to clear filters.

### 8. Activity history

Record meaningful events such as project creation, task creation, assignment, priority changes, and status changes. Each activity identifies its actor, target, action, and timestamp. Avoid logging passwords, authorization tokens, or sensitive request data.

## Role capability matrix

| Capability | Organization admin | Project lead | Member |
| --- | --- | --- | --- |
| View organization projects and teams | Yes | Yes | Yes, within membership/access |
| Manage organization members and roles | Yes | No | No |
| Create/update teams | Yes | Per policy | No |
| Create and manage projects | Yes | Yes | No |
| Create and assign project tasks | Yes | Yes | Per project policy |
| Update assigned task status | Yes | Yes | Yes |
| Delete tasks | Yes | Yes, within managed project | No |
| View activity | Yes | Yes | Yes, within access |

The server must enforce this matrix. Hiding controls in React is not an authorization check.

## Main workflows

### Organization setup

1. Administrator registers or signs in.
2. Administrator creates an organization.
3. Administrator creates teams and associates members.
4. Members enter the workspace and see projects visible to them.

### Project planning

1. Project lead chooses a team.
2. Lead creates a project with a name, description, status, and optional target date.
3. Lead adds tasks, sets priority and due dates, and assigns owners.
4. Project board displays tasks grouped by status.

### Task execution

1. Member opens the assigned task or a team task view.
2. Member updates task status or details they are permitted to change.
3. API validates and persists the mutation.
4. Dashboard and project board refresh from saved data.
5. An activity entry describes the significant change.

### Progress review

1. Lead or member opens the dashboard.
2. User narrows the view by team, project, status, owner, or priority.
3. User opens a task or project to understand ownership and recent changes.
4. User clears filters to return to the full allowed view.

## Empty, loading, and error states

- **Loading:** Show a clear pending state while projects or tasks are fetched.
- **Empty workspace:** Explain how to create the first team or project, according to the user's role.
- **No filter results:** Explain that no tasks match the current search and filters; provide a clear-filter action.
- **Validation error:** Display field-level or form-level guidance without discarding entered values.
- **Network/server error:** Explain that the request failed and offer a retry when appropriate.
- **Not found:** Tell the user the selected project or task is unavailable; do not leave a broken detail view.
