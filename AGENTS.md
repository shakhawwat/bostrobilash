# AGENTS.md — Bostrobilash Agent Instructions

## 1. Project Overview & Identity
- **Brand**: বস্ত্রবিলাস (Bostrobilash)
- **Tagline**: আভিজাত্যের প্রতিটি বুনন
- **Domain**: Single-vendor clothing e-commerce for Bangladesh.
- **Audience**: Bengali language first, BDT currency, Asia/Dhaka timezone.
- **Palette**: Maroon primary (#650D23), Teal secondary (#079F95), Gold (#C49B55), Cream (#FFF2D2), Light surface (#FAF8F5).
- **Typography**: Hind Siliguri / sans-serif.

## 2. Architecture & Checkout Principles (Guest Checkout & COD Only)
- **Guest Checkout Only**: The storefront has NO customer registration, NO customer login, NO customer account/profile, and NO password recovery.
- **Customer Identity**: Customers browse, add to bag, and purchase as guests. Cart and wishlist rely on browser `localStorage` (`bb_cart_v1`, `bb_wishlist_v1`).
- **Payment Method**: Permanent **Cash on Delivery (COD)** only for all products. Online gateways, advance payments, and transaction inputs are strictly disabled.
- **Order Data**: Customer details (name, phone, address) are captured directly on orders, not in user authentication records.
- **Order Tracking & Memo**: Customers track orders using Order ID and Phone verification with strict rate limiting, or access their permanent Order Memo via secure checkout token.
- **Admin Only Authentication**: Only authorized store administrators and internal staff have login accounts.

## 3. Permanent Rules & Constraints
- **Scope Limit**: Execute only the current approved step. Stop after verification and await user approval.
- **Token Optimization**: Never read `node_modules`, entire lock files, or scan unrelated directories. Keep responses compact and adhere to word limits.
- **Code Generation**: Create actual files directly. Do not print full file dumps in responses. Do not regenerate working code.
- **Tech Stack**:
  - Frontend: React, Vite, Bootstrap 5, Custom CSS, React Router, Axios, Lucide React.
  - Backend: Node.js, Express.js, MongoDB Atlas / Local MongoDB (Mongoose), CommonJS.
  - Hosting: EBN Host cPanel Shared Hosting (Static frontend in `public_html`, Node.js App for backend).
  - FORBIDDEN: PHP, MySQL, Next.js, Redis, mandatory Docker, PM2.
- **Security & Integrity**: Never invent credentials or commit secrets. Preserve existing user files. Never modify official brand assets (`frontend/public/brand/logo.png`).
