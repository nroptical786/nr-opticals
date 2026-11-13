import { createFileRoute } from "@tanstack/react-router";
import { AdminSubscriptions } from "@/components/manager/admin-pages";
export const Route = createFileRoute("/admin/subscriptions")({
  head: () => ({
    meta: [
      { title: "Subscriptions — OptiCare Shop Manager" },
      {
        name: "description",
        content: "OptiCare shop manager: subscriptions using sample records.",
      },
      { property: "og:title", content: "Subscriptions — OptiCare" },
      { property: "og:description", content: "OptiCare shop administration — subscriptions." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminSubscriptions,
});
