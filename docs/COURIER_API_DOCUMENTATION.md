# Bostrobilash (বস্ত্রবিলাস) — Courier API Integration & Verification Documentation

This document specifies verified merchant API contracts, authentication mechanisms, endpoints, and payload schemas for Bangladesh courier providers integrated into Bostrobilash.

---

## 1. Pathao Courier (Official Aladdin Merchant API)

### A. Authentication (OAuth2)
- **Production Host**: `https://api.pathao.com`
- **Sandbox Host**: `https://api-hermes.pathao.com`
- **Token Issue Endpoint**: `POST /aladdin/api/v1/issue-token`
  - **Headers**: `Content-Type: application/json`
  - **Payload**:
    ```json
    {
      "client_id": "YOUR_CLIENT_ID",
      "client_secret": "YOUR_CLIENT_SECRET",
      "username": "merchant@domain.com",
      "password": "YOUR_PASSWORD",
      "grant_type": "password"
    }
    ```
  - **Response**:
    ```json
    {
      "token_type": "Bearer",
      "expires_in": 2592000,
      "access_token": "eyJ0eXAiOi...",
      "refresh_token": "def50200..."
    }
    ```

- **Token Refresh**: `POST /aladdin/api/v1/issue-token`
  - **Payload**:
    ```json
    {
      "client_id": "YOUR_CLIENT_ID",
      "client_secret": "YOUR_CLIENT_SECRET",
      "refresh_token": "YOUR_REFRESH_TOKEN",
      "grant_type": "refresh_token"
    }
    ```

### B. Merchant Stores
- **Get Stores**: `GET /aladdin/api/v1/merchant/stores`
  - **Headers**: `Authorization: Bearer <access_token>`
  - **Response**: `{ "data": { "data": [ { "store_id": 101, "store_name": "Main Warehouse", "store_address": "Dhaka", "is_active": 1 } ] } }`
- **Create Store**: `POST /aladdin/api/v1/merchant/stores`
  - **Payload**: `{ "name", "contact_name", "contact_number", "secondary_contact", "address", "city_id", "zone_id", "area_id" }`

### C. Geography & Coverage
- **Cities**: `GET /aladdin/api/v1/countries/1/city-list`
- **Zones**: `GET /aladdin/api/v1/cities/{city_id}/zone-list`
- **Areas**: `GET /aladdin/api/v1/zones/{zone_id}/area-list`

### D. Price Plan Calculation
- **Calculate Rate**: `POST /aladdin/api/v1/merchant/price-plan`
  - **Payload**: `{ "store_id": 101, "item_type": 2, "delivery_type": 48, "item_weight": 0.5, "recipient_city": 1, "recipient_zone": 1 }`

### E. Order Creation & Booking
- **Create Single Order**: `POST /aladdin/api/v1/orders`
  - **Payload**:
    ```json
    {
      "store_id": 101,
      "merchant_order_id": "ORD-20261125-1001",
      "recipient_name": "Customer Name",
      "recipient_phone": "01712345678",
      "recipient_address": "House 1, Road 2, Dhanmondi, Dhaka",
      "recipient_city": 1,
      "recipient_zone": 1,
      "recipient_area": 12,
      "delivery_type": 48,
      "item_type": 2,
      "special_instruction": "Call before delivery",
      "item_quantity": 1,
      "item_weight": 0.5,
      "amount_to_collect": 2580,
      "item_description": "Apparel"
    }
    ```
  - **Response**: `{ "data": { "consignment_id": "PT12345678", "delivery_fee": 80 } }`
- **Bulk Orders**: `POST /aladdin/api/v1/orders/bulk` (`{ "orders": [ ... ] }`)
- **Get Order Short Info**: `GET /aladdin/api/v1/orders/{consignment_id}/info`

---

## 2. Steadfast Courier (Merchant REST API)

### A. Authentication & Host
- **Host**: `https://portal.steadfast.com.bd/api/v1`
- **Headers**:
  ```http
  Api-Key: YOUR_STEADFAST_API_KEY
  Secret-Key: YOUR_STEADFAST_SECRET_KEY
  Content-Type: application/json
  ```

### B. Balance Check & Connection Test
- **Endpoint**: `GET /get_balance`
- **Response**:
  ```json
  {
    "status": 200,
    "current_balance": 15400.00
  }
  ```

### C. Order Booking
- **Single Parcel Booking**: `POST /create_order`
  - **Payload**:
    ```json
    {
      "invoice": "ORD-20261125-1002",
      "recipient_name": "Customer Name",
      "recipient_phone": "01812345678",
      "recipient_address": "House 10, Road 5, Uttara, Dhaka",
      "cod_amount": 1850,
      "note": "Handle with care - Bostrobilash"
    }
    ```
  - **Response**:
    ```json
    {
      "status": 200,
      "consignment": {
        "consignment_id": 492019,
        "invoice": "ORD-20261125-1002",
        "tracking_code": "STDF492019",
        "status": "in_review"
      }
    }
    ```
- **Bulk Order Booking**: `POST /create_order/bulk-order`
  - **Payload**: `{ "data": [ { "invoice", "recipient_name", "recipient_phone", "recipient_address", "cod_amount", "note" } ] }`

### D. Tracking & Status Inquiries
- **By Consignment ID**: `GET /status_by_cid/{consignment_id}`
- **By Invoice**: `GET /status_by_invoice/{invoice}`
- **By Tracking Code**: `GET /status_by_trackingcode/{tracking_code}`

---

## 3. REDX Delivery

- **Host**: `https://openapi.redx.com.bd/v1.0.0-beta` (Sandbox: `https://sandbox.redx.com.bd/v1.0.0-beta`)
- **Authentication**: `Authorization: Bearer <access_token>`
- **Test Connection**: `GET /locations/divisions`
- **Book Parcel**: `POST /parcels`
  - Payload: `{ customer_name, customer_phone, delivery_area, customer_address, merchant_invoice_id, cash_collection_amount, parcel_weight, instruction, value }`
  - Returns `tracking_id`

---

## 4. eCourier

- **Host**: `https://backoffice.ecourier.com.bd/api`
- **Headers**:
  ```http
  API-KEY: YOUR_API_KEY
  API-SECRET: YOUR_API_SECRET
  USER-ID: YOUR_USER_ID
  Content-Type: application/json
  ```
- **Test Connection**: `POST /city-list`
- **Book Parcel**: `POST /order-place`
  - Returns `ecr` tracking number.

---

## 5. Paperfly & CarryBee

- **Paperfly**: `https://api.paperfly.com.bd` (Credentials: Username, Password, API Key)
- **CarryBee**: `https://api.carrybee.com` (Credentials: API Key / Bearer Token)

---

## 6. Manual & Branch Couriers (Direct API Pending)

- **Sundarban Courier Service**: Branch counter deposit with manual CN / Waybill number.
- **SA Paribahan**: Branch-based conditional booking with manual consignment reference.
- **Delivery Tiger**: Manual merchant booking.
- **Custom / Private Courier**: In-house delivery riders with configurable phone numbers, URL tracking templates (`https://track.example.com/track?id={{tracking_number}}`), standard shipping charges, and operational notes.

---

## 7. Status Normalization Matrix

| Provider Status (Raw) | Bostrobilash Internal Status | Meaning |
|---|---|---|
| `order_created`, `in_review`, `pickup_pending`, `order_placed` | `dispatched` | Handed over to courier; waiting for warehouse pickup |
| `picked`, `in_transit`, `out_for_delivery` | `in_transit` | Parcel moving through courier distribution hubs |
| `delivered`, `delivered_approval_pending` | `delivered` | Successfully delivered to customer; ready for COD reconciliation |
| `partial_delivered` | `partially_delivered` | Customer accepted partial items |
| `returned`, `return_received_by_merchant` | `returned` | Parcel returned to store warehouse |
| `cancelled` | `cancelled` | Booking cancelled before delivery |
