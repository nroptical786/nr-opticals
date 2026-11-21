import { Link } from "@tanstack/react-router";
import {
  ArrowDownRight,
  ArrowUpRight,
  Instagram,
  MapPin,
  Menu,
  MoveRight,
  Phone,
  ScanEye,
  ShieldAlert,
  User,
  ShieldCheck,
  Youtube,
} from "lucide-react";
import { getSocialIcon, getPlatformBrandStyle } from "@/components/dynamic-social-section";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/shared";
import { business } from "@/lib/nr-optical";
import { useStore } from "@/lib/store";

export const navigation = [
  { label: "Home", to: "/" as const },
  { label: "Our services", to: "/services" as const },
  { label: "Care Plus", to: "/membership" as const },
  { label: "Eye care", to: "/eye-care" as const },
  { label: "About us", to: "/about" as const },
  { label: "Visit us", to: "/contact" as const },
] as const;

export function BrandMark() {
  return (
    <Link to="/" aria-label="NR Optical home" className="group inline-flex shrink-0 items-center gap-3">
      <Logo size={42} asLink={false} />
    </Link>
  );
}

function SiteAccountButton({ onClick }: { onClick?: () => void }) {
  const { role } = useStore();

  if (role === "master_admin") {
    return (
      <Button asChild size="sm" onClick={onClick} className="h-10 gap-1.5 rounded-full bg-indigo-600 px-4 text-xs font-semibold text-white hover:bg-indigo-700 shadow-xs">
        <Link to="/admin/master">
          <ShieldAlert className="size-3.5" /> Master Admin
        </Link>
      </Button>
    );
  }

  if (role === "admin") {
    return (
      <Button asChild size="sm" onClick={onClick} className="h-10 gap-1.5 rounded-full px-4 text-xs font-semibold shadow-xs">
        <Link to="/admin">
          <ShieldCheck className="size-3.5" /> Shop Manager
        </Link>
      </Button>
    );
  }

  if (role === "customer") {
    return (
      <Button asChild size="sm" onClick={onClick} className="h-10 gap-1.5 rounded-full px-4 text-xs font-semibold shadow-xs">
        <Link to="/portal">
          <User className="size-3.5" /> My Account
        </Link>
      </Button>
    );
  }

  return (
    <Button asChild variant="outline" size="sm" onClick={onClick} className="h-10 rounded-full border-brand-rule px-4 text-xs font-semibold hover:border-brand-blue hover:text-brand-blue shadow-xs">
      <Link to="/login">Sign In</Link>
    </Button>
  );
}

export function SiteHeader() {
  const { settings } = useStore();
  const phone = settings.phone || business.phone;
  const phoneLink = `tel:${phone.replace(/\s+/g, "")}`;

  return (
    <header className="sticky top-0 z-40 border-b border-brand-rule/75 bg-brand-background/95 backdrop-blur-xl supports-[backdrop-filter]:bg-brand-background/85">
      <div className="site-shell flex h-[76px] items-center justify-between gap-4">
        <BrandMark />
        <nav aria-label="Main navigation" className="hidden items-center gap-7 lg:flex">
          {navigation.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              activeProps={{ className: "text-brand-blue font-semibold" }}
              className="text-[14px] font-medium text-muted-foreground transition-colors hover:text-foreground"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="hidden lg:flex items-center gap-3">
          <SiteAccountButton />
          <Button asChild className="h-10 gap-2 rounded-full px-5 text-xs font-semibold">
              <a href={phoneLink} aria-label={`Call NR Optical on ${phone}`}>
                <Phone aria-hidden="true" className="size-3.5" />
                Call {phone}
              </a>
          </Button>
        </div>
        <details className="group relative lg:hidden">
          <summary
            aria-label="Open site navigation"
            className="grid size-11 cursor-pointer list-none place-items-center rounded-full border border-brand-rule bg-brand-surface text-foreground marker:hidden [&::-webkit-details-marker]:hidden"
          >
            <Menu aria-hidden="true" className="size-5" />
          </summary>
          <div className="absolute right-0 top-[calc(100%+12px)] z-50 w-[min(21rem,calc(100vw-2rem))] rounded-2xl border border-brand-rule bg-brand-surface p-4 shadow-[var(--shadow-menu)]">
            <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
              {navigation.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={(event) => {
                    const details = event.currentTarget.closest("details");
                    details?.removeAttribute("open");
                  }}
                  className="rounded-xl px-4 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-brand-background"
                >
                  {item.label}
                </Link>
              ))}
              <div className="mt-3 pt-3 border-t border-brand-rule flex flex-col gap-2">
                <SiteAccountButton
                  onClick={() => {
                    const details = document.querySelector("details[open]");
                    details?.removeAttribute("open");
                  }}
                />
                <Button asChild className="h-11 rounded-full text-xs font-semibold">
                    <a href={phoneLink}>
                      <Phone aria-hidden="true" className="size-3.5" /> Call {phone}
                    </a>
                </Button>
              </div>
            </nav>
          </div>
        </details>
      </div>
    </header>
  );
}

export function SiteFooter() {
  const { settings } = useStore();
  const phone = settings.phone || business.phone;
  const phoneLink = `tel:${phone.replace(/\s+/g, "")}`;
  const address = settings.address || business.address;
  const hours =
    settings.openingTime && settings.closingTime
      ? `${settings.openingTime} – ${settings.closingTime}`
      : settings.hours || `${business.openingTime} – ${business.closingTime}`;

  const activeSocials = (settings.socialPlatforms || [])
    .filter((p) => p.isActive && p.url && p.url.trim() !== "")
    .sort((a, b) => (a.order || 0) - (b.order || 0));

  return (
          <footer className="hidden md:block bg-brand-ink text-primary-foreground">
            <div className="site-shell grid gap-10 py-14 md:grid-cols-[1fr_auto] md:items-start md:py-[72px]">
              <div className="max-w-[440px]">
                <div className="flex items-center gap-3">
                  <Logo size={48} showTagline={false} className="brightness-0 invert" />
                </div>
                      <p className="mt-5 max-w-[350px] text-[14px] leading-7 text-primary-foreground/75">
                        Thoughtful eyewear, 70% off frames and glasses, and a clearer everyday for Hyderabad.
                      </p>
                      <div className="mt-4 flex flex-col gap-1 text-[13px] text-primary-foreground/70">
                        <p>Hours: {hours}</p>
                        <p>Pahadi Shareef Road, Hyderabad</p>
                      </div>
                      <a
                        className="mt-5 inline-flex min-h-11 items-center gap-2 text-[14px] font-medium text-primary-foreground transition-colors hover:text-brand-sky"
                        href={phoneLink}
                      >
                        <Phone aria-hidden="true" className="size-4" />
                        {phone}
                        <ArrowUpRight aria-hidden="true" className="ml-1 size-4" />
                      </a>
                  </div>
                  <div className="grid gap-8 sm:grid-cols-2 md:gap-14">
                    <div>
                      <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-primary-foreground/55">
                        Explore
                      </h2>
                      <nav aria-label="Footer navigation" className="mt-4 grid gap-2">
                        {navigation.map((item) => (
                          <Link
                            key={item.to}
                            to={item.to}
                            className="min-h-9 py-1 text-[13px] text-primary-foreground/75 transition-colors hover:text-primary-foreground"
                          >
                            {item.label}
                          </Link>
              ))}
                      <Link
                        to="/login"
                        className="min-h-9 py-1 text-[13px] font-semibold text-brand-sky transition-colors hover:underline"
                      >
                      Member Portal Sign In
                    </Link>
                  </nav>
                </div>
                <div>
                  <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-primary-foreground/55">
                    Find the shop
                  </h2>
                  <p className="mt-4 max-w-[252px] text-[13px] leading-6 text-primary-foreground/75">
                    {address}
                  </p>
                  <a
                    className="mt-3 inline-flex min-h-11 items-center gap-2 text-[13px] font-medium text-primary-foreground transition-colors hover:text-brand-sky"
                    href={business.mapsLink}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Directions <ArrowUpRight aria-hidden="true" className="size-4" />
                  </a>

                    {/* Social Media Links: Dynamic Channels with Fallback */}
                    <div className="mt-5 pt-3 border-t border-primary-foreground/15">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-primary-foreground/55 mb-2.5">
                        Connect With Us
                      </p>
                      <div className="flex flex-wrap items-center gap-2.5">
                        {activeSocials.length > 0 ? (
                          activeSocials.map((p) => {
                            const style = getPlatformBrandStyle(p.icon);
                            return (
                              <a
                                key={p.id}
                                href={p.url}
                                target="_blank"
                                rel="noreferrer"
                                aria-label={`NR Optical on ${p.name}`}
                                className={`flex size-9 items-center justify-center rounded-full bg-primary-foreground/10 text-primary-foreground transition-all duration-200 hover:scale-105 active:scale-95 ${style.hoverBg}`}
                              >
                                {getSocialIcon(p.icon, "size-4")}
                              </a>
                            );
                          })
                        ) : (
                          <>
                            <a
                              href={business.instagramUrl}
                              target="_blank"
                              rel="noreferrer"
                              aria-label="NR Optical on Instagram"
                              className="flex size-9 items-center justify-center rounded-full bg-primary-foreground/10 text-primary-foreground transition-all hover:bg-pink-600 hover:text-white hover:scale-105 active:scale-95"
                            >
                              <Instagram className="size-4" />
                            </a>
                            <a
                              href={business.youtubeUrl}
                              target="_blank"
                              rel="noreferrer"
                              aria-label="NR Optical on YouTube"
                              className="flex size-9 items-center justify-center rounded-full bg-primary-foreground/10 text-primary-foreground transition-all hover:bg-red-600 hover:text-white hover:scale-105 active:scale-95"
                            >
                              <Youtube className="size-4" />
                            </a>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
                </div>
                <div className="border-t border-primary-foreground/15">
                  <div className="site-shell flex min-h-14 flex-wrap items-center justify-between gap-2 py-3 text-[11px] text-primary-foreground/55">
                    <span>© {new Date().getFullYear()} NR Optical. All rights reserved.</span>
                    <span>Hyderabad, Telangana, India</span>
                  </div>
                </div>
              </footer>
              );
}

              export function SiteLayout({children}: {children: ReactNode }) {
  return (
              <div className="flex min-h-screen flex-col bg-brand-background text-foreground selection:bg-brand-blue/15 selection:text-brand-blue">
                <SiteHeader />
                <main className="flex-1">{children}</main>
                <SiteFooter />
              </div>
              );
}

              export function Eyebrow({children, className = ""}: {children: ReactNode; className?: string }) {
  return (
              <p className={`inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.13em] text-brand-blue ${className}`}>
                <span aria-hidden="true" className="size-1.5 rounded-full bg-brand-blue" />
                {children}
              </p>
              );
}

              export function PageIntro({
                eyebrow,
                title,
                description,
                children,
}: {
                eyebrow: string;
              title: string;
              description: string;
              children?: ReactNode;
}) {
  return (
              <section className="site-shell pt-14 pb-12 sm:pt-20 sm:pb-16 lg:pt-24">
                <div className="max-w-[820px]">
                  <Eyebrow>{eyebrow}</Eyebrow>
                  <h1 className="mt-5 max-w-[800px] text-balance font-display text-[clamp(2.25rem,5.5vw,4.5rem)] font-semibold leading-[1.08] tracking-normal text-brand-ink">
                    {title}
                  </h1>
                  <p className="mt-5 max-w-[620px] text-[16px] leading-7 text-muted-foreground sm:text-[17px] sm:leading-[1.85]">
                    {description}
                  </p>
                  {children ? <div className="mt-7 flex flex-wrap gap-3">{children}</div> : null}
                </div>
              </section>
              );
}

              export function ArrowAction({
                to,
                children,
}: {
                to: "/services" | "/membership" | "/eye-care" | "/about" | "/contact";
              children: ReactNode;
}) {
  return (
              <Button asChild variant="link" className="h-auto p-0 text-sm font-semibold text-brand-blue">
                <Link to={to}>
                  {children}
                  <MoveRight aria-hidden="true" className="size-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </Button>
              );
}

              export function SectionMark({children}: {children: ReactNode }) {
  return (
              <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-brand-rule bg-brand-surface text-brand-blue">
                {children}
              </span>
              );
}

export function ContactStrip() {
  const {settings} = useStore();
              const phone = settings.phone || business.phone;
              const phoneLink = `tel:${phone.replace(/\s+/g, "")}`;

              return (
                  <section className="bg-brand-tint">
                    <div className="site-shell grid gap-8 py-12 sm:grid-cols-[1fr_auto] sm:items-center sm:py-16">
                      <div>
                        <Eyebrow>We’re nearby in Hyderabad</Eyebrow>
                        <h2 className="mt-3 max-w-[620px] font-display text-[30px] font-semibold leading-tight text-brand-ink sm:text-[38px]">
                          Let’s find what feels right for you.
                        </h2>
                        <p className="mt-3 text-sm leading-6 text-muted-foreground">
                          Call NR Optical or visit our shop on Pahadi Shareef Road.
                        </p>
                      </div>
                  <Button asChild className="h-12 w-fit gap-2 rounded-full px-6">
                    <a href={phoneLink}>
                      <Phone aria-hidden="true" className="size-4" />
                      Call {phone}
                    </a>
                  </Button>
                </div>
              </section>
              );
}

              export function VisionIcon() {
  return <ScanEye aria-hidden="true" className="size-5" strokeWidth={1.7} />;
}

              export function VisitAction() {
  return (
              <Button asChild variant="outline" className="h-12 rounded-full border-brand-rule bg-brand-surface px-5">
                <Link to="/contact">
                  <MapPin aria-hidden="true" className="size-4" />
                  Find the shop
                  <ArrowDownRight aria-hidden="true" className="size-4" />
                </Link>
              </Button>
              );
}
