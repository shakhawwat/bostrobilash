# Bostrobilash Admin Panel Architecture

## 1. Overview
The Bostrobilash Admin Panel is a comprehensive e-commerce business management dashboard with a 100% pure English user interface and a modern, colorful light theme (#FFFFFF cards, #F4F6FA page background, #650D23 royal maroon primary accent).

## 2. Design System & Accessibility
- **Colorful Light Theme Only**: Clean white surfaces and semantic pastel highlights replace dark elements, adhering strictly to WCAG AA/AAA color contrast.
- **Adjustable Text Size**: Header toolbar provides real-time font scaling (Standard 16px, Large 18px, Extra Large 20px) stored in `localStorage` (`bb_admin_text_size`).
- **Elderly & Beginner Friendly Controls**: Minimum 44px button heights, 46px input heights, 52px table rows, and distinct visual identities for actions and roles.
- **Scoped CSS Architecture**: All styling is scoped strictly under `.bb-admin-layout` and `.admin-login-page` in `frontend/src/styles/admin.css`, preventing any leakage into the customer-facing storefront.

## 3. Multichannel Sales & Manual Invoice System
- **Sales Channels**: Online Store (Website), Facebook Messenger, Instagram Direct, WhatsApp Business, Physical Showroom, Direct Customer, TikTok Shop, Threads, Other.
- **Invoice Numbering**: Concurrency-safe format `BB-INV-YYYYMMDD-XXXX`.
- **Payment Methods (Manual Invoices)**: Cash, bKash, Nagad, Bank Transfer, Cash on Delivery (COD).
- **Four Step Architecture**:
  1. Sales Information (Blue)
  2. Customer Information (Teal)
  3. Product Selection & Spreadsheet (Purple)
  4. Payment & Summary (Green)
- **Stock Integration**: Tracked inventory is reserved or deducted upon fulfillment; released automatically upon order cancellation.
- **Double-Entry Financial Integration**: Sales revenue, shipping fees, cash/bank receipts, and courier receivables synchronize with P&L statements and the running cashbook.

## 4. Key Workspaces & Modules
1. **Business Overview (Dashboard)**: 6 primary colorful financial KPI cards (Total Sales: Blue, Net Profit: Green/Red, Total Expenses: Red, Cash & Bank: Teal, Inventory: Purple, COD to Receive: Orange), 6 quick action cards with soft colored backgrounds, attention alerts, and recent orders.
2. **Sales & Orders**: Online order lifecycle management, colored status tabs, courier tracking, PDF/HTML memo generation, and spreadsheet-style manual invoice creation.
3. **Products & Inventory**: Catalog management, 3+ photo enforcement for active products, variant-level stock management with green/orange/red stock pills, and stock audit history.
4. **Accounts & Accounting**: Double-entry ledger, expense vouchers, cashbook (Money In: Green, Money Out: Red, Balance: Blue/Teal), P&L statement, product profitability, and courier COD reconciliation.
5. **Customer Support**: Real-time live chat inbox with soft burgundy admin bubbles, light-blue customer bubbles, 15px readable message text, automated FAQ quick replies, and visitor contact messages.
6. **Team Members & Roles**: Distinct role identities (Super Admin: Burgundy, Manager: Indigo, Accountant: Green, Sales Executive: Blue, Inventory Manager: Orange, Customer Support: Teal, Marketing: Pink, Custom: Purple).
7. **Website & Policies**: Homepage hero slider banners, SEO tags, Facebook Pixel / GA4 configuration, and store policy editors.
