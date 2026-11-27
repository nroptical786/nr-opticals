import { createFileRoute, Link } from "@tanstack/react-router";
import { CreditCard, ArrowLeft, CheckCircle2, HelpCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_site/cancellation")({
  head: () => ({
    meta: [
      { title: "Membership Billing, Cancellation & Refund Policy — NR OPTICALS" },
      { property: "og:title", content: "Billing, Cancellation & Refunds — NR Optical" },
      { property: "og:description", content: "NR Optical membership billing, cancellation and refund policy." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      {
        name: "description",
        content:
          "Details on the ₹20/month membership billing, how to cancel anytime, and refund terms.",
      },
    ],
  }),
  component: CancellationPage,
});

function CancellationPage() {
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
          <CreditCard className="size-6" />
        </span>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Billing, Cancellation & Refunds</h1>
          <p className="text-sm text-muted-foreground">NR OPTICALS ₹20/Month Membership Plan</p>
        </div>
      </div>

      <div className="mt-8 space-y-8 rounded-2xl border border-border bg-card p-6 md:p-8 shadow-xs text-sm leading-relaxed text-foreground">
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-foreground">1. Membership Plan Overview</h2>
          <p className="text-muted-foreground">
            The NR OPTICALS Care Plus membership is billed at <strong>₹20 per month</strong> (inclusive
            of applicable taxes). It includes:
          </p>
          <ul className="space-y-2 text-muted-foreground">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" />
              <span>Complimentary computerized vision screening every 6 months.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" />
              <span>Special discounts on frames, lenses, and contact lens solutions.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" />
              <span>
                Secure online access to your historical lens power records and appointment
                scheduling.
              </span>
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-foreground">
            2. Transparent Cancellation Anytime
          </h2>
          <p className="text-muted-foreground">
            You may cancel your membership subscription at any time with no lock-in period or
            cancellation fees:
          </p>
          <ol className="list-decimal space-y-1.5 pl-5 text-muted-foreground">
            <li>
              Log into your customer portal at <strong>/portal/membership</strong>.
            </li>
            <li>Click the "Cancel Membership" button.</li>
            <li>Confirm your cancellation in the dialog.</li>
          </ol>
          <p className="text-muted-foreground">
            Upon cancellation, your subscription will remain active until the end of your current
            prepaid monthly billing cycle. No further automatic renewals will be initiated.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-foreground">
            3. Failed Payments & Grace Period
          </h2>
          <p className="text-muted-foreground">
            If an automatic monthly debit fails due to insufficient bank balance or card expiry,
            your account enters a <strong>Past Due</strong> state. You will have a 7-day grace
            period to renew or pay at the counter before membership benefits are paused.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-foreground">4. Refund Policy</h2>
          <p className="text-muted-foreground">
            <strong>Care Plus Membership Fees:</strong> The ₹20 monthly subscription fee pays for continuous
            digital portal access, prescription records preservation, and member-exclusive discounts
            during the active paid billing month. Unused membership benefits (such as complimentary
            vision screenings or frame discounts) do not convert into cash or pro-rata refunds.
            Cancellation takes effect at the end of the current paid billing cycle, terminating future
            automatic debits while retaining full membership access through the end of the paid month.
            Statutory remedies and refunds for verified accidental duplicate payments are fully preserved.
          </p>
          <p className="text-muted-foreground">
            <strong>Eyewear & Products:</strong> Customized prescription lenses cannot be refunded
            once cutting/edging has started. Uncut frames returned within 7 days in pristine, unused
            condition are eligible for exchange or store credit.
          </p>
        </section>

        <section className="space-y-3 border-t border-border pt-6">
          <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
            <HelpCircle className="size-4 text-primary" /> Questions & In-Store Support
          </h2>
          <p className="text-muted-foreground">
            Need help with your subscription or payment history? Visit us at the shop counter or{" "}
            <Link to="/contact" className="font-semibold text-primary hover:underline">
              contact our store support team
            </Link>
            .
          </p>
        </section>
      </div>
    </div>
  );
}
