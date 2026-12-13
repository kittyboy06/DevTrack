# DevTrack product overview

## Product name

**DevTrack** — a development tracker for teams and organizations.

## Problem statement

Development work spans teams, projects, and individual contributors. When project goals, task ownership, priority, and progress updates are scattered across different tools or messages, people lose a shared view of what is planned, what is blocked, and what needs attention.

## Product statement

DevTrack gives an organization a shared workspace to organize its development teams, projects, and tasks. Team members can see ownership and status, while leads can review progress and recent changes.

## Intended users

### Organization administrator

Creates or manages the organization workspace, oversees memberships, and assigns workspace roles. Admin actions should be limited to organization settings and access management.

### Project lead

Creates projects for a team, breaks work into tasks, assigns owners, and monitors due dates and progress.

### Team member

Reviews projects and assigned work, updates task status, and uses the shared board to coordinate delivery.

One person may hold multiple roles or belong to multiple organizations. Authorization should derive from server-verified organization membership and role.

## Product goals

- Make project ownership and task responsibility visible.
- Let teams see project and task progress without manually assembling a report.
- Make it quick to locate work by title, project, team, owner, or status.
- Preserve a useful history of important changes.
- Keep the first release small enough to implement and explain within an internship assessment.

## Success criteria for the first release

- A user can create or enter an organization workspace and see its teams and projects.
- A project lead can create a project and tasks assigned to members.
- A member can update task status and see the change reflected on the board/dashboard.
- Dashboard counts correspond to the saved task records.
- Search and filters help a user find a specific task.
- Users cannot access organization records without membership and the required role.

## Product boundaries

The initial release focuses on project and task visibility. Real-time chat, source control integrations, pull-request analytics, time tracking, file attachments, complex portfolio reporting, and automated deployment tracking are not first-release requirements. Add them only after core workflows are reliable and assessment time permits.

## Vocabulary

| Term | Meaning in DevTrack |
| --- | --- |
| Organization | Tenant/workspace that owns members, teams, projects, tasks, and activity. |
| Membership | Relationship between a user and an organization, including the user's role there. |
| Team | Group of members that owns or contributes to projects. |
| Project | A scoped development effort owned by a team. |
| Task | A trackable unit of work within a project, optionally assigned to a member. |
| Activity | A timestamped record of a significant project or task change. |
