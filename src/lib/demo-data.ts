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
  shopName: "NR Optical",
  tagline: "See Better. Live Better.",
  address: "H.No. 8-247, Ward E, Mustafa Shaheen Nagar, Pahadi Shareef Road, Hyderabad, Telangana, India.",
  phone: "7093772338",
  whatsapp: "7093772338",
  email: "support@nropticals.in",
  hours: "Monday – Saturday: 10:00 AM – 9:30 PM | Sunday: 11:00 AM – 8:00 PM",
  openingTime: "10:00 AM",
  closingTime: "09:30 PM",
  weeklyHoliday: "None / Sunday reduced hours",
  mapQuery: "NR Optical Hyderabad",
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
    title: "70% off Frames and Glasses",
    description: "Exclusive 70% discount on all spectacle frames and prescription glasses for active Care Plus members.",
    validUntil: "2026-12-31",
    active: true,
    membersOnly: true,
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

// Authoritative accounts are stored and queried strictly from Supabase PostgreSQL public.accounts.
// Zero demo credentials or PIN hashes are exposed in frontend bundles.
