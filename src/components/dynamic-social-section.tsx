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
} from "lucide-react";
import { useStore } from "@/lib/store";
import type { SocialPlatformConfig, SocialPlatformIcon } from "@/lib/types";

  export function getSocialIcon(icon: SocialPlatformIcon, className = "size-4.5") {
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

export function getPlatformBrandStyle(icon: SocialPlatformIcon): {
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

  /**
   * Mobile-Only Clean Social Footer Replacement:
   * Replaces the traditional footer on mobile with neat, consistent icon buttons
   * for only enabled social channels, without excessive banners or headings.
   */
  export function DynamicSocialSection({ className = "" }: { className?: string }) {
    const { settings } = useStore();

    const platforms: SocialPlatformConfig[] = (settings.socialPlatforms || [])
      .filter((p) => p.isActive && p.url && p.url.trim() !== "")
      .sort((a, b) => (a.order || 0) - (b.order || 0));

    const whatsappNumber = (settings.whatsapp || settings.phone || "").replace(/\D/g, "");
    const whatsappUrl = whatsappNumber ? `https://wa.me/${whatsappNumber}` : "";

    return (
    <footer
      aria-label="Social Links & Info"
      className={`pt-6 pb-4 border-t border-brand-rule/60 text-center space-y-3 ${className}`}
    >
      {/* Neat, clean icon row: ONLY enabled, valid social media icons */}
      {platforms.length > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {platforms.map((p) => {
            const style = getPlatformBrandStyle(p.icon);
            return (
              <a
                key={p.id}
                href={p.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`NR Optical on ${p.name}`}
                className={`flex size-10 items-center justify-center rounded-full border border-border/80 bg-background/90 text-foreground transition-all duration-200 hover:scale-105 active:scale-95 shadow-2xs ${style.hoverBg}`}
              >
                {getSocialIcon(p.icon, "size-4.5")}
              </a>
            );
          })}
        </div>
      )}

      {/* Clean minimal footer details */}
      <div className="space-y-1 text-center text-[11px] text-muted-foreground">
        <p className="font-medium text-foreground/80">{settings.shopName || "NR Optical"} · Hyderabad</p>
        <p>
          © {new Date().getFullYear()} {settings.shopName || "NR Optical"}. All rights reserved.
        </p>
        {settings.buildByShow !== false && settings.buildByBrand && (
          <p className="text-[10px] text-muted-foreground/70">
            {settings.buildByText || "Build by"}{" "}
            {settings.buildByUrl ? (
              <a
                href={settings.buildByUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-foreground transition-colors"
              >
                {settings.buildByBrand}
              </a>
            ) : (
              settings.buildByBrand
            )}
          </p>
        )}
      </div>
    </footer>
    );
  }
