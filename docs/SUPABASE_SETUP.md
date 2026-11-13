# Supabase Backend & Database Setup Guide

**Project:** OptiCare Optical Shop Manager  
**Engineering:** Built by Ibrahim Labs

This guide explains how to connect OptiCare to a live Supabase PostgreSQL instance with Row Level Security (RLS) and authentication.

---

## 1. Create a Supabase Project

1. Visit [https://supabase.com](https://supabase.com) and create or open your account.
2. Click **New Project**, select an organization, name it `opticare-db`, and choose your closest database region (e.g. `ap-south-1` for Mumbai, India).
3. Set a strong database password and click **Create new project**.

---

## 2. Run Database Migrations

1. In the Supabase Dashboard, navigate to the **SQL Editor** in the left sidebar.
2. Click **New query**.
3. Copy the entire contents of [`supabase/migrations/20261025000000_opticare_schema.sql`](../supabase/migrations/20261025000000_opticare_schema.sql) and paste it into the editor.
4. Click **Run**. This creates:
   - Tables: `profiles`, `services`, `offers`, `videos`, `membership_plans`, `subscriptions`, `payments`, `visits`, `prescriptions`, `appointments`, `purchases`, `audit_logs`, `webhook_events`.
   - Indexes and foreign keys.
   - Comprehensive Row Level Security (RLS) policies enforcing role boundaries.
5. (Optional) Run [`supabase/seed.sql`](../supabase/seed.sql) to populate initial services, active offers, videos, and plan definitions.

---

## 3. Row Level Security (RLS) Policies Overview

| Table              | Public Access           | Customer Access            | Admin Access    |
| ------------------ | ----------------------- | -------------------------- | --------------- |
| `profiles`         | Insert (on signup)      | Select & Update own record | Full management |
| `services`         | Read active             | Read active                | Full management |
| `offers`           | Read active & published | Read active & published    | Full management |
| `videos`           | Read active             | Read active                | Full management |
| `membership_plans` | Read active             | Read active                | Full management |
| `subscriptions`    | None                    | Read own subscription      | Full management |
| `payments`         | None                    | Read own payments          | Full management |
| `visits`           | None                    | Read own visits            | Full management |
| `prescriptions`    | None                    | Read own prescriptions     | Full management |
| `appointments`     | None                    | Read, create & cancel own  | Full management |
| `purchases`        | None                    | Read own purchases         | Full management |
| `audit_logs`       | None                    | None                       | Read only       |
| `webhook_events`   | None                    | None                       | Read only       |

---

## 4. Setting up the First Administrator

For security, **public self-registration never grants admin privileges**. To promote a user to `admin`:

1. Have the shop owner or optometrist register normally via `/register`.
2. In Supabase Dashboard, open **Table Editor** > `profiles`.
3. Locate the user row and set the `role` column to `'admin'`.
4. The user will now automatically have access to `/admin` and full shop management capabilities.

---

## 5. Environment Variables Configuration

Copy `.env.example` to `.env`:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
```

Once configured, restart the dev server or rebuild. OptiCare will immediately switch from Local Demo Mode to Live Supabase Mode.
