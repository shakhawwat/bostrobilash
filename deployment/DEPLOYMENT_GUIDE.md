# Bostrobilash (বস্ত্রবিলাস) — Production Deployment Guide

## 1. Package Information

| Artifact | Location | Size | SHA-256 Checksum |
|---|---|---|---|
| **Frontend Package** | `deployment/frontend.zip` | ~19 MB | `f467636dc8e3e81ea772f27079dc626aba61a14a4c32a108dbf48aa93b74e419` |
| **Backend Package** | `deployment/backend.zip` | ~2.6 MB | `c1e8bfe47802509e0acff0573b87f4fffa19e0907ce33c4f913e1c6ce42543f0` |
| **Checksum File** | `deployment/SHA256SUMS.txt` | 158 B | N/A |

---

## 2. Server Architecture & Environments

- **Frontend Domain:** `https://bostrobilash.online`
  - **cPanel Document Root:** `/home/techyfel/bostrobilash.online/`
  - **Engine:** Apache with `.htaccess` SPA rewriting, mod_headers anti-stale policies, and mod_deflate gzip compression.
- **Backend Domain:** `https://api.bostrobilash.online`
  - **cPanel App Root:** `/home/techyfel/bostro_backend/`
  - **Node.js Selector Version:** `22.23.5`
  - **Application Mode:** `Production`
  - **Startup File:** `app.js`
  - **Process Manager:** CloudLinux Passenger / LiteSpeed Native Runner

---

## 3. Included Updates & Features in this Build

1. **Multi-Courier Management Module**:
   - Dynamic 10-provider configuration modal (Pathao, Steadfast, REDX, eCourier, Paperfly, CarryBee, Sundarban, SA Paribahan, Delivery Tiger, Custom).
   - AES-256-GCM credential encryption (`COURIER_ENCRYPTION_KEY` strictly preserved).
   - Atomic database-backed dispatch reservation lock (`CourierDispatchAttempt`).
   - Timeout recovery to `uncertain` state with safe reconciliation.
2. **Admin Panel Action Button Audit & Fixes**:
   - Explicit separation of **Archive** (`Archive` icon) and **Delete** (`Trash2` icon) on products.
   - Dedicated `archived` theme added to `StatusBadge.jsx`.
   - Prevented deletion of products referenced by orders or inventory movements with safe fallback archival.
   - `adminDeliveryService` and `adminOrderService` with automatic CSRF token management.
   - Restored atomic inventory deduction on order delivery and restocking on return.
3. **Storefront & UI Enhancements**:
   - Fixed mobile bottom navigation with safe-area support.
   - Mobile hero section responsive height scaling.
   - Product card desktop action toolbar hover interaction.
   - Quick Buy popup mobile horizontal scrollbar fix and width adjustments.
   - Single-vendor Cash on Delivery (COD) and Guest Checkout preserved.

---

## 4. Step-by-Step Deployment Procedure

### A. Deploy Frontend (`frontend.zip`):
1. Log in to cPanel -> **File Manager**.
2. Navigate to `/home/techyfel/bostrobilash.online/`.
3. Backup existing files if needed.
4. Upload `deployment/frontend.zip`.
5. Extract `frontend.zip` directly into the document root.
6. Verify that `index.html` and `.htaccess` reside directly at the root of `/home/techyfel/bostrobilash.online/`.
7. Remove the uploaded `frontend.zip` from the server.

### B. Deploy Backend (`backend.zip`):
1. Log in to cPanel -> **File Manager**.
2. Navigate to `/home/techyfel/bostro_backend/`.
3. Do NOT delete the existing `uploads/` directory to preserve customer uploaded media.
4. Upload `deployment/backend.zip`.
5. Extract `backend.zip` into `/home/techyfel/bostro_backend/`.
6. Confirm that `.env` contains the production variables and the 64-character `COURIER_ENCRYPTION_KEY`.
7. In cPanel -> **Setup Node.js App**:
   - Verify Node version: `22.23.5`.
   - Verify Application root: `bostro_backend`.
   - Verify Application startup file: `app.js`.
   - Click **Run NPM Install** (only if dependencies updated, package-lock.json is included).
   - Click **Restart** to cycle the application process.

---

## 5. Post-Deployment Verification

1. **Storefront**: Open `https://bostrobilash.online` and test guest browsing, Add to Bag, and Quick Buy.
2. **API Health**: Visit `https://api.bostrobilash.online/api/v1/health` (should return 200 OK).
3. **Admin Panel**: Visit `https://bostrobilash.online/admin/login`, log in, navigate to `/admin/couriers`, and verify all tabs load.
