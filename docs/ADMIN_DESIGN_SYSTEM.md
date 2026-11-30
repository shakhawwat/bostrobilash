# Bostrobilash Admin Panel — Colorful Design System & Architecture Specification

## 1. Overview & Principles
The Bostrobilash Admin Panel has been upgraded to a colorful, modern, highly accessible business management application specifically designed for store administrators, managers, and elderly/beginner users.

### Core Tenets
1. **Colorful Light Theme Only**: Clean white surfaces (#FFFFFF cards, #FFFFFF sidebar), light-neutral background (#F4F6FA), and purposeful semantic module colors avoiding dark or muddy interfaces.
2. **Accessible & Elderly Friendly**: Large readable typography (16px normal, 18px card headers, 20px section headers, 28px page titles, 30–34px financial figures), 44px+ touch targets, 46px form controls, 52px table rows, and WCAG AA contrast compliance.
3. **Pure English Administrative Interface**: All navigation items, table columns, action buttons, status badges, and instructions are in plain English to ensure zero confusion.
4. **Preserved Business & Storefront Rules**: Customer-facing storefront remains 100% untouched with its Bengali-first luxury theme, guest checkout, and Cash on Delivery. Double-entry accounting, stock reservations, and RBAC permissions remain strictly enforced.

---

## 2. Centralized Color Tokens & Palette

All styles are strictly scoped under `.bb-admin-layout` and `.admin-login-page` in `frontend/src/styles/admin.css`.

### Base Tokens
- **Page Background**: `#F4F6FA`
- **Card & Sidebar Background**: `#FFFFFF`
- **Primary Text**: `#172033` (High-contrast dark slate)
- **Secondary Text**: `#475569`
- **Muted Text**: `#606975`
- **Placeholder Text**: `#64748B`
- **Border**: `#E2E8F0`
- **Input Border**: `#94A3B8`
- **Primary Brand**: `#650D23` (Royal Maroon)
- **Brand Hover**: `#4F0A1B`
- **Brand Light**: `#F5EBEE`

### Semantic Module Colors & Soft Pastel Backgrounds
| Module / Domain | Accent Color | Hex Code | Pastel Background | Application |
|---|---|---|---|---|
| **Sales & Orders** | Blue | `#2563EB` | `#EAF1FF` | Orders, sales channels, information |
| **Income & Success**| Green | `#15803D` | `#EAF8EE` | Income, net profit, paid statuses, save actions |
| **Expenses & Losses**| Red | `#B91C1C` | `#FFF0F0` | Expenses, cancellations, out-of-stock, delete actions |
| **Pending & Warnings**| Orange | `#C2410C` | `#FFF3E5` | Pending orders, stock warnings, COD receivables |
| **Inventory & Reports**| Purple | `#7C3AED` | `#F3ECFF` | Stock valuation, P&L reports, analytics, export |
| **Customers & Support**| Teal | `#0F766E` | `#E7F8F5` | Customers, live chat inbox, courier settlements |
| **Marketing & Offers**| Pink | `#BE185D` | `#FCEAF4` | Coupons, hero banners, promotions |
| **Settings & Purchases**| Indigo | `#4338CA` | `#EEF0FF` | Purchases, team members, edit actions, settings |
| **Dashboard / Brand** | Burgundy | `#650D23` | `#F5EBEE` | Invoices, overview, super admin identity |
| **Logistics / Delivery**| Sky Blue | `#0284C7` | `#E0F2FE` | Courier integrations, delivery zones |
| **Returns & Notes** | Amber | `#D97706` | `#FEF3C7` | Returned orders, caution notices |
| **Print & System** | Slate Gray | `#475569` | `#F1F5F9` | Print actions, inactive states, neutral tags |

---

## 3. Sidebar Architecture
- **Fixed Layout**: Fixed 100dvh sidebar with independent scrolling (`overscroll-behavior: contain`).
- **Colorful Module Icons**: Each menu item icon is housed inside a distinct 32×32px rounded square (`.bb-sidebar-icon-wrap`) tinted with its module color.
- **Accordion Groups**: Single-open accordion group behavior with subtle colored background tints when expanded or active.
- **RBAC Protected**: Automatically hides menu groups and items without user authorization.

---

## 4. Universal Action Button System
Standardized button classes defined in `frontend/src/styles/admin.css`:
- **Add New / Filter / Info**: `.btn-blue` (`#2563EB`)
- **Create Invoice / Brand Action**: `.btn-burgundy` (`#650D23`)
- **Save / Confirm / Record Payment**: `.btn-green` (`#15803D`)
- **Edit / Update / Settings**: `.btn-indigo` (`#4338CA`)
- **Delete / Cancel / Refund**: `.btn-red` (`#B91C1C`)
- **Export / Download / Reports**: `.btn-purple` (`#7C3AED`)
- **Customer / Chat / Courier**: `.btn-teal` (`#0F766E`)
- **Print**: `.btn-slate` (`#475569`)

---

## 5. Universal Status Badge & Counter System
Reusable component: `frontend/src/admin/components/StatusBadge.jsx`.
Overrode Bootstrap 5 `.badge` inheritance inside `.bb-admin-layout` (`--bs-badge-color: inherit; color: inherit;`) to eliminate white-on-pale text contrast failures.

Explicit Color Contrast Mapping (WCAG AA Compliant):
- **Pending / Partially Paid / Low Stock / Waiting**: Background `#FFF3E5`, Text `#9A3412`
- **Confirmed / Open**: Background `#EAF1FF`, Text `#1D4ED8`
- **Processing / Refunded**: Background `#F3ECFF`, Text `#6D28D9`
- **Shipped**: Background `#EEF0FF`, Text `#3730A3`
- **Delivered / Paid / Active / In Stock**: Background `#EAF8EE`, Text `#166534`
- **Unpaid / Cancelled / Out of Stock**: Background `#FDECEC`, Text `#B91C1C`
- **Returned**: Background `#FFF5D9`, Text `#92400E`
- **Inactive / Draft**: Background `#F1F5F9`, Text `#475569`
- **Resolved**: Background `#E7F8F5`, Text `#115E59`

Dashboard Attention Counters (`.bb-attention-counter`):
- High-contrast solid dark backgrounds with `#FFFFFF` text (min-width 38px, height 38px, 16px bold).
  - Pending Orders: Background `#9A3412`, Text `#FFFFFF`
  - Low Stock Warnings: Background `#B91C1C`, Text `#FFFFFF`
  - Support Messages: Background `#1D4ED8`, Text `#FFFFFF`

---

## 6. Financial & Invoice Styling
- **Invoice Creation (`/admin/invoices/create`)**:
  - Step 1 (Sales Information): Blue header & badge
  - Step 2 (Customer Information): Teal header & badge
  - Step 3 (Product Selection): Purple header & badge, wide table, blue Add Product and purple Add Custom Item buttons
  - Step 4 (Payment & Summary): Green header & badge, green Grand Total box, orange outstanding due, burgundy Save button
- **Cashbook & Accounts**:
  - Money In (Debit): Green (`#15803D`)
  - Money Out (Credit): Red (`#B91C1C`)
  - Running Balance: Teal / Blue (`#0F766E` / `#2563EB`)
- **Reports**: Clear subtotal and grand total highlights with ink-friendly printing.
