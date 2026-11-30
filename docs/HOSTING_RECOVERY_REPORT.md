# HOSTING RECOVERY REPORT: PRODUCTION BACKEND STARTUP & CONNECTION POOLING RECOVERY

**Project**: Bostrobilash — বস্ত্রবিলাস  
**Date**: 2026-11-27  
**Host Target**: EBN Host Shared cPanel (LiteSpeed Web Server + CloudLinux Node.js Selector 22.x)  
**Production URLs**:
- Frontend: `https://bostrobilash.online`
- API Base: `https://api.bostrobilash.online/api/v1`
- Health Endpoint: `https://api.bostrobilash.online/api/health`
- Ready Endpoint: `https://api.bostrobilash.online/api/ready`

---

## 1. Executive Summary & Root Cause Analysis

### Identified Root Causes of 30s+ Timeouts & Zero Uptime Spawns:
1. **Startup Inversion**: Previously, `server.listen(PORT)` was called *after* `await connectDB()` and `await initDatabase()`. Under LiteSpeed / Phusion Passenger reverse proxy, incoming HTTP requests route immediately to the spawned process port. Because MongoDB Atlas connection and sequential index building (`model.init()` across 14 models) took longer than Passenger's reverse proxy socket wait timeout (or stalled on DNS/TLS handshakes), Passenger timed out with 30s–60s 504/503 errors and killed the process.
2. **Fatal Exit Loop & Resource Starvation**: Any DB initialization failure or retry exhaustion called `process.exit(1)`. On shared hosting, every web request caused Passenger to spin up a new Node.js instance with 0s uptime, rapidly exceeding CloudLinux `nproc` limits (`fork system call failed: Resource temporarily unavailable`).
3. **Duplicate Database Connection Pools**: `connect-mongo` was configured via `MongoStore.create({ mongoUrl })`, creating a second independent MongoDB connection pool to Atlas alongside Mongoose's pool. This doubled connection overhead, DNS lookups, and TLS handshakes.
4. **IPv6 DNS Resolution Delays**: Without `family: 4` specified in Mongoose connection options, Node.js v22 attempted IPv6 DNS lookups (`AAAA` records) before falling back to IPv4, causing latency spikes and connection timeouts on shared cPanel network interfaces.

---

## 2. Modified Source Files & Architecture Changes

| File | Changes Made |
| :--- | :--- |
| `backend/server.js` | Inverted boot sequence so `server.listen(PORT)` binds immediately. Backgrounds `connectDB()` and `initDatabase()`. Added global process guards (`uncaughtException`, `unhandledRejection`). Loads `.env.production` fallback if `.env` is omitted. |
| `backend/src/config/database.js` | Configured `family: 4`, `maxPoolSize: 5`, `minPoolSize: 0`, `serverSelectionTimeoutMS: 10000`, `connectTimeoutMS: 5000`, `socketTimeoutMS: 10000`, `bufferCommands: false`. Replaced `process.exit(1)` with exponential retry backoff. Exported `getClientPromise()` to share Mongoose's `MongoClient` with `connect-mongo`. |
| `backend/src/config/initDatabase.js` | Skips redundant `model.init()` index synchronization on boot in production unless `AUTO_INIT_INDEXES=true` is set. Added an in-memory guard flag `isInitialized` to eliminate duplicate runs. |
| `backend/src/app.js` | Replaced standalone `MongoStore.create({ mongoUrl })` with `MongoStore.create({ clientPromise: getClientPromise() })`. Added `dbReadinessGuard` middleware providing instant HTTP 503 while database is connecting (preventing 30s request hangs). Added non-blocking `GET /api/health` (HTTP 200) and `GET /api/ready` (HTTP 200 when `readyState === 1`, 503 otherwise). |

---

## 3. MongoDB & Session Storage Settings

```javascript
// Database connection options in backend/src/config/database.js
const options = {
    serverSelectionTimeoutMS: 10000,
    connectTimeoutMS: 5000,
    socketTimeoutMS: 10000,
    maxPoolSize: 5,
    minPoolSize: 0,
    retryReads: false,
    retryWrites: false,
    family: 4,
    autoIndex: process.env.NODE_ENV !== 'production',
    autoCreate: process.env.NODE_ENV !== 'production'
};

// Session storage in backend/src/app.js sharing the single Mongoose connection
const store = MongoStore.create({
    clientPromise: getClientPromise(),
    dbName: 'bostrobilash_prod',
    collectionName: 'sessions',
    ttl: 24 * 60 * 60,
    autoRemove: 'native'
});
```

---

## 4. Verification Results

### Verification 1: Failure Mode / Disconnected Database
- **Startup**: `server.listen()` resolved immediately.
- `GET /api/health`: **HTTP 200 OK** (instant response).
- `GET /api/ready`: **HTTP 503 Service Unavailable** (instant response, reports `connecting`).
- `GET /api/v1/products`: **HTTP 503 Service Unavailable** with JSON message `Database is connecting. Please retry shortly.` (zero hangs, zero crashes).
- **Process stability**: Kept alive, zero uncaught exceptions, zero `process.exit(1)`.

### Verification 2: Connected Mode / Live MongoDB Atlas
- **Startup**: `server.listen()` bound immediately on ephemeral port.
- **Connection**: `MongoDB connected successfully`.
- `GET /api/health`: **HTTP 200 OK** `{"status":"ok","application":"Bostrobilash"}`.
- `GET /api/ready`: **HTTP 200 OK** `{"status":"ok","database":{"connected":true,"status":"connected"}}`.
- `GET /api/v1/products?limit=1`: **HTTP 200 OK** returned active product collection data.

---

## 5. Deployment Artifacts & Hashes

Located in `/media/sharlok-holmes/project18/bostrobilash/website_main/deployment/`:

```
b076db5a8674216190db8040d7dddf1980f131dfc2f90917d9a01b0483c2b1ae  frontend.zip (2.3 MB)
21734b60b30b965c3ed5f77e2e9ad5de4135a8c98978f832aba6e652b57a0d69  backend.zip (2.6 MB)
```

Both archives have been tested and verified for flat structure and zero compression errors.

---

## 6. Manual cPanel Deployment Steps

1. Log in to **cPanel** at EBN Host.
2. Open **File Manager** and navigate to `/home/techyfel/bostro_backend`.
3. Upload `deployment/backend.zip` to `/home/techyfel/bostro_backend`.
4. Extract `backend.zip` directly into `/home/techyfel/bostro_backend` (overwrite all files).
5. Ensure permissions on `/home/techyfel/bostro_backend/.env` are set to `0600`.
6. Open **Setup Node.js App** in cPanel:
   - Node.js version: **22.x**
   - Application mode: **Production**
   - Application root: `bostro_backend`
   - Application startup file: `app.js` (recommended) or `server.js`
   - Click **Run NPM Install** if dependencies changed.
   - Click **Restart Application**.
7. In a browser or curl, verify:
   - `curl -I https://api.bostrobilash.online/api/health` -> `HTTP/2 200`
   - `curl -I https://api.bostrobilash.online/api/ready` -> `HTTP/2 200`
   - `curl -I https://api.bostrobilash.online/api/v1/products` -> `HTTP/2 200`
