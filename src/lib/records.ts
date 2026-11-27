import type {
  Appointment,
  Customer,
  Payment,
  Prescription,
  Purchase,
  Subscription,
  SubscriptionEvent,
  Visit,
} from "./types";
export function customerRecords(
  customerId: string,
  data: {
    customers: Customer[];
    subscriptions: Subscription[];
    payments: Payment[];
    visits: Visit[];
    prescriptions: Prescription[];
    purchases: Purchase[];
    appointments: Appointment[];
    subEvents: SubscriptionEvent[];
  },
) {
  const by = <T extends { customerId: string }>(rows: T[]) =>
    rows.filter((row) => row.customerId === customerId);

  // Authoritative subscription resolution:
  // Sort customer subscriptions by status priority and recency to ensure
  // active / verified subscriptions always take precedence over stale drafts.
  const custSubs = by(data.subscriptions);
  const statusPriority: Record<string, number> = {
    active: 10,
    past_due: 8,
    cancellation_pending: 6,
    pending_auth: 4,
    created: 2,
    cancelled: 1,
    mandate_cancelled: 1,
  };

  custSubs.sort((a, b) => {
    const prioA = statusPriority[a.status] || 0;
    const prioB = statusPriority[b.status] || 0;
    if (prioB !== prioA) return prioB - prioA;
    const timeA = new Date(a.startedAt || 0).getTime();
    const timeB = new Date(b.startedAt || 0).getTime();
    return timeB - timeA;
  });

  return {
    customer: data.customers.find((row) => row.id === customerId),
    subscription: custSubs[0] || undefined,
    payments: by(data.payments),
    visits: by(data.visits),
    prescriptions: by(data.prescriptions),
    purchases: by(data.purchases),
    appointments: by(data.appointments),
    subEvents: by(data.subEvents),
  };
}
