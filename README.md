# OptiCare — Optical Shop & Customer Manager

> **Production-Oriented PWA | Built by Ibrahim Labs**

OptiCare is a high-performance Progressive Web Application (PWA) designed for a single physical optical store and eye-care business. It combines a public storefront, a self-service customer portal, and a store administration manager with optical prescription tracking and a ₹10/month recurring membership.

---

## ✨ Features & Architecture

### 1. 🌐 Public Website & Storefront

- **Branded Showcase:** Modern hero section with official OptiCare identity, computerized vision checkup highlights, and featured spectacle collections.
- **₹10/Month Membership:** Clear pricing, member perks (free 6-month checkups, frame/lens discounts), and online signup.
- **Promotional Offers:** Real-time published promotions with member-only discount indicators.
- **Educational Video Gallery:** Privacy-enhanced YouTube video guides on lens maintenance and eye health.
- **Store Location & Hours:** Contact details, WhatsApp assistance, and instant directions via Google Maps.
- **Legal & Compliance:** Dedicated Privacy Policy, Terms of Service with optical non-diagnostic disclaimer, and Cancellation & Refund Policy.

### 2. 👤 Customer Portal (`/portal`)

- **Self-Service Overview:** Quick statistics on checkup history, active appointments, and membership status.
- **₹10/Month Membership Hub:** Active mandate status, renewal dates, payment method, auto-pay setup, and transparent cancellation.
- **Optical Prescription History:** Structured Right Eye (OD) and Left Eye (OS) Sphere (SPH), Cylinder (CYL), AXIS, Pupillary Distance (PD in mm), Near Addition (ADD), and prescribing optometrist.
- **Checkup & Visit Log:** Chronological records of in-store refractive tests with examiner notes.
- **Payment History & Receipts:** Complete log of counter and online transactions with printable optical receipts.
- **Appointment Scheduling:** Book vision testing and frame fittings directly from the portal.

### 3. 🛡️ Store Administration Manager (`/admin`)

- **Financial Analytics & KPIs:** Gross revenue, refunds, net collections, active/past-due subscriptions, and customizable date range filters (Today, Last 7 Days, This Month, Previous Month, All-Time).
- **Customer Directory & Timeline:** Comprehensive customer profile with unified chronological timeline (account creation, checkups, prescriptions, purchases, payments, and audit logs).
- **Subscription Management:** Status synchronization, past-due mandate tracking, and authorized cancellation workflows.
- **Payment Operations:** Transaction logging, failure inspections, and manual receipt creation.
- **Content Management:** Create and edit services, promotional campaigns, YouTube videos, and store details.

---

## 📱 Progressive Web App (PWA) Capabilities

- **Installable PWA:** Configured with `public/manifest.json`, theme color `#172B4D`, and high-resolution maskable app icons.
- **Secure Service Worker (`public/sw.js`):** Network-first with intelligent offline caching for static assets. Private customer records, auth tokens, and database queries are strictly excluded from caching.
- **Offline Banner:** Automatic online/offline state detection with user notification when browsing offline.
- **Mobile Bottom Navigation:** Native app-like tab bar for both public and customer workflows.

---

## 🛠️ Technology Stack

- **Framework:** TanStack Start (React 19, TypeScript, Vite 8, Nitro SSR)
- **Styling:** Tailwind CSS v4, Semantic Color Tokens, WCAG 2.2 AA compliant contrast
- **Icons & UI:** Lucide React, Radix UI primitives, Sonner notifications
- **Database & Auth:** Supabase PostgreSQL with 13 normalized tables and Row Level Security (RLS)
- **Payment Gateway:** Razorpay Subscriptions (₹10/month recurring UPI Autopay / Card Mandates) with HMAC-SHA256 signature verification and idempotent event handling
- **Testing:** Vitest with jsdom

---

## 🚀 Quick Start

### Prerequisites

- Node.js 20+ or Bun 1.2+

### 1. Install Dependencies

```bash
bun install
# or
npm install
```

### 2. Configure Environment (Optional)

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

_(If no environment keys are supplied, OptiCare automatically runs in zero-configuration Local Demo Mode with full browser persistence.)_

### 3. Start Development Server

```bash
bun run dev
# or
npm run dev
```

Open **[http://localhost:8080](http://localhost:8080)** in your browser.

### 4. Run Automated Tests

```bash
bun run test
# or
npm run test
```

### 5. Build for Production

```bash
bun run build
# or
npm run build
```

---

## 📚 Technical Documentation

- 📄 [Supabase Database & Migrations Guide](docs/SUPABASE_SETUP.md)
- 💳 [Razorpay Subscriptions & Webhooks Guide](docs/RAZORPAY_SETUP.md)
- 🔒 [Production Readiness & Security Checklist](docs/PRODUCTION_CHECKLIST.md)

---

## 📄 License & Credits

- **Client Brand:** OptiCare
- **Engineering & Architecture:** Built by Ibrahim Labs
- Optical records are maintained for administrative reference and do not constitute a medical diagnosis. Consult an ophthalmologist for medical ocular concerns.
