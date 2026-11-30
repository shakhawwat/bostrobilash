# Bostrobilash (বস্ত্রবিলাস) — Dynamic Multi-Courier Management System Plan

## 1. Executive Summary & Objective

The Bostrobilash Multi-Courier Management module provides a dynamic, unified logistics subsystem inside the administrative control panel. The system empowers administrators to:
- Connect and manage multiple merchant courier accounts across any Bangladesh logistics provider.
- Dynamically render provider-specific credentials, OAuth configurations, and pickup warehouse locations.
- Verify connections with live non-destructive API requests.
- Dispatch single orders or bulk batches with duplicate-dispatch protection.
- Monitor real-time parcel tracking and synchronize delivery milestones.
- Reconcile Cash on Delivery (COD) payouts against double-entry accounting records.

---

## 2. Architectural Subsystem Layout

```text
backend/src/integrations/courier/
├── courier.registry.js         # Central definition of 10 Bangladesh providers & field schemas
├── courier.security.js         # AES-256-GCM authenticated encryption & credential masking
├── courier.status.js           # Status normalization across providers
├── courier.service.js          # Central service orchestrator (dispatch, sync, stats)
└── providers/
    ├── base.provider.js        # Base adapter interface with bounded HTTP requests
    ├── pathao.provider.js      # Official Pathao Merchant API (OAuth2, Stores, Booking)
    ├── steadfast.provider.js   # Official Steadfast Merchant API (API-Key, Balance, Booking)
    ├── redx.provider.js        # REDX Delivery (Bearer token, Parcels)
    ├── ecourier.provider.js    # eCourier API (Custom headers, Booking)
    ├── paperfly.provider.js    # Paperfly Private Limited & CarryBee
    └── manual.provider.js      # Sundarban, SA Paribahan, Delivery Tiger & Custom Couriers
```

---

## 3. Database Architecture & Collections

### A. `courierintegrations` (CourierIntegration)
Stores configured merchant courier accounts:
- `provider`: Provider identifier (e.g., `pathao`, `steadfast`, `custom`).
- `accountName`: Administrator-assigned display label (e.g., "Pathao Main Hub").
- `environment`: `'production'` or `'sandbox'`.
- `credentialsEncrypted`: `{ iv, tag, ciphertext }` via AES-256-GCM.
- `tokensEncrypted`: `{ iv, tag, ciphertext }` for OAuth2 tokens & refresh tokens.
- `settings`: Provider settings (e.g., `defaultStoreId`, `defaultDeliveryType`, `defaultItemType`).
- `connectionStatus`: `'connected'`, `'failed'`, `'disconnected'`, `'pending'`.
- `isActive`: Boolean flag for enabling/disabling without losing history.
- `isDefault`: Indicates the primary courier used for 1-click dispatch.
- `metadata`: Cached store lists, verified balances, and last test timestamps.

### B. `couriershipments` (CourierShipment)
Records each parcel dispatched through any courier:
- `orderId`: Reference to internal `Order`.
- `orderNumber`: Human-readable order identifier (e.g., `ORD-20261125-1001`).
- `courierIntegrationId`: Reference to the `CourierIntegration` account.
- `consignmentId`: Provider consignment code.
- `trackingCode`: Tracking number or barcode reference.
- `trackingUrl`: Public customer or merchant parcel tracking URL.
- `internalStatus`: Normalized status (`draft`, `pending_dispatch`, `dispatched`, `in_transit`, `delivered`, `partially_delivered`, `returned`, `cancelled`, `failed`).
- `providerStatus`: Original un-normalized status string from the courier.
- `parcelWeight`: Weight in kilograms.
- `codAmount`: Outstanding cash-on-delivery collection amount in BDT.
- `courierCharge`: Delivery fee charged by courier.
- `settlementStatus`: `'unsettled'` vs `'settled'`.
- `statusHistory`: Timestamped log of status transitions.

### C. `courierevents` (CourierEvent)
Tamper-evident audit log for logistics operations:
- Records connection tests, single and bulk bookings, sync operations, and errors.
- Captures operator ID, client IP address, and payload timestamps.

---

## 4. Security & Credential Encryption (AES-256-GCM)

- **Dedicated Key**: Dedicated `COURIER_ENCRYPTION_KEY` (32 bytes / 256 bits hex).
- **Authenticated Encryption**: Uses AES-256-GCM with a unique 96-bit (12-byte) initialization vector (IV) per record.
- **At-Rest Protection**: Plaintext API keys, passwords, client secrets, and access tokens are never saved directly to the database.
- **Zero-Exposure Policy**: Credentials are stripped and masked with `••••••••` before any API response is sent to the frontend.
- **RBAC Protected**: All courier configuration endpoints require `delivery.view`, `delivery.create`, or `delivery.edit` permissions.

---

## 5. Dispatch Safety & Duplicate Prevention

1. **Pre-Dispatch Checks**:
   - Verification that the order is not in a terminal state (`cancelled`, `returned`).
   - Strict check in `couriershipments` to prevent duplicate dispatches of the same order.
   - Verification that the target courier account is active.
2. **Post-Dispatch Synchronization**:
   - Order status automatically updates to `shipped`.
   - Courier consignment details are linked into `order.courier`.
   - Audit trail is logged into `courierevents`.

---

## 6. Double-Entry COD Settlement Integration

- Unsettled delivered shipments contribute to **COD Receivables** on the dashboard.
- Direct link to `CODSettlement` double-entry accounting in `Accounting.js`:
  - Customer payable collected by courier is debited from `courier_receivable` account.
  - Courier operating charge, COD percentage fee, and return fees are expensed.
  - Net settled cash is deposited into the selected bank/cash financial account.
  - No delivered order is automatically treated as cash until the courier payout is verified.

---

## 7. Shared Hosting & cPanel Compatibility

- Implemented using native Node.js 22 APIs (native `fetch`, built-in `crypto`).
- Zero extra external dependencies installed.
- Bounded HTTP timeouts (8000ms) with `AbortController` prevent hung processes under Passenger / LiteSpeed.
- On-demand synchronization eliminates the need for persistent background daemons or Redis workers.
