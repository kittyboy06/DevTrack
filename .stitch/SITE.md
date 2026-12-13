# DevTrack Site Vision & Stitch Roadmap

## 1. Site Vision
**DevTrack** is a multi-tenant MERN project and task tracker for software teams and organizations. Users authenticate, switch between organizations, manage teams and memberships, plan projects, execute tasks across a 5-stage status workflow, search/filter work, and track activity history.

## 2. Stitch Project
- **Project Name:** `projects/818467113123537258`
- **Project ID:** `818467113123537258`
- **Title:** DevTrack — Team Project & Task Tracker

## 3. Navigation & App Shell
- **Top Workspace Bar:** Organization workspace switcher dropdown (`Northstar Labs`, role badge `Project Lead`), quick search shortcut, signed-in user menu.
- **Left Sidebar Navigation:**
  - Dashboard (`/dashboard`)
  - Projects (`/projects`)
  - Tasks (`/tasks`)
  - Teams (`/teams`)
  - Organization (`/organization`)

## 4. Sitemap
- [x] `dashboard` — Organization & team progress overview, KPI cards, status distribution, overdue list, recent activity feed
- [x] `project-board` — Project detail header + 5-column Kanban status board + task slide-over/modal
- [x] `tasks` — Cross-project task table/list with search bar and composable filters + clear-filters empty state
- [ ] `teams` — Teams directory, member chips, create/edit team modal
- [ ] `organization` — Organization members list, add-member-by-email form, role management (`admin` / `lead` / `member`)
- [ ] `login` — Clean centered sign-in card with validation and sign-up link

## 5. Roadmap
1. Generate `dashboard` desktop screen in Stitch and verify visual hierarchy.
2. Generate `project-board` desktop screen with 5 status columns (`Backlog`, `To Do`, `In Progress`, `In Review`, `Done`).
3. Generate `tasks` cross-project search & filter screen.
4. Generate `teams` and `organization` management screens.
5. Generate `login` / auth screen.
6. Translate validated Stitch screens into modular React components under `client/src/`.

## 6. Creative Freedom
- Dedicated empty-workspace onboarding state when a newly registered user belongs to zero organizations.
- Compact mobile drawer navigation variant (`375px`) for responsive testing.
