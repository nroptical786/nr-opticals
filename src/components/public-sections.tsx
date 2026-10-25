import { Link } from "@tanstack/react-router";
import { Check, Glasses, ScanEye, Sparkles, Wrench, Contact, Tag, Play, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AutoPayDialog } from "@/components/billing-placeholder";
import { EmptyState } from "@/components/shared";
import { useStore } from "@/lib/store";
import { formatDate, formatINR, youtubeId } from "@/lib/format";

export const services = [
  { icon: ScanEye, title: "Computerised eye checkup", text: "Quick, comfortable vision testing with your power recorded for future visits." },
  { icon: Glasses, title: "Frames & spectacles", text: "Hand-picked frames for every face and budget, fitted in-store." },
  { icon: Sparkles, title: "Lens upgrades", text: "Anti-glare, blue-cut, progressive and photochromic lens options." },
  { icon: Contact, title: "Contact lenses", text: "Daily, monthly and toric lenses with fitting guidance." },
  { icon: Wrench, title: "Repairs & adjustments", text: "Free frame tightening, nose pads and minor repairs." },
];

export function SectionTitle({ eyebrow, title, text }: { eyebrow: string; title: string; text?: string }) {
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
    <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {services.map((s) => (
        <div key={s.title} className="rounded-2xl border bg-card p-6 shadow-card transition-shadow hover:shadow-lift">
          <span className="grid size-10 place-items-center rounded-xl bg-sky-soft text-sky"><s.icon className="size-5" /></span>
          <h3 className="mt-4 font-sans text-lg font-bold">{s.title}</h3>
          <p className="mt-1 text-sm text-muted-foreground">{s.text}</p>
        </div>
      ))}
    </div>
  );
}

export function OffersGrid({ limit }: { limit?: number }) {
  const offers = useStore().offers.filter((o) => o.active).slice(0, limit);
  if (!offers.length) return <div className="mt-8"><EmptyState icon={Tag} title="No offers right now" text="Check back soon for new deals." /></div>;
  return (
    <div className="mt-8 grid gap-4 md:grid-cols-3">
      {offers.map((o) => (
        <div key={o.id} className="flex flex-col rounded-2xl border bg-card p-6 shadow-card">
          {o.membersOnly && <span className="mb-3 w-fit rounded-full bg-primary px-2.5 py-0.5 text-xs font-semibold text-primary-foreground">Members</span>}
          <h3 className="font-sans text-lg font-bold">{o.title}</h3>
          <p className="mt-1 flex-1 text-sm text-muted-foreground">{o.description}</p>
          <p className="mt-4 text-xs text-muted-foreground">Valid until {formatDate(o.validUntil)}</p>
        </div>
      ))}
    </div>
  );
}

export function MembershipCard() {
  const { settings, role } = useStore();
  const perks = ["Free eye checkup every 6 months", "Member-only lens & frame offers", "Lens power history in your account", "Priority appointments"];
  return (
    <div className="mx-auto mt-8 max-w-md rounded-3xl border bg-card p-8 shadow-lift">
      <p className="text-sm font-semibold text-sky">OptiCare Membership</p>
      <p className="mt-2 font-display text-5xl font-semibold">{formatINR(settings.membershipPrice)}<span className="font-sans text-base font-medium text-muted-foreground"> / month</span></p>
      <ul className="mt-6 space-y-3 text-sm">
        {perks.map((p) => <li key={p} className="flex gap-2"><Check className="size-4 shrink-0 text-success" />{p}</li>)}
      </ul>
      <div className="mt-8 grid gap-2">
        {role === "guest" ? (
          <Button size="lg" asChild><Link to="/register">Create account to join</Link></Button>
        ) : (
          <AutoPayDialog price={settings.membershipPrice} trigger={<Button size="lg">Start membership</Button>} />
        )}
        <p className="text-center text-xs text-muted-foreground">Cancel anytime. Online auto-pay is not live yet — pay at the counter.</p>
      </div>
    </div>
  );
}

export function VideoEmbed({ url, title }: { url: string; title: string }) {
  const id = youtubeId(url);
  if (!id) {
    return (
      <div className="grid aspect-video place-items-center rounded-xl bg-muted text-center text-sm text-muted-foreground">
        <span className="flex items-center gap-2"><AlertTriangle className="size-4" /> Video link not recognised</span>
      </div>
    );
  }
  return (
    <iframe
      className="aspect-video w-full rounded-xl bg-muted"
      src={`https://www.youtube-nocookie.com/embed/${id}`}
      title={title} loading="lazy"
      allow="accelerometer; encrypted-media; gyroscope; picture-in-picture" allowFullScreen
    />
  );
}

export function VideoGrid({ limit }: { limit?: number }) {
  const videos = useStore().videos.slice(0, limit);
  if (!videos.length) return <div className="mt-8"><EmptyState icon={Play} title="No videos yet" text="Our team will add helpful eye-care videos soon." /></div>;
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
