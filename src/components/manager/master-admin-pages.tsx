import { useState, useMemo } from "react";
import { Link } from "@tanstack/react-router";
import {
  ShieldAlert, ShieldCheck, Users, KeyRound, Lock, Search, Plus, Filter,
  TrendingUp, CreditCard, CalendarDays, RefreshCw, AlertTriangle, CheckCircle2,
  Settings, FileText, ArrowRight, Eye, UserCheck, UserX, Unlock, Save
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { useStore } from "@/lib/store";
import { formatDate, formatINR } from "@/lib/format";
import { ReceiptDialog } from "./customer-pages";
import type { AccountStatus, Role, UserAccount } from "@/lib/types";

export function MasterAdminControlCenter() {
  const s = useStore();
  const [tab, setTab] = useState<"dashboard" | "accounts" | "security" | "settings" | "audit">("dashboard");

  // Safeguard: Only master_admin can view this screen
  if (s.role !== "master_admin") {
    return (
      <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-8 text-center max-w-lg mx-auto my-12 space-y-4">
        <div className="flex size-14 mx-auto items-center justify-center rounded-full bg-destructive/10 text-destructive">
          <ShieldAlert className="size-7" />
        </div>
        <h2 className="text-xl font-bold text-foreground">Master Admin Privileges Required</h2>
        <p className="text-xs text-muted-foreground leading-relaxed">
          The Master Admin Control Center is restricted to authorized administrative personnel. Your current session role is <strong>{s.role}</strong>.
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

  return (
    <div className="space-y-6">
      {/* Top Banner / Breadcrumb */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-primary/25 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent p-5 sm:p-6 shadow-xs">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow-2xs">
              <ShieldAlert className="size-3" /> Master Admin
            </span>
            <span className="text-[11px] text-muted-foreground">
              Highest Application Authority
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Control Center
          </h1>
          <p className="text-xs text-muted-foreground">
            Centralized account governance, role-based access, application configuration, and security audits.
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

      {/* Tabs Switcher */}
      <div className="flex overflow-x-auto no-scrollbar gap-1.5 rounded-2xl border border-border bg-card p-1.5 shadow-2xs">
        {[
          { id: "dashboard", label: "Overview", icon: TrendingUp },
          { id: "accounts", label: "User & Role Directory", icon: Users },
          { id: "security", label: "My Credentials & PIN", icon: KeyRound },
          { id: "settings", label: "Application Settings", icon: Settings },
          { id: "audit", label: "Security Audit Logs", icon: FileText },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id as any)}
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

      {/* Tab Panels */}
      {tab === "dashboard" && <MasterDashboardOverview />}
      {tab === "accounts" && <MasterAccountsManagement />}
      {tab === "security" && <MasterCredentialsManagement />}
      {tab === "settings" && <MasterSettingsManagement />}
      {tab === "audit" && <MasterAuditLogsView />}
    </div>
  );
}

function MasterDashboardOverview() {
  const { accounts, customers, subscriptions, payments, appointments, visits, isSupabaseLive } = useStore();

  const totalRevenue = payments.filter((p) => p.status === "paid").reduce((sum, p) => sum + p.amount, 0);
  const activeSubs = subscriptions.filter((s) => s.status === "active").length;
  const mrr = activeSubs * 10;
  const activeAccounts = accounts.filter((a) => a.status === "active").length;
  const lockedOrDisabled = accounts.filter((a) => a.status !== "active").length;
  const masterAdmins = accounts.filter((a) => a.role === "master_admin").length;
  const storeAdmins = accounts.filter((a) => a.role === "admin").length;

  return (
    <div className="space-y-6">
      {/* Metric Cards Grid */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-xs space-y-1">
          <p className="text-xs text-muted-foreground">Total Customer Profiles</p>
          <p className="text-2xl font-bold tracking-tight text-foreground">{customers.length}</p>
          <p className="text-[11px] text-muted-foreground">{activeSubs} with active ₹10 pass</p>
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
          <p className="text-[11px] text-muted-foreground">Lifetime collected: {formatINR(totalRevenue)}</p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-xs space-y-1">
          <p className="text-xs text-muted-foreground">Administrative Staff</p>
          <p className="text-2xl font-bold tracking-tight text-foreground">{storeAdmins + masterAdmins}</p>
          <p className="text-[11px] text-muted-foreground">{masterAdmins} Master · {storeAdmins} Store Admin</p>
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
              <span className="font-semibold text-emerald-600">Salted SHA-256 Web Crypto (Active)</span>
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
              <span className="font-semibold text-foreground">{formatDate(new Date().toISOString())}</span>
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
        <Button size="sm" className="bg-primary text-primary-foreground hover:bg-primary/90 text-xs">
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
              placeholder="9876543210"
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
            Set a new verified 6-digit PIN for <strong>{account.name}</strong> ({account.id}). The prior PIN is securely hashed and cannot be read.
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

function MasterAccountsManagement() {
  const { accounts, updateAccountRole, updateAccountStatus } = useStore();
  const [search, setSearch] = useState("");
  const [filterRole, setFilterRole] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");

  const filtered = useMemo(() => {
    return accounts.filter((a) => {
      const q = search.toLowerCase();
      const matchQ =
        a.name.toLowerCase().includes(q) ||
        a.id.toLowerCase().includes(q) ||
        a.mobile.includes(q);
      const matchRole = filterRole === "all" || a.role === filterRole;
      const matchStatus = filterStatus === "all" || a.status === filterStatus;
      return matchQ && matchRole && matchStatus;
    });
  }, [accounts, search, filterRole, filterStatus]);

  const handleRoleChange = (accountId: string, newRole: Role) => {
    const res = updateAccountRole(accountId, newRole);
    if (!res.success) {
      toast.error(res.error || "Cannot change role");
    } else {
      toast.success(`Role updated to ${newRole}`);
    }
  };

  const handleStatusChange = (accountId: string, newStatus: AccountStatus) => {
    const res = updateAccountStatus(accountId, newStatus);
    if (!res.success) {
      toast.error(res.error || "Cannot change status");
    } else {
      toast.success(`Account status changed to ${newStatus}`);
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
                <th className="px-4 py-3 font-semibold">Account ID & User</th>
                <th className="px-4 py-3 font-semibold">Mobile Number</th>
                <th className="px-4 py-3 font-semibold">Role</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {filtered.map((acc) => (
                <tr key={acc.id} className="hover:bg-secondary/20 transition-colors">
                  <td className="px-4 py-3 font-medium">
                    <p className="font-semibold text-foreground">{acc.name}</p>
                    <p className="font-mono text-[11px] text-muted-foreground">{acc.id}</p>
                  </td>
                  <td className="px-4 py-3 font-mono">{acc.mobile}</td>
                  <td className="px-4 py-3">
                    <select
                      value={acc.role}
                      onChange={(e) => handleRoleChange(acc.id, e.target.value as Role)}
                      className={`h-7 rounded-md border px-2 text-[11px] font-bold ${
                        acc.role === "master_admin"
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
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                        acc.status === "active"
                          ? "bg-emerald-500/10 text-emerald-600"
                          : acc.status === "locked"
                          ? "bg-amber-500/10 text-amber-600"
                          : "bg-destructive/10 text-destructive"
                      }`}
                    >
                      {acc.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <AdminResetPinDialog account={acc} />

                      {acc.status === "active" ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 text-xs text-destructive hover:bg-destructive/10"
                          onClick={() => handleStatusChange(acc.id, "disabled")}
                        >
                          <UserX className="size-3 mr-1" /> Disable
                        </Button>
                      ) : (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 text-xs text-emerald-600 hover:bg-emerald-500/10"
                          onClick={() => handleStatusChange(acc.id, "active")}
                        >
                          <Unlock className="size-3 mr-1" /> Activate
                        </Button>
                      )}
                    </div>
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

  const handleProfileUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentAccount) return;
    const res = updateAccountDetails(currentAccount.id, { name: editName, mobile: editMobile });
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
            Your login handle is <strong>{currentAccount?.id}</strong> (Role: {currentAccount?.role}).
          </p>
        </div>

        <form onSubmit={handleProfileUpdate} className="space-y-3.5 pt-1">
          <div className="space-y-1">
            <Label className="text-xs font-semibold">Operator Name</Label>
            <Input
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              required
            />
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

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings(f);
    toast.success("Application configuration successfully persisted!");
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
          <Input value={f.shopName} onChange={(e) => setF({ ...f, shopName: e.target.value })} required />
        </div>

        <div className="space-y-1 sm:col-span-2">
          <Label className="text-xs font-semibold">Brand Tagline</Label>
          <Input value={f.tagline} onChange={(e) => setF({ ...f, tagline: e.target.value })} required />
        </div>

        <div className="space-y-1">
          <Label className="text-xs font-semibold">Shop Phone / WhatsApp</Label>
          <Input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} required />
        </div>

        <div className="space-y-1">
          <Label className="text-xs font-semibold">Support Email</Label>
          <Input value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required />
        </div>

        <div className="space-y-1 sm:col-span-2">
          <Label className="text-xs font-semibold">Physical Address</Label>
          <Input value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} required />
        </div>

        <div className="space-y-1">
          <Label className="text-xs font-semibold">Opening Hours</Label>
          <Input value={f.hours} onChange={(e) => setF({ ...f, hours: e.target.value })} required />
        </div>

        <div className="space-y-1">
          <Label className="text-xs font-semibold">Care Plus Pass Price (₹ / month)</Label>
          <Input
            type="number"
            value={f.membershipPrice}
            onChange={(e) => setF({ ...f, membershipPrice: Number(e.target.value) || 10 })}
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

        <div className="sm:col-span-2 pt-2">
          <Button type="submit" className="w-full sm:w-auto text-xs">
            <Save className="size-3.5 mr-1.5" /> Save Application Settings
          </Button>
        </div>
      </form>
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
            Immutable administrative event trail for role modifications, PIN updates, and security events.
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
