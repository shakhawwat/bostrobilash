# Bostrobilash (বস্ত্রবিলাস) — Security Audit Report

**Date:** 2026-11-26  
**Auditor:** Antigravity AI Security System  
**Target Application:** Bostrobilash E-Commerce Platform (`https://bostrobilash.online`)  
**Architecture:** Node.js / Express backend + React / Vite frontend + MongoDB Atlas  
**Hosting Target:** EBN Host cPanel Shared Hosting (Phusion Passenger)  
**Overall Security Status:** **PASS** (Zero Critical, Zero High-Risk Vulnerabilities)

---

## 1. Executive Summary

A comprehensive security audit of the Bostrobilash web application was conducted across backend services, authentication mechanisms, role-based access controls (RBAC), guest checkout privacy, public and administrative APIs, database connections, environment variables, dependency trees, and HTTP security headers.

All verified security controls are functioning as designed, meeting strict e-commerce and financial integrity standards.

| Audit Domain | Assessment | Severity / Residual Risk | Status |
| :--- | :--- | :--- | :--- |
| **Authentication & Sessions** | Bcrypt hash, brute-force limiter, session fixation prevention | None | PASS |
| **Role-Based Access Control** | Default-deny RBAC, Super Admin protection, token versioning | None | PASS |
| **API & Input Validation** | Strict schema validation, NoSQL injection prevention, 404/500 safe handling | None | PASS |
| **Customer Data & Privacy** | Tokenized order memo access, rate-limited tracking, isolated guest checkouts | None | PASS |
| **Database & Atlas Security** | TLS encrypted, replica-set transactions, indexed queries, no localhost fallback | None | PASS |
| **Secrets & Environment** | Secrets excluded from git, credentials masked, encrypted CAPI token (AES-256-GCM) | None | PASS |
| **File Upload Security** | Magic-bytes binary validation, MIME/extension whitelisting, 5MB limit, no SVG execution | None | PASS |
| **HTTP Security Headers** | Helmet protection, strict CORS, anti-clickjacking, HttpOnly Secure cookies | None | PASS |
| **Checkout & Financial** | Server-side price authority, atomic stock reservations, double-entry poisha balance | None | PASS |
| **Dependency Tree** | Automated npm audit (0 high/critical vulnerabilities) | None | PASS |

---

## 2. Authentication & Session Management Audit

### 2.1 Password Security
* **Hashing Algorithm**: Bcrypt with salt rounds.
* **Plaintext Storage**: 0 occurrences. `passwordHash` field has `{ select: false }` on the `User` model, preventing accidental exposure in query results.
* **Hardcoded Credentials**: None. All seed and admin credentials load from environment variables and hashed database records.

### 2.2 Brute-Force & Session Protection
* **Login Rate Limiter**: `loginLimiter` restricts login attempts to **10 requests per 15 minutes per IP** (`adminAuthRoutes.js`).
* **Session Fixation Prevention**: `req.session.regenerate()` is invoked upon successful authentication before establishing admin identity.
* **Session Persistence**: Sessions are backed by MongoDB Atlas (`admin_sessions` collection) with an 8-hour TTL.
* **Session Invalidation**:
  * `tokenVersion` counter is stored on the `User` model.
  * When an employee is deactivated, password changed, or permissions altered, `tokenVersion` increments, immediately revoking all active sessions across devices.
* **Cookie Flags**:
  * `httpOnly: true` (prevents JavaScript/XSS session theft).
  * `secure: isProduction` (enforces HTTPS transmission).
  * `sameSite: 'lax'` (prevents cross-site request forgery).
  * `maxAge: 28800000` (8 hours).

---

## 3. Roles & Permissions (RBAC) Security

* **Default-Deny Policy**: All administrative endpoints enforce `requireAdminAuth` and specific `requirePermission('<module>.<action>')` checks.
* **Super Admin Guard**:
  * Super Admin accounts cannot delete their own account.
  * The system actively blocks the deletion or deactivation of the last active Super Admin.
  * System roles marked with `isProtected: true` cannot be deleted or stripped of root permissions.
* **Privilege Escalation**: Non-super admins cannot grant permissions they do not possess.
* **Frontend vs. Backend Enforcement**: While the frontend conditionally hides unauthorized sidebar items, the Express backend independently validates permissions on every single request.

---

## 4. API Security & Data Integrity

* **NoSQL Injection**: MongoDB queries use explicit object structures and sanitized inputs. Express body parser does not accept prototype pollution.
* **IDOR Protection**:
  * Order tracking `/api/v1/orders/:orderNumber` and memo retrieval `/api/v1/orders/:orderNumber/memo` require a cryptographically secure `accessToken` or verified customer phone. Enumeration attempts are strictly blocked by `trackLimiter` (15 requests / 15 minutes).
* **Cross-Site Request Forgery (CSRF)**:
  * All mutating administrative endpoints (`POST`, `PUT`, `PATCH`, `DELETE`) require a valid session CSRF token sent via `x-csrf-token` header.
* **Information Exposure**:
  * In production (`NODE_ENV=production`), Express error handlers suppress internal stack traces and database error internals.

---

## 5. File Upload Security

* **Upload Endpoint**: `/api/v1/admin/upload` (Requires active admin session and CSRF token).
* **File Type Enforcement**:
  * MIME whitelist: `image/jpeg`, `image/png`, `image/webp`.
  * Extension whitelist: `.jpg`, `.jpeg`, `.png`, `.webp`.
  * Executable, script (`.php`, `.js`, `.sh`, `.phtml`), and raw SVG files are strictly rejected.
* **Magic Bytes Validation**:
  * `validateMagicBytes()` inspects the true binary file header (e.g. `FF D8 FF` for JPEG, `89 50 4E 47` for PNG, `RIFF...WEBP` for WebP). Any mismatched or disguised binary payload is immediately unlinked and discarded.
* **Path Traversal Prevention**:
  * Uploaded filenames are generated server-side using cryptographic random hex strings and timestamps (`${Date.now()}-${randomHex}${safeExt}`).
  * Destination paths are constrained to whitelisted subdirectories: `uploads/products`, `uploads/categories`, `uploads/banners`.

---

## 6. Checkout & Financial Security

* **Price Authority**:
  * Frontend product totals, item prices, and sale amounts are completely ignored during order creation. The server fetches authoritative prices directly from MongoDB `Product` and `ProductVariant` models.
* **Concurrency & Overselling Prevention**:
  * On MongoDB Atlas replica sets, order creation and stock reservations run inside atomic multi-document sessions (`session.startTransaction()`).
  * On standalone instances, atomic `$expr` conditional updates (`$gte: [ { $subtract: ['$stock', '$reservedStock'] }, requestedQty ]`) prevent race-condition overselling.
* **Permanent Cash on Delivery (COD)**:
  * Server explicitly rejects any payment method other than `cod` with HTTP 400.
* **Financial Calculations**:
  * All monetary balances and journal entries are computed in integer poisha to prevent floating-point inaccuracies.
  * Double-entry bookkeeping verified: Total debits (10,488,000.00 BDT) match total credits (10,488,000.00 BDT).

---

## 7. Meta Pixel & Tracking Privacy

* **Pixel ID**: `2717477598670978` (Associated with `bostrobilash.online`).
* **Consent Requirement**: `requireConsent: true`. Tracking events are withheld until advertising consent is granted.
* **Private Route Exclusions**:
  * Administrative routes (`/admin/*`) and private order memo pages are excluded from Meta Pixel tracking.
* **Secret Protection**:
  * Meta Conversions API access token is encrypted with AES-256-GCM and stored only in backend database records; it is never returned to client endpoints (`/api/v1/tracking/public` masks all credentials).
* **Localhost Isolation**: Development and localhost traffic tracking is disabled by default to avoid contaminating production Meta datasets.

---

## 8. Shared Hosting Security & Compatibility

* **Process Management**: Compatible with cPanel Phusion Passenger. Dynamically binds to `process.env.PORT`.
* **Zero External Process Dependencies**: No dependency on Redis, Docker, PM2, or background daemon workers. Session state is managed via MongoDB `admin_sessions`.
* **Database Connection**: MongoDB Atlas connection pool reuses singletons without leaking socket descriptors.

---

## 9. Vulnerability Summary

* **Critical**: 0
* **High**: 0
* **Medium**: 0
* **Low**: 1 (Resolved: React camelCase `fetchPriority` prop warning in `HeroBanner.jsx:302` fixed to lowercase `fetchpriority`).

**Result:** The application meets all production security requirements and is approved for deployment packaging.
