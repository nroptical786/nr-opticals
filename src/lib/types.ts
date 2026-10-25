export type Role = "guest" | "customer" | "admin" | "master_admin";

export type AccountStatus = "active" | "disabled" | "locked";

export interface UserAccount {
  id: string; // login identifier / stable ID (e.g. cust_priya, admin_store, master_admin)
  mobile: string; // 10-digit registered mobile number
  name: string;
  role: "customer" | "admin" | "master_admin";
  status: AccountStatus;
  pinHash: string; // Salted SHA-256 hash of 6-digit PIN
  salt: string;
  failedAttempts: number;
  lockedUntil?: string | null;
  createdAt: string;
  updatedAt: string;
}

export type SubscriptionStatus =
  | "active"
  | "past_due"
  | "cancelled"
  | "expired"
  | "pending_auth"
  | "failed";

export type PaymentStatus = "paid" | "failed" | "pending" | "refunded";

export type AppointmentStatus = "scheduled" | "completed" | "cancelled";

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string;
  city: string;
  address?: string;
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
  planName?: string;
  providerSubscriptionId?: string;
  cancellationDate?: string;
  cancellationReason?: string;
}

export interface Payment {
  id: string;
  customerId: string;
  amount: number;
  date: string;
  status: PaymentStatus;
  purpose: string;
  reference: string;
  method?: string;
  failureReason?: string;
  receiptNumber?: string;
}

export interface Visit {
  id: string;
  customerId: string;
  date: string;
  type: string;
  notes: string;
  staff: string;
  followUpRecommendation?: string;
}

export interface EyeValues {
  sph: number;
  cyl: number;
  axis: number;
}

export interface Prescription {
  id: string;
  customerId: string;
  visitId?: string;
  date: string;
  right: EyeValues; // OD
  left: EyeValues;  // OS
  pd: number;       // Pupillary Distance in mm
  nearAdd?: number; // Near addition (ADD)
  notes?: string;
  prescribingOptometrist?: string;
  followUpDate?: string;
}

export interface Purchase {
  id: string;
  customerId: string;
  date: string;
  item: string;
  amount: number;
  invoiceId?: string;
}

export interface Appointment {
  id: string;
  customerId: string;
  date: string;
  time: string;
  purpose: string;
  status: AppointmentStatus;
  staff?: string;
}

export interface SubscriptionEvent {
  id: string;
  customerId: string;
  date: string;
  event: string;
  actor?: "customer" | "admin" | "system" | "webhook";
}

export interface Offer {
  id: string;
  title: string;
  description: string;
  validUntil: string;
  active: boolean;
  membersOnly: boolean;
  discountPercentage?: number;
  terms?: string;
}

export interface Video {
  id: string;
  title: string;
  url: string;
  category?: string;
  description?: string;
}

export interface ServiceItem {
  id: string;
  title: string;
  description: string;
  category: string;
  price: number;
  active: boolean;
}

export interface AuditLog {
  id: string;
  date: string;
  actor: string;
  actorRole?: Role | string | undefined;
  targetCustomerId?: string | undefined;
  targetAccountId?: string | undefined;
  action: string;
  details?: string | undefined;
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
  razorpayKeyId?: string;
  membershipTerms?: string;
  lockoutThreshold?: number;
  lockoutDurationMinutes?: number;
}
