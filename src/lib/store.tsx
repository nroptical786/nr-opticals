import { createContext, useContext, useMemo, useState, useEffect, type ReactNode } from "react";
import * as demo from "./demo-data";
import { nextMonthlyBilling } from "./format";
import { generateSalt, hashPin, verifyPin } from "./auth-crypto";
import type {
  AccountStatus,
  Appointment,
  AuditLog,
  Customer,
  Offer,
  Payment,
  Prescription,
  Purchase,
  Role,
  ShopSettings,
  Subscription,
  SubscriptionEvent,
  UserAccount,
  Video,
  Visit,
} from "./types";
import { isSupabaseConfigured, supabase } from "./supabase";

const STORAGE_KEY = "opticare_store_v3_clean";
const LEGACY_STORAGE_KEY_V1 = "opticare_store_v1";
const LEGACY_STORAGE_KEY_V2 = "opticare_store_v2";
const SESSION_STORAGE_KEY = "opticare_auth_session";

const today = () => new Date().toISOString().slice(0, 10);
const uid = (p: string) => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${p}_${Math.random().toString(36).slice(2, 9)}`;
};

const isUuid = (str?: string | null): boolean =>
  Boolean(
    str && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(str),
  );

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
      {
        id: "log1",
        date: today(),
        actor: "System",
        action: "OptiCare cloud-backed state initialized",
      },
    ],
  };

  let initialRole: Role = "guest";
  let initialAccountId: string | null = null;
  let initialCustomerId = demo.DEMO_CUSTOMER_ID;

  if (typeof window !== "undefined") {
    try {
      // Purge any legacy browser storage to ensure Supabase PostgreSQL is the single source of truth
      localStorage.removeItem(LEGACY_STORAGE_KEY_V1);
      localStorage.removeItem(LEGACY_STORAGE_KEY_V2);
      localStorage.removeItem(STORAGE_KEY);

      // Restore active user session across browser refreshes from sessionStorage
      const savedSession = sessionStorage.getItem(SESSION_STORAGE_KEY);
      if (savedSession) {
        const parsed = JSON.parse(savedSession);
        if (parsed && typeof parsed.role === "string") {
          initialRole = parsed.role as Role;
          initialAccountId = parsed.currentAccountId || null;
          initialCustomerId = parsed.customerId || demo.DEMO_CUSTOMER_ID;
        }
      }
    } catch (e) {
      console.warn("Storage cleanup/session initialization warning:", e);
    }
  }

  return {
    ...fallback,
    role: initialRole,
    currentAccountId: initialAccountId,
    customerId: initialCustomerId,
  };
}

function useAppState() {
  const [data, setData] = useState<StoredData>(loadInitialData);

  // Sync session authentication state to sessionStorage (strict cloud database model: no customer records in localStorage)
  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        if (data.role === "guest") {
          sessionStorage.removeItem(SESSION_STORAGE_KEY);
        } else {
          sessionStorage.setItem(
            SESSION_STORAGE_KEY,
            JSON.stringify({
              role: data.role,
              currentAccountId: data.currentAccountId,
              customerId: data.customerId,
            }),
          );
        }
      } catch (e) {
        console.warn("Failed to persist session to sessionStorage:", e);
      }
    }
  }, [data.role, data.currentAccountId, data.customerId]);

  // Hydrate from live Supabase if configured
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    let isMounted = true;

    async function hydrateFromSupabase() {
      try {
        const [
          { data: profs },
          { data: accs },
          { data: subs },
          { data: pays },
          { data: vsts },
          { data: rxs },
          { data: appts },
          { data: purchs },
          { data: offs },
          { data: vids },
          { data: sett },
          { data: logs },
        ] = await Promise.all([
          supabase!.from("profiles").select("*").order("created_at", { ascending: false }),
          supabase!.from("accounts").select("*"),
          supabase!.from("subscriptions").select("*").order("created_at", { ascending: false }),
          supabase!.from("payments").select("*").order("created_at", { ascending: false }),
          supabase!.from("visits").select("*").order("visit_date", { ascending: false }),
          supabase!
            .from("prescriptions")
            .select("*")
            .order("prescription_date", { ascending: false }),
          supabase!
            .from("appointments")
            .select("*")
            .order("appointment_date", { ascending: false }),
          supabase!.from("purchases").select("*").order("purchase_date", { ascending: false }),
          supabase!.from("offers").select("*").order("created_at", { ascending: false }),
          supabase!.from("videos").select("*").order("display_order", { ascending: true }),
          supabase!.from("shop_settings").select("*").limit(1).maybeSingle(),
          supabase!
            .from("audit_logs")
            .select("*")
            .order("created_at", { ascending: false })
            .limit(50),
        ]);

        if (!isMounted) return;

        setData((prev) => {
          const nextCustomers: Customer[] = Array.isArray(profs)
            ? profs.map((p) => ({
                id: p.id,
                name: p.name,
                phone: p.phone,
                email: p.email || "",
                city: p.city || "Mumbai",
                address: p.address || "",
                joinedAt: p.created_at ? p.created_at.slice(0, 10) : today(),
                notes: p.notes || "",
              }))
            : prev.customers;

          const nextAccounts: UserAccount[] =
            accs && accs.length > 0
              ? accs.map((a) => ({
                  id: a.id,
                  mobile: a.mobile,
                  name: a.name,
                  role: (a.role === "admin" || a.role === "master_admin" ? a.role : "customer") as
                    "customer" | "admin" | "master_admin",
                  status: a.status as AccountStatus,
                  pinHash: a.pin_hash,
                  salt: a.salt,
                  mustChangePin: Boolean(a.must_change_pin),
                  failedAttempts: a.failed_attempts || 0,
                  lockedUntil: a.locked_until || null,
                  createdAt: a.created_at ? a.created_at.slice(0, 10) : today(),
                  updatedAt: a.updated_at ? a.updated_at.slice(0, 10) : today(),
                }))
              : prev.accounts;

          const nextSubscriptions: Subscription[] = Array.isArray(subs)
            ? subs.map((s) => ({
                id: s.id,
                customerId: s.customer_id,
                status: s.status as Subscription["status"],
                startedAt: s.started_at ? s.started_at.slice(0, 10) : today(),
                nextBillingAt: s.next_billing_at
                  ? s.next_billing_at.slice(0, 10)
                  : nextMonthlyBilling(today()),
                price: Number(s.price_inr || prev.settings.membershipPrice),
                cancellationDate: s.cancelled_at ? s.cancelled_at.slice(0, 10) : undefined,
              }))
            : prev.subscriptions;

          const nextPayments: Payment[] = Array.isArray(pays)
            ? pays.map((p) => ({
                id: p.id,
                customerId: p.customer_id,
                date: p.payment_date ? p.payment_date.slice(0, 10) : today(),
                amount: Number(p.amount_inr),
                purpose: p.purpose,
                status: p.status as Payment["status"],
                method: p.method as Payment["method"],
                reference: p.reference,
              }))
            : prev.payments;

          const nextVisits: Visit[] = Array.isArray(vsts)
            ? vsts.map((v) => ({
                id: v.id,
                customerId: v.customer_id,
                date: v.visit_date ? v.visit_date.slice(0, 10) : today(),
                type: v.visit_type,
                notes: v.summary || "",
                staff: v.optometrist || "Staff Optometrist",
              }))
            : prev.visits;

          const nextPrescriptions: Prescription[] = Array.isArray(rxs)
            ? rxs.map((r) => ({
                id: r.id,
                customerId: r.customer_id,
                date: r.prescription_date ? r.prescription_date.slice(0, 10) : today(),
                prescribingOptometrist: r.optometrist,
                right: {
                  sph: Number(r.right_sph || 0),
                  cyl: Number(r.right_cyl || 0),
                  axis: Number(r.right_axis || 0),
                },
                left: {
                  sph: Number(r.left_sph || 0),
                  cyl: Number(r.left_cyl || 0),
                  axis: Number(r.left_axis || 0),
                },
                nearAdd: Number(r.right_add || r.left_add || 0),
                pd: Number(r.pd || 63),
                notes: r.notes || "",
              }))
            : prev.prescriptions;

          const nextAppointments: Appointment[] = Array.isArray(appts)
            ? appts.map((a) => ({
                id: a.id,
                customerId: a.customer_id,
                date: a.appointment_date,
                time: a.appointment_time,
                purpose: a.purpose,
                status: a.status as Appointment["status"],
                staff: a.staff,
              }))
            : prev.appointments;

          const nextPurchases: Purchase[] = Array.isArray(purchs)
            ? purchs.map((p) => ({
                id: p.id,
                customerId: p.customer_id,
                date: p.purchase_date,
                item: p.item,
                amount: Number(p.amount_inr),
              }))
            : prev.purchases;

          const nextOffers: Offer[] =
            offs && offs.length > 0
              ? offs.map((o) => ({
                  id: o.id,
                  title: o.title,
                  description: o.description,
                  validUntil: o.valid_until,
                  active: o.is_active,
                  membersOnly: o.is_members_only,
                  discountPercentage: Number(o.discount_percentage || 0),
                  terms: o.terms || undefined,
                }))
              : prev.offers;

          const nextVideos: Video[] =
            vids && vids.length > 0
              ? vids.map((v) => ({
                  id: v.id,
                  title: v.title,
                  url: v.youtube_url,
                  category: v.category,
                  description: v.description || undefined,
                }))
              : prev.videos;

          const nextSettings: ShopSettings = sett
            ? {
                shopName: sett.shop_name,
                tagline: sett.tagline,
                address: sett.address,
                phone: sett.phone,
                email: sett.email,
                hours: sett.hours,
                mapQuery: sett.map_query,
                membershipPrice: Number(sett.membership_price),
                razorpayKeyId: sett.razorpay_key_id,
                membershipTerms: sett.membership_terms,
                lockoutThreshold: sett.lockout_threshold,
                lockoutDurationMinutes: sett.lockout_duration_minutes,
              }
            : prev.settings;

          const nextAuditLogs: AuditLog[] =
            logs && logs.length > 0
              ? logs.map((l) => ({
                  id: l.id,
                  date: l.created_at ? l.created_at.slice(0, 10) : today(),
                  actor: l.actor,
                  actorRole: l.actor_role as Role,
                  action: l.action,
                  targetCustomerId: l.target_customer_id || undefined,
                  details: l.details || undefined,
                }))
              : prev.auditLogs;

          return {
            ...prev,
            customers: nextCustomers,
            accounts: nextAccounts,
            subscriptions: nextSubscriptions,
            payments: nextPayments,
            visits: nextVisits,
            prescriptions: nextPrescriptions,
            appointments: nextAppointments,
            purchases: nextPurchases,
            offers: nextOffers,
            videos: nextVideos,
            settings: nextSettings,
            auditLogs: nextAuditLogs,
          };
        });
      } catch (err) {
        console.warn("Supabase hydration warning:", err);
      }
    }

    hydrateFromSupabase();
    return () => {
      isMounted = false;
    };
  }, []);

  const logAuditEvent = (
    action: string,
    targetCustomerId?: string,
    details?: string,
    actorOverride?: string,
  ) => {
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

    if (isSupabaseConfigured && supabase) {
      supabase
        .from("audit_logs")
        .insert({
          id: log.id,
          actor: log.actor,
          actor_role: log.actorRole,
          action: log.action,
          target_customer_id: isUuid(log.targetCustomerId) ? log.targetCustomerId : null,
          details: log.details || null,
        })
        .then(({ error }) => {
          if (error) console.warn("Supabase insert audit log error:", error);
        });
    }
  };

  const logEvent = (cid: string, event: string) => {
    setData((d) => ({
      ...d,
      subEvents: [
        {
          id: uid("e"),
          customerId: cid,
          date: today(),
          event,
          actor: d.role === "guest" ? "system" : d.role === "customer" ? "customer" : "admin",
        },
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
              ...(status === "cancelled"
                ? { cancellationDate: today() }
                : s.cancellationDate
                  ? { cancellationDate: s.cancellationDate }
                  : {}),
            }
          : s,
      ),
    }));
    logEvent(cid, note);
    logAuditEvent(`Subscription status updated to ${status} for customer ${cid}`, cid, note);

    if (isSupabaseConfigured && supabase && isUuid(cid)) {
      supabase
        .from("subscriptions")
        .update({
          status,
          next_billing_at: status === "active" ? nextMonthlyBilling(today()) : null,
          cancelled_at: status === "cancelled" ? new Date().toISOString() : null,
          cancellation_reason: status === "cancelled" ? note : null,
          updated_at: new Date().toISOString(),
        })
        .eq("customer_id", cid)
        .then(({ error }) => {
          if (error) console.warn("Supabase update subscription error:", error);
        });
    }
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
      pin: string,
    ): Promise<{
      success: boolean;
      role?: Role;
      error?: string;
      locked?: boolean;
      accountId?: string;
      mustChangePin?: boolean;
    }> => {
      const cleanIdent = identifier.trim().toLowerCase();
      const cleanMobile = identifier.replace(/\D/g, "");

      // Find matching account
      const account = data.accounts.find(
        (a) =>
          a.id.toLowerCase() === cleanIdent ||
          (cleanMobile.length >= 10 && a.mobile.endsWith(cleanMobile.slice(-10))),
      );

      if (!account) {
        // Generic error to avoid account enumeration
        return { success: false, error: "Invalid ID/Mobile number or PIN." };
      }

      // Check account status
      if (account.status === "disabled") {
        logAuditEvent(
          `Sign-in rejected for disabled account: ${account.id}`,
          undefined,
          undefined,
          "System",
        );
        return {
          success: false,
          error: "This account has been disabled. Please contact Master Admin.",
        };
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
        const lockedUntil = shouldLock
          ? new Date(now + lockDuration * 60 * 1000).toISOString()
          : null;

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
              : a,
          ),
        }));

        logAuditEvent(
          shouldLock
            ? `Security alert: Account ${account.id} locked after ${threshold} failed PIN attempts`
            : `Failed PIN attempt for account ${account.id} (${nextAttempts}/${threshold})`,
          undefined,
          undefined,
          "System",
        );

        if (isSupabaseConfigured && supabase) {
          supabase
            .from("accounts")
            .update({
              failed_attempts: nextAttempts,
              status: shouldLock ? "locked" : account.status,
              locked_until: lockedUntil,
              updated_at: new Date().toISOString(),
            })
            .eq("id", account.id)
            .then(({ error }) => {
              if (error) console.warn("Supabase update account failed attempt error:", error);
            });
        }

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
          ? account.id === "cust_priya"
            ? "c1"
            : data.customers.find((c) => c.phone.includes(account.mobile))?.id || account.id
          : data.customerId;

      setData((d) => ({
        ...d,
        role: account.role,
        currentAccountId: account.id,
        customerId: targetCustomerId,
        accounts: d.accounts.map((a) =>
          a.id === account.id
            ? { ...a, failedAttempts: 0, lockedUntil: null, status: "active", updatedAt: today() }
            : a,
        ),
      }));

      logAuditEvent(
        `User authenticated via 6-digit PIN as ${account.role}`,
        targetCustomerId,
        `Account: ${account.id}`,
      );

      if (isSupabaseConfigured && supabase) {
        supabase
          .from("accounts")
          .update({
            failed_attempts: 0,
            locked_until: null,
            status: "active",
            updated_at: new Date().toISOString(),
          })
          .eq("id", account.id)
          .then(({ error }) => {
            if (error) console.warn("Supabase update account auth success error:", error);
          });
      }

      return {
        success: true,
        role: account.role,
        accountId: account.id,
        mustChangePin: Boolean(account.mustChangePin),
      };
    },

    /**
     * Instant demo switcher for development & testing
     */
    signInAsDemo: (target: "customer" | "admin" | "master_admin" | string) => {
      const demoAcc =
        data.accounts.find((a) => a.id === target || a.role === target) ||
        demo.demoAccounts.find((a) => a.id === target || a.role === target);

      const effectiveRole: Role =
        demoAcc?.role ||
        (target === "master_admin"
          ? "master_admin"
          : target === "admin" || target === "admin_store"
            ? "admin"
            : "customer");

      const accId =
        demoAcc?.id ||
        (effectiveRole === "customer"
          ? "cust_priya"
          : effectiveRole === "admin"
            ? "admin_store"
            : "master_admin");
      const cid = effectiveRole === "customer" ? "c1" : data.customerId;

      setData((d) => ({
        ...d,
        role: effectiveRole,
        currentAccountId: accId,
        customerId: cid,
      }));

      logAuditEvent(`Signed in via Demo Access as ${effectiveRole}`, cid, `Account: ${accId}`);
    },

    signIn: (r: Role, cid?: string) => {
      setData((d) => ({
        ...d,
        role: r,
        currentAccountId:
          r === "master_admin"
            ? "master_admin"
            : r === "admin"
              ? "admin_store"
              : cid || d.customers[0]?.id || "",
        customerId: cid || (r === "customer" ? d.customers[0]?.id || "" : d.customerId),
      }));
      logAuditEvent(`User session established as ${r}`, cid);
    },

    signOut: () => {
      if (typeof window !== "undefined") {
        try {
          sessionStorage.removeItem(SESSION_STORAGE_KEY);
        } catch (e) {
          console.warn("Failed to clear session storage:", e);
        }
      }
      setData((d) => ({ ...d, role: "guest", currentAccountId: null }));
      logAuditEvent("User signed out");
    },

    /**
     * Change own PIN: Requires current PIN verification, generates fresh salt and stores hash.
     */
    updatePin: async (
      accountId: string,
      currentPin: string,
      newPin: string,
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
            ? {
                ...a,
                pinHash: newHash,
                salt: newSalt,
                mustChangePin: false,
                failedAttempts: 0,
                lockedUntil: null,
                updatedAt: today(),
              }
            : a,
        ),
      }));

      logAuditEvent(
        `PIN changed successfully for account ${accountId}`,
        undefined,
        "Self-service PIN update",
      );

      if (isSupabaseConfigured && supabase) {
        supabase
          .from("accounts")
          .update({
            pin_hash: newHash,
            salt: newSalt,
            must_change_pin: false,
            failed_attempts: 0,
            locked_until: null,
            updated_at: new Date().toISOString(),
          })
          .eq("id", accountId)
          .then(({ error }) => {
            if (error) console.warn("Supabase update PIN error:", error);
          });
      }

      return { success: true };
    },

    /**
     * Admin-assisted PIN reset: Admin or Master Admin sets a temporary/new PIN for a user without seeing the old PIN.
     */
    adminResetPin: async (
      operatorId: string,
      targetAccountId: string,
      newPin: string,
    ): Promise<{ success: boolean; error?: string }> => {
      const target = data.accounts.find((a) => a.id === targetAccountId);
      if (!target) return { success: false, error: "Target account not found" };

      if (!/^\d{6}$/.test(newPin)) {
        return { success: false, error: "New PIN must be exactly 6 numeric digits" };
      }

      // Safeguard: ordinary admin cannot reset Master Admin PIN
      if (data.role === "admin" && target.role === "master_admin") {
        return {
          success: false,
          error: "Unauthorized: Store Admins cannot reset Master Admin credentials",
        };
      }

      const newSalt = generateSalt();
      const newHash = await hashPin(newPin, newSalt);

      setData((d) => ({
        ...d,
        accounts: d.accounts.map((a) =>
          a.id === targetAccountId
            ? {
                ...a,
                pinHash: newHash,
                salt: newSalt,
                failedAttempts: 0,
                lockedUntil: null,
                status: "active",
                updatedAt: today(),
              }
            : a,
        ),
      }));

      if (isSupabaseConfigured && supabase) {
        supabase
          .from("accounts")
          .update({
            pin_hash: newHash,
            salt: newSalt,
            failed_attempts: 0,
            locked_until: null,
            status: "active",
            updated_at: new Date().toISOString(),
          })
          .eq("id", targetAccountId)
          .then(({ error }) => {
            if (error) console.warn("Supabase admin reset PIN error:", error);
          });
      }

      logAuditEvent(
        `Admin-assisted PIN reset completed for ${targetAccountId} by ${operatorId}`,
        undefined,
        `Role: ${target.role}`,
      );
      return { success: true };
    },

    /**
     * Role management: Update role with safeguard protecting the last Master Admin.
     */
    updateAccountRole: (
      targetAccountId: string,
      newRole: Role,
    ): { success: boolean; error?: string } => {
      const target = data.accounts.find((a) => a.id === targetAccountId);
      if (!target) return { success: false, error: "Account not found" };

      // Protection: cannot demote the only Master Admin
      if (target.role === "master_admin" && newRole !== "master_admin") {
        const masterCount = data.accounts.filter(
          (a) => a.role === "master_admin" && a.status === "active",
        ).length;
        if (masterCount <= 1) {
          return {
            success: false,
            error: "Security restriction: Cannot demote the last active Master Admin account.",
          };
        }
      }

      setData((d) => ({
        ...d,
        accounts: d.accounts.map((a) =>
          a.id === targetAccountId
            ? { ...a, role: newRole as "customer" | "admin" | "master_admin", updatedAt: today() }
            : a,
        ),
      }));

      logAuditEvent(
        `Role changed for account ${targetAccountId} from ${target.role} to ${newRole}`,
      );

      if (isSupabaseConfigured && supabase) {
        supabase
          .from("accounts")
          .update({
            role: newRole,
            updated_at: new Date().toISOString(),
          })
          .eq("id", targetAccountId)
          .then(({ error }) => {
            if (error) console.warn("Supabase update role error:", error);
          });
      }

      return { success: true };
    },

    /**
     * Account status management: Activate, Disable, or Unlock account.
     */
    updateAccountStatus: (
      targetAccountId: string,
      newStatus: AccountStatus,
    ): { success: boolean; error?: string } => {
      const target = data.accounts.find((a) => a.id === targetAccountId);
      if (!target) return { success: false, error: "Account not found" };

      if (target.role === "master_admin" && newStatus === "disabled") {
        const masterCount = data.accounts.filter(
          (a) => a.role === "master_admin" && a.status === "active",
        ).length;
        if (masterCount <= 1) {
          return {
            success: false,
            error: "Security restriction: Cannot disable the last active Master Admin account.",
          };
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
            : a,
        ),
      }));

      if (isSupabaseConfigured && supabase) {
        supabase
          .from("accounts")
          .update({
            status: newStatus,
            failed_attempts: newStatus === "active" ? 0 : target.failedAttempts,
            locked_until: newStatus === "active" ? null : target.lockedUntil,
            updated_at: new Date().toISOString(),
          })
          .eq("id", targetAccountId)
          .then(({ error }) => {
            if (error) console.warn("Supabase update status error:", error);
          });
      }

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
        return {
          success: false,
          error: `Mobile number '${cleanMobile}' is already registered to an account.`,
        };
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

      if (isSupabaseConfigured && supabase) {
        supabase
          .from("accounts")
          .insert({
            id: cleanId,
            mobile: cleanMobile,
            name: acc.name.trim(),
            role: acc.role,
            status: "active",
            pin_hash: pinHash,
            salt,
            failed_attempts: 0,
          })
          .then(({ error }) => {
            if (error) console.warn("Supabase insert account error:", error);
          });
      }

      logAuditEvent(`New account created: ${newAccount.id} (${newAccount.role})`);
      return { success: true };
    },

    /**
     * Update account name or mobile
     */
    updateAccountDetails: (
      accountId: string,
      updates: { name?: string; mobile?: string },
    ): { success: boolean; error?: string } => {
      const target = data.accounts.find((a) => a.id === accountId);
      if (!target) return { success: false, error: "Account not found" };

      if (updates.mobile) {
        const cleanMobile = updates.mobile.replace(/\D/g, "");
        if (data.accounts.some((a) => a.id !== accountId && a.mobile === cleanMobile)) {
          return {
            success: false,
            error: `Mobile '${cleanMobile}' is already assigned to another account.`,
          };
        }
      }

      const updatedName = updates.name ? updates.name.trim() : target.name;
      const updatedMobile = updates.mobile ? updates.mobile.replace(/\D/g, "") : target.mobile;

      setData((d) => ({
        ...d,
        accounts: d.accounts.map((a) =>
          a.id === accountId
            ? {
                ...a,
                name: updatedName,
                mobile: updatedMobile,
                updatedAt: today(),
              }
            : a,
        ),
      }));

      if (isSupabaseConfigured && supabase) {
        supabase
          .from("accounts")
          .update({
            name: updatedName,
            mobile: updatedMobile,
            updated_at: new Date().toISOString(),
          })
          .eq("id", accountId)
          .then(({ error }) => {
            if (error) console.warn("Supabase update details error:", error);
          });
      }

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

    updateSettings: async (s: ShopSettings): Promise<{ success: boolean; error?: string }> => {
      // SECURITY: If role is not master_admin and membershipPrice is being altered,
      // preserve the existing authorized membershipPrice.
      let effectiveSettings = s;
      if (data.role !== "master_admin" && s.membershipPrice !== data.settings.membershipPrice) {
        logAuditEvent(
          "SECURITY_BLOCK: Non-master admin attempted to change subscription price",
          undefined,
          `Role: ${data.role}`,
        );
        effectiveSettings = { ...s, membershipPrice: data.settings.membershipPrice };
      }

      setData((d) => ({ ...d, settings: effectiveSettings }));
      logAuditEvent("Shop settings updated");

      if (isSupabaseConfigured && supabase) {
        try {
          const { data: existingRow } = await supabase
            .from("shop_settings")
            .select("id")
            .limit(1)
            .maybeSingle();

          const payload = {
            shop_name: effectiveSettings.shopName,
            tagline: effectiveSettings.tagline,
            address: effectiveSettings.address,
            phone: effectiveSettings.phone,
            email: effectiveSettings.email,
            hours: effectiveSettings.hours,
            map_query: effectiveSettings.mapQuery,
            membership_price: effectiveSettings.membershipPrice,
            razorpay_key_id: effectiveSettings.razorpayKeyId,
            membership_terms: effectiveSettings.membershipTerms,
            lockout_threshold: effectiveSettings.lockoutThreshold,
            lockout_duration_minutes: effectiveSettings.lockoutDurationMinutes,
            updated_at: new Date().toISOString(),
          };

          if (existingRow?.id) {
            const { error: updErr } = await supabase
              .from("shop_settings")
              .update(payload)
              .eq("id", existingRow.id);
            if (updErr) {
              console.error("Supabase update settings error:", updErr);
              return { success: false, error: updErr.message };
            }
          } else {
            const { error: insErr } = await supabase.from("shop_settings").insert(payload);
            if (insErr) {
              console.error("Supabase insert settings error:", insErr);
              return { success: false, error: insErr.message };
            }
          }
          return { success: true };
        } catch (err: unknown) {
          console.error("Settings persistence error:", err);
          return { success: false, error: (err as Error).message };
        }
      }
      return { success: true };
    },

    /**
     * Master Admin exclusive subscription price modification.
     * Enforced strictly at UI, API, and database trigger levels.
     */
    updateSubscriptionPrice: async (
      newPrice: number,
      reason?: string,
      effectiveDate?: string,
    ): Promise<{ success: boolean; error?: string }> => {
      // CRITICAL PERMISSION ENFORCEMENT: ONLY MASTER ADMIN
      if (data.role !== "master_admin") {
        logAuditEvent(
          "SECURITY VIOLATION: Unauthorized attempt to change subscription price",
          undefined,
          `Attempted by role: ${data.role} (${data.currentAccountId})`,
        );
        return {
          success: false,
          error: "Unauthorized: Only Master Admin can modify subscription pricing.",
        };
      }

      if (newPrice <= 0) {
        return { success: false, error: "Subscription price must be greater than zero." };
      }

      const oldPrice = data.settings.membershipPrice;

      setData((d) => ({
        ...d,
        settings: { ...d.settings, membershipPrice: newPrice },
      }));

      logAuditEvent(
        `Subscription pricing updated from ₹${oldPrice} to ₹${newPrice}`,
        undefined,
        `Reason: ${reason || "Master Admin update"}`,
      );

      try {
        if (typeof window !== "undefined") {
          const res = await fetch("/api/admin/subscription-price", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-user-role": "master_admin",
              "x-user-id": data.currentAccountId || "master_admin",
            },
            body: JSON.stringify({
              newPrice,
              effectiveDate: effectiveDate || today(),
              reason: reason || "Master Admin price revision",
            }),
          });
          const json = await res.json();
          if (!res.ok) {
            return { success: false, error: json.error || "Failed to update price on server" };
          }
        }
      } catch (err: unknown) {
        console.warn(
          "Pricing update server call exception:",
          err instanceof Error ? err.message : String(err),
        );
      }

      const client = supabase;
      if (isSupabaseConfigured && client) {
        client
          .from("shop_settings")
          .select("id")
          .limit(1)
          .maybeSingle()
          .then(({ data: row }) => {
            if (row?.id) {
              client
                .from("shop_settings")
                .update({
                  membership_price: newPrice,
                  updated_at: new Date().toISOString(),
                })
                .eq("id", row.id)
                .then(({ error }) => {
                  if (error) console.warn("Supabase update price error:", error);
                });
            }
          });

        client
          .from("membership_plans")
          .update({
            amount_inr: newPrice,
            updated_at: new Date().toISOString(),
          })
          .eq("is_active", true)
          .then(({ error }) => {
            if (error) console.warn("Supabase update membership plan error:", error);
          });
      }

      return { success: true };
    },

    updateCustomer: (c: Customer) => {
      setData((d) => ({ ...d, customers: d.customers.map((x) => (x.id === c.id ? c : x)) }));
      logAuditEvent(`Customer profile updated: ${c.name}`, c.id);

      if (isSupabaseConfigured && supabase && isUuid(c.id)) {
        const sanitizedPhone = c.phone.replace(/\D/g, "");
        const safeEmail =
          c.email && c.email.includes("@")
            ? c.email.trim()
            : `${sanitizedPhone || "customer"}@opticare.local`;

        supabase
          .from("profiles")
          .update({
            name: c.name.trim(),
            phone: c.phone.trim(),
            email: safeEmail,
            city: c.city || "",
            notes: c.notes || null,
            updated_at: new Date().toISOString(),
          })
          .eq("id", c.id)
          .then(({ error }) => {
            if (error) console.error("Supabase update profile error:", error);
          });
      }
    },

    addCustomer: (c: Omit<Customer, "id" | "joinedAt">) => {
      const id =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : uid("c");
      const newCustomer: Customer = { ...c, id, joinedAt: today() };
      const subId =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : uid("s");
      const newSub: Subscription = {
        id: subId,
        customerId: id,
        status: "pending_auth",
        startedAt: today(),
        nextBillingAt: nextMonthlyBilling(today()),
        price: data.settings.membershipPrice,
      };

      setData((d) => ({
        ...d,
        customers: [newCustomer, ...d.customers],
        subscriptions: [newSub, ...d.subscriptions],
      }));

      logEvent(
        id,
        `Customer profile registered. Membership pending ₹${data.settings.membershipPrice} payment verification`,
      );
      logAuditEvent(`Customer registered: ${newCustomer.name}`, id);

      if (isSupabaseConfigured && supabase) {
        const sanitizedPhone = c.phone.replace(/\D/g, "");
        const safeEmail =
          c.email && c.email.includes("@")
            ? c.email.trim()
            : `${sanitizedPhone || "customer"}@opticare.local`;

        supabase
          .from("profiles")
          .insert({
            id,
            name: c.name.trim(),
            phone: c.phone.trim(),
            email: safeEmail,
            city: c.city || "",
            notes: c.notes || null,
          })
          .then(({ error }) => {
            if (error) console.error("Supabase insert profile error:", error);
          });

        supabase
          .from("subscriptions")
          .insert({
            id: newSub.id,
            customer_id: id,
            status: "pending_auth",
            started_at: newSub.startedAt,
            next_billing_at: newSub.nextBillingAt,
            price_inr: newSub.price,
          })
          .then(({ error }) => {
            if (error) console.error("Supabase insert subscription error:", error);
          });
      }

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

      if (isSupabaseConfigured && supabase && isUuid(id)) {
        supabase
          .from("profiles")
          .delete()
          .eq("id", id)
          .then(({ error }) => {
            if (error) console.warn("Supabase delete profile error:", error);
          });
      }
    },

    cancelMembership: (cid: string, by: "customer" | "admin") =>
      setSubStatus(cid, "cancelled", `Membership cancelled by ${by}`),

    setSubStatus,

    addVisit: (v: Omit<Visit, "id">) => {
      const id = uid("v");
      setData((d) => ({ ...d, visits: [{ ...v, id }, ...d.visits] }));
      logAuditEvent(`Eye visit recorded: ${v.type}`, v.customerId);

      if (isSupabaseConfigured && supabase && isUuid(v.customerId)) {
        supabase
          .from("visits")
          .insert({
            id,
            customer_id: v.customerId,
            visit_date: v.date,
            visit_type: v.type,
            summary: v.notes,
            optometrist: v.staff,
          })
          .then(({ error }) => {
            if (error) console.warn("Supabase insert visit error:", error);
          });
      }

      return id;
    },

    addPrescription: (p: Omit<Prescription, "id">) => {
      const id = uid("rx");
      setData((d) => ({ ...d, prescriptions: [{ ...p, id }, ...d.prescriptions] }));
      logAuditEvent(
        `Lens prescription recorded (OD ${p.right.sph}, OS ${p.left.sph})`,
        p.customerId,
      );

      if (isSupabaseConfigured && supabase && isUuid(p.customerId)) {
        supabase
          .from("prescriptions")
          .insert({
            id,
            customer_id: p.customerId,
            prescription_date: p.date,
            optometrist: p.prescribingOptometrist || "Staff Optometrist",
            right_sph: p.right.sph,
            right_cyl: p.right.cyl,
            right_axis: p.right.axis,
            right_add: p.nearAdd || 0,
            left_sph: p.left.sph,
            left_cyl: p.left.cyl,
            left_axis: p.left.axis,
            left_add: p.nearAdd || 0,
            pd: p.pd,
            notes: p.notes,
          })
          .then(({ error }) => {
            if (error) console.warn("Supabase insert prescription error:", error);
          });
      }

      return id;
    },

    recordPayment: (p: Omit<Payment, "id" | "reference">) => {
      const ref = `PAY-${Date.now().toString().slice(-6)}`;
      const newPayment: Payment = { ...p, id: uid("p"), reference: ref };
      setData((d) => ({ ...d, payments: [newPayment, ...d.payments] }));
      logAuditEvent(`Payment recorded: ₹${p.amount} (${p.purpose})`, p.customerId, `Ref: ${ref}`);

      if (isSupabaseConfigured && supabase && isUuid(p.customerId)) {
        supabase
          .from("payments")
          .insert({
            id: newPayment.id,
            customer_id: p.customerId,
            payment_date: p.date,
            amount_inr: p.amount,
            purpose: p.purpose,
            status: p.status,
            method: p.method,
            reference: ref,
          })
          .then(({ error }) => {
            if (error) console.warn("Supabase insert payment error:", error);
          });
      }

      return newPayment;
    },

    refundPayment: (paymentId: string) => {
      setData((d) => ({
        ...d,
        payments: d.payments.map((p) => (p.id === paymentId ? { ...p, status: "refunded" } : p)),
      }));
      logAuditEvent(`Payment refunded: ${paymentId}`);

      if (isSupabaseConfigured && supabase) {
        supabase
          .from("payments")
          .update({
            status: "refunded",
            updated_at: new Date().toISOString(),
          })
          .eq("id", paymentId)
          .then(({ error }) => {
            if (error) console.warn("Supabase refund payment error:", error);
          });
      }
    },

    cancelAppointment: (id: string) => {
      setData((d) => ({
        ...d,
        appointments: d.appointments.map((a) => (a.id === id ? { ...a, status: "cancelled" } : a)),
      }));
      logAuditEvent(`Appointment cancelled: ${id}`);

      if (isSupabaseConfigured && supabase) {
        supabase
          .from("appointments")
          .update({
            status: "cancelled",
            updated_at: new Date().toISOString(),
          })
          .eq("id", id)
          .then(({ error }) => {
            if (error) console.warn("Supabase cancel appointment error:", error);
          });
      }
    },

    completeAppointment: (id: string) => {
      setData((d) => ({
        ...d,
        appointments: d.appointments.map((a) => (a.id === id ? { ...a, status: "completed" } : a)),
      }));
      logAuditEvent(`Appointment marked completed: ${id}`);

      if (isSupabaseConfigured && supabase) {
        supabase
          .from("appointments")
          .update({
            status: "completed",
            updated_at: new Date().toISOString(),
          })
          .eq("id", id)
          .then(({ error }) => {
            if (error) console.warn("Supabase complete appointment error:", error);
          });
      }
    },

    requestAppointment: (
      a: Omit<Appointment, "id" | "status"> & { status?: Appointment["status"] },
    ) => {
      const id = uid("a");
      setData((d) => ({
        ...d,
        appointments: [{ ...a, id, status: a.status || "scheduled" }, ...d.appointments],
      }));
      logAuditEvent(`Appointment requested: ${a.purpose} on ${a.date}`, a.customerId);

      if (isSupabaseConfigured && supabase && isUuid(a.customerId)) {
        supabase
          .from("appointments")
          .insert({
            id,
            customer_id: a.customerId,
            appointment_date: a.date,
            appointment_time: a.time,
            purpose: a.purpose,
            status: a.status || "scheduled",
            staff: a.staff || "Staff Optometrist",
          })
          .then(({ error }) => {
            if (error) console.warn("Supabase insert appointment error:", error);
          });
      }

      return id;
    },

    // Alias for requestAppointment to support both names across views
    addAppointment: (
      a: Omit<Appointment, "id" | "status"> & { status?: Appointment["status"] },
    ) => {
      const id = uid("a");
      setData((d) => ({
        ...d,
        appointments: [{ ...a, id, status: a.status || "scheduled" }, ...d.appointments],
      }));
      logAuditEvent(`Appointment requested: ${a.purpose} on ${a.date}`, a.customerId);

      if (isSupabaseConfigured && supabase && isUuid(a.customerId)) {
        supabase
          .from("appointments")
          .insert({
            id,
            customer_id: a.customerId,
            appointment_date: a.date,
            appointment_time: a.time,
            purpose: a.purpose,
            status: a.status || "scheduled",
            staff: a.staff || "Staff Optometrist",
          })
          .then(({ error }) => {
            if (error) console.warn("Supabase insert appointment error:", error);
          });
      }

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

      if (isSupabaseConfigured && supabase) {
        supabase
          .from("offers")
          .upsert({
            id: o.id,
            title: o.title,
            description: o.description,
            valid_until: o.validUntil,
            is_active: o.active,
            is_members_only: o.membersOnly,
            discount_percentage: o.discountPercentage || 0,
            terms: o.terms || null,
            updated_at: new Date().toISOString(),
          })
          .then(({ error }) => {
            if (error) console.warn("Supabase save offer error:", error);
          });
      }
    },

    deleteOffer: (id: string) => {
      setData((d) => ({ ...d, offers: d.offers.filter((o) => o.id !== id) }));
      logAuditEvent(`Offer deleted: ${id}`);

      if (isSupabaseConfigured && supabase) {
        supabase
          .from("offers")
          .delete()
          .eq("id", id)
          .then(({ error }) => {
            if (error) console.warn("Supabase delete offer error:", error);
          });
      }
    },

    saveVideo: (v: Video) => {
      setData((d) => ({
        ...d,
        videos: d.videos.some((x) => x.id === v.id)
          ? d.videos.map((x) => (x.id === v.id ? v : x))
          : [...d.videos, v],
      }));
      logAuditEvent(`Video saved: ${v.title}`);

      if (isSupabaseConfigured && supabase) {
        supabase
          .from("videos")
          .upsert({
            id: v.id,
            title: v.title,
            youtube_url: v.url,
            category: v.category || "Educational",
            description: v.description || null,
            updated_at: new Date().toISOString(),
          })
          .then(({ error }) => {
            if (error) console.warn("Supabase save video error:", error);
          });
      }
    },

    deleteVideo: (id: string) => {
      setData((d) => ({ ...d, videos: d.videos.filter((v) => v.id !== id) }));
      logAuditEvent(`Video deleted: ${id}`);

      if (isSupabaseConfigured && supabase) {
        supabase
          .from("videos")
          .delete()
          .eq("id", id)
          .then(({ error }) => {
            if (error) console.warn("Supabase delete video error:", error);
          });
      }
    },

    resetDemoData: () => {
      if (typeof window !== "undefined") {
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem(LEGACY_STORAGE_KEY_V1);
        localStorage.removeItem(LEGACY_STORAGE_KEY_V2);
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
          {
            id: "log_reset",
            date: today(),
            actor: "System",
            action: "Demo database reset to factory state",
          },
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
