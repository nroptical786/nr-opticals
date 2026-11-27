import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  Download,
  Share,
  PlusSquare,
  CheckCircle2,
  ArrowRight,
  Smartphone,
  ShieldCheck,
  Zap,
  Sparkles,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { usePwaInstall } from "@/lib/use-pwa-install";
import { useStore } from "@/lib/store";
import { BRAND_ASSET_VERSION } from "@/lib/brand";

export const Route = createFileRoute("/_site/install")({
  head: () => ({
    meta: [
      { title: "Install the App — NR OPTICALS" },
      {
        name: "description",
        content: "Add NR OPTICALS to your phone's home screen for quick access to your eye care records and membership.",
      },
      { property: "og:title", content: "Install the App — NR OPTICALS" },
      {
        property: "og:description",
        content: "Add NR OPTICALS to your home screen for quick access to records and membership.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: InstallLandingPage,
});

function InstallLandingPage() {
  const navigate = useNavigate();
  const { role } = useStore();
  const { isInstalled, platform, promptInstall, canInstall } = usePwaInstall();
  const [installStatus, setInstallStatus] = useState<
    "idle" | "installing" | "installed" | "declined"
  >("idle");
  const [rememberDismissal, setRememberDismissal] = useState(true);

  const handleInstallClick = async () => {
    setInstallStatus("installing");
    const success = await promptInstall();
    if (success) {
      setInstallStatus("installed");
    } else {
      setInstallStatus("declined");
    }
  };

  const handleContinueToWeb = () => {
    // Save dismissal preference
    sessionStorage.setItem("opticare_install_dismissed", "true");
    if (rememberDismissal) {
      localStorage.setItem("opticare_install_dismissed", "true");
    }
    navigate({ to: "/" });
  };

  const portalLink = role === "admin" ? "/admin" : "/portal";
  const portalLabel = role === "admin" ? "Open Shop Manager" : "Open Customer Portal";

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gradient-to-b from-sky-50/50 via-background to-background py-8 px-4 sm:py-12">
      <div className="mx-auto max-w-lg">
        {/* iOS App Icon & Hero Header */}
        <div className="flex flex-col items-center text-center">
          <div className="relative mb-5 flex size-28 items-center justify-center rounded-[28px] bg-card p-3 shadow-xl ring-1 ring-border">
            <img src={`/icon-512.png?v=${BRAND_ASSET_VERSION}`} alt="NR Optical app icon" width={512} height={512} className="size-full object-contain" />
            <div className="absolute -bottom-1 -right-1 rounded-full bg-emerald-500 p-1 text-white shadow-xs">
              <Sparkles className="size-3.5" />
            </div>
          </div>

          <Badge
            variant="outline"
            className="mb-3 rounded-full border-primary/20 bg-primary/5 px-3 py-1 text-xs font-semibold text-primary"
          >
            {isInstalled ? "Application Ready" : "Official Progressive Web App"}
          </Badge>

          <h1 className="font-serif text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            {isInstalled ? "You're All Set!" : "NR OPTICALS on Mobile"}
          </h1>
          <p className="mt-2.5 text-sm text-muted-foreground leading-relaxed">
            {isInstalled
              ? "NR OPTICALS is successfully installed and running as a standalone app on your device. Fast checkup bookings, optical records, and your Care Plus membership are ready."
              : "Install the native-feel NR OPTICALS app on your home screen for rapid eye checkup booking, your ₹20/month Care Plus pass, and offline prescription access."}
          </p>
        </div>

        {/* State Banner: Already Installed */}
        {isInstalled ? (
          <Card className="mt-8 rounded-2xl border-emerald-500/20 bg-emerald-50/50 p-6 text-center shadow-xs dark:bg-emerald-950/20">
            <div className="flex justify-center mb-3">
              <span className="flex size-14 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600">
                <CheckCircle2 className="size-8" />
              </span>
            </div>
            <h3 className="font-bold text-foreground text-lg">App is Installed & Ready</h3>
            <p className="mt-1 text-xs text-muted-foreground max-w-xs mx-auto">
              You are currently viewing NR OPTICALS in standalone app mode. Quick vision records and
              member benefits are active.
            </p>
            <div className="mt-5 flex flex-col sm:flex-row justify-center gap-3">
              <Button
                asChild
                className="rounded-xl shadow-xs bg-primary text-primary-foreground hover:bg-primary/90 h-11"
              >
                <Link to={portalLink}>
                  {portalLabel} <ArrowRight className="ml-1.5 size-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" className="rounded-xl h-11">
                <Link to="/">Explore NR OPTICALS</Link>
              </Button>
            </div>
          </Card>
        ) : (
          <div className="mt-8 space-y-5">
            {/* Primary Action Button (Chromium / Supported) */}
            {canInstall && (
              <Button
                onClick={handleInstallClick}
                size="lg"
                className="w-full h-14 rounded-2xl text-base font-semibold shadow-md bg-primary hover:bg-primary/90 text-primary-foreground transition-all duration-200 active:scale-[0.98]"
              >
                <Download className="mr-2 size-5" />
                Install NR OPTICALS App
              </Button>
            )}

            {/* Platform-Specific Step-by-Step Instructions */}
            {platform === "ios" && (
              <Card className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs">
                <div className="flex items-center gap-2 mb-3">
                  <Smartphone className="size-5 text-primary" />
                  <h3 className="text-sm font-bold text-foreground">
                    How to Install on iPhone / iPad
                  </h3>
                </div>
                <div className="space-y-3.5 text-xs text-muted-foreground">
                  <div className="flex items-start gap-3 rounded-xl bg-secondary/50 p-3">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground font-semibold text-[11px]">
                      1
                    </span>
                    <div>
                      <p className="font-semibold text-foreground">Tap the Share icon in Safari</p>
                      <p className="mt-0.5 flex items-center gap-1.5">
                        Located at the bottom of your Safari browser bar:
                        <Share className="inline size-3.5 text-primary" />
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 rounded-xl bg-secondary/50 p-3">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground font-semibold text-[11px]">
                      2
                    </span>
                    <div>
                      <p className="font-semibold text-foreground">Select "Add to Home Screen"</p>
                      <p className="mt-0.5 flex items-center gap-1.5">
                        Scroll down the action sheet and tap:
                        <PlusSquare className="inline size-3.5 text-primary" />
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 rounded-xl bg-secondary/50 p-3">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground font-semibold text-[11px]">
                      3
                    </span>
                    <div>
                      <p className="font-semibold text-foreground">Confirm by tapping "Add"</p>
                      <p className="mt-0.5">
                        NR OPTICALS will appear on your Home Screen as a native app icon.
                      </p>
                    </div>
                  </div>
                </div>
              </Card>
            )}

            {platform === "android" && !canInstall && (
              <Card className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs">
                <div className="flex items-center gap-2 mb-3">
                  <Smartphone className="size-5 text-primary" />
                  <h3 className="text-sm font-bold text-foreground">How to Install on Android</h3>
                </div>
                <p className="text-xs text-muted-foreground mb-3">
                  Tap the three dots (⋮) in Chrome's top right corner, then select{" "}
                  <strong className="text-foreground">"Install App"</strong> or{" "}
                  <strong className="text-foreground">"Add to Home Screen"</strong>.
                </p>
              </Card>
            )}

            {platform === "desktop" && !canInstall && (
              <Card className="rounded-2xl border border-border/70 bg-card p-5 shadow-xs">
                <div className="flex items-center gap-2 mb-2">
                  <Smartphone className="size-5 text-primary" />
                  <h3 className="text-sm font-bold text-foreground">Install on Desktop</h3>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  In Chrome or Edge, click the install icon in the URL address bar (
                  <Download className="inline size-3.5" />) or open the browser menu and select{" "}
                  <strong className="text-foreground">"Install NR OPTICALS"</strong>.
                </p>
              </Card>
            )}

            {/* App Benefits List */}
            <div className="rounded-2xl border border-border/60 bg-card/60 p-4 shadow-2xs divide-y divide-border/60">
              <div className="flex items-start gap-3 py-2.5 first:pt-1 last:pb-1">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Zap className="size-4" />
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-foreground">Instant Offline Access</h4>
                  <p className="text-[11px] text-muted-foreground">
                    View your OD/OS prescriptions & frame measurements even without mobile signal.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 py-2.5 first:pt-1 last:pb-1">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600">
                  <ShieldCheck className="size-4" />
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-foreground">Care Plus Membership</h4>
                  <p className="text-[11px] text-muted-foreground">
                    Manage your ₹20/month Care Plus pass and get member-exclusive eyewear discounts.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 py-2.5 first:pt-1 last:pb-1">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600">
                  <Sparkles className="size-4" />
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-foreground">
                    One-Tap Booking & Receipts
                  </h4>
                  <p className="text-[11px] text-muted-foreground">
                    Request eye examinations and download GST optical tax invoices quickly.
                  </p>
                </div>
              </div>
            </div>

            {/* Fallback Action: Continue to Web Storefront */}
            <div className="pt-2 text-center space-y-3">
              <Button
                variant="ghost"
                onClick={handleContinueToWeb}
                className="w-full h-11 text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                Continue to Web Storefront
                <ChevronRight className="ml-1 size-3.5" />
              </Button>

              <label className="inline-flex items-center gap-2 text-[11px] text-muted-foreground cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberDismissal}
                  onChange={(e) => setRememberDismissal(e.target.checked)}
                  className="rounded border-border text-primary focus:ring-primary/20"
                />
                Don't show this installation screen automatically again
              </label>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
