import { createFileRoute } from "@tanstack/react-router";
import { AdminSettings } from "@/components/manager/admin-pages";
export const Route = createFileRoute("/admin/settings")({
  head: () => ({
    meta: [
      { title: "Shop settings — OptiCare Shop Manager" },
      {
        name: "description",
        content: "OptiCare shop manager: shop settings using sample records.",
      },
      { property: "og:title", content: "Shop settings — OptiCare" },
      { property: "og:description", content: "OptiCare shop administration — shop settings." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminSettings,
});
