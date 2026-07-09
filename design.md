# Workshop Flow — Design System

## Vibe
Industrial, rugged, high-contrast utility tool. Built for a fabrication shop floor — used on phones with dirty/gloved hands and on a manager's desktop monitor. Clarity and speed over decoration.

## Typography
- Display/headings: **Poppins** (600/700)
- Body/UI: **Poppins** (400/500)
- Numeric readouts (ETAs, countdowns, job codes): tabular, bold, high-contrast

## Color
- Background (dark base): `#14161A` (near-black charcoal)
- Surface / cards: `#1F2226`
- Border/divider: `#2C3036`
- Primary accent (safety amber — steel/fab theme): `#F5A623`
- Text primary: `#F2F1EE` (off-white, like raw steel)
- Text secondary: `#9A9FA6`

Status colors (used consistently across mobile + web):
- Not Started: `#5B6068` (grey)
- In Progress: `#3B82F6` (blue)
- Waiting on Parts: `#F5A623` (amber)
- Waiting on Approval: `#A78BFA` (purple)
- Quality Check: `#22C1C3` (teal)
- Blocked/Issue: `#EF4444` (red)
- Completed: `#22C55E` (green)

## Layout
- Web: dense dashboard — kanban board by status, sidebar with worker list + bottleneck alert rail. Sharp corners (4-6px radius max), thin borders instead of heavy shadows, industrial "riveted panel" feel via subtle border + inset highlights.
- Mobile: large tap targets for stage buttons (grid of chunky pill buttons), job list as cards with job code, deadline countdown, priority flag.

## Components
- Job code shown as monospace-style badge, e.g. `FAB-0231`.
- Priority flag: small triangle/flag icon, color-coded (red=urgent, amber=high, grey=normal).
- ETA/deadline: countdown chip — turns red when overdue.
- Progress stage buttons: full-width chunky pills in a 2-column grid on mobile, selected state = filled with status color + check icon.
- Photo thumbnail attached to each progress update, tap to expand.
- Bottleneck alert banner: red/amber sticky bar at top of manager dashboard listing stuck jobs.

## Motion
- Stage button tap: quick scale-down + color fill animation.
- New progress update on dashboard: slide-in + highlight flash.
