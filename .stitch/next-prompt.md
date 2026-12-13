---
page: project-board
---
A Project Detail & 5-Column Kanban Task Board view for DevTrack, following the unslopped engineering ledger design system.

**DESIGN SYSTEM (REQUIRED):**
- Platform: Web, Desktop-first responsive (`1440px` desktop)
- Theme: Light, neutral ink-gray engineering ledger (`#F5F7FA` canvas, `#ECEFF4` sidebar/wells, `#FFFFFF` cards), `1px solid rgba(17, 24, 39, 0.08)` hairlines, zero gradients, zero glows
- Primary Accent: `#2563EB` used only for primary CTA, active nav selection, and focus ring
- Text Hierarchy: Primary `#111827`, Secondary `#4B5565`, Muted `#6B7487`
- Status Semantics: Backlog (`#64748B`), To Do (`#0284C7`), In Progress (`#2563EB`), In Review (`#D97706`), Done (`#16A34A`), Overdue/High (`#DC2626`)
- Typography: Inter (weights 400 and 500, sentence case) and JetBrains Mono (`tabular-nums`) for counts and dates
- Icons: 16px line icons (`stroke-width: 1.5`) in `#4B5565` / `#6B7487` only
- Copy: Plain, product-accurate DevTrack v1 labels only (no invented issue keys or hype copy)

**Page Structure:**
1. **Left Sidebar (`240px`):** Same DevTrack sidebar (`#ECEFF4`) with "Northstar Engineering" (`Admin`) org switcher and "Projects" active nav row.
2. **Project Header Bar (`60px`):** Breadcrumb (`Projects / Core API v3`), Project Title, quiet Owning Team text (`Platform`), Status indicator (`Active` with `#16A34A` dot), Target Date (`2026-05-24` in mono), secondary "Edit project" button, and primary `#2563EB` "+ Add task" button.
3. **Inline Filter Strip:** Search input ("Search tasks"), Assignee dropdown ("All assignees"), Priority dropdown ("All priorities").
4. **5-Column Kanban Board:** Soft `#ECEFF4` column wells (`12px` radius) with `6px` status dot, column title, and quiet mono count:
   - `Backlog`
   - `To do`
   - `In progress`
   - `In review`
   - `Done`
   Each card (`#FFFFFF`, `8px` radius, hairline border, `16px` padding) shows Task Title, quiet Priority label (`High`/`Medium`/`Low`), Assignee name, and Due Date (`#DC2626` text only when overdue).
