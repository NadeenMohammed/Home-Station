# Home Station — Full-Stack Bilingual E-Commerce Platform

**Home Station** (*For Bedding and Linens*) is a production-ready, bilingual (English LTR / Arabic RTL) e-commerce storefront and Admin Dashboard built with **React, TypeScript, Vite, Tailwind CSS, Framer Motion, Vercel Serverless Functions, Prisma ORM, and TiDB Cloud (MySQL)**.

---

## Key Features

- **Official Home Station Brand Identity**: Deep Navy (`#0D1B4C`), Warm Gold (`#D99B26`), Warm Ivory (`#F8F5EF`), Cream (`#EEE6D9`), and Charcoal (`#282522`).
- **Full Bilingual Support (EN / AR)**: Instant language switcher in header with proper LTR/RTL layout mirroring, Cairo + Inter typography, and separate English/Arabic database fields for categories, products, and banners.
- **Customer Storefront**:
  - Homepage with Hero banner, Brand Benefits, Shop by Category, Featured Products, Best Sellers, New Arrivals, Special Offers, Promotional Banner, Testimonials, Instagram Gallery (`@home.station23`), and Newsletter Subscription.
  - Shop catalog with Category/Subcategory, Price range, Color, Size, Availability filters, Sorting, Quick View modal, and Pagination.
  - Product Details page with multi-image gallery & zoom, live variant selector (size/color updating price & stock), SKU, Specifications table, Reviews & ratings, Related & Recently Viewed products.
  - Persistent Shopping Cart with stock limit enforcement & Coupon validation.
  - Checkout with Cash on Delivery (COD) & Bank Transfer, Governorate shipping calculation, Order Confirmation with WhatsApp contact (`01098336319`), and Order Tracking.
- **Admin Dashboard (`/admin`)**:
  - Role-Based Access Control (`SUPER_ADMIN`, `ADMIN`, `INVENTORY_MANAGER`, `ORDER_MANAGER`).
  - Live database Overview (Revenue, Orders, Low Stock Alerts, Monthly Revenue Chart, Category Revenue, Best Sellers).
  - Full Product CRUD (Bilingual fields, Variants, Images, Video URL, Duplicate, Draft/Published).
  - Inventory Management with stock adjustments & Stock Movement Logs.
  - Order Management (Status updates with transaction-safe stock deduction & cancellation restoration, CSV Export, Print Invoice, WhatsApp link).
  - Category Management, Customer Management, Coupons, CMS & Banners, Reviews Moderation, and Store Settings.

---

## Local Development Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env` and fill in your `DATABASE_URL` (MySQL 8.0 or TiDB Cloud connection string) and `JWT_SECRET`:
   ```bash
   cp .env.example .env
   ```

3. **Generate Prisma Client, Run Migrations, and Seed Demo Data**:
   ```bash
   npm run db:generate
   npm run db:migrate
   npm run db:seed
   ```
   > **Note on Demo Seed Data**: `prisma/seed.ts` creates initial categories, sample bedding products, demo orders, and an admin user using `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `.env` (or local dev defaults if unset). Change `ADMIN_PASSWORD` before seeding production!

4. **Start Development Server (Frontend + Local Serverless API)**:
   ```bash
   npm run dev
   ```
   - Storefront: `http://localhost:5173`
   - Local Serverless API: `http://localhost:3001/api/*`

---

## TiDB Cloud & Vercel Deployment Guide

### 1. Create a TiDB Cloud Database
1. Sign in to [TiDB Cloud](https://tidbcloud.com/) and create a **Serverless** cluster.
2. Create a database named `homestation` and generate a root/application password.
3. Copy the MySQL connection string and ensure SSL is enabled:
   ```
   mysql://<USER>:<PASSWORD>@<HOST>:4000/homestation?sslaccept=strict
   ```
4. Set `DATABASE_URL` locally in `.env` and run:
   ```bash
   npm run db:migrate
   npm run db:seed
   ```

### 2. Deploy to Vercel
1. Push this repository to GitHub.
2. Import the project in [Vercel](https://vercel.com/).
3. Configure **Environment Variables** in Vercel Project Settings:
   - `DATABASE_URL` — TiDB Cloud connection string
   - `JWT_SECRET` — Secure 64-character random string
   - `SESSION_SECRET` — Secure 64-character random string
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` (optional, for cloud image uploads)
4. Deploy! Vercel automatically builds the Vite frontend (`npm run vercel-build`) and deploys `api/**/*.ts` as Serverless Functions.
5. Verify `/api/health` returns `{"status":"ok","database":"connected"}`.

---

## Available Scripts

- `npm run dev` — Run Vite frontend + local API server concurrently
- `npm run build` — Generate Prisma client, type-check, and build production bundle
- `npm run lint` — Run ESLint
- `npm test` — Run Vitest unit tests
- `npm run db:generate` — Generate Prisma Client
- `npm run db:migrate` — Apply Prisma migrations (`prisma migrate deploy`)
- `npm run db:seed` — Seed initial bilingual categories, products, coupons & admin account
