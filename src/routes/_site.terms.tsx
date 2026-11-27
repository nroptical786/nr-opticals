import { createFileRoute, Link } from "@tanstack/react-router";
import { FileText, ArrowLeft, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_site/terms")({
  head: () => ({
    meta: [
      { title: "Terms of Service & Optical Care Disclaimer — NR OPTICALS" },
      { property: "og:title", content: "Terms of Service — NR Optical" },
      { property: "og:description", content: "Terms governing NR Optical services and optical recordkeeping." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      {
        name: "description",
        content:
          "Terms governing use of NR OPTICALS shop manager, services, and optical recordkeeping.",
      },
    ],
  }),
  component: TermsPage,
});

function TermsPage() {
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
          <FileText className="size-6" />
        </span>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Terms of Service</h1>
          <p className="text-sm text-muted-foreground">NR OPTICALS Services Agreement</p>
        </div>
      </div>

      <div className="mt-8 space-y-8 rounded-2xl border border-border bg-card p-6 md:p-8 shadow-xs text-sm leading-relaxed text-foreground">
        <div className="flex items-start gap-3 rounded-xl border border-warning/30 bg-warning/10 p-4 text-warning-foreground">
          <AlertCircle className="size-5 shrink-0 text-warning" />
          <div className="space-y-1">
            <p className="font-semibold text-foreground">
              Important Optical Care & Non-Diagnostic Disclaimer
            </p>
            <p className="text-xs text-muted-foreground">
              NR OPTICALS provides vision testing, refractive power measurements, and optical eyewear
              dispensing. Vision tests conducted in-store are non-invasive refractive checks to
              establish spectacle or contact lens powers. They are NOT a medical diagnosis of ocular
              pathology (such as glaucoma, macular degeneration, cataracts, or retinal detachments).
              If you experience sudden vision loss, severe eye pain, flashes of light, or symptoms
              of ocular disease, you must immediately consult a qualified medical ophthalmologist.
            </p>
          </div>
        </div>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-foreground">1. Services & Shop Operations</h2>
          <p className="text-muted-foreground">
            NR OPTICALS operates as a single physical optical shop offering spectacle frames, optical
            lenses, contact lenses, computerized vision screening, and maintenance services.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-foreground">
            2. Customer Account Responsibilities
          </h2>
          <p className="text-muted-foreground">
            When creating an account, you agree to provide accurate and truthful contact
            information. You are responsible for safeguarding your login credentials. If you detect
            unauthorized access to your account, please notify the shop immediately.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-foreground">
            3. Eyewear Customization & Pickups
          </h2>
          <p className="text-muted-foreground">
            Custom prescription lenses are fabricated specifically according to the recorded optical
            parameters. Customers will be notified upon order completion and are requested to
            collect customized spectacles within 30 days of notification.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-foreground">
            4. Care Plus Membership & Refund Policy
          </h2>
          <p className="text-muted-foreground">
            Care Plus membership is billed at ₹20 per month (inclusive of applicable taxes) on a
            recurring basis via authorized UPI AutoPay or counter billing. Membership entitles the
            account holder to exclusive in-store discounts, semi-annual complimentary vision
            screenings, and permanent cloud prescription storage. Membership fees pay for access
            during the paid billing period and are non-refundable once billed; unused benefits do
            not convert to cash or pro-rata refunds. Members may cancel at any time through the
            customer portal to stop future renewals while retaining full benefits through the end
            of the current prepaid monthly billing cycle. Statutory remedies and protections against
            duplicate charges remain fully honored.
          </p>
        </section>

        <section className="space-y-3 border-t border-border pt-6">
          <h2 className="text-lg font-semibold text-foreground">5. Governing Law</h2>
          <p className="text-muted-foreground">
            These terms are governed by and construed in accordance with the laws of India. Any
            disputes relating to shop purchases or services shall be subject to the exclusive
            jurisdiction of the local consumer and civil courts.
          </p>
        </section>
      </div>
    </div>
  );
}
