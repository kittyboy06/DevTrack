# Design System: DevTrack — Team Project & Task Tracker
**Project ID:** 818467113123537258

## 1. Direction (Unslopped)
- **Product:** Multi-tenant tracker where software teams organize projects, assign tasks, monitor due dates, and inspect recent changes.
- **Character:** Deliberate, legible, calm under deadline pressure.
- **World:** An engineer's issue ledger and build log—neutral ink-tinted paper, crisp 8% hairlines, and restrained semantic markers.
- **Moments:** The **Tasks by Status** stacked distribution bar paired with aligned tabular counts, and the **Active Projects** progress rows.
- **Signature:** Tabular `JetBrains Mono` counts/dates paired with `6px` semantic status dots—keeping all surrounding navigation, headers, and metadata flat and monochrome.

## 2. Neutral Ink Ramp & Accent
- **Page Background (`#F5F7FA`)**: Neutral ink-tinted canvas behind workspace cards and boards.
- **Sidebar / Raised Surface (`#ECEFF4`)**: Left navigation rail, table headers, and active hover surfaces.
- **Card Surface (`#FFFFFF`)**: Elevated workspace cards, modals, and form inputs.
- **Hairline Border (`rgba(17, 24, 39, 0.08)`)**: Quiet 1px structural dividers across sidebar, cards, inputs, and table rows.
- **Text Primary (`#111827`)**: Headings, task titles, and primary metric values.
- **Text Secondary (`#4B5565`)**: Descriptions, navigation links, and secondary row metadata.
- **Text Muted (`#6B7487`)**: Captions, column headers, and timestamps.
- **Accent (`#2563EB`)**: Primary action CTA, active workspace indicator, and keyboard focus ring.

## 3. Workflow Status Semantics (Strictly Separated)
- **Backlog:** `#64748B`
- **To Do:** `#0284C7`
- **In Progress:** `#2563EB`
- **In Review:** `#D97706` (Amber, never crimson)
- **Done:** `#16A34A`
- **Overdue / High Priority / Error:** `#DC2626`

## 4. Typography, Icons, Spacing & Motion Rules
- **Type:** `Inter` (`400`, `500`, rare `600` for emphasis—never `700+`) + `JetBrains Mono` (`tabular-nums`) for counts and dates. Sentence case everywhere; zero negative tracking on text under `16px`.
- **Icons:** Single line-icon set (Lucide style, `16px`, `stroke-width: 1.5`) inheriting secondary/muted text color only—never colored decorative icons inside stat cards or section headers.
- **Spacing & Radii:** Strictly on a `4px` scale. Sidebar `240px`, nav rows `34px`–`36px` tall, cards `12px` radius (`20px` padding), controls `8px` radius, tags `6px` radius.
- **Motion:** Targeted transitions (`color`, `background-color`, `border-color`, `opacity`, `transform`) using `cubic-bezier(0.22, 1, 0.36, 1)` at `150ms`—never `transition-all` or decorative animations.

## 5. Design System Notes for Stitch Generation
- Platform: Web, Desktop-first responsive (`1440px` desktop)
- Theme: Light, neutral ink-gray engineering ledger (`#F5F7FA` canvas, `#ECEFF4` sidebar/wells, `#FFFFFF` cards), `1px solid rgba(17, 24, 39, 0.08)` hairlines, zero gradients, zero glows
- Primary Accent: `#2563EB` used only for primary CTA, active nav selection, and focus ring
- Typography: Inter (weights 400 and 500, sentence case) and JetBrains Mono (`tabular-nums`) for counts and dates
- Icons: Crisp 16px stroke-1.5 line icons in `#4B5565` / `#6B7487`, omitted from stat cards and section headings
- Copy: Plain, product-accurate DevTrack v1 labels only (no invented sprint cycles, targets, percentage comparisons, or fake ticket IDs)
