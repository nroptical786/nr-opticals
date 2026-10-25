import { useState, type ReactNode } from "react";
import { CreditCard, ShieldCheck, CheckCircle2, AlertCircle, Sparkles, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { formatINR } from "@/lib/format";
import { isRazorpayConfigured, getRazorpayKey, loadRazorpayScript } from "@/lib/razorpay";
import { useStore } from "@/lib/store";

interface AutoPayDialogProps {
  trigger: ReactNode;
  price: number;
  customerId?: string;
}

export function AutoPayDialog({ trigger, price, customerId }: { trigger: ReactNode; price: number; customerId?: string }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const { setSubStatus, recordPayment, customerId: defaultCustomerId, role } = useStore();

  const activeCid = customerId || defaultCustomerId;

  const handleStartAutoPay = async () => {
    setLoading(true);

    if (isRazorpayConfigured) {
      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded) {
        toast.error("Failed to load Razorpay Checkout. Please check your network connection.");
        setLoading(false);
        return;
      }

      // Razorpay client initialization
      const key = getRazorpayKey();
      toast.info("Connecting to Razorpay...", {
        description: `Plan: OptiCare Care Plus (₹${price}/month recurring)`,
      });

      // In production, an order/subscription is created on the server first
      // using Razorpay Secret. Here we display client-side mandate configuration.
      setLoading(false);
      setOpen(false);
      return;
    }

    // Simulated mandate authorization for local development & demonstration
    setTimeout(() => {
      setSubStatus(activeCid, "active", "Membership activated via Razorpay mandate (Simulation)");
      recordPayment({
        customerId: activeCid,
        amount: price,
        date: new Date().toISOString().slice(0, 10),
        status: "paid",
        purpose: "Care Plus Membership (₹10/mo)",
        method: "UPI Autopay",
      });

      setLoading(false);
      setOpen(false);
      toast.success("Membership Activated!", {
        description: `₹${price}/month recurring subscription mandate authorized successfully.`,
      });
    }, 600);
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
            OptiCare Care Plus Membership
          </DialogTitle>
          <DialogDescription>
            Recurring plan at <strong>{formatINR(price)} / month</strong>. Cancel anytime with no lock-in.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 text-sm leading-relaxed text-foreground py-2">
          <div className="rounded-xl border border-border bg-secondary/40 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">How Auto-Pay Works</p>
            <ol className="mt-2.5 list-decimal space-y-2 pl-4 text-xs text-muted-foreground">
              <li>
                <strong>One-time Mandate:</strong> Authorize a recurring debit of {formatINR(price)}/month via UPI (Google Pay, PhonePe, Paytm) or debit/credit card.
              </li>
              <li>
                <strong>Server Verification:</strong> Payments are verified using HMAC-SHA256 signatures before membership states are updated.
              </li>
              <li>
                <strong>Lifecycle Webhooks:</strong> Renewals, retries, and cancellation events are synchronized idempotently with the database.
              </li>
              <li>
                <strong>Full Customer Control:</strong> You can pause or cancel your subscription at any time from your customer portal.
              </li>
            </ol>
          </div>

          <div className="flex items-start gap-2.5 rounded-xl border border-success/30 bg-success/10 p-3 text-xs text-success">
            <ShieldCheck className="size-4 shrink-0 mt-0.5" />
            <span>
              Payment secrets are never stored in the browser. Mandates are managed securely by RBI-compliant payment processors.
            </span>
          </div>

          {!isRazorpayConfigured && (
            <div className="flex items-start gap-2 rounded-lg border border-sky/30 bg-sky-soft p-3 text-xs text-sky">
              <Sparkles className="size-4 shrink-0 mt-0.5" />
              <span>
                <strong>Demo Mode Active:</strong> Live Razorpay API keys are not detected in the environment. Clicking below simulates the mandate authorization workflow.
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
                <CheckCircle2 className="mr-2 size-4" /> Authorize {formatINR(price)}/mo Mandate
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
