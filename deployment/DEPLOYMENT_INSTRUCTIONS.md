# Bostrobilash Production Deployment Instructions (EBN Host cPanel)

**Target Hosting**: EBN Host Shared cPanel  
**Server Environment**: LiteSpeed Web Server + CloudLinux Node.js Selector (Node.js 22.23.5)  
**Backend Application Root**: `/home/techyfel/bostro_backend`  
**Frontend Document Root**: Verified document root for `bostrobilash.online` (typically `public_html` or domain root in cPanel Domains)

---

## 1. Checksum Verification

Before uploading, verify your local files match the deployment manifest:

```bash
sha256sum -c SHA256SUMS.txt
```

Current Manifest:
```
9b00d17cb9180b0f85ef891b2955381edb9b620dda507995939b05a86b1a4931  frontend.zip (19.3 MB)
f028bd9c973cd7fdaa21992abecbb0fc95f8c12fda6635e247fdfa99b46ab976  backend.zip (2.6 MB)
```

---

## 2. Backend Deployment Procedure

1. **Stop Node.js Application**:
   - In cPanel, navigate to **Setup Node.js App**.
   - Locate the `bostro_backend` application.
   - Click **Stop Application**.

2. **Upload & Extract**:
   - Open cPanel **File Manager**.
   - Navigate to `/home/techyfel/bostro_backend`.
   - *(Optional backup)* Select all existing files and compress into `backup_backend_timestamp.zip`.
   - Upload `deployment/backend.zip` to `/home/techyfel/bostro_backend`.
   - Right-click `backend.zip` and select **Extract** directly into `/home/techyfel/bostro_backend` (overwrite all files).
   - Delete `backend.zip` after extraction.

3. **Verify Configuration**:
   - Ensure `/home/techyfel/bostro_backend/.env` exists and permissions are set to `0600`.
   - Verify that `/home/techyfel/bostro_backend/.htaccess` exists (handles LiteSpeed anti-stale caching rules and CORS).

4. **Node.js Selector Configuration**:
   - Go to **Setup Node.js App** in cPanel.
   - Set **Node.js version**: `22.x` (or `22.23.5`).
   - Set **Application mode**: `Production`.
   - Set **Application root**: `bostro_backend`.
   - Set **Application URL**: `api.bostrobilash.online` (URL path: leave empty).
   - Set **Application startup file**: `app.js`.
   - Click **Save**.
   - If dependencies were added/changed, click **Run NPM Install** (or verify existing `node_modules` symlink).
   - Click **Start Application** (or **Restart Application**).

5. **Test Backend Endpoints**:
   - `curl -i https://api.bostrobilash.online/api/health` -> HTTP 200 `{"status":"ok","application":"Bostrobilash"}`
   - `curl -i https://api.bostrobilash.online/api/ready` -> HTTP 200 `{"status":"ok","database":{"connected":true,"status":"connected"}}`
   - `curl -i https://api.bostrobilash.online/api/v1/products?limit=2` -> HTTP 200 (Genuine catalog payload with `Cache-Control: private, no-store...`)

---

## 3. Frontend Deployment Procedure

1. **Locate Document Root**:
   - In cPanel, open **Domains** or **Subdomains**.
   - Check the Document Root for `bostrobilash.online` (usually `public_html`).

2. **Upload & Extract**:
   - Open **File Manager** and enter the verified document root.
   - *(Optional backup)* Archive existing files into `backup_frontend_timestamp.zip`.
   - Upload `deployment/frontend.zip`.
   - Extract `frontend.zip` directly into the document root.
   - Delete `frontend.zip` after extraction.

3. **Verify Routing & Caching**:
   - Confirm `.htaccess` is present at the document root (enables SPA routing and hashed asset cache policies).
   - Test storefront in browser: `https://bostrobilash.online`
   - Test client-side routing & page refresh: `https://bostrobilash.online/shop` and `https://bostrobilash.online/admin/login`.
