import { createFileRoute } from "@tanstack/react-router";
import { CustomerMembership } from "@/components/manager/customer-pages";
export const Route = createFileRoute("/portal/membership")({
  head: () => ({
    meta: [
      { title: "My membership — NR OPTICALS" },
      {
        name: "description",
        content: "NR OPTICALS customer account: Care Plus membership plan status, billing schedule, and benefits.",
      },
      { property: "og:title", content: "My membership — NR OPTICALS" },
      { property: "og:description", content: "NR OPTICALS customer account — my membership." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CustomerMembership,
});
