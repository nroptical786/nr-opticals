import {
  Instagram,
  Youtube,
  Facebook,
  Phone,
  MessageCircle,
  Twitter,
  Linkedin,
  Send,
  Pin,
  Ghost,
  AtSign,
  Share2,
  ExternalLink,
} from "lucide-react";
import { useStore } from "@/lib/store";
import type { SocialPlatformConfig, SocialPlatformIcon } from "@/lib/types";

function getSocialIcon(icon: SocialPlatformIcon, className = "size-5") {
  switch (icon) {
    case "instagram":
      return <Instagram className={className} />;
    case "youtube":
      return <Youtube className={className} />;
    case "facebook":
      return <Facebook className={className} />;
    case "whatsapp":
      return <MessageCircle className={className} />;
    case "x":
      return <Twitter className={className} />;
    case "linkedin":
      return <Linkedin className={className} />;
    case "telegram":
      return <Send className={className} />;
    case "pinterest":
      return <Pin className={className} />;
    case "snapchat":
      return <Ghost className={className} />;
    case "threads":
      return <AtSign className={className} />;
    default:
      return <Share2 className={className} />;
  }
}

function getPlatformBrandStyle(icon: SocialPlatformIcon): {
  hoverBg: string;
  badgeBg: string;
  textColor: string;
} {
  switch (icon) {
    case "instagram":
      return {
        hoverBg: "hover:bg-pink-600 hover:text-white hover:border-pink-600",
        badgeBg: "bg-pink-500/10 text-pink-600 dark:text-pink-400",
        textColor: "group-hover:text-pink-600",
      };
    case "youtube":
      return {
        hoverBg: "hover:bg-red-600 hover:text-white hover:border-red-600",
        badgeBg: "bg-red-500/10 text-red-600 dark:text-red-400",
        textColor: "group-hover:text-red-600",
      };
    case "facebook":
      return {
        hoverBg: "hover:bg-blue-600 hover:text-white hover:border-blue-600",
        badgeBg: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
        textColor: "group-hover:text-blue-600",
      };
    case "whatsapp":
      return {
        hoverBg: "hover:bg-emerald-600 hover:text-white hover:border-emerald-600",
        badgeBg: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
        textColor: "group-hover:text-emerald-600",
      };
    case "x":
      return {
        hoverBg: "hover:bg-black dark:hover:bg-zinc-800 hover:text-white hover:border-black",
        badgeBg: "bg-zinc-500/10 text-zinc-700 dark:text-zinc-300",
        textColor: "group-hover:text-zinc-900 dark:group-hover:text-zinc-100",
      };
    case "linkedin":
      return {
        hoverBg: "hover:bg-sky-700 hover:text-white hover:border-sky-700",
        badgeBg: "bg-sky-500/10 text-sky-700 dark:text-sky-400",
        textColor: "group-hover:text-sky-700",
      };
    case "telegram":
      return {
        hoverBg: "hover:bg-sky-500 hover:text-white hover:border-sky-500",
        badgeBg: "bg-sky-500/10 text-sky-600 dark:text-sky-300",
        textColor: "group-hover:text-sky-500",
      };
    default:
      return {
        hoverBg: "hover:bg-primary hover:text-primary-foreground hover:border-primary",
        badgeBg: "bg-primary/10 text-primary",
        textColor: "group-hover:text-primary",
      };
  }
}

export function DynamicSocialSection({ className = "" }: { className?: string }) {
  const { settings } = useStore();

  const platforms: SocialPlatformConfig[] = (settings.socialPlatforms || [])
    .filter((p) => p.isActive)
    .sort((a, b) => (a.order || 0) - (b.order || 0));

  if (!platforms.length) {
    return null;
  }

  const heading = settings.socialHeading || "Connect With Us";
  const greeting = settings.socialGreeting || "Stay in touch with NR Optical";
  const subtitle =
    settings.socialSubtitle ||
    "Follow our channels for regular eye-care tips, frame launches, and exclusive member discounts.";

  const colCount = Math.min(Math.max(Number(settings.socialColumns) || 4, 1), 6);

  // Dynamic Tailwind responsive grid classes
  const gridColClass =
    colCount === 1
      ? "grid-cols-1"
      : colCount === 2
      ? "grid-cols-2"
      : colCount === 3
      ? "grid-cols-3"
      : colCount === 5
      ? "grid-cols-2 sm:grid-cols-5"
      : colCount === 6
      ? "grid-cols-3 sm:grid-cols-6"
      : "grid-cols-2 sm:grid-cols-4"; // default 4

  return (
    <section
      aria-label="Social Media Community"
      className={`relative overflow-hidden rounded-3xl border border-brand-rule/80 bg-gradient-to-b from-card via-card to-brand-surface p-5 sm:p-7 shadow-xs ${className}`}
    >
      <div className="text-center max-w-xl mx-auto space-y-2">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-blue/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-brand-blue">
          Community & Channels
        </span>
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">{heading}</h2>
        {greeting && (
          <p className="text-sm font-medium text-brand-blue dark:text-brand-sky">{greeting}</p>
        )}
        {subtitle && (
          <p className="text-xs text-muted-foreground leading-relaxed max-w-md mx-auto">
            {subtitle}
          </p>
        )}
      </div>

      <div className={`mt-6 grid ${gridColClass} gap-3`}>
        {platforms.map((p) => {
          const style = getPlatformBrandStyle(p.icon);
          return (
            <a
              key={p.id}
              href={p.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`NR Optical on ${p.name}`}
              className={`group flex flex-col items-center justify-center rounded-2xl border border-border/80 bg-background/80 p-4 text-center transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lift ${style.hoverBg} active:translate-y-0`}
            >
              <div className="flex size-11 items-center justify-center rounded-2xl bg-secondary/80 text-foreground transition-all duration-200 group-hover:scale-110 group-hover:bg-white/20 group-hover:text-inherit">
                {getSocialIcon(p.icon, "size-5")}
              </div>
              <span className="mt-2.5 text-xs font-bold text-foreground transition-colors group-hover:text-inherit">
                {p.name}
              </span>
              {p.handleOrNote && (
                <span className="mt-0.5 text-[10px] text-muted-foreground transition-colors group-hover:text-inherit/80 truncate max-w-full px-1">
                  {p.handleOrNote}
                </span>
              )}
              {p.badge && (
                <span
                  className={`mt-2 rounded-full px-2 py-0.5 text-[9px] font-bold tracking-wide transition-colors ${style.badgeBg} group-hover:bg-white/20 group-hover:text-inherit`}
                >
                  {p.badge}
                </span>
              )}
            </a>
          );
        })}
      </div>

      <div className="mt-6 pt-4 border-t border-border/60 flex flex-wrap items-center justify-between gap-3 text-[11px] text-muted-foreground">
        <span>NR Optical — Mustafa Shaheen Nagar, Pahadi Shareef Road, Hyderabad</span>
        <a
          href={settings.whatsapp ? `https://wa.me/${settings.whatsapp.replace(/\D/g, "")}` : "https://wa.me/917093772338"}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-semibold text-brand-blue hover:underline"
        >
          <Phone className="size-3" /> Quick WhatsApp Support <ExternalLink className="size-2.5" />
        </a>
      </div>
    </section>
  );
}
