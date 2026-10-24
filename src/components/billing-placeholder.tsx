import type { ReactNode } from "react";
import { CreditCard, ShieldCheck } from "lucide-react";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { formatINR } from "@/lib/format";

/** Honest placeholder for Razorpay recurring billing. No payment is taken. */
export function AutoPayDialog({ trigger, price }: { trigger: ReactNode; price: number }) {
  return (
    <Dialog>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><CreditCard className="size-5 text-sky" /> Online auto-pay is coming soon</DialogTitle>
          <DialogDescription>
            Membership is {formatINR(price)}/month. Online payments are not switched on yet, so no money will be charged here.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3 text-sm">
          <p>For now, please pay at the shop counter. Once online billing is set up:</p>
          <ol className="list-decimal space-y-1 pl-5 text-muted-foreground">
            <li>The shop creates a monthly plan with Razorpay Subscriptions.</li>
            <li>You approve a one-time UPI / card auto-pay mandate.</li>
            <li>Each payment is confirmed securely on our server before your membership updates.</li>
            <li>Razorpay notifies us of renewals or failures automatically.</li>
          </ol>
          <p className="flex items-center gap-2 rounded-lg bg-muted p-3 text-xs">
            <ShieldCheck className="size-4 shrink-0 text-success" />
            Payment keys are never stored in this website — they stay on the server.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
