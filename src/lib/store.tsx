import { createContext, useContext, useMemo, useState, useEffect, type ReactNode } from "react";
import * as demo from "./demo-data";
import { nextMonthlyBilling } from "./format";
import type {
  Appointment, AuditLog, Customer, Offer, Payment, Prescription, Purchase, Role, ShopSettings,
  Subscription, SubscriptionEvent, Video, Visit,
} from "./types";
import { isSupabaseConfigured, supabase } from "./supabase";

const STORAGE_KEY = "opticare_store_v1";

const today = () => new Date().toISOString().slice(0, 10);
const uid = (p: string) => `${p}_${Math.random().toString(36).slice(2, 9)}`;

interface StoredData {
  role: Role;
  customerId: string;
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
  if (typeof window !== "undefined") {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.warn("Failed to read from localStorage:", e);
    }
  }

  return {
    role: "guest",
    customerId: demo.DEMO_CUSTOMER_ID,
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
      { id: "log1", date: "2026-10-25", actor: "System", action: "OptiCare initialized in Local Demo Mode" },
    ],
  };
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

  const logAuditEvent = (action: string, targetCustomerId?: string, details?: string) => {
    const log: AuditLog = {
      id: uid("log"),
      date: today(),
      actor: data.role === "admin" ? "Shop Admin" : "Customer",
      targetCustomerId,
      action,
      details,
    };
    setData((d) => ({ ...d, auditLogs: [log, ...d.auditLogs] }));
  };

  const logEvent = (cid: string, event: string) => {
    setData((d) => ({
      ...d,
      subEvents: [{ id: uid("e"), customerId: cid, date: today(), event, actor: d.role === "admin" ? "admin" : "customer" }, ...d.subEvents],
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
              cancellationDate: status === "cancelled" ? today() : s.cancellationDate,
            }
          : s
      ),
    }));
    logEvent(cid, note);
    logAuditEvent(`Subscription status updated to ${status} for customer ${cid}`, cid, note);
  };

  return {
    role: data.role,
    customerId: data.customerId,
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

    signIn: (r: Role, cid?: string) => {
      setData((d) => ({
        ...d,
        role: r,
        customerId: cid || (r === "customer" ? d.customers[0]?.id || demo.DEMO_CUSTOMER_ID : d.customerId),
      }));
      logAuditEvent(`User signed in as ${r}`, cid);
    },

    signOut: () => {
      setData((d) => ({ ...d, role: "guest" }));
      logAuditEvent("User signed out");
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

    requestAppointment: (a: Omit<Appointment, "id" | "status">) => {
      const id = uid("a");
      setData((d) => ({ ...d, appointments: [{ ...a, id, status: "scheduled" }, ...d.appointments] }));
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
      }
      setData({
        role: "guest",
        customerId: demo.DEMO_CUSTOMER_ID,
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
