# OptiCare Shop Manager

Build a polished MVP web app named "OptiCare" for a single optical shop and eye-checkup business. This is a client project developed by Ibrahim Labs, but Ibrahim Labs must not be presented as the app brand; use OptiCare branding only, with a small optional footer credit "Built by Ibrahim Labs".

Keep scope cost-conscious and easy for a non-technical shop admin to use. Deliver a premium, clean, mobile-first responsive UI with warm white backgrounds, deep navy typography, subtle blue accents, accessible contrast, consistent spacing, clear hierarchy, refined cards, and restrained motion. Do not over-engineer or pretend backend integrations are live when credentials are absent.

Build these areas:
1) Public website: home/hero, eye-checkup and optical services, offers, membership plan showing ₹10/month, YouTube video gallery using placeholder/embed URLs that an admin can later manage, contact/location section, and login/register entry points.
2) Customer portal UI: profile, membership status, next billing date, payment history, offers/benefits, eye-checkup visit history, prescription history including right/left eye SPH/CYL/AXIS and PD fields, appointment/visit information, and cancellation/status UI.
3) Admin dashboard UI: overview KPI cards, customer search/filter/table, customer detail profile with timeline of visits/checkups/prescriptions/purchases/payments/subscription events, subscriptions with active/past-due/cancelled/expired states, payments, offers management, YouTube video link management, and simple settings for shop details and subscription price. Make forms and navigation functional with sensible demo data and realistic empty/loading/error states.
4) Authentication and data architecture should be Supabase-ready, with clear role boundaries for admin and customers and RLS planned for customer-specific records. If a Supabase connection is not configured, clearly use demo data and do not claim records are persisted.
5) Razorpay recurring billing must not be simulated as real. Create a clear integration-ready subscription/payment flow placeholder; explain that live automatic debits require Razorpay subscription setup, customer mandate/authorization, server-side verification and webhook handling. Do not expose secrets in client code.
6) Keep eye-checkup records as administrative recordkeeping, not medical diagnosis. Protect health/prescription information with role-based access.
7) Use reusable components, clean route structure, polished mobile navigation, form validation, confirmation for destructive actions, and responsive layouts. Ensure buttons have meaningful behavior within the MVP.
Start by implementing the core UI and navigation with demo data. Do not publish/deploy without being asked.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/fe76aef7-2f58-4bf2-a8b1-29c24be893a2).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
