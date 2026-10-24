import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import * as demo from "./demo-data";
import { nextMonthlyBilling } from "./format";
import type {
  Appointment, Customer, Offer, Payment, Prescription, Purchase, Role, ShopSettings,
  Subscription, SubscriptionEvent, Video, Visit,
} from "./types";

/**
 * In-memory demo store. Nothing here is persisted: a page refresh resets all data.
 * When Lovable Cloud is connected, replace these setters with database calls
 * (see docs/data-architecture.md).
 */
const today = () => new Date().toISOString().slice(0, 10);
const uid = (p: string) => `${p}${Math.random().toString(36).slice(2, 8)}`;

function useAppState() {
  const [role, setRole] = useState<Role>("guest");
  const [customerId, setCustomerId] = useState<string>(demo.DEMO_CUSTOMER_ID);
  const [settings, setSettings] = useState<ShopSettings>(demo.demoSettings);
  const [customers, setCustomers] = useState<Customer[]>(demo.demoCustomers);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>(demo.demoSubscriptions);
  const [payments, setPayments] = useState<Payment[]>(demo.demoPayments);
  const [visits, setVisits] = useState<Visit[]>(demo.demoVisits);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>(demo.demoPrescriptions);
  const [purchases] = useState<Purchase[]>(demo.demoPurchases);
  const [appointments, setAppointments] = useState<Appointment[]>(demo.demoAppointments);
  const [subEvents, setSubEvents] = useState<SubscriptionEvent[]>(demo.demoSubEvents);
  const [offers, setOffers] = useState<Offer[]>(demo.demoOffers);
  const [videos, setVideos] = useState<Video[]>(demo.demoVideos);

  const logEvent = (cid: string, event: string) =>
    setSubEvents((s) => [{ id: uid("e"), customerId: cid, date: today(), event }, ...s]);

  const setSubStatus = (cid: string, status: Subscription["status"], note: string) => {
    setSubscriptions((list) =>
      list.map((s) =>
        s.customerId === cid
          ? { ...s, status, nextBillingAt: status === "active" ? nextMonthlyBilling(today()) : null }
          : s,
      ),
    );
    logEvent(cid, note);
  };

  return {
    role, customerId, settings, customers, subscriptions, payments, visits,
    prescriptions, purchases, appointments, subEvents, offers, videos,
    signIn: (r: Role, cid?: string) => { setRole(r); if (cid) setCustomerId(cid); },
    signOut: () => setRole("guest"),
    updateSettings: (s: ShopSettings) => setSettings(s),
    updateCustomer: (c: Customer) => setCustomers((l) => l.map((x) => (x.id === c.id ? c : x))),
    addCustomer: (c: Omit<Customer, "id" | "joinedAt">) => {
      const id = uid("c");
      setCustomers((l) => [{ ...c, id, joinedAt: today() }, ...l]);
      return id;
    },
    deleteCustomer: (id: string) => {
      setCustomers((l) => l.filter((c) => c.id !== id));
      setSubscriptions((l) => l.filter((s) => s.customerId !== id));
    },
    cancelMembership: (cid: string, by: "customer" | "admin") =>
      setSubStatus(cid, "cancelled", `Membership cancelled by ${by}`),
    setSubStatus,
    addVisit: (v: Omit<Visit, "id">) => setVisits((l) => [{ ...v, id: uid("v") }, ...l]),
    addPrescription: (p: Omit<Prescription, "id">) =>
      setPrescriptions((l) => [{ ...p, id: uid("rx") }, ...l]),
    recordPayment: (p: Omit<Payment, "id" | "reference">) =>
      setPayments((l) => [{ ...p, id: uid("p"), reference: `MANUAL-${Date.now().toString().slice(-5)}` }, ...l]),
    cancelAppointment: (id: string) =>
      setAppointments((l) => l.map((a) => (a.id === id ? { ...a, status: "cancelled" } : a))),
    requestAppointment: (a: Omit<Appointment, "id" | "status">) =>
      setAppointments((l) => [{ ...a, id: uid("a"), status: "scheduled" }, ...l]),
    saveOffer: (o: Offer) =>
      setOffers((l) => (l.some((x) => x.id === o.id) ? l.map((x) => (x.id === o.id ? o : x)) : [o, ...l])),
    deleteOffer: (id: string) => setOffers((l) => l.filter((o) => o.id !== id)),
    saveVideo: (v: Video) =>
      setVideos((l) => (l.some((x) => x.id === v.id) ? l.map((x) => (x.id === v.id ? v : x)) : [...l, v])),
    deleteVideo: (id: string) => setVideos((l) => l.filter((v) => v.id !== id)),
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

/** All records for one customer — the same scope RLS will enforce server-side. */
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
