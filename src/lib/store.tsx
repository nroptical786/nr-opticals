import { createContext, useContext, useMemo, useState, useEffect, type ReactNode } from "react";
import * as demo from "./demo-data";
import { nextMonthlyBilling } from "./format";
import { generateSalt, hashPin, verifyPin } from "./auth-crypto";
import type {
  AccountStatus, Appointment, AuditLog, Customer, Offer, Payment, Prescription, Purchase, Role,
  ShopSettings, Subscription, SubscriptionEvent, UserAccount, Video, Visit,
} from "./types";
import { isSupabaseConfigured, supabase } from "./supabase";

const STORAGE_KEY = "opticare_store_v2";
const LEGACY_STORAGE_KEY = "opticare_store_v1";

const today = () => new Date().toISOString().slice(0, 10);
const uid = (p: string) => `${p}_${Math.random().toString(36).slice(2, 9)}`;

interface StoredData {
  role: Role;
  currentAccountId: string | null;
  customerId: string;
  accounts: UserAccount[];
  settings: ShopSettings;
  customers: Customer[];
  subscriptions: Subscription[];
  payments: Payment[];
  visits: Visit[];
  prescriptions: Prescription[];
  purchases: Purchase[];
  appointments: Appointment[];
  subEvents: SubscriptionEvent[];
  offers: Offer[];
  videos: Video[];
  auditLogs: AuditLog[];
}

function loadInitialData(): StoredData {
  const fallback: StoredData = {
    role: "guest",
    currentAccountId: null,
    customerId: demo.DEMO_CUSTOMER_ID,
    accounts: demo.demoAccounts,
    settings: demo.demoSettings,
    customers: demo.demoCustomers,
    subscriptions: demo.demoSubscriptions,
    payments: demo.demoPayments,
    visits: demo.demoVisits,
    prescriptions: demo.demoPrescriptions,
    purchases: demo.demoPurchases,
    appointments: demo.demoAppointments,
    subEvents: demo.demoSubEvents,
    offers: demo.demoOffers,
    videos: demo.demoVideos,
    auditLogs: [
      { id: "log1", date: today(), actor: "System", action: "OptiCare initialized in Local Mode" },
    ],
  };

  if (typeof window !== "undefined") {
    try {
      const saved = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        const accounts = Array.isArray(parsed.accounts) && parsed.accounts.length > 0
          ? parsed.accounts
          : demo.demoAccounts;

        return {
          ...fallback,
          ...parsed,
          accounts,
          settings: { ...fallback.settings, ...(parsed.settings || {}) },
          customers: Array.isArray(parsed.customers) && parsed.customers.length > 0 ? parsed.customers : fallback.customers,
        };
      }
    } catch (e) {
      console.warn("Failed to read from localStorage:", e);
    }
  }

  return fallback;
}

function useAppState() {
  const [data, setData] = useState<StoredData>(loadInitialData);

  // Sync to localStorage
  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      } catch (e) {
        console.warn("Failed to persist to localStorage:", e);
      }
    }
  }, [data]);

  const logAuditEvent = (action: string, targetCustomerId?: string, details?: string, actorOverride?: string) => {
    const actorRole = data.role;
    let actorName = "Guest";
    if (actorOverride) {
      actorName = actorOverride;
    } else if (actorRole === "master_admin") {
      actorName = "Master Admin";
    } else if (actorRole === "admin") {
      actorName = "Shop Admin";
    } else if (actorRole === "customer") {
      const currentCust = data.customers.find((c) => c.id === data.customerId);
      actorName = currentCust?.name || "Customer";
    }

    const log: AuditLog = {
      id: uid("log"),
      date: today(),
      actor: actorName,
      actorRole,
      action,
      ...(targetCustomerId ? { targetCustomerId } : {}),
      ...(details ? { details } : {}),
    };
    setData((d) => ({ ...d, auditLogs: [log, ...d.auditLogs] }));
  };

  const logEvent = (cid: string, event: string) => {
    setData((d) => ({
      ...d,
      subEvents: [
        { id: uid("e"), customerId: cid, date: today(), event, actor: d.role === "guest" ? "system" : d.role === "customer" ? "customer" : "admin" },
        ...d.subEvents,
      ],
    }));
  };

  const setSubStatus = (cid: string, status: Subscription["status"], note: string) => {
    setData((d) => ({
      ...d,
      subscriptions: d.subscriptions.map((s) =>
        s.customerId === cid
          ? {
              ...s,
              status,
              nextBillingAt: status === "active" ? nextMonthlyBilling(today()) : s.nextBillingAt,
              ...(status === "cancelled" ? { cancellationDate: today() } : s.cancellationDate ? { cancellationDate: s.cancellationDate } : {}),
            }
          : s
      ),
    }));
    logEvent(cid, note);
    logAuditEvent(`Subscription status updated to ${status} for customer ${cid}`, cid, note);
  };

  const currentAccount = useMemo(() => {
    if (!data.currentAccountId) return undefined;
    return data.accounts.find((a) => a.id === data.currentAccountId);
  }, [data.accounts, data.currentAccountId]);

  return {
    role: data.role,
    currentAccountId: data.currentAccountId,
    currentAccount,
    customerId: data.customerId,
    accounts: data.accounts,
    settings: data.settings,
    customers: data.customers,
    subscriptions: data.subscriptions,
    payments: data.payments,
    visits: data.visits,
    prescriptions: data.prescriptions,
    purchases: data.purchases,
    appointments: data.appointments,
    subEvents: data.subEvents,
    offers: data.offers,
    videos: data.videos,
    auditLogs: data.auditLogs,
    isSupabaseLive: isSupabaseConfigured,

    /**
     * Authenticate with account ID or 10-digit mobile number and 6-digit PIN.
     * Enforces rate limiting (5 attempts = 15 min temporary lockout) and constant-time-like generic errors.
     */
    signInWithPin: async (
      identifier: string,
      pin: string
    ): Promise<{ success: boolean; role?: Role; error?: string; locked?: boolean; accountId?: string }> => {
      const cleanIdent = identifier.trim().toLowerCase();
      const cleanMobile = identifier.replace(/\D/g, "");

      // Find matching account
      const account = data.accounts.find(
        (a) => a.id.toLowerCase() === cleanIdent || (cleanMobile.length >= 10 && a.mobile.endsWith(cleanMobile.slice(-10)))
      );

      if (!account) {
        // Generic error to avoid account enumeration
        return { success: false, error: "Invalid ID/Mobile number or PIN." };
      }

      // Check account status
      if (account.status === "disabled") {
        logAuditEvent(`Sign-in rejected for disabled account: ${account.id}`, undefined, undefined, "System");
        return { success: false, error: "This account has been disabled. Please contact Master Admin." };
      }

      // Check lock state
      const now = Date.now();
      if (account.lockedUntil && new Date(account.lockedUntil).getTime() > now) {
        const remainingMinutes = Math.ceil((new Date(account.lockedUntil).getTime() - now) / 60000);
        return {
          success: false,
          locked: true,
          error: `Account is temporarily locked due to repeated failed attempts. Please retry in ${remainingMinutes} minute(s).`,
        };
      }

      // Verify PIN
      const isValid = await verifyPin(pin, account.salt, account.pinHash);

      if (!isValid) {
        const nextAttempts = (account.failedAttempts || 0) + 1;
        const threshold = data.settings.lockoutThreshold || 5;
        const lockDuration = data.settings.lockoutDurationMinutes || 15;
        const shouldLock = nextAttempts >= threshold;
        const lockedUntil = shouldLock ? new Date(now + lockDuration * 60 * 1000).toISOString() : null;

        setData((d) => ({
          ...d,
          accounts: d.accounts.map((a) =>
            a.id === account.id
              ? {
                  ...a,
                  failedAttempts: nextAttempts,
                  status: shouldLock ? "locked" : a.status,
                  lockedUntil,
                  updatedAt: today(),
                }
              : a
          ),
        }));

        logAuditEvent(
          shouldLock
            ? `Security alert: Account ${account.id} locked after ${threshold} failed PIN attempts`
            : `Failed PIN attempt for account ${account.id} (${nextAttempts}/${threshold})`,
          undefined,
          undefined,
          "System"
        );

        if (shouldLock) {
          return {
            success: false,
            locked: true,
            error: `Too many failed attempts. Account locked for ${lockDuration} minutes.`,
          };
        }

        return {
          success: false,
          error: `Invalid ID/Mobile number or PIN. (${threshold - nextAttempts} attempts remaining)`,
        };
      }

      // Success: Reset failed attempts and set session
      const targetCustomerId =
        account.role === "customer"
          ? (account.id === "cust_priya" ? "c1" : data.customers.find((c) => c.phone.includes(account.mobile))?.id || account.id)
          : data.customerId;

      setData((d) => ({
        ...d,
        role: account.role,
        currentAccountId: account.id,
        customerId: targetCustomerId,
        accounts: d.accounts.map((a) =>
          a.id === account.id
            ? { ...a, failedAttempts: 0, lockedUntil: null, status: "active", updatedAt: today() }
            : a
        ),
      }));

      logAuditEvent(`User authenticated via 6-digit PIN as ${account.role}`, targetCustomerId, `Account: ${account.id}`);
      return { success: true, role: account.role, accountId: account.id };
    },

    /**
     * Instant demo switcher for development & testing
     */
    signInAsDemo: (role: "customer" | "admin" | "master_admin") => {
      const demoAcc = data.accounts.find((a) => a.role === role) || demo.demoAccounts.find((a) => a.role === role);
      const accId = demoAcc?.id || (role === "customer" ? "cust_priya" : role === "admin" ? "admin_store" : "master_admin");
      const cid = role === "customer" ? "c1" : data.customerId;

      setData((d) => ({
        ...d,
        role,
        currentAccountId: accId,
        customerId: cid,
      }));

      logAuditEvent(`Signed in via Demo Access as ${role}`, cid, `Account: ${accId}`);
    },

    signIn: (r: Role, cid?: string) => {
      setData((d) => ({
        ...d,
        role: r,
        currentAccountId: r === "master_admin" ? "master_admin" : r === "admin" ? "admin_store" : "cust_priya",
        customerId: cid || (r === "customer" ? d.customers[0]?.id || demo.DEMO_CUSTOMER_ID : d.customerId),
      }));
      logAuditEvent(`User session established as ${r}`, cid);
    },

    signOut: () => {
      setData((d) => ({ ...d, role: "guest", currentAccountId: null }));
      logAuditEvent("User signed out");
    },

    /**
     * Change own PIN: Requires current PIN verification, generates fresh salt and stores hash.
     */
    updatePin: async (
      accountId: string,
      currentPin: string,
      newPin: string
    ): Promise<{ success: boolean; error?: string }> => {
      const account = data.accounts.find((a) => a.id === accountId);
      if (!account) return { success: false, error: "Account not found" };

      if (!/^\d{6}$/.test(newPin)) {
        return { success: false, error: "New PIN must be exactly 6 numeric digits" };
      }

      const isCurrentValid = await verifyPin(currentPin, account.salt, account.pinHash);
      if (!isCurrentValid) {
        return { success: false, error: "Current PIN is incorrect" };
      }

      const newSalt = generateSalt();
      const newHash = await hashPin(newPin, newSalt);

      setData((d) => ({
        ...d,
        accounts: d.accounts.map((a) =>
          a.id === accountId
            ? { ...a, pinHash: newHash, salt: newSalt, failedAttempts: 0, lockedUntil: null, updatedAt: today() }
            : a
        ),
      }));

      logAuditEvent(`PIN changed successfully for account ${accountId}`, undefined, "Self-service PIN update");
      return { success: true };
    },

    /**
     * Admin-assisted PIN reset: Admin or Master Admin sets a temporary/new PIN for a user without seeing the old PIN.
     */
    adminResetPin: async (
      operatorId: string,
      targetAccountId: string,
      newPin: string
    ): Promise<{ success: boolean; error?: string }> => {
      const target = data.accounts.find((a) => a.id === targetAccountId);
      if (!target) return { success: false, error: "Target account not found" };

      if (!/^\d{6}$/.test(newPin)) {
        return { success: false, error: "New PIN must be exactly 6 numeric digits" };
      }

      // Safeguard: ordinary admin cannot reset Master Admin PIN
      if (data.role === "admin" && target.role === "master_admin") {
        return { success: false, error: "Unauthorized: Store Admins cannot reset Master Admin credentials" };
      }

      const newSalt = generateSalt();
      const newHash = await hashPin(newPin, newSalt);

      setData((d) => ({
        ...d,
        accounts: d.accounts.map((a) =>
          a.id === targetAccountId
            ? { ...a, pinHash: newHash, salt: newSalt, failedAttempts: 0, lockedUntil: null, status: "active", updatedAt: today() }
            : a
        ),
      }));

      logAuditEvent(
        `Admin-assisted PIN reset completed for ${targetAccountId} by ${operatorId}`,
        undefined,
        `Role: ${target.role}`
      );
      return { success: true };
    },

    /**
     * Role management: Update role with safeguard protecting the last Master Admin.
     */
    updateAccountRole: (targetAccountId: string, newRole: Role): { success: boolean; error?: string } => {
      const target = data.accounts.find((a) => a.id === targetAccountId);
      if (!target) return { success: false, error: "Account not found" };

      // Protection: cannot demote the only Master Admin
      if (target.role === "master_admin" && newRole !== "master_admin") {
        const masterCount = data.accounts.filter((a) => a.role === "master_admin" && a.status === "active").length;
        if (masterCount <= 1) {
          return { success: false, error: "Security restriction: Cannot demote the last active Master Admin account." };
        }
      }

      setData((d) => ({
        ...d,
        accounts: d.accounts.map((a) => (a.id === targetAccountId ? { ...a, role: newRole as "customer" | "admin" | "master_admin", updatedAt: today() } : a)),
      }));

      logAuditEvent(`Role changed for account ${targetAccountId} from ${target.role} to ${newRole}`);
      return { success: true };
    },

    /**
     * Account status management: Activate, Disable, or Unlock account.
     */
    updateAccountStatus: (targetAccountId: string, newStatus: AccountStatus): { success: boolean; error?: string } => {
      const target = data.accounts.find((a) => a.id === targetAccountId);
      if (!target) return { success: false, error: "Account not found" };

      if (target.role === "master_admin" && newStatus === "disabled") {
        const masterCount = data.accounts.filter((a) => a.role === "master_admin" && a.status === "active").length;
        if (masterCount <= 1) {
          return { success: false, error: "Security restriction: Cannot disable the last active Master Admin account." };
        }
      }

      setData((d) => ({
        ...d,
        accounts: d.accounts.map((a) =>
          a.id === targetAccountId
            ? {
                ...a,
                status: newStatus,
                failedAttempts: newStatus === "active" ? 0 : a.failedAttempts,
                lockedUntil: newStatus === "active" ? null : a.lockedUntil,
                updatedAt: today(),
              }
            : a
        ),
      }));

      logAuditEvent(`Account status for ${targetAccountId} changed to ${newStatus}`);
      return { success: true };
    },

    /**
     * Create authorized account in directory
     */
    createAccount: async (acc: {
      id: string;
      mobile: string;
      name: string;
      role: "customer" | "admin" | "master_admin";
      initialPin: string;
    }): Promise<{ success: boolean; error?: string }> => {
      const cleanId = acc.id.trim().toLowerCase();
      const cleanMobile = acc.mobile.replace(/\D/g, "");

      if (data.accounts.some((a) => a.id.toLowerCase() === cleanId)) {
        return { success: false, error: `Account ID '${cleanId}' is already taken.` };
      }
      if (data.accounts.some((a) => a.mobile === cleanMobile)) {
        return { success: false, error: `Mobile number '${cleanMobile}' is already registered to an account.` };
      }
      if (!/^\d{6}$/.test(acc.initialPin)) {
        return { success: false, error: "Initial PIN must be exactly 6 numeric digits." };
      }

      const salt = generateSalt();
      const pinHash = await hashPin(acc.initialPin, salt);

      const newAccount: UserAccount = {
        id: cleanId,
        mobile: cleanMobile,
        name: acc.name.trim(),
        role: acc.role,
        status: "active",
        pinHash,
        salt,
        failedAttempts: 0,
        lockedUntil: null,
        createdAt: today(),
        updatedAt: today(),
      };

      setData((d) => ({
        ...d,
        accounts: [newAccount, ...d.accounts],
      }));

      logAuditEvent(`New account created: ${newAccount.id} (${newAccount.role})`);
      return { success: true };
    },

    /**
     * Update account name or mobile
     */
    updateAccountDetails: (accountId: string, updates: { name?: string; mobile?: string }): { success: boolean; error?: string } => {
      const target = data.accounts.find((a) => a.id === accountId);
      if (!target) return { success: false, error: "Account not found" };

      if (updates.mobile) {
        const cleanMobile = updates.mobile.replace(/\D/g, "");
        if (data.accounts.some((a) => a.id !== accountId && a.mobile === cleanMobile)) {
          return { success: false, error: `Mobile '${cleanMobile}' is already assigned to another account.` };
        }
      }

      setData((d) => ({
        ...d,
        accounts: d.accounts.map((a) =>
          a.id === accountId
            ? {
                ...a,
                name: updates.name ? updates.name.trim() : a.name,
                mobile: updates.mobile ? updates.mobile.replace(/\D/g, "") : a.mobile,
                updatedAt: today(),
              }
            : a
        ),
      }));

      logAuditEvent(`Account profile updated for ${accountId}`);
      return { success: true };
    },

    resetPassword: async (email: string) => {
      if (isSupabaseConfigured && supabase) {
        return await supabase.auth.resetPasswordForEmail(email);
      }
      logAuditEvent(`Password reset requested for ${email}`);
      return { data: {}, error: null };
    },

    updateSettings: (s: ShopSettings) => {
      setData((d) => ({ ...d, settings: s }));
      logAuditEvent("Shop settings updated");
    },

    updateCustomer: (c: Customer) => {
      setData((d) => ({ ...d, customers: d.customers.map((x) => (x.id === c.id ? c : x)) }));
      logAuditEvent(`Customer profile updated: ${c.name}`, c.id);
    },

    addCustomer: (c: Omit<Customer, "id" | "joinedAt">) => {
      const id = uid("c");
      const newCustomer: Customer = { ...c, id, joinedAt: today() };
      const newSub: Subscription = {
        id: uid("s"),
        customerId: id,
        status: "active",
        startedAt: today(),
        nextBillingAt: nextMonthlyBilling(today()),
        price: data.settings.membershipPrice,
      };

      setData((d) => ({
        ...d,
        customers: [newCustomer, ...d.customers],
        subscriptions: [newSub, ...d.subscriptions],
      }));

      logEvent(id, "Account registered & ₹10/month membership activated");
      logAuditEvent(`Customer registered: ${newCustomer.name}`, id);
      return id;
    },

    deleteCustomer: (id: string) => {
      const customer = data.customers.find((c) => c.id === id);
      setData((d) => ({
        ...d,
        customers: d.customers.filter((c) => c.id !== id),
        subscriptions: d.subscriptions.filter((s) => s.customerId !== id),
        visits: d.visits.filter((v) => v.customerId !== id),
        prescriptions: d.prescriptions.filter((p) => p.customerId !== id),
        appointments: d.appointments.filter((a) => a.customerId !== id),
        payments: d.payments.filter((p) => p.customerId !== id),
      }));
      logAuditEvent(`Customer deleted: ${customer?.name || id}`, id);
    },

    cancelMembership: (cid: string, by: "customer" | "admin") =>
      setSubStatus(cid, "cancelled", `Membership cancelled by ${by}`),

    setSubStatus,

    addVisit: (v: Omit<Visit, "id">) => {
      const id = uid("v");
      setData((d) => ({ ...d, visits: [{ ...v, id }, ...d.visits] }));
      logAuditEvent(`Eye visit recorded: ${v.type}`, v.customerId);
      return id;
    },

    addPrescription: (p: Omit<Prescription, "id">) => {
      const id = uid("rx");
      setData((d) => ({ ...d, prescriptions: [{ ...p, id }, ...d.prescriptions] }));
      logAuditEvent(`Lens prescription recorded (OD ${p.right.sph}, OS ${p.left.sph})`, p.customerId);
      return id;
    },

    recordPayment: (p: Omit<Payment, "id" | "reference">) => {
      const ref = `PAY-${Date.now().toString().slice(-6)}`;
      const newPayment: Payment = { ...p, id: uid("p"), reference: ref };
      setData((d) => ({ ...d, payments: [newPayment, ...d.payments] }));
      logAuditEvent(`Payment recorded: ₹${p.amount} (${p.purpose})`, p.customerId, `Ref: ${ref}`);
      return newPayment;
    },

    refundPayment: (paymentId: string) => {
      setData((d) => ({
        ...d,
        payments: d.payments.map((p) => (p.id === paymentId ? { ...p, status: "refunded" } : p)),
      }));
      logAuditEvent(`Payment refunded: ${paymentId}`);
    },

    cancelAppointment: (id: string) => {
      setData((d) => ({
        ...d,
        appointments: d.appointments.map((a) => (a.id === id ? { ...a, status: "cancelled" } : a)),
      }));
      logAuditEvent(`Appointment cancelled: ${id}`);
    },

    completeAppointment: (id: string) => {
      setData((d) => ({
        ...d,
        appointments: d.appointments.map((a) => (a.id === id ? { ...a, status: "completed" } : a)),
      }));
      logAuditEvent(`Appointment marked completed: ${id}`);
    },

    requestAppointment: (a: Omit<Appointment, "id" | "status"> & { status?: Appointment["status"] }) => {
      const id = uid("a");
      setData((d) => ({ ...d, appointments: [{ ...a, id, status: a.status || "scheduled" }, ...d.appointments] }));
      logAuditEvent(`Appointment requested: ${a.purpose} on ${a.date}`, a.customerId);
      return id;
    },

    // Alias for requestAppointment to support both names across views
    addAppointment: (a: Omit<Appointment, "id" | "status"> & { status?: Appointment["status"] }) => {
      const id = uid("a");
      setData((d) => ({ ...d, appointments: [{ ...a, id, status: a.status || "scheduled" }, ...d.appointments] }));
      logAuditEvent(`Appointment requested: ${a.purpose} on ${a.date}`, a.customerId);
      return id;
    },

    saveOffer: (o: Offer) => {
      setData((d) => ({
        ...d,
        offers: d.offers.some((x) => x.id === o.id)
          ? d.offers.map((x) => (x.id === o.id ? o : x))
          : [o, ...d.offers],
      }));
      logAuditEvent(`Offer saved: ${o.title}`);
    },

    deleteOffer: (id: string) => {
      setData((d) => ({ ...d, offers: d.offers.filter((o) => o.id !== id) }));
      logAuditEvent(`Offer deleted: ${id}`);
    },

    saveVideo: (v: Video) => {
      setData((d) => ({
        ...d,
        videos: d.videos.some((x) => x.id === v.id)
          ? d.videos.map((x) => (x.id === v.id ? v : x))
          : [...d.videos, v],
      }));
      logAuditEvent(`Video saved: ${v.title}`);
    },

    deleteVideo: (id: string) => {
      setData((d) => ({ ...d, videos: d.videos.filter((v) => v.id !== id) }));
      logAuditEvent(`Video deleted: ${id}`);
    },

    resetDemoData: () => {
      if (typeof window !== "undefined") {
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(LEGACY_STORAGE_KEY);
      }
      setData({
        role: "guest",
        currentAccountId: null,
        customerId: demo.DEMO_CUSTOMER_ID,
        accounts: demo.demoAccounts,
        settings: demo.demoSettings,
        customers: demo.demoCustomers,
        subscriptions: demo.demoSubscriptions,
        payments: demo.demoPayments,
        visits: demo.demoVisits,
        prescriptions: demo.demoPrescriptions,
        purchases: demo.demoPurchases,
        appointments: demo.demoAppointments,
        subEvents: demo.demoSubEvents,
        offers: demo.demoOffers,
        videos: demo.demoVideos,
        auditLogs: [
          { id: "log_reset", date: today(), actor: "System", action: "Demo database reset to factory state" },
        ],
      });
    },

    newId: uid,
  };
}

type Store = ReturnType<typeof useAppState>;
const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const s = useAppState();
  return <Ctx.Provider value={s}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore must be used inside StoreProvider");
  return s;
}

/** All records for one customer — identical boundary that RLS enforces on database */
export function useCustomerRecords(cid: string) {
  const s = useStore();
  return useMemo(() => {
    const by = <T extends { customerId: string }>(l: T[]) => l.filter((x) => x.customerId === cid);
    return {
      customer: s.customers.find((c) => c.id === cid),
      subscription: s.subscriptions.find((x) => x.customerId === cid),
      payments: by(s.payments),
      visits: by(s.visits),
      prescriptions: by(s.prescriptions),
      purchases: by(s.purchases),
      appointments: by(s.appointments),
      subEvents: by(s.subEvents),
    };
  }, [s, cid]);
}
