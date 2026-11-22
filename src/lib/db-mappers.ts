import type {
  AccountStatus,
  Appointment,
  AppointmentStatus,
  Customer,
  Offer,
  Payment,
  PaymentStatus,
  Prescription,
  Purchase,
  ShopSettings,
  Subscription,
  SubscriptionStatus,
  MembershipPlan,
  ServiceItem,
  UserAccount,
  Video,
  Visit,
} from "./types";
import { nextMonthlyBilling } from "./format";

export const isUuid = (str?: string | null): boolean =>
  Boolean(str && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(str));

const today = () => new Date().toISOString().slice(0, 10);

// --- Profiles / Customers ---
export function rowToCustomer(row: Record<string, unknown>): Customer {
  return {
    id: String(row["id"] ?? ""),
    name: String(row["name"] ?? ""),
    phone: String(row["phone"] ?? ""),
    age: row["age"] !== null && row["age"] !== undefined ? Number(row["age"]) : undefined,
    email: row["email"] ? String(row["email"]) : "",
    city: String(row["city"] ?? "Hyderabad"),
    address: row["address"] ? String(row["address"]) : (row["city"] ? String(row["city"]) : undefined),
    joinedAt: row["created_at"] ? String(row["created_at"]).slice(0, 10) : today(),
    notes: row["notes"] ? String(row["notes"]) : undefined,
    membershipCardUrl: row["membership_card_url"] ? String(row["membership_card_url"]) : undefined,
  };
}

export function customerToRow(c: Partial<Customer>) {
  const safeEmail =
    c.email && c.email.trim().includes("@")
      ? c.email.trim()
      : null;

  return {
    ...(c.id ? { id: c.id } : {}),
    name: c.name ? c.name.trim() : "",
    phone: c.phone ? c.phone.trim() : "",
    age: c.age !== undefined && c.age !== null ? Number(c.age) : null,
    email: safeEmail,
    city: c.city || (c.address ? c.address.split(",").pop()?.trim() || "Hyderabad" : "Hyderabad"),
    address: c.address ? c.address.trim() : (c.city || null),
    notes: c.notes || null,
    ...(c.membershipCardUrl !== undefined ? { membership_card_url: c.membershipCardUrl } : {}),
    updated_at: new Date().toISOString(),
  };
}

// --- User Accounts ---
export function rowToAccount(row: Record<string, unknown>): UserAccount {
  const role = row["role"];
  return {
    id: String(row["id"] ?? ""),
    mobile: String(row["mobile"] ?? ""),
    name: String(row["name"] ?? ""),
    role: (role === "admin" || role === "master_admin" ? role : "customer") as
      "customer" | "admin" | "master_admin",
    status: (row["status"] || "active") as AccountStatus,
    ...(row["pin_hash"] ? { pinHash: String(row["pin_hash"]) } : {}),
    ...(row["salt"] ? { salt: String(row["salt"]) } : {}),
    mustChangePin: Boolean(row["must_change_pin"]),
    failedAttempts: Number(row["failed_attempts"] || 0),
    lockedUntil: row["locked_until"] ? String(row["locked_until"]) : null,
    createdAt: row["created_at"] ? String(row["created_at"]).slice(0, 10) : today(),
    updatedAt: row["updated_at"] ? String(row["updated_at"]).slice(0, 10) : today(),
  };
}

export function accountToRow(a: Partial<UserAccount>) {
  return {
    ...(a.id ? { id: a.id } : {}),
    ...(a.mobile ? { mobile: a.mobile } : {}),
    ...(a.name ? { name: a.name } : {}),
    ...(a.role ? { role: a.role } : {}),
    ...(a.status ? { status: a.status } : {}),
    ...(a.pinHash ? { pin_hash: a.pinHash } : {}),
    ...(a.salt ? { salt: a.salt } : {}),
    ...(a.mustChangePin !== undefined ? { must_change_pin: a.mustChangePin } : {}),
    ...(a.failedAttempts !== undefined ? { failed_attempts: a.failedAttempts } : {}),
    locked_until: a.lockedUntil ?? null,
    updated_at: new Date().toISOString(),
  };
}

// --- Subscriptions ---
export function rowToSubscription(row: Record<string, unknown>, fallbackPrice = 20): Subscription {
  return {
    id: String(row["id"] ?? ""),
    customerId: String(row["customer_id"] ?? ""),
    status: (row["status"] || "pending_auth") as SubscriptionStatus,
    startedAt: row["started_at"] ? String(row["started_at"]).slice(0, 10) : today(),
    nextBillingAt: row["next_billing_at"]
      ? String(row["next_billing_at"]).slice(0, 10)
      : nextMonthlyBilling(today()),
    price: Number(row["price_inr"] ?? fallbackPrice),
    planName: row["plan_name"] ? String(row["plan_name"]) : undefined,
    providerSubscriptionId: row["provider_subscription_id"]
      ? String(row["provider_subscription_id"])
      : undefined,
    cancellationDate: row["cancelled_at"] ? String(row["cancelled_at"]).slice(0, 10) : undefined,
    cancellationReason: row["cancellation_reason"] ? String(row["cancellation_reason"]) : undefined,
    cardPhotoUrl: row["card_photo_url"] ? String(row["card_photo_url"]) : undefined,
    planId: row["plan_id"] ? String(row["plan_id"]) : undefined,
  };
}

export function rowToMembershipPlan(row: Record<string, unknown>): MembershipPlan {
  return {
    id: String(row["id"] ?? ""),
    planCode: String(row["plan_code"] ?? "opticare_monthly_20"),
    name: String(row["name"] ?? "Care Plus Plan"),
    description: String(row["description"] ?? ""),
    amountInr: Number(row["amount_inr"] ?? 20),
    billingInterval: String(row["billing_interval"] ?? "monthly"),
    isActive: row["is_active"] !== false,
    isRecommended: Boolean(row["is_recommended"]),
    displayOrder: Number(row["display_order"] ?? 0),
    createdAt: row["created_at"] ? String(row["created_at"]) : today(),
  };
}

export function membershipPlanToRow(p: Partial<MembershipPlan>) {
  return {
    ...(p.id ? { id: p.id } : {}),
    plan_code: p.planCode,
    name: p.name,
    description: p.description,
    amount_inr: p.amountInr,
    billing_interval: p.billingInterval || "monthly",
    is_active: p.isActive !== false,
  };
}

export function rowToService(row: Record<string, unknown>): ServiceItem {
  return {
    id: String(row["id"] ?? ""),
    title: String(row["title"] ?? ""),
    description: String(row["description"] ?? ""),
    category: String(row["category"] ?? "General"),
    price: Number(row["price"] ?? 0),
    active: row["is_active"] !== false,
    displayOrder: Number(row["display_order"] ?? 0),
  };
}

export function serviceToRow(s: Partial<ServiceItem>) {
  return {
    ...(s.id ? { id: s.id } : {}),
    title: s.title,
    description: s.description,
    category: s.category || "General",
    price: s.price ?? 0,
    is_active: s.active !== false,
    display_order: s.displayOrder ?? 0,
    updated_at: new Date().toISOString(),
  };
}

export function subscriptionToRow(s: Partial<Subscription>) {
  return {
    ...(s.id ? { id: s.id } : {}),
    customer_id: s.customerId,
    status: s.status,
    started_at: s.startedAt,
    next_billing_at: s.nextBillingAt,
    price_inr: s.price,
    plan_name: s.planName || "Care Plus Membership",
    provider_subscription_id: s.providerSubscriptionId || null,
    cancelled_at: s.cancellationDate || null,
    ...(s.cardPhotoUrl !== undefined ? { card_photo_url: s.cardPhotoUrl } : {}),
    updated_at: new Date().toISOString(),
  };
}

// --- Payments ---
export function rowToPayment(row: Record<string, unknown>): Payment {
  return {
    id: String(row["id"] ?? ""),
    customerId: String(row["customer_id"] ?? ""),
    date: row["payment_date"]
      ? String(row["payment_date"]).slice(0, 10)
      : row["created_at"]
        ? String(row["created_at"]).slice(0, 10)
        : today(),
    amount: Number(row["amount_inr"] || 0),
    purpose: String(row["purpose"] || "Payment"),
    status: (row["status"] || "paid") as PaymentStatus,
    method: row["method"] ? String(row["method"]) : undefined,
    reference: String(row["reference"] || row["provider_payment_id"] || `PAY-${row["id"]}`),
    receiptNumber: row["receipt_number"] ? String(row["receipt_number"]) : undefined,
    failureReason: row["failure_reason"] ? String(row["failure_reason"]) : undefined,
  };
}

export function paymentToRow(p: Partial<Payment>) {
  return {
    ...(p.id ? { id: p.id } : {}),
    customer_id: p.customerId,
    amount_inr: p.amount,
    payment_date: p.date || today(),
    purpose: p.purpose || "Optical Services",
    status: p.status || "paid",
    method: p.method || "Cash / Counter",
    reference: p.reference || `PAY-${Date.now().toString().slice(-6)}`,
    updated_at: new Date().toISOString(),
  };
}

// --- Visits ---
export function rowToVisit(row: Record<string, unknown>): Visit {
  return {
    id: String(row["id"] ?? ""),
    customerId: String(row["customer_id"] ?? ""),
    date: row["visit_date"] ? String(row["visit_date"]).slice(0, 10) : today(),
    type: String(row["visit_type"] || "Eye Examination"),
    notes: String(row["notes"] || row["summary"] || ""),
    staff: String(row["staff"] || row["optometrist"] || "Staff Optometrist"),
    followUpRecommendation: row["follow_up_recommendation"]
      ? String(row["follow_up_recommendation"])
      : undefined,
  };
}

export function visitToRow(v: Partial<Visit>) {
  return {
    ...(v.id ? { id: v.id } : {}),
    customer_id: v.customerId,
    visit_date: v.date || today(),
    visit_type: v.type || "Eye Examination",
    notes: v.notes || "",
    staff: v.staff || "Staff Optometrist",
    summary: v.notes || "",
    optometrist: v.staff || "Staff Optometrist",
  };
}

// --- Prescriptions ---
export function rowToPrescription(row: Record<string, unknown>): Prescription {
  const rSph = row["right_sph"] ?? row["od_sph"] ?? 0;
  const rCyl = row["right_cyl"] ?? row["od_cyl"] ?? 0;
  const rAxis = row["right_axis"] ?? row["od_axis"] ?? 0;
  const lSph = row["left_sph"] ?? row["os_sph"] ?? 0;
  const lCyl = row["left_cyl"] ?? row["os_cyl"] ?? 0;
  const lAxis = row["left_axis"] ?? row["os_axis"] ?? 0;
  const add = row["right_add"] ?? row["left_add"] ?? row["near_add"] ?? 0;
  const pd = row["pd"] ?? row["pd_mm"] ?? 63;

  return {
    id: String(row["id"] ?? ""),
    customerId: String(row["customer_id"] ?? ""),
    date: row["prescription_date"] ? String(row["prescription_date"]).slice(0, 10) : today(),
    prescribingOptometrist: String(
      row["optometrist"] || row["prescribing_optometrist"] || "Staff Optometrist",
    ),
    right: {
      sph: Number(rSph),
      cyl: Number(rCyl),
      axis: Number(rAxis),
    },
    left: {
      sph: Number(lSph),
      cyl: Number(lCyl),
      axis: Number(lAxis),
    },
    nearAdd: Number(add),
    pd: Number(pd),
    notes: row["notes"] ? String(row["notes"]) : "",
    followUpDate: row["follow_up_date"] ? String(row["follow_up_date"]).slice(0, 10) : undefined,
  };
}

export function prescriptionToRow(p: Partial<Prescription>) {
  return {
    ...(p.id ? { id: p.id } : {}),
    customer_id: p.customerId,
    prescription_date: p.date || today(),
    optometrist: p.prescribingOptometrist || "Staff Optometrist",
    prescribing_optometrist: p.prescribingOptometrist || "Staff Optometrist",
    right_sph: p.right?.sph ?? 0,
    right_cyl: p.right?.cyl ?? 0,
    right_axis: p.right?.axis ?? 0,
    right_add: p.nearAdd ?? 0,
    od_sph: p.right?.sph ?? 0,
    od_cyl: p.right?.cyl ?? 0,
    od_axis: p.right?.axis ?? 0,
    left_sph: p.left?.sph ?? 0,
    left_cyl: p.left?.cyl ?? 0,
    left_axis: p.left?.axis ?? 0,
    left_add: p.nearAdd ?? 0,
    os_sph: p.left?.sph ?? 0,
    os_cyl: p.left?.cyl ?? 0,
    os_axis: p.left?.axis ?? 0,
    near_add: p.nearAdd ?? 0,
    pd: p.pd ?? 63,
    pd_mm: p.pd ?? 63,
    notes: p.notes || "",
  };
}

// --- Appointments ---
export function rowToAppointment(row: Record<string, unknown>): Appointment {
  return {
    id: String(row["id"] ?? ""),
    customerId: String(row["customer_id"] ?? ""),
    date: String(row["appointment_date"] || today()),
    time: String(row["appointment_time"] || "10:00 AM"),
    purpose: String(row["purpose"] || "Eye Examination"),
    status: (row["status"] || "scheduled") as AppointmentStatus,
    staff: row["staff"] ? String(row["staff"]) : undefined,
  };
}

export function appointmentToRow(a: Partial<Appointment>) {
  return {
    ...(a.id ? { id: a.id } : {}),
    customer_id: a.customerId,
    appointment_date: a.date || today(),
    appointment_time: a.time || "10:00 AM",
    purpose: a.purpose || "Eye Examination",
    status: a.status || "scheduled",
    staff: a.staff || "Staff Optometrist",
    updated_at: new Date().toISOString(),
  };
}

// --- Purchases ---
export function rowToPurchase(row: Record<string, unknown>): Purchase {
  return {
    id: String(row["id"] ?? ""),
    customerId: String(row["customer_id"] ?? ""),
    date: row["purchase_date"] ? String(row["purchase_date"]).slice(0, 10) : today(),
    item: String(row["item"] || ""),
    amount: Number(row["amount_inr"] || 0),
    invoiceId: row["invoice_id"] ? String(row["invoice_id"]) : undefined,
  };
}

export function purchaseToRow(p: Partial<Purchase>) {
  return {
    ...(p.id ? { id: p.id } : {}),
    customer_id: p.customerId,
    purchase_date: p.date || today(),
    item: p.item || "",
    amount_inr: p.amount || 0,
    invoice_id: p.invoiceId || null,
  };
}

// --- Offers ---
export function rowToOffer(row: Record<string, unknown>): Offer {
  return {
    id: String(row["id"] ?? ""),
    title: String(row["title"] ?? ""),
    description: String(row["description"] ?? ""),
    validUntil: String(row["valid_until"] ?? ""),
    active: Boolean(row["is_active"]),
    membersOnly: Boolean(row["is_members_only"]),
    discountPercentage: Number(row["discount_percentage"] || 0),
    terms: row["terms"] ? String(row["terms"]) : undefined,
  };
}

export function offerToRow(o: Partial<Offer>) {
  return {
    ...(o.id && isUuid(o.id) ? { id: o.id } : {}),
    title: o.title || "",
    description: o.description || "",
    valid_until: o.validUntil,
    is_active: o.active ?? true,
    is_members_only: o.membersOnly ?? false,
    discount_percentage: o.discountPercentage || 0,
    terms: o.terms || null,
    updated_at: new Date().toISOString(),
  };
}

// --- Videos ---
export function rowToVideo(row: Record<string, unknown>): Video {
  return {
    id: String(row["id"] ?? ""),
    title: String(row["title"] ?? ""),
    url: String(row["youtube_url"] ?? ""),
    category: row["category"] ? String(row["category"]) : undefined,
    description: row["description"] ? String(row["description"]) : undefined,
  };
}

export function videoToRow(v: Partial<Video>) {
  return {
    ...(v.id ? { id: v.id } : {}),
    title: v.title || "",
    youtube_url: v.url || "",
    category: v.category || "Educational",
    description: v.description || null,
    updated_at: new Date().toISOString(),
  };
}

// --- Shop Settings ---
export function rowToShopSettings(
  row: Record<string, unknown> | null | undefined,
  fallback: ShopSettings,
): ShopSettings {
  if (!row) return fallback;
  return {
    shopName: String(row["shop_name"] || fallback.shopName),
    tagline: String(row["tagline"] || fallback.tagline),
    address: String(row["address"] || fallback.address),
    phone: String(row["phone"] || fallback.phone),
    whatsapp: row["whatsapp"] ? String(row["whatsapp"]) : (fallback.whatsapp || fallback.phone || ""),
    email: String(row["email"] || fallback.email),
    hours: String(row["hours"] || fallback.hours),
    openingTime: row["opening_time"] ? String(row["opening_time"]) : (fallback.openingTime || "10:00 AM"),
    closingTime: row["closing_time"] ? String(row["closing_time"]) : (fallback.closingTime || "09:30 PM"),
    weeklyHoliday: row["weekly_holiday"] ? String(row["weekly_holiday"]) : (fallback.weeklyHoliday || "None"),
    mapQuery: String(row["map_query"] || fallback.mapQuery),
    membershipPrice: Number(row["membership_price"] ?? fallback.membershipPrice),
    razorpayKeyId: row["razorpay_key_id"] ? String(row["razorpay_key_id"]) : fallback.razorpayKeyId,
    membershipTerms: row["membership_terms"]
      ? String(row["membership_terms"])
      : fallback.membershipTerms,
    lockoutThreshold:
      row["lockout_threshold"] !== undefined
        ? Number(row["lockout_threshold"])
        : fallback.lockoutThreshold,
    lockoutDurationMinutes:
      row["lockout_duration_minutes"] !== undefined
        ? Number(row["lockout_duration_minutes"])
        : fallback.lockoutDurationMinutes,
    desktopHeroImage: row["desktop_hero_image"] ? String(row["desktop_hero_image"]) : fallback.desktopHeroImage,
    mobileHeroImage: row["mobile_hero_image"] ? String(row["mobile_hero_image"]) : fallback.mobileHeroImage,
    socialHeading: row["social_heading"] ? String(row["social_heading"]) : fallback.socialHeading,
    socialGreeting: row["social_greeting"] ? String(row["social_greeting"]) : fallback.socialGreeting,
    socialSubtitle: row["social_subtitle"] ? String(row["social_subtitle"]) : fallback.socialSubtitle,
    socialColumns: row["social_columns"] !== undefined ? Number(row["social_columns"]) : fallback.socialColumns,
    socialPlatforms: Array.isArray(row["social_platforms"])
      ? (row["social_platforms"] as any)
      : fallback.socialPlatforms,
    buildByText: row["build_by_text"] ? String(row["build_by_text"]) : fallback.buildByText,
    buildByBrand: row["build_by_brand"] ? String(row["build_by_brand"]) : fallback.buildByBrand,
    buildByUrl: row["build_by_url"] ? String(row["build_by_url"]) : fallback.buildByUrl,
    buildByShow: row["build_by_show"] !== undefined ? Boolean(row["build_by_show"]) : fallback.buildByShow,
  };
}

export function shopSettingsToRow(s: Partial<ShopSettings>) {
  return {
    shop_name: s.shopName,
    tagline: s.tagline,
    address: s.address,
    phone: s.phone,
    whatsapp: s.whatsapp ?? null,
    email: s.email,
    hours: s.hours,
    opening_time: s.openingTime ?? null,
    closing_time: s.closingTime ?? null,
    weekly_holiday: s.weeklyHoliday ?? null,
    map_query: s.mapQuery,
    membership_price: s.membershipPrice,
    razorpay_key_id: s.razorpayKeyId,
    membership_terms: s.membershipTerms,
    lockout_threshold: s.lockoutThreshold,
    lockout_duration_minutes: s.lockoutDurationMinutes,
    desktop_hero_image: s.desktopHeroImage ?? null,
    mobile_hero_image: s.mobileHeroImage ?? null,
    social_heading: s.socialHeading ?? null,
    social_greeting: s.socialGreeting ?? null,
    social_subtitle: s.socialSubtitle ?? null,
    social_columns: s.socialColumns ?? null,
    social_platforms: s.socialPlatforms ?? null,
    build_by_text: s.buildByText ?? null,
    build_by_brand: s.buildByBrand ?? null,
    build_by_url: s.buildByUrl ?? null,
    build_by_show: s.buildByShow !== undefined ? s.buildByShow : true,
    updated_at: new Date().toISOString(),
  };
}
