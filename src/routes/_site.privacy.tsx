import { createFileRoute, Link } from "@tanstack/react-router";
import { ShieldCheck, ArrowLeft, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_site/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy & Health Data Protection — NR OPTICALS" },
      { property: "og:title", content: "Privacy & Health Data Protection — NR Optical" },
      { property: "og:description", content: "How NR Optical protects your contact details, optical records and payment information." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      {
        name: "description",
        content:
          "How NR OPTICALS safeguards your optical records, contact details, and payment information.",
      },
    ],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <div className="container-page max-w-4xl py-12">
      <Button
        variant="ghost"
        size="sm"
        asChild
        className="mb-6 -ml-2 text-muted-foreground hover:text-foreground"
      >
        <Link to="/">
          <ArrowLeft className="mr-1.5 size-4" /> Back to Home
        </Link>
      </Button>

      <div className="flex items-center gap-3">
        <span className="grid size-10 place-items-center rounded-xl bg-sky-soft text-primary">
          <ShieldCheck className="size-6" />
        </span>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Privacy Policy & Record Protection</h1>
          <p className="text-sm text-muted-foreground">
            Effective Date: October 2026 · NR OPTICALS
          </p>
        </div>
      </div>

      <div className="mt-8 space-y-8 rounded-2xl border border-border bg-card p-6 md:p-8 shadow-xs text-sm leading-relaxed text-foreground">
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
            <Lock className="size-4 text-primary" /> 1. Overview & Commitment
          </h2>
          <p className="text-muted-foreground">
            NR OPTICALS ("we", "our", or "the shop") is committed to protecting the privacy of our
            customers. This Privacy Policy details how we collect, use, and protect your personal
            contact details, spectacle prescriptions, eye checkup history, and billing records.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-foreground">
            2. Sensitive Optical & Vision Records
          </h2>
          <p className="text-muted-foreground">
            Eye checkup records and spectacle lens powers (SPH, CYL, AXIS, Pupillary Distance)
            recorded in your NR OPTICALS account are administrative customer records maintained solely
            to assist in ordering correct prescription lenses and providing continuity of optical
            care.
          </p>
          <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
            <li>
              We do not sell, rent, or trade your prescription records with any third-party
              advertisers.
            </li>
            <li>
              Your vision records are strictly restricted by Row Level Security (RLS) so that only
              you and authorized shop staff can access them.
            </li>
            <li>
              These records are for vision aid dispensing and reference only, and do not constitute
              a hospital medical record or medical diagnosis.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-foreground">
            3. Payment & Billing Information
          </h2>
          <p className="text-muted-foreground">
            For membership subscriptions (₹20/month) and counter payments:
          </p>
          <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
            <li>
              NR OPTICALS does not store your credit card numbers, CVVs, debit card PINs, or UPI
              security credentials on our servers.
            </li>
            <li>
              Recurring billing authorizations are handled directly by PCI-DSS certified payment
              processors (e.g., Razorpay).
            </li>
            <li>
              We only retain provider transaction reference IDs, timestamped statuses, and billing
              amounts for accounting and audit verification.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-foreground">
            4. Data Retention & Deletion Rights
          </h2>
          <p className="text-muted-foreground">
            You may request an export or complete deletion of your account and associated optical
            records at any time by speaking to shop administration or sending a written request to
            the shop email.
          </p>
        </section>

        <section className="space-y-3 border-t border-border pt-6">
          <h2 className="text-lg font-semibold text-foreground">5. Contact Information</h2>
          <p className="text-muted-foreground">
            If you have questions regarding this Privacy Policy or wish to exercise your data
            rights, please contact our privacy representative in-store or via email at
            care@nropticals.in.
          </p>
        </section>
      </div>
    </div>
  );
}
