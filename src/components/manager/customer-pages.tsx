import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  CalendarDays, CreditCard, Eye, ShieldCheck, ArrowRight, Tag, Printer, Download, CheckCircle2,
  FileText, Clock, ShoppingBag, AlertTriangle, ExternalLink, ChevronRight, User, LogOut, Home
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  ConfirmAction, EmptyState, PageHeader, PrescriptionCard, RecordsDisclaimer, StatCard, StatusBadge,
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
              <DialogTitle className="text-xl font-bold text-foreground">OptiCare Receipt</DialogTitle>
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
                <td className="py-2 text-right font-semibold tabular-nums">{formatINR(payment.amount)}</td>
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
            Thank you for choosing OptiCare. Computerized optical receipt.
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
            <ShieldCheck className="size-3.5" /> OptiCare Care Plus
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

      {status === "past_due" && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-warning/30 bg-warning/10 p-3 text-xs text-warning">
          <AlertTriangle className="size-4 shrink-0" />
          <span>Payment retry pending. Please update your mandate or pay at the counter to maintain member perks.</span>
        </div>
      )}

      <div className="mt-5 flex flex-wrap gap-2.5">
        <AutoPayDialog
          price={price}
          customerId={customerId}
          trigger={
            <Button className="bg-primary text-primary-foreground hover:bg-primary/90 shadow-xs">
              <CreditCard className="mr-1.5 size-4" /> {status === "active" ? "Update Auto-Pay" : "Activate Membership"}
            </Button>
          }
        />

        {r.subscription && ["active", "past_due"].includes(r.subscription.status) && (
          <ConfirmAction
            trigger={
              <Button variant="outline" className="border-border hover:bg-background">
                Cancel Membership
              </Button>
            }
            title="Cancel OptiCare Membership?"
            description="Your membership benefits and checkup reminders will remain active until the end of your current prepaid billing cycle. No further renewals will be billed."
            confirmLabel="Confirm Cancellation"
            onConfirm={() => {
              s.cancelMembership(customerId, "customer");
              toast.success("Membership cancelled. Benefits remain active until current billing period ends.");
            }}
          />
        )}
      </div>

      <p className="mt-4 text-[11px] text-muted-foreground">
        Recurring charges are processed securely via RBI-compliant payment gateway. Cancel anytime without lock-in.
      </p>
    </div>
  );
}

export function CustomerOverview() {
  const s = useStore();
  const r = useCustomerRecords(s.customerId);
  const upcoming = r.appointments.filter((a) => a.status === "scheduled");
  const latestRx = [...r.prescriptions].sort((a, b) => b.date.localeCompare(a.date))[0];
  const totalSpent = r.payments.filter((p) => p.status === "paid").reduce((acc, p) => acc + p.amount, 0);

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
                <p className="text-[10px] font-bold uppercase tracking-wider text-amber-600">Upcoming Visit</p>
                <p className="text-xs font-bold text-foreground">{upcoming[0].purpose}</p>
                <p className="text-[11px] text-muted-foreground">{formatDate(upcoming[0].date)} at {upcoming[0].time}</p>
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
                <p className="text-[10px] font-bold uppercase tracking-wider text-primary">Last Checkup</p>
                <p className="text-xs font-bold text-foreground">{r.visits[0].type} · Dr. {r.visits[0].staff}</p>
                <p className="text-[11px] text-muted-foreground">{formatDate(r.visits[0].date)}</p>
              </div>
            </div>
            <ChevronRight className="size-4 text-muted-foreground shrink-0" />
          </Link>
        ) : null}

        {/* 4 iOS-Style Customer App Shortcuts */}
        <div className="grid grid-cols-4 gap-2 text-center">
          {[
            { label: "Prescriptions", to: "/portal/records", icon: Eye, color: "bg-sky-50 text-sky-600 dark:bg-sky-950/40" },
            { label: "Visits", to: "/portal/appointments", icon: CalendarDays, color: "bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40" },
            { label: "₹10 Pass", to: "/portal/membership", icon: ShieldCheck, color: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40" },
            { label: "Payments", to: "/portal/payments", icon: CreditCard, color: "bg-amber-50 text-amber-600 dark:bg-amber-950/40" },
          ].map((item) => (
            <Link
              key={item.label}
              to={item.to}
              className="flex flex-col items-center rounded-2xl border border-border/70 bg-card p-2.5 shadow-2xs active:scale-95 transition-transform"
            >
              <div className={`flex size-10 items-center justify-center rounded-xl ${item.color} mb-1.5`}>
                <item.icon className="size-5" />
              </div>
              <span className="text-[10px] font-semibold text-foreground line-clamp-1">{item.label}</span>
            </Link>
          ))}
        </div>

        {/* Latest Lens Prescription Summary */}
        <div className="rounded-2xl border border-border bg-card p-4 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Current Spectacle Power
            </h2>
            <Link to="/portal/records" className="text-xs font-semibold text-primary hover:underline">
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
            <Link to="/portal/payments" className="text-xs font-semibold text-primary hover:underline">
              All ({r.payments.length}) →
            </Link>
          </div>
          <div className="divide-y divide-border/60">
            {r.payments.slice(0, 3).map((p) => (
              <div key={p.id} className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0 text-xs">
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
                <p className="mb-3 text-xs text-muted-foreground">Recorded on {formatDate(latestRx.date)}</p>
                <PrescriptionCard rx={latestRx} />
              </>
            ) : (
              <EmptyState icon={Eye} title="No lens powers on record yet" text="Visit our shop for a free computerized test." />
            )}
            <div className="mt-5">
              <RecordsDisclaimer />
            </div>
          </section>
        </div>

        {r.purchases.length > 0 && (
          <section className="rounded-2xl border border-border bg-card p-6 shadow-xs">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-foreground">Spectacles & Products Purchased</h2>
            </div>
            <div className="divide-y divide-border border-y border-border">
              {r.purchases.map((pu) => (
                <div key={pu.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
                  <div className="flex items-center gap-3">
                    <span className="grid size-8 place-items-center rounded-lg bg-sky-soft text-primary">
                      <ShoppingBag className="size-4" />
                    </span>
                    <div>
                      <p className="font-semibold text-foreground">{pu.item}</p>
                      <p className="text-xs text-muted-foreground">{formatDate(pu.date)}</p>
                    </div>
                  </div>
                  <p className="font-semibold tabular-nums text-foreground">{formatINR(pu.amount)}</p>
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

  return (
    <>
      <PageHeader
        title="My Membership"
        description="View your ₹10/month Care Plus plan status, billing schedule, and event timeline."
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
  const r = useCustomerRecords(useStore().customerId);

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
              <article key={rx.id} className="rounded-2xl border border-border bg-card p-5 shadow-xs">
                <div className="mb-3 flex items-center justify-between border-b pb-2">
                  <span className="font-semibold text-foreground text-sm">{formatDate(rx.date)}</span>
                  <span className="text-xs text-muted-foreground">OptiCare Rx</span>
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
              <div key={a.id} className="rounded-2xl border border-border bg-card p-4 shadow-xs space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="grid size-9 place-items-center rounded-xl bg-sky-soft text-primary shrink-0">
                      <CalendarDays className="size-4" />
                    </span>
                    <div>
                      <p className="font-bold text-foreground text-xs">{a.purpose}</p>
                      <p className="text-[11px] text-muted-foreground">{formatDate(a.date)} at {a.time}</p>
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
                      onConfirm={() => {
                        s.cancelAppointment(a.id);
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
                      onConfirm={() => {
                        s.cancelAppointment(a.id);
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
        description="Exclusive discounts on lenses and frames for active OptiCare members."
      />
      <div className="flex items-start gap-3 rounded-2xl border border-border bg-card p-5 shadow-xs">
        <span className="grid size-8 place-items-center rounded-lg bg-sky-soft text-primary shrink-0">
          <Tag className="size-4" />
        </span>
        <div className="text-xs leading-relaxed">
          <p className="font-semibold text-foreground">
            {isActive ? "Your Care Plus Membership is Active" : "Membership Required for Premium Discounts"}
          </p>
          <p className="mt-0.5 text-muted-foreground">
            {isActive
              ? "All member-exclusive promotional offers and complimentary 6-month checkups are available for your account."
              : "Join our ₹10/month membership plan to unlock complimentary lens upgrades and special discounts."}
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
    ["Email Address", r.customer.email],
    ["Phone Number", r.customer.phone],
    ["City / Location", r.customer.city || "Not provided"],
    ["Account Created", formatDate(r.customer.joinedAt)],
    ["Membership Status", r.subscription?.status ? r.subscription.status.replace("_", " ").toUpperCase() : "NONE"],
  ];

  return (
    <>
      {/* Mobile Profile View (< 768px) */}
      <div className="space-y-4 md:hidden animate-in fade-in duration-200">
        {/* Profile Card Header */}
        <div className="flex flex-col items-center text-center rounded-2xl border border-border bg-card p-6 shadow-xs">
          <div className="flex size-16 items-center justify-center rounded-full bg-primary/10 text-primary font-bold text-xl mb-3 shadow-2xs">
            {(r.customer?.name || "Customer").split(" ").filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase()}
          </div>
          <h2 className="text-lg font-bold text-foreground">{r.customer.name}</h2>
          <p className="text-xs text-muted-foreground mt-0.5">{r.customer.phone}</p>
          <div className="mt-3 flex items-center gap-2">
            <StatusBadge status={r.subscription?.status ?? "none"} />
            <span className="text-[11px] text-muted-foreground">Since {formatDate(r.customer.joinedAt)}</span>
          </div>
          <div className="mt-4 w-full">
            <ProfileEditor customer={r.customer} />
          </div>
        </div>

        {/* Grouped Information Rows */}
        <div className="rounded-2xl border border-border bg-card divide-y divide-border/60 shadow-xs">
          <div className="flex items-center justify-between p-4 text-xs">
            <span className="text-muted-foreground">Phone Number</span>
            <span className="font-semibold text-foreground">{r.customer.phone}</span>
          </div>
          <div className="flex items-center justify-between p-4 text-xs">
            <span className="text-muted-foreground">Email Address</span>
            <span className="font-semibold text-foreground truncate max-w-[190px]">{r.customer.email}</span>
          </div>
          <div className="flex items-center justify-between p-4 text-xs">
            <span className="text-muted-foreground">City / Location</span>
            <span className="font-medium text-foreground">{r.customer.city || "Not provided"}</span>
          </div>
          <div className="flex items-center justify-between p-4 text-xs">
            <span className="text-muted-foreground">Care Plus Membership</span>
            <span className="font-bold text-primary">₹10 / month</span>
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
          description="Manage your contact details and account preferences."
          actions={<ProfileEditor customer={r.customer} />}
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
    </>
  );
}
