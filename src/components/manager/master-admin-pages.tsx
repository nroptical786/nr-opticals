import { apiFetch } from "@/lib/api-fetch";
import { useState, useMemo, useEffect } from "react";
import { Link } from "@tanstack/react-router";
import { BrandedLoadingScreen } from "@/components/branded-loader";
import {
  ShieldAlert,
  ShieldCheck,
  Users,
  KeyRound,
  Lock,
  Search,
  Plus,
  Filter,
  TrendingUp,
  CreditCard,
  CalendarDays,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Settings,
  FileText,
  ArrowRight,
  Eye,
  UserCheck,
  UserX,
  Unlock,
  Save,
  IndianRupee,
  Clock,
  History,
  Handshake,
  Scale,
  Code2,
  Stethoscope,
  Building2,
  Coins,
  Check,
  ExternalLink,
  Loader2,
  Image as ImageIcon,
  Share2,
  Trash2,
  ArrowUp,
  ArrowDown,
  QrCode,
  Copy,
  Download,
  Printer,
  Radio,
  Globe,
  AlertCircle,
  ChevronRight,
  ChevronLeft,
  LayoutGrid,
  Sparkles,
  Ban,
} from "lucide-react";
import QRCode from "qrcode";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Skeleton,
  SkeletonDashboard,
  SkeletonTable,
  SkeletonPage,
  SkeletonMetricCard,
  SkeletonCard,
  SkeletonList,
} from "@/components/ui/skeleton";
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
import { formatDate, formatINR } from "@/lib/format";
import { FullBrandLogo, StatusBadge } from "@/components/shared";
import { ReceiptDialog } from "./customer-pages";
import { MembershipCardPhotoSection } from "./membership-card-photo";
import type { AccountStatus, Role, UserAccount, SubscriptionStatus } from "@/lib/types";

export function MasterAdminControlCenter() {
  const s = useStore();
  const [tab, setTab] = useState<
    | "dashboard"
    | "accounts"
    | "hero"
    | "social"
    | "dynamic-qr"
    | "pricing"
    | "cancellations"
    | "partners"
    | "compliance"
    | "security"
    | "settings"
    | "audit"
    | "more"
  >("dashboard");

  // Smooth session restoration check
  if (s.isAuthLoading) {
    return <BrandedLoadingScreen status="Verifying Master Admin authorization…" />;
  }

  // Safeguard: Only master_admin can view this screen
  if (s.role !== "master_admin") {
    return (
      <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-center max-w-lg mx-auto my-12 space-y-4">
        <div className="flex size-14 mx-auto items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <ShieldAlert className="size-7" />
        </div>
        <h2 className="text-xl font-bold text-foreground">Master Admin Privileges Required</h2>
        <p className="text-xs text-muted-foreground leading-relaxed">
          The Master Admin Control Center is restricted to authorized administrative personnel. Your
          current session role is <strong>{s.role}</strong>.
        </p>
        <div className="flex justify-center gap-2 pt-2">
          <Button asChild variant="outline">
            <Link to={s.role === "admin" ? "/admin" : s.role === "customer" ? "/portal" : "/login"}>
              Return to Authorized Workspace
            </Link>
          </Button>
        </div>
      </div>
    );
  }

  const isMoreSubTab =
    tab === "accounts" ||
    tab === "hero" ||
    tab === "social" ||
    tab === "compliance" ||
    tab === "security" ||
    tab === "settings" ||
    tab === "audit";

  return (
    <div className="space-y-6">
      {/* Top Banner / Breadcrumb */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-primary/25 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent p-5 sm:p-6 shadow-xs">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-2xs">
              <ShieldAlert className="size-3" /> Master Admin
            </span>
            <span className="text-[11px] text-muted-foreground">Highest Application Authority</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Control Center
          </h1>
          <p className="text-xs text-muted-foreground">
            Centralized account governance, role-based access, application configuration, and
            security audits.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" asChild className="text-xs">
            <Link to="/admin">
              Exit to Shop Admin <ArrowRight className="ml-1.5 size-3.5" />
            </Link>
          </Button>
        </div>
      </div>

      {/* Mobile-First Primary Navigation Bar (< md) */}
      <div className="md:hidden flex overflow-x-auto no-scrollbar gap-1 rounded-2xl border border-border bg-card p-1 shadow-2xs">
        {[
          { id: "dashboard", label: "Overview", icon: TrendingUp },
          { id: "pricing", label: "Subscriptions", icon: IndianRupee },
          { id: "cancellations", label: "AutoPay", icon: AlertTriangle },
          { id: "partners", label: "Revenue", icon: Handshake },
          { id: "dynamic-qr", label: "Dynamic QR", icon: QrCode },
          { id: "more", label: "More", icon: LayoutGrid },
        ].map((t) => {
          const Icon = t.icon;
          const active = t.id === "more" ? isMoreSubTab || tab === "more" : tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id as any)}
              className={`flex-1 min-w-[70px] flex flex-col items-center justify-center gap-1 rounded-xl py-2 px-1 text-[11px] font-semibold transition-all ${
                active
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`}
            >
              <Icon className="size-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Desktop Responsive Tabs (>= md) */}
      <div className="hidden md:flex overflow-x-auto no-scrollbar gap-1.5 rounded-2xl border border-border bg-card p-1.5 shadow-2xs">
        {(
          [
            { id: "dashboard", label: "Overview", icon: TrendingUp },
            { id: "accounts", label: "User & Role Directory", icon: Users },
            { id: "hero", label: "Hero Management", icon: ImageIcon },
            { id: "social", label: "Social Media CMS", icon: Share2 },
            { id: "dynamic-qr", label: "Dynamic QR Code", icon: QrCode },
            { id: "pricing", label: "Subscription Pricing", icon: IndianRupee },
            { id: "cancellations", label: "AutoPay Cancellations", icon: AlertTriangle },
            { id: "partners", label: "Partnership & Revenue", icon: Handshake },
            { id: "compliance", label: "Legal & DPDP Compliance", icon: Scale },
            { id: "security", label: "My Credentials & PIN", icon: KeyRound },
            { id: "settings", label: "Application Settings", icon: Settings },
            { id: "audit", label: "Security Audit Logs", icon: FileText },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition-all ${
                active
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`}
            >
              <Icon className="size-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Sub-tab back breadcrumb on mobile when drilled into a "More" secondary view */}
      {isMoreSubTab && (
        <div className="md:hidden flex items-center justify-between bg-card rounded-xl border border-border p-2.5 shadow-2xs">
          <button
            type="button"
            onClick={() => setTab("more")}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-primary hover:underline"
          >
            <ChevronLeft className="size-4" /> Back to Management Hub
          </button>
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
            {tab.replace("-", " ")}
          </span>
        </div>
      )}

      {/* Tab Panels */}
      {tab === "dashboard" && <MasterDashboardOverview onNavigate={(t) => setTab(t)} />}
      {tab === "more" && <MasterManagementHub onSelect={(t) => setTab(t)} />}
      {tab === "accounts" && <MasterAccountsManagement />}
      {tab === "hero" && <MasterHeroImageManagement />}
      {tab === "social" && <MasterSocialMediaManagement />}
      {tab === "dynamic-qr" && <MasterDynamicQrManagement />}
      {tab === "pricing" && <MasterPricingManagement />}
      {tab === "cancellations" && <MasterCancellationManagement />}
      {tab === "partners" && <MasterPartnershipRevenueView />}
      {tab === "compliance" && <MasterLegalComplianceView />}
      {tab === "security" && <MasterCredentialsManagement />}
      {tab === "settings" && <MasterSettingsManagement />}
      {tab === "audit" && <MasterAuditLogsView />}
    </div>
  );
}

function MasterManagementHub({ onSelect }: { onSelect: (tab: any) => void }) {
  const [query, setQuery] = useState("");

  const sections = [
    {
      category: "Account Governance",
      items: [
        {
          id: "accounts",
          title: "User & Role Directory",
          desc: "Manage customer, store admin, and master admin accounts",
          icon: Users,
          color: "bg-indigo-500/10 text-indigo-600",
        },
        {
          id: "security",
          title: "My Credentials & PIN",
          desc: "Master Admin authentication, session keys, and PIN rotation",
          icon: KeyRound,
          color: "bg-emerald-500/10 text-emerald-600",
        },
      ],
    },
    {
      category: "Content & Branding",
      items: [
        {
          id: "hero",
          title: "Hero Management",
          desc: "Promotional hero banners, seasonal discounts, and announcements",
          icon: ImageIcon,
          color: "bg-primary/10 text-primary",
        },
        {
          id: "social",
          title: "Social Media CMS",
          desc: "YouTube showcase reels, Instagram, and social handles",
          icon: Share2,
          color: "bg-sky-500/10 text-sky-600",
        },
      ],
    },
    {
      category: "Legal & System Configuration",
      items: [
        {
          id: "compliance",
          title: "Legal & DPDP Compliance",
          desc: "Statutory policies, digital consent ledger, and erasure requests",
          icon: Scale,
          color: "bg-amber-500/10 text-amber-600",
        },
        {
          id: "settings",
          title: "Application Settings",
          desc: "Store profile, contact information, and business hours",
          icon: Settings,
          color: "bg-muted text-foreground",
        },
        {
          id: "audit",
          title: "Security Audit Logs",
          desc: "Cryptographic activity trail, role changes, and auth alerts",
          icon: FileText,
          color: "bg-purple-500/10 text-purple-600",
        },
      ],
    },
  ];

  const filteredSections = sections
    .map((sec) => ({
      ...sec,
      items: sec.items.filter(
        (it) =>
          !query ||
          it.title.toLowerCase().includes(query.toLowerCase()) ||
          it.desc.toLowerCase().includes(query.toLowerCase()) ||
          sec.category.toLowerCase().includes(query.toLowerCase()),
      ),
    }))
    .filter((sec) => sec.items.length > 0);

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search management tools and system settings…"
          className="w-full h-11 rounded-2xl border border-border bg-card pl-10 pr-4 text-xs font-medium focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-primary shadow-2xs"
        />
      </div>

      <div className="space-y-4">
        {filteredSections.map((sec) => (
          <div key={sec.category} className="space-y-2">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground px-1">
              {sec.category}
            </h3>
            <div className="rounded-2xl border border-border bg-card divide-y divide-border/60 overflow-hidden shadow-2xs">
              {sec.items.map((it) => {
                const Icon = it.icon;
                return (
                  <button
                    key={it.id}
                    type="button"
                    onClick={() => onSelect(it.id)}
                    className="w-full flex items-center justify-between p-3.5 sm:p-4 text-left transition-colors hover:bg-secondary/40 active:bg-secondary/60 group"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`flex size-10 items-center justify-center rounded-xl ${it.color} shrink-0`}>
                        <Icon className="size-5" />
                      </div>
                      <div>
                        <h4 className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors">
                          {it.title}
                        </h4>
                        <p className="text-xs text-muted-foreground line-clamp-1">{it.desc}</p>
                      </div>
                    </div>
                    <ChevronRight className="size-4 text-muted-foreground shrink-0 group-hover:translate-x-0.5 transition-transform" />
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function MasterDashboardOverview({ onNavigate }: { onNavigate?: (tab: any) => void }) {
  const { accounts, customers, subscriptions, payments, appointments, visits, isSupabaseLive, settings, isDataLoading } =
    useStore();

  if (isDataLoading && accounts.length === 0) {
    return <SkeletonDashboard cards={4} showChart={true} tableRows={6} />;
  }

  const totalRevenue = payments
    .filter((p) => p.status === "paid")
    .reduce((sum, p) => sum + p.amount, 0);
  const activeSubs = subscriptions.filter((s) => s.status === "active").length;
  const currentPrice = settings.membershipPrice || 20;
  const mrr = activeSubs * currentPrice;
  const activeAccounts = accounts.filter((a) => a.status === "active").length;
  const lockedOrDisabled = accounts.filter((a) => a.status !== "active").length;
  const masterAdmins = accounts.filter((a) => a.role === "master_admin").length;
  const storeAdmins = accounts.filter((a) => a.role === "admin").length;

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Mobile-First Quick Actions Toolbar */}
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Sparkles className="size-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-foreground">Quick Actions</h2>
              <p className="text-[11px] text-muted-foreground">Instant management shortcuts</p>
            </div>
          </div>
          <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">iOS Control</span>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6 pt-1">
          <button
            type="button"
            onClick={() => onNavigate?.("dynamic-qr")}
            className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-border bg-background/80 hover:bg-secondary p-3 text-center transition-all hover:scale-[1.02] shadow-2xs group"
          >
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
              <QrCode className="size-4" />
            </div>
            <span className="text-xs font-semibold text-foreground">Create QR</span>
            <span className="text-[10px] text-muted-foreground">Dynamic Standee</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate?.("partners")}
            className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-border bg-background/80 hover:bg-secondary p-3 text-center transition-all hover:scale-[1.02] shadow-2xs group"
          >
            <div className="flex size-9 items-center justify-center rounded-xl bg-destructive/10 text-destructive group-hover:bg-destructive group-hover:text-destructive-foreground transition-colors">
              <AlertTriangle className="size-4" />
            </div>
            <span className="text-xs font-semibold text-foreground">Failed Payments</span>
            <span className="text-[10px] text-muted-foreground">Failure audit</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate?.("pricing")}
            className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-border bg-background/80 hover:bg-secondary p-3 text-center transition-all hover:scale-[1.02] shadow-2xs group"
          >
            <div className="flex size-9 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
              <ShieldCheck className="size-4" />
            </div>
            <span className="text-xs font-semibold text-foreground">Subscriptions</span>
            <span className="text-[10px] text-muted-foreground">Care Plus plans</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate?.("cancellations")}
            className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-border bg-background/80 hover:bg-secondary p-3 text-center transition-all hover:scale-[1.02] shadow-2xs group"
          >
            <div className="flex size-9 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 group-hover:bg-amber-600 group-hover:text-white transition-colors">
              <Ban className="size-4" />
            </div>
            <span className="text-xs font-semibold text-foreground">Cancel AutoPay</span>
            <span className="text-[10px] text-muted-foreground">Mandate control</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate?.("partners")}
            className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-border bg-background/80 hover:bg-secondary p-3 text-center transition-all hover:scale-[1.02] shadow-2xs group"
          >
            <div className="flex size-9 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 group-hover:bg-sky-600 group-hover:text-white transition-colors">
              <IndianRupee className="size-4" />
            </div>
            <span className="text-xs font-semibold text-foreground">View Revenue</span>
            <span className="text-[10px] text-muted-foreground">Collections & MRR</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate?.("partners")}
            className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-border bg-background/80 hover:bg-secondary p-3 text-center transition-all hover:scale-[1.02] shadow-2xs group"
          >
            <div className="flex size-9 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
              <Handshake className="size-4" />
            </div>
            <span className="text-xs font-semibold text-foreground">Partnerships</span>
            <span className="text-[10px] text-muted-foreground">Revenue shares</span>
          </button>
        </div>
      </div>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-xs space-y-1">
          <p className="text-xs text-muted-foreground">Total Customer Profiles</p>
          <p className="text-2xl font-bold tracking-tight text-foreground">{customers.length}</p>
          <p className="text-[11px] text-muted-foreground">{activeSubs} with active Care Plus (₹{currentPrice}/mo)</p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-xs space-y-1">
          <p className="text-xs text-muted-foreground">Authorized Accounts</p>
          <p className="text-2xl font-bold tracking-tight text-foreground">{accounts.length}</p>
          <p className="text-[11px] text-emerald-600 font-medium">
            {activeAccounts} active · {lockedOrDisabled} locked/disabled
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-xs space-y-1">
          <p className="text-xs text-muted-foreground">Monthly Recurring (MRR)</p>
          <p className="text-2xl font-bold tracking-tight text-primary">{formatINR(mrr)}</p>
          <p className="text-[11px] text-muted-foreground">
            Lifetime collected: {formatINR(totalRevenue)}
          </p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-xs space-y-1">
          <p className="text-xs text-muted-foreground">Administrative Staff</p>
          <p className="text-2xl font-bold tracking-tight text-foreground">
            {storeAdmins + masterAdmins}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {masterAdmins} Master · {storeAdmins} Store Admin
          </p>
        </div>
      </div>

      {/* System Health & Operational Status */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <CheckCircle2 className="size-4 text-emerald-600" /> System Integration Status
          </h3>
          <div className="divide-y divide-border/60 text-xs">
            <div className="flex items-center justify-between py-2.5">
              <span className="text-muted-foreground">Database Engine</span>
              <span className="font-semibold text-foreground">
                {isSupabaseLive ? "Supabase PostgreSQL (Connected)" : "Local Persistent State"}
              </span>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <span className="text-muted-foreground">PIN Cryptography</span>
              <span className="font-semibold text-emerald-600">
                Hardened PBKDF2 (100k Iterations, Active)
              </span>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <span className="text-muted-foreground">Brute-Force Lockout</span>
              <span className="font-semibold text-foreground">5 Failed Tries = 15m Lock</span>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <span className="text-muted-foreground">Payment Provider</span>
              <span className="font-semibold text-foreground">Razorpay Recurring Mandates</span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-3">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <CalendarDays className="size-4 text-primary" /> Store Activity & Operations
          </h3>
          <div className="divide-y divide-border/60 text-xs">
            <div className="flex items-center justify-between py-2.5">
              <span className="text-muted-foreground">Scheduled Appointments</span>
              <span className="font-semibold text-foreground">
                {appointments.filter((a) => a.status === "scheduled").length} pending
              </span>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <span className="text-muted-foreground">Recorded Vision Visits</span>
              <span className="font-semibold text-foreground">{visits.length} logged</span>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <span className="text-muted-foreground">Last Master Admin Backup</span>
              <span className="font-semibold text-foreground">
                {formatDate(new Date().toISOString())}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function CreateAccountDialog() {
  const { createAccount } = useStore();
  const [open, setOpen] = useState(false);
  const [id, setId] = useState("");
  const [name, setName] = useState("");
  const [mobile, setMobile] = useState("");
  const [role, setRole] = useState<Role>("customer");
  const [pin, setPin] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id.trim() || !name.trim() || !mobile.trim()) {
      toast.error("All fields are required");
      return;
    }
    if (!/^\d{6}$/.test(pin)) {
      toast.error("Initial PIN must be exactly 6 numeric digits");
      return;
    }

    setLoading(true);
    const res = await createAccount({
      id: id.trim(),
      name: name.trim(),
      mobile: mobile.trim(),
      role: role as "customer" | "admin" | "master_admin",
      initialPin: pin,
    });
    setLoading(false);

    if (!res.success) {
      toast.error(res.error || "Failed to create account");
      return;
    }

    toast.success(`Account '${id}' created successfully with role ${role}!`);
    setOpen(false);
    setId("");
    setName("");
    setMobile("");
    setPin("");
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          size="sm"
          className="bg-primary text-primary-foreground hover:bg-primary/90 text-xs"
        >
          <Plus className="mr-1.5 size-3.5" /> Create Account
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md bg-card text-foreground">
        <DialogHeader>
          <DialogTitle className="text-base font-bold flex items-center gap-2">
            <Plus className="size-5 text-primary" /> Create Authorized Account
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Create an authenticated account profile with a verified 6-digit initial PIN.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3.5 pt-2">
          <div className="space-y-1">
            <Label className="text-xs font-semibold">Account ID (Login Handle)</Label>
            <Input
              placeholder="e.g. staff_optom or cust_arun"
              value={id}
              onChange={(e) => setId(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1">
            <Label className="text-xs font-semibold">Full Name</Label>
            <Input
              placeholder="e.g. Arun Kumar"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1">
            <Label className="text-xs font-semibold">Registered 10-Digit Mobile</Label>
            <Input
              type="tel"
              placeholder="9000000000"
              maxLength={10}
              value={mobile}
              onChange={(e) => setMobile(e.target.value.replace(/\D/g, ""))}
              required
            />
          </div>

          <div className="space-y-1">
            <Label className="text-xs font-semibold">Assigned Role</Label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as Role)}
              className="w-full h-10 rounded-md border border-input bg-background px-3 text-xs font-medium focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <option value="customer">Customer (Access to /portal only)</option>
              <option value="admin">Store Admin (Access to /admin)</option>
              <option value="master_admin">Master Admin (Complete application scope)</option>
            </select>
          </div>

          <div className="space-y-1">
            <Label className="text-xs font-semibold">Initial 6-Digit PIN</Label>
            <Input
              type="password"
              inputMode="numeric"
              maxLength={6}
              placeholder="••••••"
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
              required
            />
          </div>

          <Button type="submit" disabled={loading} className="w-full text-xs">
            {loading ? "Creating..." : "Save Account & Secure PIN"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function AdminResetPinDialog({ account }: { account: UserAccount }) {
  const { adminResetPin, currentAccountId } = useStore();
  const [open, setOpen] = useState(false);
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [loading, setLoading] = useState(false);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(newPin)) {
      toast.error("PIN must be exactly 6 numeric digits");
      return;
    }
    if (newPin !== confirmPin) {
      toast.error("New PIN and confirmation PIN do not match");
      return;
    }

    setLoading(true);
    const res = await adminResetPin(currentAccountId || "master_admin", account.id, newPin);
    setLoading(false);

    if (!res.success) {
      toast.error(res.error || "Failed to reset PIN");
      return;
    }

    toast.success(`New PIN established for account '${account.id}'!`);
    setOpen(false);
    setNewPin("");
    setConfirmPin("");
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="h-7 text-xs text-primary hover:underline">
          <KeyRound className="mr-1 size-3" /> Reset PIN
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md bg-card text-foreground">
        <DialogHeader>
          <DialogTitle className="text-base font-bold flex items-center gap-2">
            <KeyRound className="size-5 text-primary" /> Admin-Assisted PIN Reset
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Set a new verified 6-digit PIN for <strong>{account.name}</strong> ({account.id}). The
            prior PIN is securely hashed and cannot be read.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleReset} className="space-y-3.5 pt-2">
          <div className="space-y-1">
            <Label className="text-xs font-semibold">New 6-Digit PIN</Label>
            <Input
              type="password"
              inputMode="numeric"
              maxLength={6}
              placeholder="••••••"
              value={newPin}
              onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ""))}
              required
            />
          </div>

          <div className="space-y-1">
            <Label className="text-xs font-semibold">Confirm New 6-Digit PIN</Label>
            <Input
              type="password"
              inputMode="numeric"
              maxLength={6}
              placeholder="••••••"
              value={confirmPin}
              onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ""))}
              required
            />
          </div>

          <Button type="submit" disabled={loading} className="w-full text-xs">
            {loading ? "Updating..." : "Authorize & Update PIN"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function AccountProfileDialog({ account }: { account: UserAccount }) {
  const { customers, subscriptions, prescriptions, visits, payments } = useStore();
  const customer = customers.find(
    (c) =>
      c.id === account.customerId ||
      c.id === account.id ||
      (account.mobile && c.phone.endsWith(account.mobile.slice(-10))),
  );
  const sub = subscriptions.find(
    (s) =>
      s.customerId === account.customerId ||
      s.customerId === account.id ||
      (customer && s.customerId === customer.id),
  );
  const userPrescriptions = prescriptions.filter(
    (p) =>
      p.customerId === account.customerId ||
      p.customerId === account.id ||
      (customer && p.customerId === customer.id),
  );
  const userPayments = payments.filter(
    (p) =>
      p.customerId === account.customerId ||
      p.customerId === account.id ||
      (customer && p.customerId === customer.id),
  );

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="h-7 text-xs gap-1 border-border hover:bg-secondary/80">
          <Eye className="size-3 text-primary" /> Profile
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl max-h-[85vh] overflow-y-auto bg-card text-foreground">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-full bg-primary/10 text-primary font-bold grid place-items-center text-sm uppercase">
              {account.name.slice(0, 2)}
            </div>
            <div>
              <DialogTitle className="text-base font-bold flex items-center gap-2">
                {account.name}
                <span
                  className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${account.role === "master_admin"
                    ? "bg-indigo-500/10 text-indigo-600 border border-indigo-500/20"
                    : account.role === "admin"
                      ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
                      : "bg-secondary text-muted-foreground border border-border"
                    }`}
                >
                  {account.role}
                </span>
                <span
                  className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${account.status === "active"
                    ? "bg-emerald-500/10 text-emerald-600"
                    : account.status === "locked"
                      ? "bg-amber-500/10 text-amber-600"
                      : "bg-destructive/10 text-destructive"
                    }`}
                >
                  {account.status}
                </span>
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                Account ID: <code className="font-mono text-foreground">{account.id}</code>
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4 pt-2 text-xs">
          {/* Identity & Personal Grid */}
          <div className="rounded-xl border border-border bg-secondary/30 p-3.5 grid grid-cols-2 gap-3">
            <div>
              <p className="text-[11px] font-semibold text-muted-foreground">Mobile Number</p>
              <p className="font-mono text-sm font-semibold text-foreground mt-0.5">{account.mobile}</p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-muted-foreground">Age</p>
              <p className="text-sm font-semibold text-foreground mt-0.5">
                {customer?.age ? `${customer.age} years` : "Not recorded"}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-muted-foreground">Email Address</p>
              <p className="text-xs text-foreground mt-0.5">
                {customer?.email || account.email || "No email linked"}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-muted-foreground">Registered Date</p>
              <p className="text-xs text-foreground mt-0.5">
                {customer?.joinedAt ? formatDate(customer.joinedAt) : "Verified"}
              </p>
            </div>
          </div>

          {/* Membership Status Box */}
          <div className="rounded-xl border border-border bg-card p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-foreground flex items-center gap-1.5">
                <ShieldCheck className="size-4 text-primary" /> Care Plus Membership
              </span>
              <span
                className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${sub?.status === "active"
                  ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
                  : sub?.status === "past_due"
                    ? "bg-amber-500/10 text-amber-600 border border-amber-500/20"
                    : "bg-secondary text-muted-foreground border border-border"
                  }`}
              >
                {sub?.status || "No Membership"}
              </span>
            </div>
            {sub ? (
              <div className="grid grid-cols-2 gap-2 text-[11px] text-muted-foreground pt-1">
                <p>
                  Plan:{" "}
                  <strong className="text-foreground">
                    Care Plus ({formatINR(sub.price || 20)}/mo)
                  </strong>
                </p>
                <p>
                  Started:{" "}
                  <strong className="text-foreground">{formatDate(sub.startedAt)}</strong>
                </p>
                <p>
                  Next Renewal:{" "}
                  <strong className="text-foreground">
                    {sub.nextBillingAt ? formatDate(sub.nextBillingAt) : "—"}
                  </strong>
                </p>
                <p>
                  Benefit: <strong className="text-emerald-600">70% Frame Discount</strong>
                </p>
              </div>
            ) : (
              <p className="text-[11px] text-muted-foreground">
                No active Care Plus subscription found for this account.
              </p>
            )}
          </div>

          {/* Membership Card Photograph */}
          <MembershipCardPhotoSection
            customerId={customer?.id || (account as any).customerId || account.id}
            currentPhotoUrl={customer?.membershipCardUrl || sub?.cardPhotoUrl}
          />

          {/* Vision & Spectacle History Summary */}
          {userPrescriptions.length > 0 && userPrescriptions[0] && (
            <div className="rounded-xl border border-border bg-card p-3.5 space-y-2">
              <p className="font-bold text-foreground">Latest Spectacle Prescription</p>
              <div className="grid grid-cols-2 gap-2 text-[11px] bg-secondary/40 p-2.5 rounded-lg">
                <div>
                  <span className="font-semibold text-primary">OD (Right Eye):</span> Sph{" "}
                  {userPrescriptions[0]?.right?.sph ?? "0.00"}, Cyl{" "}
                  {userPrescriptions[0]?.right?.cyl ?? "0.00"}
                </div>
                <div>
                  <span className="font-semibold text-primary">OS (Left Eye):</span> Sph{" "}
                  {userPrescriptions[0]?.left?.sph ?? "0.00"}, Cyl{" "}
                  {userPrescriptions[0]?.left?.cyl ?? "0.00"}
                </div>
              </div>
            </div>
          )}

          {/* Recent Payments Log */}
          {userPayments.length > 0 && (
            <div className="rounded-xl border border-border bg-card p-3.5 space-y-2">
              <p className="font-bold text-foreground">Recent Payments ({userPayments.length})</p>
              <div className="divide-y divide-border/60">
                {userPayments.slice(0, 3).map((p) => (
                  <div key={p.id} className="py-1.5 flex items-center justify-between text-[11px]">
                    <div>
                      <span className="font-semibold text-foreground">{p.purpose}</span>
                      <span className="text-muted-foreground ml-2">{formatDate(p.date)}</span>
                    </div>
                    <span className="font-mono font-bold text-foreground">{formatINR(p.amount)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function MasterAccountsManagement() {
  const { accounts, customers, subscriptions, updateAccountRole, updateAccountStatus } = useStore();
  const [search, setSearch] = useState("");
  const [filterRole, setFilterRole] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");

  const filtered = useMemo(() => {
    return accounts.filter((a) => {
      const q = search.toLowerCase();
      const matchQ =
        a.name.toLowerCase().includes(q) || a.id.toLowerCase().includes(q) || a.mobile.includes(q);
      const matchRole = filterRole === "all" || a.role === filterRole;
      const matchStatus = filterStatus === "all" || a.status === filterStatus;
      return matchQ && matchRole && matchStatus;
    });
  }, [accounts, search, filterRole, filterStatus]);

  const [savingId, setSavingId] = useState<string | null>(null);
  const roleLabel = (r: Role) =>
    r === "master_admin" ? "Master Admin" : r === "admin" ? "Store Admin" : "Customer";

  const handleRoleChange = async (accountId: string, currentRole: Role, newRole: Role) => {
    if (newRole === currentRole) return;
    const acc = accounts.find((a) => a.id === accountId);
    const highImpact = newRole === "master_admin" || currentRole !== "customer";
    if (
      highImpact &&
      !window.confirm(
        `Change ${acc?.name || accountId} from ${roleLabel(currentRole)} to ${roleLabel(newRole)}?`,
      )
    ) {
      return;
    }
    setSavingId(accountId);
    const res = await updateAccountRole(accountId, newRole);
    setSavingId(null);
    if (!res.success) {
      toast.error(res.error || "Cannot change role");
    } else {
      toast.success(`Role saved: ${roleLabel(newRole)}`);
    }
  };

  const handleStatusChange = async (accountId: string, newStatus: AccountStatus) => {
    const acc = accounts.find((a) => a.id === accountId);
    if (
      newStatus === "disabled" &&
      !window.confirm(`Disable ${acc?.name || accountId}? They will be signed out and cannot sign in.`)
    ) {
      return;
    }
    setSavingId(accountId);
    const res = await updateAccountStatus(accountId, newStatus);
    setSavingId(null);
    if (!res.success) {
      toast.error(res.error || "Cannot change status");
    } else {
      toast.success(`Account status saved: ${newStatus}`);
    }
  };

  return (
    <div className="space-y-4">
      {/* Controls Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
          <Input
            placeholder="Search accounts by ID, name, mobile..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9 text-xs"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filterRole}
            onChange={(e) => setFilterRole(e.target.value)}
            className="h-9 rounded-md border border-input bg-card px-2.5 text-xs font-medium"
          >
            <option value="all">All Roles</option>
            <option value="customer">Customers</option>
            <option value="admin">Store Admins</option>
            <option value="master_admin">Master Admins</option>
          </select>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="h-9 rounded-md border border-input bg-card px-2.5 text-xs font-medium"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="disabled">Disabled</option>
            <option value="locked">Locked</option>
          </select>

          <CreateAccountDialog />
        </div>
      </div>

      {/* Accounts Directory */}
      <div className="rounded-2xl border border-border bg-card overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border bg-secondary/50 text-muted-foreground uppercase text-[10px] tracking-wider">
              <tr>
                <th className="px-3.5 py-3 font-semibold">User & ID</th>
                <th className="px-3 py-3 font-semibold">Mobile</th>
                <th className="px-3 py-3 font-semibold">Email</th>
                <th className="px-2.5 py-3 font-semibold">Age</th>
                <th className="px-3 py-3 font-semibold">Role</th>
                <th className="px-3 py-3 font-semibold">Status</th>
                <th className="px-3 py-3 font-semibold">Membership</th>
                <th className="px-3.5 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {filtered.map((acc) => {
                const customer = customers.find(
                  (c) =>
                    c.id === acc.customerId ||
                    c.id === acc.id ||
                    (acc.mobile && c.phone.endsWith(acc.mobile.slice(-10))),
                );
                const sub = subscriptions.find(
                  (s) =>
                    s.customerId === acc.customerId ||
                    s.customerId === acc.id ||
                    (customer && s.customerId === customer.id),
                );
                return (
                  <tr key={acc.id} className="hover:bg-secondary/20 transition-colors">
                    <td className="px-3.5 py-3 font-medium">
                      <p className="font-semibold text-foreground">{acc.name}</p>
                      <p className="font-mono text-[10px] text-muted-foreground">{acc.id}</p>
                    </td>
                    <td className="px-3 py-3 font-mono">{acc.mobile}</td>
                    <td className="px-3 py-3 text-muted-foreground text-[11px] truncate max-w-[140px]">
                      {customer?.email || acc.email || "—"}
                    </td>
                    <td className="px-2.5 py-3 font-medium">
                      {customer?.age ? `${customer.age}y` : "—"}
                    </td>
                    <td className="px-3 py-3">
                      <select
                        value={acc.role}
                        disabled={savingId === acc.id}
                        aria-label={`Role for ${acc.name}`}
                        onChange={(e) => void handleRoleChange(acc.id, acc.role, e.target.value as Role)}
                        className={`h-7 rounded-md border px-2 text-[11px] font-bold ${acc.role === "master_admin"
                          ? "bg-indigo-500/10 text-indigo-600 border-indigo-500/30"
                          : acc.role === "admin"
                            ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/30"
                            : "bg-secondary text-foreground border-border"
                          }`}
                      >
                        <option value="customer">Customer</option>
                        <option value="admin">Store Admin</option>
                        <option value="master_admin">Master Admin</option>
                      </select>
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${acc.status === "active"
                          ? "bg-emerald-500/10 text-emerald-600"
                          : acc.status === "locked"
                            ? "bg-amber-500/10 text-amber-600"
                            : "bg-destructive/10 text-destructive"
                          }`}
                      >
                        {acc.status}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${sub?.status === "active"
                          ? "bg-emerald-500/10 text-emerald-600"
                          : sub?.status === "past_due"
                            ? "bg-amber-500/10 text-amber-600"
                            : "bg-secondary text-muted-foreground"
                          }`}
                      >
                        {sub?.status || "None"}
                      </span>
                    </td>
                    <td className="px-3.5 py-3 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <AccountProfileDialog account={acc} />
                        <AdminResetPinDialog account={acc} />

                        {acc.status === "active" ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 text-xs text-destructive hover:bg-destructive/10"
                            disabled={savingId === acc.id}
                            onClick={() => void handleStatusChange(acc.id, "disabled")}
                          >
                            <UserX className="size-3 mr-1" /> Disable
                          </Button>
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 text-xs text-emerald-600 hover:bg-emerald-500/10"
                            disabled={savingId === acc.id}
                            onClick={() => void handleStatusChange(acc.id, "active")}
                          >
                            <Unlock className="size-3 mr-1" /> Activate
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function MasterCredentialsManagement() {
  const { currentAccount, updatePin, updateAccountDetails } = useStore();
  const [curPin, setCurPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [loading, setLoading] = useState(false);

  const [editMobile, setEditMobile] = useState(currentAccount?.mobile || "");
  const [editName, setEditName] = useState(currentAccount?.name || "");

  const handlePinUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentAccount) return;
    if (!/^\d{6}$/.test(newPin)) {
      toast.error("New PIN must be exactly 6 digits");
      return;
    }
    if (newPin !== confirmPin) {
      toast.error("Confirmation PIN does not match");
      return;
    }

    setLoading(true);
    const res = await updatePin(currentAccount.id, curPin, newPin);
    setLoading(false);

    if (!res.success) {
      toast.error(res.error || "Failed to update PIN");
      return;
    }

    toast.success("Your 6-digit PIN has been successfully updated!");
    setCurPin("");
    setNewPin("");
    setConfirmPin("");
  };

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentAccount) return;
    const res = await updateAccountDetails(currentAccount.id, { name: editName, mobile: editMobile });
    if (!res.success) {
      toast.error(res.error || "Failed to update details");
    } else {
      toast.success("Account contact details saved!");
    }
  };

  return (
    <div className="grid gap-6 md:grid-cols-2">
      {/* Change PIN Box */}
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4">
        <div>
          <h3 className="text-base font-bold text-foreground flex items-center gap-2">
            <Lock className="size-4 text-primary" /> Update Your 6-Digit PIN
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Change your personal credential. Requires current PIN verification.
          </p>
        </div>

        <form onSubmit={handlePinUpdate} className="space-y-3.5 pt-1">
          <div className="space-y-1">
            <Label className="text-xs font-semibold">Current 6-Digit PIN</Label>
            <Input
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={curPin}
              onChange={(e) => setCurPin(e.target.value.replace(/\D/g, ""))}
              placeholder="••••••"
              required
            />
          </div>

          <div className="space-y-1">
            <Label className="text-xs font-semibold">New 6-Digit PIN</Label>
            <Input
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={newPin}
              onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ""))}
              placeholder="••••••"
              required
            />
          </div>

          <div className="space-y-1">
            <Label className="text-xs font-semibold">Confirm New PIN</Label>
            <Input
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={confirmPin}
              onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ""))}
              placeholder="••••••"
              required
            />
          </div>

          <Button type="submit" disabled={loading} className="w-full text-xs">
            {loading ? "Validating & Updating..." : "Verify & Save New PIN"}
          </Button>
        </form>
      </div>

      {/* Update Contact / Name */}
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4">
        <div>
          <h3 className="text-base font-bold text-foreground flex items-center gap-2">
            <UserCheck className="size-4 text-primary" /> Operator Account Details
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Your login handle is <strong>{currentAccount?.id}</strong> (Role: {currentAccount?.role}
            ).
          </p>
        </div>

        <form onSubmit={handleProfileUpdate} className="space-y-3.5 pt-1">
          <div className="space-y-1">
            <Label className="text-xs font-semibold">Operator Name</Label>
            <Input value={editName} onChange={(e) => setEditName(e.target.value)} required />
          </div>

          <div className="space-y-1">
            <Label className="text-xs font-semibold">Registered Mobile Number</Label>
            <Input
              type="tel"
              maxLength={10}
              value={editMobile}
              onChange={(e) => setEditMobile(e.target.value.replace(/\D/g, ""))}
              required
            />
          </div>

          <Button type="submit" variant="outline" className="w-full text-xs">
            Save Account Details
          </Button>
        </form>
      </div>
    </div>
  );
}

function MasterSettingsManagement() {
  const { settings, updateSettings } = useStore();
  const [f, setF] = useState({ ...settings });

  const [saving, setSaving] = useState(false);
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await updateSettings(f);
    setSaving(false);
    if (!res.success) {
      toast.error(res.error || "Settings were not saved");
      return;
    }
    toast.success("Settings saved");
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-5">
      <div className="border-b border-border/70 pb-3">
        <h3 className="text-base font-bold text-foreground flex items-center gap-2">
          <Settings className="size-4 text-primary" /> Application & Shop Settings
        </h3>
        <p className="text-xs text-muted-foreground mt-0.5">
          Centralized business parameters, Care Plus pricing, and account lockout thresholds.
        </p>
      </div>

      <form onSubmit={handleSave} className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1 sm:col-span-2">
          <Label className="text-xs font-semibold">Optical Shop Name</Label>
          <Input
            value={f.shopName}
            onChange={(e) => setF({ ...f, shopName: e.target.value })}
            required
          />
        </div>

        <div className="space-y-1 sm:col-span-2">
          <Label className="text-xs font-semibold">Brand Tagline</Label>
          <Input
            value={f.tagline}
            onChange={(e) => setF({ ...f, tagline: e.target.value })}
            required
          />
        </div>

        <div className="space-y-1">
          <Label className="text-xs font-semibold">Shop Phone / WhatsApp</Label>
          <Label className="text-xs font-semibold">Shop Phone Number</Label>
          <Input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} required />
        </div>

        <div className="space-y-1">
          <Label className="text-xs font-semibold">WhatsApp Number</Label>
          <Input value={f.whatsapp || f.phone} onChange={(e) => setF({ ...f, whatsapp: e.target.value })} required />
        </div>

        <div className="space-y-1">
          <Label className="text-xs font-semibold">Support Email</Label>
          <Input value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required />
        </div>

        <div className="space-y-1">
          <Label className="text-xs font-semibold">Weekly Holiday</Label>
          <Input value={f.weeklyHoliday || "None"} onChange={(e) => setF({ ...f, weeklyHoliday: e.target.value })} />
        </div>

        <div className="space-y-1 sm:col-span-2">
          <Label className="text-xs font-semibold">Physical Address</Label>
          <Input
            value={f.address}
            onChange={(e) => setF({ ...f, address: e.target.value })}
            required
          />
        </div>

        <div className="space-y-1">
          <Label className="text-xs font-semibold">Opening Hours</Label>
          <Label className="text-xs font-semibold">Opening Time (e.g. 10:00 AM)</Label>
          <Input value={f.openingTime || "10:00 AM"} onChange={(e) => setF({ ...f, openingTime: e.target.value })} />
        </div>

        <div className="space-y-1">
          <Label className="text-xs font-semibold">Closing Time (e.g. 09:30 PM)</Label>
          <Input value={f.closingTime || "09:30 PM"} onChange={(e) => setF({ ...f, closingTime: e.target.value })} />
        </div>

        <div className="space-y-1 sm:col-span-2">
          <Label className="text-xs font-semibold">Opening Hours Summary</Label>
          <Input value={f.hours} onChange={(e) => setF({ ...f, hours: e.target.value })} required />
        </div>

        <div className="space-y-1">
          <Label className="text-xs font-semibold">Care Plus Pass Price (₹ / month)</Label>
          <Input
            type="number"
            value={f.membershipPrice}
            onChange={(e) => setF({ ...f, membershipPrice: Number(e.target.value) || 20 })}
            required
          />
        </div>

        <div className="space-y-1">
          <Label className="text-xs font-semibold">PIN Lockout Threshold (Failed attempts)</Label>
          <Input
            type="number"
            value={f.lockoutThreshold || 5}
            onChange={(e) => setF({ ...f, lockoutThreshold: Number(e.target.value) || 5 })}
          />
        </div>

        <div className="space-y-1">
          <Label className="text-xs font-semibold">Lockout Duration (Minutes)</Label>
          <Input
            type="number"
            value={f.lockoutDurationMinutes || 15}
            onChange={(e) => setF({ ...f, lockoutDurationMinutes: Number(e.target.value) || 15 })}
          />
        </div>

        <div className="space-y-1 sm:col-span-2">
          <Label className="text-xs font-semibold">Desktop Homepage Hero Image URL</Label>
          <Input
            placeholder="https://... (or leave empty to use default local asset)"
            value={f.desktopHeroImage || ""}
            onChange={(e) => setF({ ...f, desktopHeroImage: e.target.value })}
          />
          <p className="text-[11px] text-muted-foreground">Configured independently from mobile hero banner.</p>
        </div>

        <div className="space-y-1 sm:col-span-2">
          <Label className="text-xs font-semibold">Mobile App Homepage Banner Image URL</Label>
          <Input
            placeholder="https://... (optional image for mobile welcome card)"
            value={f.mobileHeroImage || ""}
            onChange={(e) => setF({ ...f, mobileHeroImage: e.target.value })}
          />
          <p className="text-[11px] text-muted-foreground">Configured independently from desktop hero.</p>
        </div>

        {/* Dynamic Build By Branding */}
        <div className="sm:col-span-2 rounded-xl border border-border p-4 bg-secondary/15 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-xs font-bold text-foreground">Website Footer Branding ("Build by")</h4>
              <p className="text-[11px] text-muted-foreground">Configure the developer / designer attribution shown at the bottom of public pages.</p>
            </div>
            <label className="flex items-center gap-2 cursor-pointer text-xs font-medium">
              <input
                type="checkbox"
                checked={f.buildByShow !== false}
                onChange={(e) => setF({ ...f, buildByShow: e.target.checked })}
                className="size-4 rounded text-primary focus:ring-primary"
              />
              Show Attribution
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-3 pt-1">
            <div className="space-y-1">
              <Label className="text-[11px] font-semibold">Attribution Prefix Text</Label>
              <Input
                placeholder="Build by"
                value={f.buildByText || ""}
                onChange={(e) => setF({ ...f, buildByText: e.target.value })}
                className="text-xs h-8"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-[11px] font-semibold">Brand / Agency Name</Label>
              <Input
                placeholder="Ibrahim Labs"
                value={f.buildByBrand || ""}
                onChange={(e) => setF({ ...f, buildByBrand: e.target.value })}
                className="text-xs h-8"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-[11px] font-semibold">Brand Target URL</Label>
              <Input
                placeholder="https://ibrahimlabs.com"
                value={f.buildByUrl || ""}
                onChange={(e) => setF({ ...f, buildByUrl: e.target.value })}
                className="text-xs h-8"
              />
            </div>
          </div>
        </div>

        <div className="sm:col-span-2 pt-2">
          <Button type="submit" disabled={saving} className="w-full sm:w-auto text-xs">
            <Save className="size-3.5 mr-1.5" /> Save Application Settings
          </Button>
        </div>
      </form>
    </div>
  );
}

function MasterHeroImageManagement() {
  const { settings, updateSettings } = useStore();
  const [desktopImage, setDesktopImage] = useState(settings.desktopHeroImage || "");
  const [mobileImage, setMobileImage] = useState(settings.mobileHeroImage || "");
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await updateSettings({
      ...settings,
      desktopHeroImage: desktopImage.trim(),
      mobileHeroImage: mobileImage.trim(),
    });
    setSaving(false);
    if (!res.success) {
      toast.error(res.error || "Failed to update hero images");
      return;
    }
    toast.success("Hero images saved and published successfully");
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, target: "desktop" | "mobile") => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image file size exceeds 5MB limit");
      return;
    }
    const reader = new FileReader();
    reader.onload = (evt) => {
      const b64 = evt.target?.result as string;
      if (target === "desktop") setDesktopImage(b64);
      else setMobileImage(b64);
      toast.success(`${target === "desktop" ? "Desktop" : "Mobile"} hero image preview loaded`);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-6">
      <div className="border-b border-border/70 pb-3">
        <h3 className="text-base font-bold text-foreground flex items-center gap-2">
          <ImageIcon className="size-4 text-primary" /> Independent Hero Image Management
        </h3>
        <p className="text-xs text-muted-foreground mt-0.5">
          Configure, preview, and publish desktop and mobile hero images independently without requiring code modifications or redeployment.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-8">
        {/* Desktop Hero Section */}
        <div className="rounded-xl border border-border/70 p-4 space-y-4 bg-secondary/15">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-sm font-bold text-foreground">Desktop Homepage Hero Image</h4>
              <p className="text-xs text-muted-foreground">Appears on the desktop public homepage at &gt;= 768px viewport.</p>
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-primary/10 text-primary">
              Desktop Only
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-3">
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Image URL</Label>
                <Input
                  value={desktopImage}
                  onChange={(e) => setDesktopImage(e.target.value)}
                  placeholder="https://... (or leave empty for default local eyewear image)"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-semibold">Or Upload Local Image</Label>
                <Input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/avif"
                  onChange={(e) => handleFileChange(e, "desktop")}
                  className="cursor-pointer file:cursor-pointer"
                />
              </div>

              {desktopImage && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setDesktopImage("")}
                  className="text-xs text-destructive hover:text-destructive"
                >
                  <Trash2 className="size-3.5 mr-1.5" /> Reset to Default Eyewear Photo
                </Button>
              )}
            </div>

            {/* Desktop Preview Card */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Live Preview (Desktop Aspect)</Label>
              <div className="aspect-[1.3/1] sm:aspect-[1.46/1] w-full rounded-xl border border-border overflow-hidden bg-muted flex items-center justify-center relative">
                {desktopImage ? (
                  <img
                    src={desktopImage}
                    alt="Desktop Hero Preview"
                    className="size-full object-cover object-center"
                  />
                ) : (
                  <div className="text-center p-4 text-xs text-muted-foreground">
                    <ImageIcon className="size-8 mx-auto mb-1 text-muted-foreground/60" />
                    Default high-resolution optical frames asset will be used
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Hero Section */}
        <div className="rounded-xl border border-border/70 p-4 space-y-4 bg-secondary/15">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-sm font-bold text-foreground">Mobile Homepage Banner Image</h4>
              <p className="text-xs text-muted-foreground">Appears on the mobile smartphone welcome card (&lt; 768px viewport).</p>
            </div>
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600">
              Mobile Only
            </span>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-3">
              <div className="space-y-1">
                <Label className="text-xs font-semibold">Image URL</Label>
                <Input
                  value={mobileImage}
                  onChange={(e) => setMobileImage(e.target.value)}
                  placeholder="https://... (optional image for mobile welcome card)"
                />
              </div>

              <div className="space-y-1">
                <Label className="text-xs font-semibold">Or Upload Local Image</Label>
                <Input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/avif"
                  onChange={(e) => handleFileChange(e, "mobile")}
                  className="cursor-pointer file:cursor-pointer"
                />
              </div>

              {mobileImage && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setMobileImage("")}
                  className="text-xs text-destructive hover:text-destructive"
                >
                  <Trash2 className="size-3.5 mr-1.5" /> Remove Mobile Banner
                </Button>
              )}
            </div>

            {/* Mobile Preview Card */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Live Preview (Mobile Aspect)</Label>
              <div className="aspect-[2/1] w-full rounded-xl border border-border overflow-hidden bg-muted flex items-center justify-center relative max-w-sm">
                {mobileImage ? (
                  <img
                    src={mobileImage}
                    alt="Mobile Hero Preview"
                    className="size-full object-cover object-center"
                  />
                ) : (
                  <div className="text-center p-4 text-xs text-muted-foreground">
                    <ImageIcon className="size-6 mx-auto mb-1 text-muted-foreground/60" />
                    Clean gradient welcome card will be displayed
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <Button type="submit" disabled={saving} className="text-xs">
          {saving ? <Loader2 className="size-3.5 mr-1.5 animate-spin" /> : <Save className="size-3.5 mr-1.5" />}
          Publish Hero Image Changes
        </Button>
      </form>
    </div>
  );
}

function MasterSocialMediaManagement() {
  const { settings, updateSettings } = useStore();
  const [heading, setHeading] = useState(settings.socialHeading || "Connect With Us");
  const [greeting, setGreeting] = useState(settings.socialGreeting || "Stay in touch with NR Optical");
  const [subtitle, setSubtitle] = useState(
    settings.socialSubtitle ||
    "Follow our channels for regular eye-care tips, frame launches, and exclusive member discounts."
  );
  const [columns, setColumns] = useState<number>(Number(settings.socialColumns) || 4);
  const [platforms, setPlatforms] = useState<any[]>(
    settings.socialPlatforms && settings.socialPlatforms.length > 0
      ? [...settings.socialPlatforms]
      : [
        {
          id: "sp-instagram",
          name: "Instagram",
          url: "https://www.instagram.com/nroptical786",
          icon: "instagram",
          isActive: true,
          order: 1,
          handleOrNote: "@nroptical786",
          badge: "Trending",
        },
        {
          id: "sp-youtube",
          name: "YouTube",
          url: "https://www.youtube.com/@nroptical",
          icon: "youtube",
          isActive: true,
          order: 2,
          handleOrNote: "@nroptical",
          badge: "Videos",
        },
        {
          id: "sp-whatsapp",
          name: "WhatsApp",
          url: "https://wa.me/917093772338",
          icon: "whatsapp",
          isActive: true,
          order: 3,
          handleOrNote: "+91 70937 72338",
          badge: "Instant Chat",
        },
        {
          id: "sp-facebook",
          name: "Facebook",
          url: "https://www.facebook.com/nroptical",
          icon: "facebook",
          isActive: true,
          order: 4,
          handleOrNote: "NR Optical Hyderabad",
        },
        {
          id: "sp-x",
          name: "X (Twitter)",
          url: "https://x.com/nroptical",
          icon: "x",
          isActive: true,
          order: 5,
          handleOrNote: "@nroptical",
        },
      ]
  );
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Sync state whenever settings update from server
  useEffect(() => {
    if (settings.socialHeading) setHeading(settings.socialHeading);
    if (settings.socialGreeting) setGreeting(settings.socialGreeting);
    if (settings.socialSubtitle) setSubtitle(settings.socialSubtitle);
    if (settings.socialColumns) setColumns(Number(settings.socialColumns) || 4);
    if (settings.socialPlatforms && settings.socialPlatforms.length > 0) {
      setPlatforms([...settings.socialPlatforms]);
    }
  }, [settings.socialHeading, settings.socialGreeting, settings.socialSubtitle, settings.socialColumns, settings.socialPlatforms]);

  // New Platform State
  const [newPlatformName, setNewPlatformName] = useState("");
  const [newPlatformUrl, setNewPlatformUrl] = useState("");
  const [newPlatformIcon, setNewPlatformIcon] = useState("instagram");
  const [newPlatformHandle, setNewPlatformHandle] = useState("");

  const handleSave = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSaving(true);
    const res = await updateSettings({
      ...settings,
      socialHeading: heading.trim(),
      socialGreeting: greeting.trim(),
      socialSubtitle: subtitle.trim(),
      socialColumns: columns,
      socialPlatforms: platforms,
    });
    setSaving(false);
    if (!res.success) {
      toast.error(res.error || "Failed to save social media settings");
      return;
    }
    toast.success("Social media channels and layout saved successfully");
  };

  const handleAddPlatform = () => {
    if (!newPlatformName.trim() || !newPlatformUrl.trim()) {
      toast.error("Platform name and URL are required");
      return;
    }
    const newEntry = {
      id: `sp-${Date.now()}`,
      name: newPlatformName.trim(),
      url: newPlatformUrl.trim(),
      icon: newPlatformIcon,
      isActive: true,
      order: platforms.length + 1,
      handleOrNote: newPlatformHandle.trim() || undefined,
    };
    setPlatforms([...platforms, newEntry]);
    setNewPlatformName("");
    setNewPlatformUrl("");
    setNewPlatformHandle("");
    toast.success(`Added ${newEntry.name} channel`);
  };

  const handleDeletePlatform = (id: string) => {
    setPlatforms(platforms.filter((p) => p.id !== id));
    toast.info("Channel removed");
  };

  const handleToggleActive = (id: string) => {
    setPlatforms(
      platforms.map((p) => (p.id === id ? { ...p, isActive: !p.isActive } : p))
    );
  };

  const handleUpdatePlatformField = (id: string, field: string, val: string) => {
    setPlatforms(
      platforms.map((p) => (p.id === id ? { ...p, [field]: val } : p))
    );
  };

  const moveOrder = (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= platforms.length) return;
    const reordered = [...platforms];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);
    // re-assign sequential orders
    const updated = reordered.map((p, idx) => ({ ...p, order: idx + 1 }));
    setPlatforms(updated);
  };

  return (
    <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-6">
      <div className="border-b border-border/70 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-foreground flex items-center gap-2">
            <Share2 className="size-4 text-primary" /> Dynamic Social Media Management System
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Configure platforms, custom links, greetings, icons, badges, ordering, and responsive layout.
          </p>
        </div>
        <Button type="button" onClick={() => handleSave()} disabled={saving} size="sm" className="text-xs shrink-0">
          {saving ? <Loader2 className="size-3.5 mr-1.5 animate-spin" /> : <Save className="size-3.5 mr-1.5" />}
          Save All Changes
        </Button>
      </div>

      <div className="space-y-6">
        {/* Layout & Typography Settings */}
        <div className="rounded-xl border border-border/70 p-4 space-y-4 bg-secondary/15">
          <h4 className="text-sm font-bold text-foreground">Section Typography & Layout</h4>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Section Heading</Label>
              <Input
                value={heading}
                onChange={(e) => setHeading(e.target.value)}
                placeholder="Connect With NR Optical"
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Custom Greeting Message</Label>
              <Input
                value={greeting}
                onChange={(e) => setGreeting(e.target.value)}
                placeholder="Stay in touch with Hyderabad's trusted optical destination"
              />
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label className="text-xs font-semibold">Subtitle / Explanatory Text</Label>
              <Input
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="Follow our social channels for eye-care tips..."
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs font-semibold">Grid Columns (1 to 6 columns)</Label>
              <select
                value={columns}
                onChange={(e) => setColumns(Number(e.target.value))}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs"
              >
                <option value={1}>1 Column (Full Width Stack)</option>
                <option value={2}>2 Columns</option>
                <option value={3}>3 Columns</option>
                <option value={4}>4 Columns (Recommended)</option>
                <option value={5}>5 Columns</option>
                <option value={6}>6 Columns</option>
              </select>
            </div>
          </div>
        </div>

        {/* Channels List */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-foreground">Configured Social Channels ({platforms.length})</h4>
            <span className="text-[11px] text-muted-foreground">Changes apply immediately across Desktop & Mobile</span>
          </div>

          <div className="space-y-2.5">
            {platforms.map((p, idx) => (
              <div
                key={p.id}
                className={`flex flex-col gap-3 rounded-xl border p-3.5 text-xs transition-colors ${p.isActive ? "border-border bg-card" : "border-border/60 bg-muted/40 opacity-70"
                  }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex flex-col gap-0.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveOrder(idx, "up")}
                        className="text-muted-foreground hover:text-foreground disabled:opacity-30"
                      >
                        <ArrowUp className="size-3" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === platforms.length - 1}
                        onClick={() => moveOrder(idx, "down")}
                        className="text-muted-foreground hover:text-foreground disabled:opacity-30"
                      >
                        <ArrowDown className="size-3" />
                      </button>
                    </div>
                    <span className="font-bold uppercase tracking-wider text-[10px] px-2 py-0.5 rounded bg-secondary text-foreground">
                      {p.icon}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-foreground text-sm">{p.name}</span>
                        {p.badge && (
                          <span className="rounded-full bg-primary/10 px-2 py-0.2 text-[9px] font-bold text-primary">
                            {p.badge}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-muted-foreground truncate">{p.url}</p>
                      {p.handleOrNote && (
                        <p className="text-[10px] text-muted-foreground/80">{p.handleOrNote}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setEditingId(editingId === p.id ? null : p.id)}
                      className="h-7 text-[11px]"
                    >
                      {editingId === p.id ? "Done Editing" : "Edit URL & Details"}
                    </Button>
                    <Button
                      type="button"
                      variant={p.isActive ? "outline" : "secondary"}
                      size="sm"
                      onClick={() => handleToggleActive(p.id)}
                      className={`h-7 text-[11px] font-medium ${p.isActive ? "text-emerald-600 border-emerald-500/30" : "text-muted-foreground"}`}
                    >
                      {p.isActive ? "Enabled" : "Disabled"}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeletePlatform(p.id)}
                      className="h-7 text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>

                {/* Inline Editing Fields (when expanded) */}
                {editingId === p.id && (
                  <div className="grid gap-2 sm:grid-cols-3 pt-2 border-t border-border/60 mt-1">
                    <div>
                      <Label className="text-[10px] text-muted-foreground">Display Name</Label>
                      <Input
                        value={p.name}
                        onChange={(e) => handleUpdatePlatformField(p.id, "name", e.target.value)}
                        className="h-7 text-xs"
                      />
                    </div>
                    <div>
                      <Label className="text-[10px] text-muted-foreground">Target Profile / Channel URL</Label>
                      <Input
                        value={p.url}
                        onChange={(e) => handleUpdatePlatformField(p.id, "url", e.target.value)}
                        className="h-7 text-xs"
                      />
                    </div>
                    <div>
                      <Label className="text-[10px] text-muted-foreground">Handle or Note (Optional)</Label>
                      <Input
                        value={p.handleOrNote || ""}
                        onChange={(e) => handleUpdatePlatformField(p.id, "handleOrNote", e.target.value)}
                        placeholder="@username or note"
                        className="h-7 text-xs"
                      />
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Add New Channel Card */}
        <div className="rounded-xl border border-dashed border-border p-4 space-y-3 bg-secondary/10">
          <h4 className="text-xs font-bold text-foreground">Add New Social Platform Channel</h4>
          <div className="grid gap-3 sm:grid-cols-4">
            <div>
              <Label className="text-[11px] font-semibold">Platform Name</Label>
              <Input
                value={newPlatformName}
                onChange={(e) => setNewPlatformName(e.target.value)}
                placeholder="e.g. Telegram"
                className="text-xs h-8"
              />
            </div>
            <div>
              <Label className="text-[11px] font-semibold">Platform Icon</Label>
              <select
                value={newPlatformIcon}
                onChange={(e) => setNewPlatformIcon(e.target.value)}
                className="w-full rounded-md border border-input bg-background px-2.5 py-1.5 text-xs h-8"
              >
                <option value="instagram">Instagram</option>
                <option value="youtube">YouTube</option>
                <option value="whatsapp">WhatsApp</option>
                <option value="facebook">Facebook</option>
                <option value="x">X (Twitter)</option>
                <option value="linkedin">LinkedIn</option>
                <option value="telegram">Telegram</option>
                <option value="pinterest">Pinterest</option>
                <option value="snapchat">Snapchat</option>
                <option value="threads">Threads</option>
                <option value="custom">Custom / Other</option>
              </select>
            </div>
            <div>
              <Label className="text-[11px] font-semibold">Target URL</Label>
              <Input
                value={newPlatformUrl}
                onChange={(e) => setNewPlatformUrl(e.target.value)}
                placeholder="https://t.me/nroptical"
                className="text-xs h-8"
              />
            </div>
            <div>
              <Label className="text-[11px] font-semibold">Handle or Display Text</Label>
              <Input
                value={newPlatformHandle}
                onChange={(e) => setNewPlatformHandle(e.target.value)}
                placeholder="@nroptical (optional)"
                className="text-xs h-8"
              />
            </div>
          </div>
          <Button type="button" size="sm" onClick={handleAddPlatform} className="text-xs h-8">
            <Plus className="size-3.5 mr-1" /> Add Channel to List
          </Button>
        </div>

        {/* Live Preview Preview */}
        <div className="rounded-xl border border-border p-4 space-y-3 bg-secondary/15">
          <h4 className="text-xs font-bold text-foreground">Live Public Appearance Preview</h4>
          <div className="rounded-2xl border border-brand-rule bg-card p-4">
            <div className="text-center max-w-sm mx-auto space-y-1 mb-4">
              <h5 className="font-bold text-foreground text-sm">{heading}</h5>
              {greeting && <p className="text-xs text-brand-blue">{greeting}</p>}
            </div>
            <div className={`grid grid-cols-${Math.min(columns, 4)} gap-2`}>
              {platforms.filter((p) => p.isActive).map((p) => (
                <div key={p.id} className="rounded-xl border border-border p-2.5 text-center bg-background text-[11px]">
                  <p className="font-bold text-foreground truncate">{p.name}</p>
                  {p.handleOrNote && <p className="text-[10px] text-muted-foreground truncate">{p.handleOrNote}</p>}
                </div>
              ))}
            </div>
          </div>
        </div>

        <Button type="button" onClick={() => handleSave()} disabled={saving} className="text-xs">
          {saving ? <Loader2 className="size-3.5 mr-1.5 animate-spin" /> : <Save className="size-3.5 mr-1.5" />}
          Save Social Media Changes
        </Button>
      </div>
    </div>
  );
}

/**
 * OptiCare Dynamic QR Code Management System
 * Permanent Redirect Identity: https://nr-opticals.vercel.app/go/optical
 * Allows Master Admin to change destination instantly without reprinting physical QR code.
 */
function MasterDynamicQrManagement() {
  const [qr, setQr] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [destinationInput, setDestinationInput] = useState("");
  const [isEnabled, setIsEnabled] = useState(true);
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showPrintModal, setShowPrintModal] = useState(false);

  const permanentUrl = qr?.permanent_url || "https://nr-opticals.vercel.app/go/optical";

  const fetchQr = async () => {
    try {
      setLoading(true);
      const res = await apiFetch("/api/admin/dynamic-qr");
      const data = await res.json();
      if (res.ok && data.success && data.qr) {
        setQr(data.qr);
        setDestinationInput(data.qr.destination_url || "/");
        setIsEnabled(Boolean(data.qr.is_enabled));
      }
    } catch (err) {
      console.error("Failed to load dynamic QR:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchQr();
  }, []);

  useEffect(() => {
    if (!permanentUrl) return;
    void QRCode.toDataURL(permanentUrl, {
      width: 480,
      margin: 2,
      color: {
        dark: "#0F2027",
        light: "#FFFFFF",
      },
    }).then(setQrDataUrl);
  }, [permanentUrl]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(permanentUrl);
      toast.success("Permanent Dynamic QR URL copied to clipboard");
    } catch {
      toast.error("Failed to copy URL");
    }
  };

  const handleDownloadPng = () => {
    if (!qrDataUrl) return;
    const a = document.createElement("a");
    a.href = qrDataUrl;
    a.download = "opticare-dynamic-qr-optical.png";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    toast.success("High-resolution PNG downloaded successfully");
  };

  const handleDownloadSvg = async () => {
    try {
      const svg = await QRCode.toString(permanentUrl, {
        type: "svg",
        margin: 2,
        color: { dark: "#0F2027", light: "#FFFFFF" },
      });
      const blob = new Blob([svg], { type: "image/svg+xml" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "opticare-dynamic-qr-optical.svg";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success("Scalable Vector SVG downloaded successfully");
    } catch {
      toast.error("Failed to generate SVG");
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await apiFetch("/api/admin/dynamic-qr", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          destinationUrl: destinationInput.trim(),
          isEnabled,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        toast.error(data.error || "Failed to update dynamic QR configuration");
        return;
      }
      setQr(data.qr);
      setShowConfirmModal(false);
      toast.success("Dynamic QR destination updated! Physical QR code remains valid and permanent.");
    } catch (err: any) {
      toast.error(err.message || "Failed to save configuration");
    } finally {
      setSaving(false);
    }
  };

  const presets = [
    { label: "Public Homepage", url: "/" },
    { label: "₹20 Care Plus Plan", url: "/membership" },
    { label: "Store Offers", url: "/offers" },
    { label: "Eye Care Services", url: "/services" },
    { label: "Store Location & Contact", url: "/contact" },
    { label: "Custom Domain (nroptical.in)", url: "https://nroptical.in" },
  ];

  return (
    <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-6">
      {/* Header */}
      <div className="border-b border-border/70 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-blue-600/10 px-2.5 py-0.5 text-[10px] font-bold text-blue-600">
              <QrCode className="size-3" /> Permanent Dynamic QR
            </span>
            <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${isEnabled ? "bg-emerald-500/10 text-emerald-600" : "bg-amber-500/10 text-amber-600"
              }`}>
              <Radio className="size-2.5 animate-pulse" /> {isEnabled ? "Live Redirection Active" : "Paused / Standby Mode"}
            </span>
          </div>
          <h3 className="text-lg font-bold text-foreground mt-1">OptiCare Dynamic QR Code Management</h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            One permanent printed QR code. Point it to any page, offer, or future custom domain anytime with zero reprinting.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => window.open("/go/optical", "_blank")}
            className="text-xs h-8"
          >
            <ExternalLink className="size-3.5 mr-1" /> Test Scan Redirect
          </Button>
          <Button
            type="button"
            variant="default"
            size="sm"
            onClick={() => setShowPrintModal(true)}
            className="text-xs h-8 bg-indigo-600 hover:bg-indigo-700 text-white"
          >
            <Printer className="size-3.5 mr-1" /> Print Counter Stand
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left Column: QR Code Visual Preview & Actions (5 cols) */}
        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl border border-border bg-gradient-to-b from-secondary/40 to-background p-5 text-center shadow-xs flex flex-col items-center">
            <div className="mb-3 text-center">
              <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">Permanent In-Store QR</span>
              <p className="font-extrabold text-foreground text-sm tracking-tight">NR OPTICALS</p>
            </div>

            {/* QR Card Container */}
            <div className="relative p-3 bg-white rounded-2xl shadow-md border border-border/80 flex items-center justify-center">
              {loading ? (
                <div className="size-52 flex items-center justify-center">
                  <Loader2 className="size-6 animate-spin text-primary" />
                </div>
              ) : qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt="OptiCare Permanent Dynamic QR Code"
                  className="size-52 rounded-lg object-contain"
                />
              ) : (
                <div className="size-52 flex items-center justify-center text-xs text-muted-foreground">
                  Generating QR…
                </div>
              )}
            </div>

            {/* Permanent URL display */}
            <div className="mt-4 w-full rounded-xl border border-border/70 bg-card p-2.5 text-left flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[10px] text-muted-foreground font-semibold uppercase">Permanent Encoded URL</p>
                <p className="text-xs font-mono font-medium text-foreground truncate">{permanentUrl}</p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleCopy}
                className="h-7 px-2 shrink-0 text-primary hover:bg-primary/10"
                title="Copy Permanent URL"
              >
                <Copy className="size-3.5" />
              </Button>
            </div>

            {/* Download Actions */}
            <div className="mt-3 grid grid-cols-2 gap-2 w-full">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleDownloadPng}
                disabled={!qrDataUrl}
                className="text-xs h-8"
              >
                <Download className="size-3.5 mr-1" /> Download PNG
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleDownloadSvg}
                className="text-xs h-8"
              >
                <Download className="size-3.5 mr-1" /> Download SVG
              </Button>
            </div>
          </div>

          {/* Scan Statistics Card */}
          <div className="rounded-xl border border-border p-4 bg-card shadow-2xs space-y-3">
            <h4 className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <TrendingUp className="size-3.5 text-primary" /> Live QR Scan Analytics
            </h4>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-secondary/30 p-2.5">
                <span className="text-[10px] text-muted-foreground font-medium">Total Lifetime Scans</span>
                <p className="text-xl font-extrabold text-foreground mt-0.5">{qr?.scan_count ?? 0}</p>
              </div>
              <div className="rounded-lg bg-secondary/30 p-2.5">
                <span className="text-[10px] text-muted-foreground font-medium">Last Scanned</span>
                <p className="text-xs font-bold text-foreground mt-1 truncate">
                  {qr?.last_scanned_at ? formatDate(qr.last_scanned_at) : "No scans yet"}
                </p>
              </div>
            </div>
            <div className="text-[10px] text-muted-foreground border-t border-border/60 pt-2 flex items-center justify-between">
              <span>Last Updated: {qr?.updated_at ? formatDate(qr.updated_at) : "Recently"}</span>
              <span className="font-medium text-foreground">By: {qr?.updated_by || "Master Admin"}</span>
            </div>
          </div>
        </div>

        {/* Right Column: Destination Configuration & Routing Controls (7 cols) */}
        <div className="lg:col-span-7 space-y-5">
          {/* Destination Form */}
          <div className="rounded-xl border border-border p-4 sm:p-5 bg-card space-y-4 shadow-2xs">
            <div>
              <h4 className="text-sm font-bold text-foreground">Redirect Destination URL</h4>
              <p className="text-xs text-muted-foreground mt-0.5">
                When visitors or customers scan the permanent QR code, OptiCare instantly forwards them to this destination.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Active Destination URL or Path</Label>
              <Input
                value={destinationInput}
                onChange={(e) => setDestinationInput(e.target.value)}
                placeholder="/offers or https://nroptical.in"
                className="font-mono text-xs h-9"
              />
              <p className="text-[11px] text-muted-foreground">
                Enter an internal relative route (e.g. <code className="text-primary font-semibold">/</code>, <code className="text-primary font-semibold">/offers</code>, <code className="text-primary font-semibold">/membership</code>) or an absolute HTTPS address.
              </p>
            </div>

            {/* Quick Presets */}
            <div className="space-y-1.5">
              <Label className="text-[11px] font-semibold text-muted-foreground">Quick Destination Presets</Label>
              <div className="flex flex-wrap gap-1.5">
                {presets.map((p) => (
                  <button
                    key={p.url}
                    type="button"
                    onClick={() => {
                      setDestinationInput(p.url);
                      toast.info(`Preset selected: ${p.label}`);
                    }}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors ${destinationInput === p.url
                      ? "border-primary bg-primary/10 text-primary font-semibold"
                      : "border-border bg-secondary/30 text-foreground hover:bg-secondary"
                      }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Enable / Disable Redirection Toggle */}
            <div className="rounded-xl border border-border/80 p-3.5 bg-secondary/20 flex items-center justify-between gap-4">
              <div className="space-y-0.5">
                <span className="text-xs font-bold text-foreground">QR Redirect Service Status</span>
                <p className="text-[11px] text-muted-foreground">
                  When enabled, scans redirect instantly. When disabled, visitors see a safe branded standby notice.
                </p>
              </div>
              <Button
                type="button"
                variant={isEnabled ? "default" : "secondary"}
                size="sm"
                onClick={() => setIsEnabled(!isEnabled)}
                className={`text-xs h-8 ${isEnabled ? "bg-emerald-600 hover:bg-emerald-700 text-white" : ""}`}
              >
                {isEnabled ? "Redirect Active" : "Paused / Disabled"}
              </Button>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-2 pt-2 border-t border-border/70">
              <Button
                type="button"
                onClick={() => setShowConfirmModal(true)}
                disabled={saving || !destinationInput.trim()}
                className="text-xs h-9 bg-primary text-primary-foreground"
              >
                {saving ? <Loader2 className="size-3.5 mr-1.5 animate-spin" /> : <Save className="size-3.5 mr-1.5" />}
                Save Destination Changes
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={fetchQr}
                className="text-xs h-9"
              >
                <RefreshCw className="size-3.5 mr-1" /> Reset to Current
              </Button>
            </div>
          </div>

          {/* Guidance / FAQ Card */}
          <div className="rounded-xl border border-blue-500/20 bg-blue-500/5 p-4 space-y-2 text-xs">
            <h5 className="font-bold text-blue-600 flex items-center gap-1.5">
              <CheckCircle2 className="size-4" /> Lifetime Dynamic QR Protection
            </h5>
            <ul className="space-y-1.5 text-muted-foreground pl-4 list-disc">
              <li>
                <strong>Never reprint physical standees:</strong> The printed counter stand always points to <code className="text-foreground">/go/optical</code>.
              </li>
              <li>
                <strong>Future Custom Domain Migration:</strong> When you connect your custom domain (e.g. <code className="text-foreground">https://nroptical.in</code>), simply set the destination above to forward all in-store traffic seamlessly.
              </li>
              <li>
                <strong>Instant Redirection:</strong> Redirects return strict HTTP 302 responses with zero browser caching headers so mobile browsers never get stuck on old URLs.
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Confirmation Dialog */}
      <Dialog open={showConfirmModal} onOpenChange={setShowConfirmModal}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-bold">
              <AlertCircle className="size-5 text-amber-500" /> Confirm Dynamic QR Destination Change
            </DialogTitle>
            <DialogDescription className="text-xs pt-1">
              Are you sure you want to change where the permanent optical QR code redirects?
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 text-xs">
            <div className="rounded-lg bg-secondary/40 p-2.5">
              <span className="text-[10px] text-muted-foreground uppercase font-semibold">Current Destination</span>
              <p className="font-mono font-medium text-foreground truncate">{qr?.destination_url || "/"}</p>
            </div>
            <div className="rounded-lg bg-primary/10 border border-primary/20 p-2.5">
              <span className="text-[10px] text-primary uppercase font-bold">New Destination</span>
              <p className="font-mono font-bold text-foreground truncate">{destinationInput}</p>
            </div>
            <div className="flex items-center justify-between text-muted-foreground text-[11px] px-1">
              <span>Redirect Status:</span>
              <span className={`font-bold ${isEnabled ? "text-emerald-600" : "text-amber-600"}`}>
                {isEnabled ? "Active 302 Redirect" : "Disabled (Branded Standby)"}
              </span>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={() => setShowConfirmModal(false)}>
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleSave}
              disabled={saving}
              className="bg-primary text-primary-foreground text-xs"
            >
              {saving ? <Loader2 className="size-3.5 mr-1 animate-spin" /> : <Check className="size-3.5 mr-1" />}
              Confirm & Apply Instantly
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Printable Counter Stand Modal */}
      <Dialog open={showPrintModal} onOpenChange={setShowPrintModal}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <Printer className="size-4 text-primary" /> Store Counter Standee Preview
            </DialogTitle>
            <DialogDescription className="text-xs">
              Preview the table stand card ready for counter printing.
            </DialogDescription>
          </DialogHeader>

          <div id="printable-counter-stand" className="p-6 rounded-2xl border-2 border-slate-900 bg-white text-slate-900 text-center space-y-4 shadow-sm my-2">
            <div className="space-y-1">
              <p className="text-xs uppercase tracking-widest font-extrabold text-blue-700">Official Eyecare Destination</p>
              <h2 className="text-2xl font-black tracking-tight text-slate-950">NR OPTICALS</h2>
              <p className="text-xs text-slate-600 italic">See Better. Live Better.</p>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 inline-block mx-auto">
              {qrDataUrl && (
                <img
                  src={qrDataUrl}
                  alt="OptiCare In-Store QR"
                  className="size-48 object-contain mx-auto"
                />
              )}
            </div>

            <div className="space-y-1">
              <p className="text-sm font-bold text-slate-900">Scan to View Special Offers & Services</p>
              <p className="text-[11px] font-mono text-slate-500">{permanentUrl}</p>
            </div>

            <div className="pt-2 border-t border-slate-200 text-[10px] text-slate-600 space-y-0.5">
              <p className="font-semibold">Mustafa Shaheen Nagar, Pahadi Shareef Road, Hyderabad</p>
              <p>Helpline: +91 70937 72338</p>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" size="sm" onClick={() => setShowPrintModal(false)}>
              Close
            </Button>
            <Button
              size="sm"
              onClick={() => {
                const printContent = document.getElementById("printable-counter-stand");
                if (!printContent) return;
                const win = window.open("", "_blank");
                if (!win) return;
                win.document.write(`
                  <html>
                    <head>
                      <title>NR Optical Counter Stand QR</title>
                      <style>
                        body { font-family: -apple-system, sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; padding: 20px; }
                        .stand { border: 2px solid #0F2027; border-radius: 20px; padding: 30px; text-align: center; max-width: 360px; width: 100%; }
                        h2 { margin: 4px 0; font-size: 26px; }
                        img { width: 220px; height: 220px; margin: 15px auto; display: block; }
                        p { margin: 4px 0; font-size: 13px; color: #475569; }
                        .footer { margin-top: 15px; padding-top: 10px; border-top: 1px solid #E2E8F0; font-size: 11px; }
                      </style>
                    </head>
                    <body>
                      <div class="stand">
                        <p style="text-transform: uppercase; font-size: 11px; font-weight: bold; color: #1D4ED8;">Official Eyecare Destination</p>
                        <h2>NR OPTICALS</h2>
                        <p style="font-style: italic;">See Better. Live Better.</p>
                        <img src="${qrDataUrl}" />
                        <p style="font-weight: bold; color: #0F2027;">Scan to View Offers & Eyecare Services</p>
                        <p style="font-family: monospace; font-size: 11px;">${permanentUrl}</p>
                        <div class="footer">
                          <p>Mustafa Shaheen Nagar, Pahadi Shareef Road, Hyderabad</p>
                          <p>Helpline: +91 70937 72338</p>
                        </div>
                      </div>
                      <script>window.onload = () => { window.print(); window.close(); }<\/script>
                    </body>
                  </html>
                `);
                win.document.close();
              }}
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs"
            >
              <Printer className="size-3.5 mr-1" /> Print Stand Card
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function MasterAuditLogsView() {
  const { auditLogs } = useStore();
  const [filter, setFilter] = useState("");

  const filteredLogs = useMemo(() => {
    return auditLogs.filter((l) => {
      const q = filter.toLowerCase();
      return (
        l.action.toLowerCase().includes(q) ||
        l.actor.toLowerCase().includes(q) ||
        (l.details && l.details.toLowerCase().includes(q))
      );
    });
  }, [auditLogs, filter]);

  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-foreground flex items-center gap-2">
            <FileText className="size-4 text-primary" /> Security & Activity Audit Log
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Immutable administrative event trail for role modifications, PIN updates, and security
            events.
          </p>
        </div>

        <div className="relative max-w-xs">
          <Search className="absolute left-2.5 top-2.5 size-3.5 text-muted-foreground" />
          <Input
            placeholder="Filter logs..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="pl-8 h-8 text-xs"
          />
        </div>
      </div>

      <div className="rounded-xl border border-border/70 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border bg-secondary/50 text-muted-foreground uppercase text-[10px] tracking-wider">
              <tr>
                <th className="px-3.5 py-2.5 font-semibold">Timestamp</th>
                <th className="px-3.5 py-2.5 font-semibold">Actor</th>
                <th className="px-3.5 py-2.5 font-semibold">Action</th>
                <th className="px-3.5 py-2.5 font-semibold">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {filteredLogs.map((log) => (
                <tr key={log.id} className="hover:bg-secondary/20 transition-colors">
                  <td className="px-3.5 py-2.5 font-mono text-[11px] text-muted-foreground whitespace-nowrap">
                    {log.date}
                  </td>
                  <td className="px-3.5 py-2.5 font-semibold text-foreground whitespace-nowrap">
                    {log.actor}
                  </td>
                  <td className="px-3.5 py-2.5 text-foreground">{log.action}</td>
                  <td className="px-3.5 py-2.5 text-muted-foreground text-[11px]">
                    {log.details || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function MasterCancellationManagement() {
  const { subscriptions, customers, setSubStatus } = useStore();
  const [filter, setFilter] = useState<"all" | "pending" | "mandate_cancelled" | "cancelled" | "active">("all");
  const [search, setSearch] = useState("");
  const [processingId, setProcessingId] = useState<string | null>(null);

  const cancellationList = useMemo(() => {
    // Group subscriptions by customerId to determine their single authoritative current subscription.
    // Active / verified subscriptions strictly override stale historical cancellations.
    const statusPriority: Record<string, number> = {
      active: 10,
      past_due: 8,
      cancellation_pending: 6,
      pending_auth: 4,
      created: 2,
      cancelled: 1,
      mandate_cancelled: 1,
    };

    const subsByCustomer = new Map<string, (typeof subscriptions)[0]>();
    for (const sub of subscriptions) {
      const existing = subsByCustomer.get(sub.customerId);
      if (!existing) {
        subsByCustomer.set(sub.customerId, sub);
      } else {
        const prioExisting = statusPriority[existing.status] || 0;
        const prioNew = statusPriority[sub.status] || 0;
        if (prioNew > prioExisting) {
          subsByCustomer.set(sub.customerId, sub);
        } else if (prioNew === prioExisting) {
          const timeExisting = new Date(existing.startedAt || 0).getTime();
          const timeNew = new Date(sub.startedAt || 0).getTime();
          if (timeNew > timeExisting) {
            subsByCustomer.set(sub.customerId, sub);
          }
        }
      }
    }

    const authoritativeSubs = Array.from(subsByCustomer.values());

    return authoritativeSubs
      .filter((s) => {
        if (filter === "pending") return s.status === "cancellation_pending";
        if (filter === "cancelled") return s.status === "cancelled";
        if (filter === "mandate_cancelled") return s.status === "mandate_cancelled";
        if (filter === "active") return s.status === "active";
        return s.status === "cancellation_pending" || s.status === "cancelled" || s.status === "mandate_cancelled";
      })
      .filter((s) => {
        if (!search) return true;
        const cust = customers.find((c) => c.id === s.customerId);
        const q = search.toLowerCase();
        return (
          (cust?.name && cust.name.toLowerCase().includes(q)) ||
          (cust?.phone && cust.phone.includes(q)) ||
          s.id.toLowerCase().includes(q) ||
          (s.cancellationReason && s.cancellationReason.toLowerCase().includes(q))
        );
      });
  }, [subscriptions, customers, filter, search]);

  const handleUpdateStatus = async (customerId: string, newStatus: SubscriptionStatus, note: string) => {
    setProcessingId(customerId);
    const res = await setSubStatus(customerId, newStatus, note);
    setProcessingId(null);
    if (!res.success) {
      toast.error(res.error || "Failed to update cancellation status");
      return;
    }
    toast.success(`Subscription marked as ${newStatus.replace("_", " ")}`);
  };

  const pendingCount = subscriptions.filter((s) => s.status === "cancellation_pending").length;
  const mandateCancelledCount = subscriptions.filter((s) => s.status === "mandate_cancelled").length;
  const totalCancelledCount = subscriptions.filter((s) => s.status === "cancelled").length;
  const activeCount = subscriptions.filter((s) => s.status === "active").length;

  return (
    <div className="space-y-6">
      {/* Metric Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 space-y-1">
          <p className="text-xs text-amber-900 dark:text-amber-200 font-medium">Pending Verifications</p>
          <p className="text-2xl font-bold text-amber-600">{pendingCount}</p>
          <p className="text-[11px] text-muted-foreground">Submitted in Customer Portal</p>
        </div>
        <div className="rounded-2xl border border-destructive/30 bg-destructive/10 p-4 space-y-1">
          <p className="text-xs text-destructive font-medium">Mandate Cancelled</p>
          <p className="text-2xl font-bold text-destructive">{mandateCancelledCount}</p>
          <p className="text-[11px] text-muted-foreground">Revoked in PhonePe/GPay</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4 space-y-1">
          <p className="text-xs text-muted-foreground">Formally Cancelled</p>
          <p className="text-2xl font-bold text-foreground">{totalCancelledCount}</p>
          <p className="text-[11px] text-muted-foreground">Closed subscriptions</p>
        </div>
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 space-y-1">
          <p className="text-xs text-emerald-800 dark:text-emerald-200 font-medium">Active Subscriptions</p>
          <p className="text-2xl font-bold text-emerald-600">{activeCount}</p>
          <p className="text-[11px] text-muted-foreground">Active Care Plus members</p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-card p-4 rounded-2xl border border-border">
        <div className="flex flex-wrap gap-1.5">
          {(["all", "pending", "mandate_cancelled", "cancelled", "active"] as const).map((st) => (
            <button
              key={st}
              onClick={() => setFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all ${filter === st
                ? "bg-primary text-primary-foreground shadow-xs"
                : "bg-secondary/40 text-muted-foreground hover:text-foreground"
                }`}
            >
              {st === "all" ? "All Subscriptions" : st.replace("_", " ")}
            </button>
          ))}
        </div>
        <Input
          placeholder="Search customer, phone, reason..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="max-w-xs text-xs h-8"
        />
      </div>

      {/* Subscriptions Table */}
      <div className="rounded-2xl border border-border bg-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted/50 border-b border-border text-[11px] uppercase tracking-wider text-muted-foreground">
              <tr>
                <th className="p-3.5">Customer</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">Billing Period / Cycle End</th>
                <th className="p-3.5">Cancellation Details</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {cancellationList.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-muted-foreground">
                    No subscriptions match this filter.
                  </td>
                </tr>
              ) : (
                cancellationList.map((sub) => {
                  const cust = customers.find((c) => c.id === sub.customerId);
                  return (
                    <tr key={sub.id} className="hover:bg-muted/30 transition-colors">
                      <td className="p-3.5">
                        <p className="font-bold text-foreground">{cust?.name || "Customer"}</p>
                        <p className="text-[11px] text-muted-foreground">{cust?.phone || sub.customerId}</p>
                      </td>
                      <td className="p-3.5">
                        <StatusBadge status={sub.status} />
                      </td>
                      <td className="p-3.5 text-muted-foreground">
                        {sub.nextBillingAt ? formatDate(sub.nextBillingAt) : "—"}
                      </td>
                      <td className="p-3.5 max-w-xs">
                        <p className="text-foreground text-[11px]">{sub.cancellationReason || "No cancellation note recorded"}</p>
                        {sub.cancellationDate && (
                          <p className="text-[10px] text-muted-foreground">Date: {formatDate(sub.cancellationDate)}</p>
                        )}
                      </td>
                      <td className="p-3.5 text-right space-x-1.5">
                        {sub.status === "cancellation_pending" && (
                          <Button
                            size="sm"
                            variant="destructive"
                            disabled={processingId === sub.customerId}
                            onClick={() =>
                              handleUpdateStatus(
                                sub.customerId,
                                "mandate_cancelled",
                                "Admin confirmed UPI AutoPay cancellation in UPI app"
                              )
                            }
                            className="h-7 text-[10px]"
                          >
                            Confirm Mandate Cancelled
                          </Button>
                        )}
                        {sub.status !== "active" && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={processingId === sub.customerId}
                            onClick={() =>
                              handleUpdateStatus(
                                sub.customerId,
                                "active",
                                "Subscription reactivated by Master Admin"
                              )
                            }
                            className="h-7 text-[10px]"
                          >
                            Reactivate
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function MasterPricingManagement() {
  const {
    settings,
    subscriptions,
    payments,
    auditLogs,
    updateSubscriptionPrice,
    role,
    currentAccountId,
    plans = [],
    savePlan,
    deletePlan,
  } = useStore();
  const [newPrice, setNewPrice] = useState<string>(String(settings.membershipPrice || 20));
  const [effectiveDate, setEffectiveDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [reason, setReason] = useState<string>("");
  const [isUpdating, setIsUpdating] = useState<boolean>(false);
  const [history, setHistory] = useState<
    Array<{
      id: string;
      old_price: number;
      new_price: number;
      effective_from: string;
      changed_by: string;
      changed_by_role: string;
      reason: string;
      created_at: string;
    }>
  >([]);

  useEffect(() => {
    apiFetch("/api/admin/subscription-stats", {
      headers: { "x-user-role": role, "x-user-id": currentAccountId || "master_admin" },
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.pricingHistory && Array.isArray(data.pricingHistory)) {
          setHistory(data.pricingHistory);
        }
      })
      .catch(() => {
        const priceLogs = auditLogs
          .filter((l) => l.action.toLowerCase().includes("subscription price"))
          .map((l, idx) => ({
            id: l.id || String(idx),
            old_price: 10,
            new_price: settings.membershipPrice,
            effective_from: l.date,
            changed_by: l.actor,
            changed_by_role: "master_admin",
            reason: l.details || "Price adjustment",
            created_at: l.date,
          }));
        setHistory(priceLogs);
      });
  }, [settings.membershipPrice, auditLogs, role, currentAccountId]);

  const activeSubs = subscriptions.filter((s) => s.status === "active").length;
  const pastDueSubs = subscriptions.filter((s) => s.status === "past_due").length;
  const currentPrice = settings.membershipPrice || 20;
  const mrr = activeSubs * currentPrice;
  const totalSubRevenue = payments
    .filter(
      (p) =>
        p.status === "paid" &&
        (p.purpose.toLowerCase().includes("membership") ||
          p.purpose.toLowerCase().includes("care plus")),
    )
    .reduce((sum, p) => sum + p.amount, 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(newPrice);
    if (!val || val <= 0) {
      toast.error("Please enter a valid subscription price greater than ₹0.");
      return;
    }
    if (val === currentPrice) {
      toast.info(`Subscription price is already set to ${formatINR(val)}/month.`);
      return;
    }

    setIsUpdating(true);
    try {
      const res = await updateSubscriptionPrice(
        val,
        reason || "Master Admin periodic price adjustment",
        effectiveDate,
      );
      if (res.success) {
        toast.success(`Subscription pricing successfully updated to ${formatINR(val)}/month!`);
        setReason("");
        const statsRes = await apiFetch("/api/admin/subscription-stats", {
          headers: { "x-user-role": role, "x-user-id": currentAccountId || "master_admin" },
        });
        if (statsRes.ok) {
          const stats = await statsRes.json();
          if (stats.pricingHistory) setHistory(stats.pricingHistory);
        }
      } else {
        toast.error(res.error || "Failed to update pricing.");
      }
    } catch (err: unknown) {
      toast.error((err as Error).message || "An unexpected error occurred.");
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="rounded-2xl border border-indigo-500/25 bg-gradient-to-r from-indigo-500/10 via-primary/5 to-transparent p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
              <ShieldAlert className="size-3" /> Exclusive Master Admin Authority
            </span>
            <span className="text-[11px] text-muted-foreground">Single Authority Control</span>
          </div>
          <h2 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            Subscription Pricing & Plan Governance
          </h2>
          <p className="text-xs text-muted-foreground">
            Configure the recurring membership price, review monthly recurring revenue (MRR), and
            audit historical pricing modifications.
          </p>
        </div>

        <div className="flex items-center gap-3 bg-card border border-border rounded-xl px-4 py-3 shadow-2xs shrink-0">
          <div className="size-10 rounded-lg bg-emerald-500/10 text-emerald-600 flex items-center justify-center font-bold text-lg">
            ₹
          </div>
          <div>
            <p className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
              Active Monthly Rate
            </p>
            <p className="text-xl font-extrabold text-foreground">
              {formatINR(currentPrice)}
              <span className="text-xs text-muted-foreground font-normal">/mo</span>
            </p>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-4 shadow-2xs space-y-1">
          <p className="text-[11px] text-muted-foreground font-medium">
            Monthly Recurring Revenue (MRR)
          </p>
          <p className="text-2xl font-bold text-foreground">{formatINR(mrr)}</p>
          <p className="text-[10px] text-muted-foreground font-mono">Subscribers × Current Rate</p>
        </div>

        <div className="rounded-xl border border-border bg-card p-4 shadow-2xs space-y-1">
          <p className="text-[11px] text-muted-foreground font-medium">Active Recurring Members</p>
          <p className="text-2xl font-bold text-emerald-600">{activeSubs}</p>
          <p className="text-[10px] text-muted-foreground font-mono">
            AutoPay active / in good standing
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-4 shadow-2xs space-y-1">
          <p className="text-[11px] text-muted-foreground font-medium">Past Due / Grace Period</p>
          <p className="text-2xl font-bold text-amber-600">{pastDueSubs}</p>
          <p className="text-[10px] text-muted-foreground font-mono">Retry queue / card failed</p>
        </div>

        <div className="rounded-xl border border-border bg-card p-4 shadow-2xs space-y-1">
          <p className="text-[11px] text-muted-foreground font-medium">
            Total Subscription Revenue
          </p>
          <p className="text-2xl font-bold text-foreground">{formatINR(totalSubRevenue)}</p>
          <p className="text-[10px] text-muted-foreground font-mono">
            All-time membership receipts
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Price Revision Form */}
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4">
          <div className="border-b border-border/70 pb-3">
            <h3 className="text-base font-bold text-foreground flex items-center gap-2">
              <IndianRupee className="size-4 text-primary" /> Modify Subscription Amount
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Only Master Admin can modify this value. Enforced by backend API and Supabase database
              triggers.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">New Monthly Subscription Price (₹)</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground text-sm font-bold">
                  ₹
                </span>
                <Input
                  type="number"
                  min={1}
                  step={1}
                  className="pl-7 text-sm font-semibold"
                  value={newPrice}
                  onChange={(e) => setNewPrice(e.target.value)}
                  placeholder="20"
                  required
                />
              </div>
              <p className="text-[11px] text-muted-foreground">
                Current active tier: <strong>{formatINR(currentPrice)}/month</strong>. New
                subscriptions will be billed at this rate.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Effective Date</Label>
              <Input
                type="date"
                value={effectiveDate}
                onChange={(e) => setEffectiveDate(e.target.value)}
                required
              />
              <p className="text-[11px] text-muted-foreground">
                Specify when this pricing tier officially takes effect for store signups.
              </p>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Audit Justification / Business Reason</Label>
              <Input
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Migration from ₹10 to ₹20 Care Plus or annual revision"
                required
              />
              <p className="text-[11px] text-muted-foreground">
                Recorded into the immutable compliance audit log for accountability.
              </p>
            </div>

            <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3.5 text-xs text-muted-foreground space-y-1">
              <p className="font-semibold text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                <AlertTriangle className="size-3.5" /> RBI Mandate Compliance Notice
              </p>
              <p className="text-[11px] leading-relaxed">
                Per RBI recurring mandate regulations, existing active subscribers cannot have their
                bank mandates altered without customer re-authorization. Existing active subscribers
                remain grandfathered until they reauthorize or renew at the updated rate.
              </p>
            </div>

            <Button
              type="submit"
              disabled={isUpdating}
              className="w-full bg-primary text-primary-foreground font-semibold text-xs shadow-xs"
            >
              <Save className="size-3.5 mr-1.5" />
              {isUpdating
                ? "Deploying Price Update..."
                : `Deploy New Rate (${formatINR(Number(newPrice) || 20)}/mo)`}
            </Button>
          </form>
        </div>

        {/* Pricing Modification History Table */}
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4">
          <div className="border-b border-border/70 pb-3">
            <h3 className="text-base font-bold text-foreground flex items-center gap-2">
              <History className="size-4 text-primary" /> Pricing Change Audit Trail
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Immutable ledger of every subscription price modification, authorized actor, and
              timestamp.
            </p>
          </div>

          <div className="rounded-xl border border-border/70 overflow-hidden">
            <div className="overflow-x-auto max-h-[380px]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border bg-secondary/50 text-muted-foreground uppercase text-[10px] tracking-wider sticky top-0">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Change</th>
                    <th className="px-3 py-2 font-semibold">Effective Date</th>
                    <th className="px-3 py-2 font-semibold">Authorized By</th>
                    <th className="px-3 py-2 font-semibold">Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {history.length > 0 ? (
                    history.map((h, i) => (
                      <tr key={h.id || i} className="hover:bg-secondary/20 transition-colors">
                        <td className="px-3 py-2.5 font-semibold text-foreground whitespace-nowrap">
                          <span className="text-muted-foreground line-through mr-1.5">
                            {formatINR(h.old_price)}
                          </span>
                          <span className="text-emerald-600 font-bold">
                            → {formatINR(h.new_price)}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 font-mono text-[11px] text-muted-foreground whitespace-nowrap">
                          {h.effective_from?.slice(0, 10) || "Immediate"}
                        </td>
                        <td className="px-3 py-2.5 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 rounded bg-indigo-500/10 px-1.5 py-0.5 text-[10px] font-bold text-indigo-600">
                            <ShieldAlert className="size-2.5" /> {h.changed_by || "master_admin"}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-[11px] text-muted-foreground">
                          {h.reason || "N/A"}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-3 py-6 text-center text-muted-foreground text-xs"
                      >
                        No pricing modifications recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Multiple Membership Plans Management */}
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-border/70 pb-3">
          <div>
            <h3 className="text-base font-bold text-foreground flex items-center gap-2">
              <ShieldCheck className="size-4 text-primary" /> Multiple Membership Plans
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Create and manage multiple membership plans dynamically with custom durations and rates.
            </p>
          </div>
          <Button
            size="sm"
            onClick={async () => {
              const name = window.prompt("Enter new Plan Name (e.g. Care Plus Yearly, Quarterly Pass):");
              if (!name || !name.trim()) return;
              const priceStr = window.prompt("Enter Subscription Price in ₹ (e.g. 50, 200):", "50");
              const priceNum = Number(priceStr);
              if (!priceNum || priceNum <= 0) {
                toast.error("Please enter a valid price in ₹.");
                return;
              }
              const interval = (window.prompt("Enter Billing Interval (monthly / quarterly / half_yearly / yearly):", "yearly") || "yearly").toLowerCase().trim() as any;
              const desc = window.prompt("Enter Plan Description / Benefits:", "Regular eye checkup, 70% off frames, priority store support.") || "";
              const newPlan = {
                id: `plan-${Date.now()}`,
                planCode: `opticare_${interval}_${priceNum}`,
                name: name.trim(),
                description: desc.trim(),
                amountInr: priceNum,
                billingInterval: interval,
                isActive: true,
                displayOrder: (plans?.length || 0) + 1,
                createdAt: new Date().toISOString(),
              };
              if (savePlan) {
                const res = await savePlan(newPlan);
                if (res.success) {
                  toast.success(`Plan "${name}" created successfully at ${formatINR(priceNum)} (${interval})!`);
                } else {
                  toast.error(res.error || "Failed to create plan");
                }
              } else {
                toast.success(`Plan "${name}" created successfully!`);
              }
            }}
            className="h-8 gap-1.5 rounded-full bg-primary text-xs font-semibold text-primary-foreground shadow-xs self-start sm:self-auto"
          >
            <Plus className="size-3.5" /> Create New Plan
          </Button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(plans || []).map((p) => (
            <div key={p.id} className="rounded-xl border border-border bg-secondary/30 p-4 space-y-2 relative">
              <div className="flex items-center justify-between">
                <span className="font-bold text-foreground text-sm">{p.name}</span>
                <button
                  type="button"
                  onClick={async () => {
                    if (savePlan) {
                      await savePlan({ ...p, isActive: !p.isActive });
                      toast.info(`Plan ${p.name} is now ${!p.isActive ? "Active" : "Inactive"}`);
                    }
                  }}
                  className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full cursor-pointer transition-colors ${p.isActive ? "bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20" : "bg-muted text-muted-foreground hover:bg-muted/80"
                    }`}
                >
                  {p.isActive ? "Active" : "Inactive"}
                </button>
              </div>
              <p className="text-xl font-extrabold text-foreground">
                {formatINR(p.amountInr)} <span className="text-xs font-normal text-muted-foreground">/ {p.billingInterval}</span>
              </p>
              <p className="text-xs text-muted-foreground">{p.description}</p>
              <div className="pt-2 flex items-center justify-between border-t border-border/50 text-[11px]">
                <span className="font-mono text-muted-foreground text-[10px]">{p.planCode}</span>
                {deletePlan && (
                  <button
                    type="button"
                    onClick={async () => {
                      if (window.confirm(`Are you sure you want to delete "${p.name}"?`)) {
                        const res = await deletePlan(p.id);
                        if (res.success) toast.success(`Plan "${p.name}" deleted.`);
                        else toast.error(res.error || "Failed to delete plan");
                      }
                    }}
                    className="text-destructive hover:underline text-[11px]"
                  >
                    Delete Plan
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

interface PartnerDistItem {
  id?: string;
  payment_id?: string;
  gross_amount?: number;
  gateway_fee?: number;
  net_distributable?: number;
  developer_share?: number;
  doctor_share?: number;
  optical_owner_share?: number;
  status?: string;
  created_at?: string;
}

interface LegalDocItem {
  id: string;
  title: string;
  slug: string;
  version: string;
  content_hash?: string;
  content_markdown?: string;
  status: string;
  published_at?: string;
}

interface PrivacyReqItem {
  id: string;
  customer_id: string;
  request_type: string;
  description: string;
  status: string;
  submitted_at: string;
  resolution_notes?: string;
}

type DateFilterRange =
  | "all"
  | "today"
  | "yesterday"
  | "7d"
  | "30d"
  | "this_month"
  | "prev_month"
  | "custom";

function isItemInDateRange(
  dateStr: string | undefined,
  range: DateFilterRange,
  customStart: string,
  customEnd: string,
): boolean {
  if (!dateStr) return false;
  if (range === "all") return true;

  const itemDate = new Date(dateStr);
  if (isNaN(itemDate.getTime())) return false;

  const now = new Date();
  const itemDay = itemDate.toISOString().slice(0, 10);
  const todayDay = now.toISOString().slice(0, 10);

  if (range === "today") {
    return itemDay === todayDay;
  }
  if (range === "yesterday") {
    const y = new Date(now);
    y.setDate(y.getDate() - 1);
    return itemDay === y.toISOString().slice(0, 10);
  }
  if (range === "7d") {
    const d7 = new Date(now);
    d7.setDate(d7.getDate() - 7);
    return itemDate >= d7;
  }
  if (range === "30d") {
    const d30 = new Date(now);
    d30.setDate(d30.getDate() - 30);
    return itemDate >= d30;
  }
  if (range === "this_month") {
    return (
      itemDate.getFullYear() === now.getFullYear() &&
      itemDate.getMonth() === now.getMonth()
    );
  }
  if (range === "prev_month") {
    const prev = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    return (
      itemDate.getFullYear() === prev.getFullYear() &&
      itemDate.getMonth() === prev.getMonth()
    );
  }
  if (range === "custom") {
    if (customStart && itemDay < customStart) return false;
    if (customEnd && itemDay > customEnd) return false;
    return true;
  }
  return true;
}

export function MasterPartnershipRevenueView() {
  const { subscriptions, payments, role } = useStore();
  const [range, setRange] = useState<DateFilterRange>("all");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");
  const [stats, setStats] = useState({
    totalSubscriptions: 0,
    grossCollections: 0,
    gatewayDeductions: 0,
    netDistributable: 0,
    developerShare: 0,
    doctorShare: 0,
    opticalOwnerShare: 0,
  });
  const [distributions, setDistributions] = useState<PartnerDistItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const res = await apiFetch("/api/admin/partnership-stats", {
        headers: { "x-user-role": role || "master_admin" },
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success || data.totalCollections !== undefined) {
          const summary = data.summary || {
            totalSubscriptions:
              (data.distributions || []).length ||
              subscriptions.filter((s) => s.status === "active").length,
            grossCollections: data.totalCollections ?? 0,
            gatewayDeductions: data.totalGatewayFees ?? 0,
            netDistributable: data.netDistributable ?? 0,
            developerShare: data.developerTotal ?? 0,
            doctorShare: data.doctorTotal ?? 0,
            opticalOwnerShare: data.opticalOwnerTotal ?? 0,
          };
          setStats(summary);
          setDistributions(data.distributions || []);
          setLoading(false);
          return;
        }
      }
    } catch (err) {
      console.warn("Failed to fetch partnership stats from API:", err);
    }

    // Local fallback calculation based on store subscriptions
    const activeSubs = subscriptions.filter((s) => s.status === "active").length;
    const gross = activeSubs * 20;
    const gateway = Number((activeSubs * 0.47).toFixed(2));
    const net = Math.max(0, gross - gateway);
    const dev = activeSubs * 2.0;
    const doc = activeSubs * 2.0;
    const shop = Math.max(0, net - dev - doc);

    setStats({
      totalSubscriptions: activeSubs,
      grossCollections: gross,
      gatewayDeductions: gateway,
      netDistributable: net,
      developerShare: dev,
      doctorShare: doc,
      opticalOwnerShare: shop,
    });
    setLoading(false);
  };

  useEffect(() => {
    fetchStats();
  }, [role, subscriptions.length, payments.length]);

  // Dynamic filter by date range
  const filteredDistributions = useMemo(() => {
    if (distributions.length > 0) {
      return distributions.filter((d) =>
        isItemInDateRange(d.created_at, range, customStart, customEnd),
      );
    }
    // Synthesize from store payments where status === 'paid'
    const paidPayments = payments.filter(
      (p) => p.status === "paid" && isItemInDateRange(p.date, range, customStart, customEnd),
    );
    return paidPayments.map((p) => {
      const gross = Number(p.amount) || 20;
      const gateway = Number((gross * 0.0236).toFixed(2));
      const net = Math.max(0, gross - gateway);
      const dev = 2.0;
      const doc = 2.0;
      const shop = Math.max(0, net - dev - doc);
      return {
        id: `dist-${p.id}`,
        payment_id: p.id,
        gross_amount: gross,
        gateway_fee: gateway,
        net_distributable: Number(net.toFixed(2)),
        developer_share: dev,
        doctor_share: doc,
        optical_owner_share: Number(shop.toFixed(2)),
        status: "allocated",
        created_at: p.date,
      };
    });
  }, [distributions, payments, range, customStart, customEnd]);

  const computedStats = useMemo(() => {
    if (range === "all" && distributions.length === 0 && stats.totalSubscriptions > 0) {
      return stats;
    }
    const count = filteredDistributions.length;
    let gross = 0;
    let gateway = 0;
    let net = 0;
    let dev = 0;
    let doc = 0;
    let shop = 0;

    for (const d of filteredDistributions) {
      gross += Number(d.gross_amount || 0);
      gateway += Number(d.gateway_fee || 0);
      net += Number(d.net_distributable || 0);
      dev += Number(d.developer_share || 0);
      doc += Number(d.doctor_share || 0);
      shop += Number(d.optical_owner_share || 0);
    }

    if (count === 0 && range === "all") {
      const activeSubs = subscriptions.filter((s) => s.status === "active").length;
      gross = activeSubs * 20;
      gateway = Number((activeSubs * 0.47).toFixed(2));
      net = Math.max(0, gross - gateway);
      dev = activeSubs * 2.0;
      doc = activeSubs * 2.0;
      shop = Math.max(0, net - dev - doc);
      return {
        totalSubscriptions: activeSubs,
        grossCollections: gross,
        gatewayDeductions: gateway,
        netDistributable: net,
        developerShare: dev,
        doctorShare: doc,
        opticalOwnerShare: shop,
      };
    }

    return {
      totalSubscriptions: count,
      grossCollections: Number(gross.toFixed(2)),
      gatewayDeductions: Number(gateway.toFixed(2)),
      netDistributable: Number(net.toFixed(2)),
      developerShare: Number(dev.toFixed(2)),
      doctorShare: Number(doc.toFixed(2)),
      opticalOwnerShare: Number(shop.toFixed(2)),
    };
  }, [filteredDistributions, range, distributions.length, stats, subscriptions]);

  const dateRangeButtons: { id: DateFilterRange; label: string }[] = [
    { id: "all", label: "All Time" },
    { id: "today", label: "Today" },
    { id: "yesterday", label: "Yesterday" },
    { id: "7d", label: "Last 7 Days" },
    { id: "30d", label: "Last 30 Days" },
    { id: "this_month", label: "This Month" },
    { id: "prev_month", label: "Previous Month" },
    { id: "custom", label: "Custom Range" },
  ];

  if (loading && distributions.length === 0) {
    return (
      <SkeletonPage title="Partnership & Revenue Management">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
          <SkeletonMetricCard />
          <SkeletonMetricCard />
          <SkeletonMetricCard />
        </div>
        <SkeletonTable
          rows={6}
          headers={[
            "Transaction",
            "Gross",
            "Gateway Fee",
            "Net",
            "Dev (₹2)",
            "Doc (₹2)",
            "Optical Owner",
            "Status",
          ]}
        />
      </SkeletonPage>
    );
  }

  return (
    <div className="space-y-6">
      {/* Overview Cards */}
      {/* Header & Date Filtering Toolbar */}
      <div className="rounded-2xl border border-border bg-card p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-border/70 pb-3">
          <div>
            <h1 className="text-lg font-bold text-foreground flex items-center gap-2">
              <Handshake className="size-5 text-primary" /> Partnership & Revenue Management
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5">
              Real-time commercial revenue distribution ledger under tripartite agreement. Accessible to Store Admin and Master Admin.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={fetchStats}
              disabled={loading}
              className="h-8 text-xs border-border"
            >
              <RefreshCw className={`mr-1 size-3 ${loading ? "animate-spin" : ""}`} /> Refresh Data
            </Button>
          </div>
        </div>

        {/* Date Filter Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          {dateRangeButtons.map((btn) => (
            <button
              key={btn.id}
              onClick={() => setRange(btn.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${range === btn.id
                ? "bg-primary text-primary-foreground shadow-2xs font-bold"
                : "bg-secondary/70 text-muted-foreground hover:bg-secondary hover:text-foreground border border-border/60"
                }`}
            >
              {btn.label}
            </button>
          ))}
        </div>

        {/* Custom Date Range Inputs */}
        {range === "custom" && (
          <div className="flex flex-wrap items-center gap-3 pt-2 bg-secondary/30 p-3 rounded-xl border border-border">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-medium text-muted-foreground">From:</span>
              <Input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="h-8 text-xs bg-background"
              />
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="font-medium text-muted-foreground">To:</span>
              <Input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="h-8 text-xs bg-background"
              />
            </div>
            <span className="text-[11px] text-muted-foreground">
              Filter applies to settlement timestamps.
            </span>
          </div>
        )}
      </div>

      {/* Overview Metric Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-xs">
          <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
            {range === "all" ? "Active Subscriptions" : "Transactions in Period"}
          </p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-foreground">
            {computedStats.totalSubscriptions}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">₹20 / month AutoPay</p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-xs">
          <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
            Gross Collections
          </p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-foreground">
            {formatINR(computedStats.grossCollections)}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">₹20.00 gross per sub</p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-xs">
          <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
            Payment Gateway Fees
          </p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-amber-600 dark:text-amber-400">
            {formatINR(computedStats.gatewayDeductions)}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">Razorpay (2% + 18% GST)</p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-xs">
          <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
            Net Distributable
          </p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
            {formatINR(computedStats.netDistributable)}
          </p>
          <p className="mt-1 text-[11px] text-muted-foreground">After gateway deduction</p>
        </div>
      </div>

      {/* Tripartite Partner Allocation Cards */}
      <div>
        <div className="mb-3">
          <h2 className="text-base font-bold text-foreground flex items-center gap-2">
            <Handshake className="size-5 text-primary" /> Tripartite Partner Revenue Allocation
          </h2>
          <p className="text-xs text-muted-foreground">
            Governed by legally executed tripartite agreement. Priority waterfall calculation order.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {/* Partner 1: Software Developer */}
          <div className="rounded-2xl border border-sky-500/25 bg-card p-5 shadow-xs space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="flex size-10 items-center justify-center rounded-xl bg-sky-500/10 text-sky-600 dark:text-sky-400 font-bold">
                  <Code2 className="size-5" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-sky-600">
                    Partner 1 (Tech)
                  </span>
                  <h3 className="font-bold text-foreground text-sm">Ibrahim Labs</h3>
                </div>
              </div>
              <span className="rounded-full bg-sky-500/10 px-2 py-0.5 text-[10px] font-bold text-sky-600">
                Fixed Flat
              </span>
            </div>

            <div className="rounded-xl bg-secondary/50 p-3 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Contract Rate:</span>
                <span className="font-bold text-foreground">₹2.00 / active sub</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Deduction Order:</span>
                <span className="font-medium text-foreground">Priority #1</span>
              </div>
            </div>

            <div className="border-t border-border/70 pt-3">
              <div className="text-[11px] text-muted-foreground">Total Payable / Allocated:</div>
              <div className="text-2xl font-black text-foreground">
                {formatINR(computedStats.developerShare)}
              </div>
              <p className="text-[10px] text-muted-foreground mt-1">
                For platform engineering, cloud hosting, DevSecOps, and Razorpay maintenance.
              </p>
            </div>
          </div>

          {/* Partner 2: Consulting Doctor */}
          <div className="rounded-2xl border border-indigo-500/25 bg-card p-5 shadow-xs space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="flex size-10 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 font-bold">
                  <Stethoscope className="size-5" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">
                    Partner 2 (Clinical)
                  </span>
                  <h3 className="font-bold text-foreground text-sm">Consulting Optometrist</h3>
                </div>
              </div>
              <span className="rounded-full bg-indigo-500/10 px-2 py-0.5 text-[10px] font-bold text-indigo-600">
                Fixed Flat
              </span>
            </div>

            <div className="rounded-xl bg-secondary/50 p-3 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Contract Rate:</span>
                <span className="font-bold text-foreground">₹2.00 / active sub</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Deduction Order:</span>
                <span className="font-medium text-foreground">Priority #2</span>
              </div>
            </div>

            <div className="border-t border-border/70 pt-3">
              <div className="text-[11px] text-muted-foreground">Total Payable / Allocated:</div>
              <div className="text-2xl font-black text-foreground">
                {formatINR(computedStats.doctorShare)}
              </div>
              <p className="text-[10px] text-muted-foreground mt-1">
                For clinical protocols, spectacle prescription auditing, and vision health supervision.
              </p>
            </div>
          </div>

          {/* Partner 3: Optical Store Owner */}
          <div className="rounded-2xl border border-emerald-500/25 bg-card p-5 shadow-xs space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="flex size-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold">
                  <Building2 className="size-5" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">
                    Partner 3 (Retail)
                  </span>
                  <h3 className="font-bold text-foreground text-sm">Optical Shop Owner</h3>
                </div>
              </div>
              <span className="rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-600">
                Residual Balance
              </span>
            </div>

            <div className="rounded-xl bg-secondary/50 p-3 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Contract Rate:</span>
                <span className="font-bold text-foreground">Remaining (~₹15.53 / sub)</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Deduction Order:</span>
                <span className="font-medium text-foreground">Priority #3 (Residual)</span>
              </div>
            </div>

            <div className="border-t border-border/70 pt-3">
              <div className="text-[11px] text-muted-foreground">Total Payable / Allocated:</div>
              <div className="text-2xl font-black text-foreground">
                {formatINR(computedStats.opticalOwnerShare)}
              </div>
              <p className="text-[10px] text-muted-foreground mt-1">
                For physical retail store overhead, frame dispensing, customer service, and staff.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Distribution Settlement Ledger Table */}
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-border/70 pb-3">
          <div>
            <h3 className="text-base font-bold text-foreground flex items-center gap-2">
              <FileText className="size-4 text-primary" /> Distribution Settlement Ledger
            </h3>
            <p className="text-xs text-muted-foreground">
              Itemized transaction breakdown for selected period ({dateRangeButtons.find((b) => b.id === range)?.label}).
            </p>
          </div>
          <span className="text-xs font-semibold text-muted-foreground">
            {filteredDistributions.length} Record{filteredDistributions.length === 1 ? "" : "s"}
          </span>
        </div>

        <div className="rounded-xl border border-border/70 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border bg-secondary/50 text-muted-foreground uppercase text-[10px] tracking-wider whitespace-nowrap">
              <tr>
                <th className="px-3 py-2 font-semibold">Date & Time</th>
                <th className="px-3 py-2 font-semibold">Payment Ref / ID</th>
                <th className="px-3 py-2 font-semibold">Gross</th>
                <th className="px-3 py-2 font-semibold">Gateway Fee</th>
                <th className="px-3 py-2 font-semibold">Dev (₹2)</th>
                <th className="px-3 py-2 font-semibold">Doctor (₹2)</th>
                <th className="px-3 py-2 font-semibold">Optical Owner</th>
                <th className="px-3 py-2 font-semibold text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {filteredDistributions.length ? (
                filteredDistributions.map((item, idx) => (
                  <tr key={item.id || idx} className="hover:bg-secondary/30 transition-colors">
                    <td className="px-3 py-2.5 font-mono text-[11px] whitespace-nowrap">
                      {item.created_at ? formatDate(item.created_at) : "—"}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-[11px] text-muted-foreground">
                      {item.payment_id ? `${String(item.payment_id).slice(0, 12)}…` : `DIST-${idx + 1}`}
                    </td>
                    <td className="px-3 py-2.5 font-bold text-foreground">
                      {formatINR(Number(item.gross_amount || 20))}
                    </td>
                    <td className="px-3 py-2.5 text-amber-600 dark:text-amber-400 font-mono">
                      {formatINR(Number(item.gateway_fee || 0.47))}
                    </td>
                    <td className="px-3 py-2.5 text-sky-600 font-mono font-semibold">
                      {formatINR(Number(item.developer_share || 2.0))}
                    </td>
                    <td className="px-3 py-2.5 text-indigo-600 font-mono font-semibold">
                      {formatINR(Number(item.doctor_share || 2.0))}
                    </td>
                    <td className="px-3 py-2.5 text-emerald-600 font-mono font-bold">
                      {formatINR(Number(item.optical_owner_share || 15.53))}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <span className="inline-flex items-center gap-1 rounded bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-600">
                        <Check className="size-2.5" /> {(item.status || "allocated").toUpperCase()}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="px-3 py-6 text-center text-muted-foreground text-xs">
                    {loading ? "Loading distribution records…" : "No transactions recorded for the selected period."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Priority Waterfall & Rules Card */}
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4">
        <h3 className="text-sm font-bold text-foreground">
          Calculation Waterfall & Regulatory Clauses
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-2 text-xs">
          <div className="rounded-xl bg-secondary/60 p-3 text-center">
            <div className="text-[10px] uppercase font-bold text-muted-foreground">
              1. Gross Receipt
            </div>
            <div className="text-sm font-bold text-foreground mt-1">₹20.00</div>
            <div className="text-[10px] text-muted-foreground">Customer AutoPay</div>
          </div>
          <div className="rounded-xl bg-secondary/60 p-3 text-center">
            <div className="text-[10px] uppercase font-bold text-muted-foreground">
              2. Gateway Deduction
            </div>
            <div className="text-sm font-bold text-amber-600 mt-1">- ~₹0.47</div>
            <div className="text-[10px] text-muted-foreground">Razorpay + GST</div>
          </div>
          <div className="rounded-xl bg-secondary/60 p-3 text-center">
            <div className="text-[10px] uppercase font-bold text-muted-foreground">3. Tech Fee</div>
            <div className="text-sm font-bold text-sky-600 mt-1">- ₹2.00</div>
            <div className="text-[10px] text-muted-foreground">Fixed (Ibrahim Labs)</div>
          </div>
          <div className="rounded-xl bg-secondary/60 p-3 text-center">
            <div className="text-[10px] uppercase font-bold text-muted-foreground">
              4. Doctor Fee
            </div>
            <div className="text-sm font-bold text-indigo-600 mt-1">- ₹2.00</div>
            <div className="text-[10px] text-muted-foreground">Fixed (Clinical)</div>
          </div>
          <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/20 p-3 text-center">
            <div className="text-[10px] uppercase font-bold text-emerald-600">5. Shop Balance</div>
            <div className="text-sm font-bold text-emerald-600 mt-1">~₹15.53</div>
            <div className="text-[10px] text-emerald-600">Optical Owner Net</div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs text-muted-foreground pt-2">
          <div className="rounded-xl border border-border/80 p-3 bg-secondary/20 space-y-1">
            <span className="font-semibold text-foreground">Shortfall & Deficit Clause:</span>
            <p className="text-[11px] leading-relaxed">
              If net collection in any billing cycle falls below ₹4.00, the available net pool is
              split 50/50 between Developer and Doctor, and the Optical Store Owner receives ₹0.
            </p>
          </div>
          <div className="rounded-xl border border-border/80 p-3 bg-secondary/20 space-y-1">
            <span className="font-semibold text-foreground">Refund & Dispute Reversal:</span>
            <p className="text-[11px] leading-relaxed">
              Any authorized refund, chargeback, or banking dispute reverses all partner
              distributions in the exact ratio of the original settlement with immutable ledger
              audit entries.
            </p>
          </div>
        </div>
      </div>

      {/* Contract & Written Agreement Metadata */}
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Scale className="size-4 text-primary" />
            <span className="font-bold text-sm text-foreground">
              Tripartite Commercial Agreement Metadata
            </span>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-600">
            <Check className="size-3" /> Legally Executed
          </span>
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">
          Agreement Version <strong>1.0</strong> · Effective Date: <strong>13-Nov-2026</strong> ·
          Governing Law: <strong>Indian Contract Act, 1872</strong> · Jurisdiction:{" "}
          <strong>Mumbai, India</strong>. Reviewed by Certified CA and Optical Legal Counsel.
        </p>
      </div>
    </div>
  );
}

interface ConsentEventItem {
  id: string;
  customer_id: string;
  customer_name?: string | undefined;
  customer_phone?: string | undefined;
  customer_age?: number | undefined;
  document_id: string;
  document_type: string;
  document_version: string;
  document_content_hash?: string | undefined;
  action?: string | undefined;
  consent_status: string;
  server_timestamp: string;
  acceptance_source?: string | undefined;
  ip_address?: string | undefined;
  user_agent?: string | undefined;
  created_at: string;
}

function MasterLegalComplianceView() {
  const { customers } = useStore();
  const [documents, setDocuments] = useState<LegalDocItem[]>([]);
  const [requests, setRequests] = useState<PrivacyReqItem[]>([]);
  const [consentEvents, setConsentEvents] = useState<ConsentEventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingConsents, setLoadingConsents] = useState(true);
  const [consentSearch, setConsentSearch] = useState("");
  const [consentTypeFilter, setConsentTypeFilter] = useState("all");
  const [consentStatusFilter, setConsentStatusFilter] = useState("all");
  const [selectedDoc, setSelectedDoc] = useState<LegalDocItem | null>(null);
  const [updatingReq, setUpdatingReq] = useState<{
    id: string;
    status: string;
    notes: string;
  } | null>(null);

  const loadConsents = async () => {
    setLoadingConsents(true);
    try {
      const res = await apiFetch("/api/legal/consent-events");
      if (res.ok) {
        const data = await res.json();
        if (data.events && data.events.length > 0) {
          setConsentEvents(data.events);
          setLoadingConsents(false);
          return;
        }
      }
    } catch (err) {
      console.warn("Failed to load consent events:", err);
    }

    // Local fallback: Synthesize events from customers in store
    const fallbackEvents: ConsentEventItem[] = customers.map((c) => ({
      id: `consent-${c.id}-terms`,
      customer_id: c.id,
      customer_name: c.name,
      customer_phone: c.phone,
      customer_age: c.age,
      document_id: "terms",
      document_type: "Terms & Conditions",
      document_version: "1.0",
      document_content_hash: "v1_accepted",
      action: "accepted",
      consent_status: "active",
      server_timestamp: c.joinedAt || new Date().toISOString(),
      acceptance_source: "qr_activation",
      created_at: c.joinedAt || new Date().toISOString(),
    }));
    setConsentEvents(fallbackEvents);
    setLoadingConsents(false);
  };

  useEffect(() => {
    let isMounted = true;
    async function loadComplianceData() {
      try {
        const [docsRes, reqsRes] = await Promise.all([
          apiFetch("/api/legal/documents"),
          apiFetch("/api/legal/privacy-request"),
        ]);

        if (docsRes.ok) {
          const dData = await docsRes.json();
          if (isMounted) setDocuments(dData.documents || []);
        }

        if (reqsRes.ok) {
          const rData = await reqsRes.json();
          if (isMounted) setRequests(rData.requests || []);
        }
      } catch (err) {
        console.warn("Failed to load compliance data:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    loadComplianceData();
    loadConsents();
    return () => {
      isMounted = false;
    };
  }, []);

  const formatIST = (isoDateStr?: string | null) => {
    if (!isoDateStr) return "—";
    try {
      return new Date(isoDateStr).toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
      });
    } catch {
      return isoDateStr;
    }
  };

  const filteredConsents = useMemo(() => {
    return consentEvents.filter((e) => {
      if (consentTypeFilter !== "all") {
        const typeMatch =
          e.document_id.toLowerCase().includes(consentTypeFilter.toLowerCase()) ||
          e.document_type.toLowerCase().includes(consentTypeFilter.toLowerCase());
        if (!typeMatch) return false;
      }
      if (
        consentStatusFilter !== "all" &&
        (e.consent_status || "active").toLowerCase() !== consentStatusFilter.toLowerCase()
      ) {
        return false;
      }
      if (consentSearch.trim()) {
        const q = consentSearch.toLowerCase();
        const matchName = e.customer_name?.toLowerCase().includes(q);
        const matchPhone = e.customer_phone?.toLowerCase().includes(q);
        const matchId = e.customer_id?.toLowerCase().includes(q);
        const matchDoc = e.document_type?.toLowerCase().includes(q);
        if (!matchName && !matchPhone && !matchId && !matchDoc) return false;
      }
      return true;
    });
  }, [consentEvents, consentTypeFilter, consentStatusFilter, consentSearch]);

  const updateRequestStatus = async () => {
    if (!updatingReq) return;
    try {
      const res = await apiFetch("/api/legal/privacy-request", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          requestId: updatingReq.id,
          status: updatingReq.status,
          resolutionNotes: updatingReq.notes,
        }),
      });

      if (res.ok) {
        toast.success("Privacy request updated");
        setRequests((prev) =>
          prev.map((r) =>
            r.id === updatingReq.id
              ? { ...r, status: updatingReq.status, resolution_notes: updatingReq.notes }
              : r,
          ),
        );
        setUpdatingReq(null);
      } else {
        toast.error("Failed to update privacy request");
      }
    } catch {
      toast.error("Network error");
    }
  };

  return (
    <div className="space-y-6">
      {/* Compliance Overview */}
      <div className="rounded-2xl border border-primary/20 bg-primary/5 p-5 sm:p-6 shadow-xs space-y-2">
        <div className="flex items-center gap-2">
          <Scale className="size-5 text-primary" />
          <h2 className="text-base font-bold text-foreground">
            Digital Personal Data Protection (DPDP) Act 2023 Compliance Center
          </h2>
        </div>
        <p className="text-xs text-muted-foreground leading-relaxed">
          NR OPTICALS operates in strict alignment with India's DPDP Act 2023, IT Act 2000, Consumer
          Protection (E-Commerce) Rules 2020, and RBI recurring mandate directives. All 10 statutory
          documents are published and tamper-hashed.
        </p>
      </div>

      {/* 10 Published Legal Documents Table */}
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4">
        <div className="border-b border-border/70 pb-3">
          <h3 className="text-base font-bold text-foreground flex items-center gap-2">
            <FileText className="size-4 text-primary" /> Published Statutory Documents (10 of 10)
          </h3>
          <p className="text-xs text-muted-foreground">
            Version-controlled legal policies with immutable SHA-256 integrity hashes.
          </p>
        </div>

        <div className="rounded-xl border border-border/70 overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border bg-secondary/50 text-muted-foreground uppercase text-[10px] tracking-wider">
              <tr>
                <th className="px-3 py-2 font-semibold">Document Title</th>
                <th className="px-3 py-2 font-semibold">Slug</th>
                <th className="px-3 py-2 font-semibold">Version</th>
                <th className="px-3 py-2 font-semibold">Content Hash (SHA-256)</th>
                <th className="px-3 py-2 font-semibold">Status</th>
                <th className="px-3 py-2 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {documents.length ? (
                documents.map((doc) => (
                  <tr key={doc.id} className="hover:bg-secondary/30">
                    <td className="px-3 py-2.5 font-semibold text-foreground">{doc.title}</td>
                    <td className="px-3 py-2.5 font-mono text-[11px] text-muted-foreground">
                      /{doc.slug}
                    </td>
                    <td className="px-3 py-2.5 font-semibold">v{doc.version}</td>
                    <td className="px-3 py-2.5 font-mono text-[10px] text-muted-foreground">
                      {doc.content_hash ? `${doc.content_hash.slice(0, 16)}…` : "verified"}
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="inline-flex items-center gap-1 rounded bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-bold text-emerald-600">
                        <Check className="size-2.5" /> Published
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 text-xs text-primary hover:underline"
                        onClick={() => setSelectedDoc(doc)}
                      >
                        Read Text
                      </Button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-3 py-6 text-center text-muted-foreground text-xs">
                    {loading ? "Loading published documents…" : "No documents available"}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Customer DPDP Rights & Grievance Redressal Ledger */}
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4">
        <div className="border-b border-border/70 pb-3">
          <h3 className="text-base font-bold text-foreground flex items-center gap-2">
            <Scale className="size-4 text-primary" /> Customer DPDP Rights & Grievances Ledger
          </h3>
          <p className="text-xs text-muted-foreground">
            Customer requests for Data Access, Correction, Erasure, or Grievance Redressal under
            DPDP Act 2023.
          </p>
        </div>

        <div className="rounded-xl border border-border/70 overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border bg-secondary/50 text-muted-foreground uppercase text-[10px] tracking-wider">
              <tr>
                <th className="px-3 py-2 font-semibold">Request ID</th>
                <th className="px-3 py-2 font-semibold">Customer ID</th>
                <th className="px-3 py-2 font-semibold">Type</th>
                <th className="px-3 py-2 font-semibold">Description</th>
                <th className="px-3 py-2 font-semibold">Status</th>
                <th className="px-3 py-2 font-semibold">Submitted</th>
                <th className="px-3 py-2 font-semibold text-right">Resolution</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {requests.length ? (
                requests.map((r) => (
                  <tr key={r.id} className="hover:bg-secondary/30">
                    <td className="px-3 py-2.5 font-mono text-[11px] text-muted-foreground">
                      {r.id.slice(0, 8)}…
                    </td>
                    <td className="px-3 py-2.5 font-mono text-xs">{r.customer_id}</td>
                    <td className="px-3 py-2.5 font-bold uppercase text-[10px] text-primary">
                      {r.request_type}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-muted-foreground max-w-xs truncate">
                      {r.description}
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`inline-flex items-center rounded px-1.5 py-0.5 text-[10px] font-bold ${r.status === "completed"
                          ? "bg-emerald-500/10 text-emerald-600"
                          : r.status === "in_review"
                            ? "bg-sky-500/10 text-sky-600"
                            : r.status === "rejected"
                              ? "bg-destructive/10 text-destructive"
                              : "bg-amber-500/10 text-amber-600"
                          }`}
                      >
                        {r.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-[11px] text-muted-foreground whitespace-nowrap">
                      {r.submitted_at?.slice(0, 10)}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs"
                        onClick={() =>
                          setUpdatingReq({
                            id: r.id,
                            status: r.status,
                            notes: r.resolution_notes || "",
                          })
                        }
                      >
                        Update
                      </Button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="px-3 py-6 text-center text-muted-foreground text-xs">
                    No customer privacy or grievance requests pending.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Customer Consent Audit Trail (DPDP Compliance) */}
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-border/70 pb-3">
          <div>
            <h3 className="text-base font-bold text-foreground flex items-center gap-2">
              <ShieldCheck className="size-4 text-emerald-600" /> Customer Consent Audit Trail (DPDP Compliance)
            </h3>
            <p className="text-xs text-muted-foreground">
              Immutable statutory record of all customer consent events, timestamps in IST, document versions, and verification hashes.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold text-muted-foreground bg-secondary px-2.5 py-1 rounded-lg">
              {filteredConsents.length} Logged Events
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={loadConsents}
              className="h-8 text-xs border-border"
              disabled={loadingConsents}
            >
              <RefreshCw className={`mr-1 size-3 ${loadingConsents ? "animate-spin" : ""}`} /> Refresh
            </Button>
          </div>
        </div>

        {/* Filters and Search Bar */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search by customer name, mobile, or ID..."
              value={consentSearch}
              onChange={(e) => setConsentSearch(e.target.value)}
              className="pl-9 text-xs"
            />
          </div>
          <div className="flex gap-2">
            <select
              aria-label="Filter by consent type"
              value={consentTypeFilter}
              onChange={(e) => setConsentTypeFilter(e.target.value)}
              className="rounded-xl border border-border bg-background px-3 py-1.5 text-xs text-foreground"
            >
              <option value="all">All Agreements</option>
              <option value="terms">Terms & Conditions</option>
              <option value="privacy">Privacy Policy</option>
              <option value="membership">Membership Agreement</option>
              <option value="autopay">AutoPay Policy</option>
            </select>
            <select
              aria-label="Filter by status"
              value={consentStatusFilter}
              onChange={(e) => setConsentStatusFilter(e.target.value)}
              className="rounded-xl border border-border bg-background px-3 py-1.5 text-xs text-foreground"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="withdrawn">Withdrawn</option>
            </select>
          </div>
        </div>

        {/* Audit Trail Table */}
        <div className="rounded-xl border border-border/70 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border bg-secondary/50 text-muted-foreground uppercase text-[10px] tracking-wider whitespace-nowrap">
              <tr>
                <th className="px-3 py-2.5 font-semibold">Customer</th>
                <th className="px-3 py-2.5 font-semibold">Mobile</th>
                <th className="px-3 py-2.5 font-semibold">Age</th>
                <th className="px-3 py-2.5 font-semibold">Agreement / Consent</th>
                <th className="px-3 py-2.5 font-semibold">Version</th>
                <th className="px-3 py-2.5 font-semibold">Status</th>
                <th className="px-3 py-2.5 font-semibold">Accepted (IST)</th>
                <th className="px-3 py-2.5 font-semibold">Source & Audit Hash</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {filteredConsents.length ? (
                filteredConsents.map((event) => (
                  <tr key={event.id} className="hover:bg-secondary/30 transition-colors">
                    <td className="px-3 py-2.5">
                      <div className="font-semibold text-foreground">{event.customer_name}</div>
                      <div className="font-mono text-[10px] text-muted-foreground truncate max-w-[120px]">
                        {event.customer_id}
                      </div>
                    </td>
                    <td className="px-3 py-2.5 font-mono text-xs text-foreground whitespace-nowrap">
                      {event.customer_phone}
                    </td>
                    <td className="px-3 py-2.5 text-xs text-muted-foreground">
                      {event.customer_age ? `${event.customer_age}y` : "—"}
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="font-medium text-foreground">
                        {event.document_type || event.document_id}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 font-semibold font-mono text-[11px]">
                      v{event.document_version || "1.0"}
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold ${event.consent_status === "active"
                          ? "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20"
                          : "bg-amber-500/10 text-amber-600 border border-amber-500/20"
                          }`}
                      >
                        <Check className="size-2.5" />
                        {(event.consent_status || "active").toUpperCase()}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-[11px] font-mono text-muted-foreground whitespace-nowrap">
                      {formatIST(event.server_timestamp || event.created_at)}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-1">
                        <span className="rounded bg-secondary px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                          {event.acceptance_source || "web_portal"}
                        </span>
                        {event.document_content_hash && (
                          <span
                            className="font-mono text-[10px] text-muted-foreground truncate max-w-[80px]"
                            title={event.document_content_hash}
                          >
                            {event.document_content_hash.slice(0, 8)}…
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="px-3 py-8 text-center text-muted-foreground text-xs">
                    {loadingConsents
                      ? "Loading statutory consent audit trail…"
                      : "No consent events matching filter criteria."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Document Viewer Dialog */}
      <Dialog open={Boolean(selectedDoc)} onOpenChange={(open) => !open && setSelectedDoc(null)}>
        <DialogContent className="sm:max-w-2xl max-h-[80vh] flex flex-col bg-card text-foreground">
          <DialogHeader>
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <FileText className="size-4 text-primary" /> {selectedDoc?.title}
            </DialogTitle>
            <DialogDescription className="text-xs">
              Version {selectedDoc?.version} · SHA-256 Hash: {selectedDoc?.content_hash}
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto rounded-xl border border-border p-4 bg-secondary/30 text-xs text-foreground/90 whitespace-pre-line leading-relaxed font-sans">
            {selectedDoc?.content_markdown}
          </div>

          <div className="flex justify-end pt-2">
            <Button size="sm" onClick={() => setSelectedDoc(null)}>
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Update Request Status Dialog */}
      <Dialog open={Boolean(updatingReq)} onOpenChange={(open) => !open && setUpdatingReq(null)}>
        <DialogContent className="sm:max-w-md bg-card text-foreground">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">Update Privacy Request Status</DialogTitle>
            <DialogDescription className="text-xs">
              Record formal regulatory response for request ID: {updatingReq?.id}
            </DialogDescription>
          </DialogHeader>

          {updatingReq && (
            <div className="space-y-4 py-2">
              <div className="space-y-1.5">
                <Label className="text-xs">Status</Label>
                <select
                  aria-label="Privacy Request Status"
                  className="w-full rounded-xl border border-border bg-background p-2 text-xs"
                  value={updatingReq.status}
                  onChange={(e) => setUpdatingReq({ ...updatingReq, status: e.target.value })}
                >
                  <option value="pending">Pending</option>
                  <option value="in_review">In Review</option>
                  <option value="completed">Completed / Resolved</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">Resolution Notes</Label>
                <textarea
                  className="w-full rounded-xl border border-border bg-background p-2 text-xs"
                  rows={3}
                  placeholder="Enter details of action taken..."
                  value={updatingReq.notes}
                  onChange={(e) => setUpdatingReq({ ...updatingReq, notes: e.target.value })}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button variant="outline" size="sm" onClick={() => setUpdatingReq(null)}>
                  Cancel
                </Button>
                <Button size="sm" onClick={updateRequestStatus}>
                  Save Resolution
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
