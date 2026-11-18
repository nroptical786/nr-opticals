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
  return {
    customer: data.customers.find((row) => row.id === customerId),
    subscription: data.subscriptions.find((row) => row.customerId === customerId),
    payments: by(data.payments),
    visits: by(data.visits),
    prescriptions: by(data.prescriptions),
    purchases: by(data.purchases),
    appointments: by(data.appointments),
    subEvents: by(data.subEvents),
  };
}
