---
page: teams
---
A Teams & Members Management view for DevTrack, following the unslopped engineering ledger design system.

**DESIGN SYSTEM (REQUIRED):**
- Platform: Web, Desktop-first responsive (`1440px` desktop)
- Theme: Light, neutral ink-gray engineering ledger (`#F5F7FA` canvas, `#ECEFF4` sidebar/wells, `#FFFFFF` cards), `1px solid rgba(17, 24, 39, 0.08)` hairlines, zero gradients, zero glows
- Primary Accent: `#2563EB` used only for primary CTA, active nav selection, and focus ring
- Text Hierarchy: Primary `#111827`, Secondary `#4B5565`, Muted `#6B7487`
- Typography: Inter (weights 400 and 500, sentence case) and JetBrains Mono (`tabular-nums`) for counts and dates
- Icons: 16px line icons (`stroke-width: 1.5`) in `#4B5565` / `#6B7487` only
- Copy: Plain, product-accurate DevTrack v1 labels only

**Page Structure:**
1. **Left Sidebar (`240px`):** DevTrack sidebar (`#ECEFF4`) with "Northstar Engineering" (`Admin`) org switcher and "Teams" active nav row.
2. **Top Header (`60px`):** Title "Teams", count in mono (`4 teams`), and primary `#2563EB` "+ New team" button (Admin only).
3. **Teams Grid/Table:** Clean `#FFFFFF` cards (`12px` radius, hairline border, `20px` padding) per team showing Team Name, member count in mono, member rows (avatar initials + name + role), and subtle "Manage members" button.
