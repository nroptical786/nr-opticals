import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, Check, CreditCard, MessageCircle, Phone, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  ContactStrip,
  Eyebrow,
  PageIntro,
  VisitAction,
} from "@/components/site-chrome";
import {
  business,
  formatRupees,
  membershipBenefits,
} from "@/lib/nr-optical";

export const Route = createFileRoute("/_site/membership")({
  head: () => ({
    meta: [
      { title: "Care Plus membership — NR Optical" },
      {
        name: "description",
        content:
        "Care Plus is a ₹20 monthly membership at NR Optical: a checkup every six months, 70% off frames and glasses, and a digital prescription history.",
      },
      { property: "og:title", content: "Care Plus — ₹20 a month at NR Optical" },
      {
        property: "og:description",
        content:
          "A small ₹20/month membership for a regular checkup, 70% frame discount, and your prescription history.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MembershipPage,
});

function MembershipPage() {
  return (
    <>
      <PageIntro
        eyebrow="Care Plus"
        title="A small monthly extra for your eyes."
        description="Care Plus is the shop's membership: a modest ₹20 monthly amount that keeps your checkups regular, grants 70% off frames, and keeps your prescription in one secure place."
      >
        <Button asChild className="h-12 gap-2 rounded-full px-6 font-semibold">
          <Link to="/activate">
            <CreditCard aria-hidden="true" className="size-4" />
            Join Online Now
          </Link>
        </Button>
        <Button asChild variant="outline" className="h-12 gap-2 rounded-full border-brand-rule bg-brand-surface px-6 font-semibold">
          <a href={business.phoneLink}>
            <Phone aria-hidden="true" className="size-4" />
            Ask the shop
          </a>
        </Button>
        <VisitAction />
      </PageIntro>

      <section className="border-y border-brand-rule bg-brand-ink text-primary-foreground">
        <div className="site-shell grid gap-10 py-14 sm:py-[72px] lg:grid-cols-[0.8fr_1.2fr] lg:items-center lg:gap-16">
          <div>
            <Eyebrow className="text-brand-sky">The price</Eyebrow>
            <div className="mt-5 inline-flex items-baseline gap-2">
              <span className="font-display text-[52px] font-semibold leading-none">
                {formatRupees(business.membershipPriceRupees)}
              </span>
              <span className="text-[14px] text-primary-foreground/65">/ month</span>
            </div>
            <p className="mt-5 max-w-[340px] text-[14px] leading-7 text-primary-foreground/70">
              Only ₹20 every month. No hidden charges, no lock-in contract. Cancel anytime from your account.
            </p>
            <div className="mt-7">
              <Button asChild className="h-12 gap-2 rounded-full bg-brand-blue text-white hover:bg-brand-blue/90 px-6 font-semibold">
                <Link to="/activate">
                  Activate Membership <ArrowUpRight aria-hidden="true" className="size-4" />
                </Link>
              </Button>
            </div>
          </div>
          <ul className="grid gap-0 border-y border-primary-foreground/20 sm:grid-cols-2 sm:gap-x-8">
            {membershipBenefits.map((benefit) => (
              <li
                key={benefit}
                className="flex min-h-[65px] items-center gap-3 border-b border-primary-foreground/15 py-4 text-[14px] leading-5 text-primary-foreground/85 last:border-b-0 sm:odd:pr-4 sm:nth-last-2:border-b-0"
              >
                <span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary-foreground/10 text-brand-sky">
                  <Check aria-hidden="true" className="size-3.5" />
                </span>
                {benefit}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="site-shell grid gap-10 py-16 sm:py-20 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
        <div>
          <Eyebrow>How joining works</Eyebrow>
          <h2 className="mt-4 max-w-[520px] font-display text-[32px] font-semibold leading-[1.15] text-brand-ink sm:text-[40px]">
            Join online or visit our Hyderabad shop.
          </h2>
          <p className="mt-4 max-w-[520px] text-[15px] leading-7 text-muted-foreground">
            You can activate your membership online in less than 2 minutes using Razorpay UPI AutoPay, or visit the counter at NR Optical in Mustafa Shaheen Nagar where our staff can set up your Care Plus pass.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild className="h-12 gap-2 rounded-full px-6 font-semibold">
              <Link to="/activate">
                <ShieldCheck aria-hidden="true" className="size-4" />
                Activate ₹20 Plan
              </Link>
            </Button>
            <Button asChild variant="outline" className="h-12 gap-2 rounded-full border-brand-rule bg-brand-surface px-6 font-semibold">
              <a href={business.phoneLink}>
                <Phone aria-hidden="true" className="size-4" />
                Call {business.phone}
              </a>
            </Button>
            <Button asChild variant="outline" className="h-12 gap-2 rounded-full border-brand-rule bg-brand-surface px-6 font-semibold">
              <a href={business.whatsappLink} target="_blank" rel="noreferrer">
                <MessageCircle aria-hidden="true" className="size-4 text-emerald-600" />
                WhatsApp us
              </a>
            </Button>
          </div>
        </div>

        <div className="rounded-2xl border border-brand-rule bg-brand-tint p-6 sm:p-8 space-y-4">
          <h3 className="font-display text-[20px] font-semibold text-brand-ink">
            Care Plus FAQ
          </h3>
          <div className="space-y-3 text-xs leading-relaxed text-muted-foreground">
            <div>
              <p className="font-bold text-foreground">How do I access the 70% discount?</p>
              <p>Show your active member pass on your phone when visiting the shop to receive 70% off any frame.</p>
            </div>
            <div>
              <p className="font-bold text-foreground">When is my free checkup available?</p>
              <p>Every six months from your activation date, book via the portal or walk into the shop.</p>
            </div>
            <div>
              <p className="font-bold text-foreground">Can I cancel anytime?</p>
              <p>Yes. You can cancel with one click in your customer portal anytime without penalty.</p>
            </div>
          </div>
        </div>
      </section>

      <ContactStrip />
    </>
  );
}
