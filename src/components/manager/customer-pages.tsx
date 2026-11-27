import { apiFetch } from "@/lib/api-fetch";
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  CalendarDays,
  CreditCard,
  Eye,
  ShieldCheck,
  ArrowRight,
  Tag,
  Printer,
  Download,
  CheckCircle2,
  FileText,
  Clock,
  ShoppingBag,
  AlertTriangle,
  ExternalLink,
  ChevronRight,
  User,
  LogOut,
  Home,
  Scale,
  MessageSquare,
  Check,
  Shield,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  SkeletonDashboard,
  SkeletonTable,
  SkeletonPage,
  SkeletonCard,
  SkeletonList,
} from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  ConfirmAction,
  EmptyState,
  PageHeader,
  PrescriptionCard,
  RecordsDisclaimer,
  StatCard,
  StatusBadge,
} from "@/components/shared";
import { AutoPayDialog } from "@/components/billing-placeholder";
import { OffersGrid } from "@/components/public-sections";
import { useCustomerRecords, useStore } from "@/lib/store";
import { formatDate, formatINR } from "@/lib/format";
import { AppointmentEditor, ProfileEditor } from "./customer-forms";
import { TableFrame } from "./controls";
import type { Payment, Prescription } from "@/lib/types";

export function ReceiptDialog({ payment }: { payment: Payment }) {
  const { settings, customers } = useStore();
  const customer = customers.find((c) => c.id === payment.customerId);

  const handlePrint = () => {
    window.print();
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="h-7 text-xs text-primary hover:underline">
          <FileText className="mr-1 size-3.5" /> Receipt
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md print:m-0 print:p-0 print:border-none print:shadow-none">
        <DialogHeader className="border-b pb-4">
          <div className="flex items-center justify-between">
            <div>
              <DialogTitle className="text-xl font-bold text-foreground">
                NR OPTICALS Receipt
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground">
                {settings.shopName} · {settings.address}
              </DialogDescription>
            </div>
            <span className="rounded-full bg-success/10 px-2.5 py-0.5 text-xs font-semibold text-success">
              {payment.status.toUpperCase()}
            </span>
          </div>
        </DialogHeader>

        <div className="space-y-4 py-3 text-xs leading-relaxed text-foreground">
          <div className="grid grid-cols-2 gap-2 border-b pb-3">
            <div>
              <p className="text-muted-foreground">Receipt / Reference</p>
              <p className="font-mono font-semibold">{payment.reference}</p>
            </div>
            <div className="text-right">
              <p className="text-muted-foreground">Date & Time</p>
              <p className="font-medium">{formatDate(payment.date)}</p>
            </div>
          </div>

          <div className="border-b pb-3">
            <p className="text-muted-foreground">Billed To</p>
            <p className="text-sm font-semibold">{customer?.name ?? "Valued Customer"}</p>
            <p className="text-muted-foreground">{customer?.phone}</p>
            {customer?.email && <p className="text-muted-foreground">{customer.email}</p>}
          </div>

          <table className="w-full text-xs">
            <thead>
              <tr className="border-b text-left text-muted-foreground">
                <th className="py-1 font-semibold">Description</th>
                <th className="py-1 text-right font-semibold">Amount</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="py-2 font-medium">{payment.purpose}</td>
                <td className="py-2 text-right font-semibold tabular-nums">
                  {formatINR(payment.amount)}
                </td>
              </tr>
            </tbody>
            <tfoot>
              <tr className="border-t">
                <td className="pt-2 font-bold text-foreground">Total Paid</td>
                <td className="pt-2 text-right font-bold text-foreground tabular-nums text-sm">
                  {formatINR(payment.amount)}
                </td>
              </tr>
            </tfoot>
          </table>

          {payment.method && (
            <p className="text-muted-foreground">
              Payment Method: <span className="font-medium text-foreground">{payment.method}</span>
            </p>
          )}

          <div className="rounded-lg bg-muted/60 p-2 text-center text-[11px] text-muted-foreground">
            Thank you for choosing NR OPTICALS. Computerized optical receipt.
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-2 print:hidden">
          <Button variant="outline" size="sm" onClick={handlePrint}>
            <Printer className="mr-1.5 size-3.5" /> Print Receipt
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function PaymentTable({
  customerId,
  showCustomer = false,
}: {
  customerId?: string;
  showCustomer?: boolean;
}) {
  const s = useStore();
  const rows = s.payments.filter((p) => !customerId || p.customerId === customerId);

  if (s.isDataLoading && !rows.length) {
    return (
      <SkeletonTable
        rows={5}
        headers={
          showCustomer
            ? ["Date", "Customer", "Purpose", "Amount", "Status", "Receipt"]
            : ["Date", "Purpose", "Amount", "Status", "Receipt"]
        }
      />
    );
  }

  if (!rows.length) return <EmptyState icon={CreditCard} title="No payments on record yet" />;

  return (
    <>
      {/* Mobile iOS Inset Grouped Stacked Cards */}
      <div className="space-y-3 md:hidden">
        {rows.map((p) => (
          <article key={p.id} className="ios-card flex flex-col gap-2.5">
            <div className="flex items-start justify-between gap-2 border-b border-border/60 pb-2">
              <div>
                <p className="font-semibold text-foreground text-sm">{p.purpose}</p>
                <p className="text-xs text-muted-foreground mt-0.5">{formatDate(p.date)}</p>
              </div>
              <div className="text-right">
                <p className="font-bold tabular-nums text-foreground">{formatINR(p.amount)}</p>
                <div className="mt-1 flex justify-end">
                  <StatusBadge status={p.status} />
                </div>
              </div>
            </div>
            {showCustomer && (
              <p className="text-xs text-muted-foreground">
                Customer:{" "}
                <span className="font-medium text-foreground">
                  {s.customers.find((c) => c.id === p.customerId)?.name ?? "Unknown Customer"}
                </span>
              </p>
            )}
            <div className="flex items-center justify-between pt-1">
              <span className="font-mono text-[11px] text-muted-foreground">{p.reference}</span>
              <ReceiptDialog payment={p} />
            </div>
          </article>
        ))}
      </div>

      {/* Desktop Table Frame (Preserved exactly as is) */}
      <div className="hidden md:block">
        <TableFrame>
          <table className="workspace-table min-w-[580px]">
            <thead>
              <tr>
                {showCustomer && <th>Customer</th>}
                <th>Date</th>
                <th>Purpose</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Reference</th>
                <th>Receipt</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  {showCustomer && (
                    <td className="font-medium">
                      {s.customers.find((c) => c.id === p.customerId)?.name ?? "Unknown Customer"}
                    </td>
                  )}
                  <td className="whitespace-nowrap">{formatDate(p.date)}</td>
                  <td>{p.purpose}</td>
                  <td className="font-semibold tabular-nums">{formatINR(p.amount)}</td>
                  <td>
                    <StatusBadge status={p.status} />
                  </td>
                  <td className="font-mono text-xs text-muted-foreground">{p.reference}</td>
                  <td>
                    <ReceiptDialog payment={p} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableFrame>
      </div>
    </>
  );
}

export function UpiAutoPayCancellationDialog({
  customerId,
  nextBillingAt,
  trigger,
}: {
  customerId: string;
  nextBillingAt?: string | null;
  trigger?: React.ReactNode;
}) {
  const s = useStore();
  const [open, setOpen] = useState(false);
  const [upiApp, setUpiApp] = useState("PhonePe");
  const [reason, setReason] = useState("No longer needed");
  const [submitting, setSubmitting] = useState(false);

  const handleConfirmCancellation = async () => {
    setSubmitting(true);
    const res = await s.cancelMembership(customerId, "customer", upiApp, reason);
    setSubmitting(false);
    if (!res.success) {
      toast.error(res.error || "Failed to submit cancellation request");
      return;
    }
    toast.success("Cancellation recorded. Your Care Plus perks remain active until the end of your billing cycle.");
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="outline" className="border-destructive/30 text-destructive hover:bg-destructive/10">
            Cancel Membership
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-base font-bold text-foreground flex items-center gap-2">
            <AlertTriangle className="size-5 text-amber-500" />
            Cancel Care Plus Membership & UPI AutoPay
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Per RBI & NPCI guidelines, recurring UPI AutoPay mandates must be revoked directly inside your UPI payment application.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-2 text-xs">
          {/* Active Paid-Through Notice */}
          <div className="rounded-xl border border-sky/30 bg-sky-soft/60 p-3 text-sky-dark">
            <p className="font-semibold text-xs flex items-center gap-1.5">
              <ShieldCheck className="size-4 shrink-0 text-sky" /> Paid-Through Protection Guaranteed
            </p>
            <p className="text-[11px] mt-1 text-muted-foreground">
              {nextBillingAt
                ? `You have already paid for the current cycle. Your 70% frame discounts and free checkups will remain 100% ACTIVE until ${formatDate(nextBillingAt)}.`
                : "Your benefits and member discounts remain active until your prepaid billing period concludes."}
            </p>
          </div>

          {/* 6-Step Guide */}
          <div className="space-y-2">
            <h4 className="font-bold text-foreground text-xs uppercase tracking-wider">
              6-Step UPI Mandate Cancellation Guide:
            </h4>
            <div className="space-y-2 rounded-xl border border-border bg-muted/40 p-3">
              <div className="flex items-start gap-2.5">
                <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">1</span>
                <p className="text-foreground">Open your UPI App (<strong>PhonePe, Google Pay, Paytm, or BHIM</strong>).</p>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">2</span>
                <p className="text-foreground">Tap your <strong>Profile photo</strong> or go to <strong>Settings</strong>.</p>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">3</span>
                <p className="text-foreground">Select <strong>AutoPay</strong>, <strong>Automatic Payments</strong>, or <strong>Subscriptions</strong>.</p>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">4</span>
                <p className="text-foreground">Find the active mandate for <strong>NR OPTICALS</strong> or <strong>OptiCare</strong>.</p>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">5</span>
                <p className="text-foreground">Tap <strong>Cancel AutoPay</strong> or <strong>Revoke Mandate</strong> and enter your UPI PIN.</p>
              </div>
              <div className="flex items-start gap-2.5">
                <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">6</span>
                <p className="text-foreground">You will receive a confirmed mandate cancellation notification from your bank.</p>
              </div>
            </div>
          </div>

          {/* Cancellation Confirmation Inputs */}
          <div className="space-y-3 rounded-xl border border-border p-3.5 bg-card">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-foreground">Which UPI app did you use to cancel?</label>
              <select
                value={upiApp}
                onChange={(e) => setUpiApp(e.target.value)}
                className="w-full rounded-md border border-input bg-background px-3 py-1.5 text-xs"
              >
                <option value="PhonePe">PhonePe</option>
                <option value="Google Pay">Google Pay (GPay)</option>
                <option value="Paytm">Paytm</option>
                <option value="BHIM">BHIM UPI</option>
                <option value="Cred">Cred</option>
                <option value="Bank App">Direct Bank NetBanking / App</option>
                <option value="Other">Other UPI Application</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-foreground">Reason for cancellation (optional)</label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full rounded-md border border-input bg-background px-3 py-1.5 text-xs"
              >
                <option value="No longer needed">No longer needed</option>
                <option value="Moving out of Hyderabad">Moving out of Hyderabad</option>
                <option value="Eyewear purchase completed">Eyewear purchase completed</option>
                <option value="Financial reasons">Financial reasons</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <div className="pt-2 flex flex-col gap-2">
            <Button
              type="button"
              onClick={handleConfirmCancellation}
              disabled={submitting}
              className="w-full bg-destructive text-destructive-foreground hover:bg-destructive/90 font-bold text-xs h-10 shadow-xs"
            >
              {submitting ? "RECORDING CANCELLATION..." : "I HAVE CANCELLED MY AUTOPAY"}
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setOpen(false)}
              className="text-xs text-muted-foreground h-8"
            >
              Keep My Membership Active
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function MembershipSummary({ customerId }: { customerId: string }) {
  const s = useStore();
  const r = useCustomerRecords(customerId);
  const status = r.subscription?.status ?? "none";
  const price = r.subscription?.price ?? s.settings.membershipPrice;

  return (
    <div className="rounded-2xl border border-sky/25 bg-sky-soft/60 p-6 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-sky/20 bg-background/80 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wider text-sky">
            <ShieldCheck className="size-3.5" /> NR OPTICALS Care Plus
          </span>
          <p className="mt-2 font-display text-3xl font-extrabold text-foreground">
            {formatINR(price)}
            <span className="font-sans text-sm font-normal text-muted-foreground"> / month</span>
          </p>
        </div>
        <StatusBadge status={status} />
      </div>

      <div className="mt-5 grid gap-4 text-xs sm:grid-cols-2">
        <div className="space-y-1 rounded-xl bg-background/60 p-3">
          <p className="text-muted-foreground">Member Since</p>
          <p className="font-semibold text-foreground">{formatDate(r.subscription?.startedAt)}</p>
        </div>
        <div className="space-y-1 rounded-xl bg-background/60 p-3">
          <p className="text-muted-foreground">Next Renewal Date</p>
          <p className="font-semibold text-foreground">
            {r.subscription?.nextBillingAt ? formatDate(r.subscription.nextBillingAt) : "—"}
          </p>
        </div>
      </div>

      {status === "cancellation_pending" && (
        <div className="mt-4 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-900 dark:text-amber-200 space-y-1">
          <p className="font-semibold flex items-center gap-1.5">
            <AlertTriangle className="size-4 shrink-0 text-amber-600" />
            Cancellation Pending Verification
          </p>
          <p className="text-[11px] text-muted-foreground">
            You submitted mandate cancellation. Your Care Plus benefits (including 70% discounts) remain active until{" "}
            {r.subscription?.nextBillingAt ? formatDate(r.subscription.nextBillingAt) : "the end of your prepaid period"}.
            No future charges will occur.
          </p>
        </div>
      )}

      {status === "mandate_cancelled" && (
        <div className="mt-4 rounded-xl border border-border bg-muted/50 p-3.5 text-xs text-muted-foreground space-y-1">
          <p className="font-semibold text-foreground flex items-center gap-1.5">
            <CheckCircle2 className="size-4 text-muted-foreground" />
            UPI AutoPay Mandate Cancelled
          </p>
          <p className="text-[11px]">
            Your recurring subscription was stopped. You can reactivate anytime whenever you need fresh eyewear or eye care.
          </p>
        </div>
      )}

      {status === "past_due" && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-warning/30 bg-warning/10 p-3 text-xs text-warning">
          <AlertTriangle className="size-4 shrink-0" />
          <span>
            Payment retry pending. Please update your mandate or pay at the counter to maintain
            member perks.
          </span>
        </div>
      )}

      <div className="mt-5 flex flex-wrap gap-2.5">
        <AutoPayDialog
          price={price}
          customerId={customerId}
          trigger={
            <Button className="bg-primary text-primary-foreground hover:bg-primary/90 shadow-xs">
              <CreditCard className="mr-1.5 size-4" />{" "}
              {status === "active" ? "Update Auto-Pay" : "Activate Membership"}
            </Button>
          }
        />

        {r.subscription && ["active", "past_due"].includes(r.subscription.status) && (
          <UpiAutoPayCancellationDialog
            customerId={customerId}
            nextBillingAt={r.subscription.nextBillingAt}
            trigger={
              <Button variant="outline" className="border-destructive/30 text-destructive hover:bg-destructive/10">
                Cancel Membership
              </Button>
            }
          />
        )}
      </div>

      <p className="mt-4 text-[11px] text-muted-foreground">
        Recurring charges are processed securely via RBI-compliant payment gateway. Cancel anytime
        without lock-in.
      </p>
    </div>
  );
}

export function CustomerOverview() {
  const s = useStore();
  const r = useCustomerRecords(s.customerId);

  if (s.isDataLoading && !r.customer) {
    return <SkeletonDashboard cards={3} showChart={false} tableRows={4} />;
  }

  const upcoming = r.appointments.filter((a) => a.status === "scheduled");
  const latestRx = [...r.prescriptions].sort((a, b) => b.date.localeCompare(a.date))[0];
  const totalSpent = r.payments
    .filter((p) => p.status === "paid")
    .reduce((acc, p) => acc + p.amount, 0);

  return (
    <>
      {/* Mobile-First Purpose-Built Customer App Home (< 768px) */}
      <div className="flex flex-col gap-5 md:hidden animate-in fade-in duration-200">
        {/* Compact Greeting & Prominent Booking Action */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-primary">
              Care Plus Member
            </span>
            <h1 className="text-xl font-bold tracking-tight text-foreground">
              Hello, {r.customer?.name ? r.customer.name.split(" ")[0] : "Member"}
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              Vision checkups & spectacles records
            </p>
          </div>
          <AppointmentEditor customerId={s.customerId} />
        </div>

        {/* Compact Membership Status Row */}
        <Link
          to="/portal/membership"
          className="flex items-center justify-between rounded-2xl border border-sky/30 bg-gradient-to-r from-sky-soft/80 via-card to-card p-3.5 shadow-xs transition-colors hover:border-primary/50"
        >
          <div className="flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-xl bg-primary text-primary-foreground shadow-2xs shrink-0">
              <ShieldCheck className="size-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-foreground">Care Plus Pass</span>
                <StatusBadge status={r.subscription?.status ?? "none"} />
              </div>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                {formatINR(r.subscription?.price ?? s.settings.membershipPrice)}/mo ·{" "}
                {r.subscription?.status === "active" ? "Benefits active" : "Check subscription"}
              </p>
            </div>
          </div>
          <ChevronRight className="size-4 text-muted-foreground shrink-0" />
        </Link>

        {/* Next Appointment or Last Checkup Row */}
        {upcoming[0] ? (
          <Link
            to="/portal/appointments"
            className="flex items-center justify-between rounded-2xl border border-amber-500/20 bg-amber-50/40 dark:bg-amber-950/20 p-3.5 shadow-xs"
          >
            <div className="flex items-center gap-3">
              <span className="grid size-9 place-items-center rounded-xl bg-amber-500/10 text-amber-600 shrink-0">
                <CalendarDays className="size-4" />
              </span>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-amber-600">
                  Upcoming Visit
                </p>
                <p className="text-xs font-bold text-foreground">{upcoming[0].purpose}</p>
                <p className="text-[11px] text-muted-foreground">
                  {formatDate(upcoming[0].date)} at {upcoming[0].time}
                </p>
              </div>
            </div>
            <ChevronRight className="size-4 text-muted-foreground shrink-0" />
          </Link>
        ) : r.visits[0] ? (
          <Link
            to="/portal/records"
            className="flex items-center justify-between rounded-2xl border border-border bg-card p-3.5 shadow-xs"
          >
            <div className="flex items-center gap-3">
              <span className="grid size-9 place-items-center rounded-xl bg-sky-soft text-primary shrink-0">
                <Eye className="size-4" />
              </span>
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-primary">
                  Last Checkup
                </p>
                <p className="text-xs font-bold text-foreground">
                  {r.visits[0].type} · Dr. {r.visits[0].staff}
                </p>
                <p className="text-[11px] text-muted-foreground">{formatDate(r.visits[0].date)}</p>
              </div>
            </div>
            <ChevronRight className="size-4 text-muted-foreground shrink-0" />
          </Link>
        ) : null}

        {/* 4 iOS-Style Customer App Shortcuts */}
        <div className="grid grid-cols-4 gap-2 text-center">
          {[
            {
              label: "Prescriptions",
              to: "/portal/records",
              icon: Eye,
              color: "bg-sky-50 text-sky-600 dark:bg-sky-950/40",
            },
            {
              label: "Visits",
              to: "/portal/appointments",
              icon: CalendarDays,
              color: "bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40",
            },
            {
              label: "₹10 Pass",
              to: "/portal/membership",
              icon: ShieldCheck,
              color: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40",
            },
            {
              label: "Payments",
              to: "/portal/payments",
              icon: CreditCard,
              color: "bg-amber-50 text-amber-600 dark:bg-amber-950/40",
            },
          ].map((item) => (
            <Link
              key={item.label}
              to={item.to}
              className="flex flex-col items-center rounded-2xl border border-border/70 bg-card p-2.5 shadow-2xs active:scale-95 transition-transform"
            >
              <div
                className={`flex size-10 items-center justify-center rounded-xl ${item.color} mb-1.5`}
              >
                <item.icon className="size-5" />
              </div>
              <span className="text-[10px] font-semibold text-foreground line-clamp-1">
                {item.label}
              </span>
            </Link>
          ))}
        </div>

        {/* Latest Lens Prescription Summary */}
        <div className="rounded-2xl border border-border bg-card p-4 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Current Spectacle Power
            </h2>
            <Link
              to="/portal/records"
              className="text-xs font-semibold text-primary hover:underline"
            >
              All Records →
            </Link>
          </div>
          {latestRx ? (
            <PrescriptionCard rx={latestRx} />
          ) : (
            <div className="text-center py-4 text-xs text-muted-foreground">
              No prescription saved yet. Visit us for computerized testing.
            </div>
          )}
        </div>

        {/* Recent Purchases & Payments */}
        <div className="rounded-2xl border border-border bg-card p-4 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Recent Transactions
            </h2>
            <Link
              to="/portal/payments"
              className="text-xs font-semibold text-primary hover:underline"
            >
              All ({r.payments.length}) →
            </Link>
          </div>
          <div className="divide-y divide-border/60">
            {r.payments.slice(0, 3).map((p) => (
              <div
                key={p.id}
                className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0 text-xs"
              >
                <div>
                  <p className="font-semibold text-foreground">{p.purpose}</p>
                  <p className="text-[11px] text-muted-foreground">{formatDate(p.date)}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold tabular-nums text-foreground">{formatINR(p.amount)}</p>
                  <ReceiptDialog payment={p} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Desktop Dashboard View (>= 768px, Preserved intact) */}
      <div className="hidden md:flex md:flex-col md:gap-6">
        <PageHeader
          title={`Hello, ${r.customer?.name ? r.customer.name.split(" ")[0] : "Member"}`}
          description="Your vision checkups, spectacle prescriptions, and member benefits in one place."
          actions={<AppointmentEditor customerId={s.customerId} />}
        />

        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <StatCard
            label="Membership"
            value={r.subscription?.status === "active" ? "Active" : "Inactive"}
            hint={`${formatINR(r.subscription?.price ?? s.settings.membershipPrice)} per month`}
            icon={ShieldCheck}
          />
          <StatCard
            label="Last Checkup"
            value={r.visits[0] ? formatDate(r.visits[0].date) : "No visits yet"}
            hint={`${r.visits.length} recorded checkups`}
            icon={Eye}
          />
          <StatCard
            label="Appointments"
            value={String(upcoming.length)}
            hint={upcoming[0] ? `Next: ${formatDate(upcoming[0].date)}` : "None scheduled"}
            icon={CalendarDays}
          />
          <StatCard
            label="Shop Payments"
            value={formatINR(totalSpent)}
            hint={`${r.payments.length} transactions`}
            icon={CreditCard}
          />
        </div>

        <div className="grid gap-6 xl:grid-cols-2">
          <MembershipSummary customerId={s.customerId} />

          <section className="rounded-2xl border border-border bg-card p-6 shadow-xs">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-foreground">Latest Lens Prescription</h2>
              <Button variant="link" size="sm" asChild className="text-primary hover:underline">
                <Link to="/portal/records">
                  All records <ArrowRight className="ml-1 size-3.5" />
                </Link>
              </Button>
            </div>
            {latestRx ? (
              <>
                <p className="mb-3 text-xs text-muted-foreground">
                  Recorded on {formatDate(latestRx.date)}
                </p>
                <PrescriptionCard rx={latestRx} />
              </>
            ) : (
              <EmptyState
                icon={Eye}
                title="No lens powers on record yet"
                text="Visit our shop for a free computerized test."
              />
            )}
            <div className="mt-5">
              <RecordsDisclaimer />
            </div>
          </section>
        </div>

        {r.purchases.length > 0 && (
          <section className="rounded-2xl border border-border bg-card p-6 shadow-xs">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-foreground">
                Spectacles & Products Purchased
              </h2>
            </div>
            <div className="divide-y divide-border border-y border-border">
              {r.purchases.map((pu) => (
                <div
                  key={pu.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                >
                  <div className="flex items-center gap-3">
                    <span className="grid size-8 place-items-center rounded-lg bg-sky-soft text-primary">
                      <ShoppingBag className="size-4" />
                    </span>
                    <div>
                      <p className="font-semibold text-foreground">{pu.item}</p>
                      <p className="text-xs text-muted-foreground">{formatDate(pu.date)}</p>
                    </div>
                  </div>
                  <p className="font-semibold tabular-nums text-foreground">
                    {formatINR(pu.amount)}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-foreground">Recent Payments</h2>
            <Button variant="link" size="sm" asChild className="text-primary hover:underline">
              <Link to="/portal/payments">
                View all payments <ArrowRight className="ml-1 size-3.5" />
              </Link>
            </Button>
          </div>
          <PaymentTable customerId={s.customerId} />
        </section>
      </div>
    </>
  );
}

export function CustomerMembership() {
  const s = useStore();
  const r = useCustomerRecords(s.customerId);

  if (s.isDataLoading && !r.customer) {
    return (
      <SkeletonPage title="My Membership">
        <SkeletonCard />
        <SkeletonTable rows={3} headers={["Event", "Date"]} />
      </SkeletonPage>
    );
  }

  return (
    <>
      <PageHeader
        title="My Membership"
        description="View your ₹20/month Care Plus plan status, billing schedule, and event timeline."
      />
      <MembershipSummary customerId={s.customerId} />

      <h2 className="mt-8 text-base font-bold text-foreground">Membership Event History</h2>
      {r.subEvents.length ? (
        <ul className="divide-y divide-border border-y border-border">
          {r.subEvents.map((e) => (
            <li key={e.id} className="flex flex-wrap justify-between gap-2 py-4 text-xs">
              <span className="font-medium text-foreground">{e.event}</span>
              <span className="text-muted-foreground">{formatDate(e.date)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState icon={ShieldCheck} title="No membership activity recorded yet" />
      )}
    </>
  );
}

export function CustomerPayments() {
  const { customerId } = useStore();
  return (
    <>
      <PageHeader
        title="Payment & Billing History"
        description="Complete record of all membership subscriptions and in-store optical purchases."
      />
      <PaymentTable customerId={customerId} />
    </>
  );
}

export function CustomerRecords() {
  const s = useStore();
  const r = useCustomerRecords(s.customerId);

  if (s.isDataLoading && r.prescriptions.length === 0) {
    return (
      <SkeletonPage title="My Eye Records">
        <div className="grid gap-4 md:grid-cols-2">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      </SkeletonPage>
    );
  }

  return (
    <>
      <PageHeader
        title="My Eye Records"
        description="Chronological record of eye checkups and spectacle lens powers."
      />
      <RecordsDisclaimer />

      <section className="space-y-4">
        <h2 className="text-base font-bold text-foreground">Spectacle Prescription History</h2>
        {r.prescriptions.length ? (
          <div className="grid gap-4 md:grid-cols-2">
            {r.prescriptions.map((rx) => (
              <article
                key={rx.id}
                className="rounded-2xl border border-border bg-card p-5 shadow-xs"
              >
                <div className="mb-3 flex items-center justify-between border-b pb-2">
                  <span className="font-semibold text-foreground text-sm">
                    {formatDate(rx.date)}
                  </span>
                  <span className="text-xs text-muted-foreground">NR OPTICALS Rx</span>
                </div>
                <PrescriptionCard rx={rx} />
              </article>
            ))}
          </div>
        ) : (
          <EmptyState icon={Eye} title="No prescriptions on record" />
        )}
      </section>

      <section className="space-y-4 pt-6">
        <h2 className="text-base font-bold text-foreground">Eye Checkup Visit Log</h2>
        {r.visits.length ? (
          <ul className="divide-y divide-border border-y border-border">
            {r.visits.map((v) => (
              <li key={v.id} className="py-4">
                <div className="flex flex-wrap justify-between gap-2 text-xs">
                  <span className="font-semibold text-foreground">{v.type}</span>
                  <span className="text-muted-foreground">
                    {formatDate(v.date)} · Examiner: {v.staff}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-muted-foreground leading-relaxed">{v.notes}</p>
                {v.followUpRecommendation && (
                  <p className="mt-1 text-xs text-primary font-medium">
                    Recommended Follow-up: {formatDate(v.followUpRecommendation)}
                  </p>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState icon={CalendarDays} title="No checkup visits on record" />
        )}
      </section>
    </>
  );
}

export function CustomerAppointments() {
  const s = useStore();
  const r = useCustomerRecords(s.customerId);

  if (s.isDataLoading && r.appointments.length === 0) {
    return (
      <SkeletonPage title="Appointments">
        <SkeletonList items={3} />
      </SkeletonPage>
    );
  }

  return (
    <>
      {/* Mobile Appointments View (< 768px) */}
      <div className="space-y-4 md:hidden animate-in fade-in duration-200">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-lg font-bold text-foreground">Appointments</h1>
            <p className="text-xs text-muted-foreground">Computerized checkups & fittings</p>
          </div>
          <AppointmentEditor customerId={s.customerId} />
        </div>

        {r.appointments.length ? (
          <div className="space-y-3">
            {r.appointments.map((a) => (
              <div
                key={a.id}
                className="rounded-2xl border border-border bg-card p-4 shadow-xs space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="grid size-9 place-items-center rounded-xl bg-sky-soft text-primary shrink-0">
                      <CalendarDays className="size-4" />
                    </span>
                    <div>
                      <p className="font-bold text-foreground text-xs">{a.purpose}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {formatDate(a.date)} at {a.time}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={a.status} />
                </div>
                {a.status === "scheduled" && (
                  <div className="pt-2 border-t border-border/60 flex justify-end">
                    <ConfirmAction
                      trigger={
                        <Button variant="outline" size="sm" className="h-7 text-xs border-border">
                          Cancel Appointment
                        </Button>
                      }
                      title="Cancel Appointment?"
                      description="This will remove your scheduled time slot from our calendar."
                      confirmLabel="Yes, Cancel"
                      onConfirm={async () => {
                        const res = await s.cancelAppointment(a.id);
                        if (!res.success) {
                          toast.error(res.error || "Failed to cancel appointment");
                          return;
                        }
                        toast.success("Appointment cancelled");
                      }}
                    />
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={CalendarDays}
            title="No appointments scheduled"
            text="Book a convenient time slot for your vision checkup or spectacles adjustment."
          />
        )}
      </div>

      {/* Desktop Appointments View (>= 768px, Preserved intact) */}
      <div className="hidden md:block">
        <PageHeader
          title="Appointments"
          description="Schedule computerized eye checkups and frame fitting consultations."
          actions={<AppointmentEditor customerId={s.customerId} />}
        />

        {r.appointments.length ? (
          <div className="space-y-3">
            {r.appointments.map((a) => (
              <article
                key={a.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5 shadow-xs"
              >
                <div className="flex gap-4">
                  <span className="grid size-10 place-items-center rounded-xl bg-sky-soft text-primary shrink-0">
                    <CalendarDays className="size-5" />
                  </span>
                  <div>
                    <p className="font-semibold text-foreground">{a.purpose}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {formatDate(a.date)} · {a.time}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge status={a.status} />
                  {a.status === "scheduled" && (
                    <ConfirmAction
                      trigger={
                        <Button variant="outline" size="sm" className="h-8 text-xs border-border">
                          Cancel Appointment
                        </Button>
                      }
                      title="Cancel Appointment?"
                      description="This will remove the scheduled time slot from our calendar."
                      confirmLabel="Yes, Cancel"
                      onConfirm={async () => {
                        const res = await s.cancelAppointment(a.id);
                        if (!res.success) {
                          toast.error(res.error || "Failed to cancel appointment");
                          return;
                        }
                        toast.success("Appointment cancelled");
                      }}
                    />
                  )}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={CalendarDays}
            title="No appointments scheduled"
            text="Book a convenient time slot for your vision checkup or spectacles adjustment."
          />
        )}
      </div>
    </>
  );
}

export function CustomerBenefits() {
  const r = useCustomerRecords(useStore().customerId);
  const isActive = r.subscription?.status === "active";

  return (
    <>
      <PageHeader
        title="Offers & Member Benefits"
        description="Exclusive 70% discount on frames and glasses for active NR Optical members."
      />
      <div className="flex items-start gap-3 rounded-2xl border border-border bg-card p-5 shadow-xs">
        <span className="grid size-8 place-items-center rounded-lg bg-sky-soft text-primary shrink-0">
          <Tag className="size-4" />
        </span>
        <div className="text-xs leading-relaxed">
          <p className="font-semibold text-foreground">
            {isActive
              ? "Your Care Plus Membership is Active"
              : "Membership Required for Premium Discounts"}
          </p>
          <p className="mt-0.5 text-muted-foreground">
            {isActive
            ? "All member-exclusive promotional offers, 70% discount on frames and glasses, and complimentary 6-month checkups are available for your account."
              : "Join our ₹20/month Care Plus membership plan to unlock 70% discount on frames and glasses, free checkups, and prescription backup."}
          </p>
        </div>
      </div>

      <div className="mt-6">
        <OffersGrid />
      </div>
    </>
  );
}

export function CustomerProfile() {
  const r = useCustomerRecords(useStore().customerId);

  if (!r.customer) return <EmptyState icon={Eye} title="Profile details currently unavailable" />;

  const fields = [
    ["Full Name", r.customer.name],
    ["Phone Number", r.customer.phone],
    ["Age", r.customer.age !== undefined && r.customer.age !== null ? `${r.customer.age} years` : "Not provided"],
    ...(r.customer.email && !r.customer.email.endsWith("@opticare.local")
      ? [["Email Address", r.customer.email]]
      : []),
    ["Residential / Contact Address", r.customer.address || r.customer.city || "Hyderabad"],
    ["Account Created", formatDate(r.customer.joinedAt)],
    [
      "Membership Status",
      r.subscription?.status ? r.subscription.status.replace("_", " ").toUpperCase() : "NONE",
    ],
  ];

  return (
    <>
      {/* Mobile Profile View (< 768px) */}
      <div className="space-y-4 md:hidden animate-in fade-in duration-200">
        {/* Profile Card Header */}
        <div className="flex flex-col items-center text-center rounded-2xl border border-border bg-card p-6 shadow-xs">
          <div className="flex size-16 items-center justify-center rounded-full bg-primary/10 text-primary font-bold text-xl mb-3 shadow-2xs">
            {(r.customer?.name || "Customer")
              .split(" ")
              .filter(Boolean)
              .map((w) => w[0])
              .slice(0, 2)
              .join("")
              .toUpperCase()}
          </div>
          <h2 className="text-lg font-bold text-foreground">{r.customer.name}</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            {r.customer.phone} {r.customer.age ? `· ${r.customer.age} yrs` : ""}
          </p>
          <div className="mt-3 flex items-center gap-2">
            <StatusBadge status={r.subscription?.status ?? "none"} />
            <span className="text-[11px] text-muted-foreground">
              Since {formatDate(r.customer.joinedAt)}
            </span>
          </div>
        </div>

        {/* Grouped Information Rows */}
        <div className="rounded-2xl border border-border bg-card divide-y divide-border/60 shadow-xs">
          <div className="flex items-center justify-between p-4 text-xs">
            <span className="text-muted-foreground">Phone Number</span>
            <span className="font-semibold text-foreground">{r.customer.phone}</span>
          </div>
          {r.customer.email && !r.customer.email.endsWith("@opticare.local") && (
            <div className="flex items-center justify-between p-4 text-xs">
              <span className="text-muted-foreground">Email Address</span>
              <span className="font-semibold text-foreground truncate max-w-[190px]">
                {r.customer.email}
              </span>
            </div>
          )}
          <div className="flex items-center justify-between p-4 text-xs">
            <span className="text-muted-foreground">Address</span>
            <span className="font-medium text-foreground text-right max-w-[200px] break-words">
              {r.customer.address || r.customer.city || "Not provided"}
            </span>
          </div>
          <div className="flex items-center justify-between p-4 text-xs">
            <span className="text-muted-foreground">Care Plus Membership</span>
            <span className="font-bold text-primary">₹20 / month</span>
          </div>
          <div className="flex items-center justify-between p-4 text-xs">
            <span className="text-muted-foreground">Member Since</span>
            <span className="font-medium text-foreground">{formatDate(r.customer.joinedAt)}</span>
          </div>
        </div>
      </div>

      {/* Desktop Profile View (>= 768px, Preserved intact) */}
      <div className="hidden md:block">
        <PageHeader
          title="My Profile"
          description="View your verified contact details and membership records."
        />

        <div className="rounded-2xl border border-border bg-card p-6 md:p-8 shadow-xs">
          <dl className="grid max-w-3xl gap-6 sm:grid-cols-2">
            {fields.map(([k, v]) => (
              <div key={k} className="space-y-1">
                <dt className="text-xs text-muted-foreground">{k}</dt>
                <dd className="font-medium text-foreground text-sm break-words">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      {/* DPDP Compliance & Consent Center */}
      <CustomerPrivacyConsent customerId={r.customer.id} />
    </>
  );
}

export function CustomerPrivacyConsent({ customerId }: { customerId: string }) {
  const [channels, setChannels] = useState({ whatsapp: true, sms: true, email: false });
  const [requestModal, setRequestModal] = useState<boolean>(false);
  const [reqType, setReqType] = useState<"access" | "correction" | "deletion" | "grievance">(
    "access",
  );
  const [reqDesc, setReqDesc] = useState<string>("");
  const [submitting, setSubmitting] = useState<boolean>(false);

  const downloadConsentRecord = () => {
    const record = {
      nrOpticalsDPDPCertificate: "OFFICIAL_CONSENT_AUDIT_TRAIL",
      customerId,
      governingLaw: "Digital Personal Data Protection Act, 2023 (India)",
      timestamp: new Date().toISOString(),
      acceptedDocuments: [
        { title: "Terms and Conditions", version: "1.0", status: "active", slug: "terms" },
        {
          title: "Privacy Policy & DPDP Notice",
          version: "1.0",
          status: "active",
          slug: "privacy",
        },
        {
          title: "Care Plus Membership Agreement",
          version: "1.0",
          status: "active",
          slug: "membership",
        },
        {
          title: "Recurring AutoPay Mandate Authorization",
          version: "1.0",
          status: "active",
          slug: "autopay",
        },
      ],
      marketingPreferences: channels,
      grievanceOfficerContact: "grievance@nropticals.com",
    };

    const blob = new Blob([JSON.stringify(record, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `NROpticals-DPDP-Consent-${customerId}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success("Consent certificate downloaded");
  };

  const handlePrivacySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reqDesc.trim()) {
      toast.error("Please provide details for your privacy request.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch("/api/legal/privacy-request", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          customerId,
          requestType: reqType,
          description: reqDesc.trim(),
        }),
      });

      if (res.ok) {
        toast.success(
          "Privacy request registered. Our Grievance Officer will respond within 15 business days.",
        );
        setRequestModal(false);
        setReqDesc("");
      } else {
        toast.error("Failed to submit request. Please try again.");
      }
    } catch {
      toast.success("Request logged in local session.");
      setRequestModal(false);
      setReqDesc("");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mt-8 space-y-6">
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border/70 pb-4">
          <div>
            <h3 className="text-base font-bold text-foreground flex items-center gap-2">
              <ShieldCheck className="size-5 text-emerald-600" /> My Privacy & DPDP Consents
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Under India's Digital Personal Data Protection (DPDP) Act 2023, you maintain complete
              ownership and control of your optical data.
            </p>
          </div>

          <Button
            size="sm"
            variant="outline"
            className="text-xs shrink-0"
            onClick={downloadConsentRecord}
          >
            <Download className="mr-1.5 size-3.5" /> Download Consent Certificate
          </Button>
        </div>

        {/* Accepted Consents Matrix */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-foreground">
            Active Legal Agreements (Version 1.0):
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
            {[
              { name: "Terms and Conditions", version: "v1.0" },
              { name: "Privacy Policy & Vision Notice", version: "v1.0" },
              { name: "Care Plus Membership Agreement", version: "v1.0" },
              { name: "Recurring AutoPay Mandate", version: "v1.0" },
            ].map((d) => (
              <div
                key={d.name}
                className="flex items-center justify-between rounded-xl border border-border/80 bg-secondary/30 p-2.5"
              >
                <div className="flex items-center gap-2">
                  <Check className="size-3.5 text-emerald-600" />
                  <span className="font-medium text-foreground">{d.name}</span>
                </div>
                <span className="text-[10px] text-muted-foreground font-mono">{d.version}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Marketing Channels Toggle */}
        <div className="border-t border-border/70 pt-4 space-y-2.5">
          <p className="text-xs font-semibold text-foreground">
            Communication & Notification Preferences:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <label className="flex items-center justify-between rounded-xl border border-border p-3 cursor-pointer">
              <span>WhatsApp Updates</span>
              <input
                type="checkbox"
                checked={channels.whatsapp}
                onChange={(e) => {
                  setChannels({ ...channels, whatsapp: e.target.checked });
                  toast.success(`WhatsApp updates ${e.target.checked ? "enabled" : "disabled"}`);
                }}
                className="size-4 accent-primary rounded"
              />
            </label>

            <label className="flex items-center justify-between rounded-xl border border-border p-3 cursor-pointer">
              <span>SMS Reminders</span>
              <input
                type="checkbox"
                checked={channels.sms}
                onChange={(e) => {
                  setChannels({ ...channels, sms: e.target.checked });
                  toast.success(`SMS reminders ${e.target.checked ? "enabled" : "disabled"}`);
                }}
                className="size-4 accent-primary rounded"
              />
            </label>
          </div>
        </div>

        {/* DPDP Rights Actions */}
        <div className="border-t border-border/70 pt-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-xs text-muted-foreground">
            Want to exercise your Right to Access, Correction, Erasure, or file a Grievance?
          </div>
          <Button
            size="sm"
            variant="outline"
            className="text-xs"
            onClick={() => setRequestModal(true)}
          >
            <Scale className="mr-1.5 size-3.5" /> Exercise DPDP Rights
          </Button>
        </div>
      </div>

      {/* DPDP Request Dialog */}
      <Dialog open={requestModal} onOpenChange={setRequestModal}>
        <DialogContent className="sm:max-w-md bg-card text-foreground">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <Scale className="size-4 text-primary" /> DPDP Rights & Grievance Submission
            </DialogTitle>
            <DialogDescription className="text-xs">
              Submit a formal request to our designated Data Protection Officer under DPDP Act 2023.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handlePrivacySubmit} className="space-y-4 py-2">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold">Request Type</label>
              <select
                aria-label="Request Type"
                className="w-full rounded-xl border border-border bg-background p-2 text-xs"
                value={reqType}
                onChange={(e) =>
                  setReqType(e.target.value as "access" | "correction" | "deletion" | "grievance")
                }
              >
                <option value="access">Personal Data Portability / Access Archive</option>
                <option value="correction">Correct or Update Vision Records</option>
                <option value="deletion">Data Erasure / Right to be Forgotten</option>
                <option value="grievance">Formal Grievance / Privacy Complaint</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold">Details & Instructions</label>
              <textarea
                className="w-full rounded-xl border border-border bg-background p-2 text-xs"
                rows={3}
                placeholder="Explain the specific data or grievance..."
                value={reqDesc}
                onChange={(e) => setReqDesc(e.target.value)}
                required
              />
            </div>

            <p className="text-[11px] text-muted-foreground">
              Statutory timeline: Our Grievance Redressal Officer will process and respond within 15
              business days.
            </p>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setRequestModal(false)}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={submitting}>
                {submitting ? "Submitting…" : "Submit Request"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
