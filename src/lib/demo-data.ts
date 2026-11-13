import type {
  Appointment,
  Customer,
  Offer,
  Payment,
  Prescription,
  Purchase,
  ShopSettings,
  Subscription,
  SubscriptionEvent,
  UserAccount,
  Video,
  Visit,
} from "./types";

export const MEMBERSHIP_PRICE = 20;
export const DEMO_CUSTOMER_ID = "";

export const demoSettings: ShopSettings = {
  shopName: "OptiCare",
  tagline: "Eye checkups & eyewear, done with care.",
  address: "OptiCare Optical Center, Hyderabad, Telangana",
  phone: "+91 95053 49618",
  email: "support@opticare.local",
  hours: "Mon–Sat, 10:00 AM – 8:30 PM · Sun closed",
  mapQuery: "OptiCare Hyderabad",
  membershipPrice: MEMBERSHIP_PRICE,
  lockoutThreshold: 5,
  lockoutDurationMinutes: 15,
};

// Clean Production State: No dummy or sample customer records
export const demoCustomers: Customer[] = [];
export const demoSubscriptions: Subscription[] = [];
export const demoPayments: Payment[] = [];
export const demoVisits: Visit[] = [];
export const demoPrescriptions: Prescription[] = [];
export const demoPurchases: Purchase[] = [];
export const demoAppointments: Appointment[] = [];
export const demoSubEvents: SubscriptionEvent[] = [];

// Standard Shop Offers & Promotions
export const demoOffers: Offer[] = [
  {
    id: "o1",
    title: "Free eye checkup for members",
    description: "One complimentary eye checkup every 6 months with an active membership.",
    validUntil: "2026-12-31",
    active: true,
    membersOnly: true,
  },
  {
    id: "o2",
    title: "15% off premium frames",
    description: "On all titanium and acetate frames this festive season.",
    validUntil: "2026-11-30",
    active: true,
    membersOnly: false,
  },
  {
    id: "o3",
    title: "Blue-cut lens upgrade at ₹499",
    description: "Upgrade any single-vision lens to blue-cut coating.",
    validUntil: "2026-11-15",
    active: true,
    membersOnly: true,
  },
  {
    id: "o4",
    title: "Monsoon sunglasses sale",
    description: "Ended offer kept for records.",
    validUntil: "2026-08-31",
    active: false,
    membersOnly: false,
  },
];

// Educational Eye Health Resources
export const demoVideos: Video[] = [
  {
    id: "y1",
    title: "How to clean your glasses properly",
    url: "https://www.youtube.com/watch?v=y2qN7617bY4",
    category: "Eyewear Care",
    description: "Essential guidance on preserving anti-reflective and blue-cut lens coatings.",
  },
  {
    id: "y2",
    title: "Choosing frames for your face shape",
    url: "https://www.youtube.com/watch?v=k2dqcCIKQG4",
    category: "Style & Fitting",
    description: "Professional frame dispensing recommendations based on facial anatomy.",
  },
  {
    id: "y3",
    title: "What happens during an eye checkup",
    url: "https://www.youtube.com/watch?v=3AIL5kwnoZo",
    category: "Clinical Awareness",
    description:
      "Walkthrough of objective autorefraction, subjective trial, and visual acuity scoring.",
  },
];

// Authoritative Administrative Accounts (Zero demo customers)
export const demoAccounts: UserAccount[] = [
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
