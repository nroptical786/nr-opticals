import { createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight, MapPin, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  ArrowAction,
  ContactStrip,
  Eyebrow,
  PageIntro,
  SectionMark,
} from "@/components/site-chrome";
import { business, opticalServices } from "@/lib/nr-optical";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/_site/about")({
  head: () => ({
    meta: [
      { title: "About us — NR Optical, Hyderabad" },
      {
        name: "description",
        content:
          "NR Optical is an independent eyewear shop in Mustafa Shaheen Nagar, Pahadi Shareef Road, Hyderabad — frames, lenses, fittings, and Care Plus.",
      },
      { property: "og:title", content: "About NR Optical" },
      {
        property: "og:description",
        content:
          "An independent eyewear shop in Mustafa Shaheen Nagar, Hyderabad, helping people find frames and lenses that suit them.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  const { settings } = useStore();
  const phone = settings.phone || business.phone;
  const phoneLink = `tel:${phone.replace(/\s+/g, "")}`;

  return (
    <>
      <PageIntro
        eyebrow="About us"
        title="A neighbourhood optical shop in Hyderabad."
        description="NR Optical is a modern, independent eyewear boutique located in Mustafa Shaheen Nagar on Pahadi Shareef Road. Our philosophy is simple: help you see clearly with precision lenses, offer considered frames at 70% discount, and make choosing spectacles unhurried and comfortable."
      >
        <Button asChild className="h-12 gap-2 rounded-full px-6 font-semibold">
            <a href={phoneLink}>
              <Phone aria-hidden="true" className="size-4" />
              Call the shop
            </a>
        </Button>
        <Button
          asChild
          variant="outline"
          className="h-12 gap-2 rounded-full border-brand-rule bg-brand-surface px-6 font-semibold"
        >
          <a href={business.mapsLink} target="_blank" rel="noreferrer">
            <MapPin aria-hidden="true" className="size-4" />
            Directions
            <ArrowUpRight aria-hidden="true" className="size-4" />
          </a>
        </Button>
      </PageIntro>

      <section className="border-y border-brand-rule bg-brand-surface">
        <div className="site-shell grid gap-10 py-14 sm:py-16 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
          <div>
            <Eyebrow>What we are about</Eyebrow>
            <h2 className="mt-4 max-w-[430px] font-display text-[30px] font-semibold leading-[1.16] text-brand-ink sm:text-[38px]">
              Glasses are something you wear all day.
            </h2>
          </div>
          <div className="grid gap-5 text-[15px] leading-7 text-muted-foreground">
            <p>
              So they should fit properly, suit the way you see yourself, and be easy to ask
              questions about. That is the part we try to get right — talking through what you
              need rather than pointing at a shelf.
            </p>
            <p>
              Most visits are about frames and prescription lenses. Fittings, adjustments, and
              repairs are part of the same conversation, and Care Plus members can request a
              checkup every six months.
            </p>
            <p>
              If you are not sure what you need yet, call and ask. It is easier to help when we
              know what you are looking for.
            </p>
          </div>
        </div>
      </section>

      <section className="site-shell py-16 sm:py-20">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <div>
            <Eyebrow>What we look after</Eyebrow>
            <h2 className="mt-4 max-w-[520px] font-display text-[32px] font-semibold leading-tight text-brand-ink sm:text-[42px]">
              The everyday of an optical shop.
            </h2>
          </div>
          <ArrowAction to="/services">Explore services</ArrowAction>
        </div>
        <div className="mt-9 grid gap-px border border-brand-rule bg-brand-rule sm:grid-cols-2">
          {opticalServices.map((service) => (
            <div key={service.number} className="bg-brand-background p-6 sm:p-8">
              <span className="text-[11px] font-medium text-brand-blue">{service.number}</span>
              <h3 className="mt-3 font-display text-lg font-semibold text-brand-ink">
                {service.title}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                {service.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      <ContactStrip />
    </>
  );
}
