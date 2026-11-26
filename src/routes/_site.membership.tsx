import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight, Check, CreditCard, MessageCircle, Phone, ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useStore } from "@/lib/store";
import { formatINR } from "@/lib/format";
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
  const { plans, settings } = useStore();
  const phone = settings.phone || business.phone;
  const phoneLink = `tel:${phone.replace(/\s+/g, "")}`;
  const whatsappNumber = (settings.whatsapp || phone).replace(/\D/g, "");
  const whatsappLink = whatsappNumber ? `https://wa.me/${whatsappNumber}` : business.whatsappLink;
  const activePrice = settings.membershipPrice || business.membershipPriceRupees;

  return (
    <>
      <PageIntro
        eyebrow="Care Plus"
        title="A small monthly extra for your eyes."
        description={`Care Plus is the shop's membership: a modest ₹${activePrice} monthly amount that keeps your checkups regular, grants 70% off frames, and keeps your prescription in one secure place.`}
      >
        <Button asChild className="h-12 gap-2 rounded-full px-6 font-semibold">
          <Link to="/activate">
            <CreditCard aria-hidden="true" className="size-4" />
            Join Online Now
          </Link>
        </Button>
        <Button asChild variant="outline" className="h-12 gap-2 rounded-full border-brand-rule bg-brand-surface px-6 font-semibold">
            <a href={phoneLink}>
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
                {formatRupees(activePrice)}
              </span>
              <span className="text-[14px] text-primary-foreground/65">/ month</span>
            </div>
            <p className="mt-5 max-w-[340px] text-[14px] leading-7 text-primary-foreground/70">
              Only ₹{activePrice} every month. No hidden charges, no lock-in contract. Cancel anytime from your account.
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

      {/* Available Membership Plans Grid (Dynamic Multiple Plans) */}
      {plans && plans.length > 0 && (
        <section className="site-shell py-14 border-b border-brand-rule">
          <div className="text-center max-w-xl mx-auto mb-10">
            <Eyebrow>Flexible Tiers</Eyebrow>
            <h2 className="mt-3 font-display text-[28px] font-semibold text-brand-ink sm:text-[36px]">
              Choose the Care Plus plan that fits you
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Compare options and join online with instant optical benefits and digitized prescriptions.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 max-w-5xl mx-auto">
            {plans.map((p) => (
              <div
                key={p.id}
                className={`relative flex flex-col justify-between rounded-3xl border p-6 transition-all shadow-xs ${p.isRecommended
                    ? "border-brand-blue bg-brand-surface ring-2 ring-brand-blue/20"
                    : "border-brand-rule bg-brand-background hover:border-brand-blue/40"
                  }`}
              >
                {p.isRecommended && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-brand-blue px-3 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-2xs">
                    Recommended
                  </div>
                )}
                <div>
                  <h3 className="font-display text-lg font-bold text-brand-ink">{p.name}</h3>
                  <div className="mt-3 flex items-baseline gap-1">
                    <span className="font-display text-3xl font-black text-brand-ink">{formatINR(p.amountInr)}</span>
                    <span className="text-xs text-muted-foreground font-medium">/ {p.billingInterval}</span>
                  </div>
                  <p className="mt-3 text-xs text-muted-foreground leading-relaxed">
                    {p.description || "Includes full regular checkup privileges and exclusive 70% optical frame discount."}
                  </p>
                  <ul className="mt-4 space-y-2 text-xs text-muted-foreground">
                    <li className="flex items-center gap-2">
                      <Check className="size-3.5 text-brand-blue shrink-0" />
                      <span>Complimentary eye exam</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="size-3.5 text-brand-blue shrink-0" />
                      <span>70% off frames & lenses</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="size-3.5 text-brand-blue shrink-0" />
                      <span>24/7 Digital prescription vault</span>
                    </li>
                  </ul>
                </div>

                <div className="mt-6 pt-4 border-t border-brand-rule">
                  <Button asChild className="w-full h-11 rounded-full font-semibold text-xs shadow-xs">
                    <Link to="/activate">
                      Subscribe for {formatINR(p.amountInr)}
                    </Link>
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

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
                Activate ₹{activePrice} Plan
              </Link>
            </Button>
            <Button asChild variant="outline" className="h-12 gap-2 rounded-full border-brand-rule bg-brand-surface px-6 font-semibold">
                <a href={phoneLink}>
                  <Phone aria-hidden="true" className="size-4" />
                  Call {phone}
                </a>
            </Button>
            <Button asChild variant="outline" className="h-12 gap-2 rounded-full border-brand-rule bg-brand-surface px-6 font-semibold">
                <a href={whatsappLink} target="_blank" rel="noreferrer">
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
            <div>
              <p className="font-bold text-foreground">What is the membership refund policy?</p>
              <p>The ₹20/month subscription fee pays for access and benefits during the active paid month. Unused benefits do not convert to cash refunds. When you cancel, future renewals stop immediately while you retain access through the end of your prepaid monthly billing period. Duplicate charge remedies are fully protected.</p>
            </div>
          </div>
        </div>
      </section>

      <ContactStrip />
    </>
  );
}
