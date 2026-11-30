# Bostrobilash (বস্ত্রবিলাস) — cPanel & Phusion Passenger Deployment Manual

**Domain:** `https://bostrobilash.online`  
**API Subdomain:** `https://api.bostrobilash.online`  
**Admin Panel:** `https://bostrobilash.online/admin`  
**Hosting Provider:** EBN Host cPanel Shared Hosting  
**Generated Archives:**
* **Frontend**: `deployment/frontend.zip` (SHA-256: `a3adbf7afaf29c8796913fae840f9e7b175cdae34e4e4f4fc1e3a397cfe881fe`)
* **Backend**: `deployment/backend.zip` (SHA-256: `6bbd6b000d37c3689d6f719ff78481e0e6e3349c98176acdbc4c0c78efe4947f`)
* *Note: The production `.env` is already packaged directly inside `backend.zip`. No separate `.env` upload is required.*

---

## 1. Hosting Architecture & Directory Topology

```
/home/<cpanel_user>/
├── public_html/                     <-- Extracted contents of frontend.zip
│   ├── .htaccess                    <-- SPA rewrites & cache headers
│   ├── index.html
│   ├── assets/                      <-- Hashed JS & CSS
│   ├── brand/                       <-- Logos, brand story (amadergolpo.png)
│   ├── product/                     <-- Product showcase images
│   └── images/                      <-- SVG icons & textures
│
└── bostrobilash_backend/            <-- Extracted contents of backend.zip (outside public_html)
    ├── .env                         <-- Pre-packaged production environment (chmod 600)
    ├── server.js                    <-- Phusion Passenger entrypoint
    ├── package.json
    ├── package-lock.json
    ├── public/                      <-- PDF invoice & memo logos (brand/logo.png, brand/3D Logo.png)
    ├── uploads/                     <-- Persistent user-uploaded media (chmod 755)
    │   ├── products/
    │   ├── categories/
    │   └── banners/
    └── src/                         <-- Backend application source code
```

---

## 2. DNS & Subdomain Setup (cPanel Steps)

### 2.1 Subdomain Creation
1. Log into your **cPanel** dashboard.
2. Navigate to **Domains** → **Domains** (or **Subdomains**).
3. Create the subdomain:
   * **Domain**: `api.bostrobilash.online`
   * **Document Root**: Can point to `api_placeholder` or default (Phusion Passenger will handle requests routed to this subdomain).

### 2.2 SSL / TLS Certificates
1. Navigate to **cPanel** → **SSL/TLS Status**.
2. Run **AutoSSL** to issue free Let's Encrypt / Sectigo certificates for:
   * `bostrobilash.online`
   * `www.bostrobilash.online`
   * `api.bostrobilash.online`
3. Verify that HTTPS redirects are active.

---

## 3. Backend Deployment (Node.js Passenger)

### 3.1 Upload & Extract Backend Archive
1. In cPanel File Manager, navigate to your home directory (`/home/<cpanel_user>/`).
2. Create directory `bostrobilash_backend` if it does not already exist.
3. Upload `deployment/backend.zip` directly into `/home/<cpanel_user>/bostrobilash_backend/`.
4. Right-click `backend.zip` and select **Extract**.
5. Delete `backend.zip` after extraction.
6. Verify permissions on the extracted `.env` file:
   * In File Manager, right-click `.env` → **Change Permissions** → Set to `600` (`-rw-------`).

### 3.2 Create Application in cPanel Node.js Selector
1. In cPanel, navigate to **Software** → **Setup Node.js App**.
2. Click **Create Application**.
3. Fill in the parameters:
   * **Node.js version**: Select **20.x** or **22.x** LTS.
   * **Application mode**: `Production`
   * **Application root**: `bostrobilash_backend`
   * **Application URL**: `api.bostrobilash.online`
   * **Application startup file**: `server.js`
4. Click **Create**.

### 3.3 Install Dependencies
1. On the Node.js App configuration screen, click the **Run NPM Install** button.
   * *Alternative via SSH/Terminal*: Copy the virtual environment path displayed at the top of the cPanel Node.js screen and run `npm install --omit=dev`.
2. Verify that `node_modules` appears in `/home/<cpanel_user>/bostrobilash_backend/`.

### 3.4 Start / Restart Application
* Click **Restart** on the cPanel Node.js App screen (or touch `tmp/restart.txt` inside `bostrobilash_backend/`).

---

## 4. Frontend Deployment (public_html)

1. In cPanel File Manager, open `public_html/`.
2. Upload `deployment/frontend.zip` into `public_html/`.
3. Right-click `frontend.zip` and select **Extract** directly into `public_html/`.
4. Delete `frontend.zip` after extraction.
5. In File Manager settings (top right gear icon), ensure **Show Hidden Files (dotfiles)** is enabled.
6. Verify `.htaccess` exists in `public_html/` with permissions set to `644`.

---

## 5. MongoDB Atlas Network Access Configuration

Before starting or testing the Node.js application, ensure MongoDB Atlas permits connections from EBN Host:

1. Identify your EBN Host cPanel server's **Outbound Public IP address** (displayed in cPanel right sidebar under "Server Information" or "Shared IP Address").
2. Log in to [MongoDB Cloud](https://cloud.mongodb.com/).
3. Navigate to **Security** → **Network Access** → **IP Access List**.
4. Click **Add IP Address**.
5. Add the EBN Host server IP address with description (e.g. `EBN Host cPanel Production`).
6. *Optional for initial setup*: If dynamic cloud IPs are used by the host, temporarily add `0.0.0.0/0` with a 24-hour expiration window while verifying connectivity, then restrict to the host's subnet.

---

## 6. Post-Deployment Verification Checklist

Execute these checks after uploading frontend and starting backend:

1. **API Health Endpoint**:
   ```bash
   curl -s https://api.bostrobilash.online/api/health
   # Expected response: {"status":"ok","application":"Bostrobilash"}
   ```
2. **Database Readiness Endpoint**:
   ```bash
   curl -s https://api.bostrobilash.online/api/ready
   # Expected response: {"status":"ok","database":{"connected":true,"status":"connected"}}
   ```
3. **Public Settings Endpoint**:
   ```bash
   curl -s https://api.bostrobilash.online/api/v1/settings/public
   # Expected: Valid storeName 'বস্ত্রবিলাস', logo, phone
   ```
4. **Meta Tracking Public Config**:
   ```bash
   curl -s https://api.bostrobilash.online/api/v1/tracking/public
   # Expected: {"success":true,"data":{"enabled":true,"pixelId":"2717477598670978",...}}
   ```
5. **Frontend Navigation**:
   * Open `https://bostrobilash.online` in a web browser.
   * Verify homepage renders hero slider, categories, and brand story image (`amadergolpo.png`).
   * Navigate to `/shop` and refresh the page (verifies `.htaccess` SPA routing).
   * Open `/admin/login` and verify administrative authentication with `admin@bostrobilash.online`.
   * Verify that Meta Events Manager receives live PageView events once consent is accepted.

---

## 7. Rollback Procedure

If any issue arises during production deployment:
1. **Frontend Rollback**: Re-upload the previous working static build backup into `public_html/`.
2. **Backend Rollback**: Revert `bostrobilash_backend/` files and touch `tmp/restart.txt`.
3. **Database Rollback**:
   * MongoDB Atlas continuous snapshot backups can be restored point-in-time from the Atlas console.
   * Alternatively, restore from local BSON dump:
     ```bash
     mongorestore --uri="<MONGODB_ATLAS_URI>" --drop backups/mongodb/atlas_20261126_194057/
     ```
