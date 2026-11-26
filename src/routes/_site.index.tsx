import { useEffect } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowUpRight,
  Check,
  ChevronRight,
  Glasses,
  HeartHandshake,
  LocateFixed,
  Play,
  ShieldCheck,
  Sparkles,
  Tag,
} from "lucide-react";
import eyewearImage from "@/assets/nr-optical-eyewear.jpg";
import { Button } from "@/components/ui/button";
import {
  ArrowAction,
  ContactStrip,
  Eyebrow,
  SectionMark,
  VisitAction,
} from "@/components/site-chrome";
import { VideoEmbed } from "@/components/public-sections";
import { MobileHomeScreen } from "@/components/mobile-home-screen";
import { business, formatRupees, membershipBenefits, opticalServices } from "@/lib/nr-optical";
import { useStore } from "@/lib/store";
import { BrandedLoadingScreen } from "@/components/branded-loader";

export const Route = createFileRoute("/_site/")({
  head: () => ({
    meta: [
      { title: "NR Optical — Thoughtful eyewear & eye care in Hyderabad" },
      {
        name: "description",
        content:
          "Discover thoughtful eyewear, 70% off frames and glasses, prescription lenses, and Care Plus at NR Optical in Mustafa Shaheen Nagar, Pahadi Shareef Road, Hyderabad.",
      },
      { property: "og:title", content: "NR Optical — See Better. Live Better." },
      {
        property: "og:description",
        content: "Thoughtful eyewear and a little more clarity for the everyday in Hyderabad.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  const { videos, settings, role, isAuthLoading } = useStore();
  const navigate = useNavigate();
  const displayVideos = videos.length > 0 ? videos.slice(0, 3) : [];

  useEffect(() => {
    if (!isAuthLoading && role && role !== "guest") {
      const destination = role === "master_admin" ? "/admin/master" : role === "admin" ? "/admin" : "/portal";
      navigate({ to: destination, replace: true });
    }
  }, [role, isAuthLoading, navigate]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }
  }, []);

  // Synchronous client check: if session exists in storage, stay on loading screen while validating
  const hasCachedSession =
    typeof window !== "undefined" &&
    Boolean(
      localStorage.getItem("nr_optical_persistent_session") ||
      sessionStorage.getItem("nr_optical_auth_session") ||
      sessionStorage.getItem("opticare_auth_session")
    );

  // CRITICAL REQUIREMENT: Authenticated users and pending auth sessions MUST NEVER see public homepage
  if (isAuthLoading && hasCachedSession) {
    return <BrandedLoadingScreen status="Preparing your experience…" />;
  }
  if (!isAuthLoading && role && role !== "guest") {
    return <BrandedLoadingScreen status="Entering your workspace…" />;
  }

  const currentPhone = settings.phone || business.phone;

  return (
    <>
      {/* Mobile-Only Dedicated App Homepage */}
      <div className="block md:hidden">
        <MobileHomeScreen />
      </div>

      {/* Desktop-Only Full Showcase Website */}
      <div className="hidden md:block">
        {/* Hero Showcase Section */}
        <section className="site-shell grid items-center gap-11 pb-12 pt-10 sm:pb-16 sm:pt-14 lg:min-h-[640px] lg:grid-cols-[0.92fr_1.08fr] lg:gap-9 lg:py-16">
          <div className="relative z-10 max-w-[550px]">
            <Eyebrow>Thoughtful eyewear · Hyderabad</Eyebrow>
            <h1 className="mt-6 max-w-[590px] text-balance font-display text-[clamp(2.75rem,5.5vw,5.5rem)] font-semibold leading-[1.04] tracking-normal text-brand-ink">
              A clearer
              <br />
              kind of <span className="text-brand-blue">everyday.</span>
            </h1>
            <p className="mt-6 max-w-[440px] text-[15px] leading-7 text-muted-foreground sm:text-base sm:leading-[1.8]">
              Eyewear that feels like you. Friendly guidance, 70% discount on frames and glasses, and precision lens options in the heart of Hyderabad.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild className="h-12 rounded-full px-6 font-semibold">
                <Link to="/services">
                  Find your frames <ChevronRight aria-hidden="true" className="size-4" />
                </Link>
              </Button>
              <VisitAction />
              <Button asChild variant="outline" className="h-12 rounded-full border-brand-rule bg-brand-surface px-5 font-semibold">
                <Link to="/membership">
                  Care Plus (₹20/mo) <ArrowUpRight aria-hidden="true" className="size-4" />
                </Link>
              </Button>
            </div>
            <div className="mt-9 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-brand-rule pt-5 text-[12px] font-medium text-muted-foreground">
              <span className="inline-flex items-center gap-2">
                <ShieldCheck aria-hidden="true" className="size-4 text-brand-blue" />
                70% off frames & glasses
              </span>
              <span className="hidden h-4 w-px bg-brand-rule sm:block" aria-hidden="true" />
              <span>Call: {currentPhone}</span>
            </div>
          </div>

          <div className="relative min-w-0">
            <div className="overflow-hidden rounded-[8px] border border-brand-rule bg-brand-tint shadow-xs">
              <img
                src={settings.desktopHeroImage || eyewearImage}
                alt="A considered selection of contemporary optical frames at NR Optical"
                className="aspect-[1.3/1] w-full object-cover object-center sm:aspect-[1.46/1] lg:aspect-[1.12/1]"
                width={1536}
                height={1024}
                fetchPriority="high"
              />
            </div>
            <div className="absolute -bottom-5 right-3 grid w-[min(260px,76%)] grid-cols-[auto_1fr] items-center gap-3 rounded-xl border border-brand-rule bg-brand-surface px-4 py-4 shadow-[var(--shadow-soft)] sm:-bottom-6 sm:right-5 sm:px-5 sm:py-[18px]">
              <SectionMark>
                <Tag aria-hidden="true" className="size-5 text-brand-blue" strokeWidth={1.7} />
              </SectionMark>
              <div>
                <span className="block font-display text-sm font-semibold text-brand-ink">70% Discount</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">On all frames and glasses.</span>
              </div>
            </div>
            <span className="absolute -left-4 -top-4 -z-10 hidden size-20 border border-brand-rule bg-brand-background sm:block" aria-hidden="true" />
          </div>
        </section>

        {/* Feature Highlights Strip */}
        <section className="mt-8 border-y border-brand-rule bg-brand-surface">
          <div className="site-shell grid divide-y divide-brand-rule sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {[
              { title: "Thoughtful frames", text: "70% off a considered selection for your style.", Icon: Glasses },
              { title: "Lens guidance", text: "Helpful support for your exact prescription.", Icon: LocateFixed },
              { title: "Here to help", text: "Talk to a real person at our Hyderabad shop.", Icon: HeartHandshake },
            ].map(({ title, text, Icon }, index) => (
              <div key={title} className={`flex min-h-[91px] items-center gap-4 py-4 sm:py-5 ${index === 1 ? "sm:px-6" : index === 2 ? "sm:pl-6" : "sm:pr-6"}`}>
                <SectionMark><Icon aria-hidden="true" className="size-[19px]" strokeWidth={1.7} /></SectionMark>
                <div>
                  <h2 className="text-[13px] font-semibold text-brand-ink">{title}</h2>
                  <p className="mt-1 text-[12px] text-muted-foreground">{text}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Services Grid */}
        <section className="site-shell py-16 sm:py-20 lg:py-24">
          <div className="flex flex-wrap items-end justify-between gap-5">
            <div>
              <Eyebrow>What brings you in?</Eyebrow>
              <h2 className="mt-4 max-w-[520px] text-balance font-display text-[34px] font-semibold leading-tight text-brand-ink sm:text-[46px]">
                The little details matter.
              </h2>
            </div>
            <ArrowAction to="/services">Explore services</ArrowAction>
          </div>
          <div className="mt-9 grid border-t border-brand-rule sm:grid-cols-2 sm:gap-x-10">
            {opticalServices.map((service) => (
              <article key={service.number} className="border-b border-brand-rule py-6 sm:py-7">
                <span className="text-[11px] font-medium tabular-nums text-brand-blue">{service.number}</span>
                <h3 className="mt-3 font-display text-[19px] font-semibold text-brand-ink">{service.title}</h3>
                <p className="mt-2 max-w-[430px] text-[13px] leading-6 text-muted-foreground">{service.description}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Care Plus Membership Banner */}
        <section className="bg-brand-ink text-primary-foreground">
          <div className="site-shell grid gap-10 py-14 sm:py-[76px] lg:grid-cols-[0.88fr_1.12fr] lg:items-center lg:gap-16">
            <div>
              <Eyebrow className="text-brand-sky">A small monthly extra</Eyebrow>
              <h2 className="mt-4 max-w-[490px] font-display text-[36px] font-semibold leading-[1.12] sm:text-[50px]">
                Meet Care Plus.
              </h2>
              <p className="mt-4 max-w-[410px] text-[14px] leading-7 text-primary-foreground/75 sm:text-[15px]">
                A little more care for your eyewear, 70% off frames and glasses, and regular checkups.
              </p>
              <div className="mt-6 inline-flex items-baseline gap-2">
                <span className="font-display text-[38px] font-semibold">{formatRupees(business.membershipPriceRupees)}</span>
                <span className="text-[13px] text-primary-foreground/65">/ month</span>
              </div>
              <div className="mt-7 flex flex-wrap gap-3">
                <Button asChild variant="outline" className="h-12 gap-2 rounded-full border-primary-foreground/30 bg-transparent px-6 text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground">
                  <Link to="/membership">Explore Care Plus <ArrowUpRight aria-hidden="true" className="size-4" /></Link>
                </Button>
                <Button asChild className="h-12 rounded-full bg-brand-blue text-white hover:bg-brand-blue/90 px-6 font-semibold">
                  <Link to="/activate">Join Online</Link>
                </Button>
              </div>
            </div>
            <ul className="grid gap-0 border-y border-primary-foreground/20 sm:grid-cols-2 sm:gap-x-8">
              {membershipBenefits.map((benefit) => (
                <li key={benefit} className="flex min-h-[65px] items-center gap-3 border-b border-primary-foreground/15 py-4 text-[13px] leading-5 text-primary-foreground/85 last:border-b-0 sm:odd:pr-4 sm:nth-last-2:border-b-0">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary-foreground/10 text-brand-sky">
                    <Check aria-hidden="true" className="size-3.5" />
                  </span>
                  {benefit}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Eye Care Habits Section */}
        <section className="site-shell grid gap-9 py-16 sm:py-20 lg:grid-cols-[0.8fr_1.2fr] lg:items-center lg:gap-16">
          <div>
            <Eyebrow>A good place to start</Eyebrow>
            <h2 className="mt-4 max-w-[440px] font-display text-[32px] font-semibold leading-[1.17] text-brand-ink sm:text-[42px]">
              Your eyes are part of every day.
            </h2>
            <p className="mt-4 max-w-[430px] text-[14px] leading-7 text-muted-foreground">
              Look after your lenses, give your frames a little care, and ask us when you need a hand.
            </p>
            <div className="mt-6">
              <ArrowAction to="/eye-care">Explore eye-care notes</ArrowAction>
            </div>
          </div>
          <div className="grid gap-px border border-brand-rule bg-brand-rule sm:grid-cols-3">
            {[
              { title: "Lens care", text: "Keep a microfibre cloth close by for anti-reflective coatings.", Icon: Sparkles },
              { title: "Frame care", text: "A hard protective case prevents hinge strain.", Icon: Glasses },
              { title: "Checkups", text: "Members enjoy regular checkups every six months.", Icon: ShieldCheck },
            ].map(({ title, text, Icon }) => (
              <article key={title} className="bg-brand-background px-5 py-6 sm:px-4 sm:py-7 lg:px-5">
                <Icon aria-hidden="true" className="size-5 text-brand-blue" strokeWidth={1.7} />
                <h3 className="mt-5 text-sm font-semibold text-brand-ink">{title}</h3>
                <p className="mt-2 text-[12px] leading-5 text-muted-foreground">{text}</p>
              </article>
            ))}
          </div>
        </section>

        {/* YouTube Eye-Care Videos Section (Powered Dynamically by videos table) */}
        <section className="border-t border-brand-rule bg-brand-surface py-16 sm:py-20">
          <div className="site-shell">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <Eyebrow>Helpful Videos</Eyebrow>
                <h2 className="mt-4 font-display text-[32px] font-semibold leading-tight text-brand-ink sm:text-[40px]">
                  Learn about eye care & spectacles
                </h2>
                <p className="mt-3 max-w-[580px] text-sm text-muted-foreground">
                  Watch curated video guidance on preserving lens coatings, choosing frames that fit comfortably, and maintaining daily eye health.
                </p>
              </div>
              <Button asChild variant="outline" className="h-10 rounded-full border-brand-rule text-xs font-semibold">
                <Link to="/videos">
                  <Play className="mr-1.5 size-3.5 text-brand-blue" /> View All Videos
                </Link>
              </Button>
            </div>

            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {displayVideos.map((v) => (
                <div key={v.id} className="group overflow-hidden rounded-2xl border border-brand-rule bg-brand-background p-3 shadow-2xs transition-shadow hover:shadow-xs">
                  <VideoEmbed url={v.url} title={v.title} />
                  <div className="mt-3.5 px-1 pb-1">
                    {v.category && (
                      <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-brand-blue">
                        {v.category}
                      </span>
                    )}
                    <h3 className="mt-1 font-semibold text-foreground text-sm line-clamp-1">{v.title}</h3>
                    {v.description && (
                      <p className="mt-1 text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                        {v.description}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* About Us Strip */}
        <section className="border-t border-brand-rule bg-brand-surface">
          <div className="site-shell flex flex-wrap items-center justify-between gap-5 py-7">
            <p className="inline-flex items-center gap-2 text-[13px] text-muted-foreground">
              <HeartHandshake aria-hidden="true" className="size-4 shrink-0 text-brand-blue" />
              Friendly, personal service — right here in Hyderabad on Pahadi Shareef Road.
            </p>
            <Button asChild variant="link" className="h-auto gap-2 p-0 text-sm font-semibold text-brand-blue">
              <Link to="/about">A little about us <ArrowUpRight aria-hidden="true" className="size-4" /></Link>
            </Button>
          </div>
        </section>

        <ContactStrip />
      </div >
    </>
  );
}
