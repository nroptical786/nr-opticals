import { apiFetch } from "./api-fetch";
import { createContext, useContext, useMemo, useState, useEffect, type ReactNode } from "react";
import * as demo from "./demo-data";
import { nextMonthlyBilling } from "./format";
import { verifyPin } from "./auth-crypto";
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
  MembershipPlan,
  SubscriptionEvent,
  UserAccount,
  Video,
  Visit,
} from "./types";
import { isSupabaseConfigured, supabase } from "./supabase";
import {
  rowToCustomer,
  customerToRow,
  rowToAccount,
  accountToRow,
  rowToSubscription,
  subscriptionToRow,
  rowToPayment,
  paymentToRow,
  rowToVisit,
  visitToRow,
  rowToPrescription,
  prescriptionToRow,
  rowToAppointment,
  appointmentToRow,
  rowToPurchase,
  purchaseToRow,
  rowToOffer,
  offerToRow,
  rowToVideo,
  videoToRow,
  rowToMembershipPlan,
  rowToShopSettings,
  shopSettingsToRow,
} from "./db-mappers";

const STORAGE_KEY = "opticare_store_v3_clean";
const LEGACY_STORAGE_KEY_V1 = "opticare_store_v1";
const LEGACY_STORAGE_KEY_V2 = "opticare_store_v2";
const SESSION_STORAGE_KEY = "nr_optical_auth_session";
const LEGACY_SESSION_STORAGE_KEY = "opticare_auth_session";
const LOCAL_STORAGE_SESSION_KEY = "nr_optical_persistent_session";
const LOCAL_STORAGE_TOKEN_KEY = "nr_optical_session_token";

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

const getApiUrl = (path: string): string => {
  if (typeof window !== "undefined" && window.location && window.location.origin) {
    return `${window.location.origin}${path}`;
  }
  return path;
};

interface StoredData {
  role: Role;
  currentAccountId: string | null;
  customerId: string;
  sessionToken: string;
  accounts: UserAccount[];
  settings: ShopSettings;
  customers: Customer[];
  subscriptions: Subscription[];
  plans: MembershipPlan[];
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
    customerId: "",
    sessionToken: "",
    accounts: [],
    settings: demo.demoSettings,
    customers: [],
    subscriptions: [],
    plans: [
      {
        id: "plan-monthly-20",
        planCode: "opticare_monthly_20",
        name: "Care Plus Monthly",
        description: "Comprehensive vision testing, 70% off frames and glasses, digital records",
        amountInr: 20,
        billingInterval: "monthly",
        isActive: true,
        isRecommended: true,
        displayOrder: 1,
        createdAt: "2026-10-25",
      },
    ],
    payments: [],
    visits: [],
    prescriptions: [],
    purchases: [],
    appointments: [],
    subEvents: [],
    offers: [],
    videos: [],
    auditLogs: [],
  };

  let initialRole: Role = "guest";
  let initialAccountId: string | null = null;
  let initialCustomerId = "";
  let initialToken = "";

  if (typeof window !== "undefined") {
    try {
      // Purge legacy v1 and v2 formats
      localStorage.removeItem(LEGACY_STORAGE_KEY_V1);
      localStorage.removeItem(LEGACY_STORAGE_KEY_V2);

      // Restore active user session across browser refreshes and browser restarts
      let savedSession = localStorage.getItem(LOCAL_STORAGE_SESSION_KEY);
      if (!savedSession) {
        savedSession =
          sessionStorage.getItem(SESSION_STORAGE_KEY) ||
          sessionStorage.getItem(LEGACY_SESSION_STORAGE_KEY);
      }
      if (savedSession) {
        const parsed = JSON.parse(savedSession);
        if (parsed && typeof parsed.role === "string" && parsed.role !== "guest") {
          initialRole = parsed.role as Role;
          initialAccountId = parsed.currentAccountId || null;
          initialCustomerId = parsed.customerId || "";
        }
      }
      initialToken = sessionStorage.getItem("opticare_session_token") || "";
      initialToken =
        localStorage.getItem(LOCAL_STORAGE_TOKEN_KEY) ||
        sessionStorage.getItem(LOCAL_STORAGE_TOKEN_KEY) ||
        sessionStorage.getItem("opticare_session_token") ||
        "";
    } catch (e) {
      console.warn("Storage cleanup/session initialization warning:", e);
    }
  }

  return {
    ...fallback,
    role: initialRole,
    currentAccountId: initialAccountId,
    customerId: initialCustomerId,
    sessionToken: initialToken,
  };
}

function useAppState() {
  const [data, setData] = useState<StoredData>(loadInitialData);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  // Bumped to re-read everything from the database (after saves, on tab focus, every minute).
  const [syncNonce, setSyncNonce] = useState(0);
  const refreshData = () => setSyncNonce((n) => n + 1);

  // Sync session authentication state to localStorage and sessionStorage
  useEffect(() => {
    if (typeof window !== "undefined") {
      try {
        if (data.role === "guest") {
          localStorage.removeItem(LOCAL_STORAGE_SESSION_KEY);
          localStorage.removeItem(LOCAL_STORAGE_TOKEN_KEY);
          sessionStorage.removeItem(SESSION_STORAGE_KEY);
          sessionStorage.removeItem(LEGACY_SESSION_STORAGE_KEY);
          sessionStorage.removeItem("opticare_session_token");
        } else {
          const payload = JSON.stringify({
            role: data.role,
            currentAccountId: data.currentAccountId,
            customerId: data.customerId,
          });
          localStorage.setItem(LOCAL_STORAGE_SESSION_KEY, payload);
          sessionStorage.setItem(SESSION_STORAGE_KEY, payload);
          if (data.sessionToken) {
            localStorage.setItem(LOCAL_STORAGE_TOKEN_KEY, data.sessionToken);
            sessionStorage.setItem("opticare_session_token", data.sessionToken);
          }
        }
      } catch (e) {
        console.warn("Failed to persist session to storage:", e);
      }
    }
  }, [data.role, data.currentAccountId, data.customerId, data.sessionToken]);

  // Keep the app's role in step with the Lovable Cloud session: restore it after a reload
  // and return to guest when the session ends.
  useEffect(() => {
    if (typeof window === "undefined" || process.env["VITEST"]) {
      setIsAuthLoading(false);
      return;
    }

    let cancelled = false;

    const restore = async () => {
      try {
        const { data: sess } = await supabase.auth.getSession();
        if (cancelled) return;

        if (!sess.session) {
          setData((d) =>
            d.role === "guest"
              ? d
              : { ...d, role: "guest", currentAccountId: null, customerId: "", sessionToken: "" }
          );
          return;
        }

        const res = await apiFetch("/api/auth/session");
        if (cancelled) return;

        if (res.ok) {
          const info = (await res.json()) as {
            authenticated: boolean;
            role?: Role;
            accountId?: string;
            customerId?: string;
          };
          if (cancelled) return;
          if (info.authenticated && info.role) {
            setData((d) => {
              const next = {
                role: info.role as Role,
                currentAccountId: info.accountId || d.currentAccountId,
                customerId: info.customerId ?? d.customerId,
                sessionToken: sess.session?.access_token || d.sessionToken,
              };
              if (
                d.role === next.role &&
                d.currentAccountId === next.currentAccountId &&
                d.customerId === next.customerId &&
                d.sessionToken === next.sessionToken
              ) {
                return d;
              }
              return { ...d, ...next };
            });
          }
        }
      } catch {
        // Offline: keep the last known role until the network returns.
      } finally {
        if (!cancelled) setIsAuthLoading(false);
      }
    };

    void restore();

    // Pick up role or status changes made by a Master Admin on another device without a reload.
    const revalidate = () => {
      if (document.visibilityState !== "visible") return;
      void restore();
      setSyncNonce((n) => n + 1);
    };
    const interval = window.setInterval(revalidate, 60_000);
    window.addEventListener("focus", revalidate);
    document.addEventListener("visibilitychange", revalidate);

    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        setData((d) => ({
          ...d,
          role: "guest",
          currentAccountId: null,
          customerId: "",
          sessionToken: "",
        }));
      }
    });

    return () => {
      cancelled = true;
      window.clearInterval(interval);
      window.removeEventListener("focus", revalidate);
      document.removeEventListener("visibilitychange", revalidate);
      sub.subscription.unsubscribe();
    };
  }, []);

// Hydrate from live Supabase if configured (Role-aware & performance optimized)
useEffect(() => {
  if (!isSupabaseConfigured || !supabase) return;

  let isMounted = true;

  async function hydrateFromSupabase() {
    try {
      // 1. Authoritative Cloud Data Synchronization via Server API
      const sessionToken =
        data.sessionToken ||
        (typeof window !== "undefined" ? sessionStorage.getItem("opticare_session_token") : "") ||
        "";

      if (data.role !== "guest" && typeof window !== "undefined" && !process.env["VITEST"]) {
        try {
          const syncRes = await apiFetch(getApiUrl("/api/data/sync"), {
            headers: {
              ...(sessionToken ? { Authorization: `Bearer ${sessionToken}` } : {}),
            },
          });
          if (syncRes.ok) {
            const syncJson = await syncRes.json();
            if (syncJson.success && syncJson.data) {
              const d = syncJson.data;
              if (!isMounted) return;
              setData((prev) => {
                const nextSettings = d.shopSettings
                  ? rowToShopSettings(d.shopSettings, prev.settings)
                  : prev.settings;
                const nextOffers =
                  Array.isArray(d.offers) ? d.offers.map(rowToOffer) : prev.offers;
                const nextVideos =
                  Array.isArray(d.videos) ? d.videos.map(rowToVideo) : prev.videos;
                const nextCustomers =
                  Array.isArray(d.profiles)
                    ? d.profiles.map(rowToCustomer)
                    : prev.customers;
                const nextAccounts =
                  Array.isArray(d.accounts)
                    ? d.accounts.map(rowToAccount)
                    : prev.accounts;
                const nextSubscriptions = Array.isArray(d.subscriptions)
                  ? d.subscriptions.map((s: Record<string, unknown>) =>
                    rowToSubscription(s, nextSettings.membershipPrice),
                  )
                  : prev.subscriptions;
                const nextPayments = Array.isArray(d.payments)
                  ? d.payments.map(rowToPayment)
                  : prev.payments;
                const nextVisits = Array.isArray(d.visits)
                  ? d.visits.map(rowToVisit)
                  : prev.visits;
                const nextPrescriptions = Array.isArray(d.prescriptions)
                  ? d.prescriptions.map(rowToPrescription)
                  : prev.prescriptions;
                const nextAppointments = Array.isArray(d.appointments)
                  ? d.appointments.map(rowToAppointment)
                  : prev.appointments;
                const nextPurchases = Array.isArray(d.purchases)
                  ? d.purchases.map(rowToPurchase)
                  : prev.purchases;
                const nextAuditLogs: AuditLog[] =
                  Array.isArray(d.auditLogs)
                    ? d.auditLogs.map((l: Record<string, unknown>) => ({
                      id: String(l["id"] ?? ""),
                      date: l["created_at"] ? String(l["created_at"]).slice(0, 10) : today(),
                      actor: String(l["actor"] ?? ""),
                      actorRole: (l["actor_role"] as Role) || "admin",
                      action: String(l["action"] ?? ""),
                      targetCustomerId: l["target_customer_id"]
                        ? String(l["target_customer_id"])
                        : undefined,
                      details: l["details"] ? String(l["details"]) : undefined,
                    }))
                    : prev.auditLogs;

                return {
                  ...prev,
                  settings: nextSettings,
                  offers: nextOffers,
                  videos: nextVideos,
                  customers: nextCustomers,
                  accounts: nextAccounts,
                  subscriptions: nextSubscriptions,
                  payments: nextPayments,
                  visits: nextVisits,
                  prescriptions: nextPrescriptions,
                  appointments: nextAppointments,
                  purchases: nextPurchases,
                  auditLogs: nextAuditLogs,
                };
              });
              return;
            }
          }
        } catch (syncErr) {
          console.warn("Cloud sync fetch notice, attempting client query:", syncErr);
        }
      }

      // Base public records: shop_settings, offers, videos.
      // Staff read the full settings row; everyone else gets only the public
      // shop details through get_public_shop_settings (internal settings stay hidden).
      const isStaffRole = data.role === "admin" || data.role === "master_admin";
      const loadSettings = (): PromiseLike<{ data: Record<string, unknown> | null }> =>
        isStaffRole
          ? supabase!.from("shop_settings").select("*").limit(1).maybeSingle()
          : (
            supabase as unknown as {
              rpc: (fn: string) => {
                maybeSingle: () => PromiseLike<{ data: Record<string, unknown> | null }>;
              };
            }
          )
            .rpc("get_public_shop_settings")
            .maybeSingle();
      const [{ data: sett }, { data: offs }, { data: vids }, { data: plns }] = await Promise.all([
        loadSettings(),
        supabase!.from("offers").select("*").order("created_at", { ascending: false }),
        supabase!.from("videos").select("*").order("display_order", { ascending: true }),
        supabase!.from("membership_plans").select("*").order("display_order", { ascending: true }),
      ]);

      if (!isMounted) return;

      let profs: Record<string, unknown>[] | null = null;
      let accs: Record<string, unknown>[] | null = null;
      let subs: Record<string, unknown>[] | null = null;
      let pays: Record<string, unknown>[] | null = null;
      let vsts: Record<string, unknown>[] | null = null;
      let rxs: Record<string, unknown>[] | null = null;
      let appts: Record<string, unknown>[] | null = null;
      let purchs: Record<string, unknown>[] | null = null;
      let logs: Record<string, unknown>[] | null = null;

      if (data.role === "admin" || data.role === "master_admin") {
        const [
          resProfs,
          resAccs,
          resSubs,
          resPays,
          resVsts,
          resRxs,
          resAppts,
          resPurchs,
          resLogs,
        ] = await Promise.all([
          supabase!
            .from("profiles")
            .select("*")
            .order("created_at", { ascending: false })
            .limit(200),
          supabase!
            .from("accounts")
            .select(
              "id, mobile, name, role, status, must_change_pin, failed_attempts, locked_until, created_at, updated_at",
            ),
          supabase!
            .from("subscriptions")
            .select("*")
            .order("created_at", { ascending: false })
            .limit(200),
          supabase!
            .from("payments")
            .select("*")
            .order("created_at", { ascending: false })
            .limit(200),
          supabase!
            .from("visits")
            .select("*")
            .order("visit_date", { ascending: false })
            .limit(200),
          supabase!
            .from("prescriptions")
            .select("*")
            .order("prescription_date", { ascending: false })
            .limit(200),
          supabase!
            .from("appointments")
            .select("*")
            .order("appointment_date", { ascending: false })
            .limit(200),
          supabase!
            .from("purchases")
            .select("*")
            .order("purchase_date", { ascending: false })
            .limit(200),
          supabase!
            .from("audit_logs")
            .select("*")
            .order("created_at", { ascending: false })
            .limit(50),
        ]);
        profs = resProfs.data;
        accs = resAccs.data;
        subs = resSubs.data;
        pays = resPays.data;
        vsts = resVsts.data;
        rxs = resRxs.data;
        appts = resAppts.data;
        purchs = resPurchs.data;
        logs = resLogs.data;
      } else if (data.role === "customer" && data.customerId) {
        const [resProfs, resSubs, resPays, resVsts, resRxs, resAppts, resPurchs] =
          await Promise.all([
            supabase!.from("profiles").select("*").eq("id", data.customerId).maybeSingle(),
            supabase!.from("subscriptions").select("*").eq("customer_id", data.customerId),
            supabase!
              .from("payments")
              .select("*")
              .eq("customer_id", data.customerId)
              .order("created_at", { ascending: false }),
            supabase!
              .from("visits")
              .select("*")
              .eq("customer_id", data.customerId)
              .order("visit_date", { ascending: false }),
            supabase!
              .from("prescriptions")
              .select("*")
              .eq("customer_id", data.customerId)
              .order("prescription_date", { ascending: false }),
            supabase!
              .from("appointments")
              .select("*")
              .eq("customer_id", data.customerId)
              .order("appointment_date", { ascending: false }),
            supabase!
              .from("purchases")
              .select("*")
              .eq("customer_id", data.customerId)
              .order("purchase_date", { ascending: false }),
          ]);
        profs = resProfs.data ? [resProfs.data] : null;
        subs = resSubs.data;
        pays = resPays.data;
        vsts = resVsts.data;
        rxs = resRxs.data;
        appts = resAppts.data;
        purchs = resPurchs.data;
      }

      if (!isMounted) return;

      setData((prev) => {
        const nextSettings = sett ? rowToShopSettings(sett, prev.settings) : prev.settings;
        const nextOffers = Array.isArray(offs) ? offs.map(rowToOffer) : prev.offers;
        const nextVideos = Array.isArray(vids) ? vids.map(rowToVideo) : prev.videos;
        const nextPlans = Array.isArray(plns) && plns.length > 0 ? plns.map(rowToMembershipPlan) : prev.plans;

        const nextCustomers = Array.isArray(profs)
          ? profs.map(rowToCustomer)
          : prev.customers;

        const nextAccounts = Array.isArray(accs) ? accs.map(rowToAccount) : prev.accounts;

        const nextSubscriptions = Array.isArray(subs)
          ? subs.map((s) => rowToSubscription(s, nextSettings.membershipPrice))
          : prev.subscriptions;

        const nextPayments = Array.isArray(pays) ? pays.map(rowToPayment) : prev.payments;
        const nextVisits = Array.isArray(vsts) ? vsts.map(rowToVisit) : prev.visits;

        const nextPrescriptions = Array.isArray(rxs)
          ? rxs.map(rowToPrescription)
          : prev.prescriptions;
        const nextAppointments = Array.isArray(appts)
          ? appts.map(rowToAppointment)
          : prev.appointments;

        const nextPurchases = Array.isArray(purchs) ? purchs.map(rowToPurchase) : prev.purchases;

        const nextAuditLogs: AuditLog[] =
          Array.isArray(logs)
            ? logs.map((l: Record<string, unknown>) => ({
              id: String(l["id"] ?? ""),
              date: l["created_at"] ? String(l["created_at"]).slice(0, 10) : today(),
              actor: String(l["actor"] ?? ""),
              actorRole: (l["actor_role"] as Role) || "admin",
              action: String(l["action"] ?? ""),
              targetCustomerId: l["target_customer_id"]
                ? String(l["target_customer_id"])
                : undefined,
              details: l["details"] ? String(l["details"]) : undefined,
            }))
            : prev.auditLogs;

        return {
          ...prev,
          settings: nextSettings,
          offers: nextOffers,
          videos: nextVideos,
          plans: nextPlans,
          customers: nextCustomers,
          accounts: nextAccounts,
          subscriptions: nextSubscriptions,
          payments: nextPayments,
          visits: nextVisits,
          prescriptions: nextPrescriptions,
          appointments: nextAppointments,
          purchases: nextPurchases,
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
}, [data.role, data.customerId, syncNonce]);

// Real-time synchronization across devices and browser sessions
useEffect(() => {
  if (!isSupabaseConfigured || !supabase) return;

  const channel = supabase
    .channel("opticare_realtime_sync")
    .on("postgres_changes", { event: "*", schema: "public", table: "profiles" }, (payload) => {
      if (payload.eventType === "INSERT") {
        const row = rowToCustomer(payload.new);
        setData((d) => ({
          ...d,
          customers: [row, ...d.customers.filter((c) => c.id !== row.id)],
        }));
      } else if (payload.eventType === "UPDATE") {
        const row = rowToCustomer(payload.new);
        setData((d) => ({
          ...d,
          customers: d.customers.map((c) => (c.id === row.id ? row : c)),
        }));
      } else if (payload.eventType === "DELETE") {
        setData((d) => ({
          ...d,
          customers: d.customers.filter((c) => c.id !== String(payload.old?.["id"])),
        }));
      }
    })
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "subscriptions" },
      (payload) => {
        if (payload.eventType === "INSERT" || payload.eventType === "UPDATE") {
          const row = rowToSubscription(payload.new);
          setData((d) => ({
            ...d,
            subscriptions: [row, ...d.subscriptions.filter((s) => s.id !== row.id)],
          }));
        } else if (payload.eventType === "DELETE") {
          setData((d) => ({
            ...d,
            subscriptions: d.subscriptions.filter((s) => s.id !== String(payload.old?.["id"])),
          }));
        }
      },
    )
    .on("postgres_changes", { event: "*", schema: "public", table: "payments" }, (payload) => {
      if (payload.eventType === "INSERT" || payload.eventType === "UPDATE") {
        const row = rowToPayment(payload.new);
        setData((d) => ({
          ...d,
          payments: [row, ...d.payments.filter((p) => p.id !== row.id)],
        }));
      } else if (payload.eventType === "DELETE") {
        setData((d) => ({
          ...d,
          payments: d.payments.filter((p) => p.id !== String(payload.old?.["id"])),
        }));
      }
    })
    .on("postgres_changes", { event: "*", schema: "public", table: "visits" }, (payload) => {
      if (payload.eventType === "INSERT" || payload.eventType === "UPDATE") {
        const row = rowToVisit(payload.new);
        setData((d) => ({
          ...d,
          visits: [row, ...d.visits.filter((v) => v.id !== row.id)],
        }));
      } else if (payload.eventType === "DELETE") {
        setData((d) => ({
          ...d,
          visits: d.visits.filter((v) => v.id !== String(payload.old?.["id"])),
        }));
      }
    })
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "prescriptions" },
      (payload) => {
        if (payload.eventType === "INSERT" || payload.eventType === "UPDATE") {
          const row = rowToPrescription(payload.new);
          setData((d) => ({
            ...d,
            prescriptions: [row, ...d.prescriptions.filter((p) => p.id !== row.id)],
          }));
        } else if (payload.eventType === "DELETE") {
          setData((d) => ({
            ...d,
            prescriptions: d.prescriptions.filter((p) => p.id !== String(payload.old?.["id"])),
          }));
        }
      },
    )
    .on(
      "postgres_changes",
      { event: "*", schema: "public", table: "appointments" },
      (payload) => {
        if (payload.eventType === "INSERT" || payload.eventType === "UPDATE") {
          const row = rowToAppointment(payload.new);
          setData((d) => ({
            ...d,
            appointments: [row, ...d.appointments.filter((a) => a.id !== row.id)],
          }));
        } else if (payload.eventType === "DELETE") {
          setData((d) => ({
            ...d,
            appointments: d.appointments.filter((a) => a.id !== String(payload.old?.["id"])),
          }));
        }
      },
    )
    .on("postgres_changes", { event: "*", schema: "public", table: "offers" }, (payload) => {
      if (payload.eventType === "INSERT" || payload.eventType === "UPDATE") {
        const row = rowToOffer(payload.new);
        setData((d) => ({
          ...d,
          offers: [row, ...d.offers.filter((o) => o.id !== row.id)],
        }));
      } else if (payload.eventType === "DELETE") {
        setData((d) => ({
          ...d,
          offers: d.offers.filter((o) => o.id !== String(payload.old?.["id"])),
        }));
      }
    })
    .on(
      "postgres_changes",
      { event: "UPDATE", schema: "public", table: "shop_settings" },
      (payload) => {
        setData((d) => ({
          ...d,
          settings: rowToShopSettings(payload.new, d.settings),
        }));
      },
    )
    .subscribe();

  return () => {
    supabase?.removeChannel(channel);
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

  if (typeof window !== "undefined" && !process.env["VITEST"]) {
    const token = data.sessionToken || sessionStorage.getItem("opticare_session_token") || "";
    apiFetch(getApiUrl("/api/audit-logs"), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        actor: log.actor,
        actorRole: log.actorRole,
        action: log.action,
        targetCustomerId: isUuid(log.targetCustomerId) ? log.targetCustomerId : undefined,
        details: log.details,
      }),
    }).catch(() => { });
  } else if (isSupabaseConfigured && supabase) {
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

  const setSubStatus = async (
    cid: string,
    status: Subscription["status"],
    note: string,
  ): Promise<{ success: boolean; error?: string }> => {
    const prevSub = data.subscriptions.find((s) => s.customerId === cid);
    setData((d) => {
      const exists = d.subscriptions.some((s) => s.customerId === cid);
      if (!exists) {
        const newSub: Subscription = {
          id: uid("sub"),
          customerId: cid,
          status,
          price: d.settings.membershipPrice || 20,
          startedAt: today(),
          nextBillingAt: status === "active" ? nextMonthlyBilling(today()) : null,
          ...(status === "cancelled" ? { cancellationDate: today() } : {}),
        };
        return { ...d, subscriptions: [newSub, ...d.subscriptions] };
      }
      return {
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
      };
    });

    logEvent(cid, note);
    logAuditEvent(`Subscription status updated to ${status} for customer ${cid}`, cid, note);

    if (isSupabaseConfigured && supabase) {
      let targetUuid = cid;
      if (!isUuid(cid)) {
        const acc = data.accounts.find((a) => a.id === cid || a.mobile === cid);
        if (acc?.customerId && isUuid(acc.customerId)) {
          targetUuid = acc.customerId;
        }
      }

      if (isUuid(targetUuid)) {
        try {
          const { data: existingSub } = await supabase
            .from("subscriptions")
            .select("id")
            .eq("customer_id", targetUuid)
            .maybeSingle();

          if (existingSub) {
            const { error } = await supabase
              .from("subscriptions")
              .update({
                status,
                next_billing_at: status === "active" ? nextMonthlyBilling(today()) : null,
                cancelled_at: status === "cancelled" ? new Date().toISOString() : null,
                cancellation_reason: status === "cancelled" ? note : null,
                updated_at: new Date().toISOString(),
              })
              .eq("customer_id", targetUuid);

            if (error) {
              console.warn("Supabase update subscription error:", error);
              if (prevSub) {
                setData((d) => ({
                  ...d,
                  subscriptions: d.subscriptions.map((s) => (s.customerId === cid ? prevSub : s)),
                }));
              }
              return { success: false, error: error.message };
            }
          } else {
            const { error: insErr } = await supabase.from("subscriptions").insert({
              customer_id: targetUuid,
              status,
              price_inr: data.settings.membershipPrice || 20,
              started_at: today(),
              next_billing_at: status === "active" ? nextMonthlyBilling(today()) : null,
            });
            if (insErr) {
              console.warn("Supabase insert subscription error:", insErr);
              return { success: false, error: insErr.message };
            }
          }
        } catch (e: any) {
          console.warn("Error updating subscription:", e);
        }
      }
    }
    return { success: true };
  };

          /** Send an account change to the server and apply the saved row it returns. */
          const saveAccountChange = async (
            path: string,
            body: Record<string, unknown>,
          ): Promise<{ success: boolean; error?: string }> => {
            try {
              const res = await apiFetch(path, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(body),
              });
              let json: { success?: boolean; error?: string; account?: Record<string, unknown> } = {};
              try {
                json = await res.json();
              } catch {
                return { success: false, error: "The server sent an unexpected reply. Please try again." };
              }
              if (!res.ok || !json.success) {
                return { success: false, error: json.error || "The change was not saved." };
              }
              if (json.account) {
                const saved = rowToAccount(json.account);
                setData((d) => ({
                  ...d,
                  accounts: d.accounts.map((a) => (a.id === saved.id ? { ...a, ...saved } : a)),
                }));
              }
              refreshData();
              return { success: true };
            } catch {
              return { success: false, error: "Unable to reach the server. Please try again." };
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
            sessionToken: data.sessionToken,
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
            refreshData,

            /**
             * Authenticate with account ID or 10-digit mobile number and 6-digit PIN.
             * Enforces rate limiting (5 attempts = 15 min temporary lockout) and constant-time-like generic errors.
             */
            /**
             * Authenticate with account ID or 10-digit mobile number and 6-digit PIN.
             * Enforces server-side authentication (C1), server lockout tracking, and secure HTTP session.
             */
            signInWithPin: async (
              identifier: string,
              pin: string,
            ): Promise<{
              success: boolean;
              role?: Role | undefined;
              error?: string | undefined;
              locked?: boolean | undefined;
              accountId?: string | undefined;
              mustChangePin?: boolean | undefined;
            }> => {
              try {
                const res = await apiFetch("/api/auth/verify-pin", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ identifier, pin }),
                });

                const result = (await res.json()) as {
                  success: boolean;
                  role?: Role;
                  accountId?: string;
                  customerId?: string;
                  mustChangePin?: boolean;
                  token?: string;
                  session?: { access_token: string; refresh_token: string };
                  error?: string;
                  locked?: boolean;
                };

                if (res.ok && result.success && result.session) {
                  const { error: sessionErr } = await supabase.auth.setSession({
                    access_token: result.session.access_token,
                    refresh_token: result.session.refresh_token,
                  });
                  if (sessionErr) {
                    return { success: false, error: "Could not start your session. Please try again." };
                  }
                }

                if (res.ok && result.success) {
                  const effectiveRole = result.role || "customer";
                  const effectiveAccountId = result.accountId || identifier;
                  const effectiveCustomerId =
                    result.customerId ||
                    (effectiveRole === "customer" ? effectiveAccountId : data.customerId);

                  if (result.token && typeof window !== "undefined") {
                    try {
                      localStorage.setItem(LOCAL_STORAGE_TOKEN_KEY, result.token);
                      sessionStorage.setItem("opticare_session_token", result.token);
                      sessionStorage.setItem(LOCAL_STORAGE_TOKEN_KEY, result.token);
                    } catch (e) {
                      console.warn("Could not save session token:", e);
                    }
                  }

                  setData((d) => ({
                    ...d,
                    role: effectiveRole,
                    currentAccountId: effectiveAccountId,
                    customerId: effectiveCustomerId,
                    sessionToken: result.token || d.sessionToken || "",
                  }));

                  logAuditEvent(
                    `User authenticated via server-verified 6-digit PIN as ${effectiveRole}`,
                    effectiveCustomerId,
                    `Account: ${effectiveAccountId}`,
                  );

                  return {
                    success: true,
                    role: effectiveRole,
                    accountId: effectiveAccountId,
                    mustChangePin: Boolean(result.mustChangePin),
                  };
                }

                return {
                  success: false,
                  error: result.error || "Authentication failed. Please verify credentials.",
                  ...(result.locked !== undefined ? { locked: result.locked } : {}),
                };
              } catch {
                // In browser production runtime, never silently fall back to client-side credential verification
                if (typeof window !== "undefined" && !process.env["VITEST"]) {
                  return {
                    success: false,
                    error: "Unable to reach authentication server. Please verify your internet connection.",
                  };
                }

                // Offline Vitest test runner fallback only
                const cleanIdent = identifier.trim().toLowerCase();
                const cleanMobile = identifier.replace(/\D/g, "");
                const account = data.accounts.find(
                  (a) =>
                    a.id.toLowerCase() === cleanIdent ||
                    (cleanMobile.length >= 10 && a.mobile.endsWith(cleanMobile.slice(-10))),
                );

                if (!account) {
                  return { success: false, error: "Invalid ID/Mobile number or PIN." };
                }

                if (account.status === "disabled") {
                  return {
                    success: false,
                    error: "This account has been disabled. Please contact Master Admin.",
                  };
                }

                const now = Date.now();
                if (account.lockedUntil && new Date(account.lockedUntil).getTime() > now) {
                  const remainingMinutes = Math.ceil(
                    (new Date(account.lockedUntil).getTime() - now) / 60000,
                  );
                  return {
                    success: false,
                    locked: true,
                    error: `Account is temporarily locked due to repeated failed attempts. Please retry in ${remainingMinutes} minute(s).`,
                  };
                }

                if (account.salt && account.pinHash) {
                  const isValid = await verifyPin(pin, account.salt, account.pinHash);
                  if (!isValid) {
                    const nextAttempts = (account.failedAttempts || 0) + 1;
                    const threshold = data.settings.lockoutThreshold || 5;
                    const lockDuration = data.settings.lockoutDurationMinutes || 30;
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
                }

                setData((d) => ({
                  ...d,
                  role: account.role,
                  currentAccountId: account.id,
                  customerId: account.role === "customer" ? account.id : d.customerId,
                  accounts: d.accounts.map((a) =>
                    a.id === account.id
                      ? {
                          ...a,
                          failedAttempts: 0,
                          lockedUntil: null,
                          status: "active",
                          updatedAt: today(),
                        }
                      : a,
                  ),
                }));

                return {
                  success: true,
                  role: account.role,
                  accountId: account.id,
                  mustChangePin: Boolean(account.mustChangePin),
                };
              }
            },

              /**
               * Sets verified authenticated session state (only invoked after server-side session confirmation).
               */
              setAuthenticatedSession: async (session: {
                role: Role;
                accountId: string;
                customerId?: string | undefined;
                token?: string | undefined;
                session?: { access_token: string; refresh_token: string } | undefined;
              }) => {
                if (session.session) {
                  await supabase.auth.setSession({
                    access_token: session.session.access_token,
                    refresh_token: session.session.refresh_token,
                  });
                  session.token = session.session.access_token;
                }
                if (session.token && typeof window !== "undefined") {
                  try {
                    localStorage.setItem(LOCAL_STORAGE_TOKEN_KEY, session.token);
                    sessionStorage.setItem("opticare_session_token", session.token);
                    sessionStorage.setItem(LOCAL_STORAGE_TOKEN_KEY, session.token);
                  } catch (e) {
                    console.warn("Could not save session token:", e);
                  }
                }

                setData((d) => ({
                  ...d,
                  role: session.role,
                  currentAccountId: session.accountId,
                  sessionToken: session.token || d.sessionToken || "",
                  customerId:
                    session.customerId !== undefined
                      ? session.customerId
                      : session.role === "customer"
                        ? session.accountId
                        : d.customerId,
                }));
                logAuditEvent(
                  `User session established as ${session.role}`,
                  session.customerId || (session.role === "customer" ? session.accountId : undefined),
                );
              },

                signOut: async () => {
                  try {
                    if (typeof window !== "undefined") {
                      await supabase.auth.signOut();
                    }
                  } catch {
                    // ignore network error on logout
                  }
                  if (typeof window !== "undefined") {
                    try {
                      localStorage.removeItem(LOCAL_STORAGE_SESSION_KEY);
                      localStorage.removeItem(LOCAL_STORAGE_TOKEN_KEY);
                      sessionStorage.removeItem(SESSION_STORAGE_KEY);
                      sessionStorage.removeItem(LEGACY_SESSION_STORAGE_KEY);
                      sessionStorage.removeItem("opticare_session_token");
                    } catch (e) {
                      console.warn("Failed to clear session storage:", e);
                    }
                  }
                  setData((d) => ({
                    ...d,
                    role: "guest",
                    currentAccountId: null,
                    customerId: "",
                    sessionToken: "",
                  }));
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

                    // Attempt secure server-side update first
                    try {
                      if (typeof window !== "undefined") {
                        const token = data.sessionToken || sessionStorage.getItem("opticare_session_token") || "";
                        const headers: Record<string, string> = { "Content-Type": "application/json" };
                        if (token) headers["Authorization"] = `Bearer ${token}`;

                        const res = await apiFetch("/api/auth/update-pin", {
                          method: "POST",
                          credentials: "include",
                          headers,
                          body: JSON.stringify({ currentPin, newPin }),
                        });
                        const json = await res.json();
                        if (res.ok && json.success) {
                          setData((d) => ({
                            ...d,
                            accounts: d.accounts.map((a) =>
                              a.id === accountId
                                ? {
                                  ...a,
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
                          return { success: true };
                        } else if (!res.ok) {
                          return { success: false, error: json.error || "Failed to update PIN" };
                        }
                      }
                    } catch {
                      return { success: false, error: "Unable to reach the server. Please try again." };
                    }
                    return { success: false, error: "Failed to update PIN" };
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

                      // Safeguard: ordinary admin cannot reset staff PINs (also enforced on the server)
                      if (data.role === "admin" && target.role !== "customer") {
                        return {
                          success: false,
                          error: "Unauthorized: Store Admins cannot reset staff credentials",
                        };
                      }

                      try {
                        const res = await apiFetch("/api/admin/reset-pin", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ accountId: targetAccountId, newPin }),
                        });
                        const json = (await res.json()) as { success: boolean; error?: string };
                        if (!res.ok || !json.success) {
                          return { success: false, error: json.error || "Could not reset PIN" };
                        }
                      } catch {
                        return { success: false, error: "Unable to reach the server. Please try again." };
                      }

                      setData((d) => ({
                        ...d,
                        accounts: d.accounts.map((a) =>
                          a.id === targetAccountId
                            ? {
                              ...a,
                              failedAttempts: 0,
                              lockedUntil: null,
                              mustChangePin: true,
                              status: a.status === "locked" ? "active" : a.status,
                              updatedAt: today(),
                            }
                            : a,
                        ),
                      }));

                      logAuditEvent(
                        `Admin-assisted PIN reset completed for ${targetAccountId} by ${operatorId}`,
                        undefined,
                        `Role: ${target.role}`,
                      );
                      return { success: true };
                    },

                      /**
                       * Role management. Nothing changes on screen until the database confirms the new role;
                       * the server protects the last Master Admin and re-checks Master Admin rights.
                       */
                      updateAccountRole: async (
                        targetAccountId: string,
                        newRole: Role,
                      ): Promise<{ success: boolean; error?: string }> => {
                        const target = data.accounts.find((a) => a.id === targetAccountId);
                        if (!target) return { success: false, error: "Account not found" };
                        const result = await saveAccountChange("/api/admin/account-role", {
                          accountId: targetAccountId,
                          role: newRole,
                        });
                        if (result.success) {
                          logAuditEvent(`Role changed for account ${targetAccountId} from ${target.role} to ${newRole}`);
                        }
                        return result;
                      },

                        /**
                         * Account status management: Activate, Disable, or Lock. Saved before it is shown.
                         */
                        updateAccountStatus: async (
                          targetAccountId: string,
                          newStatus: AccountStatus,
                        ): Promise<{ success: boolean; error?: string }> => {
                          const target = data.accounts.find((a) => a.id === targetAccountId);
                          if (!target) return { success: false, error: "Account not found" };
                          const result = await saveAccountChange("/api/admin/account-status", {
                            accountId: targetAccountId,
                            status: newStatus,
                          });
                          if (result.success) {
                            logAuditEvent(`Account status for ${targetAccountId} changed to ${newStatus}`);
                          }
                          return result;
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

                            try {
                              const res = await apiFetch("/api/admin/accounts", {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({
                                  id: cleanId,
                                  mobile: cleanMobile,
                                  name: acc.name.trim(),
                                  role: acc.role,
                                  initialPin: acc.initialPin,
                                }),
                              });
                              const json = (await res.json()) as { success: boolean; error?: string };
                              if (!res.ok || !json.success) {
                                return { success: false, error: json.error || "Could not create account" };
                              }
                            } catch {
                              return { success: false, error: "Unable to reach the server. Please try again." };
                            }

                            const newAccount: UserAccount = {
                              id: cleanId,
                              mobile: cleanMobile,
                              name: acc.name.trim(),
                              role: acc.role,
                              status: "active",
                              mustChangePin: true,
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
                            refreshData();
                            return { success: true };
                          },

                            /**
                             * Update account name or mobile (saved on the server before it is shown)
                             */
                            updateAccountDetails: async (
                              accountId: string,
                              updates: { name?: string; mobile?: string },
                            ): Promise<{ success: boolean; error?: string }> => {
                              const target = data.accounts.find((a) => a.id === accountId);
                              if (!target) return { success: false, error: "Account not found" };
                              return saveAccountChange("/api/admin/account-details", { accountId, ...updates });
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
                                        whatsapp: effectiveSettings.whatsapp || effectiveSettings.phone,
                                        email: effectiveSettings.email,
                                        hours: effectiveSettings.hours,
                                        opening_time: effectiveSettings.openingTime || null,
                                        closing_time: effectiveSettings.closingTime || null,
                                        weekly_holiday: effectiveSettings.weeklyHoliday || null,
                                        map_query: effectiveSettings.mapQuery,
                                        membership_price: effectiveSettings.membershipPrice,
                                        razorpay_key_id: effectiveSettings.razorpayKeyId,
                                        membership_terms: effectiveSettings.membershipTerms,
                                        lockout_threshold: effectiveSettings.lockoutThreshold,
                                        lockout_duration_minutes: effectiveSettings.lockoutDurationMinutes,
                                        desktop_hero_image: effectiveSettings.desktopHeroImage ?? null,
                                        mobile_hero_image: effectiveSettings.mobileHeroImage ?? null,
                                        social_heading: effectiveSettings.socialHeading ?? null,
                                        social_greeting: effectiveSettings.socialGreeting ?? null,
                                        social_subtitle: effectiveSettings.socialSubtitle ?? null,
                                        social_columns: effectiveSettings.socialColumns ?? null,
                                        social_platforms: effectiveSettings.socialPlatforms ?? null,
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
                                      setData((d) => ({ ...d, settings: effectiveSettings }));
                                      logAuditEvent("Shop settings updated");
                                      return { success: true };
                                    } catch (err: unknown) {
                                      console.error("Settings persistence error:", err);
                                      return { success: false, error: (err as Error).message };
                                    }
                                  }
                                  return { success: false, error: "The database is not reachable. Settings were not saved." };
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
                                    try {
                                      const res = await apiFetch("/api/admin/subscription-price", {
                                        method: "POST",
                                        headers: { "Content-Type": "application/json" },
                                        body: JSON.stringify({
                                          newPrice,
                                          effectiveDate: effectiveDate || today(),
                                          reason: reason || "Master Admin price revision",
                                        }),
                                      });
                                      const json = (await res.json().catch(() => ({}))) as { success?: boolean; error?: string };
                                      if (!res.ok || !json.success) {
                                        return { success: false, error: json.error || "The new price was not saved." };
                                      }
                                    } catch {
                                      return { success: false, error: "Unable to reach the server. Please try again." };
                                    }
                                    setData((d) => ({ ...d, settings: { ...d.settings, membershipPrice: newPrice } }));
                                    logAuditEvent(
                                      `Subscription pricing updated from ₹${oldPrice} to ₹${newPrice}`,
                                      undefined,
                                      `Reason: ${reason || "Master Admin update"}`,
                                    );
                                    refreshData();
                                    return { success: true };
                                  },

                                    updateCustomer: async (c: Customer): Promise<{ success: boolean; error?: string }> => {
                                      const prevCustomer = data.customers.find((x) => x.id === c.id);
                                      setData((d) => ({ ...d, customers: d.customers.map((x) => (x.id === c.id ? c : x)) }));
                                      logAuditEvent(`Customer profile updated: ${c.name}`, c.id);

                                      if (typeof window !== "undefined" && !process.env["VITEST"]) {
                                        try {
                                          const token = data.sessionToken || sessionStorage.getItem("opticare_session_token") || "";
                                          const res = await apiFetch(getApiUrl(`/api/customers/${c.id}`), {
                                            method: "PATCH",
                                            headers: {
                                              "Content-Type": "application/json",
                                              ...(token ? { Authorization: `Bearer ${token}` } : {}),
                                            },
                                            body: JSON.stringify(c),
                                          });
                                          const json = await res.json();
                                          if (!json.success) {
                                            console.error("Server API update customer error:", json.error);
                                            if (prevCustomer) {
                                              setData((d) => ({
                                                ...d,
                                                customers: d.customers.map((x) => (x.id === c.id ? prevCustomer : x)),
                                              }));
                                            }
                                            return { success: false, error: json.error };
                                          }
                                          return { success: true };
                                        } catch {
                                          if (prevCustomer) {
                                            setData((d) => ({
                                              ...d,
                                              customers: d.customers.map((x) => (x.id === c.id ? prevCustomer : x)),
                                            }));
                                          }
                                          return { success: false, error: "Unable to reach the server. Changes were not saved." };
                                        }
                                      }

                                      if (isSupabaseConfigured && supabase && isUuid(c.id)) {
                                        const row = customerToRow(c);
                                        const { error } = await supabase.from("profiles").update(row).eq("id", c.id);
                                        if (error) {
                                          console.error("Supabase update profile error:", error);
                                          if (prevCustomer) {
                                            setData((d) => ({
                                              ...d,
                                              customers: d.customers.map((x) => (x.id === c.id ? prevCustomer : x)),
                                            }));
                                          }
                                          return { success: false, error: error.message };
                                        }
                                      }
                                      return { success: true };
                                    },

                                      addCustomer: async (
                                        c: Omit<Customer, "id" | "joinedAt">,
                                      ): Promise<{ success: boolean; id: string; error?: string }> => {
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

                                        if (typeof window !== "undefined" && !process.env["VITEST"]) {
                                          try {
                                            const token = data.sessionToken || sessionStorage.getItem("opticare_session_token") || "";
                                            const res = await apiFetch(getApiUrl("/api/customers"), {
                                              method: "POST",
                                              headers: {
                                                "Content-Type": "application/json",
                                                ...(token ? { Authorization: `Bearer ${token}` } : {}),
                                              },
                                              body: JSON.stringify({
                                                ...newCustomer,
                                                id,
                                                membershipPrice: data.settings.membershipPrice,
                                              }),
                                            });
                                            const json = await res.json();
                                            if (!json.success) {
                                              console.error("Server API add customer error:", json.error);
                                              setData((d) => ({
                                                ...d,
                                                customers: d.customers.filter((x) => x.id !== id),
                                                subscriptions: d.subscriptions.filter((x) => x.customerId !== id),
                                              }));
                                              return { success: false, id, error: json.error };
                                            }
                                            return { success: true, id };
                                          } catch {
                                            setData((d) => ({
                                              ...d,
                                              customers: d.customers.filter((x) => x.id !== id),
                                              subscriptions: d.subscriptions.filter((x) => x.customerId !== id),
                                            }));
                                            return { success: false, id, error: "Unable to reach the server. Customer was not saved." };
                                          }
                                        }

                                        if (isSupabaseConfigured && supabase) {
                                          const profRow = customerToRow(newCustomer);
                                          const { error: profErr } = await supabase.from("profiles").insert(profRow);
                                          if (profErr) {
                                            console.error("Supabase insert profile error:", profErr);
                                            setData((d) => ({
                                              ...d,
                                              customers: d.customers.filter((x) => x.id !== id),
                                              subscriptions: d.subscriptions.filter((x) => x.customerId !== id),
                                            }));
                                            return { success: false, id, error: profErr.message };
                                          }

                                          const subRow = subscriptionToRow(newSub);
                                          const { error: subErr } = await supabase.from("subscriptions").insert(subRow);
                                          if (subErr) {
                                            console.warn("Supabase insert subscription notice:", subErr);
                                          }
                                        }

                                        return { success: true, id };
                                      },

                                        deleteCustomer: async (id: string): Promise<{ success: boolean; error?: string }> => {
                                          const prevData = { ...data };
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

                                          if (typeof window !== "undefined" && !process.env["VITEST"]) {
                                            try {
                                              const token = data.sessionToken || sessionStorage.getItem("opticare_session_token") || "";
                                              const res = await apiFetch(getApiUrl(`/api/customers/${id}`), {
                                                method: "DELETE",
                                                headers: {
                                                  ...(token ? { Authorization: `Bearer ${token}` } : {}),
                                                },
                                              });
                                              const json = await res.json();
                                              if (!json.success) {
                                                console.error("Server delete customer error:", json.error);
                                                setData(prevData);
                                                return { success: false, error: json.error };
                                              }
                                              return { success: true };
                                            } catch {
                                              setData(prevData);
                                              return { success: false, error: "Unable to reach the server. Customer was not deleted." };
                                            }
                                          }

                                          if (isSupabaseConfigured && supabase && isUuid(id)) {
                                            const { error } = await supabase.from("profiles").delete().eq("id", id);
                                            if (error) {
                                              console.warn("Supabase delete profile error:", error);
                                              setData(prevData);
                                              return { success: false, error: error.message };
                                            }
                                          }
                                          return { success: true };
                                        },

                                          cancelMembership: (cid: string, by: "customer" | "admin") =>
                                            setSubStatus(cid, "cancelled", `Membership cancelled by ${by}`),

                                            setSubStatus,

                                            addVisit: async (
                                              v: Omit<Visit, "id">,
                                            ): Promise<{ success: boolean; id: string; error?: string }> => {
                                              const id = uid("v");
                                              const newVisit: Visit = { ...v, id };
                                              setData((d) => ({ ...d, visits: [newVisit, ...d.visits] }));
                                              logAuditEvent(`Eye visit recorded: ${v.type}`, v.customerId);

                                              if (typeof window !== "undefined" && !process.env["VITEST"]) {
                                                try {
                                                  const token = data.sessionToken || sessionStorage.getItem("opticare_session_token") || "";
                                                  const res = await apiFetch(getApiUrl("/api/visits"), {
                                                    method: "POST",
                                                    headers: {
                                                      "Content-Type": "application/json",
                                                      ...(token ? { Authorization: `Bearer ${token}` } : {}),
                                                    },
                                                    body: JSON.stringify(newVisit),
                                                  });
                                                  const json = await res.json().catch(() => ({}));
                                                  if (res.ok && json.success) return { success: true, id };
                                                  setData((d) => ({ ...d, visits: d.visits.filter((x) => x.id !== id) }));
                                                  return { success: false, id, error: json.error || "Visit was not saved." };
                                                } catch {
                                                  setData((d) => ({ ...d, visits: d.visits.filter((x) => x.id !== id) }));
                                                  return { success: false, id, error: "Unable to reach the server. Visit was not saved." };
                                                }
                                              }

                                              if (isSupabaseConfigured && supabase && isUuid(v.customerId)) {
                                                const row = visitToRow(newVisit);
                                                const { error } = await supabase.from("visits").insert(row);
                                                if (error) {
                                                  console.warn("Supabase insert visit error:", error);
                                                  setData((d) => ({ ...d, visits: d.visits.filter((x) => x.id !== id) }));
                                                  return { success: false, id, error: error.message };
                                                }
                                              }

                                              return { success: true, id };
                                            },

                                              addPrescription: async (
                                                p: Omit<Prescription, "id">,
                                              ): Promise<{ success: boolean; id: string; error?: string }> => {
                                                const id = uid("rx");
                                                const newRx: Prescription = { ...p, id };
                                                setData((d) => ({ ...d, prescriptions: [newRx, ...d.prescriptions] }));
                                                logAuditEvent(
                                                  `Lens prescription recorded (OD ${p.right.sph}, OS ${p.left.sph})`,
                                                  p.customerId,
                                                );

                                                if (typeof window !== "undefined" && !process.env["VITEST"]) {
                                                  try {
                                                    const token = data.sessionToken || sessionStorage.getItem("opticare_session_token") || "";
                                                    const res = await apiFetch(getApiUrl("/api/prescriptions"), {
                                                      method: "POST",
                                                      headers: {
                                                        "Content-Type": "application/json",
                                                        ...(token ? { Authorization: `Bearer ${token}` } : {}),
                                                      },
                                                      body: JSON.stringify(newRx),
                                                    });
                                                    const json = await res.json().catch(() => ({}));
                                                    if (res.ok && json.success) return { success: true, id };
                                                    setData((d) => ({ ...d, prescriptions: d.prescriptions.filter((x) => x.id !== id) }));
                                                    return { success: false, id, error: json.error || "Prescription was not saved." };
                                                  } catch {
                                                    setData((d) => ({ ...d, prescriptions: d.prescriptions.filter((x) => x.id !== id) }));
                                                    return { success: false, id, error: "Unable to reach the server. Prescription was not saved." };
                                                  }
                                                }

                                                if (isSupabaseConfigured && supabase && isUuid(p.customerId)) {
                                                  const row = prescriptionToRow(newRx);
                                                  const { error } = await supabase.from("prescriptions").insert(row);
                                                  if (error) {
                                                    console.warn("Supabase insert prescription error:", error);
                                                    setData((d) => ({ ...d, prescriptions: d.prescriptions.filter((x) => x.id !== id) }));
                                                    return { success: false, id, error: error.message };
                                                  }
                                                }

                                                return { success: true, id };
                                              },

                                                recordPayment: async (
                                                  p: Omit<Payment, "id" | "reference">,
                                                ): Promise<{ success: boolean; payment: Payment; error?: string }> => {
                                                  const ref = `PAY-${Date.now().toString().slice(-6)}`;
                                                  const newPayment: Payment = { ...p, id: uid("p"), reference: ref };
                                                  setData((d) => ({ ...d, payments: [newPayment, ...d.payments] }));
                                                  logAuditEvent(`Payment recorded: ₹${p.amount} (${p.purpose})`, p.customerId, `Ref: ${ref}`);

                    let targetCustId = p.customerId;
                    if (!isUuid(targetCustId)) {
                      const acc = data.accounts.find((a) => a.id === p.customerId || a.mobile === p.customerId);
                      if (acc?.customerId && isUuid(acc.customerId)) {
                        targetCustId = acc.customerId;
                      }
                    }

                    if (isSupabaseConfigured && supabase && isUuid(targetCustId)) {
                      const row = paymentToRow({ ...newPayment, customerId: targetCustId });
                      const { error } = await supabase.from("payments").insert(row);
                      if (error) {
                        console.warn("Supabase insert payment error:", error);
                        setData((d) => ({
                          ...d,
                          payments: d.payments.filter((x) => x.id !== newPayment.id),
                        }));
                        return { success: false, payment: newPayment, error: error.message };
                      }
                    }

                    return { success: true, payment: newPayment };
                  },

                  refundPayment: async (paymentId: string): Promise<{ success: boolean; error?: string }> => {
                                                      setData((d) => ({
                                                        ...d,
                                                        payments: d.payments.map((p) => (p.id === paymentId ? { ...p, status: "refunded" } : p)),
                                                      }));
                                                      logAuditEvent(`Payment refunded: ${paymentId}`);

                                                      if (isSupabaseConfigured && supabase) {
                                                        const { error } = await supabase
                                                          .from("payments")
                                                          .update({
                                                            status: "refunded",
                                                            updated_at: new Date().toISOString(),
                                                          })
                                                          .eq("id", paymentId);

                                                        if (error) {
                                                          console.warn("Supabase refund payment error:", error);
                                                          if (prevPayment) {
                                                            setData((d) => ({
                                                              ...d,
                                                              payments: d.payments.map((p) => (p.id === paymentId ? prevPayment : p)),
                                                            }));
                                                          }
                                                          return { success: false, error: error.message };
                                                        }
                                                      }
                                                      return { success: true };
                                                    },

                                                      cancelAppointment: async (id: string): Promise<{ success: boolean; error?: string }> => {
                                                        const prevAppt = data.appointments.find((a) => a.id === id);
                                                        setData((d) => ({
                                                          ...d,
                                                          appointments: d.appointments.map((a) => (a.id === id ? { ...a, status: "cancelled" } : a)),
                                                        }));
                                                        logAuditEvent(`Appointment cancelled: ${id}`);

                                                        if (isSupabaseConfigured && supabase) {
                                                          const { error } = await supabase
                                                            .from("appointments")
                                                            .update({
                                                              status: "cancelled",
                                                              updated_at: new Date().toISOString(),
                                                            })
                                                            .eq("id", id);

                                                          if (error) {
                                                            console.warn("Supabase cancel appointment error:", error);
                                                            if (prevAppt) {
                                                              setData((d) => ({
                                                                ...d,
                                                                appointments: d.appointments.map((a) => (a.id === id ? prevAppt : a)),
                                                              }));
                                                            }
                                                            return { success: false, error: error.message };
                                                          }
                                                        }
                                                        return { success: true };
                                                      },

                                                        completeAppointment: async (id: string): Promise<{ success: boolean; error?: string }> => {
                                                          const prevAppt = data.appointments.find((a) => a.id === id);
                                                          setData((d) => ({
                                                            ...d,
                                                            appointments: d.appointments.map((a) => (a.id === id ? { ...a, status: "completed" } : a)),
                                                          }));
                                                          logAuditEvent(`Appointment marked completed: ${id}`);

                                                          if (isSupabaseConfigured && supabase) {
                                                            const { error } = await supabase
                                                              .from("appointments")
                                                              .update({
                                                                status: "completed",
                                                                updated_at: new Date().toISOString(),
                                                              })
                                                              .eq("id", id);

                                                            if (error) {
                                                              console.warn("Supabase complete appointment error:", error);
                                                              if (prevAppt) {
                                                                setData((d) => ({
                                                                  ...d,
                                                                  appointments: d.appointments.map((a) => (a.id === id ? prevAppt : a)),
                                                                }));
                                                              }
                                                              return { success: false, error: error.message };
                                                            }
                                                          }
                                                          return { success: true };
                                                        },

                                                          requestAppointment: async (
                                                            a: Omit<Appointment, "id" | "status"> & { status?: Appointment["status"] },
                                                          ): Promise<{ success: boolean; id: string; error?: string }> => {
                                                            const id = uid("a");
                                                            const newAppt: Appointment = { ...a, id, status: a.status || "scheduled" };
                                                            setData((d) => ({
                                                              ...d,
                                                              appointments: [newAppt, ...d.appointments],
                                                            }));
                                                            logAuditEvent(`Appointment requested: ${a.purpose} on ${a.date}`, a.customerId);

                                                            if (typeof window !== "undefined" && !process.env["VITEST"]) {
                                                              try {
                                                                const token = data.sessionToken || sessionStorage.getItem("opticare_session_token") || "";
                                                                const res = await apiFetch(getApiUrl("/api/appointments"), {
                                                                  method: "POST",
                                                                  headers: {
                                                                    "Content-Type": "application/json",
                                                                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                                                                  },
                                                                  body: JSON.stringify(newAppt),
                                                                });
                                                                const json = await res.json().catch(() => ({}));
                                                                if (res.ok && json.success) return { success: true, id };
                                                                setData((d) => ({ ...d, appointments: d.appointments.filter((x) => x.id !== id) }));
                                                                return { success: false, id, error: json.error || "Appointment was not saved." };
                                                              } catch {
                                                                setData((d) => ({ ...d, appointments: d.appointments.filter((x) => x.id !== id) }));
                                                                return { success: false, id, error: "Unable to reach the server. Appointment was not saved." };
                                                              }
                                                            }

                                                            if (isSupabaseConfigured && supabase && isUuid(a.customerId)) {
                                                              const row = appointmentToRow(newAppt);
                                                              const { error } = await supabase.from("appointments").insert(row);
                                                              if (error) {
                                                                console.warn("Supabase insert appointment error:", error);
                                                                setData((d) => ({
                                                                  ...d,
                                                                  appointments: d.appointments.filter((x) => x.id !== id),
                                                                }));
                                                                return { success: false, id, error: error.message };
                                                              }
                                                            }

                                                            return { success: true, id };
                                                          },

                                                            // Alias for backwards compatibility with any existing callers
                                                            addAppointment: async (
                                                              a: Omit<Appointment, "id" | "status"> & { status?: Appointment["status"] },
                                                            ) => {
                                                              const id = uid("a");
                                                              const newAppt: Appointment = { ...a, id, status: a.status || "scheduled" };
                                                              setData((d) => ({
                                                                ...d,
                                                                appointments: [newAppt, ...d.appointments],
                                                              }));
                                                              logAuditEvent(`Appointment requested: ${a.purpose} on ${a.date}`, a.customerId);

                                                              if (typeof window !== "undefined" && !process.env["VITEST"]) {
                                                                try {
                                                                  const token = data.sessionToken || sessionStorage.getItem("opticare_session_token") || "";
                                                                  const res = await apiFetch(getApiUrl("/api/appointments"), {
                                                                    method: "POST",
                                                                    headers: {
                                                                      "Content-Type": "application/json",
                                                                      ...(token ? { Authorization: `Bearer ${token}` } : {}),
                                                                    },
                                                                    body: JSON.stringify(newAppt),
                                                                  });
                                                                  const json = await res.json().catch(() => ({}));
                                                                  if (res.ok && json.success) return { success: true, id };
                                                                  setData((d) => ({ ...d, appointments: d.appointments.filter((x) => x.id !== id) }));
                                                                  return { success: false, id, error: json.error || "Appointment was not saved." };
                                                                } catch {
                                                                  setData((d) => ({ ...d, appointments: d.appointments.filter((x) => x.id !== id) }));
                                                                  return { success: false, id, error: "Unable to reach the server. Appointment was not saved." };
                                                                }
                                                              }

                                                              if (isSupabaseConfigured && supabase && isUuid(a.customerId)) {
                                                                const row = appointmentToRow(newAppt);
                                                                const { error } = await supabase.from("appointments").insert(row);
                                                                if (error) {
                                                                  console.warn("Supabase insert appointment error:", error);
                                                                  setData((d) => ({
                                                                    ...d,
                                                                    appointments: d.appointments.filter((x) => x.id !== id),
                                                                  }));
                                                                  return { success: false, id, error: error.message };
                                                                }
                                                              }
                                                              return { success: true, id };
                                                            },

                  saveOffer: async (o: Offer): Promise<{ success: boolean; error?: string }> => {
                    const prevOffers = [...data.offers];
                    setData((d) => ({
                      ...d,
                      offers: d.offers.some((x) => x.id === o.id)
                        ? d.offers.map((x) => (x.id === o.id ? o : x))
                        : [o, ...d.offers],
                    }));
                    logAuditEvent(`Offer saved: ${o.title}`);

                    try {
                      const res = await apiFetch("/api/admin/offers", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify(o),
                      });
                      if (res.ok) {
                        const json = await res.json();
                        if (json.success && json.offer) {
                          const savedOffer = rowToOffer(json.offer);
                          setData((d) => ({
                            ...d,
                            offers: d.offers.map((x) =>
                              x.id === o.id || x.id === savedOffer.id ? savedOffer : x,
                            ),
                          }));
                        }
                        return { success: true };
                      }
                      const errData = await res.json().catch(() => ({}));
                      if (isSupabaseConfigured && supabase) {
                        const row = offerToRow(o);
                        const { error } = await supabase.from("offers").upsert(row);
                        if (error) {
                          console.warn("Supabase save offer error:", error);
                          setData((d) => ({ ...d, offers: prevOffers }));
                          return { success: false, error: errData.error || error.message };
                        }
                      }
                      return { success: true };
                    } catch (e: any) {
                      if (isSupabaseConfigured && supabase) {
                        const row = offerToRow(o);
                        const { error } = await supabase.from("offers").upsert(row);
                        if (error) {
                          console.warn("Supabase save offer error:", error);
                          setData((d) => ({ ...d, offers: prevOffers }));
                          return { success: false, error: e.message || error.message };
                        }
                      }
                      return { success: true };
                    }
                  },

                  deleteOffer: async (id: string): Promise<{ success: boolean; error?: string }> => {
                    const prevOffers = [...data.offers];
                    setData((d) => ({ ...d, offers: d.offers.filter((o) => o.id !== id) }));
                    logAuditEvent(`Offer deleted: ${id}`);

                    try {
                      const res = await apiFetch("/api/admin/offers/delete", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ id }),
                      });
                      if (res.ok) return { success: true };
                      if (isSupabaseConfigured && supabase) {
                        const { error } = await supabase.from("offers").delete().eq("id", id);
                        if (error) {
                          console.warn("Supabase delete offer error:", error);
                          setData((d) => ({ ...d, offers: prevOffers }));
                          return { success: false, error: error.message };
                        }
                      }
                      return { success: true };
                    } catch (e: any) {
                      if (isSupabaseConfigured && supabase) {
                        const { error } = await supabase.from("offers").delete().eq("id", id);
                        if (error) {
                          console.warn("Supabase delete offer error:", error);
                          setData((d) => ({ ...d, offers: prevOffers }));
                          return { success: false, error: e.message || error.message };
                        }
                      }
                      return { success: true };
                    }
                  },

                  uploadMembershipCardPhoto: async (
                    customerId: string,
                    photoBase64: string,
                    mimeType = "image/webp",
                  ): Promise<{ success: boolean; photoUrl?: string; error?: string }> => {
                    try {
                      const res = await apiFetch("/api/admin/membership-card-photo", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ customerId, photoBase64, mimeType }),
                      });
                      const json = await res.json();
                      if (res.ok && json.success && json.photoUrl) {
                        const photoUrl = json.photoUrl;
                        setData((d) => ({
                          ...d,
                          customers: d.customers.map((c) =>
                            c.id === customerId ? { ...c, membershipCardUrl: photoUrl } : c,
                          ),
                          subscriptions: d.subscriptions.map((s) =>
                            s.customerId === customerId ? { ...s, cardPhotoUrl: photoUrl } : s,
                          ),
                        }));
                        logAuditEvent(`Membership card photograph uploaded for customer ${customerId}`, customerId);
                        return { success: true, photoUrl };
                      }
                      return { success: false, error: json.error || "Failed to upload membership card photo" };
                    } catch (err: any) {
                      return { success: false, error: err.message || "Network error uploading photo" };
                    }
                  },

                  deleteMembershipCardPhoto: async (
                    customerId: string,
                  ): Promise<{ success: boolean; error?: string }> => {
                    try {
                      const res = await apiFetch("/api/admin/membership-card-photo/delete", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ customerId }),
                      });
                      const json = await res.json().catch(() => ({}));
                      if (res.ok && json.success) {
                        setData((d) => ({
                          ...d,
                          customers: d.customers.map((c) =>
                            c.id === customerId ? { ...c, membershipCardUrl: undefined } : c,
                          ),
                          subscriptions: d.subscriptions.map((s) =>
                            s.customerId === customerId ? { ...s, cardPhotoUrl: undefined } : s,
                          ),
                        }));
                        logAuditEvent(`Membership card photograph deleted for customer ${customerId}`, customerId);
                        return { success: true };
                      }
                      return { success: false, error: json.error || "Failed to remove membership card photo" };
                    } catch (err: any) {
                      return { success: false, error: err.message || "Network error removing photo" };
                    }
                  },

                                                                  saveVideo: async (v: Video): Promise<{ success: boolean; error?: string }> => {
                                                                    const prevVideos = [...data.videos];
                                                                    setData((d) => ({
                                                                      ...d,
                                                                      videos: d.videos.some((x) => x.id === v.id)
                                                                        ? d.videos.map((x) => (x.id === v.id ? v : x))
                                                                        : [...d.videos, v],
                                                                    }));
                                                                    logAuditEvent(`Video saved: ${v.title}`);

                                                                    if (isSupabaseConfigured && supabase) {
                                                                      const row = videoToRow(v);
                                                                      const { error } = await supabase.from("videos").upsert(row);
                                                                      if (error) {
                                                                        console.warn("Supabase save video error:", error);
                                                                        setData((d) => ({ ...d, videos: prevVideos }));
                                                                        return { success: false, error: error.message };
                                                                      }
                                                                    }
                                                                    return { success: true };
                                                                  },

                                                                    deleteVideo: async (id: string): Promise<{ success: boolean; error?: string }> => {
                                                                      const prevVideos = [...data.videos];
                                                                      setData((d) => ({ ...d, videos: d.videos.filter((v) => v.id !== id) }));
                                                                      logAuditEvent(`Video deleted: ${id}`);

                                                                      if (isSupabaseConfigured && supabase) {
                                                                        const { error } = await supabase.from("videos").delete().eq("id", id);
                                                                        if (error) {
                                                                          console.warn("Supabase delete video error:", error);
                                                                          setData((d) => ({ ...d, videos: prevVideos }));
                                                                          return { success: false, error: error.message };
                                                                        }
                                                                      }
                                                                      return { success: true };
                                                                    },

                                                                      newId: uid,
                                                                        isAuthLoading,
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

/** All records for one customer — handles alias resolution across accounts & customer profiles */
export function useCustomerRecords(cid: string) {
  const s = useStore();
  return useMemo(() => {
    const matchedAccount = s.accounts.find(
      (a) => a.id === cid || a.customerId === cid || (cid.length >= 10 && a.mobile.endsWith(cid.slice(-10))),
    );
    const resolvedIds = new Set(
      [
        cid,
        matchedAccount?.id,
        matchedAccount?.customerId,
        s.customers.find((c) => c.id === cid || (matchedAccount && c.id === matchedAccount.customerId))?.id,
      ].filter(Boolean) as string[],
    );

    const by = <T extends { customerId: string }>(l: T[]) =>
      l.filter((x) => resolvedIds.has(x.customerId));

    const matchedCustomer = s.customers.find((c) => resolvedIds.has(c.id));
    // Prioritize active or past_due subscription, then fallback to any matched subscription
    const matchedSubscription =
      s.subscriptions.find((x) => resolvedIds.has(x.customerId) && (x.status === "active" || x.status === "past_due")) ||
      s.subscriptions.find((x) => resolvedIds.has(x.customerId)) ||
      (s.role === "customer" && s.subscriptions.find((x) => x.status === "active"));

    return {
      customer: matchedCustomer,
      subscription: matchedSubscription,
      payments: by(s.payments),
      visits: by(s.visits),
      prescriptions: by(s.prescriptions),
      purchases: by(s.purchases),
      appointments: by(s.appointments),
      subEvents: by(s.subEvents),
    };
  }, [s, cid]);
}
