import { createFileRoute } from "@tanstack/react-router";
import { AdminOffers } from "@/components/manager/admin-pages";
export const Route = createFileRoute("/admin/offers")({
  head: () => ({
    meta: [
      { title: "Manage offers — NR OPTICALS Shop Manager" },
      {
        name: "description",
        content: "NR OPTICALS shop manager: manage campaigns, discounts, and promotional offers.",
      },
      { property: "og:title", content: "Manage offers — NR OPTICALS" },
      { property: "og:description", content: "NR OPTICALS shop administration — manage offers." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminOffers,
});
