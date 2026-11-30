<div align="center">

# বস্ত্রবিলাস | BOSTROBILASH

### Full-Stack E-Commerce & Business Management System

**আভিজাত্যের প্রতিটি বুনন**
www.bostrobilash.online

A comprehensive, single-vendor fashion e-commerce and business management platform designed for the Bangladesh retail market.

[![Website](https://img.shields.io/badge/Website-bostrobilash.online-650D23?style=for-the-badge&logo=googlechrome&logoColor=white)](https://bostrobilash.online)
[![GitHub](https://img.shields.io/badge/GitHub-Bostrobilash-181717?style=for-the-badge&logo=github)](https://github.com/shakhawwat/bostrobilash)

<br/>

![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite&logoColor=white)
![Bootstrap](https://img.shields.io/badge/Bootstrap-5-7952B3?style=flat-square&logo=bootstrap&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-22-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express.js-4-000000?style=flat-square&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?style=flat-square&logo=mongodb&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6+-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![cPanel](https://img.shields.io/badge/cPanel-Hosting-FF6C2C?style=flat-square&logo=cpanel&logoColor=white)

</div>

---

## Table of Contents

- [Overview](#overview)
- [Live Application](#live-application)
- [Key Features](#key-features)
- [Customer Storefront](#customer-storefront)
- [Administration Panel](#administration-panel)
- [Sales and Order Management](#sales-and-order-management)
- [Inventory and Purchase Management](#inventory-and-purchase-management)
- [Accounting and Financial Management](#accounting-and-financial-management)
- [Delivery and Courier Management](#delivery-and-courier-management)
- [Customer Support](#customer-support)
- [Marketing and Analytics](#marketing-and-analytics)
- [Role-Based Access Control](#role-based-access-control)
- [System Architecture](#system-architecture)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Database Architecture](#database-architecture)
- [Installation and Setup](#installation-and-setup)
- [Environment Configuration](#environment-configuration)
- [Application Commands](#application-commands)
- [API Reference](#api-reference)
- [Production Deployment](#production-deployment)
- [Security](#security)
- [Backup and Recovery](#backup-and-recovery)
- [Testing and Verification](#testing-and-verification)
- [Developer](#developer)
- [Contact](#contact)

---

## Overview

**Bostrobilash (বস্ত্রবিলাস)** is a full-stack fashion e-commerce and retail business management platform that combines an online shopping experience with centralized administrative and operational management.

The platform enables clothing retailers to manage their entire business from a single application, including product catalogs, customer orders, inventory, purchases, invoices, accounting, courier operations, customer support, promotional campaigns, and website content.

Bostrobilash is specifically designed for the Bangladesh retail ecosystem, offering bilingual Bengali and English support, Cash on Delivery checkout, local delivery management, and a responsive mobile-first shopping experience.

The system follows a modular frontend and backend architecture with MongoDB-based data persistence and a RESTful API.

### Core Business Objectives

- Provide a modern and accessible online clothing store.
- Centralize retail business operations.
- Simplify product and inventory management.
- Enable seamless guest checkout.
- Manage Cash on Delivery orders efficiently.
- Maintain organized sales and financial records.
- Support secure administrative operations.
- Improve customer engagement and marketing visibility.

---

## Live Application

| Service | URL |
|---------|-----|
| Customer Storefront | [bostrobilash.online](https://bostrobilash.online) |
| Administration Panel | [Admin Dashboard](https://bostrobilash.online/admin) |
| Administrator Login | [Admin Login](https://bostrobilash.online/admin/login) |
| REST API | [API Server](https://api.bostrobilash.online/api/v1) |
| API Health | [Health Endpoint](https://api.bostrobilash.online/api/health) |
| Database Readiness | [Readiness Endpoint](https://api.bostrobilash.online/api/ready) |
| Source Code | [GitHub Repository](https://github.com/shakhawwat/bostrobilash) |

---

## Key Features

| Module | Capabilities |
|--------|--------------|
| E-Commerce | Product browsing, filtering, shopping bag and checkout |
| Product Management | Products, categories, variants and pricing |
| Inventory | Stock management and inventory movement history |
| Sales | Customer orders and manual sales invoices |
| Purchases | Supplier and purchase management |
| Accounting | Financial accounts, journal entries and expenses |
| Delivery | Delivery zones, courier tracking and COD settlements |
| Customer Support | Customer conversations, FAQ and live chat |
| Marketing | Coupons, reviews, Meta Pixel and tracking |
| Website Management | Hero banners, content pages and store settings |
| Administration | Business dashboard and administrative controls |
| Security | Session authentication, RBAC and audit logging |
| Localization | Bengali and English language support |
| Reporting | Business, sales, inventory and financial reports |

---

## Customer Storefront

The storefront provides a premium fashion shopping experience optimized for desktop, tablet and mobile devices.

### Shopping Experience

- Responsive e-commerce homepage.
- Dynamic hero banners and promotional sliders.
- Category-based product navigation.
- Product search, sorting and filtering.
- New arrivals and featured product collections.
- Special offer product carousels.
- Product image galleries.
- Image zoom and lightbox previews.
- Product size and color selection.
- Product stock availability.
- Regular and discounted pricing.
- Shopping bag management.
- Wishlist functionality.
- Quick purchase and Buy Now workflow.
- Guest checkout.
- Order confirmation.
- Customer order tracking.
- Printable and downloadable order memos.

### User Interface

- Premium dark storefront design.
- Traditional Bengali embroidery-inspired background.
- Responsive product cards.
- Sticky desktop navigation.
- Mobile-friendly navigation.
- Expandable product search.
- Product image lazy loading.
- Interactive buttons and animations.
- Bengali typography using Hind Siliguri.
- Dynamic Bengali and English language switching.

### Customer Account Policy

Bostrobilash uses a guest-checkout architecture.

Customers are not required to create an account, register, or log in before placing an order.

Shopping bag and wishlist information are maintained locally in the customer's browser.

Customer contact and delivery information are collected during checkout.

---

## Administration Panel

The administration panel provides a centralized business operations workspace for authorized administrators and staff.

### Business Dashboard

The dashboard provides operational and financial insights, including:

- Total delivered sales.
- Estimated net profit.
- Cash and bank balances.
- Total business expenses.
- Inventory valuation.
- Outstanding Cash on Delivery receivables.
- Pending customer orders.
- Low-stock notifications.
- Customer support notifications.
- Recent orders.
- Business quick actions.

### Administrative Modules

| Module | Description |
|--------|-------------|
| Dashboard | Central business overview |
| Sales | Orders and sales invoices |
| Products | Catalog and category management |
| Inventory | Stock and inventory movement control |
| Purchases | Purchase records and suppliers |
| Customers | Customer information and order history |
| Delivery | Delivery zones and courier operations |
| Accounts | Financial accounts and transactions |
| Reports | Business and financial reporting |
| Marketing | Coupons, reviews and tracking |
| Customer Support | Customer chat and messages |
| Website | Banners and website content |
| Settings | Store configuration and access control |

### Administrative Interface

- Professional light-theme dashboard.
- Color-coded business modules.
- Collapsible sidebar navigation.
- Independent sidebar scrolling.
- Adjustable interface text size.
- Status badges and action buttons.
- Searchable data tables.
- Product and order filtering.
- Administrative activity logs.
- Asia/Dhaka timezone display.

---

## Product Management

The product management system supports centralized catalog administration for fashion and clothing products.

### Product Information

Each product can contain:

- Bengali product name.
- English product name.
- Unique SKU.
- Product category.
- Product type.
- Fabric information.
- Product description.
- Regular selling price.
- Discounted selling price.
- Purchase or cost price.
- Multiple product images.
- Size and color variants.
- Variant-specific inventory.
- Product status.
- Featured product configuration.
- Customization configuration.

### Supported Product Types

- Ready-made products.
- Unstitched fabric.
- Custom-made products.

### Product Lifecycle

Products support the following operational states:

| Status | Description |
|--------|-------------|
| Active | Published and available on the storefront |
| Draft | Saved without public publication |
| Archived | Hidden from normal storefront availability |

Product removal is subject to historical order and inventory dependencies to protect business records.

New active products require a minimum of three genuine product images.

---

## Sales and Order Management

The sales module manages online customer orders and manually recorded retail sales.

### Order Management

- Customer order creation.
- Order confirmation.
- Order status management.
- Customer delivery information.
- Product and variant information.
- Order pricing and discounts.
- Delivery charge calculation.
- Order tracking.
- Courier information.
- Order cancellation management.
- Historical sales records.

### Order Workflow

```mermaid
flowchart TD
    A[Customer Browses Products] --> B[Select Product and Variant]
    B --> C[Shopping Bag]
    C --> D[Guest Checkout]
    D --> E[Cash on Delivery Order]
    E --> F[Order Confirmation]
    F --> G[Order Processing]
    G --> H[Courier Dispatch]
    H --> I[Product Delivery]
    I --> J[COD Collection]
    J --> K[Financial Settlement]
```

### Invoice Management

- Online order invoices.
- Manual retail sales invoices.
- Multiple products in a single invoice.
- Customer and product information.
- Quantity and price calculations.
- Discount calculations.
- Branded invoice design.
- Printable invoice layout.
- Downloadable order memos.

---

## Inventory and Purchase Management

The inventory module provides centralized stock management across products and their variants.

### Inventory Features

- Product-specific inventory.
- Size-specific stock.
- Color-specific stock.
- Variant SKU management.
- Stock adjustments.
- Inventory movement history.
- Stock-in and stock-out records.
- Low-stock monitoring.
- Out-of-stock detection.
- Inventory valuation.
- Purchase cost tracking.
- Sales-related stock management.

### Purchase Management

- Supplier management.
- Purchase record creation.
- Multiple purchase items.
- Purchase cost tracking.
- Stock replenishment.
- Supplier information.
- Purchase history.
- Inventory movement integration.

### Inventory Workflow

```mermaid
flowchart LR
    A[Supplier] --> B[Purchase Record]
    B --> C[Stock Received]
    C --> D[Product Inventory]
    D --> E[Customer Order]
    E --> F[Stock Movement]
    F --> G[Inventory Reports]
```

---

## Accounting and Financial Management

Bostrobilash includes a retail financial management system integrated with its sales, purchase, inventory and delivery modules.

### Accounting Features

- Financial account management.
- Cashbook management.
- Income and expense tracking.
- Expense categories.
- Journal entries.
- Debit and credit transaction records.
- Account balance monitoring.
- Purchase-related financial records.
- Sales revenue tracking.
- Inventory cost tracking.
- Estimated gross and net profit.
- Courier receivable management.
- COD settlement management.
- Financial reporting.

### Supported Financial Accounts

| Account Type | Purpose |
|--------------|---------|
| Cash | Physical cash drawer and cashier balance |
| Bank | Business bank account records |
| bKash | Merchant financial account records |
| Nagad | Merchant financial account records |
| Courier Receivable | Outstanding courier COD amounts |

Financial account records for mobile wallets and banks are used for internal accounting. They do not enable online customer payments.

### Financial Data Handling

- Monetary values are stored using integer poisha.
- Currency is displayed in Bangladeshi Taka (BDT).
- Financial transactions are tracked through journal records.
- Inventory valuation is connected to product purchase costs.
- Delivered sales revenue is distinguished from collected cash.
- Outstanding COD receivables are tracked separately.

### Financial Workflow

```mermaid
flowchart TD
    A[Business Transactions] --> B[Accounting Records]
    B --> C[Journal Entries]
    C --> D[Financial Accounts]
    D --> E[Cashbook]
    D --> F[Account Balances]
    D --> G[Financial Reports]
    G --> H[Business Dashboard]
```

---

## Delivery and Courier Management

Bostrobilash supports delivery operations tailored to the Bangladesh market.

### Delivery Features

- Configurable delivery zones.
- Area-based delivery charges.
- Estimated delivery duration.
- Customer shipping information.
- Courier provider information.
- Courier consignment records.
- Shipment tracking numbers.
- Tracking URLs.
- Delivery status monitoring.
- Courier event records.
- COD collection and settlement.

### Cash on Delivery

The customer-facing checkout system exclusively supports **Cash on Delivery (COD)**.

Customers pay when receiving their products.

Online card payments, mobile wallet checkout and payment gateway transactions are not enabled in the current checkout model.

The backend validates the permitted payment method to enforce COD-only order placement.

---

## Customer Management

The customer management module organizes customer information collected through online orders and business operations.

### Features

- Customer name and contact information.
- Delivery addresses.
- Order history.
- Customer purchase records.
- Customer search.
- Customer order tracking.
- Customer communication history.

Customer records are maintained independently of administrator authentication accounts.

---

## Customer Support

The platform includes a centralized customer communication system.

### Support Features

- Customer-facing website chat widget.
- Frequently asked questions.
- Rule-based automated FAQ responses.
- Customer conversation management.
- Administrator replies.
- Message history.
- Pending conversation notifications.
- Customer contact messages.
- Chat configuration.
- Conversation status management.

The customer support module uses existing HTTP-based application communication without requiring a separate WebSocket or external AI service.

---

## Marketing and Analytics

Bostrobilash includes integrated marketing tools for promotional campaigns and customer engagement analysis.

### Marketing Features

- Promotional hero banners.
- Featured products.
- Special offer collections.
- Discounted product pricing.
- Coupon management.
- Customer review management.
- Meta Pixel configuration.
- E-commerce event tracking.
- Tracking event logs.
- Marketing consent configuration.
- Configurable Conversions API integration.

### Meta Pixel Events

The tracking system supports e-commerce event workflows such as:

- PageView
- ViewContent
- Search
- AddToCart
- AddToWishlist
- InitiateCheckout
- Purchase

Tracking behavior depends on administrator configuration, customer consent, and the selected purchase-event strategy.

Sensitive administrative pages and private customer records are excluded from public storefront tracking.

---

## Website Management

Administrators can manage public website content without modifying application source code.

### Website Features

- Homepage hero banners.
- Banner titles and subtitles.
- Bengali and English banner content.
- Promotional banner images.
- Call-to-action button configuration.
- Banner target URLs.
- Banner sort order.
- Banner activation status.
- Product categories.
- Featured product sections.
- Website information pages.
- Store contact information.
- Brand assets.
- Social media links.
- Store configuration.

---

## Role-Based Access Control

Bostrobilash implements Role-Based Access Control (RBAC) to manage administrative responsibilities and permissions.

### Default Roles

| Role | Primary Responsibility |
|------|------------------------|
| Super Admin | Full system administration |
| Manager | Business and operational management |
| Accountant | Financial accounts and reporting |
| Sales Executive | Sales and order management |
| Inventory Manager | Products, purchases and inventory |
| Customer Support | Customer communication and assistance |
| Marketing Executive | Promotions and marketing operations |

### Access Control Features

- Custom administrative roles.
- Permission-based module access.
- Permission-filtered navigation.
- Administrative account management.
- Account activation and deactivation.
- Password management.
- Session revocation.
- Administrative audit logs.
- Protection of the final Super Admin account.
- Server-side authorization enforcement.

---

## System Architecture

Bostrobilash follows a modular full-stack architecture with independent frontend and backend applications.

```mermaid
flowchart TD
    A[Customer Browser] --> C[React Frontend]
    B[Administrator Browser] --> C

    C --> D[REST API over HTTPS]

    subgraph Backend
        D --> E[Express Application]
        E --> F[Authentication and Authorization]
        E --> G[Business Services]
        E --> H[Validation and Middleware]

        G --> I[Product and Inventory]
        G --> J[Orders and Sales]
        G --> K[Accounting and Purchases]
        G --> L[Delivery and Support]
        G --> M[Marketing and Website]
    end

    I --> N[Mongoose ODM]
    J --> N
    K --> N
    L --> N
    M --> N

    N --> O[(MongoDB Atlas)]
    E --> P[Media Storage]
    C --> Q[Meta Pixel]
```

### Architecture Principles

- Separation of frontend and backend responsibilities.
- Modular business logic.
- RESTful API communication.
- Centralized database management.
- Environment-based configuration.
- Reusable frontend components.
- Server-side validation.
- Authentication and authorization middleware.
- Persistent database sessions.
- Independent application deployment.

---

## Technology Stack

### Frontend

| Technology | Purpose |
|------------|---------|
| React 18 | Component-based user interface |
| Vite 6 | Development server and production bundling |
| Bootstrap 5 | Responsive layouts and UI utilities |
| React Router | Client-side routing |
| Axios | HTTP API communication |
| Lucide React | Interface icons |
| i18next | Application localization |
| react-i18next | React translation integration |
| CSS3 | Custom styling and design system |
| JavaScript ES6+ | Application logic |

### Backend

| Technology | Purpose |
|------------|---------|
| Node.js | JavaScript server runtime |
| Express.js | REST API framework |
| Mongoose | MongoDB object modeling |
| bcryptjs | Password hashing |
| express-session | Administrator session management |
| connect-mongo | MongoDB-backed session persistence |
| Helmet | HTTP security headers |
| CORS | Cross-origin access configuration |
| express-rate-limit | API request rate limiting |
| Multer | Product and media uploads |
| Compression | HTTP response compression |
| dotenv | Environment configuration |

### Database and Hosting

| Technology | Purpose |
|------------|---------|
| MongoDB | Application database |
| MongoDB Atlas | Managed production database |
| cPanel | Hosting administration |
| CloudLinux Node.js Selector | Node.js application management |
| Phusion Passenger | Production application process management |
| HTTPS / TLS | Encrypted communication |
| Git | Source code version control |
| GitHub | Repository management |

---

## Project Structure

```text
bostrobilash/
│
├── frontend/
│   ├── public/
│   │   ├── brand/
│   │   ├── images/
│   │   ├── product/
│   │   └── .htaccess
│   │
│   ├── src/
│   │   ├── components/
│   │   ├── config/
│   │   └── services/
│   │
│   ├── .env.example
│   ├── package.json
│   └── package-lock.json
│
├── backend/
│   ├── public/
│   ├── scripts/
│   ├── src/
│   ├── app.js
│   ├── server.js
│   ├── .env.example
│   ├── package.json
│   └── package-lock.json
│
├── deployment/
├── scripts/
├── docs/
├── .gitignore
└── README.md
```

The structure above provides an overview of the main application directories rather than an exhaustive file listing.

---

## Database Architecture

The system uses MongoDB document collections to manage business and application data.

### Core Collections

| Collection | Responsibility |
|------------|----------------|
| users | Administrator accounts |
| roles | Roles and permissions |
| admin_sessions | Administrative sessions |
| categories | Product categories |
| products | Product catalog |
| productvariants | Product variants and stock |
| banners | Homepage hero banners |
| settings | Website configuration |
| pagecontents | Website content pages |
| orders | Customer and sales orders |
| inventorymovements | Inventory transaction history |
| purchases | Purchase records |
| suppliers | Supplier information |
| financialaccounts | Business financial accounts |
| journalentries | Accounting journal records |
| expensecategories | Expense classification |
| expenses | Business expense records |
| deliveryzones | Delivery area configuration |
| codsettlements | Cash on Delivery settlements |
| courierintegrations | Courier configuration |
| couriershipments | Courier shipment records |
| courierevents | Courier event history |
| courierdispatchattempts | Courier dispatch attempts |
| coupons | Promotional discounts |
| reviews | Customer product reviews |
| chatconversations | Customer conversations |
| chatmessages | Customer support messages |
| chatfaqs | Frequently asked questions |
| chatsettings | Chat configuration |
| contactmessages | Website contact messages |
| metatrackingsettings | Marketing tracking configuration |
| trackingeventlogs | Tracking event history |
| activitylogs | Administrative audit history |

### Database Relationships

```mermaid
erDiagram
    CATEGORY ||--o{ PRODUCT : contains
    PRODUCT ||--o{ PRODUCT_VARIANT : has
    PRODUCT_VARIANT ||--o{ INVENTORY_MOVEMENT : tracks
    PRODUCT_VARIANT ||--o{ ORDER_ITEM : references
    ORDER ||--|{ ORDER_ITEM : contains
    SUPPLIER ||--o{ PURCHASE : supplies
    FINANCIAL_ACCOUNT ||--o{ JOURNAL_ENTRY : participates
    ROLE ||--o{ USER : assigned_to
    USER ||--o{ ACTIVITY_LOG : generates
    CHAT_CONVERSATION ||--o{ CHAT_MESSAGE : contains
```

This diagram represents conceptual business relationships, including embedded document relationships where applicable.

---

## Installation and Setup

### Prerequisites

Ensure the following tools are available:

- Node.js 22 LTS.
- npm.
- Git.
- MongoDB Community Server or MongoDB Atlas.
- A modern web browser.

### 1. Clone the Repository

```bash
git clone https://github.com/shakhawwat/bostrobilash.git

cd bostrobilash
```

### 2. Configure the Backend

```bash
cd backend

npm ci

cp .env.example .env
```

Edit the backend environment file:

```bash
nano .env
```

Configure the database connection, session secret and local application URLs before starting the application.

### 3. Configure the Frontend

Open a separate terminal:

```bash
cd bostrobilash/frontend

npm ci

cp .env.example .env
```

Configure the local API URL:

```bash
nano .env
```

### 4. Start MongoDB

For a local MongoDB installation managed by systemd:

```bash
sudo systemctl start mongod

sudo systemctl status mongod
```

MongoDB Atlas can also be used by configuring the appropriate connection URI and authorized network access.

Use a separate development database when testing destructive operations.

### 5. Start the Backend

```bash
cd backend

npm run dev
```

Backend development server:

```text
http://localhost:3002
```

### 6. Start the Frontend

```bash
cd frontend

npm run dev
```

Frontend development server:

```text
http://localhost:5173
```

### 7. Create an Administrator

From the backend directory:

```bash
npm run create:admin
```

Follow the administrator creation script's requirements.

Administrator accounts should use strong, unique passwords.

Local administrator login:

```text
http://localhost:5173/admin/login
```

---

## Environment Configuration

### Backend Environment

Create `backend/.env` using the provided environment template.

```dotenv
NODE_ENV=development
PORT=3002

APP_NAME=Bostrobilash

FRONTEND_ORIGIN=http://localhost:5173
PUBLIC_BASE_URL=http://localhost:3002
SITE_URL=http://localhost:5173
MEDIA_BASE_URL=http://localhost:3002

MONGODB_URI=mongodb://127.0.0.1:27017/bostrobilash
MONGODB_DB_NAME=bostrobilash
MONGODB_SERVER_SELECTION_TIMEOUT_MS=10000

SESSION_SECRET=REPLACE_WITH_A_SECURE_RANDOM_SECRET
SESSION_COOKIE_NAME=bb_admin_session
SESSION_TTL_HOURS=8
SESSION_COOKIE_DOMAIN=
SESSION_COOKIE_SAMESITE=lax

UPLOAD_DIR=uploads
MAX_FILE_SIZE_MB=5

SMTP_HOST=
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=
SMTP_PASS=
SMTP_FROM=
ADMIN_NOTIFICATION_EMAIL=
```

Generate a secure session secret using:

```bash
openssl rand -hex 32
```

Replace the example secret with the generated value.

### Frontend Environment

Create `frontend/.env`:

```dotenv
VITE_API_BASE_URL=http://localhost:3002/api/v1
VITE_SITE_URL=http://localhost:5173
VITE_MEDIA_BASE_URL=http://localhost:3002
```

### Production Frontend Environment

```dotenv
VITE_API_BASE_URL=https://api.bostrobilash.online/api/v1
VITE_SITE_URL=https://bostrobilash.online
VITE_MEDIA_BASE_URL=https://api.bostrobilash.online
```

### Environment Security

Production credentials must be configured privately on the hosting server.

Never commit:

- Production MongoDB credentials.
- Administrator passwords.
- Session secrets.
- SMTP credentials.
- Private API tokens.
- Production environment files.
- Database backups.
- Deployment archives containing credentials.

---

## Application Commands

### Frontend Commands

| Command | Description |
|---------|-------------|
| `npm ci` | Install locked dependencies |
| `npm run dev` | Start development server |
| `npm run build` | Generate production build |
| `npm run preview` | Preview production build |

### Backend Commands

| Command | Description |
|---------|-------------|
| `npm ci` | Install locked dependencies |
| `npm start` | Start backend application |
| `npm run dev` | Start backend in watch mode |
| `npm run create:admin` | Create an administrator |
| `npm run reset:admin` | Run administrator password reset |
| `npm run list:admin` | List administrator accounts |
| `npm run seed:catalog` | Populate development catalog data |
| `npm run import:products` | Run product import utility |

Catalog seeding and product imports should only be executed against the intended database after reviewing their behavior.

Do not seed a production database unless explicitly required.

---

## API Reference

### Base URLs

Development:

```text
http://localhost:3002/api/v1
```

Production:

```text
https://api.bostrobilash.online/api/v1
```

### System Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Application health |
| GET | `/api/ready` | Database readiness |

### Public API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/home` | Homepage data |
| GET | `/api/v1/products` | Product catalog |
| GET | `/api/v1/products/:slug` | Product details |
| GET | `/api/v1/categories` | Product categories |
| GET | `/api/v1/categories/:slug` | Category details |
| GET | `/api/v1/banners` | Website banners |
| GET | `/api/v1/settings/public` | Public store configuration |
| GET | `/api/v1/tracking/public` | Public marketing configuration |

### Protected Administrative Operations

Administrative API operations support authorized management of:

- Authentication and sessions.
- Product catalogs.
- Product variants.
- Categories.
- Orders and invoices.
- Inventory.
- Purchases and suppliers.
- Financial accounts.
- Expenses and journal entries.
- Courier operations.
- COD settlements.
- Marketing configurations.
- Website content.
- Customer support.
- Administrative users and permissions.

Protected endpoints require a valid administrator session and the appropriate permissions.

---

## Production Deployment

The application is designed for deployment on cPanel shared hosting using a static React frontend, a Node.js backend application and MongoDB Atlas.

### Production Architecture

```mermaid
flowchart TD
    A[Internet Users] --> B[HTTPS / TLS]
    B --> C[bostrobilash.online]
    C --> D[React Static Build]
    D --> E[api.bostrobilash.online]
    E --> F[Phusion Passenger]
    F --> G[Node.js and Express]
    G --> H[(MongoDB Atlas)]
    G --> I[Persistent Media Uploads]
```

### Frontend Deployment

Build the frontend:

```bash
cd frontend

npm ci

npm run build
```

Production output:

```text
frontend/dist/
```

Upload the contents of the production build to the document root assigned to `bostrobilash.online`.

Ensure the deployment includes:

- `index.html`
- Compiled JavaScript and CSS assets.
- Brand images.
- Static product images.
- Website images.
- `.htaccess`

The `.htaccess` configuration must preserve SPA routing and the existing HTTPS configuration.

### Backend Deployment

Upload the backend application to a private application directory outside the public frontend document root.

Configure the Node.js application in cPanel.

| Configuration | Value |
|---------------|-------|
| Node.js Version | 22 LTS |
| Application Mode | Production |
| Application Root | `bostro_backend` |
| Application URL | `api.bostrobilash.online` |
| Startup File | `app.js` |
| Database | MongoDB Atlas |

The `app.js` entry point initializes the backend using the existing singleton startup mechanism and hosting-assigned port.

Install backend dependencies using the cPanel Node.js application management interface.

Configure the private production environment and restart the application.

### Deployment Archives

The deployment workflow uses separate frontend and backend packages:

```text
deployment/
├── frontend.zip
├── backend.zip
└── SHA256SUMS.txt
```

Deployment archives containing private configuration must not be committed to a public GitHub repository.

### Post-Deployment Verification

```bash
curl -fsS https://api.bostrobilash.online/api/health
```

```bash
curl -fsS https://api.bostrobilash.online/api/ready
```

```bash
curl -fsS https://api.bostrobilash.online/api/v1/products
```

```bash
curl -fsS https://api.bostrobilash.online/api/v1/categories
```

Verify that the database readiness endpoint confirms an active database connection.

---

## Security

Security is integrated into the application architecture through authentication, authorization, request validation and environment-based configuration.

### Security Controls

- Password hashing using bcrypt.
- Administrator-only authentication.
- MongoDB-backed session storage.
- HTTP-only session cookies.
- Secure production cookies.
- Session expiration.
- CSRF protection.
- Role-Based Access Control.
- Server-side authorization.
- Configurable CORS restrictions.
- API rate limiting.
- HTTP security headers.
- Input validation.
- File upload restrictions.
- Protected administrative routes.
- Administrative activity logging.
- Secure environment configuration.
- HTTPS production communication.

### Recommended Production Practices

- Use strong administrator passwords.
- Restrict MongoDB Atlas network access.
- Protect production environment files.
- Keep dependencies updated.
- Maintain regular database backups.
- Review administrator permissions.
- Monitor application and authentication logs.
- Rotate compromised credentials.
- Never expose internal configuration through public endpoints.

---

## Backup and Recovery

Regular backups are essential for protecting customer records, inventory, financial transactions and website configuration.

### Database Backup

```bash
read -rsp "MongoDB URI: " MONGO_URI
echo

mkdir -p "$HOME/bostrobilash-backup"
chmod 700 "$HOME/bostrobilash-backup"

BACKUP="$HOME/bostrobilash-backup/backup-$(date +%Y%m%d-%H%M%S).archive.gz"

mongodump \
  --uri="$MONGO_URI" \
  --db=bostrobilash \
  --archive="$BACKUP" \
  --gzip

chmod 600 "$BACKUP"

gzip -t "$BACKUP"

unset MONGO_URI
```

### Backup Scope

Maintain secure backups of:

- MongoDB application data.
- Product and category media.
- Hero banner images.
- Persistent uploads.
- Production environment configuration.
- Application source code.
- Previously verified deployment archives.

Database backups do not automatically include uploaded media files stored on the hosting filesystem.

### Recovery

Recovery operations should be performed using verified backups and the correct target environment.

Validate the database name and restoration scope before executing any destructive restore operation.

Preserve administrative accounts, financial records and persistent media during application upgrades.

---

## Testing and Verification

Application verification should cover both customer-facing and administrative business workflows.

### Storefront Verification

- Homepage rendering.
- Category navigation.
- Product browsing.
- Product image galleries.
- Product variant selection.
- Wishlist operations.
- Shopping bag operations.
- Guest checkout.
- Cash on Delivery validation.
- Order confirmation.
- Order tracking.
- Mobile responsiveness.
- Bengali and English language switching.

### Administrative Verification

- Administrator authentication.
- Session persistence.
- Role and permission enforcement.
- Product management.
- Category management.
- Order management.
- Inventory movements.
- Purchase records.
- Financial account balances.
- Journal entries.
- Invoice generation.
- Courier management.
- Customer support.
- Banner management.
- Marketing configuration.

### Production Verification

- Frontend production build.
- Backend startup.
- Database connectivity.
- API health and readiness.
- HTTPS configuration.
- Cross-origin requests.
- Protected route access.
- Persistent media availability.
- SPA route refresh.
- Deployment archive integrity.

### Frontend Build Verification

```bash
cd frontend

npm run build
```

### Local API Verification

```bash
curl -fsS http://localhost:3002/api/health

curl -fsS http://localhost:3002/api/ready

curl -fsS http://localhost:3002/api/v1/products
```

---

## Business Rules

Bostrobilash follows the following core business rules:

1. Customers can place orders without registration.
2. Cash on Delivery is the supported checkout payment method.
3. Administrator accounts are protected by authentication.
4. Administrative operations require appropriate permissions.
5. Products maintain unique identifiers and variant information.
6. Inventory availability is validated during purchasing workflows.
7. Financial values are maintained in integer poisha.
8. Delivered sales and collected cash are tracked separately.
9. Historical business records must be protected during product removal.
10. Production configuration and customer information must remain private.

---

## Performance Optimization

The platform incorporates performance-oriented implementation practices suitable for shared hosting environments.

- Optimized Vite production builds.
- Static frontend deployment.
- Reusable React components.
- Product image lazy loading.
- Paginated product catalogs.
- Database indexing.
- HTTP response compression.
- Configurable cache behavior.
- Hashed frontend assets.
- Request-aware database initialization.
- Environment-specific database connection handling.
- Lightweight HTTP-based customer support architecture.

---

## Documentation

Additional project documentation is maintained in the `docs/` directory.

| Document | Purpose |
|----------|---------|
| `PROJECT_STATE.md` | Application development and implementation history |
| `CPANEL_DEPLOYMENT.md` | Production hosting guidance |
| `ADMIN_PANEL.md` | Administration panel documentation |
| `ADMIN_DESIGN_SYSTEM.md` | Administrative UI design guidelines |
| `ROLES_PERMISSIONS.md` | Roles and access control documentation |

Hosting paths and startup configurations in historical documentation should be reconciled with the actual production application settings before deployment.

---

## Developer

<div align="center">

### Shakhawat Hossain

**Applied AI Engineer | Full-Stack Developer | AI Researcher**

Development of intelligent applications, business management platforms, automation systems and scalable software solutions.

[![GitHub](https://img.shields.io/badge/GitHub-shakhawwat-181717?style=for-the-badge&logo=github)](https://github.com/shakhawwat)

</div>

---

## Contact

For business inquiries, product information and customer assistance:

| Contact | Information |
|---------|-------------|
| Brand | বস্ত্রবিলাস — Bostrobilash |
| Website | [bostrobilash.online](https://bostrobilash.online) |
| Email | [hello@bostrobilash.online](mailto:hello@bostrobilash.online) |
| Phone | +880 1791-819719 |
| WhatsApp | [Contact on WhatsApp](https://wa.me/8801791819719) |
| Repository | [shakhawwat/bostrobilash](https://github.com/shakhawwat/bostrobilash) |
| Market | Bangladesh |

---

## License and Usage

Bostrobilash is a business-specific software platform.

Source code, brand assets, product photographs and business content are subject to their respective ownership and applicable usage permissions.

Public repository access does not automatically grant permission to reproduce, redistribute or commercially reuse protected assets.

Third-party software dependencies remain subject to their respective licenses.

---

<div align="center">

# বস্ত্রবিলাস

### আভিজাত্যের প্রতিটি বুনন

**Fashion • Technology • Business Management**

Designed and Developed for the Bangladesh Retail Market.

[Visit Website](https://bostrobilash.online) · [Source Code](https://github.com/shakhawwat/bostrobilash) · [Contact](mailto:hello@bostrobilash.online)

---

**Copyright © 2026 Bostrobilash. All rights reserved.**

</div>
