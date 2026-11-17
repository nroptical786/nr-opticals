# OPTICARE SHOP MANAGER — COMPREHENSIVE DATABASE MAPPING & SECURITY ARCHITECTURE

**Authoritative Specification — Ibrahim Labs**  
**Database:** Supabase PostgreSQL  
**Version:** Production 2026.11  
**Timezone:** Asia/Kolkata (IST, UTC+5:30)

---

## 1. ARCHITECTURAL OVERVIEW & SINGLE SOURCE OF TRUTH

OptiCare operates on a **Single Live Database / One Source of Truth** model.

- **Zero Client-Side Mock Data:** All customer records, appointment schedules, transactions, subscription states, and authentication credentials reside in Supabase PostgreSQL.
- **Row-Level Security (RLS):** Strict multi-tenant isolation enforcing role boundaries (`customer`, `admin`, `master_admin`).
- **Atomic Concurrency Protection:** Unique partial indexes protect against concurrent double charges, duplicate monthly billing, and race conditions.
- **HMAC Authenticated Sessions:** Secure, signed sessions replacing insecure local tokens.

---

## 2. TABLE-BY-TABLE SCHEMA & MAPPING

### 2.1 `public.accounts` (Authentication Directory & PBKDF2 Credentials)

Stores authorized user accounts with rate limiting, lockout defense, and PBKDF2 hashed PINs.

| Column            | Type             | Constraints                 | Description                                                              |
| ----------------- | ---------------- | --------------------------- | ------------------------------------------------------------------------ |
| `id`              | `VARCHAR(64)`    | `PRIMARY KEY`               | Account identifier (e.g., `cust_priya`, `admin_store`, or customer UUID) |
| `mobile`          | `VARCHAR(15)`    | `UNIQUE`, `NOT NULL`        | Registered 10-digit mobile number                                        |
| `name`            | `TEXT`           | `NOT NULL`                  | Display name of the account holder                                       |
| `role`            | `user_role`      | `NOT NULL`                  | Enum: `'customer'`, `'admin'`, `'master_admin'`                          |
| `status`          | `account_status` | `NOT NULL DEFAULT 'active'` | Enum: `'active'`, `'disabled'`, `'locked'`                               |
| `pin_hash`        | `TEXT`           | `NULLABLE`                  | PBKDF2 SHA-256 derived hash (100,000 iterations)                         |
| `salt`            | `TEXT`           | `NULLABLE`                  | Cryptographic random salt (unique per account)                           |
| `must_change_pin` | `BOOLEAN`        | `NOT NULL DEFAULT false`    | Mandatory first-login PIN update flag                                    |
| `failed_attempts` | `INTEGER`        | `NOT NULL DEFAULT 0`        | Counter for failed PIN attempts (resets on success)                      |
| `locked_until`    | `TIMESTAMPTZ`    | `NULLABLE`                  | Timestamp until which account is locked after 5 failed attempts          |
| `created_at`      | `TIMESTAMPTZ`    | `NOT NULL DEFAULT now()`    | Record creation timestamp                                                |
| `updated_at`      | `TIMESTAMPTZ`    | `NOT NULL DEFAULT now()`    | Last update timestamp                                                    |

**RLS Policies:**

- `accounts_select_self`: Users can inspect their own account details.
- `accounts_admin_management`: `master_admin` and `service_role` have full management privileges.
- `accounts_store_admin_assist_customer_reset`: `admin` can reset customer PINs without reading hashes.

---

### 2.2 `public.profiles` (Customer Core Identity)

Stores permanent demographic, contact, and membership profiles for shop customers.

| Column       | Type          | Constraints                              | Description                     |
| ------------ | ------------- | ---------------------------------------- | ------------------------------- |
| `id`         | `UUID`        | `PRIMARY KEY DEFAULT uuid_generate_v4()` | Unique Customer UUID            |
| `name`       | `TEXT`        | `NOT NULL`                               | Full legal customer name        |
| `phone`      | `VARCHAR(20)` | `NOT NULL`                               | Customer telephone number       |
| `email`      | `TEXT`        | `NULLABLE`                               | Customer email address          |
| `city`       | `TEXT`        | `NOT NULL DEFAULT 'Store City'`          | City / Location                 |
| `age`        | `INTEGER`     | `NULLABLE`                               | Customer age                    |
| `notes`      | `TEXT`        | `NULLABLE`                               | Optometrist / Clinical remarks  |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()`                 | Customer registration timestamp |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()`                 | Profile last updated timestamp  |

**RLS Policies:**

- `profiles_customer_self`: Customers can only read and update their own record (`auth.uid() = id`).
- `profiles_admin_access`: Admins and Master Admins can view and manage all customer profiles.

---

### 2.3 `public.subscriptions` (Care Plus Membership Plans)

Tracks active membership subscriptions, recurring billing status, and plan pricing.

| Column                     | Type                  | Constraints                                        | Description                                                     |
| -------------------------- | --------------------- | -------------------------------------------------- | --------------------------------------------------------------- |
| `id`                       | `UUID`                | `PRIMARY KEY DEFAULT uuid_generate_v4()`           | Subscription record UUID                                        |
| `customer_id`              | `UUID`                | `REFERENCES public.profiles(id) ON DELETE CASCADE` | Associated customer                                             |
| `plan_name`                | `TEXT`                | `NOT NULL DEFAULT 'Care Plus Membership'`          | Name of active tier                                             |
| `price_inr`                | `NUMERIC(10, 2)`      | `NOT NULL DEFAULT 20.00`                           | Monthly membership rate (₹20 default)                           |
| `status`                   | `subscription_status` | `NOT NULL DEFAULT 'pending_auth'`                  | Enum: `'active'`, `'pending_auth'`, `'past_due'`, `'cancelled'` |
| `provider_subscription_id` | `TEXT`                | `NULLABLE`                                         | Razorpay Subscription ID (`sub_xxx`)                            |
| `started_at`               | `TIMESTAMPTZ`         | `NOT NULL DEFAULT now()`                           | Activation timestamp                                            |
| `next_billing_at`          | `TIMESTAMPTZ`         | `NOT NULL`                                         | Next monthly billing date (+30 days)                            |
| `created_at`               | `TIMESTAMPTZ`         | `NOT NULL DEFAULT now()`                           | Subscription record creation                                    |
| `updated_at`               | `TIMESTAMPTZ`         | `NOT NULL DEFAULT now()`                           | Record last modification                                        |

---

### 2.4 `public.payments` (Transactions & Monthly Guard)

Authoritative financial ledger recording all collections and enforcing strict one payment per month.

| Column                | Type             | Constraints                                              | Description                                                     |
| --------------------- | ---------------- | -------------------------------------------------------- | --------------------------------------------------------------- |
| `id`                  | `UUID`           | `PRIMARY KEY DEFAULT uuid_generate_v4()`                 | Payment record UUID                                             |
| `customer_id`         | `UUID`           | `REFERENCES public.profiles(id) ON DELETE CASCADE`       | Paying customer UUID                                            |
| `subscription_id`     | `UUID`           | `REFERENCES public.subscriptions(id) ON DELETE SET NULL` | Linked subscription                                             |
| `amount_inr`          | `NUMERIC(10, 2)` | `NOT NULL`                                               | Transaction amount in INR                                       |
| `status`              | `payment_status` | `NOT NULL DEFAULT 'paid'`                                | Enum: `'paid'`, `'failed'`, `'refunded'`                        |
| `purpose`             | `TEXT`           | `NOT NULL DEFAULT 'Membership'`                          | Transaction purpose                                             |
| `billing_period`      | `VARCHAR(7)`     | `NOT NULL`                                               | IST-computed billing month: `YYYY-MM` (e.g. `2026-11`)          |
| `provider_payment_id` | `TEXT`           | `UNIQUE`                                                 | Razorpay Payment ID (`pay_xxx`)                                 |
| `reference`           | `TEXT`           | `NOT NULL`                                               | Internal reference code (`PAY-XXXXXX`)                          |
| `method`              | `TEXT`           | `DEFAULT 'UPI'`                                          | Payment method (`UPI`, `Razorpay AutoPay`, `Razorpay Checkout`) |
| `receipt_number`      | `TEXT`           | `NULLABLE`                                               | Official fiscal receipt number (`REC-XXXXXXXX`)                 |
| `created_at`          | `TIMESTAMPTZ`    | `NOT NULL DEFAULT now()`                                 | Transaction timestamp                                           |

**Unique Constraints & Partial Indexes:**

```sql
CREATE UNIQUE INDEX idx_payments_one_per_customer_month
ON public.payments (customer_id, billing_period)
WHERE status = 'paid' AND (purpose = 'Membership' OR purpose LIKE '%Membership%');
```

_Purpose:_ At the PostgreSQL engine level, guarantees that no customer can ever be recorded as having paid more than once for a membership plan in the same Indian Standard Time billing month (`YYYY-MM`).

---

### 2.5 `public.partner_distributions` (Revenue Allocation Ledger)

Automated revenue split calculation executed upon verified payment confirmation.

| Column                | Type                  | Constraints                                        | Description                                      |
| --------------------- | --------------------- | -------------------------------------------------- | ------------------------------------------------ |
| `id`                  | `UUID`                | `PRIMARY KEY DEFAULT uuid_generate_v4()`           | Allocation record UUID                           |
| `payment_id`          | `UUID`                | `REFERENCES public.payments(id) ON DELETE CASCADE` | Source payment record                            |
| `gross_amount`        | `NUMERIC(10, 2)`      | `NOT NULL`                                         | Collected amount (e.g., ₹20.00)                  |
| `gateway_fee`         | `NUMERIC(10, 2)`      | `NOT NULL DEFAULT 0.47`                            | Razorpay processing fee deduction                |
| `tax_deductions`      | `NUMERIC(10, 2)`      | `NOT NULL DEFAULT 0.00`                            | Mandatory tax deductions                         |
| `net_distributable`   | `NUMERIC(10, 2)`      | `NOT NULL`                                         | Net distributable funds                          |
| `developer_share`     | `NUMERIC(10, 2)`      | `NOT NULL DEFAULT 2.00`                            | Fixed Developer allocation (₹2.00)               |
| `doctor_share`        | `NUMERIC(10, 2)`      | `NOT NULL DEFAULT 2.00`                            | Fixed Optometrist allocation (₹2.00)             |
| `optical_owner_share` | `NUMERIC(10, 2)`      | `NOT NULL`                                         | Remaining net allocated to Optical Store Partner |
| `status`              | `distribution_status` | `NOT NULL DEFAULT 'allocated'`                     | Enum: `'allocated'`, `'settled'`, `'pending'`    |
| `notes`               | `TEXT`                | `NULLABLE`                                         | Distribution notes                               |
| `created_at`          | `TIMESTAMPTZ`         | `NOT NULL DEFAULT now()`                           | Allocation calculation timestamp                 |

---

### 2.6 `public.customer_activations` (QR Onboarding Tokens)

Single-use, time-limited cryptographic activation tokens for physical optical pass QR cards.

| Column              | Type          | Constraints                                        | Description                                 |
| ------------------- | ------------- | -------------------------------------------------- | ------------------------------------------- |
| `id`                | `UUID`        | `PRIMARY KEY DEFAULT uuid_generate_v4()`           | Activation record UUID                      |
| `customer_id`       | `UUID`        | `REFERENCES public.profiles(id) ON DELETE CASCADE` | Target customer UUID                        |
| `token_hash`        | `TEXT`        | `UNIQUE NOT NULL`                                  | SHA-256 hash of 32-byte cryptographic token |
| `raw_token_display` | `TEXT`        | `NOT NULL`                                         | Truncated token display for store logs      |
| `status`            | `TEXT`        | `NOT NULL DEFAULT 'pending'`                       | `'pending'`, `'activated'`, `'expired'`     |
| `expires_at`        | `TIMESTAMPTZ` | `NOT NULL`                                         | Token expiration date (48-hour default TTL) |
| `activated_at`      | `TIMESTAMPTZ` | `NULLABLE`                                         | Consumption timestamp                       |
| `device_info`       | `TEXT`        | `NULLABLE`                                         | Activating device user-agent string         |
| `created_at`        | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()`                           | Token generation timestamp                  |

---

### 2.7 `public.customer_consent_events` (DPDP Act Legal Compliance)

Digital Personal Data Protection (DPDP) Act immutable consent tracking.

| Column                  | Type          | Constraints                                        | Description                                                       |
| ----------------------- | ------------- | -------------------------------------------------- | ----------------------------------------------------------------- |
| `id`                    | `UUID`        | `PRIMARY KEY DEFAULT uuid_generate_v4()`           | Consent log UUID                                                  |
| `customer_id`           | `UUID`        | `REFERENCES public.profiles(id) ON DELETE CASCADE` | Consenting customer                                               |
| `document_id`           | `TEXT`        | `NOT NULL`                                         | Document identifier (`terms`, `privacy`, `membership`, `autopay`) |
| `document_type`         | `TEXT`        | `NOT NULL`                                         | Human-readable document name                                      |
| `document_version`      | `TEXT`        | `NOT NULL`                                         | Document version agreed to (e.g., `1.0`)                          |
| `document_content_hash` | `TEXT`        | `NOT NULL`                                         | SHA-256 hash of document text at time of acceptance               |
| `action`                | `TEXT`        | `NOT NULL DEFAULT 'accepted'`                      | `'accepted'`, `'withdrawn'`                                       |
| `consent_status`        | `TEXT`        | `NOT NULL DEFAULT 'active'`                        | `'active'`, `'revoked'`                                           |
| `server_timestamp`      | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()`                           | Tamper-proof server clock timestamp                               |
| `acceptance_source`     | `TEXT`        | `NOT NULL`                                         | `'qr_activation'`, `'portal_consent'`                             |
| `user_agent`            | `TEXT`        | `NULLABLE`                                         | Device browser user agent                                         |
| `created_at`            | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()`                           | Row insertion timestamp                                           |

---

### 2.8 `public.customer_marketing_consents` (Granular Channel Opt-In)

Explicit opt-in/opt-out status per marketing communication channel.

| Column           | Type          | Constraints                                        | Description                      |
| ---------------- | ------------- | -------------------------------------------------- | -------------------------------- |
| `id`             | `UUID`        | `PRIMARY KEY DEFAULT uuid_generate_v4()`           | Preference UUID                  |
| `customer_id`    | `UUID`        | `REFERENCES public.profiles(id) ON DELETE CASCADE` | Associated customer              |
| `channel`        | `TEXT`        | `NOT NULL`                                         | `'whatsapp'`, `'sms'`, `'email'` |
| `is_consented`   | `BOOLEAN`     | `NOT NULL DEFAULT false`                           | Opt-in status                    |
| `consent_source` | `TEXT`        | `NOT NULL DEFAULT 'qr_onboarding'`                 | Capture point                    |
| `consented_at`   | `TIMESTAMPTZ` | `NULLABLE`                                         | Timestamp of opt-in              |
| `withdrawn_at`   | `TIMESTAMPTZ` | `NULLABLE`                                         | Timestamp of withdrawal          |
| `created_at`     | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()`                           | Preference record creation       |

---

### 2.9 `public.legal_documents` (Legal Policy Document Repository)

Versioned legal terms and privacy policies with cryptographic integrity hashes.

| Column          | Type          | Constraints                              | Description                                                               |
| --------------- | ------------- | ---------------------------------------- | ------------------------------------------------------------------------- |
| `id`            | `UUID`        | `PRIMARY KEY DEFAULT uuid_generate_v4()` | Document UUID                                                             |
| `slug`          | `TEXT`        | `UNIQUE NOT NULL`                        | Unique slug (`terms`, `privacy`, `membership`, `autopay`, `cancellation`) |
| `document_type` | `TEXT`        | `NOT NULL`                               | Formal document title                                                     |
| `version`       | `VARCHAR(16)` | `NOT NULL DEFAULT '1.0'`                 | Semantic document version                                                 |
| `content`       | `TEXT`        | `NOT NULL`                               | Complete legal markdown content                                           |
| `content_hash`  | `VARCHAR(64)` | `NOT NULL`                               | Cryptographic SHA-256 checksum of content                                 |
| `is_active`     | `BOOLEAN`     | `NOT NULL DEFAULT true`                  | Active policy flag                                                        |
| `created_at`    | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()`                 | Policy introduction date                                                  |
| `updated_at`    | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()`                 | Last policy revision date                                                 |

---

### 2.10 `public.shop_settings` & `public.membership_plans` (Master Admin Pricing Governance)

Operational parameters and subscription plan price point.

| Column             | Type             | Constraints                              | Description                    |
| ------------------ | ---------------- | ---------------------------------------- | ------------------------------ |
| `id`               | `UUID`           | `PRIMARY KEY DEFAULT uuid_generate_v4()` | Configuration UUID             |
| `shop_name`        | `TEXT`           | `NOT NULL DEFAULT 'OptiCare Eyewear'`    | Store name                     |
| `phone`            | `VARCHAR(20)`    | `NOT NULL`                               | Store official contact number  |
| `email`            | `TEXT`           | `NOT NULL`                               | Store official email address   |
| `address`          | `TEXT`           | `NOT NULL`                               | Physical showroom address      |
| `operating_hours`  | `TEXT`           | `NOT NULL`                               | Business working hours         |
| `membership_price` | `NUMERIC(10, 2)` | `NOT NULL DEFAULT 20.00`                 | Current monthly membership fee |
| `updated_at`       | `TIMESTAMPTZ`    | `NOT NULL DEFAULT now()`                 | Configuration last updated     |

---

### 2.11 Clinical & Store Records: `visits`, `prescriptions`, `purchases`, `appointments`

Complete clinical history and eyewear purchase logs for all registered customers.

- **`public.appointments`**: Scheduled and completed eye tests and doctor consultations.
- **`public.visits`**: Clinical consultation notes recorded by the consulting optometrist.
- **`public.prescriptions`**: Precise refractive power records (OD/OS sphere, cylinder, axis, addition, pupil distance).
- **`public.purchases`**: Eyewear order records (frame models, lens coatings, and invoiced amounts).

---

### 2.12 `public.audit_logs` (Security & Administrative Event Trail)

Append-only tamper-resistant log recording every authentication, role change, and pricing update.

| Column               | Type          | Constraints                              | Description                                  |
| -------------------- | ------------- | ---------------------------------------- | -------------------------------------------- |
| `id`                 | `UUID`        | `PRIMARY KEY DEFAULT uuid_generate_v4()` | Audit event UUID                             |
| `actor`              | `TEXT`        | `NOT NULL`                               | Identity or account ID performing the action |
| `actor_role`         | `TEXT`        | `NOT NULL`                               | Role active during the action                |
| `action`             | `TEXT`        | `NOT NULL`                               | Human-readable action description            |
| `target_customer_id` | `UUID`        | `NULLABLE`                               | Targeted customer UUID (if applicable)       |
| `details`            | `TEXT`        | `NULLABLE`                               | Supplemental security metadata               |
| `created_at`         | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()`                 | Immutable server timestamp                   |

**RLS Policy:**

- `audit_logs_insert`: `FOR INSERT TO anon, authenticated, service_role WITH CHECK (true)` — enables append-only auditing across all clients.
- `audit_logs_select`: Only `master_admin` and `service_role` can read audit logs.
