import { useEffect } from "react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { ShieldCheck, QrCode, ArrowRight, Store, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/_site/register")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "In-Store Account Activation — NR OPTICALS" },
      {
        name: "description",
        content:
          "NR OPTICALS optical accounts are created and verified in-store by authorized store personnel.",
      },
      { property: "og:title", content: "In-Store Account Activation — NR OPTICALS" },
      { property: "og:description", content: "NR OPTICALS in-store onboarding notice." },
    ],
  }),
  component: RegisterNoticePage,
});

function RegisterNoticePage() {
  const { role, isAuthLoading } = useStore();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAuthLoading && role && role !== "guest") {
      const destination = role === "master_admin" ? "/admin/master" : role === "admin" ? "/admin" : "/portal";
      navigate({ to: destination, replace: true });
    }
  }, [role, isAuthLoading, navigate]);

  return (
    <section className="container-page flex min-h-[75vh] flex-col items-center justify-center py-10 sm:py-16 px-4">
      <div className="mx-auto w-full max-w-md rounded-3xl border border-border/80 bg-card p-6 sm:p-8 shadow-sm text-center space-y-6">
        {/* Optical Badge */}
        <div className="mx-auto flex size-18 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Store className="size-9" />
        </div>

        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
            <ShieldCheck className="size-3.5" /> In-Store Account Provisioning
          </span>
          <h1 className="mt-3 font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Counter-Assisted Registration
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-muted-foreground leading-relaxed">
            To safeguard clinical prescription privacy and comply with India's Digital Personal Data
            Protection (DPDP) Act, public online registration is closed.
          </p>
        </div>

        {/* Steps Card */}
        <div className="rounded-2xl border border-border bg-secondary/40 p-4 text-left space-y-3 text-xs">
          <p className="font-bold text-foreground flex items-center gap-1.5">
            <QrCode className="size-4 text-primary" /> How to activate your account:
          </p>
          <ol className="list-decimal list-inside space-y-2 text-muted-foreground">
            <li>
              <strong className="text-foreground">Visit NR OPTICALS:</strong> Our certified store
              technicians record your refraction and create your account.
            </li>
            <li>
              <strong className="text-foreground">Scan Optical QR Pass:</strong> Use your phone
              camera or Google Lens to scan the single-use onboarding QR code.
            </li>
            <li>
              <strong className="text-foreground">Set Secret 6-Digit PIN:</strong> Choose your
              confidential PIN and authorize the ₹20/month Care Plus membership.
            </li>
          </ol>
        </div>

        {/* Actions */}
        <div className="space-y-3 pt-2">
          <Button
            asChild
            className="w-full h-11 bg-primary text-primary-foreground hover:bg-primary/90 font-semibold shadow-xs"
          >
            <Link to="/login">
              Already have an account? Sign In <ArrowRight className="ml-1.5 size-4" />
            </Link>
          </Button>

          <Button asChild variant="outline" className="w-full h-11 text-xs font-medium">
            <Link to="/">Return to Homepage</Link>
          </Button>
        </div>

        <p className="text-[11px] text-muted-foreground">
          Need help? Visit our optical counter or check the{" "}
          <Link to="/contact" className="font-semibold text-primary hover:underline">
            Contact page
          </Link>{" "}
          for store support.
        </p>
      </div>
    </section>
  );
}
