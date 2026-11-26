import { createFileRoute } from "@tanstack/react-router";
import { AdminSubscriptions } from "@/components/manager/admin-pages";
export const Route = createFileRoute("/admin/subscriptions")({
  head: () => ({
    meta: [
      { title: "Subscriptions — NR OPTICALS Shop Manager" },
      {
        name: "description",
        content: "NR OPTICALS shop manager: Care Plus membership subscriptions and active recurring passes.",
      },
      { property: "og:title", content: "Subscriptions — NR OPTICALS" },
      { property: "og:description", content: "NR OPTICALS shop administration — subscriptions." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminSubscriptions,
});
