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
import type { Role } from "@/lib/types";

export const Route = createFileRoute("/_site/login")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Sign In — NR OPTICALS" },
      {
        name: "description",
        content: "Sign in with your NR OPTICALS account ID or registered mobile and 6-digit PIN.",
      },
      { property: "og:title", content: "Sign In — NR OPTICALS" },
      {
        property: "og:description",
        content: "Secure 6-digit PIN mobile authentication for NR OPTICALS.",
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
                placeholder="e.g. 9505349618 or 7093772238"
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
                  Administrator or visiting NR OPTICALS in person.
                </p>
              </div>
            )}

            <div className="rounded-xl border border-border bg-secondary/50 p-3 space-y-1 text-[11px]">
              <p className="font-bold text-foreground">In-Store Reset Support:</p>
              <p>
                Visit the NR OPTICALS shop counter with your registered mobile phone. Your store
                administrator will verify your optical record and issue a secure single-use PIN
                reset.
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
  const { signInWithPin, updatePin } = useStore();
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState("");
  const [pin, setPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Mandatory First-Login PIN Change State (for temporary PINs like 123456)
  const [mustChangePinAccount, setMustChangePinAccount] = useState<{
    accountId: string;
    role: Role;
    currentPin: string;
  } | null>(null);
  const [newPin, setNewPin] = useState("");
  const [confirmNewPin, setConfirmNewPin] = useState("");
  const [showNewPin, setShowNewPin] = useState(false);
  const [changePinError, setChangePinError] = useState("");
  const [changePinLoading, setChangePinLoading] = useState(false);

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
      return setError("Please enter your 10-digit mobile number or account ID");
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

      // Mandatory first-login PIN update enforcement
      if (res.mustChangePin) {
        setMustChangePinAccount({
          accountId: res.accountId || identifier,
          role: res.role || "admin",
          currentPin: pin,
        });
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

  const handleMandatoryPinChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mustChangePinAccount) return;

    if (!/^\d{6}$/.test(newPin)) {
      setChangePinError("New PIN must be exactly 6 numeric digits (0-9).");
      return;
    }
    if (newPin !== confirmNewPin) {
      setChangePinError("The two PIN entries do not match.");
      return;
    }
    const trivialPins = ["000000", "111111", "123456", "654321", "999999", "121212"];
    if (trivialPins.includes(newPin)) {
      setChangePinError(
        "Please choose a more secure PIN. Avoid simple patterns like 123456 or 000000.",
      );
      return;
    }

    setChangePinError("");
    setChangePinLoading(true);

    try {
      const updateRes = await updatePin(
        mustChangePinAccount.accountId,
        mustChangePinAccount.currentPin,
        newPin,
      );

      if (!updateRes.success) {
        setChangePinError(updateRes.error || "Failed to update PIN. Please retry.");
        setChangePinLoading(false);
        return;
      }

      toast.success("New PIN established successfully! Welcome to NR OPTICALS.");
      const role = mustChangePinAccount.role;
      setMustChangePinAccount(null);

      if (role === "master_admin") {
        navigate({ to: "/admin/master" });
      } else if (role === "admin") {
        navigate({ to: "/admin" });
      } else {
        navigate({ to: "/portal" });
      }
    } catch (err: unknown) {
      setChangePinError((err as Error).message || "An error occurred while setting your new PIN.");
      setChangePinLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex flex-col justify-center py-6 sm:py-10 px-4">
      <div className="mx-auto w-full max-w-sm sm:max-w-md">
        {/* App-like Header */}
        <div className="flex flex-col items-center text-center">
          <Link to="/" className="group mb-3 transition-transform duration-200 active:scale-95">
            <div className="flex size-18 sm:size-20 items-center justify-center rounded-[22px] bg-gradient-to-br from-sky-500 via-sky-600 to-slate-900 p-2.5 shadow-md ring-1 ring-white/10">
              <img
                src="/nr-opticals-logo.svg"
                alt="NR OPTICALS"
                className="size-full object-contain"
                width={80}
                height={80}
              />
            </div>
          </Link>
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Welcome to NR <span className="text-primary font-black">OPTICALS</span>
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">Sign in to continue.</p>
        </div>

        {/* Dedicated Mobile Login Card */}
        <div className="mt-6 rounded-3xl border border-border/80 bg-card p-5 sm:p-7 shadow-xs">
          <form onSubmit={submit} noValidate className="space-y-5">
            {/* Identifier Field */}
            <div className="space-y-1.5">
              <Label htmlFor="ident" className="text-xs font-semibold text-foreground">
                10-Digit Mobile Number (or Account ID)
              </Label>
              <div className="relative">
                <Input
                  id="ident"
                  type="text"
                  inputMode="text"
                  autoComplete="username"
                  autoCapitalize="none"
                  placeholder="e.g. 9505349618 or 7093772238"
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

          {/* Secure Optical Provisioning Notice */}
          <div className="mt-5 border-t border-border/70 pt-4 text-center">
            <p className="text-xs text-muted-foreground leading-relaxed">
              New customer? NR OPTICALS accounts are provisioned exclusively at the shop counter with
              your optical pass QR code.
            </p>
          </div>
        </div>

        {/* Mandatory First-Login PIN Change Modal */}
        <Dialog
          open={Boolean(mustChangePinAccount)}
          onOpenChange={(open) => {
            if (!open && !changePinLoading) {
              setMustChangePinAccount(null);
              setNewPin("");
              setConfirmNewPin("");
              setChangePinError("");
            }
          }}
        >
          <DialogContent className="sm:max-w-md bg-card text-foreground">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-base font-bold">
                <KeyRound className="size-5 text-primary" /> Mandatory PIN Change Required
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                Your account was initialized with a temporary access PIN. You must establish a new,
                confidential 6-digit PIN before proceeding to your dashboard.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleMandatoryPinChange} className="space-y-4 pt-2">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="new-pin" className="text-xs font-semibold">
                    New 6-Digit PIN
                  </Label>
                  <button
                    type="button"
                    onClick={() => setShowNewPin(!showNewPin)}
                    className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground"
                  >
                    {showNewPin ? <EyeOff className="size-3" /> : <Eye className="size-3" />}
                    <span>{showNewPin ? "Hide" : "Show"}</span>
                  </button>
                </div>
                <Input
                  id="new-pin"
                  type={showNewPin ? "text" : "password"}
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="Enter 6 digits"
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="confirm-new-pin" className="text-xs font-semibold">
                  Confirm New 6-Digit PIN
                </Label>
                <Input
                  id="confirm-new-pin"
                  type={showNewPin ? "text" : "password"}
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="Re-enter 6 digits"
                  value={confirmNewPin}
                  onChange={(e) => setConfirmNewPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  required
                />
                <p className="text-[11px] text-muted-foreground">
                  Avoid simple patterns such as 123456 or 000000.
                </p>
              </div>

              {changePinError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-xs font-medium text-destructive"
                >
                  <AlertTriangle className="size-4 shrink-0 mt-0.5" />
                  <span>{changePinError}</span>
                </div>
              )}

              <Button
                type="submit"
                disabled={changePinLoading || newPin.length !== 6 || confirmNewPin.length !== 6}
                className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
              >
                {changePinLoading ? "Updating Credentials..." : "Set New PIN & Access Dashboard"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
