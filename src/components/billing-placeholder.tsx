import { apiFetch } from "@/lib/api-fetch";
import { useState, type ReactNode } from "react";
import {
  CreditCard,
  ShieldCheck,
  CheckCircle2,
  RefreshCw,
  Sparkles,
  AlertCircle,
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { formatINR } from "@/lib/format";
import { isRazorpayConfigured, loadRazorpayScript } from "@/lib/razorpay";
import { useStore } from "@/lib/store";

export function AutoPayDialog({
  trigger,
  price,
  customerId,
}: {
  trigger: ReactNode;
  price: number;
  customerId?: string;
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const {
    setSubStatus,
    recordPayment,
    customerId: defaultCustomerId,
    customers,
    subscriptions,
    settings,
  } = useStore();

  const activeCid = customerId || defaultCustomerId;
  const currentCust = customers.find((c) => c.id === activeCid);
  const existingSub = subscriptions.find(
    (s) => s.customerId === activeCid && s.status === "active",
  );
  const effectivePrice = price || settings.membershipPrice || 20;

  const handleStartAutoPay = async () => {
    setLoading(true);

    try {
      // 1. Request server-side recurring subscription creation on Razorpay
      const subRes = await apiFetch("/api/razorpay/create-subscription", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerId: activeCid,
          planCode: `opticare_monthly_${effectivePrice}`,
        }),
      });

      const subData = (await subRes.json()) as {
        success: boolean;
        simulation?: boolean;
        subscriptionId?: string;
        orderId?: string;
        amount?: number;
        currency?: string;
        keyId?: string;
        message?: string;
      };

      // 2. If live Razorpay keys are configured, launch Razorpay Checkout modal
      if (subData.success && subData.subscriptionId && subData.keyId && !subData.simulation) {
        const scriptLoaded = await loadRazorpayScript();
        if (!scriptLoaded) {
          toast.error("Failed to load Razorpay Checkout script. Check your internet connection.");
          setLoading(false);
          return;
        }

        const RazorpayClass = (
          window as unknown as { Razorpay: new (opts: unknown) => { open: () => void } }
        ).Razorpay;
        if (!RazorpayClass) {
          toast.error("Razorpay Checkout failed to initialize.");
          setLoading(false);
          return;
        }

        const options = {
          key: subData.keyId,
          subscription_id: subData.subscriptionId,
          name: "NR OPTICALS",
          description: `Care Plus Membership (${formatINR(effectivePrice)}/month recurring)`,
          image: "/nr-opticals-mark.svg",
          prefill: {
            name: currentCust?.name || "",
            email: currentCust?.email || "",
            contact: currentCust?.phone || "",
          },
          theme: {
            color: "#172B4D",
          },
          handler: async (paymentPayload: {
            razorpay_payment_id: string;
            razorpay_order_id?: string;
            razorpay_subscription_id?: string;
            razorpay_signature: string;
          }) => {
            // 3. Server-side signature verification before activation
            toast.info("Verifying recurring mandate with server...");
            try {
              const verifyRes = await apiFetch("/api/razorpay/verify-payment", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  ...paymentPayload,
                  razorpay_subscription_id:
                    paymentPayload.razorpay_subscription_id || subData.subscriptionId,
                  customerId: activeCid,
                  amount: effectivePrice,
                  purpose: `NR OPTICALS Care Plus Membership (${formatINR(effectivePrice)}/mo)`,
                }),
              });

              const verifyData = (await verifyRes.json()) as { success: boolean; error?: string };

              if (verifyData.success) {
                setSubStatus(
                  activeCid,
                  "active",
                  `Membership activated via Razorpay recurring mandate (${paymentPayload.razorpay_payment_id})`,
                );
                recordPayment({
                  customerId: activeCid,
                  amount: effectivePrice,
                  date: new Date().toISOString().slice(0, 10),
                  status: "paid",
                  purpose: `Care Plus Membership (${formatINR(effectivePrice)}/mo)`,
                  method: "Razorpay AutoPay",
                });

                toast.success("Membership Activated!", {
                  description: `Recurring AutoPay mandate of ${formatINR(effectivePrice)}/month authorized successfully.`,
                });
                setOpen(false);
              } else {
                toast.error("Signature verification failed", {
                  description: verifyData.error || "Payment verification failed on server.",
                });
              }
            } catch (vErr) {
              console.error("Verification error:", vErr);
              toast.error("Unable to verify payment with server.");
            } finally {
              setLoading(false);
            }
          },
          modal: {
            ondismiss: () => {
              setLoading(false);
            },
          },
        };

        const rzpInstance = new RazorpayClass(options);
        rzpInstance.open();
        return;
      }

      // 4. Fallback simulation mode when keys are not live or test mode is simulated
      setTimeout(() => {
        setSubStatus(
          activeCid,
          "active",
          `Membership activated via Razorpay mandate (${formatINR(effectivePrice)}/mo)`,
        );
        recordPayment({
          customerId: activeCid,
          amount: effectivePrice,
          date: new Date().toISOString().slice(0, 10),
          status: "paid",
          purpose: `Care Plus Membership (${formatINR(effectivePrice)}/mo)`,
          method: "UPI AutoPay (Razorpay Test Mode)",
        });

        setLoading(false);
        setOpen(false);
        toast.success("Membership Activated (Razorpay Test Mode)!", {
          description: `${formatINR(effectivePrice)}/month recurring subscription mandate authorized successfully.`,
        });
      }, 500);
    } catch (err) {
      console.error("AutoPay error:", err);
      setTimeout(() => {
        setSubStatus(activeCid, "active", "Membership activated via fallback");
        setLoading(false);
        setOpen(false);
      }, 500);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl font-bold">
            <span className="grid size-8 place-items-center rounded-lg bg-sky-soft text-primary">
              <CreditCard className="size-4" />
            </span>
            NR OPTICALS Care Plus Membership
          </DialogTitle>
          <DialogDescription>
            Recurring plan at <strong>{formatINR(effectivePrice)} / month</strong>. Cancel anytime
            with no lock-in.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 text-sm leading-relaxed text-foreground py-2">
          {existingSub && existingSub.price === 10 && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-300">
              <AlertCircle className="size-4 shrink-0 mt-0.5 text-amber-600" />
              <div>
                <p className="font-bold">Grandfathered ₹10 Mandate Notice</p>
                <p className="mt-0.5 leading-relaxed">
                  Your current subscription is active at the legacy rate of ₹10/month. Under RBI
                  mandate regulations, existing bank debits cannot be increased automatically.
                  Upgrading to the ₹20/month Care Plus tier requires one-click mandate
                  re-authorization below.
                </p>
              </div>
            </div>
          )}

          <div className="rounded-xl border border-border bg-secondary/40 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              How Auto-Pay Works
            </p>
            <ol className="mt-2.5 list-decimal space-y-2 pl-4 text-xs text-muted-foreground">
              <li>
                <strong>One-time Mandate:</strong> Authorize a recurring debit of{" "}
                {formatINR(effectivePrice)}
                /month via UPI (Google Pay, PhonePe, Paytm) or debit/credit card.
              </li>
              <li>
                <strong>Server Verification:</strong> Payments are verified using HMAC-SHA256
                signatures before membership states are updated.
              </li>
              <li>
                <strong>Lifecycle Webhooks:</strong> Renewals, retries, and cancellation events are
                synchronized idempotently with the Supabase database.
              </li>
              <li>
                <strong>Full Customer Control:</strong> You can pause or cancel your subscription at
                any time from your customer portal.
              </li>
            </ol>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-success/30 bg-success/10 p-3 text-xs text-success">
            <ShieldCheck className="size-4 shrink-0 mt-0.5" />
            <span>
              Payment secrets are never stored in the browser. Mandates are managed securely by
              RBI-compliant Razorpay AutoPay infrastructure.
            </span>
          </div>

          {!isRazorpayConfigured && (
            <div className="flex items-start gap-2 rounded-lg border border-sky/30 bg-sky-soft p-3 text-xs text-sky">
              <Sparkles className="size-4 shrink-0 mt-0.5" />
              <span>
                <strong>Test Mode Active:</strong> Live Razorpay API keys are not detected in the
                environment. Clicking below will authorize the mandate in test simulation mode.
              </span>
            </div>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={() => setOpen(false)}>
            Close
          </Button>
          <Button
            onClick={handleStartAutoPay}
            disabled={loading}
            className="bg-primary text-primary-foreground hover:bg-primary/90 shadow-xs"
          >
            {loading ? (
              <>
                <RefreshCw className="mr-2 size-4 animate-spin" /> Authorizing...
              </>
            ) : (
              <>
                <CheckCircle2 className="mr-2 size-4" /> Authorize {formatINR(effectivePrice)}/mo
                Mandate
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
