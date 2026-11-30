# Bostrobilash Support System (FAQ Chatbot & Admin Live Chat)

## 1. Overview
The Bostrobilash customer support system provides a rule-based FAQ chatbot and real-time administrator live chat within the existing React + Express + MongoDB architecture on EBN Host shared cPanel hosting.

## 2. Architecture & Design Principles
- **No External LLM / AI APIs**: Rule-based matching engine supporting Bengali, English, and Banglish (phonetic Latin Bengali).
- **No WebSockets or Redis**: Resilient incremental HTTP polling with timestamp cursors and exponential backoff.
- **Shared cPanel & Passenger Compatibility**: Fully stateless memory footprint, persistent data stored exclusively in MongoDB.
- **Guest Session Security**: Storefront visitors receive cryptographically generated session tokens stored in secure cookies and hashed via SHA-256 (`guestSessionHash`), preventing IDOR attacks.

## 3. Database Models
- `ChatConversation`: Tracks guest session hash, customer metadata, mode (`bot`, `human`), status (`waiting`, `active`, `resolved`), unread counters (`unreadAdminCount`, `unreadCustomerCount`), and timestamps.
- `ChatMessage`: Stores messages, sender types (`customer`, `bot`, `admin`, `system`), message types, FAQ references, and deduplication IDs (`clientMessageId`).
- `ChatFAQ`: Configurable FAQs with bilingual questions/answers, keywords array, category, display priority, and quick reply visibility.
- `ChatSettings`: Global chat toggles (bot enabled, human support enabled, admin presence heartbeat timestamp, custom welcome/offline messages, WhatsApp URL).

## 4. Endpoints

### Customer Endpoints (`/api/v1/chat`)
- `GET /config`: Returns active FAQs, quick reply items, and real-time online status.
- `POST /session`: Initializes or restores guest conversation session.
- `GET /messages`: Cursor-based polling for incremental messages (`?since=ISO_DATE`).
- `POST /messages`: Posts customer message, triggers rule-based FAQ match or notifies admin.
- `POST /handover`: Transfers conversation mode to human support queue.
- `POST /read`: Clears unread counter for the customer.

### Admin Endpoints (`/api/v1/admin/chat`)
- `GET /unread-summary`: Returns global unread and waiting conversation counts for sidebar badge.
- `POST /presence`: Heartbeat updating `lastAdminActiveAt` and setting online availability.
- `GET /conversations`: Paginated list of conversations with filter (`all`, `waiting`, `active`, `resolved`) and search.
- `GET /conversations/:id/messages`: Retrieves message history for selected conversation.
- `POST /conversations/:id/reply`: Admin replies to customer and updates conversation status.
- `PATCH /conversations/:id/status`: Resolves or reopens conversation.
- `POST /conversations/:id/read`: Marks admin unread count as zero.
- `GET /faqs`, `POST /faqs`, `PUT /faqs/:id`, `DELETE /faqs/:id`: Full FAQ CRUD operations.
- `GET /settings`, `PUT /settings`: Updates chat system configuration.

## 5. Polling Intervals
- Customer chat open: 3s
- Customer chat minimized: 20s
- Admin inbox active: 3.5s
- Admin sidebar check: 15s
- Inactive browser tab (`document.hidden`): 30s-60s
