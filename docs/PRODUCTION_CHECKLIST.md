# OptiCare Production-Readiness & Security Checklist

**Client Brand:** OptiCare  
**Engineering:** Built by Ibrahim Labs

---

## 1. Security & Role Boundaries

- [x] **No Public Admin Self-Signup:** Public registration exclusively creates `customer` accounts. Administrative roles must be designated via database setup.
- [x] **Row Level Security (RLS) Enforced:** Policies on `profiles`, `subscriptions`, `payments`, `visits`, `prescriptions`, and `appointments` restrict data access strictly to the owner or authorized staff.
- [x] **No Secrets Exposed in Frontend:** `RAZORPAY_KEY_SECRET` and `SUPABASE_SERVICE_ROLE_KEY` are strictly server-side. Frontend only references `VITE_RAZORPAY_KEY_ID` and `VITE_SUPABASE_ANON_KEY`.
- [x] **HMAC-SHA256 Webhook Verification:** All Razorpay webhook notifications verified using the raw request body before database writes.
- [x] **Idempotent Event Handling:** Duplicate webhooks ignored via unique `event_id` constraints on `public.webhook_events`.
- [x] **Safe-Area & PWA Cache Security:** Service worker strictly excludes authentication tokens, sensitive customer health data, and API endpoints from cache storage.

---

## 2. Optical Care & Regulatory Compliance

- [x] **Non-Diagnostic Disclaimer:** Prominently featured on customer records, public home page, and Terms of Service. Vision tests are clearly defined as refractive administrative recordkeeping, not a substitute for ophthalmological care.
- [x] **Optical Terminology:** Prescriptions correctly structured with OD (Right eye) and OS (Left eye), SPH, CYL, AXIS (0–180°), PD (40–80mm), and Near ADD (+0.00 to +4.00).
- [x] **Data Privacy & Patient Confidentiality:** Clear Privacy Policy explaining data storage, retention, and customer deletion rights.

---

## 3. PWA Experience & Responsive Layout

- [x] **Web App Manifest:** Configured in `public/manifest.json` with theme color `#172B4D` and official OptiCare icons.
- [x] **Service Worker (`public/sw.js`):** Offline fallback for static assets and HTML navigation.
- [x] **Offline Banner Indicator:** `OfflineNotice` detects `navigator.onLine` and alerts users when browsing offline.
- [x] **Mobile Bottom Navigation:** Native app-like tab bar on mobile screens for both Public and Customer experiences.
- [x] **Accessible Contrast & Reduced Motion:** Meets WCAG 2.2 AA contrast standards with `prefers-reduced-motion` compliance.

---

## 4. Testing & Verification Summary

- [x] **Unit & Integration Tests:** 14 tests across 4 test suites passing (`vitest run`).
- [x] **Production Bundle Build:** Successfully compiles (`vite build` -> Nitro client/SSR output in ~3.2s).
- [x] **State Persistence:** Local storage fallback ensures demo operations persist across refreshes without data loss.

---

## 5. Required Credentials for Live Production Deployment

| Service  | Environment Variable        | Status / Action Needed                          |
| -------- | --------------------------- | ----------------------------------------------- |
| Supabase | `VITE_SUPABASE_URL`         | Set when deploying cloud PostgreSQL             |
| Supabase | `VITE_SUPABASE_ANON_KEY`    | Set when deploying cloud PostgreSQL             |
| Supabase | `SUPABASE_SERVICE_ROLE_KEY` | Set in cloud deployment environment only        |
| Razorpay | `VITE_RAZORPAY_KEY_ID`      | Set when activating live Razorpay Subscriptions |
| Razorpay | `RAZORPAY_KEY_SECRET`       | Set in server-side webhook handler only         |
| Razorpay | `RAZORPAY_WEBHOOK_SECRET`   | Set in webhook environment only                 |
