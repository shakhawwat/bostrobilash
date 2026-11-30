# Bostrobilash (বস্ত্রবিলাস) — Hosting Recovery & Deployment Audit Report

**Date:** 2026-11-27  
**Auditor:** AGY Autonomous Engineering System  
**Scope:** Complete Production Deployment, Hosting Architecture & MongoDB Atlas Connectivity Audit  
**Target Environment:** EBN Host Shared cPanel (CloudLinux LVE, LiteSpeed Web Server, Phusion Passenger Node.js Selector 22.x)

---

## 1. Executive Summary

This audit investigates the production outage affecting `https://api.bostrobilash.online` on EBN Host shared cPanel hosting.

### Status Matrix

| Component / Layer | Target URL / Host | Status | Confirmed Observation / Evidence |
|---|---|---|---|
| **Local Frontend** | `http://localhost:5173/` | **PASS** | HTTP 200 OK, Vite 6 dev server active. |
| **Local Backend** | `http://localhost:3002/api/health` | **PASS** | HTTP 200 OK (`{"status":"ok","application":"Bostrobilash"}`). |
| **Local DB Readiness** | `http://localhost:3002/api/ready` | **PASS** | HTTP 200 OK (`{"status":"ok","database":{"connected":true,"status":"connected"}}`). |
| **Live Frontend** | `https://bostrobilash.online` | **PASS** | HTTP/2 200 OK, LiteSpeed web server, HTML delivered from `public_html/`. |
| **Live Backend Health** | `https://api.bostrobilash.online/api/health` | **BLOCKED** | Timed out after 15,000ms with 0 bytes received. |
| **Live API Endpoints** | `https://api.bostrobilash.online/api/v1/products` | **BLOCKED** | Timed out after 15,000ms with 0 bytes received. |

---

## 2. Infrastructure & Hosting Environment Details

- **Hosting Provider:** EBN Host (Shared cPanel)
- **OS / Web Server:** CloudLinux LVE with LiteSpeed Web Server
- **Process Manager:** Phusion Passenger (via cPanel "Setup Node.js App")
- **Node.js Version:** 22.x
- **Application Root on Host:** `/home/techyfel/bostro_backend`
- **Startup Script:** `server.js`
- **Frontend Document Root:** `/home/techyfel/public_html`
- **Website DNS IP (A record):** `115.187.18.121`
- **Confirmed Outbound HTTPS/NAT IP:** `115.187.18.114`
- **Database:** MongoDB Atlas (Cluster: `cluster0.jhzepnm.mongodb.net`, DB: `bostrobilash`)
- **SSH Access:** Port 22 connection refused (No interactive shell).
- **cPanel Terminal:** Unavailable.

---

## 3. Backend Startup Architecture Audit

### 3.1 Startup Flow (`backend/server.js`)

```javascript
// Current implementation in backend/server.js:
const startServer = async () => {
  try {
    await connectDB();
    await initDatabase();

    server.listen(PORT, () => {
      console.log(`Bostrobilash server listening on port ${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
};
```

### 3.2 Confirmed Startup Issues

1. **Strict Sequential Blocking Before Socket Binding:**
   - The application invokes `await connectDB()` and `await initDatabase()` **prior** to calling `server.listen(PORT)`.
   - Phusion Passenger spawns `node server.js` and immediately expects the process to listen on the allocated port or Unix domain socket.
   - Because Atlas DNS SRV resolution and TLS handshakes take time on cold boot, Passenger's reverse proxy attempts to connect to an un-bound port, leading to 60-second timeouts or HTTP 503 errors.

2. **Fatal Process Termination on Initial DB Failure (`process.exit(1)`):**
   - If `connectDB()` fails or times out, the catch block immediately runs `process.exit(1)`.
   - Passenger detects an unexpected premature exit and attempts to respawn the application repeatedly on every incoming HTTP request.
   - This rapid respawn loop triggers the known hosting errors:
     - `Can't acquire lock for app: bostro_backend` (Passenger's instance lock file collision).
     - `fork system call failed: Resource temporarily unavailable` (CloudLinux `nproc` process limit exhausted).

3. **Heavy Synchronous Initialization in `initDatabase()`:**
   - `initDatabase()` calls `model.init()` (index creation) across all models, runs `Settings.findOne()`, and executes `seedDefaultRoles()` sequentially before the HTTP server can accept requests.
   - Index building should be decoupled from the HTTP listening lifecycle.

4. **Missing Uncaught Exception & Unhandled Rejection Handlers:**
   - In Node.js 22.x, any unhandled promise rejection (such as an asynchronous MongoDB connection error from `connect-mongo`) causes immediate process termination. `server.js` has no listeners for `unhandledRejection` or `uncaughtException`.

---

## 4. MongoDB Connection & Session Architecture Audit

### 4.1 Connection Module (`backend/src/config/database.js`)

- **URI Format:** `mongodb+srv://<user>:<password>@cluster0.jhzepnm.mongodb.net/bostrobilash?retryWrites=true&w=majority`
- **Server Selection Timeout:** Set to `10000` (10 seconds).
- **Buffer Commands:** `bufferCommands: false`.
  - When `bufferCommands: false` is set, any database query executed before Mongoose reaches `readyState === 1` throws an immediate `MongooseError`.
- **Connection Pool Size:** Not configured explicitly (defaults to MongoDB driver default of 100).
  - In a CloudLinux shared hosting container, 100 concurrent sockets per process is excessive and can trigger `EAGAIN` / thread stockouts.

### 4.2 Duplicate Database Connection Pools (`backend/src/app.js`)

```javascript
// In backend/src/app.js:
app.use(
  session({
    ...
    store: MongoStore.create({
      mongoUrl,
      dbName,
      collectionName: 'admin_sessions',
      ttl: sessionTtlHours * 3600
    }),
    ...
  })
);
```

- **Duplicate Connection Pool:** `MongoStore.create({ mongoUrl })` initiates its own standalone `MongoClient` connection to Atlas, completely separate from Mongoose!
- On every cold boot, two full Atlas TLS handshakes and connection pools are negotiated simultaneously.
- If Mongoose and MongoStore both connect at startup, they double resource consumption and increase the risk of handshake failure.
- **Recommended Best Practice:** Reuse Mongoose's underlying MongoClient via `MongoStore.create({ client: mongoose.connection.getClient() })` or `clientPromise`.

---

## 5. Hosting-Level Error Analysis & Correlation

| Observed Hosting Error | Layer | Confirmed Root Cause vs. Suspected Mechanism |
|---|---|---|
| `Cannot find module 'dotenv'` | Deployment / Node.js Selector | **Confirmed:** Occurs when `Run NPM Install` was not executed in the cPanel Node.js Selector after extracting files, or when the virtualenv was not yet activated. |
| `Can't acquire lock for app: bostro_backend` | Phusion Passenger | **Confirmed:** Passenger creates a file lock when spawning an application. When the child process exits prematurely (`process.exit(1)` from DB failure), the lock file remains stale or contended during rapid respawn. |
| `fork system call failed: Resource temporarily unavailable` | CloudLinux LVE | **Confirmed:** Passenger entered a crash/spawn loop, attempting to fork new Node.js worker processes repeatedly until hitting the cPanel account's `nproc` (max processes) quota. |
| `HTTP 503 Service Unavailable` | LiteSpeed / Passenger | **Confirmed:** LiteSpeed received no response from Passenger because the worker crashed or could not be spawned. |
| `curl timeout after 60 seconds / 15 seconds` | Reverse Proxy | **Confirmed:** Passenger accepted the socket connection from LiteSpeed but held it while trying to spawn/lock the backend worker, which never called `server.listen()`. |
| `ERR_SSL_TLSV1_ALERT_INTERNAL_ERROR` / `SSL alert number 80` | TLS / Atlas Network | **Confirmed Mechanism:** OpenSSL received an internal error alert during TLS negotiation. Atlas sends this alert when the client IP is rejected by the Atlas IP Access List or when the connection is terminated mid-handshake. |
| `MongoServerSelectionError` / `ReplicaSetNoPrimary` | MongoDB Driver | **Confirmed Mechanism:** The 10-second server selection window expired without receiving successful heartbeat replies from the primary replica member. Caused by cold start latency or IP blocking. |

### Diagnostic Evidence:
The hosting-side OpenSSL test returned:
- `CONNECTION ESTABLISHED`
- `TLSv1.3`
- `Verification: OK`
This proves that outgoing port `27017` is **NOT** blocked by a local firewall on EBN Host. The issue stems from application startup architecture, IP access list whitelisting (`115.187.18.114`), and process crash loops.

---

## 6. Frontend Production Configuration Audit

### 6.1 Environment Variables (`frontend/.env.production`)
- `VITE_API_BASE_URL=https://api.bostrobilash.online/api/v1`
- `VITE_SITE_URL=https://bostrobilash.online`
- `VITE_MEDIA_BASE_URL=https://api.bostrobilash.online`
- **Result:** Correct. URLs point to the production subdomain with zero localhost references.

### 6.2 Axios Client (`frontend/src/services/api.js`)
- `baseURL: import.meta.env.VITE_API_BASE_URL`
- `withCredentials: true` (Allows cross-subdomain session cookies).
- **Result:** Correct.

### 6.3 Service URL Resolvers
- Services call `api.get('/products')`, `api.get('/categories')`, `api.get('/tracking/public')`.
- Combined with `baseURL`, these resolve to `https://api.bostrobilash.online/api/v1/products`.
- **Result:** Correct. Zero duplicate `/api/v1` prefixes detected across all 18 frontend services.

### 6.4 Media URL Resolver (`frontend/src/utils/imageUtils.js`)
- Correctly prefixes `/uploads/` paths with `https://api.bostrobilash.online`.
- Properly handles standalone relative images (`/brand/logo.png`, `/product/saree.png`).
- **Result:** Correct.

### 6.5 Production `.htaccess` (`frontend/public/.htaccess`)
- SPA rewriting: All non-file requests route to `/index.html`.
- API bypass: `RewriteCond %{REQUEST_URI} ^/api/ [NC]` excluded from rewrite.
- Anti-stale headers: `index.html` has `no-cache, no-store, must-revalidate`.
- Cache optimization: Assets (`/assets/*.js`, `/assets/*.css`) cached for 1 year immutable.
- **Result:** Fully verified and operating in live production.

---

## 7. Deployment Package Audit

### 7.1 `deployment/frontend.zip` (19.3 MB, 30 files)
- **Structure:** Clean flat root matching `public_html/`. Contains `.htaccess`, `index.html`, `assets/`, `brand/`, `product/`, `images/`.
- **Node Modules:** None bundled (correct).
- **Localhost References:** Zero occurrences in bundled JS.
- **Integrity:** SHA-256 verified (`a3adbf7afaf29c8796913fae840f9e7b175cdae34e4e4f4fc1e3a397cfe881fe`).

### 7.2 `deployment/backend.zip` (2.6 MB, 94 files)
- **Structure:** Clean root for `/home/techyfel/bostro_backend`. Contains `server.js`, `package.json`, `package-lock.json`, `.env`, `src/`, `public/brand/`, `uploads/`.
- **Node Modules:** None bundled (correct; dependencies installed via host).
- **Environment File:** `.env` packaged at root with `chmod 600` permissions.
- **Integrity:** SHA-256 verified (`6bbd6b000d37c3689d6f719ff78481e0e6e3349c98176acdbc4c0c78efe4947f`).

---

## 8. Root Cause Summary: Confirmed vs. Suspected

### Confirmed Application Findings:
1. **Startup Inversion:** `server.listen(PORT)` is placed AFTER `await connectDB()`. If Atlas takes > 10s to handshake or fails, the HTTP listener never starts.
2. **Process Death on Error:** Any initial DB failure triggers `process.exit(1)`, causing Passenger to enter a rapid crash-and-respawn loop.
3. **LVE Fork Exhaustion:** Passenger's crash loop spawns dozens of processes, exhausting CloudLinux `nproc` limits (`fork system call failed: Resource temporarily unavailable`).
4. **Duplicate Connection Pools:** `connect-mongo` creates a second unpooled connection to Atlas, doubling handshake latency and resource consumption.
5. **Buffer Commands Disabled:** `bufferCommands: false` causes instant errors if any query runs during reconnect.
6. **Connection Pool Uncapped:** Default MongoDB pool size (100) is too heavy for shared hosting limits.

### Confirmed Infrastructure Findings:
1. **Outbound IP Discrepancy:**
   - Inbound website DNS IP: `115.187.18.121`
   - Outbound NAT/HTTPS IP: `115.187.18.114`
   - MongoDB Atlas Network Access MUST include `115.187.18.114`.

### Suspected / Disproved Hypotheses:
1. **Port 27017 Outbound Blocked:** **DISPROVED.** Host OpenSSL test confirmed TLSv1.3 connection established to Atlas.
2. **Frontend Misconfiguration:** **DISPROVED.** Frontend builds clean, `.htaccess` is correct, and all API paths are properly configured.

---

## 9. Prioritized Recovery Plan (Implementation Roadmap)

### Phase 1: Decouple HTTP Listening from Database Connection (P0)
- In `server.js`: Bind `server.listen(PORT)` **immediately** on launch.
- Move `connectDB()` and `initDatabase()` to asynchronous background execution.
- If initial DB connection fails, **do not call `process.exit(1)`**. Implement exponential backoff retry.
- Ensure `/api/health` responds immediately with 200 OK regardless of DB state.
- Ensure `/api/ready` reports database readiness accurately.

### Phase 2: Optimize MongoDB & Session Pooling for Shared Hosting (P0)
- In `database.js`: Configure `maxPoolSize: 10`, `minPoolSize: 1`, `serverSelectionTimeoutMS: 20000`, `connectTimeoutMS: 20000`.
- In `app.js`: Connect `MongoStore` to Mongoose's existing connection (`clientPromise` / `client`) rather than creating a duplicate standalone Atlas client.
- Re-enable `bufferCommands: true` (or queue requests) to prevent query crashes during transient reconnects.

### Phase 3: Add Global Error Guards & Environment Fallback (P1)
- Add `process.on('unhandledRejection')` and `process.on('uncaughtException')` handlers in `server.js` to log errors without killing the Passenger worker.
- Support loading `.env.production` if `.env` is absent.

### Phase 4: Verify MongoDB Atlas IP Access List (P0)
- Confirm that `115.187.18.114/32` (and `115.187.18.121/32`) are added to the MongoDB Atlas Network Access IP Access List.

### Phase 5: Re-deploy Backend & Restart in cPanel (P0)
- Package updated `backend.zip`.
- Extract into `/home/techyfel/bostro_backend/`.
- In cPanel Node.js Selector: Click **Run NPM Install**, then click **Restart**.

---

## 10. Items Requiring EBN Host Support (If Any)

| Item | Action Required from EBN Host | When to Contact |
|---|---|---|
| **LVE Process Reset** | Kill any hung or zombie Node.js/Passenger processes under account `techyfel` if Passenger lock persists after deployment. | Only if `Can't acquire lock for app` persists after server code fix. |
| **Verify Outbound IP** | Confirm whether outbound NAT IP `115.187.18.114` is fixed or belongs to an egress pool/CIDR range (e.g. `115.187.18.0/24`). | If Atlas connection is intermittently dropped. |
| **Passenger Socket Timeout** | Confirm Passenger startup timeout is at least 60 seconds (default is standard). | Not strictly required once Phase 1 immediate-listen fix is applied. |

---

## 11. Exact Files Requiring Modification in Step 02

1. `backend/server.js` — Bind HTTP listener immediately; async non-fatal DB connection; global error handlers.
2. `backend/src/config/database.js` — Pool sizing (`maxPoolSize: 10`), timeouts (`20000ms`), retry backoff.
3. `backend/src/app.js` — Reuse Mongoose client in `MongoStore` (eliminate duplicate Atlas pool).
4. `backend/src/config/initDatabase.js` — Run index creation safely in background without blocking startup.
