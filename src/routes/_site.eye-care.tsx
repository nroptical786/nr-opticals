import { createFileRoute } from "@tanstack/react-router";
import { HeartHandshake, MessageCircle, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  ContactStrip,
  Eyebrow,
  PageIntro,
} from "@/components/site-chrome";
import { business, eyeCareNotes } from "@/lib/nr-optical";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/_site/eye-care")({
  head: () => ({
    meta: [
      { title: "Eye care notes — NR Optical, Hyderabad" },
      {
        name: "description",
        content:
          "Simple, practical notes on looking after your lenses, frames, and eyes between visits to NR Optical in Hyderabad.",
      },
      { property: "og:title", content: "Eye care notes — NR Optical" },
      {
        property: "og:description",
        content:
          "Small habits for your lenses, frames, and eyes — plus when to ask the shop for a hand.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: EyeCarePage,
});

function EyeCarePage() {
  const { settings } = useStore();
  const phone = settings.phone || business.phone;
  const phoneLink = `tel:${phone.replace(/\s+/g, "")}`;
  const whatsappNumber = (settings.whatsapp || phone).replace(/\D/g, "");
  const whatsappLink = whatsappNumber ? `https://wa.me/${whatsappNumber}` : business.whatsappLink;

  return (
    <>
      <PageIntro
        eyebrow="Eye care"
        title="A little care goes a long way."
        description="Nothing here is complicated. These are the everyday habits that keep your glasses comfortable and your sight easy to talk about."
      />

      <section className="border-y border-brand-rule bg-brand-surface">
        <div className="site-shell grid gap-px bg-brand-rule sm:grid-cols-3">
          {eyeCareNotes.map((note, index) => (
            <article key={note.title} className="bg-brand-surface px-6 py-8 sm:px-7 sm:py-10">
              <span className="text-[11px] font-medium tabular-nums text-brand-blue">
                {String(index + 1).padStart(2, "0")}
              </span>
              <h2 className="mt-4 font-display text-[20px] font-semibold leading-snug text-brand-ink">
                {note.title}
              </h2>
              <p className="mt-3 text-[13px] leading-6 text-muted-foreground">{note.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="site-shell grid gap-10 py-16 sm:py-20 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
        <div>
          <Eyebrow>When to ask for a hand</Eyebrow>
          <h2 className="mt-4 max-w-[420px] font-display text-[32px] font-semibold leading-[1.15] text-brand-ink sm:text-[40px]">
            If something feels off, say so early.
          </h2>
          <p className="mt-4 max-w-[420px] text-[14px] leading-7 text-muted-foreground">
            A checkup is included with Care Plus every six months, and you can request one by
            contacting the shop. If your sight changes, or your glasses stop feeling right, get
            in touch rather than waiting it out.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Button asChild className="h-12 gap-2 rounded-full px-6 font-semibold">
                <a href={phoneLink}>
                  <Phone aria-hidden="true" className="size-4" />
                  Call {phone}
                </a>
            </Button>
            <Button
              asChild
              variant="outline"
              className="h-12 gap-2 rounded-full border-brand-rule bg-brand-surface px-6 font-semibold"
            >
                <a href={whatsappLink} target="_blank" rel="noreferrer">
                  <MessageCircle aria-hidden="true" className="size-4 text-emerald-600" />
                  Message on WhatsApp
                </a>
            </Button>
          </div>
        </div>
        <div className="border border-brand-rule bg-brand-tint px-6 py-7 sm:px-8 sm:py-8 rounded-2xl">
          <div className="flex items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-full border border-brand-rule bg-brand-surface text-brand-blue">
              <HeartHandshake aria-hidden="true" className="size-5" strokeWidth={1.7} />
            </span>
            <h3 className="font-display text-[19px] font-semibold text-brand-ink">
              These notes are not a medical diagnosis
            </h3>
          </div>
          <p className="mt-5 text-[14px] leading-7 text-muted-foreground">
            What is on this page is everyday optical upkeep — cleaning lenses, resting your eyes, and
            protecting frame hinges. Spectacle powers are determined through computerized refraction
            tests and optometric evaluation. If you experience sudden vision changes, flashes, or persistent eye pain, visit an ophthalmologist immediately.
          </p>
        </div>
      </section>

      <ContactStrip />
    </>
  );
}
