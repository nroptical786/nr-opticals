import { createFileRoute } from "@tanstack/react-router";
import { AdminOffers } from "@/components/manager/admin-pages";
export const Route = createFileRoute("/admin/offers")({
  head: () => ({
    meta: [
      { title: "Manage offers — OptiCare Shop Manager" },
      {
        name: "description",
        content: "OptiCare shop manager: manage offers using sample records.",
      },
      { property: "og:title", content: "Manage offers — OptiCare" },
      { property: "og:description", content: "OptiCare shop administration — manage offers." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminOffers,
});
