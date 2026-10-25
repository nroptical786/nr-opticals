import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight, CalendarCheck, ShieldCheck, Glasses } from "lucide-react";
import { Button } from "@/components/ui/button";
import heroImg from "@/assets/hero-optical.jpg";
import { MembershipCard, OffersGrid, SectionTitle, ServicesGrid, VideoGrid } from "@/components/public-sections";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/_site/")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "OptiCare — Eye checkups, frames & lenses" },
      { name: "description", content: "Friendly eye checkups, quality frames and lenses, and a ₹10/month membership with member offers." },
      { property: "og:title", content: "OptiCare — Eye checkups, frames & lenses" },
      { property: "og:description", content: "Eye checkups, eyewear and a ₹10/month membership." },
    ],
  }),
  component: Home,
});

function Home() {
  const { settings } = useStore();
  return (
    <>
      <section className="relative overflow-hidden">
        <img src={heroImg} alt="Eyeglass frames on display in an optical shop" width={1600} height={1104} className="hero-image" />
        <div className="hero-shade absolute inset-0" />
        <div className="container-page relative py-12 md:py-20">
          <div className="fade-up max-w-xl">
            <p className="inline-flex items-center gap-2 text-xs font-semibold text-sky"><Glasses className="size-4" /> EYE CARE · EYEWEAR · MEMBERSHIP</p>
            <h1 className="mt-5 text-4xl font-semibold leading-tight sm:text-5xl lg:text-6xl">OptiCare</h1>
            <p className="mt-3 text-2xl font-medium">Clear vision. Thoughtful care.</p>
            <p className="mt-5 max-w-md text-lg text-muted-foreground">{settings.tagline} Join our membership for just ₹{settings.membershipPrice}/month.</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button size="lg" asChild><Link to="/contact"><CalendarCheck /> Book an eye checkup</Link></Button>
              <Button size="lg" variant="outline" asChild><Link to="/membership">View membership <ArrowRight /></Link></Button>
            </div>
            <div className="mt-8 flex items-center gap-2 text-sm text-muted-foreground"><ShieldCheck className="size-4 text-success" /> Demo shop · Explore your account or shop dashboard.</div>
          </div>
        </div>
      </section>

      <section className="container-page py-16">
        <SectionTitle eyebrow="Services" title="Everything for your eyes, under one roof" />
        <ServicesGrid />
      </section>

      <section className="border-y bg-secondary/50 py-16">
        <div className="container-page">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionTitle eyebrow="Offers" title="Current offers" />
            <Button variant="link" asChild><Link to="/offers">All offers <ArrowRight /></Link></Button>
          </div>
          <OffersGrid limit={3} />
        </div>
      </section>

      <section className="container-page py-16 text-center">
        <div className="mx-auto max-w-2xl"><SectionTitle eyebrow="Membership" title="Small fee. Big benefits." /></div>
        <MembershipCard />
      </section>

      <section className="container-page pb-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionTitle eyebrow="Learn" title="Eye-care videos" />
          <Button variant="link" asChild><Link to="/videos">See all <ArrowRight /></Link></Button>
        </div>
        <VideoGrid limit={3} />
      </section>
    </>
  );
}
