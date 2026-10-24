export type Role = "guest" | "customer" | "admin";
export type SubscriptionStatus = "active" | "past_due" | "cancelled" | "expired";
export type PaymentStatus = "paid" | "failed" | "pending";
export type AppointmentStatus = "scheduled" | "completed" | "cancelled";

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string;
  city: string;
  joinedAt: string;
  notes?: string;
}
export interface Subscription {
  id: string;
  customerId: string;
  status: SubscriptionStatus;
  startedAt: string;
  nextBillingAt: string | null;
  price: number;
}
export interface Payment {
  id: string;
  customerId: string;
  amount: number;
  date: string;
  status: PaymentStatus;
  purpose: string;
  reference: string;
}
export interface Visit {
  id: string;
  customerId: string;
  date: string;
  type: string;
  notes: string;
  staff: string;
}
export interface EyeValues {
  sph: number;
  cyl: number;
  axis: number;
}
export interface Prescription {
  id: string;
  customerId: string;
  date: string;
  right: EyeValues;
  left: EyeValues;
  pd: number;
  notes?: string;
}
export interface Purchase {
  id: string;
  customerId: string;
  date: string;
  item: string;
  amount: number;
}
export interface Appointment {
  id: string;
  customerId: string;
  date: string;
  time: string;
  purpose: string;
  status: AppointmentStatus;
}
export interface SubscriptionEvent {
  id: string;
  customerId: string;
  date: string;
  event: string;
}
export interface Offer {
  id: string;
  title: string;
  description: string;
  validUntil: string;
  active: boolean;
  membersOnly: boolean;
}
export interface Video {
  id: string;
  title: string;
  url: string;
}
export interface ShopSettings {
  shopName: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  hours: string;
  mapQuery: string;
  membershipPrice: number;
}
