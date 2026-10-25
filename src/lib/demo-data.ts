import type {
  Appointment, Customer, Offer, Payment, Prescription, Purchase, ShopSettings,
  Subscription, SubscriptionEvent, UserAccount, Video, Visit,
} from "./types";

export const MEMBERSHIP_PRICE = 10;
export const DEMO_CUSTOMER_ID = "c1";

export const demoSettings: ShopSettings = {
  shopName: "OptiCare",
  tagline: "Eye checkups & eyewear, done with care.",
  address: "12 MG Road, Near City Market, Bengaluru 560001",
  phone: "+91 98765 43210",
  email: "hello@opticare.example",
  hours: "Mon–Sat, 10:00 AM – 8:30 PM · Sun closed",
  mapQuery: "MG Road Bengaluru",
  membershipPrice: MEMBERSHIP_PRICE,
};

export const demoCustomers: Customer[] = [
  { id: "c1", name: "Priya Sharma", phone: "+91 98450 11223", email: "priya@example.com", city: "Bengaluru", joinedAt: "2025-11-12", notes: "Prefers evening appointments." },
  { id: "c2", name: "Rahul Verma", phone: "+91 99000 44556", email: "rahul@example.com", city: "Bengaluru", joinedAt: "2026-01-04" },
  { id: "c3", name: "Ananya Iyer", phone: "+91 97411 77889", email: "ananya@example.com", city: "Mysuru", joinedAt: "2026-02-18" },
  { id: "c4", name: "Mohammed Faiz", phone: "+91 90080 22334", email: "faiz@example.com", city: "Bengaluru", joinedAt: "2026-03-09" },
  { id: "c5", name: "Kavya Reddy", phone: "+91 96321 55667", email: "kavya@example.com", city: "Hosur", joinedAt: "2026-05-22" },
  { id: "c6", name: "Arjun Nair", phone: "+91 94480 99001", email: "arjun@example.com", city: "Bengaluru", joinedAt: "2026-07-30" },
];

export const demoSubscriptions: Subscription[] = [
  { id: "s1", customerId: "c1", status: "active", startedAt: "2025-11-12", nextBillingAt: "2026-11-12", price: 10 },
  { id: "s2", customerId: "c2", status: "past_due", startedAt: "2026-01-04", nextBillingAt: "2026-10-04", price: 10 },
  { id: "s3", customerId: "c3", status: "active", startedAt: "2026-02-18", nextBillingAt: "2026-11-18", price: 10 },
  { id: "s4", customerId: "c4", status: "cancelled", startedAt: "2026-03-09", nextBillingAt: null, price: 10 },
  { id: "s5", customerId: "c5", status: "expired", startedAt: "2026-05-22", nextBillingAt: null, price: 10 },
  { id: "s6", customerId: "c6", status: "active", startedAt: "2026-07-30", nextBillingAt: "2026-10-30", price: 10 },
];

export const demoPayments: Payment[] = [
  { id: "p1", customerId: "c1", amount: 10, date: "2026-10-12", status: "paid", purpose: "Membership", reference: "DEMO-1012" },
  { id: "p2", customerId: "c1", amount: 10, date: "2026-09-12", status: "paid", purpose: "Membership", reference: "DEMO-0912" },
  { id: "p3", customerId: "c1", amount: 2450, date: "2026-08-20", status: "paid", purpose: "Frames + lenses", reference: "DEMO-0820" },
  { id: "p4", customerId: "c2", amount: 10, date: "2026-10-04", status: "failed", purpose: "Membership", reference: "DEMO-1004" },
  { id: "p5", customerId: "c3", amount: 10, date: "2026-10-18", status: "paid", purpose: "Membership", reference: "DEMO-1018" },
  { id: "p6", customerId: "c6", amount: 10, date: "2026-09-30", status: "paid", purpose: "Membership", reference: "DEMO-0930" },
  { id: "p7", customerId: "c6", amount: 1200, date: "2026-10-10", status: "pending", purpose: "Contact lenses", reference: "DEMO-1010" },
];

export const demoVisits: Visit[] = [
  { id: "v1", customerId: "c1", date: "2026-08-20", type: "Eye checkup", notes: "Routine vision test. Updated power recorded.", staff: "Suresh K." },
  { id: "v2", customerId: "c1", date: "2026-02-14", type: "Eye checkup", notes: "Routine vision test.", staff: "Suresh K." },
  { id: "v3", customerId: "c2", date: "2026-06-11", type: "Frame adjustment", notes: "Nose pads replaced.", staff: "Meena R." },
  { id: "v4", customerId: "c3", date: "2026-09-02", type: "Eye checkup", notes: "First visit.", staff: "Suresh K." },
];

export const demoPrescriptions: Prescription[] = [
  { id: "rx1", customerId: "c1", date: "2026-08-20", right: { sph: -1.75, cyl: -0.5, axis: 90 }, left: { sph: -1.5, cyl: -0.25, axis: 85 }, pd: 62, notes: "Anti-glare lenses chosen." },
  { id: "rx2", customerId: "c1", date: "2026-02-14", right: { sph: -1.5, cyl: -0.5, axis: 90 }, left: { sph: -1.25, cyl: -0.25, axis: 80 }, pd: 62 },
  { id: "rx3", customerId: "c3", date: "2026-09-02", right: { sph: 0.75, cyl: 0, axis: 0 }, left: { sph: 1, cyl: -0.25, axis: 175 }, pd: 64 },
];

export const demoPurchases: Purchase[] = [
  { id: "pu1", customerId: "c1", date: "2026-08-20", item: "Titanium frame + anti-glare lenses", amount: 2450 },
  { id: "pu2", customerId: "c6", date: "2026-10-10", item: "Monthly contact lenses (6 pack)", amount: 1200 },
];

export const demoAppointments: Appointment[] = [
  { id: "a1", customerId: "c1", date: "2026-11-03", time: "18:30", purpose: "Eye checkup", status: "scheduled" },
  { id: "a2", customerId: "c1", date: "2026-08-20", time: "17:00", purpose: "Eye checkup", status: "completed" },
  { id: "a3", customerId: "c2", date: "2026-10-28", time: "11:00", purpose: "Frame pickup", status: "scheduled" },
];

export const demoSubEvents: SubscriptionEvent[] = [
  { id: "e1", customerId: "c1", date: "2025-11-12", event: "Membership started" },
  { id: "e2", customerId: "c2", date: "2026-10-04", event: "Payment failed — marked past due" },
  { id: "e3", customerId: "c4", date: "2026-09-09", event: "Membership cancelled by customer" },
  { id: "e4", customerId: "c5", date: "2026-09-22", event: "Membership expired" },
];

export const demoOffers: Offer[] = [
  { id: "o1", title: "Free eye checkup for members", description: "One complimentary eye checkup every 6 months with an active membership.", validUntil: "2026-12-31", active: true, membersOnly: true },
  { id: "o2", title: "15% off premium frames", description: "On all titanium and acetate frames this festive season.", validUntil: "2026-11-30", active: true, membersOnly: false },
  { id: "o3", title: "Blue-cut lens upgrade at ₹499", description: "Upgrade any single-vision lens to blue-cut coating.", validUntil: "2026-11-15", active: true, membersOnly: true },
  { id: "o4", title: "Monsoon sunglasses sale", description: "Ended offer kept for records.", validUntil: "2026-08-31", active: false, membersOnly: false },
];

export const demoVideos: Video[] = [
  { id: "y1", title: "How to clean your glasses properly", url: "https://www.youtube.com/watch?v=y2qN7617bY4" },
  { id: "y2", title: "Choosing frames for your face shape", url: "https://www.youtube.com/watch?v=k2dqcCIKQG4" },
  { id: "y3", title: "What happens during an eye checkup", url: "https://www.youtube.com/watch?v=3AIL5kwnoZo" },
];

export const demoAccounts: UserAccount[] = [
  {
    id: "cust_priya",
    mobile: "9876543210",
    name: "Priya Sharma",
    role: "customer",
    status: "active",
    pinHash: "96e92aae41214399b95859674cbef45313a6d18dfb48f9b885c309736aeb4d95", // PIN: 123456
    salt: "opti_salt_cust_1",
    failedAttempts: 0,
    lockedUntil: null,
    createdAt: "2025-11-12",
    updatedAt: "2026-10-25",
  },
  {
    id: "admin_store",
    mobile: "9876543211",
    name: "Rahul Mehta (Store Manager)",
    role: "admin",
    status: "active",
    pinHash: "55ae7f2df3edc346277d5ec9a999d22c6af63fd48619541826e27b5800da8df3", // PIN: 654321
    salt: "opti_salt_adm_2",
    failedAttempts: 0,
    lockedUntil: null,
    createdAt: "2025-10-01",
    updatedAt: "2026-10-25",
  },
  {
    id: "master_admin",
    mobile: "9876543212",
    name: "Ibrahim Labs (Chief Admin)",
    role: "master_admin",
    status: "active",
    pinHash: "46e2aa8ad0ef5faf17baa41b271029a0d8fdd37d1a7aeeca807ec435a6052405", // PIN: 999888
    salt: "opti_salt_mstr_3",
    failedAttempts: 0,
    lockedUntil: null,
    createdAt: "2025-09-01",
    updatedAt: "2026-10-25",
  },
];
