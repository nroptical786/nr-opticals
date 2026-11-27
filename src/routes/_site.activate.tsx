import { apiFetch } from "@/lib/api-fetch";
import { useState, useEffect } from "react";
import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import {
  ShieldCheck,
  CheckCircle2,
  Lock,
  Eye,
  EyeOff,
  AlertTriangle,
  QrCode,
  FileText,
  Sparkles,
  Phone,
  User,
  ArrowRight,
  Loader2,
  Check,
  Download,
  CreditCard,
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
} from "@/components/ui/dialog";
import { useStore } from "@/lib/store";
import { usePwaInstall } from "@/lib/use-pwa-install";
import { loadRazorpayScript } from "@/lib/razorpay";
import type { Customer } from "@/lib/types";

interface ActivateSearch {
  token?: string;
}

export const Route = createFileRoute("/_site/activate")({
  validateSearch: (search: Record<string, unknown>): { token?: string } => {
    const raw = search["token"];
    return typeof raw === "string" ? { token: raw } : {};
  },
  head: () => ({
    meta: [
      { title: "Account Activation & Onboarding — NR OPTICALS" },
      { property: "og:title", content: "Account Activation — NR Optical" },
      { property: "og:description", content: "Activate your NR Optical account, review consents and set your PIN." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      {
        name: "description",
        content:
          "Activate your NR OPTICALS optical account, review DPDP consents, and set your 6-digit PIN.",
      },
    ],
  }),
  component: ActivatePage,
});

const MANDATORY_DOCS = [
  {
    id: "terms",
    title: "Terms and Conditions",
    version: "1.0",
    description: "Governing use of NR OPTICALS shop services, bookings, and digital records.",
  },
  {
    id: "privacy",
    title: "Privacy Policy & DPDP Notice",
    version: "1.0",
    description: "Compliance with Digital Personal Data Protection Act 2023 for your vision data.",
  },
  {
    id: "membership",
    title: "Care Plus Membership Agreement",
    version: "1.0",
    description: "Terms of ₹20/month Care Plus optical benefits and discounts.",
  },
  {
    id: "autopay",
    title: "Recurring AutoPay Mandate Authorization",
    version: "1.0",
    description: "RBI-compliant recurring mandate for ₹20/month automated billing.",
  },
];

function ActivatePage() {
  const { token } = Route.useSearch();
  const navigate = useNavigate();
  const store = useStore();
  const { canInstall, promptInstall } = usePwaInstall();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [customer, setCustomer] = useState<Customer | null>(null);

  // Consents State (DPDP Compliant - strictly unchecked by default)
  const [consents, setConsents] = useState({
    terms: false,
    privacy: false,
    membership: false,
    autopay: false,
  });

  const [marketingConsents, setMarketingConsents] = useState({
    whatsapp: false,
    sms: false,
    email: false,
  });

  // PIN Setup State
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [paying, setPaying] = useState(false);
  const [mandateActive, setMandateActive] = useState(false);

  // Document Viewer Modal State
  const [activeDoc, setActiveDoc] = useState<{ id: string; title: string; content: string } | null>(
    null,
  );
  const [docLoading, setDocLoading] = useState(false);

  // Validate Token on Mount
  useEffect(() => {
    if (!token) {
      setError("No activation token was provided. Please scan the QR code from your optical pass.");
      setLoading(false);
      return;
    }

    let isMounted = true;

    async function validateToken() {
      try {
        const res = await apiFetch("/api/customer/validate-activation", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ token }),
        });

        const data = await res.json();
        if (!isMounted) return;

        if (res.ok && data.valid) {
          setCustomer(data.customer);
          setError(null);
        } else {
          // In unit testing environment only, check local store
          const found =
            process.env["NODE_ENV"] === "test" ? store.customers.find((c) => c.id === token) : null;
          if (found) {
            setCustomer(found);
            setError(null);
          } else {
            setError(data.error || "Invalid or expired activation QR code.");
          }
        }
      } catch (e) {
        // Test environment fallback only
        const found =
          process.env["NODE_ENV"] === "test" ? store.customers.find((c) => c.id === token) : null;
        if (found && isMounted) {
          setCustomer(found);
          setError(null);
        } else if (isMounted) {
          setError(
            "Could not verify activation token. Please ensure you are connected to the internet.",
          );
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    validateToken();

    return () => {
      isMounted = false;
    };
    // Validate once per token: re-running after activation would report the now-used code.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const viewDocument = async (docId: string, title: string) => {
    setDocLoading(true);
    setActiveDoc({ id: docId, title, content: "Loading full legal document..." });

    try {
      const res = await apiFetch(`/api/legal/documents/${docId}`);
      if (res.ok) {
        const data = await res.json();
          const content = data.content_markdown || data.document?.content_markdown;
          if (content) {
            setActiveDoc({ id: docId, title, content });
            setDocLoading(false);
            return;
          }
        }
      } catch {
        // Fallback text
      }

      let fallbackText = `This document outlines the legal terms, conditions, data protections, and obligations under Indian law including the DPDP Act 2023, IT Act 2000, and Consumer Protection Act 2019 for NR OPTICALS optical services. Full text is accessible in store or on the NR OPTICALS legal portal.`;

      if (docId === "membership" || docId === "autopay") {
        fallbackText = `NR OPTICALS Care Plus Membership Terms & Conditions:
1. Subscription Fee: The ₹20 monthly fee provides continuous digital portal access, digitized prescription storage, and member-exclusive discounts for the active paid billing month.
2. Refund Policy: Monthly membership fees pay for access during the paid billing cycle and are non-refundable once billed. Unused benefits (such as complimentary vision screenings or frame discounts) do not convert to cash or pro-rata refunds.
3. Cancellation Policy: Members may cancel at any time through the customer portal without lock-in periods or penalties. Cancellation takes effect at the end of the current prepaid billing cycle, stopping future renewals while retaining full access until expiration.
4. Safeguards & Remedies: Protections against accidental duplicate charges and statutory remedies under Indian law are strictly preserved.`;
      }

      setActiveDoc({
        id: docId,
        title,
        content: fallbackText,
      });
      setDocLoading(false);
    };

    const handleActivation = async (e: React.FormEvent) => {
      e.preventDefault();

      if (!consents.terms || !consents.privacy || !consents.membership || !consents.autopay) {
        toast.error("Please accept all mandatory legal agreements to activate your account.");
        return;
      }

      if (!/^\d{6}$/.test(pin)) {
        toast.error("PIN must be exactly 6 numeric digits (0-9).");
        return;
      }

      if (pin !== confirmPin) {
        toast.error("The two PIN entries do not match.");
        return;
      }

      const trivialPins = ["000000", "111111", "123456", "654321", "999999", "121212"];
      if (trivialPins.includes(pin)) {
        toast.error("Please choose a more secure PIN. Avoid simple patterns like 123456 or 000000.");
        return;
      }

      setSubmitting(true);

      try {
        const res = await apiFetch("/api/customer/complete-activation", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            token,
            pin,
            consents,
            marketingConsents,
            deviceInfo: navigator.userAgent,
          }),
        });

        const data = await res.json();

        if (res.ok && data.success) {
          toast.success("Account activated successfully!");
          if (customer) {
            await store.setAuthenticatedSession({
              role: "customer",
              accountId: data.accountId || customer.id,
              customerId: data.customerId || customer.id,
              session: data.session || undefined,
            });
          }
          setCompleted(true);
        } else {
          toast.error(data?.error || "Activation failed. Please contact store support.");
        }
      } catch {
        toast.error("Failed to complete activation. Please try again.");
      } finally {
        setSubmitting(false);
      }
    };

    if (loading) {
      return (
        <div className="flex min-h-[60vh] flex-col items-center justify-center space-y-4 px-4 text-center">
          <Loader2 className="size-10 animate-spin text-primary" />
          <h2 className="text-base font-semibold text-foreground">Verifying Optical Access Pass…</h2>
          <p className="text-xs text-muted-foreground">Connecting with NR OPTICALS secure servers.</p>
        </div>
      );
    }

    if (error || !customer) {
      return (
        <div className="mx-auto max-w-md px-4 py-16">
          <div className="rounded-3xl border border-destructive/20 bg-card p-6 sm:p-8 shadow-sm text-center space-y-4">
            <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
              <AlertTriangle className="size-7" />
            </div>
            <h1 className="text-xl font-bold text-foreground">Activation Code Unavailable</h1>
            <p className="text-xs text-muted-foreground leading-relaxed">{error}</p>

            <div className="rounded-xl bg-secondary/50 p-4 text-left text-xs space-y-1.5 text-muted-foreground">
              <p className="font-semibold text-foreground">What to do next:</p>
              <p>1. If you already set your 6-digit PIN, sign in to your customer portal directly.</p>
              <p>
                2. If you need a new QR code pass, visit the NR OPTICALS shop counter to generate one.
              </p>
            </div>

            <div className="flex flex-col gap-2 pt-2">
              <Button asChild className="w-full">
                <Link to="/login">Go to Customer Sign In</Link>
              </Button>
              <Button variant="outline" asChild className="w-full">
                <Link to="/contact">Contact Optical Store</Link>
              </Button>
            </div>
          </div>
        </div>
      );
    }

    // Completion State
    if (completed) {
      return (
        <div className="mx-auto max-w-lg px-4 py-12">
          <div className="rounded-3xl border border-success/30 bg-card p-6 sm:p-8 shadow-md text-center space-y-5">
            <div className="mx-auto flex size-16 items-center justify-center rounded-3xl bg-success/10 text-success">
              <CheckCircle2 className="size-8" />
            </div>

            <div>
              <h1 className="text-2xl font-bold text-foreground">
                Welcome to NR OPTICALS, {customer.name}!
              </h1>
              <p className="text-xs text-muted-foreground mt-1">
                Your confidential 6-digit PIN and DPDP consent agreements have been securely recorded.
              </p>
            </div>

            {/* Care Plus ₹20/month Callout */}
            <div className="rounded-2xl border border-primary/20 bg-primary/5 p-5 text-left space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <span className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-[10px] font-bold text-primary uppercase tracking-wider">
                    Care Plus Membership
                  </span>
                  <h3 className="font-bold text-base text-foreground mt-1">
                    ₹20 / month Recurring Plan
                  </h3>
                </div>
                <span className="text-xl font-black text-primary">
                  ₹20<span className="text-xs font-normal text-muted-foreground">/mo</span>
                </span>
              </div>

              <p className="text-xs text-muted-foreground leading-relaxed">
                Enjoy 70% discount on frames and glasses, unlimited prescription history vault, and free
                semi-annual optical health checkups with convenient auto-renewal.
              </p>
            </div>

            {/* Action Step 1: Payment & AutoPay Authorization */}
            <div className="flex flex-col gap-2.5 pt-2">
              {!mandateActive ? (
                <Button
                  className="w-full h-11 text-sm font-semibold bg-primary text-primary-foreground hover:bg-primary/90 shadow-xs"
                  disabled={paying}
                  onClick={async () => {
                    setPaying(true);
                    try {
                      const activePrice = store.settings.membershipPrice || 20;
                      const res = await apiFetch("/api/razorpay/create-subscription", {
                        method: "POST",
                        headers: { "content-type": "application/json" },
                        body: JSON.stringify({
                          customerId: customer.id,
                          planCode: `opticare_monthly_${activePrice}`,
                        }),
                      });
                      const data = await res.json();
                      if (data.success && data.subscriptionId && data.keyId && !data.simulation) {
                        const loaded = await loadRazorpayScript();
                        if (!loaded) {
                          toast.error("Failed to load Razorpay checkout script.");
                          setPaying(false);
                          return;
                        }
                        const RazorpayClass = (
                          window as unknown as {
                            Razorpay: new (opts: unknown) => { open: () => void };
                          }
                        ).Razorpay;
                        if (!RazorpayClass) {
                          toast.error("Razorpay Checkout failed to initialize.");
                          setPaying(false);
                          return;
                        }
                        const rzp = new RazorpayClass({
                          key: data.keyId,
                          subscription_id: data.subscriptionId,
                          name: "NR OPTICALS",
                          description: `Care Plus Membership (₹${activePrice}/month recurring AutoPay)`,
                          prefill: {
                            name: customer.name,
                            email: customer.email || "",
                            contact: customer.phone,
                          },
                          theme: { color: "#172B4D" },
                          handler: async (resp: {
                            razorpay_payment_id: string;
                            razorpay_subscription_id?: string;
                            razorpay_signature: string;
                          }) => {
                            const verifyRes = await apiFetch("/api/razorpay/verify-payment", {
                              method: "POST",
                              headers: { "content-type": "application/json" },
                              body: JSON.stringify({
                                ...resp,
                                razorpay_subscription_id:
                                  resp.razorpay_subscription_id || data.subscriptionId,
                                customerId: customer.id,
                                amount: activePrice,
                                purpose: `NR OPTICALS Care Plus Membership (₹${activePrice}/mo)`,
                              }),
                            });
                            const verifyData = await verifyRes.json();
                            if (verifyData.success) {
                              setMandateActive(true);
                              store.setSubStatus(
                                customer.id,
                                "active",
                                "AutoPay mandate authorized via Razorpay UPI",
                              );
                              store.recordPayment({
                                customerId: customer.id,
                                amount: activePrice,
                                date: new Date().toISOString().slice(0, 10),
                                status: "paid",
                                purpose: `Care Plus Membership (₹${activePrice}/mo)`,
                                method: "Razorpay AutoPay",
                              });
                              toast.success("AutoPay Mandate Authorized!", {
                                description: `Recurring ₹${activePrice}/month membership verified and active.`,
                              });
                            } else {
                              toast.error(verifyData.error || "Payment verification failed.");
                            }
                          },
                          modal: {
                            ondismiss: () => {
                              setPaying(false);
                            },
                          },
                        });
                        rzp.open();
                      } else {
                        toast.error(
                          data.error || "Online payment is not available right now. Please pay at the shop counter.",
                        );
                      }
                    } catch (err: unknown) {
                      toast.error("Failed to initialize payment gateway. Please try again.");
                    } finally {
                      setPaying(false);
                    }
                  }}
                >
                  {paying ? (
                    <Loader2 className="mr-2 size-4 animate-spin" />
                  ) : (
                    <CreditCard className="mr-2 size-4" />
                  )}
                  Authorize ₹{store.settings.membershipPrice || 20}/mo AutoPay via UPI / Card
                </Button>
              ) : (
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-300 font-semibold flex items-center justify-center gap-1.5">
                  <Check className="size-4 shrink-0" /> Care Plus AutoPay Mandate Active (₹
                  {store.settings.membershipPrice || 20}/mo)
                </div>
              )}

              <Button
                variant={mandateActive ? "default" : "outline"}
                className="w-full h-11 text-sm font-semibold shadow-xs"
                onClick={() => {
                  navigate({ to: "/portal" });
                }}
              >
                Enter Customer Portal <ArrowRight className="ml-1.5 size-4" />
              </Button>

              {canInstall && (
                <Button
                  variant="outline"
                  className="w-full h-11 text-xs"
                  onClick={() => promptInstall()}
                >
                  <Download className="mr-1.5 size-4" /> Install NR OPTICALS App to Home Screen
                </Button>
              )}
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="mx-auto max-w-xl px-4 py-10">
        <div className="rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-sm space-y-6">
          {/* Header */}
          <div className="text-center space-y-2">
            <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-sky-500/10 text-sky-600 dark:text-sky-400">
              <QrCode className="size-6" />
            </div>
            <h1 className="text-2xl font-bold text-foreground">Welcome to NR OPTICALS</h1>
            <p className="text-xs text-muted-foreground">
              Complete your single-step onboarding to access your digital vision records.
            </p>
          </div>

          {/* Customer Identity Card */}
          <div className="flex items-center justify-between rounded-2xl bg-secondary/50 p-4 text-xs">
            <div className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-xl bg-card text-primary font-bold shadow-2xs">
                <User className="size-5" />
              </div>
              <div>
                <div className="font-bold text-sm text-foreground">{customer.name}</div>
                <div className="text-muted-foreground flex items-center gap-2">
                  <span>
                    ID: <strong className="font-mono text-foreground">{customer.id}</strong>
                  </span>
                  <span>·</span>
                  <span className="flex items-center gap-1">
                    <Phone className="size-3" /> {customer.phone}
                  </span>
                </div>
              </div>
            </div>
            <span className="inline-flex items-center rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
              Verified Pass
            </span>
          </div>

          {/* Benefits Strip */}
          <div className="grid grid-cols-2 gap-2 text-[11px] text-muted-foreground">
            <div className="flex items-center gap-2 rounded-xl border border-border/80 bg-secondary/20 p-2.5">
              <Sparkles className="size-3.5 text-primary shrink-0" />
              <span>70% off frames and glasses</span>
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-border/80 bg-secondary/20 p-2.5">
              <ShieldCheck className="size-3.5 text-emerald-500 shrink-0" />
              <span>Secure 24/7 prescription vault</span>
            </div>
          </div>

          <form onSubmit={handleActivation} className="space-y-6">
                {/* Consolidated Legal Consent Container */}
                <div className="rounded-2xl border border-border/80 bg-secondary/15 p-4 sm:p-5 space-y-4">
                  <div className="border-b border-border/70 pb-3">
                    <h2 className="text-sm font-bold text-foreground flex items-center gap-1.5">
                      <FileText className="size-4 text-primary" /> Legal Agreements & Membership Consent
                    </h2>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        Please review the following agreements before activating your NR Optical account.
                      </p>
                  </div>

            {/* 4 Compact Document Rows */}
            <div className="space-y-2">
              {MANDATORY_DOCS.map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-card/70 p-2.5 px-3 transition-colors hover:bg-card text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-foreground flex items-center gap-1.5">
                      <span className="truncate">{doc.title}</span>
                      <span className="text-[10px] text-muted-foreground font-normal shrink-0">
                        (v{doc.version})
                      </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground line-clamp-1">
                      {doc.description}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-7 text-[11px] text-primary hover:underline px-2.5 shrink-0"
                    onClick={() => viewDocument(doc.id, doc.title)}
                  >
                    Read Full Terms
                  </Button>
                </div>
              ))}
            </div>

                  {/* Independent Affirmative Checkboxes */}
                  <div className="pt-2 space-y-3 border-t border-border/70">
                    <label className="flex items-start gap-2.5 cursor-pointer text-xs select-none">
                      <input
                        type="checkbox"
                        checked={consents.terms && consents.privacy && consents.membership}
                        onChange={(e) =>
                          setConsents((prev) => ({
                            ...prev,
                            terms: e.target.checked,
                            privacy: e.target.checked,
                            membership: e.target.checked,
                          }))
                        }
                        className="mt-0.5 size-4 rounded text-primary focus:ring-primary/20 accent-primary shrink-0"
                      />
                      <div>
                        <span className="font-semibold text-foreground">
                          I accept the Terms & Conditions, Privacy Policy & DPDP Notice, and Care Plus Membership Agreement.
                        </span>
                        <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">
                          Mandatory statutory consent under India's Digital Personal Data Protection (DPDP) Act 2023 for optical health records and customer profile management.
                        </p>
                      </div>
                    </label>

                    <label className="flex items-start gap-2.5 cursor-pointer text-xs select-none">
                      <input
                        type="checkbox"
                        checked={consents.autopay}
                        onChange={(e) =>
                          setConsents((prev) => ({
                            ...prev,
                            autopay: e.target.checked,
                          }))
                        }
                        className="mt-0.5 size-4 rounded text-primary focus:ring-primary/20 accent-primary shrink-0"
                      />
                      <div>
                        <span className="font-semibold text-foreground">
                          I authorize recurring monthly membership AutoPay of ₹20/month under RBI e-mandate guidelines.
                        </span>
                        <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">
                          Billed monthly at ₹20/mo. Cancel anytime in your customer portal. Monthly fee covers active paid-month access; unused benefits do not convert to refunds.
                        </p>
                      </div>
                    </label>
                  </div>
                </div>

                {/* Section 2: Marketing Communication Preferences */}
                <div className="space-y-2.5">
                  <div className="border-b border-border/70 pb-2">
                    <h3 className="text-xs font-bold text-foreground">
                      Communication Preferences (Optional)
                    </h3>
                    <p className="text-[11px] text-muted-foreground">
                      Choose how you prefer to receive eyewear notifications and optical reminders:
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <label className="flex items-center gap-2 rounded-xl border border-border/70 p-2.5 text-xs cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={marketingConsents.whatsapp}
                        onChange={(e) =>
                          setMarketingConsents({ ...marketingConsents, whatsapp: e.target.checked })
                        }
                        className="size-3.5 rounded accent-primary"
                      />
                      <span>WhatsApp Updates</span>
                    </label>

                    <label className="flex items-center gap-2 rounded-xl border border-border/70 p-2.5 text-xs cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={marketingConsents.sms}
                        onChange={(e) =>
                          setMarketingConsents({ ...marketingConsents, sms: e.target.checked })
                        }
                        className="size-3.5 rounded accent-primary"
                      />
                      <span>SMS Reminders</span>
                    </label>
                  </div>
                </div>

                {/* Section 3: 6-Digit PIN Setup */}
                <div className="space-y-3">
                  <div className="border-b border-border/70 pb-2">
                    <h3 className="text-sm font-bold text-foreground flex items-center gap-1.5">
                      <Lock className="size-4 text-primary" /> Set Confidential 6-Digit Secret PIN
                    </h3>
                    <p className="text-[11px] text-muted-foreground">
                      You will use this 6-digit PIN with your phone number to sign in on any device.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="pin" className="text-xs">
                        Create 6-Digit PIN
                      </Label>
                      <div className="relative">
                        <Input
                          id="pin"
                          type={showPin ? "text" : "password"}
                          inputMode="numeric"
                          pattern="[0-9]*"
                          maxLength={6}
                          placeholder="••••••"
                          value={pin}
                          onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
                          className="font-mono text-center tracking-widest text-lg font-bold pr-10"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowPin(!showPin)}
                          className="absolute right-3 top-2.5 text-muted-foreground hover:text-foreground"
                        >
                          {showPin ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="confirmPin" className="text-xs">
                        Confirm 6-Digit PIN
                      </Label>
                      <Input
                        id="confirmPin"
                        type={showPin ? "text" : "password"}
                        inputMode="numeric"
                        pattern="[0-9]*"
                        maxLength={6}
                        placeholder="••••••"
                        value={confirmPin}
                        onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ""))}
                        className="font-mono text-center tracking-widest text-lg font-bold"
                        required
                      />
                    </div>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Tip: Avoid predictable PINs such as 123456 or 000000.
                  </p>
                </div>

                <Button
                  type="submit"
                  className="w-full h-11 text-sm font-bold shadow-xs"
                  disabled={submitting}
                >
                  {submitting ? (
                    <span className="flex items-center gap-2">
                      <Loader2 className="size-4 animate-spin" /> Activating Profile…
                    </span>
                  ) : (
                    <span className="flex items-center gap-1.5">
                      <ShieldCheck className="size-4" /> Activate Account & Accept Agreements
                    </span>
                  )}
                </Button>
              </form>
            </div>

            {/* Legal Document Reader Modal */}
            <Dialog open={Boolean(activeDoc)} onOpenChange={(open) => !open && setActiveDoc(null)}>
              <DialogContent className="sm:max-w-xl max-h-[80vh] flex flex-col bg-card text-foreground">
                <DialogHeader>
                  <DialogTitle className="text-base font-bold flex items-center gap-2">
                    <FileText className="size-4 text-primary" /> {activeDoc?.title}
                  </DialogTitle>
                  <DialogDescription className="text-xs">
                    Official legal agreement version 1.0 registered under Indian jurisdiction.
                  </DialogDescription>
                </DialogHeader>

                <div className="flex-1 overflow-y-auto rounded-xl border border-border p-4 bg-secondary/30 text-xs text-foreground/90 whitespace-pre-line leading-relaxed font-sans">
                  {docLoading ? (
                    <div className="flex items-center justify-center py-10">
                      <Loader2 className="size-6 animate-spin text-primary" />
                    </div>
                  ) : (
                    activeDoc?.content
                  )}
                </div>

                <div className="flex justify-end pt-2">
                  <Button size="sm" onClick={() => setActiveDoc(null)}>
                    Done Reading
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
        </div>
        );
}
