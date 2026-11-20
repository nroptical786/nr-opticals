import { Link } from "@tanstack/react-router";
import {
  CalendarCheck,
  ShieldCheck,
  Glasses,
  Tag,
  UserRound,
  ArrowRight,
  MapPin,
  Clock,
  Phone,
  Sparkles,
  ChevronRight,
  ScanEye,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { VideoEmbed } from "@/components/public-sections";
import { useStore } from "@/lib/store";
import { formatINR } from "@/lib/format";

export function MobileHomeScreen() {
  const { settings, offers, videos, role } = useStore();

  const accountLink = role === "admin" ? "/admin" : role === "customer" ? "/portal" : "/login";
  const activeOffer = offers.find((o) => o.active) ?? offers[0];
  const featuredVideo = videos[0];

  const shortcuts = [
    {
      label: "Book Checkup",
      to: "/contact",
      icon: CalendarCheck,
      color: "text-primary bg-primary/10",
    },
    {
      label: "Our Services",
      to: "/services",
      icon: Glasses,
      color: "text-sky-600 bg-sky-50 dark:bg-sky-950/40",
    },
    {
      label: "Special Offers",
      to: "/offers",
      icon: Tag,
      color: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40",
    },
    {
      label: "₹20 Plan",
      to: "/membership",
      icon: ShieldCheck,
      color: "text-indigo-600 bg-indigo-50 dark:bg-indigo-950/40",
    },
    {
      label: "My Account",
      to: accountLink,
      icon: UserRound,
      color: "text-amber-600 bg-amber-50 dark:bg-amber-950/40",
    },
  ];

  return (
    <div className="flex flex-col gap-6 px-4 py-5 pb-32 animate-in fade-in duration-300">
      {/* 1. Compact App Welcome Section */}
        <section className="rounded-2xl border border-border/80 bg-gradient-to-br from-card via-card to-sky-soft/40 p-5 shadow-xs overflow-hidden">
          {settings.mobileHeroImage && (
            <div className="mb-4 overflow-hidden rounded-xl border border-border/60 bg-muted">
              <img
                src={settings.mobileHeroImage}
                alt={settings.shopName}
                className="aspect-[2/1] w-full object-cover object-center"
                loading="eager"
              />
            </div>
          )}
          <div className="flex items-center gap-2 mb-2.5">
            <Badge
              variant="outline"
              className="rounded-full border-primary/20 bg-primary/5 px-2.5 py-0.5 text-[10px] font-bold text-primary"
            >
              <Sparkles className="mr-1 size-3" />
              OPTICAL CARE & SPECTACLES
            </Badge>
          </div>

          <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            Welcome to <span className="text-primary font-extrabold">{settings.shopName}</span>
          </h1>
          <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
            {settings.tagline} Clear vision checkups, prescription frames, and ₹20/month Care Plus
            pass.
          </p>

          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <Button
              asChild
              size="sm"
              className="h-10 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 font-semibold shadow-xs text-xs"
            >
              <Link to="/contact">
                <CalendarCheck className="mr-1.5 size-3.5" /> Book Checkup
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              size="sm"
              className="h-10 rounded-xl border-border bg-background hover:bg-secondary font-semibold text-xs"
            >
              <Link to="/membership">
                <ShieldCheck className="mr-1.5 size-3.5 text-primary" /> View ₹20 Plan
              </Link>
            </Button>
          </div>
        </section>

        {/* 2. Primary Action Shortcuts (Compact Horizontal Grid) */}
        <section aria-label="Quick Shortcuts">
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Quick Actions
            </h2>
          </div>
          <div className="grid grid-cols-5 gap-2">
            {shortcuts.map((sc) => {
              const Icon = sc.icon;
              return (
                <Link
                  key={sc.label}
                  to={sc.to}
                  className="group flex flex-col items-center text-center outline-hidden"
                >
                  <div
                    className={`flex size-12 items-center justify-center rounded-2xl p-2.5 shadow-2xs transition-transform duration-200 group-hover:scale-105 active:scale-95 ${sc.color}`}
                  >
                    <Icon className="size-5" />
                  </div>
                  <span className="mt-1.5 text-[10px] font-medium text-foreground leading-tight line-clamp-1">
                    {sc.label}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>

        {/* 3. Featured Optical Service Row */}
        <section aria-label="Featured Service">
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Featured Service
            </h2>
            <Link
              to="/services"
              className="flex items-center text-xs font-semibold text-primary hover:underline"
            >
              All Services <ChevronRight className="size-3.5" />
            </Link>
          </div>

          <Link
            to="/services"
            className="group block rounded-2xl border border-border/80 bg-card p-4 shadow-xs transition-colors hover:border-primary/40 active:bg-secondary/40"
          >
            <div className="flex items-start gap-3.5">
              <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-sky-soft text-primary">
                <ScanEye className="size-5" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-bold text-foreground">Computerised Eye Checkup</h3>
                <p className="mt-0.5 text-xs text-muted-foreground leading-relaxed line-clamp-2">
                  Fast refractive testing with digital Right Eye (OD) and Left Eye (OS) records saved
                  to your account.
                </p>
              </div>
              <ChevronRight className="size-4 text-muted-foreground shrink-0 self-center transition-transform group-hover:translate-x-0.5" />
            </div>
          </Link>
        </section>

        {/* 4. Active Special Offer Preview */}
        {activeOffer && (
          <section aria-label="Special Offer">
            <div className="flex items-center justify-between mb-2.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Current Offer
              </h2>
              <Link
                to="/offers"
                className="flex items-center text-xs font-semibold text-primary hover:underline"
              >
                All Offers <ChevronRight className="size-3.5" />
              </Link>
            </div>

            <Link
              to="/offers"
              className="group block rounded-2xl border border-primary/20 bg-gradient-to-r from-primary/5 via-card to-card p-4 shadow-xs transition-colors hover:border-primary/40"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
                  {activeOffer.membersOnly ? "Member Exclusive" : "Limited Time"}
                </span>
                <span className="text-[10px] text-muted-foreground">
                  Expires {activeOffer.validUntil}
                </span>
              </div>
              <h3 className="mt-2 text-sm font-bold text-foreground">{activeOffer.title}</h3>
              <p className="mt-0.5 text-xs text-muted-foreground line-clamp-2">
                {activeOffer.description}
              </p>
            </Link>
          </section>
        )}

        {/* 5. Compact Care Plus Membership Summary */}
        <section aria-label="Membership Summary">
          <div className="rounded-2xl border border-border/80 bg-card p-5 shadow-xs">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-primary">
                  Care Plus Pass
                </p>
                <h3 className="text-lg font-bold text-foreground">
                  {formatINR(settings.membershipPrice)}
                  <span className="text-xs font-normal text-muted-foreground"> / month</span>
                </h3>
              </div>
              <div className="grid size-10 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-xs">
                <ShieldCheck className="size-5" />
              </div>
            </div>

            <ul className="mt-3.5 space-y-2 text-xs text-muted-foreground">
              <li className="flex items-center gap-2">
                <Check className="size-3.5 text-emerald-600 shrink-0" />
                <span>Complimentary computerized vision checkup every 6 months</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="size-3.5 text-emerald-600 shrink-0" />
                <span>15% savings on prescription frames and lens upgrades</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="size-3.5 text-emerald-600 shrink-0" />
                <span>Digital optical prescription archive in your portal</span>
              </li>
            </ul>

            <div className="mt-4 pt-3 border-t border-border flex items-center justify-between gap-3">
              <p className="text-[11px] text-muted-foreground">No lock-in, cancel anytime.</p>
              <Button
                asChild
                size="sm"
                className="h-8 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold px-3"
              >
                <Link to="/membership">Join for ₹20</Link>
              </Button>
            </div>
          </div>
        </section>

        {/* 6. Verified Video Preview */}
        {featuredVideo && (
          <section aria-label="Educational Guide">
            <div className="flex items-center justify-between mb-2.5">
              <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                Spectacle Care Guide
              </h2>
              <Link
                to="/videos"
                className="flex items-center text-xs font-semibold text-primary hover:underline"
              >
                All Videos <ChevronRight className="size-3.5" />
              </Link>
            </div>

            <div className="rounded-2xl border border-border/80 bg-card p-3 shadow-xs space-y-2.5">
              <VideoEmbed url={featuredVideo.url} title={featuredVideo.title} />
              <p className="text-xs font-semibold text-foreground px-1">{featuredVideo.title}</p>
            </div>
          </section>
        )}

        {/* 7. Compact Store Access Row */}
        <section aria-label="Store Location & Contact">
          <div className="rounded-2xl border border-border/80 bg-card p-4 shadow-xs space-y-3">
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 size-4 text-primary shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-bold text-foreground">{settings.shopName}</p>
                <p className="text-[11px] text-muted-foreground leading-snug truncate">
                  {settings.address}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
              <Clock className="size-3.5 text-primary shrink-0" />
              <span className="truncate">{settings.hours}</span>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <Button
                asChild
                variant="outline"
                size="sm"
                className="h-9 rounded-xl border-border text-xs font-semibold"
              >
                <a href={`tel:${settings.phone.replace(/\s/g, "")}`}>
                  <Phone className="mr-1.5 size-3.5 text-primary" /> Call Store
                </a>
              </Button>
              <Button
                asChild
                size="sm"
                className="h-9 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold"
              >
                <Link to="/contact">
                  Visit Details <ArrowRight className="ml-1 size-3.5" />
                </Link>
              </Button>
            </div>
          </div>
        </section>
    </div>
  );
}
