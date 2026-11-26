import { createFileRoute } from "@tanstack/react-router";
import { CustomerProfile } from "@/components/manager/customer-pages";
export const Route = createFileRoute("/portal/profile")({
  head: () => ({
    meta: [
      { title: "My profile — NR OPTICALS" },
      {
        name: "description",
        content: "NR OPTICALS customer account: manage account details, mobile number, and personal settings.",
      },
      { property: "og:title", content: "My profile — NR OPTICALS" },
      { property: "og:description", content: "NR OPTICALS customer account — my profile." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CustomerProfile,
});
