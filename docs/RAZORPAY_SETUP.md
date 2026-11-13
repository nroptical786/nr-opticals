# Razorpay Subscriptions & Webhook Integration Guide

**Product:** OptiCare — Care Plus Membership (₹10/Month Recurring)  
**Engineering:** Built by Ibrahim Labs

This document details the live Razorpay recurring billing architecture, mandate setup, and idempotent webhook event processing for OptiCare.

---

## 1. Razorpay Account & Feature Readiness

To offer automated recurring subscriptions in India:

1. Ensure your Razorpay account is activated with **Subscriptions** enabled.
2. Under RBI recurring payment mandates, UPI Autopay and recurring e-mandates on debit/credit cards require customer authorization on the first transaction.
3. The initial plan price is **₹10 / month**.

---

## 2. Setting Up the ₹10 Plan in Razorpay

1. In the Razorpay Dashboard, go to **Subscriptions** > **Plans**.
2. Click **Create Plan**:
   - **Plan Name:** OptiCare Care Plus Membership
   - **Billing Frequency:** Monthly
   - **Billing Interval:** 1 (billed every 1 month)
   - **Amount:** ₹10.00
   - **Currency:** INR
3. Note the generated `plan_id` (e.g. `plan_Mxxxxxxxxxxxxx`).

---

## 3. Subscription Authorization Lifecycle

```mermaid
sequenceDiagram
    autonumber
    actor Customer
    participant Frontend as OptiCare PWA
    participant Backend as Server / Edge Worker
    participant Razorpay as Razorpay Gateway
    participant Database as Supabase DB

    Customer->>Frontend: Clicks "Join Membership (₹10/mo)"
    Frontend->>Backend: POST /api/create-subscription { plan_id, customer_id }
    Backend->>Razorpay: razorpay.subscriptions.create({ plan_id, total_count: 120 })
    Razorpay-->>Backend: Returns { id: "sub_xxx", status: "created" }
    Backend-->>Frontend: Returns { subscription_id: "sub_xxx", key_id }
    Frontend->>Razorpay: Loads Checkout v1 & triggers mandate authorization
    Customer->>Razorpay: Approves UPI Autopay mandate / Card details
    Razorpay-->>Frontend: Returns { razorpay_payment_id, razorpay_signature }
    Frontend->>Backend: POST /api/verify-mandate
    Backend->>Razorpay: Verifies HMAC signature
    Backend->>Database: Records pending/active subscription state
    Razorpay->>Backend: Webhook: subscription.activated / subscription.charged
    Backend->>Database: Idempotently confirms payment & marks subscription active
    Backend-->>Customer: Dashboard displays confirmed active state & invoice
```

---

## 4. Configuring Webhooks in Razorpay Dashboard

1. Go to **Settings** > **Webhooks** > **Add New Webhook**.
2. **Webhook URL:** `https://your-domain.com/api/webhooks/razorpay` (or your Supabase Edge Function URL).
3. **Secret:** Generate a strong random string (e.g., 32 characters) and save as `RAZORPAY_WEBHOOK_SECRET`.
4. **Active Events to subscribe:**
   - `subscription.authenticated`
   - `subscription.activated`
   - `subscription.charged`
   - `subscription.completed`
   - `subscription.updated`
   - `subscription.pending`
   - `subscription.halted`
   - `subscription.cancelled`
   - `subscription.paused`
   - `subscription.resumed`
   - `payment.failed`
   - `payment.captured`

---

## 5. Webhook Signature Verification & Idempotency

Every webhook request from Razorpay includes a header `X-Razorpay-Signature`.

OptiCare includes the official verification logic in [`src/lib/razorpay.ts`](../src/lib/razorpay.ts):

```ts
import { verifyWebhookSignature } from "./razorpay";

const isValid = await verifyWebhookSignature(
  rawBodyString,
  headers["x-razorpay-signature"],
  process.env.RAZORPAY_WEBHOOK_SECRET,
);
```

### Idempotency Guarantee

The database includes the `public.webhook_events` table with a unique constraint on `event_id`:

```sql
INSERT INTO public.webhook_events (event_id, event_type, payload)
VALUES (event.id, event.event, payload)
ON CONFLICT (event_id) DO NOTHING;
```

If an event was already processed, the duplicate webhook call returns `200 OK` immediately without applying redundant charges or audit events.

---

## 6. Local Testing & Simulation Mode

When `VITE_RAZORPAY_KEY_ID` is omitted or set to placeholder, OptiCare automatically runs in **Simulation Mode**:

- Clicking **Authorize Mandate** simulates the mandate workflow safely.
- No real card is debited.
- Subscriptions transition through pending, active, and past-due states for testing UI workflows.
