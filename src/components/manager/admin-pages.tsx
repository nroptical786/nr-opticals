import { useState, useMemo } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  CalendarDays,
  CreditCard,
  Eye,
  Plus,
  Search,
  ShieldCheck,
  Users,
  Trash2,
  Play,
  Tag,
  AlertCircle,
  Save,
  CheckCircle2,
  RotateCcw,
  Filter,
  FileText,
  Download,
  TrendingUp,
  RefreshCw,
  ShoppingBag,
  ChevronRight,
  Settings,
  KeyRound,
  ShieldAlert,
  Lock,
  QrCode,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Skeleton,
  SkeletonDashboard,
  SkeletonTable,
  SkeletonPage,
  SkeletonProfile,
  SkeletonMetricCard,
  SkeletonCard,
  SkeletonList,
} from "@/components/ui/skeleton";
import {
  ConfirmAction,
  EmptyState,
  PageHeader,
  PrescriptionCard,
  RecordsDisclaimer,
  StatCard,
  StatusBadge,
} from "@/components/shared";
import { useCustomerRecords, useStore } from "@/lib/store";
import { formatDate, formatINR, nextMonthlyBilling } from "@/lib/format";
import { Editor, Field, Picker, TableFrame } from "./controls";
import { ProfileEditor, ProfileForm } from "./customer-forms";
import { CustomerQrModal } from "./customer-qr-modal";
import { CheckupRequests } from "./checkup-requests";
import { MembershipCardPhotoSection } from "./membership-card-photo";
import {
  OfferEditor,
  PaymentEditor,
  PrescriptionEditor,
  VideoEditor,
  VisitEditor,
} from "./admin-forms";
import { PaymentTable } from "./customer-pages";
import type { Customer, ShopSettings, SubscriptionStatus } from "@/lib/types";

const statusOptions = [
  { value: "all", label: "All Memberships" },
  { value: "active", label: "Active" },
  { value: "past_due", label: "Payment Due" },
  { value: "pending_payment", label: "Pending Payment" },
  { value: "cancelled", label: "Cancelled" },
  { value: "expired", label: "Expired" },
  { value: "failed", label: "Payment Failed" },
];

export function AdminOverview() {
  const s = useStore();
  const [period, setPeriod] = useState<"all" | "today" | "7d" | "this_month" | "last_month">("all");

  const todayStr = new Date().toISOString().slice(0, 10);
  const now = new Date();
  const currentMonthPrefix = now.toISOString().slice(0, 7);
  const prevMonthDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const prevMonthPrefix = prevMonthDate.toISOString().slice(0, 7);
  const sevenDaysAgoStr = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);

  // Filter payments and customers based on period
  const filteredPayments = useMemo(() => {
    return s.payments.filter((p) => {
      if (period === "today") return p.date === todayStr;
      if (period === "7d") return p.date >= sevenDaysAgoStr;
      if (period === "this_month") return p.date.startsWith(currentMonthPrefix);
      if (period === "last_month") return p.date.startsWith(prevMonthPrefix);
      return true;
    });
  }, [s.payments, period, todayStr, sevenDaysAgoStr, currentMonthPrefix, prevMonthPrefix]);

  const filteredCustomers = useMemo(() => {
    return s.customers.filter((c) => {
      if (period === "today") return c.joinedAt === todayStr;
      if (period === "7d") return c.joinedAt >= sevenDaysAgoStr;
      if (period === "this_month") return c.joinedAt.startsWith(currentMonthPrefix);
      if (period === "last_month") return c.joinedAt.startsWith(prevMonthPrefix);
      return true;
    });
  }, [s.customers, period, todayStr, sevenDaysAgoStr, currentMonthPrefix, prevMonthPrefix]);

  const activeSubs = s.subscriptions.filter((v) => v.status === "active");
  const dueSubs = s.subscriptions.filter((v) => v.status === "past_due");
  const cancelledSubs = s.subscriptions.filter((v) => v.status === "cancelled");

  const grossRevenue = filteredPayments
    .filter((p) => p.status === "paid")
    .reduce((sum, p) => sum + p.amount, 0);

  const refundedAmount = filteredPayments
    .filter((p) => p.status === "refunded")
    .reduce((sum, p) => sum + p.amount, 0);

  const netRevenue = grossRevenue - refundedAmount;
  const recurringValue = activeSubs.reduce((sum, v) => sum + v.price, 0);
  const upcomingAppointments = s.appointments
    .filter((a) => a.status === "scheduled")
    .sort((a, b) => a.date.localeCompare(b.date));

  if (s.isDataLoading && s.customers.length === 0) {
    return (
      <div className="space-y-6 animate-in fade-in duration-200">
        <PageHeader
          title="Store Overview"
          description="Synchronizing live shop metrics and customer transactions…"
        />
        <SkeletonDashboard cards={4} showChart={true} tableRows={5} />
      </div>
    );
  }

  return (
    <>
      {/* Mobile-First Admin Operations Home (< 768px) */}
      <div className="flex flex-col gap-5 md:hidden animate-in fade-in duration-200">
        {/* Compact Header & Controls */}
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-primary">
                Store Manager
              </span>
              <h1 className="text-xl font-bold tracking-tight text-foreground">
                {s.settings.shopName}
              </h1>
            </div>
            <Editor
              title="Add Customer"
              trigger={
                <Button size="sm" className="h-9 rounded-xl shadow-xs">
                  <Plus className="mr-1 size-3.5" /> Customer
                </Button>
              }
            >
              {(close) => <ProfileForm close={close} />}
            </Editor>
          </div>

          <Picker
            label="Date Range"
            className="w-full h-9 text-xs"
            value={period}
            onChange={(v) => setPeriod(v as typeof period)}
            options={[
              { value: "all", label: "All Time" },
              { value: "today", label: "Today" },
              { value: "7d", label: "Last 7 Days" },
              { value: "this_month", label: "This Month" },
              { value: "last_month", label: "Previous Month" },
            ]}
          />
        </div>

        {/* 4 Compact Mobile KPI Tiles */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl border border-border bg-card p-3.5 shadow-2xs">
            <div className="flex items-center justify-between text-muted-foreground mb-1.5">
              <span className="text-[11px] font-medium">Net Revenue</span>
              <TrendingUp className="size-4 text-emerald-600" />
            </div>
            <p className="text-lg font-bold text-foreground tabular-nums">
              {formatINR(netRevenue)}
            </p>
            <p className="text-[10px] text-muted-foreground mt-0.5">Collections</p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-3.5 shadow-2xs">
            <div className="flex items-center justify-between text-muted-foreground mb-1.5">
              <span className="text-[11px] font-medium">Care Plus</span>
              <ShieldCheck className="size-4 text-primary" />
            </div>
            <p className="text-lg font-bold text-foreground tabular-nums">{activeSubs.length}</p>
            <p className="text-[10px] text-muted-foreground mt-0.5">
              {formatINR(recurringValue)}/mo recurring
            </p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-3.5 shadow-2xs">
            <div className="flex items-center justify-between text-muted-foreground mb-1.5">
              <span className="text-[11px] font-medium">Total Clients</span>
              <Users className="size-4 text-sky-600" />
            </div>
            <p className="text-lg font-bold text-foreground tabular-nums">{s.customers.length}</p>
            <p className="text-[10px] text-muted-foreground mt-0.5">Directory records</p>
          </div>

          <div className="rounded-2xl border border-border bg-card p-3.5 shadow-2xs">
            <div className="flex items-center justify-between text-muted-foreground mb-1.5">
              <span className="text-[11px] font-medium">Upcoming</span>
              <CalendarDays className="size-4 text-amber-600" />
            </div>
            <p className="text-lg font-bold text-foreground tabular-nums">
              {upcomingAppointments.length}
            </p>
            <p className="text-[10px] text-muted-foreground mt-0.5">Pending checkups</p>
          </div>
        </div>

        {/* Due Subscriptions Warning Banner */}
        {dueSubs.length > 0 && (
          <Link
            to="/admin/subscriptions"
            className="flex items-center justify-between rounded-2xl border border-warning/30 bg-warning/10 p-3.5 text-warning-foreground shadow-2xs transition-colors hover:bg-warning/15"
          >
            <div className="flex items-center gap-2.5">
              <AlertCircle className="size-4 text-warning shrink-0" />
              <p className="text-xs font-semibold">
                <strong>{dueSubs.length} membership(s)</strong> require renewal or follow-up
              </p>
            </div>
            <ChevronRight className="size-4 text-muted-foreground shrink-0" />
          </Link>
        )}

        {/* 4 Admin Quick Shortcuts */}
        <div className="grid grid-cols-4 gap-2 text-center">
          {[
            {
              label: "Clients",
              to: "/admin/customers",
              icon: Users,
              color: "bg-sky-50 text-sky-600 dark:bg-sky-950/40",
            },
            {
              label: "Members",
              to: "/admin/subscriptions",
              icon: ShieldCheck,
              color: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40",
            },
            {
              label: "Billing",
              to: "/admin/payments",
              icon: CreditCard,
              color: "bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40",
            },
            {
              label: "Settings",
              to: "/admin/settings",
              icon: Settings,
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

        {/* Upcoming Appointments List */}
        <div className="rounded-2xl border border-border bg-card p-4 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Upcoming Checkups ({upcomingAppointments.length})
            </h2>
          </div>
          {upcomingAppointments.length ? (
            <div className="divide-y divide-border/60">
              {upcomingAppointments.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between py-3 first:pt-0 last:pb-0 gap-2"
                >
                  <div>
                    <Link
                      to="/admin/customers/$customerId"
                      params={{ customerId: a.customerId }}
                      className="font-bold text-foreground text-xs hover:text-primary"
                    >
                      {s.customers.find((c) => c.id === a.customerId)?.name ?? "Customer"}
                    </Link>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      {a.purpose} · {formatDate(a.date)} at {a.time}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs border-border shrink-0"
                    onClick={async () => {
                      const res = await s.completeAppointment(a.id);
                      if (!res.success) {
                        toast.error(res.error || "Failed to complete appointment");
                        return;
                      }
                      toast.success("Appointment completed");
                    }}
                  >
                    <CheckCircle2 className="mr-1 size-3.5 text-success" /> Done
                  </Button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-muted-foreground text-center py-3">
              No upcoming appointments scheduled.
            </p>
          )}
        </div>

        {/* Recent Shop Activity / Payments */}
        <div className="rounded-2xl border border-border bg-card p-4 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Recent Transactions
            </h2>
            <Link
              to="/admin/payments"
              className="text-xs font-semibold text-primary hover:underline"
            >
              All ({filteredPayments.length}) →
            </Link>
          </div>
          <div className="divide-y divide-border/60">
            {filteredPayments.slice(0, 4).map((p) => {
              const cust = s.customers.find((c) => c.id === p.customerId);
              return (
                <div
                  key={p.id}
                  className="flex items-center justify-between py-2.5 first:pt-0 last:pb-0 text-xs"
                >
                  <div>
                    <p className="font-semibold text-foreground">{cust?.name ?? "Customer"}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {p.purpose} · {formatDate(p.date)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold tabular-nums text-foreground">{formatINR(p.amount)}</p>
                    <StatusBadge status={p.status} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Desktop Dashboard View (>= 768px, Preserved intact) */}
      <div className="hidden md:flex md:flex-col md:gap-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <PageHeader
              title="Shop Overview & Analytics"
              description="Real-time optical store KPIs, revenue collections, and customer activity."
            />
          </div>
          <div className="flex items-center gap-2">
            <Picker
              label="Date Range"
              className="w-40"
              value={period}
              onChange={(v) => setPeriod(v as typeof period)}
              options={[
                { value: "all", label: "All Time" },
                { value: "today", label: "Today" },
                { value: "7d", label: "Last 7 Days" },
                { value: "this_month", label: "This Month" },
                { value: "last_month", label: "Previous Month" },
              ]}
            />
            <Editor
              title="Add Customer"
              trigger={
                <Button className="shadow-xs">
                  <Plus className="mr-1.5 size-4" /> Add Customer
                </Button>
              }
            >
              {(close) => <ProfileForm close={close} />}
            </Editor>
          </div>
        </div>

        {/* KPI Cards Grid */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          <StatCard
            label="Total Customers"
            value={String(s.customers.length)}
            hint={
              period !== "all"
                ? `+${filteredCustomers.length} in selected period`
                : "Total on record"
            }
            icon={Users}
          />
          <StatCard
            label="Active Subscriptions"
            value={String(activeSubs.length)}
            hint={`${formatINR(recurringValue)}/mo recurring value`}
            icon={ShieldCheck}
          />
          <StatCard
            label="Net Collections"
            value={formatINR(netRevenue)}
            hint={`Gross: ${formatINR(grossRevenue)}${refundedAmount > 0 ? ` · Refunds: ${formatINR(refundedAmount)}` : ""}`}
            icon={TrendingUp}
          />
          <StatCard
            label="Upcoming Visits"
            value={String(upcomingAppointments.length)}
            hint="Scheduled appointments"
            icon={CalendarDays}
          />
        </div>

        {dueSubs.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-warning/30 bg-warning/10 p-4 text-warning-foreground">
            <p className="flex items-center gap-2 text-xs sm:text-sm font-medium">
              <AlertCircle className="size-4 shrink-0 text-warning" />
              <span>
                <strong>{dueSubs.length} membership(s)</strong> are past due. Razorpay auto-pay
                mandate retry or counter follow-up required.
              </span>
            </p>
            <Button
              variant="outline"
              size="sm"
              asChild
              className="h-8 text-xs border-warning/30 bg-background/80 hover:bg-background"
            >
              <Link to="/admin/subscriptions">
                Review Past Due <ArrowRight className="ml-1.5 size-3.5" />
              </Link>
            </Button>
          </div>
        )}

        <div className="grid gap-8 xl:grid-cols-[1.2fr_1fr]">
          <section className="rounded-2xl border border-border bg-card p-6 shadow-xs">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-foreground">Upcoming Appointments</h2>
              <span className="text-xs text-muted-foreground">
                {upcomingAppointments.length} pending
              </span>
            </div>
            {upcomingAppointments.length ? (
              <div className="divide-y divide-border border-y border-border">
                {upcomingAppointments.map((a) => (
                  <div
                    key={a.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3.5"
                  >
                    <div>
                      <Link
                        to="/admin/customers/$customerId"
                        params={{ customerId: a.customerId }}
                        className="font-semibold text-foreground hover:text-primary text-sm"
                      >
                        {s.customers.find((c) => c.id === a.customerId)?.name ?? "Customer"}
                      </Link>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {a.purpose} · {formatDate(a.date)} at {a.time}
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 text-xs border-border"
                      onClick={async () => {
                        const res = await s.completeAppointment(a.id);
                        if (!res.success) {
                          toast.error(res.error || "Failed to mark appointment completed");
                          return;
                        }
                        toast.success("Appointment marked as completed");
                      }}
                    >
                      <CheckCircle2 className="mr-1.5 size-3.5 text-success" /> Mark Completed
                    </Button>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState icon={CalendarDays} title="No upcoming appointments scheduled" />
            )}
          </section>

          <section className="rounded-2xl border border-border bg-card p-6 shadow-xs">
            <h2 className="mb-4 text-base font-bold text-foreground">Membership Breakdown</h2>
            <div className="space-y-4 border-y border-border py-4">
              {[
                { status: "active", label: "Active Subscriptions", count: activeSubs.length },
                { status: "past_due", label: "Past Due / Mandate Retries", count: dueSubs.length },
                {
                  status: "cancelled",
                  label: "Cancelled Subscriptions",
                  count: cancelledSubs.length,
                },
                {
                  status: "expired",
                  label: "Expired",
                  count: s.subscriptions.filter((v) => v.status === "expired").length,
                },
              ].map((row) => (
                <div key={row.status} className="flex items-center justify-between text-xs">
                  <StatusBadge status={row.status as SubscriptionStatus} />
                  <span className="font-semibold tabular-nums text-foreground">{row.count}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 rounded-xl bg-secondary/50 p-3 text-xs text-muted-foreground">
              <p className="font-semibold text-foreground">₹20/mo Razorpay Mandates</p>
              <p className="mt-1">
                Active subscriptions automatically bill ₹20/month via UPI Autopay / Card mandates.
              </p>
            </div>
          </section>
        </div>

        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-foreground">Recent Shop Transactions</h2>
            <Button variant="link" size="sm" asChild className="text-primary hover:underline">
              <Link to="/admin/payments">
                View All Payments <ArrowRight className="ml-1 size-3.5" />
              </Link>
            </Button>
          </div>
          <PaymentTable showCustomer />
        </section>
      </div>
      <div className="mt-6">
        <CheckupRequests />
      </div>
    </>
  );
}

export function AdminCustomers() {
  const s = useStore();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [selectedQrCustomer, setSelectedQrCustomer] = useState<Customer | null>(null);

  const customers = s.customers.filter((c) => {
    const textMatch = `${c.name} ${c.phone} ${c.city}`
      .toLowerCase()
      .includes(search.toLowerCase());
    const sub = s.subscriptions.find((v) => v.customerId === c.id);
    const subMatch = filter === "all" || sub?.status === filter;
    return textMatch && subMatch;
  });

  return (
    <>
      <PageHeader
        title="Customer Directory"
        description={`${s.customers.length} registered customers · Optical checkup profiles and contact records.`}
        actions={
          <Editor
            title="Add Customer"
            trigger={
              <Button className="shadow-xs">
                <Plus className="mr-1.5 size-4" /> Add Customer
              </Button>
            }
          >
            {(close) => (
              <ProfileForm close={close} onCreated={(newCust) => setSelectedQrCustomer(newCust)} />
            )}
          </Editor>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
          <Input
            aria-label="Search customers"
            placeholder="Search by customer name, phone, or city…"
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Picker
          label="Filter Membership"
          className="sm:w-52"
          value={filter}
          onChange={setFilter}
          options={statusOptions}
        />
      </div>

      {s.isDataLoading && s.customers.length === 0 ? (
        <SkeletonTable
          rows={6}
          headers={["Customer", "Mobile", "City", "Membership", "Actions"]}
        />
      ) : customers.length ? (
        <>
          {/* Mobile iOS Inset Grouped Customer Cards */}
          <div className="space-y-3 md:hidden">
            {customers.map((c) => {
              const sub = s.subscriptions.find((v) => v.customerId === c.id);
              return (
                <article key={c.id} className="ios-card flex flex-col gap-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <Link
                        to="/admin/customers/$customerId"
                        params={{ customerId: c.id }}
                        className="font-bold text-foreground text-sm hover:text-primary"
                      >
                        {c.name}
                      </Link>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {c.phone}{c.age ? ` · ${c.age} yrs` : ""}
                      </p>
                      {c.email && !c.email.endsWith("@opticare.local") && (
                        <p className="text-xs text-muted-foreground">{c.email}</p>
                      )}
                    </div>
                    <StatusBadge status={sub?.status ?? "none"} />
                  </div>

                  <div className="flex items-center justify-between border-t border-border/60 pt-2 text-xs text-muted-foreground">
                    <span>
                      {c.city || "Hyderabad"} · Joined {formatDate(c.joinedAt)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-8 text-xs text-sky-600 dark:text-sky-400"
                        onClick={() => setSelectedQrCustomer(c)}
                        title="Activation QR Code"
                      >
                        <QrCode className="mr-1 size-3.5" /> QR Pass
                      </Button>
                      <Button size="sm" variant="outline" asChild className="h-8 text-xs">
                        <Link to="/admin/customers/$customerId" params={{ customerId: c.id }}>
                          Profile <ArrowRight className="ml-1 size-3.5" />
                        </Link>
                      </Button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Desktop Table (Preserved exactly as is) */}
          <div className="hidden md:block">
            <TableFrame>
              <table className="workspace-table min-w-[720px]">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Phone</th>
                    <th>Age</th>
                    <th>City / Address</th>
                    <th>Membership</th>
                    <th>Registration Date</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map((c) => {
                    const sub = s.subscriptions.find((v) => v.customerId === c.id);
                    return (
                      <tr key={c.id}>
                        <td>
                          <Link
                            to="/admin/customers/$customerId"
                            params={{ customerId: c.id }}
                            className="font-semibold text-foreground hover:text-primary"
                          >
                            {c.name}
                          </Link>
                          {c.email && !c.email.endsWith("@opticare.local") && (
                            <p className="text-xs text-muted-foreground">{c.email}</p>
                          )}
                        </td>
                        <td>{c.phone}</td>
                        <td>{c.age !== undefined && c.age !== null ? `${c.age} yrs` : "—"}</td>
                        <td>{c.city || "—"}</td>
                        <td>
                          <StatusBadge status={sub?.status ?? "none"} />
                        </td>
                        <td className="whitespace-nowrap">{formatDate(c.joinedAt)}</td>
                        <td className="text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-8 text-xs text-sky-600 dark:text-sky-400 hover:text-sky-700 hover:bg-sky-50 dark:hover:bg-sky-950/50"
                              onClick={() => setSelectedQrCustomer(c)}
                              title="Activation QR Code"
                            >
                              <QrCode className="mr-1 size-3.5" /> QR Pass
                            </Button>
                            <Button size="sm" variant="outline" asChild className="h-8 text-xs">
                              <Link to="/admin/customers/$customerId" params={{ customerId: c.id }}>
                                View Profile <ArrowRight className="ml-1 size-3.5" />
                              </Link>
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </TableFrame>
          </div>
        </>
      ) : (
        <EmptyState
          icon={Users}
          title="No matching customers found"
          text="Try adjusting your search query or membership status filter."
          action={
            <Button
              variant="outline"
              onClick={() => {
                setSearch("");
                setFilter("all");
              }}
            >
              Clear Filters
            </Button>
          }
        />
      )}

      <CustomerQrModal
        customer={selectedQrCustomer}
        open={Boolean(selectedQrCustomer)}
        onOpenChange={(open) => {
          if (!open) setSelectedQrCustomer(null);
        }}
      />
    </>
  );
}

export function CustomerProfileSkeleton() {
  return (
    <SkeletonPage title="Customer Vision Profile">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <SkeletonProfile />
          <SkeletonTable rows={4} headers={["Date", "Prescription / Event", "Doctor / Staff", "Status"]} />
        </div>
        <div className="space-y-6">
          <SkeletonMetricCard />
          <SkeletonCard />
        </div>
      </div>
    </SkeletonPage>
  );
}

export function AdminCustomerDetail({ customerId }: { customerId: string }) {
  const s = useStore();
  const r = useCustomerRecords(customerId);
  const navigate = useNavigate();
  const [showQr, setShowQr] = useState(false);
  const [tab, setTab] = useState<
    "timeline" | "prescriptions" | "payments" | "appointments" | "purchases"
  >("timeline");

  if (!r.customer) {
    if (s.isAuthLoading || s.isDataLoading) {
      return <CustomerProfileSkeleton />;
    }
    return (
      <>
        <PageHeader title="Customer Profile Unavailable" />
        <EmptyState
          icon={Users}
          title="Customer not found"
          text="This customer ID does not exist in the database."
          action={
            <Button asChild>
              <Link to="/admin/customers">Back to Directory</Link>
            </Button>
          }
        />
      </>
    );
  }

  // Unified Chronological Audit Timeline
  const timeline = [
    {
      id: "join",
      date: r.customer.joinedAt,
      title: "Account Created",
      note: `Registered phone: ${r.customer.phone}${r.customer.email ? ` · ${r.customer.email}` : ""}`,
      icon: Users,
    },
    ...r.visits.map((v) => ({
      id: v.id,
      date: v.date,
      title: `${v.type} Visit`,
      note: `${v.notes} · Examiner: ${v.staff}`,
      icon: Eye,
    })),
    ...r.prescriptions.map((v) => ({
      id: v.id,
      date: v.date,
      title: "Spectacle Power Recorded",
      note: `OD (Right): SPH ${v.right.sph}, CYL ${v.right.cyl}, AXIS ${v.right.axis}° | OS (Left): SPH ${v.left.sph}, CYL ${v.left.cyl}, AXIS ${v.left.axis}° · PD ${v.pd}mm`,
      icon: Eye,
    })),
    ...r.purchases.map((v) => ({
      id: v.id,
      date: v.date,
      title: `Purchased: ${v.item}`,
      note: `Total: ${formatINR(v.amount)}`,
      icon: ShoppingBag,
    })),
    ...r.payments.map((v) => ({
      id: v.id,
      date: v.date,
      title: `Payment: ${v.purpose}`,
      note: `${formatINR(v.amount)} · Status: ${v.status.toUpperCase()} · Ref: ${v.reference}`,
      icon: CreditCard,
    })),
    ...r.subEvents.map((v) => ({
      id: v.id,
      date: v.date,
      title: "Membership Event",
      note: v.event,
      icon: ShieldCheck,
    })),
  ].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <>
      <Button
        variant="link"
        size="sm"
        className="px-0 text-muted-foreground hover:text-foreground"
        asChild
      >
        <Link to="/admin/customers">← Back to Customer Directory</Link>
      </Button>

      <PageHeader
        title={r.customer.name}
        description={`Mobile: ${r.customer.phone}${r.customer.age ? ` · Age: ${r.customer.age} yrs` : ""}${r.customer.email && !r.customer.email.endsWith("@opticare.local") ? ` · Email: ${r.customer.email}` : ""}`}
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              className="shadow-xs text-sky-600 dark:text-sky-400 hover:text-sky-700 hover:bg-sky-50 dark:hover:bg-sky-950/50"
              onClick={() => setShowQr(true)}
            >
              <QrCode className="mr-1.5 size-4" /> Activation QR Pass
            </Button>
            <ProfileEditor customer={r.customer} />
          </div>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-5 rounded-2xl border border-border bg-card p-6 shadow-xs">
        <dl className="flex flex-wrap gap-8 text-xs">
          <div>
            <dt className="text-muted-foreground">Age</dt>
            <dd className="mt-1 font-semibold text-foreground text-sm">
              {r.customer.age !== undefined && r.customer.age !== null ? `${r.customer.age} years` : "—"}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">City / Location</dt>
            <dd className="mt-1 font-semibold text-foreground text-sm">
              {r.customer.city || "Hyderabad"}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Customer Since</dt>
            <dd className="mt-1 font-semibold text-foreground text-sm">
              {formatDate(r.customer.joinedAt)}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Membership Status</dt>
            <dd className="mt-1">
              <StatusBadge status={r.subscription?.status ?? "none"} />
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Renewal Date</dt>
            <dd className="mt-1 font-semibold text-foreground text-sm">
              {r.subscription?.nextBillingAt ? formatDate(r.subscription.nextBillingAt) : "—"}
            </dd>
          </div>
        </dl>

        <div className="flex flex-wrap gap-2">
          <VisitEditor customerId={customerId} />
          <PrescriptionEditor customerId={customerId} />
          <PaymentEditor customerId={customerId} />
        </div>
      </div>

      {r.customer.notes && (
        <div className="rounded-xl border border-border bg-muted/40 p-4 text-xs text-muted-foreground">
          <strong className="text-foreground">Staff Administrative Notes:</strong>{" "}
          {r.customer.notes}
        </div>
      )}

      <MembershipCardPhotoSection customerId={customerId} />

      <RecordsDisclaimer />

      <div
        role="tablist"
        aria-label="Customer records"
        className="flex items-center gap-1.5 border-b border-border pb-2 overflow-x-auto no-scrollbar py-0.5 max-w-full"
      >
        {(["timeline", "prescriptions", "payments", "appointments", "purchases"] as const).map(
          (t) => (
            <Button
              key={t}
              role="tab"
              size="sm"
              aria-selected={tab === t}
              variant={tab === t ? "secondary" : "ghost"}
              onClick={() => setTab(t)}
              className="capitalize text-xs font-semibold"
            >
              {t}
            </Button>
          ),
        )}
      </div>

      {tab === "timeline" &&
        (timeline.length ? (
          <ol className="relative space-y-6 border-l border-border pl-6 ml-3">
            {timeline.map((item) => (
              <li key={item.id} className="relative">
                <span className="absolute -left-9.5 top-0 grid size-7 place-items-center rounded-full border border-border bg-background shadow-xs">
                  <item.icon className="size-3.5 text-primary" />
                </span>
                <p className="text-[11px] font-medium text-muted-foreground">
                  {formatDate(item.date)}
                </p>
                <p className="mt-0.5 text-sm font-semibold text-foreground">{item.title}</p>
                <p className="mt-0.5 text-xs text-muted-foreground leading-relaxed">{item.note}</p>
              </li>
            ))}
          </ol>
        ) : (
          <EmptyState icon={Eye} title="No activity recorded for this customer" />
        ))}

      {tab === "prescriptions" &&
        (r.prescriptions.length ? (
          <div className="grid gap-4 md:grid-cols-2">
            {r.prescriptions.map((rx) => (
              <article
                key={rx.id}
                className="rounded-2xl border border-border bg-card p-5 shadow-xs"
              >
                <div className="mb-3 flex items-center justify-between border-b pb-2">
                  <h3 className="text-sm font-bold text-foreground">{formatDate(rx.date)}</h3>
                  <span className="text-xs text-muted-foreground">Prescription Refraction</span>
                </div>
                <PrescriptionCard rx={rx} />
              </article>
            ))}
          </div>
        ) : (
          <EmptyState icon={Eye} title="No spectacle lens powers on record" />
        ))}

      {tab === "payments" && <PaymentTable customerId={customerId} />}

      {tab === "appointments" &&
        (r.appointments.length ? (
          <div className="divide-y divide-border border-y border-border">
            {r.appointments.map((a) => (
              <div key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                <div>
                  <p className="text-sm font-semibold text-foreground">{a.purpose}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatDate(a.date)} · Time: {a.time}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge status={a.status} />
                  {a.status === "scheduled" && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={async () => {
                        const res = await s.completeAppointment(a.id);
                        if (!res.success) {
                          toast.error(res.error || "Failed to complete appointment");
                          return;
                        }
                        toast.success("Appointment completed");
                      }}
                    >
                      Complete
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState icon={CalendarDays} title="No appointments recorded" />
        ))}

      {tab === "purchases" &&
        (r.purchases.length ? (
          <div className="divide-y divide-border border-y border-border">
            {r.purchases.map((p) => (
              <div key={p.id} className="flex items-center justify-between py-3.5 text-xs">
                <div>
                  <p className="font-semibold text-foreground text-sm">{p.item}</p>
                  <p className="text-muted-foreground">{formatDate(p.date)}</p>
                </div>
                <span className="font-semibold tabular-nums text-foreground">
                  {formatINR(p.amount)}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState icon={ShoppingBag} title="No product purchases on record" />
        ))}

      <div className="border-t border-border pt-6">
        <ConfirmAction
          trigger={
            <Button variant="destructive" size="sm">
              <Trash2 className="mr-1.5 size-4" /> Delete Customer Record
            </Button>
          }
          title={`Permanently delete ${r.customer.name}?`}
          description="This will remove the customer profile, subscriptions, visits, and prescriptions."
          confirmLabel="Delete Customer"
          onConfirm={async () => {
            const res = await s.deleteCustomer(customerId);
            if (!res.success) {
              toast.error(res.error || "Failed to remove customer");
              return;
            }
            toast.success("Customer removed");
            navigate({ to: "/admin/customers" });
          }}
        />
      </div>

      <CustomerQrModal customer={r.customer} open={showQr} onOpenChange={setShowQr} />
    </>
  );
}

export function AdminSubscriptions() {
  const s = useStore();
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [pending, setPending] = useState<{ customerId: string; status: SubscriptionStatus } | null>(
    null,
  );

  const stats = useMemo(() => {
    const total = s.subscriptions.length;
    const active = s.subscriptions.filter((v) => v.status === "active").length;
    const inactive = s.subscriptions.filter((v) => (v.status as string) === "inactive" || v.status === "cancelled").length;
    const pendingPayment = s.subscriptions.filter((v) => (v.status as string) === "pending_payment" || (v.status as string) === "pending_activation").length;
    const due = s.subscriptions.filter((v) => v.status === "past_due").length;
    const unpaid = s.subscriptions.filter((v) => v.status === "failed" || v.status === "past_due").length;
    const cancelled = s.subscriptions.filter((v) => v.status === "cancelled").length;
    const expired = s.subscriptions.filter((v) => v.status === "expired").length;
    return { total, active, inactive, pendingPayment, due, unpaid, cancelled, expired };
  }, [s.subscriptions]);

  const rows = useMemo(() => {
    return s.subscriptions.filter((v) => {
      const matchStatus = filter === "all" || v.status === filter;
      if (!matchStatus) return false;
      if (!search.trim()) return true;
      const q = search.trim().toLowerCase();
      const customer = s.customers.find((c) => c.id === v.customerId);
      const acc = s.accounts.find((a) => a.id === v.customerId || a.customerId === v.customerId);
      return (
        (customer?.name && customer.name.toLowerCase().includes(q)) ||
        (customer?.phone && customer.phone.includes(q)) ||
        (acc?.name && acc.name.toLowerCase().includes(q)) ||
        (acc?.mobile && acc.mobile.includes(q)) ||
        v.customerId.toLowerCase().includes(q)
      );
    });
  }, [s.subscriptions, s.customers, s.accounts, filter, search]);

  return (
    <>
      <PageHeader
        title="Membership Management"
        description="Monitor Care Plus (₹20/mo) memberships, activation statuses, renewal dates, and payment history."
      />

      {/* Membership Statistics Grid */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">
        {[
          { label: "Total", count: stats.total, color: "text-foreground", val: "all" },
          { label: "Active", count: stats.active, color: "text-emerald-600", val: "active" },
          { label: "Payment Due", count: stats.due, color: "text-amber-600", val: "past_due" },
          { label: "Pending", count: stats.pendingPayment, color: "text-sky-600", val: "pending_payment" },
          { label: "Unpaid/Failed", count: stats.unpaid, color: "text-rose-600", val: "failed" },
          { label: "Inactive", count: stats.inactive, color: "text-muted-foreground", val: "inactive" },
          { label: "Cancelled", count: stats.cancelled, color: "text-muted-foreground", val: "cancelled" },
          { label: "Expired", count: stats.expired, color: "text-rose-600", val: "expired" },
        ].map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => setFilter(item.val)}
            className={`rounded-xl border p-2.5 text-left transition-all ${filter === item.val
              ? "border-primary bg-primary/10 shadow-xs ring-1 ring-primary/20"
              : "border-border bg-card hover:bg-secondary/40"
              }`}
          >
            <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground truncate">
              {item.label}
            </p>
            <p className={`mt-1 font-display text-lg font-bold tabular-nums ${item.color}`}>
              {item.count}
            </p>
          </button>
        ))}
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
          <Input
            placeholder="Search by customer name, mobile..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9 text-xs"
          />
        </div>

        <Picker
          label="Filter Memberships"
          className="sm:w-56"
          value={filter}
          onChange={setFilter}
          options={statusOptions}
        />
      </div>

      {s.isDataLoading && s.subscriptions.length === 0 ? (
        <SkeletonTable
          rows={6}
          headers={["Customer", "Mobile", "Plan & Fee", "Status", "Payment", "Next Renewal", "Update Status"]}
        />
      ) : rows.length ? (
        <>
          {/* Mobile iOS Inset Grouped Subscription Cards */}
          <div className="space-y-3 md:hidden">
            {rows.map((v) => {
              const customer = s.customers.find((c) => c.id === v.customerId);
              const acc = s.accounts.find((a) => a.id === v.customerId || a.customerId === v.customerId);
              const latestPay = s.payments.find((p) => p.customerId === v.customerId);
              return (
                <article key={v.id} className="ios-card flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-2 border-b border-border/60 pb-2.5">
                    <div>
                      <Link
                        to="/admin/customers/$customerId"
                        params={{ customerId: v.customerId }}
                        className="font-bold text-foreground text-sm hover:text-primary"
                      >
                        {customer?.name ?? acc?.name ?? "Unknown Customer"}
                      </Link>
                      <p className="text-xs font-mono text-muted-foreground mt-0.5">
                        {customer?.phone ?? acc?.mobile}
                      </p>
                    </div>
                    <StatusBadge status={v.status} />
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-muted-foreground">Plan:</span>
                      <p className="font-semibold text-foreground">Care Plus ({formatINR(v.price)}/mo)</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Payment Status:</span>
                      <p className="font-semibold text-foreground capitalize">{latestPay?.status || "Verified"}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Activated On:</span>
                      <p className="font-medium text-foreground">{formatDate(v.startedAt)}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Next Renewal:</span>
                      <p className="font-medium text-foreground">{v.nextBillingAt ? formatDate(v.nextBillingAt) : "—"}</p>
                    </div>
                  </div>

                  <div className="border-t border-border/60 pt-2.5">
                    <p className="text-[11px] font-semibold text-muted-foreground mb-1">
                      Update Status:
                    </p>
                    <Picker
                      label={`Status for ${customer?.name ?? acc?.name}`}
                      value={v.status}
                      onChange={(newStatus) =>
                        setPending({
                          customerId: v.customerId,
                          status: newStatus as SubscriptionStatus,
                        })
                      }
                      options={statusOptions.filter((opt) => opt.value !== "all")}
                    />
                  </div>
                </article>
              );
            })}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block">
            <TableFrame>
              <table className="workspace-table min-w-[850px]">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Mobile</th>
                    <th>Plan & Fee</th>
                    <th>Payment Status</th>
                    <th>Membership Status</th>
                    <th>Activated On</th>
                    <th>Next Renewal</th>
                    <th>Reference</th>
                    <th>Update Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((v) => {
                    const customer = s.customers.find((c) => c.id === v.customerId);
                    const acc = s.accounts.find((a) => a.id === v.customerId || a.customerId === v.customerId);
                    const latestPay = s.payments.find((p) => p.customerId === v.customerId);
                    return (
                      <tr key={v.id}>
                        <td>
                          <Link
                            to="/admin/customers/$customerId"
                            params={{ customerId: v.customerId }}
                            className="font-semibold text-foreground hover:text-primary"
                          >
                            {customer?.name ?? acc?.name ?? "Unknown Customer"}
                          </Link>
                          <p className="text-[11px] text-muted-foreground font-mono">{v.customerId.slice(0, 8)}…</p>
                        </td>
                        <td className="font-mono text-xs">{customer?.phone ?? acc?.mobile ?? "—"}</td>
                        <td>
                          <p className="font-semibold text-foreground text-xs">Care Plus</p>
                          <p className="font-mono text-xs text-muted-foreground tabular-nums">{formatINR(v.price)}/mo</p>
                        </td>
                        <td>
                          <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${latestPay?.status === "paid"
                            ? "bg-emerald-500/10 text-emerald-600"
                            : "bg-secondary text-muted-foreground"
                            }`}>
                            {latestPay?.status || "Paid"}
                          </span>
                        </td>
                        <td>
                          <StatusBadge status={v.status} />
                        </td>
                        <td className="text-xs text-muted-foreground">{formatDate(v.startedAt)}</td>
                        <td className="text-xs font-medium text-foreground">
                          {v.nextBillingAt ? formatDate(v.nextBillingAt) : "—"}
                        </td>
                        <td className="font-mono text-[11px] text-muted-foreground">
                          {v.providerSubscriptionId || latestPay?.reference || "—"}
                        </td>
                        <td>
                          <Picker
                            label={`Status for ${customer?.name ?? acc?.name}`}
                            value={v.status}
                            onChange={(newStatus) =>
                              setPending({
                                customerId: v.customerId,
                                status: newStatus as SubscriptionStatus,
                              })
                            }
                            options={statusOptions.filter((opt) => opt.value !== "all")}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </TableFrame>
          </div>
        </>
      ) : (
        <EmptyState icon={ShieldCheck} title="No subscriptions in this status" />
      )}

      {pending && (
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/30 bg-sky-soft p-4 shadow-sm"
          role="alert"
        >
          <p className="text-xs sm:text-sm">
            Change subscription status for{" "}
            <strong>{s.customers.find((c) => c.id === pending.customerId)?.name}</strong> to{" "}
            <span className="font-bold uppercase text-primary">
              {pending.status.replace("_", " ")}
            </span>
            ?
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setPending(null)}>
              Cancel
            </Button>
            <Button
              size="sm"
              className="bg-primary text-primary-foreground hover:bg-primary/90"
              onClick={async () => {
                const res = await s.setSubStatus(
                  pending.customerId,
                  pending.status,
                  `Status updated to ${pending.status} by shop admin`,
                );
                setPending(null);
                if (!res.success) {
                  toast.error(res.error || "Subscription status was not saved");
                  return;
                }
                toast.success("Subscription status saved");
              }}
            >
              Confirm Change
            </Button>
          </div>
        </div>
      )}

      <div className="rounded-2xl border border-border bg-card p-6 shadow-xs text-xs space-y-2">
        <h3 className="font-bold text-foreground text-sm flex items-center gap-2">
          <RefreshCw className="size-4 text-primary" /> Razorpay Subscriptions Synchronization
        </h3>
        <p className="text-muted-foreground leading-relaxed">
          In production, subscription statuses are synchronized via verified Razorpay webhook events
          (e.g. <code>subscription.activated</code>, <code>subscription.charged</code>,{" "}
          <code>subscription.cancelled</code>).
        </p>
        <p className="text-muted-foreground">
          If a debit fails, Razorpay retries according to the merchant mandate rules before flagging
          past due. All status changes are recorded and persisted in Supabase PostgreSQL.
        </p>
      </div>
    </>
  );
}

export function AdminPayments() {
  const s = useStore();
  const [isReconciling, setIsReconciling] = useState(false);

  const handleReconcile = async () => {
    setIsReconciling(true);
    try {
      const res = await fetch("/api/admin/reconcile-razorpay", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(s.sessionToken ? { Authorization: `Bearer ${s.sessionToken}` } : {}),
        },
      });
      const data = await res.json();
      if (data.success) {
        toast.success(
          data.reconciledPayments > 0 || data.reconciledSubs > 0
            ? `Reconciled ${data.reconciledPayments} new payment(s) and ${data.reconciledSubs} subscription(s).`
            : "All payments and subscriptions are already fully synchronized with Razorpay.",
        );
        await s.refreshData();
      } else {
        toast.error(`Reconciliation failed: ${data.error || "Unknown error"}`);
      }
    } catch (err: unknown) {
      toast.error(`Error during reconciliation: ${(err as Error).message || String(err)}`);
    } finally {
      setIsReconciling(false);
    }
  };

  return (
    <>
      <PageHeader
        title="Payment Management"
        description="Recorded shop counter payments and online recurring subscriptions."
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleReconcile}
              disabled={isReconciling}
              className="gap-1.5 text-xs font-medium"
              title="Query Razorpay API and synchronize any missing payments or subscription activations"
            >
              <RefreshCw className={`size-3.5 ${isReconciling ? "animate-spin text-primary" : ""}`} />
              <span>{isReconciling ? "Reconciling…" : "Sync Razorpay"}</span>
            </Button>
            <PaymentEditor />
          </div>
        }
      />
      <PaymentTable showCustomer />
    </>
  );
}

export function AdminOffers() {
  const s = useStore();
  return (
    <>
      <PageHeader
        title="Promotional Offers Management"
        description="Create and manage seasonal campaigns shown on the public NR OPTICALS website."
        actions={<OfferEditor />}
      />
      {s.offers.length ? (
        <div className="grid gap-4 md:grid-cols-2">
          {s.offers.map((o) => (
            <article key={o.id} className="rounded-2xl border border-border bg-card p-5 shadow-xs">
              <div className="flex items-start justify-between gap-3">
                <span
                  className={`text-xs font-semibold ${o.active ? "text-success" : "text-muted-foreground"}`}
                >
                  {o.active ? "● Published" : "○ Draft / Hidden"}
                  {o.membersOnly ? " · Members Only" : ""}
                </span>
                <div className="flex gap-1">
                  <OfferEditor offer={o} />
                  <ConfirmAction
                    trigger={
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Delete ${o.title}`}
                        title="Delete offer"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    }
                    title="Delete this promotional offer?"
                    description="It will be removed from the public website."
                    confirmLabel="Delete Offer"
                    onConfirm={async () => {
                      const res = await s.deleteOffer(o.id);
                      if (!res.success) {
                        toast.error(res.error || "Failed to delete offer");
                        return;
                      }
                      toast.success("Offer deleted");
                    }}
                  />
                </div>
              </div>
              <h3 className="mt-2 text-base font-bold text-foreground">{o.title}</h3>
              <p className="mt-1.5 text-xs text-muted-foreground leading-relaxed">
                {o.description}
              </p>
              <p className="mt-4 text-[11px] text-muted-foreground">
                Valid until {formatDate(o.validUntil)}
              </p>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState icon={Tag} title="No offers currently published" />
      )}
    </>
  );
}

export function AdminVideos() {
  const s = useStore();
  return (
    <>
      <PageHeader
        title="Educational YouTube Video Gallery"
        description="Add and organize patient education videos on spectacle care and lens technology."
        actions={<VideoEditor />}
      />
      {s.videos.length ? (
        <div className="divide-y divide-border border-y border-border">
          {s.videos.map((v) => (
            <article key={v.id} className="flex items-start justify-between gap-3 py-4">
              <div className="flex min-w-0 gap-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-sky-soft text-primary">
                  <Play className="size-5" />
                </span>
                <div className="min-w-0">
                  <h3 className="font-semibold text-foreground text-sm">{v.title}</h3>
                  <p className="mt-1 break-all text-xs font-mono text-muted-foreground">{v.url}</p>
                </div>
              </div>
              <div className="flex shrink-0 gap-1">
                <VideoEditor video={v} />
                <ConfirmAction
                  trigger={
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={`Delete ${v.title}`}
                      title="Delete video"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  }
                  title="Remove this video link?"
                  description="It will be removed from the public gallery."
                  confirmLabel="Remove Video"
                  onConfirm={async () => {
                    const res = await s.deleteVideo(v.id);
                    if (!res.success) {
                      toast.error(res.error || "Failed to remove video");
                      return;
                    }
                    toast.success("Video link removed");
                  }}
                />
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState icon={Play} title="No educational videos added yet" />
      )}
    </>
  );
}

export function AdminSettings() {
  const s = useStore();
  const [f, setF] = useState<ShopSettings>({ ...s.settings });
  const [saving, setSaving] = useState(false);

  return (
    <>
      <PageHeader
        title="Shop & Membership Settings"
        description="Configure shop contact details, opening hours, and subscription pricing."
      />

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setSaving(true);
          try {
            const res = await s.updateSettings(f);
            if (res && !res.success) {
              toast.error(`Unable to save shop settings: ${res.error || "Database error"}`);
            } else {
              toast.success("Shop settings updated successfully and persisted to database");
            }
          } catch {
            toast.error("Unable to save changes. Please try again.");
          } finally {
            setSaving(false);
          }
        }}
        className="max-w-3xl space-y-8"
      >
        <section className="rounded-2xl border border-border bg-card p-6 shadow-xs space-y-4">
          <h2 className="text-base font-bold text-foreground">NR Optical Store Information</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {(
              [
                ["shopName", "Shop Name"],
                ["tagline", "Shop Tagline"],
                ["phone", "Phone Number"],
                ["whatsapp", "WhatsApp Number"],
                ["email", "Support Email"],
                ["address", "Physical Address"],
                ["hours", "Full Opening Hours Summary"],
                ["openingTime", "Daily Opening Time (e.g. 10:00 AM)"],
                ["closingTime", "Daily Closing Time (e.g. 09:30 PM)"],
                ["weeklyHoliday", "Weekly Holiday (e.g. None / Sunday)"],
                ["mapQuery", "Google Maps Query"],
              ] as const
            ).map(([k, label]) => (
              <Field
                key={k}
                label={label}
                name={k}
                value={String(f[k as keyof typeof f] || "")}
                onChange={(v) => setF({ ...f, [k]: v })}
                type={k === "email" ? "email" : k === "phone" || k === "whatsapp" ? "tel" : "text"}
              />
            ))}
          </div>
        </section>

        <section className="rounded-2xl border border-border bg-card p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-foreground">Social Media & Public Channels</h2>
            <Link
              to="/admin/master"
              className="text-xs font-semibold text-primary hover:underline"
            >
              Open Full Social CMS in Master Admin →
            </Link>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Social media community channels (Instagram, YouTube, WhatsApp, Facebook, X) and custom headers can be comprehensively managed, styled, reordered, and live-previewed in the Master Admin Control Center.
          </p>
        </section>

        <section className="rounded-2xl border border-border bg-card p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-foreground">
              Recurring Membership Plan Configuration
            </h2>
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-secondary text-muted-foreground">
              {s.role === "master_admin" ? "Master Admin Authority" : "Read-Only View"}
            </span>
          </div>

          {s.role === "master_admin" ? (
            <div className="max-w-xs space-y-2">
              <Field
                label="Membership Price per Month (₹)"
                name="membershipPrice"
                type="number"
                min={1}
                step={1}
                value={f.membershipPrice}
                onChange={(v) => setF({ ...f, membershipPrice: Number(v) })}
              />
              <p className="text-[11px] text-muted-foreground">
                Authorized: As Master Admin, changes saved here or via the Control Center update the
                active plan.
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-border/80 bg-secondary/30 p-4 space-y-2 max-w-md">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-foreground">
                  Active Subscription Price
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-bold text-emerald-600">
                  ₹{s.settings.membershipPrice} / month
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] text-amber-600 dark:text-amber-400 font-medium pt-1">
                <Lock className="size-3.5 shrink-0" />
                <span>
                  Restricted: Only Master Admin has permission to modify subscription pricing.
                </span>
              </div>
            </div>
          )}

          <p className="text-xs text-muted-foreground leading-relaxed">
            The active Care Plus subscription price is ₹{s.settings.membershipPrice}/month. Existing
            active subscriptions retain their authorized price agreements as required by billing
            regulations.
          </p>
        </section>

        <div className="flex items-center gap-3">
          <Button
            type="submit"
            disabled={saving}
            className="bg-primary text-primary-foreground hover:bg-primary/90 shadow-xs"
          >
            {saving ? (
              <Loader2 className="mr-1.5 size-4 animate-spin" />
            ) : (
              <Save className="mr-1.5 size-4" />
            )}
            {saving ? "Saving Changes…" : "Save Shop Settings"}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={saving}
            onClick={() => {
              setF({ ...s.settings });
              toast.info("Reverted unsaved changes to active settings");
            }}
          >
            <RotateCcw className="mr-1.5 size-4" /> Revert Changes
          </Button>
        </div>
      </form>
    </>
  );
}
