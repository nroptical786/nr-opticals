import { Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { User, Download } from "lucide-react";
import { Logo } from "@/components/shared";
import { useStore } from "@/lib/store";
import { usePwaInstall } from "@/lib/use-pwa-install";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function MobileAppHeader({ className }: { className?: string }) {
  const { role } = useStore();
  const { isInstalled } = usePwaInstall();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const accountLink =
    mounted && role === "master_admin"
      ? "/admin/master"
      : mounted && role === "admin"
        ? "/admin"
        : mounted && role === "customer"
          ? "/portal"
          : "/login";

  return (
    <header
      className={cn(
        "sticky top-0 z-30 flex h-14 items-center justify-between px-4 md:hidden",
        "bg-background/90 backdrop-blur-md border-b border-border/70",
        "transition-colors duration-200 select-none",
        className,
      )}
      style={{
        paddingTop: "max(0.5rem, env(safe-area-inset-top, 0px))",
      }}
    >
      <div className="flex items-center gap-2">
        <Logo size="sm" showWordmark={true} />
      </div>

      <div className="flex items-center gap-2">
        {/* Subtle PWA / Install quick trigger (Only shown when not already installed) */}
        {!isInstalled && (
          <Button
            asChild
            variant="outline"
            size="sm"
            className="h-8 rounded-full border-primary/20 bg-primary/5 px-2.5 text-[11px] font-semibold text-primary hover:bg-primary/10 shadow-2xs"
          >
            <Link to="/install">
              <Download className="mr-1 size-3 text-primary" />
              <span>App</span>
            </Link>
          </Button>
        )}

        {/* Quick Account Profile Icon */}
        <Button
          asChild
          variant="ghost"
          size="icon"
          className="size-8 rounded-full bg-secondary text-foreground hover:bg-secondary/80"
          aria-label="Account"
        >
          <Link to={accountLink}>
            <User className="size-4 text-primary" />
          </Link>
        </Button>
      </div>
    </header>
  );
}
