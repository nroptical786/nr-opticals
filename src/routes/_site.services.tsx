import { createFileRoute } from "@tanstack/react-router";
import {
  CalendarClock,
  Glasses,
  MessageCircle,
  Phone,
  ScanEye,
  Wrench,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  ArrowAction,
  ContactStrip,
  Eyebrow,
  PageIntro,
  SectionMark,
  VisitAction,
} from "@/components/site-chrome";
import { business, opticalServices } from "@/lib/nr-optical";
import { useStore } from "@/lib/store";

const serviceIcons = {
  frames: Glasses,
  lenses: ScanEye,
  checkup: CalendarClock,
  repair: Wrench,
} as const;

export const Route = createFileRoute("/_site/services")({
  head: () => ({
    meta: [
      { title: "Our services — NR Optical, Hyderabad" },
      {
        name: "description",
        content:
          "70% off frames, prescription lenses, checkups for Care Plus members, and frame fitting and repairs at NR Optical in Hyderabad.",
      },
      { property: "og:title", content: "Our services — NR Optical" },
      {
        property: "og:description",
        content:
          "Frames with 70% discount, prescription lenses, checkups, and fittings — talk to the shop about what you need.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ServicesPage,
});

  function ServicesPage() {
    const { settings } = useStore();
    const phone = settings.phone || business.phone;
    const phoneLink = `tel:${phone.replace(/\s+/g, "")}`;
    const whatsappNumber = (settings.whatsapp || phone).replace(/\D/g, "");
    const whatsappLink = whatsappNumber ? `https://wa.me/${whatsappNumber}` : business.whatsappLink;

    return (
        <>
          <PageIntro
            eyebrow="Our services"
            title="Frames, lenses, and a hand with the fitting."
            description="A clear overview of the services we provide. Every visit starts with a friendly conversation, so feel free to call or drop by before you decide."
          >
            <Button asChild className="h-12 gap-2 rounded-full px-6 font-semibold">
              <a href={phoneLink}>
                <Phone aria-hidden="true" className="size-4" />
                Call {phone}
              </a>
            </Button>
            <VisitAction />
          </PageIntro>

          <section className="border-y border-brand-rule bg-brand-surface">
            <div className="site-shell grid gap-px bg-brand-rule sm:grid-cols-2">
              {opticalServices.map((service) => {
                const Icon = serviceIcons[service.icon];
                return (
                  <article key={service.number} className="bg-brand-surface px-6 py-8 sm:px-8 sm:py-10">
                    <div className="flex items-start justify-between gap-4">
                      <SectionMark>
                        <Icon aria-hidden="true" className="size-5" strokeWidth={1.7} />
                      </SectionMark>
                      <span className="text-[11px] font-medium tabular-nums text-brand-blue">
                        {service.number}
                      </span>
                    </div>
                    <h2 className="mt-6 font-display text-[22px] font-semibold leading-snug text-brand-ink">
                      {service.title}
                    </h2>
                    <p className="mt-3 max-w-[420px] text-[14px] leading-7 text-muted-foreground">
                      {service.description}
                    </p>
                    <div className="mt-6">
                      <ArrowAction to="/contact">Talk to us about this</ArrowAction>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          <section className="site-shell grid gap-10 py-16 sm:py-20 lg:grid-cols-[0.85fr_1.15fr] lg:items-center lg:gap-16">
            <div>
              <Eyebrow>Start with a conversation</Eyebrow>
              <h2 className="mt-4 max-w-[480px] font-display text-[32px] font-semibold leading-[1.15] text-brand-ink sm:text-[42px]">
                We help you choose what fits your face and life.
              </h2>
              <p className="mt-4 max-w-[460px] text-[15px] leading-7 text-muted-foreground">
                Whether you are picking out new spectacles, replacing scratched lenses, or looking for blue-cut computer glasses, we take time to help you find the right fit with our standard 70% frame discount.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button asChild className="h-12 gap-2 rounded-full px-6 font-semibold">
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

            <div className="rounded-2xl border border-brand-rule bg-brand-tint p-6 sm:p-8">
              <h3 className="font-display text-[20px] font-semibold text-brand-ink">
                70% Discount Policy
              </h3>
              <p className="mt-3 text-[14px] leading-7 text-muted-foreground">
                All customers and Care Plus members enjoy an automatic 70% discount applied to the entire collection of frames and glasses. For example, a ₹1,000 designer frame is available for just ₹300.
              </p>
              <div className="mt-6 border-t border-brand-rule/60 pt-4 flex items-center justify-between text-xs font-semibold text-brand-ink">
                <span>Example: Frame MRP ₹1,000</span>
                <span className="text-brand-blue">Final Price: ₹300 (70% Off)</span>
              </div>
            </div>
          </section>

          <ContactStrip />
        </>
        );
}
