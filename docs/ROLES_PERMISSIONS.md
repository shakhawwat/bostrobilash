# Role-Based Access Control (RBAC) System & Roles Architecture

**Bostrobilash (বস্ত্রবিলাস) Administrative Security Specification**

---

## 1. Executive Summary & Architecture

The Bostrobilash Admin Panel implements a robust, granular Role-Based Access Control (RBAC) system designed for single-vendor clothing e-commerce in Bangladesh.

- **Unified Permission Registry**: Centralized registry in `backend/src/utils/rbacSeed.js` defining all 32 modules and specialized actions with backward-compatible normalization of legacy aliases (`read` -> `view`, `manage` -> `view`).
- **Deny-by-Default Backend Middleware**: `requirePermission(...)` enforces strict authorization on every API endpoint. Unauthenticated requests return HTTP 401; unauthorized requests return HTTP 403 Forbidden.
- **Field-Level Data Protection**: Endpoints returning products and dashboard statistics automatically mask or omit sensitive financial metrics (`purchaseCost`, `grossProfit`, `netProfit`, `cashBalance`, `inventoryValue`, `supplierPayable`) unless the caller holds explicit privileges (`inventory.cost.read`, `finance.profit.read`, `finance.balance.read`).
- **Real-Time Permission Sync**: Updating a role immediately increments `tokenVersion` for all assigned users, ensuring active sessions pick up permission changes on subsequent requests without server restarts.
- **Non-Destructive Deactivation**: Users referenced by historical orders, invoices, or audit trails are soft-deactivated instead of hard-deleted to preserve transaction history and financial integrity.
- **Protected Super Admin**: The root Super Admin role (`super_admin`) and last active Super Admin account cannot be deleted or deactivated.

---

## 2. Default Roles & Permission Sets

The system seeds 7 pre-configured roles on boot without overwriting customized permissions:

1. **Super Admin** (`super_admin`):
   - System protected, wildcard `*` granting complete unrestricted access across all 32 modules.
2. **Manager** (`manager`):
   - Operational supervision: Sales, orders, products, inventory adjustments, customers, live chat, coupons, reviews, banners, delivery zones, and sales reports.
3. **Accountant** (`accountant`):
   - Financial management: Cashbook, bank accounts, mobile banking (bKash/Nagad), operational expenses, courier COD reconciliation, double-entry journals, P&L statements, balance sheets, and purchase cost readings.
4. **Sales Executive** (`sales_executive`):
   - Frontline sales operations: POS quick sale, manual multichannel invoices, invoice printing, online order confirmation, order tracking updates, customer directory, and live chat assistance. Strictly blocked from financial statements and user management.
5. **Inventory Manager** (`inventory_manager`):
   - Warehouse and catalog management: Product creation/editing, variant stock levels, manual stock adjustments, purchase recording, and purchase cost inspection.
6. **Customer Support** (`customer_support`):
   - Frontline care: Live Chat inbox, agent replies, customer inquiries, order tracking lookups, and product reviews.
7. **Marketing Executive** (`marketing_executive`):
   - Brand promotions: Hero banners, coupon codes, customer lists, product reviews, and sales revenue analytics.
8. **Custom Roles**:
   - Custom roles created dynamically by the store owner with Select All, Clear All, and Duplicate Role support.

---

## 3. Standardized Permission Identifiers

Format: `<module_id>.<action>`

### Core Modules (32 Modules × 4 CRUD Actions = 128 Permissions)
- `dashboard.view`
- `pos.view`, `pos.create`, `pos.edit`, `pos.delete`
- `orders.view`, `orders.create`, `orders.edit`, `orders.delete`
- `invoices.view`, `invoices.create`, `invoices.edit`, `invoices.delete`
- `tracking.view`, `tracking.edit`
- `products.view`, `products.create`, `products.edit`, `products.delete`
- `inventory.view`, `inventory.create`, `inventory.edit`, `inventory.delete`
- `categories.view`, `categories.create`, `categories.edit`, `categories.delete`
- `attributes.view`, `attributes.create`, `attributes.edit`, `attributes.delete`
- `customers.view`, `customers.create`, `customers.edit`, `customers.delete`
- `chat.view`, `chat.create`, `chat.edit`, `chat.delete`
- `messages.view`, `messages.edit`, `messages.delete`
- `reviews.view`, `reviews.edit`, `reviews.delete`
- `banners.view`, `banners.create`, `banners.edit`, `banners.delete`
- `coupons.view`, `coupons.create`, `coupons.edit`, `coupons.delete`
- `pages.view`, `pages.edit`
- `cashbook.view`, `cashbook.create`, `cashbook.edit`
- `bank.view`, `bank.create`, `bank.edit`
- `mfs.view`, `mfs.create`, `mfs.edit`
- `expenses.view`, `expenses.create`, `expenses.edit`, `expenses.delete`
- `suppliers.view`, `suppliers.create`, `suppliers.edit`
- `purchases.view`, `purchases.create`, `purchases.edit`
- `cod.view`, `cod.create`, `cod.edit`
- `journal.view`, `journal.create`
- `pl_report.view`
- `sales_report.view`
- `balance_sheet.view`
- `settings.view`, `settings.edit`
- `delivery.view`, `delivery.create`, `delivery.edit`, `delivery.delete`
- `users.view`, `users.create`, `users.edit`, `users.delete`
- `roles.view`, `roles.create`, `roles.edit`, `roles.delete`
- `activity.view`

### Advanced Business Permissions
- `orders.confirm`: Confirm incoming online orders.
- `orders.cancel`: Cancel orders and restore variant stock.
- `orders.refund`: Process customer refunds.
- `invoices.price_override`: Override default selling prices during invoice entry.
- `invoices.print`: Generate and print printable invoices and order memos.
- `customers.export`: Export customer directory to CSV.
- `inventory.cost.read`: View purchase cost and inventory asset valuation.
- `inventory.adjust`: Perform manual stock count increases/decreases.
- `finance.income.read`: View business revenue and sales income.
- `finance.profit.read`: View gross/net profit figures and profit margins.
- `finance.balance.read`: View bank, MFS, and cash balance totals.
- `finance.expense.create`: Record and post operational expenses.
- `finance.cod.settle`: Reconcile and settle courier COD statements.
- `finance.transaction.reverse`: Reverse financial journal entries.
- `reports.read`: Access financial reports.
- `reports.export`: Export financial statements to CSV/PDF.
- `chat.reply`: Reply to customer live chat messages.
- `users.manage`: Add, edit, deactivate, or delete team members.
- `roles.manage`: Create, edit, duplicate, or delete custom roles.
- `audit.read`: View chronological system activity history and export audit logs.

---

## 4. Security Verification

Automated test verification suite (`backend/tests/test_rbac_security.js`):
- All 29 security assertions passed 100%.
- Verified protection of the last Super Admin.
- Verified session revocation upon password reset and account deactivation.
- Verified field masking for unauthorized dashboard and product requests.
