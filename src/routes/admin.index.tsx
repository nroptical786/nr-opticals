import { createFileRoute } from "@tanstack/react-router";
import { AdminOverview } from "@/components/manager/admin-pages";
export const Route = createFileRoute("/admin/")({
  head: () => ({
    meta: [
      { title: "Shop overview — OptiCare Shop Manager" },
      {
        name: "description",
        content: "OptiCare shop manager: shop overview using sample records.",
      },
      { property: "og:title", content: "Shop overview — OptiCare" },
      { property: "og:description", content: "OptiCare shop administration — shop overview." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminOverview,
});
