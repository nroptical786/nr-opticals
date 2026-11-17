import { Link, createFileRoute } from "@tanstack/react-router";
import {
  ArrowRight,
  CalendarCheck,
  ShieldCheck,
  Glasses,
  MapPin,
  Clock,
  Phone,
  Mail,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import heroImg from "@/assets/hero-optical.jpg";
import {
  MembershipCard,
  OffersGrid,
  SectionTitle,
  ServicesGrid,
  VideoGrid,
} from "@/components/public-sections";
import { MobileHomeScreen } from "@/components/mobile-home-screen";
import { useStore } from "@/lib/store";
import { formatINR } from "@/lib/format";

export const Route = createFileRoute("/_site/")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "NR OPTICALS — Premium Vision Care" },
      {
        name: "description",
        content:
          "Friendly computerized eye checkups, quality frames & lenses, and ₹20/month membership with member perks.",
      },
      { property: "og:title", content: "NR OPTICALS — Premium Vision Care" },
      {
        property: "og:description",
        content: "Eye checkups, frames, lenses and ₹20/month membership.",
      },
    ],
  }),
  component: Home,
});

function Home() {
  const { settings } = useStore();
  return (
    <>
      {/* Mobile-Only Dedicated App Homepage */}
      <div className="block md:hidden">
        <MobileHomeScreen />
      </div>

      {/* Desktop-Only Full Showcase Website */}
      <div className="hidden md:block">
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-card">
          <img
            src={heroImg}
            alt="Eyeglass frames on display in NR OPTICALS shop"
            width={1600}
            height={1104}
            className="hero-image"
          />
          <div className="hero-shade absolute inset-0" />
          <div className="container-page relative py-12 md:py-24">
            <div className="fade-up max-w-xl">
              <div className="flex items-center gap-3.5 mb-5">
                <img
                  src="/nr-opticals-logo.svg"
                  alt="NR OPTICALS"
                  className="size-16 sm:size-20 shrink-0 rounded-[20px] bg-gradient-to-br from-sky-500 via-sky-600 to-slate-900 p-2 shadow-lg ring-1 ring-white/10 object-contain"
                  width={80}
                  height={80}
                />
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-sky/20 bg-sky-soft/90 px-3 py-1 text-[11px] font-semibold text-sky backdrop-blur-xs">
                    <Glasses className="size-3.5" />
                    <span>EYE CARE · SPECTACLES · {formatINR(settings.membershipPrice)}/MO</span>
                  </div>
                  <p className="text-xs text-muted-foreground font-medium">
                    NR OPTICALS — Premium Vision Care
                  </p>
                </div>
              </div>
              <h1 className="font-display text-4xl font-extrabold tracking-tight text-foreground sm:text-5xl lg:text-6xl">
                NR <span className="text-primary font-black">OPTICALS</span>
              </h1>
              <p className="mt-3 font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Clear vision. Thoughtful care.
              </p>
              <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg">
                {settings.tagline} Enjoy computerized vision checkups, stylish frames, custom
                anti-glare lenses, and priority benefits for just{" "}
                {formatINR(settings.membershipPrice)}/month.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button
                  size="lg"
                  asChild
                  className="bg-primary text-primary-foreground hover:bg-primary/90 shadow-md"
                >
                  <Link to="/contact">
                    <CalendarCheck className="mr-2 size-4" /> Book an Eye Checkup
                  </Link>
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  asChild
                  className="border-border hover:bg-secondary"
                >
                  <Link to="/membership">
                    View {formatINR(settings.membershipPrice)} Plan{" "}
                    <ArrowRight className="ml-2 size-4" />
                  </Link>
                </Button>
              </div>
              <div className="mt-8 flex items-center gap-2 text-xs font-medium text-muted-foreground">
                <ShieldCheck className="size-4 text-success" />
                <span>Single-shop client project · Developed by Ibrahim Labs</span>
              </div>
            </div>
          </div>
        </section>

        {/* Services Section */}
        <section className="container-page py-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionTitle
              eyebrow="Optical Services"
              title="Everything for your eyes, under one roof"
            />
            <Button variant="link" asChild className="text-primary hover:underline">
              <Link to="/services">
                All services <ArrowRight className="ml-1 size-4" />
              </Link>
            </Button>
          </div>
          <ServicesGrid />
        </section>

        {/* Offers Section */}
        <section className="border-y border-border bg-secondary/40 py-16">
          <div className="container-page">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <SectionTitle
                eyebrow="Special Offers"
                title="Exclusive seasonal & member discounts"
                text="Active members get additional benefits on lenses and spectacle upgrades."
              />
              <Button variant="link" asChild className="text-primary hover:underline">
                <Link to="/offers">
                  View all offers <ArrowRight className="ml-1 size-4" />
                </Link>
              </Button>
            </div>
            <OffersGrid limit={3} />
          </div>
        </section>

        {/* Membership Card Section */}
        <section className="container-page py-16 text-center">
          <div className="mx-auto max-w-2xl">
            <SectionTitle eyebrow="NR OPTICALS Care Plus" title="Small fee. Big optical benefits." />
          </div>
          <MembershipCard />
        </section>

        {/* Video Gallery Section */}
        <section className="border-t border-border bg-card/40 py-16">
          <div className="container-page">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <SectionTitle
                eyebrow="Educational Guides"
                title="Eye-care & spectacle maintenance videos"
                text="Short YouTube guides from our optometrists on taking care of your vision and eyewear."
              />
              <Button variant="link" asChild className="text-primary hover:underline">
                <Link to="/videos">
                  Browse all videos <ArrowRight className="ml-1 size-4" />
                </Link>
              </Button>
            </div>
            <VideoGrid limit={3} />
          </div>
        </section>

        {/* Shop Location & Hours Section */}
        <section className="container-page py-16">
          <div className="rounded-3xl border border-border bg-card p-8 md:p-12 shadow-sm">
            <div className="grid gap-8 lg:grid-cols-2 lg:items-center">
              <div className="space-y-5">
                <SectionTitle eyebrow="Visit Us" title="Come see us at our shop" />
                <div className="space-y-4 text-sm text-muted-foreground">
                  <div className="flex items-start gap-3">
                    <MapPin className="mt-1 size-5 shrink-0 text-primary" />
                    <div>
                      <p className="font-semibold text-foreground">NR OPTICALS Clinic & Store</p>
                      <p className="mt-0.5">{settings.address}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Clock className="mt-1 size-5 shrink-0 text-primary" />
                    <div>
                      <p className="font-semibold text-foreground">Opening Hours</p>
                      <p className="mt-0.5">{settings.hours}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Phone className="mt-1 size-5 shrink-0 text-primary" />
                    <div>
                      <p className="font-semibold text-foreground">Phone & WhatsApp</p>
                      <p className="mt-0.5">{settings.phone}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Mail className="mt-1 size-5 shrink-0 text-primary" />
                    <div>
                      <p className="font-semibold text-foreground">Customer Support</p>
                      <p className="mt-0.5">{settings.email}</p>
                    </div>
                  </div>
                </div>
                <div className="pt-2">
                  <Button
                    asChild
                    className="bg-primary text-primary-foreground hover:bg-primary/90"
                  >
                    <Link to="/contact">Get Directions & Book Checkup</Link>
                  </Button>
                </div>
              </div>

              <div className="overflow-hidden rounded-2xl border border-border bg-muted/40 p-4 text-center">
                <div className="aspect-4/3 w-full rounded-xl bg-secondary/80 flex flex-col items-center justify-center p-6 text-center">
                  <MapPin className="size-10 text-primary" />
                  <p className="mt-3 font-semibold text-foreground">{settings.shopName}</p>
                  <p className="mt-1 max-w-xs text-xs text-muted-foreground">{settings.address}</p>
                  <a
                    href={`https://maps.google.com/?q=${encodeURIComponent(settings.mapQuery || settings.address)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground hover:bg-primary/90 shadow-xs"
                  >
                    Open in Google Maps ↗
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
