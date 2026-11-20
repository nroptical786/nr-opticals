/**
 * Confirmed public business identity and details for NR Optical (Hyderabad, Telangana).
 */
export const business = {
  name: "NR Optical",
  tagline: "See Better. Live Better.",
  phone: "7093772338",
  phoneLink: "tel:+917093772338",
  whatsappLink: "https://wa.me/917093772338",
  address:
    "H.No. 8-247, Ward E, Mustafa Shaheen Nagar, Pahadi Shareef Road, Hyderabad, Telangana, India.",
  mapsLink:
    "https://www.google.com/maps/search/?api=1&query=H.No.%208-247%2C%20Ward%20E%2C%20Mustafa%20Shaheen%20Nagar%2C%20Pahadi%20Shareef%20Road%2C%20Hyderabad%2C%20Telangana%2C%20India",
  openingTime: "10:00 AM",
  closingTime: "09:30 PM",
  membershipPriceRupees: 20,
  instagramUrl: "https://www.instagram.com/nroptical786",
  youtubeUrl: "https://www.youtube.com/@nroptical",
} as const;

export const membershipBenefits = [
  "Comprehensive eye checkup every six months",
  "70% discount on frames and glasses",
  "Unlimited digital prescription vault",
  "Priority appointment requests & support",
] as const;

export const opticalServices = [
  {
    number: "01",
    title: "Frames for your everyday",
    description:
      "Explore 70% off optical frames selected for comfort, fit, and the way you like to see yourself.",
    icon: "frames" as const,
  },
  {
    number: "02",
    title: "Prescription lenses",
    description:
      "Find lenses to suit your prescription, daily routine, and preferred frame with anti-reflective coating.",
    icon: "lenses" as const,
  },
  {
    number: "03",
    title: "An eye checkup",
    description:
      "Members can request their included checkup every six months by contacting or booking at the shop.",
    icon: "checkup" as const,
  },
  {
    number: "04",
    title: "Fitting and repairs",
    description:
      "Get in touch with the shop about frame fitting, nose-pad adjustments, and frame repair requests.",
    icon: "repair" as const,
  },
] as const;

export const eyeCareNotes = [
  {
    title: "Make space for screen breaks",
    body: "Follow the 20-20-20 rule: take regular breaks from nearby screens and look 20 feet away for 20 seconds.",
  },
  {
    title: "Keep your lenses clean",
    body: "Use a clean microfibre cloth and a lens-safe cleaner to care for your anti-reflective and blue-cut glasses.",
  },
  {
    title: "Give your frames a little care",
    body: "Use both hands to take glasses off to prevent hinge misalignment, and store them in a case when not worn.",
  },
] as const;

export function formatRupees(amount: number): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount);
}
