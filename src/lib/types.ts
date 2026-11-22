export type Role = "guest" | "customer" | "admin" | "master_admin";

export type AccountStatus = "active" | "disabled" | "locked";

export interface UserAccount {
  id: string; // login identifier / stable ID (e.g. admin_store, master_admin)
  mobile: string; // 10-digit registered mobile number
  name: string;
  email?: string | undefined;
  age?: number | undefined;
  role: "customer" | "admin" | "master_admin";
  status: AccountStatus;
  customerId?: string | undefined;
  pinHash?: string | undefined; // Sensitive credential hash - preserved server-side only
  salt?: string | undefined; // Sensitive salt - preserved server-side only
  mustChangePin?: boolean | undefined;
  failedAttempts: number;
  lockedUntil?: string | null | undefined;
  createdAt: string;
  updatedAt: string;
}

export type SubscriptionStatus =
  | "active"
  | "past_due"
  | "cancelled"
  | "cancellation_pending"
  | "mandate_cancelled"
  | "paused"
  | "expired"
  | "pending_auth"
  | "failed"
  | "payment_failed"
  | "halted";

export type PaymentStatus = "paid" | "failed" | "pending" | "refunded";

export type AppointmentStatus = "scheduled" | "completed" | "cancelled";

export interface Customer {
  id: string;
  name: string;
  phone: string;
  age?: number | undefined;
  email?: string | undefined;
  city: string;
  address?: string | undefined;
  joinedAt: string;
  notes?: string | undefined;
  membershipCardUrl?: string | undefined;
}

export interface Subscription {
  id: string;
  customerId: string;
  status: SubscriptionStatus;
  startedAt: string;
  nextBillingAt: string | null;
  price: number;
  planId?: string | undefined;
  planName?: string | undefined;
  providerSubscriptionId?: string | undefined;
  cancellationDate?: string | undefined;
  cancellationReason?: string | undefined;
  cardPhotoUrl?: string | undefined;
}

export interface MembershipPlan {
  id: string;
  planCode: string;
  name: string;
  description: string;
  amountInr: number;
  billingInterval: "monthly" | "quarterly" | "half_yearly" | "yearly" | string;
  durationMonths?: number;
  benefits?: string[];
  features?: string[];
  isActive: boolean;
  isRecommended?: boolean;
  displayOrder?: number;
  createdAt: string;
}

export interface Payment {
  id: string;
  customerId: string;
  amount: number;
  date: string;
  status: PaymentStatus;
  purpose: string;
  reference: string;
  method?: string | undefined;
  failureReason?: string | undefined;
  receiptNumber?: string | undefined;
}

export interface Visit {
  id: string;
  customerId: string;
  date: string;
  type: string;
  notes: string;
  staff: string;
  followUpRecommendation?: string | undefined;
}

export interface EyeValues {
  sph: number;
  cyl: number;
  axis: number;
}

export interface Prescription {
  id: string;
  customerId: string;
  visitId?: string | undefined;
  date: string;
  right: EyeValues; // OD
  left: EyeValues; // OS
  pd: number; // Pupillary Distance in mm
  nearAdd?: number | undefined; // Near addition (ADD)
  notes?: string | undefined;
  prescribingOptometrist?: string | undefined;
  followUpDate?: string | undefined;
}

export interface Purchase {
  id: string;
  customerId: string;
  date: string;
  item: string;
  amount: number;
  invoiceId?: string | undefined;
}

export interface Appointment {
  id: string;
  customerId: string;
  date: string;
  time: string;
  purpose: string;
  status: AppointmentStatus;
  staff?: string | undefined;
}

export interface SubscriptionEvent {
  id: string;
  customerId: string;
  date: string;
  event: string;
  actor?: "customer" | "admin" | "system" | "webhook" | undefined;
}

export interface Offer {
  id: string;
  title: string;
  description: string;
  validUntil: string;
  active: boolean;
  membersOnly: boolean;
  discountPercentage?: number | undefined;
  terms?: string | undefined;
}

export interface Video {
  id: string;
  title: string;
  url: string;
  category?: string | undefined;
  description?: string | undefined;
}

export interface ServiceItem {
  id: string;
  title: string;
  description: string;
  category: string;
  price: number;
  active: boolean;
  displayOrder?: number;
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

export type SocialPlatformIcon =
  | "instagram"
  | "youtube"
  | "facebook"
  | "whatsapp"
  | "x"
  | "linkedin"
  | "telegram"
  | "pinterest"
  | "snapchat"
  | "threads"
  | "custom";

export interface SocialPlatformConfig {
  id: string;
  name: string;
  url: string;
  icon: SocialPlatformIcon;
  isActive: boolean;
  order: number;
  handleOrNote?: string;
  badge?: string;
}

export interface ShopSettings {
  shopName: string;
  tagline: string;
  address: string;
  phone: string;
  whatsapp?: string | undefined;
  email: string;
  hours: string;
  openingTime?: string | undefined;
  closingTime?: string | undefined;
  weeklyHoliday?: string | undefined;
  mapQuery: string;
  membershipPrice: number;
  razorpayKeyId?: string | undefined;
  membershipTerms?: string | undefined;
  lockoutThreshold?: number | undefined;
  lockoutDurationMinutes?: number | undefined;
  // Dynamic Hero Management
  desktopHeroImage?: string | undefined;
  mobileHeroImage?: string | undefined;
  // Dynamic Social Media CMS
  socialHeading?: string | undefined;
  socialGreeting?: string | undefined;
  socialSubtitle?: string | undefined;
  socialColumns?: number | undefined; // 1-6 columns
  socialPlatforms?: SocialPlatformConfig[] | undefined;
  // Dynamic Build By Branding
  buildByText?: string | undefined;
  buildByBrand?: string | undefined;
  buildByUrl?: string | undefined;
  buildByShow?: boolean | undefined;
}

export interface PricingHistoryItem {
  id: string;
  planCode: string;
  oldPrice: number;
  newPrice: number;
  effectiveFrom: string;
  changedBy: string;
  changedByRole: string;
  reason?: string | undefined;
  createdAt: string;
}

export interface CustomerActivation {
  id: string;
  customerId: string;
  tokenHash: string;
  rawTokenDisplay?: string;
  status: "pending" | "activated" | "expired" | "revoked";
  expiresAt: string;
  activatedAt?: string | null;
  deviceInfo?: string | null;
  createdAt: string;
}

export interface LegalDocument {
  id: string;
  documentType: string;
  title: string;
  slug: string;
  version: string;
  content: string;
  contentHash: string;
  status: "published" | "draft" | "archived";
  effectiveDate: string;
  publishedAt: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerConsentEvent {
  id: string;
  customerId: string;
  documentId: string;
  documentType: string;
  documentVersion: string;
  documentContentHash: string;
  action: "accepted" | "acknowledged" | "withdrawn";
  consentStatus: "active" | "withdrawn";
  serverTimestamp: string;
  acceptanceSource: string;
  sessionReference?: string;
  ipAddress?: string;
  userAgent?: string;
  createdAt: string;
}

export interface CustomerMarketingConsent {
  id: string;
  customerId: string;
  channel: "whatsapp" | "sms" | "email";
  isConsented: boolean;
  consentSource: string;
  consentedAt?: string | null;
  withdrawnAt?: string | null;
  updatedAt: string;
}

export interface CustomerPrivacyRequest {
  id: string;
  customerId: string;
  requestType: "access" | "correction" | "deletion" | "grievance";
  status: "pending" | "acknowledged" | "under_review" | "resolved" | "rejected";
  description: string;
  assignedAdmin?: string | null;
  submittedAt: string;
  acknowledgedAt?: string | null;
  resolvedAt?: string | null;
  resolutionDetails?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerAutopayAuthorization {
  id: string;
  customerId: string;
  razorpaySubscriptionId: string;
  razorpayMandateId?: string | null;
  status: "authorized" | "active" | "cancelled" | "failed";
  authorizedAt: string;
  cancelledAt?: string | null;
  lastVerifiedAt: string;
  createdAt: string;
}

export interface PartnerDistribution {
  id: string;
  paymentId?: string | null;
  grossAmount: number; // 20.00
  gatewayFee: number;
  taxDeductions: number;
  netDistributable: number;
  developerShare: number; // 2.00
  doctorShare: number; // 2.00
  opticalOwnerShare: number;
  status: "allocated" | "adjusted" | "reversed" | "paid_out";
  payoutReference?: string | null;
  settledAt?: string | null;
  notes?: string | null;
  createdAt: string;
}

export interface PartnershipAgreement {
  id: string;
  version: string;
  developerName: string;
  developerShareInr: number;
  doctorName: string;
  doctorShareInr: number;
  opticalOwnerName: string;
  calculationOrder: string;
  status: string;
  effectiveDate: string;
  notes?: string | null;
  createdAt: string;
}
