import type {
  Appointment,
  Customer,
  MembershipPlan,
  Offer,
  Payment,
  Prescription,
  Purchase,
  ServiceItem,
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
  desktopHeroImage: "",
  mobileHeroImage: "",
  socialHeading: "Connect With NR Optical",
  socialGreeting: "Stay in touch with Hyderabad's trusted optical destination",
  socialSubtitle: "Follow our social channels for eye-care tips, frame launches, and exclusive member announcements.",
  socialColumns: 4,
  socialPlatforms: [
    {
      id: "sp-instagram",
      name: "Instagram",
      url: "https://www.instagram.com/nroptical786",
      icon: "instagram",
      isActive: true,
      order: 1,
      handleOrNote: "@nroptical786",
      badge: "Trending",
    },
    {
      id: "sp-youtube",
      name: "YouTube",
      url: "https://www.youtube.com/@nroptical",
      icon: "youtube",
      isActive: true,
      order: 2,
      handleOrNote: "@nroptical",
      badge: "Videos",
    },
    {
      id: "sp-whatsapp",
      name: "WhatsApp",
      url: "https://wa.me/917093772338",
      icon: "whatsapp",
      isActive: true,
      order: 3,
      handleOrNote: "+91 70937 72338",
      badge: "Instant Chat",
    },
    {
      id: "sp-facebook",
      name: "Facebook",
      url: "https://www.facebook.com/nroptical",
      icon: "facebook",
      isActive: true,
      order: 4,
      handleOrNote: "NR Optical Hyderabad",
    },
    {
      id: "sp-x",
      name: "X (Twitter)",
      url: "https://x.com/nroptical",
      icon: "x",
      isActive: true,
      order: 5,
      handleOrNote: "@nroptical",
    },
  ],
  buildByText: "Build by",
  buildByBrand: "Ibrahim Labs",
  buildByUrl: "https://ibrahimlabs.com",
  buildByShow: true,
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

export const demoServices: ServiceItem[] = [
  {
    id: "serv-frames",
    title: "Frames for your everyday",
    description: "Explore 70% off optical frames selected for comfort, fit, and the way you like to see yourself.",
    category: "Eyewear",
    price: 300,
    active: true,
    displayOrder: 1,
  },
  {
    id: "serv-lenses",
    title: "Prescription lenses",
    description: "Find lenses to suit your prescription, daily routine, and preferred frame with anti-reflective coating.",
    category: "Lenses",
    price: 450,
    active: true,
    displayOrder: 2,
  },
  {
    id: "serv-checkup",
    title: "An eye checkup",
    description: "Members can request their included checkup every six months by contacting or booking at the shop.",
    category: "Eye Care",
    price: 0,
    active: true,
    displayOrder: 3,
  },
  {
    id: "serv-repairs",
    title: "Fitting and repairs",
    description: "Get in touch with the shop about frame fitting, nose-pad adjustments, and frame repair requests.",
    category: "Support",
    price: 0,
    active: true,
    displayOrder: 4,
  },
];

export const demoPlans: MembershipPlan[] = [
  {
    id: "plan-monthly-20",
    planCode: "opticare_monthly_20",
    name: "Care Plus Monthly",
    description: "Regular eye checkup every 6 months, 70% off all frames and glasses, digital prescription storage",
    amountInr: 20,
    billingInterval: "monthly",
    isActive: true,
    isRecommended: true,
    displayOrder: 1,
    createdAt: "2026-10-25",
  },
];
