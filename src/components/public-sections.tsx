import { Link } from "@tanstack/react-router";
import {
  Check,
  Glasses,
  ScanEye,
  Sparkles,
  Wrench,
  Contact,
  Tag,
  Play,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { AutoPayDialog } from "@/components/billing-placeholder";
import { EmptyState } from "@/components/shared";
import { useStore } from "@/lib/store";
import { formatDate, formatINR, youtubeId } from "@/lib/format";

export const services = [
  {
    icon: ScanEye,
    title: "Computerised eye checkup",
    text: "Quick, comfortable vision testing with your power recorded for future visits.",
  },
  {
    icon: Glasses,
    title: "Frames & spectacles",
    text: "Hand-picked frames for every face and budget, fitted in-store.",
  },
  {
    icon: Sparkles,
    title: "Lens upgrades",
    text: "Anti-glare, blue-cut, progressive and photochromic lens options.",
  },
  {
    icon: Contact,
    title: "Contact lenses",
    text: "Daily, monthly and toric lenses with fitting guidance.",
  },
  {
    icon: Wrench,
    title: "Repairs & adjustments",
    text: "Free frame tightening, nose pads and minor repairs.",
  },
];

export function SectionTitle({
  eyebrow,
  title,
  text,
}: {
  eyebrow: string;
  title: string;
  text?: string;
}) {
  return (
    <div className="max-w-2xl">
      <p className="text-xs font-bold uppercase tracking-[0.18em] text-sky">{eyebrow}</p>
      <h2 className="mt-2 text-3xl font-semibold sm:text-4xl">{title}</h2>
      {text && <p className="mt-3 text-muted-foreground">{text}</p>}
    </div>
  );
}

export function ServicesGrid() {
  return (
    <>
      {/* Mobile Compact Service Rows */}
      <div className="mt-6 flex flex-col gap-2.5 sm:hidden">
        {services.map((s) => (
          <div
            key={s.title}
            className="flex items-center gap-3 rounded-2xl border border-border/80 bg-card p-3.5 shadow-2xs transition-colors hover:border-primary/40 active:bg-secondary/40"
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-sky-soft text-primary">
              <s.icon className="size-4.5" />
            </span>
            <div className="flex-1 min-w-0">
              <h3 className="text-xs font-bold text-foreground truncate">{s.title}</h3>
              <p className="text-[11px] text-muted-foreground truncate">{s.text}</p>
            </div>
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs font-semibold text-primary shrink-0"
            >
              <Link to="/contact">Book →</Link>
            </Button>
          </div>
        ))}
      </div>

      {/* Desktop Grid Layout */}
      <div className="mt-8 hidden sm:grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {services.map((s) => (
          <div
            key={s.title}
            className="rounded-2xl border bg-card p-6 shadow-card transition-shadow hover:shadow-lift"
          >
            <span className="grid size-10 place-items-center rounded-xl bg-sky-soft text-sky">
              <s.icon className="size-5" />
            </span>
            <h3 className="mt-4 font-sans text-lg font-bold">{s.title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{s.text}</p>
          </div>
        ))}
      </div>
    </>
  );
}

export function OffersGrid({ limit }: { limit?: number }) {
  const offers = useStore()
    .offers.filter((o) => o.active)
    .slice(0, limit);
  if (!offers.length)
    return (
      <div className="mt-8">
        <EmptyState icon={Tag} title="No offers right now" text="Check back soon for new deals." />
      </div>
    );
  return (
    <>
      {/* Mobile Compact Offer Rows */}
      <div className="mt-5 flex flex-col gap-2.5 sm:hidden">
        {offers.map((o) => (
          <div
            key={o.id}
            className="flex flex-col rounded-2xl border border-border/80 bg-card p-4 shadow-2xs"
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${o.membersOnly ? "bg-primary/10 text-primary" : "bg-emerald-500/10 text-emerald-600"}`}
              >
                {o.membersOnly ? "Member Exclusive" : "Seasonal Offer"}
              </span>
              <span className="text-[10px] text-muted-foreground">
                Valid till {formatDate(o.validUntil)}
              </span>
            </div>
            <h3 className="mt-2 text-xs font-bold text-foreground">{o.title}</h3>
            <p className="mt-0.5 text-[11px] text-muted-foreground leading-snug">{o.description}</p>
          </div>
        ))}
      </div>

      {/* Desktop Offers Grid */}
      <div className="mt-8 hidden sm:grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {offers.map((o) => (
          <div key={o.id} className="flex flex-col rounded-2xl border bg-card p-6 shadow-card">
            {o.membersOnly && (
              <span className="mb-3 w-fit rounded-full bg-primary px-2.5 py-0.5 text-xs font-semibold text-primary-foreground">
                Members
              </span>
            )}
            <h3 className="font-sans text-lg font-bold">{o.title}</h3>
            <p className="mt-1 flex-1 text-sm text-muted-foreground">{o.description}</p>
            <p className="mt-4 text-xs text-muted-foreground">
              Valid until {formatDate(o.validUntil)}
            </p>
          </div>
        ))}
      </div>
    </>
  );
}

export function MembershipCard() {
  const { settings, role, subscriptions, customerId } = useStore();
  const currentSub = subscriptions.find((s) => s.customerId === customerId);
  const isActiveMember = role === "customer" && currentSub?.status === "active";

  const perks = [
    "Free eye checkup every 6 months",
    "Member-only lens & frame offers",
    "Digital lens power history in your account",
    "Priority in-store appointments",
  ];

  return (
    <div className="mx-auto mt-6 max-w-md rounded-3xl border border-border/80 bg-card p-6 sm:p-8 shadow-lift">
      <div className="flex items-center justify-center gap-2">
        <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
          NR OPTICALS Care Plus
        </span>
        {isActiveMember && (
          <span className="rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-bold text-emerald-600">
            Active Member
          </span>
        )}
      </div>

      <p className="mt-3 font-display text-4xl sm:text-5xl font-extrabold text-foreground tracking-tight">
        {formatINR(settings.membershipPrice)}
        <span className="font-sans text-sm sm:text-base font-normal text-muted-foreground">
          {" "}
          / month
        </span>
      </p>

      <ul className="mt-6 space-y-2.5 text-left text-xs sm:text-sm">
        {perks.map((p) => (
          <li key={p} className="flex items-center gap-2.5 text-muted-foreground">
            <Check className="size-4 shrink-0 text-emerald-600" />
            <span className="text-foreground">{p}</span>
          </li>
        ))}
      </ul>

      <div className="mt-7 grid gap-2.5">
        {isActiveMember ? (
          <Button
            size="lg"
            asChild
            className="rounded-xl shadow-xs bg-emerald-600 hover:bg-emerald-700 text-white"
          >
            <Link to="/portal/membership">Manage in Customer Portal</Link>
          </Button>
        ) : role === "guest" ? (
          <Button
            size="lg"
            asChild
            className="rounded-xl shadow-xs bg-primary text-primary-foreground hover:bg-primary/90"
          >
            <Link to="/login">Sign In with Mobile PIN</Link>
          </Button>
        ) : (
          <AutoPayDialog
            price={settings.membershipPrice}
            trigger={
              <Button size="lg" className="rounded-xl shadow-xs">
                Start Membership ({formatINR(settings.membershipPrice)}/mo)
              </Button>
            }
          />
        )}
        <p className="text-center text-[11px] text-muted-foreground leading-normal">
          Cancel anytime from your account. In-store counter activation is active; UPI mandate can
          be enabled by store manager.
        </p>
      </div>
    </div>
  );
}

export function VideoEmbed({ url, title }: { url: string; title: string }) {
  const id = youtubeId(url);
  if (!id) {
    return (
        <div className="relative aspect-video w-full min-h-[180px] grid place-items-center rounded-xl bg-muted text-center text-sm text-muted-foreground overflow-hidden">
          <span className="flex items-center gap-2">
            <AlertTriangle className="size-4" /> Video link not recognised
          </span>
        </div>
        );
  }
        return (
        <div className="relative aspect-video w-full min-h-[180px] rounded-xl bg-muted/60 overflow-hidden isolate">
          <iframe
            className="absolute inset-0 size-full rounded-xl border-0"
            src={`https://www.youtube-nocookie.com/embed/${id}`}
            title={title}
            loading="lazy"
            width="100%"
            height="100%"
            allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>
        );
}

        export function VideoGrid({limit}: {limit ?: number}) {
  const videos = useStore().videos.slice(0, limit);
        if (!videos.length)
        return (
        <div className="mt-8">
          <EmptyState
            icon={Play}
            title="No videos yet"
            text="Our team will add helpful eye-care videos soon."
          />
        </div>
        );
        return (
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {videos.map((v) => (
            <div key={v.id}>
              <VideoEmbed url={v.url} title={v.title} />
              <p className="mt-3 font-semibold">{v.title}</p>
            </div>
          ))}
        </div>
        );
}
