import { useState, useRef } from "react";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  ShieldCheck,
  User,
  Lock,
  Eye,
  EyeOff,
  ShieldAlert,
  KeyRound,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useStore } from "@/lib/store";
import { isSupabaseConfigured } from "@/lib/supabase";

export const Route = createFileRoute("/_site/login")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Sign In — OptiCare" },
      {
        name: "description",
        content: "Sign in with your OptiCare account ID or registered mobile and 6-digit PIN.",
      },
      { property: "og:title", content: "Sign In — OptiCare" },
      {
        property: "og:description",
        content: "Secure 6-digit PIN mobile authentication for OptiCare.",
      },
    ],
  }),
  component: LoginPage,
});

function ForgotPinDialog() {
  const { accounts } = useStore();
  const [ident, setIdent] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [matchedAccount, setMatchedAccount] = useState<string | null>(null);

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = ident.trim().toLowerCase();
    const cleanNum = ident.replace(/\D/g, "");
    const found = accounts.find(
      (a) =>
        a.id.toLowerCase() === clean ||
        (cleanNum.length >= 10 && a.mobile.endsWith(cleanNum.slice(-10))),
    );

    setMatchedAccount(found ? `${found.name} (${found.role})` : null);
    setSubmitted(true);
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <button
          type="button"
          className="text-xs font-semibold text-primary hover:underline focus:outline-hidden"
        >
          Forgot PIN?
        </button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md bg-card text-foreground">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-bold">
            <KeyRound className="size-5 text-primary" /> PIN Recovery & Reset
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Six-digit PIN credentials are secure and hashed. Enter your registered ID or mobile
            number to check recovery options.
          </DialogDescription>
        </DialogHeader>

        {!submitted ? (
          <form onSubmit={handleLookup} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label htmlFor="recov-id" className="text-xs font-semibold">
                Registered ID or Mobile Number
              </Label>
              <Input
                id="recov-id"
                type="text"
                placeholder="e.g. 9876543210 or cust_priya"
                value={ident}
                onChange={(e) => setIdent(e.target.value)}
                required
              />
            </div>
            <Button
              type="submit"
              className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
            >
              Lookup Account Options
            </Button>
          </form>
        ) : (
          <div className="space-y-3.5 pt-2 text-xs text-muted-foreground">
            {matchedAccount ? (
              <div className="rounded-xl border border-primary/20 bg-primary/5 p-3.5 text-foreground space-y-1.5">
                <div className="flex items-center gap-2 font-semibold text-primary">
                  <CheckCircle2 className="size-4" /> Account Identified
                </div>
                <p className="text-xs">
                  Account matched: <strong>{matchedAccount}</strong>.
                </p>
                <p className="text-[11px] text-muted-foreground">
                  To prevent unauthorized PIN takeover, SMS OTP provider integration or Store Admin
                  authorization is required to establish a new PIN.
                </p>
              </div>
            ) : (
              <div className="rounded-xl border border-warning/20 bg-warning/5 p-3.5 text-foreground space-y-1">
                <p className="font-semibold text-warning">Account verification</p>
                <p className="text-[11px] text-muted-foreground">
                  If this account exists, recovery can be initiated by contacting your Shop
                  Administrator or visiting OptiCare in person.
                </p>
              </div>
            )}

            <div className="rounded-xl border border-border bg-secondary/50 p-3 space-y-1 text-[11px]">
              <p className="font-bold text-foreground">Testing / Demo Credentials:</p>
              <p>
                • Customer: <strong>cust_priya</strong> / PIN: <strong>123456</strong>
              </p>
              <p>
                • Store Admin: <strong>admin_store</strong> / PIN: <strong>654321</strong>
              </p>
              <p>
                • Master Admin: <strong>master_admin</strong> / PIN: <strong>999888</strong>
              </p>
            </div>

            <Button
              type="button"
              variant="outline"
              className="w-full text-xs"
              onClick={() => {
                setSubmitted(false);
                setIdent("");
              }}
            >
              Check another account
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

function LoginPage() {
  const { signInWithPin, signInAsDemo } = useStore();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState("");
  const [pin, setPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const pinInputRef = useRef<HTMLInputElement>(null);

  const handlePinChange = (val: string) => {
    // Only accept numeric digits up to 6 characters
    const numeric = val.replace(/\D/g, "").slice(0, 6);
    setPin(numeric);
    if (error) setError("");
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!identifier.trim()) {
      return setError("Please enter your ID or registered mobile number");
    }
    if (pin.length !== 6) {
      return setError("PIN must be exactly 6 numeric digits");
    }

    setError("");
    setLoading(true);

    try {
      const res = await signInWithPin(identifier, pin);
      if (!res.success) {
        setError(res.error || "Authentication failed");
        setLoading(false);
        return;
      }

      toast.success("Signed in successfully!");
      if (res.role === "master_admin") {
        navigate({ to: "/admin/master" });
      } else if (res.role === "admin") {
        navigate({ to: "/admin" });
      } else {
        navigate({ to: "/portal" });
      }
    } catch (err: unknown) {
      setError((err as { message?: string }).message || "Unable to sign in. Please retry.");
      setLoading(false);
    }
  };

  const handleDemoSignIn = (role: "customer" | "admin" | "master_admin") => {
    signInAsDemo(role);
    toast.success(
      `Signed in as ${
        role === "master_admin" ? "Master Admin" : role === "admin" ? "Store Admin" : "Customer"
      } (Demo Access)`,
    );
    if (role === "master_admin") {
      navigate({ to: "/admin/master" });
    } else if (role === "admin") {
      navigate({ to: "/admin" });
    } else {
      navigate({ to: "/portal" });
    }
  };

  return (
    <div className="min-h-[85vh] flex flex-col justify-center py-6 sm:py-10 px-4">
      <div className="mx-auto w-full max-w-sm sm:max-w-md">
        {/* App-like Header */}
        <div className="flex flex-col items-center text-center">
          <Link to="/" className="group mb-3 transition-transform duration-200 active:scale-95">
            <div className="flex size-18 sm:size-20 items-center justify-center rounded-[22px] bg-white p-2.5 shadow-md ring-1 ring-black/5 dark:bg-[#172B4D]/80">
              <img
                src="/opticare-logo.png"
                alt="OptiCare"
                className="size-full object-contain"
                width={80}
                height={80}
              />
            </div>
          </Link>
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Welcome to Opti<span className="text-primary">Care</span>
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">Sign in to continue.</p>
        </div>

        {/* Dedicated Mobile Login Card */}
        <div className="mt-6 rounded-3xl border border-border/80 bg-card p-5 sm:p-7 shadow-xs">
          <form onSubmit={submit} noValidate className="space-y-5">
            {/* Identifier Field */}
            <div className="space-y-1.5">
              <Label htmlFor="ident" className="text-xs font-semibold text-foreground">
                ID or Mobile Number
              </Label>
              <div className="relative">
                <Input
                  id="ident"
                  type="text"
                  inputMode="text"
                  autoComplete="username"
                  autoCapitalize="none"
                  placeholder="e.g. 9876543210 or cust_priya"
                  value={identifier}
                  onChange={(e) => {
                    setIdentifier(e.target.value);
                    if (error) setError("");
                  }}
                  className="h-11 rounded-xl bg-background/80 text-sm font-medium pl-3 pr-3 border-border focus-visible:ring-primary"
                />
              </div>
            </div>

            {/* 6-Digit PIN Field */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label
                  htmlFor="pin-input"
                  className="text-xs font-semibold text-foreground flex items-center gap-1.5"
                >
                  <Lock className="size-3 text-muted-foreground" />
                  <span>Six-Digit PIN</span>
                </Label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowPin(!showPin)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground focus:outline-hidden"
                    aria-label={showPin ? "Hide PIN digits" : "Show PIN digits"}
                  >
                    {showPin ? (
                      <>
                        <EyeOff className="size-3.5" /> <span>Hide</span>
                      </>
                    ) : (
                      <>
                        <Eye className="size-3.5" /> <span>Show</span>
                      </>
                    )}
                  </button>
                  <span className="text-border">|</span>
                  <ForgotPinDialog />
                </div>
              </div>

              {/* Single accessible input overlaying 6 rounded visual cells */}
              <div className="relative cursor-text" onClick={() => pinInputRef.current?.focus()}>
                <input
                  ref={pinInputRef}
                  id="pin-input"
                  type="password"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  autoComplete="current-password"
                  maxLength={6}
                  value={pin}
                  onChange={(e) => handlePinChange(e.target.value)}
                  className="sr-only"
                  aria-label="Six-digit numeric PIN"
                />

                {/* 6 PIN Display Cells */}
                <div className="grid grid-cols-6 gap-2 sm:gap-2.5">
                  {Array.from({ length: 6 }).map((_, idx) => {
                    const digit = pin[idx];
                    const isCurrent = idx === pin.length;
                    const isFilled = idx < pin.length;

                    return (
                      <div
                        key={idx}
                        className={`flex h-12 sm:h-13 items-center justify-center rounded-xl border text-lg font-bold transition-all duration-150 select-none ${
                          isCurrent
                            ? "border-primary ring-2 ring-primary/20 bg-background"
                            : isFilled
                              ? "border-primary/40 bg-primary/5 text-foreground"
                              : "border-border bg-background/50 text-muted-foreground"
                        }`}
                      >
                        {isFilled ? (showPin ? digit : "•") : ""}
                      </div>
                    );
                  })}
                </div>
              </div>
              <p className="text-[11px] text-muted-foreground text-center pt-0.5">
                Enter your 6-digit numeric access PIN
              </p>
            </div>

            {/* Error Message */}
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs font-medium text-destructive"
              >
                <AlertTriangle className="size-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Primary Sign In Button */}
            <Button
              type="submit"
              disabled={loading}
              className="h-11 w-full rounded-xl bg-primary text-sm font-semibold text-primary-foreground hover:bg-primary/90 shadow-sm transition-transform active:scale-[0.99]"
            >
              {loading ? "Authenticating..." : "Sign In"}
            </Button>
          </form>

          {/* New Customer Registration Link */}
          <div className="mt-5 border-t border-border/70 pt-4 text-center">
            <p className="text-xs text-muted-foreground">
              Don't have an OptiCare account?{" "}
              <Link to="/register" className="font-semibold text-primary hover:underline">
                Register for ₹20/mo
              </Link>
            </p>
          </div>
        </div>

        {/* Separated Demo Access Section */}
        <div className="mt-6 rounded-2xl border border-border/70 bg-card/60 p-4 shadow-2xs space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Demo Access (Development)
            </span>
            <span className="rounded-full bg-sky-soft px-2 py-0.5 text-[10px] font-semibold text-sky">
              {isSupabaseConfigured ? "Supabase Live" : "Local Mock Mode"}
            </span>
          </div>

          <div className="grid gap-2">
            <button
              type="button"
              onClick={() => handleDemoSignIn("customer")}
              className="flex items-center justify-between rounded-xl border border-border bg-background px-3.5 py-2.5 text-left transition-all hover:bg-secondary active:scale-[0.99]"
            >
              <div className="flex items-center gap-2.5">
                <div className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <User className="size-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-foreground">Continue as Demo Customer</p>
                  <p className="text-[11px] text-muted-foreground">
                    Priya Sharma · ID: cust_priya (PIN: 123456)
                  </p>
                </div>
              </div>
              <ArrowRight className="size-4 text-muted-foreground" />
            </button>

            <button
              type="button"
              onClick={() => handleDemoSignIn("admin")}
              className="flex items-center justify-between rounded-xl border border-border bg-background px-3.5 py-2.5 text-left transition-all hover:bg-secondary active:scale-[0.99]"
            >
              <div className="flex items-center gap-2.5">
                <div className="flex size-7 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600">
                  <ShieldCheck className="size-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-foreground">
                    Continue as Demo Store Admin
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Rahul Mehta · ID: admin_store (PIN: 654321)
                  </p>
                </div>
              </div>
              <ArrowRight className="size-4 text-muted-foreground" />
            </button>

            <button
              type="button"
              onClick={() => handleDemoSignIn("master_admin")}
              className="flex items-center justify-between rounded-xl border border-primary/20 bg-primary/5 px-3.5 py-2.5 text-left transition-all hover:bg-primary/10 active:scale-[0.99]"
            >
              <div className="flex items-center gap-2.5">
                <div className="flex size-7 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-600">
                  <ShieldAlert className="size-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-foreground">Continue as Master Admin</p>
                  <p className="text-[11px] text-muted-foreground">
                    Ibrahim Labs · ID: master_admin (PIN: 999888)
                  </p>
                </div>
              </div>
              <ArrowRight className="size-4 text-primary" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
