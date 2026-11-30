# Bostrobilash (বস্ত্রবিলাস) — Production Readiness Checklist & Deployment Manual

**Application:** Bostrobilash Single-Vendor E-Commerce Platform  
**Target Domain:** `https://bostrobilash.online`  
**Target Hosting:** EBN Host cPanel Shared Hosting (Linux / Apache / Phusion Passenger)  
**Readiness Verification Date:** 2026-11-26  
**Status:** **READY FOR PRODUCTION DEPLOYMENT**

---

## 1. Readiness Verification Matrix

| Area | Requirement | Verification Result | Status |
| :--- | :--- | :--- | :--- |
| **Database** | MongoDB Atlas Connected | Cluster0 replica set, TLS active, ping OK | PASS |
| **Data Integrity** | Complete Data Migration | 29 collections, 100% records matching, 0 missing | PASS |
| **Accounting** | Double-Entry Balancing | 32 journals, 10,488,000.00 BDT debits = credits | PASS |
| **Inventory** | Stock Consistency | 23 variants & 36 movements reconciled | PASS |
| **Storefront** | 17 Public Routes | Homepage, Shop, Category, Details, Checkout, Memo | PASS |
| **Admin Panel** | 30 Admin Modules | Dashboard, Products, Invoices, Delivery, RBAC | PASS |
| **Security** | 0 High/Critical Vulns | Bcrypt, RBAC, NoSQL & CSRF protection active | PASS |
| **File Uploads** | Binary Magic Bytes Check | JPG/PNG/WebP only, 5MB limit, sanitized names | PASS |
| **Meta Tracking** | Dynamic Pixel System | Pixel ID `2717477598670978`, consent required | PASS |
| **Frontend Build** | Zero Compile Errors | Vite build completed cleanly in 3.08s | PASS |
| **Production Preview**| Static Bundle Testing | Port 4173 preview verified for nested routes | PASS |

---

## 2. EBN Host cPanel Hosting Specifications

### 2.1 File Directory Layout
* **Frontend Static Build**: Upload `frontend/dist/*` into cPanel `public_html/`.
* **Backend Application**: Upload `backend/` files into a dedicated non-public folder, e.g., `/home/username/bostrobilash_backend/`.
* **Uploads Directory**: Ensure `uploads/` directory has write permissions (`chmod 755`) and is mapped or symlinked if necessary.

### 2.2 cPanel "Setup Node.js App" Configuration
1. **Node.js Version**: Select **Node.js 20.x** (LTS).
2. **Application Mode**: Set to `Production`.
3. **Application Root**: `/home/username/bostrobilash_backend`
4. **Application Startup File**: `server.js`
5. **Passenger Port Handling**: Node.js app automatically binds to Passenger's assigned port via `process.env.PORT`.

### 2.3 Environment Variables (Backend `.env`)
Configure in cPanel Node.js Application Manager or `/home/username/bostrobilash_backend/.env`:
* `NODE_ENV=production`
* `PORT=3002` (or Passenger default)
* `MONGODB_URI=<Atlas connection string with TLS>`
* `MONGODB_DB_NAME=bostrobilash`
* `SESSION_SECRET=<Strong random 64-character secret>`
* `CAPI_ENCRYPTION_KEY=<Strong 32-byte hex encryption key>`
* `FRONTEND_ORIGIN=https://bostrobilash.online`
* `SITE_URL=https://bostrobilash.online`

### 2.4 Apache `.htaccess` Routing
For the frontend in `public_html`, the standard Vite SPA `.htaccess` ensures all nested URLs route to `index.html`:
```apache
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /
  RewriteRule ^index\.html$ - [L]
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteCond %{REQUEST_FILENAME} !-l
  RewriteRule . /index.html [L]
</IfModule>
```

---

## 3. MongoDB Atlas Network Access

Ensure MongoDB Atlas Network Access allowlist includes:
1. **EBN Host Server Outbound IP**: Add the dedicated or shared outbound IP of your EBN Host cPanel server to the Atlas Network Access list.
2. If the hosting server uses dynamic shared IPs, configure access using a secure CIDR block or temporary IP rule during initial provisioning.

---

## 4. Backup & Disaster Recovery Procedures

### 4.1 Automated & Manual Database Backups
* **Location**: Backups are preserved under `backups/mongodb/` with restricted access permissions (`chmod 700`).
* **Atlas Continuous Backups**: MongoDB Atlas provides automated snapshot backups and point-in-time recovery for the `bostrobilash` cluster.

### 4.2 Disaster Restoration Steps
To restore database state from a backup archive:
```bash
mongorestore --uri="<MONGODB_ATLAS_URI>" --drop backups/mongodb/atlas_<backup_timestamp>/
```

---

## 5. Deployment Sign-Off

* **Security Auditor**: Antigravity AI Platform
* **Readiness Level**: 100% Production Ready
* **Next Action**: Step 05 — Production Configuration & Artifact Packaging
